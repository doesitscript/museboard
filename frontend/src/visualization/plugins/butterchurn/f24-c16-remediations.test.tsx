// @vitest-environment jsdom
/**
 * Cycle 016 C16-A production-path regressions:
 * - Multi-branch upstream constraint preservation (rejects conflicting branch rate/window),
 * - Positive pane-owned derived synchronization without touching sibling producers,
 * - 3-slot runtime coordination (two secondary slots sharing one synchronized capture reader).
 */

import { cleanup, render, waitFor } from "@testing-library/react";
import { useCallback, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { VisualizationPaneView } from "../../components/VisualizationPaneView";
import { syncPaneBindings } from "../../components/pane-sync";
import type {
  AcquireLeaseBody,
  CreateReplayBody,
  CreateTransformBody,
  UpdateReplayBody,
  VisualizationApi,
  VisualizationPluginDescriptor,
  VisualizationSourcesInventory,
} from "../../contracts";
import type { WorkspacePaneModel } from "../../experiment-serializer";
import { GpuContextLeasePool } from "../../gpu-budget";
import { PaneInstanceManager } from "../../instance-manager";
import { evaluatePaneClockPlan } from "../../pane-clock-policy";
import { PlaybackManager } from "../../playback-manager";
import { TransformBinder } from "../../transform-binder";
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
      stream_output_key: "replay:cap-a:sib-wide",
      resource_kind: "replay",
      label: "Sibling Wide Replay",
      output_ids: { raw: "time_series" },
      units_by_output: { raw: "uV" },
      channels: ["TP9", "AF7", "AF8", "TP10"],
      capture_id: "cap-a",
      transform_id: null,
      transform_version: null,
      start_seconds: 0,
      end_seconds: 40,
      loop: true,
      speed: 1,
    },
    {
      stream_output_key: "replay:cap-a:branch2",
      resource_kind: "replay",
      label: "Branch 2 Replay",
      output_ids: { raw: "time_series" },
      units_by_output: { raw: "uV" },
      channels: ["TP9", "AF7", "AF8", "TP10"],
      capture_id: "cap-a",
      transform_id: null,
      transform_version: null,
      start_seconds: 45,
      end_seconds: 50,
      loop: true,
      speed: 2,
    },
    {
      stream_output_key: "tx:ts-wrap:sib",
      resource_kind: "transform",
      label: "Synthetic Time-Series Wrapper",
      output_ids: { filtered: "time_series" },
      units_by_output: { filtered: "uV" },
      channels: ["AF8"],
      capture_id: "cap-a",
      transform_id: "test_ts_filter",
      transform_version: "1.0.0",
      transform_params: { gain: 1 },
      input_bindings: {
        signal: {
          stream_output_key: "replay:cap-a:sib-wide",
          output_id: "raw",
          projection: { channels: ["AF8"], aggregationKind: "single_channel" },
        },
      },
    },
    {
      stream_output_key: "tx:multi-branch",
      resource_kind: "transform",
      label: "Synthetic Multi-Branch",
      output_ids: { out: "time_series" },
      units_by_output: { out: "uV" },
      channels: ["AF7"],
      capture_id: "cap-a",
      transform_id: "test_combine",
      transform_version: "1.0.0",
      transform_params: {},
      input_bindings: {
        a: {
          stream_output_key: "replay:cap-a:sib-wide",
          output_id: "raw",
          projection: { channels: ["AF7"], aggregationKind: "single_channel" },
        },
        b: {
          stream_output_key: "replay:cap-a:branch2",
          output_id: "raw",
          projection: { channels: ["AF8"], aggregationKind: "single_channel" },
        },
      },
    },
  ],
  playback_groups: [],
};

function createTrackedApi() {
  const replayBodies: CreateReplayBody[] = [];
  const transformBodies: CreateTransformBody[] = [];
  const updateCalls: { id: string; body: UpdateReplayBody }[] = [];
  let seq = 0;

  const api: VisualizationApi = {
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
    updateReplay: vi.fn((id: string, body: UpdateReplayBody) => {
      updateCalls.push({ id, body });
      return Promise.resolve({
        kind: "playback" as const,
        id,
        group_id: null,
        stream_epoch: 2,
        paused: body.action === "pause",
        loop: body.loop ?? true,
        speed: body.speed ?? 1,
        position_seconds: body.at_seconds ?? 0,
        member_ids: null,
      });
    }),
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
      transformBodies.push(body);
      return Promise.resolve({
        instance_key: `inst-${String(seq)}`,
        lease_id: `lease-tx-${String(seq)}`,
        stream_output_key: `tx:${body.transform_id}:owned-${String(seq)}`,
        output_ids: ["filtered"],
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
  return { api, replayBodies, transformBodies, updateCalls };
}

function PaneHost(
  props: Readonly<{
    initial: WorkspacePaneModel;
    api: VisualizationApi;
    instanceManager: PaneInstanceManager;
    playbackManager: PlaybackManager;
  }>,
) {
  const [pane, setPane] = useState(props.initial);
  const handleUpdate = useCallback(
    (_id: string, patch: Partial<WorkspacePaneModel>) => {
      setPane((prev) => ({ ...prev, ...patch }));
    },
    [],
  );
  return (
    <VisualizationPaneView
      pane={pane}
      clientId="c16-a"
      api={props.api}
      instanceManager={props.instanceManager}
      playbackManager={props.playbackManager}
      markerChannel={null}
      inventory={INVENTORY}
      pluginChoices={[{ pluginId: "butterchurn", displayName: "Butterchurn" }]}
      visible
      onUpdatePane={handleUpdate}
      onDuplicate={NOOP}
      onClose={NOOP}
      onInventoryDirty={NOOP}
    />
  );
}

function makeThreeSlotDescriptor(): VisualizationPluginDescriptor {
  return {
    pluginId: "test-3slot",
    pluginVersion: "1.0.0",
    contractVersion: 1,
    configSchemaVersion: 1,
    displayName: "Test 3-Slot",
    mode: "exploratory",
    userInputSlots: ["a", "b", "c"].map((id) => ({
      slotId: id,
      label: `Slot ${id.toUpperCase()}`,
      required: true,
      acceptedKinds: ["time_series"] as const,
      acceptedUnits: ["uV"] as const,
      channelArity: "single" as const,
      quickCycleEligible: true,
    })),
    deliverySlots: [],
    configFields: [],
    capabilities: {
      gpuContextKind: "none",
      gpuContextsRequired: 0,
      supportsFixedScaling: true,
      supportsDetrend: false,
      supportsDynamicNormalizationToggle: false,
      supportsSmoothingToggle: false,
      supportsPresetCatalog: false,
      supportsSeed: false,
      engineInternalEffects: [],
    },
    defaultConfig: () => ({}),
    validateConfig: () => ({}),
    resolveSubscriptions: () => [],
    createInstance: () => ({
      mount: () => Promise.resolve(),
      ingest: NOOP,
      render: NOOP,
      reset: NOOP,
      onBindingsChange: NOOP,
      onConfigChange: NOOP,
      onVisibilityChange: NOOP,
      resize: NOOP,
      describeMapping: () => [],
      dispose: NOOP,
    }),
  };
}

describe("C16-A: multi-branch constraints, pane-owned derived sync, and 3-slot runtime", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("rejects multi-branch transform with conflicting branch rate/window instead of taking only first branch", () => {
    const pane: WorkspacePaneModel = {
      paneId: "p-mb",
      title: "Multi-Branch",
      pluginId: "butterchurn",
      pluginConfig: {},
      sourceValue: "derived:tx:multi-branch|out",
      channelModeId: "AF7",
      loop: true,
      speed: 1,
      groupId: null,
    };
    const plan = evaluatePaneClockPlan(
      pane,
      [{ slotId: "signal", label: "Signal" }],
      INVENTORY,
    );
    expect(plan.compatible).toBe(false);
    expect(plan.error?.code).toBe("incompatible_playback_rate");
  });

  it("creates pane-owned derived transform bound to common [10,30] replay without touching sibling producer", async () => {
    ensureBuiltinPluginsRegistered();
    const { api, replayBodies, transformBodies, updateCalls } =
      createTrackedApi();
    const instanceManager = new PaneInstanceManager(new GpuContextLeasePool(2));
    const playbackManager = new PlaybackManager(api, "c16-a");
    const pane: WorkspacePaneModel = {
      paneId: "bc-drv",
      title: "Derived Sync",
      pluginId: "butterchurn",
      pluginConfig: { presetName: "Preset Alpha" },
      sourceValue: "capture:cap-a",
      channelModeId: "AF7",
      startSeconds: 10,
      endSeconds: 30,
      loop: true,
      speed: 1,
      groupId: null,
      secondarySlots: {
        right: {
          sourceValue: "derived:tx:ts-wrap:sib|filtered",
          channelModeId: "AF8",
        },
      },
    };
    const { unmount } = render(
      <PaneHost
        initial={pane}
        api={api}
        instanceManager={instanceManager}
        playbackManager={playbackManager}
      />,
    );

    await waitFor(() => {
      expect(transformBodies).toHaveLength(1);
    });
    expect(replayBodies[0]).toMatchObject({
      capture_id: "cap-a",
      start_seconds: 10,
      end_seconds: 30,
    });
    expect(transformBodies[0].transform_id).toBe("test_ts_filter");
    expect(transformBodies[0].input_bindings.signal.stream_output_key).toBe(
      "replay:cap-a:pb-1",
    );
    expect(updateCalls).toHaveLength(0);

    unmount();
    await playbackManager.dispose();
    instanceManager.dispose();
  });

  it("coordinates 3 runtime slots when two secondary slots share one capture", async () => {
    const threeApi = createTrackedApi();
    const pm3 = new PlaybackManager(threeApi.api, "c16-3slot");
    const im3 = new PaneInstanceManager(new GpuContextLeasePool(2));
    const binder3 = new TransformBinder(threeApi.api, "c16-3slot", "p3", {
      onSlotActivated: NOOP,
      onSlotDeactivated: NOOP,
      onProjectionSwapped: NOOP,
      onBindingsChange: NOOP,
      onBindingError: NOOP,
    });
    await syncPaneBindings({
      descriptor: makeThreeSlotDescriptor(),
      pane: {
        paneId: "p3",
        title: "3-Slot",
        pluginId: "test-3slot",
        pluginConfig: {},
        sourceValue: "capture:cap-b",
        channelModeId: "AF7",
        startSeconds: 5,
        endSeconds: 25,
        loop: true,
        speed: 1,
        groupId: null,
        secondarySlots: {
          b: {
            sourceValue: "capture:cap-a",
            channelModeId: "AF7",
            startSeconds: 10,
            endSeconds: 30,
          },
          c: {
            sourceValue: "capture:cap-a",
            channelModeId: "AF8",
            startSeconds: 20,
            endSeconds: 40,
          },
        },
      },
      binder: binder3,
      inventory: INVENTORY,
      playbackManager: pm3,
      markerChannel: null,
      instanceManager: im3,
      replayIdRef: { current: null },
      secondaryReplayIdsRef: { current: {} },
      isAlive: () => true,
      setIncompatibleError: NOOP,
      setMappingEntries: NOOP,
    });
    expect(threeApi.replayBodies).toHaveLength(2);
    expect(
      threeApi.replayBodies.find((b) => b.capture_id === "cap-a"),
    ).toMatchObject({ start_seconds: 20, end_seconds: 30 });
    await binder3.dispose();
    await pm3.dispose();
    im3.dispose();
  });
});
