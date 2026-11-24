"""Exercise native build orchestration without treating it as an SDK build."""

import json
from pathlib import Path
from subprocess import CompletedProcess

import pytest

from backend.labs.catalog import load_catalog
from backend.labs.platforms import build, macos
from backend.labs.platforms.base import HostInfo
from backend.labs.prepare import PreparedLab


@pytest.fixture
def inputs(tmp_path, monkeypatch):
    case = load_catalog(Path(__file__).resolve().parents[3])[-1]
    package = tmp_path / case.archive_member
    project = package / case.project_relative_path
    framework = package / case.framework_relative_path
    project.mkdir(parents=True)
    (project / "project.pbxproj").touch()
    (framework / "Headers").mkdir(parents=True)
    (framework / "Muse").touch()
    (framework / "Headers/Muse.h").touch()
    monkeypatch.setattr(macos, "read_framework_architectures", lambda _: ("arm64",))
    prepared = PreparedLab(tmp_path, project, framework, case.archive_sha256)
    host = HostInfo(
        "Darwin",
        "arm64",
        "14.0",
        Path("/Applications/Xcode.app/Contents/Developer"),
        "Xcode 15.2",
        "14.2",
        "MS-03",
    )
    return case, prepared, host


def test_build_uses_discovered_scheme_and_quoted_argument_array(inputs, monkeypatch):
    case, prepared, host = inputs
    calls = []

    def run(args, **_kwargs):
        calls.append(args)
        if "-list" in args:
            return CompletedProcess(
                args, 0, json.dumps({"project": {"schemes": ["MuseStatsMac"]}}), ""
            )
        return CompletedProcess(args, 0, "built", "")

    monkeypatch.setattr(build.subprocess, "run", run)
    result = build.build_sample(case, prepared, host)
    assert result is not None
    assert result.status == "passed"
    assert calls[0][0].endswith("Contents/Developer/usr/bin/xcodebuild")
    assert str(prepared.project_path) in calls[0]
    assert calls[1][calls[1].index("-scheme") + 1] == "MuseStatsMac"
    assert "arch=arm64" in calls[1][calls[1].index("-destination") + 1]
    assert result.log_path is not None
    assert Path(result.log_path).read_text() == "built"


def test_nonzero_build_is_not_passed(inputs, monkeypatch):
    case, prepared, host = inputs

    def run(args, **_kwargs):
        if "-list" in args:
            return CompletedProcess(
                args, 0, '{"project":{"schemes":["MuseStatsMac"]}}', ""
            )
        return CompletedProcess(args, 65, "", "native compiler failed")

    monkeypatch.setattr(build.subprocess, "run", run)
    result = build.build_sample(case, prepared, host)
    assert result.status == "failed"
    assert result.log_path is not None
    assert "native compiler failed" in Path(result.log_path).read_text()


def test_monterey_block_does_not_launch_xcode(inputs, monkeypatch):
    case, prepared, _host = inputs

    def unexpected(*_args, **_kwargs):
        pytest.fail("Incompatible host started a build")

    monkeypatch.setattr(build.subprocess, "run", unexpected)
    result = build.build_sample(case, prepared, HostInfo("Darwin", "x86_64", "12.7.6"))
    assert result.status == "blocked"


def test_empty_scheme_output_is_a_failure(inputs, monkeypatch):
    case, prepared, host = inputs
    monkeypatch.setattr(
        build.subprocess, "run", lambda args, **_kw: CompletedProcess(args, 0, "{}", "")
    )
    result = build.build_sample(case, prepared, host)
    assert result.status == "failed"


def test_build_history_does_not_overwrite_previous_run_log(inputs, monkeypatch):
    case, prepared, host = inputs
    counter = 0

    def run(args, **_kwargs):
        nonlocal counter
        if "-list" in args:
            return CompletedProcess(
                args, 0, '{"project":{"schemes":["MuseStatsMac"]}}', ""
            )
        counter += 1
        return CompletedProcess(args, 0, f"build {counter}", "")

    monkeypatch.setattr(build.subprocess, "run", run)
    first = build.build_sample(case, prepared, host)
    second = build.build_sample(case, prepared, host)
    assert first.log_path is not None
    assert second.log_path is not None
    assert first.log_path != second.log_path
    assert Path(first.log_path).read_text() == "build 1"


def test_builds_use_separate_derived_data(inputs, monkeypatch):
    case, prepared, host = inputs
    calls = []

    def run(args, **_kwargs):
        if "-list" in args:
            return CompletedProcess(
                args, 0, '{"project":{"schemes":["MuseStatsMac"]}}', ""
            )
        calls.append(args)
        return CompletedProcess(args, 0, "built", "")

    monkeypatch.setattr(build.subprocess, "run", run)
    build.build_sample(case, prepared, host)
    build.build_sample(case, prepared, host)
    paths = [args[args.index("-derivedDataPath") + 1] for args in calls]
    assert paths[0] != paths[1]
