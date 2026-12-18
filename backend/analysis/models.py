"""Versioned activity review contract shared with the observations dashboard."""

from typing import Annotated, Literal

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field, FiniteFloat

from backend.capture.models import Marker

SAMPLE_RATE_HZ = 256
# activity_summary_v1 offline review: 4.0 s (0.25 Hz bins) / 2.0 s hop Hann Welch.
WINDOW_SAMPLES = 1024
STEP_SAMPLES = 512
# Canonical 5-band EEG edges shared across backend/analysis, backend/visualization,
# and experiments/eeg-lab (1–45 Hz avoids sub-1 Hz DC drift and 50/60 Hz mains hum).
CANONICAL_EEG_BANDS_HZ: dict[str, tuple[float, float]] = {
    "delta": (1.0, 4.0),
    "theta": (4.0, 8.0),
    "alpha": (8.0, 13.0),
    "beta": (13.0, 30.0),
    "gamma": (30.0, 45.0),
}
ALPHA_BAND_HZ = (8, 13)
NORMALIZATION_BAND_HZ = (1, 40)
SPECTRUM_BINS = NORMALIZATION_BAND_HZ[1] * WINDOW_SAMPLES // SAMPLE_RATE_HZ + 1
WAVEFORM_BINS = 512
MAX_CHANNELS = 4
MAX_SELECTED_SAMPLES = 1_000_000
MAX_WINDOWS = 1 + (MAX_SELECTED_SAMPLES - WINDOW_SAMPLES) // STEP_SAMPLES

Digest = Annotated[str, Field(pattern=r"^[0-9a-f]{64}$")]
ChannelStatus = Literal["valid", "insufficient_data", "flat"]


class ReviewRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    range_id: str | None = Field(default=None, min_length=1, max_length=100)


class SignalPoint(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")
    seconds: FiniteFloat = Field(ge=0)
    value: FiniteFloat


class SpectrumPoint(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")
    frequency_hz: FiniteFloat = Field(ge=0, le=NORMALIZATION_BAND_HZ[1])
    power: FiniteFloat = Field(ge=0)


class ChannelReview(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")
    name: str
    status: ChannelStatus
    valid_windows: int = Field(ge=0, le=MAX_WINDOWS)
    excluded_windows: int = Field(ge=0, le=MAX_WINDOWS)
    alpha_relative: FiniteFloat | None = Field(ge=0, le=1)
    peak_hz: FiniteFloat | None = Field(
        ge=NORMALIZATION_BAND_HZ[0], le=NORMALIZATION_BAND_HZ[1]
    )
    waveform: tuple[SignalPoint, ...] = Field(max_length=2 * WAVEFORM_BINS)
    spectrum: tuple[SpectrumPoint, ...] = Field(max_length=SPECTRUM_BINS)
    alpha_windows: tuple[SignalPoint, ...] = Field(max_length=MAX_WINDOWS)


class ReviewIndex(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")
    id: Digest
    capture_id: str
    range_id: str | None
    created_at: AwareDatetime
    labels: tuple[str, ...]
    sample_count: int = Field(ge=0, le=MAX_SELECTED_SAMPLES)
    algorithm_version: Literal["activity_summary_v1"] = "activity_summary_v1"


class Review(ReviewIndex):
    schema_version: Literal[1] = 1
    capture_status: Literal["stopped", "failed", "interrupted"]
    source_sha256: Digest
    sample_rate_hz: Literal[256] = SAMPLE_RATE_HZ
    window_samples: Literal[1024] = WINDOW_SAMPLES
    step_samples: Literal[512] = STEP_SAMPLES
    alpha_band_hz: tuple[Literal[8], Literal[13]] = ALPHA_BAND_HZ
    normalization_band_hz: tuple[Literal[1], Literal[40]] = NORMALIZATION_BAND_HZ
    markers: tuple[Marker, ...]
    warnings: tuple[str, ...]
    channels: tuple[ChannelReview, ...] = Field(max_length=MAX_CHANNELS)

    def index(self) -> ReviewIndex:
        return ReviewIndex(
            id=self.id,
            capture_id=self.capture_id,
            range_id=self.range_id,
            created_at=self.created_at,
            labels=self.labels,
            sample_count=self.sample_count,
            algorithm_version=self.algorithm_version,
        )
