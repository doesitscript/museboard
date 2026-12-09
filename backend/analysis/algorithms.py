"""Registry for independent offline capture algorithms.

First-party scaffold for the user-directed stored-session spike analysis plan.
Algorithm implementations remain separate from acquisition and capture storage.
"""

from collections.abc import Callable
from datetime import UTC, datetime
from typing import Literal, Protocol

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field, FiniteFloat

from backend.analysis.models import Digest
from backend.analysis.source import AnalysisSource, load_analysis_source
from backend.capture.manager import CaptureManager
from backend.capture.models import CaptureError, Marker


class AlgorithmDescriptor(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")
    id: str
    version: str
    name: str
    result_schema: str
    status: Literal["ready", "implementation_pending"]
    description: str


class SpikeCandidate(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")
    channel: str
    elapsed_seconds: FiniteFloat = Field(ge=0)
    amplitude: FiniteFloat


class SpikeAnalysisPayload(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")
    status: Literal["implementation_pending", "complete"]
    message: str
    candidates: tuple[SpikeCandidate, ...] = ()


class AlgorithmRunResult(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")
    id: Digest
    created_at: AwareDatetime
    capture_id: str
    capture_status: Literal["stopped", "failed", "interrupted"]
    sample_count: int = Field(ge=0)
    algorithm_id: str
    algorithm_version: str
    result_schema: str
    source_sha256: Digest
    marker_snapshot_sha256: Digest
    marker_snapshot: tuple[Marker, ...]
    warnings: tuple[str, ...]
    result: dict[str, object]


class StoredSessionAlgorithm(Protocol):
    descriptor: AlgorithmDescriptor

    def run(self, source: AnalysisSource) -> BaseModel: ...


AlgorithmFactory = Callable[[], StoredSessionAlgorithm]

_registry: dict[str, AlgorithmFactory] = {}


def register_algorithm(factory: AlgorithmFactory) -> AlgorithmFactory:
    """Register one algorithm implementation during module initialization."""
    algorithm = factory()
    algorithm_id = algorithm.descriptor.id
    if algorithm_id in _registry:
        raise ValueError(f"Duplicate analysis algorithm ID: {algorithm_id}")
    _registry[algorithm_id] = factory
    return factory


def available_algorithms() -> tuple[AlgorithmDescriptor, ...]:
    """Return registered algorithm metadata without exposing implementation data."""
    return tuple(
        _registry[algorithm_id]().descriptor for algorithm_id in sorted(_registry)
    )


def run_algorithm(
    algorithm_id: str, captures: CaptureManager, capture_id: str
) -> AlgorithmRunResult:
    """Dispatch an offline algorithm for a single stopped recording."""
    factory = _registry.get(algorithm_id)
    if factory is None:
        raise CaptureError("Unknown analysis algorithm.")
    source = load_analysis_source(captures, capture_id)
    if source.capture.status == "recording":
        raise CaptureError("Stop recording before running an analysis.")
    algorithm = factory()
    result = algorithm.run(source)
    source.verify_unchanged()
    return AlgorithmRunResult(
        id="0" * 64,
        created_at=datetime.now(UTC),
        capture_id=source.capture.id,
        capture_status=source.capture.status,
        sample_count=source.capture.sample_count,
        algorithm_id=algorithm.descriptor.id,
        algorithm_version=algorithm.descriptor.version,
        result_schema=algorithm.descriptor.result_schema,
        source_sha256=source.source_sha256,
        marker_snapshot_sha256=source.marker_snapshot_sha256,
        marker_snapshot=source.marker_snapshot,
        warnings=source.warnings,
        result=result.model_dump(mode="json"),
    )
