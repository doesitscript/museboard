"""Restore only matching sample inputs without modifying vendor source."""

import hashlib
import io
import json
import tarfile
from dataclasses import replace
from pathlib import Path

import pytest

from backend.labs.models import LabCase, LabRoots
from backend.labs.prepare import PreparationError, prepare


@pytest.fixture
def package(tmp_path):
    sdk = tmp_path / "sdk"
    sdk.mkdir()
    archive = sdk / "sample.tar.gz"
    with tarfile.open(archive, "w:gz") as bundle:
        for name, content in (
            ("sample/examples/MuseStatsMac/App.xcodeproj/project.pbxproj", b"project"),
            ("sample/examples/MuseStatsMac/Muse.framework/Muse", b"framework"),
            ("sample/examples/MuseStatsMac/Muse.framework/Headers/Muse.h", b"header"),
            ("sample/examples/MuseStatsMac/App-Bridging-Header.h", b"bridge"),
            ("sample/doc/manual.pdf", b"original PDF stays on share"),
        ):
            entry = tarfile.TarInfo(name)
            entry.size = len(content)
            bundle.addfile(entry, io.BytesIO(content))
    source = tmp_path / "vendor"
    source.mkdir()
    (source / "unchanged.txt").write_text("vendor source")
    case = LabCase(
        id="macos-8.0.9",
        sdk_version="8.0.9",
        source_root=source,
        archive_path=archive.relative_to(sdk),
        archive_sha256=hashlib.sha256(archive.read_bytes()).hexdigest(),
        archive_member=Path("sample"),
        project_relative_path=Path("examples/MuseStatsMac/App.xcodeproj"),
        framework_relative_path=Path("examples/MuseStatsMac/Muse.framework/Muse"),
        minimum_macos="13.5",
    )
    return case, LabRoots(sdk_root=sdk, work_root=tmp_path / "work")


def test_preparation_is_repeatable_and_preserves_vendor_source(package):
    case, roots = package
    first = prepare(case, roots)
    second = prepare(case, roots)
    assert first is not None
    assert first.input_hash == second.input_hash
    assert first.project_path.is_dir()
    assert first.framework_path.read_bytes() == b"framework"
    assert (case.source_root / "unchanged.txt").read_text() == "vendor source"
    assert not list(first.root.rglob("*.pdf"))


def test_wrong_archive_hash_does_not_create_work_copy(package):
    case, roots = package
    with pytest.raises(PreparationError, match="checksum"):
        prepare(replace(case, archive_sha256="0" * 64), roots)
    assert not roots.work_root.exists()


def test_missing_archive_is_a_clear_error(package):
    case, roots = package
    (roots.sdk_root / case.archive_path).unlink()
    with pytest.raises(PreparationError, match="archive"):
        prepare(case, roots)


def test_archive_outside_configured_root_is_rejected(package):
    case, roots = package
    with pytest.raises(PreparationError, match="root"):
        prepare(replace(case, archive_path=roots.sdk_root / case.archive_path), roots)


def test_unsafe_tar_member_is_rejected(package):
    case, roots = package
    archive = roots.sdk_root / case.archive_path
    with tarfile.open(archive, "w:gz") as bundle:
        entry = tarfile.TarInfo("sample/examples/../../outside")
        entry.size = 1
        bundle.addfile(entry, io.BytesIO(b"x"))
    case = replace(
        case, archive_sha256=hashlib.sha256(archive.read_bytes()).hexdigest()
    )
    with pytest.raises(PreparationError, match="Unsafe"):
        prepare(case, roots)
    assert not (roots.work_root.parent / "outside").exists()


def test_missing_framework_does_not_leave_a_success_marker(package):
    case, roots = package
    case = replace(
        case, framework_relative_path=case.framework_relative_path / "missing"
    )
    with pytest.raises(PreparationError, match="framework"):
        prepare(case, roots)


def test_modified_inputs_cannot_hide_behind_an_empty_marker(package):
    case, roots = package
    prepared = prepare(case, roots)
    prepared.framework_path.write_bytes(b"modified")
    marker = prepared.root / ".inputs.json"
    value = json.loads(marker.read_text())
    value["files"] = {}
    marker.write_text(json.dumps(value))
    with pytest.raises(PreparationError):
        prepare(case, roots)
