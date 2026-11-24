"""Local lab operations and the single hardware-session lifecycle.

Capabilities: Athena acquisition, activity capture and readiness report.
First-party coordinator: worker events feed captures; catalog feeds readiness UI.
Related: openmuse_*.py, capture/manager.py, api.py and frontend/src/App.tsx.
Origins, hooks and safe replacement order: docs/CAPABILITY-MAP.md.
"""

import asyncio
import os
from collections import deque
from collections.abc import AsyncGenerator, AsyncIterator, Callable
from dataclasses import dataclass, field
from datetime import UTC, datetime
from pathlib import Path
from threading import RLock
from typing import Literal, Protocol
from uuid import uuid4

from backend.capture.manager import CaptureManager
from backend.capture.models import Capture, CaptureError
from backend.labs.catalog import load_catalog
from backend.labs.database import default_database
from backend.labs.diagnostics import acquisition_error_message
from backend.labs.models import LabCase, LabRoots
from backend.labs.platforms.base import PreflightResult
from backend.labs.platforms.build import build_sample
from backend.labs.platforms.macos import preflight, probe_host
from backend.labs.platforms.native_build import NativeBuildResult
from backend.labs.prepare import PreparationError, PreparedLab, prepare
from backend.labs.protocol import Device, NativeEvent, ProtocolError
from backend.labs.runtime import (
    OPENMUSE_COMMIT,
    NativeReadiness,
    compiler_available,
    configured_transport,
    create_acquisition_adapter,
    prepare_native,
)
from backend.labs.runtime import (
    selected_acquisition_preflight as acquisition_preflight,
)
from backend.labs.store import Run, RunKind, RunStatus, RunStore

PROJECT_ROOT = Path(__file__).resolve().parents[2]


class Adapter(Protocol):
    """Open resources when scanning or streaming, and tear down even during a read."""

    async def prepare(self) -> None: ...

    async def scan(self) -> list[Device]: ...

    def events(self, device_id: str) -> AsyncGenerator[NativeEvent, None]: ...

    async def disconnect(self) -> None: ...

    async def stop(self) -> None: ...


AdapterFactory = Callable[[LabCase], Adapter]


class LabNotFound(LookupError):
    """The requested case or run is unknown."""


class SessionBusy(RuntimeError):
    """Another operation owns the hardware."""


class NativeUnavailable(RuntimeError):
    """A required native dependency or operation is unavailable."""


def native_adapter(case: LabCase, *, root: Path = PROJECT_ROOT) -> Adapter:
    host = probe_host(headband_model="MS-03")
    readiness = acquisition_preflight(
        case,
        root=root,
        host=host,
        compiler_ready=compiler_available() if host.system == "Darwin" else False,
    )
    if readiness.status != "ready":
        raise NativeUnavailable(" ".join(readiness.reasons))
    return create_acquisition_adapter(case, root)


@dataclass(frozen=True)
class CatalogLab:
    id: str
    sdk_version: str
    minimum_macos: str
    preflight: PreflightResult
    acquisition: NativeReadiness


@dataclass
class _Disconnect:
    deadline: float
    task: asyncio.Task[None]


@dataclass
class _Session:
    run: Run
    adapter: Adapter
    device_id: str
    retained: deque[NativeEvent]
    started: asyncio.Event = field(default_factory=asyncio.Event)
    prepared: asyncio.Event = field(default_factory=asyncio.Event)
    changed: asyncio.Event = field(default_factory=asyncio.Event)
    task: asyncio.Task[Run] | None = None
    read: asyncio.Future[NativeEvent | None] | None = None
    connected: bool = False
    packets: int = 0
    cancelling: bool = False
    finishing: bool = False
    disconnect: _Disconnect | None = None
    stop_failure: str | None = None
    last_sequence: int = -1

    def notify(self) -> None:
        pending = self.changed
        self.changed = asyncio.Event()
        pending.set()


class LabService:
    """Share validation, run results and hardware ownership across local clients."""

    def __init__(  # noqa: PLR0913 -- Separate preparation and event deadlines are independent controls.
        self,
        cases: list[LabCase],
        store: RunStore,
        adapter_factory: AdapterFactory | None = None,
        *,
        event_timeout: float = 15,
        event_limit: int = 256,
        preparation_timeout: float = 120,
        recording_root: Path | None = None,
    ) -> None:
        self.cases = {case.id: case for case in cases}
        self.store = store
        self.captures = CaptureManager(
            store.path, recording_root or store.path.parent / "recordings"
        )
        self.adapter_factory = adapter_factory or native_adapter
        self.event_timeout = event_timeout
        self.event_limit = event_limit
        self.preparation_timeout = preparation_timeout
        self.root = PROJECT_ROOT
        self._workspace = RLock()
        self._latest: _Session | None = None
        self._scanning = False
        self._cleanup_failed = False
        self.transport = (
            "scripted" if adapter_factory is not None else configured_transport()
        )

    @classmethod
    def from_environment(
        cls,
        root: Path | None = None,
        database: Path | None = None,
        adapter_factory: AdapterFactory | None = None,
    ) -> "LabService":
        root = root if root is not None else PROJECT_ROOT
        custom_database = database is not None
        if database is None:
            database = Path(os.environ.get("MUSEBOARD_DB") or default_database(root))
        recording_root = (
            database.parent / "recordings"
            if custom_database
            else Path(
                os.environ.get("MUSEBOARD_RECORDINGS_ROOT") or root / "recordings"
            )
        )
        service = cls(
            load_catalog(root),
            RunStore(database),
            adapter_factory,
            recording_root=recording_root,
        )
        service.root = root
        if adapter_factory is None:
            service.adapter_factory = lambda case: native_adapter(case, root=root)
        return service

    def case(self, case_id: str) -> LabCase:
        try:
            return self.cases[case_id]
        except KeyError:
            raise LabNotFound(f"Unknown lab case {case_id}") from None

    def list_labs(self) -> list[CatalogLab]:
        host = probe_host(headband_model="MS-03")
        compiler_ready = compiler_available() if host.system == "Darwin" else False
        return [
            CatalogLab(
                case.id,
                case.sdk_version,
                case.minimum_macos,
                preflight(case, host=host),
                acquisition_preflight(
                    case, root=self.root, host=host, compiler_ready=compiler_ready
                ),
            )
            for case in self.cases.values()
        ]

    def check(self, case_id: str) -> PreflightResult:
        return preflight(self.case(case_id), headband_model="MS-03")

    def prepare(self, case_id: str) -> PreparedLab:
        case = self.case(case_id)
        sdk_root = os.environ.get("MUSEBOARD_SDK_ROOT")
        if not sdk_root:
            raise PreparationError(
                "Configure MUSEBOARD_SDK_ROOT before preparing a lab."
            )
        work_root = Path(
            os.environ.get("MUSEBOARD_WORK_ROOT") or self.root / ".work/labs"
        )
        with self._workspace:
            return prepare(case, LabRoots(Path(sdk_root), work_root))

    def build_native(self, case_id: str) -> NativeBuildResult:
        with self._workspace:
            return prepare_native(self.case(case_id), self.root)

    def build(self, case_id: str) -> Run:
        case = self.case(case_id)
        run = self._new_run(case, kind="build")
        with self._workspace:
            try:
                prepared = self.prepare(case_id)
            except PreparationError as error:
                return self._finish_run(run, "blocked", str(error))
            result = build_sample(
                case, prepared, artifact_dir=self.root / ".artifacts/labs" / run.id
            )
            return self._finish_run(
                run, result.status, result.message, artifact_path=result.log_path
            )

    def _require_hardware_idle(self) -> None:
        if self._cleanup_failed:
            raise NativeUnavailable(
                "Native cleanup failed. Inspect the worker before retrying."
            )
        if self._scanning or (self._latest and self._latest.run.ended_at is None):
            raise SessionBusy("Another operation owns the headband connection.")

    async def scan(self, case_id: str) -> list[Device]:
        case = self.case(case_id)
        self._require_hardware_idle()
        adapter = self.adapter_factory(case)
        self._scanning = True
        try:
            await self._prepare_adapter(adapter)
            async with asyncio.timeout(self.event_timeout):
                return await adapter.scan()
        except TimeoutError as error:
            raise NativeUnavailable("Native device discovery timed out.") from error
        except NativeUnavailable:
            raise
        except ProtocolError as error:
            raise NativeUnavailable(str(error)) from error
        except Exception as error:
            raise NativeUnavailable("Native device discovery failed.") from error
        finally:
            try:
                await self._clean_adapter(adapter)
            finally:
                self._scanning = False

    def start_session(self, case_id: str, device_id: str) -> Run:
        case = self.case(case_id)
        self._require_hardware_idle()
        adapter = self.adapter_factory(case)
        run = self._new_run(case)
        session = _Session(run, adapter, device_id, deque(maxlen=self.event_limit))
        session.task = asyncio.create_task(self._work(session))
        self._latest = session
        return run

    async def start_capture(
        self, run_id: str, *, mode: Literal["continuous", "range"] = "continuous"
    ) -> Capture:
        session = self._session(run_id)
        if (
            not session
            or session.finishing
            or session.run.ended_at
            or not session.connected
        ):
            raise CaptureError("A live connected session is required before recording.")
        capture = await asyncio.to_thread(self.captures.start, session.run, mode=mode)
        if session.finishing or session.run.ended_at:
            await asyncio.to_thread(
                self.captures.stop,
                capture.id,
                reason="Connection ended during recording setup.",
            )
            raise CaptureError("Connection ended during recording setup.")
        return capture

    def current_session(self) -> Run | None:
        session = self._latest
        if session is None or session.finishing or session.run.ended_at:
            return None
        return self.get_run(session.run.id)

    def get_run(self, run_id: str) -> Run:
        session = self._session(run_id)
        if session:
            return session.run.model_copy(update={"packet_count": session.packets})
        run = self.store.get(run_id)
        if run is None:
            raise LabNotFound(f"Unknown run {run_id}")
        return run

    def list_runs(self) -> list[Run]:
        latest = self._latest
        return [
            self.get_run(run.id) if latest and latest.run.id == run.id else run
            for run in self.store.list()
        ]

    async def verify(self, case_id: str, device_id: str | None) -> Run:
        """Verify one live session from connect through EEG and disconnect."""
        case = self.case(case_id)
        try:
            if device_id is None:
                devices = await self.scan(case_id)
                if len(devices) != 1:
                    raise NativeUnavailable(
                        "Verification requires one discovered device or --device-id."
                    )
                device_id = devices[0].id
            run = self.start_session(case_id, device_id)
        except (NativeUnavailable, SessionBusy) as error:
            return await asyncio.to_thread(
                self._finish_run, self._new_run(case), "blocked", str(error)
            )
        # A healthy headband streams indefinitely: verification must request a
        # disconnect after actual EEG rather than wait for device loss.
        session = self._session(run.id)
        if session is not None:
            await session.prepared.wait()
            try:
                async with asyncio.timeout(self.event_timeout):
                    while session.packets == 0 and session.run.ended_at is None:
                        notification = session.changed
                        if session.packets == 0 and session.run.ended_at is None:
                            await notification.wait()
            except TimeoutError:
                session.stop_failure = "Native verification timed out before EEG."
            return await self.stop_session(run.id)
        return await self.wait_session(run.id)

    def _new_run(self, case: LabCase, *, kind: RunKind = "session") -> Run:
        return Run(
            id=uuid4().hex,
            case_id=case.id,
            sdk_version=case.sdk_version,
            kind=kind,
            status="running",
            started_at=datetime.now(UTC),
            source_hash=OPENMUSE_COMMIT
            if kind == "session" and self.transport == "openmuse"
            else case.archive_sha256,
            transport=self.transport if kind == "session" else None,
            transport_version="0.1.8"
            if kind == "session" and self.transport == "openmuse"
            else None,
        )

    def _finish_run(
        self,
        run: Run,
        status: RunStatus,
        message: str | None,
        **metadata: int | str | None,
    ) -> Run:
        completed = self._completed_run(run, status, message, **metadata)
        self.store.save(completed)
        return completed

    @staticmethod
    def _completed_run(
        run: Run,
        status: RunStatus,
        message: str | None,
        **metadata: int | str | None,
    ) -> Run:
        return run.model_copy(
            update={
                "status": status,
                "ended_at": datetime.now(UTC),
                "message": message,
                **metadata,
            }
        )

    def _session(self, run_id: str) -> _Session | None:
        if self._latest and self._latest.run.id == run_id:
            return self._latest
        return None

    async def wait_session(self, run_id: str) -> Run:
        session = self._session(run_id)
        if session and session.task:
            return await asyncio.shield(session.task)
        return await asyncio.to_thread(self.get_run, run_id)

    async def stop_session(self, run_id: str) -> Run:
        session = self._session(run_id)
        if session is None or session.task is None:
            return await asyncio.to_thread(self.get_run, run_id)
        await session.started.wait()
        if session.finishing or session.run.ended_at is not None:
            return await asyncio.shield(session.task)
        if session.disconnect is None and not session.cancelling:
            if session.connected and session.packets:
                deadline = asyncio.get_running_loop().time() + self.event_timeout
                # Session-owned state survives cancellation of a waiting caller.
                request = asyncio.create_task(
                    self._request_disconnect(session.adapter, deadline)
                )
                session.disconnect = _Disconnect(deadline, request)
            else:
                session.cancelling = True
                session.task.cancel()
        return await asyncio.shield(session.task)

    @staticmethod
    async def _request_disconnect(adapter: Adapter, deadline: float) -> None:
        try:
            async with asyncio.timeout_at(deadline):
                await adapter.disconnect()
        except TimeoutError as error:
            raise ProtocolError("Native disconnect timed out.") from error
        except Exception as error:
            raise ProtocolError("Native disconnect did not finish cleanly.") from error

    async def close(self) -> None:
        if self._latest:
            await self.stop_session(self._latest.run.id)

    async def events(self, run_id: str) -> AsyncIterator[NativeEvent]:
        session = self._session(run_id)
        if session is None:
            return
        cursor = -1
        while True:
            notification = session.changed
            for event in tuple(session.retained):
                if event.sequence > cursor:
                    cursor = event.sequence
                    yield event
            if notification.is_set():
                continue
            if session.run.ended_at is not None:
                return
            await notification.wait()

    async def _prepare_adapter(self, adapter: Adapter) -> None:
        try:
            async with asyncio.timeout(self.preparation_timeout):
                await adapter.prepare()
        except TimeoutError as error:
            raise NativeUnavailable(
                "Native SDK verification/build preparation timed out."
            ) from error

    async def _clean_adapter(self, adapter: Adapter) -> None:
        try:
            async with asyncio.timeout(self.event_timeout):
                await adapter.stop()
        except Exception as error:
            self._cleanup_failed = True
            raise NativeUnavailable(
                "Native cleanup failed. Inspect the worker before retrying."
            ) from error

    async def _work(self, session: _Session) -> Run:
        session.started.set()
        status: RunStatus = "failed"
        message: str | None = None
        stream: AsyncGenerator[NativeEvent, None] | None = None
        try:
            await asyncio.to_thread(self.store.save, session.run)
            await self._prepare_adapter(session.adapter)
            session.prepared.set()
            stream = session.adapter.events(session.device_id)
            await self._consume(session, stream)
            status = "passed"
        except asyncio.CancelledError:
            status = "failed" if session.stop_failure else "cancelled"
            message = session.stop_failure or "Session stopped."
        except TimeoutError:
            message = (
                "Native disconnect timed out waiting for the callback."
                if session.disconnect is not None
                else "Native session timed out waiting for connection or data."
            )
        except (ProtocolError, NativeUnavailable) as error:
            message = str(error)
        except Exception:
            # Worker errors can contain untrusted payloads. Persist a safe summary.
            message = "The native worker failed."
        session.prepared.set()
        session.finishing = True
        try:
            await self._close_transport(session, stream)
        except (NativeUnavailable, ProtocolError) as error:
            status, message = "failed", str(error)
        if self.captures.has_run(session.run.id):
            await asyncio.to_thread(
                self.captures.stop_run,
                session.run.id,
                message or "Connection ended; recording segment closed.",
            )
        session.run = self._completed_run(
            session.run, status, message, packet_count=session.packets
        )
        try:
            await asyncio.to_thread(self.store.save, session.run)
        finally:
            session.notify()
        return session.run

    async def _consume(
        self, session: _Session, stream: AsyncGenerator[NativeEvent, None]
    ) -> None:
        loop = asyncio.get_running_loop()
        deadline = loop.time() + self.event_timeout
        while True:
            was_connected = session.connected
            read_deadline = (
                min(deadline, session.disconnect.deadline)
                if session.disconnect is not None
                else deadline
            )
            # A timed-out read can enter the generator's finally and wait for stop.
            # Let the worker handle the deadline before cancelling or joining it.
            session.read = asyncio.ensure_future(anext(stream, None))
            async with asyncio.timeout_at(read_deadline):
                event = await asyncio.shield(session.read)
            session.read = None
            if event is None:
                raise ProtocolError("The native worker exited without disconnecting.")
            if self._observe(session, event):
                return
            if event.type == "eeg" or (session.connected and not was_connected):
                deadline = loop.time() + self.event_timeout

    async def _close_transport(
        self, session: _Session, stream: AsyncGenerator[NativeEvent, None] | None
    ) -> None:
        try:
            if session.disconnect is not None:
                # The device callback can arrive before the command reports success.
                await session.disconnect.task
        finally:
            try:
                await self._clean_adapter(session.adapter)
            finally:
                if stream is not None:
                    await self._close_stream(stream, session.read)
                    session.read = None

    async def _close_stream(
        self,
        stream: AsyncGenerator[NativeEvent, None],
        read: asyncio.Future[NativeEvent | None] | None,
    ) -> None:
        try:
            async with asyncio.timeout(self.event_timeout):
                if read is not None:
                    read.cancel()
                    await asyncio.gather(read, return_exceptions=True)
                await stream.aclose()
        except Exception as error:
            self._cleanup_failed = True
            raise NativeUnavailable(
                "Native event stream did not close. Inspect the worker before retrying."
            ) from error

    def _observe(self, session: _Session, event: NativeEvent) -> bool:
        if (
            event.sdk_version != session.run.sdk_version
            or event.sequence <= session.last_sequence
        ):
            raise ProtocolError("Native SDK context or event ordering changed")
        session.last_sequence = event.sequence
        if event.type == "connection" and event.state != "scanning":
            if event.device_id != session.device_id:
                raise ProtocolError("Native worker reported a different device.")
            if event.state == "connected":
                session.connected = True
        if event.type == "eeg":
            if not session.connected:
                raise ProtocolError(
                    "EEG arrived before the connection was established."
                )
            session.packets += 1
            # TODO N18 (live): validate stored frames/marker alignment with MS-03.
            # Current capture acceptance uses synthetic fixtures, not live evidence.
            # Activity capture boundary: manager/writer own recording, while this
            # service keeps session/viewer ownership. See docs/CAPABILITY-MAP.md.
            self.captures.offer(session.run.id, event)
        session.retained.append(event)
        session.notify()
        if event.type == "error":
            raise ProtocolError(acquisition_error_message(event))
        if event.type == "connection" and event.state == "disconnected":
            if not session.packets:
                raise ProtocolError("The device disconnected before EEG arrived.")
            return True
        return False
