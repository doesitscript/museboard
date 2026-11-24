import asyncio
from pathlib import Path

import pytest

from backend.labs.catalog import load_catalog
from backend.labs.service import LabService, NativeUnavailable, SessionBusy
from backend.labs.store import RunStore
from backend.tests.labs.session_fixtures import (
    CASE_ID,
    CONNECTED,
    DEVICE_ID,
    DISCONNECTED,
    EEG,
    ScriptedAdapter,
)

ROOT = Path(__file__).resolve().parents[3]


def service_for(tmp_path: Path, adapter: ScriptedAdapter) -> LabService:
    return LabService(
        load_catalog(ROOT),
        RunStore(tmp_path / "sessions.sqlite"),
        lambda case: adapter,
        event_timeout=0.05,
        event_limit=2,
    )


def test_disconnect_records_eeg_but_keeps_a_bounded_live_history(
    tmp_path: Path,
) -> None:
    async def exercise() -> None:
        adapter = ScriptedAdapter(CONNECTED, EEG, EEG, DISCONNECTED)
        service = service_for(tmp_path, adapter)
        started = service.start_session(CASE_ID, DEVICE_ID)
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
        started = service.start_session(CASE_ID, DEVICE_ID)
        run = await service.wait_session(started.id)
        assert run.status == "failed"
        assert run.message is not None
        assert detail in run.message
        assert adapter.open_connections == 0
        assert adapter.stops == 1
        retry = service.start_session(CASE_ID, DEVICE_ID)
        assert retry.id != run.id
        await service.stop_session(retry.id)

    asyncio.run(exercise())


def test_cancellation_immediately_after_start_releases_session(tmp_path: Path) -> None:
    async def exercise() -> None:
        adapter = ScriptedAdapter(idle=True)
        service = service_for(tmp_path, adapter)
        started = service.start_session(CASE_ID, DEVICE_ID)
        with pytest.raises(SessionBusy):
            service.start_session(CASE_ID, DEVICE_ID)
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
        run = service.start_session(CASE_ID, DEVICE_ID)
        result = await service.wait_session(run.id)
        assert result.status == "failed"
        with pytest.raises(NativeUnavailable, match="cleanup failed"):
            await service.scan(CASE_ID)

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
        service = LabService(
            load_catalog(ROOT),
            RunStore(tmp_path / "prepare.sqlite"),
            lambda _: adapter,
            event_timeout=0.01,
        )
        assert await service.scan(CASE_ID)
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
        service = LabService(
            load_catalog(ROOT),
            RunStore(tmp_path / "prepare-verify.sqlite"),
            lambda _: adapter,
            event_timeout=0.01,
        )
        result = await service.verify(CASE_ID, DEVICE_ID)
        assert result.status == "passed"
        assert adapter.prepared

    asyncio.run(exercise())
