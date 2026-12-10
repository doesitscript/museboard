"""Private process protocol for pinned OpenMuse/Bleak Athena acquisition.

Handshake adapted from DominiqueMakowski/OpenMuse's muse.py at a9be25218832.
No upstream raw-file recording or LSL network publication is enabled.

Capability: Athena acquisition. Related openmuse_client/session/packets modules
implement the worker's BLE, lifecycle and sample boundaries. Source URL/revision,
consumer hooks and run checks: docs/CAPABILITY-MAP.md#athena-acquisition.
"""

import argparse
import asyncio
import sys
from contextlib import redirect_stdout
from dataclasses import dataclass

from backend.acquisition.openmuse_packets import TelemetryPacketDecoder
from backend.acquisition.openmuse_session import run_session
from backend.acquisition.protocol import ProtocolError
from backend.acquisition.telemetry_hooks import extended_telemetry_enabled
from backend.acquisition.worker_io import Controls, Output

MAX_SCAN_SECONDS = 10


@dataclass(frozen=True)
class Arguments:
    sdk_version: str
    command: str
    seconds: float
    device_id: str | None


def arguments() -> Arguments:
    parser = argparse.ArgumentParser(description="Internal OpenMuse acquisition worker")
    parser.add_argument(
        "--sdk-version",
        required=True,
        help="Selected sample context, not LibMuse linkage",
    )
    operations = parser.add_subparsers(dest="command", required=True)
    scan = operations.add_parser("scan")
    scan.add_argument("--seconds", type=float, default=5)
    connect = operations.add_parser("connect")
    connect.add_argument("--device-id", required=True)
    parsed = parser.parse_args()
    seconds = getattr(parsed, "seconds", 5)
    if not 1 <= seconds <= MAX_SCAN_SECONDS:
        parser.error("scan seconds must be between 1 and 10")
    return Arguments(
        parsed.sdk_version, parsed.command, seconds, getattr(parsed, "device_id", None)
    )


async def operation(args: Arguments, controls: Controls, output: Output) -> None:
    # Vendor modules may print startup metadata; stdout is exclusively our
    # validated protocol. Parent drains stderr without retaining raw output.
    with redirect_stdout(sys.stderr):
        from backend.acquisition.openmuse_client import (  # noqa: PLC0415 -- isolate vendor stdout from protocol.
            BleakConnection,
            decode,
            discover,
            verify_package,
        )

        verify_package()
    await asyncio.sleep(0)
    if controls.invalid:
        raise ProtocolError("Invalid acquisition control command.")
    if controls.stop.is_set():
        return
    if args.command == "scan":
        scan = asyncio.create_task(discover(args.seconds))
        stopped = asyncio.create_task(controls.stop.wait())
        try:
            done, _ = await asyncio.wait(
                (scan, stopped), return_when=asyncio.FIRST_COMPLETED
            )
            devices = scan.result() if scan in done else []
            output.offer("devices", devices=[device.model_dump() for device in devices])
        finally:
            scan.cancel()
            stopped.cancel()
            await asyncio.gather(scan, stopped, return_exceptions=True)
    elif args.device_id:
        ext = extended_telemetry_enabled()
        await run_session(
            BleakConnection(args.device_id),
            TelemetryPacketDecoder(
                decode, extended_telemetry=ext, stage3b_enabled=False
            ),
            output,
            controls.stop,
            args.device_id,
            commands=getattr(controls, "commands", None),
            extended_telemetry=ext,
        )
    if controls.invalid:
        raise ProtocolError("Invalid acquisition control command.")


async def run(args: Arguments) -> int:
    controls = Controls()
    controls.start()
    output = Output(args.sdk_version)
    writer = asyncio.create_task(output.run())
    work = asyncio.create_task(operation(args, controls, output))
    code = 0
    try:
        done, _ = await asyncio.wait(
            (writer, work), return_when=asyncio.FIRST_COMPLETED
        )
        if writer in done:
            await writer
            raise ProtocolError("OpenMuse output stopped unexpectedly.")
        await work
    except ProtocolError as error:
        code = 1
        if not writer.done():
            output.offer("error", message=str(error))
    except Exception:
        code = 1
        if not writer.done():
            output.offer(
                "error",
                message=(
                    "OpenMuse acquisition failed. Check power, Bluetooth permission "
                    "and device availability."
                ),
            )
    finally:
        controls.close()
        work.cancel()
        await asyncio.gather(work, return_exceptions=True)
        try:
            await output.drain()
        except (TimeoutError, OSError):
            code = 1
        writer.cancel()
        await asyncio.gather(writer, return_exceptions=True)
    return code


if __name__ == "__main__":
    raise SystemExit(asyncio.run(run(arguments())))
