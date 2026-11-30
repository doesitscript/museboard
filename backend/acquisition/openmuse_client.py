"""Concrete Bleak/OpenMuse boundary; vendor operations stay in the worker.

Capability: Athena acquisition. First-party Bleak/OpenMuse adapter.
Calls OpenMuse muse.py/decode.py at a9be252188321e269537eabf609bc207be293f8c:
https://github.com/DominiqueMakowski/OpenMuse
Related: openmuse_session.py, openmuse_packets.py, openmuse_worker.py.
Replacement boundary and run checks: docs/CAPABILITY-MAP.md#athena-acquisition.
"""

import asyncio
from collections.abc import Callable

from bleak import BleakClient, BleakScanner
from OpenMuse.decode import parse_message
from OpenMuse.muse import MuseS

from backend.acquisition.openmuse_session import CONTROL, DATA
from backend.acquisition.protocol import Device, ProtocolError
from backend.acquisition.runtime import openmuse_available


def verify_package() -> None:
    if not openmuse_available():
        raise ProtocolError(
            "Install the locked OpenMuse version with uv sync --locked."
        )


def decode(message: str) -> object:
    return parse_message(message)


async def discover(seconds: float) -> list[Device]:
    found = await BleakScanner.discover(timeout=seconds)
    return [
        Device(id=device.address, name=device.name)
        for device in found
        if device.name
        and any(part in device.name.lower() for part in ("muse", "athena", "ms-03"))
    ]


class BleakConnection:
    def __init__(self, device_id: str) -> None:
        self.lost = asyncio.Event()
        self.client = BleakClient(
            device_id, timeout=15, disconnected_callback=lambda _: self.lost.set()
        )
        self.subscribed: list[str] = []

    async def connect(self) -> None:
        try:
            await self.client.connect()
            if not self.client.is_connected:
                raise ProtocolError(
                    "OpenMuse could not establish a Bluetooth connection."
                )
            if any(
                self.client.services.get_characteristic(uuid) is None
                for uuid in (CONTROL, *DATA)
            ):
                raise ProtocolError(
                    "The headband does not expose the required Athena characteristics."
                )
        except ProtocolError:
            raise
        except Exception as error:
            raise ProtocolError(
                "OpenMuse Bluetooth connection failed. Check power and permissions."
            ) from error

    async def subscribe(self, uuid: str, receive: Callable[[bytes], None]) -> None:
        try:
            await self.client.start_notify(
                uuid, lambda _sender, data: receive(bytes(data))
            )
            self.subscribed.append(uuid)
        except Exception as error:
            raise ProtocolError(
                "OpenMuse could not subscribe to required notifications."
            ) from error

    async def command(self, token: str) -> None:
        try:
            await MuseS.send_command(self.client, token, verbose=False)
        except Exception as error:
            raise ProtocolError("OpenMuse command write failed.") from error

    async def close(self) -> None:
        failed = False
        if self.client.is_connected:
            try:
                for uuid in self.subscribed:
                    try:
                        await self.client.stop_notify(uuid)
                    except Exception:
                        failed = True
            finally:
                await self.client.disconnect()
        self.subscribed.clear()
        if failed or self.client.is_connected:
            raise ProtocolError("OpenMuse notification/disconnect cleanup failed.")
