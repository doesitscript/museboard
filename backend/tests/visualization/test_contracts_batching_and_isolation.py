"""Phase 1 tests: wire contracts, contiguous batching, and fault/DSP isolation."""

from __future__ import annotations

import asyncio
import math
import threading
from collections.abc import Mapping
from pathlib import Path

import pytest
from pydantic import TypeAdapter, ValidationError

from backend.acquisition.protocol import EegEvent
from backend.acquisition.service import AcquisitionService
from backend.acquisition.store import RunStore
from backend.tests.acquisition.session_fixtures import (
    CONNECTED,
    DEVICE_ID,
    DISCONNECTED,
    EEG,
    ScriptedAdapter,
)
from backend.visualization.contracts import (
    ChannelMeta,
    ChannelProjectionSpec,
    DataEnvelope,
    DerivationProvenance,
    EndEnvelope,
    ExperimentPaneSpec,
    ExperimentSpec,
    ResetEnvelope,
    ResetReason,
    StatusEnvelope,
    StreamEnvelope,
    TimeSeriesFrame,
    TypedSignalFrame,
)
from backend.visualization.event_bus import ContiguousBatchAccumulator
from backend.visualization.worker_pool import BoundedProcessorRunner, DspWorkerPool


def _sample_frame(seq_start: int = 0, value: float = 12.5) -> TimeSeriesFrame:
    return TimeSeriesFrame(
        streamEpoch=0,
        provenance=DerivationProvenance(
            streamOutputKey="live:run1",
            producerId="source:live",
            producerVersion="1.0.0",
            paramsHash="abc",
        ),
        sampleRateHz=256.0,
        timestampSource="sample-relative",
        elapsedOrigin="live_session_start",
        channels=(ChannelMeta(channelId="AF7", label="AF7"),),
        sampleSequences=(seq_start,),
        sampleTimestampsUs=(seq_start * 3906,),
        elapsedSecs=(seq_start / 256.0,),
        samples=((value,),),
    )


def test_contracts_reject_non_finite_and_roundtrip_envelopes() -> None:
    """FiniteFloat rejects NaN/Inf across frames/ExperimentSpec; envelopes decode."""
    with pytest.raises(ValidationError):
        _sample_frame(value=math.nan)
    with pytest.raises(ValidationError):
        _sample_frame(value=math.inf)
    with pytest.raises(ValidationError):
        ExperimentSpec(
            name="bad",
            panes=(
                ExperimentPaneSpec(
                    paneId="p1",
                    pluginId="raw-stream",
                    pluginConfig={"scaleUv": math.nan},
                ),
            ),
        )
    with pytest.raises(ValidationError):
        ChannelProjectionSpec(channels=("AF7", "AF8"), aggregationKind="single_channel")
    with pytest.raises(ValidationError):
        ChannelProjectionSpec(channels="ALL", aggregationKind="single_channel")

    adapter: TypeAdapter[StreamEnvelope] = TypeAdapter(StreamEnvelope)
    envelopes: list[StreamEnvelope] = [
        DataEnvelope(
            streamOutputKey="live:r1",
            streamEpoch=0,
            outputId="raw",
            payload=_sample_frame(),
        ),
        StatusEnvelope(
            streamOutputKey="live:r1",
            streamEpoch=0,
            outputId="raw",
            scope="upstream_stream",
            slotState="warming_up",
            reason="init",
        ),
        ResetEnvelope(
            streamOutputKey="live:r1",
            streamEpoch=1,
            scope="upstream_stream",
            reason="seek",
            loopEpoch=0,
            playbackPositionSec=1.25,
        ),
        EndEnvelope(
            streamOutputKey="live:r1",
            streamEpoch=1,
            reason="capture_eof",
            finalSequence=100,
        ),
    ]
    for env in envelopes:
        decoded = adapter.validate_json(env.model_dump_json())
        assert decoded == env
        assert decoded.streamOutputKey == "live:r1"


def test_contiguous_batch_splits_before_discontinuity_preserving_coordinates() -> None:
    """Batching <= 64 samples splits before breaks and preserves coordinates."""
    acc = ContiguousBatchAccumulator(
        stream_output_key="live:r1",
        producer_id="source:live",
        producer_version="1.0.0",
        elapsed_origin="live_session_start",
        batch_size=16,
    )
    emitted: list[TimeSeriesFrame] = []
    # Push 5 contiguous samples at nominal 256 Hz (3906 us ticks)
    for idx in range(5):
        emitted.extend(
            acc.push_sample(
                sequence=idx,
                timestamp_us=idx * 3906,
                timestamp_source="sample-relative",
                elapsed_sec=idx / 256.0,
                channels=("TP9", "AF7"),
                values=(float(idx), float(idx * 2)),
                stream_epoch=0,
            )
        )
    assert emitted == []

    # Sample 5 introduces a 2.5 s host arrival gap -> MUST flush samples 0..4 first!
    emitted.extend(
        acc.push_sample(
            sequence=5,
            timestamp_us=5 * 3906,
            timestamp_source="sample-relative",
            elapsed_sec=2.55,
            channels=("TP9", "AF7"),
            values=(50.0, 100.0),
            stream_epoch=0,
        )
    )
    assert len(emitted) == 1
    first_batch = emitted[0]
    assert first_batch.sampleSequences == (0, 1, 2, 3, 4)
    assert first_batch.discontinuityBeforeFirstSample == "none"
    assert first_batch.sampleTimestampsUs == (0, 3906, 7812, 11718, 15624)

    # Next sample changes channel layout -> MUST split again!
    emitted.extend(
        acc.push_sample(
            sequence=6,
            timestamp_us=6 * 3906,
            timestamp_source="sample-relative",
            elapsed_sec=2.56,
            channels=("TP9", "AF7", "AF8"),
            values=(60.0, 120.0, 180.0),
            stream_epoch=0,
        )
    )
    tail = acc.flush(stream_epoch=0)
    assert tail is not None
    emitted.append(tail)

    assert len(emitted) == 3
    assert emitted[1].sampleSequences == (5,)
    assert emitted[1].discontinuityBeforeFirstSample == "host_arrival_gap"
    assert emitted[1].gapDurationBeforeFirstSampleSec > 1.0
    assert emitted[2].sampleSequences == (6,)
    assert emitted[2].discontinuityBeforeFirstSample == "channel_layout_change"


@pytest.mark.anyio
async def test_acquisition_service_isolates_failing_visualization_observer(
    tmp_path: Path,
) -> None:
    """An exception in the visualization observer must never disrupt acquisition."""
    adapter = ScriptedAdapter(CONNECTED, EEG, DISCONNECTED, idle=False)
    service = AcquisitionService(
        RunStore(tmp_path / "test.sqlite"),
        adapter_factory=lambda: adapter,
        recording_root=tmp_path / "recordings",
    )
    observed: list[int] = []

    def broken_observer(_run_id: str, event: EegEvent) -> None:
        observed.append(event.sequence)
        raise RuntimeError("Simulated visualization crash")

    service.set_visualization_observers(broken_observer)
    run = service.start_session(DEVICE_ID)
    finished = await service.wait_session(run.id)
    assert finished.status == "passed"
    assert finished.packet_count == 1
    assert observed == [1]


class _BlockingTestProcessor:
    """Controllable processor proving 1 in-flight FIFO, overflow, and discard."""

    def __init__(
        self, release_first: threading.Event, started_first: threading.Event
    ) -> None:
        self.release_first = release_first
        self.started_first = started_first
        self.seen_order: list[int] = []
        self.resets: list[ResetReason] = []
        self._first = True

    def process(
        self,
        slot_inputs: Mapping[str, TypedSignalFrame],
        *,
        stream_epoch: int,
    ) -> dict[str, TypedSignalFrame]:
        frame = slot_inputs["signal"]
        assert isinstance(frame, TimeSeriesFrame)
        seq = frame.sampleSequences[0]
        self.seen_order.append(seq)
        if self._first:
            self._first = False
            self.started_first.set()
            self.release_first.wait(timeout=2.0)
        return {"psd": frame.model_copy(update={"streamEpoch": stream_epoch})}

    def reset(self, reason: ResetReason) -> None:
        self.resets.append(reason)

    def close(self) -> None:
        self.release_first.set()


@pytest.mark.anyio
async def test_bounded_dsp_pool_enforces_fifo_overflow_and_obsolete_discard() -> None:
    """Saturated DSP worker bounds mailbox, keeps FIFO, and discards obsolete."""
    pool = DspWorkerPool(max_workers=2, max_global_pending=32)
    published: list[StreamEnvelope] = []
    started = threading.Event()
    release = threading.Event()
    proc = _BlockingTestProcessor(release, started)
    runner = BoundedProcessorRunner(
        stream_output_key="tx:test",
        processor=proc,
        pool=pool,
        publish=published.append,
        max_pending=4,
    )
    try:
        # Submit first batch (immediately in-flight, blocked on `release`)
        runner.submit("signal", _sample_frame(seq_start=0))
        await asyncio.to_thread(started.wait, 2.0)
        assert started.is_set()

        # Submit 6 more batches while first is in-flight -> exceeds max_pending=4!
        for seq in range(1, 7):
            runner.submit("signal", _sample_frame(seq_start=seq))
            assert runner.pending_count <= 4

        assert runner.processor_drop_count >= 1
        assert any(
            isinstance(env, ResetEnvelope) and env.reason == "viz_queue_drop"
            for env in published
        )

        # Bump dependency epoch while batch 0 is in-flight so batch 0 is discarded.
        epoch_before = runner.processor_epoch
        runner.bump_dependency_epoch("signal", 2, "seek")
        assert runner.processor_epoch == epoch_before + 1
        release.set()

        # Submit one fresh post-seek batch and wait for worker completion
        runner.submit("signal", _sample_frame(seq_start=99))
        for _ in range(50):
            if any(
                isinstance(env, DataEnvelope)
                and isinstance(env.payload, TimeSeriesFrame)
                and env.payload.sampleSequences == (99,)
                for env in published
            ):
                break
            await asyncio.sleep(0.02)

        data_seqs = [
            env.payload.sampleSequences[0]
            for env in published
            if isinstance(env, DataEnvelope)
            and isinstance(env.payload, TimeSeriesFrame)
        ]
        # Obsolete in-flight batch 0 MUST have been discarded!
        assert 0 not in data_seqs
        assert 99 in data_seqs
        assert pool.global_pending == 0
    finally:
        runner.close()
        pool.shutdown()
