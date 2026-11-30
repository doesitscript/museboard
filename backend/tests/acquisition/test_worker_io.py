"""Real OS pipes exercise bounded output and stdin cancellation without BLE."""

import asyncio
import json
import os
from contextlib import suppress

import pytest

from backend.acquisition.protocol import ProtocolError
from backend.acquisition.worker_io import Controls, Output


@pytest.mark.parametrize(
    ("command", "invalid"),
    [
        (b'{"command":"disconnect"}\n', False),
        (b'{"command":"stop"}\n', False),
        (b"", False),
        (b'{"command":"unsupported"}\n', True),
        (b"partial", True),
        (b"x" * 4100, True),
    ],
)
def test_control_pipe_handles_shutdown_eof_and_invalid_commands(command, invalid):
    async def exercise():
        read, write = os.pipe()
        controls = Controls(read)
        try:
            controls.start()
            if command:
                os.write(write, command)
            os.close(write)
            await asyncio.wait_for(controls.stop.wait(), 1)
            assert controls.invalid is invalid
        finally:
            controls.close()
            os.close(read)

    asyncio.run(exercise())


def test_output_stream_preserves_transport_and_order_in_real_pipe():
    async def exercise():
        read, write = os.pipe()
        output = Output("8.0.5", write)
        writer = asyncio.create_task(output.run())
        try:
            output.offer("devices", devices=[])
            output.offer("log", message="fixture")
            await output.drain()
            frames = [json.loads(line) for line in os.read(read, 4096).splitlines()]
            assert [item["sequence"] for item in frames] == [0, 1]
            assert all(item["transport"] == "openmuse" for item in frames)
        finally:
            writer.cancel()
            with suppress(asyncio.CancelledError):
                await writer
            os.close(read)
            os.close(write)

    asyncio.run(exercise())


def test_slow_output_has_a_limit_and_does_not_hang_shutdown():
    async def exercise():
        read, write = os.pipe()
        output = Output("8.0.5", write)
        try:
            for _ in range(256):
                output.offer("log", message="fixture")
            with pytest.raises(ProtocolError, match="bounded queue"):
                output.offer("log", message="overflow")
            # Fill the actual OS pipe, then cancel a blocked write. The event-loop
            # writer registration must be removed; no background thread survives.
            with suppress(BlockingIOError):
                while True:
                    os.write(write, b"x" * 4096)
            blocked = asyncio.create_task(output._write(b"pending"))
            await asyncio.sleep(0.01)
            blocked.cancel()
            with pytest.raises(asyncio.CancelledError):
                await asyncio.wait_for(blocked, 1)
        finally:
            os.close(read)
            os.close(write)

    asyncio.run(exercise())


def test_broken_output_pipe_surfaces_failure():
    async def exercise():
        read, write = os.pipe()
        os.close(read)
        try:
            with pytest.raises(BrokenPipeError):
                await Output("8.0.5", write)._write(b"fixture")
        finally:
            os.close(write)

    asyncio.run(exercise())
