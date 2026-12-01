/**
 * Logical saved experiment specs and visualization REST/WS API client contracts.
 *
 * Capability: visualization workspace (Phase 2). Re-exported by contracts.ts so
 * every file stays concise and well within repository line-count limits.
 */

import type {
  ChannelProjectionSpec,
  SignalPayloadKind,
  StreamEnvelope,
} from "./contracts";

export interface LogicalSourceSpec {
  readonly logicalId: string;
  readonly kind: "live" | "capture";
  readonly captureId?: string | null;
  readonly startSeconds?: number | null;
  readonly endSeconds?: number | null;
  readonly loop?: boolean | null;
  readonly speed?: number | null;
  readonly markerRangeId?: string | null;
  readonly markerRevisionSnapshot?: number | null;
}

export interface LogicalPlaybackMember {
  readonly logicalSourceId: string;
  readonly memberOffsetSec: number;
  readonly syncAnchorMarkerId?: string | null;
  readonly syncAnchorRevision?: number | null;
}

export interface LogicalPlaybackGroupSpec {
  readonly logicalGroupId: string;
  readonly loop: boolean;
  readonly speed: number;
  readonly members: readonly LogicalPlaybackMember[];
}

export interface LogicalInputRef {
  readonly refKind: "source" | "transform";
  readonly logicalId: string;
  readonly outputId: string;
  readonly projection: ChannelProjectionSpec;
}

export interface LogicalTransformSpec {
  readonly logicalTransformId: string;
  readonly transformId: string;
  readonly transformVersion: string;
  readonly params: Readonly<Record<string, unknown>>;
  readonly inputRefs: Readonly<Record<string, LogicalInputRef>>;
}

export interface LocalPlaybackSpec {
  readonly loop: boolean;
  readonly speed: number;
  readonly startSeconds?: number | null;
  readonly endSeconds?: number | null;
  readonly logicalGroupId?: string | null;
}

export interface ExperimentPaneSpec {
  readonly paneId: string;
  readonly title: string;
  readonly pluginId: string;
  readonly pluginVersion: string;
  readonly configSchemaVersion: number;
  readonly pluginConfig: Readonly<Record<string, unknown>>;
  readonly presetId?: string | null;
  readonly userSlotRefs: Readonly<Record<string, LogicalInputRef | null>>;
  readonly localPlayback: LocalPlaybackSpec;
}

export interface ExperimentSpec {
  readonly experimentSchemaVersion: number;
  readonly name: string;
  readonly description: string;
  readonly logicalSources: readonly LogicalSourceSpec[];
  readonly logicalPlaybackGroups: readonly LogicalPlaybackGroupSpec[];
  readonly logicalTransforms: readonly LogicalTransformSpec[];
  readonly panes: readonly ExperimentPaneSpec[];
  readonly layout: Readonly<Record<string, unknown>>;
}

export interface ExperimentSummary {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly experimentSchemaVersion: number;
  readonly paneCount: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface MarkerDriftWarning {
  readonly logicalSourceId: string;
  readonly captureId: string;
  readonly markerRangeId: string;
  readonly savedRevision: number;
  readonly currentRevision: number | null;
}

export interface ExperimentRecord {
  readonly id: string;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly spec: ExperimentSpec | null;
  readonly rawSpec?: Readonly<Record<string, unknown>> | null;
  readonly missingCaptureIds: readonly string[];
  readonly markerDriftWarnings: readonly MarkerDriftWarning[];
  readonly unsupportedSchemaVersion: boolean;
}

export interface LiveSourceInventory {
  readonly run_id: string;
  readonly stream_output_key: string;
  readonly output_id: string;
  readonly payload_kind: SignalPayloadKind;
  readonly units: string;
  readonly channels: readonly string[];
}

export interface CaptureMarkerRangeSummary {
  readonly range_id: string;
  readonly label: string;
  readonly start_seconds: number;
  readonly end_seconds: number | null;
  readonly revision: number;
}

export interface CaptureSourceInventory {
  readonly capture_id: string;
  readonly status: string;
  readonly sample_count: number;
  readonly elapsed_seconds: number;
  readonly started_at: string;
  readonly mode: string;
  readonly marker_ranges: readonly CaptureMarkerRangeSummary[];
}

export interface ActiveOutputInputBinding {
  readonly stream_output_key: string;
  readonly output_id: string;
  readonly projection: ChannelProjectionSpec;
}

export interface ActiveOutputInventory {
  readonly stream_output_key: string;
  readonly resource_kind: "live" | "replay" | "transform" | "source_provider";
  readonly label: string;
  readonly output_ids: Readonly<Record<string, SignalPayloadKind>>;
  readonly units_by_output: Readonly<Record<string, string>>;
  readonly channels: readonly string[];
  readonly capture_id: string | null;
  readonly transform_id: string | null;
  readonly transform_version: string | null;
  readonly transform_params?: Readonly<Record<string, unknown>> | null;
  readonly input_bindings?: Readonly<
    Record<string, ActiveOutputInputBinding>
  > | null;
  readonly start_seconds?: number | null;
  readonly end_seconds?: number | null;
  readonly loop?: boolean | null;
  readonly speed?: number | null;
  readonly group_id?: string | null;
  readonly member_offset_sec?: number | null;
}

export interface VisualizationSourcesInventory {
  readonly live: LiveSourceInventory | null;
  readonly captures: readonly CaptureSourceInventory[];
  readonly playback_groups: readonly {
    readonly group_id: string;
    readonly loop: boolean;
    readonly speed: number;
    readonly paused: boolean;
    readonly stream_epoch: number;
    readonly member_ids: readonly string[];
  }[];
  readonly active_outputs: readonly ActiveOutputInventory[];
}

export interface AcquireLeaseBody {
  readonly client_id: string;
  readonly pane_id: string;
  readonly subscription_key: string;
  readonly acquisition_token: string;
  readonly stream_output_key: string;
  readonly output_id: string;
  readonly projection: ChannelProjectionSpec;
}

export interface AcquireLeaseReply {
  readonly lease_id: string;
  readonly stream_output_key: string;
  readonly output_id: string;
  readonly stream_epoch: number;
  readonly initial_slot_state:
    "warming_up" | "gapped" | "ended" | "paused" | "error";
}

export interface CreateReplayBody {
  readonly client_id: string;
  readonly pane_id: string;
  readonly subscription_key: string;
  readonly acquisition_token: string;
  readonly capture_id: string;
  readonly group_id?: string | null;
  readonly member_offset_sec?: number;
  readonly start_seconds?: number;
  readonly end_seconds?: number | null;
  readonly loop?: boolean;
  readonly speed?: number;
}

export interface CreateReplayReply {
  readonly playback_id: string;
  readonly group_id: string | null;
  readonly stream_output_key: string;
  readonly stream_epoch: number;
  readonly lease_id: string;
}

export interface UpdateReplayBody {
  readonly action: "play" | "pause" | "seek" | "restart" | "unlink";
  readonly at_seconds?: number | null;
  readonly loop?: boolean | null;
  readonly speed?: number | null;
}

export interface UpdateReplayReply {
  readonly id: string;
  readonly kind: "playback" | "group";
  readonly stream_epoch: number;
  readonly paused: boolean;
  readonly loop: boolean;
  readonly speed: number;
  readonly position_seconds: number;
  readonly group_id: string | null;
  readonly member_ids: readonly string[] | null;
}

export interface CreateTransformBody {
  readonly client_id: string;
  readonly pane_id: string;
  readonly subscription_key: string;
  readonly acquisition_token: string;
  readonly transform_id: string;
  readonly transform_version: string;
  readonly input_bindings: Readonly<
    Record<
      string,
      {
        readonly stream_output_key: string;
        readonly output_id: string;
        readonly projection: ChannelProjectionSpec;
      }
    >
  >;
  readonly params: Readonly<Record<string, unknown>>;
}

export interface CreateTransformReply {
  readonly instance_key: string;
  readonly stream_output_key: string;
  readonly output_ids: readonly string[];
  readonly stream_epoch: number;
  readonly lease_id: string;
}

export interface RegisteredTransformDescriptor {
  readonly transform_id: string;
  readonly version: string;
  readonly input_slots: Readonly<
    Record<
      string,
      {
        readonly accepted_kinds: readonly SignalPayloadKind[];
        readonly accepted_units: readonly string[];
        readonly required: boolean;
      }
    >
  >;
  readonly output_schemas: Readonly<Record<string, SignalPayloadKind>>;
  readonly params_schema: Readonly<Record<string, unknown>>;
}

export interface VisualizationStatusReply {
  readonly enabled: boolean;
  readonly live_run_id: string | null;
  readonly capture_count: number;
  readonly active_leases: number;
  readonly active_replays: number;
  readonly active_transforms: number;
  readonly sources?: readonly {
    readonly source_kind: string;
    readonly version: string;
  }[];
  readonly transforms?: readonly {
    readonly transform_id: string;
    readonly version: string;
  }[];
}

export interface StreamCloseEvent {
  readonly code: number;
  readonly reason: string;
}

export interface VisualizationApi {
  status(): Promise<VisualizationStatusReply>;
  sources(): Promise<VisualizationSourcesInventory>;
  listTransforms?(): Promise<readonly RegisteredTransformDescriptor[]>;
  acquireLease(body: AcquireLeaseBody): Promise<AcquireLeaseReply>;
  createReplay(body: CreateReplayBody): Promise<CreateReplayReply>;
  updateReplay(id: string, body: UpdateReplayBody): Promise<UpdateReplayReply>;
  createTransformInstance(
    body: CreateTransformBody,
  ): Promise<CreateTransformReply>;
  releaseLease(leaseId: string): Promise<void>;
  listExperiments(): Promise<readonly ExperimentSummary[]>;
  createExperiment(spec: ExperimentSpec): Promise<ExperimentRecord>;
  getExperiment(id: string): Promise<ExperimentRecord>;
  updateExperiment(id: string, spec: ExperimentSpec): Promise<ExperimentRecord>;
  duplicateExperiment(id: string, name?: string): Promise<ExperimentRecord>;
  exportExperimentUrl(id: string): string;
  importExperiment(spec: ExperimentSpec): Promise<ExperimentRecord>;
  deleteExperiment(id: string): Promise<void>;
  subscribeStream(
    streamOutputKey: string,
    leaseId: string,
    outputs: readonly string[],
    callbacks: {
      readonly onEnvelope: (envelope: StreamEnvelope) => void;
      readonly onError: (message: string) => void;
      readonly onClose: (event?: StreamCloseEvent) => void;
    },
  ): () => void;
}
