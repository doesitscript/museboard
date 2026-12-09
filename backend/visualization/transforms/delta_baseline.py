"""Production selected-range Welch-mean baseline loader and canonical cache (F27).

Capability: visualization workspace (Phase 5, C22-B / C23-A / F27).
Computes deterministic Welch mean PSD across all overlapping windows within the
selected `[baseline_start_sec, baseline_end_sec]` capture range (or full capture
when bounds are omitted) using bounded O(window_samples) working memory via a
running spectral sum/count accumulator, cached by canonical `BaselineCacheKey`.
"""

from __future__ import annotations

from collections import OrderedDict, deque
from collections.abc import Callable, Sequence
from dataclasses import dataclass
from typing import TYPE_CHECKING

import numpy as np
from numpy.typing import NDArray

from backend.capture.manager import CaptureManager
from backend.capture.samples import read_samples
from backend.visualization.contracts import (
    ChannelProjectionSpec,
    ElapsedOrigin,
    TimestampSource,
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


@dataclass(frozen=True)
class _SampleEdge:
    sequence: int
    timestamp_us: int
    elapsed_sec: float
    timestamp_source: TimestampSource
    elapsed_origin: ElapsedOrigin


class StreamingWelchMeanAccumulator:
    """O(window_samples) running Welch-mean PSD accumulator (C23-A / F27).

    Never retains full-range sample lists or per-window density arrays: memory
    is strictly bounded to one `window_samples` ring and one spectral sum vector
    regardless of how long the selected baseline range is.
    """

    def __init__(self, *, fs: float, welch_params: WelchParams) -> None:
        self._fs = fs
        self._welch_params = welch_params
        self._window: deque[float] = deque(maxlen=welch_params.window_samples)
        self._samples_since_hop = 0
        self._emitted_first = False
        self._freqs_ref: FloatArray | None = None
        self._sum_density: FloatArray | None = None
        self._valid_window_count = 0
        self._total_samples = 0
        self._first: _SampleEdge | None = None
        self._last: _SampleEdge | None = None

    @property
    def total_samples(self) -> int:
        return self._total_samples

    @property
    def valid_window_count(self) -> int:
        return self._valid_window_count

    @property
    def last_elapsed_sec(self) -> float | None:
        return self._last.elapsed_sec if self._last is not None else None

    def reset_window_on_gap(self) -> None:
        """Flush sliding window on discontinuity without losing prior windows."""
        self._window.clear()
        self._samples_since_hop = 0
        self._emitted_first = False

    def push(  # noqa: PLR0913 -- Explicit sample coordinates preserve exact provenance.
        self,
        value: float,
        *,
        sequence: int,
        timestamp_us: int,
        elapsed_sec: float,
        timestamp_source: TimestampSource = "sample-relative",
        elapsed_origin: ElapsedOrigin = "capture_start",
    ) -> None:
        # C24-A / F27 & C28-C / F33: Never bridge a Welch window across a real
        # sequence hole, sample-clock (timestamp_us) jump, or >1s host arrival gap.
        if self._last is not None:
            tick_us = 1_000_000.0 / self._fs
            tol_us = max(tick_us * 0.5, 2.0)
            du = timestamp_us - self._last.timestamp_us
            dt = elapsed_sec - self._last.elapsed_sec
            seq_gap = sequence != self._last.sequence + 1
            clock_gap = du < 0 or abs(du - tick_us) > tol_us
            host_gap = dt < 0.0 or dt > 1.0
            if seq_gap or clock_gap or host_gap:
                self.reset_window_on_gap()

        edge = _SampleEdge(
            sequence=sequence,
            timestamp_us=timestamp_us,
            elapsed_sec=elapsed_sec,
            timestamp_source=timestamp_source,
            elapsed_origin=elapsed_origin,
        )
        if self._first is None:
            self._first = edge
        self._last = edge
        self._total_samples += 1
        self._window.append(float(value))
        if len(self._window) < self._welch_params.window_samples:
            return
        if not self._emitted_first:
            self._emitted_first = True
            self._samples_since_hop = 0
            self._accumulate_current_window()
            return
        self._samples_since_hop += 1
        if self._samples_since_hop >= self._welch_params.hop_samples:
            self._samples_since_hop = 0
            self._accumulate_current_window()

    def _accumulate_current_window(self) -> None:
        arr = np.asarray(self._window, dtype=np.float64)
        res = _compute_single_welch(arr, fs=self._fs, params=self._welch_params)
        if res is None:
            return
        freqs, density = res
        if self._freqs_ref is None:
            self._freqs_ref = freqs
            self._sum_density = np.array(density, dtype=np.float64, copy=True)
        elif self._sum_density is not None:
            self._sum_density += density
        self._valid_window_count += 1

    def finalize_spectrum(self) -> tuple[FloatArray, FloatArray] | None:
        if (
            self._freqs_ref is None
            or self._sum_density is None
            or self._valid_window_count == 0
        ):
            return None
        mean_density = np.asarray(
            self._sum_density / float(self._valid_window_count), dtype=np.float64
        )
        return self._freqs_ref, mean_density

    def build_window_coordinate(self) -> WindowCoordinate | None:
        if self._first is None or self._last is None:
            return None
        return WindowCoordinate(
            startSequence=self._first.sequence,
            endSequence=self._last.sequence,
            startSampleTimestampUs=self._first.timestamp_us,
            endSampleTimestampUs=self._last.timestamp_us,
            timestampSource=self._last.timestamp_source,
            centerElapsedSec=(self._first.elapsed_sec + self._last.elapsed_sec) / 2.0,
            elapsedOrigin=self._last.elapsed_origin,
            windowSampleCount=self._total_samples,
            replay=None,
        )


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


def compute_welch_mean_over_series(
    values: FloatArray,
    *,
    fs: float,
    welch_params: WelchParams,
) -> tuple[FloatArray, FloatArray] | None:
    """Compute mean Welch PSD across all overlapping windows with O(window) memory."""
    n = int(values.size)
    win = welch_params.window_samples
    if n < win:
        return None
    acc = StreamingWelchMeanAccumulator(fs=fs, welch_params=welch_params)
    for idx in range(n):
        acc.push(
            float(values[idx]),
            sequence=idx,
            timestamp_us=round(idx * 1_000_000.0 / fs),
            elapsed_sec=idx / fs,
        )
    return acc.finalize_spectrum()


def _row_scalar_value(values: Sequence[float], indices: list[int]) -> float:
    if len(indices) == 1:
        return float(values[indices[0]])
    return float(sum(values[idx] for idx in indices)) / float(len(indices))


def _stream_capture_range_baseline(  # noqa: PLR0913 -- Explicit range/projection inputs.
    captures: CaptureManager,
    *,
    capture_id: str,
    start_sec: float | None,
    end_sec: float | None,
    projection: ChannelProjectionSpec,
    fs: float,
    welch_params: WelchParams,
) -> tuple[str, FloatArray, FloatArray, WindowCoordinate] | None:
    sample_file = captures.root / capture_id / "samples.ndjson"
    if not sample_file.exists():
        return None
    block = (
        captures.store.block_before(capture_id, start_sec)
        if start_sec is not None and start_sec > 0.0
        else None
    )
    offset = block if block is not None else 0

    acc = StreamingWelchMeanAccumulator(fs=fs, welch_params=welch_params)
    indices: list[int] | None = None
    label = "signal"
    for _pos, row in read_samples(sample_file, offset=offset, allow_partial=True):
        t = float(row.elapsed_seconds)
        if start_sec is not None and t < start_sec:
            continue
        if end_sec is not None and t > end_sec:
            break
        if indices is None:
            indices, names = _select_channel_indices(
                tuple(row.event.channels), projection
            )
            label = names[0] if len(names) == 1 else f"mean({','.join(names)})"
        acc.push(
            _row_scalar_value(row.event.values, indices),
            sequence=row.event.sequence,
            timestamp_us=row.event.timestamp_us,
            elapsed_sec=t,
            timestamp_source=row.event.timestamp_source,
            elapsed_origin="capture_start",
        )

    mean_res = (
        acc.finalize_spectrum()
        if acc.total_samples >= welch_params.window_samples
        else None
    )
    win_coord = acc.build_window_coordinate()
    if mean_res is None or win_coord is None:
        return None
    freqs, mean_density = mean_res
    return label, freqs, mean_density, win_coord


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

        streamed = _stream_capture_range_baseline(
            captures,
            capture_id=capture_id,
            start_sec=params.baseline_start_sec,
            end_sec=params.baseline_end_sec,
            projection=projection,
            fs=fs,
            welch_params=welch_params,
        )
        if streamed is None:
            return None
        label, freqs, mean_density, window = streamed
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
