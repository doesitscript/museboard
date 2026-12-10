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


def test_controls_keep_stdin_open_for_runtime_commands():
    async def exercise():
        read, write = os.pipe()
        controls = Controls(read)
        try:
            controls.start()
            os.write(
                write,
                b'{"command":"set_raw_debug","enabled":true,"capture_id":"cap1",'
                b'"debug_generation":1,"request_id":"req1"}\n'
                b'{"command":"query_control_status","request_id":"req2"}\n',
            )
            cmd1 = await asyncio.wait_for(controls.commands.get(), 1)
            cmd2 = await asyncio.wait_for(controls.commands.get(), 1)
            assert cmd1["command"] == "set_raw_debug"
            assert cmd2["command"] == "query_control_status"
            assert not controls.stop.is_set()
            assert not controls.invalid
            os.write(write, b'{"command":"stop"}\n')
            await asyncio.wait_for(controls.stop.wait(), 1)
            assert not controls.invalid
        finally:
            controls.close()
            os.close(read)
            os.close(write)

    asyncio.run(exercise())


def test_output_priority_sequencing_raw_drops_and_terminal_discard():
    async def exercise():
        from datetime import UTC, datetime  # noqa: PLC0415

        read, write = os.pipe()
        output = Output("0.1.8", write, essential_limit=16, raw_debug_limit=2)
        now = datetime.now(UTC)
        # Queue essential, raw_debug (3 frames -> 3rd drops pre-sequence), essential ACK
        output.offer("log", message="first")
        output.offer(
            "raw_debug",
            capture_id="c1",
            debug_generation=1,
            characteristic_uuid="273e0013",
            payload_hex="aa",
            payload_len=1,
            observed_monotonic_sec=1.0,
            host_utc=now,
        )
        output.offer(
            "raw_debug",
            capture_id="c1",
            debug_generation=1,
            characteristic_uuid="273e0013",
            payload_hex="bb",
            payload_len=1,
            observed_monotonic_sec=1.1,
            host_utc=now,
        )
        output.offer(
            "raw_debug",
            capture_id="c1",
            debug_generation=1,
            characteristic_uuid="273e0013",
            payload_hex="cc",
            payload_len=1,
            observed_monotonic_sec=1.2,
            host_utc=now,
        )
        output.offer(
            "debug_control_ack",
            request_id="r1",
            capture_id="c1",
            debug_generation=1,
            enabled=True,
            applied=True,
        )
        assert output.worker_raw_debug_dropped_count == 1

        writer = asyncio.create_task(output.run())
        try:
            await output.drain()
            frames = [json.loads(line) for line in os.read(read, 65536).splitlines()]
            assert [f["sequence"] for f in frames] == list(range(len(frames)))
            types = [f["type"] for f in frames]
            # Essential log + ACK drain strictly before raw_debug frames (no 0,2,1)
            assert types.index("debug_control_ack") < types.index("raw_debug")
            assert types.count("raw_debug") == 2

            # Terminal disconnected immediately discards queued raw_debug frames
            output.offer(
                "raw_debug",
                capture_id="c1",
                debug_generation=1,
                characteristic_uuid="273e0013",
                payload_hex="dd",
                payload_len=1,
                observed_monotonic_sec=1.3,
                host_utc=now,
            )
            output.offer("connection", state="disconnected", device_id="dev1")
            await output.drain()
            tail = [json.loads(line) for line in os.read(read, 65536).splitlines()]
            assert [f["type"] for f in tail] == ["connection"]
            assert output.worker_raw_debug_dropped_count == 2
        finally:
            writer.cancel()
            with suppress(asyncio.CancelledError):
                await writer
            os.close(read)
            os.close(write)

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
            for _ in range(1024):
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
