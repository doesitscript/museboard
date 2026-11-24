from dataclasses import replace
from pathlib import Path
from subprocess import CompletedProcess

import pytest

from backend.labs.models import LabCase
from backend.labs.platforms import macos
from backend.labs.platforms.base import HostInfo


@pytest.fixture
def case(tmp_path: Path) -> LabCase:
    project = Path("examples/MuseStatsMac/MuseStatsMac.xcodeproj")
    framework = Path("examples/MuseStatsMac/Muse.framework")
    (tmp_path / project).mkdir(parents=True)
    (tmp_path / project / "project.pbxproj").touch()
    (tmp_path / framework / "Headers").mkdir(parents=True)
    (tmp_path / framework / "Muse").touch()
    (tmp_path / framework / "Headers/Muse.h").touch()
    return LabCase(
        id="macos-8.0.9",
        sdk_version="8.0.9",
        source_root=tmp_path,
        archive_path=Path("libmuse_macos_8.0.9.tar.gz"),
        archive_sha256="a" * 64,
        archive_member=Path("libmuse_macos_8.0.9"),
        project_relative_path=project,
        framework_relative_path=framework,
        minimum_macos="13.5",
    )


@pytest.fixture
def compatible_host(monkeypatch: pytest.MonkeyPatch) -> HostInfo:
    monkeypatch.setattr(macos, "read_framework_architectures", lambda _: ("x86_64",))
    return HostInfo(
        system="Darwin",
        architecture="x86_64",
        macos_version="13.5.0",
        developer_dir=Path("/Applications/Xcode.app/Contents/Developer"),
        xcode_version="Xcode 15.2",
        macos_sdk_version="14.2",
        headband_model="MS-03",
    )


def test_compatible_prerequisites_are_ready(
    case: LabCase, compatible_host: HostInfo
) -> None:
    result = macos.preflight(case, host=compatible_host)
    assert result.status == "ready"
    assert result.reasons == ()
    assert result.host.headband_model == "MS-03"
    assert result.framework_architectures == ("x86_64",)


def test_809_blocks_on_monterey(case: LabCase, compatible_host: HostInfo) -> None:
    older_host = replace(compatible_host, macos_version="12.7.6")
    result = macos.preflight(case, host=older_host)
    assert result.status == "blocked"
    assert any("13.5" in reason and "12.7.6" in reason for reason in result.reasons)


def test_missing_framework_binary_blocks(
    case: LabCase, compatible_host: HostInfo
) -> None:
    (case.source_root / case.framework_relative_path / "Muse").unlink()
    result = macos.preflight(case, host=compatible_host)
    assert result.status == "blocked"
    assert any("Muse.framework/Muse" in reason for reason in result.reasons)


def test_framework_must_match_host_architecture(
    case: LabCase, compatible_host: HostInfo
) -> None:
    result = macos.preflight(case, host=replace(compatible_host, architecture="arm64"))
    assert result.status == "blocked"
    assert any("arm64" in reason for reason in result.reasons)


def test_sdk_older_than_deployment_floor_blocks(
    case: LabCase, compatible_host: HostInfo
) -> None:
    host = replace(compatible_host, macos_sdk_version="12.3")
    result = macos.preflight(case, host=host)
    assert result.status == "blocked"
    assert any("macOS SDK 12.3" in reason for reason in result.reasons)


def test_linux_blocks_without_running_native_commands(
    case: LabCase, monkeypatch: pytest.MonkeyPatch
) -> None:
    def unexpected_probe(*_args: str) -> CompletedProcess[str]:
        pytest.fail("Linux preflight started a macOS command")

    monkeypatch.setattr(macos.platform, "system", lambda: "Linux")
    monkeypatch.setattr(macos, "_run", unexpected_probe)
    result = macos.preflight(case)
    assert result.status == "blocked"
    assert result.host.system == "Linux"
    assert any("Linux" in reason for reason in result.reasons)


def test_clt_with_path_stub_cannot_satisfy_xcode(
    case: LabCase, tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    stub = tmp_path / "xcodebuild"
    stub.write_text('#!/bin/sh\necho "Xcode 15.2"\n')
    stub.chmod(0o755)
    monkeypatch.setenv("PATH", str(tmp_path))
    monkeypatch.setattr(macos.platform, "system", lambda: "Darwin")
    monkeypatch.setattr(macos.platform, "mac_ver", lambda: ("14.0", ("", "", ""), ""))
    clt = "/Library/Developer/CommandLineTools"

    def run(*args: str) -> CompletedProcess[str]:
        if args == ("/usr/bin/xcode-select", "--print-path"):
            return CompletedProcess(args, 0, clt + "\n", "")
        if args[0] == "/usr/bin/lipo":
            return CompletedProcess(args, 0, "x86_64 arm64\n", "")
        pytest.fail(f"Unexpected Xcode probe for Command Line Tools: {args}")

    monkeypatch.setattr(macos, "_run", run)
    result = macos.preflight(case)
    assert result.status == "blocked"
    assert result.host.developer_dir == Path(clt)
    assert result.host.xcode_version is None
    assert any("full Xcode" in reason for reason in result.reasons)


def test_host_probe_uses_selected_app_and_reports_sdk(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    developer = tmp_path / "Xcode-beta.app/Contents/Developer"
    builder = developer / "usr/bin/xcodebuild"
    builder.parent.mkdir(parents=True)
    builder.touch(mode=0o755)
    monkeypatch.setattr(macos.platform, "system", lambda: "Darwin")
    monkeypatch.setattr(macos.platform, "machine", lambda: "arm64")
    monkeypatch.setattr(macos.platform, "mac_ver", lambda: ("14.0", ("", "", ""), ""))

    def run(*args: str) -> CompletedProcess[str]:
        stdout = {
            ("/usr/bin/xcode-select", "--print-path"): f"{developer}\n",
            (str(builder), "-version"): "Xcode 15.2\nBuild version 15C500b\n",
            ("/usr/bin/xcrun", "--sdk", "macosx", "--show-sdk-version"): "14.2\n",
        }.get(args)
        assert stdout is not None, args
        return CompletedProcess(args, 0, stdout, "")

    monkeypatch.setattr(macos, "_run", run)
    host = macos.probe_host(headband_model="MS-03")
    assert host.developer_dir == developer
    assert host.xcode_version == "Xcode 15.2\nBuild version 15C500b"
    assert host.macos_sdk_version == "14.2"
    assert host.architecture == "arm64"
    assert host.headband_model == "MS-03"


def test_clt_blocker_explains_installation_is_needed(case, compatible_host):
    host = replace(
        compatible_host,
        developer_dir=Path("/Library/Developer/CommandLineTools"),
        xcode_version=None,
        macos_sdk_version=None,
    )
    result = macos.preflight(case, host=host)
    reason = " ".join(result.reasons)
    assert "Command Line Tools are selected" in reason
    assert "Install a compatible Xcode.app" in reason
    assert "full Xcode" in reason
