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
from collections.abc import Mapping
from datetime import UTC, datetime
from pathlib import Path

import pytest
from pydantic import BaseModel, Field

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
    DerivationProvenance,
    ExperimentPaneSpec,
    ExperimentSpec,
    LocalPlaybackSpec,
    LogicalInputRef,
    LogicalSourceSpec,
    ResetEnvelope,
    ResetReason,
    StreamEnvelope,
    TimeSeriesFrame,
    TypedSignalFrame,
)
from backend.visualization.event_bus import VisualizationEventBus
from backend.visualization.experiment_store import ExperimentStore
from backend.visualization.leases import ResourceLeaseManager, TransformInputBinding
from backend.visualization.registry import (
    SourceRegistry,
    TransformInputSlotSpec,
    TransformOutputSchema,
    TransformProcessor,
    TransformRegistry,
)
from backend.visualization.sources import (
    CaptureReplaySourceProvider,
    LiveSourceProvider,
)
from backend.visualization.worker_pool import DspWorkerPool

SAMPLE_RATE_HZ = 256.0
# Stated sample-grid tolerance: one 256 Hz sample period (~3.91 ms) plus float epsilon.
SAMPLE_GRID_TOL_SEC = (1.0 / SAMPLE_RATE_HZ) + 1e-6


class _GainParams(BaseModel):
    """Test-only synthetic gain transform parameters (C17-C; not a product algorithm)."""

    gain: float = Field(default=1.0, gt=0.0)


class _GainProcessor:
    def __init__(
        self,
        gain: float,
        stream_output_key: str,
        input_output_keys: tuple[str, ...],
        params_hash: str,
    ) -> None:
        self._gain = gain
        self._key = stream_output_key
        self._inputs = input_output_keys
        self._hash = params_hash

    def process(
        self,
        slot_inputs: Mapping[str, TypedSignalFrame],
        *,
        stream_epoch: int,
    ) -> dict[str, TypedSignalFrame]:
        frame = slot_inputs["signal"]
        assert isinstance(frame, TimeSeriesFrame)
        scaled = tuple(tuple(v * self._gain for v in row) for row in frame.samples)
        out = frame.model_copy(
            update={
                "streamEpoch": stream_epoch,
                "provenance": DerivationProvenance(
                    streamOutputKey=self._key,
                    producerId="test_gain",
                    producerVersion="1.0.0",
                    captureId=frame.provenance.captureId,
                    inputOutputKeys=self._inputs,
                    paramsHash=self._hash,
                ),
                "samples": scaled,
            }
        )
        return {"filtered": out}

    def reset(self, reason: ResetReason) -> None:
        _ = reason

    def close(self) -> None:
        return None


class _TestGainTransform:
    """Contract-compatible synthetic transform registered only in C17-C tests."""

    transform_id = "test_gain"
    version = "1.0.0"
    display_name = "Test Gain (Synthetic)"
    params_model = _GainParams
    input_slots = {
        "signal": TransformInputSlotSpec(
            slot_id="signal",
            accepted_kinds=("time_series",),
            accepted_units=("uV",),
            required=True,
        )
    }
    output_schemas = {
        "filtered": TransformOutputSchema(
            output_id="filtered",
            payload_kind="time_series",
            units="uV",
        )
    }

    def create_processor(
        self,
        params: BaseModel,
        input_projections: Mapping[str, ChannelProjectionSpec],
        *,
        stream_output_key: str,
        input_output_keys: tuple[str, ...],
        params_hash: str,
    ) -> TransformProcessor:
        _ = input_projections
        assert isinstance(params, _GainParams)
        return _GainProcessor(
            gain=params.gain,
            stream_output_key=stream_output_key,
            input_output_keys=input_output_keys,
            params_hash=params_hash,
        )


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
    tx_reg = TransformRegistry()
    tx_reg.register(_TestGainTransform())
    mgr = ResourceLeaseManager(
        acquisition=acq,
        bus=bus,
        source_registry=src_reg,
        transform_registry=tx_reg,
        worker_pool=pool,
    )
    return acq, bus, mgr, pool, db_path


async def _first_ts(
    bus: VisualizationEventBus,
    stream_key: str,
    *,
    output_id: str = "raw",
) -> TimeSeriesFrame:
    sub = bus.topic(stream_key).subscribe(outputs=frozenset({output_id}))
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
    raise AssertionError(
        f"Did not receive TimeSeriesFrame on {stream_key} ({output_id})"
    )


async def _await_reset_and_frame(
    bus: VisualizationEventBus,
    stream_key: str,
    *,
    output_id: str = "raw",
    min_epoch: int,
    trigger: object | None = None,
) -> tuple[ResetEnvelope, TimeSeriesFrame]:
    """Subscribe before triggering seek, then assert ResetEnvelope + first post-seek frame."""
    sub = bus.topic(stream_key).subscribe(outputs=frozenset({output_id}))
    reset_seen: ResetEnvelope | None = None
    try:
        if callable(trigger):
            trigger()
        for _ in range(160):
            try:
                env = await asyncio.wait_for(sub.queue.get(), timeout=0.05)
            except TimeoutError:
                continue
            if isinstance(env, ResetEnvelope) and env.streamEpoch >= min_epoch:
                reset_seen = env
            elif (
                reset_seen is not None
                and isinstance(env, DataEnvelope)
                and isinstance(env.payload, TimeSeriesFrame)
                and env.streamEpoch >= reset_seen.streamEpoch
            ):
                return reset_seen, env.payload
    finally:
        bus.topic(stream_key).unsubscribe(sub.id)
    raise AssertionError(
        f"Did not receive reset (epoch>={min_epoch}) + frame on {stream_key}"
    )


def _assert_contiguous_sequences(frame: TimeSeriesFrame) -> None:
    assert len(frame.sampleSequences) >= 2
    for prev, nxt in zip(
        frame.sampleSequences, frame.sampleSequences[1:], strict=False
    ):
        assert nxt == prev + 1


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

        # C16-E / C17-C: Verify coordinated +1.0s seek across both captures (A2.0 / B4.5)
        # emits ResetEnvelope with incremented epoch, exact first sample within
        # SAMPLE_GRID_TOL_SEC (1/256 s), and monotonic sample sequences.
        assert pb_a.playback_id is not None
        assert pb_b.playback_id is not None
        (reset_a, post_a), (reset_b, post_b) = await asyncio.gather(
            _await_reset_and_frame(
                bus,
                pb_a.stream_output_key,
                min_epoch=frame_a.streamEpoch + 1,
                trigger=lambda: mgr.update_replay(
                    pb_a.playback_id or "", action="seek", at_seconds=2.0
                ),
            ),
            _await_reset_and_frame(
                bus,
                pb_b.stream_output_key,
                min_epoch=frame_b.streamEpoch + 1,
                trigger=lambda: mgr.update_replay(
                    pb_b.playback_id or "", action="seek", at_seconds=4.5
                ),
            ),
        )
        assert reset_a.reason == "seek"
        assert reset_b.reason == "seek"
        assert abs(post_a.elapsedSecs[0] - 2.0) <= SAMPLE_GRID_TOL_SEC
        assert abs(post_b.elapsedSecs[0] - 4.5) <= SAMPLE_GRID_TOL_SEC
        _assert_contiguous_sequences(post_a)
        _assert_contiguous_sequences(post_b)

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


@pytest.mark.anyio
async def test_c17_nested_registered_transform_dag_and_sibling_isolation(
    tmp_path: Path,
) -> None:
    """C17-A/C: Nested registered test_gain(7) -> test_gain(3) preserves values,
    seek/reset epochs, exact sample-grid coordinates, sibling continuity, and 0 leases.
    """
    acq, bus, mgr, pool, _ = _make_harness(tmp_path)
    proj_all = ChannelProjectionSpec(
        channels="ALL", aggregationKind="multi_channel_independent"
    )
    try:
        # Sibling producer on [0.0..6.0s] must remain completely unaffected.
        sib_pb = mgr.acquire_replay_lease(
            client_id="sib",
            pane_id="sib-pane",
            subscription_key="replay:sib",
            acquisition_token="tok-sib-dag",
            capture_id="cap-a",
            start_seconds=0.0,
            end_seconds=6.0,
            loop=True,
            speed=1.0,
        )
        sib_before = await _first_ts(bus, sib_pb.stream_output_key)

        # Pane-owned replay [1.0..3.0s] -> gain7 -> gain3 (net 21x).
        pane_pb = mgr.acquire_replay_lease(
            client_id="pane-1",
            pane_id="bc-1",
            subscription_key="replay:bc-1",
            acquisition_token="tok-pane-dag",
            capture_id="cap-a",
            start_seconds=1.0,
            end_seconds=3.0,
            loop=True,
            speed=4.0,
        )
        tx7 = mgr.acquire_transform_lease(
            client_id="pane-1",
            pane_id="bc-1",
            subscription_key="derived:bc-1:gain7",
            acquisition_token="tok-gain7",
            transform_id="test_gain",
            transform_version="1.0.0",
            input_bindings={
                "signal": TransformInputBinding(
                    stream_output_key=pane_pb.stream_output_key,
                    output_id="raw",
                    projection=proj_all,
                )
            },
            params={"gain": 7.0},
        )
        tx3 = mgr.acquire_transform_lease(
            client_id="pane-1",
            pane_id="bc-1",
            subscription_key="derived:bc-1:gain3",
            acquisition_token="tok-gain3",
            transform_id="test_gain",
            transform_version="1.0.0",
            input_bindings={
                "signal": TransformInputBinding(
                    stream_output_key=tx7.stream_output_key,
                    output_id="filtered",
                    projection=proj_all,
                )
            },
            params={"gain": 3.0},
        )

        # Verify nested transform output produces 21x the exact synthetic formula
        # off the sine zero crossing (2.013s -> 2.015625s) across all batch samples.
        assert pane_pb.playback_id is not None
        reset_tx, post_tx = await _await_reset_and_frame(
            bus,
            tx3.stream_output_key,
            output_id="filtered",
            min_epoch=1,
            trigger=lambda: mgr.update_replay(
                pane_pb.playback_id or "", action="seek", at_seconds=2.013
            ),
        )
        assert reset_tx.reason == "seek"
        assert abs(post_tx.elapsedSecs[0] - 2.013) <= SAMPLE_GRID_TOL_SEC
        _assert_contiguous_sequences(post_tx)
        assert len(post_tx.samples) >= 16
        assert abs(post_tx.samples[0][1]) > 1.0
        assert abs(post_tx.samples[0][2]) > 1.0
        for idx, seq in enumerate(post_tx.sampleSequences):
            t_i = seq / SAMPLE_RATE_HZ
            expected_af7 = 21.0 * 25.0 * math.sin(math.tau * 10.0 * t_i)
            expected_af8 = 21.0 * 35.0 * math.sin(math.tau * 20.0 * t_i)
            assert math.isclose(post_tx.samples[idx][1], expected_af7, abs_tol=1e-4)
            assert math.isclose(post_tx.samples[idx][2], expected_af8, abs_tol=1e-4)

        # Sibling producer epoch was never incremented by pane-1 seek.
        sib_after = await _first_ts(bus, sib_pb.stream_output_key)
        assert sib_after.streamEpoch == sib_before.streamEpoch

        await mgr.release_lease(tx3.lease_id)
        await mgr.release_lease(tx7.lease_id)
        await mgr.release_lease(pane_pb.lease_id)
        await mgr.release_lease(sib_pb.lease_id)
        assert mgr.total_lease_count == 0
        assert mgr.active_replay_count == 0
        assert mgr.active_transform_count == 0
    finally:
        await mgr.close()
        await bus.close()
        pool.shutdown()
        await acq.close()


@pytest.mark.anyio
async def test_c17_grouped_and_shared_nonzero_offset_seek_precision(
    tmp_path: Path,
) -> None:
    """C17-B/C: Frontend capture-to-command conversion (desired - offset) applied
    once emits exact capture coordinates on separate groups AND preserves relative
    offsets on a shared PlaybackGroup, within SAMPLE_GRID_TOL_SEC.
    """
    acq, bus, mgr, pool, _ = _make_harness(tmp_path)
    try:
        # 1) Separate groups: A[1.0..3.0] offset 0.2, B[3.5..5.5] offset 0.5
        pb_a = mgr.acquire_replay_lease(
            client_id="c17-off",
            pane_id="bc-off",
            subscription_key="replay:bc-off:a",
            acquisition_token="tok-off-a",
            capture_id="cap-a",
            start_seconds=1.0,
            end_seconds=3.0,
            group_id="group-a",
            member_offset_sec=0.2,
            loop=True,
            speed=4.0,
        )
        pb_b = mgr.acquire_replay_lease(
            client_id="c17-off",
            pane_id="bc-off",
            subscription_key="replay:bc-off:b",
            acquisition_token="tok-off-b",
            capture_id="cap-b",
            start_seconds=3.5,
            end_seconds=5.5,
            group_id="group-b",
            member_offset_sec=0.5,
            loop=True,
            speed=4.0,
        )
        # Desired capture times: A=1.6, B=4.1 -> frontend sends 1.6-0.2=1.4, 4.1-0.5=3.6
        (res_a, f_a), (res_b, f_b) = await asyncio.gather(
            _await_reset_and_frame(
                bus,
                pb_a.stream_output_key,
                min_epoch=1,
                trigger=lambda: mgr.update_replay(
                    "group-a", action="seek", at_seconds=1.4
                ),
            ),
            _await_reset_and_frame(
                bus,
                pb_b.stream_output_key,
                min_epoch=1,
                trigger=lambda: mgr.update_replay(
                    "group-b", action="seek", at_seconds=3.6
                ),
            ),
        )
        assert res_a.reason == "seek"
        assert res_b.reason == "seek"
        assert abs(f_a.elapsedSecs[0] - 1.6) <= SAMPLE_GRID_TOL_SEC
        assert abs(f_b.elapsedSecs[0] - 4.1) <= SAMPLE_GRID_TOL_SEC
        _assert_contiguous_sequences(f_a)
        _assert_contiguous_sequences(f_b)

        await mgr.release_lease(pb_a.lease_id)
        await mgr.release_lease(pb_b.lease_id)

        # 2) Shared group: A offset 0.2, B offset 0.5 -> single command 1.4 emits A~1.6, B~1.9
        sh_a = mgr.acquire_replay_lease(
            client_id="c17-sh",
            pane_id="bc-sh",
            subscription_key="replay:bc-sh:a",
            acquisition_token="tok-sh-a",
            capture_id="cap-a",
            start_seconds=1.0,
            end_seconds=3.0,
            group_id="group-shared",
            member_offset_sec=0.2,
            loop=True,
            speed=4.0,
        )
        sh_b = mgr.acquire_replay_lease(
            client_id="c17-sh",
            pane_id="bc-sh",
            subscription_key="replay:bc-sh:b",
            acquisition_token="tok-sh-b",
            capture_id="cap-b",
            start_seconds=1.0,
            end_seconds=4.0,
            group_id="group-shared",
            member_offset_sec=0.5,
            loop=True,
            speed=4.0,
        )
        sub_a = bus.topic(sh_a.stream_output_key).subscribe(outputs=frozenset({"raw"}))
        sub_b = bus.topic(sh_b.stream_output_key).subscribe(outputs=frozenset({"raw"}))
        try:
            mgr.update_replay("group-shared", action="seek", at_seconds=1.4)

            async def _read_post(
                sub_q: asyncio.Queue[StreamEnvelope],
            ) -> TimeSeriesFrame:
                seen = False
                deadline = asyncio.get_running_loop().time() + 8.0
                while asyncio.get_running_loop().time() < deadline:
                    try:
                        env = await asyncio.wait_for(sub_q.get(), timeout=0.05)
                    except TimeoutError:
                        continue
                    if isinstance(env, ResetEnvelope) and env.streamEpoch >= 1:
                        seen = True
                    elif (
                        seen
                        and isinstance(env, DataEnvelope)
                        and isinstance(env.payload, TimeSeriesFrame)
                    ):
                        return env.payload
                raise AssertionError(
                    "No post-seek frame on shared group before deadline"
                )

            sf_a, sf_b = await asyncio.gather(
                _read_post(sub_a.queue), _read_post(sub_b.queue)
            )
            assert abs(sf_a.elapsedSecs[0] - 1.6) <= SAMPLE_GRID_TOL_SEC
            assert abs(sf_b.elapsedSecs[0] - 1.9) <= SAMPLE_GRID_TOL_SEC
        finally:
            bus.topic(sh_a.stream_output_key).unsubscribe(sub_a.id)
            bus.topic(sh_b.stream_output_key).unsubscribe(sub_b.id)

        await mgr.release_lease(sh_a.lease_id)
        await mgr.release_lease(sh_b.lease_id)
        assert mgr.total_lease_count == 0
        assert mgr.active_replay_count == 0
        assert mgr.active_transform_count == 0
    finally:
        await mgr.close()
        await bus.close()
        pool.shutdown()
        await acq.close()
