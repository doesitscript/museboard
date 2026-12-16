"""Registry, immutable completed reports and synthetic-demo API contracts."""

import json
from collections.abc import Callable

from fastapi.testclient import TestClient

from backend.acquisition.api import create_app
from backend.analysis.spike_demo import generate_spike_demo
from backend.capture.manager import CaptureManager
from backend.capture.models import Capture


def test_algorithm_registry_and_complete_result(
    captures: CaptureManager, recording: Callable[..., Capture]
) -> None:
    capture = recording(1024)
    with TestClient(create_app(database=captures.store.database)) as client:
        algorithms = client.get("/api/analysis/algorithms")
        assert algorithms.status_code == 200
        descriptor = algorithms.json()[0]
        assert descriptor["id"] == "blink_spike_candidates"
        assert descriptor["version"] == "1.1.0"
        assert descriptor["status"] == "ready"

        response = client.post(
            f"/api/analysis/captures/{capture.id}/algorithms/blink_spike_candidates"
        )
        assert response.status_code == 200
        body = response.json()
        assert body["result_schema"] == "blink_spike_candidates_v1"
        assert len(body["source_sha256"]) == 64
        assert len(body["marker_snapshot_sha256"]) == 64
        assert body["result"]["status"] == "complete"
        assert body["result"]["candidates"] == []
        assert "not confirmed blinks" in body["result"]["message"]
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


def test_synthetic_demo_is_repeatable_and_does_not_create_captures(captures):
    with TestClient(create_app(database=captures.store.database)) as client:
        before = client.get("/api/captures").json()
        response = client.get("/api/analysis/spike-demo")
        assert response.status_code == 200
        body = response.json()
        assert body["source"] == "synthetic"
        assert len(body["samples"]) == 3000
        assert body["injected_spikes"] == len(body["candidates"]) == 3
        for peak in body["candidates"]:
            assert (
                body["samples"][round(peak["elapsed_seconds"] * 1000)]
                == peak["amplitude"]
            )
        assert client.get("/api/analysis/spike-demo").json() == body
        assert client.get("/api/captures").json() == before


# TODO N18: Invented pulses exercise the saved-source path, not real blink detection.
def test_saved_recording_detects_generated_pulses_and_reopens(captures, recording):
    capture = recording(3000, channels=("AF7",))
    path = captures.root / capture.id / "samples.ndjson"
    rows = [json.loads(line) for line in path.read_text().splitlines()]
    demo = generate_spike_demo()
    for index, (row, value) in enumerate(zip(rows, demo.samples, strict=True)):
        row["elapsed_seconds"] = index / 1000
        row["event"]["timestamp_us"] = index * 1000
        row["event"]["values"] = [value]
    content = "".join(json.dumps(row) + "\n" for row in rows)
    path.write_text(content)
    with TestClient(create_app(database=captures.store.database)) as client:
        route = f"/api/analysis/captures/{capture.id}/algorithms/blink_spike_candidates"
        response = client.post(route)
        assert response.status_code == 200
        body = response.json()
        assert body["result"]["status"] == "complete"
        peaks = body["result"]["candidates"]
        assert len(peaks) == 3
        assert [peak["elapsed_seconds"] for peak in peaks] == [
            peak.elapsed_seconds for peak in demo.candidates
        ]
        assert all(peak["channel"] == "AF7" for peak in peaks)
        assert path.read_text() == content
        assert client.get(f"{route}/results/{body['id']}").json() == body
