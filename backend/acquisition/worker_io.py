"""Bounded dual-lane JSON-line output and multi-command stdin for workers.

Capability: Athena acquisition / worker IPC (`CAPTURE-AND-PRIVACY-CONTRACT.md`).
Implements single dequeue-time wire `sequence` assignment, draining `essential_queue`
before `raw_debug_queue`, pre-sequence raw-debug overflow discarding, terminal
raw-debug clearing, and non-closing stdin control commands (`set_raw_debug`,
`query_control_status`) alongside `stop`/`disconnect`.
Related: openmuse_worker.py, openmuse_session.py, macos_native.py, protocol.py.
"""

from __future__ import annotations

import asyncio
import json
import os
from contextlib import suppress
from time import monotonic

from pydantic import TypeAdapter, ValidationError

from backend.acquisition.protocol import NativeEvent, ProtocolError

CONTROL_BYTES = 4096
DEFAULT_ESSENTIAL_QUEUE_LIMIT = 1024
DEFAULT_RAW_DEBUG_QUEUE_LIMIT = 256
DEFAULT_RAW_DEBUG_MAX_BYTES = 512 * 1024
RAW_DROP_LOG_INTERVAL_SEC = 5.0


class Output:
    """Dual-lane nonblocking stdout protocol writer with dequeue-time sequencing."""

    def __init__(
        self,
        sdk_version: str,
        descriptor: int = 1,
        *,
        essential_limit: int = DEFAULT_ESSENTIAL_QUEUE_LIMIT,
        raw_debug_limit: int = DEFAULT_RAW_DEBUG_QUEUE_LIMIT,
        raw_debug_max_bytes: int = DEFAULT_RAW_DEBUG_MAX_BYTES,
    ) -> None:
        self.sdk_version = sdk_version
        self.descriptor = descriptor
        self.sequence = 0
        self.essential_queue: asyncio.Queue[dict[str, object]] = asyncio.Queue(
            essential_limit
        )
        # Preserve attribute alias for callers checking queue size, while run()
        # prioritizes essential_queue strictly before raw_debug_queue.
        self.queue = self.essential_queue
        self.raw_debug_queue: asyncio.Queue[tuple[int, dict[str, object]]] = (
            asyncio.Queue(raw_debug_limit)
        )
        self.raw_debug_max_bytes = raw_debug_max_bytes
        self._raw_debug_queued_bytes = 0
        self.worker_raw_debug_dropped_count = 0
        self._last_drop_log_sec: float | None = None
        self._terminal_enqueued = False
        self._wakeup = asyncio.Event()
        self.event_type: TypeAdapter[NativeEvent] = TypeAdapter(NativeEvent)
        os.set_blocking(descriptor, False)

    def offer(self, kind: str, /, **payload: object) -> None:
        """Validate payload without advancing sequence, then route by priority."""
        candidate: dict[str, object] = {
            "schema_version": 1,
            "sdk_version": self.sdk_version,
            "sequence": 0,
            "transport": "openmuse",
            "type": kind,
            **payload,
        }
        try:
            validated = self.event_type.validate_python(candidate)
        except ValidationError as error:
            raise ProtocolError("Worker generated an invalid native event.") from error

        if kind == "raw_debug":
            self._offer_raw_debug(candidate, len(validated.model_dump_json()))
            return

        if (
            kind == "connection" and payload.get("state") == "disconnected"
        ) or kind == "error":
            self._terminal_enqueued = True
            self._discard_raw_debug_queue()

        try:
            self.essential_queue.put_nowait(candidate)
        except asyncio.QueueFull as error:
            raise ProtocolError(
                "OpenMuse essential output exceeded the bounded queue."
            ) from error
        self._wakeup.set()

    def _offer_raw_debug(self, candidate: dict[str, object], approx_bytes: int) -> None:
        if (
            self._terminal_enqueued
            or self.raw_debug_queue.full()
            or (self._raw_debug_queued_bytes + approx_bytes) > self.raw_debug_max_bytes
        ):
            self._record_raw_drop()
            return
        self.raw_debug_queue.put_nowait((approx_bytes, candidate))
        self._raw_debug_queued_bytes += approx_bytes
        self._wakeup.set()

    def _record_raw_drop(self) -> None:
        self.worker_raw_debug_dropped_count += 1
        now = monotonic()
        if (
            not self._terminal_enqueued
            and (
                self._last_drop_log_sec is None
                or (now - self._last_drop_log_sec) >= RAW_DROP_LOG_INTERVAL_SEC
            )
            and not self.essential_queue.full()
        ):
            self._last_drop_log_sec = now
            self.essential_queue.put_nowait(
                {
                    "schema_version": 1,
                    "sdk_version": self.sdk_version,
                    "sequence": 0,
                    "transport": "openmuse",
                    "type": "log",
                    "message": "Raw BLE debug queue overflowed; raw frames dropped.",
                }
            )
            self._wakeup.set()

    def _discard_raw_debug_queue(self) -> None:
        while not self.raw_debug_queue.empty():
            with suppress(asyncio.QueueEmpty):
                self.raw_debug_queue.get_nowait()
                self.raw_debug_queue.task_done()
                self.worker_raw_debug_dropped_count += 1
        self._raw_debug_queued_bytes = 0

    def _dequeue_next(self) -> tuple[dict[str, object], asyncio.Queue[object]] | None:
        if not self.essential_queue.empty():
            return self.essential_queue.get_nowait(), self.essential_queue  # type: ignore[return-value]
        if not self.raw_debug_queue.empty():
            approx_bytes, item = self.raw_debug_queue.get_nowait()
            self._raw_debug_queued_bytes = max(
                0, self._raw_debug_queued_bytes - approx_bytes
            )
            return item, self.raw_debug_queue  # type: ignore[return-value]
        return None

    async def run(self) -> None:
        """Drain essential events first and assign wire `sequence` at dequeue."""
        while True:
            dequeued = self._dequeue_next()
            if dequeued is None:
                self._wakeup.clear()
                if self.essential_queue.empty() and self.raw_debug_queue.empty():
                    await self._wakeup.wait()
                continue
            item, source_queue = dequeued
            try:
                item["sequence"] = self.sequence
                self.sequence += 1
                event = self.event_type.validate_python(item)
                data = (event.model_dump_json() + "\n").encode("utf-8")
                await self._write(data)
            finally:
                source_queue.task_done()

    async def _write(self, data: bytes) -> None:
        loop = asyncio.get_running_loop()
        while data:
            try:
                count = os.write(self.descriptor, data)
                if count == 0:
                    raise BrokenPipeError("Worker output closed")
                data = data[count:]
            except BlockingIOError:
                ready: asyncio.Future[None] = loop.create_future()

                def writable(ready: asyncio.Future[None] = ready) -> None:
                    if not ready.done():
                        ready.set_result(None)

                loop.add_writer(self.descriptor, writable)
                try:
                    await ready
                finally:
                    loop.remove_writer(self.descriptor)

    async def drain(self) -> None:
        async with asyncio.timeout(2):
            await self.essential_queue.join()
            await self.raw_debug_queue.join()


class Controls:
    """Cancellable POSIX stdin reader supporting terminal and non-terminal commands."""

    def __init__(self, descriptor: int = 0) -> None:
        self.descriptor = descriptor
        self.stop = asyncio.Event()
        self.invalid = False
        self.buffer = b""
        self.commands: asyncio.Queue[dict[str, object]] = asyncio.Queue(64)

    def start(self) -> None:
        asyncio.get_running_loop().add_reader(self.descriptor, self._read)

    def close(self) -> None:
        asyncio.get_running_loop().remove_reader(self.descriptor)

    def _read(self) -> None:
        try:
            data = os.read(self.descriptor, CONTROL_BYTES)
            self.buffer += data
            if len(self.buffer) > CONTROL_BYTES:
                raise ValueError("oversized")
            while b"\n" in self.buffer:
                line, self.buffer = self.buffer.split(b"\n", 1)
                if self._handle_line(line):
                    return
            if not data:
                if self.buffer:
                    raise ValueError("truncated")
                self.stop.set()
                self.close()
        except (OSError, ValueError):
            self.invalid = True
            self.stop.set()
            with suppress(OSError):
                self.close()

    def _handle_line(self, line: bytes) -> bool:
        command = json.loads(line)
        if not isinstance(command, dict):
            raise ValueError("invalid")
        if command in ({"command": "stop"}, {"command": "disconnect"}):
            self.stop.set()
            self.close()
            return True
        if _is_valid_runtime_command(command):
            if self.commands.full():
                raise ValueError("command_overflow")
            self.commands.put_nowait(command)
            return False
        raise ValueError("invalid")


def _is_valid_runtime_command(command: dict[object, object]) -> bool:
    name = command.get("command")
    if name == "set_raw_debug":
        return (
            set(command)
            == {"command", "enabled", "capture_id", "debug_generation", "request_id"}
            and isinstance(command.get("enabled"), bool)
            and isinstance(command.get("capture_id"), str)
            and bool(command["capture_id"])
            and type(command.get("debug_generation")) is int
            and command["debug_generation"] >= 1  # type: ignore[operator]
            and isinstance(command.get("request_id"), str)
            and bool(command["request_id"])
        )
    if name == "query_control_status":
        return (
            set(command) == {"command", "request_id"}
            and isinstance(command.get("request_id"), str)
            and bool(command["request_id"])
        )
    return False
