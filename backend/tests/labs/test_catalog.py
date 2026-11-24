import json
from pathlib import Path
from typing import TypedDict

import pytest
from pydantic import TypeAdapter

from backend.labs.catalog import load_catalog
from backend.labs.models import LabRoots

ROOT = Path(__file__).resolve().parents[3]
VERSIONS = {"7.1.1", "7.2.2", "8.0.0", "8.0.5", "8.0.9"}


class Download(TypedDict):
    path: str
    sha256: str


class Downloads(TypedDict):
    source_files: list[Download]


class Origin(TypedDict):
    archive: str
    member: str


class Example(TypedDict):
    path: str
    origin: Origin


def test_catalog_keeps_every_native_mac_release() -> None:
    assert {case.id for case in load_catalog(ROOT)} == {
        f"macos-{version}" for version in VERSIONS
    }


def test_sources_agree_with_download_and_example_manifests() -> None:
    downloads = TypeAdapter(Downloads).validate_json(
        (ROOT / "docs/download-manifest.json").read_bytes()
    )
    examples = TypeAdapter(list[Example]).validate_json(
        (ROOT / "lab/examples-manifest.json").read_bytes()
    )
    hashes = {item["path"]: item["sha256"] for item in downloads["source_files"]}
    origins = {item["path"]: item["origin"] for item in examples}

    for case in load_catalog(ROOT):
        assert case.archive_sha256 == hashes[case.archive_path.as_posix()]
        assert case.source_root.relative_to(ROOT / "lab") == (
            case.archive_path.parent / case.archive_member
        )
        for path in (
            case.project_relative_path / "project.pbxproj",
            case.framework_relative_path / "Muse",
            case.framework_relative_path / "Headers/Muse.h",
        ):
            vendor_file = case.source_root / path
            assert vendor_file.is_file()
            assert origins[vendor_file.relative_to(ROOT / "lab").as_posix()] == {
                "archive": case.archive_path.as_posix(),
                "member": (case.archive_member / path).as_posix(),
            }


def test_case_work_paths_are_isolated(tmp_path: Path) -> None:
    roots = LabRoots(sdk_root=tmp_path / "sdk", work_root=tmp_path / "work")
    paths = {roots.case_work_dir(case) for case in load_catalog(ROOT)}
    assert paths == {roots.work_root / f"macos-{version}" for version in VERSIONS}


@pytest.mark.parametrize(
    ("original", "replacement"),
    [
        ('"macos-7.2.2"', '"macos-7.1.1"'),
        ('"11.3"', '"eleven"'),
        ('"libmuse_macos_7.1.1"', '"../libmuse_macos_7.1.1"'),
        ('"examples/MuseStatsMac/Muse.framework"', '"C:\\\\escape.framework"'),
        ('"210fd3800b7a7fee83294e5e63e6fb530ace82d2699711e594bf9eb963fd72f6"', '"bad"'),
    ],
)
def test_catalog_validates_required_data(
    tmp_path: Path, original: str, replacement: str
) -> None:
    config = tmp_path / "config"
    config.mkdir()
    manifest = (ROOT / "config/labs.json").read_text()
    assert original in manifest
    (config / "labs.json").write_text(manifest.replace(original, replacement, 1))
    with pytest.raises(ValueError, match=r"config/labs\.json"):
        load_catalog(tmp_path)


def test_catalog_cannot_silently_remove_a_required_release(tmp_path: Path) -> None:
    project = Path(__file__).resolve().parents[3]
    entries = json.loads((project / "config/labs.json").read_text())
    (tmp_path / "config").mkdir()
    (tmp_path / "config/labs.json").write_text(json.dumps(entries[:-1]))
    with pytest.raises(ValueError, match="five|matrix|releases"):
        load_catalog(tmp_path)


def test_catalog_cannot_reduce_required_obligations(tmp_path: Path) -> None:
    project = Path(__file__).resolve().parents[3]
    entries = json.loads((project / "config/labs.json").read_text())
    entries[0]["required_test_ids"] = ["T01"]
    (tmp_path / "config").mkdir()
    (tmp_path / "config/labs.json").write_text(json.dumps(entries))
    with pytest.raises(ValueError, match="obligations|tests"):
        load_catalog(tmp_path)


def test_catalog_cannot_lower_the_reviewed_vendor_floor(tmp_path: Path) -> None:
    project = Path(__file__).resolve().parents[3]
    entries = json.loads((project / "config/labs.json").read_text())
    entries[-1]["minimum_macos"] = "12.3"
    (tmp_path / "config").mkdir()
    (tmp_path / "config/labs.json").write_text(json.dumps(entries))
    with pytest.raises(ValueError, match="floor|deployment"):
        load_catalog(tmp_path)
