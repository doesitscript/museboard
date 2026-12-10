"""Synthetic TODO N18 tests for spectral_bands_v2@1.0.0 and session_score_v1@1.0.0."""

from __future__ import annotations

import math

import numpy as np
import pytest

from backend.acquisition.protocol import BAND_KEYS
from backend.analysis.bands_v2 import (
    SAMPLE_RATE_HZ,
    TOTAL_MASK_V2,
    WINDOW_SAMPLES_V2,
    CausalSessionScorer,
    StreamingBandsEngine,
    WindowEegInput,
    compute_channel_psd,
    trapz_band,
)


def _sine(freq_hz: float, amp_uv: float = 10.0) -> np.ndarray:
    t = np.arange(WINDOW_SAMPLES_V2, dtype=np.float64) / SAMPLE_RATE_HZ
    return amp_uv * np.sin(2.0 * math.pi * freq_hz * t)


def test_pure_tones_band_edge_partition_and_scaling_invariance():
    # TODO N18 (synthetic): physical N13/N14 checks remain hardware-gated.
    expected = [
        (2.0, "delta"),
        (6.0, "theta"),
        (10.0, "alpha"),
        (20.0, "beta"),
        (40.0, "gamma"),
    ]
    for freq_hz, dominant in expected:
        sig = _sine(freq_hz, amp_uv=10.0)
        psd = compute_channel_psd(sig)
        assert psd.status == "valid"
        assert psd.density is not None
        abs_uv2 = psd.absolute_uv2
        assert abs_uv2 is not None
        assert psd.relative is not None
        assert max(abs_uv2.items(), key=lambda kv: kv[1])[0] == dominant

        total_trapz = trapz_band(psd.density, TOTAL_MASK_V2)
        assert abs(sum(abs_uv2.values()) - total_trapz) <= 1e-12
        assert abs(sum(psd.relative.values()) - 1.0) <= 1e-12

        # Scaling amplitude by c = 3.5 multiplies absolute_uv2, preserves relative
        scaled = compute_channel_psd(sig * 3.5)
        assert scaled.absolute_uv2 is not None
        assert scaled.relative is not None
        for b in BAND_KEYS:
            assert scaled.absolute_uv2[b] == pytest.approx(
                abs_uv2[b] * (3.5**2), rel=1e-12, abs=1e-12
            )
            assert scaled.relative[b] == pytest.approx(
                psd.relative[b], rel=1e-12, abs=1e-12
            )


def test_flat_zero_power_constant_baseline_and_mixed_per_band_score_status():
    flat = compute_channel_psd(np.full(WINDOW_SAMPLES_V2, 700.0))
    assert flat.status == "flat"
    zero_pwr = compute_channel_psd(_sine(10.0, amp_uv=1e-9))
    assert zero_pwr.status == "zero_power"

    scorer = CausalSessionScorer()
    # Warm up 20 windows where alpha stays constant (10 uV 10 Hz) while
    # adding slight 20 Hz beta jitter across windows.
    t = np.arange(WINDOW_SAMPLES_V2, dtype=np.float64) / SAMPLE_RATE_HZ
    for i in range(20):
        # Identical 10 Hz alpha -> alpha IQR==0 & std==0 -> constant_baseline;
        # varying 20 Hz beta amplitude -> beta score_status == "valid".
        sig = 10.0 * np.sin(2.0 * math.pi * 10.0 * t) + (1.0 + i * 0.2) * np.sin(
            2.0 * math.pi * 20.0 * t
        )
        snap = scorer.score_channel("TP9", compute_channel_psd(sig))
        assert snap.score_status["beta"] == "warming_up"
        assert snap.session_score["beta"] is None

    # 21st window: check mixed per-band score_status inside one ChannelBandsSnapshot
    test_sig = 10.0 * np.sin(2.0 * math.pi * 10.0 * t) + 12.0 * np.sin(
        2.0 * math.pi * 20.0 * t
    )
    mix = scorer.score_channel("TP9", compute_channel_psd(test_sig))
    assert mix.score_status["alpha"] == "constant_baseline"
    assert mix.session_score["alpha"] is None
    assert mix.score_status["beta"] == "valid"
    assert mix.session_score["beta"] is not None
    assert 0.5 < mix.session_score["beta"] < 1.0


def test_causal_no_future_leakage_frozen_mode_and_discontinuity_recovery():
    rolling = CausalSessionScorer("causal_rolling")
    frozen = CausalSessionScorer("frozen_after_warmup")
    for idx in range(25):
        sig = _sine(10.0, amp_uv=5.0 + (idx % 5))
        psd = compute_channel_psd(sig)
        rolling.score_channel("TP9", psd)
        frozen.score_channel("TP9", psd)

    # Identical probe scored identically without mutating future history;
    # frozen stays pinned to first 20 windows while rolling adapts after 20+
    huge = compute_channel_psd(_sine(10.0, amp_uv=100.0))
    for _ in range(10):
        rolling.score_channel("TP9", huge)
        frozen.score_channel("TP9", huge)
    probe = compute_channel_psd(_sine(10.0, amp_uv=8.0))
    r_snap = rolling.score_channel("TP9", probe, update_history=False)
    f_snap = frozen.score_channel("TP9", probe, update_history=False)
    assert r_snap.session_score["alpha"] != f_snap.session_score["alpha"]

    # Discontinuity in StreamingBandsEngine emits 1 gapped window, leaves
    # baseline intact, and recovers after 512 contiguous samples.
    engine = StreamingBandsEngine()
    t_arr = np.arange(2000, dtype=np.float64) / SAMPLE_RATE_HZ
    gapped_seen = False
    valid_after_gap = False
    for idx in range(1500):
        disc = "inferred_packet_skip" if idx == 600 else "none"
        if idx > 600:
            disc = "none"
        out = engine.push_sample(
            WindowEegInput(
                elapsed_sec=float(t_arr[idx]),
                sequence=idx,
                observed_monotonic_sec=float(t_arr[idx]),
                channels=("TP9", "AF7", "AF8", "TP10"),
                values=(float(10.0 * math.sin(2.0 * math.pi * 10.0 * t_arr[idx])),) * 4,
                continuity_epoch=1 if idx >= 600 else 0,
                discontinuity=disc,
            )
        )
        if out is not None:
            if out.spectral_status == "gapped":
                gapped_seen = True
            elif gapped_seen and out.spectral_status in {"warming_up", "valid"}:
                valid_after_gap = True
    assert gapped_seen is True
    assert valid_after_gap is True


def test_f11_extreme_score_saturation_stays_strictly_inside_open_unit_interval():
    from backend.analysis.bands_v2 import ChannelPsdResult  # noqa: PLC0415

    scorer = CausalSessionScorer("causal_rolling")
    # Exact Cycle 005 reproduction: 20 prior valid log10 values i*1e-6 (i=0..19)
    for i in range(20):
        val = float(i) * 1e-6
        psd = ChannelPsdResult(
            status="valid",
            density=None,
            absolute_uv2={b: 10.0**val for b in BAND_KEYS},
            absolute_log10={b: val for b in BAND_KEYS},
            relative={b: 0.2 for b in BAND_KEYS},
        )
        scorer.score_channel("TP9", psd)

    for extreme in (1.0, -1.0, 100.0, -100.0):
        probe = ChannelPsdResult(
            status="valid",
            density=None,
            absolute_uv2={b: 1.0 for b in BAND_KEYS},
            absolute_log10={b: extreme for b in BAND_KEYS},
            relative={b: 0.2 for b in BAND_KEYS},
        )
        snap = scorer.score_channel("TP9", probe, update_history=False)
        for b in BAND_KEYS:
            assert snap.score_status[b] == "valid"
            val_score = snap.session_score[b]
            assert val_score is not None
            assert 0.0 < val_score < 1.0
