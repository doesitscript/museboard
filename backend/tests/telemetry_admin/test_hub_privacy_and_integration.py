# ruff: noqa: E501, PLR0913, PLR0917, PLR0915, S105, B023, PT018
"""Synthetic TODO N18 tests for F04 default-off assembly, raw privacy, and error allowlist."""

from __future__ import annotations

import asyncio
import logging
from pathlib import Path

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from backend.acquisition.telemetry_hooks import extended_telemetry_enabled
from backend.app import create_app
from backend.telemetry_admin import HubPrivilegeError, TelemetryAdminHub
from backend.telemetry_admin.contracts import HubRawDebugPayload
from backend.tests.acquisition.session_fixtures import ScriptedAdapter
from backend.tests.telemetry_admin._fixtures import (
    make_connection,
    make_eeg,
    make_error,
    make_raw_debug,
    make_session_state,
)


def test_app_flag_truth_table_default_off_and_headless_lifespan(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    # Default: MUSEBOARD_ENABLE_TELEMETRY_HUB unset / 0 -> hub=None, zero observers attached
    monkeypatch.delenv("MUSEBOARD_ENABLE_TELEMETRY_HUB", raising=False)
    monkeypatch.delenv("MUSEBOARD_TELEMETRY_HUB_ALLOW_RAW_DEBUG", raising=False)
    monkeypatch.setenv("MUSEBOARD_ENABLE_VISUALIZATION", "0")
    db0 = tmp_path / "db0.sqlite"
    with TestClient(
        create_app(
            root=tmp_path / "rec0", database=db0, adapter_factory=ScriptedAdapter
        )
    ) as client:
        app0 = client.app
        assert isinstance(app0, FastAPI)
        assert app0.state.telemetry_hub is None  # type: ignore[union-attr]
        assert (
            "telemetry_admin_hub"
            not in app0.state.acquisition_service._telemetry_observers
        )  # type: ignore[union-attr]

    # Headless HUB=1, VIZ=0, ALLOW_RAW=0 -> hub running & raw_debug denied
    monkeypatch.setenv("MUSEBOARD_ENABLE_TELEMETRY_HUB", "1")
    monkeypatch.setenv("MUSEBOARD_TELEMETRY_HUB_ALLOW_RAW_DEBUG", "0")
    monkeypatch.setenv("MUSEBOARD_ENABLE_VISUALIZATION", "0")
    db1 = tmp_path / "db1.sqlite"
    with TestClient(
        create_app(
            root=tmp_path / "rec1", database=db1, adapter_factory=ScriptedAdapter
        )
    ) as client:
        app1 = client.app
        hub1 = app1.state.telemetry_hub  # type: ignore[union-attr]
        assert isinstance(hub1, TelemetryAdminHub)
        svc1 = app1.state.acquisition_service  # type: ignore[union-attr]
        obs_entry = svc1._telemetry_observers["telemetry_admin_hub"]
        assert obs_entry[0] is hub1
        assert obs_entry[1] is False
        assert hub1.allow_raw_debug is False

    # HUB=1, VIZ=1, ALLOW_RAW=1 -> both mounted cleanly & raw observer flag propagated
    monkeypatch.setenv("MUSEBOARD_ENABLE_TELEMETRY_HUB", "1")
    monkeypatch.setenv("MUSEBOARD_TELEMETRY_HUB_ALLOW_RAW_DEBUG", "1")
    monkeypatch.setenv("MUSEBOARD_ENABLE_VISUALIZATION", "1")
    monkeypatch.setenv("MUSEBOARD_ENABLE_EXTENDED_TELEMETRY", "0")
    assert extended_telemetry_enabled() is False
    db2 = tmp_path / "db2.sqlite"
    with TestClient(
        create_app(
            root=tmp_path / "rec2", database=db2, adapter_factory=ScriptedAdapter
        )
    ) as client:
        app2 = client.app
        hub2 = app2.state.telemetry_hub  # type: ignore[union-attr]
        assert isinstance(hub2, TelemetryAdminHub)
        svc2 = app2.state.acquisition_service  # type: ignore[union-attr]
        assert svc2._telemetry_observers["telemetry_admin_hub"][1] is True
        assert app2.state.visualization_service is not None  # type: ignore[union-attr]


def test_raw_six_gates_terminal_purge_latch_and_secret_error_non_leak(
    caplog: pytest.LogCaptureFixture,
) -> None:
    secret_sentinel = "TOP_SECRET_USER_PAYLOAD_DO_NOT_LEAK_XYZ"

    async def exercise() -> None:
        hub_denied = TelemetryAdminHub(allow_raw_debug=False)
        with pytest.raises(HubPrivilegeError):
            hub_denied.subscribe("raw-nope", ("raw_debug",), include_raw_debug=True)
        hub_denied.close()

        hub = TelemetryAdminHub(allow_raw_debug=True)
        hub.on_session_state(
            make_session_state(
                "run-1",
                capture_id="cap-1",
                raw_debug_enabled=True,
                raw_debug_generation=1,
                raw_debug_state="armed_recording",
            )
        )
        sub = hub.subscribe(
            "raw-ok",
            ("eeg", "raw_debug"),
            include_raw_debug=True,
            start_from="earliest",
        )

        # Valid armed admission + wrong debug_generation rejection
        hub.on_telemetry_event(
            "run-1",
            10.0,
            make_raw_debug(
                1, capture_id="cap-1", debug_generation=1, payload_hex="deadbeef"
            ),
        )
        hub.on_telemetry_event(
            "run-1",
            10.1,
            make_raw_debug(
                2, capture_id="cap-1", debug_generation=99, payload_hex="cafebabe"
            ),
        )
        hub.on_telemetry_event("run-1", 10.2, make_eeg(3, obs=10.2))

        # snapshot() must NEVER include raw BLE bytes
        snap = hub.snapshot()
        assert "deadbeef" not in repr(snap)
        assert "cafebabe" not in repr(snap)

        # ErrorEvent containing synthetic private sentinel must purge raw immediately,
        # latch run_raw_revoked_terminal=True, and never store or log sentinel text
        with caplog.at_level(logging.DEBUG):
            hub.on_telemetry_event(
                "run-1",
                11.0,
                make_error(
                    4, f"OpenMuse Bluetooth connection was lost. {secret_sentinel}"
                ),
            )

        raw_ring = hub._rings["raw_debug"]
        assert raw_ring.count == raw_ring.charged_bytes == 0
        assert raw_ring.oldest_seq is None and raw_ring.newest_seq is None
        assert raw_ring.next_seq == 1
        assert all(slot is None for slot in raw_ring.slots)

        # Delayed/stale on_session_state(armed_recording) on SAME run_id must NOT rearm raw!
        hub.on_session_state(
            make_session_state(
                "run-1",
                capture_id="cap-1",
                raw_debug_enabled=True,
                raw_debug_generation=1,
                raw_debug_state="armed_recording",
            )
        )
        hub.on_telemetry_event(
            "run-1",
            11.1,
            make_raw_debug(
                5, capture_id="cap-1", debug_generation=1, payload_hex="faceb00c"
            ),
        )

        res = hub.poll(sub.handle_id, max_records=20)
        assert [r.topic for r in res.records] == ["eeg"]
        assert res.raw_revoked_notice is not None
        assert res.raw_revoked_notice.reason == "terminal_error"

        snap_after = hub.snapshot()
        assert snap_after.latest_error_summary is not None
        assert snap_after.latest_error_summary.error_code == "bluetooth_connection_lost"
        assert secret_sentinel not in repr(snap_after)
        assert secret_sentinel not in repr(res)
        assert secret_sentinel not in caplog.text
        assert "deadbeef" not in repr(snap_after)

        # New run-2 clears terminal latch so fresh raw debug can work again
        hub.on_session_state(
            make_session_state(
                "run-2",
                capture_id="cap-2",
                raw_debug_enabled=True,
                raw_debug_generation=1,
                raw_debug_state="armed_recording",
            )
        )
        assert hub.poll(sub.handle_id).status == "reset"
        hub.on_telemetry_event(
            "run-2",
            20.0,
            make_raw_debug(
                1, capture_id="cap-2", debug_generation=1, payload_hex="12345678"
            ),
        )
        r_run2 = hub.poll(sub.handle_id)
        assert [r.topic for r in r_run2.records] == ["raw_debug"]
        assert isinstance(r_run2.records[0].payload, HubRawDebugPayload)
        assert r_run2.records[0].payload.payload_hex == "12345678"

        # ConnectionEvent(disconnected) revokes & latches cleanly too
        hub.on_telemetry_event("run-2", 21.0, make_connection(2, state="disconnected"))
        r_disc = hub.poll(sub.handle_id, topics=("raw_debug",))
        assert r_disc.status == "empty"
        assert r_disc.raw_revoked_notice is not None
        assert r_disc.raw_revoked_notice.reason == "disconnected"
        hub.close()

    asyncio.run(exercise())


@pytest.mark.parametrize("extended", ["0", "1"])
@pytest.mark.parametrize("enabled", ["0", "1"])
@pytest.mark.parametrize("raw", ["0", "1"])
@pytest.mark.parametrize("visualization", ["0", "1"])
def test_complete_startup_flag_matrix_and_shutdown(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
    extended: str,
    enabled: str,
    raw: str,
    visualization: str,
) -> None:
    # TODO N18: startup assembly only, explicit synthetic adapter and disposable storage.
    monkeypatch.setenv("MUSEBOARD_ENABLE_EXTENDED_TELEMETRY", extended)
    monkeypatch.setenv("MUSEBOARD_ENABLE_TELEMETRY_HUB", enabled)
    monkeypatch.setenv("MUSEBOARD_TELEMETRY_HUB_ALLOW_RAW_DEBUG", raw)
    monkeypatch.setenv("MUSEBOARD_ENABLE_VISUALIZATION", visualization)
    monkeypatch.setenv("MUSEBOARD_RECORDINGS_ROOT", str(tmp_path / "recordings"))
    application = create_app(
        root=tmp_path,
        database=tmp_path / "test.sqlite",
        adapter_factory=ScriptedAdapter,
    )
    with TestClient(application):
        hub = application.state.telemetry_hub
        observers = application.state.acquisition_service._telemetry_observers
        if enabled == "0":
            assert hub is None
            assert "telemetry_admin_hub" not in observers
        else:
            assert isinstance(hub, TelemetryAdminHub)
            assert hub.allow_raw_debug is (raw == "1")
            assert observers["telemetry_admin_hub"] == (hub, raw == "1")
            assert hub._maintenance_task is not None
    assert application.state.telemetry_hub is None
    if enabled == "1":
        assert isinstance(hub, TelemetryAdminHub)
        assert hub._closed
        assert hub._maintenance_task is None
        assert all(r.count == 0 for r in hub._rings.values())
        assert "telemetry_admin_hub" not in observers
