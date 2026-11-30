"""Command-line entry point for MuseBoard acquisition operations."""

import argparse
import asyncio
import json
import sys
from dataclasses import asdict
from pathlib import Path
from typing import Literal

from pydantic import BaseModel

from backend.acquisition.prepare import PreparationError
from backend.acquisition.service import AcquisitionService, RunNotFound


class _Arguments(BaseModel):
    command: Literal["status", "verify", "build-native"]
    device_id: str | None = None
    sdk_version: str | None = None


def _parse(argv: list[str] | None) -> _Arguments:
    parser = argparse.ArgumentParser(
        description="Run MuseBoard local acquisition operations."
    )
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser(
        "status", help="Inspect the configured acquisition runtime and prerequisites"
    )
    build_parser = commands.add_parser(
        "build-native",
        help="Build/cache the optional LibMuse Swift worker from MUSEBOARD_SDK_ROOT",
    )
    build_parser.add_argument(
        "--sdk-version",
        help="Optional Athena SDK version (8.0.5 or 8.0.9); defaults by macOS floor",
    )
    verify_parser = commands.add_parser(
        "verify",
        help="Verify configured live acquisition (connect, EEG, disconnect)",
    )
    verify_parser.add_argument(
        "--device-id", help="Select a device instead of scanning"
    )
    return _Arguments.model_validate(vars(parser.parse_args(argv)))


async def _verify(service: AcquisitionService, device_id: str | None) -> int:
    try:
        run = await service.verify(device_id)
        sys.stdout.write(run.model_dump_json(indent=2) + "\n")
        return 0 if run.status == "passed" else 1
    finally:
        await service.close()


def main(
    argv: list[str] | None = None,
    *,
    root: Path | None = None,
    database: Path | None = None,
) -> int:
    """Return nonzero for failed or blocked operations."""
    args = _parse(argv)
    service = AcquisitionService.from_environment(root, database)
    try:
        if args.command == "status":
            status = service.runtime_status()
            sys.stdout.write(json.dumps(asdict(status), default=str, indent=2) + "\n")
            return 0 if status.status == "ready" else 1
        if args.command == "build-native":
            outcome = service.build_native(args.sdk_version)
            sys.stdout.write(json.dumps(asdict(outcome), default=str, indent=2) + "\n")
            return 0 if outcome.status == "passed" else 1
        return asyncio.run(_verify(service, args.device_id))
    except (RunNotFound, PreparationError, ValueError) as error:
        sys.stderr.write(f"{error}\n")
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
