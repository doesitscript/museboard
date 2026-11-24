import os
import platform
import re
import subprocess
from dataclasses import replace
from pathlib import Path

from backend.labs.models import LabCase
from backend.labs.platforms.base import HostInfo, PreflightResult


def _run(*args: str) -> subprocess.CompletedProcess[str]:
    # Call only the OS utilities and xcodebuild inside the selected Developer directory.
    try:
        return subprocess.run(  # noqa: S603
            args, capture_output=True, text=True, timeout=15, check=False
        )
    except (OSError, subprocess.TimeoutExpired) as error:
        return subprocess.CompletedProcess(args, 1, "", str(error))


def _output(command: subprocess.CompletedProcess[str]) -> str:
    return "\n".join(
        part.strip() for part in (command.stdout, command.stderr) if part.strip()
    )


def _version_parts(version: str | None) -> tuple[int, ...]:
    if version is None or not re.fullmatch(r"[0-9]+(?:\.[0-9]+){0,2}", version):
        return ()
    parts = tuple(int(part) for part in version.split("."))
    return (parts + (0, 0, 0))[:3]


def _is_full_xcode_dir(developer_dir: Path) -> bool:
    return (
        developer_dir.is_absolute()
        and developer_dir.name == "Developer"
        and developer_dir.parent.name == "Contents"
        and developer_dir.parent.parent.suffix == ".app"
    )


def probe_host(*, headband_model: str | None = None) -> HostInfo:
    """Collect facts about the local Mac and the effective Developer selection."""
    host = HostInfo(
        platform.system(), platform.machine(), headband_model=headband_model
    )
    if host.system != "Darwin":
        return host

    host = replace(host, macos_version=platform.mac_ver()[0] or None)
    selected = _run("/usr/bin/xcode-select", "--print-path")
    if selected.returncode or not selected.stdout.strip():
        return replace(host, toolchain_diagnostic=_output(selected))

    developer_dir = Path(selected.stdout.strip())
    host = replace(host, developer_dir=developer_dir)
    xcodebuild = developer_dir / "usr/bin/xcodebuild"
    if not _is_full_xcode_dir(developer_dir) or not (
        xcodebuild.is_file() and os.access(xcodebuild, os.X_OK)
    ):
        return host

    version = _run(str(xcodebuild), "-version")
    if version.returncode or not version.stdout.startswith("Xcode "):
        return replace(host, toolchain_diagnostic=_output(version))

    sdk = _run("/usr/bin/xcrun", "--sdk", "macosx", "--show-sdk-version")
    host = replace(host, xcode_version=version.stdout.strip())
    if sdk.returncode or not _version_parts(sdk.stdout.strip()):
        return replace(host, toolchain_diagnostic=_output(sdk))
    return replace(host, macos_sdk_version=sdk.stdout.strip())


def _host_blockers(case: LabCase, host: HostInfo) -> list[str]:
    reasons: list[str] = []
    floor = _version_parts(case.minimum_macos)
    if _version_parts(host.macos_version) < floor:
        reasons.append(
            f"{case.id} requires macOS {case.minimum_macos} or later "
            f"(host: {host.macos_version or 'unknown'})."
        )
    if (
        host.developer_dir is None
        or not _is_full_xcode_dir(host.developer_dir)
        or not host.xcode_version
    ):
        explanation = (
            "Command Line Tools are selected; full Xcode is required to build/test "
            "native samples. Install a compatible Xcode.app, then select its "
            "Developer directory "
            if host.developer_dir == Path("/Library/Developer/CommandLineTools")
            else "Install/select a working full Xcode installation "
        )
        reasons.append(
            explanation
            + f"(effective Developer directory: {host.developer_dir or 'unknown'})."
        )
    elif not _version_parts(host.macos_sdk_version):
        reasons.append("The selected Xcode did not report a macOS SDK version.")
    elif _version_parts(host.macos_sdk_version) < floor:
        reasons.append(
            f"macOS SDK {host.macos_sdk_version} is older than "
            f"the {case.minimum_macos} deployment target."
        )
    if host.architecture not in case.supported_architectures:
        reasons.append(
            f"{case.id} does not support the host architecture {host.architecture}."
        )
    return reasons


def read_framework_architectures(binary: Path) -> tuple[str, ...]:
    result = _run("/usr/bin/lipo", "-archs", str(binary.absolute()))
    if result.returncode or not result.stdout.strip():
        raise ValueError(
            f"Could not inspect Muse.framework architecture slices. {_output(result)}"
        )
    return tuple(result.stdout.split())


def _package_check(
    case: LabCase, package_root: Path, architecture: str
) -> tuple[list[str], tuple[str, ...]]:
    project = package_root / case.project_relative_path / "project.pbxproj"
    framework = package_root / case.framework_relative_path
    binary = framework / "Muse"
    required_files = (project, binary, framework / "Headers/Muse.h")
    reasons = [
        f"Required SDK file is missing: {path}"
        for path in required_files
        if not path.is_file()
    ]
    slices: tuple[str, ...] = ()
    if binary.is_file():
        try:
            slices = read_framework_architectures(binary)
        except ValueError as error:
            reasons.append(str(error))
        else:
            if architecture not in slices:
                reasons.append(f"Muse.framework has no {architecture} slice.")
    return reasons, slices


def preflight(
    case: LabCase,
    *,
    host: HostInfo | None = None,
    package_root: Path | None = None,
    headband_model: str | None = None,
) -> PreflightResult:
    """Check the host, toolchain and files required to build a macOS case."""
    observed = host if host is not None else probe_host(headband_model=headband_model)
    if observed.system != "Darwin":
        return PreflightResult(
            "blocked",
            (f"Native macOS lab operations are unsupported on {observed.system}.",),
            observed,
        )

    blockers = _host_blockers(case, observed)
    package_blockers, slices = _package_check(
        case,
        package_root if package_root is not None else case.source_root,
        observed.architecture,
    )
    blockers.extend(package_blockers)
    # FIXME: On a Mac with full Xcode, verify actual schemes, signing and permissions.
    # Record live BLE/EEG behavior for the connected MS-03 firmware on each SDK before
    # claiming native acceptance. A preflight-ready result only checks build inputs.
    return PreflightResult(
        "blocked" if blockers else "ready", tuple(blockers), observed, slices
    )
