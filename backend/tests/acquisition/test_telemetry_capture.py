"""Synthetic TODO N18 tests for F03 multi-stream capture, recovery, and CSV."""

from __future__ import annotations

import csv
import io
from datetime import UTC, datetime
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from backend.acquisition.api import create_app
from backend.acquisition.protocol import (
    AuxEegEvent,
    BatteryEvent,
    ControlAllowlistSnapshot,
    ControlEvent,
    DrlRefEvent,
    EegEvent,
    ImuEvent,
    OpticsEvent,
    PacketTimingMeta,
)
from backend.acquisition.store import Run
from backend.capture.manager import CaptureManager
from backend.capture.models import CaptureError
from backend.capture.writer import TelemetryStreamWriter
from backend.tests.acquisition.test_capture_api import CaptureAdapter


def _run(run_id: str = "run-1") -> Run:
    return Run(
        id=run_id,
        case_id="macos-8.0.5",
        sdk_version="0.1.8",
        status="running",
        started_at=datetime.now(UTC),
        source_hash="synthetic",
        transport="openmuse",
        transport_version="0.1.8",
    )


def _meta(seq: int, *, pkt_index: int = 1, disc: str = "none") -> PacketTimingMeta:
    return PacketTimingMeta(
        ble_notification_seq=seq,
        characteristic_uuid="273e0013",
        packet_in_notification=0,
        pkt_index=pkt_index,
        pkt_time_raw=256_000 + seq * 1000,
        pkt_id_tag=0x12,
        subpkt_tag=0x12,
        subpkt_position=0,
        openmuse_subpkt_index=None,
        raw_pkt_unknown1_hex="010203",
        raw_subpkt_counter_byte=0,
        raw_subpkt_unknown_hex="000000",
        candidate_sensor_counter=0,
        sample_in_subpkt=0,
        samples_in_subpkt=1,
        nominal_subpkt_offset_sec=0.0,
        continuity_epoch=1 if disc != "none" else 0,
        physical_discontinuity_before=disc,  # type: ignore[arg-type]
    )


def test_multi_stream_opt_in_manifest_v2_csv_and_stage3a_0x53(tmp_path: Path):
    # TODO N18 (synthetic): physical MS-03 multi-stream timing/units remain open.
    mgr = CaptureManager(tmp_path / "meta.sqlite", tmp_path / "rec")
    assert not (tmp_path / "rec").exists()

    now_utc = datetime.now(UTC)
    handshake = ControlAllowlistSnapshot(
        fw="3.1.29",
        hw="MS-03",
        preset="p1041",
        captured_monotonic_sec=1.0,
        captured_host_utc=now_utc,
        source="run_handshake",
    )
    cap = mgr.start(_run(), handshake_snapshot=handshake, preset="p1041")
    origin = mgr.active_origin(cap.id)
    assert origin is not None
    # Unobserved streams must NOT open empty files
    folder = tmp_path / "rec" / cap.id
    assert not (folder / "aux_eeg.ndjson").exists()
    assert not (folder / "debug_raw_ble.ndjson").exists()

    mgr.offer(
        "run-1",
        EegEvent(
            schema_version=1,
            sdk_version="0.1.8",
            sequence=0,
            transport="openmuse",
            type="eeg",
            timestamp_us=0,
            timestamp_source="sample-relative",
            observed_monotonic_sec=origin + 0.01,
            packet_meta=_meta(0),
            channels=["TP9", "AF7", "AF8", "TP10"],
            values=[10.0, 20.0, 30.0, 40.0],
        ),
        observed_monotonic_sec=origin + 0.01,
    )
    mgr.offer_telemetry(
        "run-1",
        AuxEegEvent(
            schema_version=1,
            sdk_version="0.1.8",
            sequence=1,
            transport="openmuse",
            type="aux_eeg",
            timestamp_us=0,
            timestamp_source="sample-relative",
            observed_monotonic_sec=origin + 0.01,
            packet_meta=_meta(0),
            channels=["AUX_1", "AUX_2", "AUX_3", "AUX_4"],
            values=[1.0, 2.0, 3.0, 4.0],
        ),
        observed_monotonic_sec=origin + 0.01,
    )
    mgr.offer_telemetry(
        "run-1",
        OpticsEvent(
            schema_version=1,
            sdk_version="0.1.8",
            sequence=2,
            transport="openmuse",
            type="optics",
            source_tag="0x34",
            timestamp_us=0,
            timestamp_source="sample-relative",
            observed_monotonic_sec=origin + 0.02,
            packet_meta=_meta(1, disc="inferred_packet_skip"),
            channels=["OPTICS_LI_NIR", "OPTICS_RI_NIR", "OPTICS_LI_IR", "OPTICS_RI_IR"],
            values=[0.1, 0.2, 0.3, 0.4],
        ),
        observed_monotonic_sec=origin + 0.02,
    )
    mgr.offer_telemetry(
        "run-1",
        ImuEvent(
            schema_version=1,
            sdk_version="0.1.8",
            sequence=3,
            transport="openmuse",
            type="imu",
            timestamp_us=0,
            timestamp_source="sample-relative",
            observed_monotonic_sec=origin + 0.03,
            packet_meta=_meta(2),
            channels=["ACC_X", "ACC_Y", "ACC_Z", "GYRO_X", "GYRO_Y", "GYRO_Z"],
            values=[0.0, 0.0, 1.0, 0.0, 0.0, 0.0],
        ),
        observed_monotonic_sec=origin + 0.03,
    )
    mgr.offer_telemetry(
        "run-1",
        BatteryEvent(
            schema_version=1,
            sdk_version="0.1.8",
            sequence=4,
            transport="openmuse",
            type="battery",
            percent=82.5,
            source_tag="0x88",
            nominal_rate_hz=0.2,
            payload_bytes_len=188,
            trailing_bytes_undecoded=True,
            observed_monotonic_sec=origin + 0.04,
            host_utc=now_utc,
            packet_meta=_meta(3),
        ),
        observed_monotonic_sec=origin + 0.04,
    )
    mgr.offer_telemetry(
        "run-1",
        DrlRefEvent(
            schema_version=1,
            sdk_version="0.1.8",
            sequence=5,
            transport="openmuse",
            type="drl_ref",
            status="undecoded_pending_spec",
            timestamp_us=0,
            timestamp_source="sample-relative",
            observed_monotonic_sec=origin + 0.05,
            packet_meta=_meta(4),
            channels=[],
            values=[],
            units="none",
        ),
        observed_monotonic_sec=origin + 0.05,
    )
    mgr.offer_telemetry(
        "run-1",
        ControlEvent(
            schema_version=1,
            sdk_version="0.1.8",
            sequence=6,
            transport="openmuse",
            type="control",
            command_context="during_capture",
            parse_status="ok",
            allowlisted=handshake,
            unknown_key_count=1,
            byte_length=42,
            observed_monotonic_sec=origin + 0.06,
            received_host_utc=now_utc,
        ),
        observed_monotonic_sec=origin + 0.06,
    )

    stopped = mgr.stop(cap.id)
    assert stopped.status == "stopped"
    assert stopped.telemetry_stream_counts["aux_eeg"] == 1
    assert stopped.telemetry_stream_counts["discontinuities"] == 1
    manifest = mgr.manifest(cap.id)
    assert manifest["manifest_schema_version"] == 2
    assert manifest["clock_validation"] == "unvalidated"
    hs = manifest["handshake_snapshot"]
    assert isinstance(hs, dict)
    assert hs["fw"] == "3.1.29"
    streams = manifest["streams"]
    assert isinstance(streams, dict)
    assert streams["drl_ref"]["availability_status"] == "undecoded_pending_spec"
    assert streams["debug_raw_ble"]["availability_status"] == "disabled_by_default"
    assert not (folder / "debug_raw_ble.ndjson").exists()

    for stream_name in (
        "aux_eeg",
        "optics",
        "imu",
        "battery",
        "control",
        "drl_ref",
        "discontinuities",
    ):
        rows = list(
            csv.DictReader(io.StringIO("".join(mgr.stream_csv(cap.id, stream_name))))
        )
        assert len(rows) >= 1

    with pytest.raises(CaptureError):
        mgr.stream_csv(cap.id, "debug_raw_ble")  # type: ignore[arg-type]

    # Sequential second capture gets fresh origin and copied handshake_snapshot
    cap2 = mgr.start(_run("run-2"), handshake_snapshot=handshake, preset="p1035")
    mgr.stop(cap2.id)
    m2 = mgr.manifest(cap2.id)
    streams2 = m2["streams"]
    assert isinstance(streams2, dict)
    assert streams2["aux_eeg"]["availability_status"] == "absent_in_preset"
    hs2 = m2["handshake_snapshot"]
    assert isinstance(hs2, dict)
    assert hs2["fw"] == "3.1.29"


def test_multifile_recovery_and_rollback_flag(tmp_path: Path, monkeypatch):
    mgr = CaptureManager(tmp_path / "meta.sqlite", tmp_path / "rec")
    cap = mgr.start(_run())
    origin = mgr.active_origin(cap.id) or 0.0
    mgr.offer_telemetry(
        "run-1",
        BatteryEvent(
            schema_version=1,
            sdk_version="0.1.8",
            sequence=1,
            transport="openmuse",
            type="battery",
            percent=70.0,
            source_tag="0x88",
            nominal_rate_hz=0.2,
            payload_bytes_len=2,
            trailing_bytes_undecoded=False,
            observed_monotonic_sec=origin + 0.2,
            host_utc=datetime.now(UTC),
            packet_meta=None,
        ),
        observed_monotonic_sec=origin + 0.2,
    )
    mgr.stop(cap.id)
    # Simulate partial final line on battery.ndjson and dirty "recording" state
    bat_file = tmp_path / "rec" / cap.id / "battery.ndjson"
    with bat_file.open("a", encoding="utf-8") as fh:
        fh.write('{"stream_schema_version":1')
    mgr.store.save(
        mgr.get(cap.id).model_copy(update={"status": "recording", "ended_at": None})
    )
    reopened = CaptureManager(tmp_path / "meta.sqlite", tmp_path / "rec")
    restored = reopened.get(cap.id)
    assert restored.status == "interrupted"
    assert restored.telemetry_stream_counts["battery"] == 1
    assert "battery" in restored.streams_incomplete

    # Rollback disable flag prevents TelemetryStreamWriter creation, keeping samples
    monkeypatch.setenv("MUSEBOARD_ENABLE_EXTENDED_TELEMETRY", "0")
    cap_disabled = reopened.start(_run("run-disabled"))
    assert cap_disabled.id not in reopened.telemetry_writers
    reopened.stop(cap_disabled.id)


def test_http_telemetry_stream_csv_and_overflow(tmp_path: Path, monkeypatch):
    # Overflow in TelemetryStreamWriter sets capture status = failed cleanly
    monkeypatch.setattr(
        TelemetryStreamWriter,
        "_write_aux_row",
        lambda *_a: (_ for _ in ()).throw(OSError("disk full")),
    )
    mgr = CaptureManager(tmp_path / "err.sqlite", tmp_path / "err_rec")
    cap = mgr.start(_run())
    mgr.offer_telemetry(
        "run-1",
        BatteryEvent(
            schema_version=1,
            sdk_version="0.1.8",
            sequence=1,
            transport="openmuse",
            type="battery",
            percent=55.0,
            source_tag="0x88",
            nominal_rate_hz=0.2,
            payload_bytes_len=2,
            trailing_bytes_undecoded=False,
            observed_monotonic_sec=1.0,
            host_utc=datetime.now(UTC),
        ),
        observed_monotonic_sec=1.0,
    )
    failed = mgr.stop(cap.id)
    assert failed.status == "failed"

    with TestClient(
        create_app(database=tmp_path / "http.sqlite", adapter_factory=CaptureAdapter)
    ) as client:
        run = client.post("/api/sessions", json={"device_id": "fixture-muse"}).json()
        for _ in range(200):
            if client.get(f"/api/runs/{run['id']}").json()["packet_count"] >= 1:
                break
            import time  # noqa: PLC0415

            time.sleep(0.01)
        cap_res = client.post("/api/captures", json={"run_id": run["id"]}).json()
        assert "id" in cap_res
        client.post(f"/api/captures/{cap_res['id']}/stop")
        # debug_raw_ble is never exportable as CSV (422 FastAPI validation)
        assert (
            client.get(
                f"/api/captures/{cap_res['id']}/streams/debug_raw_ble.csv"
            ).status_code
            == 422
        )
        assert client.post(f"/api/sessions/{run['id']}/stop").status_code == 200


def test_f14_and_f15_immediate_telemetry_failure_and_durable_manifest_across_reopen(
    tmp_path: Path,
):
    import time  # noqa: PLC0415

    # F14: Real TelemetryStreamWriter error (imu.ndjson pre-created as directory)
    # MUST surface immediately in captures.get() BEFORE mgr.stop(), without crashing.
    mgr = CaptureManager(tmp_path / "f14.sqlite", tmp_path / "f14_rec")
    cap = mgr.start(_run("run-f14"))
    origin = mgr.active_origin(cap.id) or 0.0
    (tmp_path / "f14_rec" / cap.id / "imu.ndjson").mkdir()
    mgr.offer_telemetry(
        "run-f14",
        ImuEvent(
            schema_version=1,
            sdk_version="0.1.8",
            sequence=1,
            transport="openmuse",
            type="imu",
            timestamp_us=0,
            timestamp_source="sample-relative",
            observed_monotonic_sec=origin + 0.05,
            packet_meta=_meta(1),
            channels=["ACC_X", "ACC_Y", "ACC_Z", "GYRO_X", "GYRO_Y", "GYRO_Z"],
            values=[0.0, 0.0, 1.0, 0.0, 0.0, 0.0],
        ),
        observed_monotonic_sec=origin + 0.05,
    )
    live_cap = mgr.get(cap.id)
    for _ in range(100):
        live_cap = mgr.get(cap.id)
        if live_cap.status == "failed":
            break
        time.sleep(0.01)
    assert live_cap.status == "failed"
    assert live_cap.message == "Telemetry recording file write failed."
    assert "imu" in live_cap.streams_incomplete
    assert not mgr.has_run("run-f14")
    # Same BLE session can start a fresh capture right after auxiliary failure
    cap_next = mgr.start(_run("run-f14"))
    assert cap_next.status == "recording"
    mgr.stop(cap_next.id)

    # F15: 1-row IMU, discontinuity, and debug cap survive reopen & marker edit
    from backend.capture.models import MarkerInput  # noqa: PLC0415

    mgr2 = CaptureManager(tmp_path / "f15.sqlite", tmp_path / "f15_rec")
    cap15 = mgr2.start(_run("run-f15"))
    orig15 = mgr2.active_origin(cap15.id) or 0.0
    mgr2.offer_telemetry(
        "run-f15",
        ImuEvent(
            schema_version=1,
            sdk_version="0.1.8",
            sequence=2,
            transport="openmuse",
            type="imu",
            timestamp_us=19230,
            timestamp_source="sample-relative",
            observed_monotonic_sec=orig15 + 0.25,
            packet_meta=_meta(2, disc="inferred_packet_skip"),
            channels=["ACC_X", "ACC_Y", "ACC_Z", "GYRO_X", "GYRO_Y", "GYRO_Z"],
            values=[0.0, 0.0, 1.0, 0.0, 0.0, 0.0],
        ),
        observed_monotonic_sec=orig15 + 0.25,
    )
    mgr2.stop(cap15.id)
    mgr2_reopen = CaptureManager(tmp_path / "f15.sqlite", tmp_path / "f15_rec")
    mgr2_reopen.add_marker(cap15.id, MarkerInput(label="edit", at_seconds=0.0))
    m15 = mgr2_reopen.manifest(cap15.id)
    imu_entry = m15["streams"]["imu"]  # type: ignore[index]
    assert imu_entry["row_count"] == 1
    assert imu_entry["first_elapsed_seconds"] is not None
    assert imu_entry["last_elapsed_seconds"] is not None
    assert m15["integrity_summary"]["discontinuity_counts"] == {  # type: ignore[index]
        "inferred_packet_skip": 1
    }

    # Tiny debug byte cap stops debug stream & retains stopped_byte_limit_reached
    mgr3 = CaptureManager(tmp_path / "f15cap.sqlite", tmp_path / "f15cap_rec")
    cap_dbg = mgr3.start(_run("run-f15cap"))
    from backend.acquisition.protocol import RawDebugEvent  # noqa: PLC0415

    tw = mgr3.telemetry_writers[cap_dbg.id]
    tw.max_debug_bytes = 250
    mgr3.prepare_debug_sink(cap_dbg.id, 1)
    evt = RawDebugEvent(
        schema_version=1,
        sdk_version="0.1.8",
        sequence=0,
        transport="openmuse",
        type="raw_debug",
        capture_id=cap_dbg.id,
        debug_generation=1,
        characteristic_uuid="273e0013",
        payload_hex="cd" * 160,
        payload_len=160,
        observed_monotonic_sec=1.0,
        host_utc=datetime.now(UTC),
    )
    mgr3.offer_raw_debug(evt, observed_monotonic_sec=1.0)
    mgr3.offer_raw_debug(evt, observed_monotonic_sec=1.1)
    mgr3.stop(cap_dbg.id)
    mgr3_reopen = CaptureManager(tmp_path / "f15cap.sqlite", tmp_path / "f15cap_rec")
    m_dbg = mgr3_reopen.manifest(cap_dbg.id)
    dbg_policy = m_dbg["raw_debug_policy"]
    dbg_streams = m_dbg["streams"]
    assert isinstance(dbg_policy, dict)
    assert isinstance(dbg_streams, dict)
    assert dbg_policy["completeness"] == "stopped_byte_limit_reached"
    assert dbg_streams["debug_raw_ble"]["completeness"] == "stopped_byte_limit_reached"


def _collect_f18_wire_lines() -> list[str]:
    import asyncio  # noqa: PLC0415
    import os  # noqa: PLC0415
    import struct  # noqa: PLC0415
    from unittest.mock import AsyncMock  # noqa: PLC0415

    from pydantic import TypeAdapter  # noqa: PLC0415

    from backend.acquisition.openmuse_packets import (  # noqa: PLC0415
        TelemetryPacketDecoder,
    )
    from backend.acquisition.openmuse_session import (  # noqa: PLC0415
        SessionConfig,
        _Session,
    )
    from backend.acquisition.protocol import NativeEvent  # noqa: PLC0415
    from backend.acquisition.worker_io import Output  # noqa: PLC0415

    def _pkt(pkt_index: int, tag: int, body: bytes) -> bytes:
        hdr = bytearray(14)
        hdr[0] = 14 + len(body)
        hdr[1] = pkt_index
        struct.pack_into("<I", hdr, 2, 256_000)
        hdr[9] = tag
        return bytes(hdr) + body

    async def exercise() -> list[str]:
        r_fd, w_fd = os.pipe()
        try:
            sink = Output("0.1.8", w_fd)
            adapter: TypeAdapter[NativeEvent] = TypeAdapter(NativeEvent)
            sess = _Session(
                AsyncMock(),
                SessionConfig(
                    device_id="00:11:22:33:44:55",
                    decoder=TelemetryPacketDecoder(lambda _: {}),
                    sink=sink,
                    stop=asyncio.Event(),
                    extended_telemetry=True,
                ),
            )
            sess.receive("273e0013", _pkt(1, 0x12, bytes(28)))
            sess.receive("273e0013", _pkt(3, 0xEE, b"\x01\x02"))
            sess.receive("273e0013", _pkt(4, 0x12, bytes(28)))
            lines: list[str] = []
            seq = 0
            while not sink.essential_queue.empty():
                raw = sink.essential_queue.get_nowait()
                raw["sequence"] = seq
                seq += 1
                lines.append(adapter.validate_python(raw).model_dump_json())
            return lines
        finally:
            os.close(r_fd)
            os.close(w_fd)

    return asyncio.run(exercise())


def test_f18_empty_unknown_packet_discontinuity_persists_to_manifest(
    tmp_path: Path,
) -> None:
    # TODO N18 (synthetic): F18 session -> capture discontinuity preservation.
    from backend.acquisition.protocol import (  # noqa: PLC0415
        DiscontinuityEvent,
        EventDecoder,
    )

    wire_lines = _collect_f18_wire_lines()
    dec = EventDecoder("0.1.8", "openmuse")
    mgr = CaptureManager(tmp_path / "f18.sqlite", tmp_path / "f18_rec")
    cap = mgr.start(_run("run-f18"))
    orig = mgr.active_origin(cap.id) or 0.0
    for seq, wire in enumerate(wire_lines):
        ev = dec.decode(wire)
        if isinstance(ev, DiscontinuityEvent):
            mgr.record_discontinuity("run-f18", ev)
        elif isinstance(ev, EegEvent):
            mgr.offer("run-f18", ev, observed_monotonic_sec=orig + 0.05 * seq)
        else:
            mgr.offer_telemetry("run-f18", ev, observed_monotonic_sec=orig + 0.05 * seq)
    mgr.stop(cap.id)
    reopened = CaptureManager(tmp_path / "f18.sqlite", tmp_path / "f18_rec")
    manifest = reopened.manifest(cap.id)
    integrity = manifest["integrity_summary"]
    streams18 = manifest["streams"]
    assert isinstance(integrity, dict)
    assert isinstance(streams18, dict)
    assert integrity["discontinuity_counts"] == {"inferred_packet_skip": 1}
    assert streams18["discontinuities"]["row_count"] == 1


def test_f15_manifest_persists_truthful_observed_optics_and_battery_layouts(
    tmp_path: Path,
) -> None:
    # TODO N18 (synthetic): Cycle 006 F15 observed vs expected stream layouts.
    from backend.acquisition.protocol import OPTICS_CHANNEL_MAP  # noqa: PLC0415
    from backend.capture.models import MarkerInput  # noqa: PLC0415

    mgr = CaptureManager(tmp_path / "f15opt.sqlite", tmp_path / "f15opt_rec")
    cap1 = mgr.start(_run("run-f15-opt4"))
    orig1 = mgr.active_origin(cap1.id) or 0.0
    mgr.offer_telemetry(
        "run-f15-opt4",
        OpticsEvent(
            schema_version=1,
            sdk_version="0.1.8",
            sequence=1,
            transport="openmuse",
            type="optics",
            source_tag="0x34",
            timestamp_us=15625,
            timestamp_source="sample-relative",
            observed_monotonic_sec=orig1 + 0.20,
            packet_meta=_meta(1),
            channels=list(OPTICS_CHANNEL_MAP["0x34"]),
            values=[1.0, 2.0, 3.0, 4.0],
        ),
        observed_monotonic_sec=orig1 + 0.20,
    )
    mgr.stop(cap1.id)
    mgr_re = CaptureManager(tmp_path / "f15opt.sqlite", tmp_path / "f15opt_rec")
    mgr_re.add_marker(cap1.id, MarkerInput(label="check", at_seconds=0.0))
    m1 = mgr_re.manifest(cap1.id)
    streams1 = m1["streams"]
    assert isinstance(streams1, dict)
    opt1 = streams1["optics"]
    assert opt1["channels"] == list(OPTICS_CHANNEL_MAP["0x34"])
    assert opt1["observed_channels"] == list(OPTICS_CHANNEL_MAP["0x34"])
    assert opt1["observed_source_tags"] == ["0x34"]
    assert opt1["nominal_rate_hz"] == pytest.approx(64.0)
    assert opt1["expected_channels"] is None
    assert len(opt1["expected_variants"]) == 3
    assert streams1["aux_eeg"]["channels"] == []

    # Mixed 0x34 + 0x36 optics and mixed 0x88 + control_bp battery
    cap2 = mgr_re.start(_run("run-f15-mixed"))
    orig2 = mgr_re.active_origin(cap2.id) or 0.0
    mgr_re.offer_telemetry(
        "run-f15-mixed",
        OpticsEvent(
            schema_version=1,
            sdk_version="0.1.8",
            sequence=1,
            transport="openmuse",
            type="optics",
            source_tag="0x34",
            timestamp_us=15625,
            timestamp_source="sample-relative",
            observed_monotonic_sec=orig2 + 0.1,
            packet_meta=_meta(1),
            channels=list(OPTICS_CHANNEL_MAP["0x34"]),
            values=[1.0, 2.0, 3.0, 4.0],
        ),
        observed_monotonic_sec=orig2 + 0.1,
    )
    mgr_re.offer_telemetry(
        "run-f15-mixed",
        OpticsEvent(
            schema_version=1,
            sdk_version="0.1.8",
            sequence=2,
            transport="openmuse",
            type="optics",
            source_tag="0x36",
            timestamp_us=31250,
            timestamp_source="sample-relative",
            observed_monotonic_sec=orig2 + 0.2,
            packet_meta=_meta(2),
            channels=list(OPTICS_CHANNEL_MAP["0x36"]),
            values=[float(i) for i in range(16)],
        ),
        observed_monotonic_sec=orig2 + 0.2,
    )
    mgr_re.offer_telemetry(
        "run-f15-mixed",
        BatteryEvent(
            schema_version=1,
            sdk_version="0.1.8",
            sequence=3,
            transport="openmuse",
            type="battery",
            percent=82.0,
            source_tag="0x88",
            nominal_rate_hz=0.2,
            payload_bytes_len=188,
            trailing_bytes_undecoded=True,
            observed_monotonic_sec=orig2 + 0.3,
            host_utc=datetime.now(UTC),
        ),
        observed_monotonic_sec=orig2 + 0.3,
    )
    mgr_re.offer_telemetry(
        "run-f15-mixed",
        BatteryEvent(
            schema_version=1,
            sdk_version="0.1.8",
            sequence=4,
            transport="openmuse",
            type="battery",
            percent=81.0,
            source_tag="control_bp",
            nominal_rate_hz=0.0,
            payload_bytes_len=24,
            trailing_bytes_undecoded=False,
            observed_monotonic_sec=orig2 + 0.4,
            host_utc=datetime.now(UTC),
        ),
        observed_monotonic_sec=orig2 + 0.4,
    )
    mgr_re.stop(cap2.id)
    m2 = CaptureManager(tmp_path / "f15opt.sqlite", tmp_path / "f15opt_rec").manifest(
        cap2.id
    )
    streams2 = m2["streams"]
    assert isinstance(streams2, dict)
    assert streams2["optics"]["observed_source_tags"] == ["0x34", "0x36"]
    assert len(streams2["optics"]["observed_variants"]) == 2
    assert streams2["battery"]["nominal_rate_hz"] is None
    assert streams2["battery"]["observed_nominal_rates_hz"] == [0.2, 0.0]

    # Crash recovery without manifest preserves observed 0x34 optics layout
    (tmp_path / "f15opt_rec" / cap1.id / "manifest.json").unlink()
    mgr_rec = CaptureManager(tmp_path / "f15rec.sqlite", tmp_path / "f15opt_rec")
    cap3 = mgr_rec.start(_run("run-f15-rec"))
    orig3 = mgr_rec.active_origin(cap3.id) or 0.0
    mgr_rec.offer_telemetry(
        "run-f15-rec",
        OpticsEvent(
            schema_version=1,
            sdk_version="0.1.8",
            sequence=1,
            transport="openmuse",
            type="optics",
            source_tag="0x34",
            timestamp_us=15625,
            timestamp_source="sample-relative",
            observed_monotonic_sec=orig3 + 0.15,
            packet_meta=_meta(1),
            channels=list(OPTICS_CHANNEL_MAP["0x34"]),
            values=[1.0, 2.0, 3.0, 4.0],
        ),
        observed_monotonic_sec=orig3 + 0.15,
    )
    mgr_rec.telemetry_writers[cap3.id].finish()
    mgr_rec.telemetry_writers[cap3.id].thread.join(timeout=2)
    mgr_rec.writers[cap3.id].finish()
    mgr_rec.writers[cap3.id].thread.join(timeout=2)
    restarted = CaptureManager(tmp_path / "f15rec.sqlite", tmp_path / "f15opt_rec")
    m3 = restarted.manifest(cap3.id)
    streams3 = m3["streams"]
    assert isinstance(streams3, dict)
    assert streams3["optics"]["channels"] == list(OPTICS_CHANNEL_MAP["0x34"])
    assert streams3["optics"]["observed_source_tags"] == ["0x34"]


def test_f18_distinct_same_epoch_skips_and_mixed_dedup_persist(
    tmp_path: Path,
) -> None:
    # TODO N18 (synthetic): Cycle 006 F18 multi-occurrence skips + dedup.
    from backend.acquisition.protocol import DiscontinuityEvent  # noqa: PLC0415

    mgr = CaptureManager(tmp_path / "f18multi.sqlite", tmp_path / "f18multi_rec")
    cap = mgr.start(_run("run-f18-multi"))
    orig = mgr.active_origin(cap.id) or 0.0
    d1 = DiscontinuityEvent(
        schema_version=1,
        sdk_version="0.1.8",
        sequence=1,
        transport="openmuse",
        type="discontinuity",
        kind="inferred_packet_skip",
        characteristic_uuid="273e0013",
        stream_name="unknown",
        pkt_index=3,
        subpkt_tag=None,
        subpkt_index=None,
        continuity_epoch=0,
        details="skip at pkt 3",
        observed_monotonic_sec=orig + 0.10,
    )
    d2 = DiscontinuityEvent(
        schema_version=1,
        sdk_version="0.1.8",
        sequence=2,
        transport="openmuse",
        type="discontinuity",
        kind="inferred_packet_skip",
        characteristic_uuid="273e0013",
        stream_name="unknown",
        pkt_index=6,
        subpkt_tag=None,
        subpkt_index=None,
        continuity_epoch=0,
        details="skip at pkt 6",
        observed_monotonic_sec=orig + 0.20,
    )
    mgr.record_discontinuity("run-f18-multi", d1)
    mgr.record_discontinuity("run-f18-multi", d2)
    mgr.stop(cap.id)
    reopened = CaptureManager(tmp_path / "f18multi.sqlite", tmp_path / "f18multi_rec")
    manifest = reopened.manifest(cap.id)
    integrity = manifest["integrity_summary"]
    streams = manifest["streams"]
    assert isinstance(integrity, dict)
    assert isinstance(streams, dict)
    assert integrity["discontinuity_counts"] == {"inferred_packet_skip": 2}
    assert streams["discontinuities"]["row_count"] == 2


def _collect_f18_coalesced_wire_lines() -> list[str]:
    import asyncio  # noqa: PLC0415
    import os  # noqa: PLC0415
    import struct  # noqa: PLC0415
    from unittest.mock import AsyncMock  # noqa: PLC0415

    from pydantic import TypeAdapter  # noqa: PLC0415

    from backend.acquisition.openmuse_packets import (  # noqa: PLC0415
        TelemetryPacketDecoder,
    )
    from backend.acquisition.openmuse_session import (  # noqa: PLC0415
        SessionConfig,
        _Session,
    )
    from backend.acquisition.protocol import NativeEvent  # noqa: PLC0415
    from backend.acquisition.worker_io import Output  # noqa: PLC0415

    def _pkt(pkt_index: int, tag: int, body: bytes) -> bytes:
        hdr = bytearray(14)
        hdr[0] = 14 + len(body)
        hdr[1] = pkt_index
        struct.pack_into("<I", hdr, 2, 256_000)
        hdr[9] = tag
        return bytes(hdr) + body

    bat = struct.pack("<H", int(78.0 * 256))
    coalesced = (
        _pkt(3, 0x99, b"\x00\x01\x02\x03")
        + _pkt(4, 0x88, bat)
        + _pkt(5, 0x12, bytes(28))
    )
    tail_malformed = _pkt(6, 0x12, bytes(28)) + b"\x00\x00"
    recovery_pkt = _pkt(7, 0x12, bytes(28))

    async def exercise() -> list[str]:
        r_fd, w_fd = os.pipe()
        try:
            sink = Output("0.1.8", w_fd)
            adapter: TypeAdapter[NativeEvent] = TypeAdapter(NativeEvent)
            dec = TelemetryPacketDecoder(lambda _: {})
            dec.feed_notification(
                "273e0013",
                _pkt(1, 0x12, bytes(28)),
                observed_monotonic_sec=1.9,
                host_utc=datetime.now(UTC),
            )
            envelopes, discs = dec.feed_notification(
                "273e0013",
                coalesced,
                observed_monotonic_sec=2.0,
                host_utc=datetime.now(UTC),
            )
            assert envelopes
            assert len(discs) >= 1
            sess = _Session(
                AsyncMock(),
                SessionConfig(
                    device_id="00:11:22:33:44:55",
                    decoder=TelemetryPacketDecoder(lambda _: {}),
                    sink=sink,
                    stop=asyncio.Event(),
                    extended_telemetry=True,
                ),
            )
            sess.receive("273e0013", _pkt(1, 0x12, bytes(28)))
            sess.receive("273e0013", coalesced)
            sess.receive("273e0013", tail_malformed)
            sess.receive("273e0013", recovery_pkt)
            lines: list[str] = []
            seq = 0
            while not sink.essential_queue.empty():
                raw = sink.essential_queue.get_nowait()
                raw["sequence"] = seq
                seq += 1
                lines.append(adapter.validate_python(raw).model_dump_json())
            return lines
        finally:
            os.close(r_fd)
            os.close(w_fd)

    return asyncio.run(exercise())


def test_f18_coalesced_notification_end_to_end_session_capture_and_export(
    tmp_path: Path,
) -> None:
    # TODO N18 (synthetic): Cycle 007 F18 session -> service -> capture -> reopen/CSV.
    import asyncio  # noqa: PLC0415
    import json  # noqa: PLC0415

    from backend.acquisition.protocol import EventDecoder  # noqa: PLC0415
    from backend.acquisition.service import (  # noqa: PLC0415
        LEGACY_EVENT_TYPES,
        AcquisitionService,
    )
    from backend.acquisition.store import RunStore  # noqa: PLC0415
    from backend.tests.acquisition.session_fixtures import (  # noqa: PLC0415
        CONNECTED,
        DEVICE_ID,
        DISCONNECTED,
        SDK,
    )

    assert "discontinuity" not in LEGACY_EVENT_TYPES
    wire_lines = _collect_f18_coalesced_wire_lines()
    body_msgs: list[str] = []
    for wire in wire_lines:
        raw = json.loads(wire)
        for key in ("schema_version", "sdk_version", "transport", "sequence"):
            raw.pop(key, None)
        body_msgs.append(json.dumps(raw))

    async def run_service() -> tuple[str, list[str]]:
        dec = EventDecoder(SDK, "openmuse")
        capture_started = asyncio.Event()

        class _WireAdapter(CaptureAdapter):
            async def events(self, device_id: str):
                _ = device_id
                yield dec.decode(
                    f'{{"schema_version":1,"sdk_version":"{SDK}",'
                    f'"transport":"openmuse","sequence":0,'
                    + CONNECTED.removeprefix("{")
                )
                await capture_started.wait()
                for idx, body in enumerate(body_msgs, start=1):
                    yield dec.decode(
                        f'{{"schema_version":1,"sdk_version":"{SDK}",'
                        f'"transport":"openmuse","sequence":{idx},'
                        + body.removeprefix("{")
                    )
                yield dec.decode(
                    f'{{"schema_version":1,"sdk_version":"{SDK}",'
                    f'"transport":"openmuse","sequence":{len(body_msgs) + 1},'
                    + DISCONNECTED.removeprefix("{")
                )

        svc = AcquisitionService(
            RunStore(tmp_path / "srv.sqlite"),
            _WireAdapter,
            recording_root=tmp_path / "rec",
            event_timeout=1.0,
            event_limit=256,
        )
        run = svc.start_session(DEVICE_ID)
        for _ in range(50):
            if svc._session(run.id) and svc._session(run.id).connected:  # type: ignore[union-attr]
                break
            await asyncio.sleep(0.01)
        cap = await svc.start_capture(run.id)
        capture_started.set()
        await svc.wait_session(run.id)
        legacy_types = [ev.type async for ev in svc.events(run.id)]
        return cap.id, legacy_types

    cap_id, legacy_types = asyncio.run(run_service())
    assert all(ev_type in LEGACY_EVENT_TYPES for ev_type in legacy_types)
    assert "discontinuity" not in legacy_types

    reopened = CaptureManager(tmp_path / "srv.sqlite", tmp_path / "rec")
    manifest = reopened.manifest(cap_id)
    integrity = manifest["integrity_summary"]
    streams = manifest["streams"]
    assert isinstance(integrity, dict)
    assert isinstance(streams, dict)
    assert integrity["discontinuity_counts"] == {
        "inferred_packet_skip": 1,
        "ambiguous_gap_or_reset": 1,
    }
    assert streams["discontinuities"]["row_count"] == 2
    assert (
        manifest["sample_count"] == 8
    )  # pkt 1 (2) + pkt 5 (2) + pkt 6 (2) + pkt 7 (2)
    csv_lines = list(reopened.stream_csv(cap_id, "discontinuities"))
    assert len(csv_lines) == 3
    eeg_rows = [
        json.loads(line)
        for line in (tmp_path / "rec" / cap_id / "samples.ndjson")
        .read_text(encoding="utf-8")
        .splitlines()
    ]
    assert "packet_meta" not in eeg_rows[0]
    aux_rows = [
        json.loads(line)
        for line in (tmp_path / "rec" / cap_id / "aux_eeg.ndjson")
        .read_text(encoding="utf-8")
        .splitlines()
    ]
    assert aux_rows[2]["event"]["packet_meta"]["physical_discontinuity_before"] == (
        "inferred_packet_skip"
    )
    assert aux_rows[6]["event"]["packet_meta"]["physical_discontinuity_before"] == (
        "ambiguous_gap_or_reset"
    )
    assert aux_rows[7]["event"]["packet_meta"]["physical_discontinuity_before"] == (
        "none"
    )
