"""Native event contracts derived from the Mac sample's callbacks."""

import json
from datetime import UTC, datetime

import pytest
from pydantic import ValidationError

from backend.acquisition.protocol import (
    BAND_KEYS,
    OPTICS_CHANNEL_MAP,
    ChannelBandsSnapshot,
    EventDecoder,
    PacketTimingMeta,
    ProtocolError,
)
from backend.acquisition.telemetry_hooks import (
    evaluate_stream_freshness,
    initial_stream_states,
)


def packet(**changes: object) -> str:
    event = {
        "schema_version": 1,
        "sdk_version": "8.0.9",
        "sequence": 1,
        "type": "eeg",
        "timestamp_us": 123456,
        "channels": ["EEG1", "EEG2", "EEG3", "EEG4"],
        "values": [1.0, 2.0, 3.0, 4.0],
    }
    event.update(changes)
    return json.dumps(event)


def test_decodes_eeg_without_changing_channel_order_or_timestamp():
    event = EventDecoder("8.0.9").decode(packet())
    assert event is not None
    assert event.type == "eeg"
    assert event.timestamp_us == 123456
    assert event.channels == ["EEG1", "EEG2", "EEG3", "EEG4"]
    assert event.values == [1.0, 2.0, 3.0, 4.0]


@pytest.mark.parametrize(
    "changes",
    [
        {"schema_version": 2},
        {"sdk_version": "7.1.1"},
        {"type": "invented"},
        {"values": [1.0]},
        {"channels": ["EEG1", "EEG1", "EEG3", "EEG4"]},
        {"values": [float("nan"), 2.0, 3.0, 4.0]},
        {"timestamp_us": -1},
        {"sequence": -1},
    ],
)
def test_rejects_malformed_native_contract(changes):
    with pytest.raises(ProtocolError):
        EventDecoder("8.0.9").decode(packet(**changes))


def test_rejects_reordered_events_and_keeps_last_valid_sequence():
    decoder = EventDecoder("8.0.9")
    decoder.decode(packet(sequence=2))
    with pytest.raises(ProtocolError):
        decoder.decode(packet(sequence=1))
    assert decoder.decode(packet(sequence=3)).sequence == 3


@pytest.mark.parametrize("line", ["not-json", "[]", "{}", "{" + "x" * 100001])
def test_rejects_non_event_and_oversized_lines(line):
    with pytest.raises(ProtocolError):
        EventDecoder("8.0.9").decode(line)


def _sample_meta() -> dict[str, object]:
    return PacketTimingMeta(
        ble_notification_seq=0,
        characteristic_uuid="273e0013",
        packet_in_notification=0,
        pkt_index=7,
        pkt_time_raw=256_000,
        pkt_id_tag=0x12,
        subpkt_tag=0x12,
        subpkt_position=0,
        openmuse_subpkt_index=None,
        raw_pkt_unknown1_hex="010203",
        raw_subpkt_counter_byte=0,
        raw_subpkt_unknown_hex="000000",
        candidate_sensor_counter=0,
        sample_in_subpkt=0,
        samples_in_subpkt=2,
        nominal_subpkt_offset_sec=-1.0 / 256.0,
        continuity_epoch=0,
        physical_discontinuity_before="none",
    ).model_dump()


def test_decodes_additive_telemetry_events_and_rejects_mismatched_layouts():
    decoder = EventDecoder("0.1.8", "openmuse")
    meta = _sample_meta()
    now_iso = datetime.now(UTC).isoformat()

    aux = {
        "schema_version": 1,
        "sdk_version": "0.1.8",
        "sequence": 0,
        "transport": "openmuse",
        "type": "aux_eeg",
        "timestamp_us": 0,
        "timestamp_source": "sample-relative",
        "observed_monotonic_sec": 1.0,
        "packet_meta": meta,
        "channels": ["AUX_1", "AUX_2", "AUX_3", "AUX_4"],
        "values": [1.0, 2.0, 3.0, 4.0],
    }
    assert decoder.decode(json.dumps(aux)).type == "aux_eeg"

    for seq, (tag, cols) in enumerate(OPTICS_CHANNEL_MAP.items(), start=1):
        optics = {
            "schema_version": 1,
            "sdk_version": "0.1.8",
            "sequence": seq,
            "transport": "openmuse",
            "type": "optics",
            "source_tag": tag,
            "timestamp_us": seq * 1000,
            "timestamp_source": "sample-relative",
            "observed_monotonic_sec": 1.1,
            "packet_meta": meta,
            "channels": list(cols),
            "values": [0.5] * len(cols),
        }
        assert decoder.decode(json.dumps(optics)).type == "optics"

    imu = {
        "schema_version": 1,
        "sdk_version": "0.1.8",
        "sequence": 4,
        "transport": "openmuse",
        "type": "imu",
        "timestamp_us": 4000,
        "timestamp_source": "sample-relative",
        "observed_monotonic_sec": 1.2,
        "packet_meta": meta,
        "channels": ["ACC_X", "ACC_Y", "ACC_Z", "GYRO_X", "GYRO_Y", "GYRO_Z"],
        "values": [0.0, 0.0, 1.0, 0.0, 0.0, 0.0],
    }
    assert decoder.decode(json.dumps(imu)).type == "imu"

    drl3a = {
        "schema_version": 1,
        "sdk_version": "0.1.8",
        "sequence": 5,
        "transport": "openmuse",
        "type": "drl_ref",
        "status": "undecoded_pending_spec",
        "timestamp_us": 5000,
        "timestamp_source": "sample-relative",
        "observed_monotonic_sec": 1.3,
        "packet_meta": meta,
        "channels": [],
        "values": [],
        "units": "none",
    }
    assert decoder.decode(json.dumps(drl3a)).type == "drl_ref"

    raw_dbg = {
        "schema_version": 1,
        "sdk_version": "0.1.8",
        "sequence": 6,
        "transport": "openmuse",
        "type": "raw_debug",
        "capture_id": "cap1",
        "debug_generation": 1,
        "characteristic_uuid": "273e0013",
        "payload_hex": "deadbeef",
        "payload_len": 4,
        "observed_monotonic_sec": 1.4,
        "host_utc": now_iso,
    }
    assert decoder.decode(json.dumps(raw_dbg)).type == "raw_debug"

    # Reject mismatched Stage 3A/3B or bad optics channels
    with pytest.raises(ProtocolError):
        decoder.decode(
            json.dumps({**drl3a, "sequence": 7, "channels": ["DRL_REF_CH0_RAW"]})
        )


def test_per_band_score_status_and_honest_stream_availability():
    snap = ChannelBandsSnapshot(
        channel="TP9",
        status="valid",
        absolute_uv2={b: 1.0 for b in BAND_KEYS},
        absolute_log10={b: 0.0 for b in BAND_KEYS},
        relative={b: 0.2 for b in BAND_KEYS},
        session_score={
            "delta": 0.5,
            "theta": 0.5,
            "alpha": None,
            "beta": 0.65,
            "gamma": 0.5,
        },
        score_status={
            "delta": "valid",
            "theta": "valid",
            "alpha": "constant_baseline",
            "beta": "valid",
            "gamma": "valid",
        },
    )
    assert snap.score_status["alpha"] == "constant_baseline"

    with pytest.raises(ValidationError):
        ChannelBandsSnapshot(
            channel="TP9",
            status="valid",
            session_score={
                "delta": 0.5,
                "theta": 0.5,
                "alpha": 0.5,
                "beta": 0.5,
                "gamma": 0.5,
            },
            score_status={
                "delta": "valid",
                "theta": "valid",
                "alpha": "constant_baseline",
                "beta": "valid",
                "gamma": "valid",
            },
        )

    states = initial_stream_states("openmuse", "p1035")
    assert states["aux_eeg"] == "absent_in_preset"
    assert states["optics"] == "expected_not_yet_observed"
    assert initial_stream_states("libmuse")["optics"] == "unsupported_by_transport"

    states["battery"] = "live_unvalidated"
    states["eeg"] = "live_unvalidated"
    fresh = evaluate_stream_freshness(
        states, {"battery": 100.0, "eeg": 100.0}, now_monotonic_sec=106.0
    )
    assert fresh["eeg"] == "stale"
    assert fresh["battery"] == "live_unvalidated"
    stale_bat = evaluate_stream_freshness(
        states, {"battery": 100.0, "eeg": 100.0}, now_monotonic_sec=116.0
    )
    assert stale_bat["battery"] == "stale"


def test_f17_primary_eeg_enforces_one_to_four_channels_while_preserving_legacy():
    from backend.acquisition.protocol import EegEvent  # noqa: PLC0415

    for transport in ("openmuse", "libmuse"):
        dec = EventDecoder("0.1.8", transport)
        bad5 = {
            "schema_version": 1,
            "sdk_version": "0.1.8",
            "sequence": 0,
            "transport": transport,
            "type": "eeg",
            "timestamp_us": 0,
            "timestamp_source": "sample-relative",
            "channels": ["TP9", "AF7", "AF8", "TP10", "AUX_1"],
            "values": [1.0, 2.0, 3.0, 4.0, 5.0],
        }
        with pytest.raises(ProtocolError):
            dec.decode(json.dumps(bad5))

    with pytest.raises(ValidationError):
        EegEvent(
            schema_version=1,
            sdk_version="0.1.8",
            sequence=0,
            transport="openmuse",
            type="eeg",
            timestamp_us=0,
            channels=["TP9", "AF7", "AF8", "TP10", "AUX_1"],
            values=[1.0, 2.0, 3.0, 4.0, 5.0],
        )
