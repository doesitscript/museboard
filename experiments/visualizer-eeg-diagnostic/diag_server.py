"""Isolated FastAPI diagnostic server on 127.0.0.1:8002 for DOE-96.

Mounts ONLY on top of an isolated `.artifacts/doe-96-diag` snapshot and injects:
- RecordedLiveController (streaming recorded samples through AcquisitionService)
- TopicGateManager (silent hold or terminal injection on isolated bus topics)
- `/api/_diag/*` control and non-personal inspection endpoints

Production backend/app.py and scripts remain completely untouched.
"""

from __future__ import annotations

import argparse
import json
import os
import sys
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path
from time import monotonic
from typing import Literal

import uvicorn
from fastapi import APIRouter, FastAPI, HTTPException
from pydantic import BaseModel, ConfigDict, Field

THIS_DIR = Path(__file__).resolve().parent
REPO_ROOT = THIS_DIR.parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))
if str(THIS_DIR) not in sys.path:
    sys.path.insert(0, str(THIS_DIR))

from recorded_live_adapter import RecordedLiveController  # noqa: E402
from topic_gate import TopicGateManager  # noqa: E402

from backend.app import create_app  # noqa: E402
from backend.visualization.api import VisualizationService  # noqa: E402


class LiveConfigureRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    capture_alias: str | None = None
    start_seconds: float | None = Field(default=None, ge=0.0)
    end_seconds: float | None = Field(default=None, ge=0.0)
    speed: float | None = Field(default=None, gt=0.0, le=4.0)
    loop: bool | None = None
    start_held: bool | None = None
    swap_af_channels: bool | None = None


class LiveErrorRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    message: str = Field(
        default="diag_injected_live_error", min_length=1, max_length=200
    )


class TopicTerminateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    terminal_kind: Literal["ended", "error", "gapped"] = "ended"
    reason: str = Field(default="capture_eof", min_length=1, max_length=120)


def _status_snapshot(
    viz: VisualizationService,
    controller: RecordedLiveController,
    gate_manager: TopicGateManager,
) -> dict[str, object]:
    """Non-personal counters from the diagnostic instance's current graph."""
    leases = [
        {
            "lease_id": lease.lease_id,
            "pane_id": lease.tuple_key[1] if lease.tuple_key else None,
            "subscription_key": lease.tuple_key[2] if lease.tuple_key else None,
            "stream_output_key": lease.stream_output_key,
            "resource_kind": lease.resource_kind,
            "output_ids": list(lease.output_ids),
        }
        for lease in viz.leases._leases.values()
        if not lease.is_internal
    ]
    transforms = [
        {
            "stream_output_key": tx.stream_output_key,
            "transform_id": tx.transform_id,
            "output_ids": list(tx.output_ids),
            "upstream_keys": list(tx.upstream_keys),
            "processor_epoch": tx.runner.processor_epoch,
            "processor_drop_count": tx.runner.processor_drop_count,
            "processor_pending_count": tx.runner.pending_count,
            "dependency_epochs": dict(tx.runner.dependency_epochs),
            # Counts only: never expose buffered personal signal values.
            "buffered_samples": {
                name: len(getattr(tx.runner._processor, name, ()))
                for name in ("_indep_a", "_indep_b", "_paired_a", "_paired_b")
            },
        }
        for tx in viz.leases._transforms.values()
    ]
    return {
        "server_now_ms": round(monotonic() * 1000.0, 3),
        "live_adapter": controller.stats(),
        "topics": gate_manager.snapshot(),
        "leases": leases,
        "transforms": transforms,
        "active_source_count": len(viz.leases._source_streams)
        + len(viz.leases._replays),
    }


def _register_live_routes(
    router: APIRouter, controller: RecordedLiveController
) -> None:
    """Mount recorded-adapter controls on the isolated diagnostic router."""

    @router.post("/live/configure")
    async def configure_live(payload: LiveConfigureRequest) -> dict[str, object]:
        try:
            return controller.configure(**payload.model_dump(exclude_unset=True))
        except KeyError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc

    @router.post("/live/hold")
    async def hold_live() -> dict[str, object]:
        return controller.hold_silent()

    @router.post("/live/resume")
    async def resume_live() -> dict[str, object]:
        return controller.resume()

    @router.post("/live/disconnect")
    async def disconnect_live() -> dict[str, object]:
        return controller.trigger_disconnect()

    @router.post("/live/error")
    async def error_live(payload: LiveErrorRequest | None = None) -> dict[str, object]:
        message = payload.message if payload is not None else "diag_injected_live_error"
        return controller.trigger_error(message)


def _register_topic_routes(router: APIRouter, gate_manager: TopicGateManager) -> None:
    """Keep topic mutations on the event loop that owns transform listeners."""

    @router.post("/topic/{stream_output_key:path}/hold")
    async def hold_topic(stream_output_key: str) -> dict[str, object]:
        try:
            return gate_manager.hold_silent(stream_output_key).to_dict()
        except KeyError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc

    @router.post("/topic/{stream_output_key:path}/terminate")
    async def terminate_topic(
        stream_output_key: str, payload: TopicTerminateRequest | None = None
    ) -> dict[str, object]:
        req = payload or TopicTerminateRequest()
        try:
            return gate_manager.terminate(
                stream_output_key,
                terminal_kind=req.terminal_kind,
                reason=req.reason,
            ).to_dict()
        except KeyError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc

    @router.post("/topic/{stream_output_key:path}/resume")
    async def resume_topic(stream_output_key: str) -> dict[str, object]:
        return gate_manager.resume(stream_output_key).to_dict()

    @router.post("/reset_gates")
    async def reset_gates() -> dict[str, object]:
        gate_manager.clear_all()
        return {"status": "ok"}


def build_diag_app(snapshot_dir: Path) -> FastAPI:
    os.environ["MUSEBOARD_ENABLE_VISUALIZATION"] = "1"
    resolved = snapshot_dir.resolve()
    manifest_path = resolved / "manifest.json"
    if not manifest_path.exists():
        raise FileNotFoundError(
            f"Missing snapshot manifest: {manifest_path}. "
            "Run prepare_isolated_snapshot.py first."
        )
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    db_path = Path(manifest["db_path"])
    recordings_dir = db_path.parent / "recordings"
    capture_dirs = {
        alias: recordings_dir / str(info["capture_id"])
        for alias, info in manifest["captures"].items()
    }

    controller = RecordedLiveController(capture_dirs)
    gate_manager = TopicGateManager()

    app = create_app(
        root=resolved,
        database=db_path,
        adapter_factory=controller.create_adapter,
    )
    app.state.diag_controller = controller
    app.state.diag_gate_manager = gate_manager
    app.state.diag_manifest = manifest

    base_lifespan = app.router.lifespan_context

    @asynccontextmanager
    async def diag_lifespan(application: FastAPI) -> AsyncIterator[None]:
        async with base_lifespan(application):
            viz: VisualizationService = application.state.visualization_service
            gate_manager.install(viz.bus)
            yield

    app.router.lifespan_context = diag_lifespan

    diag_router = APIRouter(prefix="/api/_diag", tags=["diagnostic"])

    @diag_router.get("/manifest")
    def get_manifest() -> dict[str, object]:
        return manifest

    @diag_router.get("/status")
    def get_status() -> dict[str, object]:
        viz: VisualizationService = app.state.visualization_service
        return _status_snapshot(viz, controller, gate_manager)

    _register_live_routes(diag_router, controller)
    _register_topic_routes(diag_router, gate_manager)

    app.include_router(diag_router)
    return app


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--snapshot-dir", type=Path, default=Path(".artifacts/doe-96-diag")
    )
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8002)
    args = parser.parse_args()
    app = build_diag_app(args.snapshot_dir)
    uvicorn.run(app, host=args.host, port=args.port, log_level="warning")


if __name__ == "__main__":
    main()
