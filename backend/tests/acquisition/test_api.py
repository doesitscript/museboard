from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from backend.acquisition.api import create_app
from backend.tests.acquisition.session_fixtures import (
    CONNECTED,
    DEVICE_ID,
    DISCONNECTED,
    EEG,
    ScriptedAdapter,
)


def test_app_exposes_runtime_and_streams_session_events(tmp_path: Path) -> None:
    adapter = ScriptedAdapter(CONNECTED, EEG, DISCONNECTED)
    database = tmp_path / "isolated.sqlite"
    with TestClient(
        create_app(database=database, adapter_factory=lambda: adapter)
    ) as client:
        runtime = client.get("/api/runtime")
        assert runtime.status_code == 200
        assert runtime.json()["transport"] in {"openmuse", "libmuse"}
        devices = client.post("/api/devices/scan")
        assert devices.json() == [{"id": DEVICE_ID, "name": "Fixture Muse"}]
        started = client.post("/api/sessions", json={"device_id": DEVICE_ID})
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


def test_libmuse_without_sdk_root_blocks_scan_and_invalid_payloads_rejected(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.delenv("MUSEBOARD_SDK_ROOT", raising=False)
    monkeypatch.setenv("MUSEBOARD_TRANSPORT", "libmuse")
    with TestClient(create_app(database=tmp_path / "isolated.sqlite")) as client:
        response = client.post("/api/devices/scan")
        assert response.status_code == 409
        assert client.get("/api/runs/unknown").status_code == 404
        attempted = client.post(
            "/api/sessions",
            json={"device_id": "", "command": "echo unexpected"},
        )
        assert attempted.status_code == 422


def test_app_shutdown_cancels_pending_session(tmp_path: Path) -> None:
    adapter = ScriptedAdapter(idle=True)
    database = tmp_path / "isolated.sqlite"
    with TestClient(
        create_app(database=database, adapter_factory=lambda: adapter)
    ) as client:
        response = client.post("/api/sessions", json={"device_id": DEVICE_ID})
        assert response.status_code == 201
        run_id = response.json()["id"]
    assert adapter.open_connections == 0
    assert adapter.stops == 1
    with TestClient(create_app(database=database)) as client:
        assert client.get(f"/api/runs/{run_id}").json()["status"] == "cancelled"
