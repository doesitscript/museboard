"""Pinned vendor parser/encoder + our lifecycle/protocol; only BLE is simulated.

Capability: Athena acquisition. First-party synthetic integration tests using
real pinned OpenMuse parser/encoder; upstream test ideas are adapted, not copied.
Sources/revisions: docs/testing/UPSTREAM-INTEGRATION-REVIEW.md.
Related implementation/run map: docs/CAPABILITY-MAP.md#athena-acquisition.
"""

import asyncio
import os
from contextlib import suppress
from types import SimpleNamespace

import pytest

from backend.acquisition import openmuse_client as client
from backend.acquisition.openmuse_packets import PacketDecoder
from backend.acquisition.openmuse_session import CONTROL, DATA, run_session
from backend.acquisition.protocol import EegEvent, EventDecoder
from backend.acquisition.worker_io import Output
from backend.tests.acquisition.athena_fixtures import RAW_VALUES, eeg_notification


class SyntheticGatt:
    def __init__(self, stop):
        self.is_connected = False
        self.services = SimpleNamespace(get_characteristic=lambda _: object())
        self.callbacks = {}
        self.writes = []
        self.closed_notifications = []
        self.stop = stop
        self.streaming = False

    async def connect(self):
        self.is_connected = True

    async def start_notify(self, uuid, receive):
        self.callbacks[uuid] = receive

    async def write_gatt_char(self, uuid, data, *, response):
        self.writes.append((uuid, data, response))
        if data == b"\x03L1\n":
            self.streaming = True
        if self.streaming and data == b"\x02s\n":
            self.callbacks[DATA[0]](None, bytearray(eeg_notification()))
            self.stop.set()

    async def stop_notify(self, uuid):
        self.closed_notifications.append(uuid)

    async def disconnect(self):
        self.is_connected = False


def test_athena_commands_notifications_decoder_and_cleanup_work_together(monkeypatch):
    async def exercise():
        stop = asyncio.Event()
        gatt = SyntheticGatt(stop)
        monkeypatch.setattr(client, "BleakClient", lambda *_args, **_kwargs: gatt)
        connection = client.BleakConnection("synthetic-athena")
        read, write = os.pipe()
        try:
            output = Output("8.0.5", write)
            writer = asyncio.create_task(output.run())
            try:
                await run_session(
                    connection,
                    PacketDecoder(client.decode),
                    output,
                    stop,
                    "synthetic-athena",
                )
                await output.drain()
            finally:
                writer.cancel()
                with suppress(asyncio.CancelledError):
                    await writer
            decoder = EventDecoder("8.0.5", "openmuse")
            raw_bytes = os.read(read, 65536)
            frames = [
                decoder.decode(line.decode("utf-8")) for line in raw_bytes.splitlines()
            ]
            samples = [event for event in frames if isinstance(event, EegEvent)]
            assert len(samples) == 2
            assert samples[0].channels == ["TP9", "AF7", "AF8", "TP10"]
            assert samples[0].values == pytest.approx(
                [value * 1450 / 16383 for value in RAW_VALUES[:4]], abs=0.0001
            )
            assert [sample.timestamp_us for sample in samples] == [0, 3906]
            assert all(
                sample.timestamp_source == "sample-relative" for sample in samples
            )
            assert frames[-1].type == "connection"
            assert frames[-1].state == "disconnected"
            assert [data for _, data, _ in gatt.writes] == [
                b"\x03v6\n",
                b"\x02s\n",
                b"\x02h\n",
                b"\x06p1041\n",
                b"\x02s\n",
                b"\x06dc001\n",
                b"\x06dc001\n",
                b"\x03L1\n",
                b"\x02s\n",
                b"\x02h\n",
            ]
            assert all(
                uuid == CONTROL and response is False
                for uuid, _, response in gatt.writes
            )
            assert gatt.closed_notifications == [CONTROL, *DATA]
            assert not gatt.is_connected
        finally:
            os.close(read)
            os.close(write)

    asyncio.run(exercise())


def test_concatenated_four_and_eight_channel_packets_keep_primary_mapping():
    decoder = PacketDecoder(client.decode)
    samples = decoder.feed(
        DATA[0], eeg_notification() + eeg_notification(tag=0x11, index=8)
    )
    assert len(samples) == 6
    assert all(len(sample.values) == 4 for sample in samples)
    assert samples[1].values == pytest.approx(
        [value * 1450 / 16383 for value in RAW_VALUES[8:12]], abs=0.0001
    )
    assert samples[3].values == pytest.approx(
        [value * 1450 / 16383 for value in RAW_VALUES[4:8]], abs=0.0001
    )
    assert [sample.timestamp_us for sample in samples] == sorted(
        {sample.timestamp_us for sample in samples}
    )


def test_truncated_notification_does_not_fabricate_eeg_and_next_valid_frame_decodes():
    decoder = PacketDecoder(client.decode)
    assert decoder.feed(DATA[0], eeg_notification()[:-1]) == []
    decoded = decoder.feed(DATA[0], eeg_notification(index=8))
    assert len(decoded) == 2
    # The current clock counts decoded samples; this does NOT prove loss detection.
    assert decoded[0].timestamp_us == 0
