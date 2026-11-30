"""Restore only matching SDK inputs without modifying source archives."""

import hashlib
import io
import json
import tarfile
from dataclasses import replace
from pathlib import Path

import pytest

from backend.acquisition.models import SdkRoots, SdkTarget
from backend.acquisition.prepare import PreparationError, prepare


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
    target = SdkTarget(
        id="macos-8.0.9",
        sdk_version="8.0.9",
        archive_path=archive.relative_to(sdk),
        archive_sha256=hashlib.sha256(archive.read_bytes()).hexdigest(),
        archive_member=Path("sample"),
        project_relative_path=Path("examples/MuseStatsMac/App.xcodeproj"),
        framework_relative_path=Path("examples/MuseStatsMac/Muse.framework/Muse"),
        minimum_macos="13.5",
    )
    return target, SdkRoots(sdk_root=sdk, work_root=tmp_path / "work")


def test_preparation_is_repeatable_and_excludes_pdfs(package):
    target, roots = package
    first = prepare(target, roots)
    second = prepare(target, roots)
    assert first is not None
    assert first.input_hash == second.input_hash
    assert first.project_path.is_dir()
    assert first.framework_path.read_bytes() == b"framework"
    assert not list(first.root.rglob("*.pdf"))


def test_wrong_archive_hash_does_not_create_work_copy(package):
    target, roots = package
    with pytest.raises(PreparationError, match="checksum"):
        prepare(replace(target, archive_sha256="0" * 64), roots)
    assert not roots.work_root.exists()


def test_missing_archive_is_a_clear_error(package):
    target, roots = package
    (roots.sdk_root / target.archive_path).unlink()
    with pytest.raises(PreparationError, match="archive"):
        prepare(target, roots)


def test_archive_outside_configured_root_is_rejected(package):
    target, roots = package
    with pytest.raises(PreparationError, match="root"):
        prepare(
            replace(target, archive_path=roots.sdk_root / target.archive_path), roots
        )


def test_unsafe_tar_member_is_rejected(package):
    target, roots = package
    archive = roots.sdk_root / target.archive_path
    with tarfile.open(archive, "w:gz") as bundle:
        entry = tarfile.TarInfo("sample/examples/../../outside")
        entry.size = 1
        bundle.addfile(entry, io.BytesIO(b"x"))
    target = replace(
        target, archive_sha256=hashlib.sha256(archive.read_bytes()).hexdigest()
    )
    with pytest.raises(PreparationError, match="Unsafe"):
        prepare(target, roots)
    assert not (roots.work_root.parent / "outside").exists()


def test_missing_framework_does_not_leave_a_success_marker(package):
    target, roots = package
    target = replace(
        target, framework_relative_path=target.framework_relative_path / "missing"
    )
    with pytest.raises(PreparationError, match="framework"):
        prepare(target, roots)


def test_modified_inputs_cannot_hide_behind_an_empty_marker(package):
    target, roots = package
    prepared = prepare(target, roots)
    prepared.framework_path.write_bytes(b"modified")
    marker = prepared.root / ".inputs.json"
    value = json.loads(marker.read_text())
    value["files"] = {}
    marker.write_text(json.dumps(value))
    with pytest.raises(PreparationError):
        prepare(target, roots)
