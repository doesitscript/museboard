"""Optional single-target LibMuse SDK metadata for explicit libmuse mode."""

import os
import platform
import re
from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True, slots=True)
class SdkTarget:
    """One pinned Athena-capable macOS SDK release located under MUSEBOARD_SDK_ROOT."""

    id: str
    sdk_version: str
    archive_path: Path
    archive_sha256: str
    archive_member: Path
    project_relative_path: Path
    framework_relative_path: Path
    minimum_macos: str
    supported_architectures: tuple[str, ...] = ("x86_64", "arm64")


@dataclass(frozen=True, slots=True)
class SdkRoots:
    sdk_root: Path
    work_root: Path

    def target_work_dir(self, target: SdkTarget) -> Path:
        return self.work_root / target.id


# Athena (MS-03) requires LibMuse 8.0.0+. Retain only the two verified macOS
# releases (8.0.5 for macOS 12.3+, 8.0.9 for macOS 13.5+); archives live on the
# homelab share under MUSEBOARD_SDK_ROOT rather than inside this repository.
ATHENA_SDK_TARGETS: dict[str, SdkTarget] = {
    "8.0.5": SdkTarget(
        id="macos-8.0.5",
        sdk_version="8.0.5",
        archive_path=Path(
            "Muse SDK _ RDK/Muse SDK/Muse SDK 8.0.5/libmuse_macos_8.0.5.tar.gz"
        ),
        archive_sha256="2a4ba3fab8df9b0042d0358bc940b6d84bc4533a94e6ff56cc542523ba906e46",
        archive_member=Path("libmuse_macos_8.0.5"),
        project_relative_path=Path("examples/MuseStatsMac/MuseStatsMac.xcodeproj"),
        framework_relative_path=Path("examples/MuseStatsMac/Muse.framework"),
        minimum_macos="12.3",
    ),
    "8.0.9": SdkTarget(
        id="macos-8.0.9",
        sdk_version="8.0.9",
        archive_path=Path(
            "Muse SDK _ RDK/Muse SDK/Muse SDK 8.0.9/libmuse_macos_8.0.9.tar.gz"
        ),
        archive_sha256="632bb7f499fe1b86c2ca7c90a2d6e8943285cde46304f41be281f397f25ce7fd",
        archive_member=Path("libmuse_macos_8.0.9"),
        project_relative_path=Path("examples/MuseStatsMac/MuseStatsMac.xcodeproj"),
        framework_relative_path=Path("examples/MuseStatsMac/Muse.framework"),
        minimum_macos="13.5",
    ),
}


def _version_parts(value: str | None) -> tuple[int, ...]:
    if value is None or not re.fullmatch(r"\d+(?:\.\d+){0,2}", value):
        return ()
    parts = tuple(int(part) for part in value.split("."))
    return (parts + (0, 0, 0))[:3]


def default_sdk_version(macos_version: str | None = None) -> str:
    """Choose 8.0.9 on macOS 13.5+ and 8.0.5 on macOS 12.x hosts."""
    observed = (
        macos_version
        if macos_version is not None
        else (platform.mac_ver()[0] or None if platform.system() == "Darwin" else None)
    )
    if _version_parts(observed) >= (13, 5, 0):
        return "8.0.9"
    return "8.0.5"


def configured_sdk_target(
    sdk_version: str | None = None, *, macos_version: str | None = None
) -> SdkTarget:
    """Resolve the single configured LibMuse SDK target from environment or OS floor."""
    requested = (
        sdk_version
        or os.environ.get("MUSEBOARD_SDK_VERSION")
        or default_sdk_version(macos_version)
    )
    target = ATHENA_SDK_TARGETS.get(requested)
    if target is None:
        supported = ", ".join(sorted(ATHENA_SDK_TARGETS))
        raise ValueError(
            f"Unsupported MUSEBOARD_SDK_VERSION '{requested}'. Use one of: {supported}."
        )
    return target
