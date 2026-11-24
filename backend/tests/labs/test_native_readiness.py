"""Acquisition and original-sample builds have different tool prerequisites."""

from dataclasses import asdict

from backend.labs.service import LabService


def test_catalog_reports_acquisition_readiness_separately_from_build(
    tmp_path, monkeypatch
):
    monkeypatch.delenv("MUSEBOARD_SDK_ROOT", raising=False)
    monkeypatch.setenv("MUSEBOARD_TRANSPORT", "libmuse")
    service = LabService.from_environment(database=tmp_path / "runs.sqlite")
    case = asdict(service.list_labs()[0])
    assert case["acquisition"]["status"] == "blocked"
    assert "MUSEBOARD_SDK_ROOT" in " ".join(case["acquisition"]["reasons"])
