"""Real HTTP/lifecycle/file integration with synthetic live samples."""

# TODO N18 (live): repeat recording/markers/export with the powered MS-03.
# Keep these automated fixtures synthetic; live evidence is a separate check.

import asyncio
import csv
import io
import time
from pathlib import Path

from fastapi.testclient import TestClient

from backend.labs.api import create_app
from backend.labs.protocol import EventDecoder
from backend.tests.labs.session_fixtures import (
    CASE_ID,
    CONNECTED,
    DISCONNECTED,
    EEG,
    SDK,
    ScriptedAdapter,
)


class CaptureAdapter(ScriptedAdapter):
    async def events(self, device_id):
        decoder = EventDecoder(SDK)
        self.open_connections += 1
        sequence = 0
        while True:
            body = (
                CONNECTED
                if sequence == 0
                else DISCONNECTED
                if self.waiting.is_set()
                else EEG
            )
            event = decoder.decode(
                f'{{"schema_version":1,"sdk_version":"{SDK}","sequence":{sequence},'
                + body.removeprefix("{")
            )
            yield event
            if event.type == "connection" and event.state == "disconnected":
                return
            sequence += 1
            await asyncio.sleep(0.01)


def wait_samples(client, url, field):
    for _ in range(100):
        value = client.get(url).json()
        if value[field] >= 2:
            return value
        time.sleep(0.01)
    raise AssertionError("Synthetic samples did not arrive.")


def test_http_record_point_range_correct_export_and_reload(tmp_path: Path, monkeypatch):
    monkeypatch.setenv(
        "MUSEBOARD_RECORDINGS_ROOT", str(tmp_path / "production-recordings")
    )
    database = tmp_path / "metadata.sqlite"
    app = create_app(database=database, adapter_factory=lambda _: CaptureAdapter())
    with TestClient(app) as client:
        assert (
            client.post("/api/captures", json={"run_id": "missing"}).status_code == 409
        )
        assert client.get("/api/sessions/current").json() is None
        live = client.post(
            "/api/sessions", json={"case_id": CASE_ID, "device_id": "fixture-muse"}
        ).json()
        wait_samples(client, f"/api/runs/{live['id']}", "packet_count")
        assert client.get("/api/sessions/current").json()["id"] == live["id"]
        capture = client.post("/api/captures", json={"run_id": live["id"]})
        assert capture.status_code == 201
        recording = capture.json()
        key = recording["id"]
        assert (
            client.post("/api/captures", json={"run_id": live["id"]}).status_code == 409
        )
        wait_samples(client, f"/api/captures/{key}", "sample_count")
        point = client.post(
            f"/api/captures/{key}/markers", json={"label": "blink"}
        ).json()
        assert point["at_seconds"] > 0
        assert (
            client.post(
                f"/api/captures/{key}/markers",
                json={"kind": "range_start", "label": "eyes open", "at_seconds": 0},
            ).status_code
            == 201
        )
        assert (
            client.post(
                f"/api/captures/{key}/markers", json={"kind": "range_end"}
            ).status_code
            == 201
        )
        assert client.get(f"/api/captures/{key}/samples.csv").status_code == 409
        assert client.post(f"/api/captures/{key}/stop").json()["status"] == "stopped"
        assert client.get(f"/api/runs/{live['id']}").json()["status"] == "running"
        edited = client.patch(
            f"/api/captures/{key}/markers/{point['id']}",
            json={"label": "corrected blink", "at_seconds": 0},
        ).json()
        assert edited["original_at_seconds"] == point["at_seconds"]
        assert edited["revision"] == 1
        samples = client.get(f"/api/captures/{key}/samples.csv")
        assert samples.status_code == 200
        rows = list(csv.DictReader(io.StringIO(samples.text)))
        assert rows[0]["channel"] == "TP9"
        assert float(rows[0]["value"]) == 23.5
        assert client.get(f"/api/captures/{key}/markers.csv").status_code == 200
        assert (
            client.post(
                f"/api/captures/{key}/markers",
                json={"label": "retroactive", "at_seconds": 0},
            ).status_code
            == 201
        )
        assert (
            client.post(
                f"/api/captures/{key}/markers", json={"label": "", "at_seconds": -1}
            ).status_code
            == 422
        )
        assert client.post(f"/api/sessions/{live['id']}/stop").status_code == 200
    assert not (tmp_path / "production-recordings").exists()
    with TestClient(
        create_app(database=database, adapter_factory=lambda _: CaptureAdapter())
    ) as client:
        assert client.get("/api/captures").json()[0]["id"] == key
        assert (
            client.get(f"/api/captures/{key}/manifest").json()["markers"][0]["label"]
            == "corrected blink"
        )


def test_disconnect_closes_recording_without_inventing_a_range_end(tmp_path):
    with TestClient(
        create_app(
            database=tmp_path / "meta.sqlite",
            adapter_factory=lambda _: CaptureAdapter(),
        )
    ) as client:
        live = client.post(
            "/api/sessions", json={"case_id": CASE_ID, "device_id": "fixture-muse"}
        ).json()
        wait_samples(client, f"/api/runs/{live['id']}", "packet_count")
        capture = client.post("/api/captures", json={"run_id": live["id"]}).json()
        key = capture["id"]
        client.post(
            f"/api/captures/{key}/markers",
            json={"kind": "range_start", "at_seconds": 0},
        )
        client.post(f"/api/sessions/{live['id']}/stop")
        manifest = client.get(f"/api/captures/{key}/manifest").json()
        assert manifest["status"] == "stopped"
        assert manifest["open_range"]
        assert len(manifest["markers"]) == 1
