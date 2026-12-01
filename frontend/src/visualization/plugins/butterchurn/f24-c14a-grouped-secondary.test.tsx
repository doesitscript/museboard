// @vitest-environment jsdom
/**
 * Cycle 014 C14-A / F24 regression: grouped secondary slot allocates a fresh
 * runtime group ID and preserves memberOffsetSec, loop, and speed through
 * load, bind, and resave.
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
} from "../../experiment-serializer";
import { GpuContextLeasePool } from "../../gpu-budget";
import { PaneInstanceManager } from "../../instance-manager";
import { PlaybackManager } from "../../playback-manager";
import { ensureBuiltinPluginsRegistered } from "../builtin";

vi.mock("./runtime", () => ({
  loadButterchurnRuntime: () =>
    Promise.resolve({
      presets: { "Preset Alpha": { alpha: true } },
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

function makeApi(replayBodies: CreateReplayBody[]): VisualizationApi {
  let seq = 0;
  return {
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

describe("F24 / C14-A: grouped secondary slot fresh group & offset", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("allocates fresh runtime group ID and preserves offset for a grouped secondary slot", async () => {
    ensureBuiltinPluginsRegistered();
    const spec: ExperimentSpec = {
      experimentSchemaVersion: 1,
      name: "Grouped Secondary",
      description: "Grouped secondary slot",
      logicalSources: [
        {
          logicalId: "S-l",
          kind: "capture",
          captureId: "cap-a",
          startSeconds: 0,
          endSeconds: 2,
          loop: true,
          speed: 1,
        },
        {
          logicalId: "S-r",
          kind: "capture",
          captureId: "cap-a",
          startSeconds: 0,
          endSeconds: 8,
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
          title: "Grouped Secondary",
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
            loop: true,
            speed: 1,
            startSeconds: 0,
            endSeconds: 2,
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
    expect(reconstructed[0].secondarySlots?.right.groupId).toBe(freshRightGrp);
    expect(reconstructed[0].secondarySlots?.right.memberOffsetSec).toBe(2.5);

    const replayBodies: CreateReplayBody[] = [];
    const api = makeApi(replayBodies);
    const instanceManager = new PaneInstanceManager(new GpuContextLeasePool(2));
    const playbackManager = new PlaybackManager(api, "c14a-grp");

    const { unmount } = render(
      <VisualizationPaneView
        pane={reconstructed[0]}
        clientId="c14a-grp"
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
      replayBodies.find((b) => b.pane_id === "bc-grp:right"),
    ).toMatchObject({
      capture_id: "cap-a",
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
