"""Registry and pending-result contract for stored-session algorithms."""

from collections.abc import Callable

from fastapi.testclient import TestClient

from backend.acquisition.api import create_app
from backend.capture.manager import CaptureManager
from backend.capture.models import Capture


def test_algorithm_registry_and_pending_result(
    captures: CaptureManager, recording: Callable[..., Capture]
) -> None:
    capture = recording(1024)
    with TestClient(create_app(database=captures.store.database)) as client:
        algorithms = client.get("/api/analysis/algorithms")
        assert algorithms.status_code == 200
        assert algorithms.json() == [
            {
                "id": "blink_spike_candidates",
                "version": "1.0.0",
                "name": "Blink-test spike candidates",
                "result_schema": "blink_spike_candidates_v1",
                "status": "implementation_pending",
                "description": (
                    "User-implemented spike detection on the saved blink-test "
                    "recording."
                ),
            }
        ]

        response = client.post(
            f"/api/analysis/captures/{capture.id}/algorithms/blink_spike_candidates"
        )
        assert response.status_code == 200
        body = response.json()
        assert body["result_schema"] == "blink_spike_candidates_v1"
        assert len(body["source_sha256"]) == 64
        assert len(body["marker_snapshot_sha256"]) == 64
        assert body["result"]["status"] == "implementation_pending"
        assert body["result"]["candidates"] == []
        assert "no findings were produced" in body["result"]["message"]
        report_id = body["id"]
        assert len(report_id) == 64
        repeated = client.post(
            f"/api/analysis/captures/{capture.id}/algorithms/blink_spike_candidates"
        )
        assert repeated.json() == body

        listing = client.get(
            "/api/analysis/captures/"
            f"{capture.id}/algorithms/blink_spike_candidates/results"
        )
        assert listing.status_code == 200
        assert listing.json()[0]["id"] == report_id
        assert "result" not in listing.json()[0]
        reopened = client.get(
            "/api/analysis/captures/"
            f"{capture.id}/algorithms/blink_spike_candidates/results/{report_id}"
        )
        assert reopened.status_code == 200
        assert reopened.json() == body
        report_path = (
            captures.root
            / capture.id
            / "analysis"
            / "algorithms"
            / "blink_spike_candidates"
            / f"{report_id}.json"
        )
        assert report_path.stat().st_mode & 0o777 == 0o600


def test_algorithm_route_rejects_active_or_unknown_recordings(
    captures: CaptureManager, recording: Callable[..., Capture]
) -> None:
    capture = recording(1024)
    path = f"/api/analysis/captures/{capture.id}/algorithms/blink_spike_candidates"
    with TestClient(create_app(database=captures.store.database)) as client:
        captures.store.save(capture.model_copy(update={"status": "recording"}))
        active = client.post(path)
        assert active.status_code == 409
        assert "Stop recording" in active.json()["detail"]

        captures.store.save(capture)
        missing = client.post(
            "/api/analysis/captures/unknown/algorithms/blink_spike_candidates"
        )
        assert missing.status_code == 409


def test_algorithm_route_rejects_malformed_source(
    captures: CaptureManager, recording: Callable[..., Capture]
) -> None:
    capture = recording(1024)
    source = captures.root / capture.id / "samples.ndjson"
    source.write_text("{}\n", encoding="utf-8")
    with TestClient(create_app(database=captures.store.database)) as client:
        response = client.post(
            f"/api/analysis/captures/{capture.id}/algorithms/blink_spike_candidates"
        )
    assert response.status_code == 409
    assert "invalid sample row" in response.json()["detail"]
