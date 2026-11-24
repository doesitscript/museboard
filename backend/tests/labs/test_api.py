from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from backend.labs.api import create_app
from backend.tests.labs.session_fixtures import (
    CASE_ID,
    CONNECTED,
    DEVICE_ID,
    DISCONNECTED,
    EEG,
    ScriptedAdapter,
)


def test_app_exposes_catalog_and_streams_session_events(tmp_path: Path) -> None:
    adapter = ScriptedAdapter(CONNECTED, EEG, DISCONNECTED)
    database = tmp_path / "isolated.sqlite"
    with TestClient(
        create_app(database=database, adapter_factory=lambda case: adapter)
    ) as client:
        labs = client.get("/api/labs")
        assert labs.status_code == 200
        assert len(labs.json()) == 5
        devices = client.post(f"/api/labs/{CASE_ID}/scan")
        assert devices.json() == [{"id": DEVICE_ID, "name": "Fixture Muse"}]
        started = client.post(
            "/api/sessions", json={"case_id": CASE_ID, "device_id": DEVICE_ID}
        )
        assert started.status_code == 201
        run_id = started.json()["id"]
        with client.websocket_connect(f"/api/sessions/{run_id}/events") as events:
            assert events.receive_json()["state"] == "connected"
            assert events.receive_json()["type"] == "eeg"
            assert events.receive_json()["state"] == "disconnected"
        stopped = client.post(f"/api/sessions/{run_id}/stop")
        assert stopped.json()["status"] == "passed"
    with TestClient(create_app(database=database)) as client:
        assert client.get(f"/api/runs/{run_id}").json()["packet_count"] == 1
        assert client.get("/api/runs").json()[0]["id"] == run_id


def test_native_default_blocks_scan_and_unknown_cases_are_rejected(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.delenv("MUSEBOARD_SDK_ROOT", raising=False)
    monkeypatch.setenv("MUSEBOARD_TRANSPORT", "libmuse")
    with TestClient(create_app(database=tmp_path / "isolated.sqlite")) as client:
        response = client.post(f"/api/labs/{CASE_ID}/scan")
        assert response.status_code == 409
        assert client.get("/api/labs/unknown/preflight").status_code == 404
        attempted = client.post(
            "/api/sessions",
            json={"case_id": CASE_ID, "device_id": "", "command": "echo unexpected"},
        )
        assert attempted.status_code == 422


def test_app_shutdown_cancels_pending_session(tmp_path: Path) -> None:
    adapter = ScriptedAdapter(idle=True)
    database = tmp_path / "isolated.sqlite"
    with TestClient(
        create_app(database=database, adapter_factory=lambda case: adapter)
    ) as client:
        response = client.post(
            "/api/sessions", json={"case_id": CASE_ID, "device_id": DEVICE_ID}
        )
        assert response.status_code == 201
        run_id = response.json()["id"]
    assert adapter.open_connections == 0
    assert adapter.stops == 1
    with TestClient(create_app(database=database)) as client:
        assert client.get(f"/api/runs/{run_id}").json()["status"] == "cancelled"


def test_build_records_missing_sdk_prerequisite(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.delenv("MUSEBOARD_SDK_ROOT", raising=False)
    with TestClient(create_app(database=tmp_path / "isolated.sqlite")) as client:
        prepare = client.post(f"/api/labs/{CASE_ID}/prepare")
        assert prepare.status_code == 409
        assert "MUSEBOARD_SDK_ROOT" in prepare.json()["detail"]
        build = client.post(f"/api/labs/{CASE_ID}/build")
        assert build.status_code == 200
        run = build.json()
        assert run["kind"] == "build"
        assert run["status"] == "blocked"
        assert client.get(f"/api/runs/{run['id']}").json() == run
