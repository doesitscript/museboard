from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True, slots=True)
class LabCase:
    id: str
    sdk_version: str
    source_root: Path
    archive_path: Path
    archive_sha256: str
    archive_member: Path
    project_relative_path: Path
    framework_relative_path: Path
    minimum_macos: str
    supported_architectures: tuple[str, ...] = ("x86_64", "arm64")
    required_test_ids: tuple[str, ...] = ()


@dataclass(frozen=True, slots=True)
class LabRoots:
    sdk_root: Path
    work_root: Path

    def case_work_dir(self, case: LabCase) -> Path:
        return self.work_root / case.id
