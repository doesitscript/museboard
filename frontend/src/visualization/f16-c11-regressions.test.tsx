// @vitest-environment jsdom
/**
 * Cycle 011 (F16 / C11-B & C11-C) mounted-hook regressions for
 * useWorkspaceExperiments and useVisualizationPane.
 */

import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useVisualizationPane } from "./components/useVisualizationPane";
import { useWorkspaceExperiments } from "./components/useWorkspaceExperiments";
import type {
  AcquireLeaseBody,
  CreateReplayBody,
  CreateReplayReply,
  ExperimentPaneSpec,
  ExperimentRecord,
  ExperimentSpec,
  VisualizationApi,
  VisualizationSourcesInventory,
} from "./contracts";
import type { WorkspacePaneModel } from "./experiment-serializer";
import { GpuContextLeasePool } from "./gpu-budget";
import { PaneInstanceManager } from "./instance-manager";
import { PlaybackManager } from "./playback-manager";
import { ensureBuiltinPluginsRegistered } from "./plugins/builtin";

function makeRecord(id: string, spec: ExperimentSpec): ExperimentRecord {
  return {
    id,
    createdAt: "2026-11-30T22:00:00Z",
    updatedAt: "2026-11-30T22:00:00Z",
    spec,
    missingCaptureIds: [],
    markerDriftWarnings: [],
    unsupportedSchemaVersion: false,
  };
}

function makeInventory(captureId: string): VisualizationSourcesInventory {
  return {
    live: null,
    captures: [
      {
        capture_id: captureId,
        status: "stopped",
        sample_count: 5120,
        elapsed_seconds: 20,
        started_at: "2026-11-30T00:00:00Z",
        mode: "continuous",
        marker_ranges: [],
      },
    ],
    playback_groups: [],
    active_outputs: [],
  };
}

function makeMockApi() {
  const createdReplays: CreateReplayBody[] = [];
  const releasedLeases: string[] = [];
  let seq = 0;
  const records = new Map<string, ExperimentRecord>();

  const api: VisualizationApi = {
    status: vi.fn(),
    sources: vi.fn(),
    acquireLease: vi.fn().mockImplementation((body: AcquireLeaseBody) => {
      seq += 1;
      return Promise.resolve({
        lease_id: `lease-dir-${String(seq)}`,
        stream_output_key: body.stream_output_key,
        output_id: body.output_id,
        stream_epoch: 1,
        initial_slot_state: "warming_up" as const,
      });
    }),
    createReplay: vi.fn().mockImplementation((body: CreateReplayBody) => {
      seq += 1;
      createdReplays.push(body);
      const reply: CreateReplayReply = {
        playback_id: `pb-${String(seq)}`,
        group_id: body.group_id ?? null,
        stream_output_key: `replay:pb-${String(seq)}`,
        stream_epoch: 1,
        lease_id: `lease-pb-${String(seq)}`,
      };
      return Promise.resolve(reply);
    }),
    updateReplay: vi.fn(),
    createTransformInstance: vi.fn(),
    releaseLease: vi.fn().mockImplementation((leaseId: string) => {
      releasedLeases.push(leaseId);
      return Promise.resolve();
    }),
    listExperiments: vi.fn().mockResolvedValue([]),
    createExperiment: vi.fn().mockImplementation((spec: ExperimentSpec) => {
      const rec = makeRecord(`exp-${String(records.size + 1)}`, spec);
      records.set(rec.id, rec);
      return Promise.resolve(rec);
    }),
    getExperiment: vi.fn().mockImplementation((id: string) => {
      const rec = records.get(id);
      return rec
        ? Promise.resolve(rec)
        : Promise.reject(new Error(`Missing ${id}`));
    }),
    updateExperiment: vi.fn(),
    duplicateExperiment: vi.fn().mockImplementation((id: string) => {
      const orig = records.get(id);
      if (!orig?.spec) return Promise.reject(new Error(`Missing ${id}`));
      const dup = makeRecord(`exp-dup-${String(records.size + 1)}`, {
        ...orig.spec,
        name: `${orig.spec.name} (Copy)`,
      });
      records.set(dup.id, dup);
      return Promise.resolve(dup);
    }),
    exportExperimentUrl: (id: string) => `/api/visualization/experiments/${id}`,
    importExperiment: vi.fn(),
    deleteExperiment: vi.fn(),
    subscribeStream: vi.fn().mockReturnValue(() => undefined),
  };

  return { api, records, createdReplays, releasedLeases };
}

function rawPaneSpec(
  paneId: string,
  logicalId: string,
  channel: string,
  startSeconds: number,
  endSeconds: number,
): ExperimentPaneSpec {
  return {
    paneId,
    title: paneId,
    pluginId: "scientific-waveform",
    pluginVersion: "1.0.0",
    configSchemaVersion: 1,
    pluginConfig: {},
    userSlotRefs: {
      signal: {
        refKind: "source",
        logicalId,
        outputId: "raw",
        projection: { channels: [channel], aggregationKind: "single_channel" },
      },
    },
    localPlayback: {
      loop: false,
      speed: 1.5,
      startSeconds,
      endSeconds,
      logicalGroupId: "G-existing",
    },
  };
}

describe("F16 C11-B — raw-only grouped experiment loads allocate fresh runtime group IDs", () => {
  it("isolates repeated raw-only loads and duplicates from existing group IDs without redundant replays", async () => {
    const { api, records, createdReplays } = makeMockApi();
    const pm = new PlaybackManager(api, "client-c11b");
    const inventory = makeInventory("cap-raw");
    const rawOnlySpec: ExperimentSpec = {
      experimentSchemaVersion: 1,
      name: "Raw Grouped Pair",
      description: "",
      logicalSources: [
        {
          logicalId: "src-1",
          kind: "capture",
          captureId: "cap-raw",
          startSeconds: 0,
          endSeconds: 4,
        },
        {
          logicalId: "src-2",
          kind: "capture",
          captureId: "cap-raw",
          startSeconds: 4,
          endSeconds: 8,
        },
      ],
      logicalPlaybackGroups: [
        {
          logicalGroupId: "G-existing",
          loop: false,
          speed: 1.5,
          members: [
            { logicalSourceId: "src-1", memberOffsetSec: 0 },
            { logicalSourceId: "src-2", memberOffsetSec: 1.25 },
          ],
        },
      ],
      logicalTransforms: [],
      panes: [
        rawPaneSpec("p-1", "src-1", "AF7", 0, 4),
        rawPaneSpec("p-2", "src-2", "AF8", 4, 8),
      ],
      layout: {},
    };
    records.set("exp-raw-1", makeRecord("exp-raw-1", rawOnlySpec));

    const paneSnapshots: (readonly WorkspacePaneModel[])[] = [];
    const { result } = renderHook(() =>
      useWorkspaceExperiments({
        client: api,
        panes: [],
        inventory,
        getLayout: () => ({}),
        setPanes: (next) => {
          paneSnapshots.push(next);
        },
        playbackManager: pm,
        clientId: "client-c11b",
      }),
    );

    act(() => {
      result.current.loadExperiment("exp-raw-1");
    });
    await waitFor(() => {
      expect(paneSnapshots).toHaveLength(1);
    });

    act(() => {
      result.current.loadExperiment("exp-raw-1");
    });
    await waitFor(() => {
      expect(paneSnapshots).toHaveLength(2);
    });

    act(() => {
      result.current.duplicateExperiment("exp-raw-1");
    });
    await waitFor(() => {
      expect(paneSnapshots).toHaveLength(3);
    });

    const [load1, load2, dup] = paneSnapshots;
    expect(load1[0].groupId).not.toBe("G-existing");
    expect(load1[0].groupId).toBe(load1[1].groupId);
    expect(load1[1].memberOffsetSec).toBe(1.25);

    expect(load2[0].groupId).not.toBe("G-existing");
    expect(load2[0].groupId).not.toBe(load1[0].groupId);
    expect(load2[0].groupId).toBe(load2[1].groupId);

    expect(dup[0].groupId).not.toBe("G-existing");
    expect(dup[0].groupId).not.toBe(load1[0].groupId);
    expect(dup[0].groupId).not.toBe(load2[0].groupId);
    expect(dup[0].groupId).toBe(dup[1].groupId);
    expect(createdReplays).toHaveLength(0);
    await pm.dispose();
  });
});

describe("F16 C11-C — mounted useVisualizationPane reconciles changed bounds/offset on same paneId + captureId", () => {
  it("releases the old replay and starts a replacement while leaving a sibling pane untouched", async () => {
    ensureBuiltinPluginsRegistered();
    const { api, createdReplays, releasedLeases } = makeMockApi();
    const pm = new PlaybackManager(api, "client-c11c");
    const im = new PaneInstanceManager(new GpuContextLeasePool());
    const inventory = makeInventory("cap-same");

    const siblingReplay = await pm.startReplay({
      paneId: "p-sibling",
      subscriptionKey: "replay:p-sibling",
      captureId: "cap-same",
      startSeconds: 0,
      endSeconds: 1,
      loop: true,
      speed: 1.0,
    });

    const hostEl = document.createElement("div");
    const onUpdatePane = vi.fn();
    const onInventoryDirty = vi.fn();
    const initialPane: WorkspacePaneModel = {
      paneId: "p-same",
      title: "Same Pane",
      pluginId: "scientific-waveform",
      pluginConfig: {},
      sourceValue: "capture:cap-same",
      channelModeId: "AF7",
      loop: false,
      speed: 1.0,
      groupId: null,
      startSeconds: 0,
      endSeconds: 2,
      memberOffsetSec: 0,
    };

    const { result, rerender, unmount } = renderHook(
      ({ pane }: { readonly pane: WorkspacePaneModel }) => {
        const hook = useVisualizationPane({
          pane,
          clientId: "client-c11c",
          api,
          instanceManager: im,
          playbackManager: pm,
          markerChannel: null,
          inventory,
          visible: true,
          onUpdatePane,
          onInventoryDirty,
        });
        hook.hostRef.current = hostEl;
        return hook;
      },
      { initialProps: { pane: initialPane } },
    );

    await waitFor(() => {
      expect(result.current.descriptor).not.toBeNull();
    });
    await waitFor(() => {
      expect(createdReplays.filter((r) => r.pane_id === "p-same")).toHaveLength(
        1,
      );
    });

    rerender({
      pane: {
        ...initialPane,
        startSeconds: 10,
        endSeconds: 12,
        memberOffsetSec: 1.5,
      },
    });

    await waitFor(() => {
      expect(createdReplays.filter((r) => r.pane_id === "p-same")).toHaveLength(
        2,
      );
    });
    const paneReplays = createdReplays.filter((r) => r.pane_id === "p-same");
    expect(paneReplays[1]).toMatchObject({
      pane_id: "p-same",
      capture_id: "cap-same",
      start_seconds: 10,
      end_seconds: 12,
      member_offset_sec: 1.5,
    });
    expect(releasedLeases).toContain("lease-pb-2");
    expect(releasedLeases).not.toContain(siblingReplay.leaseId);
    expect(pm.getReplay(siblingReplay.playbackId)).toBeDefined();
    unmount();
    await pm.dispose();
    im.dispose();
  });
});
