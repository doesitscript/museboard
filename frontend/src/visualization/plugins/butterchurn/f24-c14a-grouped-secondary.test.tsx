// @vitest-environment jsdom
/**
 * Cycle 015 / UD-02 F24 edge & generality regressions:
 * 1. Conflicting legacy per-slot playback rates -> incompatible_playback_rate.
 * 2. Conflicting legacy same-capture member offsets -> incompatible_same_capture_offset.
 * 3. Derived/transformed input from same capture cannot bypass disjoint window rejection,
 *    and exposes upstream lineage in traceability.
 * 4. N-slot generality (3 declared slots) in evaluatePaneClockPlan.
 * 5. Different-capture grouped secondary slot allocates fresh runtime group ID & preserves offset.
 */

import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { VisualizationPaneView } from "../../components/VisualizationPaneView";
import type {
  AcquireLeaseBody,
  CreateReplayBody,
  CreateTransformBody,
  ExperimentRecord,
  ExperimentSpec,
  UpdateReplayBody,
  VisualizationApi,
  VisualizationSourcesInventory,
} from "../../contracts";
import { allocateFreshGroupIds } from "../../experiment-reconstructor";
import {
  buildExperimentSpec,
  reconstructPanesFromExperiment,
  type WorkspacePaneModel,
} from "../../experiment-serializer";
import { GpuContextLeasePool } from "../../gpu-budget";
import { PaneInstanceManager } from "../../instance-manager";
import { evaluatePaneClockPlan } from "../../pane-clock-policy";
import { buildPaneTraceabilityEntries } from "../../pane-traceability";
import { PlaybackManager } from "../../playback-manager";
import { ensureBuiltinPluginsRegistered } from "../builtin";

vi.mock("./runtime", () => ({
  loadButterchurnEngine: () =>
    Promise.resolve({
      getPresets: () => ({ "Preset Alpha": { alpha: true } }),
      createVisualizer: () => ({
        loadPreset: vi.fn(),
        setRendererSize: vi.fn(),
        render: vi.fn(),
      }),
    }),
}));

const NOOP = () => undefined;
const UNUSED = () => Promise.reject(new Error("unused"));

const INVENTORY: VisualizationSourcesInventory = {
  live: null,
  captures: [
    {
      capture_id: "cap-a",
      status: "completed",
      sample_count: 15360,
      elapsed_seconds: 60,
      started_at: "2026-12-01T00:00:00Z",
      mode: "continuous",
      marker_ranges: [],
    },
    {
      capture_id: "cap-b",
      status: "completed",
      sample_count: 15360,
      elapsed_seconds: 60,
      started_at: "2026-12-01T00:05:00Z",
      mode: "continuous",
      marker_ranges: [],
    },
  ],
  active_outputs: [
    {
      stream_output_key: "replay:cap-a:r1",
      resource_kind: "replay",
      label: "Replay cap-a",
      output_ids: { raw: "time_series" },
      units_by_output: { raw: "uV" },
      channels: ["TP9", "AF7", "AF8", "TP10"],
      capture_id: "cap-a",
      transform_id: null,
      transform_version: null,
      start_seconds: 10,
      end_seconds: 12,
      loop: true,
      speed: 1,
    },
    {
      stream_output_key: "tx:welch:1",
      resource_kind: "transform",
      label: "Welch PSD (cap-a)",
      output_ids: { psd: "psd_spectrum" },
      units_by_output: { psd: "uV^2/Hz" },
      channels: ["AF8"],
      capture_id: "cap-a",
      transform_id: "welch_psd",
      transform_version: "1.0.0",
      transform_params: { window_samples: 256, hop_samples: 64 },
      input_bindings: {
        signal: {
          stream_output_key: "replay:cap-a:r1",
          output_id: "raw",
          projection: { channels: ["AF8"], aggregationKind: "single_channel" },
        },
      },
    },
  ],
  playback_groups: [],
};

function makeApi(replayBodies: CreateReplayBody[]): VisualizationApi {
  let seq = 0;
  return {
    status: vi.fn(() =>
      Promise.resolve({
        enabled: true,
        live_run_id: null,
        capture_count: 2,
        active_leases: 0,
        active_replays: 0,
        active_transforms: 0,
      }),
    ),
    sources: vi.fn(() => Promise.resolve(INVENTORY)),
    createReplay: vi.fn((body: CreateReplayBody) => {
      seq += 1;
      replayBodies.push(body);
      return Promise.resolve({
        playback_id: `pb-${String(seq)}`,
        group_id: body.group_id ?? null,
        stream_output_key: `replay:${body.capture_id}:pb-${String(seq)}`,
        lease_id: `lease-pb-${String(seq)}`,
        stream_epoch: 1,
        capture_id: body.capture_id,
      });
    }),
    updateReplay: vi.fn((id: string, body: UpdateReplayBody) =>
      Promise.resolve({
        kind: "playback" as const,
        id,
        group_id: null,
        stream_epoch: 2,
        paused: body.action === "pause",
        loop: body.loop ?? true,
        speed: body.speed ?? 1,
        position_seconds: body.at_seconds ?? 0,
        member_ids: null,
      }),
    ),
    acquireLease: vi.fn((body: AcquireLeaseBody) => {
      seq += 1;
      return Promise.resolve({
        lease_id: `lease-dir-${String(seq)}`,
        stream_output_key: body.stream_output_key,
        output_id: body.output_id,
        stream_epoch: 1,
        initial_slot_state: "warming_up" as const,
      });
    }),
    createTransformInstance: vi.fn((body: CreateTransformBody) => {
      seq += 1;
      return Promise.resolve({
        instance_key: `inst-${String(seq)}`,
        lease_id: `lease-tx-${String(seq)}`,
        stream_output_key: `tx:${body.transform_id}:${String(seq)}`,
        output_ids: ["psd"],
        stream_epoch: 1,
        initial_slot_state: "warming_up" as const,
      });
    }),
    releaseLease: vi.fn(() => Promise.resolve()),
    subscribeStream: vi.fn(() => NOOP),
    listExperiments: vi.fn(() => Promise.resolve([])),
    getExperiment: vi.fn(UNUSED),
    createExperiment: vi.fn(UNUSED),
    updateExperiment: vi.fn(UNUSED),
    duplicateExperiment: vi.fn(UNUSED),
    deleteExperiment: vi.fn(() => Promise.resolve()),
    importExperiment: vi.fn(UNUSED),
    exportExperimentUrl: vi.fn((id: string) => `/export/${id}`),
  };
}

describe("F24 / UD-02: legacy conflicts, derived lineage, N-slot generality, and cross-capture groups", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("rejects conflicting legacy playback rates, same-capture offsets, and derived same-capture disjoint windows; supports 3+ slots", () => {
    const twoSlots = [
      { slotId: "left", label: "Left" },
      { slotId: "right", label: "Right" },
    ];
    const basePane: WorkspacePaneModel = {
      paneId: "p-1",
      title: "Test",
      pluginId: "butterchurn",
      pluginConfig: {},
      sourceValue: "capture:cap-a",
      channelModeId: "AF7",
      loop: true,
      speed: 1,
      groupId: null,
      startSeconds: 0,
      endSeconds: 2,
    };

    // 1. Conflicting playback rates across slots
    const ratePlan = evaluatePaneClockPlan(
      {
        ...basePane,
        secondarySlots: {
          right: {
            sourceValue: "capture:cap-b",
            channelModeId: "AF8",
            speed: 2,
          },
        },
      },
      twoSlots,
      INVENTORY,
    );
    expect(ratePlan.compatible).toBe(false);
    expect(ratePlan.error?.code).toBe("incompatible_playback_rate");

    // 2. Conflicting same-capture member offsets
    const offsetPlan = evaluatePaneClockPlan(
      {
        ...basePane,
        memberOffsetSec: 0,
        secondarySlots: {
          right: {
            sourceValue: "capture:cap-a",
            channelModeId: "AF8",
            startSeconds: 0,
            endSeconds: 2,
            memberOffsetSec: 2.5,
          },
        },
      },
      twoSlots,
      INVENTORY,
    );
    expect(offsetPlan.compatible).toBe(false);
    expect(offsetPlan.error?.code).toBe("incompatible_same_capture_offset");

    // 3. Transform wrapper on cap-a [10..12s] cannot bypass same-capture disjoint check against cap-a [0..2s]
    const derivedPane: WorkspacePaneModel = {
      ...basePane,
      secondarySlots: {
        right: {
          sourceValue: "derived:tx:welch:1|psd",
          channelModeId: "AF8",
        },
      },
    };
    const derivedPlan = evaluatePaneClockPlan(derivedPane, twoSlots, INVENTORY);
    expect(derivedPlan.compatible).toBe(false);
    expect(derivedPlan.error?.code).toBe("incompatible_same_capture_windows");

    // Traceability exposes derived upstream lineage & transform params
    const trace = buildPaneTraceabilityEntries({
      pane: derivedPane,
      slots: twoSlots,
      plan: derivedPlan,
      inventory: INVENTORY,
      markersByCapture: {},
      slotTimestampsSec: {},
    });
    expect(trace.some((e) => e.line.includes("welch_psd"))).toBe(true);
    expect(trace.some((e) => e.line.includes("cap-a"))).toBe(true);

    // 4. N-slot generality: 3 declared slots (two overlapping on cap-a, one on cap-b)
    const threeSlotPlan = evaluatePaneClockPlan(
      {
        ...basePane,
        startSeconds: 10,
        endSeconds: 30,
        secondarySlots: {
          mid: {
            sourceValue: "capture:cap-a",
            channelModeId: "AF8",
            startSeconds: 20,
            endSeconds: 40,
            speed: 1,
          },
          ref: {
            sourceValue: "capture:cap-b",
            channelModeId: "TP9",
            startSeconds: 5,
            endSeconds: 25,
            speed: 1,
          },
        },
      },
      [
        { slotId: "left", label: "Left" },
        { slotId: "mid", label: "Middle" },
        { slotId: "ref", label: "Reference" },
      ],
      INVENTORY,
    );
    expect(threeSlotPlan.compatible).toBe(true);
    expect(threeSlotPlan.effectiveBySlot.left).toMatchObject({
      startSeconds: 20,
      endSeconds: 30,
    });
    expect(threeSlotPlan.effectiveBySlot.mid).toMatchObject({
      startSeconds: 20,
      endSeconds: 30,
    });
    expect(threeSlotPlan.effectiveBySlot.ref).toMatchObject({
      startSeconds: 5,
      endSeconds: 25,
    });
  });
});

describe("F24 / UD-02: cross-capture grouped secondary slot", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("allocates fresh runtime group ID and preserves offset for a different-capture grouped secondary slot", async () => {
    ensureBuiltinPluginsRegistered();
    const spec: ExperimentSpec = {
      experimentSchemaVersion: 1,
      name: "Cross-Capture Grouped Secondary",
      description:
        "Right slot on cap-b belongs to a playback group with offset",
      logicalSources: [
        {
          logicalId: "S-l",
          kind: "capture",
          captureId: "cap-a",
          startSeconds: 0,
          endSeconds: 20,
          loop: false,
          speed: 1.5,
        },
        {
          logicalId: "S-r",
          kind: "capture",
          captureId: "cap-b",
          startSeconds: 10,
          endSeconds: 30,
          loop: false,
          speed: 1.5,
        },
      ],
      logicalPlaybackGroups: [
        {
          logicalGroupId: "grp-right",
          loop: false,
          speed: 1.5,
          members: [{ logicalSourceId: "S-r", memberOffsetSec: 2.5 }],
        },
      ],
      logicalTransforms: [],
      panes: [
        {
          paneId: "bc-grp",
          title: "Grouped Cross-Capture",
          pluginId: "butterchurn",
          pluginVersion: "1.0.0",
          configSchemaVersion: 1,
          pluginConfig: { presetName: "Preset Alpha" },
          presetId: "Preset Alpha",
          userSlotRefs: {
            left: {
              refKind: "source",
              logicalId: "S-l",
              outputId: "raw",
              projection: {
                channels: ["AF7"],
                aggregationKind: "single_channel",
              },
            },
            right: {
              refKind: "source",
              logicalId: "S-r",
              outputId: "raw",
              projection: {
                channels: ["AF8"],
                aggregationKind: "single_channel",
              },
            },
          },
          localPlayback: {
            loop: false,
            speed: 1.5,
            startSeconds: 0,
            endSeconds: 20,
            logicalGroupId: null,
          },
        },
      ],
      layout: {},
    };
    const record: ExperimentRecord = {
      id: "exp-grp",
      createdAt: "2026-12-01T00:00:00Z",
      updatedAt: "2026-12-01T00:00:00Z",
      spec,
      missingCaptureIds: [],
      markerDriftWarnings: [],
      unsupportedSchemaVersion: false,
    };

    const freshGroups = allocateFreshGroupIds(spec, "exp-grp");
    const reconstructed = reconstructPanesFromExperiment(
      record,
      INVENTORY,
      undefined,
      freshGroups,
    );
    const freshRightGrp = freshGroups.get("grp-right");
    expect(freshRightGrp).toBeTruthy();
    expect(freshRightGrp).not.toBe("grp-right");

    const replayBodies: CreateReplayBody[] = [];
    const api = makeApi(replayBodies);
    const instanceManager = new PaneInstanceManager(new GpuContextLeasePool(2));
    const playbackManager = new PlaybackManager(api, "ud02-grp");

    const { unmount } = render(
      <VisualizationPaneView
        pane={reconstructed[0]}
        clientId="ud02-grp"
        api={api}
        instanceManager={instanceManager}
        playbackManager={playbackManager}
        markerChannel={null}
        inventory={INVENTORY}
        pluginChoices={[
          { pluginId: "butterchurn", displayName: "Butterchurn" },
        ]}
        visible
        onUpdatePane={NOOP}
        onDuplicate={NOOP}
        onClose={NOOP}
        onInventoryDirty={NOOP}
      />,
    );

    await waitFor(() => {
      expect(replayBodies).toHaveLength(2);
    });
    expect(
      replayBodies.find((b) => b.pane_id === "bc-grp:cap:cap-b"),
    ).toMatchObject({
      capture_id: "cap-b",
      group_id: freshRightGrp,
      member_offset_sec: 2.5,
      loop: false,
      speed: 1.5,
    });

    const resaved = buildExperimentSpec(
      "Grouped Resaved",
      "",
      reconstructed,
      {},
      INVENTORY,
    );
    expect(resaved.logicalPlaybackGroups).toHaveLength(1);
    expect(resaved.logicalPlaybackGroups[0]).toMatchObject({
      logicalGroupId: freshRightGrp,
      loop: false,
      speed: 1.5,
    });
    expect(resaved.logicalPlaybackGroups[0].members[0].memberOffsetSec).toBe(
      2.5,
    );

    unmount();
    await playbackManager.dispose();
    instanceManager.dispose();
  });
});
