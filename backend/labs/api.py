"""Typed local FastAPI routes for the lab workflows."""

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

from backend.analysis.api import router as analysis_router
from backend.capture.api import router as capture_router
from backend.capture.models import CaptureError
from backend.labs.platforms.base import PreflightResult
from backend.labs.prepare import PreparationError, PreparedLab
from backend.labs.protocol import Device
from backend.labs.service import (
    AdapterFactory,
    CatalogLab,
    LabNotFound,
    LabService,
    NativeUnavailable,
    SessionBusy,
)
from backend.labs.store import Run


class SessionRequest(BaseModel):
    """A catalog case and device identifier identify the requested connection."""

    model_config = ConfigDict(extra="forbid")
    case_id: str = Field(min_length=1, max_length=100)
    device_id: str = Field(min_length=1, max_length=256)


def create_app(
    root: Path | None = None,
    database: Path | None = None,
    adapter_factory: AdapterFactory | None = None,
) -> FastAPI:
    """Build an app with optional isolated storage and a test adapter factory."""

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        service = LabService.from_environment(root, database, adapter_factory)
        app.state.lab_service = service
        try:
            yield
        finally:
            await service.close()

    app = FastAPI(title="MuseBoard Labs", lifespan=lifespan)

    for error in (
        LabNotFound,
        NativeUnavailable,
        PreparationError,
        SessionBusy,
        CaptureError,
    ):
        app.add_exception_handler(error, client_error)

    app.include_router(router)
    # Activity capture integration: routes live in backend/capture/api.py;
    # detaching this alone does not remove the service's optional recording sink.
    app.include_router(capture_router)
    # TODO N18: Exercise this offline review with a real user-labeled MS-03 capture.
    app.include_router(analysis_router)
    return app


def _get_service(connection: HTTPConnection) -> LabService:
    service = connection.app.state.lab_service
    if not isinstance(service, LabService):
        raise RuntimeError(
            "Lab service is unavailable outside the application lifespan"
        )
    return service


Service = Annotated[LabService, Depends(_get_service)]
router = APIRouter()


async def client_error(request: Request, error: Exception) -> JSONResponse:
    status = 404 if isinstance(error, LabNotFound) else 409
    return JSONResponse(status_code=status, content={"detail": str(error)})


@router.get("/api/labs", operation_id="list_labs")
def list_labs(service: Service) -> list[CatalogLab]:
    """List the catalog and observed preflight status for each case."""
    return service.list_labs()


@router.get("/api/labs/{case_id}/preflight", operation_id="preflight_lab")
def preflight_lab(case_id: str, service: Service) -> PreflightResult:
    """Check the selected case against the current host and toolchain."""
    return service.check(case_id)


@router.post("/api/labs/{case_id}/prepare", operation_id="prepare_lab")
def prepare_lab(case_id: str, service: Service) -> PreparedLab:
    """Prepare a verified copy of the original sample."""
    return service.prepare(case_id)


@router.post("/api/labs/{case_id}/build", operation_id="build_lab")
def build_lab(case_id: str, service: Service) -> Run:
    """Build the selected original sample and record the result."""
    return service.build(case_id)


@router.post("/api/labs/{case_id}/scan", operation_id="scan_devices")
async def scan_devices(case_id: str, service: Service) -> list[Device]:
    """Scan for devices with the selected case's adapter."""
    return await service.scan(case_id)


@router.post("/api/sessions", status_code=201, operation_id="start_session")
async def start_session(body: SessionRequest, service: Service) -> Run:
    """Start the single local hardware session."""
    return service.start_session(body.case_id, body.device_id)


@router.get("/api/sessions/current", operation_id="current_session")
def current_session(service: Service) -> Run | None:
    """Reattach a browser to the existing owner without opening another connection."""
    return service.current_session()


@router.post("/api/sessions/{run_id}/stop", operation_id="stop_session")
async def stop_session(run_id: str, service: Service) -> Run:
    """Stop a session and return its final result after cleanup."""
    return await service.stop_session(run_id)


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
    except LabNotFound:
        await websocket.close(code=1008, reason="Unknown run")
        return
    await _stream_events(websocket, service, run_id)


async def _stream_events(
    websocket: WebSocket, service: LabService, run_id: str
) -> None:
    async def send() -> None:
        async for event in service.events(run_id):
            await websocket.send_text(event.model_dump_json())
        await websocket.close()

    # Listen for the browser leaving while the native stream is idle.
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
        # A completed replay can send close before the parallel reader starts.
        # Only tolerate that known closed state; retain unexpected misuse errors.
        if websocket.application_state != WebSocketState.DISCONNECTED:
            raise
    finally:
        for task in tasks:
            task.cancel()
        await asyncio.gather(*tasks, return_exceptions=True)
