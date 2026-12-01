# ruff: noqa: S106, E501
"""Real-backend C14-A / F24 multi-slot round-trip regression.

Verifies against the real AcquisitionService, ExperimentStore,
ResourceLeaseManager, VisualizationEventBus, and CaptureReplaySourceProvider:
- A saved Butterchurn ExperimentSpec referencing two distinct windows of the
  SAME capture (left: [0.0..1.5s, loop=True, speed=4.0, AF7], right:
  [3.0..4.5s, loop=False, speed=2.0, AF8]) plus a sibling raw-stream pane
  persists across complete store teardown/reopen.
- Reopening creates distinct backend replay readers emitting coordinates in
  their respective windows (0.0 <= left < 1.5, 3.0 <= right <= 4.5, 1.8 <= sib <= 2.6).
- Releasing one slot preserves sibling continuity, and full cleanup reaches
  zero leases and zero active replay outputs.
"""

from __future__ import annotations

import asyncio
import math
from datetime import UTC, datetime
from pathlib import Path

import pytest

from backend.acquisition.protocol import EegEvent
from backend.acquisition.service import AcquisitionService
from backend.acquisition.store import RunStore
from backend.capture.models import Capture
from backend.capture.samples import SampleRow
from backend.tests.acquisition.session_fixtures import (
    CONNECTED,
    DISCONNECTED,
    EEG,
    SDK,
    ScriptedAdapter,
)
from backend.visualization.contracts import (
    ChannelProjectionSpec,
    DataEnvelope,
    ExperimentPaneSpec,
    ExperimentSpec,
    LocalPlaybackSpec,
    LogicalInputRef,
    LogicalSourceSpec,
    TimeSeriesFrame,
)
from backend.visualization.event_bus import VisualizationEventBus
from backend.visualization.experiment_store import ExperimentStore
from backend.visualization.leases import ResourceLeaseManager
from backend.visualization.registry import SourceRegistry, TransformRegistry
from backend.visualization.sources import (
    CaptureReplaySourceProvider,
    LiveSourceProvider,
)
from backend.visualization.worker_pool import DspWorkerPool


def _seed_two_window_capture(service: AcquisitionService, capture_id: str) -> Capture:
    """Seed a 5.0 s synthetic capture at 256 Hz."""
    cap_dir = service.captures.root / capture_id
    cap_dir.mkdir(parents=True, exist_ok=True)
    sample_file = cap_dir / "samples.ndjson"
    total = int(5.0 * 256)
    with sample_file.open("w", encoding="utf-8") as handle:
        for i in range(total):
            t = i / 256.0
            row = SampleRow(
                elapsed_seconds=round(t, 6),
                event=EegEvent(
                    schema_version=1,
                    sdk_version=SDK,
                    sequence=i,
                    type="eeg",
                    timestamp_us=round(t * 1_000_000),
                    timestamp_source="sample-relative",
                    channels=["TP9", "AF7", "AF8", "TP10"],
                    values=[
                        10.0 * math.sin(math.tau * 6.0 * t),
                        25.0 * math.sin(math.tau * 10.0 * t),
                        35.0 * math.sin(math.tau * 20.0 * t),
                        12.0 * math.sin(math.tau * 12.0 * t),
                    ],
                ),
            )
            handle.write(row.model_dump_json() + "\n")
    capture = Capture(
        id=capture_id,
        run_id="run-c14a",
        mode="continuous",
        sdk_version=SDK,
        transport="scripted",
        transport_version="1.0",
        source_hash="synth-c14a",
        started_at=datetime.now(UTC),
        ended_at=datetime.now(UTC),
        status="stopped",
        elapsed_seconds=(total - 1) / 256.0,
        sample_count=total,
    )
    service.captures.store.save(capture)
    return capture


def _c14a_spec(capture_id: str) -> ExperimentSpec:
    return ExperimentSpec(
        experimentSchemaVersion=1,
        name="C14-A Backend Multi-Slot",
        description="Two distinct windows of the same capture on one Butterchurn pane",
        logicalSources=(
            LogicalSourceSpec(
                logicalId="S-left",
                kind="capture",
                captureId=capture_id,
                startSeconds=0.0,
                endSeconds=1.5,
                loop=True,
                speed=4.0,
            ),
            LogicalSourceSpec(
                logicalId="S-right",
                kind="capture",
                captureId=capture_id,
                startSeconds=3.0,
                endSeconds=4.5,
                loop=False,
                speed=2.0,
            ),
            LogicalSourceSpec(
                logicalId="S-sib",
                kind="capture",
                captureId=capture_id,
                startSeconds=1.8,
                endSeconds=2.6,
                loop=True,
                speed=4.0,
            ),
        ),
        logicalPlaybackGroups=(),
        logicalTransforms=(),
        panes=(
            ExperimentPaneSpec(
                paneId="bc-1",
                title="Butterchurn Dual Window",
                pluginId="butterchurn",
                pluginVersion="1.0.0",
                configSchemaVersion=1,
                pluginConfig={"presetName": "Flexi - predator"},
                presetId="Flexi - predator",
                userSlotRefs={
                    "left": LogicalInputRef(
                        refKind="source",
                        logicalId="S-left",
                        outputId="raw",
                        projection=ChannelProjectionSpec(
                            channels=("AF7",), aggregationKind="single_channel"
                        ),
                    ),
                    "right": LogicalInputRef(
                        refKind="source",
                        logicalId="S-right",
                        outputId="raw",
                        projection=ChannelProjectionSpec(
                            channels=("AF8",), aggregationKind="single_channel"
                        ),
                    ),
                },
                localPlayback=LocalPlaybackSpec(
                    loop=True,
                    speed=4.0,
                    startSeconds=0.0,
                    endSeconds=1.5,
                ),
            ),
            ExperimentPaneSpec(
                paneId="sib-1",
                title="Sibling Raw",
                pluginId="raw-stream",
                pluginVersion="1.0.0",
                configSchemaVersion=1,
                pluginConfig={},
                userSlotRefs={
                    "signal": LogicalInputRef(
                        refKind="source",
                        logicalId="S-sib",
                        outputId="raw",
                        projection=ChannelProjectionSpec(
                            channels="ALL",
                            aggregationKind="multi_channel_independent",
                        ),
                    )
                },
                localPlayback=LocalPlaybackSpec(
                    loop=True,
                    speed=4.0,
                    startSeconds=1.8,
                    endSeconds=2.6,
                ),
            ),
        ),
        layout={},
    )


async def _first_ts(bus: VisualizationEventBus, stream_key: str) -> TimeSeriesFrame:
    sub = bus.topic(stream_key).subscribe(outputs=frozenset({"raw"}))
    try:
        for _ in range(120):
            try:
                env = await asyncio.wait_for(sub.queue.get(), timeout=0.05)
            except TimeoutError:
                continue
            if isinstance(env, DataEnvelope) and isinstance(
                env.payload, TimeSeriesFrame
            ):
                return env.payload
    finally:
        bus.topic(stream_key).unsubscribe(sub.id)
    raise AssertionError(f"Did not receive TimeSeriesFrame on {stream_key}")


def _make_c14a_harness(
    tmp_path: Path, capture_id: str
) -> tuple[
    AcquisitionService,
    VisualizationEventBus,
    ResourceLeaseManager,
    DspWorkerPool,
    Path,
]:
    db_path = tmp_path / "c14a.sqlite"
    adapter = ScriptedAdapter(CONNECTED, EEG, DISCONNECTED, idle=True)
    acq = AcquisitionService(
        RunStore(db_path),
        adapter_factory=lambda: adapter,
        recording_root=tmp_path / "recordings",
    )
    _seed_two_window_capture(acq, capture_id)
    bus = VisualizationEventBus()
    src_reg = SourceRegistry()
    src_reg.register(LiveSourceProvider(bus))
    src_reg.register(CaptureReplaySourceProvider(acq.captures, bus))
    pool = DspWorkerPool(max_workers=2)
    mgr = ResourceLeaseManager(
        acquisition=acq,
        bus=bus,
        source_registry=src_reg,
        transform_registry=TransformRegistry(),
        worker_pool=pool,
    )
    return acq, bus, mgr, pool, db_path


@pytest.mark.anyio
async def test_f24_c14a_distinct_same_capture_slots_emit_distinct_coordinates(
    tmp_path: Path,
) -> None:
    capture_id = "cap-c14a"
    acq, bus, mgr, pool, db_path = _make_c14a_harness(tmp_path, capture_id)

    exp_store = ExperimentStore(db_path, acq.captures.store)
    saved = exp_store.create(_c14a_spec(capture_id))
    reopened = ExperimentStore(db_path, acq.captures.store).get(saved.id)
    assert reopened is not None
    assert reopened.spec is not None

    src_by_id = {s.logicalId: s for s in reopened.spec.logicalSources}
    bc_pane = next(p for p in reopened.spec.panes if p.paneId == "bc-1")
    left_ref = bc_pane.userSlotRefs["left"]
    right_ref = bc_pane.userSlotRefs["right"]
    assert left_ref is not None
    assert right_ref is not None
    assert left_ref.logicalId != right_ref.logicalId

    left_src = src_by_id[left_ref.logicalId]
    right_src = src_by_id[right_ref.logicalId]
    sib_src = src_by_id["S-sib"]
    assert (
        left_src.startSeconds,
        left_src.endSeconds,
        left_src.loop,
        left_src.speed,
    ) == (0.0, 1.5, True, 4.0)
    assert (
        right_src.startSeconds,
        right_src.endSeconds,
        right_src.loop,
        right_src.speed,
    ) == (3.0, 4.5, False, 2.0)

    try:
        pb_left = mgr.acquire_replay_lease(
            client_id="c14a-test",
            pane_id="bc-1",
            subscription_key="replay:bc-1",
            acquisition_token="tok-left",
            capture_id=capture_id,
            start_seconds=left_src.startSeconds or 0.0,
            end_seconds=left_src.endSeconds,
            loop=bool(left_src.loop),
            speed=float(left_src.speed or 1.0),
        )
        pb_right = mgr.acquire_replay_lease(
            client_id="c14a-test",
            pane_id="bc-1:right",
            subscription_key="replay:bc-1:right",
            acquisition_token="tok-right",
            capture_id=capture_id,
            start_seconds=right_src.startSeconds or 0.0,
            end_seconds=right_src.endSeconds,
            loop=bool(right_src.loop),
            speed=float(right_src.speed or 1.0),
        )
        pb_sib = mgr.acquire_replay_lease(
            client_id="c14a-test",
            pane_id="sib-1",
            subscription_key="replay:sib-1",
            acquisition_token="tok-sib",
            capture_id=capture_id,
            start_seconds=sib_src.startSeconds or 0.0,
            end_seconds=sib_src.endSeconds,
            loop=bool(sib_src.loop),
            speed=float(sib_src.speed or 1.0),
        )

        assert pb_left.stream_output_key != pb_right.stream_output_key
        left_frame, right_frame, sib_frame = await asyncio.gather(
            _first_ts(bus, pb_left.stream_output_key),
            _first_ts(bus, pb_right.stream_output_key),
            _first_ts(bus, pb_sib.stream_output_key),
        )
        assert 0.0 <= left_frame.elapsedSecs[0] < 1.5
        assert 3.0 <= right_frame.elapsedSecs[0] <= 4.5
        assert 1.8 <= sib_frame.elapsedSecs[0] <= 2.6

        # Releasing right leaves left and sibling streaming uninterrupted.
        await mgr.release_lease(pb_right.lease_id)
        sib_after = await _first_ts(bus, pb_sib.stream_output_key)
        assert 1.8 <= sib_after.elapsedSecs[0] <= 2.6

        # Full cleanup reaches zero active leases and zero replay outputs.
        await mgr.release_lease(pb_left.lease_id)
        await mgr.release_lease(pb_sib.lease_id)
        assert mgr.total_lease_count == 0
        assert mgr.active_replay_count == 0
        assert mgr.active_transform_count == 0
    finally:
        await mgr.close()
        await bus.close()
        pool.shutdown()
        await acq.close()
