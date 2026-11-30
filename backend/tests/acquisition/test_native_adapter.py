"""Exercise actual pipes/process exit/locking with explicit test-only children."""

import asyncio
import fcntl
import sys
from pathlib import Path

import pytest

from backend.acquisition.platforms import macos_native
from backend.acquisition.platforms.macos_native import NativeAdapter
from backend.acquisition.protocol import ConnectionEvent, EegEvent, ProtocolError


def child(tmp_path: Path, body: str):
    script = tmp_path / "fixture_worker.py"
    script.write_text(
        "import json, sys, time\n"
        "sdk='8.0.5'\n"
        "def emit(kind, sequence, **fields):\n"
        " data=dict(schema_version=1, sdk_version=sdk, sequence=sequence)\n"
        " data.update(type=kind, **fields)\n"
        " print(json.dumps(data), flush=True)\n" + body
    )
    return lambda: (sys.executable, str(script))


def test_scan_reads_devices_and_reaps_child(tmp_path):
    async def exercise():
        adapter = NativeAdapter(
            "8.0.5",
            child(
                tmp_path,
                "emit('devices',0,devices=[dict(id='fixture',name='Test device')])\n",
            ),
            tmp_path / "lease",
        )
        devices = await adapter.scan()
        assert [device.id for device in devices] == ["fixture"]
        await adapter.stop()
        await adapter.stop()

    asyncio.run(exercise())


def test_stream_waits_for_successful_exit_before_terminal_callback(tmp_path):
    async def exercise():
        adapter = NativeAdapter(
            "8.0.5",
            child(
                tmp_path,
                "emit('connection',0,state='connected',device_id='fixture')\n"
                "emit('eeg',1,timestamp_us=42,channels=['EEG1'],values=[11])\n"
                "command=json.loads(sys.stdin.readline())\n"
                "assert command['command']=='disconnect'\n"
                "emit('connection',2,state='disconnected',device_id='fixture')\n",
            ),
            tmp_path / "lease",
        )
        stream = adapter.events("fixture")
        assert isinstance(await anext(stream), ConnectionEvent)
        assert isinstance(await anext(stream), EegEvent)
        await adapter.disconnect()
        terminal = await anext(stream)
        assert isinstance(terminal, ConnectionEvent)
        assert terminal.state == "disconnected"
        await stream.aclose()
        await adapter.stop()

    asyncio.run(exercise())


def test_nonzero_after_disconnected_cannot_be_reported_as_success(tmp_path):
    async def exercise():
        adapter = NativeAdapter(
            "8.0.5",
            child(
                tmp_path,
                "emit('connection',0,state='disconnected',device_id='fixture')\nsys.exit(9)\n",
            ),
            tmp_path / "lease",
        )
        stream = adapter.events("fixture")
        with pytest.raises(ProtocolError, match="exit|failed"):
            await anext(stream)
        await adapter.stop()

    asyncio.run(exercise())


@pytest.mark.parametrize(
    "body",
    [
        "print('bad payload',flush=True)\n",
        "print('x'*100001,flush=True)\n",
        "sys.stdout.write('{');sys.stdout.flush()\n",
    ],
)
def test_invalid_stream_is_rejected_without_echoing_payload(tmp_path, body):
    async def exercise():
        adapter = NativeAdapter("8.0.5", child(tmp_path, body), tmp_path / "lease")
        with pytest.raises(ProtocolError) as captured:
            await anext(adapter.events("fixture"))
        assert "bad payload" not in str(captured.value)
        await adapter.stop()

    asyncio.run(exercise())


def test_lock_covers_all_versions_until_hung_child_is_reaped(tmp_path):
    async def exercise():
        command = child(
            tmp_path,
            "emit('connection',0,state='connecting',device_id='fixture')\ntime.sleep(60)\n",
        )
        first = NativeAdapter("8.0.5", command, tmp_path / "lease", timeout=0.05)
        stream = first.events("fixture")
        await anext(stream)
        second = NativeAdapter("8.0.5", command, tmp_path / "lease", timeout=0.05)
        with pytest.raises(ProtocolError, match="owns|busy|lease"):
            await second.scan()
        await asyncio.wait_for(first.stop(), 1)
        await stream.aclose()
        replacement = NativeAdapter(
            "8.0.5",
            child(tmp_path, "emit('devices',0,devices=[])\n"),
            tmp_path / "lease",
            timeout=0.1,
        )
        assert await replacement.scan() == []

    asyncio.run(exercise())


def test_a_separate_process_cannot_claim_an_active_native_lease(tmp_path):
    async def exercise():
        lease = tmp_path / "lease"
        adapter = NativeAdapter(
            "8.0.5",
            child(
                tmp_path,
                "emit('connection',0,state='connecting',device_id='fixture')\ntime.sleep(60)\n",
            ),
            lease,
            timeout=0.1,
        )
        stream = adapter.events("fixture")
        await anext(stream)
        probe = (
            "import fcntl,sys\n"
            "with open(sys.argv[1],'a') as lease:\n"
            " try: fcntl.flock(lease,fcntl.LOCK_EX|fcntl.LOCK_NB)\n"
            " except BlockingIOError: sys.exit(0)\n"
            " sys.exit(1)\n"
        )
        try:
            process = await asyncio.create_subprocess_exec(
                sys.executable, "-c", probe, str(lease)
            )
            assert await process.wait() == 0
        finally:
            await adapter.stop()
            await stream.aclose()

    asyncio.run(exercise())


def test_stop_keeps_lease_while_spawn_has_created_but_not_published_child(
    tmp_path, monkeypatch
):
    async def exercise():
        spawned = asyncio.Event()
        release = asyncio.Event()
        original = asyncio.create_subprocess_exec

        async def delayed(*args, **kwargs):
            process = await original(*args, **kwargs)
            spawned.set()
            await release.wait()
            return process

        monkeypatch.setattr(macos_native.asyncio, "create_subprocess_exec", delayed)
        lease = tmp_path / "lease"
        adapter = NativeAdapter(
            "8.0.5",
            child(
                tmp_path,
                "emit('connection',0,state='connecting',device_id='fixture')\ntime.sleep(60)\n",
            ),
            lease,
            timeout=0.05,
        )
        stream = adapter.events("fixture")
        initial = asyncio.create_task(anext(stream))
        await spawned.wait()
        stopping = asyncio.create_task(adapter.stop())
        await asyncio.sleep(0.02)
        try:
            with lease.open("a") as contender, pytest.raises(BlockingIOError):
                fcntl.flock(contender, fcntl.LOCK_EX | fcntl.LOCK_NB)
        finally:
            release.set()
            await asyncio.gather(initial, stopping, return_exceptions=True)
            await adapter.stop()
            await stream.aclose()

    asyncio.run(exercise())


def test_stop_reaps_a_worker_that_ignores_term_and_fills_stdout(tmp_path, monkeypatch):
    async def exercise():
        captured = []
        original = asyncio.create_subprocess_exec

        async def capture(*args, **kwargs):
            process = await original(*args, **kwargs)
            captured.append(process)
            return process

        monkeypatch.setattr(macos_native.asyncio, "create_subprocess_exec", capture)
        command = child(
            tmp_path,
            "import signal\n"
            "signal.signal(signal.SIGTERM,signal.SIG_IGN)\n"
            "emit('connection',0,state='connecting',device_id='fixture')\n"
            "sys.stdout.write('x'*2000000);sys.stdout.flush()\n"
            "time.sleep(60)\n",
        )
        adapter = NativeAdapter("8.0.5", command, tmp_path / "lease", timeout=0.05)
        stream = adapter.events("fixture")
        await anext(stream)
        await asyncio.sleep(0.05)
        try:
            await asyncio.wait_for(adapter.stop(), 0.8)
            assert captured[0].returncode is not None
        finally:
            process = captured[0]
            if process.returncode is None:
                process.kill()
            if process.stdout is not None:
                while await process.stdout.read(4096):
                    pass
            await process.wait()
            await adapter.stop()
            await stream.aclose()

    asyncio.run(exercise())


def test_valid_burst_uses_bounded_backpressure_without_losing_events(tmp_path):
    async def exercise():
        command = child(
            tmp_path,
            "emit('connection',0,state='connected',device_id='fixture')\n"
            "for sequence in range(1,151):\n"
            " emit('eeg',sequence,timestamp_us=sequence,"
            "channels=['EEG1'],values=[11])\n"
            "emit('connection',151,state='disconnected',device_id='fixture')\n",
        )
        adapter = NativeAdapter("8.0.5", command, tmp_path / "lease")
        events = [event async for event in adapter.events("fixture")]
        assert len(events) == 152
        assert [event.sequence for event in events] == list(range(152))

    asyncio.run(exercise())
