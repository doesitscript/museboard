"""Dual-Input Comparison & Residual Delta Transform (`dual_delta@1.0.0`, Phase 5).

Capability: visualization workspace (Phase 5, C2-A, C2-B, C2-C, F02, F08).
Strictly separates:
- `waveform_residual` (`TimeSeriesFrame`, `domain="waveform_residual"`):
  `r[k] = x_B[k + L] - x_A[k]` paired by coordinate within `maxSkewSamples = 64`.
  Blocked under `independent_streams`. Feeding into `welch_psd` yields `PSD(B - A)`.
- `signed_spectral_delta` (`SignedSpectralDeltaFrame`):
  `PSD_B(f) - PSD_A(f)` (signed, phase-invariant, distinct from `PSD(B - A)`),
  supporting `paired_window`, `fixed_range_mean` (cached by `BaselineCacheKey`),
  and `live_window_vs_replay_window` with distinct `inputWindowA` & `inputWindowB`.
- `relational_metrics` (`RelationalMetricsFrame`):
  Pearson `r`, magnitude-squared coherence `C(f)`, and Hilbert phase difference
  `Delta phi`. Coherence and phase are HARD-GATED to `shared_clock` only;
  separate recordings (even with confirmed blink-sync offset) emit `None` +
  `"blocked_independent_clocks"`. Zero `NaN`/`Infinity` ever emitted.
"""

from __future__ import annotations

import math
from collections import deque
from collections.abc import Mapping
from dataclasses import dataclass
from typing import Literal, Self

import numpy as np
from numpy.typing import NDArray
from pydantic import BaseModel, ConfigDict, Field, FiniteFloat, model_validator
from scipy.signal import coherence as scipy_coherence
from scipy.signal import hilbert as scipy_hilbert

from backend.visualization.contracts import (
    MAX_BATCH_SAMPLES,
    AlignmentMode,
    ChannelMeta,
    ChannelProjectionSpec,
    DerivationProvenance,
    NumericValidityStatus,
    RelationalMetricsFrame,
    ReplayPositionMeta,
    ResetReason,
    ResidualMeta,
    SignedSpectralDeltaFrame,
    SourceDiscontinuityReason,
    TimeSeriesFrame,
    TimestampSource,
    TypedSignalFrame,
    WindowCoordinate,
)
from backend.visualization.registry import (
    TransformInputSlotSpec,
    TransformOutputSchema,
    TransformProcessor,
)
from backend.visualization.transforms.delta_baseline import (
    BaselineLoader,
    CachedBaselineSpectrum,
    build_capture_baseline_loader,
    compute_baseline_cache_key,
    compute_welch_mean_over_series,
)
from backend.visualization.transforms.welch_psd import (
    BAND_EDGES_HZ,
    MAX_WINDOW_SAMPLES,
    MIN_ENTROPY_BINS,
    MIN_POWER_FLOOR,
    MIN_WINDOW_SAMPLES,
    WelchParams,
    _band_power,
    _compute_single_welch,
    _select_channel_indices,
    _spectrum_entry_from_density,
)

__all__ = [
    "BaselineLoader",
    "CachedBaselineSpectrum",
    "DualDeltaParams",
    "DualDeltaProcessor",
    "DualDeltaTransform",
    "build_capture_baseline_loader",
    "compute_baseline_cache_key",
    "compute_lag_and_residual",
    "determine_alignment_mode",
]

FloatArray = NDArray[np.float64]
STD_FLAT_FLOOR = 1e-12
DEFAULT_MAX_SKEW_SAMPLES = 64
MAX_STREAMING_BASELINE_SAMPLES = 15360


class DualDeltaParams(BaseModel):
    """Strict DSP & alignment params for `dual_delta@1.0.0` (hashed in SharingKey)."""

    model_config = ConfigDict(extra="forbid", frozen=True)
    sync_offset_us: int = 0
    baseline_policy: Literal[
        "fixed_range_mean", "live_window_vs_replay_window", "paired_window"
    ] = "paired_window"
    window_samples: int = Field(
        default=256, ge=MIN_WINDOW_SAMPLES, le=MAX_WINDOW_SAMPLES
    )
    hop_samples: int = Field(default=32, ge=1, le=MAX_WINDOW_SAMPLES)
    detrend: Literal["constant", "none"] = "constant"
    freq_min_hz: FiniteFloat = Field(default=0.5, ge=0.0, lt=100.0)
    freq_max_hz: FiniteFloat = Field(default=100.0, gt=0.5, le=128.0)
    correlation_window_samples: int = Field(
        default=256, ge=MIN_WINDOW_SAMPLES, le=MAX_WINDOW_SAMPLES
    )
    max_skew_samples: int = Field(default=DEFAULT_MAX_SKEW_SAMPLES, ge=1, le=512)
    baseline_capture_id: str | None = None
    baseline_start_sec: FiniteFloat | None = Field(default=None, ge=0.0)
    baseline_end_sec: FiniteFloat | None = Field(default=None, ge=0.0)
    baseline_marker_revision: int = Field(default=0, ge=0)

    @model_validator(mode="after")
    def validate_ranges(self) -> Self:
        if self.hop_samples > self.window_samples:
            raise ValueError("hop_samples cannot exceed window_samples.")
        if self.freq_max_hz <= self.freq_min_hz:
            raise ValueError("freq_max_hz must exceed freq_min_hz.")
        if (
            self.baseline_start_sec is not None
            and self.baseline_end_sec is not None
            and self.baseline_end_sec <= self.baseline_start_sec
        ):
            raise ValueError("baseline_end_sec must exceed baseline_start_sec.")
        return self


@dataclass(frozen=True)
class _ScalarSample:
    sequence: int
    timestamp_us: int
    timestamp_source: TimestampSource
    elapsed_sec: float
    elapsed_origin: Literal["capture_start", "live_session_start"]
    replay: ReplayPositionMeta | None
    value: float


def _bound_pending_map(
    pending: dict[int, _ScalarSample], max_size: int
) -> tuple[dict[int, _ScalarSample], bool]:
    """F26: Keep at most `max_size` latest coordinates in a pending map."""
    if len(pending) <= max_size:
        return pending, False
    keep = sorted(pending)[-max_size:]
    return {k: pending[k] for k in keep}, True


def compute_lag_and_residual(sync_offset_us: int, fs: float) -> tuple[int, float]:
    """Convert microsecond offset to integer sample lag & sub-sample residual."""
    lag = round(float(sync_offset_us) * fs / 1_000_000.0)
    residual_us = float(sync_offset_us) - (float(lag) * 1_000_000.0 / fs)
    return lag, residual_us


def determine_alignment_mode(
    frame_a: TimeSeriesFrame,
    frame_b: TimeSeriesFrame,
    *,
    sync_offset_us: int,
) -> AlignmentMode:
    """Server-authoritative alignment mode; PlaybackGroup NEVER yields shared_clock."""
    same_live = (
        frame_a.provenance.sourceRunId is not None
        and frame_a.provenance.sourceRunId == frame_b.provenance.sourceRunId
    )
    same_capture = (
        frame_a.provenance.captureId is not None
        and frame_a.provenance.captureId == frame_b.provenance.captureId
    )
    if (same_live or same_capture) and sync_offset_us == 0:
        return "shared_clock"

    same_group = (
        frame_a.replay is not None
        and frame_b.replay is not None
        and frame_a.replay.playbackGroupId is not None
        and frame_a.replay.playbackGroupId == frame_b.replay.playbackGroupId
    )
    if same_group or same_capture:
        return "linked_playback_offset"
    return "independent_streams"


def _project_scalar_samples(
    frame: TimeSeriesFrame,
    projection: ChannelProjectionSpec,
) -> tuple[str, list[_ScalarSample]]:
    """Project a TimeSeriesFrame to one scalar series according to projection."""
    available = tuple(ch.channelId for ch in frame.channels)
    indices, names = _select_channel_indices(available, projection)
    label = names[0] if len(names) == 1 else f"mean({','.join(names)})"
    out: list[_ScalarSample] = []
    for i, row in enumerate(frame.samples):
        val = (
            float(row[indices[0]])
            if len(indices) == 1
            else float(sum(row[idx] for idx in indices) / float(len(indices)))
        )
        out.append(
            _ScalarSample(
                sequence=frame.sampleSequences[i],
                timestamp_us=frame.sampleTimestampsUs[i],
                timestamp_source=frame.timestampSource,
                elapsed_sec=float(frame.elapsedSecs[i]),
                elapsed_origin=frame.elapsedOrigin,
                replay=frame.replay,
                value=val,
            )
        )
    return label, out


def _window_from_samples(samples: list[_ScalarSample]) -> WindowCoordinate:
    first, last = samples[0], samples[-1]
    return WindowCoordinate(
        startSequence=first.sequence,
        endSequence=last.sequence,
        startSampleTimestampUs=first.timestamp_us,
        endSampleTimestampUs=last.timestamp_us,
        timestampSource=last.timestamp_source,
        centerElapsedSec=(first.elapsed_sec + last.elapsed_sec) / 2.0,
        elapsedOrigin=last.elapsed_origin,
        windowSampleCount=len(samples),
        replay=last.replay,
    )


def _compute_spectral_delta_values(
    freqs: FloatArray,
    density_a: FloatArray,
    density_b: FloatArray,
) -> tuple[
    tuple[float, ...],
    dict[str, float | None],
    dict[str, float | None],
    dict[str, NumericValidityStatus],
    float | None,
    float | None,
]:
    """Compute signed PSD_B - PSD_A, 5-band deltas, log2 ratios, centroid & entropy."""
    delta_density = density_b - density_a
    band_delta: dict[str, float | None] = {}
    band_log2: dict[str, float | None] = {}
    band_log2_status: dict[str, NumericValidityStatus] = {}
    for band, (lo, hi) in BAND_EDGES_HZ.items():
        pa = _band_power(freqs, density_a, lo, hi)
        pb = _band_power(freqs, density_b, lo, hi)
        band_delta[band] = pb - pa
        if pa <= MIN_POWER_FLOOR or pb <= MIN_POWER_FLOOR:
            band_log2[band] = None
            band_log2_status[band] = "zero_denominator"
        else:
            band_log2[band] = math.log2(pb / pa)
            band_log2_status[band] = "valid"

    spec_a = _spectrum_entry_from_density(
        channel_id="A",
        aggregation_kind="single_channel",
        freqs=freqs,
        density=density_a,
    )
    spec_b = _spectrum_entry_from_density(
        channel_id="B",
        aggregation_kind="single_channel",
        freqs=freqs,
        density=density_b,
    )
    delta_centroid = (
        spec_b.centroidHz - spec_a.centroidHz
        if spec_a.centroidHz is not None and spec_b.centroidHz is not None
        else None
    )
    delta_entropy = (
        spec_b.spectralEntropy - spec_a.spectralEntropy
        if spec_a.spectralEntropy is not None and spec_b.spectralEntropy is not None
        else None
    )
    return (
        tuple(float(v) for v in delta_density),
        band_delta,
        band_log2,
        band_log2_status,
        delta_centroid,
        delta_entropy,
    )


def _compute_pearson(
    arr_a: FloatArray, arr_b: FloatArray
) -> tuple[float | None, NumericValidityStatus]:
    if not (np.all(np.isfinite(arr_a)) and np.all(np.isfinite(arr_b))):
        return None, "flat"
    std_a = float(np.std(arr_a))
    std_b = float(np.std(arr_b))
    if std_a <= STD_FLAT_FLOOR or std_b <= STD_FLAT_FLOOR:
        return None, "flat"
    da = arr_a - float(np.mean(arr_a))
    db = arr_b - float(np.mean(arr_b))
    denom = float(np.sqrt(np.sum(da * da) * np.sum(db * db)))
    if denom <= STD_FLAT_FLOOR:
        return None, "zero_denominator"
    r = float(np.sum(da * db) / denom)
    if not math.isfinite(r):
        return None, "zero_denominator"
    return max(-1.0, min(1.0, r)), "valid"


def _compute_coherence_and_phase(
    arr_a: FloatArray,
    arr_b: FloatArray,
    *,
    fs: float,
    params: DualDeltaParams,
) -> tuple[
    tuple[float, ...] | None,
    tuple[float, ...] | None,
    NumericValidityStatus,
    float | None,
    NumericValidityStatus,
]:
    """Compute magnitude-squared coherence & Hilbert phase diff (shared_clock ONLY)."""
    if float(np.std(arr_a)) <= STD_FLAT_FLOOR or float(np.std(arr_b)) <= STD_FLAT_FLOOR:
        return None, None, "flat", None, "flat"

    nperseg = min(params.window_samples, len(arr_a))
    nperseg_coh = max(MIN_ENTROPY_BINS, min(nperseg, len(arr_a) // 2))
    detrend_opt: str = (
        "constant" if params.detrend == "constant" else False  # type: ignore[assignment]
    )
    with np.errstate(divide="ignore", invalid="ignore", over="ignore"):
        freqs, coh = scipy_coherence(
            arr_a,
            arr_b,
            fs=fs,
            window="hann_periodic",
            nperseg=nperseg_coh,
            detrend=detrend_opt,
        )
    mask = (freqs >= params.freq_min_hz) & (freqs <= params.freq_max_hz)
    clipped_f = np.asarray(freqs[mask], dtype=np.float64)
    clipped_c = np.asarray(coh[mask], dtype=np.float64)
    if clipped_f.size == 0 or not np.all(np.isfinite(clipped_c)):
        coh_freqs, coh_vals, coh_status = None, None, "zero_denominator"
    else:
        clamped = np.clip(clipped_c, 0.0, 1.0)
        coh_freqs = tuple(float(v) for v in clipped_f)
        coh_vals = tuple(float(v) for v in clamped)
        coh_status = "valid"

    za = np.asarray(scipy_hilbert(arr_a - float(np.mean(arr_a))), dtype=np.complex128)
    zb = np.asarray(scipy_hilbert(arr_b - float(np.mean(arr_b))), dtype=np.complex128)
    cross = zb * np.conj(za)
    mean_cross = complex(np.mean(cross))
    if abs(mean_cross) <= STD_FLAT_FLOOR or not (
        math.isfinite(mean_cross.real) and math.isfinite(mean_cross.imag)
    ):
        phase_val, phase_status = None, "zero_denominator"
    else:
        phase_val = float(math.atan2(mean_cross.imag, mean_cross.real))
        phase_status = "valid"
    return coh_freqs, coh_vals, coh_status, phase_val, phase_status


class DualDeltaProcessor:
    """Stateful coordinate-paired dual-input comparison & delta processor."""

    def __init__(  # noqa: PLR0913 -- Explicit provenance & baseline loader wiring.
        self,
        *,
        params: DualDeltaParams,
        projection_a: ChannelProjectionSpec,
        projection_b: ChannelProjectionSpec,
        stream_output_key: str,
        input_output_keys: tuple[str, ...],
        params_hash: str,
        baseline_loader: BaselineLoader | None = None,
    ) -> None:
        self._params = params
        self._projection_a = projection_a
        self._projection_b = projection_b
        self._stream_output_key = stream_output_key
        self._input_output_keys = input_output_keys
        self._params_hash = params_hash
        self._baseline_loader = baseline_loader
        self._welch_params = WelchParams(
            window_samples=params.window_samples,
            hop_samples=params.hop_samples,
            detrend=params.detrend,
            freq_min_hz=params.freq_min_hz,
            freq_max_hz=params.freq_max_hz,
        )
        self._last_frame_a: TimeSeriesFrame | None = None
        self._last_frame_b: TimeSeriesFrame | None = None
        self._label_a = "slotA"
        self._label_b = "slotB"
        self._sample_rate_hz: float | None = None
        self._alignment_mode: AlignmentMode | None = None

        # Coordinate-indexed maps for strict paired alignment (arrival-order safe).
        self._pending_a: dict[int, _ScalarSample] = {}
        self._pending_b: dict[int, _ScalarSample] = {}
        self._paired_a: deque[_ScalarSample] = deque(
            maxlen=max(params.window_samples, params.correlation_window_samples)
        )
        self._paired_b: deque[_ScalarSample] = deque(
            maxlen=max(params.window_samples, params.correlation_window_samples)
        )
        # Independent sliding windows for Live-vs-Saved spectral delta.
        self._indep_a: deque[_ScalarSample] = deque(maxlen=params.window_samples)
        self._indep_b: deque[_ScalarSample] = deque(maxlen=params.window_samples)
        # F27: Bounded range accumulator when fixed_range_mean streams without a loader.
        self._range_accum_a: list[_ScalarSample] = []
        self._cached_baseline: CachedBaselineSpectrum | None = None
        self._ended_slots: set[str] = set()
        # F28: Committed coordinate frontier ensuring ordered, contiguous DSP windows.
        self._last_committed_seq_a: int | None = None
        self._samples_since_emit = 0
        self._emitted_first = False

    def reset(self, reason: ResetReason) -> None:
        del reason
        self._last_frame_a = None
        self._last_frame_b = None
        self._alignment_mode = None
        self._pending_a.clear()
        self._pending_b.clear()
        self._paired_a.clear()
        self._paired_b.clear()
        self._indep_a.clear()
        self._indep_b.clear()
        self._range_accum_a.clear()
        self._cached_baseline = None
        self._ended_slots.clear()
        self._last_committed_seq_a = None
        self._samples_since_emit = 0
        self._emitted_first = False

    def close(self) -> None:
        self.reset("source_switch")

    def mark_slot_ended(self, slot_id: str) -> dict[str, TypedSignalFrame]:
        """Record that a non-looping input slot has reached EOF (F29)."""
        self._ended_slots.add(slot_id)
        if (
            self._alignment_mode in {"shared_clock", "linked_playback_offset"}
            and self._last_frame_a is not None
            and self._last_frame_b is not None
            and self._sample_rate_hz is not None
        ):
            has_unmatched = (
                "slotA" in self._ended_slots and bool(self._pending_b)
            ) or ("slotB" in self._ended_slots and bool(self._pending_a))
            if has_unmatched:
                self._pending_a.clear()
                self._pending_b.clear()
                sa_tail = (
                    list(self._indep_a)[-1:]
                    if self._indep_a
                    else list(self._paired_a)[-1:]
                )
                sb_tail = (
                    list(self._indep_b)[-1:]
                    if self._indep_b
                    else list(self._paired_b)[-1:]
                )
                if sa_tail and sb_tail:
                    lag, residual_us = compute_lag_and_residual(
                        self._params.sync_offset_us, self._sample_rate_hz
                    )
                    return self._emit_status_frames(
                        status="insufficient_data",
                        mode=self._alignment_mode,
                        stream_epoch=self._last_frame_a.streamEpoch,
                        windows=(
                            _window_from_samples(sa_tail),
                            _window_from_samples(sb_tail),
                        ),
                        lag_info=(lag, residual_us),
                    )
        return {}

    def _provenance(self) -> DerivationProvenance:
        return DerivationProvenance(
            streamOutputKey=self._stream_output_key,
            producerId="dual_delta",
            producerVersion="1.0.0",
            sourceRunId=(
                self._last_frame_a.provenance.sourceRunId
                if self._last_frame_a is not None
                and self._last_frame_b is not None
                and self._last_frame_a.provenance.sourceRunId
                == self._last_frame_b.provenance.sourceRunId
                else None
            ),
            captureId=(
                self._last_frame_a.provenance.captureId
                if self._last_frame_a is not None
                and self._last_frame_b is not None
                and self._last_frame_a.provenance.captureId
                == self._last_frame_b.provenance.captureId
                else None
            ),
            inputOutputKeys=self._input_output_keys,
            paramsHash=self._params_hash,
        )

    def _append_range_baseline_sample(self, sample: _ScalarSample) -> None:
        """F27: Bounded range accumulation for streaming fixed_range_mean fallback."""
        if (
            self._params.baseline_policy != "fixed_range_mean"
            or self._cached_baseline is not None
            or self._baseline_loader is not None
        ):
            return
        start_s = self._params.baseline_start_sec
        end_s = self._params.baseline_end_sec
        if start_s is not None and sample.elapsed_sec < start_s:
            return
        if end_s is not None and sample.elapsed_sec > end_s:
            return
        if len(self._range_accum_a) < MAX_STREAMING_BASELINE_SAMPLES:
            self._range_accum_a.append(sample)

    def _ingest_slots(self, slot_inputs: Mapping[str, TypedSignalFrame]) -> None:
        fa = slot_inputs.get("slotA")
        fb = slot_inputs.get("slotB")
        max_skew = self._params.max_skew_samples
        is_indep = self._alignment_mode == "independent_streams"
        if isinstance(fa, TimeSeriesFrame):
            self._last_frame_a = fa
            self._label_a, samples_a = _project_scalar_samples(fa, self._projection_a)
            for s in samples_a:
                self._indep_a.append(s)
                self._append_range_baseline_sample(s)
                if not is_indep:
                    self._pending_a[s.sequence] = s
            if not is_indep:
                self._pending_a, _ = _bound_pending_map(self._pending_a, max_skew)
        if isinstance(fb, TimeSeriesFrame):
            self._last_frame_b = fb
            self._label_b, samples_b = _project_scalar_samples(fb, self._projection_b)
            for s in samples_b:
                self._indep_b.append(s)
                if not is_indep:
                    self._pending_b[s.sequence] = s
            if not is_indep:
                self._pending_b, _ = _bound_pending_map(self._pending_b, max_skew)

    def _validate_rates_and_mode(self) -> AlignmentMode | None:
        if self._last_frame_a is None or self._last_frame_b is None:
            return None
        fs_a = float(self._last_frame_a.sampleRateHz)
        fs_b = float(self._last_frame_b.sampleRateHz)
        if not math.isclose(fs_a, fs_b, rel_tol=1e-6, abs_tol=1e-6):
            raise ValueError(
                f"Mismatched sample rates: slotA={fs_a} Hz, slotB={fs_b} Hz."
            )
        self._sample_rate_hz = fs_a
        mode = determine_alignment_mode(
            self._last_frame_a,
            self._last_frame_b,
            sync_offset_us=self._params.sync_offset_us,
        )
        self._alignment_mode = mode
        if mode == "independent_streams":
            # F26: Never retain unused paired state in independent_streams mode.
            self._pending_a.clear()
            self._pending_b.clear()
            self._paired_a.clear()
            self._paired_b.clear()
            self._last_committed_seq_a = None
        return mode

    def _fallback_freqs(self) -> tuple[float, ...]:
        fs = self._sample_rate_hz or 256.0
        n_bins = self._params.window_samples // 2 + 1
        step = fs / float(self._params.window_samples)
        freqs = [
            i * step
            for i in range(n_bins)
            if self._params.freq_min_hz <= i * step <= self._params.freq_max_hz
        ]
        return tuple(freqs) if freqs else (float(self._params.freq_min_hz),)

    def _emit_status_frames(
        self,
        *,
        status: NumericValidityStatus,
        mode: AlignmentMode,
        stream_epoch: int,
        windows: tuple[WindowCoordinate, WindowCoordinate],
        lag_info: tuple[int | None, float | None] = (None, None),
    ) -> dict[str, TypedSignalFrame]:
        win_a, win_b = windows
        lag, residual_us = lag_info
        prov = self._provenance()
        coh_status: NumericValidityStatus = (
            "blocked_independent_clocks" if mode != "shared_clock" else status
        )
        return {
            "signed_spectral_delta": SignedSpectralDeltaFrame(
                streamEpoch=stream_epoch,
                inputWindowA=win_a,
                inputWindowB=win_b,
                baselinePolicy=self._params.baseline_policy,
                provenance=prov,
                labelA=self._label_a,
                labelB=self._label_b,
                alignmentMode=mode,
                syncOffsetUs=self._params.sync_offset_us,
                status=status,
                frequenciesHz=self._fallback_freqs(),
            ),
            "relational_metrics": RelationalMetricsFrame(
                streamEpoch=stream_epoch,
                inputWindowA=win_a,
                inputWindowB=win_b,
                provenance=prov,
                labelA=self._label_a,
                labelB=self._label_b,
                alignmentMode=mode,
                syncOffsetUs=self._params.sync_offset_us,
                appliedSampleLag=lag,
                subSampleResidualUs=residual_us,
                windowSamples=self._params.correlation_window_samples,
                pearsonR=None,
                pearsonStatus=status,
                coherenceFrequenciesHz=None,
                coherence=None,
                coherenceStatus=coh_status,
                phaseDiffRad=None,
                phaseStatus=coh_status,
            ),
        }

    def _finalize_streaming_fixed_baseline(
        self, fs: float
    ) -> tuple[FloatArray, FloatArray, WindowCoordinate] | Literal["wait", "flat"]:
        end_s = self._params.baseline_end_sec
        range_complete = (
            "slotA" in self._ended_slots
            or (
                end_s is not None
                and bool(self._indep_a)
                and self._indep_a[-1].elapsed_sec >= end_s - (1.0 / fs)
            )
            or (
                end_s is None
                and len(self._range_accum_a) >= self._params.window_samples
            )
        )
        if not range_complete or len(self._range_accum_a) < self._params.window_samples:
            return "wait"
        arr = np.asarray([s.value for s in self._range_accum_a], dtype=np.float64)
        mean_res = compute_welch_mean_over_series(
            arr, fs=fs, welch_params=self._welch_params
        )
        if mean_res is None:
            return "flat"
        freqs_a, density_a = mean_res
        win_a = _window_from_samples(self._range_accum_a)
        cap_id = (
            self._params.baseline_capture_id
            or (self._last_frame_a.provenance.captureId if self._last_frame_a else None)
            or "stream"
        )
        key = compute_baseline_cache_key(
            capture_id=cap_id,
            range_start_sec=self._params.baseline_start_sec,
            range_end_sec=self._params.baseline_end_sec,
            marker_revision_snapshot=self._params.baseline_marker_revision,
            projection=self._projection_a,
            welch_params=self._welch_params,
        )
        self._cached_baseline = CachedBaselineSpectrum(
            cache_key=key,
            frequencies_hz=freqs_a,
            mean_density=density_a,
            window=win_a,
            label=self._label_a,
        )
        self._range_accum_a.clear()
        return freqs_a, density_a, win_a

    def _resolve_independent_baseline(
        self, fs: float
    ) -> tuple[FloatArray, FloatArray, WindowCoordinate] | Literal["wait", "flat"]:
        if self._params.baseline_policy == "fixed_range_mean":
            if self._cached_baseline is None and self._baseline_loader is not None:
                self._cached_baseline = self._baseline_loader(
                    self._params, self._projection_a, fs
                )
            if self._cached_baseline is not None:
                return (
                    self._cached_baseline.frequencies_hz,
                    self._cached_baseline.mean_density,
                    self._cached_baseline.window,
                )
            return self._finalize_streaming_fixed_baseline(fs)
        if len(self._indep_a) < self._params.window_samples:
            return "wait"
        samples_a = list(self._indep_a)
        win_a = _window_from_samples(samples_a)
        arr_a = np.asarray([s.value for s in samples_a], dtype=np.float64)
        welch_a = _compute_single_welch(arr_a, fs=fs, params=self._welch_params)
        if welch_a is None:
            return "flat"
        freqs_a, density_a = welch_a
        return freqs_a, density_a, win_a

    def _process_independent(
        self,
        *,
        stream_epoch: int,
        fs: float,
    ) -> dict[str, TypedSignalFrame]:
        """Handle independent_streams (Live vs Saved): residual/coherence blocked."""
        if len(self._indep_b) < self._params.window_samples:
            return {}
        samples_b = list(self._indep_b)
        win_b = _window_from_samples(samples_b)
        baseline = self._resolve_independent_baseline(fs)
        if baseline == "wait":
            return {}
        if baseline == "flat":
            win_a = _window_from_samples(list(self._indep_a))
            return self._emit_status_frames(
                status="flat",
                mode="independent_streams",
                stream_epoch=stream_epoch,
                windows=(win_a, win_b),
            )
        freqs_a, density_a, win_a = baseline
        arr_b = np.asarray([s.value for s in samples_b], dtype=np.float64)
        welch_b = _compute_single_welch(arr_b, fs=fs, params=self._welch_params)
        prov = self._provenance()
        rel_frame = RelationalMetricsFrame(
            streamEpoch=stream_epoch,
            inputWindowA=win_a,
            inputWindowB=win_b,
            provenance=prov,
            labelA=self._label_a,
            labelB=self._label_b,
            alignmentMode="independent_streams",
            syncOffsetUs=self._params.sync_offset_us,
            appliedSampleLag=None,
            subSampleResidualUs=None,
            windowSamples=self._params.correlation_window_samples,
            pearsonR=None,
            pearsonStatus="blocked_independent_streams",
            coherenceFrequenciesHz=None,
            coherence=None,
            coherenceStatus="blocked_independent_clocks",
            phaseDiffRad=None,
            phaseStatus="blocked_independent_clocks",
        )
        if welch_b is None:
            delta_frame = SignedSpectralDeltaFrame(
                streamEpoch=stream_epoch,
                inputWindowA=win_a,
                inputWindowB=win_b,
                baselinePolicy=self._params.baseline_policy,
                provenance=prov,
                labelA=self._label_a,
                labelB=self._label_b,
                alignmentMode="independent_streams",
                syncOffsetUs=self._params.sync_offset_us,
                status="flat",
                frequenciesHz=tuple(float(v) for v in freqs_a),
            )
            return {
                "signed_spectral_delta": delta_frame,
                "relational_metrics": rel_frame,
            }
        freqs_b, density_b = welch_b
        if freqs_a.shape != freqs_b.shape or not np.allclose(freqs_a, freqs_b):
            raise ValueError("Frequency grids for slotA and slotB do not match.")
        (
            psd_delta,
            band_delta,
            band_log2,
            band_log2_status,
            delta_centroid,
            delta_entropy,
        ) = _compute_spectral_delta_values(freqs_a, density_a, density_b)
        delta_frame = SignedSpectralDeltaFrame(
            streamEpoch=stream_epoch,
            inputWindowA=win_a,
            inputWindowB=win_b,
            baselinePolicy=self._params.baseline_policy,
            provenance=prov,
            labelA=self._label_a,
            labelB=self._label_b,
            alignmentMode="independent_streams",
            syncOffsetUs=self._params.sync_offset_us,
            status="valid",
            frequenciesHz=tuple(float(v) for v in freqs_a),
            psdDeltaUv2PerHz=psd_delta,
            bandDeltaUv2=band_delta,
            bandLog2Ratio=band_log2,
            bandLog2Status=band_log2_status,
            deltaCentroidHz=delta_centroid,
            deltaEntropy=delta_entropy,
        )
        return {
            "signed_spectral_delta": delta_frame,
            "relational_metrics": rel_frame,
        }

    def _prune_skewed_pending(self, lag: int) -> bool:
        max_skew = self._params.max_skew_samples
        skew_exceeded = False
        if self._pending_a and self._pending_b:
            min_a, max_a = min(self._pending_a), max(self._pending_a)
            min_b, max_b = min(self._pending_b), max(self._pending_b)
            if (max_b - (min_a + lag)) > max_skew:
                skew_exceeded = True
                cutoff_a = max_b - lag - max_skew
                self._pending_a = {
                    k: v for k, v in self._pending_a.items() if k >= cutoff_a
                }
            if ((max_a + lag) - min_b) > max_skew:
                skew_exceeded = True
                cutoff_b = max_a + lag - max_skew
                self._pending_b = {
                    k: v for k, v in self._pending_b.items() if k >= cutoff_b
                }
            return skew_exceeded
        if len(self._pending_a) > max_skew:
            skew_exceeded = True
            keep = sorted(self._pending_a)[-max_skew:]
            self._pending_a = {k: self._pending_a[k] for k in keep}
        if len(self._pending_b) > max_skew:
            skew_exceeded = True
            keep = sorted(self._pending_b)[-max_skew:]
            self._pending_b = {k: self._pending_b[k] for k in keep}
        return skew_exceeded

    def _pair_by_coordinates(
        self, lag: int
    ) -> tuple[list[tuple[_ScalarSample, _ScalarSample]], NumericValidityStatus, bool]:
        """Match pending A and B samples strictly by seq_B == seq_A + lag (F28)."""
        # F28: Drop late/out-of-order samples behind the committed frontier.
        if self._last_committed_seq_a is not None:
            frontier = self._last_committed_seq_a
            self._pending_a = {k: v for k, v in self._pending_a.items() if k > frontier}
            self._pending_b = {
                k: v for k, v in self._pending_b.items() if k > frontier + lag
            }

        matched: list[tuple[_ScalarSample, _ScalarSample]] = []
        for seq_a in sorted(self._pending_a):
            seq_b = seq_a + lag
            if seq_b in self._pending_b:
                matched.append((self._pending_a.pop(seq_a), self._pending_b.pop(seq_b)))

        has_eof_overflow = (
            not matched
            and bool(self._ended_slots)
            and (
                ("slotA" in self._ended_slots and bool(self._pending_b))
                or ("slotB" in self._ended_slots and bool(self._pending_a))
            )
        )
        if has_eof_overflow:
            self._pending_a.clear()
            self._pending_b.clear()
            return [], "insufficient_data", False

        if self._prune_skewed_pending(lag) and not matched:
            return [], "gapped", True
        if not matched:
            return [], "valid", False

        # F28: Enforce cross-batch and intra-batch coordinate contiguity.
        had_gap = (
            self._last_committed_seq_a is not None
            and matched[0][0].sequence > self._last_committed_seq_a + 1
        )
        run_start = 0
        for idx in range(1, len(matched)):
            if matched[idx][0].sequence != matched[idx - 1][0].sequence + 1:
                had_gap = True
                run_start = idx
        contiguous = matched[run_start:]
        if had_gap:
            self._paired_a.clear()
            self._paired_b.clear()
            self._samples_since_emit = 0
            self._emitted_first = False
        self._last_committed_seq_a = contiguous[-1][0].sequence
        return contiguous, "valid", had_gap

    def _build_residual_frame(
        self,
        pairs: list[tuple[_ScalarSample, _ScalarSample]],
        *,
        mode: Literal["shared_clock", "linked_playback_offset"],
        lag_info: tuple[int, float],
        stream_epoch: int,
        discontinuity: SourceDiscontinuityReason = "none",
    ) -> TimeSeriesFrame:
        lag, residual_us = lag_info
        fs = self._sample_rate_hz or 256.0
        chunk = pairs[-MAX_BATCH_SAMPLES:]
        first_a = chunk[0][0]
        return TimeSeriesFrame(
            domain="waveform_residual",
            streamEpoch=stream_epoch,
            provenance=self._provenance(),
            sampleRateHz=fs,
            timestampSource=first_a.timestamp_source,
            elapsedOrigin=first_a.elapsed_origin,
            replay=chunk[-1][0].replay,
            discontinuityBeforeFirstSample=discontinuity,
            channels=(
                ChannelMeta(
                    channelId=f"{self._label_b}-{self._label_a}",
                    label=f"Residual ({self._label_b} - {self._label_a})",
                    units="uV",
                    aggregationKind="single_channel",
                ),
            ),
            sampleSequences=tuple(sa.sequence for sa, _ in chunk),
            sampleTimestampsUs=tuple(sa.timestamp_us for sa, _ in chunk),
            elapsedSecs=tuple(sa.elapsed_sec for sa, _ in chunk),
            samples=tuple((sb.value - sa.value,) for sa, sb in chunk),
            residualMeta=ResidualMeta(
                alignmentMode=mode,
                syncOffsetUs=self._params.sync_offset_us,
                appliedSampleLag=lag,
                subSampleResidualUs=residual_us,
            ),
        )

    def _build_paired_spectral_and_relational(
        self,
        *,
        mode: Literal["shared_clock", "linked_playback_offset"],
        lag: int,
        residual_us: float,
        stream_epoch: int,
        fs: float,
    ) -> dict[str, TypedSignalFrame]:
        outputs: dict[str, TypedSignalFrame] = {}
        prov = self._provenance()

        if len(self._paired_a) >= self._params.window_samples:
            win_samples_a = list(self._paired_a)[-self._params.window_samples :]
            win_samples_b = list(self._paired_b)[-self._params.window_samples :]
            win_a = _window_from_samples(win_samples_a)
            win_b = _window_from_samples(win_samples_b)
            arr_a = np.asarray([s.value for s in win_samples_a], dtype=np.float64)
            arr_b = np.asarray([s.value for s in win_samples_b], dtype=np.float64)
            policy = self._params.baseline_policy
            if policy == "fixed_range_mean":
                if self._cached_baseline is None and self._baseline_loader is not None:
                    self._cached_baseline = self._baseline_loader(
                        self._params, self._projection_a, fs
                    )
                if self._cached_baseline is not None:
                    wa: tuple[FloatArray, FloatArray] | None = (
                        self._cached_baseline.frequencies_hz,
                        self._cached_baseline.mean_density,
                    )
                    win_a = self._cached_baseline.window
                else:
                    wa = _compute_single_welch(arr_a, fs=fs, params=self._welch_params)
            else:
                wa = _compute_single_welch(arr_a, fs=fs, params=self._welch_params)
            wb = _compute_single_welch(arr_b, fs=fs, params=self._welch_params)
            if wa is None or wb is None:
                outputs["signed_spectral_delta"] = SignedSpectralDeltaFrame(
                    streamEpoch=stream_epoch,
                    inputWindowA=win_a,
                    inputWindowB=win_b,
                    baselinePolicy=policy,
                    provenance=prov,
                    labelA=self._label_a,
                    labelB=self._label_b,
                    alignmentMode=mode,
                    syncOffsetUs=self._params.sync_offset_us,
                    status="flat",
                    frequenciesHz=self._fallback_freqs(),
                )
            else:
                freqs, da = wa
                _, db = wb
                (
                    psd_delta,
                    band_delta,
                    band_log2,
                    band_log2_status,
                    delta_centroid,
                    delta_entropy,
                ) = _compute_spectral_delta_values(freqs, da, db)
                outputs["signed_spectral_delta"] = SignedSpectralDeltaFrame(
                    streamEpoch=stream_epoch,
                    inputWindowA=win_a,
                    inputWindowB=win_b,
                    baselinePolicy=policy,
                    provenance=prov,
                    labelA=self._label_a,
                    labelB=self._label_b,
                    alignmentMode=mode,
                    syncOffsetUs=self._params.sync_offset_us,
                    status="valid",
                    frequenciesHz=tuple(float(v) for v in freqs),
                    psdDeltaUv2PerHz=psd_delta,
                    bandDeltaUv2=band_delta,
                    bandLog2Ratio=band_log2,
                    bandLog2Status=band_log2_status,
                    deltaCentroidHz=delta_centroid,
                    deltaEntropy=delta_entropy,
                )

        if len(self._paired_a) >= self._params.correlation_window_samples:
            corr_a = list(self._paired_a)[-self._params.correlation_window_samples :]
            corr_b = list(self._paired_b)[-self._params.correlation_window_samples :]
            win_a = _window_from_samples(corr_a)
            win_b = _window_from_samples(corr_b)
            arr_a = np.asarray([s.value for s in corr_a], dtype=np.float64)
            arr_b = np.asarray([s.value for s in corr_b], dtype=np.float64)
            pearson_r, pearson_status = _compute_pearson(arr_a, arr_b)
            if mode == "shared_clock":
                (
                    coh_freqs,
                    coh_vals,
                    coh_status,
                    phase_val,
                    phase_status,
                ) = _compute_coherence_and_phase(
                    arr_a, arr_b, fs=fs, params=self._params
                )
            else:
                # HARD SHARED-CLOCK GATE: strictly null + blocked_independent_clocks.
                coh_freqs = None
                coh_vals = None
                coh_status = "blocked_independent_clocks"
                phase_val = None
                phase_status = "blocked_independent_clocks"
            outputs["relational_metrics"] = RelationalMetricsFrame(
                streamEpoch=stream_epoch,
                inputWindowA=win_a,
                inputWindowB=win_b,
                provenance=prov,
                labelA=self._label_a,
                labelB=self._label_b,
                alignmentMode=mode,
                syncOffsetUs=self._params.sync_offset_us,
                appliedSampleLag=lag,
                subSampleResidualUs=residual_us,
                windowSamples=self._params.correlation_window_samples,
                pearsonR=pearson_r,
                pearsonStatus=pearson_status,
                coherenceFrequenciesHz=coh_freqs,
                coherence=coh_vals,
                coherenceStatus=coh_status,
                phaseDiffRad=phase_val,
                phaseStatus=phase_status,
            )
        return outputs

    def _process_paired(
        self,
        *,
        mode: Literal["shared_clock", "linked_playback_offset"],
        stream_epoch: int,
        fs: float,
    ) -> dict[str, TypedSignalFrame]:
        lag, residual_us = compute_lag_and_residual(self._params.sync_offset_us, fs)
        pairs, pair_status, had_gap = self._pair_by_coordinates(lag)
        if pair_status in {"gapped", "insufficient_data"}:
            sa_tail = (
                list(self._indep_a)[-1:] if self._indep_a else list(self._paired_a)[-1:]
            )
            sb_tail = (
                list(self._indep_b)[-1:] if self._indep_b else list(self._paired_b)[-1:]
            )
            if not sa_tail or not sb_tail:
                return {}
            return self._emit_status_frames(
                status=pair_status,
                mode=mode,
                stream_epoch=stream_epoch,
                windows=(_window_from_samples(sa_tail), _window_from_samples(sb_tail)),
                lag_info=(lag, residual_us),
            )
        if not pairs:
            return {}
        for sa, sb in pairs:
            self._paired_a.append(sa)
            self._paired_b.append(sb)
        self._samples_since_emit += len(pairs)
        outputs: dict[str, TypedSignalFrame] = {
            "waveform_residual": self._build_residual_frame(
                pairs,
                mode=mode,
                lag_info=(lag, residual_us),
                stream_epoch=stream_epoch,
                discontinuity="sample_clock_discontinuity" if had_gap else "none",
            )
        }
        if had_gap and len(self._paired_a) < self._params.window_samples:
            outputs.update(
                self._emit_status_frames(
                    status="gapped",
                    mode=mode,
                    stream_epoch=stream_epoch,
                    windows=(
                        _window_from_samples(list(self._paired_a)),
                        _window_from_samples(list(self._paired_b)),
                    ),
                    lag_info=(lag, residual_us),
                )
            )
            return outputs
        should_emit_window = (not self._emitted_first) or (
            self._samples_since_emit >= self._params.hop_samples
        )
        if should_emit_window:
            window_outputs = self._build_paired_spectral_and_relational(
                mode=mode,
                lag=lag,
                residual_us=residual_us,
                stream_epoch=stream_epoch,
                fs=fs,
            )
            if window_outputs:
                self._emitted_first = True
                self._samples_since_emit = 0
                outputs.update(window_outputs)
        return outputs

    def process(
        self,
        slot_inputs: Mapping[str, TypedSignalFrame],
        *,
        stream_epoch: int,
    ) -> dict[str, TypedSignalFrame]:
        self._ingest_slots(slot_inputs)
        mode = self._validate_rates_and_mode()
        if mode is None or self._sample_rate_hz is None:
            return {}
        if mode == "independent_streams":
            return self._process_independent(
                stream_epoch=stream_epoch, fs=self._sample_rate_hz
            )
        return self._process_paired(
            mode=mode, stream_epoch=stream_epoch, fs=self._sample_rate_hz
        )


class DualDeltaTransform:
    """Registered TransformDefinition for `dual_delta@1.0.0` (Phase 5)."""

    def __init__(self, baseline_loader: BaselineLoader | None = None) -> None:
        self._baseline_loader = baseline_loader

    @property
    def transform_id(self) -> str:
        return "dual_delta"

    @property
    def version(self) -> str:
        return "1.0.0"

    @property
    def display_name(self) -> str:
        return "Dual-Input Comparison & Residual Delta"

    @property
    def input_slots(self) -> Mapping[str, TransformInputSlotSpec]:
        return {
            "slotA": TransformInputSlotSpec(
                slot_id="slotA",
                accepted_kinds=("time_series",),
                accepted_units=("uV",),
                required=True,
            ),
            "slotB": TransformInputSlotSpec(
                slot_id="slotB",
                accepted_kinds=("time_series",),
                accepted_units=("uV",),
                required=True,
            ),
        }

    @property
    def output_schemas(self) -> Mapping[str, TransformOutputSchema]:
        return {
            "waveform_residual": TransformOutputSchema(
                output_id="waveform_residual",
                payload_kind="time_series",
                units="uV",
            ),
            "signed_spectral_delta": TransformOutputSchema(
                output_id="signed_spectral_delta",
                payload_kind="signed_spectral_delta",
                units="signed_uV^2/Hz",
            ),
            "relational_metrics": TransformOutputSchema(
                output_id="relational_metrics",
                payload_kind="relational_metrics",
                units="au",
            ),
        }

    @property
    def params_model(self) -> type[BaseModel]:
        return DualDeltaParams

    def create_processor(
        self,
        params: BaseModel,
        input_projections: Mapping[str, ChannelProjectionSpec],
        *,
        stream_output_key: str,
        input_output_keys: tuple[str, ...],
        params_hash: str,
    ) -> TransformProcessor:
        if not isinstance(params, DualDeltaParams):
            raise TypeError("DualDeltaTransform requires DualDeltaParams.")
        proj_a = input_projections.get("slotA")
        proj_b = input_projections.get("slotB")
        if proj_a is None or proj_b is None:
            raise ValueError("dual_delta requires 'slotA' and 'slotB' projections.")
        return DualDeltaProcessor(
            params=params,
            projection_a=proj_a,
            projection_b=proj_b,
            stream_output_key=stream_output_key,
            input_output_keys=input_output_keys,
            params_hash=params_hash,
            baseline_loader=self._baseline_loader,
        )
