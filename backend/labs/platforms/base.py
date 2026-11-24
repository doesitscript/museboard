from dataclasses import dataclass
from pathlib import Path
from typing import Literal


@dataclass(frozen=True, slots=True)
class HostInfo:
    system: str
    architecture: str
    macos_version: str | None = None
    developer_dir: Path | None = None
    xcode_version: str | None = None
    macos_sdk_version: str | None = None
    headband_model: str | None = None
    toolchain_diagnostic: str | None = None


@dataclass(frozen=True, slots=True)
class PreflightResult:
    status: Literal["ready", "blocked"]
    reasons: tuple[str, ...]
    host: HostInfo
    framework_architectures: tuple[str, ...] = ()
