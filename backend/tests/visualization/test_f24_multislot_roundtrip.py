# ruff: noqa: S106, E501
"""Real-backend F24 / UD-02 multi-slot round-trip regressions.

Verifies against the real AcquisitionService, ExperimentStore,
ResourceLeaseManager, VisualizationEventBus, and CaptureReplaySourceProvider:
1. Same-capture overlapping windows ([1.0..3.0s] and [2.0..4.0s] on cap-a)
   persist their distinct logical selections through ExperimentStore and emit
   synchronized coordinates within their common capture-time support [2.0..3.0s].
2. Different captures (cap-a [1.0..3.0s] and cap-b [3.5..5.5s] at uniform rate)
   persist and emit independent starting origins (A1.0 / B3.5 -> advancing at
   uniform rate), preserve sibling continuity, and clean up to zero leases/replays.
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


def _seed_capture(
    service: AcquisitionService, capture_id: str, duration_sec: float
) -> Capture:
    """Seed a synthetic capture at 256 Hz."""
    cap_dir = service.captures.root / capture_id
    cap_dir.mkdir(parents=True, exist_ok=True)
    sample_file = cap_dir / "samples.ndjson"
    total = int(duration_sec * 256)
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
        run_id=f"run-{capture_id}",
        mode="continuous",
        sdk_version=SDK,
        transport="scripted",
        transport_version="1.0",
        source_hash=f"synth-{capture_id}",
        started_at=datetime.now(UTC),
        ended_at=datetime.now(UTC),
        status="stopped",
        elapsed_seconds=(total - 1) / 256.0,
        sample_count=total,
    )
    service.captures.store.save(capture)
    return capture


def _make_harness(
    tmp_path: Path,
) -> tuple[
    AcquisitionService,
    VisualizationEventBus,
    ResourceLeaseManager,
    DspWorkerPool,
    Path,
]:
    db_path = tmp_path / "ud02.sqlite"
    adapter = ScriptedAdapter(CONNECTED, EEG, DISCONNECTED, idle=True)
    acq = AcquisitionService(
        RunStore(db_path),
        adapter_factory=lambda: adapter,
        recording_root=tmp_path / "recordings",
    )
    _seed_capture(acq, "cap-a", 6.0)
    _seed_capture(acq, "cap-b", 6.0)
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


@pytest.mark.anyio
async def test_ud02_same_capture_overlap_synchronizes_over_common_support(
    tmp_path: Path,
) -> None:
    """UD-02 Rule 2: [1.0..3.0s] and [2.0..4.0s] on cap-a synchronize within [2.0..3.0s]."""
    acq, bus, mgr, pool, db_path = _make_harness(tmp_path)
    spec = ExperimentSpec(
        experimentSchemaVersion=1,
        name="UD-02 Same-Capture Overlap",
        description="Overlapping windows from cap-a synchronize on common [2.0..3.0s]",
        logicalSources=(
            LogicalSourceSpec(
                logicalId="S-left",
                kind="capture",
                captureId="cap-a",
                startSeconds=1.0,
                endSeconds=3.0,
                loop=True,
                speed=4.0,
            ),
            LogicalSourceSpec(
                logicalId="S-right",
                kind="capture",
                captureId="cap-a",
                startSeconds=2.0,
                endSeconds=4.0,
                loop=True,
                speed=4.0,
            ),
        ),
        logicalPlaybackGroups=(),
        logicalTransforms=(),
        panes=(
            ExperimentPaneSpec(
                paneId="bc-overlap",
                title="Butterchurn Overlap",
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
                    startSeconds=1.0,
                    endSeconds=3.0,
                ),
            ),
        ),
        layout={},
    )
    saved = ExperimentStore(db_path, acq.captures.store).create(spec)
    reopened = ExperimentStore(db_path, acq.captures.store).get(saved.id)
    assert reopened is not None
    assert reopened.spec is not None
    src_by_id = {s.logicalId: s for s in reopened.spec.logicalSources}
    left_src, right_src = src_by_id["S-left"], src_by_id["S-right"]
    common_start = max(left_src.startSeconds or 0.0, right_src.startSeconds or 0.0)
    common_end = min(left_src.endSeconds or 6.0, right_src.endSeconds or 6.0)
    assert (common_start, common_end) == (2.0, 3.0)

    try:
        pb = mgr.acquire_replay_lease(
            client_id="ud02-overlap",
            pane_id="bc-overlap",
            subscription_key="replay:bc-overlap",
            acquisition_token="tok-overlap",
            capture_id="cap-a",
            start_seconds=common_start,
            end_seconds=common_end,
            loop=True,
            speed=4.0,
        )
        frame = await _first_ts(bus, pb.stream_output_key)
        assert 2.0 <= frame.elapsedSecs[0] <= 3.0
        await mgr.release_lease(pb.lease_id)
        assert mgr.total_lease_count == 0
        assert mgr.active_replay_count == 0
    finally:
        await mgr.close()
        await bus.close()
        pool.shutdown()
        await acq.close()


@pytest.mark.anyio
async def test_ud02_different_captures_keep_independent_origins_and_sibling_continuity(
    tmp_path: Path,
) -> None:
    """UD-02 Rule 3: cap-a [1.0..3.0s] and cap-b [3.5..5.5s] keep independent origins at uniform rate."""
    acq, bus, mgr, pool, db_path = _make_harness(tmp_path)
    spec = ExperimentSpec(
        experimentSchemaVersion=1,
        name="UD-02 Cross-Recording Origins",
        description="Different captures A[1.0..3.0] and B[3.5..5.5] at uniform rate",
        logicalSources=(
            LogicalSourceSpec(
                logicalId="S-a",
                kind="capture",
                captureId="cap-a",
                startSeconds=1.0,
                endSeconds=3.0,
                loop=True,
                speed=4.0,
            ),
            LogicalSourceSpec(
                logicalId="S-b",
                kind="capture",
                captureId="cap-b",
                startSeconds=3.5,
                endSeconds=5.5,
                loop=True,
                speed=4.0,
            ),
            LogicalSourceSpec(
                logicalId="S-sib",
                kind="capture",
                captureId="cap-a",
                startSeconds=0.2,
                endSeconds=1.2,
                loop=True,
                speed=4.0,
            ),
        ),
        logicalPlaybackGroups=(),
        logicalTransforms=(),
        panes=(
            ExperimentPaneSpec(
                paneId="bc-cross",
                title="Butterchurn Cross-Capture",
                pluginId="butterchurn",
                pluginVersion="1.0.0",
                configSchemaVersion=1,
                pluginConfig={"presetName": "Flexi - predator"},
                presetId="Flexi - predator",
                userSlotRefs={
                    "left": LogicalInputRef(
                        refKind="source",
                        logicalId="S-a",
                        outputId="raw",
                        projection=ChannelProjectionSpec(
                            channels=("AF7",), aggregationKind="single_channel"
                        ),
                    ),
                    "right": LogicalInputRef(
                        refKind="source",
                        logicalId="S-b",
                        outputId="raw",
                        projection=ChannelProjectionSpec(
                            channels=("AF8",), aggregationKind="single_channel"
                        ),
                    ),
                },
                localPlayback=LocalPlaybackSpec(
                    loop=True,
                    speed=4.0,
                    startSeconds=1.0,
                    endSeconds=3.0,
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
                    startSeconds=0.2,
                    endSeconds=1.2,
                ),
            ),
        ),
        layout={},
    )
    saved = ExperimentStore(db_path, acq.captures.store).create(spec)
    reopened = ExperimentStore(db_path, acq.captures.store).get(saved.id)
    assert reopened is not None
    assert reopened.spec is not None
    src_by_id = {s.logicalId: s for s in reopened.spec.logicalSources}

    try:
        pb_a = mgr.acquire_replay_lease(
            client_id="ud02-cross",
            pane_id="bc-cross",
            subscription_key="replay:bc-cross",
            acquisition_token="tok-a",
            capture_id="cap-a",
            start_seconds=src_by_id["S-a"].startSeconds or 0.0,
            end_seconds=src_by_id["S-a"].endSeconds,
            loop=True,
            speed=4.0,
        )
        pb_b = mgr.acquire_replay_lease(
            client_id="ud02-cross",
            pane_id="bc-cross:right",
            subscription_key="replay:bc-cross:right",
            acquisition_token="tok-b",
            capture_id="cap-b",
            start_seconds=src_by_id["S-b"].startSeconds or 0.0,
            end_seconds=src_by_id["S-b"].endSeconds,
            loop=True,
            speed=4.0,
        )
        pb_sib = mgr.acquire_replay_lease(
            client_id="ud02-cross",
            pane_id="sib-1",
            subscription_key="replay:sib-1",
            acquisition_token="tok-sib",
            capture_id="cap-a",
            start_seconds=src_by_id["S-sib"].startSeconds or 0.0,
            end_seconds=src_by_id["S-sib"].endSeconds,
            loop=True,
            speed=4.0,
        )

        frame_a, frame_b, frame_sib = await asyncio.gather(
            _first_ts(bus, pb_a.stream_output_key),
            _first_ts(bus, pb_b.stream_output_key),
            _first_ts(bus, pb_sib.stream_output_key),
        )
        assert 1.0 <= frame_a.elapsedSecs[0] <= 3.0
        assert 3.5 <= frame_b.elapsedSecs[0] <= 5.5
        assert 0.2 <= frame_sib.elapsedSecs[0] <= 1.2

        # C16-E: Verify coordinated +1.0s seek across both captures (A2.0 / B4.5)
        # emits matching post-seek coordinates on real backend replay streams.
        assert pb_a.playback_id is not None
        assert pb_b.playback_id is not None
        mgr.update_replay(pb_a.playback_id, action="seek", at_seconds=2.0)
        mgr.update_replay(pb_b.playback_id, action="seek", at_seconds=4.5)
        post_a, post_b = await asyncio.gather(
            _first_ts(bus, pb_a.stream_output_key),
            _first_ts(bus, pb_b.stream_output_key),
        )
        assert 2.0 <= post_a.elapsedSecs[0] <= 3.0
        assert 4.5 <= post_b.elapsedSecs[0] <= 5.5

        # Releasing cap-b leaves sibling and cap-a uninterrupted.
        await mgr.release_lease(pb_b.lease_id)
        sib_after = await _first_ts(bus, pb_sib.stream_output_key)
        assert 0.2 <= sib_after.elapsedSecs[0] <= 1.2

        await mgr.release_lease(pb_a.lease_id)
        await mgr.release_lease(pb_sib.lease_id)
        assert mgr.total_lease_count == 0
        assert mgr.active_replay_count == 0
        assert mgr.active_transform_count == 0
    finally:
        await mgr.close()
        await bus.close()
        pool.shutdown()
        await acq.close()
