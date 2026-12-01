// @vitest-environment jsdom
/**
 * Cycle 015 / UD-02 F24 cross-capture regression:
 * Different captures (cap-a [10..30s] and cap-b [35..55s]) keep independent starting
 * origins (A10/B35 -> A15/B40 on +5s seek), propagate pause/restart/speed uniformly
 * across all inputs, disclose non-original rates & per-input markers/metadata +
 * cross-recording `not shared_clock` caveat in ⓘ, and release all leases on unmount.
 */

import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { useCallback, useState } from "react";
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
import {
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
      return Promise.resolve({
        playback_id: `pb-${String(seq + 1)}`,
        group_id: body.group_id ?? null,
        stream_output_key: `replay:${body.capture_id}:pb-${String(seq + 1)}`,
        lease_id: nextLease("lease-pb"),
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
        instance_key: `inst-${String(seq + 1)}`,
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

function PaneHarness(
  props: Readonly<{
    initial: WorkspacePaneModel;
    api: VisualizationApi;
    instanceManager: PaneInstanceManager;
    playbackManager: PlaybackManager;
    markerChannel: MarkerOverlayChannel;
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
      clientId="ud02-cross"
      api={props.api}
      instanceManager={props.instanceManager}
      playbackManager={props.playbackManager}
      markerChannel={props.markerChannel}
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

describe("F24 / UD-02: different-capture origins, uniform transport, and ⓘ traceability", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("runs cap-a [10..30s] and cap-b [35..55s] independently, seeks A15/B40, pauses/restarts/speeds uniformly, exposes ⓘ traceability, and releases leases", async () => {
    ensureBuiltinPluginsRegistered();
    const spec: ExperimentSpec = {
      experimentSchemaVersion: 1,
      name: "UD-02 Cross-Capture",
      description: "Different captures A10/B35",
      logicalSources: [
        {
          logicalId: "S-a",
          kind: "capture",
          captureId: "cap-a",
          startSeconds: 10,
          endSeconds: 30,
          loop: true,
          speed: 1,
        },
        {
          logicalId: "S-b",
          kind: "capture",
          captureId: "cap-b",
          startSeconds: 35,
          endSeconds: 55,
          loop: true,
          speed: 1,
        },
      ],
      logicalPlaybackGroups: [],
      logicalTransforms: [],
      panes: [
        {
          paneId: "bc-cross",
          title: "Butterchurn Cross-Capture",
          pluginId: "butterchurn",
          pluginVersion: "1.0.0",
          configSchemaVersion: 1,
          pluginConfig: { presetName: "Preset Alpha" },
          presetId: "Preset Alpha",
          userSlotRefs: {
            left: {
              refKind: "source",
              logicalId: "S-a",
              outputId: "raw",
              projection: {
                channels: ["AF7"],
                aggregationKind: "single_channel",
              },
            },
            right: {
              refKind: "source",
              logicalId: "S-b",
              outputId: "raw",
              projection: {
                channels: ["AF8"],
                aggregationKind: "single_channel",
              },
            },
          },
          localPlayback: {
            loop: true,
            speed: 1,
            startSeconds: 10,
            endSeconds: 30,
            logicalGroupId: null,
          },
        },
      ],
      layout: {},
    };
    const record: ExperimentRecord = {
      id: "exp-cross",
      createdAt: "2026-12-01T00:00:00Z",
      updatedAt: "2026-12-01T00:00:00Z",
      spec,
      missingCaptureIds: [],
      markerDriftWarnings: [],
      unsupportedSchemaVersion: false,
    };
    const [pane] = reconstructPanesFromExperiment(record, INVENTORY);
    const tracked = createTrackedApi();
    const instanceManager = new PaneInstanceManager(new GpuContextLeasePool(2));
    const playbackManager = new PlaybackManager(tracked.api, "ud02-cross");
    const markerChannel = new MarkerOverlayChannel({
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

    const { getByTestId, unmount } = render(
      <PaneHarness
        initial={pane}
        api={tracked.api}
        instanceManager={instanceManager}
        playbackManager={playbackManager}
        markerChannel={markerChannel}
      />,
    );

    await waitFor(() => {
      expect(tracked.replayBodies).toHaveLength(2);
    });
    expect(
      tracked.replayBodies.find((b) => b.pane_id === "bc-cross"),
    ).toMatchObject({
      capture_id: "cap-a",
      start_seconds: 10,
      end_seconds: 30,
      speed: 1,
    });
    expect(
      tracked.replayBodies.find((b) => b.pane_id === "bc-cross:cap:cap-b"),
    ).toMatchObject({
      capture_id: "cap-b",
      start_seconds: 35,
      end_seconds: 55,
      speed: 1,
    });

    // Seek +5s playback delta -> A15 and B40
    fireEvent.change(getByTestId("pane-scrub-bc-cross"), {
      target: { value: "15" },
    });
    await waitFor(() => {
      const seeks = tracked.updateCalls.filter((c) => c.body.action === "seek");
      expect(seeks.some((c) => c.body.at_seconds === 15)).toBe(true);
      expect(seeks.some((c) => c.body.at_seconds === 40)).toBe(true);
    });

    // Pause, Restart, and Speed change apply uniformly to BOTH replays
    fireEvent.click(getByTestId("pane-pause-bc-cross"));
    fireEvent.click(getByTestId("pane-restart-bc-cross"));
    fireEvent.change(getByTestId("pane-speed-bc-cross"), {
      target: { value: "2" },
    });
    await waitFor(() => {
      expect(
        tracked.updateCalls.filter((c) => c.body.action === "pause").length,
      ).toBeGreaterThanOrEqual(2);
      expect(
        tracked.updateCalls.filter((c) => c.body.action === "restart").length,
      ).toBeGreaterThanOrEqual(2);
      expect(
        tracked.updateCalls.filter((c) => c.body.speed === 2).length,
      ).toBeGreaterThanOrEqual(2);
    });

    // Open ⓘ popover: both captures, markers, non-original 2x rate, and cross-recording caveat
    fireEvent.click(getByTestId("pane-info-btn-bc-cross"));
    await waitFor(() => {
      const pop = getByTestId("pane-info-popover-bc-cross").textContent;
      expect(pop).toContain("cap-a");
      expect(pop).toContain("cap-b");
      expect(pop).toContain("baseline-tag");
      expect(pop).toContain("event-peak");
      expect(pop).toContain("2x uniform");
      expect(pop).toContain("not shared_clock");
    });

    unmount();
    await waitFor(() => {
      expect(tracked.releasedLeases.length).toBeGreaterThanOrEqual(
        tracked.createdLeases.length,
      );
    });
    await playbackManager.dispose();
    instanceManager.dispose();
  });
});
