# ruff: noqa: E501, PLR0913, PLR0917, PLR0915, S105, B023, PT018
"""Synthetic TODO N18 tests for F02 cursors, frozen-origin RR, raw epochs, and leases."""

from __future__ import annotations

import asyncio

import pytest

from backend.telemetry_admin import (
    CANONICAL_RING_TOPICS,
    HubCapacityError,
    HubDuplicateSubscriberError,
    HubInvalidArgumentError,
    HubRingTopic,
    HubUnknownHandleError,
    TelemetryAdminHub,
)
from backend.tests.telemetry_admin._fixtures import (
    make_aux_eeg,
    make_discontinuity,
    make_drl_ref,
    make_eeg,
    make_error,
    make_imu,
    make_optics,
    make_raw_debug,
    make_session_state,
)


def _admit_topic_record(
    hub: TelemetryAdminHub,
    run_id: str,
    topic: HubRingTopic,
    seq: int,
    obs: float,
    capture_id: str = "cap-1",
) -> None:
    if topic == "eeg":
        hub.on_telemetry_event(run_id, obs, make_eeg(seq, obs=obs))
    elif topic == "aux_eeg":
        hub.on_telemetry_event(run_id, obs, make_aux_eeg(seq, obs=obs))
    elif topic == "optics":
        hub.on_telemetry_event(run_id, obs, make_optics(seq, obs=obs))
    elif topic == "imu":
        hub.on_telemetry_event(run_id, obs, make_imu(seq, obs=obs))
    elif topic == "drl_ref":
        hub.on_telemetry_event(run_id, obs, make_drl_ref(seq, obs=obs))
    elif topic == "discontinuity":
        hub.on_telemetry_event(run_id, obs, make_discontinuity(seq, obs=obs))
    elif topic == "raw_debug":
        hub.on_telemetry_event(
            run_id, obs, make_raw_debug(seq, capture_id=capture_id, obs=obs)
        )


def test_1based_reset_first_admission_50_and_1030_wrap_no_double_count() -> None:
    async def exercise() -> None:
        hub = TelemetryAdminHub()
        hub.on_session_state(make_session_state("run-1"))
        sub = hub.subscribe("cursor-test", ("eeg",), start_from="earliest")

        # Empty ring
        r0 = hub.poll(sub.handle_id)
        assert r0.status == "empty"
        assert r0.topic_gaps == ()

        # First admission seq=1
        hub.on_telemetry_event("run-1", 10.0, make_eeg(1, obs=10.0))
        r1 = hub.poll(sub.handle_id)
        assert r1.status == "ok"
        assert [rec.hub_seq for rec in r1.records] == [1]
        assert r1.topic_gaps == ()

        # Run reset A -> B
        hub.on_session_state(make_session_state("run-2"))
        res_reset = hub.poll(sub.handle_id)
        assert res_reset.status == "reset"
        assert res_reset.records == ()
        # Reset after 50 admissions -> missed=0
        for s in range(1, 51):
            hub.on_telemetry_event("run-2", 10.0 + s * 0.01, make_eeg(s, obs=10.0))
        r50 = hub.poll(sub.handle_id, max_records=128)
        assert r50.status == "ok"
        assert len(r50.records) == 50
        assert r50.topic_gaps == ()

        # Stalled subscriber across 1030 admissions into N=1024 -> missed=6 once
        stalled = hub.subscribe("stalled", ("eeg",), start_from="earliest")
        hub.on_session_state(make_session_state("run-3"))
        assert hub.poll(stalled.handle_id).status == "reset"
        for s in range(1, 1031):
            hub.on_telemetry_event("run-3", 20.0 + s * 0.001, make_eeg(s, obs=20.0))
        r_wrap = hub.poll(stalled.handle_id, max_records=10)
        assert r_wrap.status == "ok"
        assert len(r_wrap.topic_gaps) == 1
        assert r_wrap.topic_gaps[0].missed_count == 6
        assert r_wrap.topic_gaps[0].resumed_at_seq == 7
        assert [rec.hub_seq for rec in r_wrap.records] == list(range(7, 17))
        # Drain rest without extra gaps
        while True:
            nxt = hub.poll(stalled.handle_id, max_records=128)
            assert nxt.topic_gaps == ()
            if nxt.status == "empty":
                break
        assert hub.poll(stalled.handle_id).topic_gaps == ()
        hub.close()

    asyncio.run(exercise())


@pytest.mark.parametrize("topic_count", list(range(1, 8)))
@pytest.mark.parametrize("max_records", [1, 2, 3, 7, 128])
def test_frozen_origin_round_robin_across_all_counts_and_limits(
    topic_count: int, max_records: int
) -> None:
    async def exercise() -> None:
        topics = CANONICAL_RING_TOPICS[:topic_count]
        for start_idx in range(topic_count):
            hub = TelemetryAdminHub(allow_raw_debug=True)
            hub.on_session_state(
                make_session_state(
                    "run-rr",
                    capture_id="cap-1",
                    raw_debug_enabled=True,
                    raw_debug_generation=1,
                    raw_debug_state="armed_recording",
                )
            )
            sub = hub.subscribe(
                f"rr-{topic_count}-{start_idx}",
                set(topics),  # unordered set must normalize canonically
                include_raw_debug=("raw_debug" in topics),
                start_from="earliest",
            )
            seq = 1

            def refill() -> None:
                # Keep every topic continuously ready (ring wrap is allowed; FIFO order
                # and equal-share delivery are what this case proves).
                nonlocal seq
                for _ in range(max_records):
                    for topic in topics:
                        _admit_topic_record(hub, "run-rr", topic, seq, 10.0)
                        seq += 1

            refill()

            # Offset starting rotation by polling `start_idx` single records
            for _ in range(start_idx):
                refill()
                step = hub.poll(sub.handle_id, max_records=1)
                assert step.status == "ok"

            cum: dict[HubRingTopic, int] = {t: 0 for t in topics}
            last_hub_seq: dict[HubRingTopic, int] = {t: 0 for t in topics}
            for _ in range(3):
                refill()
                res = hub.poll(sub.handle_id, max_records=max_records)
                assert res.status == "ok"
                assert len(res.records) == max_records
                batch: dict[HubRingTopic, int] = {t: 0 for t in topics}
                for rec in res.records:
                    batch[rec.topic] += 1
                    cum[rec.topic] += 1
                    assert rec.hub_seq > last_hub_seq[rec.topic]
                    last_hub_seq[rec.topic] = rec.hub_seq
                assert max(batch.values()) - min(batch.values()) <= 1
                assert max(cum.values()) - min(cum.values()) <= 1
            hub.close()

    asyncio.run(exercise())


def test_three_topic_128_distribution_subset_rotation_and_byte_blocked_siblings() -> (
    None
):
    async def exercise() -> None:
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
        t3 = ("eeg", "aux_eeg", "optics")
        sub3 = hub.subscribe("three", t3, start_from="earliest")
        for i in range(1, 200):
            for t in t3:
                _admit_topic_record(hub, "run-1", t, i, 10.0)

        p1 = hub.poll(sub3.handle_id, max_records=128)
        p2 = hub.poll(sub3.handle_id, max_records=128)
        p3 = hub.poll(sub3.handle_id, max_records=128)
        c1 = [sum(1 for r in p1.records if r.topic == t) for t in t3]
        c2 = [sum(1 for r in p2.records if r.topic == t) for t in t3]
        c3 = [sum(1 for r in p3.records if r.topic == t) for t in t3]
        assert c1 == [43, 43, 42]
        assert c2 == [43, 42, 43]
        assert c3 == [42, 43, 43]
        assert [c1[i] + c2[i] + c3[i] for i in range(3)] == [128, 128, 128]

        # Fitting-sibling progress when head raw_debug exceeds max_bytes=1024
        hub2 = TelemetryAdminHub(allow_raw_debug=True)
        hub2.on_session_state(
            make_session_state(
                "run-2",
                capture_id="cap-1",
                raw_debug_enabled=True,
                raw_debug_generation=1,
                raw_debug_state="armed_recording",
            )
        )
        sub_blk = hub2.subscribe(
            "blk", ("eeg", "raw_debug"), include_raw_debug=True, start_from="earliest"
        )
        hub2.on_telemetry_event("run-2", 10.0, make_eeg(1, obs=10.0))
        hub2.on_telemetry_event(
            "run-2", 10.1, make_raw_debug(2, payload_hex="ab" * 2048, obs=10.1)
        )
        hub2.on_telemetry_event("run-2", 10.2, make_eeg(3, obs=10.2))
        # Deliver 1st EEG so rotation points to raw_debug
        first = hub2.poll(sub_blk.handle_id, max_records=1)
        assert [r.topic for r in first.records] == ["eeg"]
        # Now raw_debug is head (~4+ KiB) while EEG #3 fits in max_bytes=1024
        blk_res = hub2.poll(sub_blk.handle_id, max_records=10, max_bytes=1024)
        assert blk_res.status == "ok"
        assert [r.topic for r in blk_res.records] == ["eeg"]
        assert len(blk_res.blocked_topics) == 1
        assert blk_res.blocked_topics[0].topic == "raw_debug"
        assert blk_res.blocked_topics[0].exceeds_poll_max_bytes is True
        # All-blocked terminates immediately
        only_raw = hub2.poll(
            sub_blk.handle_id, max_records=10, max_bytes=1024, topics=("raw_debug",)
        )
        assert only_raw.status == "record_exceeds_poll_budget"
        assert only_raw.required_bytes is not None
        assert only_raw.required_bytes > 1024
        hub.close()
        hub2.close()

    asyncio.run(exercise())


def test_raw_disarm_rearm_capture_change_peek_and_new_epoch_wrap() -> None:
    async def exercise() -> None:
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
        sub_caught = hub.subscribe(
            "raw-caught",
            ("eeg", "raw_debug"),
            include_raw_debug=True,
            start_from="earliest",
        )
        sub_stalled = hub.subscribe(
            "raw-stalled",
            ("eeg", "raw_debug"),
            include_raw_debug=True,
            start_from="earliest",
        )
        sub_no_raw = hub.subscribe("eeg-only", ("eeg",), start_from="earliest")

        for s in range(1, 4):
            hub.on_telemetry_event(
                "run-1", 10.0 + s, make_raw_debug(s, capture_id="cap-1", obs=10.0)
            )

        # Caught-up reader consumes 1..3 -> cursor=4
        r_init = hub.poll(sub_caught.handle_id, topics=("raw_debug",))
        assert [r.hub_seq for r in r_init.records] == [1, 2, 3]
        assert r_init.raw_revoked_notice is None

        # Disarm purges raw_ring & bumps raw_epoch
        hub.on_session_state(
            make_session_state(
                "run-1",
                capture_id="cap-1",
                raw_debug_enabled=False,
                raw_debug_generation=1,
                raw_debug_state="off",
            )
        )
        # Non-raw subscriber never observes raw revocation notice
        assert hub.poll(sub_no_raw.handle_id).raw_revoked_notice is None

        # Empty-after-purge poll on caught-up reader sees notice + zero fake overrun
        r_empty = hub.poll(sub_caught.handle_id, topics=("raw_debug",))
        assert r_empty.status == "empty"
        assert r_empty.raw_revoked_notice is not None
        assert r_empty.raw_revoked_notice.reason == "disarmed"
        assert r_empty.topic_gaps == ()

        # Rearm generation=2, admit new seq=1
        hub.on_session_state(
            make_session_state(
                "run-1",
                capture_id="cap-1",
                raw_debug_enabled=True,
                raw_debug_generation=2,
                raw_debug_state="armed_recording",
            )
        )
        hub.on_telemetry_event(
            "run-1",
            20.0,
            make_raw_debug(10, capture_id="cap-1", debug_generation=2, obs=20.0),
        )

        # Caught-up reader must receive newly rearmed seq=1 (never skipped!)
        r_rearm = hub.poll(sub_caught.handle_id, topics=("raw_debug",))
        assert r_rearm.status == "ok"
        assert [r.hub_seq for r in r_rearm.records] == [1]

        # Stalled reader peeks twice: non-raw poll does NOT ack unseen raw epoch
        assert (
            hub.poll(sub_stalled.handle_id, topics=("eeg",)).raw_revoked_notice is None
        )
        pk1 = hub.poll(sub_stalled.handle_id, topics=("raw_debug",), cursor_mode="peek")
        pk2 = hub.poll(sub_stalled.handle_id, topics=("raw_debug",), cursor_mode="peek")
        assert pk1.is_peek
        assert pk2.is_peek
        assert pk1.raw_revoked_notice == pk2.raw_revoked_notice is not None
        assert [r.hub_seq for r in pk1.records] == [1]
        assert [r.hub_seq for r in pk2.records] == [1]

        # Switch capture #1 -> #2 and admit 135 frames into 128-slot ring
        hub.on_session_state(
            make_session_state(
                "run-1",
                capture_id="cap-2",
                raw_debug_enabled=True,
                raw_debug_generation=3,
                raw_debug_state="armed_recording",
            )
        )
        for s in range(1, 136):
            hub.on_telemetry_event(
                "run-1",
                30.0 + s * 0.01,
                make_raw_debug(
                    100 + s, capture_id="cap-2", debug_generation=3, obs=30.0
                ),
            )

        r_wrap = hub.poll(sub_stalled.handle_id, topics=("raw_debug",), max_records=5)
        assert r_wrap.raw_revoked_notice is not None
        assert r_wrap.raw_revoked_notice.reason == "capture_changed"
        assert len(r_wrap.topic_gaps) == 1
        assert r_wrap.topic_gaps[0].missed_count == 7
        assert [r.hub_seq for r in r_wrap.records] == [8, 9, 10, 11, 12]

        # Terminal error keeps raw_ring empty across stale rearm
        hub.on_telemetry_event(
            "run-1", 40.0, make_error(500, "OpenMuse Bluetooth connection was lost.")
        )
        hub.on_session_state(
            make_session_state(
                "run-1",
                capture_id="cap-2",
                raw_debug_enabled=True,
                raw_debug_generation=3,
                raw_debug_state="armed_recording",
            )
        )
        hub.on_telemetry_event(
            "run-1",
            41.0,
            make_raw_debug(501, capture_id="cap-2", debug_generation=3, obs=41.0),
        )
        r_term = hub.poll(sub_caught.handle_id, topics=("raw_debug",))
        assert r_term.status == "empty"
        assert r_term.raw_revoked_notice is not None
        assert r_term.raw_revoked_notice.reason == "terminal_error"
        hub.close()

    asyncio.run(exercise())


def test_three_case_idle_pause_leases_and_capacity_limits() -> None:
    now = 100.0

    def clock() -> float:
        return now

    async def exercise() -> None:
        nonlocal now
        hub = TelemetryAdminHub(clock=clock)
        hub.on_session_state(make_session_state("run-1"))

        s_active = hub.subscribe("active", ("eeg",))
        s_paused_no_exempt = hub.subscribe("paused-plain", ("eeg",), pause_exempt=False)
        s_paused_exempt = hub.subscribe("paused-exempt", ("eeg",), pause_exempt=True)
        hub.set_paused(s_paused_no_exempt.handle_id, True)
        hub.set_paused(s_paused_exempt.handle_id, True)

        # Invalid calls & snapshot(None) must NOT renew leases
        with pytest.raises(HubUnknownHandleError):
            hub.poll("missing-handle")
        with pytest.raises(HubInvalidArgumentError):
            hub.poll(s_active.handle_id, max_records=999)
        _ = hub.snapshot()

        # Advance 61 s -> active + paused(pause_exempt=False) expire; pause_exempt=True stays!
        now = 161.0
        hub.sweep_leases()
        with pytest.raises(HubUnknownHandleError):
            hub.poll(s_active.handle_id)
        with pytest.raises(HubUnknownHandleError):
            hub.poll(s_paused_no_exempt.handle_id)
        assert hub.poll(s_paused_exempt.handle_id).status == "empty"

        # Advance past 300 s from paused_since (paused_since updated or held at 100 -> wait:
        # poll() above renewed activity, NOT paused_since! At now=401, paused 301 s -> expires!)
        now = 401.0
        hub.sweep_leases()
        with pytest.raises(HubUnknownHandleError):
            hub.poll(s_paused_exempt.handle_id)

        # Capacity 8 & duplicate subscriber name
        handles = [hub.subscribe(f"client-{i}", ("eeg",)) for i in range(7)]
        with pytest.raises(HubDuplicateSubscriberError):
            hub.subscribe("client-0", ("eeg",))
        handles.append(hub.subscribe("client-7", ("eeg",)))
        with pytest.raises(HubCapacityError):
            hub.subscribe("client-8", ("eeg",))
        assert hub.unsubscribe(handles[0].handle_id) is True
        assert hub.unsubscribe(handles[0].handle_id) is False
        hub.close()

    asyncio.run(exercise())
