# ruff: noqa: S106, E501
"""C10-A / F16 backend numerical & coordinate round-trip regression test.

Proves against the real backend ResourceLeaseManager, ExperimentStore,
CaptureReplayInstance, PlaybackGroup, and WelchPsdTransform that:
- Two distinct replays from the same capture (10 Hz in [0..2s], 20 Hz in [2.5..4.5s])
  retain distinct ranges, group membership, nonzero offset, loop/speed policy, and
  nondefault Welch parameters in inventory + saved ExperimentSpec.
- After complete runtime teardown (0 leases, 0 replays, 0 transforms, 0 groups),
  reopening from ExperimentStore with fresh runtime IDs/groups reproduces the exact
  backend sample coordinates and numerical Welch spectrum (~20 Hz peak).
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
    LogicalPlaybackGroupSpec,
    LogicalPlaybackMember,
    LogicalSourceSpec,
    LogicalTransformSpec,
    PsdSpectrumFrame,
    TimeSeriesFrame,
)
from backend.visualization.event_bus import VisualizationEventBus
from backend.visualization.experiment_store import ExperimentStore
from backend.visualization.leases import ResourceLeaseManager
from backend.visualization.registry import (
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


def _seed_two_band_capture(service: AcquisitionService, capture_id: str) -> Capture:
    """Seed synthetic capture: 10 Hz in [0..2s], 20 Hz in [2.5..4.5s] at 256 Hz."""
    cap_dir = service.captures.root / capture_id
    cap_dir.mkdir(parents=True, exist_ok=True)
    sample_file = cap_dir / "samples.ndjson"
    total = int(4.5 * 256)
    with sample_file.open("w", encoding="utf-8") as handle:
        for i in range(total):
            t = i / 256.0
            freq = 10.0 if t < 2.25 else 20.0
            val = 15.0 * math.sin(math.tau * freq * t)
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
                    values=[val, val, val, val],
                ),
            )
            handle.write(row.model_dump_json() + "\n")
    capture = Capture(
        id=capture_id,
        run_id="run-f16",
        mode="continuous",
        sdk_version=SDK,
        transport="scripted",
        transport_version="1.0",
        source_hash="synth-f16",
        started_at=datetime.now(UTC),
        ended_at=datetime.now(UTC),
        status="stopped",
        elapsed_seconds=(total - 1) / 256.0,
        sample_count=total,
    )
    service.captures.store.save(capture)
    return capture


async def _first_valid_psd(
    bus: VisualizationEventBus, stream_key: str
) -> PsdSpectrumFrame:
    sub = bus.topic(stream_key).subscribe(outputs=frozenset({"psd"}))
    try:
        for _ in range(120):
            try:
                env = await asyncio.wait_for(sub.queue.get(), timeout=0.05)
            except TimeoutError:
                continue
            if (
                isinstance(env, DataEnvelope)
                and isinstance(env.payload, PsdSpectrumFrame)
                and env.payload.channels[0].psdUv2PerHz is not None
            ):
                return env.payload
    finally:
        bus.topic(stream_key).unsubscribe(sub.id)
    raise AssertionError(f"Did not receive valid PSD frame on {stream_key}")


async def _first_ts(bus: VisualizationEventBus, stream_key: str) -> TimeSeriesFrame:
    sub = bus.topic(stream_key).subscribe(outputs=frozenset({"raw"}))
    try:
        for _ in range(80):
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


def _build_f16_spec() -> ExperimentSpec:
    return ExperimentSpec(
        experimentSchemaVersion=1,
        name="F16 Backend Roundtrip",
        description="",
        logicalSources=(
            LogicalSourceSpec(
                logicalId="src-early",
                kind="capture",
                captureId="cap-two-band",
                startSeconds=0.0,
                endSeconds=2.0,
            ),
            LogicalSourceSpec(
                logicalId="src-late",
                kind="capture",
                captureId="cap-two-band",
                startSeconds=2.5,
                endSeconds=4.5,
            ),
        ),
        logicalPlaybackGroups=(
            LogicalPlaybackGroupSpec(
                logicalGroupId="G-orig",
                loop=False,
                speed=4.0,
                members=(
                    LogicalPlaybackMember(
                        logicalSourceId="src-late",
                        memberOffsetSec=0.5,
                    ),
                ),
            ),
        ),
        logicalTransforms=(
            LogicalTransformSpec(
                logicalTransformId="tx-1",
                transformId="welch_psd",
                transformVersion="1.0.0",
                params={
                    "window_samples": 256,
                    "hop_samples": 32,
                    "detrend": "none",
                },
                inputRefs={
                    "signal": LogicalInputRef(
                        refKind="source",
                        logicalId="src-late",
                        outputId="raw",
                        projection=ChannelProjectionSpec(
                            channels=("AF7",), aggregationKind="single_channel"
                        ),
                    )
                },
            ),
        ),
        panes=(
            ExperimentPaneSpec(
                paneId="p-early",
                title="Early",
                pluginId="scientific-waveform",
                pluginVersion="1.0.0",
                configSchemaVersion=1,
                pluginConfig={},
                userSlotRefs={
                    "signal": LogicalInputRef(
                        refKind="source",
                        logicalId="src-early",
                        outputId="raw",
                        projection=ChannelProjectionSpec(
                            channels=("AF7",), aggregationKind="single_channel"
                        ),
                    )
                },
                localPlayback=LocalPlaybackSpec(loop=False, speed=4.0),
            ),
            ExperimentPaneSpec(
                paneId="p-psd",
                title="Late PSD",
                pluginId="scientific-psd-bands",
                pluginVersion="1.0.0",
                configSchemaVersion=1,
                pluginConfig={},
                userSlotRefs={
                    "signal": LogicalInputRef(
                        refKind="transform",
                        logicalId="tx-1",
                        outputId="psd",
                        projection=ChannelProjectionSpec(
                            channels=("AF7",), aggregationKind="single_channel"
                        ),
                    )
                },
                localPlayback=LocalPlaybackSpec(loop=False, speed=4.0),
            ),
        ),
        layout={},
    )


def _make_f16_harness(
    tmp_path: Path,
) -> tuple[
    AcquisitionService,
    VisualizationEventBus,
    ResourceLeaseManager,
    DspWorkerPool,
    ExperimentStore,
]:
    adapter = ScriptedAdapter(CONNECTED, EEG, DISCONNECTED, idle=True)
    db_path = tmp_path / "f16.sqlite"
    acq = AcquisitionService(
        RunStore(db_path),
        adapter_factory=lambda: adapter,
        recording_root=tmp_path / "recordings",
    )
    _seed_two_band_capture(acq, "cap-two-band")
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
    return acq, bus, mgr, pool, ExperimentStore(db_path, acq.captures.store)


def _assert_late_inventory(mgr: ResourceLeaseManager, stream_key: str) -> None:
    inv = mgr.list_available_sources()
    outputs = {
        o["stream_output_key"]: o
        for o in inv["active_outputs"]  # type: ignore[index]
    }
    late_inv = outputs[stream_key]
    assert late_inv["start_seconds"] == pytest.approx(2.5)
    assert late_inv["end_seconds"] == pytest.approx(4.5)
    assert late_inv["group_id"] == "G-orig"
    assert late_inv["member_offset_sec"] == pytest.approx(0.5)
    assert late_inv["loop"] is False
    assert late_inv["speed"] == pytest.approx(4.0)


@pytest.mark.anyio
async def test_f16_backend_roundtrip_preserves_ranges_groups_offsets_and_numerical_psd(
    tmp_path: Path,
) -> None:
    """C10-A / F16: Save -> full runtime teardown -> reopen reproduces exact coordinates and 20 Hz PSD."""
    acq, bus, mgr, pool, exp_store = _make_f16_harness(tmp_path)

    try:
        # 1. Start two distinct replays from the SAME capture: [0..2s] (10 Hz) vs [2.5..4.5s] (20 Hz, grouped)
        r_early = mgr.acquire_replay_lease(
            client_id="c1",
            pane_id="p-early",
            subscription_key="replay:early",
            acquisition_token="tok-early-1",
            capture_id="cap-two-band",
            start_seconds=0.0,
            end_seconds=2.0,
            loop=False,
            speed=4.0,
        )
        r_late = mgr.acquire_replay_lease(
            client_id="c1",
            pane_id="p-late",
            subscription_key="replay:late",
            acquisition_token="tok-late-1",
            capture_id="cap-two-band",
            group_id="G-orig",
            member_offset_sec=0.5,
            start_seconds=2.5,
            end_seconds=4.5,
            loop=False,
            speed=4.0,
        )
        tx_late = mgr.acquire_transform_lease(
            client_id="c1",
            pane_id="p-psd",
            subscription_key="slot:psd",
            acquisition_token="tok-tx-1",
            transform_id="welch_psd",
            transform_version="1.0.0",
            input_bindings={
                "signal": TransformInputBinding(
                    stream_output_key=r_late.stream_output_key,
                    output_id="raw",
                    projection=ChannelProjectionSpec(
                        channels=("AF7",), aggregationKind="single_channel"
                    ),
                )
            },
            params={"window_samples": 256, "hop_samples": 32, "detrend": "none"},
        )

        # Verify backend inventory exposes exact replay bounds, group, offset, loop, speed
        _assert_late_inventory(mgr, r_late.stream_output_key)

        psd_before = await _first_valid_psd(bus, tx_late.stream_output_key)
        assert psd_before.channels[0].dominantHz == pytest.approx(20.0, abs=1.0)

        # 2. Persist ExperimentSpec into ExperimentStore
        saved = exp_store.create(_build_f16_spec())

        # 3. Complete runtime teardown (zero leases, replays, transforms, groups)
        await mgr.release_lease(tx_late.lease_id)
        await mgr.release_lease(r_late.lease_id)
        await mgr.release_lease(r_early.lease_id)
        assert mgr.total_lease_count == 0
        assert mgr.active_replay_count == 0
        assert mgr.active_transform_count == 0
        assert len(mgr._groups) == 0  # noqa: SLF001

        # 4. Reopen from persisted ExperimentStore with fresh runtime group ID
        reloaded = exp_store.get(saved.id)
        assert reloaded.spec is not None
        fresh_grp = f"grp-{reloaded.id[:8]}-G-orig-fresh"
        grp_spec = reloaded.spec.logicalPlaybackGroups[0]
        early_src = reloaded.spec.logicalSources[0]
        late_src = reloaded.spec.logicalSources[1]
        tx_spec = reloaded.spec.logicalTransforms[0]

        r_early2 = mgr.acquire_replay_lease(
            client_id="c2",
            pane_id="p-early",
            subscription_key="replay:early:2",
            acquisition_token="tok-early-2",
            capture_id=early_src.captureId or "",
            start_seconds=early_src.startSeconds or 0.0,
            end_seconds=early_src.endSeconds,
            loop=False,
            speed=4.0,
        )
        r_late2 = mgr.acquire_replay_lease(
            client_id="c2",
            pane_id="p-late",
            subscription_key="replay:late:2",
            acquisition_token="tok-late-2",
            capture_id=late_src.captureId or "",
            group_id=fresh_grp,
            member_offset_sec=grp_spec.members[0].memberOffsetSec,
            start_seconds=late_src.startSeconds or 0.0,
            end_seconds=late_src.endSeconds,
            loop=grp_spec.loop,
            speed=grp_spec.speed,
        )
        tx_late2 = mgr.acquire_transform_lease(
            client_id="c2",
            pane_id="p-psd",
            subscription_key="slot:psd:2",
            acquisition_token="tok-tx-2",
            transform_id=tx_spec.transformId,
            transform_version=tx_spec.transformVersion,
            input_bindings={
                "signal": TransformInputBinding(
                    stream_output_key=r_late2.stream_output_key,
                    output_id="raw",
                    projection=tx_spec.inputRefs["signal"].projection,
                )
            },
            params=dict(tx_spec.params),
        )

        # Verify actual backend coordinates & numerical PSD match after reopen
        ts_early = await _first_ts(bus, r_early2.stream_output_key)
        ts_late = await _first_ts(bus, r_late2.stream_output_key)
        assert 0.0 <= ts_early.elapsedSecs[0] <= 2.0
        assert 2.5 <= ts_late.elapsedSecs[0] <= 4.5
        assert r_late2.group_id == fresh_grp
        assert r_late2.group_id != "G-orig"

        psd_after = await _first_valid_psd(bus, tx_late2.stream_output_key)
        assert psd_after.channels[0].dominantHz == pytest.approx(20.0, abs=1.0)
        assert psd_after.channels[0].psdUv2PerHz is not None
        assert psd_before.channels[0].psdUv2PerHz is not None
        assert psd_after.channels[0].psdUv2PerHz == pytest.approx(
            psd_before.channels[0].psdUv2PerHz, rel=1e-6
        )
    finally:
        await mgr.close()
        await bus.close()
        pool.shutdown()
        await acq.close()


@pytest.mark.anyio
async def test_f16_c11_ungrouped_source_policy_and_same_pane_range_replacement(
    tmp_path: Path,
) -> None:
    """C11-A + C11-C backend regression: ungrouped LogicalSourceSpec loop/speed persists and range replacement updates emitted coordinates/PSD."""
    acq, bus, mgr, pool, exp_store = _make_f16_harness(tmp_path)

    try:
        # 1. Persist an ungrouped derived source with explicit loop=False, speed=2.0.
        spec = ExperimentSpec(
            experimentSchemaVersion=1,
            name="C11-A Ungrouped Derived",
            description="",
            logicalSources=(
                LogicalSourceSpec(
                    logicalId="src-ungrouped-late",
                    kind="capture",
                    captureId="cap-two-band",
                    startSeconds=2.5,
                    endSeconds=4.5,
                    loop=False,
                    speed=2.0,
                ),
            ),
            logicalPlaybackGroups=(),
            logicalTransforms=(
                LogicalTransformSpec(
                    logicalTransformId="tx-1",
                    transformId="welch_psd",
                    transformVersion="1.0.0",
                    params={
                        "window_samples": 256,
                        "hop_samples": 32,
                        "detrend": "none",
                    },
                    inputRefs={
                        "signal": LogicalInputRef(
                            refKind="source",
                            logicalId="src-ungrouped-late",
                            outputId="raw",
                            projection=ChannelProjectionSpec(
                                channels=("AF7",), aggregationKind="single_channel"
                            ),
                        )
                    },
                ),
            ),
            panes=(
                ExperimentPaneSpec(
                    paneId="p-same",
                    title="Same Pane",
                    pluginId="scientific-psd-bands",
                    pluginVersion="1.0.0",
                    configSchemaVersion=1,
                    pluginConfig={},
                    userSlotRefs={
                        "signal": LogicalInputRef(
                            refKind="transform",
                            logicalId="tx-1",
                            outputId="psd",
                            projection=ChannelProjectionSpec(
                                channels=("AF7",), aggregationKind="single_channel"
                            ),
                        )
                    },
                    localPlayback=LocalPlaybackSpec(loop=True, speed=1.0),
                ),
            ),
            layout={},
        )
        saved = exp_store.create(spec)
        reloaded = exp_store.get(saved.id)
        assert reloaded.spec is not None
        src = reloaded.spec.logicalSources[0]
        assert src.loop is False
        assert src.speed == pytest.approx(2.0)

        # 2. Start sibling replay on [0..2s] and pane replay on [0..2s] (10 Hz).
        sibling = mgr.acquire_replay_lease(
            client_id="c1",
            pane_id="p-sibling",
            subscription_key="replay:p-sibling",
            acquisition_token="tok-sib-1",
            capture_id="cap-two-band",
            start_seconds=0.0,
            end_seconds=2.0,
            loop=True,
            speed=4.0,
        )
        old_pane = mgr.acquire_replay_lease(
            client_id="c1",
            pane_id="p-same",
            subscription_key="replay:p-same",
            acquisition_token="tok-same-1",
            capture_id="cap-two-band",
            start_seconds=0.0,
            end_seconds=2.0,
            loop=True,
            speed=4.0,
        )
        ts_old = await _first_ts(bus, old_pane.stream_output_key)
        assert 0.0 <= ts_old.elapsedSecs[0] <= 2.0

        # 3. Replace same pane's replay with persisted [2.5..4.5s] ungrouped source.
        await mgr.release_lease(old_pane.lease_id)
        new_pane = mgr.acquire_replay_lease(
            client_id="c1",
            pane_id="p-same",
            subscription_key="replay:p-same",
            acquisition_token="tok-same-2",
            capture_id=src.captureId or "",
            start_seconds=src.startSeconds or 0.0,
            end_seconds=src.endSeconds,
            loop=bool(src.loop),
            speed=float(src.speed or 1.0),
        )
        tx_new = mgr.acquire_transform_lease(
            client_id="c1",
            pane_id="p-same",
            subscription_key="slot:p-same",
            acquisition_token="tok-same-tx",
            transform_id="welch_psd",
            transform_version="1.0.0",
            input_bindings={
                "signal": TransformInputBinding(
                    stream_output_key=new_pane.stream_output_key,
                    output_id="raw",
                    projection=ChannelProjectionSpec(
                        channels=("AF7",), aggregationKind="single_channel"
                    ),
                )
            },
            params={"window_samples": 256, "hop_samples": 32, "detrend": "none"},
        )

        # Verify replacement emits [2.5..4.5s] coordinates & 20 Hz PSD while sibling stays alive.
        ts_new = await _first_ts(bus, new_pane.stream_output_key)
        assert 2.5 <= ts_new.elapsedSecs[0] <= 4.5
        psd_new = await _first_valid_psd(bus, tx_new.stream_output_key)
        assert psd_new.channels[0].dominantHz == pytest.approx(20.0, abs=1.0)
        assert sibling.stream_output_key in {
            o["stream_output_key"]
            for o in mgr.list_available_sources()["active_outputs"]  # type: ignore[index]
        }

        # Clean up all leases and assert zero leftovers.
        await mgr.release_lease(tx_new.lease_id)
        await mgr.release_lease(new_pane.lease_id)
        await mgr.release_lease(sibling.lease_id)
        assert mgr.total_lease_count == 0
        assert mgr.active_replay_count == 0
        assert mgr.active_transform_count == 0
    finally:
        await mgr.close()
        await bus.close()
        pool.shutdown()
        await acq.close()
