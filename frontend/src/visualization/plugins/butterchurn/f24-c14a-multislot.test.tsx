// @vitest-environment jsdom
/**
 * Cycle 014 C14-A / F24 regressions: per-slot logical source/playback identity,
 * bounds, loop/speed, group/offset preservation through load, swap, bind, resave,
 * intentional sharing, channel-only edits, sibling isolation, and cleanup.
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
  LogicalPlaybackGroupSpec,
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
import { PlaybackManager } from "../../playback-manager";
import { ensureBuiltinPluginsRegistered } from "../builtin";

vi.mock("./runtime", () => ({
  loadButterchurnRuntime: () =>
    Promise.resolve({
      presets: {
        "Preset Alpha": { alpha: true },
        "Preset Beta": { beta: true },
      },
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
      sample_count: 4096,
      elapsed_seconds: 16,
      started_at: "2026-12-01T00:00:00Z",
      mode: "continuous",
      marker_ranges: [],
    },
  ],
  active_outputs: [],
  playback_groups: [],
};

const NOOP = () => undefined;
const UNUSED = () => Promise.reject(new Error("unused"));

function createTrackedApi() {
  const replayBodies: CreateReplayBody[] = [];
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
        capture_count: 1,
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
  return { api, replayBodies, createdLeases, releasedLeases };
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
  startSeconds: number,
  endSeconds: number,
  loop = true,
  speed = 1,
): LogicalSourceSpec {
  return {
    logicalId,
    kind: "capture",
    captureId: "cap-a",
    startSeconds,
    endSeconds,
    loop,
    speed,
  };
}

function buildDualSpec(opts: {
  readonly name: string;
  readonly sources: readonly LogicalSourceSpec[];
  readonly groups?: readonly LogicalPlaybackGroupSpec[];
  readonly paneId: string;
  readonly leftId: string;
  readonly rightId: string;
  readonly primaryLoop?: boolean;
  readonly primarySpeed?: number;
  readonly primaryStart?: number;
  readonly primaryEnd?: number;
  readonly withSibling?: boolean;
}): ExperimentSpec {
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
        loop: opts.primaryLoop ?? true,
        speed: opts.primarySpeed ?? 1,
        startSeconds: opts.primaryStart ?? 0,
        endSeconds: opts.primaryEnd ?? 2,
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
    logicalPlaybackGroups: opts.groups ?? [],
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
          clientId="c14a-client"
          api={props.api}
          instanceManager={props.instanceManager}
          playbackManager={props.playbackManager}
          markerChannel={null}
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
  const state = { latest: panes };
  const rendered = render(
    <MultiPaneHarness
      initialPanes={panes}
      api={tracked.api}
      instanceManager={instanceManager}
      playbackManager={playbackManager}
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

describe("F24 / C14-A: per-slot logical source/playback identity", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("keeps distinct same-capture windows separate through load, bind, resave, swap, channel-only edit, and cleanup", async () => {
    ensureBuiltinPluginsRegistered();
    const spec = buildDualSpec({
      name: "C14-A Distinct Windows",
      paneId: "bc-c14a",
      leftId: "S-left",
      rightId: "S-right",
      withSibling: true,
      sources: [
        capSrc("S-left", 0, 2, true, 1),
        capSrc("S-right", 10, 12, false, 2),
        capSrc("S-sib", 4, 6, true, 1),
      ],
    });
    const reconstructed = reconstructPanesFromExperiment(
      makeRecord("exp-c14a", spec),
      INVENTORY,
    );
    expect(reconstructed[0].secondarySlots?.right).toMatchObject({
      sourceValue: "capture:cap-a",
      channelModeId: "AF8",
      logicalSourceId: "S-right",
      startSeconds: 10,
      endSeconds: 12,
      loop: false,
      speed: 2,
    });

    const ctx = mountPanes(reconstructed, "c14a-client");
    await waitFor(() => {
      expect(ctx.replayBodies).toHaveLength(3);
    });
    expect(ctx.replayBodies.find((b) => b.pane_id === "bc-c14a")).toMatchObject(
      {
        capture_id: "cap-a",
        start_seconds: 0,
        end_seconds: 2,
        loop: true,
        speed: 1,
      },
    );
    expect(
      ctx.replayBodies.find((b) => b.pane_id === "bc-c14a:right"),
    ).toMatchObject({
      capture_id: "cap-a",
      start_seconds: 10,
      end_seconds: 12,
      loop: false,
      speed: 2,
    });

    const resaved = buildExperimentSpec(
      "Resaved",
      "",
      ctx.state.latest,
      {},
      INVENTORY,
    );
    const bcSaved = resaved.panes.find((p) => p.paneId === "bc-c14a");
    expect(bcSaved?.userSlotRefs.left?.logicalId).not.toBe(
      bcSaved?.userSlotRefs.right?.logicalId,
    );
    expect(
      resaved.logicalSources.find(
        (s) => s.logicalId === bcSaved?.userSlotRefs.right?.logicalId,
      ),
    ).toMatchObject({
      startSeconds: 10,
      endSeconds: 12,
      loop: false,
      speed: 2,
    });

    fireEvent.click(ctx.getByTestId("pane-swap-slots-bc-c14a"));
    await waitFor(() => {
      const active = ctx.playbackManager.listReplays();
      expect(
        active.some((r) => r.paneId === "bc-c14a" && r.startSeconds === 10),
      ).toBe(true);
      expect(
        active.some(
          (r) => r.paneId === "bc-c14a:right" && r.startSeconds === 0,
        ),
      ).toBe(true);
    });
    expect(ctx.replayBodies).toHaveLength(5);
    expect(ctx.replayBodies.filter((b) => b.pane_id === "sib-1")).toHaveLength(
      1,
    );

    const leasesBeforeCh = ctx.createdLeases.length;
    fireEvent.change(ctx.getByTestId("pane-channel-bc-c14a"), {
      target: { value: "TP9" },
    });
    await waitFor(() => {
      expect(ctx.state.latest[0].channelModeId).toBe("TP9");
    });
    expect(ctx.replayBodies).toHaveLength(5);
    expect(ctx.createdLeases).toHaveLength(leasesBeforeCh);

    ctx.unmount();
    await waitFor(() => {
      expect(ctx.releasedLeases.length).toBeGreaterThanOrEqual(
        ctx.createdLeases.length,
      );
    });
    await ctx.teardown();
  });
});

describe("F24 / C14-A: intentional sharing and grouped secondary slots", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("preserves intentional sharing when left and right reference the same logicalSourceId", async () => {
    ensureBuiltinPluginsRegistered();
    const spec = buildDualSpec({
      name: "Shared Source",
      paneId: "bc-shared",
      leftId: "S-shared",
      rightId: "S-shared",
      primaryStart: 1,
      primaryEnd: 3,
      primarySpeed: 1.5,
      sources: [capSrc("S-shared", 1, 3, true, 1.5)],
    });
    const ctx = mountPanes(
      reconstructPanesFromExperiment(makeRecord("exp-shared", spec), INVENTORY),
      "c14a-shared",
    );
    await waitFor(() => {
      expect(ctx.replayBodies).toHaveLength(1);
    });
    expect(ctx.replayBodies[0]).toMatchObject({
      pane_id: "bc-shared",
      start_seconds: 1,
      end_seconds: 3,
      loop: true,
      speed: 1.5,
    });
    const resaved = buildExperimentSpec(
      "Shared Resaved",
      "",
      ctx.state.latest,
      {},
      INVENTORY,
    );
    expect(resaved.logicalSources).toHaveLength(1);
    expect(resaved.panes[0].userSlotRefs.left?.logicalId).toBe(
      resaved.panes[0].userSlotRefs.right?.logicalId,
    );
    await ctx.teardown();
  });
});
