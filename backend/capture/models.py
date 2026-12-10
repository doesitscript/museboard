"""Validated recording and marker metadata; signal values live in local files.

Capability: activity capture. First-party persisted/API contract, mirrored by
frontend/src/capture-types.ts and capture-decode.ts; update both ends together.
Storage compatibility and origins: docs/CAPABILITY-MAP.md#activity-capture.
"""

from typing import Annotated, Literal

from pydantic import (
    AfterValidator,
    AwareDatetime,
    BaseModel,
    ConfigDict,
    Field,
    FiniteFloat,
    StringConstraints,
)


def unique_tags(value: tuple[str, ...]) -> tuple[str, ...]:
    """Observation labels are bounded metadata, never inferred classifications."""
    if len(value) != len(set(value)):
        raise ValueError("Additional observation labels must be unique.")
    return value


ObservationTag = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)
]
ObservationTags = Annotated[
    tuple[ObservationTag, ...], Field(max_length=12), AfterValidator(unique_tags)
]


TELEMETRY_STREAM_NAMES: tuple[str, ...] = (
    "aux_eeg",
    "optics",
    "imu",
    "battery",
    "control",
    "drl_ref",
    "discontinuities",
)


class CaptureError(ValueError):
    """An invalid capture operation, with a safe user-facing explanation."""


class Capture(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")
    schema_version: Literal[1] = 1
    id: str
    run_id: str
    mode: Literal["continuous", "range"] = "continuous"
    sdk_version: str
    transport: str | None
    transport_version: str | None
    source_hash: str
    started_at: AwareDatetime
    ended_at: AwareDatetime | None = None
    status: Literal["recording", "stopped", "failed", "interrupted"] = "recording"
    elapsed_seconds: FiniteFloat = 0
    sample_count: int = 0
    message: str | None = None
    telemetry_stream_counts: dict[str, int] = Field(default_factory=dict)
    raw_debug_enabled: bool = False
    streams_incomplete: tuple[str, ...] = ()


class MarkerInput(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    kind: Literal["point", "range_start", "range_end"] = "point"
    label: str = Field(default="Interesting", min_length=1, max_length=200)
    tags: ObservationTags = ()
    at_seconds: FiniteFloat | None = Field(default=None, ge=0)
    clicked_at: AwareDatetime | None = None


class MarkerUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    label: str = Field(min_length=1, max_length=200)
    tags: ObservationTags | None = None
    at_seconds: FiniteFloat = Field(ge=0)


SignalContext = Literal["unverified", "nearby_saved_eeg", "no_nearby_saved_eeg"]


class MarkerRevision(BaseModel):
    signal_context: SignalContext = "unverified"
    label: str
    tags: ObservationTags = ()
    at_seconds: float
    changed_at: AwareDatetime


class Marker(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")
    id: str
    capture_id: str
    signal_context: SignalContext = "unverified"
    kind: Literal["point", "range_start", "range_end"]
    label: str
    tags: ObservationTags = ()
    at_seconds: FiniteFloat
    original_at_seconds: FiniteFloat
    clicked_at: AwareDatetime | None
    received_at: AwareDatetime
    range_id: str | None = None
    revision: int = 0
    history: tuple[MarkerRevision, ...] = ()
