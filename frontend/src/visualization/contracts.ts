/**
 * Engine-independent visualization signal, plugin, and experiment contracts.
 *
 * Capability: visualization workspace (Phase 2). Mirrors backend/visualization/contracts.py
 * and docs/visualize-discussion/SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md (v0.4).
 * Zero engine-specific byte buffers, zero `any`, zero legacy media-player terms.
 */

export type PropertyCompatibilityClass =
  "DIRECT" | "MECHANICAL" | "NO_DIRECT_EQUIVALENT" | "ENGINE_INTERNAL";

export type TimestampSource = "sample-relative" | "sdk-source";
export type ElapsedOrigin = "capture_start" | "live_session_start";

export type SourceDiscontinuityReason =
  | "none"
  | "channel_layout_change"
  | "sample_clock_discontinuity"
  | "host_arrival_gap";

export type ResetReason =
  | "seek"
  | "loop_wrap"
  | "source_switch"
  | "config_change"
  | "source_discontinuity"
  | "viz_queue_drop";

export type NumericValidityStatus =
  | "valid"
  | "warming_up"
  | "flat"
  | "insufficient_data"
  | "gapped"
  | "viz_queue_drop"
  | "zero_denominator"
  | "blocked_independent_clocks"
  | "blocked_independent_streams";

export type AlignmentMode =
  "shared_clock" | "linked_playback_offset" | "independent_streams";

export type ChannelAggregationKind =
  | "single_channel"
  | "multi_channel_independent"
  | "pre_fft_waveform_mean"
  | "post_fft_power_mean";

export type ChannelUnits = "uV" | "G" | "dps" | "au";

export interface ChannelProjectionSpec {
  readonly channels: readonly string[] | "ALL";
  readonly aggregationKind: ChannelAggregationKind;
}

export interface DerivationProvenance {
  readonly streamOutputKey: string;
  readonly producerId: string;
  readonly producerVersion: string;
  readonly sourceRunId?: string | null;
  readonly captureId?: string | null;
  readonly inputOutputKeys: readonly string[];
  readonly paramsHash: string;
}

export interface ReplayPositionMeta {
  readonly playbackInstanceId: string;
  readonly playbackGroupId: string | null;
  readonly playbackPositionSec: number;
  readonly loopEpoch: number;
  readonly speed: number;
  readonly paused: boolean;
}

export interface WindowCoordinate {
  readonly startSequence: number;
  readonly endSequence: number;
  readonly startSampleTimestampUs: number;
  readonly endSampleTimestampUs: number;
  readonly timestampSource: TimestampSource;
  readonly centerElapsedSec: number;
  readonly elapsedOrigin: ElapsedOrigin;
  readonly windowSampleCount: number;
  readonly replay: ReplayPositionMeta | null;
}

export type ResetScope =
  | {
      readonly kind: "stream";
      readonly deliverySlotId: string;
      readonly streamOutputKey: string;
      readonly streamEpoch: number;
    }
  | {
      readonly kind: "pane_binding";
      readonly paneBindingRevision: number;
      readonly deliverySlotId?: string;
    }
  | {
      readonly kind: "subscriber_ws";
      readonly deliverySlotId: string;
      readonly subscriberDropCount: number;
    };

export interface ResetEvent {
  readonly scope: ResetScope;
  readonly reason: ResetReason;
  readonly loopEpoch: number | null;
  readonly playbackPositionSec: number | null;
}

export interface ChannelMeta {
  readonly channelId: string;
  readonly label: string;
  readonly units: ChannelUnits;
  readonly aggregationKind: ChannelAggregationKind;
}

export interface CanonicalBands {
  readonly delta: number;
  readonly theta: number;
  readonly alpha: number;
  readonly beta: number;
  readonly gamma: number;
}

export interface ResidualMeta {
  readonly alignmentMode: "shared_clock" | "linked_playback_offset";
  readonly syncOffsetUs: number;
  readonly appliedSampleLag: number;
  readonly subSampleResidualUs: number;
}

export interface TimeSeriesFrame {
  readonly schemaVersion: 1;
  readonly kind: "time_series";
  readonly domain: "raw_signal" | "waveform_residual";
  readonly streamEpoch: number;
  readonly provenance: DerivationProvenance;
  readonly sampleRateHz: number;
  readonly timestampSource: TimestampSource;
  readonly elapsedOrigin: ElapsedOrigin;
  readonly replay: ReplayPositionMeta | null;
  readonly discontinuityBeforeFirstSample: SourceDiscontinuityReason;
  readonly gapDurationBeforeFirstSampleSec: number;
  readonly vizTransportDropCountBeforeBatch: number;
  readonly channels: readonly ChannelMeta[];
  readonly sampleSequences: readonly number[];
  readonly sampleTimestampsUs: readonly number[];
  readonly elapsedSecs: readonly number[];
  readonly samples: readonly (readonly number[])[];
  readonly residualMeta?: ResidualMeta | null;
}

export interface ChannelSpectrum {
  readonly channelId: string;
  readonly aggregationKind: ChannelAggregationKind;
  readonly status: NumericValidityStatus;
  readonly psdUv2PerHz: readonly number[] | null;
  readonly bandsUv2: CanonicalBands | null;
  readonly bandsRelative: CanonicalBands | null;
  readonly centroidHz: number | null;
  readonly spectralEntropy: number | null;
  readonly dominantHz: number | null;
}

export interface PsdSpectrumFrame {
  readonly schemaVersion: 1;
  readonly kind: "psd_spectrum";
  readonly inputDomain: "raw_signal" | "waveform_residual";
  readonly streamEpoch: number;
  readonly window: WindowCoordinate;
  readonly provenance: DerivationProvenance;
  readonly sampleRateHz: number;
  readonly windowSamples: number;
  readonly hopSamples: number;
  readonly windowFn: "hann_periodic";
  readonly detrend: "constant" | "none";
  readonly scaling: "density";
  readonly units: "uV^2/Hz";
  readonly frequenciesHz: readonly number[];
  readonly channels: readonly ChannelSpectrum[];
}

export interface SignedSpectralDeltaFrame {
  readonly schemaVersion: 1;
  readonly kind: "signed_spectral_delta";
  readonly streamEpoch: number;
  readonly inputWindowA: WindowCoordinate;
  readonly inputWindowB: WindowCoordinate;
  readonly baselinePolicy?:
    | "fixed_range_mean"
    | "live_window_vs_replay_window"
    | "paired_window"
    | null;
  readonly provenance: DerivationProvenance;
  readonly labelA: string;
  readonly labelB: string;
  readonly alignmentMode: AlignmentMode;
  readonly syncOffsetUs: number | null;
  readonly status: NumericValidityStatus;
  readonly units: "signed_uV^2/Hz";
  readonly frequenciesHz: readonly number[];
  readonly psdDeltaUv2PerHz: readonly number[] | null;
  readonly bandDeltaUv2: Readonly<Record<string, number | null>> | null;
  readonly bandLog2Ratio: Readonly<Record<string, number | null>> | null;
  readonly bandLog2Status: Readonly<Record<string, NumericValidityStatus>>;
  readonly deltaCentroidHz: number | null;
  readonly deltaEntropy: number | null;
}

export interface RelationalMetricsFrame {
  readonly schemaVersion: 1;
  readonly kind: "relational_metrics";
  readonly streamEpoch: number;
  readonly inputWindowA: WindowCoordinate;
  readonly inputWindowB: WindowCoordinate;
  readonly provenance: DerivationProvenance;
  readonly labelA: string;
  readonly labelB: string;
  readonly alignmentMode: AlignmentMode;
  readonly syncOffsetUs: number | null;
  readonly appliedSampleLag: number | null;
  readonly subSampleResidualUs: number | null;
  readonly windowSamples: number;
  readonly pearsonR: number | null;
  readonly pearsonStatus: NumericValidityStatus;
  readonly coherenceFrequenciesHz: readonly number[] | null;
  readonly coherence: readonly number[] | null;
  readonly coherenceStatus: NumericValidityStatus;
  readonly phaseDiffRad: number | null;
  readonly phaseStatus: NumericValidityStatus;
}

export type TypedSignalFrame =
  | TimeSeriesFrame
  | PsdSpectrumFrame
  | SignedSpectralDeltaFrame
  | RelationalMetricsFrame;

export type SignalPayloadKind = TypedSignalFrame["kind"];

export interface StreamEnvelopeHeader {
  readonly streamOutputKey: string;
  readonly streamEpoch: number;
}

export type StreamEnvelope =
  | (StreamEnvelopeHeader & {
      readonly envelopeType: "data";
      readonly outputId: string;
      readonly payload: TypedSignalFrame;
    })
  | (StreamEnvelopeHeader & {
      readonly envelopeType: "status";
      readonly outputId: string;
      readonly scope: "upstream_stream" | "subscriber_ws";
      readonly slotState:
        "warming_up" | "gapped" | "ended" | "paused" | "error";
      readonly reason: string;
      readonly processorDropCount: number;
      readonly subscriberDropCount: number;
      readonly detail?: string | null;
    })
  | (StreamEnvelopeHeader & {
      readonly envelopeType: "reset";
      readonly scope: "upstream_stream" | "subscriber_ws";
      readonly reason: ResetReason;
      readonly loopEpoch: number | null;
      readonly playbackPositionSec: number | null;
      readonly subscriberDropCount: number;
    })
  | (StreamEnvelopeHeader & {
      readonly envelopeType: "end";
      readonly reason:
        "capture_eof" | "live_session_ended" | "transform_closed";
      readonly finalSequence: number | null;
    });

// --- Plugin & Lifecycle Contracts ---

export type ConfigFieldSpec =
  | {
      readonly key: string;
      readonly label: string;
      readonly type: "number";
      readonly min: number;
      readonly max: number;
      readonly step: number;
      readonly unit?: string;
    }
  | { readonly key: string; readonly label: string; readonly type: "boolean" }
  | {
      readonly key: string;
      readonly label: string;
      readonly type: "enum";
      readonly options: readonly {
        readonly value: string;
        readonly label: string;
      }[];
    };

export interface UserInputSlotSpec {
  readonly slotId: string;
  readonly label: string;
  readonly required: boolean;
  readonly acceptedKinds: readonly SignalPayloadKind[];
  readonly acceptedUnits: readonly string[];
  readonly channelArity: "single" | "multi" | "any";
  readonly quickCycleEligible: boolean;
}

export interface DeliverySlotSpec {
  readonly deliverySlotId: string;
  readonly acceptedKinds: readonly SignalPayloadKind[];
}

export interface UserSlotBinding {
  readonly slotId: string;
  readonly sourceLabel?: string;
  readonly streamOutputKey: string;
  readonly outputId: string;
  readonly payloadKind: SignalPayloadKind;
  readonly units: string;
  readonly projection: ChannelProjectionSpec;
}

export type StreamSubscriptionRequest =
  | {
      readonly subscriptionKey: string;
      readonly deliverySlotId: string;
      readonly mode: "direct";
      readonly streamOutputKey: string;
      readonly outputId: string;
      readonly projection: ChannelProjectionSpec;
    }
  | {
      readonly subscriptionKey: string;
      readonly deliverySlotId: string;
      readonly mode: "transform";
      readonly transformId: string;
      readonly transformVersion: string;
      readonly inputBindings: Readonly<
        Record<
          string,
          {
            readonly streamOutputKey: string;
            readonly outputId: string;
            readonly projection: ChannelProjectionSpec;
          }
        >
      >;
      readonly params: Readonly<Record<string, unknown>>;
      readonly outputId: string;
      readonly outputProjection?: ChannelProjectionSpec;
    };

export interface ResolvedSlotMeta {
  readonly deliverySlotId: string;
  readonly sourceLabel: string;
  readonly streamOutputKey: string;
  readonly outputId: string;
  readonly projection: ChannelProjectionSpec;
  readonly streamEpoch: number;
}

export interface MarkerOverlayItem {
  readonly id: string;
  readonly captureId: string;
  readonly kind: "point" | "range_start" | "range_end";
  readonly label: string;
  readonly tags: readonly string[];
  readonly displayAtSeconds: number;
  readonly originalAtSeconds: number;
  readonly rangeId: string | null;
  readonly revision: number;
  readonly isSyncAnchor: boolean;
}

export interface IncompatibleInputError {
  readonly code:
    | "incompatible_payload_kind"
    | "incompatible_units"
    | "incompatible_rate"
    | "incompatible_playback_rate"
    | "incompatible_same_capture_windows"
    | "incompatible_same_capture_offset"
    | "unmappable_upstream_timing"
    | "missing_channel";
  readonly slotId: string;
  readonly expected: string;
  readonly actual: string;
  readonly message: string;
}

export type SlotReadinessState =
  | "unbound"
  | "warming_up"
  | "ready"
  | "gapped"
  | "paused"
  | "ended"
  | "incompatible"
  | "error";

export interface DataIngestEvent {
  readonly paneBindingRevision: number;
  readonly deliverySlotId: string;
  readonly streamOutputKey: string;
  readonly streamEpoch: number;
  readonly slotState: SlotReadinessState;
  readonly frame: TypedSignalFrame | null;
  readonly error: IncompatibleInputError | string | null;
  readonly processorDropCount: number;
  readonly subscriberDropCount: number;
}

export type PaneInactiveReason =
  | "unbound"
  | "waiting_for_data"
  | "paused"
  | "ended"
  | "gapped"
  | "error"
  | "stale_input"
  | "partial_slot_loss";

export interface RenderTickState {
  readonly paneBindingRevision: number;
  readonly clockOwnerSlotId: string;
  readonly hostTimestampMs: number;
  readonly hostDeltaSec: number;
  readonly recordingDeltaSinceLastRenderSec: number;
  readonly hasNewDataSinceLastRender: boolean;
  readonly isStaleInput: boolean;
  readonly staleDurationSec: number;
  readonly paused: boolean;
  readonly hasReceivedAnyData?: boolean;
  readonly inactiveReason?: PaneInactiveReason | null;
  readonly slotEpochs: Readonly<Record<string, number>>;
}

export interface RendererCapabilities {
  readonly gpuContextKind: "none" | "canvas2d" | "webgl" | "webgl2";
  readonly gpuContextsRequired: number;
  readonly supportsFixedScaling: boolean;
  readonly supportsDetrend: boolean;
  readonly supportsDynamicNormalizationToggle: false;
  readonly supportsSmoothingToggle: false;
  readonly supportsPresetCatalog: boolean;
  readonly supportsSeed: boolean;
  readonly engineInternalEffects: readonly string[];
}

export interface DriverMappingEntry {
  readonly id: string;
  readonly line: string;
  readonly severity: "normal" | "caveat";
  readonly compatibilityClass: PropertyCompatibilityClass;
  readonly activeLayer: "mapping" | "engine_internal" | "telemetry";
}

export interface VisualizationRendererInstance<
  TConfig = Record<string, unknown>,
> {
  mount(container: HTMLElement, signal: AbortSignal): Promise<void>;
  ingest(event: DataIngestEvent): void;
  render(tick: RenderTickState): void;
  reset(event: ResetEvent): void;
  onBindingsChange(
    meta: Readonly<Record<string, ResolvedSlotMeta | null>>,
    paneBindingRevision: number,
  ): void;
  onConfigChange(nextConfig: TConfig): void;
  onMarkersChange?(markers: readonly MarkerOverlayItem[]): void;
  onPauseStateChange?(pausedOrStale: boolean): void;
  onVisibilityChange(visible: boolean): void;
  resize(width: number, height: number, dpr: number): void;
  describeMapping(): readonly DriverMappingEntry[];
  describeTraceDetails?(): readonly {
    readonly id: string;
    readonly heading: string;
    readonly lines: readonly string[];
  }[];
  exportLineageSnapshot?(): Readonly<Record<string, unknown>>;
  dispose(): void;
}

export interface VisualizationPluginDescriptor<
  TConfig = Record<string, unknown>,
> {
  readonly pluginId: string;
  readonly pluginVersion: string;
  readonly contractVersion: 1;
  readonly configSchemaVersion: number;
  readonly displayName: string;
  readonly mode: "raw" | "exploratory" | "scientific";
  readonly userInputSlots: readonly UserInputSlotSpec[];
  readonly deliverySlots: readonly DeliverySlotSpec[];
  readonly configFields: readonly ConfigFieldSpec[];
  readonly capabilities: RendererCapabilities;
  defaultConfig(): TConfig;
  validateConfig(raw: unknown): TConfig;
  migrateConfig?(fromVersion: number, raw: unknown): TConfig;
  resolveSubscriptions(
    userBindings: Readonly<Record<string, UserSlotBinding | null>>,
    config: TConfig,
  ): readonly StreamSubscriptionRequest[];
  createInstance(init: {
    readonly paneId: string;
    readonly initialConfig: TConfig;
    readonly onContextLost?: () => void;
    readonly onContextRestored?: () => void;
    readonly onFatalError?: (err: Error) => void;
    readonly onConfigUpdate?: (patch: Record<string, unknown>) => void;
  }): VisualizationRendererInstance<TConfig>;
}

export type {
  AcquireLeaseBody,
  AcquireLeaseReply,
  ActiveOutputInventory,
  CaptureMarkerRangeSummary,
  CaptureSourceInventory,
  CreateReplayBody,
  CreateReplayReply,
  CreateTransformBody,
  CreateTransformReply,
  ExperimentPaneSpec,
  ExperimentRecord,
  ExperimentSpec,
  ExperimentSummary,
  LiveSourceInventory,
  LocalPlaybackSpec,
  LogicalInputRef,
  LogicalPlaybackGroupSpec,
  LogicalPlaybackMember,
  LogicalSourceSpec,
  LogicalTransformSpec,
  MarkerDriftWarning,
  UpdateReplayBody,
  UpdateReplayReply,
  VisualizationApi,
  VisualizationSourcesInventory,
  VisualizationStatusReply,
} from "./experiment-contracts";
