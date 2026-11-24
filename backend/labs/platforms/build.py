"""Build original sample projects without guessing schemes or changing targets."""

import subprocess
from dataclasses import dataclass
from pathlib import Path
from typing import Literal
from uuid import uuid4

from pydantic import BaseModel, Field, ValidationError

from backend.labs.models import LabCase
from backend.labs.platforms.base import HostInfo
from backend.labs.platforms.macos import preflight
from backend.labs.prepare import PreparedLab


@dataclass(frozen=True)
class BuildResult:
    """A compile result is distinct from native UI or headband acceptance."""

    status: Literal["passed", "failed", "blocked"]
    message: str
    command: tuple[str, ...] = ()
    log_path: str | None = None


class _Project(BaseModel):
    schemes: list[str] = Field(min_length=1)


class _Schemes(BaseModel):
    project: _Project


def build_sample(
    case: LabCase,
    prepared: PreparedLab,
    host: HostInfo | None = None,
    *,
    artifact_dir: Path | None = None,
) -> BuildResult:
    """Discover a real scheme and build the verified working copy."""
    checked = preflight(
        case,
        host=host,
        package_root=prepared.root / case.archive_member,
        headband_model="MS-03",
    )
    if checked.status != "ready" or checked.host.developer_dir is None:
        return BuildResult("blocked", " ".join(checked.reasons))
    executable = checked.host.developer_dir / "usr/bin/xcodebuild"
    project = ("-project", str(prepared.project_path))
    discover = (str(executable), *project, "-list", "-json")
    artifacts = artifact_dir or prepared.root / "build-results" / uuid4().hex
    artifacts.mkdir(parents=True, exist_ok=True)
    log = artifacts / "sample-build.log"
    try:
        listing = subprocess.run(  # noqa: S603 -- executable is from selected full Xcode.
            discover,
            capture_output=True,
            text=True,
            timeout=30,
            check=False,
        )
        if listing.returncode:
            log.write_text(listing.stdout + listing.stderr)
            return BuildResult(
                "failed", "Xcode scheme discovery failed", discover, str(log)
            )
        schemes = _Schemes.model_validate_json(listing.stdout).project.schemes
        if "MuseStatsMac" in schemes:
            scheme = "MuseStatsMac"
        elif len(schemes) == 1:
            scheme = schemes[0]
        else:
            return BuildResult(
                "blocked", "Select a discovered sample scheme explicitly"
            )
        command = (
            str(executable),
            *project,
            "-scheme",
            scheme,
            "-configuration",
            "Debug",
            "-destination",
            f"platform=macOS,arch={checked.host.architecture}",
            "-derivedDataPath",
            str(artifacts / "DerivedData"),
            "build",
        )
        compiled = subprocess.run(  # noqa: S603 -- fixed arguments, no shell execution.
            command,
            capture_output=True,
            text=True,
            timeout=600,
            check=False,
        )
        log.write_text(compiled.stdout + compiled.stderr)
        # FIXME: Full Xcode + compatible Mac + MS-03 firmware are required to add/run
        # original sample XCUITest overlays and live EEG/disconnect assertions.
        # This result records compilation only; it never marks those tests passed.
        return BuildResult(
            "passed" if compiled.returncode == 0 else "failed",
            "Sample compiled" if compiled.returncode == 0 else "Sample build failed",
            command,
            str(log),
        )
    except (OSError, subprocess.TimeoutExpired, ValidationError) as error:
        return BuildResult(
            "failed", f"Native build could not finish: {error}", discover
        )
