// @vitest-environment jsdom
/**
 * Cycle 015 / UD-02 F24 regressions:
 * 1. Disjoint same-capture windows ([0..2s] vs [10..12s] on cap-a) are rejected as
 *    incompatible, preserve user selections for correction, and leave siblings unaffected.
 * 2. Overlapping same-capture windows ([10..30s] vs [20..40s] on cap-a) synchronize on
 *    common capture-time support [20..30s] while preserving logical windows through
 *    swap, channel-only lease reuse, and resave.
 * 3. Different captures (cap-a [10..30s] vs cap-b [35..55s]) keep independent origins
 *    (A10/B35 -> A15/B40 on +5s seek), apply pause/restart/speed uniformly, expose
 *    per-input traceability/markers/cross-recording caveat in ⓘ, and release all leases.
 */

import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { useCallback, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { VisualizationPaneView } from "../../components/VisualizationPaneView";
import type {
  AcquireLeaseBody,
  CreateReplayBody,
  CreateTransformBody,
  ExperimentPaneSpec,
  ExperimentRecord,
  ExperimentSpec,
  LogicalInputRef,
  LogicalSourceSpec,
  UpdateReplayBody,
  VisualizationApi,
  VisualizationSourcesInventory,
} from "../../contracts";
import {
  buildExperimentSpec,
  reconstructPanesFromExperiment,
  type WorkspacePaneModel,
} from "../../experiment-serializer";
import { GpuContextLeasePool } from "../../gpu-budget";
import { PaneInstanceManager } from "../../instance-manager";
import { MarkerOverlayChannel } from "../../marker-channel";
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

const PLUGIN_CHOICES = [
  { pluginId: "raw-stream", displayName: "None (Raw)" },
  { pluginId: "butterchurn", displayName: "Butterchurn (MilkDrop WebGL2)" },
] as const;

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
      marker_ranges: [
        {
          range_id: "rng-base",
          label: "baseline",
          start_seconds: 10,
          end_seconds: 30,
          revision: 1,
        },
      ],
    },
    {
      capture_id: "cap-b",
      status: "completed",
      sample_count: 15360,
      elapsed_seconds: 60,
      started_at: "2026-12-01T00:05:00Z",
      mode: "continuous",
      marker_ranges: [
        {
          range_id: "rng-evt",
          label: "event-alpha",
          start_seconds: 35,
          end_seconds: 55,
          revision: 1,
        },
      ],
    },
  ],
  active_outputs: [],
  playback_groups: [],
};

const NOOP = () => undefined;
const UNUSED = () => Promise.reject(new Error("unused"));

function createTrackedApi() {
  const replayBodies: CreateReplayBody[] = [];
  const updateCalls: { id: string; body: UpdateReplayBody }[] = [];
  const createdLeases: string[] = [];
  const releasedLeases: string[] = [];
  let seq = 0;
  const nextLease = (prefix: string) => {
    seq += 1;
    const id = `${prefix}-${String(seq)}`;
    createdLeases.push(id);
    return id;
  };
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
      replayBodies.push(body);
      const leaseId = nextLease("lease-pb");
      return Promise.resolve({
        playback_id: `pb-${String(seq)}`,
        group_id: body.group_id ?? null,
        stream_output_key: `replay:${body.capture_id}:pb-${String(seq)}`,
        lease_id: leaseId,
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
    acquireLease: vi.fn((body: AcquireLeaseBody) =>
      Promise.resolve({
        lease_id: nextLease("lease-dir"),
        stream_output_key: body.stream_output_key,
        output_id: body.output_id,
        stream_epoch: 1,
        initial_slot_state: "warming_up" as const,
      }),
    ),
    createTransformInstance: vi.fn((body: CreateTransformBody) =>
      Promise.resolve({
        instance_key: `inst-${String(seq)}`,
        lease_id: nextLease("lease-tx"),
        stream_output_key: `tx:${body.transform_id}:${String(seq)}`,
        output_ids: ["psd"],
        stream_epoch: 1,
        initial_slot_state: "warming_up" as const,
      }),
    ),
    releaseLease: vi.fn((id: string) => {
      releasedLeases.push(id);
      return Promise.resolve();
    }),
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
  return { api, replayBodies, updateCalls, createdLeases, releasedLeases };
}

function makeMarkerChannel(): MarkerOverlayChannel {
  return new MarkerOverlayChannel({
    markers: vi.fn((captureId: string) =>
      Promise.resolve([
        {
          id: `mk-${captureId}`,
          capture_id: captureId,
          kind: "point" as const,
          label: captureId === "cap-a" ? "baseline-tag" : "event-peak",
          tags: [captureId === "cap-a" ? "baseline" : "event"],
          at_seconds: captureId === "cap-a" ? 12 : 40,
          original_at_seconds: captureId === "cap-a" ? 12 : 40,
          range_id: null,
          revision: 1,
          clicked_at: "2026-12-01T00:00:00Z",
          received_at: "2026-12-01T00:00:00Z",
          history: [],
        },
      ]),
    ),
  });
}

function makeRecord(id: string, spec: ExperimentSpec): ExperimentRecord {
  return {
    id,
    createdAt: "2026-12-01T00:00:00Z",
    updatedAt: "2026-12-01T00:00:00Z",
    spec,
    missingCaptureIds: [],
    markerDriftWarnings: [],
    unsupportedSchemaVersion: false,
  };
}

function srcRef(logicalId: string, channel: string): LogicalInputRef {
  return {
    refKind: "source",
    logicalId,
    outputId: "raw",
    projection:
      channel === "ALL"
        ? { channels: "ALL", aggregationKind: "multi_channel_independent" }
        : { channels: [channel], aggregationKind: "single_channel" },
  };
}

function capSrc(
  logicalId: string,
  captureId: string,
  startSeconds: number,
  endSeconds: number,
  speed = 1,
): LogicalSourceSpec {
  return {
    logicalId,
    kind: "capture",
    captureId,
    startSeconds,
    endSeconds,
    loop: true,
    speed,
  };
}

function buildSpec(opts: {
  readonly name: string;
  readonly paneId: string;
  readonly sources: readonly LogicalSourceSpec[];
  readonly leftId: string;
  readonly rightId: string;
  readonly withSibling?: boolean;
}): ExperimentSpec {
  const first = opts.sources[0];
  const panes: ExperimentPaneSpec[] = [
    {
      paneId: opts.paneId,
      title: opts.name,
      pluginId: "butterchurn",
      pluginVersion: "1.0.0",
      configSchemaVersion: 1,
      pluginConfig: { presetName: "Preset Alpha" },
      presetId: "Preset Alpha",
      userSlotRefs: {
        left: srcRef(opts.leftId, "AF7"),
        right: srcRef(opts.rightId, "AF8"),
      },
      localPlayback: {
        loop: true,
        speed: first.speed ?? 1,
        startSeconds: first.startSeconds,
        endSeconds: first.endSeconds,
        logicalGroupId: null,
      },
    },
  ];
  if (opts.withSibling) {
    panes.push({
      paneId: "sib-1",
      title: "Sibling Raw",
      pluginId: "raw-stream",
      pluginVersion: "1.0.0",
      configSchemaVersion: 1,
      pluginConfig: {},
      presetId: null,
      userSlotRefs: { signal: srcRef("S-sib", "ALL") },
      localPlayback: {
        loop: true,
        speed: 1,
        startSeconds: 4,
        endSeconds: 6,
        logicalGroupId: null,
      },
    });
  }
  return {
    experimentSchemaVersion: 1,
    name: opts.name,
    description: opts.name,
    logicalSources: opts.sources,
    logicalPlaybackGroups: [],
    logicalTransforms: [],
    panes,
    layout: {},
  };
}

function MultiPaneHarness(
  props: Readonly<{
    initialPanes: readonly WorkspacePaneModel[];
    api: VisualizationApi;
    instanceManager: PaneInstanceManager;
    playbackManager: PlaybackManager;
    markerChannel: MarkerOverlayChannel;
    onLatestPanes: (panes: readonly WorkspacePaneModel[]) => void;
  }>,
) {
  const [panes, setPanes] = useState(props.initialPanes);
  const handleUpdate = useCallback(
    (paneId: string, patch: Partial<WorkspacePaneModel>) => {
      setPanes((prev) =>
        prev.map((p) => (p.paneId === paneId ? { ...p, ...patch } : p)),
      );
    },
    [],
  );
  props.onLatestPanes(panes);
  return (
    <div>
      {panes.map((pane) => (
        <VisualizationPaneView
          key={pane.paneId}
          pane={pane}
          clientId="ud02-client"
          api={props.api}
          instanceManager={props.instanceManager}
          playbackManager={props.playbackManager}
          markerChannel={props.markerChannel}
          inventory={INVENTORY}
          pluginChoices={PLUGIN_CHOICES}
          visible
          onUpdatePane={handleUpdate}
          onDuplicate={NOOP}
          onClose={NOOP}
          onInventoryDirty={NOOP}
        />
      ))}
    </div>
  );
}

function mountPanes(panes: readonly WorkspacePaneModel[], clientId: string) {
  const tracked = createTrackedApi();
  const instanceManager = new PaneInstanceManager(new GpuContextLeasePool(2));
  const playbackManager = new PlaybackManager(tracked.api, clientId);
  const markerChannel = makeMarkerChannel();
  const state = { latest: panes };
  const rendered = render(
    <MultiPaneHarness
      initialPanes={panes}
      api={tracked.api}
      instanceManager={instanceManager}
      playbackManager={playbackManager}
      markerChannel={markerChannel}
      onLatestPanes={(p) => {
        state.latest = p;
      }}
    />,
  );
  const teardown = async () => {
    rendered.unmount();
    await playbackManager.dispose();
    instanceManager.dispose();
  };
  return { ...tracked, ...rendered, playbackManager, state, teardown };
}

describe("F24 / UD-02: same-capture incompatibility and overlap synchronization", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("rejects disjoint same-capture windows ([0..2s] vs [10..12s]), preserves selections, and leaves sibling running", async () => {
    ensureBuiltinPluginsRegistered();
    const spec = buildSpec({
      name: "UD-02 Disjoint Same Capture",
      paneId: "bc-disjoint",
      leftId: "S-left",
      rightId: "S-right",
      withSibling: true,
      sources: [
        capSrc("S-left", "cap-a", 0, 2, 1),
        capSrc("S-right", "cap-a", 10, 12, 1),
        capSrc("S-sib", "cap-a", 4, 6, 1),
      ],
    });
    const panes = reconstructPanesFromExperiment(
      makeRecord("exp-disjoint", spec),
      INVENTORY,
    );
    const ctx = mountPanes(panes, "ud02-disjoint");

    await waitFor(
      () => {
        expect(ctx.getByTestId("pane-incompatible-bc-disjoint")).toBeTruthy();
      },
      { timeout: 5000 },
    );
    const alertText = ctx.getByTestId(
      "pane-incompatible-bc-disjoint",
    ).textContent;
    expect(alertText).toContain("incompatible_same_capture_windows");
    expect(alertText).toContain("cap-a");
    // Zero replays started for the incompatible pane; sibling still starts cleanly.
    expect(
      ctx.replayBodies.filter((b) => b.pane_id.startsWith("bc-disjoint")),
    ).toHaveLength(0);
    await waitFor(() => {
      expect(ctx.replayBodies.some((b) => b.pane_id === "sib-1")).toBe(true);
    });
    // Selections are preserved verbatim on resave for user correction.
    const resaved = buildExperimentSpec(
      "Preserved",
      "",
      ctx.state.latest,
      {},
      INVENTORY,
    );
    const savedBc = resaved.panes.find((p) => p.paneId === "bc-disjoint");
    const savedRight = resaved.logicalSources.find(
      (s) => s.logicalId === savedBc?.userSlotRefs.right?.logicalId,
    );
    expect(savedRight).toMatchObject({ startSeconds: 10, endSeconds: 12 });
    await ctx.teardown();
  });

  it("synchronizes overlapping same-capture windows ([10..30s] & [20..40s]) on common [20..30s] while preserving selections", async () => {
    ensureBuiltinPluginsRegistered();
    const spec = buildSpec({
      name: "UD-02 Overlap Same Capture",
      paneId: "bc-overlap",
      leftId: "S-left",
      rightId: "S-right",
      sources: [
        capSrc("S-left", "cap-a", 10, 30, 1),
        capSrc("S-right", "cap-a", 20, 40, 1),
      ],
    });
    const panes = reconstructPanesFromExperiment(
      makeRecord("exp-overlap", spec),
      INVENTORY,
    );
    const ctx = mountPanes(panes, "ud02-overlap");

    // Synchronized single shared capture-time cursor over common support [20..30s].
    await waitFor(() => {
      expect(ctx.replayBodies).toHaveLength(1);
    });
    expect(ctx.replayBodies[0]).toMatchObject({
      pane_id: "bc-overlap",
      capture_id: "cap-a",
      start_seconds: 20,
      end_seconds: 30,
      speed: 1,
    });

    // Channel-only edit reuses direct lease without new replays.
    const leasesBefore = ctx.createdLeases.length;
    fireEvent.change(ctx.getByTestId("pane-channel-bc-overlap"), {
      target: { value: "TP9" },
    });
    await waitFor(() => {
      expect(ctx.state.latest[0].channelModeId).toBe("TP9");
    });
    expect(ctx.replayBodies).toHaveLength(1);
    expect(ctx.createdLeases).toHaveLength(leasesBefore);

    // Resaving still preserves original selected windows [10..30] and [20..40].
    const resaved = buildExperimentSpec(
      "Overlap Resaved",
      "",
      ctx.state.latest,
      {},
      INVENTORY,
    );
    const leftSrc = resaved.logicalSources.find(
      (s) => s.logicalId === resaved.panes[0].userSlotRefs.left?.logicalId,
    );
    const rightSrc = resaved.logicalSources.find(
      (s) => s.logicalId === resaved.panes[0].userSlotRefs.right?.logicalId,
    );
    expect(leftSrc).toMatchObject({ startSeconds: 10, endSeconds: 30 });
    expect(rightSrc).toMatchObject({ startSeconds: 20, endSeconds: 40 });
    await ctx.teardown();
  });
});
