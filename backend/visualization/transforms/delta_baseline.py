"""Production selected-range Welch-mean baseline loader and canonical cache (F27).

Capability: visualization workspace (Phase 5, C22-B / F27).
Computes deterministic Welch mean PSD across all overlapping windows within the
selected `[baseline_start_sec, baseline_end_sec]` capture range (or full capture
when bounds are omitted), cached by canonical `BaselineCacheKey`.
"""

from __future__ import annotations

from collections import OrderedDict
from collections.abc import Callable
from dataclasses import dataclass
from typing import TYPE_CHECKING

import numpy as np
from numpy.typing import NDArray

from backend.capture.manager import CaptureManager
from backend.capture.samples import SampleRow, read_samples
from backend.visualization.contracts import (
    ChannelProjectionSpec,
    WindowCoordinate,
    canonical_sha256,
)
from backend.visualization.transforms.welch_psd import (
    WelchParams,
    _compute_single_welch,
    _select_channel_indices,
)

if TYPE_CHECKING:
    from backend.visualization.transforms.delta import DualDeltaParams

FloatArray = NDArray[np.float64]
MAX_BASELINE_CACHE_ENTRIES = 64


@dataclass(frozen=True)
class CachedBaselineSpectrum:
    """Deterministic Welch mean PSD computed once for a saved baseline range."""

    cache_key: str
    frequencies_hz: FloatArray
    mean_density: FloatArray
    window: WindowCoordinate
    label: str


BaselineLoader = Callable[
    ["DualDeltaParams", ChannelProjectionSpec, float],
    CachedBaselineSpectrum | None,
]


def compute_baseline_cache_key(  # noqa: PLR0913 -- Canonical spec key fields.
    *,
    capture_id: str,
    range_start_sec: float | None,
    range_end_sec: float | None,
    marker_revision_snapshot: int,
    projection: ChannelProjectionSpec,
    welch_params: WelchParams,
    welch_transform_version: str = "1.0.0",
) -> str:
    """Canonical BaselineCacheKey per IMPLEMENTATION-PLAN.md §4.1."""
    return canonical_sha256(
        {
            "capture_id": capture_id,
            "range_start_sec": range_start_sec,
            "range_end_sec": range_end_sec,
            "marker_revision_snapshot": marker_revision_snapshot,
            "channels": "ALL"
            if projection.channels == "ALL"
            else list(projection.channels),
            "aggregation_kind": projection.aggregationKind,
            "welch_transform_version": welch_transform_version,
            "window_samples": welch_params.window_samples,
            "hop_samples": welch_params.hop_samples,
            "window_fn": "hann_periodic",
            "detrend": welch_params.detrend,
            "freq_range_hz": [welch_params.freq_min_hz, welch_params.freq_max_hz],
        }
    )


def _extract_range_rows(
    captures: CaptureManager,
    capture_id: str,
    start_sec: float | None,
    end_sec: float | None,
) -> list[SampleRow]:
    sample_file = captures.root / capture_id / "samples.ndjson"
    if not sample_file.exists():
        return []
    offset = 0
    if start_sec is not None and start_sec > 0.0:
        block = captures.store.block_before(capture_id, start_sec)
        if block is not None:
            offset = block
    rows: list[SampleRow] = []
    for _pos, row in read_samples(sample_file, offset=offset, allow_partial=True):
        t = float(row.elapsed_seconds)
        if start_sec is not None and t < start_sec:
            continue
        if end_sec is not None and t > end_sec:
            break
        rows.append(row)
    return rows


def _project_rows_scalar(
    rows: list[SampleRow],
    projection: ChannelProjectionSpec,
) -> tuple[str, FloatArray]:
    available = tuple(rows[0].event.channels)
    indices, names = _select_channel_indices(available, projection)
    label = names[0] if len(names) == 1 else f"mean({','.join(names)})"
    vals = np.empty(len(rows), dtype=np.float64)
    for i, row in enumerate(rows):
        ev_vals = row.event.values
        if len(indices) == 1:
            vals[i] = float(ev_vals[indices[0]])
        else:
            vals[i] = float(sum(ev_vals[idx] for idx in indices)) / float(len(indices))
    return label, vals


def compute_welch_mean_over_series(
    values: FloatArray,
    *,
    fs: float,
    welch_params: WelchParams,
) -> tuple[FloatArray, FloatArray] | None:
    """Compute mean Welch PSD across all overlapping windows in `values`."""
    n = int(values.size)
    win = welch_params.window_samples
    hop = welch_params.hop_samples
    if n < win:
        return None
    freqs_ref: FloatArray | None = None
    densities: list[FloatArray] = []
    for start in range(0, n - win + 1, hop):
        seg = values[start : start + win]
        res = _compute_single_welch(seg, fs=fs, params=welch_params)
        if res is None:
            continue
        freqs, density = res
        if freqs_ref is None:
            freqs_ref = freqs
        densities.append(density)
    if freqs_ref is None or not densities:
        return None
    mean_density = np.asarray(np.mean(densities, axis=0), dtype=np.float64)
    return freqs_ref, mean_density


def build_capture_baseline_loader(
    captures: CaptureManager,
    *,
    max_entries: int = MAX_BASELINE_CACHE_ENTRIES,
) -> BaselineLoader:
    """Create a bounded LRU selected-range Welch-mean baseline loader (F27)."""
    cache: OrderedDict[str, CachedBaselineSpectrum] = OrderedDict()

    def _load(
        params: DualDeltaParams,
        projection: ChannelProjectionSpec,
        fs: float,
    ) -> CachedBaselineSpectrum | None:
        capture_id = params.baseline_capture_id
        if not capture_id:
            return None
        welch_params = WelchParams(
            window_samples=params.window_samples,
            hop_samples=params.hop_samples,
            detrend=params.detrend,
            freq_min_hz=params.freq_min_hz,
            freq_max_hz=params.freq_max_hz,
        )
        key = compute_baseline_cache_key(
            capture_id=capture_id,
            range_start_sec=params.baseline_start_sec,
            range_end_sec=params.baseline_end_sec,
            marker_revision_snapshot=params.baseline_marker_revision,
            projection=projection,
            welch_params=welch_params,
        )
        cached = cache.get(key)
        if cached is not None:
            cache.move_to_end(key)
            return cached

        rows = _extract_range_rows(
            captures,
            capture_id,
            params.baseline_start_sec,
            params.baseline_end_sec,
        )
        if len(rows) < params.window_samples:
            return None
        label, values = _project_rows_scalar(rows, projection)
        mean_res = compute_welch_mean_over_series(
            values, fs=fs, welch_params=welch_params
        )
        if mean_res is None:
            return None
        freqs, mean_density = mean_res
        first, last = rows[0], rows[-1]
        window = WindowCoordinate(
            startSequence=first.event.sequence,
            endSequence=last.event.sequence,
            startSampleTimestampUs=first.event.timestamp_us,
            endSampleTimestampUs=last.event.timestamp_us,
            timestampSource=last.event.timestamp_source,
            centerElapsedSec=(
                float(first.elapsed_seconds) + float(last.elapsed_seconds)
            )
            / 2.0,
            elapsedOrigin="capture_start",
            windowSampleCount=len(rows),
            replay=None,
        )
        entry = CachedBaselineSpectrum(
            cache_key=key,
            frequencies_hz=freqs,
            mean_density=mean_density,
            window=window,
            label=label,
        )
        cache[key] = entry
        while len(cache) > max(1, max_entries):
            cache.popitem(last=False)
        return entry

    return _load
