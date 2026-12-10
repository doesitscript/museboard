"""TODO N18 synthetic regressions found while taking over DOE-90 implementation."""

from __future__ import annotations

import asyncio
import dataclasses
import threading
from collections.abc import Mapping

import pytest

from backend.acquisition.service import AcquisitionService
from backend.acquisition.store import RunStore
from backend.telemetry_admin import HubInvalidArgumentError, TelemetryAdminHub
from backend.tests.telemetry_admin._fixtures import (
    make_battery,
    make_connection,
    make_control,
    make_derived_snapshot,
    make_eeg,
    make_error,
    make_session_state,
)
from backend.tests.telemetry_admin.benchmark import PacedAdapter


def _assert_immutable_tree(value: object) -> None:
    assert not isinstance(value, (dict, list, set))
    if dataclasses.is_dataclass(value) and not isinstance(value, type):
        for field in dataclasses.fields(value):
            _assert_immutable_tree(getattr(value, field.name))
    elif isinstance(value, tuple):
        for item in value:
            _assert_immutable_tree(item)


def test_snapshot_is_deeply_immutable_and_source_mutations_do_not_leak() -> None:
    hub = TelemetryAdminHub()
    state = make_session_state("run-1")
    derived = make_derived_snapshot("run-1")
    hub.on_session_state(state)
    hub.on_derived_snapshot("run-1", derived)
    snap = hub.snapshot()
    _assert_immutable_tree(snap)
    mean = derived.mean_spectrum.absolute_uv2
    assert mean is not None
    mean["alpha"] = 999.0
    state.stream_states["eeg"] = "live_verified"
    saved = hub.snapshot().derived_snapshots[0].mean_spectrum.absolute_uv2
    assert isinstance(saved, Mapping)
    assert saved["alpha"] == 4.2
    with pytest.raises(TypeError):
        saved["alpha"] = 0.0  # type: ignore[index]
    hub.close()


def test_derived_versions_and_stream_tables_stay_bounded_across_capture_churn() -> None:
    hub = TelemetryAdminHub()
    state = make_session_state("run-1")
    state.stream_states.update({f"unknown-{i}": "live_unvalidated" for i in range(100)})
    hub.on_session_state(state)
    for i in range(80):
        hub.on_derived_snapshot(
            "run-1",
            make_derived_snapshot(
                "run-1", scope="capture_aligned", capture_id=f"cap-{i}"
            ),
        )
    snap = hub.snapshot()
    assert len(snap.stream_freshness) == 7
    assert len(snap.derived_versions) == len(snap.derived_snapshots) == 4
    hub.close()


def test_unended_run_switch_rejects_late_old_state_and_preserves_source_clock() -> None:
    hub = TelemetryAdminHub(clock=lambda: 10.0)
    hub.on_session_state(make_session_state("run-A"))
    hub.on_session_state(make_session_state("run-B"))
    hub.on_session_state(make_session_state("run-A"))
    assert hub.snapshot().session_view.run_id == "run-B"
    hub.on_telemetry_event("run-B", 10.0, make_eeg(1, obs=0.0))
    hub.on_telemetry_event("run-B", 10.0, make_battery(2, obs=0.0))
    hub.on_telemetry_event("run-B", 10.0, make_control(3, obs=0.0))
    snap = hub.snapshot()
    assert snap.stream_freshness["eeg"].availability == "stale"
    assert snap.latest_battery is not None
    assert snap.latest_control is not None
    assert snap.latest_battery.observed_monotonic_sec == 0.0
    assert snap.latest_control.observed_monotonic_sec == 0.0
    hub.close()


def test_maintenance_expires_idle_handles_without_a_consumer_poll() -> None:
    async def exercise() -> None:
        now = 0.0
        hub = TelemetryAdminHub(clock=lambda: now)
        hub.subscribe("idle", ("eeg",))
        hub.start_maintenance_loop()
        now = 61.0
        await asyncio.sleep(1.1)
        assert hub.snapshot().subscriber_lags == ()
        hub.close()

    asyncio.run(exercise())


def test_real_service_error_visible_while_capture_finalization_is_blocked(
    tmp_path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    # TODO N18: injected error and delayed synthetic capture; no headband access.
    class ErrorAdapter(PacedAdapter):
        async def events(self, device_id):
            yield make_connection(0, state="connected").model_copy(
                update={"device_id": device_id}
            )
            await self.ready.wait()
            yield make_eeg(1)
            yield make_error(2, "Protocol framing error")

    async def exercise() -> None:
        adapter = ErrorAdapter("A", 1)
        service = AcquisitionService(
            RunStore(tmp_path / "test.sqlite"),
            lambda: adapter,
            recording_root=tmp_path / "recordings",
        )
        hub = TelemetryAdminHub()
        service.register_telemetry_observer("test-hub", hub)
        entered, release = threading.Event(), threading.Event()
        original = service.captures.stop_run

        def slow_stop(*args, **kwargs):
            entered.set()
            assert release.wait(timeout=5)
            return original(*args, **kwargs)

        monkeypatch.setattr(service.captures, "stop_run", slow_stop)
        run = service.start_session("synthetic-error")
        try:
            async with asyncio.timeout(3):
                while service._latest is None or not service._latest.connected:
                    await asyncio.sleep(0.01)
                await service.start_capture(run.id)
                adapter.ready.set()
                while not entered.is_set():
                    await asyncio.sleep(0.01)
            snap = hub.snapshot()
            assert snap.lifecycle_state == "failed_pending_end"
            assert snap.session_view.transport_link_state == "failed_unconfirmed_cause"
            assert snap.session_view.capture_finalization_state == "unknown_finalizing"
            assert not hub._lifecycle.raw_gates_hold_now()
        finally:
            release.set()
            await service.wait_session(run.id)
            service.unregister_telemetry_observer("test-hub")
            hub.close()
            await service.close()

    asyncio.run(exercise())


def test_wire_valid_oversize_string_rejected_without_advancing_freshness() -> None:
    hub = TelemetryAdminHub()
    hub.on_session_state(make_session_state("run-1"))
    event = make_eeg(1).model_copy(update={"sdk_version": "x" * 95_000})
    assert len(event.model_dump_json().encode()) < 100_000
    hub.on_telemetry_event("run-1", 20.0, event)
    snap = hub.snapshot()
    assert snap.counters.ring_families["eeg"].rejected_oversize == 1
    assert snap.stream_freshness["eeg"].last_observed_monotonic_sec is None
    with pytest.raises(HubInvalidArgumentError):
        hub.subscribe("huge-topic", ("x" * 95_000,))  # type: ignore[arg-type]
    hub.close()
