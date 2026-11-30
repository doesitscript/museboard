"""N10's opt-in loopback service: real API/SQLite, synthetic four-channel EEG."""

import asyncio
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import uvicorn

from backend.acquisition.api import create_app
from backend.acquisition.protocol import ConnectionEvent, Device, EegEvent
from backend.acquisition.runtime import OPENMUSE_VERSION, RuntimeReadiness


class ContinuousFixture:
    def __init__(self):
        self.done = asyncio.Event()

    async def prepare(self):
        pass

    async def scan(self):
        return [Device(id="synthetic-n10", name="Synthetic Muse N10")]

    async def events(self, device_id):
        fields = {"schema_version": 1, "sdk_version": OPENMUSE_VERSION}
        yield ConnectionEvent(
            **fields,
            sequence=0,
            type="connection",
            state="connected",
            device_id=device_id,
        )
        index = 1
        while not self.done.is_set():
            yield EegEvent(
                **fields,
                sequence=index,
                type="eeg",
                timestamp_us=index * 10_000,
                channels=["TP9", "AF7", "AF8", "TP10"],
                values=[1, 2, 3, 4],
            )
            index += 1
            await asyncio.sleep(0.01)
        yield ConnectionEvent(
            **fields,
            sequence=index,
            type="connection",
            state="disconnected",
            device_id=device_id,
        )

    async def disconnect(self):
        self.done.set()

    async def stop(self):
        self.done.set()


def main():
    with TemporaryDirectory(prefix="museboard-n10-") as folder:
        app = create_app(
            database=Path(folder) / "n10.sqlite",
            adapter_factory=ContinuousFixture,
        )
        with patch(
            "backend.acquisition.service.runtime_readiness",
            return_value=RuntimeReadiness("ready", (), "scripted"),
        ):
            uvicorn.run(app, host="127.0.0.1", port=8010, ws="websockets-sansio")


if __name__ == "__main__":
    main()
