"""FastAPI routes and WebSocket endpoint for MuseBoard visualization (Phases 1-3).

Capability: visualization workspace. Mounted ONLY when MUSEBOARD_ENABLE_VISUALIZATION
is enabled; disabling returns 404 on all /api/visualization/* routes with zero impact
on acquisition, capture, or observation review.
"""

from __future__ import annotations

import asyncio
from contextlib import suppress
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, FastAPI, Request, WebSocket, WebSocketDisconnect
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, Field, FiniteFloat
from starlette.requests import HTTPConnection
from starlette.websockets import WebSocketDisconnected, WebSocketState

from backend.acquisition.service import AcquisitionService
from backend.visualization.contracts import (
    ChannelProjectionSpec,
    ExperimentRecord,
    ExperimentSpec,
    ExperimentSummary,
    SignalPayloadKind,
    SlotState,
    StrictFrozenModel,
)
from backend.visualization.event_bus import IsolatedSubscriber, VisualizationEventBus
from backend.visualization.experiment_store import (
    ExperimentNotFoundError,
    ExperimentStore,
    ExperimentValidationError,
    ExperimentVersionConflictError,
)
from backend.visualization.leases import (
    LeaseConflictError,
    ResourceLeaseManager,
    VizNotFoundError,
    VizValidationError,
)
from backend.visualization.registry import (
    SourceRegistry,
    TransformInputBinding,
    TransformRegistry,
)
from backend.visualization.sources import (
    CaptureReplaySourceProvider,
    LiveSourceProvider,
)
from backend.visualization.sync_anchors import (
    DEFAULT_MIN_DISTANCE_SEC,
    DEFAULT_THRESHOLD_UV,
    BlinkSyncCandidatesResponse,
    EmptyCaptureSyncError,
    detect_blink_candidates_for_capture,
)
from backend.visualization.transforms.delta import (
    DualDeltaTransform,
    build_capture_baseline_loader,
)
from backend.visualization.transforms.welch_psd import WelchPsdTransform
from backend.visualization.workbench_bridge import WorkbenchBridgeRegistry
from backend.visualization.worker_pool import DspWorkerPool

WS_CLOSE_NOT_FOUND = 4404
WS_CLOSE_VALIDATION = 4422


class VisualizationService:
    """Top-level coordinator owned by FastAPI lifespan when visualization is enabled."""

    def __init__(self, acquisition: AcquisitionService) -> None:
        self.acquisition = acquisition
        self.bus = VisualizationEventBus()
        self.source_registry = SourceRegistry()
        self.transform_registry = TransformRegistry()
        self.worker_pool = DspWorkerPool()

        self.source_registry.register(LiveSourceProvider(self.bus))
        self.source_registry.register(
            CaptureReplaySourceProvider(acquisition.captures, self.bus)
        )
        self.transform_registry.register(WelchPsdTransform())
        self.transform_registry.register(
            DualDeltaTransform(
                baseline_loader=build_capture_baseline_loader(acquisition.captures)
            )
        )
        self.workbench_bridges = WorkbenchBridgeRegistry()

        self.leases = ResourceLeaseManager(
            acquisition=acquisition,
            bus=self.bus,
            source_registry=self.source_registry,
            transform_registry=self.transform_registry,
            worker_pool=self.worker_pool,
        )
        self.experiments = ExperimentStore(
            acquisition.store.path, acquisition.captures.store
        )
        acquisition.set_visualization_observers(
            self.bus.offer_live_eeg,
            self.bus.end_live_session,
        )
        self.bus.start()
        self.leases.start_reaper()

    async def close(self) -> None:
        self.acquisition.set_visualization_observers(None, None)
        self.workbench_bridges.close_all()
        await self.leases.close()
        await self.bus.close()
        self.worker_pool.shutdown()


def attach_visualization(app: FastAPI) -> None:
    """Register exception handlers and router when MUSEBOARD_ENABLE_VISUALIZATION=1."""
    app.add_exception_handler(VizNotFoundError, _handle_not_found)
    app.add_exception_handler(ExperimentNotFoundError, _handle_not_found)
    app.add_exception_handler(VizValidationError, _handle_validation_error)
    app.add_exception_handler(ExperimentValidationError, _handle_validation_error)
    app.add_exception_handler(LeaseConflictError, _handle_lease_conflict)
    app.add_exception_handler(ExperimentVersionConflictError, _handle_version_conflict)
    app.add_exception_handler(EmptyCaptureSyncError, _handle_empty_capture_sync)
    app.include_router(router)


async def _handle_not_found(_request: Request, error: Exception) -> JSONResponse:
    return JSONResponse(status_code=404, content={"detail": str(error)})


async def _handle_validation_error(_request: Request, error: Exception) -> JSONResponse:
    return JSONResponse(status_code=422, content={"detail": str(error)})


async def _handle_lease_conflict(_request: Request, error: Exception) -> JSONResponse:
    code = error.code if isinstance(error, LeaseConflictError) else "conflict"
    return JSONResponse(status_code=409, content={"code": code, "detail": str(error)})


async def _handle_version_conflict(_request: Request, error: Exception) -> JSONResponse:
    return JSONResponse(
        status_code=409,
        content={"code": "unsupported_schema_version", "detail": str(error)},
    )


async def _handle_empty_capture_sync(
    _request: Request, error: Exception
) -> JSONResponse:
    return JSONResponse(
        status_code=409,
        content={"code": "empty_capture", "detail": str(error)},
    )


def _get_viz(connection: HTTPConnection) -> VisualizationService:
    viz = getattr(connection.app.state, "visualization_service", None)
    if not isinstance(viz, VisualizationService):
        raise RuntimeError("Visualization service is unavailable.")
    return viz


Viz = Annotated[VisualizationService, Depends(_get_viz)]
router = APIRouter(prefix="/api/visualization")


# --- Request / Response Models ---


class AcquireLeaseRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    client_id: str = Field(min_length=1, max_length=128)
    pane_id: str = Field(min_length=1, max_length=128)
    subscription_key: str = Field(min_length=1, max_length=128)
    acquisition_token: str = Field(min_length=1, max_length=160)
    stream_output_key: str = Field(min_length=1, max_length=160)
    output_id: str = Field(default="raw", min_length=1, max_length=64)
    projection: ChannelProjectionSpec


class AcquireLeaseResponse(StrictFrozenModel):
    lease_id: str
    stream_output_key: str
    output_id: str
    stream_epoch: int
    initial_slot_state: SlotState


class CreateReplayRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    client_id: str = Field(min_length=1, max_length=128)
    pane_id: str = Field(min_length=1, max_length=128)
    subscription_key: str = Field(min_length=1, max_length=128)
    acquisition_token: str = Field(min_length=1, max_length=160)
    capture_id: str = Field(min_length=1, max_length=128)
    group_id: str | None = Field(default=None, min_length=1, max_length=128)
    member_offset_sec: FiniteFloat = 0.0
    start_seconds: FiniteFloat = Field(default=0.0, ge=0.0)
    end_seconds: FiniteFloat | None = Field(default=None, ge=0.0)
    loop: bool = True
    speed: FiniteFloat = Field(default=1.0, gt=0.0, le=4.0)


class CreateReplayResponse(StrictFrozenModel):
    playback_id: str
    group_id: str | None = None
    stream_output_key: str
    stream_epoch: int
    lease_id: str


class UpdateReplayRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    action: Literal["play", "pause", "seek", "restart", "unlink"]
    at_seconds: FiniteFloat | None = Field(default=None, ge=0.0)
    loop: bool | None = None
    speed: FiniteFloat | None = Field(default=None, gt=0.0, le=4.0)


class UpdateReplayResponse(StrictFrozenModel):
    id: str
    kind: Literal["playback", "group"]
    stream_epoch: int
    paused: bool
    loop: bool
    speed: FiniteFloat
    position_seconds: FiniteFloat
    group_id: str | None = None
    member_ids: tuple[str, ...] | None = None


class InputBindingPayload(BaseModel):
    model_config = ConfigDict(extra="forbid")
    stream_output_key: str = Field(min_length=1, max_length=160)
    output_id: str = Field(default="raw", min_length=1, max_length=64)
    projection: ChannelProjectionSpec


class CreateTransformInstanceRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    client_id: str = Field(min_length=1, max_length=128)
    pane_id: str = Field(min_length=1, max_length=128)
    subscription_key: str = Field(min_length=1, max_length=128)
    acquisition_token: str = Field(min_length=1, max_length=160)
    transform_id: str = Field(min_length=1, max_length=128)
    transform_version: str = Field(min_length=1, max_length=64)
    input_bindings: dict[str, InputBindingPayload] = Field(min_length=1)
    params: dict[str, object] = Field(default_factory=dict)


class CreateTransformInstanceResponse(StrictFrozenModel):
    instance_key: str
    stream_output_key: str
    output_ids: tuple[str, ...]
    stream_epoch: int
    lease_id: str


class DuplicateExperimentRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: str | None = Field(default=None, min_length=1, max_length=160)


class DetectBlinkSyncRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    threshold_uv: FiniteFloat = Field(default=DEFAULT_THRESHOLD_UV, gt=0.0)
    min_distance_sec: FiniteFloat = Field(default=DEFAULT_MIN_DISTANCE_SEC, gt=0.0)


class RegisteredSourceEntry(StrictFrozenModel):
    source_kind: str
    version: str


class RegisteredTransformEntry(StrictFrozenModel):
    transform_id: str
    version: str


class VisualizationStatusResponse(StrictFrozenModel):
    enabled: bool
    live_run_id: str | None
    capture_count: int
    active_leases: int
    active_replays: int
    active_transforms: int
    sources: tuple[RegisteredSourceEntry, ...]
    transforms: tuple[RegisteredTransformEntry, ...]


class TransformSlotSchemaResponse(StrictFrozenModel):
    accepted_kinds: tuple[SignalPayloadKind, ...]
    accepted_units: tuple[str, ...]
    required: bool


class TransformOutputSchemaResponse(StrictFrozenModel):
    payload_kind: SignalPayloadKind
    units: str


class TransformDefinitionResponse(StrictFrozenModel):
    transform_id: str
    version: str
    display_name: str
    input_slots: dict[str, TransformSlotSchemaResponse]
    output_schemas: dict[str, TransformOutputSchemaResponse]


# --- Routes ---


@router.get("/status", operation_id="get_visualization_status")
def get_visualization_status(viz: Viz) -> VisualizationStatusResponse:
    """Report visualization availability, active resources, and registered versions."""
    current = viz.acquisition.current_session()
    return VisualizationStatusResponse(
        enabled=True,
        live_run_id=current.id if current else None,
        capture_count=len(viz.acquisition.captures.list()),
        active_leases=viz.leases.active_lease_count,
        active_replays=viz.leases.active_replay_count,
        active_transforms=viz.leases.active_transform_count,
        sources=tuple(
            RegisteredSourceEntry(source_kind=d.source_kind, version=d.version)
            for d in viz.source_registry.list_descriptors()
        ),
        transforms=tuple(
            RegisteredTransformEntry(transform_id=t.transform_id, version=t.version)
            for t in viz.transform_registry.list_definitions()
        ),
    )


@router.get("/sources", operation_id="list_visualization_sources")
def list_visualization_sources(viz: Viz) -> dict[str, object]:
    """List live EEG, saved captures + marker ranges, groups, and derived outputs."""
    return viz.leases.list_available_sources()


@router.get("/transforms", operation_id="list_visualization_transforms")
def list_visualization_transforms(viz: Viz) -> list[TransformDefinitionResponse]:
    """List registered TransformDefinition schemas, versions, and output kinds."""
    return [
        TransformDefinitionResponse(
            transform_id=defn.transform_id,
            version=defn.version,
            display_name=defn.display_name,
            input_slots={
                slot_id: TransformSlotSchemaResponse(
                    accepted_kinds=spec.accepted_kinds,
                    accepted_units=spec.accepted_units,
                    required=spec.required,
                )
                for slot_id, spec in defn.input_slots.items()
            },
            output_schemas={
                out_id: TransformOutputSchemaResponse(
                    payload_kind=schema.payload_kind,
                    units=schema.units,
                )
                for out_id, schema in defn.output_schemas.items()
            },
        )
        for defn in viz.transform_registry.list_definitions()
    ]


class OpenSourceRequest(StrictFrozenModel):
    client_id: str = Field(min_length=1, max_length=128)
    pane_id: str = Field(min_length=1, max_length=128)
    subscription_key: str = Field(min_length=1, max_length=256)
    acquisition_token: str = Field(min_length=1, max_length=128)
    source_kind: str = Field(min_length=1, max_length=128)
    source_version: str | None = None
    params: dict[str, object] = Field(default_factory=dict)
    output_id: str = Field(default="raw", min_length=1, max_length=64)
    projection: ChannelProjectionSpec = Field(
        default_factory=lambda: ChannelProjectionSpec(
            channels="ALL", aggregationKind="multi_channel_independent"
        )
    )


@router.post("/sources/open", status_code=201, operation_id="open_registered_source")
async def open_registered_source(
    body: OpenSourceRequest, viz: Viz
) -> AcquireLeaseResponse:
    """Open (or share) any SourceProvider registered in SourceRegistry (F17)."""
    result = viz.leases.acquire_source_lease(
        client_id=body.client_id,
        pane_id=body.pane_id,
        subscription_key=body.subscription_key,
        acquisition_token=body.acquisition_token,
        source_kind=body.source_kind,
        source_version=body.source_version,
        params=dict(body.params),
        output_id=body.output_id,
        projection=body.projection,
    )
    return AcquireLeaseResponse(
        lease_id=result.lease_id,
        stream_output_key=result.stream_output_key,
        output_id=result.output_ids[0],
        stream_epoch=result.stream_epoch,
        initial_slot_state=result.initial_slot_state,
    )


@router.post("/leases", status_code=201, operation_id="acquire_stream_lease")
async def acquire_stream_lease(
    body: AcquireLeaseRequest, viz: Viz
) -> AcquireLeaseResponse:
    """Acquire an independent consumer lease on any Live/Replay/Derived output."""
    result = viz.leases.acquire_direct_lease(
        client_id=body.client_id,
        pane_id=body.pane_id,
        subscription_key=body.subscription_key,
        acquisition_token=body.acquisition_token,
        stream_output_key=body.stream_output_key,
        output_id=body.output_id,
        projection=body.projection,
    )
    return AcquireLeaseResponse(
        lease_id=result.lease_id,
        stream_output_key=result.stream_output_key,
        output_id=result.output_ids[0],
        stream_epoch=result.stream_epoch,
        initial_slot_state=result.initial_slot_state,
    )


@router.post("/replay", status_code=201, operation_id="create_replay_session")
async def create_replay_session(
    body: CreateReplayRequest, viz: Viz
) -> CreateReplayResponse:
    """Create an independent CaptureReplayInstance or join/create a PlaybackGroup."""
    result = viz.leases.acquire_replay_lease(
        client_id=body.client_id,
        pane_id=body.pane_id,
        subscription_key=body.subscription_key,
        acquisition_token=body.acquisition_token,
        capture_id=body.capture_id,
        group_id=body.group_id,
        member_offset_sec=float(body.member_offset_sec),
        start_seconds=float(body.start_seconds),
        end_seconds=(float(body.end_seconds) if body.end_seconds is not None else None),
        loop=body.loop,
        speed=float(body.speed),
    )
    return CreateReplayResponse(
        playback_id=result.playback_id or "",
        group_id=result.group_id,
        stream_output_key=result.stream_output_key,
        stream_epoch=result.stream_epoch,
        lease_id=result.lease_id,
    )


@router.patch("/replay/{playback_or_group_id}", operation_id="update_replay_session")
async def update_replay_session(
    playback_or_group_id: str, body: UpdateReplayRequest, viz: Viz
) -> UpdateReplayResponse:
    """Control play/pause/seek/restart/unlink on a replay instance or group."""
    payload = viz.leases.update_replay(
        playback_or_group_id,
        action=body.action,
        at_seconds=(float(body.at_seconds) if body.at_seconds is not None else None),
        loop=body.loop,
        speed=float(body.speed) if body.speed is not None else None,
    )
    return UpdateReplayResponse.model_validate(payload)


@router.post(
    "/transforms/instances",
    status_code=201,
    operation_id="create_transform_instance",
)
async def create_transform_instance(
    body: CreateTransformInstanceRequest, viz: Viz
) -> CreateTransformInstanceResponse:
    """Acquire or share a registered transform instance by canonical SharingKey."""
    bindings = {
        slot: TransformInputBinding(
            stream_output_key=item.stream_output_key,
            output_id=item.output_id,
            projection=item.projection,
        )
        for slot, item in body.input_bindings.items()
    }
    result = viz.leases.acquire_transform_lease(
        client_id=body.client_id,
        pane_id=body.pane_id,
        subscription_key=body.subscription_key,
        acquisition_token=body.acquisition_token,
        transform_id=body.transform_id,
        transform_version=body.transform_version,
        input_bindings=bindings,
        params=body.params,
    )
    return CreateTransformInstanceResponse(
        instance_key=result.instance_key or "",
        stream_output_key=result.stream_output_key,
        output_ids=result.output_ids,
        stream_epoch=result.stream_epoch,
        lease_id=result.lease_id,
    )


@router.delete(
    "/leases/{lease_id}",
    status_code=204,
    operation_id="release_visualization_lease",
)
async def release_visualization_lease(lease_id: str, viz: Viz) -> None:
    """Idempotently release a lease and recursively tear down unreferenced resources."""
    await viz.leases.release_lease(lease_id)


# --- Experiment CRUD / Duplicate / Export / Import ---


@router.get("/experiments", operation_id="list_visualization_experiments")
def list_visualization_experiments(viz: Viz) -> list[ExperimentSummary]:
    """List saved visualization experiment manifests (metadata only; zero raw EEG)."""
    return viz.experiments.list()


@router.post(
    "/experiments",
    status_code=201,
    operation_id="create_visualization_experiment",
)
def create_visualization_experiment(body: ExperimentSpec, viz: Viz) -> ExperimentRecord:
    """Validate logical experiment DAG and persist to SQLite (zero raw EEG)."""
    return viz.experiments.create(body)


@router.post(
    "/experiments/import",
    status_code=201,
    operation_id="import_visualization_experiment",
)
def import_visualization_experiment(body: ExperimentSpec, viz: Viz) -> ExperimentRecord:
    """Validate and import a portable versioned JSON experiment manifest."""
    return viz.experiments.create(body)


@router.get("/experiments/{experiment_id}", operation_id="get_visualization_experiment")
def get_visualization_experiment(experiment_id: str, viz: Viz) -> ExperimentRecord:
    """Load a saved experiment annotated with missing captures and marker drift."""
    return viz.experiments.get(experiment_id)


@router.put(
    "/experiments/{experiment_id}", operation_id="update_visualization_experiment"
)
def update_visualization_experiment(
    experiment_id: str, body: ExperimentSpec, viz: Viz
) -> ExperimentRecord:
    """Update a saved experiment (rejects overwriting newer unknown schema with 409)."""
    return viz.experiments.update(experiment_id, body)


@router.post(
    "/experiments/{experiment_id}/duplicate",
    status_code=201,
    operation_id="duplicate_visualization_experiment",
)
def duplicate_visualization_experiment(
    experiment_id: str,
    viz: Viz,
    body: DuplicateExperimentRequest | None = None,
) -> ExperimentRecord:
    """Duplicate an experiment with remapped logical IDs preserving sharing topology."""
    return viz.experiments.duplicate(
        experiment_id, new_name=body.name if body is not None else None
    )


@router.get(
    "/experiments/{experiment_id}/export",
    operation_id="export_visualization_experiment",
)
def export_visualization_experiment(experiment_id: str, viz: Viz) -> JSONResponse:
    """Download portable versioned JSON manifest (zero raw EEG or handles)."""
    exp_id, payload = viz.experiments.export_raw(experiment_id)
    return JSONResponse(
        content=payload,
        headers={
            "Content-Disposition": f'attachment; filename="{exp_id}-experiment.json"'
        },
    )


@router.delete(
    "/experiments/{experiment_id}",
    status_code=204,
    operation_id="delete_visualization_experiment",
)
def delete_visualization_experiment(experiment_id: str, viz: Viz) -> None:
    """Delete a saved experiment manifest without touching captures or recordings."""
    viz.experiments.delete(experiment_id)


# --- Lease-Bound Multiplexed WebSocket Stream ---


@router.websocket("/ws/{stream_output_key}", name="stream_visualization_output")
async def stream_visualization_output(
    websocket: WebSocket,
    stream_output_key: str,
    viz: Viz,
    lease_id: str = "",
    outputs: str = "",
) -> None:
    """Stream validated StreamEnvelopes with reset-before-data handshake."""
    await websocket.accept()
    requested = tuple(part.strip() for part in outputs.split(",") if part.strip())
    stop_event = asyncio.Event()

    async def _cancel_ws() -> None:
        stop_event.set()
        if websocket.application_state == WebSocketState.CONNECTED:
            with suppress(Exception):
                await websocket.close(code=1000, reason="Superseded or released")

    try:
        lease, _epoch, _state = await viz.leases.attach_websocket(
            lease_id, stream_output_key, requested, _cancel_ws
        )
    except VizNotFoundError as error:
        await websocket.close(code=WS_CLOSE_NOT_FOUND, reason=str(error))
        return
    except VizValidationError as error:
        await websocket.close(code=WS_CLOSE_VALIDATION, reason=str(error))
        return

    active_outputs = frozenset(requested or lease.output_ids)
    topic = viz.bus.topic(stream_output_key)
    sub = topic.subscribe(outputs=active_outputs)
    try:
        for out_id in sorted(active_outputs):
            handshake = viz.leases.initial_handshake_envelope(stream_output_key, out_id)
            await websocket.send_text(handshake.model_dump_json())
        await _pump_ws(websocket, sub, stop_event)
    except (WebSocketDisconnect, WebSocketDisconnected):
        pass
    except RuntimeError:
        if websocket.application_state != WebSocketState.DISCONNECTED:
            raise
    finally:
        topic.unsubscribe(sub.id)
        viz.leases.detach_websocket(lease.lease_id, _cancel_ws)


@router.post(
    "/captures/{capture_id}/sync-candidates",
    operation_id="detect_blink_sync_candidates",
)
def detect_blink_sync_candidates(
    capture_id: str,
    viz: Viz,
    body: DetectBlinkSyncRequest | None = None,
) -> BlinkSyncCandidatesResponse:
    """Run off-loop AF7+AF8 blink-peak detector returning unconfirmed candidates."""
    req = body or DetectBlinkSyncRequest()
    try:
        return detect_blink_candidates_for_capture(
            viz.acquisition.captures,
            capture_id,
            threshold_uv=float(req.threshold_uv),
            min_distance_sec=float(req.min_distance_sec),
        )
    except KeyError as error:
        raise VizNotFoundError(str(error)) from error
    except ValueError as error:
        raise VizValidationError(str(error)) from error


async def _ws_send_loop(
    websocket: WebSocket, sub: IsolatedSubscriber, stop_event: asyncio.Event
) -> None:
    while not stop_event.is_set():
        get_task = asyncio.create_task(sub.queue.get())
        stop_task = asyncio.create_task(stop_event.wait())
        try:
            done, _pending = await asyncio.wait(
                {get_task, stop_task}, return_when=asyncio.FIRST_COMPLETED
            )
        finally:
            for task in (get_task, stop_task):
                if not task.done():
                    task.cancel()
                    with suppress(asyncio.CancelledError):
                        await task
        if stop_task in done:
            return
        envelope = get_task.result()
        await websocket.send_text(envelope.model_dump_json())


async def _ws_recv_loop(websocket: WebSocket) -> None:
    async for _ in websocket.iter_text():
        pass


async def _pump_ws(
    websocket: WebSocket, sub: IsolatedSubscriber, stop_event: asyncio.Event
) -> None:
    tasks = {
        asyncio.create_task(_ws_send_loop(websocket, sub, stop_event)),
        asyncio.create_task(_ws_recv_loop(websocket)),
    }
    try:
        done, _ = await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
        for task in done:
            if not task.cancelled():
                task.result()
    finally:
        for task in tasks:
            if not task.done():
                task.cancel()
        with suppress(asyncio.CancelledError):
            await asyncio.gather(*tasks, return_exceptions=True)
