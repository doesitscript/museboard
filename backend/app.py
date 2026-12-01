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


def create_app(
    root: Path | None = None,
    database: Path | None = None,
    adapter_factory: AdapterFactory | None = None,
) -> FastAPI:
    """Build MuseBoard app, lazily attaching visualization only when enabled."""
    app = create_acquisition_app(
        root=root, database=database, adapter_factory=adapter_factory
    )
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
