import asyncio

import numpy as np
import pytest

from backend.acquisition.openmuse_packets import PacketDecoder
from backend.acquisition.openmuse_session import CONTROL, DATA, run_session
from backend.acquisition.protocol import ProtocolError


class FakeConnection:
    def __init__(self, *, fail_command=False, delay=False, fail_close=False):
        self.calls = []
        self.lost = asyncio.Event()
        self.fail_command = fail_command
        self.delay = delay
        self.fail_close = fail_close

    async def connect(self):
        self.calls.append("connect")
        if self.delay:
            await asyncio.sleep(10)

    async def subscribe(self, uuid, receive):
        self.calls.append(uuid)
        if uuid == DATA[0]:
            receive(b"packet")

    async def command(self, token):
        self.calls.append(token)
        if self.fail_command:
            raise ProtocolError("command failed")

    async def close(self):
        self.calls.append("close")
        if self.fail_close:
            raise ProtocolError("close failed")


class Events:
    def __init__(self, stop):
        self.stop = stop
        self.events = []

    def offer(self, kind, /, **payload):
        self.events.append((kind, payload))
        if kind == "eeg":
            asyncio.get_running_loop().call_later(1.5, self.stop.set)


def decoder():
    return PacketDecoder(
        lambda _: {"EEG": [{"data": np.ones((2, 8)), "n_channels": 8, "n_samples": 2}]}
    )


def test_real_lifecycle_contract_initializes_streams_then_confirms_cleanup():
    async def exercise():
        stop = asyncio.Event()
        connection = FakeConnection()
        sink = Events(stop)
        await run_session(connection, decoder(), sink, stop, "fixture")
        assert connection.calls.index(CONTROL) < connection.calls.index(DATA[0])
        assert "p1041" in connection.calls
        assert connection.calls.count("dc001") == 2
        assert connection.calls[-2:] == ["h", "close"]
        assert [p["state"] for k, p in sink.events if k == "connection"] == [
            "connecting",
            "connected",
            "disconnected",
        ]
        assert len([1 for kind, _ in sink.events if kind == "eeg"]) == 2

    asyncio.run(exercise())


@pytest.mark.parametrize(
    ("option", "message"),
    [("fail_command", "command failed"), ("fail_close", "close failed")],
)
def test_command_and_cleanup_failures_are_not_reported_as_success(option, message):
    async def exercise():
        stop = asyncio.Event()
        connection = FakeConnection(**{option: True})
        sink = Events(stop)
        with pytest.raises(ProtocolError, match=message):
            await run_session(connection, decoder(), sink, stop, "fixture")
        assert connection.calls[-1] == "close"
        assert not any(p.get("state") == "disconnected" for _, p in sink.events)

    asyncio.run(exercise())


def test_stop_during_connection_joins_startup_before_cleanup():
    async def exercise():
        stop = asyncio.Event()
        connection = FakeConnection(delay=True)
        sink = Events(stop)
        task = asyncio.create_task(
            run_session(connection, decoder(), sink, stop, "fixture")
        )
        await asyncio.sleep(0.02)
        stop.set()
        await asyncio.wait_for(task, 1)
        assert connection.calls == ["connect", "close"]

    asyncio.run(exercise())


def test_unexpected_radio_loss_fails_and_still_closes_transport():
    async def exercise():
        stop = asyncio.Event()
        connection = FakeConnection()
        sink = Events(stop)
        task = asyncio.create_task(
            run_session(connection, decoder(), sink, stop, "fixture")
        )
        await asyncio.sleep(0.02)
        connection.lost.set()
        with pytest.raises(ProtocolError, match="connection was lost"):
            await task
        assert connection.calls[-1] == "close"
        assert not any(p.get("state") == "disconnected" for _, p in sink.events)

    asyncio.run(exercise())


def test_invalid_notification_fails_instead_of_keeping_a_dead_stream_open():
    async def exercise():
        stop = asyncio.Event()
        connection = FakeConnection()
        sink = Events(stop)
        invalid = PacketDecoder(lambda _: {"EEG": "invalid"})
        with pytest.raises(ProtocolError, match="Invalid OpenMuse EEG"):
            await run_session(connection, invalid, sink, stop, "fixture")
        assert connection.calls[-1] == "close"

    asyncio.run(exercise())
