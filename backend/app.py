"""Top-level MuseBoard ASGI app assembly with lazy optional visualization mounting.

Keeps backend/acquisition/ completely free of backend/visualization/ imports and
skips importing visualization modules when MUSEBOARD_ENABLE_VISUALIZATION=0.
"""

from __future__ import annotations

import os
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI

from backend.acquisition.api import create_app as create_acquisition_app
from backend.acquisition.service import AcquisitionService, AdapterFactory

_DISABLED_VALUES = frozenset({"0", "false", "off", "no"})


def _is_visualization_enabled() -> bool:
    raw = os.environ.get("MUSEBOARD_ENABLE_VISUALIZATION", "1").strip().lower()
    return raw not in _DISABLED_VALUES


def _attach_telemetry_hub_lifespan(app: FastAPI) -> None:
    """Attach default-off DOE-90 hub on the event loop even if visualization is off."""
    from backend.telemetry_admin import (  # noqa: PLC0415 -- Keep optional hub assembly local to app wiring.
        TelemetryAdminHub,
        telemetry_hub_allow_raw_debug,
        telemetry_hub_enabled,
    )

    hub_enabled = telemetry_hub_enabled()
    allow_raw = telemetry_hub_allow_raw_debug() if hub_enabled else False
    prev_lifespan = app.router.lifespan_context

    @asynccontextmanager
    async def hub_lifespan(application: FastAPI) -> AsyncIterator[None]:
        async with prev_lifespan(application):
            if not hub_enabled:
                application.state.telemetry_hub = None
                yield
                return
            service = application.state.acquisition_service
            if not isinstance(service, AcquisitionService):
                raise RuntimeError("Acquisition service unavailable during startup.")
            hub = TelemetryAdminHub(allow_raw_debug=allow_raw)
            service.register_telemetry_observer(
                "telemetry_admin_hub", hub, include_raw_debug=allow_raw
            )
            hub.start_maintenance_loop()
            application.state.telemetry_hub = hub
            try:
                yield
            finally:
                service.unregister_telemetry_observer("telemetry_admin_hub")
                hub.close()
                application.state.telemetry_hub = None

    app.router.lifespan_context = hub_lifespan


def create_app(
    root: Path | None = None,
    database: Path | None = None,
    adapter_factory: AdapterFactory | None = None,
) -> FastAPI:
    """Build MuseBoard app, attaching default-off telemetry hub and lazy viz."""
    app = create_acquisition_app(
        root=root, database=database, adapter_factory=adapter_factory
    )
    _attach_telemetry_hub_lifespan(app)
    if not _is_visualization_enabled():
        return app

    from backend.visualization.api import (  # noqa: PLC0415 -- Lazy mount honors feature flag.
        VisualizationService,
        attach_visualization,
    )

    base_lifespan = app.router.lifespan_context

    @asynccontextmanager
    async def combined_lifespan(application: FastAPI) -> AsyncIterator[None]:
        async with base_lifespan(application):
            service = application.state.acquisition_service
            if not isinstance(service, AcquisitionService):
                raise RuntimeError("Acquisition service unavailable during startup.")
            viz_service = VisualizationService(service)
            application.state.visualization_service = viz_service
            try:
                yield
            finally:
                await viz_service.close()

    app.router.lifespan_context = combined_lifespan
    attach_visualization(app)
    return app
