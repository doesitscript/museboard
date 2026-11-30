"""Lightweight host OS and architecture probe for acquisition readiness."""

import platform
from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class HostInfo:
    system: str
    architecture: str
    macos_version: str | None = None
    headband_model: str | None = None


def probe_host(*, headband_model: str | None = None) -> HostInfo:
    """Collect OS, architecture, and macOS version without requiring Xcode."""
    system = platform.system()
    macos_version = platform.mac_ver()[0] or None if system == "Darwin" else None
    return HostInfo(
        system=system,
        architecture=platform.machine(),
        macos_version=macos_version,
        headband_model=headband_model,
    )
