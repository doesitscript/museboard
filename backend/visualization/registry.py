"""Versioned SourceRegistry, TransformRegistry, and canonical identity formulas.

Capability: visualization workspace (Phase 1, C3-A). Restores the explicit
SourceProvider and TransformDefinition extension protocols so fixture sources
and custom transforms register identically to built-ins with zero central branching.
"""

from __future__ import annotations

import asyncio
from collections.abc import AsyncIterator, Mapping
from dataclasses import dataclass
from typing import Any, Protocol, runtime_checkable

from pydantic import BaseModel

from backend.visualization.contracts import (
    ChannelAggregationKind,
    ChannelProjectionSpec,
    ResetReason,
    SignalPayloadKind,
    StreamEnvelope,
    TypedSignalFrame,
    canonical_sha256,
)


@dataclass(frozen=True)
class SourceProviderDescriptor:
    """Published metadata describing one registered SourceProvider."""

    source_kind: str
    version: str
    display_name: str
    output_kind: SignalPayloadKind
    units: str
    sample_rate_hz: float = 256.0


@runtime_checkable
class SourceProvider(Protocol):
    """Protocol implemented by built-in (live, capture_replay) and fixture sources."""

    @property
    def source_kind(self) -> str: ...

    @property
    def version(self) -> str: ...

    @property
    def params_model(self) -> type[BaseModel]: ...

    def describe(self) -> SourceProviderDescriptor: ...

    def open_stream(
        self,
        params: BaseModel,
        cancel_event: asyncio.Event,
    ) -> AsyncIterator[StreamEnvelope]: ...


@dataclass(frozen=True)
class TransformInputSlotSpec:
    """Contract for one named input slot on a TransformDefinition."""

    slot_id: str
    accepted_kinds: tuple[SignalPayloadKind, ...]
    accepted_units: tuple[str, ...]
    required: bool = True


@dataclass(frozen=True)
class TransformOutputSchema:
    """Contract for one named output emitted by a TransformDefinition."""

    output_id: str
    payload_kind: SignalPayloadKind
    units: str


@runtime_checkable
class TransformProcessor(Protocol):
    """Stateful per-instance processor running inside DspWorkerPool."""

    def process(
        self,
        slot_inputs: Mapping[str, TypedSignalFrame],
        *,
        stream_epoch: int,
    ) -> dict[str, TypedSignalFrame]: ...

    def reset(self, reason: ResetReason) -> None: ...

    def close(self) -> None: ...


@runtime_checkable
class TransformDefinition(Protocol):
    """Protocol implemented by reusable transforms (welch_psd, future delta)."""

    @property
    def transform_id(self) -> str: ...

    @property
    def version(self) -> str: ...

    @property
    def display_name(self) -> str: ...

    @property
    def input_slots(self) -> Mapping[str, TransformInputSlotSpec]: ...

    @property
    def output_schemas(self) -> Mapping[str, TransformOutputSchema]: ...

    @property
    def params_model(self) -> type[BaseModel]: ...

    def create_processor(
        self,
        params: BaseModel,
        input_projections: Mapping[str, ChannelProjectionSpec],
        *,
        stream_output_key: str,
        input_output_keys: tuple[str, ...],
        params_hash: str,
    ) -> TransformProcessor: ...


class RegistryError(ValueError):
    """Raised when registering duplicate or querying unknown providers/transforms."""


class SourceRegistry:
    """Versioned registry for SourceProvider implementations (zero central if/elif)."""

    def __init__(self) -> None:
        self._providers: dict[tuple[str, str], SourceProvider] = {}

    def register(self, provider: SourceProvider) -> None:
        key = (provider.source_kind, provider.version)
        if key in self._providers:
            raise RegistryError(f"Duplicate source provider {key[0]}@{key[1]}.")
        self._providers[key] = provider

    def get(self, source_kind: str, version: str | None = None) -> SourceProvider:
        if version is not None:
            provider = self._providers.get((source_kind, version))
            if provider is None:
                raise RegistryError(f"Unknown source provider {source_kind}@{version}.")
            return provider
        matches = [
            prov
            for (kind, _ver), prov in self._providers.items()
            if kind == source_kind
        ]
        if not matches:
            raise RegistryError(f"Unknown source provider {source_kind}.")
        return matches[-1]

    def list_descriptors(self) -> list[SourceProviderDescriptor]:
        return [provider.describe() for provider in self._providers.values()]


class TransformRegistry:
    """Versioned registry for TransformDefinition implementations."""

    def __init__(self) -> None:
        self._transforms: dict[tuple[str, str], TransformDefinition] = {}

    def register(self, definition: TransformDefinition) -> None:
        key = (definition.transform_id, definition.version)
        if key in self._transforms:
            raise RegistryError(f"Duplicate transform {key[0]}@{key[1]}.")
        self._transforms[key] = definition

    def get(self, transform_id: str, version: str) -> TransformDefinition:
        definition = self._transforms.get((transform_id, version))
        if definition is None:
            raise RegistryError(f"Unknown transform {transform_id}@{version}.")
        return definition

    def list_definitions(self) -> list[TransformDefinition]:
        return list(self._transforms.values())


@dataclass(frozen=True)
class TransformInputBinding:
    """Resolved input binding including explicit ChannelProjectionSpec (C3-A)."""

    stream_output_key: str
    output_id: str
    projection: ChannelProjectionSpec


def compute_sharing_key(
    *,
    transform_id: str,
    transform_version: str,
    input_bindings: Mapping[str, TransformInputBinding],
    normalized_params: Mapping[str, Any],
) -> str:
    """Canonical SharingKey hashing inputs, channel projections, and DSP params only.

    Presentation-only settings (scaleUv, vRefUv, minDb, maxDb, freqScale, etc.)
    are excluded by construction because only validated params_model fields enter.
    """
    serialized_inputs = {
        slot: {
            "stream_output_key": binding.stream_output_key,
            "output_id": binding.output_id,
            "channels": (
                "ALL"
                if binding.projection.channels == "ALL"
                else list(binding.projection.channels)
            ),
            "aggregation_kind": binding.projection.aggregationKind,
        }
        for slot, binding in sorted(input_bindings.items())
    }
    payload = {
        "transform_id": transform_id,
        "transform_version": transform_version,
        "inputs": serialized_inputs,
        "normalized_params": dict(normalized_params),
    }
    return canonical_sha256(payload)


def compute_baseline_cache_key(  # noqa: PLR0913 -- Canonical baseline cache key mirrors C3-A formula fields.
    *,
    capture_id: str,
    range_start_sec: float,
    range_end_sec: float,
    marker_revision_snapshot: int | None,
    channels: tuple[str, ...] | str,
    aggregation_kind: ChannelAggregationKind,
    welch_transform_version: str,
    window_samples: int,
    hop_samples: int,
    window_fn: str,
    detrend: str,
    freq_range_hz: tuple[float, float],
) -> str:
    """Canonical fixed_range_mean BaselineCacheKey (C3-A)."""
    payload = {
        "capture_id": capture_id,
        "range_start_sec": range_start_sec,
        "range_end_sec": range_end_sec,
        "marker_revision_snapshot": marker_revision_snapshot,
        "channels": "ALL" if channels == "ALL" else list(channels),
        "aggregation_kind": aggregation_kind,
        "welch_transform_version": welch_transform_version,
        "window_samples": window_samples,
        "hop_samples": hop_samples,
        "window_fn": window_fn,
        "detrend": detrend,
        "freq_range_hz": [freq_range_hz[0], freq_range_hz[1]],
    }
    return canonical_sha256(payload)
