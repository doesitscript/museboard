"""Sliding per-channel Hann Welch PSD & canonical 5-band spectral metrics.

Capability: visualization workspace (Phase 1, F02, F08, C2-B, C3-A).
First-party integration of SciPy 1.18.1 `scipy.signal.welch` (Hann periodic window,
constant/none detrend, density scaling). Mirrors `backend/analysis/spectral.py`
band integration via `np.trapezoid` while explicitly separating:
- `pre_fft_waveform_mean` (`waveform_mix_mean`): PSD(mean(channels))
- `post_fft_power_mean` (`spectral_power_mean`): mean(PSD(channels))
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
from scipy.signal import welch

from backend.analysis.models import CANONICAL_EEG_BANDS_HZ
from backend.visualization.contracts import (
    CanonicalBands,
    ChannelAggregationKind,
    ChannelProjectionSpec,
    ChannelSpectrum,
    DerivationProvenance,
    PsdSpectrumFrame,
    ReplayPositionMeta,
    ResetReason,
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

FloatArray = NDArray[np.float64]

MIN_WINDOW_SAMPLES = 64
MAX_WINDOW_SAMPLES = 2048
MIN_POWER_FLOOR = 1e-12
MIN_ENTROPY_BINS = 2

# Shared canonical 5-band EEG edges (1–45 Hz) reconciled with backend/analysis/models.py
# and experiments/eeg-lab/loader.py (DOE-116).
BAND_EDGES_HZ: dict[str, tuple[float, float]] = CANONICAL_EEG_BANDS_HZ


class WelchParams(BaseModel):
    """Strict DSP parameters hashed into SharingKey (zero presentation keys)."""

    model_config = ConfigDict(extra="forbid", frozen=True)
    # Empirically validated Slice 1 baseline (DOE-108/DOE-113): 2.0 s
    # (512 @ 256 Hz -> 0.5 Hz bins) with 0.25 s hop (64 samples) gives
    # >92% theta / >95% alpha separation.
    window_samples: int = Field(
        default=512, ge=MIN_WINDOW_SAMPLES, le=MAX_WINDOW_SAMPLES
    )
    hop_samples: int = Field(default=64, ge=1, le=MAX_WINDOW_SAMPLES)
    detrend: Literal["constant", "none"] = "constant"
    freq_min_hz: FiniteFloat = Field(default=0.5, ge=0.0, lt=100.0)
    freq_max_hz: FiniteFloat = Field(default=100.0, gt=0.5, le=128.0)

    @model_validator(mode="after")
    def validate_ranges(self) -> Self:
        if self.hop_samples > self.window_samples:
            raise ValueError("hop_samples cannot exceed window_samples.")
        if self.freq_max_hz <= self.freq_min_hz:
            raise ValueError("freq_max_hz must exceed freq_min_hz.")
        return self


@dataclass(frozen=True)
class _BufferedSample:
    sequence: int
    timestamp_us: int
    timestamp_source: TimestampSource
    elapsed_sec: float
    elapsed_origin: Literal["capture_start", "live_session_start"]
    replay: ReplayPositionMeta | None
    values: tuple[float, ...]


def _band_power(
    freqs: FloatArray, density: FloatArray, low: float, high: float
) -> float:
    mask = (freqs >= low) & (freqs <= high)
    if int(np.count_nonzero(mask)) < MIN_ENTROPY_BINS:
        return 0.0
    power = float(np.trapezoid(density[mask], x=freqs[mask]))
    return max(0.0, power) if math.isfinite(power) else 0.0


def _compute_single_welch(
    signal: FloatArray,
    *,
    fs: float,
    params: WelchParams,
) -> tuple[FloatArray, FloatArray] | None:
    """Run SciPy Hann Welch PSD; return None if signal is flat or non-finite."""
    if not np.all(np.isfinite(signal)):
        return None
    if np.all(signal == signal[0]):
        return None
    with np.errstate(over="raise", invalid="raise"):
        try:
            # SciPy 1.18.1 runtime accepts detrend=False while its stub narrows to str.
            detrend_opt: str = (
                "constant" if params.detrend == "constant" else False  # type: ignore[assignment]
            )
            freqs, density = welch(
                signal,
                fs=fs,
                window="hann_periodic",
                nperseg=params.window_samples,
                detrend=detrend_opt,
                scaling="density",
            )
        except FloatingPointError:
            return None
    mask = (freqs >= params.freq_min_hz) & (freqs <= params.freq_max_hz)
    clipped_freqs = np.asarray(freqs[mask], dtype=np.float64)
    clipped_density = np.maximum(0.0, np.asarray(density[mask], dtype=np.float64))
    if clipped_freqs.size == 0 or not np.all(np.isfinite(clipped_density)):
        return None
    return clipped_freqs, clipped_density


def _spectrum_entry_from_density(
    *,
    channel_id: str,
    aggregation_kind: ChannelAggregationKind,
    freqs: FloatArray,
    density: FloatArray,
) -> ChannelSpectrum:
    """Compute canonical 5-band integrals, centroid, entropy, and dominant peak."""
    raw_bands = {
        name: _band_power(freqs, density, lo, hi)
        for name, (lo, hi) in BAND_EDGES_HZ.items()
    }
    bands_uv2 = CanonicalBands(
        delta=raw_bands["delta"],
        theta=raw_bands["theta"],
        alpha=raw_bands["alpha"],
        beta=raw_bands["beta"],
        gamma=raw_bands["gamma"],
    )
    total_band = sum(raw_bands.values())
    sum_density = float(np.sum(density))
    if total_band <= MIN_POWER_FLOOR or sum_density <= MIN_POWER_FLOOR:
        return ChannelSpectrum(
            channelId=channel_id,
            aggregationKind=aggregation_kind,
            status="flat",
        )
    bands_rel = CanonicalBands(
        delta=min(1.0, raw_bands["delta"] / total_band),
        theta=min(1.0, raw_bands["theta"] / total_band),
        alpha=min(1.0, raw_bands["alpha"] / total_band),
        beta=min(1.0, raw_bands["beta"] / total_band),
        gamma=min(1.0, raw_bands["gamma"] / total_band),
    )
    centroid_hz = float(np.sum(freqs * density) / sum_density)
    dominant_hz = float(freqs[int(np.argmax(density))])
    entropy: float | None = None
    if density.size >= MIN_ENTROPY_BINS:
        probs = density / sum_density
        positive = probs[probs > 0.0]
        raw_entropy = -float(np.sum(positive * np.log(positive)))
        entropy = max(0.0, min(1.0, raw_entropy / math.log(float(density.size))))
    return ChannelSpectrum(
        channelId=channel_id,
        aggregationKind=aggregation_kind,
        status="valid",
        psdUv2PerHz=tuple(float(v) for v in density),
        bandsUv2=bands_uv2,
        bandsRelative=bands_rel,
        centroidHz=centroid_hz,
        spectralEntropy=entropy,
        dominantHz=dominant_hz,
    )


def _select_channel_indices(
    available: tuple[str, ...],
    projection: ChannelProjectionSpec,
) -> tuple[list[int], list[str]]:
    if projection.channels == "ALL":
        return list(range(len(available))), list(available)
    index_by_name = {name: idx for idx, name in enumerate(available)}
    indices: list[int] = []
    names: list[str] = []
    for ch in projection.channels:
        if ch not in index_by_name:
            raise ValueError(f"Requested channel {ch!r} is absent from input stream.")
        indices.append(index_by_name[ch])
        names.append(ch)
    return indices, names


class WelchPsdProcessor:
    """Stateful sliding-window Welch PSD processor honoring ChannelProjectionSpec."""

    def __init__(  # noqa: PLR0913 -- Provenance fields are explicit constructor inputs.
        self,
        *,
        params: WelchParams,
        projection: ChannelProjectionSpec,
        stream_output_key: str,
        input_output_keys: tuple[str, ...],
        params_hash: str,
    ) -> None:
        self._params = params
        self._projection = projection
        self._stream_output_key = stream_output_key
        self._input_output_keys = input_output_keys
        self._params_hash = params_hash
        self._buffer: deque[_BufferedSample] = deque(maxlen=params.window_samples)
        self._available_channels: tuple[str, ...] = ()
        self._samples_since_emit = 0
        self._emitted_first = False
        self._sample_rate_hz = 256.0
        self._input_domain: Literal["raw_signal", "waveform_residual"] = "raw_signal"
        self.terminal_status_reason: str | None = None

    def reset(self, reason: ResetReason) -> None:
        del reason
        self._buffer.clear()
        self._samples_since_emit = 0
        self._emitted_first = False
        self.terminal_status_reason = None

    def close(self) -> None:
        self._buffer.clear()

    def mark_slot_ended(self, slot_id: str) -> dict[str, TypedSignalFrame]:
        """Propagate upstream signal EOF so downstream topics transition to ended."""
        if slot_id == "signal":
            self.terminal_status_reason = "capture_eof"
        return {}

    def process(
        self,
        slot_inputs: Mapping[str, TypedSignalFrame],
        *,
        stream_epoch: int,
    ) -> dict[str, TypedSignalFrame]:
        self.terminal_status_reason = None
        frame = slot_inputs.get("signal")
        if not isinstance(frame, TimeSeriesFrame):
            return {}
        if frame.discontinuityBeforeFirstSample != "none":
            self.reset("source_discontinuity")
        incoming_channels = tuple(ch.channelId for ch in frame.channels)
        if self._available_channels and incoming_channels != self._available_channels:
            self.reset("source_discontinuity")
        self._available_channels = incoming_channels
        self._sample_rate_hz = float(frame.sampleRateHz)
        self._input_domain = frame.domain

        should_emit = False
        for idx, values in enumerate(frame.samples):
            self._buffer.append(
                _BufferedSample(
                    sequence=frame.sampleSequences[idx],
                    timestamp_us=frame.sampleTimestampsUs[idx],
                    timestamp_source=frame.timestampSource,
                    elapsed_sec=float(frame.elapsedSecs[idx]),
                    elapsed_origin=frame.elapsedOrigin,
                    replay=frame.replay,
                    values=tuple(float(v) for v in values),
                )
            )
            self._samples_since_emit += 1
            ready = len(self._buffer) == self._params.window_samples
            due = (not self._emitted_first) or (
                self._samples_since_emit >= self._params.hop_samples
            )
            if ready and due:
                should_emit = True
                self._samples_since_emit = 0
                self._emitted_first = True

        if should_emit:
            return {"psd": self._compute_frame(stream_epoch)}
        if self._buffer and len(self._buffer) < self._params.window_samples:
            status = (
                "gapped"
                if frame.discontinuityBeforeFirstSample != "none"
                else "warming_up"
            )
            return {"psd": self._compute_status_frame(stream_epoch, status)}
        return {}

    def _compute_status_frame(
        self,
        stream_epoch: int,
        status: Literal["warming_up", "gapped"],
    ) -> PsdSpectrumFrame:
        _indices, names = _select_channel_indices(
            self._available_channels, self._projection
        )
        freqs_all = np.fft.rfftfreq(
            self._params.window_samples, 1.0 / self._sample_rate_hz
        )
        freq_mask = (freqs_all >= self._params.freq_min_hz) & (
            freqs_all <= self._params.freq_max_hz
        )
        default_freqs = np.asarray(freqs_all[freq_mask], dtype=np.float64)
        kind = self._projection.aggregationKind
        if kind == "pre_fft_waveform_mean":
            entries = (
                ChannelSpectrum(
                    channelId=f"waveform_mix_mean({','.join(names)})",
                    aggregationKind=kind,
                    status=status,
                ),
            )
        elif kind == "post_fft_power_mean":
            entries = (
                ChannelSpectrum(
                    channelId=f"spectral_power_mean({','.join(names)})",
                    aggregationKind=kind,
                    status=status,
                ),
            )
        else:
            entries = tuple(
                ChannelSpectrum(channelId=name, aggregationKind=kind, status=status)
                for name in names
            )
        first = self._buffer[0]
        last = self._buffer[-1]
        center = self._buffer[len(self._buffer) // 2]
        return PsdSpectrumFrame(
            inputDomain=self._input_domain,
            streamEpoch=stream_epoch,
            window=WindowCoordinate(
                startSequence=first.sequence,
                endSequence=last.sequence,
                startSampleTimestampUs=first.timestamp_us,
                endSampleTimestampUs=last.timestamp_us,
                timestampSource=last.timestamp_source,
                centerElapsedSec=center.elapsed_sec,
                elapsedOrigin=last.elapsed_origin,
                windowSampleCount=len(self._buffer),
                replay=last.replay,
            ),
            provenance=DerivationProvenance(
                streamOutputKey=self._stream_output_key,
                producerId="transform:welch_psd",
                producerVersion="1.0.0",
                inputOutputKeys=self._input_output_keys,
                paramsHash=self._params_hash,
            ),
            sampleRateHz=self._sample_rate_hz,
            windowSamples=self._params.window_samples,
            hopSamples=self._params.hop_samples,
            detrend=self._params.detrend,
            frequenciesHz=tuple(float(f) for f in default_freqs),
            channels=entries,
        )

    def _compute_frame(self, stream_epoch: int) -> PsdSpectrumFrame:
        indices, names = _select_channel_indices(
            self._available_channels, self._projection
        )
        matrix = np.asarray(
            [[sample.values[i] for i in indices] for sample in self._buffer],
            dtype=np.float64,
        )
        freqs_all = np.fft.rfftfreq(
            self._params.window_samples, 1.0 / self._sample_rate_hz
        )
        freq_mask = (freqs_all >= self._params.freq_min_hz) & (
            freqs_all <= self._params.freq_max_hz
        )
        default_freqs = np.asarray(freqs_all[freq_mask], dtype=np.float64)

        kind = self._projection.aggregationKind
        if kind == "pre_fft_waveform_mean":
            entries = (self._compute_pre_fft_mean(matrix, names, default_freqs),)
        elif kind == "post_fft_power_mean":
            entries = (self._compute_post_fft_mean(matrix, names, default_freqs),)
        else:
            entries = tuple(
                self._compute_channel_entry(
                    names[col], kind, matrix[:, col], default_freqs
                )
                for col in range(len(names))
            )

        first = self._buffer[0]
        last = self._buffer[-1]
        center = self._buffer[len(self._buffer) // 2]
        window = WindowCoordinate(
            startSequence=first.sequence,
            endSequence=last.sequence,
            startSampleTimestampUs=first.timestamp_us,
            endSampleTimestampUs=last.timestamp_us,
            timestampSource=last.timestamp_source,
            centerElapsedSec=center.elapsed_sec,
            elapsedOrigin=last.elapsed_origin,
            windowSampleCount=len(self._buffer),
            replay=last.replay,
        )
        provenance = DerivationProvenance(
            streamOutputKey=self._stream_output_key,
            producerId="transform:welch_psd",
            producerVersion="1.0.0",
            inputOutputKeys=self._input_output_keys,
            paramsHash=self._params_hash,
        )
        return PsdSpectrumFrame(
            inputDomain=self._input_domain,
            streamEpoch=stream_epoch,
            window=window,
            provenance=provenance,
            sampleRateHz=self._sample_rate_hz,
            windowSamples=self._params.window_samples,
            hopSamples=self._params.hop_samples,
            detrend=self._params.detrend,
            frequenciesHz=tuple(float(f) for f in default_freqs),
            channels=entries,
        )

    def _compute_channel_entry(
        self,
        channel_id: str,
        aggregation_kind: ChannelAggregationKind,
        series: FloatArray,
        default_freqs: FloatArray,
    ) -> ChannelSpectrum:
        del default_freqs
        result = _compute_single_welch(
            series, fs=self._sample_rate_hz, params=self._params
        )
        if result is None:
            return ChannelSpectrum(
                channelId=channel_id,
                aggregationKind=aggregation_kind,
                status="flat",
            )
        freqs, density = result
        return _spectrum_entry_from_density(
            channel_id=channel_id,
            aggregation_kind=aggregation_kind,
            freqs=freqs,
            density=density,
        )

    def _compute_pre_fft_mean(
        self, matrix: FloatArray, names: list[str], default_freqs: FloatArray
    ) -> ChannelSpectrum:
        channel_id = f"waveform_mix_mean({','.join(names)})"
        mixed = np.mean(matrix, axis=1)
        return self._compute_channel_entry(
            channel_id, "pre_fft_waveform_mean", mixed, default_freqs
        )

    def _compute_post_fft_mean(
        self, matrix: FloatArray, names: list[str], default_freqs: FloatArray
    ) -> ChannelSpectrum:
        channel_id = f"spectral_power_mean({','.join(names)})"
        densities: list[FloatArray] = []
        any_nonflat = False
        freqs_ref = default_freqs
        for col in range(matrix.shape[1]):
            res = _compute_single_welch(
                matrix[:, col], fs=self._sample_rate_hz, params=self._params
            )
            if res is not None:
                freqs_ref, density = res
                densities.append(density)
                any_nonflat = True
            else:
                # Preserve exact N-channel denominator when a channel is flat (0 power).
                densities.append(np.zeros_like(default_freqs))
        if not any_nonflat:
            return ChannelSpectrum(
                channelId=channel_id,
                aggregationKind="post_fft_power_mean",
                status="flat",
            )
        mean_density = np.mean(np.stack(densities, axis=0), axis=0)
        return _spectrum_entry_from_density(
            channel_id=channel_id,
            aggregation_kind="post_fft_power_mean",
            freqs=freqs_ref,
            density=mean_density,
        )


class WelchPsdTransform:
    """Registered TransformDefinition for welch_psd@1.0.0."""

    transform_id = "welch_psd"
    version = "1.0.0"
    display_name = "Hann Welch PSD & 5-Band Spectrum"
    params_model = WelchParams
    input_slots = {
        "signal": TransformInputSlotSpec(
            slot_id="signal",
            accepted_kinds=("time_series",),
            accepted_units=("uV",),
            required=True,
        )
    }
    output_schemas = {
        "psd": TransformOutputSchema(
            output_id="psd",
            payload_kind="psd_spectrum",
            units="uV^2/Hz",
        )
    }

    def create_processor(
        self,
        params: BaseModel,
        input_projections: Mapping[str, ChannelProjectionSpec],
        *,
        stream_output_key: str,
        input_output_keys: tuple[str, ...],
        params_hash: str,
    ) -> TransformProcessor:
        if not isinstance(params, WelchParams):
            raise TypeError("WelchPsdTransform requires validated WelchParams.")
        projection = input_projections.get("signal")
        if projection is None:
            raise ValueError("welch_psd requires a 'signal' input projection.")
        return WelchPsdProcessor(
            params=params,
            projection=projection,
            stream_output_key=stream_output_key,
            input_output_keys=input_output_keys,
            params_hash=params_hash,
        )
