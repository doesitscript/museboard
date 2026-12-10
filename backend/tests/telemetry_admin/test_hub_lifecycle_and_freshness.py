# ruff: noqa: E501, PLR0913, PLR0917, PLR0915, S105, B023, PT018
"""Synthetic TODO N18 tests for F03 lifecycle, callback freshness, and EOF/capture."""

from __future__ import annotations

import asyncio

import pytest

from backend.telemetry_admin import TelemetryAdminHub
from backend.tests.telemetry_admin._fixtures import (
    make_battery,
    make_connection,
    make_control,
    make_derived_snapshot,
    make_drl_ref,
    make_eeg,
    make_error,
    make_session_state,
)


def test_callback_driven_freshness_monotonic_merge_and_zero_vs_unavailable() -> None:
    now = 10.0

    def clock() -> float:
        return now

    async def exercise() -> None:
        nonlocal now
        hub = TelemetryAdminHub(clock=clock)
        # Initial openmuse preset p1041 state without broadcasts per sample
        hub.on_session_state(make_session_state("run-1", preset="p1041"))
        s0 = hub.snapshot()
        assert s0.stream_freshness["eeg"].availability == "expected_not_yet_observed"
        assert s0.unavailable_items["pressure"] == "permanently_unavailable"
        assert s0.unavailable_items["calmness_score"] == "permanently_unavailable"

        # EEG callback at t=0.0 (real numeric 0.0 must be preserved, not treated as falsy None!)
        now = 0.0
        hub.on_telemetry_event(
            "run-1", 0.0, make_eeg(1, obs=0.0, values=[0.0, 0.0, 0.0, 0.0])
        )
        hub.on_telemetry_event("run-1", 0.5, make_drl_ref(2, obs=0.5))
        hub.on_telemetry_event("run-1", 0.6, make_battery(3, obs=0.6, percent=92.0))
        hub.on_telemetry_event(
            "run-1", 0.7, make_control(4, obs=0.7, parse_status="ok")
        )
        s1 = hub.snapshot()
        assert s1.stream_freshness["eeg"].availability == "live_unvalidated"
        assert s1.stream_freshness["eeg"].last_observed_monotonic_sec == 0.0
        assert s1.stream_freshness["drl_ref"].availability == "undecoded_pending_spec"
        assert s1.stream_freshness["battery"].availability == "live_unvalidated"
        assert s1.stream_freshness["control"].availability == "live_unvalidated"
        assert s1.validation_gates.n14_validated is False
        assert s1.validation_gates.counter_semantics_validated is False
        assert s1.validation_gates.stage3b_enabled is False
        assert s1.validation_gates.n13_validated is False
        assert s1.validation_gates.n17_open is True

        # Advance 2.5 s -> eeg & drl_ref become stale (>2.0 s); battery (<15 s) and control stay non-stale
        now = 2.6
        s2 = hub.snapshot()
        assert s2.stream_freshness["eeg"].availability == "stale"
        assert s2.stream_freshness["drl_ref"].availability == "stale"
        assert s2.stream_freshness["battery"].availability == "live_unvalidated"
        assert s2.stream_freshness["control"].availability == "live_unvalidated"
        assert s2.stream_freshness["control"].age_sec == pytest.approx(1.9)

        # Delayed ProducerSessionState with OLDER timestamp must NOT overwrite newer callback timestamp
        hub.on_telemetry_event("run-1", 3.0, make_eeg(5, obs=3.0))
        hub.on_session_state(
            make_session_state(
                "run-1",
                stream_states={
                    "eeg": "live_unvalidated",
                    "aux_eeg": "expected_not_yet_observed",
                    "optics": "expected_not_yet_observed",
                    "imu": "expected_not_yet_observed",
                    "battery": "expected_not_yet_observed",
                    "control": "expected_not_yet_observed",
                    "drl_ref": "expected_not_yet_observed",
                },
                last_observed={
                    "eeg": 1.0,
                    "aux_eeg": None,
                    "optics": None,
                    "imu": None,
                    "battery": None,
                    "control": None,
                    "drl_ref": None,
                },
            )
        )
        now = 3.1
        s3 = hub.snapshot()
        assert s3.stream_freshness["eeg"].availability == "live_unvalidated"
        assert s3.stream_freshness["eeg"].last_observed_monotonic_sec == pytest.approx(
            3.0
        )

        # Battery goes stale > 15.0 s
        now = 16.0
        s4 = hub.snapshot()
        assert s4.stream_freshness["battery"].availability == "stale"
        assert s4.stream_freshness["control"].availability == "live_unvalidated"
        hub.close()

    asyncio.run(exercise())


def test_error_without_disconnect_eof_limit_capture_attribution_and_run_reset() -> None:
    now = 50.0

    def clock() -> float:
        return now

    async def exercise() -> None:
        nonlocal now
        hub = TelemetryAdminHub(clock=clock)
        hub.on_session_state(make_session_state("run-A", capture_id="cap-1"))
        sub = hub.subscribe("reader", ("eeg",), start_from="earliest")

        hub.on_telemetry_event("run-A", 50.0, make_eeg(1, obs=50.0))
        hub.on_derived_snapshot(
            "run-A",
            make_derived_snapshot("run-A", scope="live_session", last_eeg_obs=50.0),
        )
        hub.on_derived_snapshot(
            "run-A",
            make_derived_snapshot(
                "run-A", scope="capture_aligned", capture_id="cap-1", last_eeg_obs=50.0
            ),
        )

        memberships = {
            s.scope: s.capture_membership_status
            for s in hub.snapshot().derived_snapshots
        }
        assert memberships == {
            "live_session": "no_active_capture",
            "capture_aligned": "capture_aligned_derived",
        }
        # Capture transitions #1 -> None -> #2 preserve earlier records & attribution status
        r1 = hub.poll(sub.handle_id)
        assert r1.records[0].admitted_capture_id == "cap-1"
        assert r1.records[0].capture_membership_status == "unproven_session_scope"

        hub.on_session_state(make_session_state("run-A", capture_id=None))
        hub.on_telemetry_event("run-A", 51.0, make_eeg(2, obs=51.0))
        hub.on_session_state(make_session_state("run-A", capture_id="cap-2"))
        hub.on_telemetry_event("run-A", 52.0, make_eeg(3, obs=52.0))
        r2 = hub.poll(sub.handle_id)
        assert [r.admitted_capture_id for r in r2.records] == [None, "cap-2"]
        assert [r.capture_membership_status for r in r2.records] == [
            "no_active_capture",
            "unproven_session_scope",
        ]

        # ErrorEvent WITHOUT ConnectionEvent(disconnected) during slow stop_run() finalization
        hub.on_telemetry_event(
            "run-A", 53.0, make_error(10, "Invalid OpenMuse EEG packet framing failed")
        )
        snap_err = hub.snapshot()
        assert snap_err.session_view.lifecycle_state == "failed_pending_end"
        assert snap_err.session_view.transport_link_state == "failed_unconfirmed_cause"
        assert snap_err.session_view.capture_finalization_state == "unknown_finalizing"
        assert snap_err.latest_error_summary is not None
        assert snap_err.latest_error_summary.error_code == "protocol_or_framing_error"

        # Session ends -> prior_terminal_state archived; run-A stale callbacks rejected after run-B starts
        hub.on_session_state(
            make_session_state(
                "run-A", capture_id=None, connected=False, session_ended=True
            )
        )
        snap_ended = hub.snapshot()
        assert snap_ended.session_view.lifecycle_state == "ended"
        assert snap_ended.prior_terminal_state is not None
        assert snap_ended.prior_terminal_state.run_id == "run-A"

        # Run B starts -> generation bumps; late run-A rejected; bare EOF silence >2s shows stale until ended
        hub.on_session_state(make_session_state("run-B"))
        hub.on_telemetry_event("run-A", 54.0, make_eeg(99, obs=54.0))
        assert hub.snapshot().counters.global_counters.stale_run_rejected_total == 1

        now = 60.0
        hub.on_telemetry_event("run-B", 60.0, make_eeg(1, obs=60.0))
        now = 63.0
        assert hub.snapshot().stream_freshness["eeg"].availability == "stale"
        assert hub.snapshot().session_view.lifecycle_state == "active"

        # ConnectionEvent(disconnected) sets disconnected_pending_end cleanly
        hub.on_telemetry_event("run-B", 64.0, make_connection(2, state="disconnected"))
        assert hub.snapshot().session_view.lifecycle_state == "disconnected_pending_end"
        assert hub.snapshot().session_view.transport_link_state == "disconnected"
        hub.close()

    asyncio.run(exercise())
