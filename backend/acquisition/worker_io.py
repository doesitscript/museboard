"""Bounded JSON-line output and cancellable POSIX stdin for acquisition workers."""

import asyncio
import json
import os
from contextlib import suppress

from pydantic import TypeAdapter

from backend.acquisition.protocol import NativeEvent, ProtocolError

CONTROL_BYTES = 4096


class Output:
    def __init__(self, sdk_version: str, descriptor: int = 1) -> None:
        self.sdk_version = sdk_version
        self.descriptor = descriptor
        self.sequence = 0
        self.queue: asyncio.Queue[bytes] = asyncio.Queue(256)
        self.event_type = TypeAdapter(NativeEvent)
        os.set_blocking(descriptor, False)

    def offer(self, kind: str, **payload: object) -> None:
        event = self.event_type.validate_python(
            {
                "schema_version": 1,
                "sdk_version": self.sdk_version,
                "sequence": self.sequence,
                "transport": "openmuse",
                "type": kind,
                **payload,
            }
        )
        self.sequence += 1
        try:
            self.queue.put_nowait((event.model_dump_json() + "\n").encode())
        except asyncio.QueueFull as error:
            raise ProtocolError(
                "OpenMuse output exceeded the bounded queue."
            ) from error

    async def run(self) -> None:
        while True:
            data = await self.queue.get()
            try:
                await self._write(data)
            finally:
                self.queue.task_done()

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
            await self.queue.join()


class Controls:
    def __init__(self, descriptor: int = 0) -> None:
        self.descriptor = descriptor
        self.stop = asyncio.Event()
        self.invalid = False
        self.buffer = b""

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
            if b"\n" in self.buffer:
                line, self.buffer = self.buffer.split(b"\n", 1)
                command = json.loads(line)
                if command not in ({"command": "stop"}, {"command": "disconnect"}):
                    raise ValueError("invalid")
                self.stop.set()
                self.close()
            elif not data:
                if self.buffer:
                    raise ValueError("truncated")
                self.stop.set()
                self.close()
        except (OSError, ValueError):
            self.invalid = True
            self.stop.set()
            with suppress(OSError):
                self.close()
