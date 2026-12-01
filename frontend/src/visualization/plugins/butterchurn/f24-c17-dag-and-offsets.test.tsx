/**
 * C17-A regressions:
 * - Order-independent pane-owned capture clocks & topological nested DAG
 *   reconstruction (swapped derived primary, all-derived inputs, nested
 *   gain7 -> gain3 preserving output_id/params/projections)
 * - Partial missing upstream branch propagation (`timingUnmappable` + reject)
 * - Immediate obsolete owned lease release on fallback/replacement & cancel
 */

import { afterEach, describe, expect, it, vi } from "vitest";
import type {
  ActiveOutputInventory,
  CreateReplayBody,
  CreateTransformBody,
  UpdateReplayBody,
  UserSlotBinding,
  VisualizationApi,
  VisualizationSourcesInventory,
} from "../../contracts";
import type { WorkspacePaneModel } from "../../experiment-serializer";
import type { PaneInstanceManager } from "../../instance-manager";
import { evaluatePaneClockPlan } from "../../pane-clock-policy";
import { PlaybackManager } from "../../playback-manager";
import type { TransformBinder } from "../../transform-binder";
import {
  syncPaneBindings,
  type OwnedDerivedLease,
} from "../../components/pane-sync";
import { butterchurnPlugin as BUTTERCHURN_PLUGIN } from "./index";

const SLOTS = BUTTERCHURN_PLUGIN.userInputSlots;

export function makeC17Inventory(): VisualizationSourcesInventory {
  const outputs: ActiveOutputInventory[] = [
    {
      stream_output_key: "replay:sib-a",
      resource_kind: "replay",
      label: "Sibling Capture A",
      output_ids: { raw: "time_series" },
      units_by_output: { raw: "uV" },
      channels: ["TP9", "AF7", "AF8", "TP10"],
      capture_id: "cap-a",
      transform_id: null,
      transform_version: null,
      start_seconds: 0,
      end_seconds: 40,
      speed: 1,
      loop: true,
      member_offset_sec: 0,
    },
    {
      stream_output_key: "tx:gain7",
      resource_kind: "transform",
      label: "Gain 7",
      output_ids: { filtered: "time_series" },
      units_by_output: { filtered: "uV" },
      channels: ["AF7", "AF8"],
      capture_id: "cap-a",
      transform_id: "test_gain",
      transform_version: "1.0.0",
      transform_params: { gain: 7 },
      input_bindings: {
        signal: {
          stream_output_key: "replay:sib-a",
          output_id: "raw",
          projection: {
            channels: ["AF8"],
            aggregationKind: "single_channel",
          },
        },
      },
    },
    {
      stream_output_key: "tx:gain3",
      resource_kind: "transform",
      label: "Gain 3 Nested",
      output_ids: { filtered: "time_series" },
      units_by_output: { filtered: "uV" },
      channels: ["AF7", "AF8"],
      capture_id: "cap-a",
      transform_id: "test_gain",
      transform_version: "1.0.0",
      transform_params: { gain: 3 },
      input_bindings: {
        signal: {
          stream_output_key: "tx:gain7",
          output_id: "filtered",
          projection: {
            channels: ["AF8"],
            aggregationKind: "single_channel",
          },
        },
      },
    },
    {
      stream_output_key: "tx:opaque-b",
      resource_kind: "transform",
      label: "Opaque Derived B",
      output_ids: { filtered: "time_series" },
      units_by_output: { filtered: "uV" },
      channels: ["AF8"],
      capture_id: "cap-b",
      transform_id: null,
      transform_version: null,
    },
    {
      stream_output_key: "tx:partial-missing",
      resource_kind: "transform",
      label: "Partial Missing Branch",
      output_ids: { filtered: "time_series" },
      units_by_output: { filtered: "uV" },
      channels: ["AF8"],
      capture_id: "cap-a",
      transform_id: "test_mix",
      transform_version: "1.0.0",
      transform_params: {},
      input_bindings: {
        a: {
          stream_output_key: "replay:sib-a",
          output_id: "raw",
          projection: { channels: ["AF7"], aggregationKind: "single_channel" },
        },
        b: {
          stream_output_key: "missing:upstream",
          output_id: "raw",
          projection: { channels: ["AF8"], aggregationKind: "single_channel" },
        },
      },
    },
  ];
  return {
    live: null,
    captures: [
      {
        capture_id: "cap-a",
        mode: "continuous",
        status: "stopped",
        sample_count: 15360,
        elapsed_seconds: 60,
        started_at: "2026-12-01T00:00:00Z",
        marker_ranges: [],
      },
      {
        capture_id: "cap-b",
        mode: "continuous",
        status: "stopped",
        sample_count: 15360,
        elapsed_seconds: 60,
        started_at: "2026-12-01T00:00:00Z",
        marker_ranges: [],
      },
    ],
    active_outputs: outputs,
    playback_groups: [],
  };
}

export function makeC17Harness(
  options: { readonly onCreateTransformDelay?: () => Promise<void> } = {},
) {
  let seq = 0;
  const replays: CreateReplayBody[] = [];
  const transforms: CreateTransformBody[] = [];
  const releases: string[] = [];
  const controls: { readonly id: string; readonly body: UpdateReplayBody }[] =
    [];
  const reconciled: (readonly UserSlotBinding[])[] = [];

  const api: VisualizationApi = {
    status: vi.fn(),
    sources: vi.fn(() => Promise.resolve(makeC17Inventory())),
    acquireLease: vi.fn(),
    createReplay: vi.fn((body: CreateReplayBody) => {
      seq += 1;
      replays.push(body);
      return Promise.resolve({
        lease_id: `lease-raw-${String(seq)}`,
        playback_id: `pb-${String(seq)}`,
        stream_output_key: `owned:raw-${String(seq)}`,
        output_ids: ["raw"],
        stream_epoch: 1,
        initial_slot_state: "ready" as const,
        group_id: body.group_id ?? null,
      });
    }),
    updateReplay: vi.fn((id: string, body: UpdateReplayBody) => {
      controls.push({ id, body });
      return Promise.resolve({
        kind: "playback" as const,
        id,
        action: body.action,
        loop: body.loop ?? true,
        speed: body.speed ?? 1,
        paused: body.action === "pause",
        stream_epoch: 2,
        position_seconds: body.at_seconds ?? 0,
        group_id: null,
        member_ids: [],
      });
    }),
    createTransformInstance: vi.fn(async (body: CreateTransformBody) => {
      if (options.onCreateTransformDelay) {
        await options.onCreateTransformDelay();
      }
      seq += 1;
      transforms.push(body);
      return {
        lease_id: `lease-tx-${String(seq)}`,
        stream_output_key: `owned:tx-${String(seq)}`,
        output_ids: ["filtered"],
        stream_epoch: 1,
        initial_slot_state: "ready" as const,
        instance_key: `inst-${String(seq)}`,
      };
    }),
    releaseLease: vi.fn((leaseId: string) => {
      releases.push(leaseId);
      return Promise.resolve();
    }),
    listExperiments: vi.fn(() => Promise.resolve([])),
    getExperiment: vi.fn(),
    createExperiment: vi.fn(),
    updateExperiment: vi.fn(),
    deleteExperiment: vi.fn(),
    duplicateExperiment: vi.fn(),
    exportExperimentUrl: vi.fn(() => "/api/experiments/export"),
    importExperiment: vi.fn(),
    subscribeStream: vi.fn(() => () => undefined),
  };

  const binder = {
    reconcile: vi.fn((reqs: readonly UserSlotBinding[]) => {
      reconciled.push(reqs);
      return Promise.resolve();
    }),
    dispose: vi.fn(() => Promise.resolve()),
  } as unknown as TransformBinder;

  const instanceManager = {
    setConfig: vi.fn(),
    setMarkers: vi.fn(),
    getInstance: vi.fn(() => null),
  } as unknown as PaneInstanceManager;

  const playbackManager = new PlaybackManager(api, "c17-client");
  return {
    api,
    binder,
    instanceManager,
    playbackManager,
    replays,
    transforms,
    releases,
    controls,
    reconciled,
  };
}

export function makeC17Pane(
  overrides: Partial<WorkspacePaneModel> = {},
): WorkspacePaneModel {
  return {
    paneId: "bc-c17",
    title: "Butterchurn C17",
    pluginId: "butterchurn",
    sourceValue: "capture:cap-a",
    channelModeId: "AF7",
    pluginConfig: { presetName: "Flexi - predator" },
    loop: true,
    speed: 1,
    groupId: null,
    startSeconds: 10,
    endSeconds: 30,
    secondarySlots: {
      right: {
        sourceValue: "derived:tx:gain7|filtered",
        channelModeId: "AF8",
      },
    },
    ...overrides,
  };
}

describe("C17-A: order-independent DAG ownership and nested reconstruction", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("owns replay and transform identically when derived is swapped into primary or all slots are derived", async () => {
    const inv = makeC17Inventory();
    const hSwapped = makeC17Harness();
    const swappedReplay = { current: null as string | null };
    await syncPaneBindings({
      descriptor: BUTTERCHURN_PLUGIN,
      pane: makeC17Pane({
        sourceValue: "derived:tx:gain7|filtered",
        channelModeId: "AF8",
        startSeconds: undefined,
        endSeconds: undefined,
        secondarySlots: {
          right: {
            sourceValue: "capture:cap-a",
            channelModeId: "AF7",
            startSeconds: 10,
            endSeconds: 30,
          },
        },
      }),
      binder: hSwapped.binder,
      api: hSwapped.api,
      clientId: "c17-client",
      inventory: inv,
      playbackManager: hSwapped.playbackManager,
      markerChannel: null,
      instanceManager: hSwapped.instanceManager,
      replayIdRef: swappedReplay,
      secondaryReplayIdsRef: { current: {} },
      derivedOwnedLeasesRef: { current: {} },
      isAlive: () => true,
      setIncompatibleError: vi.fn(),
      setMappingEntries: vi.fn(),
    });
    expect(hSwapped.replays).toHaveLength(1);
    expect(hSwapped.transforms).toHaveLength(1);
    expect(hSwapped.controls).toEqual([]);
    expect(swappedReplay.current).toBe("pb-1");
    expect(hSwapped.reconciled[0].map((r) => r.streamOutputKey)).toEqual([
      "owned:tx-2",
      "owned:raw-1",
    ]);

    const hBoth = makeC17Harness();
    const bothReplay = { current: null as string | null };
    await syncPaneBindings({
      descriptor: BUTTERCHURN_PLUGIN,
      pane: makeC17Pane({
        sourceValue: "derived:tx:gain7|filtered",
        channelModeId: "AF7",
        startSeconds: undefined,
        endSeconds: undefined,
        secondarySlots: {
          right: {
            sourceValue: "derived:tx:gain7|filtered",
            channelModeId: "AF8",
          },
        },
      }),
      binder: hBoth.binder,
      api: hBoth.api,
      clientId: "c17-client",
      inventory: inv,
      playbackManager: hBoth.playbackManager,
      markerChannel: null,
      instanceManager: hBoth.instanceManager,
      replayIdRef: bothReplay,
      secondaryReplayIdsRef: { current: {} },
      derivedOwnedLeasesRef: { current: {} },
      isAlive: () => true,
      setIncompatibleError: vi.fn(),
      setMappingEntries: vi.fn(),
    });
    expect(hBoth.replays).toHaveLength(1);
    expect(hBoth.transforms).toHaveLength(1);
    expect(bothReplay.current).toBe("pb-1");
    expect(hBoth.reconciled[0].map((r) => r.streamOutputKey)).toEqual([
      "owned:tx-2",
      "owned:tx-2",
    ]);
  });

  it("reconstructs nested derived DAG topologically (gain7 -> gain3) preserving output_ids and params", async () => {
    const h = makeC17Harness();
    await syncPaneBindings({
      descriptor: BUTTERCHURN_PLUGIN,
      pane: makeC17Pane({
        secondarySlots: {
          right: {
            sourceValue: "derived:tx:gain3|filtered",
            channelModeId: "AF8",
          },
        },
      }),
      binder: h.binder,
      api: h.api,
      clientId: "c17-client",
      inventory: makeC17Inventory(),
      playbackManager: h.playbackManager,
      markerChannel: null,
      instanceManager: h.instanceManager,
      replayIdRef: { current: null },
      secondaryReplayIdsRef: { current: {} },
      derivedOwnedLeasesRef: { current: {} },
      isAlive: () => true,
      setIncompatibleError: vi.fn(),
      setMappingEntries: vi.fn(),
    });
    expect(h.replays).toHaveLength(1);
    expect(h.transforms).toHaveLength(2);
    expect(h.transforms[0]).toMatchObject({
      transform_id: "test_gain",
      params: { gain: 7 },
      input_bindings: {
        signal: { stream_output_key: "owned:raw-1", output_id: "raw" },
      },
    });
    expect(h.transforms[1]).toMatchObject({
      transform_id: "test_gain",
      params: { gain: 3 },
      input_bindings: {
        signal: { stream_output_key: "owned:tx-2", output_id: "filtered" },
      },
    });
  });
});

describe("C17-A: partial missing upstream branches and obsolete/cancel lease cleanup", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("rejects partial missing upstream metadata and releases obsolete/cancelled owned leases immediately", async () => {
    const inv = makeC17Inventory();
    const plan = evaluatePaneClockPlan(
      makeC17Pane({
        secondarySlots: {
          right: {
            sourceValue: "derived:tx:partial-missing|filtered",
            channelModeId: "AF8",
          },
        },
      }),
      SLOTS,
      inv,
    );
    expect(plan.compatible).toBe(false);
    expect(plan.error?.code).toBe("unmappable_upstream_timing");
    expect(plan.lineageBySlot.right.timingUnmappable).toBe(true);

    const h = makeC17Harness();
    const leases: { current: Record<string, OwnedDerivedLease | null> } = {
      current: {},
    };
    const replayRef = { current: null as string | null };
    const secReplays = { current: {} as Record<string, string | null> };
    await syncPaneBindings({
      descriptor: BUTTERCHURN_PLUGIN,
      pane: makeC17Pane(),
      binder: h.binder,
      api: h.api,
      clientId: "c17-client",
      inventory: inv,
      playbackManager: h.playbackManager,
      markerChannel: null,
      instanceManager: h.instanceManager,
      replayIdRef: replayRef,
      secondaryReplayIdsRef: secReplays,
      derivedOwnedLeasesRef: leases,
      isAlive: () => true,
      setIncompatibleError: vi.fn(),
      setMappingEntries: vi.fn(),
    });
    await syncPaneBindings({
      descriptor: BUTTERCHURN_PLUGIN,
      pane: makeC17Pane({
        secondarySlots: {
          right: {
            sourceValue: "derived:tx:opaque-b|filtered",
            channelModeId: "AF8",
          },
        },
      }),
      binder: h.binder,
      api: h.api,
      clientId: "c17-client",
      inventory: inv,
      playbackManager: h.playbackManager,
      markerChannel: null,
      instanceManager: h.instanceManager,
      replayIdRef: replayRef,
      secondaryReplayIdsRef: secReplays,
      derivedOwnedLeasesRef: leases,
      isAlive: () => true,
      setIncompatibleError: vi.fn(),
      setMappingEntries: vi.fn(),
    });
    expect(h.releases).toContain("lease-tx-2");
    expect(Object.keys(leases.current)).toHaveLength(0);

    let alive = true;
    const hCancel = makeC17Harness({
      onCreateTransformDelay: () => {
        alive = false;
        return Promise.resolve();
      },
    });
    const cancelLeases: {
      current: Record<string, OwnedDerivedLease | null>;
    } = { current: {} };
    await syncPaneBindings({
      descriptor: BUTTERCHURN_PLUGIN,
      pane: makeC17Pane(),
      binder: hCancel.binder,
      api: hCancel.api,
      clientId: "c17-client",
      inventory: inv,
      playbackManager: hCancel.playbackManager,
      markerChannel: null,
      instanceManager: hCancel.instanceManager,
      replayIdRef: { current: null },
      secondaryReplayIdsRef: { current: {} },
      derivedOwnedLeasesRef: cancelLeases,
      isAlive: () => alive,
      setIncompatibleError: vi.fn(),
      setMappingEntries: vi.fn(),
    });
    expect(hCancel.releases).toContain("lease-tx-2");
    expect(Object.keys(cancelLeases.current)).toHaveLength(0);
  });
});
