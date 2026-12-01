/**
 * C10-A / F16 regression test: replay source bounds, distinct same-capture
 * identities, fresh runtime group allocation, offsets, loop/speed, and offline resave.
 */
import { describe, expect, it } from "vitest";
import type {
  CreateReplayBody,
  ExperimentRecord,
  VisualizationSourcesInventory,
} from "./contracts";
import { decodeExperimentSpec } from "./decode";
import { reconstructExperimentGraph } from "./experiment-reconstructor";
import {
  buildExperimentSpec,
  reconstructPanesFromExperiment,
} from "./experiment-serializer";
import { PlaybackManager } from "./playback-manager";
import { createFakeVizApi } from "./stream-playback-markers.test";

const C10A_INVENTORY: VisualizationSourcesInventory = {
  live: null,
  captures: [
    {
      capture_id: "cap-a",
      status: "stopped",
      sample_count: 4096,
      elapsed_seconds: 16.0,
      started_at: "2026-11-30T12:00:00Z",
      mode: "continuous",
      marker_ranges: [],
    },
  ],
  playback_groups: [],
  active_outputs: [
    {
      stream_output_key: "replay:pb-early",
      resource_kind: "replay",
      label: "Replay cap-a early",
      output_ids: { raw: "time_series" },
      units_by_output: { raw: "uV" },
      channels: ["AF7"],
      capture_id: "cap-a",
      transform_id: null,
      transform_version: null,
      start_seconds: 0,
      end_seconds: 2,
      loop: true,
      speed: 1,
      group_id: null,
      member_offset_sec: 0,
    },
    {
      stream_output_key: "replay:pb-late",
      resource_kind: "replay",
      label: "Replay cap-a late",
      output_ids: { raw: "time_series" },
      units_by_output: { raw: "uV" },
      channels: ["AF7"],
      capture_id: "cap-a",
      transform_id: null,
      transform_version: null,
      start_seconds: 10,
      end_seconds: 12,
      loop: false,
      speed: 2,
      group_id: "G",
      member_offset_sec: 3,
    },
    {
      stream_output_key: "tx:welch-early",
      resource_kind: "transform",
      label: "welch_psd@1.0.0",
      output_ids: { psd: "psd_spectrum" },
      units_by_output: { psd: "uV^2/Hz" },
      channels: ["AF7"],
      capture_id: null,
      transform_id: "welch_psd",
      transform_version: "1.0.0",
      transform_params: {
        window_samples: 256,
        hop_samples: 32,
        detrend: "constant",
      },
      input_bindings: {
        signal: {
          stream_output_key: "replay:pb-early",
          output_id: "raw",
          projection: {
            channels: ["AF7"],
            aggregationKind: "single_channel",
          },
        },
      },
    },
    {
      stream_output_key: "tx:welch-late",
      resource_kind: "transform",
      label: "welch_psd@1.0.0",
      output_ids: { psd: "psd_spectrum" },
      units_by_output: { psd: "uV^2/Hz" },
      channels: ["AF7"],
      capture_id: null,
      transform_id: "welch_psd",
      transform_version: "1.0.0",
      transform_params: {
        window_samples: 256,
        hop_samples: 32,
        detrend: "none",
      },
      input_bindings: {
        signal: {
          stream_output_key: "replay:pb-late",
          output_id: "raw",
          projection: {
            channels: ["AF7"],
            aggregationKind: "single_channel",
          },
        },
      },
    },
  ],
};

describe("C10-A / F16 replay source bounds, groups, offsets, distinct same-capture inputs, and offline resave", () => {
  it("preserves 10-12s bounds, fresh group ID, speed=2, loop=false, offset=3s, distinct same-capture replays, and offline resave", async () => {
    const fake = createFakeVizApi();
    const pm = new PlaybackManager(fake.api, "client-c10a");
    const inventory = C10A_INVENTORY;

    const spec = buildExperimentSpec(
      "C10-A Same Capture Two Ranges",
      "",
      [
        {
          paneId: "p-early",
          title: "Early",
          pluginId: "scientific-psd-bands",
          pluginConfig: {},
          sourceValue: "derived:tx:welch-early|psd",
          channelModeId: "AF7",
          loop: true,
          speed: 1,
          groupId: null,
        },
        {
          paneId: "p-late",
          title: "Late",
          pluginId: "scientific-psd-bands",
          pluginConfig: {},
          sourceValue: "derived:tx:welch-late|psd",
          channelModeId: "AF7",
          loop: false,
          speed: 2,
          groupId: "G",
        },
      ],
      {},
      inventory,
    );

    // 1. Two distinct logicalSources for the same capture with their exact ranges
    expect(spec.logicalSources).toHaveLength(2);
    expect(spec.logicalSources[0].startSeconds).toBe(0);
    expect(spec.logicalSources[0].endSeconds).toBe(2);
    expect(spec.logicalSources[1].startSeconds).toBe(10);
    expect(spec.logicalSources[1].endSeconds).toBe(12);

    // 2. Logical playback group G preserves loop=false, speed=2, memberOffsetSec=3
    expect(spec.logicalPlaybackGroups).toHaveLength(1);
    expect(spec.logicalPlaybackGroups[0].logicalGroupId).toBe("G");
    expect(spec.logicalPlaybackGroups[0].loop).toBe(false);
    expect(spec.logicalPlaybackGroups[0].speed).toBe(2);
    expect(spec.logicalPlaybackGroups[0].members[0].memberOffsetSec).toBe(3);

    // 3. Offline reconstruct + resave preserves bounds, group, offset, and transform params
    const record: ExperimentRecord = {
      id: "exp-c10a",
      createdAt: "2026-11-30T12:00:00Z",
      updatedAt: "2026-11-30T12:00:00Z",
      unsupportedSchemaVersion: false,
      missingCaptureIds: [],
      markerDriftWarnings: [],
      spec,
    };
    const offlinePanes = reconstructPanesFromExperiment(record, {
      ...inventory,
      active_outputs: [],
    });
    const resaved = buildExperimentSpec(
      "Resaved",
      "",
      offlinePanes,
      {},
      {
        ...inventory,
        active_outputs: [],
      },
    );
    expect(resaved.logicalSources).toHaveLength(2);
    expect(resaved.logicalSources[1].startSeconds).toBe(10);
    expect(resaved.logicalSources[1].endSeconds).toBe(12);
    expect(resaved.logicalPlaybackGroups).toHaveLength(1);
    expect(resaved.logicalPlaybackGroups[0].speed).toBe(2);
    expect(resaved.logicalPlaybackGroups[0].loop).toBe(false);
    expect(resaved.logicalPlaybackGroups[0].members[0].memberOffsetSec).toBe(3);

    // 4. Topological runtime reconstruction passes exact bounds, offset, speed, loop, and FRESH group ID
    const replayBodies: CreateReplayBody[] = [];
    const origCreate = fake.api.createReplay.bind(fake.api);
    const wrappedApi = {
      ...fake.api,
      createReplay: (b: CreateReplayBody) => {
        replayBodies.push(b);
        return origCreate(b);
      },
    };
    const pmWrapped = new PlaybackManager(wrappedApi, "client-c10a");
    const rebuilt = await reconstructExperimentGraph({
      record,
      inventory: { ...inventory, active_outputs: [] },
      client: wrappedApi,
      playbackManager: pmWrapped,
      clientId: "client-c10a",
    });

    expect(replayBodies).toHaveLength(2);
    const earlyCall = replayBodies[0];
    const lateCall = replayBodies[1];
    expect(earlyCall.start_seconds).toBe(0);
    expect(earlyCall.end_seconds).toBe(2);
    expect(earlyCall.group_id).toBeNull();

    expect(lateCall.start_seconds).toBe(10);
    expect(lateCall.end_seconds).toBe(12);
    expect(lateCall.loop).toBe(false);
    expect(lateCall.speed).toBe(2);
    expect(lateCall.member_offset_sec).toBe(3);
    expect(lateCall.group_id).not.toBeNull();
    expect(lateCall.group_id).not.toBe("G"); // fresh runtime group ID!
    expect(rebuilt.resolvedGroupIds.get("G")).toBe(lateCall.group_id);
    await pmWrapped.dispose();
    await pm.dispose();
  });
});

describe("F16 C11-A — ungrouped derived-source loop/speed preservation", () => {
  it("preserves exact loop/speed for distinct ungrouped same-capture derived readers across save, offline resave, and reopen", async () => {
    const activeInventory: VisualizationSourcesInventory = {
      ...C10A_INVENTORY,
      active_outputs: [
        {
          stream_output_key: "replay:pb-fast",
          resource_kind: "replay",
          label: "Replay fast",
          output_ids: { raw: "time_series" },
          units_by_output: { raw: "uV" },
          channels: ["TP9", "AF7", "AF8", "TP10"],
          capture_id: "cap-a",
          transform_id: null,
          transform_version: null,
          start_seconds: 10,
          end_seconds: 12,
          loop: false,
          speed: 2.0,
          group_id: null,
          member_offset_sec: 0,
        },
        {
          stream_output_key: "replay:pb-slow",
          resource_kind: "replay",
          label: "Replay slow",
          output_ids: { raw: "time_series" },
          units_by_output: { raw: "uV" },
          channels: ["TP9", "AF7", "AF8", "TP10"],
          capture_id: "cap-a",
          transform_id: null,
          transform_version: null,
          start_seconds: 0,
          end_seconds: 2,
          loop: true,
          speed: 0.5,
          group_id: null,
          member_offset_sec: 0,
        },
        {
          stream_output_key: "transform:tx-fast",
          resource_kind: "transform",
          label: "Welch fast",
          output_ids: { psd: "psd_spectrum" },
          units_by_output: { psd: "uV^2/Hz" },
          channels: ["AF7"],
          capture_id: null,
          transform_id: "welch_psd",
          transform_version: "1.0.0",
          transform_params: {
            window_samples: 256,
            hop_samples: 64,
            detrend: "none",
          },
          input_bindings: {
            signal: {
              stream_output_key: "replay:pb-fast",
              output_id: "raw",
              projection: {
                channels: ["AF7"],
                aggregationKind: "single_channel",
              },
            },
          },
        },
        {
          stream_output_key: "transform:tx-slow",
          resource_kind: "transform",
          label: "Welch slow",
          output_ids: { psd: "psd_spectrum" },
          units_by_output: { psd: "uV^2/Hz" },
          channels: ["AF7"],
          capture_id: null,
          transform_id: "welch_psd",
          transform_version: "1.0.0",
          transform_params: {
            window_samples: 512,
            hop_samples: 128,
            detrend: "constant",
          },
          input_bindings: {
            signal: {
              stream_output_key: "replay:pb-slow",
              output_id: "raw",
              projection: {
                channels: ["AF7"],
                aggregationKind: "single_channel",
              },
            },
          },
        },
      ],
    };

    const panes = [
      {
        paneId: "p-fast",
        title: "Fast",
        pluginId: "scientific-psd-bands",
        pluginConfig: {},
        sourceValue: "derived:transform:tx-fast|psd",
        channelModeId: "AF7",
        loop: true,
        speed: 1.0,
        groupId: null,
      },
      {
        paneId: "p-slow",
        title: "Slow",
        pluginId: "scientific-psd-bands",
        pluginConfig: {},
        sourceValue: "derived:transform:tx-slow|psd",
        channelModeId: "AF7",
        loop: false,
        speed: 3.0,
        groupId: null,
      },
    ];

    const saved = buildExperimentSpec("C11-A", "", panes, {}, activeInventory);
    const decoded = decodeExperimentSpec(JSON.parse(JSON.stringify(saved)));
    expect(decoded.logicalSources).toHaveLength(2);
    expect(decoded.logicalSources[0]).toMatchObject({
      captureId: "cap-a",
      startSeconds: 10,
      endSeconds: 12,
      loop: false,
      speed: 2.0,
    });
    expect(decoded.logicalSources[1]).toMatchObject({
      captureId: "cap-a",
      startSeconds: 0,
      endSeconds: 2,
      loop: true,
      speed: 0.5,
    });

    const emptyInv: VisualizationSourcesInventory = {
      ...C10A_INVENTORY,
      active_outputs: [],
    };
    const record: ExperimentRecord = {
      id: "exp-c11a",
      createdAt: "2026-11-30T22:00:00Z",
      updatedAt: "2026-11-30T22:00:00Z",
      spec: decoded,
      missingCaptureIds: [],
      markerDriftWarnings: [],
      unsupportedSchemaVersion: false,
    };
    const offlinePanes = reconstructPanesFromExperiment(record, emptyInv);
    const resaved = buildExperimentSpec(
      "C11-A Resaved",
      "",
      offlinePanes,
      {},
      emptyInv,
    );

    const fake = createFakeVizApi();
    const replayBodies: CreateReplayBody[] = [];
    const origCreate = fake.api.createReplay.bind(fake.api);
    const wrappedApi = {
      ...fake.api,
      createReplay: (b: CreateReplayBody) => {
        replayBodies.push(b);
        return origCreate(b);
      },
    };
    const pm = new PlaybackManager(wrappedApi, "client-c11a");
    await reconstructExperimentGraph({
      record: { ...record, id: "exp-c11a-2", spec: resaved },
      inventory: emptyInv,
      client: wrappedApi,
      playbackManager: pm,
      clientId: "client-c11a",
    });

    expect(replayBodies).toHaveLength(2);
    expect(replayBodies[0]).toMatchObject({
      capture_id: "cap-a",
      group_id: null,
      start_seconds: 10,
      end_seconds: 12,
      loop: false,
      speed: 2.0,
    });
    expect(replayBodies[1]).toMatchObject({
      capture_id: "cap-a",
      group_id: null,
      start_seconds: 0,
      end_seconds: 2,
      loop: true,
      speed: 0.5,
    });
    await pm.dispose();
  });
});
