"""Consumer-neutral telemetry observer hook and availability state contract.

Capability: Athena acquisition / DOE-89 producer boundary (`PRODUCER-CONTRACT.md` §1.5).
Keeps `backend/acquisition/` completely decoupled from `backend/visualization/`,
DOE-90 (`TelemetryAdminHub`), and DOE-91 (`NiceGUI` / `Lichtblick`).
Rollback seam: export `MUSEBOARD_ENABLE_EXTENDED_TELEMETRY=0`.
"""

from __future__ import annotations

import os
from typing import Literal, Protocol

from pydantic import BaseModel, ConfigDict, Field, FiniteFloat

from backend.acquisition.protocol import (
    ControlAllowlistSnapshot,
    DerivedAnalyticsSnapshot,
    NativeEvent,
    StreamAvailabilityState,
)

_DISABLED_VALUES = frozenset({"0", "false", "off", "no"})

EXTENDED_STREAMS: tuple[str, ...] = (
    "eeg",
    "aux_eeg",
    "optics",
    "imu",
    "battery",
    "control",
    "drl_ref",
)

STREAM_STALE_THRESHOLDS_SEC: dict[str, float | None] = {
    "eeg": 2.0,
    "aux_eeg": 2.0,
    "optics": 2.0,
    "imu": 2.0,
    "drl_ref": 2.0,
    "battery": 15.0,
    "control": None,
}

UNAVAILABLE_ITEMS: dict[
    Literal["pressure", "calmness_score"], Literal["permanently_unavailable"]
] = {
    "pressure": "permanently_unavailable",
    "calmness_score": "permanently_unavailable",
}


def extended_telemetry_enabled() -> bool:
    """Return True unless DOE-89 extended telemetry is explicitly disabled."""
    raw = os.environ.get("MUSEBOARD_ENABLE_EXTENDED_TELEMETRY", "1").strip().lower()
    return raw not in _DISABLED_VALUES


def initial_stream_states(
    transport: str, preset: str | None = "p1041"
) -> dict[str, StreamAvailabilityState]:
    """Compute honest initial availability states before any packets arrive."""
    if transport == "libmuse":
        return {
            name: (
                "expected_not_yet_observed"
                if name == "eeg"
                else "unsupported_by_transport"
            )
            for name in EXTENDED_STREAMS
        }
    aux_absent = preset == "p1035"
    return {
        name: (
            "absent_in_preset"
            if name == "aux_eeg" and aux_absent
            else "expected_not_yet_observed"
        )
        for name in EXTENDED_STREAMS
    }


def evaluate_stream_freshness(
    stream_states: dict[str, StreamAvailabilityState],
    last_observed: dict[str, float | None],
    now_monotonic_sec: float,
) -> dict[str, StreamAvailabilityState]:
    """Return updated stream states using monotonic elapsed silence thresholds."""
    updated = dict(stream_states)
    for name, threshold in STREAM_STALE_THRESHOLDS_SEC.items():
        if threshold is None:
            continue
        state = updated.get(name)
        seen_at = last_observed.get(name)
        if seen_at is None or state not in {
            "live_unvalidated",
            "live_verified",
            "undecoded_pending_spec",
            "stale",
        }:
            continue
        if (now_monotonic_sec - seen_at) > threshold:
            updated[name] = "stale"
    return updated


class ProducerSessionState(BaseModel):
    """Snapshot of the active session's producer, capture, and raw-debug state."""

    model_config = ConfigDict(frozen=True, extra="forbid", strict=True)
    contract_version: Literal["1.0.0"] = "1.0.0"
    run_id: str
    capture_id: str | None = None
    transport: Literal["openmuse", "libmuse", "scripted"]
    device_id: str
    preset: str | None = None
    connected: bool
    session_ended: bool = False
    handshake_snapshot: ControlAllowlistSnapshot | None = None
    raw_debug_enabled: bool = False
    raw_debug_generation: int = Field(default=0, ge=0)
    raw_debug_state: Literal[
        "off", "arming", "armed_recording", "disarming", "unconfirmed_worker_state"
    ] = "off"
    stream_states: dict[str, StreamAvailabilityState]
    stream_last_observed_monotonic_sec: dict[str, FiniteFloat | None]
    unavailable_items: dict[
        Literal["pressure", "calmness_score"], Literal["permanently_unavailable"]
    ] = Field(default_factory=lambda: dict(UNAVAILABLE_ITEMS))


class TelemetryProducerObserver(Protocol):
    """Typed registration interface for local derived analytics and DOE-90 hubs."""

    def on_telemetry_event(
        self, run_id: str, observed_monotonic_sec: float, event: NativeEvent
    ) -> None: ...

    def on_derived_snapshot(
        self, run_id: str, snapshot: DerivedAnalyticsSnapshot
    ) -> None: ...

    def on_session_state(self, state: ProducerSessionState) -> None: ...
