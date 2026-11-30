"""Acquisition runtime selection, readiness checks, and worker construction.

Capability: Athena acquisition / runtime readiness. First-party transport
selection and provenance checks for OpenMuse (default) or optional LibMuse.
Related: service.py, api.py, frontend/src/RuntimeStatus.tsx.
Source pins and replacement boundaries: docs/CAPABILITY-MAP.md.
"""

import json
import os
import re
import subprocess
import sys
from dataclasses import dataclass
from functools import lru_cache, partial
from importlib.metadata import PackageNotFoundError, distribution, version
from importlib.util import find_spec
from pathlib import Path
from typing import Literal

from backend.acquisition.models import SdkRoots, SdkTarget, configured_sdk_target
from backend.acquisition.platforms.base import HostInfo
from backend.acquisition.platforms.macos_native import NativeAdapter
from backend.acquisition.platforms.native_build import NativeBuildResult, build_native
from backend.acquisition.prepare import PreparationError, prepare
from backend.acquisition.protocol import ProtocolError


@dataclass(frozen=True)
class RuntimeReadiness:
    """Configured acquisition runtime readiness and provenance."""

    status: Literal["ready", "blocked"]
    reasons: tuple[str, ...]
    transport: str = "openmuse"
    notes: tuple[str, ...] = ()
    transport_version: str | None = None


OPENMUSE_VERSION = "0.1.8"
OPENMUSE_COMMIT = "a9be252188321e269537eabf609bc207be293f8c"
OPENMUSE_NOTES = (
    "A longer hardware trial lost its Bluetooth connection; sustained "
    "reliability remains under investigation.",
    "Four built-in EEG channels are displayed; "
    "auxiliary and optical channels are not implemented.",
    "Electrode contact quality is unknown; signal quality, packet-loss "
    "detection and precise clock synchronization are not validated.",
    "Timestamps are reconstructed relative to the sample stream, "
    "not a validated wall clock.",
)


def configured_transport() -> str:
    return os.environ.get("MUSEBOARD_TRANSPORT", "openmuse")


def openmuse_available() -> bool:
    try:
        source = json.loads(
            distribution("OpenMuse").read_text("direct_url.json") or "{}"
        )
        return (
            find_spec("OpenMuse") is not None
            and version("OpenMuse") == OPENMUSE_VERSION
            and source.get("vcs_info", {}).get("commit_id") == OPENMUSE_COMMIT
        )
    except (ImportError, PackageNotFoundError, ValueError, TypeError, AttributeError):
        return False


def runtime_readiness(
    *, root: Path, host: HostInfo, compiler_ready: bool
) -> RuntimeReadiness:
    transport = configured_transport()
    if transport == "libmuse":
        try:
            target = configured_sdk_target(macos_version=host.macos_version)
        except ValueError as error:
            return RuntimeReadiness("blocked", (str(error),), "libmuse")
        return libmuse_readiness(
            target, root=root, host=host, compiler_ready=compiler_ready
        )
    reasons = []
    if transport != "openmuse":
        reasons.append(
            "MUSEBOARD_TRANSPORT must be openmuse or libmuse; "
            "no automatic fallback is used."
        )
    if host.system not in {"Darwin", "Linux"}:
        reasons.append(
            "The OpenMuse worker currently supports macOS and Linux process interfaces."
        )
    available = openmuse_available()
    if not available:
        reasons.append(
            "Install the pinned OpenMuse runtime with uv sync --locked --group dev."
        )
    notes = OPENMUSE_NOTES
    if host.system == "Linux":
        notes += (
            "Linux live acquisition still needs BlueZ/permission validation "
            "on the target host.",
        )
    return RuntimeReadiness(
        "blocked" if reasons else "ready",
        tuple(reasons),
        transport,
        notes,
        OPENMUSE_VERSION if available and transport == "openmuse" else None,
    )


@lru_cache(maxsize=1)
def _probe_openmuse_import() -> None:
    completed = subprocess.run(  # noqa: S603 -- this project's interpreter and fixed import.
        [sys.executable, "-c", "import OpenMuse; import bleak"],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        timeout=60,
        check=False,
    )
    if completed.returncode:
        raise ProtocolError(
            "OpenMuse runtime could not load. Re-sync the locked dependencies."
        )


def _openmuse_command() -> tuple[str, ...]:
    _probe_openmuse_import()
    return (sys.executable, "-m", "backend.acquisition.openmuse_worker")


def create_acquisition_adapter(root: Path) -> NativeAdapter:
    transport = configured_transport()
    if transport == "libmuse":
        try:
            target = configured_sdk_target()
        except ValueError as error:
            raise ProtocolError(str(error)) from error
        return create_native_adapter(target, root)
    if transport != "openmuse":
        raise ProtocolError("Unsupported acquisition transport configuration.")
    return NativeAdapter(
        OPENMUSE_VERSION,
        _openmuse_command,
        root / ".work/native-hardware.lock",
        timeout=8,
        transport="openmuse",
    )


def roots_from_environment(root: Path) -> SdkRoots:
    sdk = os.environ.get("MUSEBOARD_SDK_ROOT")
    if not sdk:
        raise PreparationError(
            "Configure MUSEBOARD_SDK_ROOT (e.g. the homelab share downloads folder) "
            "before using LibMuse."
        )
    return SdkRoots(
        Path(sdk), Path(os.environ.get("MUSEBOARD_WORK_ROOT") or root / ".work/sdk")
    )


def compiler_available() -> bool:
    try:
        result = subprocess.run(  # noqa: S603 -- Apple-provided fixed utility.
            ("/usr/bin/xcrun", "--sdk", "macosx", "--find", "swiftc"),
            capture_output=True,
            text=True,
            timeout=15,
            check=False,
        )
    except (OSError, subprocess.TimeoutExpired):
        return False
    return result.returncode == 0 and Path(result.stdout.strip()).is_file()


def _parts(value: str | None) -> tuple[int, ...]:
    if value is None or not re.fullmatch(r"\d+(?:\.\d+){0,2}", value):
        return ()
    return tuple(int(part) for part in value.split("."))


def libmuse_readiness(
    target: SdkTarget, *, root: Path, host: HostInfo, compiler_ready: bool
) -> RuntimeReadiness:
    reasons: list[str] = []
    try:
        roots = roots_from_environment(root)
    except PreparationError as error:
        reasons.append(str(error))
    else:
        if not (roots.sdk_root / target.archive_path).is_file():
            reasons.append(
                "The matching SDK archive is unavailable at MUSEBOARD_SDK_ROOT."
            )
    if host.system != "Darwin":
        reasons.append(f"Native Muse acquisition is unsupported on {host.system}.")
    if host.architecture not in target.supported_architectures:
        reasons.append("The native SDK does not support this CPU architecture.")
    if _parts(host.macos_version) < _parts(target.minimum_macos):
        reasons.append(
            f"This SDK worker requires macOS {target.minimum_macos} or later."
        )
    if host.headband_model == "MS-03" and _parts(target.sdk_version) < (8, 0, 0):
        reasons.append("MS-03 (Muse S Athena) requires SDK 8.0.0 or later.")
    if not compiler_ready:
        reasons.append("A working Apple Swift compiler and macOS SDK are required.")
    return RuntimeReadiness(
        "blocked" if reasons else "ready",
        tuple(reasons),
        "libmuse",
        transport_version=target.sdk_version,
    )


def prepare_native(target: SdkTarget, root: Path) -> NativeBuildResult:
    """Restore verified inputs from MUSEBOARD_SDK_ROOT and compile/reuse MuseBridge."""
    prepared = prepare(target, roots_from_environment(root))
    return build_native(target, prepared, root / ".work/native" / target.id)


def _command(target: SdkTarget, root: Path) -> tuple[str, ...]:
    try:
        result = prepare_native(target, root)
    except PreparationError as error:
        raise ProtocolError(str(error)) from error
    if result.status != "passed" or result.binary_path is None:
        raise ProtocolError(result.message)
    return (str(result.binary_path),)


def create_native_adapter(target: SdkTarget, root: Path) -> NativeAdapter:
    return NativeAdapter(
        target.sdk_version,
        partial(_command, target, root),
        root / ".work/native-hardware.lock",
    )
