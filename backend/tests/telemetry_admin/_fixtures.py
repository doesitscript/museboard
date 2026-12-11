# ruff: noqa: E501, PLR0913, PLR0917, PLR0915, S105, B023, PT018
"""Synthetic TODO N18 fixtures local to DOE-90 hub tests.

Never contains real hardware credentials, captured recordings, or personal EEG data.
"""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Literal

from backend.acquisition.protocol import (
    BAND_KEYS,
    OPTICS_CHANNEL_MAP,
    ArtifactCandidateState,
    AuxEegEvent,
    BandKey,
    BandScoreStatus,
    BatteryEvent,
    ChannelBandsSnapshot,
    ChannelContactCandidate,
    ConnectionEvent,
    ControlAllowlistSnapshot,
    ControlCommandAckEvent,
    ControlEvent,
    DebugControlAckEvent,
    DerivedAnalyticsSnapshot,
    Device,
    DevicesEvent,
    DiscontinuityEvent,
    DiscontinuityKind,
    DrlRefEvent,
    EegEvent,
    ErrorEvent,
    ImuEvent,
    LogEvent,
    OpticsEvent,
    PacketTimingMeta,
    RawDebugEvent,
)
from backend.acquisition.telemetry_hooks import (
    EXTENDED_STREAMS,
    ProducerSessionState,
    StreamAvailabilityState,
    initial_stream_states,
)

SDK = "0.1.8"
UUID_EEG = "273e0013-4c4d-454d-96be-f03bac821358"
UUID_OPTICS = "273e0015-4c4d-454d-96be-f03bac821358"
UUID_CONTROL = "273e0001-4c4d-454d-96be-f03bac821358"


def make_packet_meta(
    seq: int = 1,
    *,
    characteristic_uuid: str = UUID_EEG,
    pkt_index: int = 1,
    subpkt_tag: int = 0x12,
    subpkt_position: int = 0,
    openmuse_subpkt_index: int | None = 3,
    disc: DiscontinuityKind = "none",
    continuity_epoch: int = 0,
    occ_id: str | None = None,
) -> PacketTimingMeta:
    return PacketTimingMeta(
        ble_notification_seq=seq,
        characteristic_uuid=characteristic_uuid,
        packet_in_notification=0,
        pkt_index=pkt_index,
        pkt_time_raw=256_000 + seq * 1000,
        pkt_id_tag=subpkt_tag,
        subpkt_tag=subpkt_tag,
        subpkt_position=subpkt_position,
        openmuse_subpkt_index=openmuse_subpkt_index,
        raw_pkt_unknown1_hex="0a0b0c",
        raw_subpkt_counter_byte=seq % 256,
        raw_subpkt_unknown_hex="112233",
        candidate_sensor_counter=seq % 256,
        sample_in_subpkt=0,
        samples_in_subpkt=4,
        nominal_subpkt_offset_sec=-0.004,
        continuity_epoch=continuity_epoch,
        physical_discontinuity_before=disc,
        discontinuity_occurrence_id=occ_id,
    )


def make_eeg(
    seq: int = 1,
    *,
    obs: float | None = 10.0,
    transport: str = "openmuse",
    channels: list[str] | None = None,
    values: list[float] | None = None,
    with_meta: bool = True,
) -> EegEvent:
    ch = channels if channels is not None else ["TP9", "AF7", "AF8", "TP10"]
    vals = (
        values if values is not None else [1.0 * i + seq * 0.1 for i in range(len(ch))]
    )
    return EegEvent(
        schema_version=1,
        sdk_version=SDK,
        sequence=seq,
        transport=transport,  # type: ignore[arg-type]
        type="eeg",
        timestamp_us=1_000 + seq,
        timestamp_source="sdk-source",
        channels=ch,
        values=vals,
        observed_monotonic_sec=obs,
        packet_meta=make_packet_meta(seq) if with_meta else None,
    )


def make_aux_eeg(seq: int = 2, *, obs: float = 10.1) -> AuxEegEvent:
    return AuxEegEvent(
        schema_version=1,
        sdk_version=SDK,
        sequence=seq,
        transport="openmuse",
        type="aux_eeg",
        timestamp_us=2_000 + seq,
        channels=["AUX_1", "AUX_2", "AUX_3", "AUX_4"],
        values=[0.1, 0.2, 0.3, 0.4],
        observed_monotonic_sec=obs,
        packet_meta=make_packet_meta(seq, subpkt_tag=0x12),
    )


def make_optics(
    seq: int = 3,
    *,
    obs: float = 10.2,
    source_tag: Literal["0x34", "0x35", "0x36"] = "0x34",
) -> OpticsEvent:
    return OpticsEvent(
        schema_version=1,
        sdk_version=SDK,
        sequence=seq,
        transport="openmuse",
        type="optics",
        source_tag=source_tag,
        timestamp_us=3_000 + seq,
        channels=list(OPTICS_CHANNEL_MAP[source_tag]),
        values=[100.0 + i for i in range(len(OPTICS_CHANNEL_MAP[source_tag]))],
        observed_monotonic_sec=obs,
        packet_meta=make_packet_meta(
            seq, characteristic_uuid=UUID_OPTICS, subpkt_tag=int(source_tag, 16)
        ),
    )


def make_imu(seq: int = 4, *, obs: float = 10.3) -> ImuEvent:
    return ImuEvent(
        schema_version=1,
        sdk_version=SDK,
        sequence=seq,
        transport="openmuse",
        type="imu",
        timestamp_us=4_000 + seq,
        channels=["ACC_X", "ACC_Y", "ACC_Z", "GYRO_X", "GYRO_Y", "GYRO_Z"],
        values=[0.0, 0.0, 1.0, 0.1, -0.1, 0.0],
        observed_monotonic_sec=obs,
        packet_meta=make_packet_meta(seq, subpkt_tag=0x47),
    )


def make_drl_ref(seq: int = 5, *, obs: float | None = 10.4) -> DrlRefEvent:
    return DrlRefEvent(
        schema_version=1,
        sdk_version=SDK,
        sequence=seq,
        transport="openmuse",
        type="drl_ref",
        status="undecoded_pending_spec",
        timestamp_us=5_000 + seq,
        channels=[],
        values=[],
        units="none",
        observed_monotonic_sec=obs,
        packet_meta=make_packet_meta(seq, subpkt_tag=0x53),
    )


def make_discontinuity(
    seq: int = 6,
    *,
    obs: float = 10.5,
    kind: DiscontinuityKind = "inferred_subpacket_skip",
    details: str = "synthetic subpacket gap",
) -> DiscontinuityEvent:
    return DiscontinuityEvent(
        schema_version=1,
        sdk_version=SDK,
        sequence=seq,
        transport="openmuse",
        type="discontinuity",
        kind=kind,
        characteristic_uuid=UUID_EEG,
        stream_name="eeg",
        pkt_index=seq % 256,
        subpkt_tag=0x12,
        subpkt_index=seq % 256,
        continuity_epoch=1,
        details=details,
        observed_monotonic_sec=obs,
        occurrence_id=f"occ-{seq}",
        ble_notification_seq=seq,
        packet_in_notification=0,
    )


def make_battery(
    seq: int = 7, *, obs: float = 10.6, percent: float = 87.5
) -> BatteryEvent:
    return BatteryEvent(
        schema_version=1,
        sdk_version=SDK,
        sequence=seq,
        transport="openmuse",
        type="battery",
        percent=percent,
        source_tag="0x88",
        nominal_rate_hz=0.2,
        payload_bytes_len=24,
        trailing_bytes_undecoded=True,
        temperature_c=None,
        voltage_mv=None,
        observed_monotonic_sec=obs,
        host_utc=datetime.now(UTC),
        packet_meta=None,
    )


def make_control(
    seq: int = 8,
    *,
    obs: float = 10.7,
    parse_status: str = "ok",
    fw: str | None = "3.1.29",
) -> ControlEvent:
    now_utc = datetime.now(UTC)
    snap = ControlAllowlistSnapshot(
        fw=fw,
        hw="MS-03",
        rc=0,
        bp=88.0,
        preset="p1041",
        ps=0,
        captured_monotonic_sec=obs,
        captured_host_utc=now_utc,
        source="run_handshake",
    )
    return ControlEvent(
        schema_version=1,
        sdk_version=SDK,
        sequence=seq,
        transport="openmuse",
        type="control",
        command_context="handshake",
        parse_status=parse_status,  # type: ignore[arg-type]
        allowlisted=snap,
        unknown_key_count=1,
        byte_length=64,
        observed_monotonic_sec=obs,
        received_host_utc=now_utc,
    )


def make_raw_debug(
    seq: int = 9,
    *,
    capture_id: str = "cap-1",
    debug_generation: int = 1,
    obs: float = 10.8,
    payload_hex: str = "aabbccdd",
) -> RawDebugEvent:
    return RawDebugEvent(
        schema_version=1,
        sdk_version=SDK,
        sequence=seq,
        transport="openmuse",
        type="raw_debug",
        capture_id=capture_id,
        debug_generation=debug_generation,
        characteristic_uuid=UUID_EEG,
        payload_hex=payload_hex,
        payload_len=len(payload_hex) // 2,
        truncated=False,
        observed_monotonic_sec=obs,
        host_utc=datetime.now(UTC),
    )


def make_devices(seq: int = 10) -> DevicesEvent:
    return DevicesEvent(
        schema_version=1,
        sdk_version=SDK,
        sequence=seq,
        transport="openmuse",
        type="devices",
        devices=[Device(id="dev-1", name="Muse-Synthetic")],
    )


def make_connection(
    seq: int = 11,
    *,
    state: str = "connected",
    device_id: str = "dev-1",
) -> ConnectionEvent:
    return ConnectionEvent(
        schema_version=1,
        sdk_version=SDK,
        sequence=seq,
        transport="openmuse",
        type="connection",
        state=state,  # type: ignore[arg-type]
        device_id=device_id,
    )


def make_log(seq: int = 12, message: str = "synthetic log line") -> LogEvent:
    return LogEvent(
        schema_version=1,
        sdk_version=SDK,
        sequence=seq,
        transport="openmuse",
        type="log",
        message=message,
    )


def make_error(
    seq: int = 13,
    message: str = "OpenMuse Bluetooth connection was lost.",
) -> ErrorEvent:
    return ErrorEvent(
        schema_version=1,
        sdk_version=SDK,
        sequence=seq,
        transport="openmuse",
        type="error",
        message=message,
    )


def make_debug_ack(
    seq: int = 14,
    *,
    capture_id: str = "cap-1",
    debug_generation: int = 1,
    enabled: bool = True,
) -> DebugControlAckEvent:
    return DebugControlAckEvent(
        schema_version=1,
        sdk_version=SDK,
        sequence=seq,
        transport="openmuse",
        type="debug_control_ack",
        request_id="req-1",
        capture_id=capture_id,
        debug_generation=debug_generation,
        enabled=enabled,
        applied=True,
    )


def make_control_ack(seq: int = 15) -> ControlCommandAckEvent:
    return ControlCommandAckEvent(
        schema_version=1,
        sdk_version=SDK,
        sequence=seq,
        transport="openmuse",
        type="control_command_ack",
        command="query_control_status",
        request_id="ctrl-1",
        applied=True,
    )


def make_derived_snapshot(
    run_id: str = "run-1",
    *,
    scope: str = "live_session",
    capture_id: str | None = None,
    window_index: int = 0,
    last_eeg_obs: float | None = 10.0,
    mean_alpha_uv2: float = 4.2,
) -> DerivedAnalyticsSnapshot:
    band_vals: dict[BandKey, float] = {
        "delta": 1.0,
        "theta": 2.0,
        "alpha": mean_alpha_uv2,
        "beta": 1.5,
        "gamma": 0.5,
    }
    log_vals: dict[BandKey, float] = {k: 0.5 for k in BAND_KEYS}
    rel_vals: dict[BandKey, float] = {k: 0.2 for k in BAND_KEYS}
    scores = {k: 0.5 for k in BAND_KEYS}
    statuses: dict[BandKey, BandScoreStatus] = {k: "valid" for k in BAND_KEYS}
    ch_snap = ChannelBandsSnapshot(
        channel="TP9",
        status="valid",
        absolute_uv2=dict(band_vals),
        absolute_log10=dict(log_vals),
        relative=dict(rel_vals),
        session_score=dict(scores),  # type: ignore[arg-type]
        score_status=dict(statuses),  # type: ignore[arg-type]
    )
    mean_snap = ChannelBandsSnapshot(
        channel="mean",
        status="valid",
        absolute_uv2=dict(band_vals),
        absolute_log10=dict(log_vals),
        relative=dict(rel_vals),
        session_score=dict(scores),  # type: ignore[arg-type]
        score_status=dict(statuses),  # type: ignore[arg-type]
    )
    artifacts = {
        "blink": ArtifactCandidateState(
            triggered=False,
            status="not_triggered",
            metric_value=12.0,
            threshold_value=75.0,
            units="uV",
        ),
        "jaw_clench": ArtifactCandidateState(
            triggered=False,
            status="not_triggered",
            metric_value=0.2,
            threshold_value=0.6,
            units="ratio",
        ),
        "head_motion": ArtifactCandidateState(
            triggered=False,
            status="not_triggered",
            metric_value=0.05,
            threshold_value=0.5,
            units="g",
        ),
    }
    contact = {
        "TP9": ChannelContactCandidate(
            channel="TP9",
            status="unverified_candidate_nominal_signal",
            is_flat=False,
            railing_fraction=0.0,
            mains_ratio=0.1,
            broadband_std_uv=12.5,
        )
    }
    return DerivedAnalyticsSnapshot(
        algorithm_versions={"spectral": "1.0.0", "detectors": "1.0.0"},
        run_id=run_id,
        capture_id=capture_id,
        scope=scope,  # type: ignore[arg-type]
        live_offline_parity_status="comparable_zero_consumer_drops",
        window_index=window_index,
        window_start_elapsed_sec=0.0,
        window_end_elapsed_sec=2.0,
        window_center_elapsed_sec=1.0,
        elapsed_origin="capture_start"
        if scope == "capture_aligned"
        else "live_session_start",
        window_start_sequence=1,
        window_end_sequence=512,
        window_sample_count=512,
        freshness="fresh",
        last_eeg_observed_monotonic_sec=last_eeg_obs,
        stale_for_sec=0.0,
        baseline_mode="causal_rolling",
        baseline_origin="live_session_start",
        baseline_windows_collected=25,
        spectral_status="valid",
        channels={"TP9": ch_snap},
        mean_spectrum=mean_snap,
        artifacts=artifacts,  # type: ignore[arg-type]
        contact=contact,
        discontinuity_summary={"none": 0},
        analytics_drop_in_window=False,
        analytics_drop_count_total=0,
        validation_gates={"n14": "unvalidated"},
    )


def make_session_state(
    run_id: str = "run-1",
    *,
    capture_id: str | None = None,
    transport: str = "openmuse",
    preset: str | None = "p1041",
    connected: bool = True,
    session_ended: bool = False,
    raw_debug_enabled: bool = False,
    raw_debug_generation: int = 0,
    raw_debug_state: str = "off",
    stream_states: dict[str, StreamAvailabilityState] | None = None,
    last_observed: dict[str, float | None] | None = None,
) -> ProducerSessionState:
    states = (
        dict(stream_states)
        if stream_states is not None
        else initial_stream_states(transport, preset)
    )
    obs: dict[str, float | None] = (
        dict(last_observed)
        if last_observed is not None
        else {name: None for name in EXTENDED_STREAMS}
    )
    return ProducerSessionState(
        run_id=run_id,
        capture_id=capture_id,
        transport=transport,  # type: ignore[arg-type]
        device_id="dev-1",
        preset=preset,
        connected=connected,
        session_ended=session_ended,
        handshake_snapshot=None,
        raw_debug_enabled=raw_debug_enabled,
        raw_debug_generation=raw_debug_generation,
        raw_debug_state=raw_debug_state,  # type: ignore[arg-type]
        stream_states=states,
        stream_last_observed_monotonic_sec=obs,
    )
