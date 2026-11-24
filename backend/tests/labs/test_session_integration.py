"""API/stream/store scenarios informed by UnderCover's workflow/failure tests.

First-party synthetic cases; no insurance rules, protected data or source copied.

Capabilities: session ownership / activity capture integration.
Source revision and adapted-behavior inventory:
docs/testing/UPSTREAM-INTEGRATION-REVIEW.md (UnderCover/OpenMuse references).
Related service/store/API and runs: docs/CAPABILITY-MAP.md.
"""

from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from threading import Barrier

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

START = {"case_id": CASE_ID, "device_id": DEVICE_ID}
LOSS = '{"type":"error","message":"OpenMuse Bluetooth connection was lost."}'


def test_two_competing_requests_cannot_acquire_the_same_headband(tmp_path: Path):
    adapter = ScriptedAdapter(CONNECTED, EEG, idle=True, after_idle=DISCONNECTED)
    with TestClient(
        create_app(database=tmp_path / "race.sqlite", adapter_factory=lambda _: adapter)
    ) as client:
        gate = Barrier(2)

        def start():
            gate.wait(timeout=5)
            return client.post("/api/sessions", json=START)

        with ThreadPoolExecutor(max_workers=2) as pool:
            responses = list(pool.map(lambda _: start(), range(2)))
        assert sorted(response.status_code for response in responses) == [201, 409]
        accepted = next(
            response.json() for response in responses if response.status_code == 201
        )
        with client.websocket_connect(
            f"/api/sessions/{accepted['id']}/events"
        ) as stream:
            assert stream.receive_json()["state"] == "connected"
            assert stream.receive_json()["type"] == "eeg"
            result = client.post(f"/api/sessions/{accepted['id']}/stop").json()
            assert stream.receive_json()["state"] == "disconnected"
        assert result["status"] == "passed"
        assert len(client.get("/api/runs").json()) == 1
        assert adapter.stops == 1


@pytest.mark.parametrize(
    ("transport", "error_frame", "expected_message"),
    [
        ("openmuse", LOSS, "Bluetooth connection lost. The cause is not confirmed."),
        (
            "openmuse",
            '{"type":"error","message":"untrusted-sensor-payload"}',
            "The native helper reported an error.",
        ),
        ("libmuse", LOSS, "The native helper reported an error."),
    ],
    ids=["known-openmuse-loss", "untrusted-message-redacted", "other-transport"],
)
def test_failure_reason_survives_recovery_and_service_restart(
    tmp_path: Path, transport: str, error_frame: str, expected_message: str
):
    database = tmp_path / "history.sqlite"
    attempts = iter(
        [
            ScriptedAdapter(CONNECTED, EEG, error_frame, transport=transport),
            ScriptedAdapter(CONNECTED, EEG, idle=True, after_idle=DISCONNECTED),
        ]
    )
    with TestClient(
        create_app(database=database, adapter_factory=lambda _: next(attempts))
    ) as client:
        first = client.post("/api/sessions", json=START).json()
        with client.websocket_connect(f"/api/sessions/{first['id']}/events") as stream:
            assert stream.receive_json()["state"] == "connected"
            assert stream.receive_json()["type"] == "eeg"
            assert stream.receive_json()["type"] == "error"
        failed = client.post(f"/api/sessions/{first['id']}/stop").json()
        assert failed["status"] == "failed"
        assert failed["packet_count"] == 1
        assert failed["message"] == expected_message

        second = client.post("/api/sessions", json=START).json()
        with client.websocket_connect(f"/api/sessions/{second['id']}/events") as stream:
            stream.receive_json()
            stream.receive_json()
            # Stopping the old run must not stop or rewrite the new active run.
            assert client.post(f"/api/sessions/{first['id']}/stop").json() == failed
            assert client.get(f"/api/runs/{second['id']}").json()["status"] == "running"
            stopped = client.post(f"/api/sessions/{second['id']}/stop").json()
        assert stopped["status"] == "passed"

    with TestClient(create_app(database=database)) as restarted:
        assert restarted.get(f"/api/runs/{first['id']}").json() == failed
        assert restarted.get(f"/api/runs/{second['id']}").json() == stopped
