"""Deterministic adapter used only in service and API tests."""

import asyncio
from collections.abc import AsyncGenerator

from backend.labs.protocol import Device, EventDecoder, NativeEvent

DEVICE_ID = "fixture-muse"
SDK = "8.0.9"
CASE_ID = f"macos-{SDK}"
CONNECTED = f'{{"type":"connection","state":"connected","device_id":"{DEVICE_ID}"}}'
DISCONNECTED = (
    f'{{"type":"connection","state":"disconnected","device_id":"{DEVICE_ID}"}}'
)
EEG = '{"type":"eeg","timestamp_us":7,"channels":["TP9"],"values":[23.5]}'


# TODO N18 (live): validate the companion recording workflow on MS-03.
# This adapter remains synthetic for repeatable automated tests.
class ScriptedAdapter:
    def __init__(
        self,
        *messages: str,
        idle: bool = False,
        after_idle: str | None = None,
        transport: str = "libmuse",
    ) -> None:
        self.messages = messages
        self.idle = idle
        self.after_idle = after_idle
        self.transport = transport
        self.open_connections = 0
        self.stops = 0
        self.waiting = asyncio.Event()

    async def prepare(self) -> None:
        # This test-only adapter has no native build inputs.
        return None

    async def scan(self) -> list[Device]:
        return [Device(id=DEVICE_ID, name="Fixture Muse")]

    async def events(self, device_id: str) -> AsyncGenerator[NativeEvent, None]:
        self.open_connections += 1
        decoder = EventDecoder(SDK, self.transport)

        def event(index: int, message: str) -> NativeEvent:
            envelope = (
                f'{{"schema_version":1,"sdk_version":"{SDK}",'
                f'"transport":"{self.transport}","sequence":{index},'
            )
            return decoder.decode(envelope + message.removeprefix("{"))

        for index, message in enumerate(self.messages):
            yield event(index, message)
        if self.idle:
            await self.waiting.wait()
        if self.after_idle is not None:
            yield event(len(self.messages), self.after_idle)

    async def disconnect(self) -> None:
        self.waiting.set()

    async def stop(self) -> None:
        self.open_connections = 0
        self.stops += 1
        self.waiting.set()
