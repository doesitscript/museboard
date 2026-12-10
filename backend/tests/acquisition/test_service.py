import asyncio
import json
from datetime import UTC, datetime
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from backend.acquisition.api import create_app
from backend.acquisition.protocol import (
    DerivedAnalyticsSnapshot,
    NativeEvent,
    RawDebugEvent,
)
from backend.acquisition.service import (
    AcquisitionService,
    NativeUnavailable,
    SessionBusy,
)
from backend.acquisition.store import RunStore
from backend.acquisition.telemetry_hooks import (
    ProducerSessionState,
    TelemetryProducerObserver,
)
from backend.tests.acquisition.session_fixtures import (
    CONNECTED,
    DEVICE_ID,
    DISCONNECTED,
    EEG,
    SDK,
    ScriptedAdapter,
)


def service_for(tmp_path: Path, adapter: ScriptedAdapter) -> AcquisitionService:
    return AcquisitionService(
        RunStore(tmp_path / "sessions.sqlite"),
        lambda: adapter,
        event_timeout=0.05,
        event_limit=2,
    )


def test_disconnect_records_eeg_but_keeps_a_bounded_live_history(
    tmp_path: Path,
) -> None:
    async def exercise() -> None:
        adapter = ScriptedAdapter(CONNECTED, EEG, EEG, DISCONNECTED)
        service = service_for(tmp_path, adapter)
        started = service.start_session(DEVICE_ID)
        stopped = await service.wait_session(started.id)
        assert stopped.status == "passed"
        assert stopped.packet_count == 2
        assert stopped.ended_at is not None
        assert adapter.open_connections == 0
        assert adapter.stops == 1
        assert [event.type async for event in service.events(started.id)] == [
            "eeg",
            "connection",
        ]
        assert await service.stop_session(started.id) == stopped

    asyncio.run(exercise())


@pytest.mark.parametrize(
    ("messages", "idle", "detail"),
    [
        ((DISCONNECTED,), False, "before EEG"),
        ((CONNECTED, "malformed"), False, "Invalid native event schema"),
        ((CONNECTED, EEG), False, "without disconnecting"),
        ((), True, "timed out"),
        ((CONNECTED, '{"type":"error","message":"refused"}'), False, "native helper"),
    ],
)
def test_failed_sessions_are_finalized_and_allow_another_session(
    tmp_path: Path, messages: tuple[str, ...], idle: bool, detail: str
) -> None:
    async def exercise() -> None:
        adapter = ScriptedAdapter(*messages, idle=idle)
        service = service_for(tmp_path, adapter)
        started = service.start_session(DEVICE_ID)
        run = await service.wait_session(started.id)
        assert run.status == "failed"
        assert run.message is not None
        assert detail in run.message
        assert adapter.open_connections == 0
        assert adapter.stops == 1
        retry = service.start_session(DEVICE_ID)
        assert retry.id != run.id
        await service.stop_session(retry.id)

    asyncio.run(exercise())


def test_cancellation_immediately_after_start_releases_session(tmp_path: Path) -> None:
    async def exercise() -> None:
        adapter = ScriptedAdapter(idle=True)
        service = service_for(tmp_path, adapter)
        started = service.start_session(DEVICE_ID)
        with pytest.raises(SessionBusy):
            service.start_session(DEVICE_ID)
        cancelled = await service.stop_session(started.id)
        assert cancelled.status == "cancelled"
        assert adapter.open_connections == 0
        assert adapter.stops == 1

    asyncio.run(exercise())


def test_cleanup_failure_prevents_reusing_hardware(tmp_path: Path) -> None:
    class FailedCleanup(ScriptedAdapter):
        async def stop(self) -> None:
            raise RuntimeError("Worker did not exit")

    async def exercise() -> None:
        adapter = FailedCleanup(CONNECTED, EEG, DISCONNECTED)
        service = service_for(tmp_path, adapter)
        run = service.start_session(DEVICE_ID)
        result = await service.wait_session(run.id)
        assert result.status == "failed"
        with pytest.raises(NativeUnavailable, match="cleanup failed"):
            await service.scan()

    asyncio.run(exercise())


def test_slow_preparation_finishes_before_discovery_deadline(tmp_path):
    class PreparingAdapter(ScriptedAdapter):
        prepared = False

        async def prepare(self):
            await asyncio.sleep(0.03)
            self.prepared = True

        async def scan(self):
            assert self.prepared
            return await super().scan()

    async def exercise():
        adapter = PreparingAdapter()
        service = AcquisitionService(
            RunStore(tmp_path / "prepare.sqlite"),
            lambda: adapter,
            event_timeout=0.01,
        )
        assert await service.scan()
        assert adapter.prepared

    asyncio.run(exercise())


def test_verify_starts_packet_deadline_only_after_preparation(tmp_path):
    class PreparingAdapter(ScriptedAdapter):
        prepared = False

        async def prepare(self):
            await asyncio.sleep(0.03)
            self.prepared = True

        async def events(self, device_id):
            assert self.prepared
            async for event in super().events(device_id):
                yield event

    async def exercise():
        adapter = PreparingAdapter(CONNECTED, EEG, DISCONNECTED)
        service = AcquisitionService(
            RunStore(tmp_path / "prepare-verify.sqlite"),
            lambda: adapter,
            event_timeout=0.01,
        )
        result = await service.verify(DEVICE_ID)
        assert result.status == "passed"
        assert adapter.prepared

    asyncio.run(exercise())


class _RecordingObserver(TelemetryProducerObserver):
    def __init__(self, *, fail_on_event: bool = False) -> None:
        self.events: list[tuple[str, float, NativeEvent]] = []
        self.snapshots: list[tuple[str, DerivedAnalyticsSnapshot]] = []
        self.states: list[ProducerSessionState] = []
        self.fail_on_event = fail_on_event

    def on_telemetry_event(
        self, run_id: str, observed_monotonic_sec: float, event: NativeEvent
    ) -> None:
        if self.fail_on_event:
            raise RuntimeError("observer failure must not interrupt acquisition")
        self.events.append((run_id, observed_monotonic_sec, event))

    def on_derived_snapshot(
        self, run_id: str, snapshot: DerivedAnalyticsSnapshot
    ) -> None:
        self.snapshots.append((run_id, snapshot))

    def on_session_state(self, state: ProducerSessionState) -> None:
        self.states.append(state)


def _sample_meta_dict() -> dict[str, object]:
    return {
        "ble_notification_seq": 0,
        "characteristic_uuid": "273e0013",
        "packet_in_notification": 0,
        "pkt_index": 1,
        "pkt_time_raw": 256_000,
        "pkt_id_tag": 0x47,
        "subpkt_tag": 0x47,
        "subpkt_position": 0,
        "openmuse_subpkt_index": None,
        "raw_pkt_unknown1_hex": "000000",
        "raw_subpkt_counter_byte": 0,
        "raw_subpkt_unknown_hex": "000000",
        "candidate_sensor_counter": 0,
        "counter_semantics_validated": False,
        "sample_in_subpkt": 0,
        "samples_in_subpkt": 1,
        "nominal_subpkt_offset_sec": 0.0,
        "continuity_epoch": 0,
        "physical_discontinuity_before": "none",
    }


class _F01MixedAdapter(ScriptedAdapter):
    def __init__(self, imu_msg: str, optics_stale_msg: str) -> None:
        super().__init__(CONNECTED, EEG, imu_msg, optics_stale_msg, DISCONNECTED)
        self.imu_msg = imu_msg
        self.optics_stale_msg = optics_stale_msg
        self.raw_q: asyncio.Queue[RawDebugEvent | None] = asyncio.Queue()
        self.extra_ack: asyncio.Queue[str] = asyncio.Queue()

    async def raw_debug_events(self):
        while True:
            item = await self.raw_q.get()
            if item is None:
                return
            yield item

    async def send_command(self, payload: dict[str, object]) -> None:
        if payload.get("command") == "set_raw_debug":
            await self.extra_ack.put(
                json.dumps(
                    {
                        "type": "debug_control_ack",
                        "request_id": payload["request_id"],
                        "capture_id": payload["capture_id"],
                        "debug_generation": payload["debug_generation"],
                        "enabled": bool(payload["enabled"]),
                        "applied": True,
                        "reason": None,
                    }
                )
            )

    async def events(self, device_id: str):
        from backend.acquisition.protocol import EventDecoder  # noqa: PLC0415

        dec = EventDecoder(SDK, "openmuse")
        seq = 0
        for raw_line in (CONNECTED, EEG, self.imu_msg, self.optics_stale_msg):
            yield dec.decode(
                f'{{"schema_version":1,"sdk_version":"{SDK}","sequence":{seq},'
                '"transport":"openmuse",' + raw_line.removeprefix("{")
            )
            seq += 1
        while not self.waiting.is_set():
            try:
                ack_line = await asyncio.wait_for(self.extra_ack.get(), timeout=0.02)
            except TimeoutError:
                continue
            if ack_line == "__DONE__":
                break
            yield dec.decode(
                f'{{"schema_version":1,"sdk_version":"{SDK}","sequence":{seq},'
                '"transport":"openmuse",' + ack_line.removeprefix("{")
            )
            seq += 1
        await self.raw_q.put(None)
        yield dec.decode(
            f'{{"schema_version":1,"sdk_version":"{SDK}","sequence":{seq},'
            '"transport":"openmuse",' + DISCONNECTED.removeprefix("{")
        )


def _f01_sample_messages(fresh_mono: float, stale_mono: float) -> tuple[str, str]:
    imu_msg = json.dumps(
        {
            "type": "imu",
            "timestamp_us": 0,
            "timestamp_source": "sample-relative",
            "observed_monotonic_sec": fresh_mono,
            "packet_meta": _sample_meta_dict(),
            "channels": ["ACC_X", "ACC_Y", "ACC_Z", "GYRO_X", "GYRO_Y", "GYRO_Z"],
            "values": [0.0, 0.0, 1.0, 0.0, 0.0, 0.0],
        }
    )
    stale_opt_meta = _sample_meta_dict()
    stale_opt_meta["pkt_id_tag"] = 0x34
    stale_opt_meta["subpkt_tag"] = 0x34
    optics_stale_msg = json.dumps(
        {
            "type": "optics",
            "source_tag": "0x34",
            "timestamp_us": 0,
            "timestamp_source": "sample-relative",
            "observed_monotonic_sec": stale_mono,
            "packet_meta": stale_opt_meta,
            "channels": [
                "OPTICS_LI_NIR",
                "OPTICS_RI_NIR",
                "OPTICS_LI_IR",
                "OPTICS_RI_IR",
            ],
            "values": [0.1, 0.2, 0.3, 0.4],
        }
    )
    return imu_msg, optics_stale_msg


def test_f01_observer_registration_raw_debug_isolation_and_none_fallback(
    tmp_path: Path,
) -> None:
    # TODO N18 (synthetic): physical N13/N14 validation remains hardware-gated.
    import time  # noqa: PLC0415

    fresh_mono = time.monotonic()
    stale_mono = max(0.0, fresh_mono - 10.0)
    imu_msg, optics_stale_msg = _f01_sample_messages(fresh_mono, stale_mono)

    async def exercise() -> None:
        adapter = _F01MixedAdapter(imu_msg, optics_stale_msg)
        service = AcquisitionService(
            RunStore(tmp_path / "f01.sqlite"),
            lambda: adapter,
            event_timeout=1.0,
            event_limit=16,
            recording_root=tmp_path / "rec",
        )
        service.transport = "openmuse"
        default_obs = _RecordingObserver()
        debug_obs = _RecordingObserver()
        failing_obs = _RecordingObserver(fail_on_event=True)
        service.register_telemetry_observer("default", default_obs)
        service.register_telemetry_observer("debug", debug_obs, include_raw_debug=True)
        service.register_telemetry_observer("failing", failing_obs)
        with pytest.raises(ValueError, match="already registered"):
            service.register_telemetry_observer(
                "default", default_obs, include_raw_debug=True
            )

        run = service.start_session(DEVICE_ID)
        for _ in range(100):
            sess = service._session(run.id)
            if sess is not None and sess.packets >= 1:
                break
            await asyncio.sleep(0.01)
        cap = await service.start_capture(run.id)
        await service.set_capture_raw_debug(cap.id, True)
        await adapter.raw_q.put(
            RawDebugEvent(
                schema_version=1,
                sdk_version=SDK,
                sequence=98,
                transport="openmuse",
                type="raw_debug",
                capture_id="wrong-cap",
                debug_generation=1,
                characteristic_uuid="273e0013",
                payload_hex="0000",
                payload_len=2,
                observed_monotonic_sec=fresh_mono,
                host_utc=datetime.now(UTC),
            )
        )
        await adapter.raw_q.put(
            RawDebugEvent(
                schema_version=1,
                sdk_version=SDK,
                sequence=99,
                transport="openmuse",
                type="raw_debug",
                capture_id=cap.id,
                debug_generation=1,
                characteristic_uuid="273e0013",
                payload_hex="deadbeef",
                payload_len=4,
                observed_monotonic_sec=fresh_mono,
                host_utc=datetime.now(UTC),
            )
        )
        await asyncio.sleep(0.05)
        await service.stop_capture(cap.id)
        await adapter.extra_ack.put("__DONE__")
        stopped = await service.wait_session(run.id)
        assert stopped.status == "passed"
        assert all(ev.type != "raw_debug" for _, _, ev in default_obs.events)
        raw_seen = [ev for _, _, ev in debug_obs.events if ev.type == "raw_debug"]
        assert len(raw_seen) == 1
        assert raw_seen[0].capture_id == cap.id
        assert any(ev.type == "imu" for _, _, ev in default_obs.events)
        eeg_obs_times = [obs for _, obs, ev in default_obs.events if ev.type == "eeg"]
        assert len(eeg_obs_times) == 1
        assert eeg_obs_times[0] > 0.0
        final_states = default_obs.states[-1].stream_states
        assert final_states["aux_eeg"] == "expected_not_yet_observed"
        assert final_states["imu"] == "live_unvalidated"
        assert final_states["optics"] == "stale"
        assert default_obs.states[-1].session_ended is True
        service.unregister_telemetry_observer("default")
        service.unregister_telemetry_observer("default")
        await service.close()

    asyncio.run(exercise())


def test_f01_legacy_websocket_filters_out_non_legacy_events_and_timeout_checks_eeg_only(
    tmp_path: Path,
) -> None:
    import time  # noqa: PLC0415

    imu_msg = json.dumps(
        {
            "type": "imu",
            "timestamp_us": 0,
            "timestamp_source": "sample-relative",
            "observed_monotonic_sec": time.monotonic(),
            "packet_meta": _sample_meta_dict(),
            "channels": ["ACC_X", "ACC_Y", "ACC_Z", "GYRO_X", "GYRO_Y", "GYRO_Z"],
            "values": [0.0, 0.0, 1.0, 0.0, 0.0, 0.0],
        }
    )

    class WsMixedAdapter(ScriptedAdapter):
        def __init__(self) -> None:
            super().__init__(CONNECTED, imu_msg, EEG, imu_msg, DISCONNECTED)

    app = create_app(
        database=tmp_path / "ws.sqlite",
        adapter_factory=WsMixedAdapter,
    )
    with TestClient(app) as client:
        run = client.post("/api/sessions", json={"device_id": DEVICE_ID}).json()
        events_seen = []
        with client.websocket_connect(f"/api/sessions/{run['id']}/events") as ws:
            for _ in range(50):
                try:
                    msg = json.loads(ws.receive_text())
                    events_seen.append(msg["type"])
                    if msg["type"] == "connection" and msg["state"] == "disconnected":
                        break
                except Exception:
                    break
        assert events_seen
        assert set(events_seen) <= {"devices", "connection", "eeg", "log", "error"}
        assert "imu" not in events_seen

    class NoEegHeartbeatAdapter(ScriptedAdapter):
        async def events(self, device_id: str):
            from backend.acquisition.protocol import EventDecoder  # noqa: PLC0415

            dec = EventDecoder(SDK)
            yield dec.decode(
                f'{{"schema_version":1,"sdk_version":"{SDK}","sequence":0,'
                f'"type":"connection","state":"connecting","device_id":"{DEVICE_ID}"}}'
            )
            yield dec.decode(
                f'{{"schema_version":1,"sdk_version":"{SDK}","sequence":1,'
                f'"type":"connection","state":"connected","device_id":"{DEVICE_ID}"}}'
            )
            seq = 2
            while not self.waiting.is_set():
                yield dec.decode(
                    f'{{"schema_version":1,"sdk_version":"{SDK}","sequence":{seq},'
                    + imu_msg.removeprefix("{")
                )
                seq += 1
                await asyncio.sleep(0.02)

    async def check_timeout() -> None:
        svc = AcquisitionService(
            RunStore(tmp_path / "timeout.sqlite"),
            NoEegHeartbeatAdapter,
            event_timeout=0.06,
            recording_root=tmp_path / "t_rec",
        )
        run = svc.start_session(DEVICE_ID)
        done = await svc.wait_session(run.id)
        assert done.status == "failed"
        assert "timed out" in (done.message or "")

    asyncio.run(check_timeout())


class _HangingRawAdapter(ScriptedAdapter):
    def __init__(self, mode: str = "timeout") -> None:
        super().__init__(CONNECTED, EEG)
        self.mode = mode
        self.proceed = asyncio.Event()
        self.raw_q: asyncio.Queue[RawDebugEvent | None] = asyncio.Queue()

    async def events(self, device_id: str):
        from backend.acquisition.protocol import EventDecoder  # noqa: PLC0415

        if self.mode == "preconnect":
            await asyncio.sleep(5.0)
            return
        dec = EventDecoder(SDK, "openmuse")
        for seq, line in enumerate((CONNECTED, EEG)):
            yield dec.decode(
                f'{{"schema_version":1,"sdk_version":"{SDK}","sequence":{seq},'
                '"transport":"openmuse",' + line.removeprefix("{")
            )
        if self.mode == "error":
            await self.proceed.wait()
            err = json.dumps(
                {"type": "error", "code": "stream_boom", "message": "boom"}
            )
            yield dec.decode(
                f'{{"schema_version":1,"sdk_version":"{SDK}","sequence":2,'
                '"transport":"openmuse",' + err.removeprefix("{")
            )
            return
        if self.mode == "eof":
            await self.proceed.wait()
            return
        await self.waiting.wait()
        yield dec.decode(
            f'{{"schema_version":1,"sdk_version":"{SDK}","sequence":2,'
            '"transport":"openmuse",' + DISCONNECTED.removeprefix("{")
        )

    async def raw_debug_events(self):
        while True:
            item = await self.raw_q.get()
            if item is None:
                return
            yield item


async def _wait_packets(svc: AcquisitionService, run_id: str) -> None:
    for _ in range(100):
        sess = svc._session(run_id)
        if sess is not None and sess.packets >= 1:
            return
        await asyncio.sleep(0.01)


async def _exercise_f09_terminal_cleanup(tmp_path: Path, mode: str) -> None:
    adapter = _HangingRawAdapter(mode=mode)
    svc = AcquisitionService(
        RunStore(tmp_path / f"f09_{mode}.sqlite"),
        lambda: adapter,
        event_timeout=0.12,
        recording_root=tmp_path / f"f09_{mode}_rec",
    )
    svc.transport = "openmuse"
    run = svc.start_session(DEVICE_ID)
    if mode == "preconnect":
        await asyncio.sleep(0.02)
        stopped = await svc.stop_session(run.id)
        assert stopped.ended_at is not None
        assert stopped.status == "cancelled"
        await svc.close()
        return

    await _wait_packets(svc, run.id)
    cap = await svc.start_capture(run.id)
    adapter.proceed.set()
    done = await svc.wait_session(run.id)
    assert done.status == "failed"
    assert done.ended_at is not None
    assert adapter.stops >= 1
    assert svc.captures.get(cap.id).status != "recording"
    await svc.close()


def test_f09_pending_raw_debug_reader_does_not_abort_cleanup_on_timeout_or_stop(
    tmp_path: Path,
) -> None:
    # TODO N18 (synthetic): cancellation-safe cleanup with pending raw reader.
    async def exercise() -> None:
        for mode in ("timeout", "preconnect", "error", "eof"):
            await _exercise_f09_terminal_cleanup(tmp_path, mode)

    asyncio.run(exercise())


def test_f17_service_rejects_five_channel_primary_eeg_before_capture(
    tmp_path: Path,
) -> None:
    five_ch_eeg = json.dumps(
        {
            "type": "eeg",
            "timestamp_us": 1000,
            "timestamp_source": "sample-relative",
            "channels": ["TP9", "AF7", "AF8", "TP10", "AUX_1"],
            "values": [1.0, 2.0, 3.0, 4.0, 5.0],
        }
    )

    class FiveChAdapter(ScriptedAdapter):
        def __init__(self) -> None:
            super().__init__(CONNECTED, five_ch_eeg)

    async def exercise() -> None:
        svc = AcquisitionService(
            RunStore(tmp_path / "f17.sqlite"),
            FiveChAdapter,
            recording_root=tmp_path / "f17_rec",
        )
        obs = _RecordingObserver()
        svc.register_telemetry_observer("obs", obs)
        run = svc.start_session(DEVICE_ID)
        done = await svc.wait_session(run.id)
        assert done.status == "failed"
        assert all(ev.type != "eeg" for _, _, ev in obs.events)
        await svc.close()

    asyncio.run(exercise())
