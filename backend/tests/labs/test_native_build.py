import plistlib
import subprocess
from dataclasses import replace
from pathlib import Path

import pytest

from backend.labs.catalog import load_catalog
from backend.labs.models import LabCase
from backend.labs.platforms import native_build
from backend.labs.prepare import PreparedLab

REPO = Path(__file__).resolve().parents[3]


@pytest.fixture
def inputs(tmp_path: Path) -> tuple[LabCase, PreparedLab]:
    case = next(case for case in load_catalog(REPO) if case.sdk_version == "7.2.2")
    root = tmp_path / "work with spaces"
    package = root / case.archive_member
    project = package / case.project_relative_path
    project.mkdir(parents=True)
    framework = package / case.framework_relative_path
    (framework / "Headers").mkdir(parents=True)
    (framework / "Headers/Muse.h").write_text("header")
    (framework / "Muse").write_bytes(b"library")
    return case, PreparedLab(root, project, framework, case.archive_sha256)


@pytest.fixture
def toolchain(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> list[tuple[str, ...]]:
    commands: list[tuple[str, ...]] = []
    sdk = tmp_path / "Selected SDK"
    sdk.mkdir()
    (sdk / "SDKSettings.plist").write_bytes(b"SDK identity")
    compiler = tmp_path / "Selected compiler"
    compiler.write_bytes(b"swiftc")
    monkeypatch.setattr(native_build.platform, "system", lambda: "Darwin")
    monkeypatch.setattr(native_build.platform, "machine", lambda: "x86_64")
    monkeypatch.setattr(
        native_build.platform, "mac_ver", lambda: ("12.7.6", ("", "", ""), "x86_64")
    )

    def run(
        command: tuple[str, ...], **kwargs: object
    ) -> subprocess.CompletedProcess[str]:
        commands.append(command)
        assert command[:3] == ("/usr/bin/xcrun", "--sdk", "macosx")
        assert kwargs.get("shell") is not True
        if "--show-sdk-path" in command:
            return subprocess.CompletedProcess(command, 0, f"{sdk}\n", "")
        if "--show-sdk-version" in command:
            return subprocess.CompletedProcess(command, 0, "13.1\n", "")
        if "--find" in command:
            return subprocess.CompletedProcess(command, 0, f"{compiler}\n", "")
        if "--version" in command:
            return subprocess.CompletedProcess(command, 0, "Swift 5.7.2\n", "")
        output = Path(command[command.index("-o") + 1])
        output.write_bytes(b"Mach-O")
        output.chmod(0o700)
        return subprocess.CompletedProcess(command, 0, "compiler output", "")

    monkeypatch.setattr(native_build.subprocess, "run", run)
    return commands


def test_build_uses_prepared_framework_and_embeds_matching_bundle_identity(
    inputs: tuple[LabCase, PreparedLab],
    toolchain: list[tuple[str, ...]],
    tmp_path: Path,
) -> None:
    case, prepared = inputs
    result = native_build.build_native(case, prepared, tmp_path / "reports with spaces")
    assert result.status == "passed", result.message
    assert result.binary_path is not None
    executable = result.binary_path
    assert executable.read_bytes() == b"Mach-O"
    assert executable.parts[-4:] == (
        "MuseBridge.app",
        "Contents",
        "MacOS",
        "MuseBridge",
    )
    plist = executable.parents[1] / "Info.plist"
    bundle = plistlib.loads(plist.read_bytes())
    assert bundle["CFBundleShortVersionString"] == "7.2.2"
    assert bundle["NSBluetoothAlwaysUsageDescription"]
    compile_command = toolchain[-1]
    assert compile_command[:4] == ("/usr/bin/xcrun", "--sdk", "macosx", "swiftc")
    assert compile_command[compile_command.index("-F") + 1] == str(
        prepared.framework_path.parent
    )
    assert "MUSE_SDK_7_2_2" in compile_command
    assert "x86_64-apple-macosx12.3" in compile_command
    assert compile_command[compile_command.index("__info_plist") + 2].endswith(
        "Contents/Info.plist"
    )
    assert compile_command.count("-framework") == 3
    assert result.source_hash
    assert result.framework_hash
    assert result.toolchain_hash
    assert result.log_path is not None
    assert Path(result.log_path).read_text() == "compiler output"

    # The same inputs and artifact directory use the intact linked worker.
    same_result = native_build.build_native(
        case, prepared, tmp_path / "reports with spaces"
    )
    assert same_result.binary_path == result.binary_path
    assert sum("-o" in command for command in toolchain) == 1

    next_result = native_build.build_native(case, prepared, tmp_path / "reports")
    assert next_result.source_hash == result.source_hash
    assert next_result.toolchain_hash == result.toolchain_hash
    assert next_result.framework_hash == result.framework_hash
    assert next_result.binary_path != result.binary_path


def test_build_blocks_unmatched_preparation_before_touching_toolchain(
    inputs: tuple[LabCase, PreparedLab],
    toolchain: list[tuple[str, ...]],
    tmp_path: Path,
) -> None:
    case, prepared = inputs
    result = native_build.build_native(
        case, replace(prepared, input_hash="wrong"), tmp_path
    )
    assert result.status == "blocked"
    assert "prepared SDK" in result.message
    assert toolchain == []


def test_build_blocks_8_0_9_on_monterey_without_lowering_target(
    inputs: tuple[LabCase, PreparedLab],
    toolchain: list[tuple[str, ...]],
    tmp_path: Path,
) -> None:
    _, prepared = inputs
    case = next(case for case in load_catalog(REPO) if case.sdk_version == "8.0.9")
    result = native_build.build_native(case, prepared, tmp_path)
    assert result.status == "blocked"
    assert "macOS 13.5" in result.message
    assert "12.7.6" in result.message
    assert toolchain == []


def test_build_retains_compiler_diagnostics_on_failure(
    inputs: tuple[LabCase, PreparedLab],
    toolchain: list[tuple[str, ...]],
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    case, prepared = inputs
    original_run = native_build.subprocess.run

    def run(
        command: tuple[str, ...], **kwargs: object
    ) -> subprocess.CompletedProcess[str]:
        if "-o" in command:
            return subprocess.CompletedProcess(command, 1, "", "linker diagnostic")
        return original_run(command, text=True, check=False)

    monkeypatch.setattr(native_build.subprocess, "run", run)
    result = native_build.build_native(case, prepared, tmp_path)
    assert result.status == "failed"
    assert result.binary_path is None
    assert result.log_path is not None
    assert Path(result.log_path).read_text() == "linker diagnostic"


def test_modified_cached_binary_cannot_be_reused(
    inputs: tuple[LabCase, PreparedLab],
    toolchain: list[tuple[str, ...]],
    tmp_path: Path,
) -> None:
    case, prepared = inputs
    first = native_build.build_native(case, prepared, tmp_path)
    assert first.binary_path is not None
    first.binary_path.write_bytes(b"modified")

    replacement = native_build.build_native(case, prepared, tmp_path)

    assert replacement.status == "passed"
    assert replacement.binary_path is not None
    assert replacement.binary_path != first.binary_path
    assert replacement.binary_path.read_bytes() == b"Mach-O"
    assert sum("-o" in command for command in toolchain) == 2
