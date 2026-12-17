"""Synthetic-only unit tests for the isolated read-only EEG exploration lab."""

from __future__ import annotations

import json
import sqlite3
from pathlib import Path

import numpy as np

import loader


def _write_synthetic_museboard_store(root: Path) -> str:
    """Create a minimal synthetic MuseBoard SQLite DB + NDJSON capture under tmp_path."""
    capture_id = "syn-capture-0001"
    db_path = root / "data" / "museboard.sqlite"
    db_path.parent.mkdir(parents=True, exist_ok=True)

    capture_meta = {
        "schema_version": 1,
        "id": capture_id,
        "run_id": "run-001",
        "mode": "continuous",
        "sdk_version": "0.1.8",
        "transport": "openmuse",
        "transport_version": "0.1.8",
        "source_hash": "synthetic",
        "started_at": "2026-12-17T00:00:00Z",
        "ended_at": "2026-12-17T00:00:04Z",
        "status": "stopped",
        "elapsed_seconds": 4.0,
        "sample_count": 1024,
        "message": None,
    }
    marker_meta = {
        "id": "m-1",
        "capture_id": capture_id,
        "signal_context": "nearby_saved_eeg",
        "kind": "point",
        "label": "eyes_closed",
        "tags": ["synthetic"],
        "at_seconds": 2.0,
        "original_at_seconds": 2.0,
        "clicked_at": "2026-12-17T00:00:02Z",
        "received_at": "2026-12-17T00:00:02Z",
        "range_id": None,
        "revision": 0,
        "history": [],
    }

    conn = sqlite3.connect(db_path)
    with conn:
        conn.execute("CREATE TABLE captures (id TEXT PRIMARY KEY, metadata TEXT NOT NULL)")
        conn.execute(
            "CREATE TABLE markers "
            "(id TEXT PRIMARY KEY, capture_id TEXT NOT NULL, metadata TEXT NOT NULL)"
        )
        conn.execute("INSERT INTO captures VALUES (?, ?)", (capture_id, json.dumps(capture_meta)))
        conn.execute(
            "INSERT INTO markers VALUES (?, ?, ?)",
            ("m-1", capture_id, json.dumps(marker_meta)),
        )
    conn.close()

    samples_path = root / "recordings" / capture_id / "samples.ndjson"
    samples_path.parent.mkdir(parents=True, exist_ok=True)
    fs = 256.0
    t = np.arange(1024, dtype=np.float64) / fs
    af7 = 25.0 * np.sin(2.0 * np.pi * 10.0 * t)
    with samples_path.open("w", encoding="utf-8") as fh:
        for i, (ti, val) in enumerate(zip(t, af7, strict=True)):
            row = {
                "elapsed_seconds": float(ti),
                "event": {
                    "schema_version": 1,
                    "sdk_version": "0.1.8",
                    "sequence": i,
                    "transport": "openmuse",
                    "type": "eeg",
                    "timestamp_us": int(ti * 1_000_000),
                    "timestamp_source": "sdk-source",
                    "channels": ["TP9", "AF7", "AF8", "TP10"],
                    "values": [0.0, float(val), 0.0, 0.0],
                },
            }
            fh.write(json.dumps(row) + "\n")
    return capture_id


def test_list_and_load_capture_readonly(tmp_path: Path) -> None:
    capture_id = _write_synthetic_museboard_store(tmp_path)

    summaries = loader.list_captures(tmp_path)
    assert len(summaries) == 1
    assert summaries[0].id == capture_id
    assert summaries[0].has_samples_file is True

    loaded = loader.load_capture(tmp_path, capture_id)
    assert len(loaded.samples) == 1024
    assert loaded.channels == ("TP9", "AF7", "AF8", "TP10")
    assert 250.0 <= loaded.sample_rate_hz <= 262.0
    assert len(loaded.markers) == 1
    assert loaded.markers.iloc[0]["label"] == "eyes_closed"
    assert loaded.gaps.empty

    features = loader.compute_window_features(loaded, "AF7", window_sec=2.0, hop_sec=0.5)
    assert not features.empty
    # Pure 10 Hz sine wave should put >90% of power in the alpha band (8-12 Hz).
    assert float(features["alpha_rel"].mean()) > 0.90


def test_synthetic_capture_detects_gap_and_skips_spanning_windows() -> None:
    syn = loader.make_synthetic_capture(duration_sec=20.0)
    assert len(syn.gaps) == 1
    gap = syn.gaps.iloc[0]
    assert 1.4 <= gap["duration_sec"] <= 1.6

    features = loader.compute_window_features(syn, "AF7", window_sec=2.0, hop_sec=0.25)
    assert not features.empty
    # No window center should sit inside the 12.0–13.5 s gap.
    in_gap = features[
        (features["window_center_sec"] > 12.0) & (features["window_center_sec"] < 13.5)
    ]
    assert in_gap.empty

    # During the 6–12 s alpha burst, relative alpha should exceed baseline (0–5 s).
    baseline_alpha = float(features[features["window_center_sec"] < 5.0]["alpha_rel"].mean())
    burst_alpha = float(
        features[(features["window_center_sec"] > 7.5) & (features["window_center_sec"] < 10.5)][
            "alpha_rel"
        ].mean()
    )
    assert burst_alpha > baseline_alpha + 0.3


def test_to_mne_raw_converts_uv_to_volts_and_preserves_annotations() -> None:
    syn = loader.make_synthetic_capture(duration_sec=20.0)
    raw = loader.to_mne_raw(syn)
    assert raw.ch_names == ["TP9", "AF7", "AF8", "TP10"]
    assert raw.info["sfreq"] == 256.0
    # 1 µV -> 1e-6 V
    expected_v = syn.samples["AF7"].to_numpy() * 1e-6
    np.testing.assert_allclose(raw.get_data(picks=["AF7"])[0], expected_v, rtol=1e-6)
    # 1 paired range (alpha_burst) + 1 point marker (beta_resume) = 2 annotations
    assert len(raw.annotations) == 2
    assert list(raw.annotations.description) == ["alpha_burst", "beta_resume"]
    assert abs(float(raw.annotations.duration[0]) - 6.0) < 1e-6
