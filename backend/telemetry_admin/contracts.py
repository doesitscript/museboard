"""Immutable DTOs, constants, pre-copy validators, and mappers for DOE-90 hub.

Capability: DOE-90 shared bounded telemetry hub (`HUB_CONTRACT_VERSION = "1.0.0"`).
Consumes DOE-89 `PRODUCER_CONTRACT_VERSION = "1.0.0"` events/snapshots/states
(`backend/acquisition/protocol.py`, `backend/acquisition/telemetry_hooks.py`) without
touching hardware, `backend/visualization/`, NiceGUI, Lichtblick, or MCAP.
Rollback seam: export `MUSEBOARD_ENABLE_TELEMETRY_HUB=0` and restart backend.
"""

from __future__ import annotations

import math
import re
from collections.abc import Iterator, Mapping
from dataclasses import dataclass
from typing import Literal

from pydantic import BaseModel

from backend.acquisition.protocol import (
    BAND_KEYS,
    ArtifactCandidateState,
    AuxEegEvent,
    BandKey,
    BandScoreStatus,
    BatteryEvent,
    ChannelBandsSnapshot,
    ChannelContactCandidate,
    ControlAllowlistSnapshot,
    ControlEvent,
    DerivedAnalyticsSnapshot,
    DiscontinuityEvent,
    DiscontinuityKind,
    DrlRefEvent,
    EegEvent,
    ErrorEvent,
    ImuEvent,
    OpticsEvent,
    PacketTimingMeta,
    RawDebugEvent,
    StreamAvailabilityState,
)

HUB_CONTRACT_VERSION: Literal["1.0.0"] = "1.0.0"
PRODUCER_CONTRACT_VERSION_EXPECTED: Literal["1.0.0"] = "1.0.0"
WIRE_SCHEMA_VERSION_EXPECTED = 1

HubRingTopic = Literal[
    "eeg",
    "aux_eeg",
    "optics",
    "imu",
    "drl_ref",
    "discontinuity",
    "raw_debug",
]

CANONICAL_RING_TOPICS: tuple[HubRingTopic, ...] = (
    "eeg",
    "aux_eeg",
    "optics",
    "imu",
    "drl_ref",
    "discontinuity",
    "raw_debug",
)
CANONICAL_TOPIC_INDEX: dict[HubRingTopic, int] = {
    topic: idx for idx, topic in enumerate(CANONICAL_RING_TOPICS)
}
CANONICAL_TOPIC_COUNT = 7
MAX_TOPIC_NAME_LEN = max(len(topic) for topic in CANONICAL_RING_TOPICS)

RING_SLOT_BYTES_STANDARD = 4_096
RING_SLOT_BYTES_RAW = 8_192
RING_CAPACITIES: dict[HubRingTopic, tuple[int, int]] = {
    "eeg": (1_024, RING_SLOT_BYTES_STANDARD),
    "aux_eeg": (1_024, RING_SLOT_BYTES_STANDARD),
    "optics": (256, RING_SLOT_BYTES_STANDARD),
    "imu": (256, RING_SLOT_BYTES_STANDARD),
    "drl_ref": (128, RING_SLOT_BYTES_STANDARD),
    "discontinuity": (512, RING_SLOT_BYTES_STANDARD),
    "raw_debug": (128, RING_SLOT_BYTES_RAW),
}

MAX_NON_RING_RESERVE_BYTES = 1_048_576
MAX_TOTAL_HUB_BYTES = 15_204_352
HARD_MAX_EVENT_BYTES = 100_000
MAX_DERIVED_BYTES = 65_536
MAX_DERIVED_SCOPES = 4
MAX_ENDED_RUN_IDS = 64

DEFAULT_ENVELOPE_CHARGE_BYTES = 128
PACKET_META_FIXED_CHARGE = 512
SCALAR_CHARGE_BYTES = 8
MAX_ID_STR_BYTES = 160
MAX_CHANNEL_STR_BYTES = 64
MAX_DETAILS_STR_BYTES = 256
MAX_CONTROL_FW_HW_BYTES = 64
MAX_CONTROL_PRESET_BYTES = 32
MAX_RAW_HEX_BYTES = 4_096
MAX_PRIMARY_OR_AUX_CHANNELS = 4
VALID_OPTICS_COUNTS = frozenset({4, 8, 16})
VALID_IMU_COUNT = 6
VALID_DRL_COUNTS = frozenset({0, 2})

MAX_DERIVED_CHANNELS = 8
MAX_BANDS_PER_CHANNEL = 5
MAX_ARTIFACTS = 3
MAX_DISCONTINUITY_SUMMARY_KEYS = 16
MAX_GATE_DICT_KEYS = 16

MAX_SUBSCRIBERS = 8
MAX_SUBSCRIBER_NAME_LEN = 64
SUBSCRIBER_NAME_RE = re.compile(r"^[A-Za-z0-9._:-]{1,64}$")
DEFAULT_POLL_MAX_RECORDS = 128
HARD_MAX_POLL_RECORDS = 128
DEFAULT_POLL_MAX_BYTES = 262_144
HARD_MAX_POLL_BYTES = 262_144
MIN_POLL_BYTES = 1_024
SUBSCRIBER_IDLE_LEASE_SEC = 60.0
MAINTENANCE_INTERVAL_SEC = 1.0
MAX_PAUSED_TTL_SEC = 300.0
OPENMUSE_EEG_NOMINAL_RATE_HZ = 256.0
OPENMUSE_OPTICS_NOMINAL_RATE_HZ = 64.0
OPENMUSE_IMU_NOMINAL_RATE_HZ = 52.0
OPENMUSE_DRL_NOMINAL_RATE_HZ = 32.0

CaptureMembershipStatus = Literal[
    "no_active_capture",
    "unproven_session_scope",
    "capture_aligned_derived",
]
LifecycleState = Literal[
    "idle",
    "active",
    "disconnected_pending_end",
    "failed_pending_end",
    "ended",
    "closed",
]
TransportLinkState = Literal[
    "unknown",
    "scanning",
    "connecting",
    "connected",
    "disconnected",
    "failed_unconfirmed_cause",
]
CaptureFinalizationState = Literal[
    "not_capturing",
    "capturing",
    "unknown_finalizing",
]
RawRevocationReason = Literal[
    "disarmed",
    "debug_generation_changed",
    "capture_stopped",
    "capture_changed",
    "disconnected",
    "terminal_error",
    "session_ended",
    "closed",
]
HubErrorCode = Literal[
    "bluetooth_connection_lost",
    "protocol_or_framing_error",
    "native_unavailable",
    "producer_error_observed",
]


class TelemetryHubError(RuntimeError):
    """Base error raised by the DOE-90 telemetry hub."""


class HubThreadAffinityError(TelemetryHubError):
    """Raised in O(1) when a hub API method is called off the owning event loop."""


class HubClosedError(TelemetryHubError):
    """Raised when an operation targets an already closed telemetry hub."""


class HubInvalidArgumentError(TelemetryHubError, ValueError):
    """Raised on malformed arguments without mutating subscriber or hub state."""


class HubOversizeError(HubInvalidArgumentError):
    """Input exceeds a family bound, rejected before projection allocation."""


class HubPrivilegeError(TelemetryHubError, PermissionError):
    """Raised when raw_debug access is requested while disallowed by config."""


class HubCapacityError(TelemetryHubError):
    """Raised when MAX_SUBSCRIBERS (8) is already reached."""


class HubDuplicateSubscriberError(TelemetryHubError):
    """Raised when subscribing with an active duplicate subscriber_name."""


class HubUnknownHandleError(TelemetryHubError, KeyError):
    """Raised when handle_id does not identify an active subscriber."""


@dataclass(frozen=True, slots=True)
class FrozenMap[K, V](Mapping[K, V]):
    """Small tuple-backed projection: mapping lookup without exposed mutable storage."""

    entries: tuple[tuple[K, V], ...]

    def __getitem__(self, key: K) -> V:
        for candidate, value in self.entries:
            if candidate == key:
                return value
        raise KeyError(key)

    def __iter__(self) -> Iterator[K]:
        return (key for key, _ in self.entries)

    def __len__(self) -> int:
        return len(self.entries)


def freeze_mapping[K, V](value: Mapping[K, V]) -> FrozenMap[K, V]:
    return FrozenMap(tuple(value.items()))


@dataclass(frozen=True, slots=True)
class HubConfig:
    """Startup-immutable telemetry hub configuration."""

    allow_raw_debug: bool = False


@dataclass(frozen=True, slots=True)
class HubValidationFlags:
    """Explicit physical & decoding gate flags preserved across every hub view."""

    n13_validated: Literal[False] = False
    n14_validated: Literal[False] = False
    counter_semantics_validated: Literal[False] = False
    stage3b_enabled: Literal[False] = False
    n17_open: Literal[True] = True


VALIDATION_GATES_OPEN = HubValidationFlags()


@dataclass(frozen=True, slots=True)
class HubPacketTimingMeta:
    """Exact 20-field immutable mirror of protocol.PacketTimingMeta."""

    ble_notification_seq: int
    characteristic_uuid: str
    packet_in_notification: int
    pkt_index: int
    pkt_time_raw: int
    pkt_id_tag: int
    subpkt_tag: int
    subpkt_position: int
    openmuse_subpkt_index: int | None
    raw_pkt_unknown1_hex: str
    raw_subpkt_counter_byte: int
    raw_subpkt_unknown_hex: str
    candidate_sensor_counter: int
    counter_semantics_validated: Literal[False]
    sample_in_subpkt: int
    samples_in_subpkt: int
    nominal_subpkt_offset_sec: float
    continuity_epoch: int
    physical_discontinuity_before: DiscontinuityKind
    discontinuity_occurrence_id: str | None


@dataclass(frozen=True, slots=True)
class HubSamplePayload:
    """Immutable sampled sensor payload for eeg, aux_eeg, optics, and imu."""

    source_tag: str | None
    channels: tuple[str, ...]
    values: tuple[float, ...]
    units: Literal["uV", "optical_au", "g", "unknown"]
    secondary_units: Literal["deg/s"] | None
    nominal_rate_hz: float | None
    timestamp_us: int
    timestamp_source: Literal["sdk-source", "sample-relative"]
    transport: Literal["libmuse", "openmuse"]
    sdk_version: str
    observed_monotonic_sec: float
    packet_meta: HubPacketTimingMeta | None


@dataclass(frozen=True, slots=True)
class HubDrlRefPayload:
    """Immutable 0x53 presence / gated raw payload keeping neutral units."""

    status: Literal["undecoded_pending_spec", "decoded_unvalidated"]
    source_tag: Literal["0x53"]
    nominal_rate_hz: float
    payload_bytes_len: int
    channels: tuple[str, ...]
    values: tuple[float, ...]
    units: Literal["none", "raw_u16_adc"]
    timestamp_us: int
    observed_monotonic_sec: float
    packet_meta: HubPacketTimingMeta | None


@dataclass(frozen=True, slots=True)
class HubDiscontinuityPayload:
    """Immutable sanitized continuity-break diagnostic record."""

    kind: DiscontinuityKind
    characteristic_uuid: str
    stream_name: str
    pkt_index: int
    subpkt_tag: int | None
    subpkt_index: int | None
    continuity_epoch: int
    details: str
    occurrence_id: str | None
    ble_notification_seq: int | None
    packet_in_notification: int | None
    observed_monotonic_sec: float


@dataclass(frozen=True, slots=True)
class HubRawDebugPayload:
    """Immutable gated raw BLE payload frame (excluded from snapshots & logs)."""

    capture_id: str
    debug_generation: int
    characteristic_uuid: str
    direction: Literal["notify"]
    payload_hex: str
    payload_len: int
    truncated: bool
    observed_monotonic_sec: float
    host_utc_iso: str


HubRingPayload = (
    HubSamplePayload | HubDrlRefPayload | HubDiscontinuityPayload | HubRawDebugPayload
)


@dataclass(frozen=True, slots=True)
class HubRecordEnvelope:
    """Bounded immutable record wrapper stored inside FixedSlotRing."""

    hub_contract_version: Literal["1.0.0"]
    producer_contract_version: Literal["1.0.0"]
    wire_schema_version: int
    hub_generation: int
    raw_epoch: int | None
    run_id: str
    admitted_capture_id: str | None
    capture_membership_status: CaptureMembershipStatus
    topic: HubRingTopic
    hub_seq: int
    wire_sequence: int
    observed_monotonic_sec: float
    charged_bytes: int
    payload: HubRingPayload


@dataclass(frozen=True, slots=True)
class HubBatteryLatest:
    """Immutable latest battery telemetry summary."""

    percent: float
    source_tag: Literal["0x88", "0x98", "control_bp"]
    nominal_rate_hz: float
    payload_bytes_len: int
    trailing_bytes_undecoded: bool
    temperature_c: float | None
    voltage_mv: float | None
    observed_monotonic_sec: float
    host_utc_iso: str
    wire_sequence: int
    charged_bytes: int
    packet_meta: HubPacketTimingMeta | None


@dataclass(frozen=True, slots=True)
class HubControlAllowlist:
    """Strictly allowlisted CONTROL metadata (never raw payload, hn, sn, or mac)."""

    schema_version: int
    fw: str | None
    hw: str | None
    rc: int | None
    bp: float | None
    preset: str | None
    ps: int | None
    captured_monotonic_sec: float
    captured_host_utc_iso: str
    source: Literal["run_handshake", "during_capture", "unavailable"]


@dataclass(frozen=True, slots=True)
class HubControlLatest:
    """Immutable latest control notification status and allowlisted metadata."""

    command_context: str | None
    parse_status: str
    allowlisted: HubControlAllowlist
    unknown_key_count: int
    byte_length: int
    observed_monotonic_sec: float
    received_host_utc_iso: str
    wire_sequence: int
    charged_bytes: int


@dataclass(frozen=True, slots=True)
class HubSafeErrorSummary:
    """Allowlisted error summary retaining zero upstream free-text characters."""

    error_code: HubErrorCode
    observed_monotonic_sec: float
    wire_sequence: int


@dataclass(frozen=True, slots=True)
class HubConnectionSummary:
    """Latest connection callback state using callback-supplied monotonic clock."""

    state: Literal["scanning", "connecting", "connected", "disconnected"]
    device_id: str
    observed_monotonic_sec: float
    wire_sequence: int


@dataclass(frozen=True, slots=True)
class HubBandScoreSnapshot:
    """Immutable copy of one ChannelBandsSnapshot."""

    channel: str
    status: Literal["valid", "warming_up", "flat", "zero_power", "gapped"]
    absolute_uv2: Mapping[BandKey, float] | None
    absolute_log10: Mapping[BandKey, float] | None
    relative: Mapping[BandKey, float] | None
    session_score: Mapping[BandKey, float | None]
    score_status: Mapping[BandKey, BandScoreStatus]

    def __post_init__(self) -> None:
        if self.absolute_uv2 is not None:
            object.__setattr__(self, "absolute_uv2", freeze_mapping(self.absolute_uv2))
        if self.absolute_log10 is not None:
            object.__setattr__(
                self, "absolute_log10", freeze_mapping(self.absolute_log10)
            )
        if self.relative is not None:
            object.__setattr__(self, "relative", freeze_mapping(self.relative))
        if self.session_score is not None:
            object.__setattr__(
                self, "session_score", freeze_mapping(self.session_score)
            )
        if self.score_status is not None:
            object.__setattr__(self, "score_status", freeze_mapping(self.score_status))


@dataclass(frozen=True, slots=True)
class HubArtifactCandidate:
    """Immutable copy of ArtifactCandidateState."""

    name: Literal["blink", "jaw_clench", "head_motion"]
    triggered: bool | None
    status: str
    metric_value: float | None
    threshold_value: float | None
    units: str | None


@dataclass(frozen=True, slots=True)
class HubContactCandidate:
    """Immutable copy of N14-gated ChannelContactCandidate."""

    channel: str
    status: str
    is_flat: bool | None
    railing_fraction: float | None
    mains_ratio: float | None
    broadband_std_uv: float | None
    n14_validated: Literal[False]
    claim_label: Literal["signal_quality_unverified_n14_pending"]


@dataclass(frozen=True, slots=True)
class HubDerivedSnapshot:
    """Lossless producer fields plus separate hub-effective decay (DOE-90 F05).

    Source freshness/stale_for_sec never change on read. Channel/contact key tuples
    preserve producer mapping identity while retaining the existing value tuples.
    """

    schema_version: Literal[1]
    contract_version: Literal["1.0.0"]
    hub_contract_version: Literal["1.0.0"]
    algorithm_versions: tuple[tuple[str, str], ...]
    run_id: str
    capture_id: str | None
    scope: Literal[
        "live_session", "capture_aligned", "capture_offline", "range_offline"
    ]
    capture_membership_status: CaptureMembershipStatus
    live_offline_parity_status: Literal[
        "comparable_zero_consumer_drops", "diverged_live_consumer_drops_occurred"
    ]
    window_index: int
    window_start_elapsed_sec: float
    window_end_elapsed_sec: float
    window_center_elapsed_sec: float
    elapsed_origin: Literal["live_session_start", "capture_start", "range_start"]
    window_start_sequence: int
    window_end_sequence: int
    window_sample_count: int
    freshness: Literal["fresh", "stale", "ended"]
    effective_freshness: Literal["fresh", "stale", "ended"]
    effective_stale_for_sec: float | None
    last_eeg_observed_monotonic_sec: float | None
    stale_for_sec: float | None
    baseline_mode: Literal["causal_rolling", "frozen_after_warmup"]
    baseline_origin: Literal["live_session_start", "capture_start", "range_start"]
    baseline_windows_collected: int
    baseline_windows_required: Literal[20]
    baseline_window_cap: Literal[240]
    spectral_status: str
    channel_keys: tuple[str, ...]
    contact_keys: tuple[str, ...]
    channels: tuple[HubBandScoreSnapshot, ...]
    mean_spectrum: HubBandScoreSnapshot
    artifacts: tuple[HubArtifactCandidate, ...]
    contact: tuple[HubContactCandidate, ...]
    discontinuity_summary: tuple[tuple[str, int], ...]
    analytics_drop_in_window: bool
    analytics_drop_count_total: int
    validation_gates: tuple[tuple[str, str], ...]
    charged_bytes: int


@dataclass(frozen=True, slots=True)
class HubStreamFreshness:
    """Read-time source-monotonic freshness view for one extended stream."""

    stream: str
    availability: StreamAvailabilityState
    last_observed_monotonic_sec: float | None
    age_sec: float | None
    stale_threshold_sec: float | None


@dataclass(frozen=True, slots=True)
class HubSessionView:
    """Current or prior terminal run lifecycle & state projection."""

    hub_generation: int
    raw_epoch: int
    run_id: str | None
    capture_id: str | None
    transport: str | None
    device_id: str | None
    preset: str | None
    connected: bool
    session_ended: bool
    lifecycle_state: LifecycleState
    transport_link_state: TransportLinkState
    capture_finalization_state: CaptureFinalizationState
    raw_debug_enabled: bool
    raw_debug_generation: int
    raw_debug_state: str
    run_raw_revoked_terminal: bool
    handshake_snapshot: HubControlAllowlist | None
    last_connection_event: HubConnectionSummary | None


@dataclass(frozen=True, slots=True)
class RingFamilyCounterSet:
    """Fixed 5-scalar counter set for one ring topic."""

    received: int = 0
    accepted: int = 0
    rejected_oversize: int = 0
    rejected_invalid: int = 0
    ring_evicted: int = 0


@dataclass(frozen=True, slots=True)
class NonRingFamilyCounterSet:
    """Fixed 4-scalar counter set for one non-ring telemetry family."""

    received: int = 0
    accepted: int = 0
    rejected_oversize: int = 0
    rejected_invalid: int = 0


@dataclass(frozen=True, slots=True)
class DiscontinuityKindCounterSet:
    """Fixed 9-scalar delivered discontinuity kind counts."""

    inferred_packet_skip: int = 0
    inferred_subpacket_skip: int = 0
    duplicate_counter: int = 0
    out_of_order_counter: int = 0
    ambiguous_gap_or_reset: int = 0
    host_arrival_gap: int = 0
    clock_large_backward_anomaly: int = 0
    clock_reset_jump: int = 0
    none: int = 0


@dataclass(frozen=True, slots=True)
class ControlParseStatusCounterSet:
    """Fixed 6-scalar CONTROL parse_status counts."""

    ok: int = 0
    framing_error: int = 0
    partial_truncated: int = 0
    invalid_json: int = 0
    invalid_utf8: int = 0
    oversized_dropped: int = 0


@dataclass(frozen=True, slots=True)
class IgnoredVariantCounterSet:
    """Fixed 6-scalar non-ring variant observation counts."""

    devices: int = 0
    connection: int = 0
    log: int = 0
    error: int = 0
    debug_control_ack: int = 0
    control_command_ack: int = 0


@dataclass(frozen=True, slots=True)
class GlobalHubCounterSet:
    """Fixed 7-scalar hub security, generation, and subscriber admission counters."""

    raw_auth_rejected_total: int = 0
    stale_run_rejected_total: int = 0
    wrong_thread_rejected_total: int = 0
    subscriber_idle_expired_total: int = 0
    subscriber_capacity_rejected_total: int = 0
    hub_generation: int = 0
    raw_epoch: int = 0


@dataclass(frozen=True, slots=True)
class HubCountersSnapshot:
    """Immutable 6-struct snapshot totaling exactly 75 scalar integers."""

    ring_families: Mapping[HubRingTopic, RingFamilyCounterSet]
    non_ring_families: Mapping[
        Literal["battery", "control", "derived"], NonRingFamilyCounterSet
    ]
    discontinuity_delivered: DiscontinuityKindCounterSet
    control_parse_statuses: ControlParseStatusCounterSet
    ignored_variants: IgnoredVariantCounterSet
    global_counters: GlobalHubCounterSet

    def __post_init__(self) -> None:
        if self.ring_families is not None:
            object.__setattr__(
                self, "ring_families", freeze_mapping(self.ring_families)
            )
        if self.non_ring_families is not None:
            object.__setattr__(
                self, "non_ring_families", freeze_mapping(self.non_ring_families)
            )


@dataclass(frozen=True, slots=True)
class HubBlockedTopic:
    """Topic whose head record did not fit within a poll's byte budget."""

    topic: HubRingTopic
    next_record_bytes: int
    exceeds_poll_max_bytes: bool


@dataclass(frozen=True, slots=True)
class HubTopicGap:
    """1-based ring overrun gap counted once per missed sequence interval."""

    topic: HubRingTopic
    expected_seq: int
    resumed_at_seq: int
    missed_count: int


@dataclass(frozen=True, slots=True)
class HubRawRevokedNotice:
    """Explicit notice separating intentional raw privacy purge from overrun."""

    previous_raw_epoch: int
    current_raw_epoch: int
    reason: RawRevocationReason | None


@dataclass(frozen=True, slots=True)
class HubPollResult:
    """Typed result returned synchronously by TelemetryAdminHub.poll."""

    status: Literal["ok", "empty", "reset", "record_exceeds_poll_budget"]
    is_peek: bool
    hub_generation: int
    raw_epoch: int
    records: tuple[HubRecordEnvelope, ...]
    blocked_topics: tuple[HubBlockedTopic, ...]
    topic_gaps: tuple[HubTopicGap, ...]
    raw_revoked_notice: HubRawRevokedNotice | None
    has_more: bool
    required_bytes: int | None
    session_view: HubSessionView


@dataclass(frozen=True, slots=True)
class HubSubscription:
    """Returned handle descriptor on subscribe."""

    handle_id: str
    subscriber_name: str
    topics: tuple[HubRingTopic, ...]
    include_raw_debug: bool
    pause_exempt: bool
    hub_generation: int
    raw_epoch: int


@dataclass(frozen=True, slots=True)
class HubSubscriberStatus:
    """Status snapshot for a single subscriber."""

    handle_id: str
    subscriber_name: str
    paused: bool
    pause_exempt: bool
    delivered_total: int
    reset_count: int


@dataclass(frozen=True, slots=True)
class HubSubscriberLag:
    """Per-subscriber bounded lag summary inside HubSnapshot."""

    handle_id: str
    subscriber_name: str
    paused: bool
    pause_exempt: bool
    delivered_total: int
    missed_total: int
    reset_count: int
    pending_by_topic: Mapping[HubRingTopic, int]

    def __post_init__(self) -> None:
        if self.pending_by_topic is not None:
            object.__setattr__(
                self, "pending_by_topic", freeze_mapping(self.pending_by_topic)
            )


@dataclass(frozen=True, slots=True)
class HubSnapshot:
    """Bounded consistent read-time hub state summary (zero raw BLE bytes)."""

    hub_contract_version: Literal["1.0.0"]
    lifecycle_state: LifecycleState
    state_version: int
    battery_version: int
    control_version: int
    derived_versions: Mapping[str, int]
    session_view: HubSessionView
    prior_terminal_state: HubSessionView | None
    stream_freshness: Mapping[str, HubStreamFreshness]
    latest_battery: HubBatteryLatest | None
    latest_control: HubControlLatest | None
    latest_error_summary: HubSafeErrorSummary | None
    derived_snapshots: tuple[HubDerivedSnapshot, ...]
    counters: HubCountersSnapshot
    subscriber_lags: tuple[HubSubscriberLag, ...]
    validation_gates: HubValidationFlags
    unavailable_items: Mapping[
        Literal["pressure", "calmness_score"], Literal["permanently_unavailable"]
    ]
    total_ring_charged_bytes: int
    allow_raw_debug: bool

    def __post_init__(self) -> None:
        if self.derived_versions is not None:
            object.__setattr__(
                self, "derived_versions", freeze_mapping(self.derived_versions)
            )
        if self.stream_freshness is not None:
            object.__setattr__(
                self, "stream_freshness", freeze_mapping(self.stream_freshness)
            )
        if self.unavailable_items is not None:
            object.__setattr__(
                self, "unavailable_items", freeze_mapping(self.unavailable_items)
            )


def check_utf8_bound(value: object, max_bytes: int) -> str:
    """Validate str UTF-8 byte length in O(1) before encoding large payloads."""
    if not isinstance(value, str):
        raise HubInvalidArgumentError("String input missing.")
    if len(value) > max_bytes:
        raise HubOversizeError("String input exceeds pre-copy limit.")
    # ASCII strings (the common case) already satisfy the byte bound via len().
    if not value.isascii() and len(value.encode("utf-8")) > max_bytes:
        raise HubOversizeError("String UTF-8 length exceeds limit.")
    return value


def validate_subscriber_name(name: object) -> str:
    """Validate bounded ASCII subscriber slug before retention."""
    if (
        not isinstance(name, str)
        or len(name) > MAX_SUBSCRIBER_NAME_LEN
        or not SUBSCRIBER_NAME_RE.fullmatch(name)
    ):
        raise HubInvalidArgumentError(
            "subscriber_name must be 1..64 chars matching ^[A-Za-z0-9._:-]+$."
        )
    return name


def normalize_topics(
    topics: object, *, allowed_subset: frozenset[HubRingTopic] | None = None
) -> tuple[HubRingTopic, ...]:
    """Validate finite sized topic container pre-iteration and sort canonically."""
    if not isinstance(topics, (frozenset, set, tuple)):
        raise HubInvalidArgumentError("topics must be a frozenset, set, or tuple.")
    if not (1 <= len(topics) <= CANONICAL_TOPIC_COUNT):
        raise HubInvalidArgumentError("topics must contain between 1 and 7 entries.")
    topic_set: set[HubRingTopic] = set()
    for item in topics:
        if (
            not isinstance(item, str)
            or len(item) > MAX_TOPIC_NAME_LEN
            or item not in CANONICAL_TOPIC_INDEX
        ):
            raise HubInvalidArgumentError("Unknown telemetry hub ring topic.")
        typed: HubRingTopic = item  # type: ignore[assignment]
        if allowed_subset is not None and typed not in allowed_subset:
            raise HubInvalidArgumentError("Requested poll topics must be subscribed.")
        topic_set.add(typed)
    return tuple(t for t in CANONICAL_RING_TOPICS if t in topic_set)


def check_finite_float(value: object) -> float:
    """Ensure scalar float values are finite."""
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise HubInvalidArgumentError("Numeric telemetry value must be float/int.")
    fval = float(value)
    if not math.isfinite(fval):
        raise HubInvalidArgumentError("Non-finite float rejected before admission.")
    return fval


def charge_strings_and_scalars(
    strings: tuple[str | None, ...],
    scalar_count: int,
    *,
    tuple_slots: int = 0,
    has_packet_meta: bool = False,
) -> int:
    """Implement §2.2 deterministic pre-copy charged_bytes calculation."""
    str_bytes = 0
    for item in strings:
        if item is not None:
            str_bytes += len(item) if item.isascii() else len(item.encode("utf-8"))
    meta_charge = PACKET_META_FIXED_CHARGE if has_packet_meta else 0
    return (
        DEFAULT_ENVELOPE_CHARGE_BYTES
        + str_bytes
        + SCALAR_CHARGE_BYTES * scalar_count
        + SCALAR_CHARGE_BYTES * tuple_slots
        + meta_charge
    )


def project_packet_meta(meta: PacketTimingMeta | None) -> HubPacketTimingMeta | None:
    """Copy all 20 PacketTimingMeta fields verbatim into immutable slots dataclass."""
    if meta is None:
        return None
    char_uuid = check_utf8_bound(meta.characteristic_uuid, MAX_ID_STR_BYTES)
    occ_id = (
        check_utf8_bound(meta.discontinuity_occurrence_id, MAX_ID_STR_BYTES)
        if meta.discontinuity_occurrence_id is not None
        else None
    )
    return HubPacketTimingMeta(
        ble_notification_seq=int(meta.ble_notification_seq),
        characteristic_uuid=char_uuid,
        packet_in_notification=int(meta.packet_in_notification),
        pkt_index=int(meta.pkt_index),
        pkt_time_raw=int(meta.pkt_time_raw),
        pkt_id_tag=int(meta.pkt_id_tag),
        subpkt_tag=int(meta.subpkt_tag),
        subpkt_position=int(meta.subpkt_position),
        openmuse_subpkt_index=(
            int(meta.openmuse_subpkt_index)
            if meta.openmuse_subpkt_index is not None
            else None
        ),
        raw_pkt_unknown1_hex=check_utf8_bound(
            meta.raw_pkt_unknown1_hex, MAX_CHANNEL_STR_BYTES
        ),
        raw_subpkt_counter_byte=int(meta.raw_subpkt_counter_byte),
        raw_subpkt_unknown_hex=check_utf8_bound(
            meta.raw_subpkt_unknown_hex, MAX_CHANNEL_STR_BYTES
        ),
        candidate_sensor_counter=int(meta.candidate_sensor_counter),
        counter_semantics_validated=False,
        sample_in_subpkt=int(meta.sample_in_subpkt),
        samples_in_subpkt=int(meta.samples_in_subpkt),
        nominal_subpkt_offset_sec=check_finite_float(meta.nominal_subpkt_offset_sec),
        continuity_epoch=int(meta.continuity_epoch),
        physical_discontinuity_before=meta.physical_discontinuity_before,
        discontinuity_occurrence_id=occ_id,
    )


def classify_safe_error(
    event: ErrorEvent, observed_monotonic_sec: float
) -> HubSafeErrorSummary:
    """Classify ErrorEvent into a fixed HubErrorCode; retains no free text."""
    msg = event.message if isinstance(event.message, str) else ""
    lowered = msg[:1024].lower()
    code: HubErrorCode = "producer_error_observed"
    if "bluetooth connection" in lowered:
        code = "bluetooth_connection_lost"
    elif any(
        token in lowered
        for token in (
            "framing",
            "protocol",
            "invalid openmuse",
            "callback failed",
            "control command",
        )
    ):
        code = "protocol_or_framing_error"
    elif "unavailable" in lowered:
        code = "native_unavailable"
    return HubSafeErrorSummary(
        error_code=code,
        observed_monotonic_sec=check_finite_float(observed_monotonic_sec),
        wire_sequence=int(event.sequence),
    )


def _validate_sample_vectors(
    topic: HubRingTopic, event: EegEvent | AuxEegEvent | OpticsEvent | ImuEvent
) -> tuple[tuple[str, ...], tuple[float, ...]]:
    raw_ch = event.channels
    raw_vals = event.values
    if len(raw_ch) != len(raw_vals) or len(raw_ch) == 0:
        raise HubInvalidArgumentError("Mismatched or empty sample vectors.")
    if topic == "eeg" and len(raw_ch) > MAX_PRIMARY_OR_AUX_CHANNELS:
        raise HubOversizeError("Primary EEG exceeds 4 channels.")
    if topic == "eeg":
        eeg_ev = event
        if (eeg_ev.transport == "openmuse" or eeg_ev.packet_meta is not None) and len(
            raw_ch
        ) > MAX_PRIMARY_OR_AUX_CHANNELS:
            raise HubInvalidArgumentError("Primary EEG exceeds 4 channels.")
    elif topic == "aux_eeg" and len(raw_ch) > MAX_PRIMARY_OR_AUX_CHANNELS:
        raise HubInvalidArgumentError("Aux EEG exceeds 4 channels.")
    elif topic == "optics" and len(raw_ch) not in VALID_OPTICS_COUNTS:
        raise HubInvalidArgumentError("Optics channel count must be 4, 8, or 16.")
    elif topic == "imu" and len(raw_ch) != VALID_IMU_COUNT:
        raise HubInvalidArgumentError("IMU requires exact 6-axis vector.")
    channels = tuple(check_utf8_bound(c, MAX_CHANNEL_STR_BYTES) for c in raw_ch)
    values = tuple(check_finite_float(v) for v in raw_vals)
    return channels, values


def map_sample_event(
    topic: Literal["eeg", "aux_eeg", "optics", "imu"],
    event: EegEvent | AuxEegEvent | OpticsEvent | ImuEvent,
    obs_sec: float,
) -> tuple[HubSamplePayload, int]:
    """Build immutable HubSamplePayload and compute pre-copy byte charge."""
    channels, values = _validate_sample_vectors(topic, event)
    meta = project_packet_meta(event.packet_meta)
    sdk_ver = check_utf8_bound(event.sdk_version, MAX_ID_STR_BYTES)

    source_tag: str | None = None
    units: Literal["uV", "optical_au", "g", "unknown"] = "unknown"
    secondary_units: Literal["deg/s"] | None = None
    nominal_rate_hz: float | None = None
    event_obs = obs_sec

    if isinstance(event, EegEvent):
        if event.packet_meta is not None:
            source_tag = f"0x{event.packet_meta.subpkt_tag:02x}"
        if event.transport == "openmuse" or event.packet_meta is not None:
            units = "uV"
            nominal_rate_hz = OPENMUSE_EEG_NOMINAL_RATE_HZ
        if event.observed_monotonic_sec is not None:
            event_obs = check_finite_float(event.observed_monotonic_sec)
    elif isinstance(event, AuxEegEvent):
        source_tag = f"0x{event.packet_meta.subpkt_tag:02x}"
        units = event.units
        nominal_rate_hz = check_finite_float(event.nominal_rate_hz)
        event_obs = check_finite_float(event.observed_monotonic_sec)
    elif isinstance(event, OpticsEvent):
        source_tag = check_utf8_bound(event.source_tag, MAX_CHANNEL_STR_BYTES)
        units = event.units
        nominal_rate_hz = check_finite_float(event.nominal_rate_hz)
        event_obs = check_finite_float(event.observed_monotonic_sec)
    elif isinstance(event, ImuEvent):
        source_tag = f"0x{event.packet_meta.subpkt_tag:02x}"
        units = event.acc_units
        secondary_units = event.gyro_units
        nominal_rate_hz = check_finite_float(event.nominal_rate_hz)
        event_obs = check_finite_float(event.observed_monotonic_sec)

    charged = charge_strings_and_scalars(
        (
            *channels,
            source_tag,
            units,
            secondary_units,
            event.transport,
            sdk_ver,
            event.timestamp_source,
        ),
        scalar_count=len(values) + 4,
        tuple_slots=len(channels) + len(values),
        has_packet_meta=(meta is not None),
    )
    payload = HubSamplePayload(
        source_tag=source_tag,
        channels=channels,
        values=values,
        units=units,
        secondary_units=secondary_units,
        nominal_rate_hz=nominal_rate_hz,
        timestamp_us=int(event.timestamp_us),
        timestamp_source=event.timestamp_source,
        transport=event.transport,
        sdk_version=sdk_ver,
        observed_monotonic_sec=event_obs,
        packet_meta=meta,
    )
    return payload, charged


def map_drl_ref_event(
    event: DrlRefEvent, obs_sec: float
) -> tuple[HubDrlRefPayload, int]:
    """Build immutable HubDrlRefPayload keeping Stage 3A/3B neutrality."""
    if len(event.channels) not in VALID_DRL_COUNTS or len(event.channels) != len(
        event.values
    ):
        raise HubInvalidArgumentError("Invalid drl_ref channel/value cardinality.")
    channels = tuple(check_utf8_bound(c, MAX_CHANNEL_STR_BYTES) for c in event.channels)
    values = tuple(check_finite_float(v) for v in event.values)
    meta = project_packet_meta(event.packet_meta)
    event_obs = (
        check_finite_float(event.observed_monotonic_sec)
        if event.observed_monotonic_sec is not None
        else check_finite_float(obs_sec)
    )
    charged = charge_strings_and_scalars(
        (*channels, event.status, event.source_tag, event.units),
        scalar_count=len(values) + 4,
        tuple_slots=len(channels) + len(values),
        has_packet_meta=(meta is not None),
    )
    return (
        HubDrlRefPayload(
            status=event.status,
            source_tag=event.source_tag,
            nominal_rate_hz=check_finite_float(event.nominal_rate_hz),
            payload_bytes_len=int(event.payload_bytes_len),
            channels=channels,
            values=values,
            units=event.units,
            timestamp_us=int(event.timestamp_us),
            observed_monotonic_sec=event_obs,
            packet_meta=meta,
        ),
        charged,
    )


def map_discontinuity_event(
    event: DiscontinuityEvent, obs_sec: float
) -> tuple[HubDiscontinuityPayload, int]:
    """Build immutable sanitized HubDiscontinuityPayload."""
    char_uuid = check_utf8_bound(event.characteristic_uuid, MAX_ID_STR_BYTES)
    stream_name = check_utf8_bound(event.stream_name, MAX_CHANNEL_STR_BYTES)
    details = check_utf8_bound(event.details, MAX_DETAILS_STR_BYTES)
    occ_id = (
        check_utf8_bound(event.occurrence_id, MAX_ID_STR_BYTES)
        if event.occurrence_id is not None
        else None
    )
    event_obs = (
        check_finite_float(event.observed_monotonic_sec)
        if event.observed_monotonic_sec is not None
        else check_finite_float(obs_sec)
    )
    charged = charge_strings_and_scalars(
        (event.kind, char_uuid, stream_name, details, occ_id),
        scalar_count=7,
    )
    return (
        HubDiscontinuityPayload(
            kind=event.kind,
            characteristic_uuid=char_uuid,
            stream_name=stream_name,
            pkt_index=int(event.pkt_index),
            subpkt_tag=int(event.subpkt_tag) if event.subpkt_tag is not None else None,
            subpkt_index=int(event.subpkt_index)
            if event.subpkt_index is not None
            else None,
            continuity_epoch=int(event.continuity_epoch),
            details=details,
            occurrence_id=occ_id,
            ble_notification_seq=(
                int(event.ble_notification_seq)
                if event.ble_notification_seq is not None
                else None
            ),
            packet_in_notification=(
                int(event.packet_in_notification)
                if event.packet_in_notification is not None
                else None
            ),
            observed_monotonic_sec=event_obs,
        ),
        charged,
    )


def map_raw_debug_event(
    event: RawDebugEvent, obs_sec: float
) -> tuple[HubRawDebugPayload, int]:
    """Build immutable gated HubRawDebugPayload checking 4,096 B hex bound."""
    cap_id = check_utf8_bound(event.capture_id, MAX_ID_STR_BYTES)
    char_uuid = check_utf8_bound(event.characteristic_uuid, MAX_ID_STR_BYTES)
    payload_hex = check_utf8_bound(event.payload_hex, MAX_RAW_HEX_BYTES)
    host_iso = check_utf8_bound(event.host_utc.isoformat(), MAX_ID_STR_BYTES)
    event_obs = (
        check_finite_float(event.observed_monotonic_sec)
        if event.observed_monotonic_sec is not None
        else check_finite_float(obs_sec)
    )
    charged = charge_strings_and_scalars(
        (cap_id, char_uuid, event.direction, payload_hex, host_iso),
        scalar_count=4,
    )
    return (
        HubRawDebugPayload(
            capture_id=cap_id,
            debug_generation=int(event.debug_generation),
            characteristic_uuid=char_uuid,
            direction=event.direction,
            payload_hex=payload_hex,
            payload_len=int(event.payload_len),
            truncated=bool(event.truncated),
            observed_monotonic_sec=event_obs,
            host_utc_iso=host_iso,
        ),
        charged,
    )


def map_battery_event(event: BatteryEvent, obs_sec: float) -> HubBatteryLatest:
    """Build immutable HubBatteryLatest slot."""
    meta = project_packet_meta(event.packet_meta)
    host_iso = check_utf8_bound(event.host_utc.isoformat(), MAX_ID_STR_BYTES)
    event_obs = check_finite_float(event.observed_monotonic_sec)
    charged = charge_strings_and_scalars(
        (event.source_tag, host_iso),
        scalar_count=6,
        has_packet_meta=(meta is not None),
    )
    if charged > RING_SLOT_BYTES_STANDARD:
        raise HubInvalidArgumentError("Battery event exceeds non-ring slot limit.")
    return HubBatteryLatest(
        percent=check_finite_float(event.percent),
        source_tag=event.source_tag,
        nominal_rate_hz=check_finite_float(event.nominal_rate_hz),
        payload_bytes_len=int(event.payload_bytes_len),
        trailing_bytes_undecoded=bool(event.trailing_bytes_undecoded),
        temperature_c=(
            check_finite_float(event.temperature_c)
            if event.temperature_c is not None
            else None
        ),
        voltage_mv=(
            check_finite_float(event.voltage_mv)
            if event.voltage_mv is not None
            else None
        ),
        observed_monotonic_sec=event_obs,
        host_utc_iso=host_iso,
        wire_sequence=int(event.sequence),
        charged_bytes=charged,
        packet_meta=meta,
    )


def map_control_allowlist(snap: ControlAllowlistSnapshot) -> HubControlAllowlist:
    """Project strictly allowlisted ControlAllowlistSnapshot fields."""
    fw = (
        check_utf8_bound(snap.fw, MAX_CONTROL_FW_HW_BYTES)
        if snap.fw is not None
        else None
    )
    hw = (
        check_utf8_bound(snap.hw, MAX_CONTROL_FW_HW_BYTES)
        if snap.hw is not None
        else None
    )
    preset = (
        check_utf8_bound(snap.preset, MAX_CONTROL_PRESET_BYTES)
        if snap.preset is not None
        else None
    )
    bp = check_finite_float(snap.bp) if snap.bp is not None else None
    host_iso = check_utf8_bound(snap.captured_host_utc.isoformat(), MAX_ID_STR_BYTES)
    return HubControlAllowlist(
        schema_version=int(snap.schema_version),
        fw=fw,
        hw=hw,
        rc=int(snap.rc) if snap.rc is not None else None,
        bp=bp,
        preset=preset,
        ps=int(snap.ps) if snap.ps is not None else None,
        captured_monotonic_sec=check_finite_float(snap.captured_monotonic_sec),
        captured_host_utc_iso=host_iso,
        source=snap.source,
    )


def map_control_event(event: ControlEvent, obs_sec: float) -> HubControlLatest:
    """Build immutable HubControlLatest projection."""
    cmd_ctx = (
        check_utf8_bound(event.command_context, MAX_CONTROL_FW_HW_BYTES)
        if event.command_context is not None
        else None
    )
    allowlisted = map_control_allowlist(event.allowlisted)
    recv_iso = check_utf8_bound(event.received_host_utc.isoformat(), MAX_ID_STR_BYTES)
    charged = charge_strings_and_scalars(
        (
            cmd_ctx,
            event.parse_status,
            allowlisted.fw,
            allowlisted.hw,
            allowlisted.preset,
            recv_iso,
        ),
        scalar_count=8,
    )
    if charged > RING_SLOT_BYTES_RAW:
        raise HubInvalidArgumentError("Control event exceeds 8 KiB slot limit.")
    return HubControlLatest(
        command_context=cmd_ctx,
        parse_status=event.parse_status,
        allowlisted=allowlisted,
        unknown_key_count=int(event.unknown_key_count),
        byte_length=int(event.byte_length),
        observed_monotonic_sec=check_finite_float(event.observed_monotonic_sec),
        received_host_utc_iso=recv_iso,
        wire_sequence=int(event.sequence),
        charged_bytes=charged,
    )


def _copy_band_snapshot(snap: ChannelBandsSnapshot) -> HubBandScoreSnapshot:
    for values in (
        snap.absolute_uv2,
        snap.absolute_log10,
        snap.relative,
        snap.session_score,
        snap.score_status,
    ):
        if values is not None and (
            len(values) > MAX_BANDS_PER_CHANNEL
            or any(k not in BAND_KEYS for k in values)
        ):
            raise HubInvalidArgumentError("Invalid or oversized band mapping.")
    if set(snap.session_score) != set(BAND_KEYS) or set(snap.score_status) != set(
        BAND_KEYS
    ):
        raise HubInvalidArgumentError("Incomplete band score/status mapping.")
    channel = check_utf8_bound(snap.channel, MAX_CHANNEL_STR_BYTES)
    if len(snap.session_score) > MAX_BANDS_PER_CHANNEL:
        raise HubInvalidArgumentError("ChannelBandsSnapshot exceeds 5 bands.")
    abs_uv2: dict[BandKey, float] | None = (
        {k: check_finite_float(v) for k, v in snap.absolute_uv2.items()}
        if snap.absolute_uv2 is not None
        else None
    )
    abs_log: dict[BandKey, float] | None = (
        {k: check_finite_float(v) for k, v in snap.absolute_log10.items()}
        if snap.absolute_log10 is not None
        else None
    )
    rel: dict[BandKey, float] | None = (
        {k: check_finite_float(v) for k, v in snap.relative.items()}
        if snap.relative is not None
        else None
    )
    scores: dict[BandKey, float | None] = {
        k: (
            check_finite_float(snap.session_score[k])
            if snap.session_score[k] is not None
            else None
        )
        for k in BAND_KEYS
    }
    statuses: dict[BandKey, BandScoreStatus] = {
        k: snap.score_status[k] for k in BAND_KEYS
    }
    return HubBandScoreSnapshot(
        channel=channel,
        status=snap.status,
        absolute_uv2=abs_uv2,
        absolute_log10=abs_log,
        relative=rel,
        session_score=scores,
        score_status=statuses,
    )


def _copy_artifact_state(
    name: Literal["blink", "jaw_clench", "head_motion"],
    art: ArtifactCandidateState,
) -> HubArtifactCandidate:
    return HubArtifactCandidate(
        name=name,
        triggered=art.triggered,
        status=check_utf8_bound(art.status, MAX_CHANNEL_STR_BYTES),
        metric_value=(
            check_finite_float(art.metric_value)
            if art.metric_value is not None
            else None
        ),
        threshold_value=(
            check_finite_float(art.threshold_value)
            if art.threshold_value is not None
            else None
        ),
        units=(
            check_utf8_bound(art.units, MAX_CHANNEL_STR_BYTES) if art.units else None
        ),
    )


def _copy_contact_candidate(cand: ChannelContactCandidate) -> HubContactCandidate:
    return HubContactCandidate(
        channel=check_utf8_bound(cand.channel, MAX_CHANNEL_STR_BYTES),
        status=check_utf8_bound(cand.status, MAX_CHANNEL_STR_BYTES),
        is_flat=cand.is_flat,
        railing_fraction=(
            check_finite_float(cand.railing_fraction)
            if cand.railing_fraction is not None
            else None
        ),
        mains_ratio=(
            check_finite_float(cand.mains_ratio)
            if cand.mains_ratio is not None
            else None
        ),
        broadband_std_uv=(
            check_finite_float(cand.broadband_std_uv)
            if cand.broadband_std_uv is not None
            else None
        ),
        n14_validated=False,
        claim_label="signal_quality_unverified_n14_pending",
    )


def _derived_input_charge(value: object) -> int:
    """Bounded preflight over source scalars, before allocating any derived DTO.

    All derived containers have <=16 entries (bands <=5 is checked separately).
    Source schema has no arbitrary recursive payload: reject unsupported objects.
    """
    if value is None:
        return 0
    if isinstance(value, str):
        clean = check_utf8_bound(value, MAX_ID_STR_BYTES)
        return len(clean.encode("utf-8"))
    if isinstance(value, (int, float)):
        if not isinstance(value, bool):
            check_finite_float(value)
        return SCALAR_CHARGE_BYTES
    if isinstance(value, dict):
        if len(value) > MAX_GATE_DICT_KEYS:
            raise HubOversizeError("Derived mapping exceeds pre-copy limit.")
        return sum(
            16 + _derived_input_charge(k) + _derived_input_charge(v)
            for k, v in value.items()
        )
    if isinstance(value, BaseModel):
        return sum(
            _derived_input_charge(getattr(value, name))
            for name in type(value).model_fields
        )
    raise HubInvalidArgumentError("Unsupported derived source field.")


def map_derived_snapshot(snap: DerivedAnalyticsSnapshot) -> HubDerivedSnapshot:
    """Copy bounded immutable DerivedAnalyticsSnapshot rejecting oversize inputs."""
    if len(snap.channels) > MAX_DERIVED_CHANNELS:
        raise HubInvalidArgumentError("DerivedAnalyticsSnapshot exceeds 8 channels.")
    if len(snap.artifacts) > MAX_ARTIFACTS:
        raise HubInvalidArgumentError("DerivedAnalyticsSnapshot exceeds 3 artifacts.")
    if len(snap.contact) > MAX_DERIVED_CHANNELS:
        raise HubInvalidArgumentError("DerivedAnalyticsSnapshot exceeds 8 contacts.")
    if len(snap.discontinuity_summary) > MAX_DISCONTINUITY_SUMMARY_KEYS:
        raise HubInvalidArgumentError("discontinuity_summary exceeds 16 entries.")
    if (
        len(snap.algorithm_versions) > MAX_GATE_DICT_KEYS
        or len(snap.validation_gates) > MAX_GATE_DICT_KEYS
    ):
        raise HubInvalidArgumentError(
            "algorithm_versions/validation_gates exceed 16 keys."
        )

    membership: CaptureMembershipStatus = (
        "capture_aligned_derived"
        if snap.scope == "capture_aligned"
        else "unproven_session_scope"
        if snap.capture_id is not None
        else "no_active_capture"
    )
    charged = (
        DEFAULT_ENVELOPE_CHARGE_BYTES
        + len(membership)
        + _derived_input_charge(snap)
        + len(HUB_CONTRACT_VERSION)
        + len(snap.freshness)
        + 8
    )
    if charged > MAX_DERIVED_BYTES:
        raise HubInvalidArgumentError("Derived snapshot exceeds 64 KiB cap.")
    run_id = check_utf8_bound(snap.run_id, MAX_ID_STR_BYTES)
    cap_id = (
        check_utf8_bound(snap.capture_id, MAX_ID_STR_BYTES)
        if snap.capture_id is not None
        else None
    )
    alg_ver = tuple(
        (
            check_utf8_bound(k, MAX_CHANNEL_STR_BYTES),
            check_utf8_bound(v, MAX_CHANNEL_STR_BYTES),
        )
        for k, v in snap.algorithm_versions.items()
    )
    channels = tuple(_copy_band_snapshot(v) for v in snap.channels.values())
    mean_spec = _copy_band_snapshot(snap.mean_spectrum)
    artifacts = tuple(_copy_artifact_state(k, v) for k, v in snap.artifacts.items())
    contact = tuple(_copy_contact_candidate(v) for v in snap.contact.values())
    disc_sum = tuple(
        (check_utf8_bound(k, MAX_CHANNEL_STR_BYTES), int(v))
        for k, v in snap.discontinuity_summary.items()
    )
    gates = tuple(
        (
            check_utf8_bound(k, MAX_CHANNEL_STR_BYTES),
            check_utf8_bound(v, MAX_CHANNEL_STR_BYTES),
        )
        for k, v in snap.validation_gates.items()
    )
    last_obs = (
        check_finite_float(snap.last_eeg_observed_monotonic_sec)
        if snap.last_eeg_observed_monotonic_sec is not None
        else None
    )
    stale_for = (
        check_finite_float(snap.stale_for_sec)
        if snap.stale_for_sec is not None
        else None
    )
    return HubDerivedSnapshot(
        schema_version=snap.schema_version,
        contract_version=snap.contract_version,
        hub_contract_version=HUB_CONTRACT_VERSION,
        algorithm_versions=alg_ver,
        run_id=run_id,
        capture_id=cap_id,
        scope=snap.scope,
        capture_membership_status=membership,
        live_offline_parity_status=snap.live_offline_parity_status,
        window_index=int(snap.window_index),
        window_start_elapsed_sec=check_finite_float(snap.window_start_elapsed_sec),
        window_end_elapsed_sec=check_finite_float(snap.window_end_elapsed_sec),
        window_center_elapsed_sec=check_finite_float(snap.window_center_elapsed_sec),
        elapsed_origin=snap.elapsed_origin,
        window_start_sequence=int(snap.window_start_sequence),
        window_end_sequence=int(snap.window_end_sequence),
        window_sample_count=int(snap.window_sample_count),
        freshness=snap.freshness,
        effective_freshness=snap.freshness,
        effective_stale_for_sec=stale_for,
        last_eeg_observed_monotonic_sec=last_obs,
        stale_for_sec=stale_for,
        baseline_mode=snap.baseline_mode,
        baseline_origin=snap.baseline_origin,
        baseline_windows_collected=int(snap.baseline_windows_collected),
        baseline_windows_required=snap.baseline_windows_required,
        baseline_window_cap=snap.baseline_window_cap,
        spectral_status=snap.spectral_status,
        channel_keys=tuple(
            check_utf8_bound(k, MAX_CHANNEL_STR_BYTES) for k in snap.channels
        ),
        contact_keys=tuple(
            check_utf8_bound(k, MAX_CHANNEL_STR_BYTES) for k in snap.contact
        ),
        channels=channels,
        mean_spectrum=mean_spec,
        artifacts=artifacts,
        contact=contact,
        discontinuity_summary=disc_sum,
        analytics_drop_in_window=bool(snap.analytics_drop_in_window),
        analytics_drop_count_total=int(snap.analytics_drop_count_total),
        validation_gates=gates,
        charged_bytes=charged,
    )
