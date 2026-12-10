"""Native worker ownership, bounded protocol queues, and verified process exit."""

import asyncio
import json
from collections.abc import AsyncGenerator, Callable
from contextlib import suppress
from pathlib import Path

from backend.acquisition.platforms.hardware_lease import (
    claim_hardware,
    release_hardware,
)
from backend.acquisition.protocol import (
    MAX_EVENT_BYTES,
    ConnectionEvent,
    Device,
    DevicesEvent,
    ErrorEvent,
    EventDecoder,
    NativeEvent,
    ProtocolError,
    RawDebugEvent,
)

RAW_DEBUG_QUEUE_LIMIT = 256
ESSENTIAL_QUEUE_LIMIT = 1024
CONTROL_COMMAND_BYTES = 4096


class NativeAdapter:
    """One worker per operation, with one pipe reader and one cleanup owner."""

    def __init__(
        self,
        sdk_version: str,
        command: Callable[[], tuple[str, ...]],
        lock_path: Path,
        *,
        timeout: float = 3,
        transport: str = "libmuse",
    ) -> None:
        self.sdk_version = sdk_version
        self.command = command
        self.lock_path = lock_path
        self.timeout = timeout
        self._command_args: tuple[str, ...] | None = None
        self._preparing = asyncio.Lock()
        self._process: asyncio.subprocess.Process | None = None
        self._startup: asyncio.Task[asyncio.subprocess.Process] | None = None
        self._lease: int | None = None
        self._stdout_task: asyncio.Task[None] | None = None
        self._stderr_task: asyncio.Task[None] | None = None
        self._stop_task: asyncio.Task[None] | None = None
        self._stop_requested = False
        self._queue: asyncio.Queue[NativeEvent | ProtocolError | None] = asyncio.Queue(
            ESSENTIAL_QUEUE_LIMIT
        )
        self._raw_debug_queue: asyncio.Queue[RawDebugEvent | None] = asyncio.Queue(
            RAW_DEBUG_QUEUE_LIMIT
        )
        self.adapter_raw_debug_dropped_count = 0
        self._eof = asyncio.Event()
        self._failure: ProtocolError | None = None
        self._decoder = EventDecoder(sdk_version, transport)

    def _claim(self) -> None:
        self._lease = claim_hardware(self.lock_path)

    def _release(self) -> None:
        if self._lease is not None:
            release_hardware(self._lease)
            self._lease = None

    async def prepare(self) -> None:
        """Verify/build before the service starts its Bluetooth progress deadline."""
        async with self._preparing:
            if self._stop_requested:
                raise ProtocolError("Native preparation was stopped.")
            if self._command_args is None:
                # TODO: If preparation needs a hard cancellation deadline, move
                # verification/compiler work into an owned subprocess. Cancelling
                # to_thread stops the async wait but may leave cache work running;
                # _start still refuses to launch hardware after stop was requested.
                self._command_args = await asyncio.to_thread(self.command)

    async def _start(self, *arguments: str) -> None:
        await self.prepare()
        command = self._command_args
        if self._stop_requested or command is None:
            raise ProtocolError("Native startup was stopped.")
        self._claim()
        # No await between claiming and registering startup. Shutdown joins this
        # task even if the OS child exists before its Process object is returned.
        self._startup = asyncio.create_task(
            asyncio.create_subprocess_exec(
                *command,
                "--sdk-version",
                self.sdk_version,
                *arguments,
                stdin=asyncio.subprocess.PIPE,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE,
                limit=MAX_EVENT_BYTES + 1,
                pass_fds=(self._lease,) if self._lease is not None else (),
            )
        )
        try:
            self._adopt(await asyncio.shield(self._startup))
        except OSError as error:
            raise ProtocolError("The native worker could not be launched.") from error
        if self._stop_requested:
            raise ProtocolError("Native startup was stopped.")

    def _adopt(self, process: asyncio.subprocess.Process) -> None:
        if self._process is None:
            self._process = process
            self._stdout_task = asyncio.create_task(self._read_stdout())
            self._stderr_task = asyncio.create_task(self._drain_stderr())

    def _worker(self) -> asyncio.subprocess.Process:
        if self._process is None:
            raise ProtocolError("The native worker is unavailable.")
        return self._process

    async def _drain_stderr(self) -> None:
        reader = self._worker().stderr
        if reader is not None:
            # O(1) retention; raw diagnostics may contain private payloads.
            while await reader.read(4096):
                pass

    def _fail(self, message: str) -> None:
        self._failure = ProtocolError(message)
        while not self._queue.empty():
            self._queue.get_nowait()
        self._queue.put_nowait(self._failure)

    async def _offer(self, event: NativeEvent | None) -> None:
        if not self._stop_requested:
            # Normal bursts wait for the consumer instead of dropping valid data.
            await self._queue.put(event)

    async def _read_stdout(self) -> None:
        reader = self._worker().stdout
        try:
            if reader is None:
                self._fail("The native worker has no event pipe.")
                return
            while True:
                if self._stop_requested or self._failure is not None:
                    # Sole reader keeps draining during shutdown, so full OS pipe
                    # buffers cannot strand Process.wait() after terminate/kill.
                    if not await reader.read(4096):
                        break
                    continue
                try:
                    line = await reader.readline()
                    if not line:
                        break
                    if not line.endswith(b"\n"):
                        self._fail("Truncated native event frame.")
                        continue
                    event = self._decoder.decode(line.decode("utf-8"))
                    if isinstance(event, RawDebugEvent):
                        self._enqueue_raw_debug(event)
                    else:
                        await self._offer(event)
                except (UnicodeError, ValueError):
                    self._fail("Invalid or oversized native event frame.")
            if self._failure is None:
                await self._offer(None)
        finally:
            self._close_raw_debug_queue()
            self._eof.set()

    def _enqueue_raw_debug(self, event: RawDebugEvent) -> None:
        if self._stop_requested:
            return
        try:
            self._raw_debug_queue.put_nowait(event)
        except asyncio.QueueFull:
            self.adapter_raw_debug_dropped_count += 1

    def _close_raw_debug_queue(self) -> None:
        if self._raw_debug_queue.full():
            with suppress(asyncio.QueueEmpty):
                self._raw_debug_queue.get_nowait()
                self.adapter_raw_debug_dropped_count += 1
        with suppress(asyncio.QueueFull):
            self._raw_debug_queue.put_nowait(None)

    async def raw_debug_events(self) -> AsyncGenerator[RawDebugEvent, None]:
        """Yield side-channel raw BLE frames off `_queue`."""
        while True:
            item = await self._raw_debug_queue.get()
            if item is None:
                return
            yield item

    async def send_command(self, payload: dict[str, object]) -> None:
        """Write a bounded runtime JSON control command while keeping stdin open."""
        worker = self._worker()
        if worker.stdin is None or worker.returncode is not None:
            raise ProtocolError("The native worker cannot accept control commands.")
        encoded = (json.dumps(payload, separators=(",", ":")) + "\n").encode("utf-8")
        if len(encoded) > CONTROL_COMMAND_BYTES:
            raise ProtocolError("Control command exceeds size limit.")
        try:
            async with asyncio.timeout(self.timeout):
                worker.stdin.write(encoded)
                await worker.stdin.drain()
        except (OSError, TimeoutError) as error:
            raise ProtocolError(
                "The native control command could not finish."
            ) from error

    async def _next(self) -> NativeEvent | None:
        event = await self._queue.get()
        if isinstance(event, ProtocolError):
            raise event
        return event

    async def _successful_exit(self, *, terminal: bool = False) -> None:
        try:
            async with asyncio.timeout(self.timeout):
                await self._eof.wait()
                code = await self._worker().wait()
        except TimeoutError as error:
            raise ProtocolError(
                "The native worker did not exit after its result."
            ) from error
        if self._failure is not None:
            raise self._failure
        if code != 0:
            raise ProtocolError(f"The native worker failed with exit code {code}.")
        if terminal:
            while not self._queue.empty():
                if self._queue.get_nowait() is not None:
                    raise ProtocolError("Unexpected event after native disconnect.")

    async def scan(self) -> list[Device]:
        devices: list[Device] | None = None
        try:
            await self._start("scan", "--seconds", "5")
            async with asyncio.timeout(5 + self.timeout):
                while (event := await self._next()) is not None:
                    if isinstance(event, ErrorEvent):
                        raise ProtocolError(event.message)
                    if isinstance(event, DevicesEvent):
                        devices = event.devices
                await self._successful_exit()
            if devices is None:
                raise ProtocolError("The native scan exited without a device snapshot.")
            return devices
        finally:
            await self.stop()

    async def events(self, device_id: str) -> AsyncGenerator[NativeEvent, None]:
        try:
            await self._start("connect", "--device-id", device_id)
            while (event := await self._next()) is not None:
                if isinstance(event, ConnectionEvent) and event.state == "disconnected":
                    await self._successful_exit(terminal=True)
                    yield event
                    return
                yield event
            await self._successful_exit()
            raise ProtocolError("The native worker exited without disconnecting.")
        finally:
            await self.stop()

    async def disconnect(self) -> None:
        worker = self._worker()
        if worker.returncode == 0:
            return
        if worker.stdin is None or worker.returncode is not None:
            raise ProtocolError("The native worker cannot accept disconnect.")
        try:
            async with asyncio.timeout(self.timeout):
                worker.stdin.write(b'{"command":"disconnect"}\n')
                await worker.stdin.drain()
        except (OSError, TimeoutError) as error:
            raise ProtocolError(
                "The native disconnect command could not finish."
            ) from error

    async def _wait(self, worker: asyncio.subprocess.Process) -> bool:
        try:
            await asyncio.wait_for(worker.wait(), self.timeout)
        except TimeoutError:
            return False
        return True

    async def _shutdown(self) -> None:
        if self._startup is not None:
            try:
                self._adopt(await asyncio.shield(self._startup))
            except OSError:
                self._release()
                return
        worker = self._process
        if worker is not None:
            if worker.stdin is not None:
                with suppress(OSError, TimeoutError):
                    worker.stdin.write(b'{"command":"stop"}\n')
                    await asyncio.wait_for(worker.stdin.drain(), self.timeout)
                worker.stdin.close()
            if worker.returncode is None and not await self._wait(worker):
                with suppress(ProcessLookupError):
                    worker.terminate()
                if not await self._wait(worker):
                    with suppress(ProcessLookupError):
                        worker.kill()
                    await asyncio.wait_for(worker.wait(), self.timeout)
            for task in (self._stdout_task, self._stderr_task):
                if task is not None:
                    await asyncio.wait_for(asyncio.shield(task), self.timeout)
        # Ownership is retained if cleanup above fails or is still joining spawn.
        self._release()

    async def stop(self) -> None:
        """One session-owned cleanup task survives cancellation of its callers."""
        self._stop_requested = True
        if self._stop_task is None:
            # Free a producer blocked in bounded put and wake a pending consumer.
            while not self._queue.empty():
                self._queue.get_nowait()
            self._queue.put_nowait(ProtocolError("The native worker was stopped."))
            self._stop_task = asyncio.create_task(self._shutdown())
        await asyncio.shield(self._stop_task)
