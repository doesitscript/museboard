// @vitest-environment jsdom
/**
 * Deterministic C27-A & C27-B / F33 regressions:
 * Preserves every upstream same-capture branch's window & offset across:
 * - Disjoint windows [0,2] + [10,12] (both branch orders -> incompatible)
 * - Overlapping windows [10,30] + [20,40] (both branch orders -> common [20,30])
 * - Conflicting branch offsets 1s / 2s (both orders, with or without pane override -> incompatible)
 * - Live inventory, retained owned fallback, saved logicalTransformGraph snapshot,
 *   and nested derived graph (`outer -> inner -> [A, B]`) forms.
 * - Real `syncPaneBindings()` replay request arguments (`startSeconds`, `endSeconds`, `memberOffsetSec`).
 */

import { describe, expect, it, vi } from "vitest";
import type {
  ActiveOutputInventory,
  VisualizationApi,
  VisualizationSourcesInventory,
} from "./contracts";
import type {
  LogicalTransformGraphSnapshot,
  WorkspacePaneModel,
} from "./experiment-serializer";
import type { PaneInstanceManager } from "./instance-manager";
import { evaluatePaneClockPlan } from "./pane-clock-policy";
import type { PlaybackManager } from "./playback-manager";
import { waveformPlugin } from "./plugins/scientific/waveform";
import type { TransformBinder } from "./transform-binder";
import type { OwnedDerivedLease } from "./components/pane-derived-leases";
import { syncPaneBindings } from "./components/pane-sync";

interface BranchSpec {
  readonly key: string;
  readonly start: number;
  readonly end: number;
  readonly offset: number;
}

function makeReplay(b: BranchSpec): ActiveOutputInventory {
  return {
    stream_output_key: b.key,
    resource_kind: "replay",
    label: `Replay ${b.key}`,
    output_ids: { raw: "time_series" },
    units_by_output: { raw: "uV" },
    channels: ["TP9", "AF7", "AF8", "TP10"],
    capture_id: "cap-1",
    transform_id: null,
    transform_version: null,
    start_seconds: b.start,
    end_seconds: b.end,
    speed: 1,
    loop: true,
    member_offset_sec: b.offset,
  };
}

function makeDualDelta(
  key: string,
  firstKey: string,
  secondKey: string,
  firstSlot = "slotA",
  secondSlot = "slotB",
): ActiveOutputInventory {
  return {
    stream_output_key: key,
    resource_kind: "transform",
    label: `dual_delta (${key})`,
    output_ids: { waveform_residual: "time_series" },
    units_by_output: { waveform_residual: "uV" },
    channels: ["AF8-AF7"],
    capture_id: null,
    transform_id: "dual_delta",
    transform_version: "1.0.0",
    transform_params: { baseline_policy: "paired_window" },
    input_bindings: {
      [firstSlot]: {
        stream_output_key: firstKey,
        output_id: "raw",
        projection: { channels: ["AF7"], aggregationKind: "single_channel" },
      },
      [secondSlot]: {
        stream_output_key: secondKey,
        output_id: "raw",
        projection: { channels: ["AF8"], aggregationKind: "single_channel" },
      },
    },
  };
}

function makeInventory(
  outputs: ActiveOutputInventory[],
): VisualizationSourcesInventory {
  return {
    live: null,
    captures: [
      {
        capture_id: "cap-1",
        mode: "synthetic",
        status: "completed",
        started_at: "2026-12-09T00:00:00Z",
        sample_count: 15360,
        elapsed_seconds: 60,
        marker_ranges: [],
      },
    ],
    playback_groups: [],
    active_outputs: outputs,
  };
}

function makeGraphSnapshot(
  a: BranchSpec,
  b: BranchSpec,
): LogicalTransformGraphSnapshot {
  return {
    logicalSources: [
      {
        logicalId: "src-1",
        kind: "capture",
        captureId: "cap-1",
        startSeconds: a.start,
        endSeconds: a.end,
        loop: true,
        speed: 1,
      },
      {
        logicalId: "src-2",
        kind: "capture",
        captureId: "cap-1",
        startSeconds: b.start,
        endSeconds: b.end,
        loop: true,
        speed: 1,
      },
    ],
    logicalPlaybackGroups: [
      {
        logicalGroupId: "grp-a",
        loop: true,
        speed: 1,
        members: [{ logicalSourceId: "src-1", memberOffsetSec: a.offset }],
      },
      {
        logicalGroupId: "grp-b",
        loop: true,
        speed: 1,
        members: [{ logicalSourceId: "src-2", memberOffsetSec: b.offset }],
      },
    ],
    logicalTransforms: [
      {
        logicalTransformId: "tx-1",
        transformId: "dual_delta",
        transformVersion: "1.0.0",
        params: { baseline_policy: "paired_window" },
        inputRefs: {
          slotA: {
            refKind: "source",
            logicalId: "src-1",
            outputId: "raw",
            projection: {
              channels: ["AF7"],
              aggregationKind: "single_channel",
            },
          },
          slotB: {
            refKind: "source",
            logicalId: "src-2",
            outputId: "raw",
            projection: {
              channels: ["AF8"],
              aggregationKind: "single_channel",
            },
          },
        },
      },
    ],
    targetTransformId: "tx-1",
    outputId: "waveform_residual",
  };
}

function makePane(
  overrides: Partial<WorkspacePaneModel> = {},
): WorkspacePaneModel {
  return {
    paneId: "pane-wf",
    title: "Waveform",
    pluginId: "scientific-waveform",
    pluginConfig: waveformPlugin.defaultConfig(),
    sourceValue: "derived:tx:producer|waveform_residual",
    channelModeId: "ALL",
    loop: true,
    speed: 1,
    groupId: null,
    ...overrides,
  };
}

function makeOwnedMap(
  txOut: ActiveOutputInventory,
): Record<string, OwnedDerivedLease | null> {
  return {
    "pane-wf:tx:producer": {
      leaseId: "lease-owned-1",
      streamOutputKey: txOut.stream_output_key,
      specKey: "spec-1",
      outputSnapshot: txOut,
      remappedBindings: txOut.input_bindings ?? undefined,
      captureIds: ["cap-1"],
    },
  };
}

describe("C27-A / F33: preserve every same-capture branch constraint across forms & orders", () => {
  const forms = ["live-inventory", "retained-owned", "saved-snapshot"] as const;

  for (const form of forms) {
    it(`rejects disjoint [0,2]+[10,12] and intersects [10,30]+[20,40] -> [20,30] in both orders (${form})`, () => {
      const evalForm = (a: BranchSpec, b: BranchSpec, reversed = false) => {
        const first = reversed ? b : a;
        const second = reversed ? a : b;
        const tx = makeDualDelta(
          form === "retained-owned" ? "tx:owned-1" : "tx:producer",
          first.key,
          second.key,
          reversed ? "slotB" : "slotA",
          reversed ? "slotA" : "slotB",
        );
        if (form === "live-inventory") {
          return evaluatePaneClockPlan(
            makePane(),
            waveformPlugin.userInputSlots,
            makeInventory([makeReplay(first), makeReplay(second), tx]),
          );
        }
        if (form === "retained-owned") {
          return evaluatePaneClockPlan(
            makePane(),
            waveformPlugin.userInputSlots,
            makeInventory([makeReplay(first), makeReplay(second), tx]),
            makeOwnedMap(tx),
          );
        }
        return evaluatePaneClockPlan(
          makePane({
            logicalTransformGraph: makeGraphSnapshot(first, second),
          }),
          waveformPlugin.userInputSlots,
          makeInventory([]),
        );
      };

      // Disjoint [0,2] + [10,12] in both branch orders -> incompatible
      const disjointA: BranchSpec = {
        key: "replay:a",
        start: 0,
        end: 2,
        offset: 0,
      };
      const disjointB: BranchSpec = {
        key: "replay:b",
        start: 10,
        end: 12,
        offset: 0,
      };
      for (const rev of [false, true]) {
        const plan = evalForm(disjointA, disjointB, rev);
        expect(plan.compatible).toBe(false);
        expect(plan.error?.code).toBe("incompatible_same_capture_windows");
      }

      // Overlapping [10,30] + [20,40] in both branch orders -> common [20,30]
      const overlapA: BranchSpec = {
        key: "replay:a",
        start: 10,
        end: 30,
        offset: 0,
      };
      const overlapB: BranchSpec = {
        key: "replay:b",
        start: 20,
        end: 40,
        offset: 0,
      };
      for (const rev of [false, true]) {
        const plan = evalForm(overlapA, overlapB, rev);
        expect(plan.compatible).toBe(true);
        expect(plan.captureClocks["cap-1"].startSeconds).toBe(20);
        expect(plan.captureClocks["cap-1"].endSeconds).toBe(30);
      }

      // Conflicting branch offsets 1s vs 2s in both orders -> incompatible
      const offA: BranchSpec = {
        key: "replay:a",
        start: 0,
        end: 20,
        offset: 1,
      };
      const offB: BranchSpec = {
        key: "replay:b",
        start: 0,
        end: 20,
        offset: 2,
      };
      for (const rev of [false, true]) {
        const plan = evalForm(offA, offB, rev);
        expect(plan.compatible).toBe(false);
        expect(plan.error?.code).toBe("incompatible_same_capture_offset");
      }
    });
  }
});

describe("C27-A: nested derived graphs and syncPaneBindings intersected replay args", () => {
  it("enforces same-capture rules on nested derived graphs and passes exact intersected [20,30] to syncPaneBindings", async () => {
    const overlapA: BranchSpec = {
      key: "replay:a",
      start: 10,
      end: 30,
      offset: 0,
    };
    const overlapB: BranchSpec = {
      key: "replay:b",
      start: 20,
      end: 40,
      offset: 0,
    };
    const innerTx = makeDualDelta("tx:inner", overlapA.key, overlapB.key);
    const outerTx: ActiveOutputInventory = {
      ...makeDualDelta("tx:producer", "tx:inner", "tx:inner"),
      input_bindings: {
        slotA: {
          stream_output_key: "tx:inner",
          output_id: "waveform_residual",
          projection: {
            channels: ["AF8-AF7"],
            aggregationKind: "single_channel",
          },
        },
      },
    };
    const invNested = makeInventory([
      makeReplay(overlapA),
      makeReplay(overlapB),
      innerTx,
      outerTx,
    ]);

    const plan = evaluatePaneClockPlan(
      makePane(),
      waveformPlugin.userInputSlots,
      invNested,
    );
    expect(plan.compatible).toBe(true);
    expect(plan.captureClocks["cap-1"].startSeconds).toBe(20);
    expect(plan.captureClocks["cap-1"].endSeconds).toBe(30);

    // Verify syncPaneBindings passes exact intersected [20, 30] to startReplay.
    const startReplay = vi.fn().mockResolvedValue({
      playbackId: "pb-1",
      streamOutputKey: "replay:owned-1",
      captureId: "cap-1",
      leaseId: "lease-pb-1",
      subscriptionKey: "replay:pane-wf",
      paneId: "pane-wf",
      startSeconds: 20,
      endSeconds: 30,
      groupId: null,
      memberOffsetSec: 0,
      streamEpoch: 0,
      paused: false,
      loop: true,
      speed: 1,
      positionSeconds: 20,
    });
    const playbackManager = {
      startReplay,
      getReplay: vi.fn().mockReturnValue(undefined),
      control: vi.fn().mockResolvedValue(undefined),
      releaseReplay: vi.fn().mockResolvedValue(undefined),
    } as unknown as PlaybackManager;
    const api = {
      createTransformInstance: vi.fn().mockResolvedValue({
        instance_key: "inst-1",
        stream_output_key: "tx:owned-nested",
        output_ids: ["waveform_residual"],
        stream_epoch: 0,
        lease_id: "lease-tx-1",
      }),
      releaseLease: vi.fn().mockResolvedValue(undefined),
    } as unknown as VisualizationApi;

    await syncPaneBindings({
      descriptor: waveformPlugin,
      pane: makePane(),
      binder: {
        reconcile: vi.fn().mockResolvedValue(undefined),
      } as unknown as TransformBinder,
      api,
      clientId: "cli-1",
      inventory: invNested,
      playbackManager,
      markerChannel: null,
      instanceManager: {
        setConfig: vi.fn(),
        getInstance: vi.fn().mockReturnValue({ describeMapping: () => [] }),
      } as unknown as PaneInstanceManager,
      replayIdRef: { current: null },
      secondaryReplayIdsRef: { current: {} },
      derivedOwnedLeasesRef: { current: {} },
      isAlive: () => true,
      setIncompatibleError: vi.fn(),
      setMappingEntries: vi.fn(),
    });

    expect(startReplay).toHaveBeenCalledWith(
      expect.objectContaining({
        captureId: "cap-1",
        startSeconds: 20,
        endSeconds: 30,
        memberOffsetSec: 0,
      }),
    );

    // Also verify conflicting branch offsets remain rejected even if pane sets explicit memberOffsetSec.
    const conflictOffPlan = evaluatePaneClockPlan(
      makePane({ memberOffsetSec: 2.5 }),
      waveformPlugin.userInputSlots,
      makeInventory([
        makeReplay({ key: "replay:a", start: 0, end: 20, offset: 1 }),
        makeReplay({ key: "replay:b", start: 0, end: 20, offset: 2 }),
        makeDualDelta("tx:producer", "replay:a", "replay:b"),
      ]),
    );
    expect(conflictOffPlan.compatible).toBe(false);
    expect(conflictOffPlan.error?.code).toBe(
      "incompatible_same_capture_offset",
    );
  });
});
