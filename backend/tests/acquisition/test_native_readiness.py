"""Runtime readiness reflects configured transport prerequisites cleanly."""

from dataclasses import asdict

from backend.acquisition.service import AcquisitionService


def test_runtime_status_reports_libmuse_blocker_without_sdk_root(tmp_path, monkeypatch):
    monkeypatch.delenv("MUSEBOARD_SDK_ROOT", raising=False)
    monkeypatch.setenv("MUSEBOARD_TRANSPORT", "libmuse")
    service = AcquisitionService.from_environment(database=tmp_path / "runs.sqlite")
    status = asdict(service.runtime_status())
    assert status["transport"] == "libmuse"
    assert status["status"] == "blocked"
    assert "MUSEBOARD_SDK_ROOT" in " ".join(status["reasons"])
