# ruff: noqa: S101
"""TODO N18: isolate synthetic factory/async/service/capture costs without remediation.

These unpaced and short paced diagnostic cases NEVER qualify the full benchmark.
Every service case uses the same finite plan and drains it completely.
"""

from __future__ import annotations

import argparse
import asyncio
import json
import os
import time
from pathlib import Path
from tempfile import TemporaryDirectory

from backend.tests.telemetry_admin.benchmark import (
    PacedAdapter,
    event_for,
    preflight_factories,
    provenance,
    schedule,
    service_trial,
)
from backend.tests.telemetry_admin.benchmark_accounting import planned_entries


async def iterator_capacity() -> dict:
    adapter = PacedAdapter("B", 1)
    adapter.paced = False
    adapter.raw_enabled = False
    adapter.raw_done.set()
    adapter.ready.set()
    adapter.acks.put_nowait(None)
    stream = adapter.events("synthetic-bench")
    count = 0
    start = time.perf_counter()
    while True:
        # Same per-event scheduling/shield boundary as AcquisitionService._consume.
        task = asyncio.ensure_future(anext(stream, None))
        event = await asyncio.shield(task)
        if event is None:
            break
        count += 1
    elapsed = time.perf_counter() - start
    return {
        "kind": "factory_plus_async_consume",
        "count": count,
        "elapsed_sec": elapsed,
        "events_per_sec": count / elapsed,
        "emitted_counts": dict(adapter.emitted),
    }


async def prebuilt_iterator_capacity(shielded: bool) -> dict:
    events = [
        event_for(name, seq + 2, 1000 + target, relative_target=target)
        for seq, (target, name) in enumerate(planned_entries(schedule("B", False), 6))
    ]

    async def stream():
        for event in events:
            yield event

    source = stream()
    count = 0
    start = time.perf_counter()
    if shielded:
        while True:
            event = await asyncio.shield(asyncio.ensure_future(anext(source, None)))
            if event is None:
                break
            count += 1
    else:
        async for _event in source:
            count += 1
    elapsed = time.perf_counter() - start
    return {
        "kind": "prebuilt_future_shield" if shielded else "prebuilt_async_for",
        "count": count,
        "elapsed_sec": elapsed,
        "events_per_sec": count / elapsed,
        "prebuilding_outside_timer": True,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    args.output.parent.mkdir(parents=True, exist_ok=True)
    receipt = {
        "qualification": False,
        "reason": "capacity isolation only",
        "preflight": preflight_factories(),
        **provenance(),
        "results": [],
    }
    period = schedule("B", False)
    count = 0
    start = time.perf_counter()
    for target, name in planned_entries(period, 6):
        event_for(name, count + 2, 1000 + target, relative_target=target)
        count += 1
    elapsed = time.perf_counter() - start
    receipt["results"].append(
        {
            "kind": "factory_only",
            "count": count,
            "elapsed_sec": elapsed,
            "events_per_sec": count / elapsed,
        }
    )
    args.output.write_text(json.dumps(receipt, indent=2) + "\n")
    receipt["results"].append(asyncio.run(iterator_capacity()))
    args.output.write_text(json.dumps(receipt, indent=2) + "\n")
    for shielded in (False, True):
        receipt["results"].append(asyncio.run(prebuilt_iterator_capacity(shielded)))
        args.output.write_text(json.dumps(receipt, indent=2) + "\n")
    for capture, extended in ((False, "0"), (False, "1"), (True, "1")):
        os.environ["MUSEBOARD_ENABLE_EXTENDED_TELEMETRY"] = extended
        os.environ["MUSEBOARD_MAX_DEBUG_CAPTURE_BYTES"] = str(512 * 1024 * 1024)
        with TemporaryDirectory(prefix="museboard-capacity-") as temp:
            root = Path(temp)
            os.environ["MUSEBOARD_DB"] = str(root / "global.sqlite")
            os.environ["MUSEBOARD_RECORDINGS_ROOT"] = str(root / "global-recordings")
            # No-capture cases are unpaced capacity tests. Capture case preserves
            # the requested pace and raw side lane, then reports/drains lateness.
            result = asyncio.run(
                service_trial("B", False, 1, root, capture=capture, paced=capture)
            )
            result["kind"] = (
                "capture_raw_analytics"
                if capture
                else f"service_no_capture_extended_{extended}"
            )
            result["events_per_sec"] = result["observed_count"] / result["elapsed_sec"]
            receipt["results"].append(result)
            args.output.write_text(json.dumps(receipt, indent=2) + "\n")


if __name__ == "__main__":
    main()
