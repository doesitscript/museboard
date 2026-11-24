import json
from pathlib import Path

import pytest

from backend.labs.__main__ import main
from backend.labs.store import RunStore
from backend.tests.labs.session_fixtures import CASE_ID


def test_verify_exits_nonzero_and_persists_native_blocker(
    tmp_path: Path, capsys: pytest.CaptureFixture[str], monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.delenv("MUSEBOARD_SDK_ROOT", raising=False)
    monkeypatch.setenv("MUSEBOARD_TRANSPORT", "libmuse")
    database = tmp_path / "isolated.sqlite"
    assert main(["verify", CASE_ID], database=database) == 1
    result = json.loads(capsys.readouterr().out)
    assert result["status"] == "blocked"
    assert "MUSEBOARD_SDK_ROOT" in result["message"]
    assert RunStore(database).list()[0].status == "blocked"


def test_cli_prepare_and_build_report_missing_sdk_root(
    tmp_path: Path, capsys: pytest.CaptureFixture[str], monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.delenv("MUSEBOARD_SDK_ROOT", raising=False)
    database = tmp_path / "isolated.sqlite"
    assert main(["prepare", CASE_ID], database=database) == 1
    assert "MUSEBOARD_SDK_ROOT" in capsys.readouterr().err
    assert main(["build", CASE_ID], database=database) == 1
    result = json.loads(capsys.readouterr().out)
    assert result["kind"] == "build"
    assert result["status"] == "blocked"


def test_cli_native_build_reports_missing_sdk_root(tmp_path, capsys, monkeypatch):
    monkeypatch.delenv("MUSEBOARD_SDK_ROOT", raising=False)
    assert main(["build-native", CASE_ID], database=tmp_path / "isolated.sqlite") == 1
    assert "MUSEBOARD_SDK_ROOT" in capsys.readouterr().err
