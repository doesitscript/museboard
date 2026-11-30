"""First-party launcher for recognizable, pinned upstream CLI experiments.

Capability: optional OpenMuse reconnect.
Source: https://github.com/DominiqueMakowski/OpenMuse/pull/25
Revision/correction hashes:
experiments/openmuse-reconnect/source-manifest.json.
Run/help/limits: experiments/README.md. No upstream launcher implementation copied.
"""

import argparse
import hashlib
import json
import os
import shutil
import subprocess
import sys
from contextlib import nullcontext
from dataclasses import dataclass
from pathlib import Path

from pydantic import BaseModel, ConfigDict, ValidationError

from backend.acquisition.platforms.hardware_lease import hardware_lease
from backend.acquisition.protocol import ProtocolError
from backend.acquisition.runtime import OPENMUSE_COMMIT, openmuse_available

ROOT = Path(__file__).resolve().parents[2]


class Snapshot(BaseModel):
    model_config = ConfigDict(extra="forbid")
    commit: str
    files: dict[str, str]


@dataclass(frozen=True)
class Launch:
    command: tuple[str, ...]
    environment: dict[str, str]
    directory: Path
    needs_lease: bool
    source_commit: str


def source_hashes(source: Path) -> dict[str, str]:
    files = sorted((source / "OpenMuse").rglob("*.py"))
    files.append(source / "pyproject.toml")
    return {
        str(path.relative_to(source)): hashlib.sha256(path.read_bytes()).hexdigest()
        for path in files
    }


def commit_at(source: Path) -> str:
    git = shutil.which("git")
    if git is None:
        raise ProtocolError("Git is required to verify the experimental revision.")
    result = subprocess.run(  # noqa: S603 -- fixed read-only Git operation on a configured checkout.
        [git, "-C", str(source), "rev-parse", "HEAD"],
        capture_output=True,
        text=True,
        timeout=10,
        check=False,
    )
    if result.returncode:
        raise ProtocolError("Experimental checkout is unavailable; see its README.")
    return result.stdout.strip()


def prepare_launch(
    root: Path, variant: str, arguments: list[str], *, allow_hardware: bool
) -> Launch:
    if variant not in {"baseline", "reconnect"}:
        raise ProtocolError("Unknown experimental variant; use baseline or reconnect.")
    if not openmuse_available():
        raise ProtocolError(
            "Install the locked baseline dependencies with uv sync --locked."
        )
    arguments = arguments or ["--help"]
    needs_lease = not any(arg in {"-h", "--help"} for arg in arguments)
    if needs_lease and not allow_hardware:
        raise ProtocolError(
            "Use --allow-hardware explicitly for non-help CLI operations."
        )
    environment = dict(os.environ)
    environment.pop("PYTHONPATH", None)
    source_commit = OPENMUSE_COMMIT
    if variant == "reconnect":
        source = root / ".work/diagnostics/OpenMuse-reconnect"
        manifest = root / "experiments/openmuse-reconnect/source-manifest.json"
        try:
            snapshot = Snapshot.model_validate_json(manifest.read_text())
            if (
                commit_at(source) != snapshot.commit
                or source_hashes(source) != snapshot.files
            ):
                raise ProtocolError(
                    "Experimental source fingerprint differs "
                    "from the reviewed snapshot."
                )
        except (OSError, ValidationError) as error:
            raise ProtocolError(
                "Experimental source/manifest unavailable; see its README."
            ) from error
        environment["PYTHONPATH"] = str(source)
        source_commit = snapshot.commit
    return Launch(
        (
            sys.executable,
            "-c",
            "from OpenMuse.cli import main; raise SystemExit(main())",
            *arguments,
        ),
        environment,
        root / ".work/experiments" / variant,
        needs_lease,
        source_commit,
    )


def execute(plan: Launch, lock_path: Path) -> None:
    plan.directory.mkdir(parents=True, exist_ok=True, mode=0o700)
    os.chdir(plan.directory)
    ownership = hardware_lease(lock_path) if plan.needs_lease else nullcontext(None)
    with ownership as descriptor:
        if descriptor is not None:
            # exec replaces this process. The inherited descriptor retains the
            # lease until the actual upstream CLI exits, including on Ctrl+C.
            os.set_inheritable(descriptor, True)
        os.execve(plan.command[0], plan.command, plan.environment)  # noqa: S606 -- fixed interpreter; verified source and explicit argument vector.


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, add_help=False)
    parser.add_argument(
        "--variant", default=os.environ.get("MUSEBOARD_OPENMUSE_VARIANT", "baseline")
    )
    parser.add_argument("--describe", action="store_true")
    parser.add_argument("--allow-hardware", action="store_true")
    args, forwarded = parser.parse_known_args()
    try:
        plan = prepare_launch(
            ROOT,
            args.variant,
            ["--help"] if args.describe else forwarded,
            allow_hardware=args.allow_hardware,
        )
        if args.describe:
            print(
                json.dumps(
                    {
                        "variant": args.variant,
                        "baseline_commit": OPENMUSE_COMMIT,
                        "source_commit": plan.source_commit,
                        "working_directory": str(plan.directory),
                        "scope": (
                            "Isolated CLI; not a dashboard transport; "
                            "uses locked baseline dependencies."
                        ),
                    }
                )
            )
        else:
            execute(plan, ROOT / ".work/native-hardware.lock")
    except (ProtocolError, OSError) as error:
        print(str(error), file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
