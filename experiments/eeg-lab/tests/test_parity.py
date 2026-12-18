"""Synthetic tone separation, Welch parity, and gap/flat/noise tests for eeg-lab loader."""

from __future__ import annotations

import numpy as np
import pandas as pd
import pytest
from scipy.signal import welch

import loader


def _make_single_channel_capture(
    values: np.ndarray,
    *,
    fs: float = 256.0,
    gap_slice: tuple[float, float] | None = None,
) -> loader.LoadedCapture:
    t = np.arange(len(values), dtype=np.float64) / fs
    if gap_slice is not None:
        g0, g1 = gap_slice
        keep = ~((t >= g0) & (t < g1))
        t = t[keep]
        values = values[keep]

    samples = pd.DataFrame(
        {
            "elapsed_seconds": t,
            "timestamp_us": (t * 1_000_000).astype(np.int64),
            "sequence": np.arange(len(t), dtype=np.int64),
            "TP9": np.zeros_like(t),
            "AF7": values,
            "AF8": values,
            "TP10": np.zeros_like(t),
        }
    )
    gaps = loader.detect_gaps(t, nominal_rate_hz=fs, min_gap_sec=0.25)
    return loader.LoadedCapture(
        capture_id="syn-parity",
        label="Synthetic Parity Fixture",
        sample_rate_hz=fs,
        channels=loader.DEFAULT_CHANNELS,
        samples=samples,
        markers=pd.DataFrame(),
        gaps=gaps,
        is_synthetic=True,
    )


def test_lab_band_edges_match_canonical_1_to_45_hz_spec() -> None:
    assert loader.EEG_BANDS_HZ == {
        "delta": (1.0, 4.0),
        "theta": (4.0, 8.0),
        "alpha": (8.0, 13.0),
        "beta": (13.0, 30.0),
        "gamma": (30.0, 45.0),
    }


@pytest.mark.parametrize(
    ("tone_hz", "col"),
    [(6.0, "theta_uv2"), (10.0, "alpha_uv2"), (20.0, "beta_uv2")],
)
def test_synthetic_6_10_20_hz_tones_exceed_90_percent_separation(tone_hz: float, col: str) -> None:
    fs = 256.0
    t = np.arange(int(4.0 * fs), dtype=np.float64) / fs
    cap = _make_single_channel_capture(25.0 * np.sin(2.0 * np.pi * tone_hz * t), fs=fs)
    feats = loader.compute_window_features(cap, "AF7", window_sec=2.0, hop_sec=0.25)
    assert not feats.empty

    band_cols = ["delta_uv2", "theta_uv2", "alpha_uv2", "beta_uv2", "gamma_uv2"]
    total = feats[band_cols].sum(axis=1)
    rel = feats[col] / total
    assert float(rel.mean()) > 0.90


def test_loader_welch_matches_backend_hann_periodic_formula_exactly() -> None:
    fs = 256.0
    n = 512  # 2.0 s validated baseline
    t = np.arange(n, dtype=np.float64) / fs
    sig = (
        8.0 * np.sin(2.0 * np.pi * 6.0 * t)
        + 24.0 * np.sin(2.0 * np.pi * 10.0 * t)
        + 12.0 * np.sin(2.0 * np.pi * 20.0 * t)
    )
    cap = _make_single_channel_capture(sig, fs=fs)
    feats = loader.compute_window_features(cap, "AF7", window_sec=2.0, hop_sec=0.25)
    assert len(feats) == 1

    # Reference computation matching backend/analysis/spectral.py & welch_psd.py
    freqs, density = welch(
        sig, fs=fs, window="hann_periodic", nperseg=n, detrend="constant", scaling="density"
    )
    ref_bands = {
        name: float(
            np.trapezoid(
                density[(freqs >= lo) & (freqs <= hi)],
                freqs[(freqs >= lo) & (freqs <= hi)],
            )
        )
        for name, (lo, hi) in loader.EEG_BANDS_HZ.items()
    }
    ref_total = sum(ref_bands.values())
    assert float(feats.iloc[0]["alpha_uv2"]) == pytest.approx(ref_bands["alpha"], rel=1e-6)
    assert float(feats.iloc[0]["alpha_rel"]) == pytest.approx(
        ref_bands["alpha"] / ref_total, abs=1e-6
    )
    assert float(feats.iloc[0]["beta_rel"]) == pytest.approx(
        ref_bands["beta"] / ref_total, abs=1e-6
    )


def test_gap_constant_and_noisy_semantics_in_loader() -> None:
    fs = 256.0
    t = np.arange(int(8.0 * fs), dtype=np.float64) / fs

    # 1. Missing gap: never bridged or fabricated
    gap_cap = _make_single_channel_capture(
        20.0 * np.sin(2.0 * np.pi * 10.0 * t), fs=fs, gap_slice=(3.0, 4.5)
    )
    gap_feats = loader.compute_window_features(gap_cap, "AF7", window_sec=2.0, hop_sec=0.25)
    assert not gap_feats.empty
    assert gap_feats[
        (gap_feats["window_center_sec"] > 3.0) & (gap_feats["window_center_sec"] < 4.5)
    ].empty

    # 2. Constant valid input: bounded at zero without NaN or crash
    const_cap = _make_single_channel_capture(np.full(1024, 42.0, dtype=np.float64), fs=fs)
    const_feats = loader.compute_window_features(const_cap, "AF7", window_sec=2.0, hop_sec=0.25)
    assert not const_feats.empty
    assert np.all(np.isfinite(const_feats.to_numpy()))
    assert float(const_feats["rms_uv"].max()) == 0.0
    assert float(const_feats["rms_driver"].max()) == 0.0
    assert float(const_feats["alpha_rel"].max()) == 0.0

    # 3. Noisy valid input: preserved as measured variance
    rng = np.random.default_rng(7)
    noisy_cap = _make_single_channel_capture(rng.normal(0.0, 15.0, size=1024), fs=fs)
    noisy_feats = loader.compute_window_features(noisy_cap, "AF7", window_sec=2.0, hop_sec=0.25)
    assert not noisy_feats.empty
    assert np.all(np.isfinite(noisy_feats.to_numpy()))
    assert 12.0 <= float(noisy_feats["rms_uv"].mean()) <= 18.0
    assert 0.1 <= float(noisy_feats["rms_driver"].mean()) <= 0.6
