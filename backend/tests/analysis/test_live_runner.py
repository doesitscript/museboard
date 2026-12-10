"""Synthetic TODO N18 tests for LiveTelemetryAnalytics, dual scopes, & drops."""

from __future__ import annotations

import asyncio
import math
import time
from datetime import UTC, datetime
from pathlib import Path

import numpy as np

from backend.acquisition.protocol import (
    BAND_KEYS,
    PRIMARY_EEG_CHANNELS,
    DerivedAnalyticsSnapshot,
    EegEvent,
    ImuEvent,
    NativeEvent,
    PacketTimingMeta,
)
from backend.acquisition.service import AcquisitionService
from backend.acquisition.store import Run, RunStore
from backend.acquisition.telemetry_hooks import (
    ProducerSessionState,
    TelemetryProducerObserver,
)
from backend.analysis.bands_v2 import SAMPLE_RATE_HZ
from backend.analysis.live_runner import LiveTelemetryAnalytics
from backend.analysis.telemetry_review import (
    TelemetryReviewRequest,
    generate_telemetry_review,
)


class _SnapshotCollector(TelemetryProducerObserver):
    def __init__(self) -> None:
        self.snapshots: list[DerivedAnalyticsSnapshot] = []

    def on_telemetry_event(
        self, run_id: str, observed_monotonic_sec: float, event: NativeEvent
    ) -> None:
        return

    def on_derived_snapshot(
        self, run_id: str, snapshot: DerivedAnalyticsSnapshot
    ) -> None:
        self.snapshots.append(snapshot)

    def on_session_state(self, state: ProducerSessionState) -> None:
        return


def _meta(seq: int, tag: int = 0x11) -> PacketTimingMeta:
    return PacketTimingMeta(
        ble_notification_seq=seq,
        characteristic_uuid="273e0013",
        packet_in_notification=0,
        pkt_index=seq % 256,
        pkt_time_raw=256_000 + seq * 1000,
        pkt_id_tag=tag,
        subpkt_tag=tag,
        subpkt_position=0,
        openmuse_subpkt_index=None,
        raw_pkt_unknown1_hex="000000",
        raw_subpkt_counter_byte=0,
        raw_subpkt_unknown_hex="000000",
        candidate_sensor_counter=0,
        sample_in_subpkt=0,
        samples_in_subpkt=1,
        nominal_subpkt_offset_sec=0.0,
        continuity_epoch=0,
        physical_discontinuity_before="none",
    )


def _eeg_event(seq: int, obs_sec: float, val_offset: float) -> EegEvent:
    sig = 700.0 + 10.0 * math.sin(2.0 * math.pi * 10.0 * val_offset)
    return EegEvent(
        schema_version=1,
        sdk_version="0.1.8",
        sequence=seq,
        transport="openmuse",
        type="eeg",
        timestamp_us=seq * 3906,
        timestamp_source="sample-relative",
        observed_monotonic_sec=obs_sec,
        packet_meta=_meta(seq, 0x11),
        channels=list(PRIMARY_EEG_CHANNELS),
        values=[sig, sig * 0.9, sig * 1.1, sig * 0.8],
    )


def _assert_live_offline_parity(
    live_snaps: list[DerivedAnalyticsSnapshot],
    off_windows: tuple[DerivedAnalyticsSnapshot, ...],
) -> None:
    assert len(live_snaps) == len(off_windows)
    assert len(live_snaps) > 20
    for l_win, o_win in zip(live_snaps, off_windows, strict=True):
        assert l_win.live_offline_parity_status == "comparable_zero_consumer_drops"
        assert l_win.window_start_elapsed_sec == o_win.window_start_elapsed_sec
        assert (
            l_win.artifacts["head_motion"].triggered
            == o_win.artifacts["head_motion"].triggered
        )
        for b in BAND_KEYS:
            if (
                o_win.mean_spectrum.absolute_uv2 is not None
                and l_win.mean_spectrum.absolute_uv2 is not None
            ):
                assert np.isclose(
                    l_win.mean_spectrum.absolute_uv2[b],
                    o_win.mean_spectrum.absolute_uv2[b],
                    rtol=1e-9,
                    atol=1e-9,
                )
            ls = l_win.mean_spectrum.session_score[b]
            os_val = o_win.mean_spectrum.session_score[b]
            if ls is None or os_val is None:
                assert ls is None
                assert os_val is None
            else:
                assert np.isclose(ls, os_val, rtol=1e-9, atol=1e-9)


async def _feed_capture1(
    svc: AcquisitionService,
    live: LiveTelemetryAnalytics,
    run_id: str,
    cap_id: str,
    origin1: float,
) -> int:
    seq = 700
    for i in range(2000):
        obs = origin1 + i / SAMPLE_RATE_HZ
        if i % 5 == 0:
            imu_ev = ImuEvent(
                schema_version=1,
                sdk_version="0.1.8",
                sequence=seq,
                transport="openmuse",
                type="imu",
                timestamp_us=seq * 19230,
                timestamp_source="sample-relative",
                observed_monotonic_sec=obs,
                packet_meta=_meta(seq, 0x47),
                channels=["ACC_X", "ACC_Y", "ACC_Z", "GYRO_X", "GYRO_Y", "GYRO_Z"],
                values=[0.0, 0.0, 1.35 if i == 1000 else 1.0, 0.0, 0.0, 0.0],
            )
            seq += 1
            svc.captures.offer_telemetry(run_id, imu_ev, observed_monotonic_sec=obs)
            live.on_telemetry_event(run_id, obs, imu_ev)
        eeg_ev = _eeg_event(seq, obs, i / SAMPLE_RATE_HZ)
        seq += 1
        svc.captures.offer(run_id, eeg_ev, observed_monotonic_sec=obs)
        live.on_telemetry_event(run_id, obs, eeg_ev)
        if i % 256 == 255:
            live.drain_idle()
    live.drain_idle()
    await asyncio.sleep(0.05)
    svc.captures.stop(cap_id)
    live.on_capture_stopped(run_id, cap_id)
    return seq


def test_mid_run_capture_and_capture2_live_offline_parity_within_1e9(tmp_path: Path):
    # TODO N18 (synthetic): physical N13/N14 checks remain hardware-gated.
    async def exercise() -> None:
        svc = AcquisitionService(
            RunStore(tmp_path / "parity.sqlite"),
            recording_root=tmp_path / "rec",
        )
        svc.transport = "openmuse"
        collector = _SnapshotCollector()
        svc.register_telemetry_observer("collector", collector)
        live = svc._live_analytics
        assert isinstance(live, LiveTelemetryAnalytics)

        run = Run(
            id="run-parity",
            sdk_version="0.1.8",
            kind="session",
            status="running",
            started_at=datetime.now(UTC),
            source_hash="synthetic",
            transport="openmuse",
            transport_version="0.1.8",
        )
        svc.store.save(run)
        t0 = time.monotonic()

        # Pre-capture 700 samples into live_session ONLY
        for idx in range(700):
            obs = t0 + idx / SAMPLE_RATE_HZ
            ev = _eeg_event(idx, obs, idx / SAMPLE_RATE_HZ)
            live.on_telemetry_event(run.id, obs, ev)
        live.drain_idle()
        await asyncio.sleep(0.05)
        pre_snaps = [s for s in collector.snapshots if s.scope == "live_session"]
        assert len(pre_snaps) > 0

        # Capture #1 starts mid-session
        cap1 = svc.captures.start(run, attach_run=False)
        svc.captures.attach_run(run.id, cap1.id)
        origin1 = svc.captures.active_origin(cap1.id)
        assert origin1 is not None
        live.on_capture_started(run.id, cap1.id, origin1)

        seq = await _feed_capture1(svc, live, run.id, cap1.id, origin1)

        off1 = generate_telemetry_review(
            svc.captures, cap1.id, TelemetryReviewRequest()
        )
        live1 = [
            s
            for s in collector.snapshots
            if s.scope == "capture_aligned" and s.capture_id == cap1.id
        ]
        _assert_live_offline_parity(live1, off1.windows)

        # Capture #2 gets fresh origin and matches its own offline report
        cap2 = svc.captures.start(run, attach_run=False)
        svc.captures.attach_run(run.id, cap2.id)
        origin2 = svc.captures.active_origin(cap2.id)
        assert origin2 is not None
        assert origin2 > origin1
        live.on_capture_started(run.id, cap2.id, origin2)
        for i in range(640):
            obs = origin2 + i / SAMPLE_RATE_HZ
            ev = _eeg_event(seq, obs, i / SAMPLE_RATE_HZ)
            seq += 1
            svc.captures.offer(run.id, ev, observed_monotonic_sec=obs)
            live.on_telemetry_event(run.id, obs, ev)
        live.drain_idle()
        await asyncio.sleep(0.05)
        svc.captures.stop(cap2.id)
        live.on_capture_stopped(run.id, cap2.id)
        off2 = generate_telemetry_review(
            svc.captures, cap2.id, TelemetryReviewRequest()
        )
        live2 = [
            s
            for s in collector.snapshots
            if s.scope == "capture_aligned" and s.capture_id == cap2.id
        ]
        assert len(live2) == len(off2.windows) == 3
        await svc.close()

    asyncio.run(exercise())


def test_consumable_drop_recovery_and_imu_drop_isolation(tmp_path: Path):
    async def exercise() -> None:
        svc = AcquisitionService(
            RunStore(tmp_path / "drops.sqlite"),
            recording_root=tmp_path / "rec_d",
        )
        collector = _SnapshotCollector()
        svc.register_telemetry_observer("collector", collector)
        live = svc._live_analytics
        assert isinstance(live, LiveTelemetryAnalytics)

        live.on_session_state(
            ProducerSessionState(
                run_id="r-drop",
                transport="openmuse",
                device_id="muse-syn",
                connected=True,
                stream_states={},
                stream_last_observed_monotonic_sec={},
            )
        )
        t0 = time.monotonic()
        # Simulate EEG overflow drop inside live analytics BEFORE next batch runs
        with live._cond:
            live._reset_for_run("r-drop", t0)
            live.eeg_drop_count_total = 1
            live.pending_eeg_drop_gap = True
            live._cond.notify_all()
        await asyncio.sleep(0.05)

        # Now feed 576 contiguous samples -> must recover cleanly to warming_up/valid
        for i in range(576):
            obs = t0 + 0.1 + i / SAMPLE_RATE_HZ
            live.on_telemetry_event(
                "r-drop", obs, _eeg_event(i, obs, i / SAMPLE_RATE_HZ)
            )
        live.drain_idle()
        await asyncio.sleep(0.05)

        snaps = [s for s in collector.snapshots if s.run_id == "r-drop"]
        assert snaps[0].analytics_drop_in_window is True
        assert snaps[0].spectral_status == "gapped"
        assert snaps[-1].analytics_drop_in_window is False
        assert snaps[-1].spectral_status in {"warming_up", "valid"}
        assert (
            snaps[-1].live_offline_parity_status
            == "diverged_live_consumer_drops_occurred"
        )

        # Feed one IMU sample first so stream is seen, then simulate IMU drop
        imu_obs = t0 + 0.1 + 575 / SAMPLE_RATE_HZ
        live.on_telemetry_event(
            "r-drop",
            imu_obs,
            ImuEvent(
                schema_version=1,
                sdk_version="0.1.8",
                sequence=575,
                transport="openmuse",
                type="imu",
                timestamp_us=575 * 19230,
                timestamp_source="sample-relative",
                observed_monotonic_sec=imu_obs,
                packet_meta=_meta(575, 0x47),
                channels=["ACC_X", "ACC_Y", "ACC_Z", "GYRO_X", "GYRO_Y", "GYRO_Z"],
                values=[0.0, 0.0, 1.0, 0.0, 0.0, 0.0],
            ),
        )
        live.drain_idle()
        with live._cond:
            live.imu_drop_count_total = 1
            live.pending_imu_drop_gap = True
            live._cond.notify_all()
        live.drain_idle()
        await asyncio.sleep(0.03)
        for i in range(576, 576 + 64):
            obs2 = t0 + 0.1 + i / SAMPLE_RATE_HZ
            live.on_telemetry_event(
                "r-drop", obs2, _eeg_event(i, obs2, i / SAMPLE_RATE_HZ)
            )
        live.drain_idle()
        await asyncio.sleep(0.05)
        latest = collector.snapshots[-1]
        assert latest.spectral_status in {"warming_up", "valid"}
        assert latest.artifacts["head_motion"].status == "unknown_gapped"
        assert latest.artifacts["head_motion"].triggered is None
        await svc.close()

    asyncio.run(exercise())


def test_f12_future_imu_gap_does_not_contaminate_earlier_live_window(tmp_path: Path):
    # TODO N18 (synthetic): exact Cycle 005 delayed-batch causal IMU ordering probe.
    async def exercise() -> None:
        svc = AcquisitionService(
            RunStore(tmp_path / "f12.sqlite"),
            recording_root=tmp_path / "f12_rec",
        )
        svc.transport = "openmuse"
        collector = _SnapshotCollector()
        svc.register_telemetry_observer("collector", collector)
        live = svc._live_analytics
        assert isinstance(live, LiveTelemetryAnalytics)

        t0 = time.monotonic()
        live.on_session_state(
            ProducerSessionState(
                run_id="r-f12",
                transport="openmuse",
                device_id="muse-syn",
                connected=True,
                stream_states={},
                stream_last_observed_monotonic_sec={},
            )
        )
        with live._cond:
            live._reset_for_run("r-f12", t0)
            seq = 0
            # Interleaved 512 EEG @ 256 Hz + 104 IMU @ 52 Hz + future gap @ 2.5 s
            for i in range(512):
                obs = t0 + i / SAMPLE_RATE_HZ
                if i % 5 == 0 and i // 5 < 104:
                    live._enqueue_imu(
                        "r-f12",
                        obs,
                        ImuEvent(
                            schema_version=1,
                            sdk_version="0.1.8",
                            sequence=seq,
                            transport="openmuse",
                            type="imu",
                            timestamp_us=seq * 19230,
                            timestamp_source="sample-relative",
                            observed_monotonic_sec=obs,
                            packet_meta=_meta(seq, 0x47),
                            channels=[
                                "ACC_X",
                                "ACC_Y",
                                "ACC_Z",
                                "GYRO_X",
                                "GYRO_Y",
                                "GYRO_Z",
                            ],
                            values=[0.0, 0.0, 1.0, 0.0, 0.0, 0.0],
                        ),
                    )
                    seq += 1
                live._enqueue_eeg(
                    "r-f12", obs, _eeg_event(seq, obs, i / SAMPLE_RATE_HZ)
                )
                seq += 1
            # Future IMU gap event at 2.5 s (strictly after 1.99609375 s window!)
            obs_future = t0 + 2.5
            live._enqueue_imu(
                "r-f12",
                obs_future,
                ImuEvent(
                    schema_version=1,
                    sdk_version="0.1.8",
                    sequence=seq,
                    transport="openmuse",
                    type="imu",
                    timestamp_us=seq * 19230,
                    timestamp_source="sample-relative",
                    observed_monotonic_sec=obs_future,
                    packet_meta=_meta(seq, 0x47).model_copy(
                        update={"physical_discontinuity_before": "inferred_packet_skip"}
                    ),
                    channels=["ACC_X", "ACC_Y", "ACC_Z", "GYRO_X", "GYRO_Y", "GYRO_Z"],
                    values=[0.0, 0.0, 1.0, 0.0, 0.0, 0.0],
                ),
            )
            live._cond.notify_all()
        live.drain_idle()
        await asyncio.sleep(0.05)
        snaps = [s for s in collector.snapshots if s.run_id == "r-f12"]
        assert len(snaps) == 1
        assert snaps[0].artifacts["head_motion"].status == "not_triggered"
        assert snaps[0].artifacts["head_motion"].triggered is False
        await svc.close()

    asyncio.run(exercise())


def test_f13_stale_freshness_ended_lifecycle_and_immediate_capture_stop_drain(
    tmp_path: Path, monkeypatch
):
    # TODO N18 (synthetic): stale, capture-stop drain, & run-end isolation.
    monkeypatch.setattr("backend.analysis.live_runner.STALE_THRESHOLD_SEC", 0.08)

    async def exercise() -> None:
        svc = AcquisitionService(
            RunStore(tmp_path / "f13.sqlite"),
            recording_root=tmp_path / "f13_rec",
        )
        svc.transport = "openmuse"
        collector = _SnapshotCollector()
        svc.register_telemetry_observer("collector", collector)
        live = svc._live_analytics
        assert isinstance(live, LiveTelemetryAnalytics)

        t0 = time.monotonic() - 2.0
        live.on_session_state(
            ProducerSessionState(
                run_id="r-f13",
                transport="openmuse",
                device_id="muse-syn",
                connected=True,
                stream_states={},
                stream_last_observed_monotonic_sec={},
            )
        )
        for i in range(512):
            obs = t0 + i / SAMPLE_RATE_HZ
            live.on_telemetry_event(
                "r-f13", obs, _eeg_event(i, obs, i / SAMPLE_RATE_HZ)
            )
        live.drain_idle()
        await asyncio.sleep(0.03)
        # Wait past stale threshold without sending further EEG -> must publish stale!
        await asyncio.sleep(0.14)
        snaps = [s for s in collector.snapshots if s.run_id == "r-f13"]
        assert any(s.freshness == "stale" for s in snaps)
        stale_snap = next(s for s in snaps if s.freshness == "stale")
        assert stale_snap.stale_for_sec is not None
        assert stale_snap.spectral_status == "stale"

        # Immediate stop with queued complete 512-sample capture window under lock
        cap_id = "c" * 32
        origin = time.monotonic()
        live.on_capture_started("r-f13", cap_id, origin)
        with live._cond:
            for i in range(512):
                obs = origin + i / SAMPLE_RATE_HZ
                live._enqueue_eeg(
                    "r-f13", obs, _eeg_event(1000 + i, obs, i / SAMPLE_RATE_HZ)
                )
            live._cond.notify_all()
        # Invoke on_capture_stopped BEFORE worker drains queue
        live.on_capture_stopped("r-f13", cap_id)
        for _ in range(100):
            cap_snaps = [
                s
                for s in collector.snapshots
                if s.scope == "capture_aligned" and s.capture_id == cap_id
            ]
            if any(s.freshness == "ended" for s in cap_snaps):
                break
            await asyncio.sleep(0.01)
        cap_snaps = [
            s
            for s in collector.snapshots
            if s.scope == "capture_aligned" and s.capture_id == cap_id
        ]
        assert any(
            s.spectral_status != "gapped" and s.freshness == "fresh" for s in cap_snaps
        )
        assert cap_snaps[-1].freshness == "ended"

        # Session end publishes terminal ended state & rejects late events
        live.on_session_state(
            ProducerSessionState(
                run_id="r-f13",
                transport="openmuse",
                device_id="muse-syn",
                connected=False,
                session_ended=True,
                stream_states={},
                stream_last_observed_monotonic_sec={},
            )
        )
        await asyncio.sleep(0.05)
        ended_live = [
            s
            for s in collector.snapshots
            if s.run_id == "r-f13"
            and s.scope == "live_session"
            and s.freshness == "ended"
        ]
        assert len(ended_live) >= 1
        count_before = len(collector.snapshots)
        live.on_telemetry_event(
            "r-f13", time.monotonic(), _eeg_event(9999, time.monotonic(), 0.0)
        )
        await asyncio.sleep(0.03)
        assert (
            len([s for s in collector.snapshots[count_before:] if s.run_id == "r-f13"])
            == 0
        )
        await svc.close()

    asyncio.run(exercise())


def test_f13_rapid_next_run_preserves_queued_prior_run_and_capture_scopes(
    tmp_path: Path,
):
    # TODO N18 (synthetic): Cycle 006 F13 rapid run A end -> immediate run B start.
    async def exercise() -> None:
        svc = AcquisitionService(
            RunStore(tmp_path / "f13_rapid.sqlite"),
            recording_root=tmp_path / "f13_rapid_rec",
        )
        svc.transport = "openmuse"
        collector = _SnapshotCollector()
        svc.register_telemetry_observer("collector", collector)
        live = svc._live_analytics
        assert isinstance(live, LiveTelemetryAnalytics)

        t0 = time.monotonic()
        cap_a = "a" * 32
        live.on_session_state(
            ProducerSessionState(
                run_id="run-a",
                transport="openmuse",
                device_id="muse-syn",
                connected=True,
                stream_states={},
                stream_last_observed_monotonic_sec={},
            )
        )
        live.on_capture_started("run-a", cap_a, t0)
        with live._cond:
            for i in range(512):
                obs = t0 + i / SAMPLE_RATE_HZ
                live.on_telemetry_event(
                    "run-a", obs, _eeg_event(i, obs, i / SAMPLE_RATE_HZ)
                )
            live.on_session_state(
                ProducerSessionState(
                    run_id="run-a",
                    transport="openmuse",
                    device_id="muse-syn",
                    connected=False,
                    session_ended=True,
                    stream_states={},
                    stream_last_observed_monotonic_sec={},
                )
            )
            # Immediate next-run B arrival BEFORE worker acquires live._cond
            obs_b0 = t0 + 2.5
            live.on_session_state(
                ProducerSessionState(
                    run_id="run-b",
                    transport="openmuse",
                    device_id="muse-syn",
                    connected=True,
                    stream_states={},
                    stream_last_observed_monotonic_sec={},
                )
            )
            live.on_telemetry_event("run-b", obs_b0, _eeg_event(0, obs_b0, 0.0))
            live._cond.notify_all()

        assert live.drain_idle(timeout=3.0)
        await asyncio.sleep(0.05)

        a_live = [
            s
            for s in collector.snapshots
            if s.run_id == "run-a" and s.scope == "live_session"
        ]
        a_cap = [
            s
            for s in collector.snapshots
            if s.run_id == "run-a"
            and s.scope == "capture_aligned"
            and s.capture_id == cap_a
        ]
        assert any(
            s.freshness == "fresh" and s.spectral_status != "gapped" for s in a_live
        )
        assert [s.freshness for s in a_live].count("ended") == 1
        assert [s.freshness for s in a_cap].count("ended") == 1
        assert live.worker_error_count == 0
        assert live.eeg_drop_count_total == 0

        # Late observer attaching for run B must never receive run A's terminal snapshot
        late_obs = _SnapshotCollector()
        assert (
            svc._latest_derived_snapshot is None
            or svc._latest_derived_snapshot.run_id != "run-a"
        )
        svc.register_telemetry_observer("late-b", late_obs)
        assert all(s.run_id != "run-a" for s in late_obs.snapshots)
        await svc.close()

    asyncio.run(exercise())
