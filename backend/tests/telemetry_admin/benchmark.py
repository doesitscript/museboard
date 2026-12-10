# ruff: noqa: PLR0913, PLR0915, PLR0917, S101, PLR2004
"""TODO N18: paced §6 software benchmark; never opens a hardware adapter.

Run separately from unit tests: uv run python -m backend.tests.telemetry_admin.benchmark
--output /tmp/.../measurements.json. Each trial gets its own subprocess for RSS
comparison. Full measurements use 5 s warmup + 30 s measurement, three trials;
short --seconds runs are explicitly smoke evidence, never acceptance evidence.
"""

from __future__ import annotations

import argparse
import asyncio
import gc
import hashlib
import json
import os
import platform
import resource
import subprocess
import sys
import time
import tracemalloc
from collections import Counter
from collections.abc import AsyncGenerator
from pathlib import Path
from tempfile import TemporaryDirectory

from backend.acquisition.protocol import (
    ConnectionEvent,
    DebugControlAckEvent,
    NativeEvent,
    RawDebugEvent,
)
from backend.acquisition.runtime import OPENMUSE_VERSION
from backend.acquisition.service import AcquisitionService, _Session
from backend.acquisition.store import RunStore
from backend.telemetry_admin import TelemetryAdminHub
from backend.telemetry_admin.contracts import CANONICAL_RING_TOPICS, RING_CAPACITIES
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

WARMUP_SEC = 5
MEASURE_SEC = 30
TRIALS = 3
MIB = 1024 * 1024
FACTORIES = {
    "eeg": make_eeg,
    "aux_eeg": make_aux_eeg,
    "optics": make_optics,
    "imu": make_imu,
    "drl_ref": make_drl_ref,
    "battery": make_battery,
    "control": make_control,
    "discontinuity": make_discontinuity,
}
RATES = dict(
    eeg=256,
    aux_eeg=256,
    optics=64,
    imu=52,
    drl_ref=32,
    battery=0.2,
    control=1,
    discontinuity=128,
)


def distribution(values: list[int]) -> dict[str, float]:
    ordered = sorted(values)
    if not ordered:
        return {}
    result = {
        f"p{label}_us": ordered[round((len(ordered) - 1) * q)] / 1000
        for label, q in (("50", 0.5), ("95", 0.95), ("99", 0.99), ("99.9", 0.999))
    }
    return {
        "min_us": ordered[0] / 1000,
        **result,
        "max_us": ordered[-1] / 1000,
        "count": len(ordered),
    }


def rss_bytes() -> int:
    value = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
    return int(value if sys.platform == "darwin" else value * 1024)


def setup_hub(readers: int) -> tuple[TelemetryAdminHub, list[str]]:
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
    handles = [
        hub.subscribe(
            f"reader-{i}", CANONICAL_RING_TOPICS, include_raw_debug=True
        ).handle_id
        for i in range(readers)
    ]
    if readers == 8:
        hub.set_paused(handles[-1], True)
    hub.start_maintenance_loop()
    return hub, handles[:6]


def schedule(profile: str, raw: bool) -> list[tuple[float, str]]:
    rates = dict(RATES)
    if profile == "B":
        rates["discontinuity"] += 10_000
    if raw:
        rates["raw_debug"] = 256 if profile == "A" else 1024
    # Five-second period represents 0.2 Hz battery without rounding it away.
    result = [
        (i / rate, name) for name, rate in rates.items() for i in range(int(rate * 5))
    ]
    return sorted(result)


def event_for(name: str, seq: int, obs: float) -> NativeEvent:
    if name == "raw_debug":
        return make_raw_debug(
            seq, obs=obs, capture_id="cap-bench", payload_hex="ab" * 1024
        )
    event = FACTORIES[name](seq, obs=obs)
    if name == "optics" and seq % 2:
        event = event.model_copy(update={"source_tag": "0x36"})
    return event.model_copy(update={"sdk_version": OPENMUSE_VERSION})


async def direct(  # noqa: C901, PLR0912 -- Explicit paced workload and measurement phases.
    profile: str, readers: int, seconds: int, memory: bool, enabled: bool = True
) -> dict:
    if memory:
        tracemalloc.start()
    before_heap = tracemalloc.get_traced_memory()[0] if memory else 0
    hub, handles = setup_hub(readers) if enabled else (None, [])
    if memory and hub is not None:
        # Prefill before the paced warmup: the measured tail is post-saturation
        # even when tracing allocation overhead prevents the source reaching its rate.
        for topic in CANONICAL_RING_TOPICS:
            for seq in range(RING_CAPACITIES[topic][0]):
                obs = time.monotonic()
                hub.on_telemetry_event("run-bench", obs, event_for(topic, seq, obs))
    latencies: list[int] = []
    counts: Counter[str] = Counter()
    entries = schedule(profile, True)
    start = time.monotonic()
    index = seq = 0
    next_poll = next_derived = next_heap = 0.0
    heap_samples: list[tuple[float, int]] = []
    lateness: list[int] = []
    while True:
        target = (index // len(entries)) * 5 + entries[index % len(entries)][0]
        if (
            target >= WARMUP_SEC + seconds
            or time.monotonic() - start >= WARMUP_SEC + seconds
        ):
            break
        await asyncio.sleep(max(0, start + target - time.monotonic()))
        # All due events are processed in one batch; no timer task per event.
        now = time.monotonic()
        batch_count = 0
        while (
            target <= now - start
            and target < WARMUP_SEC + seconds
            and time.monotonic() - start < WARMUP_SEC + seconds
            and (not memory or batch_count < 64)
        ):
            name = entries[index % len(entries)][1]
            batch_count += 1
            seq += 1
            event = event_for(name, seq, start + target)
            t0 = time.perf_counter_ns()
            if hub is not None:
                hub.on_telemetry_event("run-bench", start + target, event)
            duration = time.perf_counter_ns() - t0
            if target >= WARMUP_SEC:
                counts[name] += 1
                if not memory:
                    latencies.append(duration)
            index += 1
            target = (index // len(entries)) * 5 + entries[index % len(entries)][0]
        elapsed = time.monotonic() - start
        if elapsed >= next_derived:
            for scope, cap in (
                ("live_session", None),
                ("capture_aligned", "cap-bench"),
            ):
                snap = make_derived_snapshot(
                    "run-bench",
                    scope=scope,
                    capture_id=cap,
                    last_eeg_obs=time.monotonic(),
                )
                t0 = time.perf_counter_ns()
                if hub is not None:
                    hub.on_derived_snapshot("run-bench", snap)
                if elapsed >= WARMUP_SEC and not memory:
                    latencies.append(time.perf_counter_ns() - t0)
            next_derived += 0.25
        if elapsed >= next_poll and hub is not None:
            for handle in handles:
                result = hub.poll(handle)
                assert len(result.records) <= 128
                assert sum(r.charged_bytes for r in result.records) <= 262144
            next_poll += 0.05
        if elapsed >= next_heap:
            if hub is not None:
                state = make_session_state(
                    "run-bench",
                    capture_id="cap-bench",
                    raw_debug_enabled=True,
                    raw_debug_generation=1,
                    raw_debug_state="armed_recording",
                )
                t0 = time.perf_counter_ns()
                hub.on_session_state(state)
                if elapsed >= WARMUP_SEC and not memory:
                    latencies.append(time.perf_counter_ns() - t0)
            if memory:
                heap_samples.append((elapsed, tracemalloc.get_traced_memory()[0]))
            lateness.append(round(max(0, elapsed - next_heap) * 1e9))
            next_heap += 1
    measurement_end_sec = time.monotonic() - start
    heap_current, heap_peak = tracemalloc.get_traced_memory() if memory else (0, 0)
    # Equivalent post-clear state after each churn iteration; IDs are bounded at 64.
    churn: list[int] = []
    if memory and hub is not None:
        for handle in list(hub._subscribers):
            hub.unsubscribe(handle)
        for prime in range(64):
            hub.on_session_state(make_session_state(f"prime-{prime}"))
        for cycle in range(10):
            handle = hub.subscribe("churn", ("eeg",)).handle_id
            hub.on_session_state(make_session_state(f"churn-{cycle}"))
            hub.on_telemetry_event(f"churn-{cycle}", 1.0, make_eeg(1))
            hub.unsubscribe(handle)
            gc.collect()
            # Exclude the benchmark's own growing results list from the churn test.
            owned = tracemalloc.take_snapshot().filter_traces(
                [tracemalloc.Filter(True, "*/backend/telemetry_admin/*")]
            )
            churn.append(sum(stat.size for stat in owned.statistics("filename")))
    t0 = time.perf_counter_ns()
    if hub is not None:
        hub.close()
    close_seconds = (time.perf_counter_ns() - t0) / 1e9
    if memory:
        tracemalloc.stop()
    # Start at/before the final 10-second boundary and use the actual end heap,
    # rather than losing the last second between periodic samples.
    tail_start = next(
        (
            (sec, heap)
            for sec, heap in reversed(heap_samples)
            if sec <= WARMUP_SEC + seconds - 10
        ),
        None,
    )
    return dict(
        kind="memory" if memory else "direct",
        profile=profile,
        subscribers=readers,
        enabled=enabled,
        elapsed_sec=time.monotonic() - start,
        warmup_sec=WARMUP_SEC,
        measure_sec=seconds,
        counts=dict(counts),
        target_counts={
            k: int(v * seconds)
            for k, v in dict(
                RATES,
                discontinuity=10128 if profile == "B" else 128,
                raw_debug=1024 if profile == "B" else 256,
            ).items()
        },
        latency=distribution(latencies),
        scheduling_lateness=distribution(lateness),
        retained_heap_bytes=heap_current - before_heap,
        peak_heap_bytes=heap_peak,
        tail_growth_bytes=heap_current - tail_start[1]
        if tail_start is not None
        else None,
        heap_samples_sec_bytes=heap_samples,
        heap_tail_start_sec=tail_start[0] if tail_start is not None else None,
        heap_tail_end_sec=measurement_end_sec,
        rings_prefilled_before_warmup=memory and enabled,
        churn_heap_bytes=churn,
        close_sec=close_seconds,
        rss_bytes=rss_bytes(),
    )


class PacedAdapter:
    """Explicit synthetic producer with no worker/BLE or personal storage access."""

    transport = "openmuse"

    def __init__(self, profile: str, seconds: int) -> None:
        self.profile, self.seconds = profile, seconds
        self.ready = asyncio.Event()
        self.acks: asyncio.Queue[DebugControlAckEvent | None] = asyncio.Queue()
        self.raw_capture_id = ""
        self.raw_generation = 0
        self.elapsed_sec = 0.0
        self.max_lag_sec = 0.0

    async def prepare(self) -> None:
        pass

    async def scan(self) -> list:
        return []

    async def stop(self) -> None:
        pass

    async def disconnect(self) -> None:
        pass

    async def events(self, device_id: str) -> AsyncGenerator[NativeEvent, None]:
        yield ConnectionEvent(
            schema_version=1,
            sdk_version=OPENMUSE_VERSION,
            sequence=0,
            transport="openmuse",
            type="connection",
            state="connected",
            device_id=device_id,
        )
        while True:
            ack = await self.acks.get()
            if ack is None:
                break
            yield ack
        await self.ready.wait()
        start = time.monotonic()
        self.started = start
        self.max_lag_sec = 0.0
        entries = schedule(self.profile, False)
        index, seq = 0, 1
        while True:
            target = (index // len(entries)) * 5 + entries[index % len(entries)][0]
            if (
                target >= WARMUP_SEC + self.seconds
                or time.monotonic() - start >= WARMUP_SEC + self.seconds
            ):
                break
            delay = start + target - time.monotonic()
            if delay > 0:
                await asyncio.sleep(delay)
            self.max_lag_sec = max(self.max_lag_sec, time.monotonic() - start - target)
            name = entries[index % len(entries)][1]
            seq += 1
            ev = event_for(name, seq, start + target)
            # Stable sample clock and values independent of scheduling / run UUID.
            if ev.type == "eeg":
                ev = ev.model_copy(
                    update={
                        "timestamp_us": round(target * 1e6),
                        "values": [1.0, 2.0, 3.0, 4.0],
                    }
                )
            yield ev
            index += 1
        self.elapsed_sec = time.monotonic() - start
        yield ConnectionEvent(
            schema_version=1,
            sdk_version=OPENMUSE_VERSION,
            sequence=seq + 1,
            transport="openmuse",
            type="connection",
            state="disconnected",
            device_id=device_id,
        )

    async def send_command(self, payload: dict[str, object]) -> None:
        self.raw_capture_id = str(payload["capture_id"])
        self.raw_generation = int(str(payload["debug_generation"]))
        await self.acks.put(
            DebugControlAckEvent(
                schema_version=1,
                sdk_version=OPENMUSE_VERSION,
                sequence=1,
                transport="openmuse",
                type="debug_control_ack",
                request_id=str(payload["request_id"]),
                capture_id=self.raw_capture_id,
                debug_generation=self.raw_generation,
                enabled=bool(payload["enabled"]),
                applied=True,
            )
        )

    async def raw_debug_events(self) -> AsyncGenerator[RawDebugEvent, None]:
        await self.ready.wait()
        rate = 256 if self.profile == "A" else 1024
        start = time.monotonic()
        for i in range(rate * (WARMUP_SEC + self.seconds)):
            delay = start + i / rate - time.monotonic()
            if delay > 0:
                await asyncio.sleep(delay)
            yield make_raw_debug(
                i,
                obs=start + i / rate,
                capture_id=self.raw_capture_id,
                debug_generation=self.raw_generation,
                payload_hex="ab" * 1024,
            ).model_copy(update={"sdk_version": OPENMUSE_VERSION})


class MeasuredService(AcquisitionService):
    """Times real _observe including capture routing and observer dispatch."""

    def __init__(self, folder: Path, adapter: PacedAdapter) -> None:
        super().__init__(
            RunStore(folder / "sessions.sqlite"),
            lambda: adapter,
            recording_root=folder / "recordings",
        )
        self.measure_start = float("inf")
        self.latencies: list[int] = []
        self.timed_main_callbacks = 0
        self.timed_raw_callbacks = 0
        self.analytics_max = {
            k: 0
            for k in (
                "worker_error_count",
                "eeg_drop_count_total",
                "imu_drop_count_total",
                "shutdown_incomplete_count",
            )
        }

    def _observe(self, session: _Session, event: NativeEvent) -> bool:
        t0 = time.perf_counter_ns()
        result = super()._observe(session, event)
        for name in self.analytics_max:
            self.analytics_max[name] = max(
                self.analytics_max[name], getattr(self._live_analytics, name, 0)
            )
        if time.monotonic() >= self.measure_start:
            self.latencies.append(time.perf_counter_ns() - t0)
            self.timed_main_callbacks += 1
        return result

    def _observe_raw_debug(self, session: _Session, event: RawDebugEvent) -> None:
        t0 = time.perf_counter_ns()
        super()._observe_raw_debug(session, event)
        if time.monotonic() >= self.measure_start:
            self.latencies.append(time.perf_counter_ns() - t0)
            self.timed_raw_callbacks += 1


async def service_trial(
    profile: str, enabled: bool, seconds: int, folder: Path
) -> dict:
    adapter = PacedAdapter(profile, seconds)
    service = MeasuredService(folder, adapter)
    hub = TelemetryAdminHub(allow_raw_debug=True) if enabled else None
    handles: list[str] = []
    if hub:
        service.register_telemetry_observer("bench", hub, include_raw_debug=True)
        handles = [
            hub.subscribe(
                f"s-{i}", CANONICAL_RING_TOPICS, include_raw_debug=True
            ).handle_id
            for i in range(8)
        ]
        hub.set_paused(handles[-1], True)
        hub.start_maintenance_loop()
    run = service.start_session("synthetic-bench")
    while service._latest is None or not service._latest.connected:
        await asyncio.sleep(0.01)
    cap = await service.start_capture(run.id)
    await service.set_capture_raw_debug(cap.id, True)
    service.measure_start = time.monotonic() + WARMUP_SEC
    adapter.ready.set()
    adapter.acks.put_nowait(None)
    task = asyncio.create_task(service.wait_session(run.id))
    while not task.done():
        if hub:
            for handle in handles[:6]:
                hub.poll(handle)
        await asyncio.sleep(0.05)
    finished = await task
    saved = service.captures.get(cap.id)
    folder_cap = folder / "recordings" / cap.id
    digest = hashlib.sha256()
    count = 0
    with (folder_cap / "samples.ndjson").open() as source:
        for line in source:
            row = json.loads(line)["event"]
            digest.update(json.dumps([row["timestamp_us"], row["values"]]).encode())
            count += 1
    diagnostics = service.analytics_max
    result = dict(
        kind="service",
        profile=profile,
        enabled=enabled,
        warmup_sec=WARMUP_SEC,
        measure_sec=seconds,
        latency=distribution(service.latencies),
        timed_main_callbacks=service.timed_main_callbacks,
        timed_raw_callbacks=service.timed_raw_callbacks,
        primary_count=count,
        primary_sha256=digest.hexdigest(),
        capture_status=saved.status,
        capture_sample_count=saved.sample_count,
        incomplete=list(saved.streams_incomplete),
        stream_counts=saved.telemetry_stream_counts,
        elapsed_sec=adapter.elapsed_sec,
        max_schedule_lag_sec=adapter.max_lag_sec,
        run_status=finished.status,
        observer_errors=dict(service._observer_error_counts),
        analytics=diagnostics,
        rss_bytes=rss_bytes(),
    )
    if hub:
        t0 = time.perf_counter_ns()
        service.unregister_telemetry_observer("bench")
        hub.close()
        result["close_sec"] = (time.perf_counter_ns() - t0) / 1e9
    await service.close()
    return result


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--seconds", type=int, default=MEASURE_SEC)
    parser.add_argument("--service-only", action="store_true")
    parser.add_argument("--memory-only", action="store_true")
    parser.add_argument("--worker", choices=("direct", "service", "memory"))
    parser.add_argument("--profile", choices=("A", "B"), default="B")
    parser.add_argument("--readers", type=int, default=8)
    parser.add_argument("--enabled", type=int, default=1)
    args = parser.parse_args()
    args.output.parent.mkdir(parents=True, exist_ok=True)
    if args.worker:
        os.environ["MUSEBOARD_ENABLE_TELEMETRY_HUB"] = str(args.enabled)
        os.environ["MUSEBOARD_TELEMETRY_HUB_ALLOW_RAW_DEBUG"] = str(args.enabled)
        os.environ["MUSEBOARD_ENABLE_EXTENDED_TELEMETRY"] = "1"
        os.environ["MUSEBOARD_ENABLE_VISUALIZATION"] = "0"
        source_hashes = {
            str(p): hashlib.sha256(p.read_bytes()).hexdigest()
            for p in Path("backend/telemetry_admin").glob("*.py")
        }
        with TemporaryDirectory(prefix="museboard-benchmark-") as temp:
            os.environ["MUSEBOARD_MAX_DEBUG_CAPTURE_BYTES"] = str(512 * MIB)
            os.environ["MUSEBOARD_DB"] = str(Path(temp) / "global.sqlite")
            os.environ["MUSEBOARD_RECORDINGS_ROOT"] = str(
                Path(temp) / "global-recordings"
            )
            if args.worker == "service":
                result = asyncio.run(
                    service_trial(
                        args.profile, bool(args.enabled), args.seconds, Path(temp)
                    )
                )
            else:
                result = asyncio.run(
                    direct(
                        args.profile,
                        args.readers,
                        args.seconds,
                        args.worker == "memory",
                        bool(args.enabled),
                    )
                )
        result["source_sha256"] = source_hashes
        args.output.write_text(json.dumps(result, indent=2) + "\n")
        return
    cpu = platform.processor()
    if sys.platform == "darwin":
        cpu = subprocess.check_output(
            ["/usr/sbin/sysctl", "-n", "machdep.cpu.brand_string"], text=True
        ).strip()
    results: list[dict] = []
    receipt = dict(
        os=platform.platform(),
        cpu=cpu,
        python=platform.python_version(),
        clock="time.perf_counter_ns",
        full_duration=args.seconds == MEASURE_SEC,
        results=results,
    )
    jobs = [("service", p, 8, en) for p in ("A", "B") for en in (0, 1)]
    if not args.service_only:
        jobs += [("direct", "B", n, 1) for n in (0, 2, 8)]
        jobs += [("memory", "B", 8, en) for en in (0, 1)]
    if args.memory_only:
        jobs = [("memory", "B", 8, en) for en in (0, 1)]
    for kind, profile, readers, enabled in jobs:
        for trial in range(TRIALS):
            child = args.output.with_name(
                f"{kind}-{profile}-{readers}-{enabled}-{trial}.json"
            )
            command = [
                sys.executable,
                "-m",
                __name__,
                "--worker",
                kind,
                "--profile",
                profile,
                "--readers",
                str(readers),
                "--enabled",
                str(enabled),
                "--seconds",
                str(args.seconds),
                "--output",
                str(child),
            ]
            # __name__ is __main__ here; keep module invocation reproducible.
            command[2] = "backend.tests.telemetry_admin.benchmark"
            proc = subprocess.run(  # noqa: S603 -- Own Python module and validated CLI arguments.
                command, check=False, capture_output=True, text=True
            )
            result = (
                json.loads(child.read_text())
                if proc.returncode == 0
                else {
                    "kind": kind,
                    "profile": profile,
                    "enabled": enabled,
                    "subscribers": readers,
                    "error": proc.stderr[-5000:],
                }
            )
            result.update(trial=trial, exit=proc.returncode)
            results.append(result)
            args.output.write_text(json.dumps(receipt, indent=2) + "\n")
            print(
                f"{kind} {profile} readers={readers} enabled={enabled} "
                f"trial={trial}: exit {proc.returncode}",
                flush=True,
            )


if __name__ == "__main__":
    main()
