# ruff: noqa: E501, PLR0913, PLR0917, PLR0915, S105, B023, PT018
"""Synthetic TODO N18 smoke tests; full §6 measurements are in benchmark.py."""

from __future__ import annotations

import asyncio
import hashlib
import json
import time
from pathlib import Path

from backend.acquisition.protocol import ConnectionEvent
from backend.acquisition.runtime import OPENMUSE_VERSION
from backend.acquisition.service import AcquisitionService
from backend.acquisition.store import RunStore
from backend.telemetry_admin import TelemetryAdminHub
from backend.tests.telemetry_admin._fixtures import (
    make_aux_eeg,
    make_battery,
    make_control,
    make_derived_snapshot,
    make_discontinuity,
    make_drl_ref,
    make_eeg,
    make_imu,
    make_optics,
    make_raw_debug,
    make_session_state,
)


def _build_loaded_hub() -> tuple[TelemetryAdminHub, list]:
    hub = TelemetryAdminHub(allow_raw_debug=True)
    hub.on_session_state(
        make_session_state(
            "run-bench",
            capture_id="cap-bench",
            raw_debug_enabled=True,
            raw_debug_generation=1,
            raw_debug_state="armed_recording",
        )
    )
    # 8 subscribers: 6 polling, 1 stalled, 1 paused
    readers = [
        hub.subscribe(
            f"r-{i}",
            ("eeg", "aux_eeg", "optics", "imu", "drl_ref", "discontinuity"),
            start_from="earliest",
        )
        for i in range(6)
    ]
    hub.subscribe("stalled", ("discontinuity", "eeg"), start_from="earliest")
    paused = hub.subscribe("paused", ("eeg",), pause_exempt=True)
    hub.set_paused(paused.handle_id, True)
    readers.append(paused)
    return hub, readers


def _saturate(
    hub: TelemetryAdminHub, readers: list, latencies_ns: list[int] | None
) -> None:
    """Deterministic scaled Profile B burst; optionally timing each hot-path callback."""
    seq = 1
    for cycle in range(30):
        for _ in range(8):
            ev = make_eeg(seq, obs=10.0 + seq * 0.001)
            t0 = time.perf_counter_ns()
            hub.on_telemetry_event("run-bench", 10.0, ev)
            if latencies_ns is not None:
                latencies_ns.append(time.perf_counter_ns() - t0)
            seq += 1
        for _ in range(250):
            disc = make_discontinuity(seq, obs=10.0 + seq * 0.0001)
            t0 = time.perf_counter_ns()
            hub.on_telemetry_event("run-bench", 10.0, disc)
            if latencies_ns is not None:
                latencies_ns.append(time.perf_counter_ns() - t0)
            seq += 1
        for factory in (make_aux_eeg, make_optics, make_imu, make_drl_ref):
            hub.on_telemetry_event("run-bench", 10.0, factory(seq))
            seq += 1
        hub.on_telemetry_event(
            "run-bench", 10.0, make_raw_debug(seq, capture_id="cap-bench")
        )
        seq += 1
        hub.on_telemetry_event("run-bench", 10.0, make_battery(seq))
        seq += 1
        hub.on_telemetry_event("run-bench", 10.0, make_control(seq))
        seq += 1
        hub.on_derived_snapshot(
            "run-bench", make_derived_snapshot("run-bench", window_index=cycle)
        )
        for r in readers[:6]:
            hub.poll(r.handle_id, max_records=128)
        hub.sweep_leases()


def test_bounded_multistream_burst_smoke() -> None:
    """TODO N18 burst regression only; paced acceptance measurements live in benchmark.py."""

    async def exercise() -> None:
        hub, readers = _build_loaded_hub()
        _saturate(hub, readers, None)
        snap = hub.snapshot()
        assert snap.counters.ring_families["discontinuity"].accepted == 7500
        assert snap.counters.ring_families["eeg"].accepted == 240
        assert snap.total_ring_charged_bytes <= 14_155_776
        hub.close()

    asyncio.run(exercise())


class _BenchmarkOpenMuseAdapter:
    """Synthetic adapter: connect, wait for the test to start a capture, then stream."""

    transport = "openmuse"

    def __init__(self, eeg_count: int = 256) -> None:
        self.eeg_count = eeg_count
        self.gate = asyncio.Event()

    async def prepare(self) -> None:
        return None

    async def scan(self):
        return []

    async def events(self, device_id: str):
        yield ConnectionEvent(
            schema_version=1,
            sdk_version=OPENMUSE_VERSION,
            sequence=0,
            transport="openmuse",
            type="connection",
            state="connected",
            device_id=device_id,
        )
        await self.gate.wait()
        seq = 1
        for i in range(self.eeg_count):
            ev = make_eeg(seq, obs=10.0 + i * 0.004).model_copy(
                update={"sdk_version": OPENMUSE_VERSION}
            )
            yield ev
            seq += 1
            disc = make_discontinuity(seq, obs=10.0 + i * 0.004).model_copy(
                update={"sdk_version": OPENMUSE_VERSION}
            )
            yield disc
            seq += 1
        yield ConnectionEvent(
            schema_version=1,
            sdk_version=OPENMUSE_VERSION,
            sequence=seq,
            transport="openmuse",
            type="connection",
            state="disconnected",
            device_id=device_id,
        )

    async def disconnect(self) -> None:
        return None

    async def stop(self) -> None:
        return None


def _value_digest(samples_path: Path) -> tuple[int, str]:
    """Digest only EEG values/timestamps (host wall-clock fields are not comparable)."""
    digest = hashlib.sha256()
    count = 0
    for line in samples_path.read_text().splitlines():
        row = json.loads(line)
        event = row["event"]
        digest.update(json.dumps([event["timestamp_us"], event["values"]]).encode())
        count += 1
    return count, digest.hexdigest()


def test_service_disabled_vs_enabled_capture_parity_in_isolated_roots(
    tmp_path: Path,
) -> None:
    async def run_trial(
        *, enable_hub: bool, trial_dir: Path
    ) -> tuple[int, str, list[str], float]:
        trial_dir.mkdir(parents=True)
        adapter = _BenchmarkOpenMuseAdapter(eeg_count=256)
        service = AcquisitionService(
            RunStore(trial_dir / "sessions.sqlite"),
            lambda: adapter,
            event_timeout=5.0,
            recording_root=trial_dir / "recordings",
        )
        hub: TelemetryAdminHub | None = None
        if enable_hub:
            hub = TelemetryAdminHub()
            service.register_telemetry_observer(
                "telemetry_admin_hub", hub, include_raw_debug=False
            )
        run = service.start_session("synthetic-dev")
        for _ in range(200):
            latest = service._latest
            if latest is not None and latest.connected:
                break
            await asyncio.sleep(0.01)
        capture = await service.start_capture(run.id)
        t0 = time.perf_counter()
        adapter.gate.set()
        finished = await service.wait_session(run.id)
        elapsed_ms = (time.perf_counter() - t0) * 1000.0
        assert finished.status == "passed"
        folder = trial_dir / "recordings" / capture.id
        count, digest = _value_digest(folder / "samples.ndjson")
        files = sorted(p.name for p in folder.iterdir())
        if hub is not None:
            assert hub.snapshot().counters.ring_families["eeg"].accepted == 256
            hub.close()
        return count, digest, files, elapsed_ms / 512.0

    async def exercise() -> None:
        base_n, base_sha, base_files, base_ms = await run_trial(
            enable_hub=False, trial_dir=tmp_path / "base"
        )
        hub_n, hub_sha, hub_files, hub_ms = await run_trial(
            enable_hub=True, trial_dir=tmp_path / "hub"
        )
        added_ms = max(0.0, hub_ms - base_ms)
        print(
            json.dumps(
                {
                    "base_samples": base_n,
                    "hub_samples": hub_n,
                    "value_digest_match": base_sha == hub_sha,
                    "same_capture_files": base_files == hub_files,
                    "base_mean_ms_per_event": round(base_ms, 4),
                    "hub_mean_ms_per_event": round(hub_ms, 4),
                    "added_mean_ms_per_event": round(added_ms, 4),
                }
            )
        )
        assert base_n == hub_n == 256
        assert base_sha == hub_sha
        assert base_files == hub_files
        # Mean wall delta is diagnostic only; benchmark.py measures the p99 gate.

    asyncio.run(exercise())
