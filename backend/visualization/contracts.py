"""Frozen Pydantic v2 wire contracts mirroring SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.

Capability: visualization workspace (Phase 1). Engine-independent typed signal frames,
normalized stream envelopes, channel projections, canonical sharing keys, and logical
experiment manifests. Zero Butterchurn-specific symbols or raw EEG in experiments.
"""

from __future__ import annotations

import hashlib
import json
import math
from typing import Annotated, Literal, Self

from pydantic import BaseModel, ConfigDict, Field, FiniteFloat, model_validator

MAX_BATCH_SAMPLES = 64
DEFAULT_SAMPLE_RATE_HZ = 256.0
EXPERIMENT_SCHEMA_VERSION = 1

TimestampSource = Literal["sample-relative", "sdk-source"]
ElapsedOrigin = Literal["capture_start", "live_session_start"]
SourceDiscontinuityReason = Literal[
    "none",
    "channel_layout_change",
    "sample_clock_discontinuity",
    "host_arrival_gap",
]
ResetReason = Literal[
    "seek",
    "loop_wrap",
    "source_switch",
    "config_change",
    "source_discontinuity",
    "viz_queue_drop",
]
NumericValidityStatus = Literal[
    "valid",
    "warming_up",
    "flat",
    "insufficient_data",
    "gapped",
    "viz_queue_drop",
    "zero_denominator",
    "blocked_independent_clocks",
    "blocked_independent_streams",
]
AlignmentMode = Literal[
    "shared_clock",
    "linked_playback_offset",
    "independent_streams",
]
ChannelAggregationKind = Literal[
    "single_channel",
    "multi_channel_independent",
    "pre_fft_waveform_mean",
    "post_fft_power_mean",
]
SignalPayloadKind = Literal[
    "time_series",
    "psd_spectrum",
    "signed_spectral_delta",
    "relational_metrics",
]
SlotState = Literal["warming_up", "gapped", "ended", "paused", "error"]
EnvelopeScope = Literal["upstream_stream", "subscriber_ws"]
ChannelUnits = Literal["uV", "G", "dps", "au"]


class StrictFrozenModel(BaseModel):
    """Base contract model enforcing immutable payloads and rejecting extra keys."""

    model_config = ConfigDict(extra="forbid", frozen=True)


class ChannelProjectionSpec(StrictFrozenModel):
    """Typed channel and aggregation selection across leases and transforms."""

    channels: tuple[str, ...] | Literal["ALL"]
    aggregationKind: ChannelAggregationKind = "multi_channel_independent"

    @model_validator(mode="after")
    def validate_channels(self) -> Self:
        if self.channels == "ALL":
            if self.aggregationKind == "single_channel":
                raise ValueError("single_channel aggregation requires one channel.")
            return self
        if not self.channels:
            raise ValueError("Channel projection list must not be empty.")
        if any(not ch for ch in self.channels):
            raise ValueError("Channel names must be nonempty.")
        if len(set(self.channels)) != len(self.channels):
            raise ValueError("Channel projection must not contain duplicates.")
        if self.aggregationKind == "single_channel" and len(self.channels) != 1:
            raise ValueError("single_channel aggregation requires one channel.")
        return self


class DerivationProvenance(StrictFrozenModel):
    """Lineage metadata for a live, replay, or transformed signal output."""

    streamOutputKey: str = Field(min_length=1)
    producerId: str = Field(min_length=1)
    producerVersion: str = Field(min_length=1)
    sourceRunId: str | None = None
    captureId: str | None = None
    inputOutputKeys: tuple[str, ...] = ()
    paramsHash: str = Field(min_length=1)


class ReplayPositionMeta(StrictFrozenModel):
    """Playback timeline coordinates attached to replay-derived frames."""

    playbackInstanceId: str = Field(min_length=1)
    playbackGroupId: str | None = None
    playbackPositionSec: FiniteFloat = Field(ge=0.0)
    loopEpoch: int = Field(ge=0)
    speed: FiniteFloat = Field(gt=0.0, le=4.0)
    paused: bool = False


class WindowCoordinate(StrictFrozenModel):
    """Unambiguous window coordinate metadata for spectral and relational outputs."""

    startSequence: int = Field(ge=0)
    endSequence: int = Field(ge=0)
    startSampleTimestampUs: int = Field(ge=0)
    endSampleTimestampUs: int = Field(ge=0)
    timestampSource: TimestampSource
    centerElapsedSec: FiniteFloat = Field(ge=0.0)
    elapsedOrigin: ElapsedOrigin
    windowSampleCount: int = Field(ge=1)
    replay: ReplayPositionMeta | None = None


class ChannelMeta(StrictFrozenModel):
    """Channel identity, physical units, and aggregation semantics."""

    channelId: str = Field(min_length=1)
    label: str = Field(min_length=1)
    units: ChannelUnits = "uV"
    aggregationKind: ChannelAggregationKind = "single_channel"


class CanonicalBands(StrictFrozenModel):
    """Canonical five-band EEG power summary (absolute uV^2 or relative [0..1])."""

    delta: FiniteFloat = Field(ge=0.0)
    theta: FiniteFloat = Field(ge=0.0)
    alpha: FiniteFloat = Field(ge=0.0)
    beta: FiniteFloat = Field(ge=0.0)
    gamma: FiniteFloat = Field(ge=0.0)


class ResidualMeta(StrictFrozenModel):
    """Alignment metadata for waveform residual frames."""

    alignmentMode: Literal["shared_clock", "linked_playback_offset"]
    syncOffsetUs: int
    appliedSampleLag: int
    subSampleResidualUs: FiniteFloat


class TimeSeriesFrame(StrictFrozenModel):
    """Contiguous calibrated time-series batch (1 <= N <= 64, never crossing breaks)."""

    schemaVersion: Literal[1] = 1
    kind: Literal["time_series"] = "time_series"
    domain: Literal["raw_signal", "waveform_residual"] = "raw_signal"
    streamEpoch: int = Field(ge=0)
    provenance: DerivationProvenance
    sampleRateHz: FiniteFloat = Field(gt=0.0)
    timestampSource: TimestampSource
    elapsedOrigin: ElapsedOrigin
    replay: ReplayPositionMeta | None = None
    discontinuityBeforeFirstSample: SourceDiscontinuityReason = "none"
    gapDurationBeforeFirstSampleSec: FiniteFloat = Field(default=0.0, ge=0.0)
    vizTransportDropCountBeforeBatch: int = Field(default=0, ge=0)
    channels: tuple[ChannelMeta, ...] = Field(min_length=1)
    sampleSequences: tuple[int, ...] = Field(min_length=1, max_length=MAX_BATCH_SAMPLES)
    sampleTimestampsUs: tuple[int, ...] = Field(
        min_length=1, max_length=MAX_BATCH_SAMPLES
    )
    elapsedSecs: tuple[FiniteFloat, ...] = Field(
        min_length=1, max_length=MAX_BATCH_SAMPLES
    )
    samples: tuple[tuple[FiniteFloat, ...], ...] = Field(
        min_length=1, max_length=MAX_BATCH_SAMPLES
    )
    residualMeta: ResidualMeta | None = None

    @model_validator(mode="after")
    def validate_batch_shapes(self) -> Self:
        batch_len = len(self.samples)
        if (
            len(self.sampleSequences) != batch_len
            or len(self.sampleTimestampsUs) != batch_len
            or len(self.elapsedSecs) != batch_len
        ):
            raise ValueError("Per-sample coordinate lengths must match sample count.")
        chan_count = len(self.channels)
        for row in self.samples:
            if len(row) != chan_count:
                raise ValueError("Each sample row width must match channel count.")
        return self


class ChannelSpectrum(StrictFrozenModel):
    """Per-channel nonnegative Welch PSD entry with explicit validity status."""

    channelId: str = Field(min_length=1)
    aggregationKind: ChannelAggregationKind
    status: NumericValidityStatus
    psdUv2PerHz: tuple[FiniteFloat, ...] | None = None
    bandsUv2: CanonicalBands | None = None
    bandsRelative: CanonicalBands | None = None
    centroidHz: FiniteFloat | None = None
    spectralEntropy: FiniteFloat | None = None
    dominantHz: FiniteFloat | None = None


class PsdSpectrumFrame(StrictFrozenModel):
    """Nonnegative per-channel Welch PSD frame over 0.5-100 Hz."""

    schemaVersion: Literal[1] = 1
    kind: Literal["psd_spectrum"] = "psd_spectrum"
    inputDomain: Literal["raw_signal", "waveform_residual"] = "raw_signal"
    streamEpoch: int = Field(ge=0)
    window: WindowCoordinate
    provenance: DerivationProvenance
    sampleRateHz: FiniteFloat = Field(gt=0.0)
    windowSamples: int = Field(ge=1)
    hopSamples: int = Field(ge=1)
    windowFn: Literal["hann_periodic"] = "hann_periodic"
    detrend: Literal["constant", "none"] = "constant"
    scaling: Literal["density"] = "density"
    units: Literal["uV^2/Hz"] = "uV^2/Hz"
    frequenciesHz: tuple[FiniteFloat, ...] = Field(min_length=1)
    channels: tuple[ChannelSpectrum, ...] = Field(min_length=1)


class SignedSpectralDeltaFrame(StrictFrozenModel):
    """Signed spectral difference PSD_B(f) - PSD_A(f)."""

    schemaVersion: Literal[1] = 1
    kind: Literal["signed_spectral_delta"] = "signed_spectral_delta"
    streamEpoch: int = Field(ge=0)
    inputWindowA: WindowCoordinate
    inputWindowB: WindowCoordinate
    baselinePolicy: (
        Literal["fixed_range_mean", "live_window_vs_replay_window", "paired_window"]
        | None
    ) = None
    provenance: DerivationProvenance
    labelA: str = Field(min_length=1)
    labelB: str = Field(min_length=1)
    alignmentMode: AlignmentMode
    syncOffsetUs: int | None = None
    status: NumericValidityStatus
    units: Literal["signed_uV^2/Hz"] = "signed_uV^2/Hz"
    frequenciesHz: tuple[FiniteFloat, ...] = Field(min_length=1)
    psdDeltaUv2PerHz: tuple[FiniteFloat, ...] | None = None
    bandDeltaUv2: dict[str, FiniteFloat | None] | None = None
    bandLog2Ratio: dict[str, FiniteFloat | None] | None = None
    bandLog2Status: dict[str, NumericValidityStatus] = Field(default_factory=dict)
    deltaCentroidHz: FiniteFloat | None = None
    deltaEntropy: FiniteFloat | None = None


class RelationalMetricsFrame(StrictFrozenModel):
    """Binary relational metrics f(A, B) with hard shared-clock gate for coherence."""

    schemaVersion: Literal[1] = 1
    kind: Literal["relational_metrics"] = "relational_metrics"
    streamEpoch: int = Field(ge=0)
    inputWindowA: WindowCoordinate
    inputWindowB: WindowCoordinate
    provenance: DerivationProvenance
    labelA: str = Field(min_length=1)
    labelB: str = Field(min_length=1)
    alignmentMode: AlignmentMode
    syncOffsetUs: int | None = None
    appliedSampleLag: int | None = None
    subSampleResidualUs: FiniteFloat | None = None
    windowSamples: int = Field(ge=1)
    pearsonR: FiniteFloat | None = None
    pearsonStatus: NumericValidityStatus
    coherenceFrequenciesHz: tuple[FiniteFloat, ...] | None = None
    coherence: tuple[FiniteFloat, ...] | None = None
    coherenceStatus: NumericValidityStatus
    phaseDiffRad: FiniteFloat | None = None
    phaseStatus: NumericValidityStatus


TypedSignalFrame = Annotated[
    TimeSeriesFrame
    | PsdSpectrumFrame
    | SignedSpectralDeltaFrame
    | RelationalMetricsFrame,
    Field(discriminator="kind"),
]


class DataEnvelope(StrictFrozenModel):
    """Wire envelope carrying one validated signal payload."""

    streamOutputKey: str = Field(min_length=1)
    streamEpoch: int = Field(ge=0)
    envelopeType: Literal["data"] = "data"
    outputId: str = Field(min_length=1)
    payload: TypedSignalFrame


class StatusEnvelope(StrictFrozenModel):
    """Wire envelope carrying stream readiness or isolated subscriber drop status."""

    streamOutputKey: str = Field(min_length=1)
    streamEpoch: int = Field(ge=0)
    envelopeType: Literal["status"] = "status"
    outputId: str = Field(min_length=1)
    scope: EnvelopeScope
    slotState: SlotState
    reason: str = Field(min_length=1)
    processorDropCount: int = Field(default=0, ge=0)
    subscriberDropCount: int = Field(default=0, ge=0)
    detail: str | None = None


class ResetEnvelope(StrictFrozenModel):
    """Wire envelope resetting downstream state on seek, wrap, gap, or drop."""

    streamOutputKey: str = Field(min_length=1)
    streamEpoch: int = Field(ge=0)
    envelopeType: Literal["reset"] = "reset"
    scope: EnvelopeScope
    reason: ResetReason
    loopEpoch: int | None = None
    playbackPositionSec: FiniteFloat | None = None
    subscriberDropCount: int = Field(default=0, ge=0)


class EndEnvelope(StrictFrozenModel):
    """Terminal wire envelope emitted on capture EOF, live end, or teardown."""

    streamOutputKey: str = Field(min_length=1)
    streamEpoch: int = Field(ge=0)
    envelopeType: Literal["end"] = "end"
    reason: Literal["capture_eof", "live_session_ended", "transform_closed"]
    finalSequence: int | None = None


StreamEnvelope = Annotated[
    DataEnvelope | StatusEnvelope | ResetEnvelope | EndEnvelope,
    Field(discriminator="envelopeType"),
]


# --- Logical Saved Experiment Contracts (zero runtime handles, zero raw EEG) ---


class LogicalSourceSpec(StrictFrozenModel):
    """Experiment-scoped logical source definition (live or saved capture)."""

    logicalId: str = Field(min_length=1, max_length=128)
    kind: Literal["live", "capture"]
    captureId: str | None = None
    startSeconds: FiniteFloat | None = Field(default=None, ge=0.0)
    endSeconds: FiniteFloat | None = Field(default=None, ge=0.0)
    loop: bool | None = None
    speed: FiniteFloat | None = Field(default=None, gt=0.0, le=4.0)
    markerRangeId: str | None = None
    markerRevisionSnapshot: int | None = Field(default=None, ge=0)

    @model_validator(mode="after")
    def validate_source(self) -> Self:
        if self.kind == "capture" and not self.captureId:
            raise ValueError("Capture logical source requires captureId.")
        if (
            self.startSeconds is not None
            and self.endSeconds is not None
            and self.endSeconds <= self.startSeconds
        ):
            raise ValueError("endSeconds must exceed startSeconds.")
        return self


class LogicalPlaybackMember(StrictFrozenModel):
    """One capture source participating in a linked PlaybackGroup."""

    logicalSourceId: str = Field(min_length=1, max_length=128)
    memberOffsetSec: FiniteFloat = 0.0
    syncAnchorMarkerId: str | None = None
    syncAnchorRevision: int | None = Field(default=None, ge=0)


class LogicalPlaybackGroupSpec(StrictFrozenModel):
    """Experiment-scoped linked PlaybackGroup clock definition."""

    logicalGroupId: str = Field(min_length=1, max_length=128)
    loop: bool = True
    speed: FiniteFloat = Field(default=1.0, gt=0.0, le=4.0)
    members: tuple[LogicalPlaybackMember, ...] = Field(min_length=1)


class LogicalInputRef(StrictFrozenModel):
    """Logical reference from a transform or pane slot to an upstream output."""

    refKind: Literal["source", "transform"]
    logicalId: str = Field(min_length=1, max_length=128)
    outputId: str = Field(default="raw", min_length=1)
    projection: ChannelProjectionSpec


class LogicalTransformSpec(StrictFrozenModel):
    """Experiment-scoped logical transform node in the DAG."""

    logicalTransformId: str = Field(min_length=1, max_length=128)
    transformId: str = Field(min_length=1, max_length=128)
    transformVersion: str = Field(min_length=1, max_length=64)
    params: dict[str, object] = Field(default_factory=dict)
    inputRefs: dict[str, LogicalInputRef] = Field(min_length=1)


class LocalPlaybackSpec(StrictFrozenModel):
    """Per-pane playback preferences when not linked to a PlaybackGroup."""

    loop: bool = True
    speed: FiniteFloat = Field(default=1.0, gt=0.0, le=4.0)
    startSeconds: FiniteFloat | None = Field(default=None, ge=0.0)
    endSeconds: FiniteFloat | None = Field(default=None, ge=0.0)
    logicalGroupId: str | None = None

    @model_validator(mode="after")
    def validate_bounds(self) -> Self:
        if (
            self.startSeconds is not None
            and self.endSeconds is not None
            and self.endSeconds <= self.startSeconds
        ):
            raise ValueError("endSeconds must exceed startSeconds.")
        return self


class ExperimentPaneSpec(StrictFrozenModel):
    """Saved pane definition referencing logical sources/transforms only."""

    paneId: str = Field(min_length=1, max_length=128)
    title: str = Field(default="", max_length=160)
    pluginId: str = Field(min_length=1, max_length=128)
    pluginVersion: str = Field(default="1.0.0", min_length=1, max_length=64)
    configSchemaVersion: int = Field(default=1, ge=1)
    pluginConfig: dict[str, object] = Field(default_factory=dict)
    presetId: str | None = None
    userSlotRefs: dict[str, LogicalInputRef | None] = Field(default_factory=dict)
    localPlayback: LocalPlaybackSpec = Field(default_factory=LocalPlaybackSpec)


class ExperimentSpec(StrictFrozenModel):
    """Versioned logical visualization workspace manifest (zero raw EEG/handles)."""

    experimentSchemaVersion: int = Field(default=EXPERIMENT_SCHEMA_VERSION, ge=1)
    name: str = Field(min_length=1, max_length=160)
    description: str = Field(default="", max_length=1000)
    logicalSources: tuple[LogicalSourceSpec, ...] = ()
    logicalPlaybackGroups: tuple[LogicalPlaybackGroupSpec, ...] = ()
    logicalTransforms: tuple[LogicalTransformSpec, ...] = ()
    panes: tuple[ExperimentPaneSpec, ...] = ()
    layout: dict[str, object] = Field(default_factory=dict)

    @model_validator(mode="after")
    def validate_finite_structures(self) -> Self:
        _assert_finite_json_value(self.layout, "layout")
        for tx in self.logicalTransforms:
            _assert_finite_json_value(tx.params, f"transform {tx.logicalTransformId}")
        for pane in self.panes:
            _assert_finite_json_value(pane.pluginConfig, f"pane {pane.paneId}")
        return self


class ExperimentSummary(StrictFrozenModel):
    """Metadata list entry for saved visualization experiments."""

    id: str = Field(min_length=1)
    name: str = Field(min_length=1)
    description: str
    experimentSchemaVersion: int = Field(ge=1)
    paneCount: int = Field(ge=0)
    createdAt: str
    updatedAt: str


class MarkerDriftWarning(StrictFrozenModel):
    """Flags when a saved marker range revision differs from current CaptureStore."""

    logicalSourceId: str
    captureId: str
    markerRangeId: str
    savedRevision: int
    currentRevision: int | None


class ExperimentRecord(StrictFrozenModel):
    """Loaded experiment manifest annotated with availability/drift diagnostics."""

    id: str = Field(min_length=1)
    createdAt: str
    updatedAt: str
    spec: ExperimentSpec | None = None
    rawSpec: dict[str, object] | None = None
    missingCaptureIds: tuple[str, ...] = ()
    markerDriftWarnings: tuple[MarkerDriftWarning, ...] = ()
    unsupportedSchemaVersion: bool = False


def _assert_finite_json_value(value: object, context: str) -> None:
    """Reject NaN/Infinity nested inside arbitrary dict/list config/layout payloads."""
    if isinstance(value, float):
        if not math.isfinite(value):
            raise ValueError(f"Non-finite float in {context}.")
        return
    if isinstance(value, dict):
        for key, item in value.items():
            if not isinstance(key, str):
                raise ValueError(f"Non-string key in {context}.")
            _assert_finite_json_value(item, f"{context}.{key}")
        return
    if isinstance(value, list | tuple):
        for idx, item in enumerate(value):
            _assert_finite_json_value(item, f"{context}[{idx}]")


def canonical_json(value: object) -> str:
    """Deterministic canonical JSON string used for SharingKey and payload hashes."""
    return json.dumps(value, sort_keys=True, separators=(",", ":"), allow_nan=False)


def canonical_sha256(value: object) -> str:
    """SHA-256 hex digest of canonical JSON representation."""
    return hashlib.sha256(canonical_json(value).encode("utf-8")).hexdigest()
