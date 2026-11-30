"""Loopback-only Playwright backend with scripted hardware and private storage."""

import asyncio
import json
import math
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import uvicorn
from fastapi import FastAPI

from backend.acquisition.api import create_app
from backend.acquisition.platforms.base import HostInfo
from backend.acquisition.protocol import Device, EventDecoder
from backend.acquisition.runtime import RuntimeReadiness
from backend.acquisition.service import PROJECT_ROOT
from backend.tests.acquisition.session_fixtures import (
    CONNECTED,
    DEVICE_ID,
    DISCONNECTED,
    EEG,
    SDK,
    ScriptedAdapter,
)


class BrowserFixtureAdapter(ScriptedAdapter):
    async def scan(self) -> list[Device]:
        return [
            Device(id=DEVICE_ID, name="Fixture Muse"),
            Device(id="fixture-drop", name="Fixture Muse dropout scenario"),
            Device(id="fixture-capture", name="Fixture Muse recording scenario"),
            Device(id="fixture-observations", name="Fixture Muse observation review"),
        ]

    async def events(self, device_id):
        # TODO N18 (live): repeat this recording scenario against a real MS-03.
        # This synthetic waveform belongs to the isolated browser fixture.
        if device_id in {"fixture-capture", "fixture-observations"}:
            observations = device_id == "fixture-observations"
            decoder = EventDecoder(SDK)
            sequence = 0
            while True:
                envelope = {
                    "schema_version": 1,
                    "sdk_version": SDK,
                    "sequence": sequence,
                }
                if sequence == 0 or self.waiting.is_set():
                    payload = {
                        "type": "connection",
                        "state": "connected" if sequence == 0 else "disconnected",
                        "device_id": device_id,
                    }
                else:
                    sample_seconds = sequence / 256
                    payload = {
                        "type": "eeg",
                        "timestamp_us": (
                            round(sample_seconds * 1_000_000)
                            if observations
                            else sequence * 3906
                        ),
                        "timestamp_source": "sample-relative",
                        "channels": ["TP9", "AF7", "AF8", "TP10"],
                        "values": (
                            [
                                math.sin(math.tau * frequency * sample_seconds)
                                for frequency in (10, 20, 10, 20)
                            ]
                            if observations
                            else [math.sin(sequence / 10)] * 4
                        ),
                    }

                yield decoder.decode(json.dumps({**envelope, **payload}))
                if payload.get("state") == "disconnected":
                    return
                sequence += 1
                await asyncio.sleep(0.001 if observations else 0.01)
        if device_id == "fixture-drop":
            self.messages = (
                CONNECTED.replace(DEVICE_ID, device_id),
                EEG,
                '{"type":"error","message":"OpenMuse Bluetooth connection was lost."}',
            )
            self.transport = "openmuse"
            self.idle = False
            self.after_idle = None
        async for event in super().events(device_id):
            yield event


def scripted_adapter() -> ScriptedAdapter:
    return BrowserFixtureAdapter(CONNECTED, EEG, idle=True, after_idle=DISCONNECTED)


def main() -> None:
    output = PROJECT_ROOT / ".artifacts/e2e"
    output.mkdir(parents=True, exist_ok=True)
    workspace = TemporaryDirectory(dir=output)
    with workspace as temporary:
        root = Path(temporary)
        app = create_app(
            database=root / "test.sqlite", adapter_factory=scripted_adapter
        )
        service_lifespan = app.router.lifespan_context

        @asynccontextmanager
        async def fixture_lifespan(application: FastAPI) -> AsyncIterator[None]:
            try:
                async with service_lifespan(application):
                    yield
            finally:
                workspace.cleanup()

        app.router.lifespan_context = fixture_lifespan
        with (
            patch(
                "backend.acquisition.service.probe_host",
                return_value=HostInfo("Darwin", "arm64"),
            ),
            patch(
                "backend.acquisition.service.runtime_readiness",
                return_value=RuntimeReadiness("ready", (), "scripted"),
            ),
        ):
            uvicorn.run(app, host="127.0.0.1", port=8001, ws="websockets-sansio")


if __name__ == "__main__":
    main()
