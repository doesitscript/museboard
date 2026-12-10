"""Synthetic TODO N18 tests for F04 raw-debug lifecycle, ACK races, & safeguards."""

from __future__ import annotations

import asyncio
import json
import os
from datetime import UTC, datetime
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from backend.acquisition.api import create_app
from backend.acquisition.protocol import EventDecoder, RawDebugEvent
from backend.acquisition.service import AcquisitionService
from backend.acquisition.store import Run, RunStore
from backend.capture.models import CaptureError
from backend.capture.storage_guard import validate_private_storage_root
from backend.capture.writer import TelemetryStreamWriter, TelemetryWriterConfig
from backend.tests.acquisition.session_fixtures import (
    CONNECTED,
    DEVICE_ID,
    DISCONNECTED,
    EEG,
    SDK,
    ScriptedAdapter,
)


async def _wait_for_raw_count(
    svc: AcquisitionService, capture_id: str, expected: int
) -> None:
    for _ in range(200):
        cap = svc.captures.get(capture_id)
        if cap.telemetry_stream_counts.get("debug_raw_ble", 0) >= expected:
            return
        await asyncio.sleep(0.005)


async def _wait_for_packets(svc: AcquisitionService, run_id: str) -> None:
    for _ in range(200):
        sess = svc._session(run_id)
        if sess is not None and sess.packets >= 1:
            return
        if sess is not None and sess.run.ended_at is not None:
            raise AssertionError(f"Session ended prematurely: {sess.run.message}")
        await asyncio.sleep(0.01)
    raise AssertionError("Timed out waiting for synthetic EEG packets")


def _wait_http_packet(client: TestClient, run_id: str) -> None:
    import time  # noqa: PLC0415

    for _ in range(200):
        data = client.get(f"/api/runs/{run_id}").json()
        if data["packet_count"] >= 1:
            return
        if data["status"] != "running":
            raise AssertionError(f"Session failed early: {data.get('message')}")
        time.sleep(0.01)
    raise AssertionError("Timed out waiting for HTTP run packet_count")


class _ControllableAdapter(ScriptedAdapter):
    def __init__(self, *, ack_delay: float = 0.0, disarm_succeeds: bool = True) -> None:
        super().__init__(CONNECTED, EEG)
        self.ack_delay = ack_delay
        self.disarm_succeeds = disarm_succeeds
        self.commands_sent: list[dict[str, object]] = []
        self._extra: asyncio.Queue[str] = asyncio.Queue()
        self._raw_q: asyncio.Queue[RawDebugEvent | None] = asyncio.Queue()

    async def events(self, device_id: str):
        dec = EventDecoder(SDK, "openmuse")
        seq = 0
        for line in (CONNECTED, EEG):
            yield dec.decode(
                f'{{"schema_version":1,"sdk_version":"{SDK}","sequence":{seq},'
                '"transport":"openmuse",' + line.removeprefix("{")
            )
            seq += 1
        while not self.waiting.is_set():
            msg = await self._extra.get()
            if msg == "__STOP__":
                break
            yield dec.decode(
                f'{{"schema_version":1,"sdk_version":"{SDK}","sequence":{seq},'
                '"transport":"openmuse",' + msg.removeprefix("{")
            )
            seq += 1
        await self._raw_q.put(None)
        yield dec.decode(
            f'{{"schema_version":1,"sdk_version":"{SDK}","sequence":{seq},'
            '"transport":"openmuse",' + DISCONNECTED.removeprefix("{")
        )

    async def raw_debug_events(self):
        while True:
            item = await self._raw_q.get()
            if item is None:
                return
            yield item

    async def push_raw(
        self, capture_id: str, generation: int, payload_hex: str
    ) -> None:
        await self._raw_q.put(
            RawDebugEvent(
                schema_version=1,
                sdk_version=SDK,
                sequence=0,
                transport="openmuse",
                type="raw_debug",
                capture_id=capture_id,
                debug_generation=generation,
                characteristic_uuid="273e0013",
                payload_hex=payload_hex,
                payload_len=len(payload_hex) // 2,
                observed_monotonic_sec=5.0,
                host_utc=datetime.now(UTC),
            )
        )

    async def send_command(self, payload: dict[str, object]) -> None:
        self.commands_sent.append(payload)
        cmd = payload["command"]
        if cmd == "set_raw_debug":
            enabled = bool(payload["enabled"])
            if not enabled and not self.disarm_succeeds:
                return
            msg = json.dumps(
                {
                    "type": "debug_control_ack",
                    "request_id": payload["request_id"],
                    "capture_id": payload["capture_id"],
                    "debug_generation": payload["debug_generation"],
                    "enabled": enabled,
                    "applied": True,
                    "reason": None,
                }
            )
            if enabled and self.ack_delay > 0:

                async def _late() -> None:
                    await asyncio.sleep(self.ack_delay)
                    await self._extra.put(msg)

                asyncio.create_task(_late())
            else:
                await self._extra.put(msg)
        elif cmd == "query_control_status":
            await self._extra.put(
                json.dumps(
                    {
                        "type": "control_command_ack",
                        "command": "query_control_status",
                        "request_id": payload["request_id"],
                        "applied": True,
                        "reason": None,
                    }
                )
            )

    async def disconnect(self) -> None:
        self.waiting.set()
        await self._extra.put("__STOP__")


def test_raw_debug_lifecycle_generation_guard_and_query_control_status(
    tmp_path: Path, monkeypatch
):
    monkeypatch.setattr("backend.acquisition.service.RAW_DEBUG_ACK_TIMEOUT_SEC", 0.15)
    adapter = _ControllableAdapter()

    async def exercise() -> None:
        svc = AcquisitionService(
            RunStore(tmp_path / "f04.sqlite"),
            lambda: adapter,
            recording_root=tmp_path / "rec",
            event_timeout=2.0,
        )
        svc.transport = "openmuse"
        run = svc.start_session(DEVICE_ID)
        await _wait_for_packets(svc, run.id)

        cap1 = await svc.start_capture(run.id)
        cap1_file = tmp_path / "rec" / cap1.id / "debug_raw_ble.ndjson"
        assert not cap1_file.exists()

        # Arm -> Capture 1 records valid raw frame matching (cap1.id, gen=1)
        armed = await svc.set_capture_raw_debug(cap1.id, True)
        assert armed.raw_debug_enabled is True
        assert cap1_file.exists()
        assert (cap1_file.stat().st_mode & 0o777) == 0o600
        await adapter.push_raw(cap1.id, 1, "aa11")
        # Stale wrong-generation frame MUST be dropped
        await adapter.push_raw(cap1.id, 999, "bad0")
        await _wait_for_raw_count(svc, cap1.id, 1)

        stopped1 = await svc.stop_capture(cap1.id)
        assert stopped1.status == "stopped"
        lines = cap1_file.read_text(encoding="utf-8").splitlines()
        assert len(lines) == 1
        assert "aa11" in lines[0]

        # Start Capture #2 and confirm stale Capture #1 frame cannot leak into cap #2
        cap2 = await svc.start_capture(run.id)
        await svc.set_capture_raw_debug(cap2.id, True)
        await adapter.push_raw(cap1.id, 1, "leaked")
        await adapter.push_raw(cap2.id, 3, "cc22")
        await _wait_for_raw_count(svc, cap2.id, 1)
        await svc.stop_capture(cap2.id)
        cap2_text = (tmp_path / "rec" / cap2.id / "debug_raw_ble.ndjson").read_text(
            encoding="utf-8"
        )
        assert "leaked" not in cap2_text
        assert "cc22" in cap2_text

        # query_control_status succeeds then rate-limits within 5 s
        ack = await svc.query_control_status(run.id)
        assert ack.applied is True
        from backend.acquisition.service import ControlRateLimitError  # noqa: PLC0415

        with pytest.raises(ControlRateLimitError):
            await svc.query_control_status(run.id)

        await svc.stop_session(run.id)

    asyncio.run(exercise())


def test_raw_debug_timeout_rollback_and_byte_cap_isolation(tmp_path: Path, monkeypatch):
    monkeypatch.setattr("backend.acquisition.service.RAW_DEBUG_ACK_TIMEOUT_SEC", 0.08)

    # 1) Late ACK timeout + failed corrective disarm -> unconfirmed_worker_state
    bad_adapter = _ControllableAdapter(ack_delay=0.3, disarm_succeeds=False)

    async def timeout_exercise() -> None:
        svc = AcquisitionService(
            RunStore(tmp_path / "to.sqlite"),
            lambda: bad_adapter,
            recording_root=tmp_path / "to_rec",
            event_timeout=2.0,
        )
        run = svc.start_session(DEVICE_ID)
        await _wait_for_packets(svc, run.id)
        cap = await svc.start_capture(run.id)
        from backend.acquisition.service import ControlTimeoutError  # noqa: PLC0415

        with pytest.raises(ControlTimeoutError):
            await svc.set_capture_raw_debug(cap.id, True)
        assert not (tmp_path / "to_rec" / cap.id / "debug_raw_ble.ndjson").exists()
        assert svc._latest is not None
        assert svc._latest.raw_debug_state == "unconfirmed_worker_state"
        with pytest.raises(CaptureError, match="unconfirmed"):
            await svc.set_capture_raw_debug(cap.id, True)
        await svc.stop_session(run.id)

    asyncio.run(timeout_exercise())

    # 2) Byte cap in TelemetryStreamWriter closes ONLY debug_raw_ble.ndjson
    folder = tmp_path / "rec_cap" / "c1"
    folder.mkdir(parents=True)
    cap_triggered: list[tuple[str, int, str]] = []
    writer = TelemetryStreamWriter(
        folder,
        tmp_path / "rec_cap",
        tmp_path / "proj",
        0.0,
        TelemetryWriterConfig(
            max_debug_bytes=300,
            on_debug_cap_stop=lambda cid, gen, comp: cap_triggered.append(
                (cid, gen, comp)
            ),
        ),
    )
    writer.prepare_debug_sink("c1", 1)
    evt = RawDebugEvent(
        schema_version=1,
        sdk_version=SDK,
        sequence=0,
        transport="openmuse",
        type="raw_debug",
        capture_id="c1",
        debug_generation=1,
        characteristic_uuid="273e0013",
        payload_hex="ab" * 200,
        payload_len=200,
        observed_monotonic_sec=1.0,
        host_utc=datetime.now(UTC),
    )
    writer.offer_raw_debug(evt, observed_monotonic_sec=1.0)
    writer.offer_raw_debug(evt, observed_monotonic_sec=1.1)
    writer.finish()
    writer.thread.join(timeout=2)
    assert cap_triggered == [("c1", 1, "stopped_byte_limit_reached")]
    assert writer.error is None


def test_private_root_safeguards_reject_tracked_symlink_and_sdk_root(
    tmp_path: Path, monkeypatch
):
    proj = tmp_path / "repo"
    (proj / "docs").mkdir(parents=True)
    (proj / "backend").mkdir()
    (proj / "unignored_custom").mkdir()
    (proj / "recordings").mkdir()
    link = tmp_path / "symlink_root"
    os.symlink(proj / "recordings", link)
    sdk_dir = tmp_path / "sdk_share"
    sdk_dir.mkdir()
    monkeypatch.setenv("MUSEBOARD_SDK_ROOT", str(sdk_dir))

    for unsafe in (
        proj / "docs" / "oops",
        proj / "backend",
        proj / "unignored_custom",
        proj,
        link,
        sdk_dir / "nested",
    ):
        with pytest.raises(CaptureError):
            validate_private_storage_root(unsafe, proj)

    assert (
        validate_private_storage_root(proj / "recordings" / "sub", proj)
        == (proj / "recordings" / "sub").resolve()
    )
    assert (
        validate_private_storage_root(tmp_path / "outside", proj)
        == (tmp_path / "outside").resolve()
    )


def test_http_debug_raw_and_query_control_rate_limit(tmp_path: Path):
    adapter = _ControllableAdapter()
    app = create_app(
        database=tmp_path / "http_f04.sqlite", adapter_factory=lambda: adapter
    )
    with TestClient(app) as client:
        client.app.state.acquisition_service.transport = "openmuse"  # type: ignore[attr-defined]
        run = client.post("/api/sessions", json={"device_id": DEVICE_ID}).json()
        _wait_http_packet(client, run["id"])
        cap = client.post("/api/captures", json={"run_id": run["id"]}).json()
        resp_on = client.post(
            f"/api/captures/{cap['id']}/debug-raw", json={"enabled": True}
        )
        assert resp_on.status_code == 200
        assert resp_on.json()["raw_debug_enabled"] is True

        q1 = client.post(f"/api/sessions/{run['id']}/query-control-status")
        assert q1.status_code == 200
        q2 = client.post(f"/api/sessions/{run['id']}/query-control-status")
        assert q2.status_code == 429

        assert client.post(f"/api/captures/{cap['id']}/stop").status_code == 200
        assert client.post(f"/api/sessions/{run['id']}/stop").status_code == 200


def test_f10_ack_tuple_correlation_failed_disarm_and_cancellation(  # noqa: PLR0915
    tmp_path: Path, monkeypatch
):
    # TODO N18 (synthetic): complete debug ACK correlation and state checks.
    monkeypatch.setattr("backend.acquisition.service.RAW_DEBUG_ACK_TIMEOUT_SEC", 0.08)

    class _BadAckAdapter(_ControllableAdapter):
        def __init__(self, *, wrong_ack: bool = False, slow_arm: float = 0.0) -> None:
            super().__init__()
            self.wrong_ack = wrong_ack
            self.slow_arm = slow_arm

        async def send_command(self, payload: dict[str, object]) -> None:
            self.commands_sent.append(payload)
            cmd = payload["command"]
            if cmd != "set_raw_debug":
                await super().send_command(payload)
                return
            enabled = bool(payload["enabled"])
            if not enabled:
                return  # simulate missing disarm ACK
            if self.wrong_ack:
                msg = json.dumps(
                    {
                        "type": "debug_control_ack",
                        "request_id": payload["request_id"],
                        "capture_id": "other-capture",
                        "debug_generation": 999,
                        "enabled": True,
                        "applied": True,
                        "reason": None,
                    }
                )
                await self._extra.put(msg)
                return
            if self.slow_arm > 0:
                await asyncio.sleep(self.slow_arm)
            await self._extra.put(
                json.dumps(
                    {
                        "type": "debug_control_ack",
                        "request_id": payload["request_id"],
                        "capture_id": payload["capture_id"],
                        "debug_generation": payload["debug_generation"],
                        "enabled": True,
                        "applied": True,
                        "reason": None,
                    }
                )
            )

    async def exercise() -> None:
        from backend.acquisition.service import ControlTimeoutError  # noqa: PLC0415

        # 1) Wrong capture/generation ACK with matching request_id must be ignored
        bad_ack = _BadAckAdapter(wrong_ack=True)
        svc = AcquisitionService(
            RunStore(tmp_path / "f10a.sqlite"),
            lambda: bad_ack,
            recording_root=tmp_path / "rec_a",
            event_timeout=2.0,
        )
        svc.transport = "openmuse"
        run = svc.start_session(DEVICE_ID)
        await _wait_for_packets(svc, run.id)
        cap = await svc.start_capture(run.id)
        with pytest.raises(ControlTimeoutError):
            await svc.set_capture_raw_debug(cap.id, True)
        sess = svc._session(run.id)
        assert sess is not None
        assert sess.stale_acks_ignored >= 1
        assert sess.raw_debug_state == "unconfirmed_worker_state"
        assert sess.raw_debug_enabled is False
        await svc.stop_session(run.id)
        await svc.close()

        # 2) Failed stop-disarm exposes unconfirmed_worker_state & blocks queued arm
        no_disarm = _ControllableAdapter(disarm_succeeds=False)
        svc2 = AcquisitionService(
            RunStore(tmp_path / "f10b.sqlite"),
            lambda: no_disarm,
            recording_root=tmp_path / "rec_b",
            event_timeout=2.0,
        )
        svc2.transport = "openmuse"
        run2 = svc2.start_session(DEVICE_ID)
        await _wait_for_packets(svc2, run2.id)
        cap1 = await svc2.start_capture(run2.id)
        await svc2.set_capture_raw_debug(cap1.id, True)
        await svc2.stop_capture(cap1.id)
        sess2 = svc2._session(run2.id)
        assert sess2 is not None
        assert sess2.raw_debug_state == "unconfirmed_worker_state"
        assert sess2.raw_debug_enabled is False

        cap2 = await svc2.start_capture(run2.id)
        with pytest.raises(CaptureError, match="unconfirmed"):
            await svc2.set_capture_raw_debug(cap2.id, True)
        await svc2.stop_capture(cap2.id)

        # 3) Cancelling in-flight arm unbinds/unlinks empty sink & reconciles
        slow_adp = _BadAckAdapter(slow_arm=0.5)
        svc3 = AcquisitionService(
            RunStore(tmp_path / "f10c.sqlite"),
            lambda: slow_adp,
            recording_root=tmp_path / "rec_c",
            event_timeout=2.0,
        )
        svc3.transport = "openmuse"
        run3 = svc3.start_session(DEVICE_ID)
        await _wait_for_packets(svc3, run3.id)
        cap3 = await svc3.start_capture(run3.id)
        arm_task = asyncio.create_task(svc3.set_capture_raw_debug(cap3.id, True))
        await asyncio.sleep(0.02)
        arm_task.cancel()
        with pytest.raises(asyncio.CancelledError):
            await arm_task
        assert not (tmp_path / "rec_c" / cap3.id / "debug_raw_ble.ndjson").exists()
        await svc2.stop_session(run2.id)
        await svc2.close()
        await svc3.stop_session(run3.id)
        await svc3.close()

    asyncio.run(exercise())


def test_f16_git_ignore_negation_tracked_descendants_and_external_symlinks(
    tmp_path: Path,
):
    import shutil  # noqa: PLC0415
    import subprocess  # noqa: PLC0415

    git_bin = shutil.which("git") or "git"
    repo = tmp_path / "gitrepo"
    repo.mkdir()
    subprocess.run([git_bin, "init", "-q"], cwd=repo, check=True)  # noqa: S603
    (repo / ".gitignore").write_text("recordings/*\n!recordings/published/\n")
    (repo / "recordings" / "private").mkdir(parents=True)
    (repo / "recordings" / "published").mkdir(parents=True)
    (repo / "recordings" / "tracked").mkdir(parents=True)
    tracked_file = repo / "recordings" / "tracked" / "keep.txt"
    tracked_file.write_text("tracked\n", encoding="utf-8")
    subprocess.run(  # noqa: S603
        [git_bin, "add", "-f", "recordings/tracked/keep.txt"], cwd=repo, check=True
    )

    assert (
        validate_private_storage_root(repo / "recordings" / "private", repo)
        == (repo / "recordings" / "private").resolve()
    )
    with pytest.raises(CaptureError):
        validate_private_storage_root(repo / "recordings" / "published", repo)
    with pytest.raises(CaptureError):
        validate_private_storage_root(repo / "recordings" / "tracked", repo)

    # External user symlink ancestor: ext/link/sub must be rejected
    ext_real = tmp_path / "ext_real"
    ext_real.mkdir()
    ext_link = tmp_path / "ext_link"
    os.symlink(ext_real, ext_link)
    with pytest.raises(CaptureError):
        validate_private_storage_root(ext_link / "sub", repo)

    # Runtime entry points enforce storage guard for negated/tracked/symlinked roots
    from backend.capture.manager import CaptureManager  # noqa: PLC0415

    run_pub = Run(
        id="run-f16-pub",
        case_id="macos-8.0.5",
        sdk_version=SDK,
        transport="openmuse",
        transport_version=SDK,
        started_at=datetime.now(UTC),
        status="running",
        source_hash="test",
    )
    run_sym = run_pub.model_copy(update={"id": "run-f16-sym"})
    unsafe_pub_mgr = CaptureManager(
        tmp_path / "f16_pub.sqlite",
        repo / "recordings" / "published",
        project_root=repo,
    )
    with pytest.raises(CaptureError):
        unsafe_pub_mgr.start(run_pub)

    unsafe_link_mgr = CaptureManager(
        tmp_path / "f16_sym.sqlite",
        ext_link / "sub",
        project_root=repo,
    )
    with pytest.raises(CaptureError):
        unsafe_link_mgr.start(run_sym)


def test_f16_validates_every_actual_private_destination_before_creation(
    tmp_path: Path,
):
    # TODO N18 (synthetic): Cycle 006 F16 per-file Git ignore/negation enforcement.
    import shutil  # noqa: PLC0415
    import subprocess  # noqa: PLC0415

    from backend.acquisition.protocol import EegEvent  # noqa: PLC0415
    from backend.analysis.telemetry_review import (  # noqa: PLC0415
        TelemetryReviewRequest,
        generate_telemetry_review,
    )
    from backend.capture.manager import CaptureManager  # noqa: PLC0415

    git_bin = shutil.which("git") or "git"

    # 1) Repo ignoring ONLY recordings/**/*.ndjson -> manifest.json is unignored!
    repo1 = tmp_path / "repo_ndjson_only"
    repo1.mkdir()
    subprocess.run([git_bin, "init", "-q"], cwd=repo1, check=True)  # noqa: S603
    (repo1 / ".gitignore").write_text("recordings/**/*.ndjson\n", encoding="utf-8")
    rec1 = repo1 / "recordings"
    rec1.mkdir()
    mgr1 = CaptureManager(tmp_path / "f16_1.sqlite", rec1, project_root=repo1)
    run1 = Run(
        id="run-f16-ndjson",
        case_id="macos-8.0.5",
        sdk_version=SDK,
        transport="openmuse",
        transport_version=SDK,
        started_at=datetime.now(UTC),
        status="running",
        source_hash="test",
    )
    with pytest.raises(CaptureError):
        mgr1.start(run1)
    assert list(rec1.rglob("*")) == []

    # 2) Negated analysis JSON output inside ignored recordings tree -> refuse report
    repo2 = tmp_path / "repo_neg_analysis"
    repo2.mkdir()
    subprocess.run([git_bin, "init", "-q"], cwd=repo2, check=True)  # noqa: S603
    (repo2 / ".gitignore").write_text(
        "recordings/**\n!recordings/*/\n!recordings/*/analysis/\n"
        "!recordings/*/analysis/*.json\n",
        encoding="utf-8",
    )
    rec2 = repo2 / "recordings"
    rec2.mkdir()
    mgr2 = CaptureManager(
        tmp_path / "f16_2.sqlite",
        rec2,
        queue_limit=1024,
        project_root=repo2,
    )
    run2 = run1.model_copy(update={"id": "run-f16-analysis"})
    cap2 = mgr2.start(run2)
    orig2 = mgr2.active_origin(cap2.id) or 0.0
    for i in range(600):
        mgr2.offer(
            run2.id,
            EegEvent(
                schema_version=1,
                sdk_version=SDK,
                sequence=i,
                transport="openmuse",
                type="eeg",
                timestamp_us=i * 3906,
                timestamp_source="sample-relative",
                observed_monotonic_sec=orig2 + i / 256.0,
                channels=["TP9", "AF7", "AF8", "TP10"],
                values=[float((i % 7) - 3)] * 4,
            ),
            observed_monotonic_sec=orig2 + i / 256.0,
        )
    mgr2.stop(cap2.id)
    with pytest.raises(CaptureError):
        generate_telemetry_review(
            mgr2, cap2.id, TelemetryReviewRequest(baseline_mode="causal_rolling")
        )
    analysis_dir = rec2 / cap2.id / "analysis"
    if analysis_dir.exists():
        assert list(analysis_dir.iterdir()) == []
