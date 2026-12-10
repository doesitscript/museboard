"""Synthetic TODO N18 tests for telemetry-reviews, range bounds, and v1 compat."""

from __future__ import annotations

import hashlib
import math
import time
from datetime import UTC, datetime
from pathlib import Path

import numpy as np
import pytest
from fastapi.testclient import TestClient

from backend.acquisition.api import create_app
from backend.acquisition.protocol import (
    PRIMARY_EEG_CHANNELS,
    EegEvent,
    PacketTimingMeta,
)
from backend.acquisition.store import Run
from backend.analysis.bands_v2 import BAND_KEYS, SAMPLE_RATE_HZ
from backend.analysis.review import generate_review, get_review, list_reviews
from backend.analysis.telemetry_review import (
    TelemetryReviewRequest,
    generate_telemetry_review,
    get_telemetry_review,
    list_telemetry_reviews,
)
from backend.capture.manager import CaptureManager
from backend.capture.models import CaptureError, MarkerInput, MarkerUpdate
from backend.tests.acquisition.test_capture_api import CaptureAdapter


def _build_capture(
    tmp_path: Path, n_samples: int = 7680
) -> tuple[CaptureManager, str, float]:
    """Build deterministic 30 s (`7680` @ 256 Hz) synthetic EEG recording."""
    mgr = CaptureManager(
        tmp_path / "meta.sqlite",
        tmp_path / "rec",
        queue_limit=max(4096, n_samples + 128),
    )
    run = Run(
        id="r-off",
        sdk_version="0.1.8",
        kind="session",
        status="running",
        started_at=datetime.now(UTC),
        source_hash="synthetic",
        transport="openmuse",
        transport_version="0.1.8",
    )
    cap = mgr.start(run)
    origin = mgr.active_origin(cap.id)
    assert origin is not None
    for i in range(n_samples):
        obs = origin + i / SAMPLE_RATE_HZ
        amp = 10.0 + (i // 512) * 1.5
        val = 700.0 + amp * math.sin(2.0 * math.pi * 10.0 * (i / SAMPLE_RATE_HZ))
        mgr.offer(
            run.id,
            EegEvent(
                schema_version=1,
                sdk_version="0.1.8",
                sequence=i,
                transport="openmuse",
                type="eeg",
                timestamp_us=i * 3906,
                timestamp_source="sample-relative",
                observed_monotonic_sec=obs,
                packet_meta=PacketTimingMeta(
                    ble_notification_seq=i,
                    characteristic_uuid="273e0013",
                    packet_in_notification=0,
                    pkt_index=i % 256,
                    pkt_time_raw=256_000 + i * 1000,
                    pkt_id_tag=0x11,
                    subpkt_tag=0x11,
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
                ),
                channels=list(PRIMARY_EEG_CHANNELS),
                values=[val, val * 0.9, val * 1.1, val * 0.8],
            ),
            observed_monotonic_sec=obs,
        )
    mgr.stop(cap.id)
    return mgr, cap.id, origin


def test_range_full_support_within_range_excludes_24_5s_center_and_matches_capture(
    tmp_path: Path,
):
    # TODO N18 (synthetic): physical N13/N14 checks remain hardware-gated.
    mgr, cap_id, _ = _build_capture(tmp_path, 7680)  # 30.0 s

    # Range [10.0 s, 25.0 s]: window at 24.5 s spans [23.5, 25.49609375] -> excluded
    start_m = mgr.add_marker(
        cap_id, MarkerInput(kind="range_start", label="task", at_seconds=10.0)
    )
    mgr.add_marker(cap_id, MarkerInput(kind="range_end", label="task", at_seconds=25.0))

    full_rep = generate_telemetry_review(mgr, cap_id, TelemetryReviewRequest())
    causal_rep = generate_telemetry_review(
        mgr,
        cap_id,
        TelemetryReviewRequest(
            range_id=start_m.range_id, range_baseline_policy="capture_causal"
        ),
    )
    local_rep = generate_telemetry_review(
        mgr,
        cap_id,
        TelemetryReviewRequest(
            range_id=start_m.range_id, range_baseline_policy="range_local"
        ),
    )
    assert causal_rep.window_selection_rule == "full_support_within_range"
    assert causal_rep.pre_range_context_used is True
    assert local_rep.pre_range_context_used is False

    assert all(
        w.window_start_elapsed_sec >= 10.0 and w.window_end_elapsed_sec <= 25.0
        for w in causal_rep.windows
    )
    # Specifically verify window ending at 25.49609375 s is NOT in causal_rep
    assert not any(w.window_end_elapsed_sec > 25.0 for w in causal_rep.windows)
    # Subset parity: every window in full_rep inside [10.0, 25.0] matches causal_rep
    expected_subset = [
        w
        for w in full_rep.windows
        if w.window_start_elapsed_sec >= 10.0 and w.window_end_elapsed_sec <= 25.0
    ]
    assert len(causal_rep.windows) == len(expected_subset)
    for ew, cw in zip(expected_subset, causal_rep.windows, strict=True):
        assert cw.window_start_elapsed_sec == ew.window_start_elapsed_sec
        for b in BAND_KEYS:
            assert cw.mean_spectrum.absolute_uv2 is not None
            assert ew.mean_spectrum.absolute_uv2 is not None
            assert np.isclose(
                cw.mean_spectrum.absolute_uv2[b],
                ew.mean_spectrum.absolute_uv2[b],
                rtol=1e-9,
                atol=1e-9,
            )

    # Exact hop boundary ending: window at k=92 ends at 24.99609375 s
    exact_end = causal_rep.windows[-1].window_end_elapsed_sec
    s2 = mgr.add_marker(
        cap_id, MarkerInput(kind="range_start", label="exact", at_seconds=10.0)
    )
    mgr.add_marker(
        cap_id, MarkerInput(kind="range_end", label="exact", at_seconds=exact_end)
    )
    exact_rep = generate_telemetry_review(
        mgr, cap_id, TelemetryReviewRequest(range_id=s2.range_id)
    )
    assert exact_rep.windows[-1].window_end_elapsed_sec == exact_end


def test_partial_tail_tamper_reopen_marker_isolation_and_v1_nonregression(
    tmp_path: Path,
):
    mgr, cap_id, _ = _build_capture(tmp_path, 700)
    v1 = generate_review(mgr, cap_id)
    v2 = generate_telemetry_review(mgr, cap_id, TelemetryReviewRequest())

    # telemetry_<sha256>.json MUST NOT pollute v1 list_reviews(), keeping v1 identical
    assert [r.id for r in list_reviews(mgr, cap_id)] == [v1.id]
    assert [r.id for r in list_telemetry_reviews(mgr, cap_id)] == [v2.id]
    assert get_review(mgr, cap_id, v1.id) == v1

    # Marker edit creates new report_id without mutating prior saved telemetry report
    m1 = mgr.add_marker(cap_id, MarkerInput(label="before", at_seconds=0.5))
    v2_before = generate_telemetry_review(mgr, cap_id, TelemetryReviewRequest())
    mgr.edit_marker(cap_id, m1.id, MarkerUpdate(label="after", at_seconds=0.5))
    v2_after = generate_telemetry_review(mgr, cap_id, TelemetryReviewRequest())
    assert v2_before.id != v2_after.id
    reopened = get_telemetry_review(mgr, cap_id, v2_before.id)
    assert reopened.markers[0].label == "before"

    # Interrupted capture with partial trailing line preserves valid prefix + warning
    samples_path = tmp_path / "rec" / cap_id / "samples.ndjson"
    with samples_path.open("a", encoding="utf-8") as fh:
        fh.write('{"elapsed_seconds":99.0')
    mgr.store.save(mgr.get(cap_id).model_copy(update={"status": "interrupted"}))
    partial_rep = generate_telemetry_review(mgr, cap_id, TelemetryReviewRequest())
    assert partial_rep.partial_tails["samples"] is True
    assert any("omitted truncated" in w for w in partial_rep.warnings)

    # HTTP endpoints reject active recording with 409 & create/list/get when stopped
    with TestClient(
        create_app(database=tmp_path / "http_v2.sqlite", adapter_factory=CaptureAdapter)
    ) as client:
        run = client.post("/api/sessions", json={"device_id": "fixture-muse"}).json()
        for _ in range(200):
            if client.get(f"/api/runs/{run['id']}").json()["packet_count"] >= 2:
                break
            time.sleep(0.01)
        cap_live = client.post("/api/captures", json={"run_id": run["id"]}).json()
        assert (
            client.post(
                f"/api/captures/{cap_live['id']}/telemetry-reviews", json={}
            ).status_code
            == 409
        )
        assert client.post(f"/api/captures/{cap_live['id']}/stop").status_code == 200
        created = client.post(
            f"/api/captures/{cap_live['id']}/telemetry-reviews", json={}
        )
        assert created.status_code == 201
        rid = created.json()["id"]
        assert (
            client.get(f"/api/captures/{cap_live['id']}/telemetry-reviews").json()[0][
                "id"
            ]
            == rid
        )
        assert (
            client.get(
                f"/api/captures/{cap_live['id']}/telemetry-reviews/{rid}"
            ).json()["id"]
            == rid
        )
        assert client.post(f"/api/sessions/{run['id']}/stop").status_code == 200
        with pytest.raises(CaptureError):
            get_telemetry_review(mgr, cap_id, "f" * 64)


def test_f11_offline_extreme_constant_ish_baseline_does_not_raise_validation_error(
    tmp_path: Path,
):
    # 20 slightly varying windows then step jump must produce score in (0, 1)
    mgr = CaptureManager(tmp_path / "meta.sqlite", tmp_path / "rec", queue_limit=4096)
    run = Run(
        id="r-f11",
        sdk_version="0.1.8",
        kind="session",
        status="running",
        started_at=datetime.now(UTC),
        source_hash="synthetic",
        transport="openmuse",
        transport_version="0.1.8",
    )
    cap = mgr.start(run)
    origin = mgr.active_origin(cap.id)
    assert origin is not None
    # 1856 samples yields 21+ overlapping 512/64 windows (first 20 warmup, 21st jump)
    for i in range(1856):
        win_idx = max(0, (i - 512) // 64 + (1 if i >= 512 else 0))
        amp = 10.0 + (win_idx * 1e-5) if win_idx < 20 else 500.0
        obs = origin + i / SAMPLE_RATE_HZ
        val = 700.0 + amp * math.sin(2.0 * math.pi * 10.0 * (i / SAMPLE_RATE_HZ))
        mgr.offer(
            run.id,
            EegEvent(
                schema_version=1,
                sdk_version="0.1.8",
                sequence=i,
                transport="openmuse",
                type="eeg",
                timestamp_us=i * 3906,
                timestamp_source="sample-relative",
                observed_monotonic_sec=obs,
                channels=list(PRIMARY_EEG_CHANNELS),
                values=[val, val, val, val],
            ),
            observed_monotonic_sec=obs,
        )
    mgr.stop(cap.id)
    rep = generate_telemetry_review(mgr, cap.id, TelemetryReviewRequest())
    last_score = rep.windows[-1].mean_spectrum.session_score["alpha"]
    assert last_score is not None
    assert 0.0 < last_score < 1.0


def test_f19_publish_sentinel_preservation_collision_and_link_failure(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
):
    # TODO N18 (synthetic): Cycle 007 F19 _publish ownership & sentinel preservation.
    import os  # noqa: PLC0415

    import backend.analysis.telemetry_review as tr  # noqa: PLC0415

    mgr, cap_id, _ = _build_capture(tmp_path, n_samples=2048)
    first = generate_telemetry_review(mgr, cap_id, TelemetryReviewRequest())
    analysis_dir = mgr.root / cap_id / "analysis"
    dest = analysis_dir / f"telemetry_{first.id}.json"

    # 1) Legacy deterministic temp path sentinel must survive normal _publish
    dest.unlink()
    legacy_sentinel = analysis_dir / f".telemetry-review-{first.id}.{os.getpid()}.tmp"
    legacy_sentinel.write_text("sentinel-keep", encoding="utf-8")
    published = tr._publish(mgr, analysis_dir, first)
    assert published.id == first.id
    assert dest.is_file()
    assert legacy_sentinel.read_text(encoding="utf-8") == "sentinel-keep"

    # 2) Forced O_EXCL temp collision preserves pre-existing sentinel & refuses publish
    dest.unlink()
    monkeypatch.setattr(
        tr,
        "_make_publish_temp_path",
        lambda folder, report_id: legacy_sentinel,
    )
    with pytest.raises(CaptureError):
        tr._publish(mgr, analysis_dir, first)
    assert legacy_sentinel.read_text(encoding="utf-8") == "sentinel-keep"
    assert not dest.exists()
    monkeypatch.undo()

    # 3) Write failure & failed link clean ONLY owned temp and preserve sentinel
    def boom_fsync(_fd: int) -> None:
        raise OSError("fsync failed")

    monkeypatch.setattr(tr.os, "fsync", boom_fsync)
    with pytest.raises(CaptureError):
        tr._publish(mgr, analysis_dir, first)
    monkeypatch.undo()
    assert legacy_sentinel.read_text(encoding="utf-8") == "sentinel-keep"
    assert not dest.exists()
    assert list(analysis_dir.glob(f".telemetry-review-*.{os.getpid()}.*.tmp")) == []

    def boom_link(_src: Path | str, _dst: Path | str) -> None:
        raise OSError("link failed")

    monkeypatch.setattr(tr.os, "link", boom_link)
    with pytest.raises(CaptureError):
        tr._publish(mgr, analysis_dir, first)
    monkeypatch.undo()
    assert legacy_sentinel.read_text(encoding="utf-8") == "sentinel-keep"
    assert list(analysis_dir.glob(f".telemetry-review-*.{os.getpid()}.*.tmp")) == []


def test_f19_publish_concurrent_identical_reports_idempotent(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
):
    # TODO N18 (synthetic): Cycle 007 F19 concurrent identical publication idempotency.
    import os  # noqa: PLC0415
    import threading  # noqa: PLC0415

    import backend.analysis.telemetry_review as tr  # noqa: PLC0415

    mgr, cap_id, _ = _build_capture(tmp_path, n_samples=2048)
    first = generate_telemetry_review(mgr, cap_id, TelemetryReviewRequest())
    analysis_dir = mgr.root / cap_id / "analysis"
    dest = analysis_dir / f"telemetry_{first.id}.json"
    dest.unlink()

    real_link = os.link
    pause_started = threading.Event()
    release_first = threading.Event()
    gate_lock = threading.Lock()
    paused_once = False

    def gated_link(src: Path | str, dst: Path | str) -> None:
        nonlocal paused_once
        with gate_lock:
            do_pause = not paused_once and str(dst) == str(dest)
            if do_pause:
                paused_once = True
        if do_pause:
            pause_started.set()
            assert release_first.wait(timeout=5.0)
        real_link(src, dst)

    monkeypatch.setattr(tr.os, "link", gated_link)
    results: list[object] = []
    t1 = threading.Thread(
        target=lambda: results.append(tr._publish(mgr, analysis_dir, first))
    )
    t1.start()
    assert pause_started.wait(timeout=5.0)
    res2 = tr._publish(mgr, analysis_dir, first)
    release_first.set()
    t1.join(timeout=5.0)
    monkeypatch.undo()

    assert len(results) == 1
    assert getattr(results[0], "id", None) == first.id
    assert res2.id == first.id
    assert dest.is_file()
    assert list(analysis_dir.glob(".telemetry-review-*.tmp")) == []
    before_sha = hashlib.sha256(dest.read_bytes()).hexdigest()
    republished = tr._publish(mgr, analysis_dir, first)
    assert republished.id == first.id
    assert hashlib.sha256(dest.read_bytes()).hexdigest() == before_sha
    assert get_telemetry_review(mgr, cap_id, first.id).id == first.id
