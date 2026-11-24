"""Compile the first-party worker against the selected prepared SDK."""

import hashlib
import json
import os
import platform
import plistlib
import re
import shutil
import subprocess
import tempfile
from dataclasses import dataclass, replace
from pathlib import Path
from typing import Literal

from backend.labs.catalog import VENDOR_FLOORS
from backend.labs.models import LabCase
from backend.labs.prepare import PreparedLab

_NATIVE_ROOT = Path(__file__).resolve().parents[3] / "native/macos"
_XCRUN = ("/usr/bin/xcrun", "--sdk", "macosx")
_BUNDLE = Path("MuseBridge.app/Contents")
_BINARY = _BUNDLE / "MacOS/MuseBridge"
_INFO = _BUNDLE / "Info.plist"
_LOG = Path("native-build.log")
_RECEIPT = Path("native-build.json")
_BRIDGE = _NATIVE_ROOT / "Sources/MuseBridge/MuseBridge.h"


@dataclass(frozen=True, slots=True)
class NativeBuildResult:
    """A linked worker and its input fingerprints, or an explicit build issue."""

    status: Literal["passed", "failed", "blocked"]
    message: str
    binary_path: Path | None = None
    source_hash: str | None = None
    framework_hash: str | None = None
    toolchain_hash: str | None = None
    log_path: str | None = None


@dataclass(frozen=True, slots=True)
class _Toolchain:
    architecture: str
    sdk: Path
    fingerprint: str


def _version(value: str) -> tuple[int, ...]:
    if not re.fullmatch(r"[0-9]+(?:\.[0-9]+){0,2}", value):
        return ()
    parts = tuple(int(part) for part in value.split("."))
    return (parts + (0, 0, 0))[:3]


def _run(args: tuple[str, ...], timeout: int) -> subprocess.CompletedProcess[str]:
    return subprocess.run(  # noqa: S603 -- fixed xcrun executable, no shell.
        (*_XCRUN, *args), capture_output=True, text=True, timeout=timeout, check=False
    )


def _probe(*args: str) -> str:
    completed = _run(args, 15)
    output = completed.stdout.strip()
    if completed.returncode or not output:
        raise ValueError(
            f"xcrun {' '.join(args)} exited {completed.returncode}. "
            f"{(completed.stdout + completed.stderr).strip()}"
        )
    return output


def _file_hash(path: Path) -> str:
    with path.open("rb") as source:
        return hashlib.file_digest(source, "sha256").hexdigest()


def _hash_metadata(values: dict[str, str]) -> str:
    return hashlib.sha256(json.dumps(values, sort_keys=True).encode()).hexdigest()


def _tree_hash(root: Path, files: list[Path]) -> str:
    return _hash_metadata(
        {path.relative_to(root).as_posix(): _file_hash(path) for path in files}
    )


def _usable(path: Path) -> bool:
    return path.is_file() and os.access(path, os.X_OK) and path.stat().st_size > 0


def _receipt(output: Path, inputs: dict[str, str]) -> dict[str, str]:
    if not _usable(output / _BINARY):
        raise ValueError("The compiler did not produce an executable MuseBridge.")
    return {
        **inputs,
        "binary_hash": _file_hash(output / _BINARY),
        "info_hash": _file_hash(output / _INFO),
    }


def _cached(output: Path, inputs: dict[str, str]) -> bool:
    try:
        recorded = json.loads((output / _RECEIPT).read_text())
        return (output / _LOG).is_file() and recorded == _receipt(output, inputs)
    except (OSError, ValueError):
        return False


def _publish(output: Path, cache: Path, inputs: dict[str, str]) -> Path:
    try:
        output.rename(cache)
    except OSError:
        # Another process may have published first. Keep this fresh compilation
        # separately if an older cache entry has an invalid receipt or executable.
        if not _cached(cache, inputs):
            return output
        shutil.rmtree(output)
    return cache


def _compile_args(
    case: LabCase,
    toolchain: _Toolchain,
    framework: Path,
    output: Path,
    sources: list[Path],
) -> tuple[str, ...]:
    return (
        "swiftc",
        "-sdk",
        str(toolchain.sdk),
        "-target",
        f"{toolchain.architecture}-apple-macosx{case.minimum_macos}",
        "-D",
        "MUSE_SDK_" + case.sdk_version.replace(".", "_"),
        "-F",
        str(framework.parent),
        "-Xcc",
        "-I",
        "-Xcc",
        str(framework / "Headers"),
        "-import-objc-header",
        str(_BRIDGE),
        "-framework",
        "Muse",
        "-framework",
        "CoreBluetooth",
        "-framework",
        "QuartzCore",
        "-lc++",
        "-Xlinker",
        "-sectcreate",
        "-Xlinker",
        "__TEXT",
        "-Xlinker",
        "__info_plist",
        "-Xlinker",
        str(output / _INFO),
        *(str(source) for source in sources),
        "-o",
        str(output / _BINARY),
    )


def _build_inputs(case: LabCase, prepared: PreparedLab) -> Path:
    root = prepared.root.resolve()
    framework = prepared.framework_path.resolve()
    expected = (root / case.archive_member / case.framework_relative_path).resolve()
    if (
        prepared.input_hash != case.archive_sha256
        or framework != expected
        or not framework.is_relative_to(root)
        or framework.name != "Muse.framework"
        or not (framework / "Muse").is_file()
        or not (framework / "Headers/Muse.h").is_file()
    ):
        raise ValueError("The prepared SDK framework does not match the selected case.")
    return framework


def _host_architecture(case: LabCase) -> str:
    if platform.system() != "Darwin":
        raise ValueError("MuseBridge requires macOS.")
    architecture = platform.machine()
    if (
        architecture not in {"arm64", "x86_64"}
        or architecture not in case.supported_architectures
    ):
        raise ValueError(f"{case.id} cannot run on {architecture}.")
    if (
        VENDOR_FLOORS.get(case.sdk_version) != case.minimum_macos
        or case.id != f"macos-{case.sdk_version}"
    ):
        raise ValueError("No native bridge profile for this SDK and deployment target.")
    observed = platform.mac_ver()[0]
    floor = _version(case.minimum_macos)
    if _version(observed) < floor:
        raise ValueError(
            f"{case.id} requires macOS {case.minimum_macos} or later "
            f"(host: {observed or 'unknown'})."
        )

    return architecture


def _toolchain(case: LabCase, architecture: str) -> _Toolchain:
    sdk_version = _probe("--show-sdk-version")
    if _version(sdk_version) < _version(case.minimum_macos):
        raise ValueError(
            f"macOS SDK {sdk_version} is older than the {case.minimum_macos} target."
        )
    sdk = Path(_probe("--show-sdk-path"))
    compiler = Path(_probe("--find", "swiftc"))
    fingerprint = _hash_metadata(
        {
            "swift_path": str(compiler.resolve()),
            "swift_version": _probe("swiftc", "--version"),
            "swift_hash": _file_hash(compiler),
            "sdk_path": str(sdk.resolve()),
            "sdk_version": sdk_version,
            "sdk_settings_hash": _file_hash(sdk / "SDKSettings.plist"),
        }
    )
    return _Toolchain(architecture, sdk, fingerprint)


def build_native(
    case: LabCase, prepared: PreparedLab, artifact_dir: Path
) -> NativeBuildResult:
    """Build the verified case or reuse a matching, intact linked worker."""
    try:
        architecture = _host_architecture(case)
        framework = _build_inputs(case, prepared)
        toolchain = _toolchain(case, architecture)
    except (OSError, ValueError, subprocess.TimeoutExpired) as error:
        return NativeBuildResult(
            "blocked", f"Native build prerequisites failed. {error}"
        )

    result = NativeBuildResult("failed", "Native helper build failed.")
    try:
        sources = sorted((_NATIVE_ROOT / "Sources").glob("*/*.swift"))
        template = _NATIVE_ROOT / "Info.plist"
        source_hash = _tree_hash(_NATIVE_ROOT, [*sources, _BRIDGE, template])
        framework_hash = _tree_hash(
            framework, [path for path in framework.rglob("*") if path.is_file()]
        )
        result = replace(
            result,
            source_hash=source_hash,
            framework_hash=framework_hash,
            toolchain_hash=toolchain.fingerprint,
        )
        inputs = {
            "archive_hash": prepared.input_hash,
            "architecture": toolchain.architecture,
            "build_recipe_hash": _file_hash(Path(__file__)),
            "case_id": case.id,
            "deployment_target": case.minimum_macos,
            "framework_hash": framework_hash,
            "source_hash": source_hash,
            "toolchain_hash": toolchain.fingerprint,
        }
        artifacts = artifact_dir.resolve() / case.id
        cache = artifacts / _hash_metadata(inputs)
        if _cached(cache, inputs):
            return replace(
                result,
                status="passed",
                message="Reused the verified MuseBridge build.",
                binary_path=cache / _BINARY,
                log_path=str(cache / _LOG),
            )

        artifacts.mkdir(parents=True, exist_ok=True)
        output = Path(tempfile.mkdtemp(prefix="build-", dir=artifacts))
        result = replace(result, log_path=str(output / _LOG))
        (output / _BINARY).parent.mkdir(parents=True)
        with template.open("rb") as template_file:
            info = plistlib.load(template_file)
        info["CFBundleShortVersionString"] = case.sdk_version
        info["CFBundleVersion"] = case.sdk_version
        info["LSMinimumSystemVersion"] = case.minimum_macos
        with (output / _INFO).open("wb") as destination:
            plistlib.dump(info, destination)

        command = _compile_args(case, toolchain, framework, output, sources)
        (output / "native-build-command.json").write_text(
            json.dumps([*_XCRUN, *command], indent=2) + "\n"
        )
        compiled = _run(command, 180)
        (output / _LOG).write_text(compiled.stdout + compiled.stderr)
        if compiled.returncode:
            return replace(
                result, message=f"MuseBridge compilation exited {compiled.returncode}."
            )

        (output / _RECEIPT).write_text(
            json.dumps(_receipt(output, inputs), indent=2) + "\n"
        )
        published = _publish(output, cache, inputs)
        return replace(
            result,
            status="passed",
            message="MuseBridge compiled and linked.",
            binary_path=published / _BINARY,
            log_path=str(published / _LOG),
        )
    except (OSError, ValueError, subprocess.TimeoutExpired) as error:
        return replace(result, message=f"Native helper build failed. {error}")
