"""Regressions for lifecycle and acceptance failures found in code review."""

import asyncio
from collections.abc import AsyncGenerator
from dataclasses import replace
from pathlib import Path

from backend.labs.catalog import load_catalog
from backend.labs.protocol import ConnectionEvent, Device, EegEvent, NativeEvent
from backend.labs.service import LabService
from backend.labs.store import RunStore
from backend.labs.verification import summarize

ROOT = Path(__file__).resolve().parents[3]


class LiveUntilDisconnect:
    """A transport double that behaves like a continuously streaming headband."""

    def __init__(self, *, finish_immediately: bool = False) -> None:
        self.requested = False
        self.stream_closed = False
        self.finish_immediately = finish_immediately

    async def prepare(self) -> None:
        # This test-only adapter has no native build inputs.
        return None

    async def scan(self) -> list[Device]:
        return [Device(id="ms-03", name="MS-03")]

    async def events(self, device_id: str) -> AsyncGenerator[NativeEvent, None]:
        try:
            yield ConnectionEvent(
                schema_version=1,
                sdk_version="8.0.9",
                sequence=0,
                type="connection",
                device_id=device_id,
                state="connected",
            )
            sequence = 1
            while not self.requested:
                yield EegEvent(
                    schema_version=1,
                    sdk_version="8.0.9",
                    sequence=sequence,
                    type="eeg",
                    timestamp_us=sequence,
                    channels=["EEG1"],
                    values=[23.5],
                )
                sequence += 1
                if self.finish_immediately:
                    break
                await asyncio.sleep(0.001)
            yield ConnectionEvent(
                schema_version=1,
                sdk_version="8.0.9",
                sequence=sequence,
                type="connection",
                device_id=device_id,
                state="disconnected",
            )
        finally:
            await asyncio.sleep(0.005)
            self.stream_closed = True

    async def disconnect(self) -> None:
        self.requested = True

    async def stop(self) -> None:
        self.requested = True


def test_cli_verification_requests_disconnect_after_eeg_and_finishes(tmp_path):
    async def exercise():
        adapter = LiveUntilDisconnect()
        service = LabService(
            load_catalog(ROOT),
            RunStore(tmp_path / "verify.db"),
            lambda _: adapter,
            event_timeout=0.04,
        )
        run = await asyncio.wait_for(service.verify("macos-8.0.9", "ms-03"), 0.3)
        assert run.status == "passed"
        assert adapter.stream_closed

    asyncio.run(exercise())


def test_operator_disconnect_waits_for_callback_and_generator_cleanup(tmp_path):
    async def exercise():
        adapter = LiveUntilDisconnect()
        service = LabService(
            load_catalog(ROOT),
            RunStore(tmp_path / "stop.db"),
            lambda _: adapter,
            event_timeout=0.04,
        )
        run = service.start_session("macos-8.0.9", "ms-03")
        while service.get_run(run.id).packet_count == 0:
            await asyncio.sleep(0)
        stopped = await service.stop_session(run.id)
        assert stopped.status == "passed"
        assert adapter.stream_closed

    asyncio.run(exercise())


def test_natural_disconnect_closes_generator_before_reporting_pass(tmp_path):
    async def exercise():
        adapter = LiveUntilDisconnect(finish_immediately=True)
        service = LabService(
            load_catalog(ROOT),
            RunStore(tmp_path / "natural.db"),
            lambda _: adapter,
            event_timeout=0.04,
        )
        run = service.start_session("macos-8.0.9", "ms-03")
        assert (await service.wait_session(run.id)).status == "passed"
        assert adapter.stream_closed

    asyncio.run(exercise())


def test_cancelled_stop_caller_cannot_orphan_the_disconnect(tmp_path: Path) -> None:
    class HangingDisconnect(LiveUntilDisconnect):
        def __init__(self) -> None:
            super().__init__()
            self.started = asyncio.Event()
            self.finished = asyncio.Event()
            self.requests = 0

        async def disconnect(self) -> None:
            self.requests += 1
            self.started.set()
            try:
                await asyncio.Future[None]()
            finally:
                self.finished.set()

    async def exercise() -> None:
        adapter = HangingDisconnect()
        store = RunStore(tmp_path / "orphan.db")
        service = LabService(
            load_catalog(ROOT), store, lambda _: adapter, event_timeout=0.05
        )
        run = service.start_session("macos-8.0.9", "ms-03")
        async with asyncio.timeout(0.5):
            while service.get_run(run.id).packet_count == 0:
                await asyncio.sleep(0)
            stop = asyncio.create_task(service.stop_session(run.id))
            await adapter.started.wait()
            stop.cancel()
            await asyncio.gather(stop, return_exceptions=True)
            stopped = await service.stop_session(run.id)
        assert stopped.status == "failed"
        assert stopped.message is not None
        assert "disconnect timed out" in stopped.message
        assert adapter.requests == 1
        assert adapter.finished.is_set()
        assert adapter.stream_closed
        assert store.get(stopped.id) == stopped

    asyncio.run(exercise())


def test_disconnect_callback_cannot_hide_command_failure(tmp_path: Path) -> None:
    class FailingDisconnect(LiveUntilDisconnect):
        async def disconnect(self) -> None:
            self.requested = True
            await asyncio.sleep(0.02)
            raise RuntimeError("Native command failed after the callback")

    async def exercise() -> None:
        adapter = FailingDisconnect()
        store = RunStore(tmp_path / "command-error.db")
        service = LabService(
            load_catalog(ROOT), store, lambda _: adapter, event_timeout=0.1
        )
        run = service.start_session("macos-8.0.9", "ms-03")
        async with asyncio.timeout(0.5):
            while service.get_run(run.id).packet_count == 0:
                await asyncio.sleep(0)
            stopped = await service.stop_session(run.id)
        assert stopped.status == "failed"
        assert stopped.message is not None
        assert "disconnect did not finish cleanly" in stopped.message
        assert adapter.stream_closed
        assert store.get(stopped.id) == stopped

    asyncio.run(exercise())


def test_read_timeout_stops_worker_before_waiting_for_stream_cleanup(
    tmp_path: Path,
) -> None:
    class WaitingStream(LiveUntilDisconnect):
        def __init__(self) -> None:
            super().__init__()
            self.released = asyncio.Event()
            self.stops = 0

        async def events(self, device_id: str) -> AsyncGenerator[NativeEvent, None]:
            try:
                yield ConnectionEvent(
                    schema_version=1,
                    sdk_version="8.0.9",
                    sequence=0,
                    type="connection",
                    device_id=device_id,
                    state="connected",
                )
                await asyncio.Future[None]()
            finally:
                await self.released.wait()
                self.stream_closed = True

        async def stop(self) -> None:
            self.stops += 1
            self.released.set()

    async def exercise() -> None:
        adapter = WaitingStream()
        store = RunStore(tmp_path / "unwind.db")
        service = LabService(
            load_catalog(ROOT), store, lambda _: adapter, event_timeout=0.03
        )
        run = service.start_session("macos-8.0.9", "ms-03")
        try:
            stopped = await asyncio.wait_for(service.wait_session(run.id), 0.2)
            assert stopped.status == "failed"
            assert (
                stopped.message
                == "Native session timed out waiting for connection or data."
            )
            assert adapter.stops == 1
            assert adapter.stream_closed
            assert store.get(stopped.id) == stopped
        finally:
            # Release the double even if the regression leaves the worker deadlocked.
            adapter.released.set()
            await service.close()

    asyncio.run(exercise())


def test_acceptance_cannot_pass_five_cases_with_no_required_tests():
    cases = [replace(case, required_test_ids=()) for case in load_catalog(ROOT)]
    assert summarize(cases, []).passed is False
