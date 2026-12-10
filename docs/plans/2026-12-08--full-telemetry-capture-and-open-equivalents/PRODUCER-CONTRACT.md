# DOE-89 Producer, Timing, and Bounded Framing Contract

Status: **design refinement for Cycle 004 review (`F02` resolved for design; `F01`, `F07` refined; no implementation approved)**.
Contract version: **`PRODUCER_CONTRACT_VERSION = "1.0.0"`** (worker wire `schema_version = 1`).
Scope: **DOE-89 phases 1–3 producer boundary** (`F01`, `F02`, `F07`).

---

## 1. Backward-Compatible Event Shapes & Producer Contract (`F01`)

### 1.1 Explicit Primary vs. Auxiliary EEG Decision (Accepted)

- Keep `EegEvent` (`type: "eeg"`) strictly **4 primary channels** (`["TP9", "AF7", "AF8", "TP10"]`) and emit `AUX_1`–`AUX_4` as a **separate additive event `AuxEegEvent` (`type: "aux_eeg"`)** persisted to `recordings/<capture-id>/aux_eeg.ndjson`.
- Preserves `MAX_CHANNELS = 4` in [backend/analysis/models.py](../../../backend/analysis/models.py#L16) and [backend/analysis/review.py](../../../backend/analysis/review.py#L96), 8-column `samples.csv` / `ranges/{id}.csv` exports, legacy `EegPanel` behavior, and saved v1 `Review` digests.

### 1.2 Shared Envelope & Concrete Producer / Snapshot Schemas

All models in [backend/acquisition/protocol.py](../../../backend/acquisition/protocol.py) retain `ConfigDict(extra="forbid", strict=True)` and `MAX_EVENT_BYTES = 100_000`. All `EventBase` fields (`schema_version: Literal[1]`, `sdk_version: str`, `sequence: int >= 0`, `transport: Literal["libmuse", "openmuse"]`) remain mandatory.

```python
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

class PacketTimingMeta(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid", strict=True)
    ble_notification_seq: int = Field(ge=0)
    characteristic_uuid: str = Field(min_length=1)
    packet_in_notification: int = Field(ge=0)
    pkt_index: int = Field(ge=0, le=255)
    pkt_time_raw: int = Field(ge=0, le=0xFFFF_FFFF)
    pkt_id_tag: int = Field(ge=0, le=255)
    subpkt_tag: int = Field(ge=0, le=255)
    subpkt_position: int = Field(ge=0)                   # 0 = primary/first subpacket
    openmuse_subpkt_index: int | None = Field(default=None, ge=0, le=255)
    raw_pkt_unknown1_hex: str = Field(pattern=r"^[0-9a-f]{6}$")
    raw_subpkt_counter_byte: int = Field(ge=0, le=255)   # packet byte[10] when pos==0, else subpkt[1]
    raw_subpkt_unknown_hex: str = Field(pattern=r"^[0-9a-f]{6}$")
    candidate_sensor_counter: int = Field(ge=0, le=255)  # muse-rs hypothesis: tag counter byte
    counter_semantics_validated: Literal[False] = False
    sample_in_subpkt: int = Field(ge=0)
    samples_in_subpkt: int = Field(ge=1)
    nominal_subpkt_offset_sec: FiniteFloat               # <= 0.0 relative to notification arrival
    continuity_epoch: int = Field(ge=0)
    physical_discontinuity_before: DiscontinuityKind = "none"
    discontinuity_occurrence_id: str | None = Field(default=None, max_length=160)

class SampledEventBase(EventBase):
    """Shared envelope for all decoded sensor sample events."""
    timestamp_us: int = Field(ge=0)
    timestamp_source: Literal["sdk-source", "sample-relative"] = "sample-relative"
    observed_monotonic_sec: FiniteFloat | None = Field(default=None, ge=0.0)
    packet_meta: PacketTimingMeta | None = None

class ChannelSampleEvent(SampledEventBase):
    """Compact shared vector schema for multi-channel sampled sensor payloads."""
    channels: list[str] = Field(min_length=1)
    values: list[FiniteFloat] = Field(min_length=1)

    @model_validator(mode="after")
    def matching_unique_channels(self) -> Self:
        if len(self.channels) != len(self.values):
            raise ValueError("Channel and value counts differ")
        if len(set(self.channels)) != len(self.channels) or not all(self.channels):
            raise ValueError("Channel names must be unique and nonempty")
        return self
```

- **Backward-compatibility & consistent legacy observation-time fallback:**
  - `EegEvent(ChannelSampleEvent)` keeps `type: Literal["eeg"]`, `channels`/`values` length `1..4` (`["TP9", "AF7", "AF8", "TP10"]`), `observed_monotonic_sec: FiniteFloat | None = None`, and `packet_meta: PacketTimingMeta | None = None` so `libmuse` workers, scripted tests, and old `samples.ndjson` recordings deserialize unchanged.
  - Under `openmuse`, `openmuse_session.py:receive()` stamps `observed_monotonic_sec` once per BLE notification. For legacy/`libmuse`/scripted events where `event.observed_monotonic_sec is None`, **`AcquisitionService._observe(session, event)` computes `effective_observed_monotonic_sec = event.observed_monotonic_sec if getattr(event, "observed_monotonic_sec", None) is not None else time.monotonic()` ONCE at ingress** and forwards that exact float to **both** `captures.offer(..., observed_monotonic_sec=effective_observed_monotonic_sec)` / `captures.offer_telemetry(...)` **and** every `TelemetryProducerObserver.on_telemetry_event(run_id, effective_observed_monotonic_sec, event)` — never mutating legacy `EegEvent` JSON, subtracting `None`, or altering historical `samples.ndjson`/v1 report IDs.
  - `frontend/src/api-decode.ts:164-187` reads only `timestamp_us`, `channels`, `values`, and `timestamp_source`.

**Compact Raw Sampled Event Payloads & Channel Contracts (`OpenMuse/decode.py:137-196`):**

| Event Class (`type`) | Required Channel Order & Cardinality | Units & Nominal Rate | Finite / Field Bounds & Constraints |
| :--- | :--- | :--- | :--- |
| **`EegEvent`** (`"eeg"`) | `["TP9", "AF7", "AF8", "TP10"]` (`1..4` ch) | `uV` (`1450.0 / 16383.0 µV/LSB` unvalidated until `N13`), `256.0 Hz` nominal | Inherited `ChannelSampleEvent`; `observed_monotonic_sec`/`packet_meta` optional for legacy/LibMuse compat |
| **`AuxEegEvent`** (`"aux_eeg"`) | `["AUX_1", "AUX_2", "AUX_3", "AUX_4"]` (`1..4` ch, canonical 4-ch under `0x12`) | `units: Literal["uV"] = "uV"` (`1450.0 / 16383.0 µV/LSB` unvalidated until `N13`), `nominal_rate_hz: Literal[256.0] = 256.0` | `observed_monotonic_sec: FiniteFloat` (required, `>= 0`), `packet_meta: PacketTimingMeta` (required); co-transmitted EEG pairing uses immutable `(packet_meta.ble_notification_seq, packet_meta.packet_in_notification, packet_meta.sample_in_subpkt)` (never wire `sequence`) |
| **`OpticsEvent`** (`"optics"`) | `source_tag == "0x34"` → `["OPTICS_LI_NIR", "OPTICS_RI_NIR", "OPTICS_LI_IR", "OPTICS_RI_IR"]` (4); `"0x35"` → `["OPTICS_LO_NIR", "OPTICS_RO_NIR", "OPTICS_LO_IR", "OPTICS_RO_IR", "OPTICS_LI_NIR", "OPTICS_RI_NIR", "OPTICS_LI_IR", "OPTICS_RI_IR"]` (8); `"0x36"` → `["OPTICS_LO_NIR", "OPTICS_RO_NIR", "OPTICS_LO_IR", "OPTICS_RO_IR", "OPTICS_LI_NIR", "OPTICS_RI_NIR", "OPTICS_LI_IR", "OPTICS_RI_IR", "OPTICS_LO_RED", "OPTICS_RO_RED", "OPTICS_LO_AMB", "OPTICS_RO_AMB", "OPTICS_LI_RED", "OPTICS_RI_RED", "OPTICS_LI_AMB", "OPTICS_RI_AMB"]` (16) | `units: Literal["optical_au"] = "optical_au"` (`raw_20bit / 32768.0`, arbitrary units — not SpO₂/HbO₂), `nominal_rate_hz: Literal[64.0] = 64.0` | `source_tag: Literal["0x34", "0x35", "0x36"]`, `@model_validator` enforces exact `channels` list matching `source_tag`; `observed_monotonic_sec: FiniteFloat` (required), `packet_meta: PacketTimingMeta` (required) |
| **`ImuEvent`** (`"imu"`) | Fixed 6-ch `["ACC_X", "ACC_Y", "ACC_Z", "GYRO_X", "GYRO_Y", "GYRO_Z"]` | `acc_units: Literal["g"] = "g"` (`0.0000610352 g/LSB`), `gyro_units: Literal["deg/s"] = "deg/s"` (`-0.0074768 deg/s/LSB`), `nominal_rate_hz: Literal[52.0] = 52.0` (`N13` open) | `len(channels) == len(values) == 6`, `@model_validator` enforces exact channel list; `observed_monotonic_sec: FiniteFloat` (required), `packet_meta: PacketTimingMeta` (required) |

```python
class EegEvent(ChannelSampleEvent):
    type: Literal["eeg"]
    channels: list[str] = Field(min_length=1, max_length=4)
    values: list[FiniteFloat] = Field(min_length=1, max_length=4)

class AuxEegEvent(ChannelSampleEvent):
    type: Literal["aux_eeg"]
    channels: list[str] = Field(min_length=1, max_length=4)
    values: list[FiniteFloat] = Field(min_length=1, max_length=4)
    units: Literal["uV"] = "uV"
    nominal_rate_hz: Literal[256.0] = 256.0
    observed_monotonic_sec: FiniteFloat = Field(ge=0.0)
    packet_meta: PacketTimingMeta

class OpticsEvent(ChannelSampleEvent):
    type: Literal["optics"]
    source_tag: Literal["0x34", "0x35", "0x36"]
    channels: list[str] = Field(min_length=4, max_length=16)
    values: list[FiniteFloat] = Field(min_length=4, max_length=16)
    units: Literal["optical_au"] = "optical_au"
    nominal_rate_hz: Literal[64.0] = 64.0
    observed_monotonic_sec: FiniteFloat = Field(ge=0.0)
    packet_meta: PacketTimingMeta

    @model_validator(mode="after")
    def validate_optics_layout(self) -> Self:
        expected = OPTICS_CHANNEL_MAP[self.source_tag]
        if tuple(self.channels) != expected:
            raise ValueError("Optics channels do not match source_tag layout")
        return self

class ImuEvent(ChannelSampleEvent):
    type: Literal["imu"]
    channels: list[str] = Field(min_length=6, max_length=6)
    values: list[FiniteFloat] = Field(min_length=6, max_length=6)
    acc_units: Literal["g"] = "g"
    gyro_units: Literal["deg/s"] = "deg/s"
    nominal_rate_hz: Literal[52.0] = 52.0
    observed_monotonic_sec: FiniteFloat = Field(ge=0.0)
    packet_meta: PacketTimingMeta

    @model_validator(mode="after")
    def validate_imu_layout(self) -> Self:
        if tuple(self.channels) != ("ACC_X", "ACC_Y", "ACC_Z", "GYRO_X", "GYRO_Y", "GYRO_Z"):
            raise ValueError("IMU channels must match exact 6-axis order")
        return self
```

**Concrete `ControlAllowlistSnapshot`, `ControlEvent`, `BatteryEvent`, `DrlRefEvent`, `RawDebugEvent`, `DebugControlAckEvent`, `ControlCommandAckEvent`, `NativeEvent` Union, and `DerivedAnalyticsSnapshot`:**

```python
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

class BatteryEvent(EventBase):
    type: Literal["battery"]
    channels: tuple[Literal["BATTERY_PERCENT"]] = ("BATTERY_PERCENT",)
    percent: FiniteFloat = Field(ge=0.0, le=100.0)
    source_tag: Literal["0x88", "0x98", "control_bp"]
    nominal_rate_hz: FiniteFloat = Field(ge=0.0)
    payload_bytes_len: int = Field(ge=0)
    trailing_bytes_undecoded: bool
    temperature_c: FiniteFloat | None = None          # unverified on MS-03 fw 3.1.29
    voltage_mv: FiniteFloat | None = None             # unverified on MS-03 fw 3.1.29
    observed_monotonic_sec: FiniteFloat = Field(ge=0.0)  # authoritative for freshness
    host_utc: AwareDatetime                              # display/audit provenance only
    packet_meta: PacketTimingMeta | None = None

class DrlRefEvent(SampledEventBase):
    type: Literal["drl_ref"]
    status: Literal["undecoded_pending_spec", "decoded_unvalidated"]
    source_tag: Literal["0x53"] = "0x53"
    nominal_rate_hz: Literal[32.0] = 32.0
    payload_bytes_len: Literal[24] = 24
    channels: list[Literal["DRL_REF_CH0_RAW", "DRL_REF_CH1_RAW"]]
    values: list[FiniteFloat]
    units: Literal["none", "raw_u16_adc"] = "none"

    @model_validator(mode="after")
    def validate_stage_consistency(self) -> Self:
        if self.status == "undecoded_pending_spec":
            if self.channels or self.values or self.units != "none":
                raise ValueError("Stage 3A undecoded DrlRefEvent must have empty channels/values and units='none'")
        elif self.status == "decoded_unvalidated":
            if (
                self.channels != ["DRL_REF_CH0_RAW", "DRL_REF_CH1_RAW"]
                or len(self.values) != 2
                or self.units != "raw_u16_adc"
                or not all(0.0 <= v <= 65535.0 for v in self.values)
            ):
                raise ValueError("Stage 3B decoded DrlRefEvent requires 2 raw_u16_adc values in [0, 65535]")
        return self

class RawDebugEvent(EventBase):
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
    type: Literal["debug_control_ack"]
    request_id: str = Field(min_length=1, max_length=100)
    capture_id: str = Field(min_length=1, max_length=100)
    debug_generation: int = Field(ge=0)
    enabled: bool
    applied: bool
    reason: str | None = None

class ControlCommandAckEvent(EventBase):
    type: Literal["control_command_ack"]
    command: Literal["query_control_status"]
    request_id: str = Field(min_length=1, max_length=100)
    applied: bool
    reason: str | None = None

class DiscontinuityEvent(EventBase):
    """Sanitized BLE framing/counter continuity break emitted without raw bytes."""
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
_EVENT_ADAPTER = TypeAdapter(Annotated[NativeEvent, Field(discriminator="type")])

BandKey = Literal["delta", "theta", "alpha", "beta", "gamma"]
BandScoreStatus = Literal["valid", "warming_up", "constant_baseline", "unavailable"]

class ChannelBandsSnapshot(BaseModel):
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
        bands = ("delta", "theta", "alpha", "beta", "gamma")
        if set(self.session_score) != set(bands) or set(self.score_status) != set(bands):
            raise ValueError("session_score and score_status must cover all 5 canonical bands")
        for b in bands:
            st, val = self.score_status[b], self.session_score[b]
            if self.status != "valid" and (st != "unavailable" or val is not None):
                raise ValueError("Non-valid spectral window must set every band score_status='unavailable' and score=None")
            if st == "valid" and (val is None or not 0.0 < val < 1.0):
                raise ValueError("score_status='valid' requires FiniteFloat score in (0.0, 1.0)")
            if st != "valid" and val is not None:
                raise ValueError("Non-valid band score_status requires session_score[b] is None")
        return self

class ArtifactCandidateState(BaseModel):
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
    claim_label: Literal["signal_quality_unverified_n14_pending"] = "signal_quality_unverified_n14_pending"

class DerivedAnalyticsSnapshot(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid", strict=True)
    schema_version: Literal[1] = 1
    contract_version: Literal["1.0.0"] = "1.0.0"
    algorithm_versions: dict[str, str]   # {"spectral": "spectral_bands_v2@1.0.0", "score": "session_score_v1@1.0.0", "detectors": "detectors_v1@1.0.0"}
    run_id: str
    capture_id: str | None = None
    scope: Literal["live_session", "capture_aligned", "capture_offline", "range_offline"]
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
    spectral_status: Literal["valid", "warming_up", "gapped", "flat", "zero_power", "stale"]
    channels: dict[str, ChannelBandsSnapshot]
    mean_spectrum: ChannelBandsSnapshot
    artifacts: dict[Literal["blink", "jaw_clench", "head_motion"], ArtifactCandidateState]
    contact: dict[str, ChannelContactCandidate]
    discontinuity_summary: dict[str, int]
    analytics_drop_in_window: bool
    analytics_drop_count_total: int = Field(ge=0)
    validation_gates: dict[str, str]     # {"timing_units": "n13_unvalidated", "contact": "n14_unvalidated", "keepalive": "n17_open"}
```

### 1.3 Stream Availability, Honest Never-Observed & Monotonic Freshness

```python
StreamAvailabilityState = Literal[
    "expected_not_yet_observed",  # Initial state under a preset expecting this stream (e.g. p1041)
    "live_unvalidated",           # Observed and streaming; N13/N14 gates open
    "live_verified",              # Observed AND relevant physical validation passed
    "absent_in_preset",           # Excluded by active preset (e.g., AUX under p1035)
    "unsupported_by_transport",   # Transport cannot emit (e.g., Optics/IMU under libmuse)
    "undecoded_pending_spec",     # Stage 3A 0x53 framing active; numeric decode gated
    "disabled_by_default",        # Opt-in debug raw BLE when unarmed
    "stale",                      # Previously observed, now silent past monotonic threshold
    "permanently_unavailable",    # PRESSURE, consumer Calmness/Bird score
]
```

- **Never-observed vs. absent/unsupported:** Under `openmuse` + `p1041`, `eeg`, `aux_eeg`, `optics`, `imu`, `battery`, `control`, and `drl_ref` initialize to **`"expected_not_yet_observed"`** (for `drl_ref`, numeric state is `"undecoded_pending_spec"` until Stage 3B, while arrival count remains tracked). If zero events arrive before stop, the stream stays `"expected_not_yet_observed"` — **never** mislabeled `"absent_in_preset"` or `"unsupported_by_transport"`.
- **Monotonic freshness rule (all streams including Battery):** Freshness for every stream uses `time.monotonic() - last_observed_monotonic_sec` (`> 2.0 s` stale for `eeg`/`aux_eeg`/`optics`/`imu`/`drl_ref`; `> 15.0 s` stale for `battery`). `host_utc` is audit/display metadata only, so NTP/system clock jumps never create false freshness.

### 1.4 Legacy WebSocket & Seam Compatibility Matrix

| Module / Seam | Current Behavior | DOE-89 Behavior | Compatibility Guarantee |
| :--- | :--- | :--- | :--- |
| [openmuse_packets.py](../../../backend/acquisition/openmuse_packets.py) + `openmuse_framing.py` + `openmuse_control.py` | Slices `row[:4]`, ignores `OPTICS`/`ACCGYRO`/`BATTERY`/`0x53`/headers | Bounded pre-validation + full extraction with `PacketTimingMeta` & `observed_monotonic_sec` | Primary `eeg` keeps 4-ch `TP9, AF7, AF8, TP10` and `sample_index * 1_000_000 // 256` |
| [openmuse_session.py](../../../backend/acquisition/openmuse_session.py) | `subscribe(CONTROL, lambda _: None)`; sets `self.first` on `sample` | Routes `CONTROL` to `ControlReassembler`; emits `raw_debug` only when armed; sets `self.first` **only on primary `eeg`** | Non-EEG streams never satisfy `self.first` |
| [worker_io.py](../../../backend/acquisition/worker_io.py) & [openmuse_worker.py](../../../backend/acquisition/openmuse_worker.py) | `Output(256)`; 1-line `Controls` | Dual-lane `Output` (`essential_queue=1024` prioritized over `raw_debug_queue=256`, wire `sequence` allocated **at dequeue time**); multi-command `Controls` (`stop`, `disconnect`, `set_raw_debug`, `query_control_status`) | Strictly monotonic wire `sequence` across all stdout frames; dropped `raw_debug` receives no `sequence` |
| [macos_native.py](../../../backend/acquisition/platforms/macos_native.py) | `NativeAdapter._queue(128)` | `EventDecoder.decode()` validates every wire frame first, then routes essential events → `_queue(1024)` and `RawDebugEvent` → isolated `_raw_debug_queue(256)` (`put_nowait`) | Strict wire order verified before lane split; native `libmuse` JSON lines remain valid |
| [service.py](../../../backend/acquisition/service.py) | `_observe()` retains all events; `_consume()` resets `deadline` on `eeg` or `connected` | `_observe()` handles essential events (strictly increasing subsequence of wire `sequence`), appends **only** `LEGACY_EVENT_TYPES = {"devices", "connection", "eeg", "log", "error"}` to `session.retained`, increments `session.packets += 1` **only on `eeg`**, preserves **both** `event.type == "eeg"` **and** `(session.connected and not was_connected)` for `deadline` reset, and computes `effective_observed_monotonic_sec` fallback once; side-channel `_observe_raw_debug()` consumes `_raw_debug_queue` separately | `/api/sessions/{run_id}/events` WS delivers only legacy types; `frontend/src/api-decode.ts` sees zero unknown events; connection-transition timeout reset preserved; delayed raw frames cannot trip `_observe()` sequence checks |
| [api.py](../../../backend/acquisition/api.py), `visualization/`, `frontend/` | Streams `session.retained` | Unchanged WS `/api/sessions/{run_id}/events` | Zero legacy frontend regression |

### 1.5 Consumer-Neutral Producer Hook & Thread Lifecycle (`DOE-90` Boundary)

Create `backend/acquisition/telemetry_hooks.py` (zero `DOE-90` / `DOE-91` / `visualization` dependencies):

```python
class ProducerSessionState(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid", strict=True)
    contract_version: Literal["1.0.0"] = "1.0.0"
    run_id: str
    capture_id: str | None = None
    transport: Literal["openmuse", "libmuse", "scripted"]
    device_id: str
    preset: str | None = None
    connected: bool
    session_ended: bool = False
    handshake_snapshot: ControlAllowlistSnapshot | None = None
    raw_debug_enabled: bool = False
    raw_debug_generation: int = 0
    raw_debug_state: Literal[
        "off", "arming", "armed_recording", "disarming", "unconfirmed_worker_state"
    ] = "off"
    stream_states: dict[str, StreamAvailabilityState]
    stream_last_observed_monotonic_sec: dict[str, FiniteFloat | None]
    unavailable_items: dict[Literal["pressure", "calmness_score"], Literal["permanently_unavailable"]]

class TelemetryProducerObserver(Protocol):
    def on_telemetry_event(
        self, run_id: str, observed_monotonic_sec: float, event: NativeEvent
    ) -> None: ...
    def on_derived_snapshot(
        self, run_id: str, snapshot: DerivedAnalyticsSnapshot
    ) -> None: ...
    def on_session_state(self, state: ProducerSessionState) -> None: ...
```

- **Exact registration API on `AcquisitionService`:**
  - `register_telemetry_observer(self, observer_id: str, observer: TelemetryProducerObserver, *, include_raw_debug: bool = False) -> None`
    - Raises `ValueError` if `observer_id` is already registered (must call `unregister_telemetry_observer(observer_id)` first; prevents silent `include_raw_debug` privilege changes).
    - Default `include_raw_debug=False` never receives `RawDebugEvent`.
    - If a session is currently active, immediately pushes current `ProducerSessionState` (and latest `DerivedAnalyticsSnapshot` if available) on the event loop thread.
  - `unregister_telemetry_observer(self, observer_id: str) -> None` (idempotent).
- **Thread & event-loop publication ownership:**
  - All `on_telemetry_event`, `on_derived_snapshot`, and `on_session_state` callbacks execute **strictly on the FastAPI/asyncio event-loop thread**.
  - `LiveTelemetryAnalytics` runs DSP on its background thread and posts completed `DerivedAnalyticsSnapshot` objects back to `AcquisitionService` via `loop.call_soon_threadsafe(...)`.
  - Observer exceptions are caught (`with suppress(Exception)`), increment `self._observer_error_counts[observer_id]`, and never interrupt acquisition or capture.
  - On session end, `AcquisitionService._work()` flushes live analytics, resets session state, and emits terminal `ProducerSessionState(connected=False, session_ended=True, ...)`.

### 1.6 `F01` Proving Cases (Planned for Post-Approval Implementation)

- Typed observer registration with `include_raw_debug=False` (receives zero `RawDebugEvent`), `include_raw_debug=True` (receives only armed `RawDebugEvent`), duplicate `observer_id` rejection, and safe idempotent `unregister_telemetry_observer`.
- Stream state transitions: `"expected_not_yet_observed"` at connect under `p1041` → `"live_unvalidated"` on arrival → `"stale"` after monotonic timeout; `p1035` marks `AUX` `"absent_in_preset"`; `libmuse` marks `optics`/`imu` `"unsupported_by_transport"`; zero events before stop preserves `"expected_not_yet_observed"`.
- Battery freshness uses `observed_monotonic_sec`: stepping system UTC clock backwards/forwards by 1 hour does **not** mask monotonic staleness.
- Exact enumerated `AuxEegEvent`, `0x34` (4-ch), `0x35` (8-ch), `0x36` (16-ch) `OpticsEvent`, `ImuEvent` (6-axis), `DrlRefEvent` (legal Stage 3A/3B only, illegal combinations rejected), `ControlEvent`, `DerivedAnalyticsSnapshot`, and `ProducerSessionState` payloads serialize/validate strictly against `NativeEvent`; nonfinite values or mismatched channel counts fail validation.
- Per-band `score_status` test: inside one `ChannelBandsSnapshot`, `alpha` has constant baseline (`score_status["alpha"] == "constant_baseline"`, `session_score["alpha"] is None`) while `beta` has varying power (`score_status["beta"] == "valid"`, `0 < session_score["beta"] < 1`).
- Legacy / `libmuse` / scripted event with `observed_monotonic_sec=None` reaches both `captures.offer(...)` and `TelemetryProducerObserver.on_telemetry_event(...)` with `AcquisitionService`'s single monotonic fallback, without subtracting `None` or altering v1 `Review` digests.
- Legacy WS receives only `LEGACY_EVENT_TYPES`, and `service._consume()` still resets `event_timeout` on `connected` transition and `eeg` (not non-EEG).

---

## 2. Clocks, Identity & Discontinuity Semantics (`F02`)

### 2.1 Pinned `OpenMuse` vs. `eugenehp/muse-rs` Header/Counter Reconciliation

Direct inspection of installed `OpenMuse/decode.py` (`a9be252188321e269537eabf609bc207be293f8c`) and pinned [eugenehp/muse-rs `src/parse.rs`](https://github.com/eugenehp/muse-rs/blob/0293bc791c2c53a1c5a2c4e1047bbcc4f5836d2a/src/parse.rs#L371-L462) and [`src/types.rs`](https://github.com/eugenehp/muse-rs/blob/0293bc791c2c53a1c5a2c4e1047bbcc4f5836d2a/src/types.rs#L172-L190) (`0293bc791c2c53a1c5a2c4e1047bbcc4f5836d2a`) establishes an important parser disagreement on the 14-byte Athena packet header (`bytes[0..13]`):

| Packet Byte Offset | Pinned `OpenMuse/decode.py` (`a9be2521`) | Pinned `eugenehp/muse-rs` (`0293bc79`) | MuseBoard `PacketTimingMeta` Handling |
| :--- | :--- | :--- | :--- |
| `[0]` | `pkt_len` | `pkt_len` | Validated `14 <= pkt_len <= remaining` |
| `[1]` | `pkt_index` (`0..255`) | `packet counter` (`0..255`) | Preserved as `pkt_index` |
| `[2..6]` | `pkt_time_raw` (`<I`, `256 kHz`) | `device clock` (`u32 LE`, `256 kHz`) | Preserved as `pkt_time_raw` |
| `[6..9]` | `pkt_unknown1` (3 B) | `unknown` (3 B) | Preserved as `raw_pkt_unknown1_hex` |
| `[9]` | `pkt_id` (first subpacket tag) | `first subpacket's tag` (`ATHENA_FIRST_TAG = 9`) | Preserved as `pkt_id_tag` & `subpkt_tag` (`pos=0`) |
| `[10]` | `pkt_unknown2[0]` (`openmuse_subpkt_index = None`) | `first subpacket's counter` (`0..255`) | Preserves **both**: `openmuse_subpkt_index = None` AND `raw_subpkt_counter_byte = byte[10]` + `candidate_sensor_counter` |
| `[11..14]` | `pkt_unknown2[1:3]` + `byte_13` | `first subpacket's 3 unknown bytes` | Preserved as `raw_subpkt_unknown_hex` |

- **Critical hardware/research note (`types.rs:174-179`):** `muse-rs` documents that on `fw 3.1.19` the EEG subpacket counter (`byte[10]` / `subpkt_header[1]`) skipped roughly once every 140 subpackets while the enclosing `pkt_index` (`byte[1]`) did not. That is **upstream research evidence, not verified behavior on this user's `MS-03` (`fw 3.1.29`)**.
- Therefore, `PacketTimingMeta` preserves all raw header bytes (`raw_pkt_unknown1_hex`, `raw_subpkt_counter_byte`, `raw_subpkt_unknown_hex`, `openmuse_subpkt_index`, `candidate_sensor_counter`) and sets `counter_semantics_validated = False` until `N13` hardware evidence confirms counter scope and skip meaning on `fw 3.1.29`.
- **EEG scaling/offset note:** `OpenMuse` emits uncentered `raw_14bit * (1450.0 / 16383.0)` whereas `muse-rs` centers `(raw - 8192) * 0.0885`. MuseBoard preserves `OpenMuse`'s exact scaling/offset for backward compatibility with existing captures while flagging units unvalidated until `N13`.

### 2.2 Four Clocks & Canonical Observation Timestamp Mapping

| Clock | Source Field | Origin & Precision | Preservation / Role |
| :--- | :--- | :--- | :--- |
| **Host Monotonic (Canonical Observation Clock)** | `observed_monotonic_sec`, capture `elapsed_seconds` | `time.monotonic()` stamped **once per BLE notification arrival** in `openmuse_session.py:receive()` | Strictly non-decreasing across notifications; capture `elapsed_seconds = max(0.0, observed_monotonic_sec - capture_origin)` preserves `review.py:129` monotonicity and is identical live and offline. |
| **Sample-Relative Nominal** | `timestamp_us`, `nominal_subpkt_offset_sec` | `sample_index * 1_000_000 // nominal_rate_hz`; intra-subpacket offset `-(samples_in_subpkt - 1 - sample_in_subpkt) / nominal_rate_hz` | Kept as explicit nominal metadata only (`N13` open). Never subtracted from capture `elapsed_seconds` so consecutive notifications never go backwards. |
| **Host Wall UTC** | `received_host_utc`, `host_utc`, `clicked_at` | OS/Browser UTC | Provenance & human display only; never used for freshness or gaps. |
| **Device Oscillator** | `pkt_time_raw` | `uint32` @ nominal `256 kHz` (~4.66 h wrap, ~99% shared ticks, ~3–4% inversions) | Raw counter preserved; unvalidated (`N13` open). |

### 2.3 Deterministic Counter Precedence, High-Water State & Per-Stream Cadence

`PacketIntegrityTracker` evaluates packet counters **once** per `(characteristic_uuid, packet_in_notification)` and candidate subpacket counters **once** per `(characteristic_uuid, subpkt_tag, subpkt_position)` before fanning out individual samples.

**Per-stream host silence thresholds (`host_gap_threshold_sec`):**
- `1.0 s`: `eeg`, `aux_eeg`, `optics`, `imu`, `drl_ref` (`32–256 Hz` continuous streams).
- `15.0 s`: `battery` (`0x88` ~0.2 Hz / `0x98` 1.0 Hz — a normal 5.5 s interval never triggers a host gap).
- `None`: `control` (event-driven replies; no periodic silence gap).

**Ordered Counter Precedence (evaluated top-to-bottom per scope using `hw_counter` high-water mark + bounded `seen_recent` deque of last 16 `(continuity_epoch, counter)` entries):**
1. **Host arrival silence (FIRST):** If `host_gap_threshold_sec is not None` and `(curr_observed_sec - last_observed_sec) > host_gap_threshold_sec`:
   → Emit **`ambiguous_gap_or_reset`** (overrides `delta == 1`!), increment `continuity_epoch += 1`, set `hw_counter = curr`, clear `seen_recent`.
2. **Duplicate check:** Else if `(continuity_epoch, curr)` in `seen_recent`:
   → Emit **`duplicate_counter`** (`duplicate_count += 1`); **do NOT modify `hw_counter`**.
3. **Normal consecutive advance (`delta = (curr - hw_counter) % 256 == 1`):**
   → Status `"none"`; if `curr < hw_counter` (`255 -> 0`), increment `wrap_count`; update `hw_counter = curr`, append `(continuity_epoch, curr)` to `seen_recent`.
4. **Inferred forward skip (`2 <= delta <= 64`):**
   → Emit **`inferred_packet_skip`** / **`inferred_subpacket_skip`** (`skipped_counter_steps = delta - 1`, qualified as `"inferred_counter_skip_unvalidated_until_n13"` — repeated small resets can resemble skips, so this is NOT a proved physical missing-sample count); update `hw_counter = curr`, append to `seen_recent`.
5. **Out-of-order late arrival (`192 <= delta <= 255`):**
   → Emit **`out_of_order_counter`** (`out_of_order_count += 1`); **preserve arrival order and do NOT lower `hw_counter`** (e.g., `7 -> 10 -> 9 -> 11`: `10` sets `hw=10` + `inferred_skip`; late `9` has `delta=255 in 192..255` → `out_of_order_counter` with `hw` still `10`; `11` has `delta=1` → normal advance, never double-counting a skip!). Append `(continuity_epoch, curr)` to `seen_recent`.
6. **Ambiguous mid-range jump / possible reset (`65 <= delta <= 191`):**
   → Emit **`ambiguous_gap_or_reset`**, increment `continuity_epoch += 1`, set `hw_counter = curr`, clear `seen_recent`, append `(continuity_epoch, curr)`.

**Exhaustive 32-Bit `pkt_time_raw` Partition (`dt_raw = curr_tick - prev_tick`, nominal `256_000` ticks/s):**
1. `prev_tick > 0xF000_0000 and curr_tick < 0x1000_0000` → **`clock_32bit_wrap`** (`clock_wrap_epoch += 1`, normal).
2. `dt_raw == 0` → **`clock_duplicate_group`** (normal).
3. `0 < dt_raw <= 5 * 256_000` → **`clock_normal_advance`** (normal).
4. `-256_000 <= dt_raw < 0` (`-1.0 s <= dt < 0`) → **`hardware_clock_inversion`** (counted diagnostic; does not break continuity).
5. `-5 * 256_000 <= dt_raw < -256_000` (`-5.0 s <= dt < -1.0 s`) → **`clock_large_backward_anomaly`** (`continuity_epoch += 1`, invalidates spanning windows).
6. Any remaining `abs(dt_raw) > 5 * 256_000` → **`clock_reset_jump`** (`continuity_epoch += 1`, invalidates spanning windows).

### 2.4 Four Loss Domains, Window Invalidation & `QUANTIZATION` Correction

- **Four separate domains (never merged):** `hardware_ble_discontinuity`, `worker_output_failure`, `capture_storage_incomplete`, `consumer_drop`.
- **Window invalidation:** Any `physical_discontinuity_before != "none"` or `continuity_epoch` increment invalidates all spanning spectral/artifact windows even when nominal `sample_relative_us` continues smoothly.
- **`QUANTIZATION` & `N13` correction:** `QUANTIZATION` is `not_applicable_on_athena` (fixed 14-bit packing); counter tracking provides software observability only and does **not** replace `N13`.

### 2.5 `F02` Proving Cases (Planned for Post-Approval Implementation)

- `1.5 s` host gap with `pkt_index` `delta == 1` triggers `ambiguous_gap_or_reset` and increments `continuity_epoch`.
- Sparse `0x88` Battery updates `5.5 s` apart remain normal (`host_gap_threshold_sec = 15.0 s`).
- Reorder trace `7 -> 10 -> 9 -> 11`: `10` = `inferred_packet_skip`, `9` = `out_of_order_counter` (high-water stays `10`), `11` = normal (`none`, no double skip).
- 32-bit clock cases: `0xFFFF_FF00 -> 0x0000_0100` (`clock_32bit_wrap`), `-5,000` ticks (`hardware_clock_inversion`), `-640,000` ticks (`-2.5 s`, `clock_large_backward_anomaly`), `+3,000,000` ticks (`clock_reset_jump`).
- Cross-characteristic scopes (`273e0013` vs. `273e0014`) maintain independent packet-counter state; raw primary & secondary header bytes (`raw_subpkt_counter_byte`, `raw_subpkt_unknown_hex`) survive when semantics are unvalidated; consecutive notifications produce strictly non-decreasing `elapsed_seconds`.

---

## 3. `0x53` Research, First-Party Traversal & `CONTROL` Framing (`F07`)

### 3.1 Pinned `0x53` Source Inspection & Honest Unknowns

Directly inspected pinned upstream sources (read-only research; **not** physical validation of `MS-03` `fw 3.1.29`):
- **Pinned `DominiqueMakowski/OpenMuse`** (`a9be252188321e269537eabf609bc207be293f8c`, `.venv/lib/python3.12/site-packages/OpenMuse/decode.py:102-108`): maps `0x53` to `"Unknown"`, `data_len = 24`, returns `None`.
- **Pinned `eugenehp/muse-rs`** (commit **`0293bc791c2c53a1c5a2c4e1047bbcc4f5836d2a`**, **`Apache-2.0`** per [`Cargo.toml`](https://github.com/eugenehp/muse-rs/blob/0293bc791c2c53a1c5a2c4e1047bbcc4f5836d2a/Cargo.toml#L17)):
  - [`src/parse.rs`](https://github.com/eugenehp/muse-rs/blob/0293bc791c2c53a1c5a2c4e1047bbcc4f5836d2a/src/parse.rs#L358-L360) and [lines 598–612](https://github.com/eugenehp/muse-rs/blob/0293bc791c2c53a1c5a2c4e1047bbcc4f5836d2a/src/parse.rs#L598-L612): decodes `0x53` (`24 B`) as 12 little-endian `u16` values (`6 samples × 2 interleaved channels`).
  - [`src/types.rs`](https://github.com/eugenehp/muse-rs/blob/0293bc791c2c53a1c5a2c4e1047bbcc4f5836d2a/src/types.rs#L141-L160): documents that the values are **raw `u16`** and explicitly states **which channel is DRL vs. REF and the conversion to volts are unknown/undocumented**.
  - Adaptation status: **reference research only**; no code copied; default `OpenMuse` transport unchanged.

**Two-Stage Safe Contract:**
- **Stage 3A (Immediate Safe Default):** First-party traversal (`openmuse_framing.py`) handles `0x53` in both primary and secondary subpacket positions, advances 24 bytes cleanly, and emits `DrlRefEvent(status="undecoded_pending_spec", channels=[], values=[], units="none", payload_bytes_len=24, ...)`. Raw 24-byte hex is captured ONLY when opt-in debug is armed.
- **Stage 3B (Gated Activation of Numeric `0x53` Decoding):** Enabled ONLY after authorized live `MS-03` (`fw 3.1.29`) `debug_raw_ble.ndjson` verification confirms the 12×`u16 LE` layout on the user's headband. Even then, channels remain neutral **`["DRL_REF_CH0_RAW", "DRL_REF_CH1_RAW"]`** and units remain **`"raw_u16_adc"`** (zero guessed DRL/REF assignment or µV conversion!), tested with sanitized min/max/endian reference fixtures distinct from `TODO N18` synthetic behavioral fixtures, and `N14` remains gated.

### 3.2 Bounded First-Party Packet & Subpacket Traversal (`openmuse_framing.py`)

**Corrected upstream parser-risk description (preserving Cycle 002 reviewer correction):**
In pinned `OpenMuse/decode.py:297-315`, `_parse_packets` fails to reject `pkt_len < 14` (including `pkt_len == 0`) **before** indexing `pkt_bytes[1]` and `struct.unpack_from("<I", pkt_bytes, 2)`. Thus `pkt_len == 0` or `1..13` raises an unhandled `IndexError` or `struct.error` (before reaching `offset += pkt_len`; `openmuse_packets.py:68` does not currently catch `struct.error`) rather than entering an infinite loop on that path. Additionally, `SENSORS[0x88]["data_len"] = 188` conflicts with variable `188–230 B` `0x88` payloads.

**Unified first-party traversal rules (never modify `.venv/.../OpenMuse/`):**
- Hard bounds: `MAX_BLE_NOTIFICATION_BYTES = 1024`, `MAX_PACKETS_PER_NOTIFICATION = 32`, `MAX_SUBPACKETS_PER_PACKET = 32`.
- Walk packets: require `offset + 14 <= len(payload)`, `14 <= pkt_len <= len(payload) - offset`. If invalid `pkt_len`: increment `malformed_packet_count`, **abort the remainder of THAT notification only** (never scanning arbitrary payload bytes for a guessed header; already-decoded valid packets earlier in that notification are preserved, and the **next valid notification** decodes normally and resets `consecutive_malformed_notifications = 0`).
- Walk **both primary (`idx = 9`, `subpkt_position = 0`) and secondary (`subpkt_position >= 1`)** subpackets inside each validated packet `[0..pkt_len]`:
  - `tag == 0x53`: require `start + 24 <= pkt_len`, extract 24 B directly in first-party code (Stage 3A `undecoded_pending_spec` or gated Stage 3B), advance `idx = start + 24`.
  - `tag == 0x88`: require `start + 2 <= pkt_len` (works in BOTH primary and secondary positions!), unpack `<H / 256.0` (`0..100`), set `trailing_bytes_undecoded = (pkt_len - start > 2)`, and terminate subpacket scan for that packet (`idx = pkt_len`) so trailing bytes never parse as subpacket tags.
  - `tag in {0x11, 0x12, 0x34, 0x35, 0x36, 0x47, 0x98}`: verify `start + expected_len <= pkt_len`, decode subpacket payload (calling `OpenMuse`'s `_decode_*` or equivalent bounded unpack under `try ... except (ValidationError, ValueError, TypeError, IndexError, struct.error)` with sanitized static error strings), advance `idx = start + expected_len`.
  - Unknown tag or truncated subpacket: increment diagnostic counter, **stop scanning THAT packet only**, and proceed to the next validated packet in the notification.
- Abort session with `ProtocolError` only on corrupted/non-finite primary EEG or `consecutive_malformed_notifications > 100`.

### 3.3 Deterministic Explicit Incoming `CONTROL` Framing (`openmuse_control.py`)

**No per-packet prefix autodetection:** Cycle 003 proved that any byte-value heuristic on `payload[0]` vs. `len(payload) - 1` cannot distinguish an unprefixed JSON continuation inside an open object (e.g., `active buffer = b'{"fw":"'` at depth 1 followed by unprefixed 51-byte `b'2' + b'x'*48 + b'"}'` where `ord('2') == 50 == len - 1`) from a length-prefixed packet, silently dropping `'2'` while keeping valid JSON. Outgoing command encoding (`MuseS.encode_command`) does **not** prove incoming `273e0001` framing.

Therefore, `ControlReassembler(framing_mode: Literal["muse_length_prefixed", "raw_utf8_stream"])` operates strictly in **one explicitly configured mode per session** (`MUSEBOARD_CONTROL_FRAMING_MODE`, default `"muse_length_prefixed"` for `openmuse`; never switching dynamically mid-stream or using first-character heuristics):

1. **`"muse_length_prefixed"` mode (fail-closed length-prefixed framing):**
   - Every incoming `273e0001` notification MUST satisfy `len(payload) >= 2`, `1 <= payload[0] <= len(payload) - 1`, and `all(b == 0 for b in payload[1 + payload[0]:])`.
   - When valid: extract `chunk = payload[1 : 1 + payload[0]]`.
   - When invalid (e.g., unprefixed `b'{"fw":"'` or `b'2' + b'x'*48 + b'"}'` or nonzero trailing byte): **fail closed** — discard active partial object buffer, reset the strict incremental UTF-8 decoder, increment `control_framing_error_count`, emit `ControlEvent(parse_status="framing_error", allowlisted=empty, ...)` with **zero raw bytes logged** (raw bytes preserved ONLY if opt-in `debug_raw_ble` is armed), and resync on the next valid object.
2. **`"raw_utf8_stream"` mode (explicit unprefixed stream framing):**
   - Strip only trailing `0x00` NUL padding (`chunk = payload.rstrip(b"\x00")`), **never** reading or stripping `payload[0]` as a length byte; feed `chunk` directly into the UTF-8 decoder and JSON object framer.
- *Phase 3 live confirmation:* The first authorized live `MS-03` (`fw 3.1.29`) opt-in debug trial inspects raw `273e0001` notifications to confirm which fixed mode `fw 3.1.29` uses (mismatched mode fails closed with `framing_error` rather than silently altering JSON strings).

**Cycle 003 active-string continuation walkthrough (`active buffer = b'{"fw":"'`, continuation `51 B = b'2' + b'x'*48 + b'"}'`):**
- Under `"raw_utf8_stream"`: byte `0` (`'2'`) is never stripped → full 49-character `"fw"` (`"2" + "x"*48`) is preserved verbatim.
- Under `"muse_length_prefixed"`: unprefixed `b'{"fw":"'` (`payload[0] == 123 > 6`) immediately fails closed with `parse_status="framing_error"` before any continuation arrives; a genuine length-prefixed 52-byte continuation `bytes([51]) + b'2' + b'x'*48 + b'"}'` strips only the explicit length byte `51` and preserves all 49 characters verbatim. Neither mode can ever silently drop `'2'`.

**Strict UTF-8, combined `{}` + `[]` nesting & error recovery (accepted, preserved):**
- Use `codecs.getincrementaldecoder("utf-8")(errors="strict")`. On `UnicodeDecodeError`: discard active buffer, reset incremental decoder, emit `ControlEvent(parse_status="invalid_utf8", allowlisted=empty)` with zero raw bytes logged, and resync on next `{`.
- Track `in_string`, `escape_next`, `brace_depth`, `bracket_depth`, and `container_depth = brace_depth + bracket_depth`.
- Hard bounds: `MAX_CONTROL_BUFFER_BYTES = 4096`, `MAX_CONTROL_CONTAINER_DEPTH = 16` (`{` and `[` combined), `MAX_CONTROL_MESSAGES_PER_MIN = 120`, `CONTROL_FRAGMENT_TIMEOUT_SEC = 5.0`.
- Discard leading non-`{` junk when `container_depth == 0`; support coalesced `{...}{...}`; emit `invalid_json` or `oversized_dropped` with zero raw bytes on parse/depth/byte failure; reset all state on disconnect.

### 3.4 `F07` Proving Cases (Planned for Post-Approval Implementation)

- `CONTROL` cases: Cycle 003 active-string continuation (`b'{"fw":"'` + `b'2' + b'x'*48 + b'"}'`) under `"raw_utf8_stream"` (preserves 49-char string) and `"muse_length_prefixed"` (unprefixed fails closed as `framing_error`; prefixed 52-byte `bytes([51]) + ...` preserves 49-char string), top-level prefixed/unprefixed, NUL padding, coalesced `{"a":1}{"b":2}`, fragmented objects, escaped quotes/braces inside strings, split valid UTF-8, invalid UTF-8 (`parse_status="invalid_utf8"`, zero allowlisted fields), deeply nested array `{"a":[[...17...]]}` (`oversized_dropped`), `> 4096 B` overflow, `5.0 s` partial timeout, and disconnect reset — zero silent character deletion or false allowlist success.
- Framing & traversal cases: `pkt_len` in `{0, 1, 5, 13, 255}` terminates in `< 1 s` without `struct.error` crash; valid packet *before* malformed tail in same notification decodes; valid **next notification** *after* malformed notification decodes and resets error streak; `0x53` and variable `0x88` (`2 B`, `188 B`, `230 B`) decode in **both** primary (`subpkt_position == 0`) and secondary (`subpkt_position >= 1`) positions; Stage 3B gated fixtures verify `DRL_REF_CH0_RAW`/`DRL_REF_CH1_RAW` min/max/LE without guessing DRL vs REF or µV scale.

---

## 4. Implementation Contract Addendum (`F08` Cycle 006 Reconciliation)

This addendum records implemented software semantics without weakening any accepted Cycle 004 design decision or physical gate:

1. **15-Variant `NativeEvent` Union & `DiscontinuityEvent` Dispatch (`F18`):**
   - `protocol.NativeEvent` contains **15** discriminated variants, adding `DiscontinuityEvent` (`type="discontinuity"`) for standalone packet/subpacket/malformed breaks (including packets emitting zero samples).
   - `LEGACY_EVENT_TYPES` remains strictly `{"devices", "connection", "eeg", "log", "error"}` — `DiscontinuityEvent` never enters `/api/sessions/{run_id}/events` legacy WebSockets, `samples.ndjson`, or UI logs; `AcquisitionService._route_essential_event` persists it via `CaptureManager.record_discontinuity`.
   - `Sink.offer(kind, /, **payload)` and `Output.offer(kind, /, **payload)` take `kind` positionally so `DiscontinuityEvent.kind` passes without keyword collisions.
2. **Per-Stream Pending Discontinuities & Bounded Immutable Occurrence Dedup (`F18`):**
   - `AthenaFramingDecoder` mints deterministic immutable `occurrence_id = f"{char_uuid}:{ble_seq}:{packet_in_notification}:{scope_tag}:{kind}"` and preserves pending packet/malformed breaks independently per `(char_uuid, stream_kind)` across `AFFECTED_DATA_STREAMS = ("eeg", "aux_eeg", "optics", "imu", "battery", "drl_ref")`, so an intervening `battery` or `imu` packet does not consume a pending break intended for `eeg`.
   - `CaptureManager._write_discontinuity_row` uses a bounded FIFO cache (`_BoundedDedup`, capacity `4096`) keyed primarily by `("occ", occurrence_id)` (and coordinate fallback when `occurrence_id` is absent), deduplicating standalone + propagated multi-stream representations of one break while preserving distinct same-kind/same-epoch occurrences (`pkt_index=3` vs. `pkt_index=6`).
3. **Primary EEG Cardinality Compatibility (`F17`):**
   - `EegEvent.validate_primary_eeg_cardinality` enforces `len(channels) <= 4` whenever `transport == "openmuse"` or `packet_meta is not None`, while `AcquisitionService._route_essential_event` rejects `len(event.channels) > 4` for all live transports (`ProtocolError`), preserving legacy non-packet saved-input validation compatibility in `backend/analysis/review.py`.
4. **Coalesced-Notification Traversal Order & Unconditional Diagnostic Return (`F18` Cycle 007):**
   - `AthenaFramingDecoder` advances `_pending_stream_disc` eagerly in packet/subpacket traversal order via `_mark_pending_break`, consuming each pending `(char_uuid, stream_kind)` break on the first emitted row of that affected stream (`_emit_subpacket`), while `_is_truncated_subpacket` distinguishes unknown packet/subpacket tags (e.g., `0x99`) from genuinely truncated known headers/subpackets. Valid samples/items decoded *before* an intra-notification break keep `"none"`, while affected items *after* the break inherit the exact break kind and `occurrence_id`, even inside a single coalesced BLE notification or trailing malformed subpacket.
   - `TelemetryPacketDecoder.feed_notification` always returns `(envelopes, result.discontinuities)` unconditionally so `_Session.receive` emits standalone `DiscontinuityEvent` records alongside decoded envelopes whenever both occur in one notification.
