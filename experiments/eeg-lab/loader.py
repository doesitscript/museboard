"""Read-only loader and deterministic EEG feature helpers for MuseBoard captures.

Capability: isolated EEG exploration lab (experiments/eeg-lab/).
Reads MuseBoard's SQLite metadata (data/museboard.sqlite) in strict read-only URI
mode and streaming NDJSON sample files (recordings/<capture_id>/samples.ndjson)
without mutating canonical recordings or requiring the FastAPI server to run.
"""

from __future__ import annotations

import json
import os
import sqlite3
from contextlib import closing
from dataclasses import dataclass
from pathlib import Path

import mne
import numpy as np
import pandas as pd
from scipy.signal import butter, filtfilt, welch

EEG_BANDS_HZ: dict[str, tuple[float, float]] = {
    "delta": (1.0, 4.0),
    "theta": (4.0, 8.0),
    "alpha": (8.0, 12.0),
    "beta": (13.0, 30.0),
    "gamma": (30.0, 45.0),
}

DEFAULT_SAMPLE_RATE_HZ = 256.0
DEFAULT_CHANNELS = ("TP9", "AF7", "AF8", "TP10")


@dataclass(frozen=True)
class CaptureSummary:
    """Lightweight metadata row from MuseBoard's captures table."""

    id: str
    status: str
    started_at: str
    elapsed_seconds: float
    sample_count: int
    transport: str | None
    mode: str
    has_samples_file: bool


@dataclass(frozen=True)
class LoadedCapture:
    """In-memory representation of a capture (real or synthetic), never written back."""

    capture_id: str
    label: str
    sample_rate_hz: float
    channels: tuple[str, ...]
    samples: pd.DataFrame
    markers: pd.DataFrame
    gaps: pd.DataFrame
    is_synthetic: bool = False


def resolve_data_root(explicit_root: str | Path | None = None) -> Path | None:
    """Locate a MuseBoard root containing data/museboard.sqlite (read-only).

    Checks in order:
    1. Explicit argument
    2. MUSEBOARD_DATA_ROOT environment variable
    3. Current worktree root (two levels above experiments/eeg-lab/)
    4. Sibling ../museboard checkout (common multi-worktree layout)
    """
    candidates: list[Path] = []
    if explicit_root:
        candidates.append(Path(explicit_root).expanduser())
    env_root = os.environ.get("MUSEBOARD_DATA_ROOT")
    if env_root:
        candidates.append(Path(env_root).expanduser())

    repo_root = Path(__file__).resolve().parents[2]
    candidates.append(repo_root)
    candidates.append(repo_root.parent / "museboard")

    for root in candidates:
        db_path = root / "data" / "museboard.sqlite"
        if db_path.is_file():
            return root
    return None


def _connect_readonly(db_path: Path) -> sqlite3.Connection:
    """Open SQLite in strict read-only URI mode so live worktrees are never locked."""
    uri = f"file:{db_path.resolve()}?mode=ro"
    return sqlite3.connect(uri, uri=True)


def list_captures(data_root: Path) -> list[CaptureSummary]:
    """Return available captures from data/museboard.sqlite in newest-first order."""
    db_path = data_root / "data" / "museboard.sqlite"
    if not db_path.is_file():
        return []

    recordings_dir = data_root / "recordings"
    summaries: list[CaptureSummary] = []
    with closing(_connect_readonly(db_path)) as conn:
        rows = conn.execute("SELECT metadata FROM captures ORDER BY rowid DESC").fetchall()

    for (raw_meta,) in rows:
        meta = json.loads(raw_meta)
        cid = str(meta["id"])
        samples_file = recordings_dir / cid / "samples.ndjson"
        summaries.append(
            CaptureSummary(
                id=cid,
                status=str(meta.get("status", "unknown")),
                started_at=str(meta.get("started_at", "")),
                elapsed_seconds=float(meta.get("elapsed_seconds", 0.0)),
                sample_count=int(meta.get("sample_count", 0)),
                transport=meta.get("transport"),
                mode=str(meta.get("mode", "continuous")),
                has_samples_file=samples_file.is_file(),
            )
        )
    return summaries


def detect_gaps(
    elapsed_seconds: np.ndarray,
    *,
    nominal_rate_hz: float = DEFAULT_SAMPLE_RATE_HZ,
    gap_factor: float = 4.0,
) -> pd.DataFrame:
    """Identify explicit time gaps where consecutive sample spacing exceeds threshold."""
    columns = ["start_sec", "end_sec", "duration_sec", "after_index"]
    if len(elapsed_seconds) < 2:
        return pd.DataFrame(columns=columns)

    dt = np.diff(elapsed_seconds)
    threshold = gap_factor / nominal_rate_hz
    gap_indices = np.where(dt > threshold)[0]
    if len(gap_indices) == 0:
        return pd.DataFrame(columns=columns)

    records = [
        {
            "start_sec": float(elapsed_seconds[idx]),
            "end_sec": float(elapsed_seconds[idx + 1]),
            "duration_sec": float(dt[idx]),
            "after_index": int(idx),
        }
        for idx in gap_indices
    ]
    return pd.DataFrame(records, columns=columns)


def estimate_sample_rate(elapsed_seconds: np.ndarray) -> float:
    """Estimate sample rate from median positive inter-sample spacing."""
    if len(elapsed_seconds) < 2:
        return DEFAULT_SAMPLE_RATE_HZ
    dt = np.diff(elapsed_seconds)
    positive = dt[dt > 0]
    if len(positive) == 0:
        return DEFAULT_SAMPLE_RATE_HZ
    median_dt = float(np.median(positive))
    if median_dt <= 0:
        return DEFAULT_SAMPLE_RATE_HZ
    return round(1.0 / median_dt, 2)


def load_capture(
    data_root: Path,
    capture_id: str,
    *,
    max_samples: int | None = None,
) -> LoadedCapture:
    """Load one capture's samples and markers read-only into DataFrames."""
    db_path = data_root / "data" / "museboard.sqlite"
    samples_path = data_root / "recordings" / capture_id / "samples.ndjson"
    if not samples_path.is_file():
        raise FileNotFoundError(f"Sample file not found: {samples_path}")

    markers_rows: list[dict[str, object]] = []
    if db_path.is_file():
        with closing(_connect_readonly(db_path)) as conn:
            rows = conn.execute(
                "SELECT metadata FROM markers WHERE capture_id = ? ORDER BY rowid",
                (capture_id,),
            ).fetchall()
        for (raw_marker,) in rows:
            m = json.loads(raw_marker)
            markers_rows.append(
                {
                    "id": m.get("id", ""),
                    "kind": m.get("kind", "point"),
                    "label": m.get("label", ""),
                    "tags": ", ".join(m.get("tags", [])),
                    "at_seconds": float(m.get("at_seconds", 0.0)),
                    "range_id": m.get("range_id"),
                    "signal_context": m.get("signal_context", "unverified"),
                }
            )

    records: list[dict[str, float | int]] = []
    channels: tuple[str, ...] = ()
    with samples_path.open("r", encoding="utf-8") as fh:
        for line in fh:
            if not line.endswith("\n"):
                break
            row = json.loads(line)
            event = row["event"]
            if event.get("type") != "eeg":
                continue
            ch_names = tuple(event["channels"])
            if not channels:
                channels = ch_names
            record: dict[str, float | int] = {
                "elapsed_seconds": float(row["elapsed_seconds"]),
                "timestamp_us": int(event["timestamp_us"]),
                "sequence": int(event["sequence"]),
            }
            for ch, val in zip(ch_names, event["values"], strict=True):
                record[ch] = float(val)
            records.append(record)
            if max_samples is not None and len(records) >= max_samples:
                break

    samples_df = pd.DataFrame(records)
    if samples_df.empty:
        return LoadedCapture(
            capture_id=capture_id,
            label=f"Capture {capture_id[:8]} (empty)",
            sample_rate_hz=DEFAULT_SAMPLE_RATE_HZ,
            channels=channels or DEFAULT_CHANNELS,
            samples=samples_df,
            markers=pd.DataFrame(markers_rows),
            gaps=pd.DataFrame(columns=["start_sec", "end_sec", "duration_sec", "after_index"]),
        )

    elapsed_arr = samples_df["elapsed_seconds"].to_numpy(dtype=np.float64)
    rate_hz = estimate_sample_rate(elapsed_arr)
    gaps_df = detect_gaps(elapsed_arr, nominal_rate_hz=rate_hz)

    return LoadedCapture(
        capture_id=capture_id,
        label=f"Capture {capture_id[:8]} ({len(samples_df):,} samples, ~{rate_hz:.0f} Hz)",
        sample_rate_hz=rate_hz,
        channels=channels,
        samples=samples_df,
        markers=pd.DataFrame(markers_rows),
        gaps=gaps_df,
        is_synthetic=False,
    )


def make_synthetic_capture(
    *,
    duration_sec: float = 20.0,
    sample_rate_hz: float = DEFAULT_SAMPLE_RATE_HZ,
    seed: int = 42,
) -> LoadedCapture:
    """Create a deterministic synthetic 4-channel EEG capture with known ground truth.

    Timeline (20 s default):
    - 0–6 s: Low-amplitude baseline + 6 Hz theta
    - 6–12 s: Strong 10 Hz alpha burst on AF7/AF8 (marked range: "alpha_burst")
    - 12–13.5 s: Explicit missing-data gap (1.5 s dropped samples — never interpolated)
    - 13.5–20 s: 20 Hz beta activity + small 2 Hz delta drift
    """
    rng = np.random.default_rng(seed)
    n_total = int(duration_sec * sample_rate_hz)
    t_all = np.arange(n_total, dtype=np.float64) / sample_rate_hz

    # Drop samples between 12.0s and 13.5s to exercise honest gap handling.
    keep_mask = ~((t_all >= 12.0) & (t_all < 13.5))
    t = t_all[keep_mask]

    alpha_env = ((t >= 6.0) & (t < 12.0)).astype(np.float64)
    beta_env = (t >= 13.5).astype(np.float64)

    af7 = (
        6.0 * np.sin(2.0 * np.pi * 6.0 * t)
        + 28.0 * alpha_env * np.sin(2.0 * np.pi * 10.0 * t)
        + 14.0 * beta_env * np.sin(2.0 * np.pi * 20.0 * t)
        + rng.normal(0.0, 2.0, size=len(t))
    )
    af8 = (
        5.0 * np.sin(2.0 * np.pi * 6.0 * t + 0.3)
        + 24.0 * alpha_env * np.sin(2.0 * np.pi * 10.0 * t + 0.1)
        + 18.0 * beta_env * np.sin(2.0 * np.pi * 20.0 * t)
        + rng.normal(0.0, 2.0, size=len(t))
    )
    tp9 = 10.0 * np.sin(2.0 * np.pi * 2.0 * t) + rng.normal(0.0, 3.0, size=len(t))
    tp10 = 10.0 * np.sin(2.0 * np.pi * 2.0 * t + 0.5) + rng.normal(0.0, 3.0, size=len(t))

    samples_df = pd.DataFrame(
        {
            "elapsed_seconds": t,
            "timestamp_us": (t * 1_000_000).astype(np.int64),
            "sequence": np.arange(len(t), dtype=np.int64),
            "TP9": tp9,
            "AF7": af7,
            "AF8": af8,
            "TP10": tp10,
        }
    )

    markers_df = pd.DataFrame(
        [
            {
                "id": "syn-m1",
                "kind": "range_start",
                "label": "alpha_burst",
                "tags": "synthetic,eyes_closed_example",
                "at_seconds": 6.0,
                "range_id": "syn-r1",
                "signal_context": "nearby_saved_eeg",
            },
            {
                "id": "syn-m2",
                "kind": "range_end",
                "label": "alpha_burst",
                "tags": "synthetic,eyes_closed_example",
                "at_seconds": 12.0,
                "range_id": "syn-r1",
                "signal_context": "nearby_saved_eeg",
            },
            {
                "id": "syn-m3",
                "kind": "point",
                "label": "beta_resume",
                "tags": "synthetic",
                "at_seconds": 14.0,
                "range_id": None,
                "signal_context": "nearby_saved_eeg",
            },
        ]
    )

    gaps_df = detect_gaps(t, nominal_rate_hz=sample_rate_hz)
    return LoadedCapture(
        capture_id="synthetic-ground-truth",
        label="Synthetic Ground-Truth (6 Hz theta -> 10 Hz alpha -> 1.5 s gap -> 20 Hz beta)",
        sample_rate_hz=sample_rate_hz,
        channels=DEFAULT_CHANNELS,
        samples=samples_df,
        markers=markers_df,
        gaps=gaps_df,
        is_synthetic=True,
    )


def bandpass_signal(
    values_uv: np.ndarray,
    *,
    sample_rate_hz: float,
    low_hz: float = 1.0,
    high_hz: float = 45.0,
    order: int = 4,
) -> np.ndarray:
    """Zero-phase Butterworth bandpass filter in µV for exploratory inspection."""
    nyquist = 0.5 * sample_rate_hz
    if len(values_uv) < 16 or low_hz <= 0 or high_hz >= nyquist or low_hz >= high_hz:
        return values_uv.copy()
    b, a = butter(order, [low_hz / nyquist, high_hz / nyquist], btype="bandpass")
    return filtfilt(b, a, values_uv)


def compute_welch_psd(
    values_uv: np.ndarray,
    *,
    sample_rate_hz: float,
    window_sec: float = 2.0,
) -> tuple[np.ndarray, np.ndarray]:
    """Compute Welch PSD (µV²/Hz) using a Hann taper with explicit window length."""
    nperseg = max(16, min(len(values_uv), int(round(window_sec * sample_rate_hz))))
    freqs, psd = welch(
        values_uv,
        fs=sample_rate_hz,
        window="hann",
        nperseg=nperseg,
        detrend="constant",
    )
    return freqs, psd


def compute_window_features(
    capture: LoadedCapture,
    channel: str,
    *,
    window_sec: float = 2.0,
    hop_sec: float = 0.25,
    v_ref_uv: float = 50.0,
    deadband_uv: float = 0.5,
) -> pd.DataFrame:
    """Compute deterministic sliding-window EEG features & bounded [0, 1] drivers.

    Windows that span a detected gap are explicitly skipped rather than bridged.
    """
    columns = [
        "window_center_sec",
        "rms_uv",
        "rms_driver",
        "delta_uv2",
        "theta_uv2",
        "alpha_uv2",
        "beta_uv2",
        "gamma_uv2",
        "alpha_rel",
        "beta_rel",
    ]
    if capture.samples.empty or channel not in capture.samples.columns:
        return pd.DataFrame(columns=columns)

    t = capture.samples["elapsed_seconds"].to_numpy(dtype=np.float64)
    x = capture.samples[channel].to_numpy(dtype=np.float64)
    fs = capture.sample_rate_hz
    win_samples = max(16, int(round(window_sec * fs)))
    hop_samples = max(1, int(round(hop_sec * fs)))

    gap_intervals = [
        (float(row["start_sec"]), float(row["end_sec"])) for _, row in capture.gaps.iterrows()
    ]

    rows: list[dict[str, float]] = []
    for start in range(0, len(x) - win_samples + 1, hop_samples):
        end = start + win_samples
        t_start = float(t[start])
        t_end = float(t[end - 1])

        # Skip any window that crosses a real sample gap (honest no-fabrication rule).
        if any(g_start >= t_start and g_end <= t_end for g_start, g_end in gap_intervals):
            continue

        seg = x[start:end]
        centered = seg - float(np.mean(seg))
        rms_uv = float(np.sqrt(np.mean(centered**2)))
        effective_rms = max(0.0, rms_uv - deadband_uv)
        rms_driver = float(np.clip(effective_rms / max(v_ref_uv, 1e-6), 0.0, 1.0))

        freqs, psd = welch(
            centered,
            fs=fs,
            window="hann",
            nperseg=len(centered),
            detrend=False,
        )

        band_powers: dict[str, float] = {}
        for name, (f_lo, f_hi) in EEG_BANDS_HZ.items():
            mask = (freqs >= f_lo) & (freqs <= f_hi)
            power = float(np.trapezoid(psd[mask], freqs[mask])) if np.any(mask) else 0.0
            band_powers[name] = max(0.0, power)

        total_power = sum(band_powers.values())
        alpha_rel = band_powers["alpha"] / total_power if total_power > 1e-9 else 0.0
        beta_rel = band_powers["beta"] / total_power if total_power > 1e-9 else 0.0

        rows.append(
            {
                "window_center_sec": 0.5 * (t_start + t_end),
                "rms_uv": rms_uv,
                "rms_driver": rms_driver,
                "delta_uv2": band_powers["delta"],
                "theta_uv2": band_powers["theta"],
                "alpha_uv2": band_powers["alpha"],
                "beta_uv2": band_powers["beta"],
                "gamma_uv2": band_powers["gamma"],
                "alpha_rel": alpha_rel,
                "beta_rel": beta_rel,
            }
        )

    return pd.DataFrame(rows, columns=columns)


def to_mne_raw(capture: LoadedCapture) -> mne.io.RawArray:
    """Convert a LoadedCapture into an MNE RawArray (Volts) with marker Annotations.

    Note: MNE expects EEG channels in Volts (1 µV = 1e-6 V).
    """
    ch_names = list(capture.channels)
    data_uv = capture.samples[ch_names].to_numpy(dtype=np.float64).T
    data_volts = data_uv * 1e-6

    info = mne.create_info(ch_names=ch_names, sfreq=capture.sample_rate_hz, ch_types="eeg")
    raw = mne.io.RawArray(data_volts, info, verbose="ERROR")

    if not capture.markers.empty:
        onsets: list[float] = []
        durations: list[float] = []
        descriptions: list[str] = []

        ends = capture.markers[capture.markers["kind"] == "range_end"].set_index("range_id")

        for _, row in capture.markers.iterrows():
            kind = row["kind"]
            if kind == "point":
                onsets.append(float(row["at_seconds"]))
                durations.append(0.0)
                descriptions.append(str(row["label"]))
            elif kind == "range_start":
                rid = row["range_id"]
                start_t = float(row["at_seconds"])
                dur = 0.0
                if rid is not None and rid in ends.index:
                    end_val = ends.loc[rid, "at_seconds"]
                    end_t = float(end_val.iloc[0] if isinstance(end_val, pd.Series) else end_val)
                    dur = max(0.0, end_t - start_t)
                onsets.append(start_t)
                durations.append(dur)
                descriptions.append(str(row["label"]))

        if onsets:
            raw.set_annotations(
                mne.Annotations(onset=onsets, duration=durations, description=descriptions)
            )
    return raw
