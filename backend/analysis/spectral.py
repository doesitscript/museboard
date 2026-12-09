"""Streaming waveform envelopes and exploratory per-channel Welch summaries.

First-party integration of SciPy 1.18.1 `signal.welch`, using its documented
Hann window, constant detrend and density scaling. No upstream code is copied.
https://docs.scipy.org/doc/scipy-1.18.1/reference/generated/scipy.signal.welch.html
Related: review.py and docs/brain-model-research/FIRST-PASS-IMPLEMENTATION.md.
"""

from collections import deque
from collections.abc import Iterator
from itertools import islice
from typing import Literal

import numpy as np
from numpy.typing import NDArray
from scipy.signal import welch

from backend.analysis.models import (
    ALPHA_BAND_HZ,
    MAX_CHANNELS,
    NORMALIZATION_BAND_HZ,
    SAMPLE_RATE_HZ,
    SPECTRUM_BINS,
    STEP_SAMPLES,
    WAVEFORM_BINS,
    WINDOW_SAMPLES,
    ChannelReview,
    ChannelStatus,
    SignalPoint,
    SpectrumPoint,
)
from backend.capture.models import CaptureError
from backend.capture.samples import SampleRow

FloatArray = NDArray[np.float64]
WindowBreak = Literal[
    "channel layout change", "sample clock discontinuity", "host arrival gap"
]
ARRIVAL_GAP_SECONDS = 1.0
TICK_US = 1_000_000 / SAMPLE_RATE_HZ
FREQUENCIES = np.fft.rfftfreq(WINDOW_SAMPLES, 1 / SAMPLE_RATE_HZ)
ALPHA_MASK = (ALPHA_BAND_HZ[0] <= FREQUENCIES) & (ALPHA_BAND_HZ[1] >= FREQUENCIES)
NORMALIZATION_MASK = (NORMALIZATION_BAND_HZ[0] <= FREQUENCIES) & (
    NORMALIZATION_BAND_HZ[1] >= FREQUENCIES
)


def sample_breaks(previous: SampleRow, current: SampleRow) -> Iterator[WindowBreak]:
    """Yield the shared source-clock and arrival discontinuity contract."""
    before, after = previous.event, current.event
    if before.channels != after.channels:
        yield "channel layout change"
    delta = after.timestamp_us - before.timestamp_us
    # The reconstructed sample-relative clock rounds each nominal tick to
    # whole microseconds. SDK timestamps may jitter by up to a quarter tick.
    tolerance = 1 if after.timestamp_source == "sample-relative" else TICK_US / 4
    if (
        before.timestamp_source != after.timestamp_source
        or not TICK_US - tolerance <= delta <= TICK_US + tolerance
    ):
        yield "sample clock discontinuity"
    if current.elapsed_seconds - previous.elapsed_seconds > ARRIVAL_GAP_SECONDS:
        yield "host arrival gap"


def _band_power(density: FloatArray, mask: NDArray[np.bool_]) -> float:
    return float(np.trapezoid(density[mask], x=FREQUENCIES[mask]))


class _Channel:
    def __init__(self) -> None:
        self.bins: dict[int, tuple[SignalPoint, SignalPoint]] = {}
        self.mean_density = np.zeros(FREQUENCIES.shape, dtype=np.float64)
        self.alpha_windows: list[SignalPoint] = []
        self.flat_windows = 0
        self.has_nonflat_window = False

    def observe(self, index: int, seconds: float, value: float) -> None:
        extrema = self.bins.get(index)
        if extrema is None:
            point = SignalPoint(seconds=seconds, value=value)
            self.bins[index] = (point, point)
            return
        low, high = extrema
        if value < low.value:
            self.bins[index] = (SignalPoint(seconds=seconds, value=value), high)
        elif value > high.value:
            self.bins[index] = (low, SignalPoint(seconds=seconds, value=value))

    def add_window(self, values: FloatArray, seconds: float) -> None:
        if np.all(values == values[0]):
            self.flat_windows += 1
            return
        self.has_nonflat_window = True
        try:
            with np.errstate(over="raise", invalid="raise"):
                _, density = welch(
                    values,
                    fs=SAMPLE_RATE_HZ,
                    window="hann_periodic",
                    nperseg=WINDOW_SAMPLES,
                    detrend="constant",
                    scaling="density",
                )
                total = _band_power(density, NORMALIZATION_MASK)
                if total > 0:
                    alpha = min(1.0, _band_power(density, ALPHA_MASK) / total)
                    # Running mean avoids retaining spectra or building a PSD sum
                    # that grows with the number of windows.
                    self.mean_density += (density - self.mean_density) / (
                        len(self.alpha_windows) + 1
                    )
                    self.alpha_windows.append(SignalPoint(seconds=seconds, value=alpha))
        except FloatingPointError:
            raise CaptureError(
                "Recording values exceed the numeric range of analysis."
            ) from None

    def _waveform(self) -> Iterator[SignalPoint]:
        for low, high in self.bins.values():
            if low == high:
                yield low
            elif low.seconds <= high.seconds:
                yield low
                yield high
            else:
                yield high
                yield low

    def finish(self, name: str, window_count: int) -> ChannelReview:
        valid = len(self.alpha_windows)
        return ChannelReview(
            name=name,
            status=self._status(),
            valid_windows=valid,
            excluded_windows=window_count - valid,
            waveform=tuple(self._waveform()),
            alpha_windows=tuple(self.alpha_windows),
            alpha_relative=self._relative_alpha() if valid else None,
            peak_hz=self._peak() if valid else None,
            spectrum=tuple(self._spectrum()) if valid else (),
        )

    def _status(self) -> ChannelStatus:
        if self.alpha_windows:
            return "valid"
        if self.flat_windows and not self.has_nonflat_window:
            return "flat"
        return "insufficient_data"

    def _relative_alpha(self) -> float:
        total = _band_power(self.mean_density, NORMALIZATION_MASK)
        return min(1.0, _band_power(self.mean_density, ALPHA_MASK) / total)

    def _peak(self) -> float:
        bins = self.mean_density[NORMALIZATION_MASK]
        return float(FREQUENCIES[NORMALIZATION_MASK][np.argmax(bins)])

    def _spectrum(self) -> Iterator[SpectrumPoint]:
        for frequency, power in zip(
            FREQUENCIES[:SPECTRUM_BINS], self.mean_density[:SPECTRUM_BINS], strict=True
        ):
            yield SpectrumPoint(frequency_hz=float(frequency), power=float(power))


class WindowAnalysis:
    """Store one overlapping frame window, PSD means and bounded chart samples."""

    def __init__(self, start: float, end: float) -> None:
        self.start = start
        self.duration = end - start
        self.sample_count = 0
        self.window_count = 0
        self.channels: dict[str, _Channel] = {}
        self.frames: deque[SampleRow] = deque(maxlen=WINDOW_SAMPLES)
        self.breaks: deque[bool] = deque(maxlen=WINDOW_SAMPLES)
        self.observed_breaks: set[WindowBreak] = set()

    def add(self, row: SampleRow) -> None:
        reasons = tuple(sample_breaks(self.frames[-1], row)) if self.frames else ()
        self.observed_breaks.update(reasons)
        self.frames.append(row)
        self.breaks.append(bool(reasons))
        self.sample_count += 1
        self._observe(row)
        if (
            len(self.frames) == WINDOW_SAMPLES
            and (self.sample_count - WINDOW_SAMPLES) % STEP_SAMPLES == 0
        ):
            self.window_count += 1
            if not any(islice(self.breaks, 1, None)):
                self._analyze_window()

    def _observe(self, row: SampleRow) -> None:
        elapsed = row.elapsed_seconds
        fraction = (elapsed - self.start) / self.duration if self.duration else 0
        index = min(WAVEFORM_BINS - 1, int(fraction * WAVEFORM_BINS))
        for name, value in zip(row.event.channels, row.event.values, strict=True):
            if name not in self.channels:
                if len(self.channels) == MAX_CHANNELS:
                    raise CaptureError("Analysis supports at most four channels.")
                self.channels[name] = _Channel()
            self.channels[name].observe(index, elapsed, value)

    def _analyze_window(self) -> None:
        values = np.asarray([row.event.values for row in self.frames], dtype=np.float64)
        elapsed = self.frames[WINDOW_SAMPLES // 2].elapsed_seconds
        for index, name in enumerate(self.frames[0].event.channels):
            self.channels[name].add_window(values[:, index], elapsed)

    def finish(self) -> tuple[ChannelReview, ...]:
        return tuple(
            channel.finish(name, self.window_count)
            for name, channel in self.channels.items()
        )
