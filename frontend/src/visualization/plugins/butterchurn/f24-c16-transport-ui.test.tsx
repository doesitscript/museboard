// @vitest-environment jsdom
/**
 * Cycle 016 C16-B, C16-C, C16-D production-path regressions:
 * - C16-B: Authoritative primary scrubber with real incoming frames in both orders
 *   (A15/B40 -> scrubber stays 15 -> +1s seek sends A16/B41; B42/A17 -> A18/B43).
 * - C16-C: Per-input UI Start/End window controls correcting disjoint selections
 *   and preserving selected logical bounds independently of effective overlap.
 * - C16-D: Complete 6-marker/tag reachability in ⓘ details, error vs empty distinction,
 *   and honest awaiting-frames state.
 */

import {
  act,
  cleanup,
  fireEvent,
  render,
  waitFor,
} from "@testing-library/react";
import { useCallback, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { VisualizationPaneView } from "../../components/VisualizationPaneView";
import type {
  AcquireLeaseBody,
  CreateReplayBody,
  CreateTransformBody,
  StreamEnvelope,
  UpdateReplayBody,
  VisualizationApi,
  VisualizationSourcesInventory,
} from "../../contracts";
import {
  buildExperimentSpec,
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
  active_outputs: [],
  playback_groups: [],
};

function createStreamingApi() {
  const replayBodies: CreateReplayBody[] = [];
  const updateCalls: { id: string; body: UpdateReplayBody }[] = [];
  const listeners = new Map<string, (env: StreamEnvelope) => void>();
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
    subscribeStream: vi.fn(
      (
        key: string,
        _leaseId: string,
        _outputs: readonly string[],
        cbs: { readonly onEnvelope: (env: StreamEnvelope) => void },
      ) => {
        listeners.set(key, cbs.onEnvelope);
        return () => {
          listeners.delete(key);
        };
      },
    ),
    listExperiments: vi.fn(() => Promise.resolve([])),
    getExperiment: vi.fn(UNUSED),
    createExperiment: vi.fn(UNUSED),
    updateExperiment: vi.fn(UNUSED),
    duplicateExperiment: vi.fn(UNUSED),
    deleteExperiment: vi.fn(() => Promise.resolve()),
    importExperiment: vi.fn(UNUSED),
    exportExperimentUrl: vi.fn((id: string) => `/export/${id}`),
  };

  const emitReplayPos = (streamKey: string, posSec: number) => {
    const fn = listeners.get(streamKey);
    if (!fn) throw new Error(`No subscriber on ${streamKey}`);
    fn({
      envelopeType: "data",
      streamOutputKey: streamKey,
      streamEpoch: 1,
      outputId: "raw",
      payload: {
        schemaVersion: 1,
        kind: "time_series",
        domain: "raw_signal",
        streamEpoch: 1,
        provenance: {
          streamOutputKey: streamKey,
          producerId: "replay",
          producerVersion: "1.0.0",
          inputOutputKeys: [],
          paramsHash: "test",
        },
        sampleRateHz: 256,
        timestampSource: "sample-relative",
        elapsedOrigin: "capture_start",
        replay: {
          playbackInstanceId: "pb",
          playbackGroupId: null,
          loopEpoch: 0,
          playbackPositionSec: posSec,
          paused: false,
          speed: 1,
        },
        discontinuityBeforeFirstSample: "none",
        gapDurationBeforeFirstSampleSec: 0,
        vizTransportDropCountBeforeBatch: 0,
        channels: [
          {
            channelId: "AF7",
            label: "AF7",
            units: "uV",
            aggregationKind: "single_channel",
          },
          {
            channelId: "AF8",
            label: "AF8",
            units: "uV",
            aggregationKind: "single_channel",
          },
        ],
        sampleSequences: [1],
        sampleTimestampsUs: [posSec * 1_000_000],
        elapsedSecs: [posSec],
        samples: [[10, 20]],
      },
    });
  };

  return { api, replayBodies, updateCalls, listeners, emitReplayPos };
}

function PaneHost(
  props: Readonly<{
    initial: WorkspacePaneModel;
    api: VisualizationApi;
    instanceManager: PaneInstanceManager;
    playbackManager: PlaybackManager;
    markerChannel: MarkerOverlayChannel | null;
    onLatest?: (pane: WorkspacePaneModel) => void;
  }>,
) {
  const [pane, setPane] = useState(props.initial);
  props.onLatest?.(pane);
  const handleUpdate = useCallback(
    (_id: string, patch: Partial<WorkspacePaneModel>) => {
      setPane((prev) => ({ ...prev, ...patch }));
    },
    [],
  );
  return (
    <VisualizationPaneView
      pane={pane}
      clientId="c16-ui"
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

describe("C16-B, C16-C, C16-D: real-frame transport, UI window controls, and full 6-marker details", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("keeps authoritative primary scrubber at A15 even when B40 arrives last, and +1s seek sends A16/B41", async () => {
    ensureBuiltinPluginsRegistered();
    const { api, updateCalls, listeners, emitReplayPos } = createStreamingApi();
    const instanceManager = new PaneInstanceManager(new GpuContextLeasePool(2));
    const playbackManager = new PlaybackManager(api, "c16-b");
    const pane: WorkspacePaneModel = {
      paneId: "bc-ab",
      title: "AB Transport",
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
          sourceValue: "capture:cap-b",
          channelModeId: "AF8",
          startSeconds: 35,
          endSeconds: 55,
          loop: true,
          speed: 1,
        },
      },
    };
    const { getByTestId, unmount } = render(
      <PaneHost
        initial={pane}
        api={api}
        instanceManager={instanceManager}
        playbackManager={playbackManager}
        markerChannel={null}
      />,
    );

    await waitFor(() => {
      expect(listeners.size).toBe(2);
    });
    const keyA = [...listeners.keys()].find((k) => k.includes("cap-a")) ?? "";
    const keyB = [...listeners.keys()].find((k) => k.includes("cap-b")) ?? "";

    act(() => {
      emitReplayPos(keyA, 15);
      emitReplayPos(keyB, 40);
    });
    const scrub = getByTestId("pane-scrub-bc-ab") as HTMLInputElement;
    expect(scrub.value).toBe("15");

    fireEvent.change(scrub, { target: { value: "16" } });
    await waitFor(() => {
      const seeks = updateCalls.filter((c) => c.body.action === "seek");
      expect(seeks.some((c) => c.body.at_seconds === 16)).toBe(true);
      expect(seeks.some((c) => c.body.at_seconds === 41)).toBe(true);
    });

    act(() => {
      emitReplayPos(keyB, 42);
      emitReplayPos(keyA, 17);
    });
    expect(scrub.value).toBe("17");
    fireEvent.change(scrub, { target: { value: "18" } });
    await waitFor(() => {
      const seeks = updateCalls.filter((c) => c.body.action === "seek");
      expect(seeks.some((c) => c.body.at_seconds === 18)).toBe(true);
      expect(seeks.some((c) => c.body.at_seconds === 43)).toBe(true);
    });

    unmount();
    await playbackManager.dispose();
    instanceManager.dispose();
  });

  it("edits windows from UI controls to fix disjoint selections and exposes all 6 markers/tags + error state in ⓘ details", async () => {
    ensureBuiltinPluginsRegistered();
    const { api, replayBodies } = createStreamingApi();
    const instanceManager = new PaneInstanceManager(new GpuContextLeasePool(2));
    const playbackManager = new PlaybackManager(api, "c16-cd");
    const sixMarkers = Array.from({ length: 6 }, (_, i) => ({
      id: `m-${String(i + 1)}`,
      capture_id: "cap-a",
      kind: "point" as const,
      label: `marker-${String(i + 1)}`,
      tags: [`tag-${String(i + 1)}`],
      at_seconds: 10 + i,
      original_at_seconds: 10 + i,
      range_id: null,
      revision: 1,
      clicked_at: "2026-12-01T00:00:00Z",
      received_at: "2026-12-01T00:00:00Z",
      history: [],
    }));
    const markerChannel = new MarkerOverlayChannel({
      markers: vi.fn((cid: string) =>
        cid === "cap-a"
          ? Promise.resolve(sixMarkers)
          : Promise.reject(new Error("offline marker API")),
      ),
    });
    const initial: WorkspacePaneModel = {
      paneId: "bc-ui",
      title: "UI Window Edit",
      pluginId: "butterchurn",
      pluginConfig: { presetName: "Preset Alpha" },
      sourceValue: "capture:cap-a",
      channelModeId: "AF7",
      startSeconds: 0,
      endSeconds: 2,
      loop: true,
      speed: 1,
      groupId: null,
      secondarySlots: {
        right: {
          sourceValue: "capture:cap-a",
          channelModeId: "AF8",
          startSeconds: 10,
          endSeconds: 12,
        },
      },
    };
    let latest: WorkspacePaneModel = initial;
    const { getByTestId, queryByTestId, unmount } = render(
      <PaneHost
        initial={initial}
        api={api}
        instanceManager={instanceManager}
        playbackManager={playbackManager}
        markerChannel={markerChannel}
        onLatest={(p) => {
          latest = p;
        }}
      />,
    );

    await waitFor(() => {
      expect(getByTestId("pane-incompatible-bc-ui")).toBeTruthy();
    });
    expect(replayBodies).toHaveLength(0);

    fireEvent.change(getByTestId("pane-start-bc-ui"), {
      target: { value: "10" },
    });
    fireEvent.change(getByTestId("pane-end-bc-ui"), {
      target: { value: "30" },
    });
    fireEvent.change(getByTestId("pane-slot-start-bc-ui-right"), {
      target: { value: "20" },
    });
    fireEvent.change(getByTestId("pane-slot-end-bc-ui-right"), {
      target: { value: "40" },
    });

    await waitFor(() => {
      expect(queryByTestId("pane-incompatible-bc-ui")).toBeNull();
      expect(replayBodies).toHaveLength(1);
    });
    expect(replayBodies[0]).toMatchObject({
      capture_id: "cap-a",
      start_seconds: 20,
      end_seconds: 30,
    });
    const spec = buildExperimentSpec("UI Saved", "", [latest], {}, INVENTORY);
    expect(
      spec.logicalSources.some(
        (s) => s.startSeconds === 10 && s.endSeconds === 30,
      ),
    ).toBe(true);
    expect(
      spec.logicalSources.some(
        (s) => s.startSeconds === 20 && s.endSeconds === 40,
      ),
    ).toBe(true);

    fireEvent.click(getByTestId("pane-info-btn-bc-ui"));
    await waitFor(() => {
      const details = getByTestId("pane-info-details-bc-ui").textContent;
      expect(details).toContain("marker-5");
      expect(details).toContain("marker-6");
      expect(details).toContain("tag-6");
      expect(details).toContain("awaiting frames");
    });

    fireEvent.change(getByTestId("pane-slot-source-bc-ui-right"), {
      target: { value: "capture:cap-b" },
    });
    await waitFor(() => {
      const pop = getByTestId("pane-info-popover-bc-ui").textContent;
      expect(pop).toContain("metadata load failed");
    });

    unmount();
    await playbackManager.dispose();
    instanceManager.dispose();
  });
});
