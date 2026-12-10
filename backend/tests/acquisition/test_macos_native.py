"""Synthetic TODO N18 tests for NativeAdapter side-channel raw debug and commands."""

from __future__ import annotations

import asyncio
import sys
from pathlib import Path

from backend.acquisition.platforms.macos_native import NativeAdapter
from backend.acquisition.protocol import RawDebugEvent


def test_native_adapter_splits_raw_debug_after_strict_wire_decode(tmp_path: Path):
    script = tmp_path / "fake_worker.py"
    script.write_text(
        """
import json, sys, time
from datetime import datetime, timezone

def emit(seq, kind, **extra):
    payload = {
        "schema_version": 1,
        "sdk_version": "0.1.8",
        "sequence": seq,
        "transport": "openmuse",
        "type": kind,
        **extra,
    }
    sys.stdout.write(json.dumps(payload) + "\\n")
    sys.stdout.flush()

now = datetime.now(timezone.utc).isoformat()
emit(0, "connection", state="connecting", device_id="dev1")
emit(1, "connection", state="connected", device_id="dev1")
emit(
    2,
    "raw_debug",
    capture_id="c1",
    debug_generation=1,
    characteristic_uuid="273e0013",
    payload_hex="abcd",
    payload_len=2,
    observed_monotonic_sec=1.0,
    host_utc=now,
)
emit(3, "eeg", timestamp_us=0, timestamp_source="sample-relative",
     channels=["TP9", "AF7", "AF8", "TP10"], values=[1.0, 2.0, 3.0, 4.0])
line = sys.stdin.readline()
cmd = json.loads(line)
if cmd["command"] == "set_raw_debug":
    emit(4, "debug_control_ack", request_id=cmd["request_id"],
         capture_id=cmd["capture_id"], debug_generation=cmd["debug_generation"],
         enabled=cmd["enabled"], applied=True, reason=None)
stop_line = sys.stdin.readline()
emit(5, "connection", state="disconnected", device_id="dev1")
""",
        encoding="utf-8",
    )

    async def exercise_events() -> None:
        adapter = NativeAdapter(
            "0.1.8",
            lambda: (sys.executable, str(script)),
            tmp_path / "hw2.lock",
            timeout=2.0,
            transport="openmuse",
        )
        essential_seen = []
        raw_seen: list[RawDebugEvent] = []

        async def collect_raw() -> None:
            async for item in adapter.raw_debug_events():
                raw_seen.append(item)

        raw_task = asyncio.create_task(collect_raw())
        async for ev in adapter.events("dev1"):
            essential_seen.append(ev)
            if ev.type == "eeg":
                await adapter.send_command(
                    {
                        "command": "set_raw_debug",
                        "enabled": True,
                        "capture_id": "c1",
                        "debug_generation": 1,
                        "request_id": "req-1",
                    }
                )
            elif ev.type == "debug_control_ack":
                await adapter.disconnect()
        await asyncio.wait_for(raw_task, 2.0)
        assert all(not isinstance(ev, RawDebugEvent) for ev in essential_seen)
        assert [ev.sequence for ev in essential_seen] == [0, 1, 3, 4, 5]
        assert len(raw_seen) == 1
        assert raw_seen[0].sequence == 2

    asyncio.run(exercise_events())
