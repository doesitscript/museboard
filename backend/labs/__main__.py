"""Command-line entry point for the same local lab operations as the API."""

import argparse
import asyncio
import json
import sys
from dataclasses import asdict
from pathlib import Path
from typing import Literal

from pydantic import BaseModel

from backend.labs.prepare import PreparationError
from backend.labs.service import LabNotFound, LabService


class _Arguments(BaseModel):
    command: Literal["list", "preflight", "prepare", "build", "build-native", "verify"]
    case_id: str | None = None
    device_id: str | None = None


def _parse(argv: list[str] | None) -> _Arguments:
    parser = argparse.ArgumentParser(
        description="Run the local MuseBoard lab operations."
    )
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("list", help="List catalog entries and host blockers")
    commands.add_parser("preflight", help="Check a case's prerequisites").add_argument(
        "case_id"
    )
    commands.add_parser("prepare", help="Restore the verified SDK sample").add_argument(
        "case_id"
    )
    commands.add_parser("build", help="Build the original sample").add_argument(
        "case_id"
    )
    commands.add_parser(
        "build-native", help="Build/cache the selected real Swift worker"
    ).add_argument("case_id")
    verify_parser = commands.add_parser(
        "verify",
        help="Verify configured live acquisition, independently of SDK acceptance",
    )
    verify_parser.add_argument("case_id")
    verify_parser.add_argument(
        "--device-id", help="Select a device instead of scanning"
    )
    return _Arguments.model_validate(vars(parser.parse_args(argv)))


async def _verify(service: LabService, case_id: str, device_id: str | None) -> int:
    try:
        run = await service.verify(case_id, device_id)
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
    service = LabService.from_environment(root, database)
    if args.case_id is None:
        sys.stdout.write(
            json.dumps(
                [asdict(case) for case in service.list_labs()], default=str, indent=2
            )
            + "\n"
        )
        return 0
    try:
        if args.command in ("preflight", "build-native"):
            outcome = (
                service.check(args.case_id)
                if args.command == "preflight"
                else service.build_native(args.case_id)
            )
            sys.stdout.write(json.dumps(asdict(outcome), default=str, indent=2) + "\n")
            expected = "ready" if args.command == "preflight" else "passed"
            return 0 if outcome.status == expected else 1
        if args.command == "prepare":
            sys.stdout.write(
                json.dumps(asdict(service.prepare(args.case_id)), default=str, indent=2)
                + "\n"
            )
            return 0
        if args.command == "build":
            built = service.build(args.case_id)
            sys.stdout.write(built.model_dump_json(indent=2) + "\n")
            return 0 if built.status == "passed" else 1
        return asyncio.run(_verify(service, args.case_id, args.device_id))
    except (LabNotFound, PreparationError) as error:
        sys.stderr.write(f"{error}\n")
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
