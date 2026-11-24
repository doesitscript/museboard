"""N10: exercise an already running local HTTP/WebSocket service; retain counts only.

Capability: sustained-session validation. First-party HTTP/WebSocket soak tool;
synthetic and explicit hardware modes are separate from upstream CLI experiments.
Related: docs/testing/scenarios/N10-long-running.md; pending gates and source map:
docs/CAPABILITY-MAP.md#validation-scenarios.
"""

import argparse
import asyncio
import json
from dataclasses import dataclass
from pathlib import Path
from time import monotonic
from urllib.parse import urlparse

import httpx
import websockets

from backend.labs.protocol import EegEvent, EventDecoder, ProtocolError
from backend.labs.store import Run

NO_PROGRESS_SECONDS = 10
MAX_SECONDS = 86400
CHANNELS = ["TP9", "AF7", "AF8", "TP10"]


class ObservationFailure(ProtocolError):
    def __init__(self, reason: str, samples: int) -> None:
        super().__init__(reason)
        self.samples = samples


@dataclass
class Progress:
    decoder: EventDecoder
    samples: int = 0
    timestamp: int = -1
    max_gap_seconds: float = 0
    last_arrival: float | None = None

    def observe(self, frame: str | bytes, now: float) -> None:
        event = self.decoder.decode(
            frame.decode() if isinstance(frame, bytes) else frame
        )
        if event.type == "error":
            # Whitelist our worker's fixed message; never echo arbitrary frames.
            reason = (
                "N10 Bluetooth connection lost; underlying cause unconfirmed."
                if event.message == "OpenMuse Bluetooth connection was lost."
                else "N10 worker reported an acquisition error."
            )
            raise ObservationFailure(reason, self.samples)
        if isinstance(event, EegEvent):
            if event.channels != CHANNELS or event.timestamp_us <= self.timestamp:
                raise ProtocolError("N10 channel mapping or timestamp order changed.")
            self.timestamp = event.timestamp_us
            if self.last_arrival is not None:
                self.max_gap_seconds = max(
                    self.max_gap_seconds, now - self.last_arrival
                )
            self.last_arrival = now
            self.samples += 1


def local_url(value: str) -> str:
    parsed = urlparse(value)
    if (
        parsed.scheme != "http"
        or parsed.hostname not in {"localhost", "127.0.0.1", "::1"}
        or parsed.username
        or parsed.password
        or parsed.path not in {"", "/"}
        or parsed.query
        or parsed.fragment
    ):
        raise argparse.ArgumentTypeError(
            "Use a loopback HTTP URL, optionally through a local tunnel."
        )
    return value.rstrip("/")


async def monitor(url: str, run: Run, seconds: float) -> Progress:
    transport = "libmuse" if run.transport == "scripted" else run.transport
    if transport not in {"openmuse", "libmuse"}:
        raise ProtocolError("N10 cannot identify the acquisition transport.")
    progress = Progress(EventDecoder(run.sdk_version, transport))
    ws = url.replace("http://", "ws://", 1)
    async with websockets.connect(
        f"{ws}/api/sessions/{run.id}/events", max_queue=16
    ) as socket:
        # Startup gets its own bounded deadline. The soak clock begins at EEG,
        # so cold imports/connection time cannot silently shorten the test.
        async with asyncio.timeout(30):
            while not progress.samples:
                progress.observe(await socket.recv(), monotonic())
        deadline = monotonic() + seconds
        while (remaining := deadline - monotonic()) > 0:
            try:
                frame = await asyncio.wait_for(
                    socket.recv(), min(remaining, NO_PROGRESS_SECONDS)
                )
            except TimeoutError:
                if monotonic() >= deadline:
                    break
                raise ProtocolError("N10 received no events for ten seconds.") from None
            progress.observe(frame, monotonic())
            if (
                progress.last_arrival is not None
                and monotonic() - progress.last_arrival > NO_PROGRESS_SECONDS
            ):
                raise ProtocolError("N10 received no EEG for ten seconds.")
    return progress


async def exercise(
    url: str, case: str, seconds: float, *, hardware: bool
) -> dict[str, object]:
    async with httpx.AsyncClient(base_url=url, timeout=160) as client:
        # Inspect the advertised transport before scanning: mock mode must not
        # accidentally touch hardware on a normal developer server.
        catalog = await client.get("/api/labs")
        catalog.raise_for_status()
        cases = catalog.json()
        selected = next(item for item in cases if item["id"] == case)
        advertised = selected["acquisition"].get("transport")
        if (not hardware and advertised != "scripted") or (
            hardware and advertised != "openmuse"
        ):
            raise ProtocolError(
                "N10 mode does not match the server transport; no scan was started."
            )
        devices = await client.post(f"/api/labs/{case}/scan")
        devices.raise_for_status()
        candidates = devices.json()
        if len(candidates) != 1:
            raise ProtocolError(
                "N10 needs exactly one Muse candidate; resolve device selection first."
            )
        response = await client.post(
            "/api/sessions", json={"case_id": case, "device_id": candidates[0]["id"]}
        )
        response.raise_for_status()
        run = Run.model_validate(response.json())
        try:
            expected = "openmuse" if hardware else "scripted"
            if run.transport != expected:
                raise ProtocolError(
                    "N10 run provenance differs from the requested mode."
                )
            progress = await monitor(url, run, seconds)
        finally:
            stopped = await client.post(f"/api/sessions/{run.id}/stop")
            stopped.raise_for_status()
        terminal = Run.model_validate(stopped.json())
        if terminal.status != "passed" or terminal.packet_count < progress.samples:
            raise ProtocolError("N10 final acquisition/cleanup did not pass.")
        return {
            "scenario": "N10",
            "status": "passed",
            "mode": expected,
            "requested_seconds_after_first_eeg": seconds,
            "observed_samples": progress.samples,
            "saved_packet_count": terminal.packet_count,
            "max_observed_arrival_gap_seconds": progress.max_gap_seconds,
            "transport": run.transport,
            "transport_version": run.transport_version,
            "source_hash": run.source_hash,
            "channels": CHANNELS,
            "scope": (
                "Live service continuity and cleanup; "
                "not contact, loss or clock accuracy certification."
            ),
        }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", type=local_url, default="http://127.0.0.1:8010")
    parser.add_argument("--case-id", default="macos-8.0.5")
    parser.add_argument("--seconds", type=float, default=600)
    parser.add_argument("--allow-hardware", action="store_true")
    parser.add_argument(
        "--output", type=Path, default=Path(".artifacts/scenarios/N10.json")
    )
    args = parser.parse_args()
    if not 1 <= args.seconds <= MAX_SECONDS:
        parser.error("seconds must be between 1 and 86400")
    args.output.parent.mkdir(parents=True, exist_ok=True)
    try:
        result = asyncio.run(
            exercise(
                args.base_url, args.case_id, args.seconds, hardware=args.allow_hardware
            )
        )
    except Exception as error:
        # Exceptions from network/decoders can embed sensor payloads. Preserve
        # failure status without writing those values or a misleading pass file.
        result = {
            "scenario": "N10",
            "status": "failed",
            "message": str(error)
            if isinstance(error, ProtocolError)
            else (
                "Check service state, mode, acquisition continuity and cleanup; "
                "no sensor values retained."
            ),
            "error_type": type(error).__name__,
            "observed_samples": error.samples
            if isinstance(error, ObservationFailure)
            else None,
        }
        args.output.write_text(json.dumps(result, indent=2) + "\n")
        raise SystemExit(
            "N10 FAILED; metadata-only result: " + str(args.output)
        ) from None
    args.output.write_text(json.dumps(result, indent=2) + "\n")
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
