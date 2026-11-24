"""Restore matching sample inputs into private, verified working copies."""

import hashlib
import tarfile
import tempfile
from dataclasses import dataclass
from pathlib import Path, PurePosixPath

from pydantic import BaseModel, ConfigDict, ValidationError

from backend.labs.models import LabCase, LabRoots


class PreparationError(ValueError):
    """Inputs cannot safely prepare the requested lab."""


@dataclass(frozen=True)
class PreparedLab:
    """Paths and provenance for one isolated SDK version."""

    root: Path
    project_path: Path
    framework_path: Path
    input_hash: str


class _Inputs(BaseModel):
    model_config = ConfigDict(extra="forbid")
    sha256: str
    files: dict[str, str]


def _digest(path: Path) -> str:
    with path.open("rb") as source:
        return hashlib.file_digest(source, "sha256").hexdigest()


def _result(case: LabCase, root: Path) -> PreparedLab:
    package = root / case.archive_member
    project = package / case.project_relative_path
    framework = package / case.framework_relative_path
    if not (project / "project.pbxproj").is_file():
        raise PreparationError("Archive is missing the sample project")
    binary = framework / "Muse" if framework.is_dir() else framework
    header = (
        framework / "Headers/Muse.h"
        if framework.is_dir()
        else framework.parent / "Headers/Muse.h"
    )
    bridge = project.parent / f"{project.stem}-Bridging-Header.h"
    if not binary.is_file() or not header.is_file() or not bridge.is_file():
        raise PreparationError("Archive is missing framework or bridging header inputs")
    return PreparedLab(root, project, framework, case.archive_sha256)


def _members(bundle: tarfile.TarFile, case: LabCase) -> list[tarfile.TarInfo]:
    selected = []
    prefix = PurePosixPath(case.archive_member.as_posix()) / "examples"
    for member in bundle.getmembers():
        path = PurePosixPath(member.name)
        if path.is_absolute() or ".." in path.parts or "\\" in member.name:
            raise PreparationError("Unsafe archive member path")
        if not path.is_relative_to(prefix) or path.suffix.lower() == ".pdf":
            continue
        if not (member.isfile() or member.isdir()):
            raise PreparationError("Unsafe archive member type")
        selected.append(member)
    return selected


def _inventory(
    bundle: tarfile.TarFile, members: list[tarfile.TarInfo]
) -> dict[str, str]:
    files = {}
    for member in members:
        if not member.isfile():
            continue
        source = bundle.extractfile(member)
        if source is None:
            raise PreparationError("Unreadable archive member")
        with source:
            digest = hashlib.sha256()
            while block := source.read(1024 * 1024):
                digest.update(block)
            files[member.name] = digest.hexdigest()
    return files


def _existing(case: LabCase, root: Path, expected: _Inputs) -> PreparedLab:
    """Verify the entire source inventory, not a caller-edited marker subset."""
    try:
        recorded = _Inputs.model_validate_json((root / ".inputs.json").read_bytes())
        if recorded != expected:
            raise PreparationError("Existing workspace inventory differs from archive")
        for relative, digest in expected.files.items():
            path = root / relative
            if not path.resolve().is_relative_to(root.resolve()):
                raise PreparationError("Unsafe existing workspace manifest")
            if not path.is_file() or _digest(path) != digest:
                raise PreparationError("Existing prepared inputs were modified")
    except (OSError, ValidationError, ValueError) as error:
        raise PreparationError("Cannot reuse the existing workspace") from error
    return _result(case, root)


def _publish(case: LabCase, roots: LabRoots, bundle: tarfile.TarFile) -> PreparedLab:
    members = _members(bundle, case)
    expected = _Inputs(sha256=case.archive_sha256, files=_inventory(bundle, members))
    target = roots.work_root / case.id
    if not target.resolve().is_relative_to(roots.work_root.resolve()):
        raise PreparationError("Case path is outside the work root")
    if target.exists():
        return _existing(case, target, expected)
    roots.work_root.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(
        prefix="prepare-", dir=roots.work_root
    ) as temporary:
        staging = Path(temporary) / "inputs"
        staging.mkdir()
        bundle.extractall(staging, members=members, filter="data")
        _result(case, staging)
        (staging / ".inputs.json").write_text(expected.model_dump_json())
        try:
            staging.rename(target)
        except OSError as error:
            if target.is_dir():
                return _existing(case, target, expected)
            raise PreparationError("Cannot publish the prepared workspace") from error
    return _result(case, target)


def prepare(case: LabCase, roots: LabRoots) -> PreparedLab:
    """Keep one verified file descriptor through checksum and extraction."""
    if case.archive_path.is_absolute() or ".." in case.archive_path.parts:
        raise PreparationError("Archive must be relative to the SDK root")
    archive = roots.sdk_root / case.archive_path
    if not archive.resolve().is_relative_to(roots.sdk_root.resolve()):
        raise PreparationError("Archive is outside the SDK root")
    try:
        with archive.open("rb") as source:
            if hashlib.file_digest(source, "sha256").hexdigest() != case.archive_sha256:
                raise PreparationError(
                    "SDK archive checksum does not match the catalog"
                )
            source.seek(0)
            with tarfile.open(fileobj=source, mode="r:*") as bundle:
                return _publish(case, roots, bundle)
    except (OSError, tarfile.TarError) as error:
        raise PreparationError("Cannot read or extract the SDK archive") from error
