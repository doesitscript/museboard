"""Mock only the BLE boundary; exercise strict cleanup and Athena checks."""

import asyncio
from types import SimpleNamespace
from unittest.mock import AsyncMock

import pytest

from backend.acquisition import openmuse_client as client
from backend.acquisition.openmuse_session import DATA
from backend.acquisition.protocol import ProtocolError


def fixture_client(monkeypatch, *, connected=True, characteristic=True):
    fake = SimpleNamespace(
        connect=AsyncMock(),
        disconnect=AsyncMock(),
        start_notify=AsyncMock(),
        stop_notify=AsyncMock(),
        is_connected=connected,
        services=SimpleNamespace(
            get_characteristic=lambda _: object() if characteristic else None
        ),
    )
    monkeypatch.setattr(client, "BleakClient", lambda *_args, **_kwargs: fake)
    return client.BleakConnection("fixture"), fake


def test_discovery_filters_names_without_claiming_protocol_compatibility(monkeypatch):
    async def exercise():
        scanner = AsyncMock(
            return_value=[
                SimpleNamespace(name="Muse Fixture", address="1"),
                SimpleNamespace(name=None, address="2"),
                SimpleNamespace(name="other", address="3"),
            ]
        )
        monkeypatch.setattr(client.BleakScanner, "discover", scanner)
        assert [device.id for device in await client.discover(1)] == ["1"]

    asyncio.run(exercise())


@pytest.mark.parametrize(
    ("connected", "characteristic", "message"),
    [(False, True, "establish"), (True, False, "characteristics")],
)
def test_connection_requires_an_actual_athena_interface(
    monkeypatch, connected, characteristic, message
):
    async def exercise():
        connection, _ = fixture_client(
            monkeypatch, connected=connected, characteristic=characteristic
        )
        with pytest.raises(ProtocolError, match=message):
            await connection.connect()

    asyncio.run(exercise())


def test_notification_cleanup_failure_still_disconnects(monkeypatch):
    async def exercise():
        connection, fake = fixture_client(monkeypatch)
        await connection.connect()
        received = []
        await connection.subscribe(DATA[0], received.append)
        callback = fake.start_notify.call_args.args[1]
        callback(None, bytearray(b"fixture"))
        assert received == [b"fixture"]
        fake.stop_notify.side_effect = RuntimeError("private details")

        async def disconnected():
            fake.is_connected = False

        fake.disconnect.side_effect = disconnected
        with pytest.raises(ProtocolError, match="cleanup failed"):
            await connection.close()
        fake.disconnect.assert_awaited_once()

    asyncio.run(exercise())


def test_vendor_command_failure_is_observable_and_sanitized(monkeypatch):
    async def exercise():
        connection, _ = fixture_client(monkeypatch)
        monkeypatch.setattr(
            client.MuseS,
            "send_command",
            AsyncMock(side_effect=RuntimeError("private details")),
        )
        with pytest.raises(ProtocolError, match="^OpenMuse command write failed.$"):
            await connection.command("v6")

    asyncio.run(exercise())


def test_unlocked_vendor_version_is_rejected(monkeypatch):
    monkeypatch.setattr(client, "openmuse_available", lambda: False)
    with pytest.raises(ProtocolError, match="locked"):
        client.verify_package()
