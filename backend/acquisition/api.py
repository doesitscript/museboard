"""Typed local FastAPI routes for MuseBoard acquisition, capture, and review."""

import asyncio
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Annotated

from fastapi import APIRouter, Depends, FastAPI, Request, WebSocket, WebSocketDisconnect
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, Field
from starlette.requests import HTTPConnection
from starlette.websockets import WebSocketDisconnected, WebSocketState

from backend.acquisition.prepare import PreparationError
from backend.acquisition.protocol import ControlCommandAckEvent, Device
from backend.acquisition.runtime import RuntimeReadiness
from backend.acquisition.service import (
    AcquisitionService,
    AdapterFactory,
    ControlRateLimitError,
    ControlTimeoutError,
    NativeUnavailable,
    RunNotFound,
    SessionBusy,
)
from backend.acquisition.store import Run
from backend.analysis.api import router as analysis_router
from backend.analysis.api import telemetry_router as telemetry_analysis_router
from backend.capture.api import router as capture_router
from backend.capture.models import CaptureError


class SessionRequest(BaseModel):
    """A discovered headband identifier selects the requested session."""

    model_config = ConfigDict(extra="forbid")
    device_id: str = Field(min_length=1, max_length=256)


def create_app(
    root: Path | None = None,
    database: Path | None = None,
    adapter_factory: AdapterFactory | None = None,
) -> FastAPI:
    """Build an app with optional isolated storage and a test adapter factory."""

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        service = AcquisitionService.from_environment(root, database, adapter_factory)
        app.state.acquisition_service = service
        try:
            yield
        finally:
            await service.close()

    app = FastAPI(title="MuseBoard", lifespan=lifespan)

    for error in (
        RunNotFound,
        NativeUnavailable,
        PreparationError,
        SessionBusy,
        CaptureError,
        ControlTimeoutError,
        ControlRateLimitError,
    ):
        app.add_exception_handler(error, client_error)

    app.include_router(router)
    # Activity capture integration: routes live in backend/capture/api.py;
    # detaching this alone does not remove the service's optional recording sink.
    app.include_router(capture_router)
    # TODO N18: Exercise this offline review with a real user-labeled MS-03 capture.
    app.include_router(analysis_router)
    app.include_router(telemetry_analysis_router)
    return app


def _get_service(connection: HTTPConnection) -> AcquisitionService:
    service = connection.app.state.acquisition_service
    if not isinstance(service, AcquisitionService):
        raise RuntimeError(
            "Acquisition service is unavailable outside the application lifespan"
        )
    return service


Service = Annotated[AcquisitionService, Depends(_get_service)]
router = APIRouter()


async def client_error(request: Request, error: Exception) -> JSONResponse:
    if isinstance(error, RunNotFound):
        status = 404
    elif isinstance(error, ControlTimeoutError):
        status = 504
    elif isinstance(error, ControlRateLimitError):
        status = 429
    else:
        status = 409
    return JSONResponse(status_code=status, content={"detail": str(error)})


@router.get("/api/runtime", operation_id="runtime_status")
def runtime_status(service: Service) -> RuntimeReadiness:
    """Report the configured acquisition runtime and prerequisite status."""
    return service.runtime_status()


@router.post("/api/devices/scan", operation_id="scan_devices")
async def scan_devices(service: Service) -> list[Device]:
    """Scan for headbands with the configured acquisition runtime."""
    return await service.scan()


@router.post("/api/sessions", status_code=201, operation_id="start_session")
async def start_session(body: SessionRequest, service: Service) -> Run:
    """Start the single local hardware session."""
    return service.start_session(body.device_id)


@router.get("/api/sessions/current", operation_id="current_session")
def current_session(service: Service) -> Run | None:
    """Reattach a browser to the existing owner without opening another connection."""
    return service.current_session()


@router.post("/api/sessions/{run_id}/stop", operation_id="stop_session")
async def stop_session(run_id: str, service: Service) -> Run:
    """Stop a session and return its final result after cleanup."""
    return await service.stop_session(run_id)


@router.post(
    "/api/sessions/{run_id}/query-control-status",
    operation_id="query_control_status",
)
async def query_control_status(run_id: str, service: Service) -> ControlCommandAckEvent:
    """Issue a bounded rate-limited read-only `v6`/`s` query on OpenMuse."""
    return await service.query_control_status(run_id)


@router.get("/api/runs", operation_id="list_runs")
def list_runs(service: Service) -> list[Run]:
    """List saved run summaries, newest first."""
    return service.list_runs()


@router.get("/api/runs/{run_id}", operation_id="get_run")
def get_run(run_id: str, service: Service) -> Run:
    """Return the current summary of a known run."""
    return service.get_run(run_id)


@router.websocket("/api/sessions/{run_id}/events", name="session_events")
async def session_events(websocket: WebSocket, run_id: str, service: Service) -> None:
    """Stream the most recent bounded event history and follow the live session."""
    await websocket.accept()
    try:
        await asyncio.to_thread(service.get_run, run_id)
    except RunNotFound:
        await websocket.close(code=1008, reason="Unknown run")
        return
    await _stream_events(websocket, service, run_id)


async def _stream_events(
    websocket: WebSocket, service: AcquisitionService, run_id: str
) -> None:
    async def send() -> None:
        async for event in service.events(run_id):
            await websocket.send_text(event.model_dump_json())
        await websocket.close()

    async def receive() -> None:
        async for _ in websocket.iter_text():
            pass

    tasks = {asyncio.create_task(send()), asyncio.create_task(receive())}
    try:
        done, _ = await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
        for task in done:
            task.result()
    except WebSocketDisconnect:
        pass
    except WebSocketDisconnected:
        if websocket.application_state != WebSocketState.DISCONNECTED:
            raise
    finally:
        for task in tasks:
            task.cancel()
        await asyncio.gather(*tasks, return_exceptions=True)
