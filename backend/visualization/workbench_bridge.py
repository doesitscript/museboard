"""External workbench bridge protocol seam (Phase 5, clean removal boundary).

Capability: visualization workspace (Phase 5). Defines the typed
`ExternalWorkbenchBridge` protocol and lightweight registry so future external
integrations (LSL, OSC, file/stream exporters) can attach to typed
`StreamEnvelope` outputs without coupling into core visualization orchestration.
Removing this module leaves all core acquisition, capture, and visualization
flows completely intact.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Protocol, runtime_checkable

from backend.visualization.contracts import StreamEnvelope


@dataclass(frozen=True)
class WorkbenchBridgeDescriptor:
    """Published metadata describing one external workbench bridge."""

    bridge_id: str
    version: str
    display_name: str
    transport_kind: str


@runtime_checkable
class ExternalWorkbenchBridge(Protocol):
    """Protocol for optional external workbench bridges consuming StreamEnvelopes."""

    @property
    def bridge_id(self) -> str: ...

    @property
    def version(self) -> str: ...

    def describe(self) -> WorkbenchBridgeDescriptor: ...

    def offer_envelope(self, envelope: StreamEnvelope) -> None: ...

    def close(self) -> None: ...


class WorkbenchBridgeRegistry:
    """In-memory registry for optional ExternalWorkbenchBridge implementations."""

    def __init__(self) -> None:
        self._bridges: dict[str, ExternalWorkbenchBridge] = {}

    def register(self, bridge: ExternalWorkbenchBridge) -> None:
        if bridge.bridge_id in self._bridges:
            raise ValueError(f"Duplicate workbench bridge {bridge.bridge_id!r}.")
        self._bridges[bridge.bridge_id] = bridge

    def unregister(self, bridge_id: str) -> None:
        bridge = self._bridges.pop(bridge_id, None)
        if bridge is not None:
            bridge.close()

    def list_descriptors(self) -> list[WorkbenchBridgeDescriptor]:
        return [bridge.describe() for bridge in self._bridges.values()]

    def close_all(self) -> None:
        for bridge_id in list(self._bridges):
            self.unregister(bridge_id)
