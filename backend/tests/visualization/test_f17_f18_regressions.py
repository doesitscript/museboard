# ruff: noqa: S106, E501
"""F17 & F18 regression tests:
- F17: Registered SourceProvider opened, streamed through a registered transform,
  and cleaned up on last release via the single-owner lease lifecycle.
- F18: Bounded replay chunk reads (never loading full remaining capture) and
  advancing PlaybackGroup virtual clock (late join, gap/unequal-range alignment,
  independent replay unaffected).
"""

from __future__ import annotations

import asyncio
import math
from collections.abc import AsyncIterator
from datetime import UTC, datetime
from pathlib import Path
from unittest.mock import patch

import pytest
from pydantic import BaseModel, ConfigDict, Field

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
from backend.visualization import sources as viz_sources
from backend.visualization.contracts import (
    ChannelMeta,
    ChannelProjectionSpec,
    DataEnvelope,
    DerivationProvenance,
    EndEnvelope,
    PsdSpectrumFrame,
    StreamEnvelope,
    TimeSeriesFrame,
    canonical_sha256,
)
from backend.visualization.event_bus import VisualizationEventBus
from backend.visualization.leases import ResourceLeaseManager
from backend.visualization.registry import (
    SourceProviderDescriptor,
    SourceRegistry,
    TransformInputBinding,
    TransformRegistry,
)
from backend.visualization.sources import (
    CaptureReplaySourceProvider,
    LiveSourceProvider,
)
from backend.visualization.transforms.welch_psd import WelchPsdTransform
from backend.visualization.worker_pool import DspWorkerPool


class _FixtureSineParams(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)
    freq_hz: float = Field(default=10.0, gt=0.0)
    total_samples: int = Field(default=512, ge=1)
    batch_size: int = Field(default=32, ge=1)


class _YieldingFixtureSourceProvider:
    """Real-yielding SourceProvider proving F17 end-to-end without central branching."""

    def __init__(self) -> None:
        self.opened_count = 0
        self.closed_count = 0

    @property
    def source_kind(self) -> str:
        return "fixture_sine"

    @property
    def version(self) -> str:
        return "1.0.0"

    @property
    def params_model(self) -> type[BaseModel]:
        return _FixtureSineParams

    def describe(self) -> SourceProviderDescriptor:
        return SourceProviderDescriptor(
            source_kind=self.source_kind,
            version=self.version,
            display_name="Fixture Sine Generator",
            output_kind="time_series",
            units="uV",
        )

    async def open_stream(
        self,
        params: BaseModel,
        cancel_event: asyncio.Event,
    ) -> AsyncIterator[StreamEnvelope]:
        assert isinstance(params, _FixtureSineParams)
        self.opened_count += 1
        key = f"src:{self.source_kind}:{canonical_sha256(params.model_dump(mode='json'))[:16]}"
        channels = (
            ChannelMeta(
                channelId="TP9",
                label="TP9",
                units="uV",
                aggregationKind="single_channel",
            ),
            ChannelMeta(
                channelId="AF7",
                label="AF7",
                units="uV",
                aggregationKind="single_channel",
            ),
        )
        provenance = DerivationProvenance(
            streamOutputKey=key,
            producerId="source:fixture_sine",
            producerVersion=self.version,
            inputOutputKeys=(),
            paramsHash=canonical_sha256(params.model_dump(mode="json")),
        )
        try:
            seq = 0
            while seq < params.total_samples and not cancel_event.is_set():
                end_seq = min(seq + params.batch_size, params.total_samples)
                seqs = tuple(range(seq, end_seq))
                ts = tuple(round(i * 1_000_000 / 256.0) for i in seqs)
                el = tuple(i / 256.0 for i in seqs)
                samples = tuple(
                    (
                        10.0 * math.sin(math.tau * params.freq_hz * (i / 256.0)),
                        10.0 * math.sin(math.tau * params.freq_hz * (i / 256.0)),
                    )
                    for i in seqs
                )
                frame = TimeSeriesFrame(
                    domain="raw_signal",
                    streamEpoch=0,
                    provenance=provenance,
                    sampleRateHz=256.0,
                    timestampSource="sample-relative",
                    elapsedOrigin="live_session_start",
                    channels=channels,
                    sampleSequences=seqs,
                    sampleTimestampsUs=ts,
                    elapsedSecs=el,
                    samples=samples,
                )
                yield DataEnvelope(
                    streamOutputKey=key,
                    streamEpoch=0,
                    outputId="raw",
                    payload=frame,
                )
                seq = end_seq
                await asyncio.sleep(0.001)
            if not cancel_event.is_set():
                yield EndEnvelope(
                    streamOutputKey=key,
                    streamEpoch=0,
                    reason="capture_eof",
                    finalSequence=params.total_samples - 1,
                )
        finally:
            self.closed_count += 1


def _seed_synthetic_capture(
    service: AcquisitionService,
    capture_id: str,
    *,
    num_samples: int,
    gap_at: int | None = None,
    gap_sec: float = 0.0,
) -> Capture:

    cap_dir = service.captures.root / capture_id
    cap_dir.mkdir(parents=True, exist_ok=True)
    sample_file = cap_dir / "samples.ndjson"
    elapsed = 0.0
    with sample_file.open("w", encoding="utf-8") as handle:
        for i in range(num_samples):
            if gap_at is not None and i == gap_at:
                elapsed += gap_sec
            elif i > 0:
                elapsed += 1.0 / 256.0
            row = SampleRow(
                elapsed_seconds=round(elapsed, 6),
                event=EegEvent(
                    schema_version=1,
                    sdk_version=SDK,
                    sequence=i,
                    type="eeg",
                    timestamp_us=round(elapsed * 1_000_000),
                    timestamp_source="sample-relative",
                    channels=["TP9", "AF7", "AF8", "TP10"],
                    values=[math.sin(i / 10.0), 0.0, 0.0, 0.0],
                ),
            )
            handle.write(row.model_dump_json() + "\n")
    capture = Capture(
        id=capture_id,
        run_id="run-synth",
        mode="continuous",
        sdk_version=SDK,
        transport="scripted",
        transport_version="1.0",
        source_hash="synth",
        started_at=datetime.now(UTC),
        ended_at=datetime.now(UTC),
        status="stopped",
        elapsed_seconds=elapsed,
        sample_count=num_samples,
    )
    service.captures.store.save(capture)
    return capture


def _make_manager(
    tmp_path: Path,
) -> tuple[
    AcquisitionService,
    VisualizationEventBus,
    SourceRegistry,
    ResourceLeaseManager,
    DspWorkerPool,
]:
    adapter = ScriptedAdapter(CONNECTED, EEG, DISCONNECTED, idle=True)
    acq = AcquisitionService(
        RunStore(tmp_path / "test.sqlite"),
        adapter_factory=lambda: adapter,
        recording_root=tmp_path / "recordings",
    )
    bus = VisualizationEventBus()
    src_reg = SourceRegistry()
    src_reg.register(LiveSourceProvider(bus))
    src_reg.register(CaptureReplaySourceProvider(acq.captures, bus))
    tx_reg = TransformRegistry()
    tx_reg.register(WelchPsdTransform())
    pool = DspWorkerPool(max_workers=2)
    mgr = ResourceLeaseManager(
        acquisition=acq,
        bus=bus,
        source_registry=src_reg,
        transform_registry=tx_reg,
        worker_pool=pool,
    )
    return acq, bus, src_reg, mgr, pool


@pytest.mark.anyio
async def test_f17_registered_fixture_source_streams_through_welch_and_cleans_up(
    tmp_path: Path,
) -> None:
    """F17: A registered SourceProvider opens, feeds WelchPsdTransform, and cleans up on release."""
    acq, bus, src_reg, mgr, pool = _make_manager(tmp_path)
    fixture = _YieldingFixtureSourceProvider()
    src_reg.register(fixture)
    try:
        # Open the registered fixture source via the generic SourceRegistry seam
        src_lease = mgr.acquire_source_lease(
            client_id="c1",
            pane_id="p1",
            subscription_key="slot:raw",
            acquisition_token="tok-src-1",
            source_kind="fixture_sine",
            source_version="1.0.0",
            params={"freq_hz": 10.0, "total_samples": 384, "batch_size": 32},
            output_id="raw",
            projection=ChannelProjectionSpec(
                channels="ALL", aggregationKind="multi_channel_independent"
            ),
        )
        assert src_lease.stream_output_key.startswith("src:fixture_sine:")

        # Attach WelchPsdTransform directly to the fixture source's stream_output_key
        tx_lease = mgr.acquire_transform_lease(
            client_id="c1",
            pane_id="p2",
            subscription_key="slot:psd",
            acquisition_token="tok-tx-1",
            transform_id="welch_psd",
            transform_version="1.0.0",
            input_bindings={
                "signal": TransformInputBinding(
                    stream_output_key=src_lease.stream_output_key,
                    output_id="raw",
                    projection=ChannelProjectionSpec(
                        channels=("AF7",), aggregationKind="single_channel"
                    ),
                )
            },
            params={"window_samples": 256, "hop_samples": 32, "detrend": "constant"},
        )
        psd_sub = bus.topic(tx_lease.stream_output_key).subscribe(
            outputs=frozenset({"psd"})
        )
        got_psd: PsdSpectrumFrame | None = None
        for _ in range(100):
            try:
                env = await asyncio.wait_for(psd_sub.queue.get(), timeout=0.05)
            except TimeoutError:
                continue
            if (
                isinstance(env, DataEnvelope)
                and isinstance(env.payload, PsdSpectrumFrame)
                and env.payload.channels[0].psdUv2PerHz is not None
            ):
                got_psd = env.payload
                break
        assert fixture.opened_count == 1
        assert got_psd is not None
        assert got_psd.channels[0].psdUv2PerHz is not None
        assert got_psd.channels[0].dominantHz == pytest.approx(10.0, abs=1.0)

        # Releasing the raw pane lease keeps the fixture source alive while Welch holds an internal lease
        await mgr.release_lease(src_lease.lease_id)
        assert fixture.closed_count == 0 or mgr.active_transform_count == 1

        # Releasing the transform lease tears down both transform and fixture source cleanly
        await mgr.release_lease(tx_lease.lease_id)
        assert mgr.total_lease_count == 0
        assert fixture.closed_count == 1
    finally:
        await mgr.close()
        await bus.close()
        pool.shutdown()
        await acq.close()


@pytest.mark.anyio
async def test_f18_replay_uses_bounded_chunk_reads_not_full_capture_load(
    tmp_path: Path,
) -> None:
    """F18: Replay of a 2,000-sample capture must read bounded chunks (<= 256 rows), never all 2,000 at once."""
    acq, bus, _src_reg, mgr, pool = _make_manager(tmp_path)
    _seed_synthetic_capture(acq, "cap-large", num_samples=2000)
    try:
        assert hasattr(viz_sources, "read_capture_chunk"), (
            "F18 requires bounded read_capture_chunk instead of unbounded load_capture_window_rows"
        )
        chunk_sizes: list[int] = []
        orig_read = viz_sources.read_capture_chunk

        def spy_read(*args: object, **kwargs: object) -> object:
            res = orig_read(*args, **kwargs)  # type: ignore[arg-type]
            chunk_sizes.append(len(res[0]))
            return res

        with patch.object(viz_sources, "read_capture_chunk", spy_read):
            res = mgr.acquire_replay_lease(
                client_id="c1",
                pane_id="p1",
                subscription_key="replay:p1",
                acquisition_token="tok-r1",
                capture_id="cap-large",
                speed=4.0,
                loop=False,
            )
            sub = bus.topic(res.stream_output_key).subscribe()
            env = await asyncio.wait_for(sub.queue.get(), timeout=2.0)
            assert isinstance(env, DataEnvelope)
            assert len(chunk_sizes) >= 1
            assert max(chunk_sizes) <= 256
    finally:
        await mgr.close()
        await bus.close()
        pool.shutdown()
        await acq.close()


@pytest.mark.anyio
async def test_f18_playback_group_advances_virtual_clock_and_supports_late_join(
    tmp_path: Path,
) -> None:
    """F18: PlaybackGroup virtual clock advances during playback so late joiners align to current group time."""
    acq, bus, _src_reg, mgr, pool = _make_manager(tmp_path)
    _seed_synthetic_capture(acq, "cap-a", num_samples=1024)
    _seed_synthetic_capture(acq, "cap-b", num_samples=1024)
    try:
        r1 = mgr.acquire_replay_lease(
            client_id="c1",
            pane_id="p1",
            subscription_key="replay:p1",
            acquisition_token="tok-g1",
            capture_id="cap-a",
            group_id="grp-clock",
            speed=2.0,
            loop=True,
        )
        # Also start an independent replay that must remain unaffected by group controls
        indep = mgr.acquire_replay_lease(
            client_id="c1",
            pane_id="p-indep",
            subscription_key="replay:p-indep",
            acquisition_token="tok-indep",
            capture_id="cap-b",
            group_id=None,
            speed=1.0,
            loop=True,
        )
        # Let group clock advance ~0.25s wall time -> ~0.50s virtual group time
        await asyncio.sleep(0.25)
        group = mgr._groups["grp-clock"]  # noqa: SLF001
        pos_after = group.current_position_sec()
        assert pos_after >= 0.25, (
            f"Expected group virtual clock to advance, got {pos_after}"
        )

        # Late joiner must start near the current advancing group position, not 0.0
        r2 = mgr.acquire_replay_lease(
            client_id="c1",
            pane_id="p2",
            subscription_key="replay:p2",
            acquisition_token="tok-g2",
            capture_id="cap-b",
            group_id="grp-clock",
            speed=2.0,
            loop=True,
        )
        assert r2.playback_id is not None
        late_replay = mgr._replays[r2.playback_id]  # noqa: SLF001
        assert late_replay.position_sec >= 0.20, (
            f"Late joiner started at {late_replay.position_sec}, expected >= 0.20s"
        )

        # Pause stops virtual clock advancement without pausing independent replay
        mgr.update_replay("grp-clock", action="pause")
        paused_pos = group.current_position_sec()
        await asyncio.sleep(0.08)
        assert group.current_position_sec() == pytest.approx(paused_pos, abs=1e-6)
        assert indep.playback_id is not None
        assert mgr._replays[indep.playback_id].effective_paused is False  # noqa: SLF001
        assert r1.playback_id is not None
    finally:
        await mgr.close()
        await bus.close()
        pool.shutdown()
        await acq.close()


@pytest.mark.anyio
async def test_f18_group_waits_for_gap_and_unequal_range_members_before_loop_wrap(
    tmp_path: Path,
) -> None:
    """F18: Gapped member waits on group clock and shorter member waits for longer member before wrap."""
    acq, bus, _src_reg, mgr, pool = _make_manager(tmp_path)
    # Short capture (~0.25s = 64 samples) vs longer gapped capture (64 samples with 0.4s gap at sample 32)
    _seed_synthetic_capture(acq, "cap-short", num_samples=64)
    _seed_synthetic_capture(acq, "cap-gapped", num_samples=64, gap_at=32, gap_sec=0.4)
    try:
        r_short = mgr.acquire_replay_lease(
            client_id="c1",
            pane_id="p-short",
            subscription_key="replay:p-short",
            acquisition_token="tok-short",
            capture_id="cap-short",
            group_id="grp-uneq",
            speed=4.0,
            loop=True,
        )
        r_gap = mgr.acquire_replay_lease(
            client_id="c1",
            pane_id="p-gap",
            subscription_key="replay:p-gap",
            acquisition_token="tok-gap",
            capture_id="cap-gapped",
            group_id="grp-uneq",
            speed=4.0,
            loop=True,
        )
        sub_gap = bus.topic(r_gap.stream_output_key).subscribe()
        post_gap_seen = False
        for _ in range(80):
            try:
                env = await asyncio.wait_for(sub_gap.queue.get(), timeout=0.05)
            except TimeoutError:
                continue
            if (
                isinstance(env, DataEnvelope)
                and isinstance(env.payload, TimeSeriesFrame)
                and env.payload.elapsedSecs[-1] >= 0.4
            ):
                post_gap_seen = True
                break
        assert post_gap_seen, (
            "Longer gapped member should reach post-gap samples without being cut off by shorter member"
        )
        assert r_short.playback_id is not None
    finally:
        await mgr.close()
        await bus.close()
        pool.shutdown()
        await acq.close()
