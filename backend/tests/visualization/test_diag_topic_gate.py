"""Unit guard tests for DOE-96 TopicGateManager & RecordedLiveController."""

from __future__ import annotations

import asyncio
import json
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

DIAG_DIR = (
    Path(__file__).resolve().parents[3] / "experiments" / "visualizer-eeg-diagnostic"
)
if str(DIAG_DIR) not in sys.path:
    sys.path.insert(0, str(DIAG_DIR))

from diag_server import build_diag_app  # type: ignore[import-not-found]  # noqa: E402
from recorded_live_adapter import (  # type: ignore[import-not-found]  # noqa: E402
    RecordedLiveController,
)
from topic_gate import TopicGateManager  # type: ignore[import-not-found]  # noqa: E402

from backend.visualization.contracts import (  # noqa: E402
    ChannelMeta,
    ChannelProjectionSpec,
    DataEnvelope,
    DerivationProvenance,
    ResetEnvelope,
    StatusEnvelope,
    TimeSeriesFrame,
)
from backend.visualization.event_bus import VisualizationEventBus  # noqa: E402
from backend.visualization.transforms.welch_psd import (  # noqa: E402
    WelchParams,
    WelchPsdProcessor,
)
from backend.visualization.worker_pool import (  # noqa: E402
    BoundedProcessorRunner,
    DspWorkerPool,
)


def _make_ts_data_envelope(key: str, *, epoch: int, seq: int) -> DataEnvelope:
    frame = TimeSeriesFrame(
        streamEpoch=epoch,
        provenance=DerivationProvenance(
            streamOutputKey=key,
            producerId="capture_replay",
            producerVersion="1.0.0",
            captureId="diag-cap-a",
            paramsHash="test-params",
        ),
        sampleRateHz=256.0,
        timestampSource="sample-relative",
        elapsedOrigin="capture_start",
        channels=(
            ChannelMeta(channelId="AF7", label="AF7"),
            ChannelMeta(channelId="AF8", label="AF8"),
        ),
        sampleSequences=(seq,),
        sampleTimestampsUs=(seq * 3906,),
        elapsedSecs=(seq / 256.0,),
        samples=((1.0, 2.0),),
    )
    return DataEnvelope(
        streamOutputKey=key,
        streamEpoch=epoch,
        outputId="primary",
        payload=frame,
    )


def test_topic_gate_silent_hold_and_resume() -> None:
    now_ms = [100.0]
    bus = VisualizationEventBus()
    gate = TopicGateManager(clock_ms=lambda: now_ms[0])
    gate.install(bus)

    topic = bus.topic("replay:test:primary")
    sub = topic.subscribe()
    topic.publish(_make_ts_data_envelope("replay:test:primary", epoch=0, seq=1))
    assert sub.queue.qsize() == 1

    now_ms[0] = 500.0
    gate.hold_silent("replay:test:primary")
    topic.publish(_make_ts_data_envelope("replay:test:primary", epoch=0, seq=2))
    topic.publish(_make_ts_data_envelope("replay:test:primary", epoch=0, seq=3))
    assert sub.queue.qsize() == 1

    snap = gate.snapshot()[0]
    assert snap["mode"] == "held_silent"
    assert snap["attempted"] == 3
    assert snap["forwarded"] == 1
    assert snap["dropped"] == 2
    assert snap["dropped_after_stop"] == 2
    assert snap["t_source_stop_ms"] == 500.0

    gate.resume("replay:test:primary")
    topic.publish(_make_ts_data_envelope("replay:test:primary", epoch=0, seq=4))
    assert sub.queue.qsize() == 2


def test_topic_gate_latched_terminal_blocks_same_epoch_and_clears_on_higher_epoch() -> (
    None
):
    bus = VisualizationEventBus()
    gate = TopicGateManager(clock_ms=lambda: 250.0)
    gate.install(bus)

    topic = bus.topic("replay:test:primary")
    sub = topic.subscribe()
    topic.publish(_make_ts_data_envelope("replay:test:primary", epoch=1, seq=1))
    gate.terminate("replay:test:primary", terminal_kind="ended", reason="capture_eof")
    assert topic.slot_state == "ended"
    assert sub.queue.qsize() == 2  # initial data + EndEnvelope

    # Same-epoch continuing data must be dropped while latched.
    topic.publish(_make_ts_data_envelope("replay:test:primary", epoch=1, seq=2))
    assert sub.queue.qsize() == 2

    # Explicit epoch-advancing reset clears the terminal latch cleanly.
    topic.publish(
        ResetEnvelope(
            streamOutputKey="replay:test:primary",
            streamEpoch=2,
            scope="upstream_stream",
            reason="seek",
        )
    )
    topic.publish(_make_ts_data_envelope("replay:test:primary", epoch=2, seq=3))
    assert sub.queue.qsize() == 4
    assert topic.slot_state == "ready"


def test_recorded_live_adapter_start_held_and_disconnect(tmp_path: Path) -> None:
    cap_dir = tmp_path / "cap_A"
    cap_dir.mkdir(parents=True)
    (cap_dir / "samples.ndjson").write_text("", encoding="utf-8")

    ctrl = RecordedLiveController({"cap_A": cap_dir}, clock_ms=lambda: 123.0)
    ctrl.configure(capture_alias="cap_A", start_held=True)
    adapter = ctrl.create_adapter()

    async def exercise() -> list[str]:
        gen = adapter.events("diag-recorded-ms03")
        first = await gen.__anext__()
        assert first.type == "connection"
        assert first.state == "connected"
        assert ctrl.state.status == "connected_held"

        ctrl.trigger_disconnect()
        second = await gen.__anext__()
        assert second.type == "connection"
        assert second.state == "disconnected"
        with pytest.raises(StopAsyncIteration):
            await gen.__anext__()
        return [first.state, second.state]

    states = asyncio.run(exercise())
    assert states == ["connected", "disconnected"]
    assert ctrl.stats()["samples_emitted"] == 0


def test_topic_gate_terminate_non_ended_uses_status_envelope() -> None:
    bus = VisualizationEventBus()
    gate = TopicGateManager(clock_ms=lambda: 999.0)
    gate.install(bus)
    topic = bus.topic("tx:test:psd")
    sub = topic.subscribe()
    topic.publish(
        StatusEnvelope(
            streamOutputKey="tx:test:psd",
            streamEpoch=0,
            outputId="psd",
            scope="upstream_stream",
            slotState="warming_up",
            reason="initial",
        )
    )
    gate.terminate("tx:test:psd", terminal_kind="error", reason="diag_forced_error")
    assert topic.slot_state == "error"
    assert sub.queue.qsize() == 2


def test_diag_status_reports_leases_transforms_topics_and_clock(tmp_path: Path) -> None:
    snap_dir = tmp_path / "snap"
    cap_dir = snap_dir / "recordings" / "cap-synth"
    cap_dir.mkdir(parents=True)
    (cap_dir / "samples.ndjson").write_text("", encoding="utf-8")
    manifest = {
        "db_path": str(snap_dir / "diag.sqlite"),
        "captures": {"cap_A": {"capture_id": "cap-synth"}},
    }
    (snap_dir / "manifest.json").write_text(json.dumps(manifest), encoding="utf-8")

    app = build_diag_app(snap_dir)
    with TestClient(app) as client:
        resp = client.get("/api/_diag/status")
        assert resp.status_code == 200
        body = resp.json()
        assert isinstance(body["server_now_ms"], float)
        assert body["leases"] == []
        assert body["transforms"] == []
        assert isinstance(body["topics"], list)
        assert "live_adapter" in body
        assert client.post("/api/_diag/topic/replay:missing/hold").status_code == 404
        assert client.get("/api/_diag/status").json()["topics"] == []


def test_diag_terminate_runs_on_event_loop_and_propagates_welch_psd_eof(
    tmp_path: Path,
) -> None:
    snap_dir = tmp_path / "snap"
    cap_dir = snap_dir / "recordings" / "cap-synth"
    cap_dir.mkdir(parents=True)
    (cap_dir / "samples.ndjson").write_text("", encoding="utf-8")
    manifest = {
        "db_path": str(snap_dir / "diag.sqlite"),
        "captures": {"cap_A": {"capture_id": "cap-synth"}},
    }
    (snap_dir / "manifest.json").write_text(json.dumps(manifest), encoding="utf-8")

    app = build_diag_app(snap_dir)
    with TestClient(app) as client:
        viz = app.state.visualization_service
        pool = DspWorkerPool(max_workers=1)

        async def setup_runner() -> BoundedProcessorRunner:
            up_key = "replay:test:src"
            tx_key = "tx:test:welch"
            proc = WelchPsdProcessor(
                params=WelchParams(),
                projection=ChannelProjectionSpec(
                    channels=("AF7",), aggregationKind="single_channel"
                ),
                stream_output_key=tx_key,
                input_output_keys=(up_key,),
                params_hash="test",
            )
            runner = BoundedProcessorRunner(
                pool=pool,
                processor=proc,
                stream_output_key=tx_key,
                output_ids=("psd",),
                publish=lambda env: viz.bus.topic(tx_key).publish(env),
            )
            viz.bus.topic(up_key).add_internal_listener(
                lambda env: runner.on_upstream_envelope("signal", env)
            )
            viz.bus.topic(up_key).publish(
                _make_ts_data_envelope(up_key, epoch=0, seq=1)
            )
            await asyncio.sleep(0.05)
            return runner

        assert client.portal is not None
        runner = client.portal.call(setup_runner)
        try:
            response = client.post(
                "/api/_diag/topic/replay:test:src/terminate",
                json={"terminal_kind": "ended"},
            )
            assert response.status_code == 200

            async def wait_for_terminal() -> str:
                for _ in range(100):
                    state = viz.bus.topic("tx:test:welch").slot_state
                    if state == "ended":
                        return state
                    await asyncio.sleep(0.01)
                return viz.bus.topic("tx:test:welch").slot_state

            assert client.portal.call(wait_for_terminal) == "ended"
        finally:
            client.portal.call(runner.close)
            pool.shutdown()


def test_gate_rewraps_recreated_topic_and_injects_into_current_listeners() -> None:
    """A released/recreated transform key must use its new topic instance."""
    bus = VisualizationEventBus()
    gate = TopicGateManager()
    gate.install(bus)
    key = "tx:reused"
    old_topic = bus.topic(key)
    bus.remove_topic(key)
    topic = bus.topic(key)
    assert topic is not old_topic
    sub = topic.subscribe()
    gate.hold_silent(key)
    topic.publish(_make_ts_data_envelope(key, epoch=0, seq=1))
    assert sub.queue.empty()
    gate.terminate(key)
    assert sub.queue.qsize() == 1
    assert topic.slot_state == "ended"


def test_silent_gate_drops_loop_wrap_without_counting_status_as_data() -> None:
    """Silent loss spans loop boundaries without resetting host freshness."""
    bus = VisualizationEventBus()
    gate = TopicGateManager()
    gate.install(bus)
    key = "replay:loop"
    topic = bus.topic(key)
    sub = topic.subscribe()
    topic.publish(_make_ts_data_envelope(key, epoch=0, seq=1))
    gate.hold_silent(key)
    topic.publish(
        ResetEnvelope(
            streamOutputKey=key,
            streamEpoch=1,
            scope="upstream_stream",
            reason="loop_wrap",
        )
    )
    topic.publish(_make_ts_data_envelope(key, epoch=1, seq=2))
    assert sub.queue.qsize() == 1
    record = gate.snapshot()[0]
    assert record["forwarded_after_stop"] == 0
    assert record["data_forwarded"] == 1
    assert record["data_dropped_after_stop"] == 1
