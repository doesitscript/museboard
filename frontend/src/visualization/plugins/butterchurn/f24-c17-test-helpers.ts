/**
 * Shared test factories for C17/C18 Butterchurn DAG, multi-capture, and offset
 * regressions (C18-D: non-test helper module per CODE_STANDARDS.md item 7).
 */

import { vi } from "vitest";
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
import { PlaybackManager } from "../../playback-manager";
import type { TransformBinder } from "../../transform-binder";

function makeMultiCaptureOutputs(): ActiveOutputInventory[] {
  return [
    {
      stream_output_key: "replay:sib-a-10-30",
      resource_kind: "replay",
      label: "Capture A 10-30",
      output_ids: { raw: "time_series" },
      units_by_output: { raw: "uV" },
      channels: ["AF7", "AF8"],
      capture_id: "cap-a",
      transform_id: null,
      transform_version: null,
      start_seconds: 10,
      end_seconds: 30,
      speed: 1,
      loop: true,
      member_offset_sec: 0,
    },
    {
      stream_output_key: "replay:sib-b-35-55",
      resource_kind: "replay",
      label: "Capture B 35-55",
      output_ids: { raw: "time_series" },
      units_by_output: { raw: "uV" },
      channels: ["AF7", "AF8"],
      capture_id: "cap-b",
      transform_id: null,
      transform_version: null,
      start_seconds: 35,
      end_seconds: 55,
      speed: 1,
      loop: true,
      member_offset_sec: 0,
    },
    {
      stream_output_key: "replay:sib-c-5-15",
      resource_kind: "replay",
      label: "Capture C 5-15",
      output_ids: { raw: "time_series" },
      units_by_output: { raw: "uV" },
      channels: ["AF7", "AF8"],
      capture_id: "cap-c",
      transform_id: null,
      transform_version: null,
      start_seconds: 5,
      end_seconds: 15,
      speed: 1,
      loop: true,
      member_offset_sec: 0,
    },
    {
      stream_output_key: "tx:multi2",
      resource_kind: "transform",
      label: "Multi 2 Captures",
      output_ids: { combined: "time_series" },
      units_by_output: { combined: "uV" },
      channels: ["AF7", "AF8"],
      capture_id: "cap-a",
      transform_id: "test_combine",
      transform_version: "1.0.0",
      transform_params: {},
      input_bindings: {
        a: {
          stream_output_key: "replay:sib-a-10-30",
          output_id: "raw",
          projection: { channels: ["AF7"], aggregationKind: "single_channel" },
        },
        b: {
          stream_output_key: "replay:sib-b-35-55",
          output_id: "raw",
          projection: { channels: ["AF8"], aggregationKind: "single_channel" },
        },
      },
    },
    {
      stream_output_key: "tx:multi3",
      resource_kind: "transform",
      label: "Multi 3 Captures",
      output_ids: { combined: "time_series" },
      units_by_output: { combined: "uV" },
      channels: ["AF7", "AF8"],
      capture_id: "cap-a",
      transform_id: "test_combine",
      transform_version: "1.0.0",
      transform_params: {},
      input_bindings: {
        a: {
          stream_output_key: "replay:sib-a-10-30",
          output_id: "raw",
          projection: { channels: ["AF7"], aggregationKind: "single_channel" },
        },
        b: {
          stream_output_key: "replay:sib-b-35-55",
          output_id: "raw",
          projection: { channels: ["AF8"], aggregationKind: "single_channel" },
        },
        c: {
          stream_output_key: "replay:sib-c-5-15",
          output_id: "raw",
          projection: { channels: ["AF8"], aggregationKind: "single_channel" },
        },
      },
    },
  ];
}

export function makeC17Inventory(): VisualizationSourcesInventory {
  const outputs: ActiveOutputInventory[] = [
    ...makeMultiCaptureOutputs(),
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
    live: {
      run_id: "live-run-1",
      stream_output_key: "live:run-1",
      output_id: "raw",
      payload_kind: "time_series",
      units: "uV",
      channels: ["TP9", "AF7", "AF8", "TP10"],
    },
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
      {
        capture_id: "cap-c",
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
  options: {
    readonly onCreateTransform?: (
      body: CreateTransformBody,
      callIndex: number,
    ) => Promise<void>;
    readonly onUpdateReplay?: (
      id: string,
      body: UpdateReplayBody,
      callIndex: number,
    ) => Promise<void>;
  } = {},
) {
  let seq = 0;
  let txCallIdx = 0;
  let updateCallIdx = 0;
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
    updateReplay: vi.fn(async (id: string, body: UpdateReplayBody) => {
      updateCallIdx += 1;
      controls.push({ id, body });
      if (options.onUpdateReplay) {
        await options.onUpdateReplay(id, body, updateCallIdx);
      }
      return {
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
      };
    }),
    createTransformInstance: vi.fn(async (body: CreateTransformBody) => {
      txCallIdx += 1;
      if (options.onCreateTransform) {
        await options.onCreateTransform(body, txCallIdx);
      }
      seq += 1;
      transforms.push(body);
      return {
        lease_id: `lease-tx-${String(seq)}`,
        stream_output_key: `owned:tx-${String(seq)}`,
        output_ids: ["filtered", "combined"],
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
