"""Synthetic-only unit tests for L/R asymmetry, marker-grouped PSD, and BLE gap handling."""

from __future__ import annotations

import json
import sqlite3
from pathlib import Path

import numpy as np

import loader


def test_compute_lr_asymmetry_detects_left_alpha_and_right_beta_and_omits_gap() -> None:
    syn = loader.make_synthetic_capture(duration_sec=20.0)
    asym = loader.compute_lr_asymmetry(syn, window_sec=2.0, hop_sec=0.25, apply_bandpass=True)
    assert not asym.empty

    # Gap-honest: no window center should sit inside the 12.0–13.5 s gap.
    in_gap = asym[(asym["window_center_sec"] > 12.0) & (asym["window_center_sec"] < 13.5)]
    assert in_gap.empty

    # During 6–12 s alpha burst, AF7 has 28 uV vs AF8 24 uV -> ln(AF8) - ln(AF7) < 0.
    alpha_seg = asym[(asym["window_center_sec"] > 7.5) & (asym["window_center_sec"] < 10.5)]
    assert not alpha_seg.empty
    assert float(alpha_seg["alpha_log_asym"].mean()) < -0.15
    assert float(alpha_seg["alpha_norm_diff"].mean()) < -0.05

    # During 13.5–20 s beta segment, AF8 has 18 uV vs AF7 14 uV -> ln(AF8) - ln(AF7) > 0.
    beta_seg = asym[asym["window_center_sec"] > 15.0]
    assert not beta_seg.empty
    assert float(beta_seg["beta_log_asym"].mean()) > 0.25
    assert float(beta_seg["beta_norm_diff"].mean()) > 0.10


def test_extract_marker_intervals_and_grouped_psd_separates_alpha_burst_from_baseline() -> None:
    syn = loader.make_synthetic_capture(duration_sec=20.0)
    intervals = loader.extract_marker_intervals(syn, point_window_sec=4.0)
    assert list(intervals["label"]) == ["alpha_burst", "beta_resume"]
    assert list(intervals["kind"]) == ["range", "point"]

    labels = loader.list_marker_group_labels(syn)
    assert "alpha_burst" in labels
    assert loader.BASELINE_LABEL in labels

    freqs_a, psd_a, n_a = loader.compute_marker_grouped_psd(
        syn, "AF7", "alpha_burst", window_sec=2.0, apply_bandpass=True
    )
    freqs_b, psd_b, n_b = loader.compute_marker_grouped_psd(
        syn, "AF7", loader.BASELINE_LABEL, window_sec=2.0, apply_bandpass=True
    )
    assert n_a == 1
    # Baseline splits around 6-12s range and 12-13.5s gap -> 2 gap-free segments (0-6s, 13.5-20s)
    assert n_b == 2
    np.testing.assert_allclose(freqs_a, freqs_b)

    # At 10 Hz, alpha_burst PSD must vastly exceed unmarked baseline PSD.
    idx_10 = int(np.argmin(np.abs(freqs_a - 10.0)))
    assert float(psd_a[idx_10]) > float(psd_b[idx_10]) * 10.0


def test_load_capture_handles_ble_bursty_elapsed_seconds_using_timestamp_us(tmp_path: Path) -> None:
    """Verify BLE-style packet bursts in elapsed_seconds do not corrupt sample rate or gaps."""
    capture_id = "syn-ble-burst-001"
    db_path = tmp_path / "data" / "museboard.sqlite"
    db_path.parent.mkdir(parents=True, exist_ok=True)
    meta = {
        "id": capture_id,
        "status": "stopped",
        "started_at": "2026-12-18T00:00:00Z",
        "elapsed_seconds": 6.0,
        "sample_count": 1536,
        "transport": "openmuse",
        "mode": "continuous",
    }
    conn = sqlite3.connect(db_path)
    with conn:
        conn.execute("CREATE TABLE captures (id TEXT PRIMARY KEY, metadata TEXT NOT NULL)")
        conn.execute(
            "CREATE TABLE markers "
            "(id TEXT PRIMARY KEY, capture_id TEXT NOT NULL, metadata TEXT NOT NULL)"
        )
        conn.execute("INSERT INTO captures VALUES (?, ?)", (capture_id, json.dumps(meta)))
    conn.close()

    # Simulate 12-sample BLE packets (~46.9 ms inter-packet, 0.5 ms intra-packet) + one 0.6 s stall
    fs = 256.0
    n_samples = 1536  # 6 seconds at 256 Hz
    samples_path = tmp_path / "recordings" / capture_id / "samples.ndjson"
    samples_path.parent.mkdir(parents=True, exist_ok=True)
    with samples_path.open("w", encoding="utf-8") as fh:
        for i in range(n_samples):
            pkt = i // 12
            in_pkt = i % 12
            elapsed = pkt * (12.0 / fs) + in_pkt * 0.0005
            if i >= 768:
                elapsed += 0.60  # inject one true 0.6 s stall
            ts_us = int(round(i * (1_000_000.0 / fs)))
            t_true = i / fs
            val = 20.0 * np.sin(2.0 * np.pi * 10.0 * t_true)
            row = {
                "elapsed_seconds": elapsed,
                "event": {
                    "type": "eeg",
                    "sequence": i,
                    "timestamp_us": ts_us,
                    "channels": ["TP9", "AF7", "AF8", "TP10"],
                    "values": [0.0, float(val), float(val * 0.5), 0.0],
                },
            }
            fh.write(json.dumps(row) + "\n")

    loaded = loader.load_capture(tmp_path, capture_id)
    # Sample rate must stay ~256 Hz (not ~2000 Hz from intra-packet elapsed_seconds).
    assert 255.0 <= loaded.sample_rate_hz <= 257.0
    # Only the single 0.6 s stall should be detected as a gap, not every 46.9 ms BLE packet.
    assert len(loaded.gaps) == 1
    assert 0.55 <= float(loaded.gaps.iloc[0]["duration_sec"]) <= 0.70

    # Window features & L/R asymmetry should produce valid rows and skip the stall.
    feats = loader.compute_window_features(loaded, "AF7", window_sec=2.0, hop_sec=0.25)
    assert not feats.empty
    assert float(feats["alpha_rel"].mean()) > 0.90
