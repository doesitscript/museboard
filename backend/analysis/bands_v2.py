"""Shared versioned 5-band spectral engine and causal session-score baseline.

Capability: DOE-89 open derived analytics (`DERIVED-ANALYTICS-CONTRACT.md` §1.2-1.3).
`spectral_bands_v2@1.0.0` (512/64 Welch Hann-periodic with exact 0.5 Hz band
boundaries and trapezoid integration) + `session_score_v1@1.0.0` (causal median/IQR
with std fallback and constant-baseline guard). Runs identically live and offline.
First-party integration of SciPy 1.18.1 `signal.welch` and NumPy 2.5.5 (no MNE).
Rollback seam: export `MUSEBOARD_ENABLE_EXTENDED_TELEMETRY=0`.
"""

from __future__ import annotations

import math
from collections import deque
from dataclasses import dataclass
from typing import Literal

import numpy as np
from numpy.typing import NDArray
from scipy.signal import welch

from backend.acquisition.protocol import (
    BAND_KEYS,
    PRIMARY_EEG_CHANNELS,
    BandKey,
    BandScoreStatus,
    ChannelBandsSnapshot,
)

SPECTRAL_ENGINE_VERSION = "spectral_bands_v2@1.0.0"
SCORE_ENGINE_VERSION = "session_score_v1@1.0.0"

SAMPLE_RATE_HZ = 256.0
WINDOW_SAMPLES_V2 = 512
STEP_SAMPLES_V2 = 64
MIN_POWER_FLOOR = 1e-12
BASELINE_MIN_WINDOWS = 20
BASELINE_WINDOW_CAP = 240
IQR_NORMAL_SCALE = 1.3489795
STD_MIN_SCALE = 1e-9
SCORE_LOGISTIC_SLOPE = 1.5
EXP_ARG_CLAMP = 34.0
SCORE_EPS = 1e-12

BAND_INTERVALS_HZ: dict[BandKey, tuple[float, float]] = {
    "delta": (0.5, 4.0),
    "theta": (4.0, 8.0),
    "alpha": (8.0, 13.0),
    "beta": (13.0, 30.0),
    "gamma": (30.0, 100.0),
}


def _freq_mask(lo: float, hi: float) -> NDArray[np.bool_]:
    return (lo <= FREQS_V2) & (hi >= FREQS_V2)


FREQS_V2: NDArray[np.float64] = np.fft.rfftfreq(WINDOW_SAMPLES_V2, 1.0 / SAMPLE_RATE_HZ)
BAND_MASKS_V2: dict[BandKey, NDArray[np.bool_]] = {
    band: _freq_mask(lo, hi) for band, (lo, hi) in BAND_INTERVALS_HZ.items()
}
TOTAL_MASK_V2: NDArray[np.bool_] = _freq_mask(0.5, 100.0)
MAINS_MASK_48_52: NDArray[np.bool_] = _freq_mask(48.0, 52.0)
MAINS_MASK_58_62: NDArray[np.bool_] = _freq_mask(58.0, 62.0)
BROADBAND_MASK_05_45: NDArray[np.bool_] = _freq_mask(0.5, 45.0)
EMG_MASK_NOTCHED: NDArray[np.bool_] = (
    _freq_mask(30.0, 100.0) & ~MAINS_MASK_48_52 & ~MAINS_MASK_58_62
)
REF_EMG_MASK_4_30: NDArray[np.bool_] = _freq_mask(4.0, 30.0)

BaselineMode = Literal["causal_rolling", "frozen_after_warmup"]
SpectralStatus = Literal["valid", "warming_up", "gapped", "flat", "zero_power", "stale"]


@dataclass(frozen=True)
class BandsV2Params:
    """Fixed numerical parameters for spectral_bands_v2@1.0.0."""

    fs: float = SAMPLE_RATE_HZ
    window_samples: int = WINDOW_SAMPLES_V2
    hop_samples: int = STEP_SAMPLES_V2
    min_power_floor: float = MIN_POWER_FLOOR
    baseline_min_windows: int = BASELINE_MIN_WINDOWS
    baseline_window_cap: int = BASELINE_WINDOW_CAP


@dataclass(frozen=True)
class ChannelPsdResult:
    """Raw PSD array plus computed 5-band metrics for one channel window."""

    status: Literal["valid", "flat", "zero_power"]
    density: NDArray[np.float64] | None
    absolute_uv2: dict[BandKey, float] | None
    absolute_log10: dict[BandKey, float] | None
    relative: dict[BandKey, float] | None


@dataclass(frozen=True)
class WindowEegInput:
    """Aligned single-frame EEG sample fed identically live and offline."""

    elapsed_sec: float
    sequence: int
    observed_monotonic_sec: float
    channels: tuple[str, ...]
    values: tuple[float, ...]
    continuity_epoch: int
    discontinuity: str = "none"


@dataclass(frozen=True)
class EvaluatedWindowBands:
    """Complete spectral + baseline outputs ready for artifact/contact evaluation."""

    window_index: int
    window_start_elapsed_sec: float
    window_end_elapsed_sec: float
    window_center_elapsed_sec: float
    window_start_sequence: int
    window_end_sequence: int
    window_sample_count: int
    spectral_status: SpectralStatus
    channel_arrays: dict[str, NDArray[np.float64]]
    channel_psds: dict[str, ChannelPsdResult]
    channels: dict[str, ChannelBandsSnapshot]
    mean_spectrum: ChannelBandsSnapshot
    baseline_windows_collected: int
    analytics_drop_in_window: bool
    discontinuity_summary: dict[str, int]


def trapz_band(density: NDArray[np.float64], mask: NDArray[np.bool_]) -> float:
    """Integrate PSD density over closed masked frequency bins."""
    return float(np.trapezoid(density[mask], x=FREQS_V2[mask]))


def compute_channel_psd(
    samples: NDArray[np.float64],
    params: BandsV2Params = BandsV2Params(),
) -> ChannelPsdResult:
    """Compute Welch PSD and 5 band powers for one 512-sample window."""
    if samples.shape != (params.window_samples,) or not np.isfinite(samples).all():
        return ChannelPsdResult("flat", None, None, None, None)
    if float(np.ptp(samples)) == 0.0:
        return ChannelPsdResult("flat", None, None, None, None)

    _, density = welch(
        samples,
        fs=params.fs,
        window="hann_periodic",
        nperseg=params.window_samples,
        noverlap=0,
        detrend="constant",
        scaling="density",
    )
    return _summarize_density(np.asarray(density, dtype=np.float64), params)


def _summarize_density(
    density: NDArray[np.float64], params: BandsV2Params
) -> ChannelPsdResult:
    abs_uv2: dict[BandKey, float] = {
        band: trapz_band(density, BAND_MASKS_V2[band]) for band in BAND_KEYS
    }
    total = sum(abs_uv2.values())
    if not math.isfinite(total) or total <= params.min_power_floor:
        return ChannelPsdResult("zero_power", density, None, None, None)
    abs_log10: dict[BandKey, float] = {
        band: math.log10(max(power, params.min_power_floor))
        for band, power in abs_uv2.items()
    }
    relative: dict[BandKey, float] = {
        band: power / total for band, power in abs_uv2.items()
    }
    return ChannelPsdResult("valid", density, abs_uv2, abs_log10, relative)


class CausalSessionScorer:
    """Bounded strictly causal baseline buffer per `(channel, band)`."""

    def __init__(
        self,
        baseline_mode: BaselineMode = "causal_rolling",
        params: BandsV2Params = BandsV2Params(),
    ) -> None:
        self.baseline_mode = baseline_mode
        self.params = params
        self._history: dict[tuple[str, BandKey], deque[float]] = {}
        self.valid_windows_collected = 0

    def score_channel(
        self, channel: str, psd: ChannelPsdResult, *, update_history: bool = True
    ) -> ChannelBandsSnapshot:
        """Score a channel PSD against prior history, then optionally append."""
        if psd.status != "valid" or psd.absolute_log10 is None:
            return ChannelBandsSnapshot(
                channel=channel,
                status=psd.status,
                absolute_uv2=psd.absolute_uv2,
                absolute_log10=None,
                relative=None,
                session_score={band: None for band in BAND_KEYS},
                score_status={band: "unavailable" for band in BAND_KEYS},
            )
        scores: dict[BandKey, float | None] = {}
        statuses: dict[BandKey, BandScoreStatus] = {}
        for band in BAND_KEYS:
            val_log = psd.absolute_log10[band]
            score, status = self._score_band((channel, band), val_log)
            scores[band] = score
            statuses[band] = status
            if update_history:
                self._append_history((channel, band), val_log)
        return ChannelBandsSnapshot(
            channel=channel,
            status="valid",
            absolute_uv2=psd.absolute_uv2,
            absolute_log10=psd.absolute_log10,
            relative=psd.relative,
            session_score=scores,
            score_status=statuses,
        )

    def _score_band(
        self, key: tuple[str, BandKey], val_log: float
    ) -> tuple[float | None, BandScoreStatus]:
        buf = self._history.get(key)
        if buf is None or len(buf) < self.params.baseline_min_windows:
            return None, "warming_up"
        arr = np.asarray(buf, dtype=np.float64)
        median = float(np.median(arr))
        q75, q25 = np.percentile(arr, [75.0, 25.0], method="linear")
        scale = float(q75 - q25) / IQR_NORMAL_SCALE
        if scale < STD_MIN_SCALE:
            scale = float(np.std(arr, ddof=0))
        if scale < STD_MIN_SCALE:
            return None, "constant_baseline"
        z = (val_log - median) / scale
        arg = max(-EXP_ARG_CLAMP, min(EXP_ARG_CLAMP, -z / SCORE_LOGISTIC_SLOPE))
        score = max(SCORE_EPS, min(1.0 - SCORE_EPS, 1.0 / (1.0 + math.exp(arg))))
        return score, "valid"

    def _append_history(self, key: tuple[str, BandKey], val_log: float) -> None:
        buf = self._history.get(key)
        if buf is None:
            buf = deque(maxlen=self.params.baseline_window_cap)
            self._history[key] = buf
        if (
            self.baseline_mode == "frozen_after_warmup"
            and len(buf) >= self.params.baseline_min_windows
        ):
            return
        buf.append(val_log)


class StreamingBandsEngine:
    """Stateful 512/64 Welch + causal score engine shared live & offline."""

    def __init__(
        self,
        *,
        baseline_mode: BaselineMode = "causal_rolling",
        params: BandsV2Params = BandsV2Params(),
    ) -> None:
        self.params = params
        self.baseline_mode: BaselineMode = baseline_mode
        self.scorer = CausalSessionScorer(baseline_mode, params)
        self.ring: deque[WindowEegInput] = deque(maxlen=params.window_samples)
        self._since_reset = 0
        self._next_emit_count = params.window_samples
        self.window_index = 0
        self._last_epoch: int | None = None
        self._last_channels: tuple[str, ...] | None = None
        self.discontinuity_counts: dict[str, int] = {}

    def push_gap(
        self,
        *,
        elapsed_sec: float,
        sequence: int,
        reason: str,
        analytics_drop: bool = False,
    ) -> EvaluatedWindowBands:
        """Flush EEG buffer without modifying baseline `H`, emitting one gap."""
        self.discontinuity_counts[reason] = self.discontinuity_counts.get(reason, 0) + 1
        self.ring.clear()
        self._since_reset = 0
        self._next_emit_count = self.params.window_samples
        w_idx = self.window_index
        self.window_index += 1
        gapped_ch = {
            ch: ChannelBandsSnapshot(
                channel=ch,
                status="gapped",
                session_score={b: None for b in BAND_KEYS},
                score_status={b: "unavailable" for b in BAND_KEYS},
            )
            for ch in PRIMARY_EEG_CHANNELS
        }
        gapped_mean = ChannelBandsSnapshot(
            channel="mean",
            status="gapped",
            session_score={b: None for b in BAND_KEYS},
            score_status={b: "unavailable" for b in BAND_KEYS},
        )
        return EvaluatedWindowBands(
            window_index=w_idx,
            window_start_elapsed_sec=elapsed_sec,
            window_end_elapsed_sec=elapsed_sec,
            window_center_elapsed_sec=elapsed_sec,
            window_start_sequence=sequence,
            window_end_sequence=sequence,
            window_sample_count=0,
            spectral_status="gapped",
            channel_arrays={},
            channel_psds={},
            channels=gapped_ch,
            mean_spectrum=gapped_mean,
            baseline_windows_collected=self.scorer.valid_windows_collected,
            analytics_drop_in_window=analytics_drop,
            discontinuity_summary=dict(self.discontinuity_counts),
        )

    def push_sample(self, frame: WindowEegInput) -> EvaluatedWindowBands | None:
        """Append one EEG frame; reset on breaks, emit on contiguous 512/64 cadence."""
        break_reason = self._check_break(frame)
        self._last_epoch = frame.continuity_epoch
        self._last_channels = frame.channels
        if break_reason is not None:
            gap_event = self.push_gap(
                elapsed_sec=frame.elapsed_sec,
                sequence=frame.sequence,
                reason=break_reason,
                analytics_drop=False,
            )
            self.ring.append(frame)
            self._since_reset = 1
            return gap_event

        self.ring.append(frame)
        self._since_reset += 1
        if self._since_reset < self._next_emit_count:
            return None
        self._next_emit_count += self.params.hop_samples
        return self._evaluate_current_ring()

    def _check_break(self, frame: WindowEegInput) -> str | None:
        if frame.discontinuity != "none":
            return frame.discontinuity
        if self._last_epoch is not None and frame.continuity_epoch != self._last_epoch:
            return "continuity_epoch_change"
        if self._last_channels is not None and frame.channels != self._last_channels:
            return "channel_layout_change"
        if self.ring and (frame.elapsed_sec - self.ring[-1].elapsed_sec) > 1.0:
            return "host_arrival_gap"
        return None

    def _evaluate_current_ring(self) -> EvaluatedWindowBands:
        frames = tuple(self.ring)
        ch_names = frames[0].channels
        matrix = np.asarray([item.values for item in frames], dtype=np.float64)
        channel_arrays: dict[str, NDArray[np.float64]] = {
            name: matrix[:, idx] for idx, name in enumerate(ch_names)
        }
        psds = {
            name: compute_channel_psd(arr, self.params)
            for name, arr in channel_arrays.items()
        }
        valid_densities = [
            p.density
            for p in psds.values()
            if p.status == "valid" and p.density is not None
        ]
        snapshots = {
            name: self.scorer.score_channel(name, psd) for name, psd in psds.items()
        }
        if valid_densities:
            mean_density = np.mean(np.stack(valid_densities, axis=0), axis=0)
            mean_psd = _summarize_density(mean_density, self.params)
            overall_status: SpectralStatus = (
                "valid"
                if self.scorer.valid_windows_collected
                >= self.params.baseline_min_windows
                else "warming_up"
            )
            mean_snap = self.scorer.score_channel("mean", mean_psd)
            self.scorer.valid_windows_collected += 1
        else:
            only_zero = any(p.status == "zero_power" for p in psds.values())
            mean_status: Literal["flat", "zero_power"] = (
                "zero_power" if only_zero else "flat"
            )
            mean_psd = ChannelPsdResult(mean_status, None, None, None, None)
            mean_snap = self.scorer.score_channel("mean", mean_psd)
            overall_status = mean_status

        mid = frames[self.params.window_samples // 2]
        w_idx = self.window_index
        self.window_index += 1
        return EvaluatedWindowBands(
            window_index=w_idx,
            window_start_elapsed_sec=frames[0].elapsed_sec,
            window_end_elapsed_sec=frames[-1].elapsed_sec,
            window_center_elapsed_sec=mid.elapsed_sec,
            window_start_sequence=frames[0].sequence,
            window_end_sequence=frames[-1].sequence,
            window_sample_count=len(frames),
            spectral_status=overall_status,
            channel_arrays=channel_arrays,
            channel_psds=psds,
            channels=snapshots,
            mean_spectrum=mean_snap,
            baseline_windows_collected=self.scorer.valid_windows_collected,
            analytics_drop_in_window=False,
            discontinuity_summary=dict(self.discontinuity_counts),
        )
