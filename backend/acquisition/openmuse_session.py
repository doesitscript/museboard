"""Async Athena session lifecycle, independent of the BLE implementation.

Capability: Athena acquisition. First-party lifecycle; handshake/characteristics
adapted from OpenMuse muse.py at a9be252188321e269537eabf609bc207be293f8c:
https://github.com/DominiqueMakowski/OpenMuse
Related: openmuse_client.py (BLE), openmuse_packets.py (samples), worker protocol.
Replacement boundary and run checks: docs/CAPABILITY-MAP.md#athena-acquisition.
"""

import asyncio
from collections.abc import Callable
from typing import Protocol

from backend.acquisition.openmuse_packets import PacketDecoder
from backend.acquisition.protocol import ProtocolError

CONTROL = "273e0001-4c4d-454d-96be-f03bac821358"
DATA = ("273e0013-4c4d-454d-96be-f03bac821358", "273e0014-4c4d-454d-96be-f03bac821358")


class Connection(Protocol):
    lost: asyncio.Event

    async def connect(self) -> None: ...
    async def subscribe(self, uuid: str, receive: Callable[[bytes], None]) -> None: ...
    async def command(self, token: str) -> None: ...
    async def close(self) -> None: ...


class Sink(Protocol):
    def offer(self, kind: str, **payload: object) -> None: ...


async def run_session(
    connection: Connection,
    decoder: PacketDecoder,
    sink: Sink,
    stop: asyncio.Event,
    device_id: str,
) -> None:
    await _Session(connection, decoder, sink, stop, device_id).run()


class _Session:
    def __init__(
        self,
        connection: Connection,
        decoder: PacketDecoder,
        sink: Sink,
        stop: asyncio.Event,
        device_id: str,
    ) -> None:
        self.connection = connection
        self.decoder = decoder
        self.sink = sink
        self.stop = stop
        self.device_id = device_id
        self.connected = False
        self.first = asyncio.Event()
        self.failure: asyncio.Future[ProtocolError] = (
            asyncio.get_running_loop().create_future()
        )

    def receive(self, uuid: str, payload: bytes) -> None:
        if self.stop.is_set() or self.failure.done():
            return
        try:
            for sample in self.decoder.feed(uuid, payload):
                self.sink.offer(
                    "eeg",
                    timestamp_us=sample.timestamp_us,
                    timestamp_source="sample-relative",
                    channels=["TP9", "AF7", "AF8", "TP10"],
                    values=list(sample.values),
                )
                self.first.set()
        except ProtocolError as error:
            self.failure.set_result(error)
        except Exception:
            self.failure.set_result(ProtocolError("OpenMuse decoder callback failed."))

    async def acquire(self) -> None:
        self.sink.offer("connection", state="connecting", device_id=self.device_id)
        await self.connection.connect()
        self.connected = True
        self.sink.offer("connection", state="connected", device_id=self.device_id)
        await self.connection.subscribe(CONTROL, lambda _: None)
        for uuid in DATA:
            await self.connection.subscribe(
                uuid, lambda data, uuid=uuid: self.receive(uuid, data)
            )
        # Pinned OpenMuse's Athena startup order, with strict command failures.
        # Its convenience initializer suppresses some failures; we keep those
        # observable and prove readiness by receiving actual decoded EEG.
        for token, delay in [
            ("v6", 0.2),
            ("s", 0.2),
            ("h", 0.2),
            ("p1041", 0.2),
            ("s", 0.2),
            ("dc001", 0.05),
            ("dc001", 0.1),
            ("L1", 0.3),
            ("s", 0.2),
        ]:
            await self.connection.command(token)
            await asyncio.sleep(delay)
        try:
            await asyncio.wait_for(self.first.wait(), 10)
        except TimeoutError as error:
            raise ProtocolError(
                "OpenMuse connected but received no decoded EEG."
            ) from error
        await self.stop.wait()

    async def cleanup(self) -> None:
        async with asyncio.timeout(6):
            try:
                if self.connected and not self.connection.lost.is_set():
                    await self.connection.command("h")
                    await asyncio.sleep(0.2)
            finally:
                await self.connection.close()

    async def run(self) -> None:
        if self.stop.is_set():
            return
        acquire = asyncio.create_task(self.acquire())
        stopped = asyncio.create_task(self.stop.wait())
        lost = asyncio.create_task(self.connection.lost.wait())
        tasks = (acquire, stopped, lost)
        try:
            await asyncio.wait(
                (*tasks, self.failure), return_when=asyncio.FIRST_COMPLETED
            )
            if self.failure.done():
                raise self.failure.result()
            if lost.done() and not self.stop.is_set():
                raise ProtocolError("OpenMuse Bluetooth connection was lost.")
            if acquire.done():
                await acquire
        finally:
            for task in tasks:
                task.cancel()
            await asyncio.gather(*tasks, return_exceptions=True)
            self.failure.cancel()
            await self.cleanup()
        self.sink.offer("connection", state="disconnected", device_id=self.device_id)
