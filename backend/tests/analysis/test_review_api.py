"""Real local HTTP and persistent offline review integration."""

import json
from collections.abc import Callable

from fastapi.testclient import TestClient

from backend.acquisition.api import create_app
from backend.capture.manager import CaptureManager
from backend.capture.models import Capture


def test_reviews_reopen_after_service_restart_without_mutating_the_source(
    captures: CaptureManager, recording: Callable[..., Capture]
) -> None:
    capture = recording(1100)
    source = captures.root / capture.id / "samples.ndjson"
    original = source.read_bytes()
    database = captures.store.database
    base = f"/api/captures/{capture.id}/reviews"
    with TestClient(create_app(database=database)) as client:
        assert client.get(base).json() == []
        response = client.post(base, json={"range_id": None})
        assert response.status_code == 201
        body = response.json()
        assert body["algorithm_version"] == "activity_summary_v1"
        assert body["schema_version"] == 1
        assert body["channels"][0]["peak_hz"] == 10

    path = source.parent / "analysis" / f"{body['id']}.json"
    assert json.loads(path.read_text()) == body
    assert path.stat().st_mode & 0o777 == 0o600
    assert source.read_bytes() == original
    assert captures.store.get(capture.id) == capture
    source.rename(source.with_suffix(".fixture"))
    with TestClient(create_app(database=database)) as client:
        listing = client.get(base).json()
        assert len(listing) == 1
        assert listing[0]["id"] == body["id"]
        assert "channels" not in listing[0]
        assert client.get(f"{base}/{body['id']}").json() == body
        path.write_text(json.dumps({**body, "sample_count": 2}))
        response = client.get(f"{base}/{body['id']}")
        assert response.status_code == 409
        assert "invalid" in response.json()["detail"].lower()


def test_review_routes_reject_active_open_unknown_and_path_requests(
    captures: CaptureManager, recording: Callable[..., Capture]
) -> None:
    capture = recording(32)
    root = f"/api/captures/{capture.id}"
    with TestClient(create_app(database=captures.store.database)) as client:
        marker = client.post(
            f"{root}/markers", json={"kind": "range_start", "at_seconds": 0}
        ).json()
        refused = client.post(f"{root}/reviews", json={"range_id": marker["range_id"]})
        assert refused.status_code == 409
        assert "completed range" in refused.json()["detail"]
        assert client.get(f"{root}/reviews/{'0' * 64}").status_code == 404
        assert client.get(f"{root}/reviews/manifest.json").status_code == 409
        assert client.get(f"{root}/reviews/%2E%2E%2Fmanifest.json").status_code == 404
        assert client.get("/api/captures/unknown/reviews").status_code == 409

        captures.store.save(capture.model_copy(update={"status": "recording"}))
        response = client.post(f"{root}/reviews", json={"range_id": None})
        assert response.status_code == 409
        assert "Stop recording" in response.json()["detail"]
        captures.store.save(capture)
