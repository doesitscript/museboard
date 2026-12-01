"""Inspectable off-loop AF7+AF8 blink-pulse candidate detector & offset helper.

Capability: visualization workspace (Phase 5). Implements a transparent
peak-based candidate detector (inspired by MNE's bad-data/EOG peak-detection
starting point) over frontal AF7+AF8 channels.

Design rules:
- Detected peaks ALWAYS remain unconfirmed candidates (`confirmed=False`) until
  the user explicitly confirms or enters a manual anchor marker.
- Confirmed blink anchors provide relative event alignment
  (`linked_playback_offset`), NEVER a `shared_clock`.
- Zero-sample captures raise `EmptyCaptureSyncError` (mapped to HTTP 409).
"""

from __future__ import annotations

from collections.abc import Iterable
from typing import Literal

import numpy as np
from pydantic import Field, FiniteFloat

from backend.capture.manager import CaptureManager
from backend.capture.samples import SampleRow, read_samples
from backend.visualization.contracts import StrictFrozenModel

DEFAULT_THRESHOLD_UV = 75.0
DEFAULT_MIN_DISTANCE_SEC = 0.25
DEFAULT_TRIPLE_WINDOW_SEC = 2.5
TRIPLE_BLINK_COUNT = 3


class EmptyCaptureSyncError(RuntimeError):
    """Raised when blink-sync detection is requested on an empty capture (HTTP 409)."""


class BlinkCandidate(StrictFrozenModel):
    """One unconfirmed blink candidate detected on frontal AF7/AF8 EEG."""

    at_seconds: FiniteFloat = Field(ge=0.0)
    peak_uv: FiniteFloat = Field(gt=0.0)
    sample_index: int = Field(ge=0)
    channels_used: tuple[str, ...] = Field(min_length=1)
    confirmed: Literal[False] = False


class TripleBlinkSequenceCandidate(StrictFrozenModel):
    """Optional 3-blink burst candidate (first-peak anchor + 3 peak timestamps)."""

    anchor_seconds: FiniteFloat = Field(ge=0.0)
    peak_seconds: tuple[FiniteFloat, FiniteFloat, FiniteFloat]
    mean_peak_uv: FiniteFloat = Field(gt=0.0)
    confirmed: Literal[False] = False


class BlinkSyncCandidatesResponse(StrictFrozenModel):
    """Response payload for POST /api/visualization/captures/{id}/sync-candidates."""

    capture_id: str = Field(min_length=1)
    sample_count: int = Field(ge=1)
    threshold_uv: FiniteFloat = Field(gt=0.0)
    channels_used: tuple[str, ...] = Field(min_length=1)
    alignment_semantics: Literal["linked_playback_offset"] = "linked_playback_offset"
    candidates: tuple[BlinkCandidate, ...]
    triple_blink_candidates: tuple[TripleBlinkSequenceCandidate, ...]
    note: str = (
        "Candidates remain unconfirmed until explicitly confirmed by the user; "
        "confirmed anchors provide linked_playback_offset only, not shared_clock."
    )


def compute_sync_offset_us(anchor_a_sec: float, anchor_b_sec: float) -> int:
    """Compute integer microsecond offset delta_sync = round((t_B - t_A) * 1e6).

    Matches `t_B_aligned = t_A + sync_offset_us / 1e6`.
    """
    return round((anchor_b_sec - anchor_a_sec) * 1_000_000.0)


def _frontal_from_sample_row(row: SampleRow) -> tuple[float, list[float], list[str]]:
    vals: list[float] = []
    chs: list[str] = []
    chan_map = dict(zip(row.event.channels, row.event.values, strict=False))
    for ch in ("AF7", "AF8"):
        v = chan_map.get(ch)
        if v is not None and np.isfinite(float(v)):
            vals.append(float(v))
            chs.append(ch)
    return float(row.elapsed_seconds), vals, chs


def _extract_frontal_series(
    rows: Iterable[dict[str, object] | tuple[int, SampleRow] | SampleRow],
) -> tuple[list[float], list[float], tuple[str, ...]]:
    """Extract elapsed seconds and frontal (AF7+AF8)/2 values from capture rows."""
    elapsed: list[float] = []
    frontal: list[float] = []
    used_channels: set[str] = set()
    for item in rows:
        row_obj = item[1] if isinstance(item, tuple) else item
        if isinstance(row_obj, SampleRow):
            t_sec, vals, chs = _frontal_from_sample_row(row_obj)
            if vals:
                elapsed.append(t_sec)
                frontal.append(sum(vals) / float(len(vals)))
                used_channels.update(chs)
            continue
        t_raw = row_obj.get("elapsed_seconds")
        samples_raw = row_obj.get("samples")
        if not isinstance(t_raw, int | float) or not isinstance(samples_raw, dict):
            continue
        vals = []
        for ch in ("AF7", "AF8"):
            v = samples_raw.get(ch)
            if isinstance(v, int | float) and np.isfinite(float(v)):
                vals.append(float(v))
                used_channels.add(ch)
        if not vals:
            continue
        elapsed.append(float(t_raw))
        frontal.append(sum(vals) / float(len(vals)))
    ordered = tuple(ch for ch in ("AF7", "AF8") if ch in used_channels)
    return elapsed, frontal, ordered


def _find_peaks(
    elapsed: list[float],
    frontal: list[float],
    *,
    threshold_uv: float,
    min_distance_sec: float,
    channels_used: tuple[str, ...],
) -> list[BlinkCandidate]:
    """Detect local maxima of |x - median(x)| exceeding threshold_uv."""
    arr = np.asarray(frontal, dtype=np.float64)
    baseline = float(np.median(arr))
    mag = np.abs(arr - baseline)
    n = len(mag)
    candidates: list[BlinkCandidate] = []
    last_time = -min_distance_sec - 1.0

    for idx in range(n):
        amp = float(mag[idx])
        if amp < threshold_uv:
            continue
        left_ok = idx == 0 or amp >= float(mag[idx - 1])
        right_ok = idx == n - 1 or amp > float(mag[idx + 1])
        if not (left_ok and right_ok):
            continue
        t_sec = elapsed[idx]
        if t_sec - last_time < min_distance_sec:
            # Replace prior candidate in the same refractory window if strictly taller.
            if candidates and amp > candidates[-1].peak_uv:
                candidates[-1] = BlinkCandidate(
                    at_seconds=t_sec,
                    peak_uv=amp,
                    sample_index=idx,
                    channels_used=channels_used,
                )
                last_time = t_sec
            continue
        candidates.append(
            BlinkCandidate(
                at_seconds=t_sec,
                peak_uv=amp,
                sample_index=idx,
                channels_used=channels_used,
            )
        )
        last_time = t_sec
    return candidates


def _group_triple_blinks(
    peaks: list[BlinkCandidate],
    *,
    max_span_sec: float = DEFAULT_TRIPLE_WINDOW_SEC,
) -> list[TripleBlinkSequenceCandidate]:
    """Group consecutive 3-peak clusters within max_span_sec as triple-blink cues."""
    triples: list[TripleBlinkSequenceCandidate] = []
    idx = 0
    while idx + TRIPLE_BLINK_COUNT <= len(peaks):
        p0, p1, p2 = peaks[idx], peaks[idx + 1], peaks[idx + 2]
        if (p2.at_seconds - p0.at_seconds) <= max_span_sec:
            triples.append(
                TripleBlinkSequenceCandidate(
                    anchor_seconds=p0.at_seconds,
                    peak_seconds=(p0.at_seconds, p1.at_seconds, p2.at_seconds),
                    mean_peak_uv=(p0.peak_uv + p1.peak_uv + p2.peak_uv) / 3.0,
                )
            )
            idx += TRIPLE_BLINK_COUNT
        else:
            idx += 1
    return triples


def detect_blink_candidates_from_rows(
    capture_id: str,
    rows: Iterable[dict[str, object] | tuple[int, SampleRow] | SampleRow],
    *,
    threshold_uv: float = DEFAULT_THRESHOLD_UV,
    min_distance_sec: float = DEFAULT_MIN_DISTANCE_SEC,
) -> BlinkSyncCandidatesResponse:
    """Run inspectable AF7+AF8 blink-peak detection on capture sample rows."""
    if threshold_uv <= 0.0 or not np.isfinite(threshold_uv):
        raise ValueError("threshold_uv must be a finite positive number.")
    if min_distance_sec <= 0.0 or not np.isfinite(min_distance_sec):
        raise ValueError("min_distance_sec must be a finite positive number.")

    elapsed, frontal, channels_used = _extract_frontal_series(rows)
    if not elapsed or not channels_used:
        raise EmptyCaptureSyncError(
            f"Capture {capture_id!r} has no frontal EEG samples for blink detection."
        )
    peaks = _find_peaks(
        elapsed,
        frontal,
        threshold_uv=threshold_uv,
        min_distance_sec=min_distance_sec,
        channels_used=channels_used,
    )
    triples = _group_triple_blinks(peaks)
    return BlinkSyncCandidatesResponse(
        capture_id=capture_id,
        sample_count=len(elapsed),
        threshold_uv=threshold_uv,
        channels_used=channels_used,
        candidates=tuple(peaks),
        triple_blink_candidates=tuple(triples),
    )


def detect_blink_candidates_for_capture(
    captures: CaptureManager,
    capture_id: str,
    *,
    threshold_uv: float = DEFAULT_THRESHOLD_UV,
    min_distance_sec: float = DEFAULT_MIN_DISTANCE_SEC,
) -> BlinkSyncCandidatesResponse:
    """Load capture samples read-only from CaptureManager and detect blinks."""
    capture = captures.store.get(capture_id)
    if capture is None:
        raise KeyError(f"Capture {capture_id!r} not found.")
    sample_file = captures.root / capture.id / "samples.ndjson"
    if capture.sample_count <= 0 or not sample_file.exists():
        raise EmptyCaptureSyncError(
            f"Capture {capture_id!r} has 0 samples; cannot detect blink candidates."
        )
    rows = read_samples(sample_file, offset=0, allow_partial=True)
    return detect_blink_candidates_from_rows(
        capture_id,
        rows,
        threshold_uv=threshold_uv,
        min_distance_sec=min_distance_sec,
    )
