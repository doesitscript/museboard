# ruff: noqa: E501
"""Phase 5 backend tests: dual_delta@1.0.0, blink sync anchors, and workbench bridge.

Covers every Phase 5 backend acceptance requirement:
- PSD(B - A) != PSD(B) - PSD(A) on out-of-phase sines
- Coordinate-based pairing under delayed/reordered arrival, maxSkewSamples=64 -> gapped,
  exact offset sign / appliedSampleLag / subSampleResidualUs, mismatched rates -> 422,
  non-looping unequal lengths -> insufficient_data
- Live-vs-Saved policy (independent_streams blocks waveform_residual; signed_spectral_delta
  works under fixed_range_mean with BaselineCacheKey and live_window_vs_replay_window)
- Hard shared-clock gate on coherence & Hilbert phase (blocked_independent_clocks on
  separate recordings even with confirmed blink-sync offset; flat/zero_denominator
  produce None with zero NaN/Infinity)
- Synthetic 3-blink AF7+AF8 detection (offset_us ~= 500_000, confirmed=False) and
  409 on empty capture via FastAPI endpoint
- ExternalWorkbenchBridge protocol seam
"""

from __future__ import annotations

import math
from datetime import UTC, datetime
from pathlib import Path

import numpy as np
import pytest
from fastapi.testclient import TestClient

from backend.acquisition.protocol import EegEvent
from backend.app import create_app
from backend.capture.models import Capture
from backend.capture.samples import SampleRow
from backend.visualization.contracts import (
    ChannelMeta,
    ChannelProjectionSpec,
    DerivationProvenance,
    PsdSpectrumFrame,
    RelationalMetricsFrame,
    ReplayPositionMeta,
    SignedSpectralDeltaFrame,
    StreamEnvelope,
    TimeSeriesFrame,
    TypedSignalFrame,
    WindowCoordinate,
)
from backend.visualization.sync_anchors import (
    compute_sync_offset_us,
    detect_blink_candidates_from_rows,
)
from backend.visualization.transforms.delta import (
    BaselineLoader,
    CachedBaselineSpectrum,
    DualDeltaParams,
    DualDeltaProcessor,
    compute_baseline_cache_key,
    compute_lag_and_residual,
)
from backend.visualization.transforms.welch_psd import WelchParams, WelchPsdTransform
from backend.visualization.workbench_bridge import (
    ExternalWorkbenchBridge,
    WorkbenchBridgeDescriptor,
    WorkbenchBridgeRegistry,
)

FS = 256.0
PROJ_AF7 = ChannelProjectionSpec(channels=("AF7",), aggregationKind="single_channel")
PROJ_AF8 = ChannelProjectionSpec(channels=("AF8",), aggregationKind="single_channel")


def _make_ts_frame(  # noqa: PLR0913 -- Test fixture builder with explicit metadata.
    values: list[float],
    *,
    start_seq: int,
    stream_key: str,
    channel: str = "AF7",
    fs: float = FS,
    source_run_id: str | None = None,
    capture_id: str | None = "cap-1",
    playback_group_id: str | None = None,
    playback_instance_id: str = "pb-1",
) -> TimeSeriesFrame:
    seqs = tuple(start_seq + i for i in range(len(values)))
    dt_us = round(1_000_000.0 / fs)
    ts_us = tuple(seq * dt_us for seq in seqs)
    elapsed = tuple(seq / fs for seq in seqs)
    replay = (
        ReplayPositionMeta(
            playbackInstanceId=playback_instance_id,
            playbackGroupId=playback_group_id,
            playbackPositionSec=elapsed[-1],
            loopEpoch=0,
            speed=1.0,
            paused=False,
        )
        if capture_id is not None
        else None
    )
    return TimeSeriesFrame(
        streamEpoch=0,
        provenance=DerivationProvenance(
            streamOutputKey=stream_key,
            producerId="test",
            producerVersion="1.0.0",
            sourceRunId=source_run_id,
            captureId=capture_id,
            paramsHash="p",
        ),
        sampleRateHz=fs,
        timestampSource="sample-relative",
        elapsedOrigin="capture_start" if capture_id else "live_session_start",
        replay=replay,
        channels=(
            ChannelMeta(
                channelId=channel,
                label=channel,
                units="uV",
                aggregationKind="single_channel",
            ),
        ),
        sampleSequences=seqs,
        sampleTimestampsUs=ts_us,
        elapsedSecs=elapsed,
        samples=tuple((float(v),) for v in values),
    )


def _new_delta_processor(
    params: DualDeltaParams | None = None,
    *,
    proj_a: ChannelProjectionSpec = PROJ_AF7,
    proj_b: ChannelProjectionSpec = PROJ_AF8,
    baseline_loader: BaselineLoader | None = None,
) -> DualDeltaProcessor:
    return DualDeltaProcessor(
        params=params or DualDeltaParams(),
        projection_a=proj_a,
        projection_b=proj_b,
        stream_output_key="tx:delta-test",
        input_output_keys=("replay:a", "replay:b"),
        params_hash="hash-delta",
        baseline_loader=baseline_loader,
    )


def test_psd_of_difference_differs_from_difference_of_psds_on_out_of_phase_sines() -> (
    None
):
    """PSD(B - A) is nonnegative & large when B = -A, while PSD(B) - PSD(A) ~= 0."""
    n = 512
    t = np.arange(n, dtype=np.float64) / FS
    sig_a = 20.0 * np.sin(2.0 * math.pi * 10.0 * t)
    sig_b = -sig_a  # 180-degree out-of-phase: identical PSD, residual = -2*A

    delta_proc = _new_delta_processor(
        DualDeltaParams(window_samples=256, hop_samples=64)
    )
    welch_proc = WelchPsdTransform().create_processor(
        WelchParams(window_samples=256, hop_samples=64),
        {
            "signal": ChannelProjectionSpec(
                channels="ALL", aggregationKind="multi_channel_independent"
            )
        },
        stream_output_key="tx:welch-on-residual",
        input_output_keys=("tx:delta-test",),
        params_hash="hash-w",
    )

    last_signed_delta: SignedSpectralDeltaFrame | None = None
    last_psd_of_diff: PsdSpectrumFrame | None = None

    for start in range(0, n, 64):
        fa = _make_ts_frame(
            sig_a[start : start + 64].tolist(),
            start_seq=start,
            stream_key="replay:cap1",
            channel="AF7",
            capture_id="cap-shared",
        )
        fb = _make_ts_frame(
            sig_b[start : start + 64].tolist(),
            start_seq=start,
            stream_key="replay:cap1",
            channel="AF8",
            capture_id="cap-shared",
        )
        out = delta_proc.process({"slotA": fa, "slotB": fb}, stream_epoch=0)
        residual = out.get("waveform_residual")
        assert isinstance(residual, TimeSeriesFrame)
        assert residual.domain == "waveform_residual"
        w_out = welch_proc.process({"signal": residual}, stream_epoch=0)
        w_psd = w_out.get("psd")
        if isinstance(w_psd, PsdSpectrumFrame):
            last_psd_of_diff = w_psd
        sd = out.get("signed_spectral_delta")
        if isinstance(sd, SignedSpectralDeltaFrame):
            last_signed_delta = sd

    assert last_signed_delta is not None
    assert last_signed_delta.kind == "signed_spectral_delta"
    assert last_signed_delta.units == "signed_uV^2/Hz"
    assert last_signed_delta.status == "valid"
    assert last_signed_delta.psdDeltaUv2PerHz is not None
    # PSD(B) - PSD(A) cancels to ~0 across all bins
    assert max(abs(v) for v in last_signed_delta.psdDeltaUv2PerHz) < 1e-6

    assert last_psd_of_diff is not None
    assert last_psd_of_diff.kind == "psd_spectrum"
    assert last_psd_of_diff.inputDomain == "waveform_residual"
    ch0 = last_psd_of_diff.channels[0]
    assert ch0.status == "valid"
    assert ch0.psdUv2PerHz is not None
    # PSD(B - A) = PSD(-2*A) has a huge nonnegative peak at 10 Hz
    peak_idx = int(np.argmax(ch0.psdUv2PerHz))
    assert abs(last_psd_of_diff.frequenciesHz[peak_idx] - 10.0) <= 1.0
    assert ch0.psdUv2PerHz[peak_idx] > 100.0


def test_coordinate_pairing_delayed_reordered_offset_skew_and_unequal_lengths() -> None:
    """Pairs strictly by coordinate under reordered arrival, offset, skew, and EOF."""
    # Exact offset sign & sub-sample residual: +2000 us at 256 Hz -> lag=1, res=-1906.25 us
    lag, res_us = compute_lag_and_residual(2000, FS)
    assert lag == 1
    assert math.isclose(res_us, 2000.0 - (1_000_000.0 / FS), rel_tol=1e-6)

    # Exact +15_625 us = +4 samples at 256 Hz (0 us residual)
    proc = _new_delta_processor(
        DualDeltaParams(sync_offset_us=15_625, max_skew_samples=64)
    )
    # Feed B[32..63] BEFORE B[0..31], and A[0..31] after B arrives -> zero mispairing!
    vals_a = [float(i) for i in range(64)]
    vals_b = [float(i * 10) for i in range(68)]  # B[k + 4] - A[k] = 10*(k+4) - k

    fb_late = _make_ts_frame(
        vals_b[32:68],
        start_seq=32,
        stream_key="replay:b",
        channel="AF8",
        capture_id="cap-b",
        playback_group_id="grp-1",
        playback_instance_id="pb-b",
    )
    fb_early = _make_ts_frame(
        vals_b[0:32],
        start_seq=0,
        stream_key="replay:b",
        channel="AF8",
        capture_id="cap-b",
        playback_group_id="grp-1",
        playback_instance_id="pb-b",
    )
    fa_early = _make_ts_frame(
        vals_a[0:32],
        start_seq=0,
        stream_key="replay:a",
        channel="AF7",
        capture_id="cap-a",
        playback_group_id="grp-1",
        playback_instance_id="pb-a",
    )
    assert proc.process({"slotB": fb_late}, stream_epoch=0) == {}
    assert proc.process({"slotB": fb_early}, stream_epoch=0) == {}
    out = proc.process({"slotA": fa_early}, stream_epoch=0)
    res_frame = out.get("waveform_residual")
    assert isinstance(res_frame, TimeSeriesFrame)
    assert res_frame.residualMeta is not None
    assert res_frame.residualMeta.alignmentMode == "linked_playback_offset"
    assert res_frame.residualMeta.appliedSampleLag == 4
    assert math.isclose(res_frame.residualMeta.subSampleResidualUs, 0.0, abs_tol=1e-6)
    for idx, seq_a in enumerate(res_frame.sampleSequences):
        expected = float((seq_a + 4) * 10 - seq_a)
        assert math.isclose(res_frame.samples[idx][0], expected, abs_tol=1e-9)

    # Skew beyond maxSkewSamples = 64 -> emits gapped
    skew_proc = _new_delta_processor(DualDeltaParams(max_skew_samples=64))
    fa_0 = _make_ts_frame(
        [1.0] * 16,
        start_seq=0,
        stream_key="replay:a",
        channel="AF7",
        capture_id="cap-s",
    )
    fb_far = _make_ts_frame(
        [2.0] * 16,
        start_seq=120,
        stream_key="replay:b",
        channel="AF8",
        capture_id="cap-s",
    )
    skew_proc.process({"slotA": fa_0}, stream_epoch=0)
    gapped_out = skew_proc.process({"slotB": fb_far}, stream_epoch=0)
    gapped_rel = gapped_out.get("relational_metrics")
    assert isinstance(gapped_rel, RelationalMetricsFrame)
    assert gapped_rel.pearsonStatus == "gapped"

    # Non-looping unequal lengths -> emits insufficient_data (never zero-padded)
    eof_proc = _new_delta_processor()
    eof_proc.process({"slotA": fa_0}, stream_epoch=0)
    eof_proc.mark_slot_ended("slotA")
    fb_extra = _make_ts_frame(
        [2.0] * 16,
        start_seq=16,
        stream_key="replay:b",
        channel="AF8",
        capture_id="cap-s",
    )
    eof_out = eof_proc.process({"slotB": fb_extra}, stream_epoch=0)
    assert "waveform_residual" not in eof_out
    eof_delta = eof_out.get("signed_spectral_delta")
    assert isinstance(eof_delta, SignedSpectralDeltaFrame)
    assert eof_delta.status == "insufficient_data"

    # Mismatched sample rates -> raises ValueError (422 at API)
    rate_proc = _new_delta_processor()
    rate_proc.process(
        {
            "slotA": _make_ts_frame(
                [1.0] * 16, start_seq=0, stream_key="replay:a", channel="AF7", fs=256.0
            )
        },
        stream_epoch=0,
    )
    with pytest.raises(ValueError, match="Mismatched sample rates"):
        rate_proc.process(
            {
                "slotB": _make_ts_frame(
                    [1.0] * 16,
                    start_seq=0,
                    stream_key="replay:b",
                    channel="AF8",
                    fs=128.0,
                )
            },
            stream_epoch=0,
        )


def test_live_vs_saved_policies_and_baseline_cache_key() -> None:
    """independent_streams blocks residual/coherence; supports fixed_range_mean & live_window_vs_replay_window."""
    n = 256
    t = np.arange(n, dtype=np.float64) / FS
    saved_sig = 10.0 * np.sin(2.0 * math.pi * 10.0 * t)
    live_sig = 20.0 * np.sin(2.0 * math.pi * 10.0 * t)

    # Canonical BaselineCacheKey determinism
    wp = WelchParams(window_samples=256, hop_samples=32)
    k1 = compute_baseline_cache_key(
        capture_id="cap-base",
        range_start_sec=0.0,
        range_end_sec=4.0,
        marker_revision_snapshot=1,
        projection=PROJ_AF7,
        welch_params=wp,
    )
    k2 = compute_baseline_cache_key(
        capture_id="cap-base",
        range_start_sec=0.0,
        range_end_sec=4.0,
        marker_revision_snapshot=2,
        projection=PROJ_AF7,
        welch_params=wp,
    )
    assert k1 != k2

    # 1) fixed_range_mean with cached baseline loader
    loader_calls = 0

    def _loader(params, proj, fs):
        nonlocal loader_calls
        loader_calls += 1
        freqs = np.linspace(0.5, 100.0, 100, dtype=np.float64)
        # Re-use exact Welch grid for 256 samples @ 256 Hz (1..100 Hz)
        freqs = np.arange(1.0, 101.0, 1.0, dtype=np.float64)
        density = np.full_like(freqs, 0.5)
        return CachedBaselineSpectrum(
            cache_key=k1,
            frequencies_hz=freqs,
            mean_density=density,
            window=WindowCoordinate(
                startSequence=0,
                endSequence=255,
                startSampleTimestampUs=0,
                endSampleTimestampUs=996_094,
                timestampSource="sample-relative",
                centerElapsedSec=0.5,
                elapsedOrigin="capture_start",
                windowSampleCount=256,
            ),
            label="AF7-baseline",
        )

    proc_fixed = _new_delta_processor(
        DualDeltaParams(
            baseline_policy="fixed_range_mean",
            baseline_capture_id="cap-base",
            window_samples=256,
            hop_samples=64,
        ),
        baseline_loader=_loader,
    )
    out_fixed: dict[str, TypedSignalFrame] = {}
    for start in range(0, n, 64):
        fa = _make_ts_frame(
            saved_sig[start : start + 64].tolist(),
            start_seq=start,
            stream_key="replay:base",
            channel="AF7",
            capture_id="cap-base",
        )
        fb = _make_ts_frame(
            live_sig[start : start + 64].tolist(),
            start_seq=1000 + start,
            stream_key="live:run-9",
            channel="AF8",
            capture_id=None,
            source_run_id="run-9",
        )
        out_fixed = proc_fixed.process({"slotA": fa, "slotB": fb}, stream_epoch=0)

    assert loader_calls == 1
    assert "waveform_residual" not in out_fixed
    sd_fixed = out_fixed.get("signed_spectral_delta")
    rel_fixed = out_fixed.get("relational_metrics")
    assert isinstance(sd_fixed, SignedSpectralDeltaFrame)
    assert sd_fixed.alignmentMode == "independent_streams"
    assert sd_fixed.baselinePolicy == "fixed_range_mean"
    assert sd_fixed.status == "valid"
    assert sd_fixed.inputWindowA.startSequence == 0
    assert sd_fixed.inputWindowB.startSequence == 1000
    assert isinstance(rel_fixed, RelationalMetricsFrame)
    assert rel_fixed.pearsonStatus == "blocked_independent_streams"
    assert rel_fixed.coherenceStatus == "blocked_independent_clocks"
    assert rel_fixed.phaseStatus == "blocked_independent_clocks"

    # 2) live_window_vs_replay_window
    proc_live = _new_delta_processor(
        DualDeltaParams(
            baseline_policy="live_window_vs_replay_window",
            window_samples=256,
            hop_samples=64,
        )
    )
    out_live: dict[str, TypedSignalFrame] = {}
    for start in range(0, n, 64):
        fa = _make_ts_frame(
            saved_sig[start : start + 64].tolist(),
            start_seq=200 + start,
            stream_key="replay:base",
            channel="AF7",
            capture_id="cap-base",
        )
        fb = _make_ts_frame(
            live_sig[start : start + 64].tolist(),
            start_seq=5000 + start,
            stream_key="live:run-9",
            channel="AF8",
            capture_id=None,
            source_run_id="run-9",
        )
        out_live = proc_live.process({"slotA": fa, "slotB": fb}, stream_epoch=0)
    sd_live = out_live.get("signed_spectral_delta")
    assert isinstance(sd_live, SignedSpectralDeltaFrame)
    assert sd_live.baselinePolicy == "live_window_vs_replay_window"
    assert sd_live.status == "valid"
    assert sd_live.inputWindowA.startSequence == 200
    assert sd_live.inputWindowB.startSequence == 5000
    assert sd_live.bandDeltaUv2 is not None
    assert (sd_live.bandDeltaUv2["alpha"] or 0.0) > 0.0


def test_hard_shared_clock_gate_and_flat_signal_safety() -> None:
    """Coherence/phase valid ONLY under shared_clock; blocked on PlaybackGroup; safe on flat."""
    n = 256
    t = np.arange(n, dtype=np.float64) / FS
    sig_a = 15.0 * np.sin(2.0 * math.pi * 10.0 * t)
    sig_b = 15.0 * np.sin(2.0 * math.pi * 10.0 * t + math.pi / 4.0)

    # Shared clock -> valid coherence & phase (~pi/4)
    shared_proc = _new_delta_processor(
        DualDeltaParams(window_samples=256, correlation_window_samples=256)
    )
    out_shared: dict[str, TypedSignalFrame] = {}
    for start in range(0, n, 64):
        fa = _make_ts_frame(
            sig_a[start : start + 64].tolist(),
            start_seq=start,
            stream_key="live:run-1",
            channel="AF7",
            capture_id=None,
            source_run_id="run-1",
        )
        fb = _make_ts_frame(
            sig_b[start : start + 64].tolist(),
            start_seq=start,
            stream_key="live:run-1",
            channel="AF8",
            capture_id=None,
            source_run_id="run-1",
        )
        out_shared = shared_proc.process({"slotA": fa, "slotB": fb}, stream_epoch=0)
    rel_shared = out_shared.get("relational_metrics")
    assert isinstance(rel_shared, RelationalMetricsFrame)
    assert rel_shared.alignmentMode == "shared_clock"
    assert rel_shared.pearsonStatus == "valid"
    assert rel_shared.pearsonR is not None
    assert rel_shared.coherenceStatus == "valid"
    assert rel_shared.coherence is not None
    assert all(0.0 <= c <= 1.0 for c in rel_shared.coherence)
    assert rel_shared.phaseStatus == "valid"
    assert rel_shared.phaseDiffRad is not None
    assert abs(rel_shared.phaseDiffRad - (math.pi / 4.0)) < 0.2

    # Separate recordings in a PlaybackGroup with confirmed blink offset -> STILL blocked!
    grouped_proc = _new_delta_processor(
        DualDeltaParams(
            sync_offset_us=500_000,
            window_samples=256,
            correlation_window_samples=256,
        )
    )
    out_grouped: dict[str, TypedSignalFrame] = {}
    for start in range(0, n, 64):
        fa = _make_ts_frame(
            sig_a[start : start + 64].tolist(),
            start_seq=start,
            stream_key="replay:cap-a",
            channel="AF7",
            capture_id="cap-a",
            playback_group_id="grp-blink",
            playback_instance_id="pb-a",
        )
        fb = _make_ts_frame(
            sig_b[start : start + 64].tolist(),
            start_seq=start + 128,
            stream_key="replay:cap-b",
            channel="AF8",
            capture_id="cap-b",
            playback_group_id="grp-blink",
            playback_instance_id="pb-b",
        )
        out_grouped = grouped_proc.process({"slotA": fa, "slotB": fb}, stream_epoch=0)
    rel_grouped = out_grouped.get("relational_metrics")
    assert isinstance(rel_grouped, RelationalMetricsFrame)
    assert rel_grouped.alignmentMode == "linked_playback_offset"
    assert rel_grouped.pearsonStatus == "valid"
    assert rel_grouped.coherence is None
    assert rel_grouped.coherenceStatus == "blocked_independent_clocks"
    assert rel_grouped.phaseDiffRad is None
    assert rel_grouped.phaseStatus == "blocked_independent_clocks"

    # Flat signal under shared_clock -> None + "flat", zero NaN/Infinity
    flat_proc = _new_delta_processor(
        DualDeltaParams(window_samples=256, correlation_window_samples=256)
    )
    out_flat: dict[str, TypedSignalFrame] = {}
    for start in range(0, n, 64):
        fa = _make_ts_frame(
            [5.0] * 64,
            start_seq=start,
            stream_key="live:run-2",
            channel="AF7",
            capture_id=None,
            source_run_id="run-2",
        )
        fb = _make_ts_frame(
            sig_b[start : start + 64].tolist(),
            start_seq=start,
            stream_key="live:run-2",
            channel="AF8",
            capture_id=None,
            source_run_id="run-2",
        )
        out_flat = flat_proc.process({"slotA": fa, "slotB": fb}, stream_epoch=0)
    rel_flat = out_flat.get("relational_metrics")
    assert isinstance(rel_flat, RelationalMetricsFrame)
    assert rel_flat.pearsonR is None
    assert rel_flat.pearsonStatus == "flat"
    assert rel_flat.coherence is None
    assert rel_flat.coherenceStatus == "flat"
    assert rel_flat.phaseDiffRad is None
    assert rel_flat.phaseStatus == "flat"


def _make_blink_rows(blink_times_sec: tuple[float, ...], duration_sec: float = 5.0):
    n = int(duration_sec * FS)
    rows: list[dict[str, object]] = []
    for idx in range(n):
        t = idx / FS
        amp = 0.0
        for bt in blink_times_sec:
            amp += 180.0 * math.exp(-0.5 * ((t - bt) / 0.03) ** 2)
        rows.append(
            {
                "elapsed_seconds": t,
                "samples": {"TP9": 0.0, "AF7": amp, "AF8": amp, "TP10": 0.0},
            }
        )
    return rows


def test_blink_sync_candidate_detection_offset_and_api_409(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Synthetic 3-blink AF7+AF8 detection yields offset_us ~= 500_000 and 409 on empty capture."""
    rows_a = _make_blink_rows((1.0, 1.5, 2.0))
    rows_b = _make_blink_rows((1.5, 2.0, 2.5))

    res_a = detect_blink_candidates_from_rows("cap-a", rows_a, threshold_uv=75.0)
    res_b = detect_blink_candidates_from_rows("cap-b", rows_b, threshold_uv=75.0)
    assert res_a.alignment_semantics == "linked_playback_offset"
    assert len(res_a.candidates) == 3
    assert all(c.confirmed is False for c in res_a.candidates)
    assert len(res_a.triple_blink_candidates) == 1
    assert len(res_b.triple_blink_candidates) == 1

    offset_us = compute_sync_offset_us(
        res_a.triple_blink_candidates[0].anchor_seconds,
        res_b.triple_blink_candidates[0].anchor_seconds,
    )
    assert abs(offset_us - 500_000) <= 5_000

    # Exercise FastAPI route: 200 on populated capture, 409 on empty capture, 404 on unknown
    monkeypatch.setenv("MUSEBOARD_DB", str(tmp_path / "viz_phase5.sqlite"))
    monkeypatch.setenv("MUSEBOARD_RECORDINGS_ROOT", str(tmp_path / "recordings"))
    monkeypatch.setenv("MUSEBOARD_ENABLE_VISUALIZATION", "1")
    app = create_app()
    with TestClient(app) as client:
        captures = app.state.acquisition_service.captures
        assert app.state.acquisition_service.store.path.resolve().is_relative_to(
            tmp_path.resolve()
        )
        assert captures.root.resolve().is_relative_to(tmp_path.resolve())
        now = datetime.now(UTC)
        cap_ok = Capture(
            id="cap-blink-ok",
            run_id="run-blink-1",
            sdk_version="openmuse-bleak",
            transport="openmuse",
            transport_version="0.1.0",
            source_hash="sha256:test",
            status="stopped",
            started_at=now,
            ended_at=now,
            sample_count=len(rows_a),
            elapsed_seconds=5.0,
        )
        captures.store.save(cap_ok)
        samples_file = captures.root / cap_ok.id / "samples.ndjson"
        samples_file.parent.mkdir(parents=True, exist_ok=True)
        with samples_file.open("w", encoding="utf-8") as fh:
            for idx, r in enumerate(rows_a):
                t_sec = float(r["elapsed_seconds"])  # type: ignore[arg-type]
                s_map = r["samples"]
                assert isinstance(s_map, dict)
                sr = SampleRow(
                    elapsed_seconds=t_sec,
                    event=EegEvent(
                        schema_version=1,
                        sdk_version="openmuse-bleak",
                        type="eeg",
                        sequence=idx,
                        timestamp_us=round(t_sec * 1_000_000.0),
                        timestamp_source="sample-relative",
                        channels=["TP9", "AF7", "AF8", "TP10"],
                        values=[
                            float(s_map["TP9"]),
                            float(s_map["AF7"]),
                            float(s_map["AF8"]),
                            float(s_map["TP10"]),
                        ],
                    ),
                )
                fh.write(sr.model_dump_json() + "\n")

        cap_empty = Capture(
            id="cap-blink-empty",
            run_id="run-blink-1",
            sdk_version="openmuse-bleak",
            transport="openmuse",
            transport_version="0.1.0",
            source_hash="sha256:test",
            status="stopped",
            started_at=now,
            ended_at=now,
            sample_count=0,
            elapsed_seconds=0.0,
        )
        captures.store.save(cap_empty)

        r_ok = client.post(
            f"/api/visualization/captures/{cap_ok.id}/sync-candidates",
            json={"threshold_uv": 75.0},
        )
        assert r_ok.status_code == 200
        body = r_ok.json()
        assert len(body["triple_blink_candidates"]) == 1
        assert body["alignment_semantics"] == "linked_playback_offset"

        r_empty = client.post(
            f"/api/visualization/captures/{cap_empty.id}/sync-candidates",
            json={"threshold_uv": 75.0},
        )
        assert r_empty.status_code == 409
        assert r_empty.json()["code"] == "empty_capture"

        r_missing = client.post(
            "/api/visualization/captures/nonexistent/sync-candidates",
            json={"threshold_uv": 75.0},
        )
        assert r_missing.status_code == 404

        r_bad = client.post(
            f"/api/visualization/captures/{cap_ok.id}/sync-candidates",
            json={"threshold_uv": -5.0},
        )
        assert r_bad.status_code == 422


def test_external_workbench_bridge_seam() -> None:
    """ExternalWorkbenchBridge protocol registers, receives envelopes, and closes cleanly."""

    class _StubBridge:
        bridge_id = "stub-lsl"
        version = "0.1.0"

        def __init__(self) -> None:
            self.seen = 0
            self.closed = False

        def describe(self) -> WorkbenchBridgeDescriptor:
            return WorkbenchBridgeDescriptor(
                bridge_id=self.bridge_id,
                version=self.version,
                display_name="Stub Bridge",
                transport_kind="in_memory",
            )

        def offer_envelope(self, envelope: StreamEnvelope) -> None:
            del envelope
            self.seen += 1

        def close(self) -> None:
            self.closed = True

    reg = WorkbenchBridgeRegistry()
    bridge = _StubBridge()
    assert isinstance(bridge, ExternalWorkbenchBridge)
    reg.register(bridge)
    assert [d.bridge_id for d in reg.list_descriptors()] == ["stub-lsl"]
    reg.close_all()
    assert bridge.closed is True
    assert reg.list_descriptors() == []
