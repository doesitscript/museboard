"""Validated recording and marker metadata; signal values live in local files.

Capability: activity capture. First-party persisted/API contract, mirrored by
frontend/src/capture-types.ts and capture-decode.ts; update both ends together.
Storage compatibility and origins: docs/CAPABILITY-MAP.md#activity-capture.
"""

from typing import Literal

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field, FiniteFloat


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


class MarkerInput(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    kind: Literal["point", "range_start", "range_end"] = "point"
    label: str = Field(default="Interesting", min_length=1, max_length=200)
    at_seconds: FiniteFloat | None = Field(default=None, ge=0)
    clicked_at: AwareDatetime | None = None


class MarkerUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    label: str = Field(min_length=1, max_length=200)
    at_seconds: FiniteFloat = Field(ge=0)


class MarkerRevision(BaseModel):
    label: str
    at_seconds: float
    changed_at: AwareDatetime


class Marker(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")
    id: str
    capture_id: str
    kind: Literal["point", "range_start", "range_end"]
    label: str
    at_seconds: FiniteFloat
    original_at_seconds: FiniteFloat
    clicked_at: AwareDatetime | None
    received_at: AwareDatetime
    range_id: str | None = None
    revision: int = 0
    history: tuple[MarkerRevision, ...] = ()
