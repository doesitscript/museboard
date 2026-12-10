"""Local acquisition operations and the single hardware-session lifecycle.

Capabilities: Athena acquisition, activity capture, DOE-89 telemetry hooks &
raw-debug control serialization, and runtime readiness.
First-party coordinator: worker events feed captures and typed observers;
legacy WebSocket streams stay filtered to LEGACY_EVENT_TYPES.
Related: openmuse_*.py, capture/manager.py, telemetry_hooks.py, api.py.
Origins, hooks and safe replacement order: docs/CAPABILITY-MAP.md.
"""

from __future__ import annotations

import asyncio
import os
from collections import deque
from collections.abc import AsyncGenerator, AsyncIterator, Callable
from contextlib import suppress
from dataclasses import dataclass, field
from datetime import UTC, datetime
from pathlib import Path
from threading import RLock
from time import monotonic
from typing import Literal, Protocol
from uuid import uuid4

from backend.acquisition.database import default_database
from backend.acquisition.diagnostics import acquisition_error_message
from backend.acquisition.models import configured_sdk_target
from backend.acquisition.platforms.base import probe_host
from backend.acquisition.platforms.native_build import NativeBuildResult
from backend.acquisition.protocol import (
    ControlAllowlistSnapshot,
    ControlCommandAckEvent,
    DebugControlAckEvent,
    DerivedAnalyticsSnapshot,
    Device,
    EegEvent,
    NativeEvent,
    ProtocolError,
    RawDebugEvent,
    StreamAvailabilityState,
)
from backend.acquisition.runtime import (
    OPENMUSE_COMMIT,
    OPENMUSE_VERSION,
    RuntimeReadiness,
    compiler_available,
    configured_transport,
    create_acquisition_adapter,
    prepare_native,
    runtime_readiness,
)
from backend.acquisition.store import Run, RunStatus, RunStore
from backend.acquisition.telemetry_hooks import (
    ProducerSessionState,
    TelemetryProducerObserver,
    evaluate_stream_freshness,
    extended_telemetry_enabled,
    initial_stream_states,
)
from backend.capture.manager import CaptureManager
from backend.capture.models import Capture, CaptureError

PROJECT_ROOT = Path(__file__).resolve().parents[2]
LEGACY_EVENT_TYPES = frozenset({"devices", "connection", "eeg", "log", "error"})
RAW_DEBUG_ACK_TIMEOUT_SEC = 2.0
QUERY_CONTROL_RATE_LIMIT_SEC = 5.0


class Adapter(Protocol):
    """Open resources when scanning or streaming, and tear down even during a read."""

    async def prepare(self) -> None: ...

    async def scan(self) -> list[Device]: ...

    def events(self, device_id: str) -> AsyncGenerator[NativeEvent, None]: ...

    async def disconnect(self) -> None: ...

    async def stop(self) -> None: ...


AdapterFactory = Callable[[], Adapter]


class RunNotFound(LookupError):
    """The requested run is unknown."""


class SessionBusy(RuntimeError):
    """Another operation owns the hardware."""


class NativeUnavailable(RuntimeError):
    """A required acquisition dependency or operation is unavailable."""


class ControlTimeoutError(RuntimeError):
    """Timed out waiting for worker control acknowledgment."""


class ControlRateLimitError(RuntimeError):
    """Control status queries exceeded the per-session rate limit."""


def native_adapter(*, root: Path = PROJECT_ROOT) -> Adapter:
    host = probe_host(headband_model="MS-03")
    readiness = runtime_readiness(
        root=root,
        host=host,
        compiler_ready=compiler_available() if host.system == "Darwin" else False,
    )
    if readiness.status != "ready":
        raise NativeUnavailable(" ".join(readiness.reasons))
    return create_acquisition_adapter(root)


@dataclass
class _Disconnect:
    deadline: float
    task: asyncio.Task[None]


RawDebugState = Literal[
    "off", "arming", "armed_recording", "disarming", "unconfirmed_worker_state"
]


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
    preset: str | None = "p1041"
    handshake_snapshot: ControlAllowlistSnapshot | None = None
    raw_debug_enabled: bool = False
    raw_debug_generation: int = 0
    raw_debug_state: RawDebugState = "off"
    stream_states: dict[str, StreamAvailabilityState] = field(default_factory=dict)
    stream_last_observed: dict[str, float | None] = field(default_factory=dict)
    debug_control_lock: asyncio.Lock = field(default_factory=asyncio.Lock)
    pending_debug_acks: dict[
        str, tuple[str, int, bool, asyncio.Future[DebugControlAckEvent]]
    ] = field(default_factory=dict)
    pending_control_acks: dict[str, asyncio.Future[ControlCommandAckEvent]] = field(
        default_factory=dict
    )
    last_query_control_monotonic: float | None = None
    stale_acks_ignored: int = 0

    def notify(self) -> None:
        pending = self.changed
        self.changed = asyncio.Event()
        pending.set()


class AcquisitionService:
    """Share runtime readiness, run results and hardware ownership across clients."""

    def __init__(  # noqa: PLR0913 -- Separate preparation and event deadlines are independent controls.
        self,
        store: RunStore,
        adapter_factory: AdapterFactory | None = None,
        *,
        event_timeout: float = 15,
        event_limit: int = 256,
        preparation_timeout: float = 120,
        recording_root: Path | None = None,
    ) -> None:
        self.store = store
        self.root = PROJECT_ROOT
        self.captures = CaptureManager(
            store.path,
            recording_root or store.path.parent / "recordings",
            project_root=self.root,
        )
        self.adapter_factory = adapter_factory or native_adapter
        self.event_timeout = event_timeout
        self.event_limit = event_limit
        self.preparation_timeout = preparation_timeout
        self._workspace = RLock()
        self._latest: _Session | None = None
        self._scanning = False
        self._cleanup_failed = False
        self._eeg_observer: Callable[[str, EegEvent], None] | None = None
        self._session_end_observer: Callable[[str], None] | None = None
        self._telemetry_observers: dict[
            str, tuple[TelemetryProducerObserver, bool]
        ] = {}
        self._observer_error_counts: dict[str, int] = {}
        self._latest_derived_snapshot: DerivedAnalyticsSnapshot | None = None
        self._live_analytics: object | None = None
        if extended_telemetry_enabled():
            from backend.analysis.live_runner import (  # noqa: PLC0415
                LiveTelemetryAnalytics,
            )

            live = LiveTelemetryAnalytics(self)
            self._live_analytics = live
            self.register_telemetry_observer(
                "live_analytics", live, include_raw_debug=False
            )
        self._loop: asyncio.AbstractEventLoop | None = None
        self.transport = (
            "scripted" if adapter_factory is not None else configured_transport()
        )

    def set_visualization_observers(
        self,
        eeg_observer: Callable[[str, EegEvent], None] | None,
        session_end_observer: Callable[[str], None] | None = None,
    ) -> None:
        """Register optional non-blocking visualization observers (seam)."""
        self._eeg_observer = eeg_observer
        self._session_end_observer = session_end_observer

    def _notify_eeg_observer(self, run_id: str, event: EegEvent) -> None:
        if self._eeg_observer is not None:
            with suppress(Exception):
                self._eeg_observer(run_id, event)

    def register_telemetry_observer(
        self,
        observer_id: str,
        observer: TelemetryProducerObserver,
        *,
        include_raw_debug: bool = False,
    ) -> None:
        """Register a typed producer observer on the event-loop thread."""
        if observer_id in self._telemetry_observers:
            raise ValueError(f"Telemetry observer '{observer_id}' already registered.")
        self._telemetry_observers[observer_id] = (observer, include_raw_debug)
        self._observer_error_counts.setdefault(observer_id, 0)
        session = self._latest
        if session is not None and session.run.ended_at is None:
            state = self._session_state_snapshot(session)
            self._safe_notify_session_state(observer_id, observer, state)
            if (
                self._latest_derived_snapshot is not None
                and self._latest_derived_snapshot.run_id == session.run.id
            ):
                with suppress(Exception):
                    observer.on_derived_snapshot(
                        session.run.id, self._latest_derived_snapshot
                    )

    def unregister_telemetry_observer(self, observer_id: str) -> None:
        """Idempotently remove a registered telemetry observer."""
        self._telemetry_observers.pop(observer_id, None)

    def publish_derived_snapshot(
        self, run_id: str, snapshot: DerivedAnalyticsSnapshot
    ) -> None:
        """Publish one completed derived snapshot to all registered observers."""
        if self._latest is not None and self._latest.run.id == run_id:
            self._latest_derived_snapshot = snapshot
        for obs_id, (observer, _) in list(self._telemetry_observers.items()):
            try:
                observer.on_derived_snapshot(run_id, snapshot)
            except Exception:
                self._observer_error_counts[obs_id] = (
                    self._observer_error_counts.get(obs_id, 0) + 1
                )

    def _safe_notify_session_state(
        self,
        obs_id: str,
        observer: TelemetryProducerObserver,
        state: ProducerSessionState,
    ) -> None:
        try:
            observer.on_session_state(state)
        except Exception:
            self._observer_error_counts[obs_id] = (
                self._observer_error_counts.get(obs_id, 0) + 1
            )

    def _broadcast_session_state(self, session: _Session) -> None:
        state = self._session_state_snapshot(session)
        for obs_id, (observer, _) in list(self._telemetry_observers.items()):
            self._safe_notify_session_state(obs_id, observer, state)

    def _session_state_snapshot(self, session: _Session) -> ProducerSessionState:
        capture_id = self.captures.by_run.get(session.run.id)
        updated_states = evaluate_stream_freshness(
            session.stream_states, session.stream_last_observed, monotonic()
        )
        transport_val = session.run.transport or self.transport
        typed_transport: Literal["openmuse", "libmuse", "scripted"] = (
            "openmuse"
            if transport_val == "openmuse"
            else ("libmuse" if transport_val == "libmuse" else "scripted")
        )
        return ProducerSessionState(
            run_id=session.run.id,
            capture_id=capture_id,
            transport=typed_transport,
            device_id=session.device_id,
            preset=session.preset,
            connected=session.connected and session.run.ended_at is None,
            session_ended=session.run.ended_at is not None,
            handshake_snapshot=session.handshake_snapshot,
            raw_debug_enabled=session.raw_debug_enabled,
            raw_debug_generation=session.raw_debug_generation,
            raw_debug_state=session.raw_debug_state,
            stream_states=updated_states,
            stream_last_observed_monotonic_sec=dict(session.stream_last_observed),
        )

    @classmethod
    def from_environment(
        cls,
        root: Path | None = None,
        database: Path | None = None,
        adapter_factory: AdapterFactory | None = None,
    ) -> AcquisitionService:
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
            RunStore(database),
            adapter_factory,
            recording_root=recording_root,
        )
        service.root = root
        service.captures.project_root = root
        if adapter_factory is None:
            service.adapter_factory = lambda: native_adapter(root=root)
        return service

    def runtime_status(self) -> RuntimeReadiness:
        host = probe_host(headband_model="MS-03")
        compiler_ready = compiler_available() if host.system == "Darwin" else False
        return runtime_readiness(
            root=self.root, host=host, compiler_ready=compiler_ready
        )

    def build_native(self, sdk_version: str | None = None) -> NativeBuildResult:
        target = configured_sdk_target(sdk_version)
        with self._workspace:
            return prepare_native(target, self.root)

    def _require_hardware_idle(self) -> None:
        if self._cleanup_failed:
            raise NativeUnavailable(
                "Native cleanup failed. Inspect the worker before retrying."
            )
        if self._scanning or (self._latest and self._latest.run.ended_at is None):
            raise SessionBusy("Another operation owns the headband connection.")

    async def scan(self) -> list[Device]:
        self._require_hardware_idle()
        adapter = self.adapter_factory()
        self._scanning = True
        try:
            await self._prepare_adapter(adapter)
            async with asyncio.timeout(self.event_timeout):
                return await adapter.scan()
        except TimeoutError as error:
            raise NativeUnavailable("Device discovery timed out.") from error
        except NativeUnavailable:
            raise
        except ProtocolError as error:
            raise NativeUnavailable(str(error)) from error
        except Exception as error:
            raise NativeUnavailable("Device discovery failed.") from error
        finally:
            try:
                await self._clean_adapter(adapter)
            finally:
                self._scanning = False

    def start_session(self, device_id: str) -> Run:
        self._require_hardware_idle()
        self._loop = asyncio.get_running_loop()
        adapter = self.adapter_factory()
        run = self._new_run()
        init_states = initial_stream_states(self.transport, "p1041")
        session = _Session(
            run,
            adapter,
            device_id,
            deque(maxlen=self.event_limit),
            stream_states=init_states,
            stream_last_observed={name: None for name in init_states},
        )
        session.task = asyncio.create_task(self._work(session))
        self._latest = session
        self._latest_derived_snapshot = None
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
        self._loop = asyncio.get_running_loop()

        def on_cap_stop(capture_id: str, generation: int, _completeness: str) -> None:
            if self._loop is not None:
                self._loop.call_soon_threadsafe(
                    self._schedule_cap_disarm, capture_id, generation
                )

        capture = await asyncio.to_thread(
            self.captures.start,
            session.run,
            mode=mode,
            handshake_snapshot=session.handshake_snapshot,
            preset=session.preset,
            on_debug_cap_stop=on_cap_stop,
            attach_run=False,
        )
        if session.finishing or session.run.ended_at:
            await asyncio.to_thread(
                self.captures.stop,
                capture.id,
                reason="Connection ended during recording setup.",
            )
            raise CaptureError("Connection ended during recording setup.")
        # Attach synchronously on the event-loop thread alongside live analytics.
        self.captures.attach_run(session.run.id, capture.id)
        origin = self.captures.active_origin(capture.id)
        if (
            self._live_analytics is not None
            and origin is not None
            and hasattr(self._live_analytics, "on_capture_started")
        ):
            self._live_analytics.on_capture_started(  # type: ignore[attr-defined]
                session.run.id, capture.id, origin
            )
        self._broadcast_session_state(session)
        return capture

    def _schedule_cap_disarm(self, capture_id: str, generation: int) -> None:
        session = self._latest
        if (
            session is None
            or session.finishing
            or session.run.ended_at is not None
            or not session.connected
        ):
            return
        asyncio.create_task(
            self._disarm_after_byte_cap(session, capture_id, generation)
        )

    async def _disarm_after_byte_cap(
        self, session: _Session, capture_id: str, generation: int
    ) -> None:
        async with session.debug_control_lock:
            if not session.raw_debug_enabled or session.finishing:
                return
            disarmed = await self._send_disarm(session, capture_id, generation)
            session.raw_debug_enabled = False
            session.raw_debug_state = "off" if disarmed else "unconfirmed_worker_state"
            self._broadcast_session_state(session)

    async def stop_capture(self, capture_id: str) -> Capture:
        """Disarm active raw debug under lock, then stop and flush capture writers."""
        capture = await asyncio.to_thread(self.captures.get, capture_id)
        session = self._session(capture.run_id)
        if (
            session is not None
            and not session.finishing
            and session.run.ended_at is None
        ):
            async with session.debug_control_lock:
                if session.raw_debug_enabled or session.raw_debug_state == "arming":
                    disarmed = await self._send_disarm(
                        session, capture_id, session.raw_debug_generation + 1
                    )
                    session.raw_debug_enabled = False
                    session.raw_debug_state = (
                        "off" if disarmed else "unconfirmed_worker_state"
                    )
        stopped = await asyncio.to_thread(self.captures.stop, capture_id)
        if self._live_analytics is not None and hasattr(
            self._live_analytics, "on_capture_stopped"
        ):
            self._live_analytics.on_capture_stopped(  # type: ignore[attr-defined]
                capture.run_id, capture_id
            )
        if session is not None:
            self._broadcast_session_state(session)
        return stopped

    async def set_capture_raw_debug(self, capture_id: str, enabled: bool) -> Capture:
        """Execute serialized Sink-Ready -> Worker-Apply -> ACK raw-debug toggle."""
        capture = await asyncio.to_thread(self.captures.get, capture_id)
        if capture.status != "recording":
            raise CaptureError("Cannot change raw debug on an inactive recording.")
        session = self._session(capture.run_id)
        if (
            session is None
            or session.finishing
            or session.run.ended_at is not None
            or not session.connected
        ):
            raise CaptureError("An active connected session is required.")
        if (session.run.transport or self.transport) == "libmuse":
            raise CaptureError("Raw BLE debug is unsupported under libmuse.")
        if session.raw_debug_state == "unconfirmed_worker_state":
            raise CaptureError(
                "Worker raw-debug state is unconfirmed; reconnect before re-arming."
            )
        if not hasattr(session.adapter, "send_command"):
            raise CaptureError(
                "Worker adapter does not support runtime control commands."
            )

        async with session.debug_control_lock:
            if (
                session.finishing
                or session.run.ended_at is not None
                or not session.connected
            ):
                raise CaptureError("An active connected session is required.")
            if session.raw_debug_state == "unconfirmed_worker_state":
                raise CaptureError(
                    "Worker raw-debug state is unconfirmed; reconnect before re-arming."
                )
            capture = await asyncio.to_thread(self.captures.get, capture_id)
            if capture.status != "recording":
                raise CaptureError("Capture stopped before raw debug transition.")
            if enabled:
                return await self._arm_raw_debug(session, capture_id)
            return await self._disarm_raw_debug(session, capture_id)

    async def _arm_raw_debug(self, session: _Session, capture_id: str) -> Capture:
        target_gen = session.raw_debug_generation + 1
        session.raw_debug_generation = target_gen
        request_id = uuid4().hex
        # Step 1: parent prepares & binds sink BEFORE sending command to worker.
        self.captures.prepare_debug_sink(capture_id, target_gen)
        session.raw_debug_state = "arming"
        fut: asyncio.Future[DebugControlAckEvent] = (
            asyncio.get_running_loop().create_future()
        )
        session.pending_debug_acks[request_id] = (capture_id, target_gen, True, fut)
        self._broadcast_session_state(session)
        try:
            async with asyncio.timeout(RAW_DEBUG_ACK_TIMEOUT_SEC):
                await session.adapter.send_command(  # type: ignore[attr-defined]
                    {
                        "command": "set_raw_debug",
                        "enabled": True,
                        "capture_id": capture_id,
                        "debug_generation": target_gen,
                        "request_id": request_id,
                    }
                )
                ack = await asyncio.shield(fut)
        except BaseException as error:
            session.pending_debug_acks.pop(request_id, None)
            self.captures.unbind_debug_sink(
                capture_id, target_gen, cleanup_empty_new=True
            )
            await self._reconcile_failed_arm(session, capture_id)
            if isinstance(error, asyncio.CancelledError):
                raise
            if isinstance(error, TimeoutError):
                raise ControlTimeoutError(
                    "Timed out waiting for worker raw-debug enable acknowledgment."
                ) from error
            raise CaptureError("Worker rejected or failed raw-debug arming.") from error

        session.pending_debug_acks.pop(request_id, None)
        if not ack.applied or not ack.enabled:
            self.captures.unbind_debug_sink(
                capture_id, target_gen, cleanup_empty_new=True
            )
            session.raw_debug_state = "off"
            session.raw_debug_enabled = False
            self._broadcast_session_state(session)
            raise CaptureError(ack.reason or "Worker rejected raw debug enable.")
        session.raw_debug_state = "armed_recording"
        session.raw_debug_enabled = True
        self._broadcast_session_state(session)
        return await asyncio.to_thread(self.captures.get, capture_id)

    async def _reconcile_failed_arm(self, session: _Session, capture_id: str) -> None:
        disarmed = await self._send_disarm(
            session, capture_id, session.raw_debug_generation + 1
        )
        if disarmed:
            session.raw_debug_state = "off"
        else:
            session.raw_debug_state = "unconfirmed_worker_state"
        session.raw_debug_enabled = False
        self._broadcast_session_state(session)

    async def _disarm_raw_debug(self, session: _Session, capture_id: str) -> Capture:
        target_gen = session.raw_debug_generation + 1
        session.raw_debug_state = "disarming"
        ok = await self._send_disarm(session, capture_id, target_gen)
        session.raw_debug_enabled = False
        session.raw_debug_state = "off" if ok else "unconfirmed_worker_state"
        self._broadcast_session_state(session)
        if not ok:
            raise ControlTimeoutError(
                "Timed out waiting for worker raw-debug disarm acknowledgment."
            )
        return await asyncio.to_thread(self.captures.get, capture_id)

    async def _send_disarm(
        self, session: _Session, capture_id: str, target_gen: int
    ) -> bool:
        session.raw_debug_generation = max(session.raw_debug_generation, target_gen)
        self.captures.unbind_debug_sink(capture_id, target_gen, cleanup_empty_new=False)
        if (
            not hasattr(session.adapter, "send_command")
            or session.finishing
            or not session.connected
        ):
            session.raw_debug_enabled = False
            session.raw_debug_state = "off"
            return True
        request_id = uuid4().hex
        fut: asyncio.Future[DebugControlAckEvent] = (
            asyncio.get_running_loop().create_future()
        )
        session.pending_debug_acks[request_id] = (capture_id, target_gen, False, fut)
        try:
            async with asyncio.timeout(RAW_DEBUG_ACK_TIMEOUT_SEC):
                await session.adapter.send_command(  # type: ignore[attr-defined]
                    {
                        "command": "set_raw_debug",
                        "enabled": False,
                        "capture_id": capture_id,
                        "debug_generation": target_gen,
                        "request_id": request_id,
                    }
                )
                ack = await asyncio.shield(fut)
            return bool(ack.applied and not ack.enabled)
        except BaseException:
            return False
        finally:
            session.pending_debug_acks.pop(request_id, None)
            session.raw_debug_enabled = False

    async def query_control_status(self, run_id: str) -> ControlCommandAckEvent:
        """Issue rate-limited read-only `v6`/`s` query to an active OpenMuse session."""
        session = self._session(run_id)
        if (
            session is None
            or session.finishing
            or session.run.ended_at is not None
            or not session.connected
        ):
            raise CaptureError("An active connected session is required.")
        if (session.run.transport or self.transport) != "openmuse":
            raise CaptureError(
                "Control status query is only supported on OpenMuse transport."
            )
        if not hasattr(session.adapter, "send_command"):
            raise CaptureError("Worker adapter does not support control queries.")
        now = monotonic()
        if (
            session.last_query_control_monotonic is not None
            and (now - session.last_query_control_monotonic)
            < QUERY_CONTROL_RATE_LIMIT_SEC
        ):
            raise ControlRateLimitError(
                "Control status query rate limit exceeded; wait 5 seconds."
            )
        session.last_query_control_monotonic = now
        request_id = uuid4().hex
        fut: asyncio.Future[ControlCommandAckEvent] = (
            asyncio.get_running_loop().create_future()
        )
        session.pending_control_acks[request_id] = fut
        try:
            await session.adapter.send_command(  # type: ignore[attr-defined]
                {"command": "query_control_status", "request_id": request_id}
            )
            async with asyncio.timeout(RAW_DEBUG_ACK_TIMEOUT_SEC):
                return await asyncio.shield(fut)
        except TimeoutError as error:
            raise ControlTimeoutError(
                "Timed out waiting for control status acknowledgment."
            ) from error
        finally:
            session.pending_control_acks.pop(request_id, None)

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
            raise RunNotFound(f"Unknown run {run_id}")
        return run

    def list_runs(self) -> list[Run]:
        latest = self._latest
        return [
            self.get_run(run.id) if latest and latest.run.id == run.id else run
            for run in self.store.list()
        ]

    async def verify(self, device_id: str | None = None) -> Run:
        """Verify one live session from connect through EEG and disconnect."""
        try:
            if device_id is None:
                devices = await self.scan()
                if len(devices) != 1:
                    raise NativeUnavailable(
                        "Verification requires one discovered device or --device-id."
                    )
                device_id = devices[0].id
            run = self.start_session(device_id)
        except (NativeUnavailable, SessionBusy) as error:
            return await asyncio.to_thread(
                self._finish_run, self._new_run(), "blocked", str(error)
            )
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
                session.stop_failure = "Acquisition verification timed out before EEG."
            return await self.stop_session(run.id)
        return await self.wait_session(run.id)

    def _new_run(self) -> Run:
        if self.transport == "libmuse":
            target = configured_sdk_target()
            sdk_version = target.sdk_version
            source_hash = target.archive_sha256
            transport_version: str | None = target.sdk_version
        elif self.transport == "openmuse":
            sdk_version = OPENMUSE_VERSION
            source_hash = OPENMUSE_COMMIT
            transport_version = OPENMUSE_VERSION
        else:
            sdk_version = OPENMUSE_VERSION
            source_hash = OPENMUSE_COMMIT
            transport_version = None
        return Run(
            id=uuid4().hex,
            sdk_version=sdk_version,
            kind="session",
            status="running",
            started_at=datetime.now(UTC),
            source_hash=source_hash,
            transport=self.transport,
            transport_version=transport_version,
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
        if self._live_analytics is not None and hasattr(self._live_analytics, "close"):
            await asyncio.to_thread(self._live_analytics.close, 2.0)  # type: ignore[attr-defined]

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
            raise NativeUnavailable("Acquisition preparation timed out.") from error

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
        raw_task: asyncio.Task[None] | None = None
        try:
            await asyncio.to_thread(self.store.save, session.run)
            await self._prepare_adapter(session.adapter)
            session.prepared.set()
            if hasattr(session.adapter, "raw_debug_events"):
                raw_task = asyncio.create_task(self._consume_raw_debug(session))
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
            message = "The native worker failed."
        finally:
            session.prepared.set()
            session.finishing = True
            session.raw_debug_enabled = False
            session.raw_debug_state = "off"
            self._fail_pending_acks(session)
            await self._cancel_raw_task(raw_task)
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
                if self._session_end_observer is not None:
                    with suppress(Exception):
                        self._session_end_observer(session.run.id)
                self._broadcast_session_state(session)
                session.notify()
        return session.run

    def _fail_pending_acks(self, session: _Session) -> None:
        for _, _, _, fut in list(session.pending_debug_acks.values()):
            if not fut.done():
                fut.set_exception(CaptureError("Session ended before debug ACK."))
        session.pending_debug_acks.clear()
        for fut in list(session.pending_control_acks.values()):
            if not fut.done():
                fut.set_exception(CaptureError("Session ended before control ACK."))
        session.pending_control_acks.clear()

    async def _cancel_raw_task(self, raw_task: asyncio.Task[None] | None) -> None:
        if raw_task is None:
            return
        raw_task.cancel()
        try:
            await raw_task
        except asyncio.CancelledError:
            return
        except Exception:
            return

    async def _consume_raw_debug(self, session: _Session) -> None:
        async for raw_event in session.adapter.raw_debug_events():  # type: ignore[attr-defined]
            self._observe_raw_debug(session, raw_event)

    def _observe_raw_debug(self, session: _Session, event: RawDebugEvent) -> None:
        if (
            not session.raw_debug_enabled
            or session.raw_debug_state != "armed_recording"
            or event.debug_generation != session.raw_debug_generation
            or self.captures.by_run.get(session.run.id) != event.capture_id
        ):
            return
        obs_sec = event.observed_monotonic_sec
        if not self.captures.offer_raw_debug(event, observed_monotonic_sec=obs_sec):
            return
        for obs_id, (observer, include_raw) in list(self._telemetry_observers.items()):
            if not include_raw:
                continue
            try:
                observer.on_telemetry_event(session.run.id, obs_sec, event)
            except Exception:
                self._observer_error_counts[obs_id] = (
                    self._observer_error_counts.get(obs_id, 0) + 1
                )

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
        raw_obs = getattr(event, "observed_monotonic_sec", None)
        obs = float(raw_obs) if isinstance(raw_obs, (int, float)) else monotonic()
        self._handle_ack_or_control(session, event, obs)
        self._update_stream_state(session, event, obs)
        self._route_essential_event(session, event, obs)
        self._dispatch_telemetry_event(session, obs, event)
        if event.type in LEGACY_EVENT_TYPES:
            session.retained.append(event)
            session.notify()
        if event.type == "error":
            raise ProtocolError(acquisition_error_message(event))
        if event.type == "connection" and event.state == "disconnected":
            if not session.packets:
                raise ProtocolError("The device disconnected before EEG arrived.")
            return True
        return False

    def _route_essential_event(
        self, session: _Session, event: NativeEvent, obs: float
    ) -> None:
        if event.type == "connection" and event.state != "scanning":
            if event.device_id != session.device_id:
                raise ProtocolError("Native worker reported a different device.")
            if event.state == "connected":
                session.connected = True
                self._broadcast_session_state(session)
        elif event.type == "eeg":
            if len(event.channels) > 4:  # noqa: PLR2004
                raise ProtocolError("Primary EEG event exceeds four-channel contract")
            if not session.connected:
                raise ProtocolError(
                    "EEG arrived before the connection was established."
                )
            session.packets += 1
            self.captures.offer(session.run.id, event, observed_monotonic_sec=obs)
            self._notify_eeg_observer(session.run.id, event)
        elif event.type in {
            "aux_eeg",
            "optics",
            "imu",
            "battery",
            "control",
            "drl_ref",
        }:
            self.captures.offer_telemetry(
                session.run.id, event, observed_monotonic_sec=obs
            )
        elif event.type == "discontinuity":
            self.captures.record_discontinuity(session.run.id, event)

    def _handle_ack_or_control(
        self, session: _Session, event: NativeEvent, obs_sec: float
    ) -> None:
        if event.type == "debug_control_ack":
            entry = session.pending_debug_acks.get(event.request_id)
            if entry is not None:
                exp_cap, exp_gen, exp_en, fut = entry
                matches = (
                    event.capture_id == exp_cap
                    and event.debug_generation == exp_gen
                    and (not event.applied or event.enabled == exp_en)
                )
                if matches and not fut.done():
                    fut.set_result(event)
                    return
            session.stale_acks_ignored += 1
        elif event.type == "control_command_ack":
            fut = session.pending_control_acks.get(event.request_id)
            if fut is not None and not fut.done():
                fut.set_result(event)
            else:
                session.stale_acks_ignored += 1
        elif event.type == "control" and event.parse_status == "ok":
            session.handshake_snapshot = event.allowlisted
            if event.allowlisted.preset is not None:
                session.preset = event.allowlisted.preset
            session.stream_last_observed["control"] = obs_sec

    def _update_stream_state(
        self, session: _Session, event: NativeEvent, obs_sec: float
    ) -> None:
        key = event.type
        if key not in session.stream_states:
            return
        session.stream_last_observed[key] = obs_sec
        if (
            key == "drl_ref"
            and getattr(event, "status", None) == "undecoded_pending_spec"
        ):
            session.stream_states[key] = "undecoded_pending_spec"
        else:
            session.stream_states[key] = "live_unvalidated"

    def _dispatch_telemetry_event(
        self, session: _Session, obs_sec: float, event: NativeEvent
    ) -> None:
        if isinstance(event, RawDebugEvent):
            return
        for obs_id, (observer, _) in list(self._telemetry_observers.items()):
            try:
                observer.on_telemetry_event(session.run.id, obs_sec, event)
            except Exception:
                self._observer_error_counts[obs_id] = (
                    self._observer_error_counts.get(obs_id, 0) + 1
                )
