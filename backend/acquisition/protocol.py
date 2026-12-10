"""Versioned native-process messages, independent of AppKit and Bluetooth.

Capability: Athena acquisition / DOE-89 producer protocol.
First-party wire schema (`PRODUCER_CONTRACT_VERSION = "1.0.0"`, wire
`schema_version = 1`) preserving legacy 4-channel EegEvent while adding
additive telemetry, control, discontinuity, and raw-debug event shapes.
Related: openmuse_framing.py, openmuse_control.py, telemetry_hooks.py,
worker_io.py, service.py.
"""

from typing import Annotated, Literal, Self

from pydantic import (
    AwareDatetime,
    BaseModel,
    ConfigDict,
    Field,
    FiniteFloat,
    TypeAdapter,
    ValidationError,
    model_validator,
)

PRODUCER_CONTRACT_VERSION = "1.0.0"
MAX_EVENT_BYTES = 100_000

PRIMARY_EEG_CHANNELS: tuple[str, ...] = ("TP9", "AF7", "AF8", "TP10")
AUX_EEG_CHANNELS: tuple[str, ...] = ("AUX_1", "AUX_2", "AUX_3", "AUX_4")
IMU_CHANNELS: tuple[str, ...] = (
    "ACC_X",
    "ACC_Y",
    "ACC_Z",
    "GYRO_X",
    "GYRO_Y",
    "GYRO_Z",
)
OPTICS_CHANNEL_MAP: dict[str, tuple[str, ...]] = {
    "0x34": (
        "OPTICS_LI_NIR",
        "OPTICS_RI_NIR",
        "OPTICS_LI_IR",
        "OPTICS_RI_IR",
    ),
    "0x35": (
        "OPTICS_LO_NIR",
        "OPTICS_RO_NIR",
        "OPTICS_LO_IR",
        "OPTICS_RO_IR",
        "OPTICS_LI_NIR",
        "OPTICS_RI_NIR",
        "OPTICS_LI_IR",
        "OPTICS_RI_IR",
    ),
    "0x36": (
        "OPTICS_LO_NIR",
        "OPTICS_RO_NIR",
        "OPTICS_LO_IR",
        "OPTICS_RO_IR",
        "OPTICS_LI_NIR",
        "OPTICS_RI_NIR",
        "OPTICS_LI_IR",
        "OPTICS_RI_IR",
        "OPTICS_LO_RED",
        "OPTICS_RO_RED",
        "OPTICS_LO_AMB",
        "OPTICS_RO_AMB",
        "OPTICS_LI_RED",
        "OPTICS_RI_RED",
        "OPTICS_LI_AMB",
        "OPTICS_RI_AMB",
    ),
}

DiscontinuityKind = Literal[
    "none",
    "inferred_packet_skip",
    "inferred_subpacket_skip",
    "duplicate_counter",
    "out_of_order_counter",
    "ambiguous_gap_or_reset",
    "host_arrival_gap",
    "clock_large_backward_anomaly",
    "clock_reset_jump",
]

StreamAvailabilityState = Literal[
    "expected_not_yet_observed",
    "live_unvalidated",
    "live_verified",
    "absent_in_preset",
    "unsupported_by_transport",
    "undecoded_pending_spec",
    "disabled_by_default",
    "stale",
    "permanently_unavailable",
]

BandKey = Literal["delta", "theta", "alpha", "beta", "gamma"]
BAND_KEYS: tuple[BandKey, ...] = ("delta", "theta", "alpha", "beta", "gamma")
BandScoreStatus = Literal["valid", "warming_up", "constant_baseline", "unavailable"]


class ProtocolError(ValueError):
    """The native process violated its declared event contract."""


class Device(BaseModel):
    """A stable device identifier and a display name from discovery."""

    model_config = ConfigDict(extra="forbid", strict=True)
    id: str = Field(min_length=1)
    name: str = Field(min_length=1)


class PacketTimingMeta(BaseModel):
    """Preserved raw BLE packet/subpacket header metadata and integrity markers."""

    model_config = ConfigDict(frozen=True, extra="forbid", strict=True)
    ble_notification_seq: int = Field(ge=0)
    characteristic_uuid: str = Field(min_length=1)
    packet_in_notification: int = Field(ge=0)
    pkt_index: int = Field(ge=0, le=255)
    pkt_time_raw: int = Field(ge=0, le=0xFFFF_FFFF)
    pkt_id_tag: int = Field(ge=0, le=255)
    subpkt_tag: int = Field(ge=0, le=255)
    subpkt_position: int = Field(ge=0)
    openmuse_subpkt_index: int | None = Field(default=None, ge=0, le=255)
    raw_pkt_unknown1_hex: str = Field(pattern=r"^[0-9a-f]{6}$")
    raw_subpkt_counter_byte: int = Field(ge=0, le=255)
    raw_subpkt_unknown_hex: str = Field(pattern=r"^[0-9a-f]{6}$")
    candidate_sensor_counter: int = Field(ge=0, le=255)
    counter_semantics_validated: Literal[False] = False
    sample_in_subpkt: int = Field(ge=0)
    samples_in_subpkt: int = Field(ge=1)
    nominal_subpkt_offset_sec: FiniteFloat = Field(le=0.0)
    continuity_epoch: int = Field(ge=0)
    physical_discontinuity_before: DiscontinuityKind = "none"
    discontinuity_occurrence_id: str | None = Field(default=None, max_length=160)


class EventBase(BaseModel):
    """Context needed to attribute an event to its SDK and ordered stream."""

    model_config = ConfigDict(extra="forbid", strict=True)
    schema_version: Literal[1]
    sdk_version: str = Field(min_length=1)
    sequence: int = Field(ge=0)
    transport: Literal["libmuse", "openmuse"] = "libmuse"


class DevicesEvent(EventBase):
    """The current discovery snapshot; an empty list is a valid result."""

    type: Literal["devices"]
    devices: list[Device]


class ConnectionEvent(EventBase):
    """Connection progress reported by the native callback."""

    type: Literal["connection"]
    state: Literal["scanning", "connecting", "connected", "disconnected"]
    device_id: str


class SampledEventBase(EventBase):
    """Shared envelope for all decoded sensor sample events."""

    timestamp_us: int = Field(ge=0)
    timestamp_source: Literal["sdk-source", "sample-relative"] = "sdk-source"


class ChannelSampleEvent(SampledEventBase):
    """Compact shared vector schema for multi-channel sampled sensor payloads."""

    channels: list[str] = Field(min_length=1)
    values: list[FiniteFloat] = Field(min_length=1)

    @model_validator(mode="after")
    def matching_unique_channels(self) -> Self:
        """Reject ambiguous channel/value mappings cleanly."""
        if len(self.channels) != len(self.values):
            raise ValueError("Channel and value counts differ")
        if len(set(self.channels)) != len(self.channels) or not all(self.channels):
            raise ValueError("Channel names must be unique and nonempty")
        return self


class EegEvent(ChannelSampleEvent):
    """Primary four-channel EEG values and an explicitly identified clock source."""

    type: Literal["eeg"]
    observed_monotonic_sec: FiniteFloat | None = Field(default=None, ge=0.0)
    packet_meta: PacketTimingMeta | None = None

    @model_validator(mode="after")
    def validate_primary_eeg_cardinality(self) -> Self:
        """Enforce 1-4 primary channels on OpenMuse and packet-framed EEG."""
        if (self.transport == "openmuse" or self.packet_meta is not None) and len(
            self.channels
        ) > 4:  # noqa: PLR2004
            raise ValueError("Primary EEG event exceeds four channels")
        return self


class AuxEegEvent(ChannelSampleEvent):
    """Auxiliary EEG channels (AUX_1..AUX_4) separated from 4-channel primary EEG."""

    type: Literal["aux_eeg"]
    channels: list[str] = Field(min_length=1, max_length=4)
    values: list[FiniteFloat] = Field(min_length=1, max_length=4)
    units: Literal["uV"] = "uV"
    nominal_rate_hz: FiniteFloat = Field(default=256.0, ge=256.0, le=256.0)
    observed_monotonic_sec: FiniteFloat = Field(ge=0.0)
    packet_meta: PacketTimingMeta


class OpticsEvent(ChannelSampleEvent):
    """Athena PPG/fNIRS optical channels in arbitrary units (`optical_au`)."""

    type: Literal["optics"]
    source_tag: Literal["0x34", "0x35", "0x36"]
    channels: list[str] = Field(min_length=4, max_length=16)
    values: list[FiniteFloat] = Field(min_length=4, max_length=16)
    units: Literal["optical_au"] = "optical_au"
    nominal_rate_hz: FiniteFloat = Field(default=64.0, ge=64.0, le=64.0)
    observed_monotonic_sec: FiniteFloat = Field(ge=0.0)
    packet_meta: PacketTimingMeta

    @model_validator(mode="after")
    def validate_optics_layout(self) -> Self:
        expected = OPTICS_CHANNEL_MAP[self.source_tag]
        if tuple(self.channels) != expected:
            raise ValueError("Optics channels do not match source_tag layout")
        return self


class ImuEvent(ChannelSampleEvent):
    """6-axis Athena IMU accelerometer (`g`) and gyroscope (`deg/s`) sample."""

    type: Literal["imu"]
    channels: list[str] = Field(min_length=6, max_length=6)
    values: list[FiniteFloat] = Field(min_length=6, max_length=6)
    acc_units: Literal["g"] = "g"
    gyro_units: Literal["deg/s"] = "deg/s"
    nominal_rate_hz: FiniteFloat = Field(default=52.0, ge=52.0, le=52.0)
    observed_monotonic_sec: FiniteFloat = Field(ge=0.0)
    packet_meta: PacketTimingMeta

    @model_validator(mode="after")
    def validate_imu_layout(self) -> Self:
        if tuple(self.channels) != IMU_CHANNELS:
            raise ValueError("IMU channels must match exact 6-axis order")
        return self


class ControlAllowlistSnapshot(BaseModel):
    """Strictly allowlisted device metadata; never retains hn/sn/mac/unknown keys."""

    model_config = ConfigDict(frozen=True, extra="forbid", strict=True)
    schema_version: Literal[1] = 1
    fw: str | None = Field(default=None, max_length=64)
    hw: str | None = Field(default=None, max_length=64)
    rc: int | None = None
    bp: FiniteFloat | None = Field(default=None, ge=0.0, le=100.0)
    preset: str | None = Field(default=None, max_length=32)
    ps: int | None = None
    captured_monotonic_sec: FiniteFloat = Field(ge=0.0)
    captured_host_utc: AwareDatetime
    source: Literal["run_handshake", "during_capture", "unavailable"]


class ControlEvent(EventBase):
    """Allowlisted CONTROL notification summary and framing/parse status."""

    type: Literal["control"]
    command_context: str | None = Field(default=None, max_length=64)
    parse_status: Literal[
        "ok",
        "framing_error",
        "partial_truncated",
        "invalid_json",
        "invalid_utf8",
        "oversized_dropped",
    ]
    allowlisted: ControlAllowlistSnapshot
    unknown_key_count: int = Field(ge=0)
    byte_length: int = Field(ge=0)
    observed_monotonic_sec: FiniteFloat = Field(ge=0.0)
    received_host_utc: AwareDatetime


MAX_RAW_U16_ADC = 65535.0
DRL_REF_STAGE3B_COUNT = 2


class BatteryEvent(EventBase):
    """Decoded Athena battery SOC percentage (temp/voltage unverified)."""

    type: Literal["battery"]
    channels: tuple[Literal["BATTERY_PERCENT"]] = ("BATTERY_PERCENT",)
    percent: FiniteFloat = Field(ge=0.0, le=100.0)
    source_tag: Literal["0x88", "0x98", "control_bp"]
    nominal_rate_hz: FiniteFloat = Field(ge=0.0)
    payload_bytes_len: int = Field(ge=0)
    trailing_bytes_undecoded: bool
    temperature_c: FiniteFloat | None = None
    voltage_mv: FiniteFloat | None = None
    observed_monotonic_sec: FiniteFloat = Field(ge=0.0)
    host_utc: AwareDatetime
    packet_meta: PacketTimingMeta | None = None


class DrlRefEvent(SampledEventBase):
    """Stage 3A presence marker or gated Stage 3B neutral raw 0x53 channels."""

    type: Literal["drl_ref"]
    status: Literal["undecoded_pending_spec", "decoded_unvalidated"]
    source_tag: Literal["0x53"] = "0x53"
    nominal_rate_hz: FiniteFloat = Field(default=32.0, ge=32.0, le=32.0)
    payload_bytes_len: Literal[24] = 24
    channels: list[Literal["DRL_REF_CH0_RAW", "DRL_REF_CH1_RAW"]]
    values: list[FiniteFloat]
    units: Literal["none", "raw_u16_adc"] = "none"
    observed_monotonic_sec: FiniteFloat | None = Field(default=None, ge=0.0)
    packet_meta: PacketTimingMeta | None = None

    @model_validator(mode="after")
    def validate_stage_consistency(self) -> Self:
        if self.status == "undecoded_pending_spec":
            if self.channels or self.values or self.units != "none":
                raise ValueError(
                    "Stage 3A undecoded DrlRefEvent must have empty channels/values "
                    "and units='none'"
                )
        elif self.status == "decoded_unvalidated":
            valid_channels = self.channels == ["DRL_REF_CH0_RAW", "DRL_REF_CH1_RAW"]
            valid_values = len(self.values) == DRL_REF_STAGE3B_COUNT and all(
                0.0 <= value <= MAX_RAW_U16_ADC for value in self.values
            )
            if not (valid_channels and valid_values and self.units == "raw_u16_adc"):
                raise ValueError(
                    "Stage 3B decoded DrlRefEvent requires 2 raw_u16_adc values "
                    "in [0, 65535]"
                )
        return self


class RawDebugEvent(EventBase):
    """Opt-in capture-scoped raw BLE payload bytes, excluded from logs and legacy WS."""

    type: Literal["raw_debug"]
    capture_id: str = Field(min_length=1, max_length=100)
    debug_generation: int = Field(ge=1)
    characteristic_uuid: str = Field(min_length=1)
    direction: Literal["notify"] = "notify"
    payload_hex: str = Field(max_length=4096)
    payload_len: int = Field(ge=0)
    truncated: bool = False
    observed_monotonic_sec: FiniteFloat = Field(ge=0.0)
    host_utc: AwareDatetime


class DebugControlAckEvent(EventBase):
    """Worker acknowledgment after applying raw-debug capture state."""

    type: Literal["debug_control_ack"]
    request_id: str = Field(min_length=1, max_length=100)
    capture_id: str = Field(min_length=1, max_length=100)
    debug_generation: int = Field(ge=0)
    enabled: bool
    applied: bool
    reason: str | None = None


class ControlCommandAckEvent(EventBase):
    """Worker acknowledgment for read-only CONTROL status query commands."""

    type: Literal["control_command_ack"]
    command: Literal["query_control_status"]
    request_id: str = Field(min_length=1, max_length=100)
    applied: bool
    reason: str | None = None


class DiscontinuityEvent(EventBase):
    """Sanitized BLE framing/counter continuity break without raw payload bytes."""

    type: Literal["discontinuity"]
    kind: DiscontinuityKind
    characteristic_uuid: str = Field(min_length=1)
    stream_name: str = Field(min_length=1)
    pkt_index: int = Field(ge=0, le=255)
    subpkt_tag: int | None = Field(default=None, ge=0, le=255)
    subpkt_index: int | None = Field(default=None, ge=0, le=255)
    continuity_epoch: int = Field(ge=0)
    details: str = Field(min_length=1, max_length=256)
    observed_monotonic_sec: FiniteFloat = Field(ge=0.0)
    occurrence_id: str | None = Field(default=None, max_length=160)
    ble_notification_seq: int | None = Field(default=None, ge=0)
    packet_in_notification: int | None = Field(default=None, ge=0)


class LogEvent(EventBase):
    """SDK diagnostics, separated from the raw EEG stream."""

    type: Literal["log"]
    message: str


class ErrorEvent(EventBase):
    """A native error must fail a session rather than resemble a disconnect."""

    type: Literal["error"]
    message: str = Field(min_length=1)


NativeEvent = (
    DevicesEvent
    | ConnectionEvent
    | EegEvent
    | LogEvent
    | ErrorEvent
    | AuxEegEvent
    | OpticsEvent
    | ImuEvent
    | BatteryEvent
    | ControlEvent
    | DrlRefEvent
    | RawDebugEvent
    | DebugControlAckEvent
    | ControlCommandAckEvent
    | DiscontinuityEvent
)
_EVENT_ADAPTER: TypeAdapter[NativeEvent] = TypeAdapter(
    Annotated[NativeEvent, Field(discriminator="type")]
)


class ChannelBandsSnapshot(BaseModel):
    """Per-channel 5-band spectral powers and causal session score state."""

    model_config = ConfigDict(frozen=True, extra="forbid", strict=True)
    channel: str
    status: Literal["valid", "warming_up", "flat", "zero_power", "gapped"]
    absolute_uv2: dict[BandKey, FiniteFloat] | None = None
    absolute_log10: dict[BandKey, FiniteFloat] | None = None
    relative: dict[BandKey, FiniteFloat] | None = None
    session_score: dict[BandKey, FiniteFloat | None]
    score_status: dict[BandKey, BandScoreStatus]

    @model_validator(mode="after")
    def validate_per_band_score_semantics(self) -> Self:
        expected = set(BAND_KEYS)
        if set(self.session_score) != expected or set(self.score_status) != expected:
            raise ValueError(
                "session_score and score_status must cover all 5 canonical bands"
            )
        for band in BAND_KEYS:
            _validate_band_score_entry(
                self.status, self.score_status[band], self.session_score[band]
            )
        return self


def _validate_band_score_entry(
    window_status: str, score_status: BandScoreStatus, value: float | None
) -> None:
    if window_status != "valid" and (
        score_status != "unavailable" or value is not None
    ):
        raise ValueError(
            "Non-valid spectral window must set every band score_status='unavailable' "
            "and score=None"
        )
    if score_status == "valid" and (value is None or not 0.0 < value < 1.0):
        raise ValueError(
            "score_status='valid' requires FiniteFloat score in (0.0, 1.0)"
        )
    if score_status != "valid" and value is not None:
        raise ValueError(
            "Non-valid band score_status requires session_score[b] is None"
        )


class ArtifactCandidateState(BaseModel):
    """Explicit tri-state artifact candidate detection outcome."""

    model_config = ConfigDict(frozen=True, extra="forbid", strict=True)
    triggered: bool | None
    status: Literal[
        "triggered",
        "not_triggered",
        "unknown_missing_stream",
        "unknown_insufficient_coverage",
        "unknown_stale",
        "unknown_gapped",
        "unknown_insufficient_channels",
        "unavailable_pending_spec",
    ]
    metric_value: FiniteFloat | None = None
    threshold_value: FiniteFloat | None = None
    units: str | None = None


class ChannelContactCandidate(BaseModel):
    """N14-gated per-channel signal-health candidate (never claims good contact)."""

    model_config = ConfigDict(frozen=True, extra="forbid", strict=True)
    channel: str
    status: Literal[
        "unknown_no_data",
        "stale",
        "gapped",
        "unverified_candidate_poor",
        "unverified_candidate_artifact_confounded",
        "unverified_candidate_nominal_signal",
    ]
    is_flat: bool | None = None
    railing_fraction: FiniteFloat | None = None
    mains_ratio: FiniteFloat | None = None
    broadband_std_uv: FiniteFloat | None = None
    n14_validated: Literal[False] = False
    claim_label: Literal["signal_quality_unverified_n14_pending"] = (
        "signal_quality_unverified_n14_pending"
    )


class DerivedAnalyticsSnapshot(BaseModel):
    """Windowed spectral, session-score, artifact, and candidate-contact snapshot."""

    model_config = ConfigDict(frozen=True, extra="forbid", strict=True)
    schema_version: Literal[1] = 1
    contract_version: Literal["1.0.0"] = "1.0.0"
    algorithm_versions: dict[str, str]
    run_id: str
    capture_id: str | None = None
    scope: Literal[
        "live_session", "capture_aligned", "capture_offline", "range_offline"
    ]
    live_offline_parity_status: Literal[
        "comparable_zero_consumer_drops", "diverged_live_consumer_drops_occurred"
    ] = "comparable_zero_consumer_drops"
    window_index: int = Field(ge=0)
    window_start_elapsed_sec: FiniteFloat = Field(ge=0.0)
    window_end_elapsed_sec: FiniteFloat = Field(ge=0.0)
    window_center_elapsed_sec: FiniteFloat = Field(ge=0.0)
    elapsed_origin: Literal["live_session_start", "capture_start", "range_start"]
    window_start_sequence: int = Field(ge=0)
    window_end_sequence: int = Field(ge=0)
    window_sample_count: int = Field(ge=0, le=512)
    freshness: Literal["fresh", "stale", "ended"]
    last_eeg_observed_monotonic_sec: FiniteFloat | None = Field(default=None, ge=0.0)
    stale_for_sec: FiniteFloat | None = Field(default=None, ge=0.0)
    baseline_mode: Literal["causal_rolling", "frozen_after_warmup"]
    baseline_origin: Literal["live_session_start", "capture_start", "range_start"]
    baseline_windows_collected: int = Field(ge=0)
    baseline_windows_required: Literal[20] = 20
    baseline_window_cap: Literal[240] = 240
    spectral_status: Literal[
        "valid", "warming_up", "gapped", "flat", "zero_power", "stale"
    ]
    channels: dict[str, ChannelBandsSnapshot]
    mean_spectrum: ChannelBandsSnapshot
    artifacts: dict[
        Literal["blink", "jaw_clench", "head_motion"], ArtifactCandidateState
    ]
    contact: dict[str, ChannelContactCandidate]
    discontinuity_summary: dict[str, int]
    analytics_drop_in_window: bool
    analytics_drop_count_total: int = Field(ge=0)
    validation_gates: dict[str, str]


class EventDecoder:
    """Decode only the requested SDK's strictly ordered event stream."""

    def __init__(self, sdk_version: str, transport: str = "libmuse"):
        self.sdk_version = sdk_version
        self.transport = transport
        self.last_sequence = -1

    def decode(self, line: str) -> NativeEvent:
        """Validate content before advancing the stream's last valid sequence."""
        if len(line.encode("utf-8")) > MAX_EVENT_BYTES:
            raise ProtocolError("Native event exceeds the size limit")
        try:
            event = _EVENT_ADAPTER.validate_json(line)
        except ValidationError as error:
            # Do not echo native input, which may contain private sensor values.
            raise ProtocolError("Invalid native event schema") from error
        if event.sdk_version != self.sdk_version:
            raise ProtocolError("Native SDK version differs from selected case")
        if event.transport != self.transport:
            raise ProtocolError("Worker transport differs from configured acquisition")
        if event.sequence <= self.last_sequence:
            raise ProtocolError("Native event sequence did not increase")
        if event.type == "eeg" and len(event.channels) > 4:  # noqa: PLR2004
            raise ProtocolError("Primary EEG event exceeds four-channel contract")
        self.last_sequence = event.sequence
        return event
