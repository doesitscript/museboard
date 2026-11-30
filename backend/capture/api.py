"""Dashboard recording/annotation endpoints and streaming offline exports.

Capability: activity capture. First-party HTTP boundary for manager.py.
Related: frontend/src/api.ts, capture-types.ts, capture-decode.ts and CapturePanel.
Run/source/replacement map: docs/CAPABILITY-MAP.md#activity-capture.
"""

from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, ConfigDict, Field

from backend.acquisition.service import AcquisitionService
from backend.capture.manager import CaptureManager
from backend.capture.models import (
    Capture,
    CaptureError,
    Marker,
    MarkerInput,
    MarkerUpdate,
)
from backend.capture.samples import chunk_rows

router = APIRouter(prefix="/api/captures")


def service(request: Request) -> AcquisitionService:
    current = request.app.state.acquisition_service
    if not isinstance(current, AcquisitionService):
        raise RuntimeError("Capture service is unavailable.")
    return current


def manager(
    current: Annotated[AcquisitionService, Depends(service)],
) -> CaptureManager:
    return current.captures


Service = Annotated[AcquisitionService, Depends(service)]
Manager = Annotated[CaptureManager, Depends(manager)]


class StartCapture(BaseModel):
    model_config = ConfigDict(extra="forbid")
    run_id: str = Field(min_length=1, max_length=100)
    mode: Literal["continuous", "range"] = "continuous"


@router.get("", operation_id="list_captures")
def list_captures(captures: Manager) -> list[Capture]:
    """List recordings without reading or transmitting sensor values."""
    return captures.list()


@router.post("", status_code=201, operation_id="start_capture")
async def start_capture(body: StartCapture, current: Service) -> Capture:
    """Opt in to recording the current connected session without reconnecting."""
    return await current.start_capture(body.run_id, mode=body.mode)


@router.get("/{capture_id}", operation_id="get_capture")
def get_capture(capture_id: str, captures: Manager) -> Capture:
    """Return saved state and the writer's current sample count."""
    return captures.get(capture_id)


@router.post("/{capture_id}/stop", operation_id="stop_capture")
def stop_capture(capture_id: str, captures: Manager) -> Capture:
    """Flush and stop recording while leaving the hardware session running."""
    return captures.stop(capture_id)


@router.get("/{capture_id}/markers", operation_id="list_capture_markers")
def markers(capture_id: str, captures: Manager) -> list[Marker]:
    """List point/range markers, including original time and edit history."""
    return captures.markers(capture_id)


@router.post(
    "/{capture_id}/markers", status_code=201, operation_id="add_capture_marker"
)
def add_marker(capture_id: str, body: MarkerInput, captures: Manager) -> Marker:
    """Mark a click or an explicitly supplied retrospective recording offset."""
    return captures.add_marker(capture_id, body)


@router.patch("/{capture_id}/markers/{marker_id}", operation_id="edit_capture_marker")
def edit_marker(
    capture_id: str, marker_id: str, body: MarkerUpdate, captures: Manager
) -> Marker:
    """Correct a label/time while retaining the original and prior revisions."""
    return captures.edit_marker(capture_id, marker_id, body)


@router.get("/{capture_id}/manifest", operation_id="capture_manifest")
def manifest(capture_id: str, captures: Manager) -> dict[str, object]:
    """Export source, clock/contact limitations, markers and recording state."""
    return captures.manifest(capture_id)


@router.get("/{capture_id}/{kind}.csv", operation_id="capture_csv")
def export_csv(
    capture_id: str, kind: Literal["samples", "markers"], captures: Manager
) -> StreamingResponse:
    """Stream a CSV without loading an entire biosignal recording into memory."""
    capture = captures.get(capture_id)
    if kind == "samples" and capture.status == "recording":
        raise CaptureError("Stop recording before exporting samples.")
    if kind == "samples":
        captures.ensure_exportable(capture_id)
    rows = (
        captures.samples_csv(capture_id)
        if kind == "samples"
        else captures.markers_csv(capture_id)
    )
    return StreamingResponse(
        chunk_rows(rows),
        media_type="text/csv",
        headers={
            "Content-Disposition": f'attachment; filename="{capture.id}-{kind}.csv"'
        },
    )


@router.get("/{capture_id}/ranges/{range_id}.csv", operation_id="capture_range_csv")
def range_csv(capture_id: str, range_id: str, captures: Manager) -> StreamingResponse:
    """Extract only an explicitly bounded interval using the file offset index."""
    capture, _, _ = captures.range_bounds(capture_id, range_id)
    return StreamingResponse(
        chunk_rows(captures.range_csv(capture.id, range_id)),
        media_type="text/csv",
        headers={
            "Content-Disposition": f'attachment; filename="{capture.id}-{range_id}.csv"'
        },
    )
