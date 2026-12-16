"""Synthetic regression tests for DOE-96 upstream EOF propagation in DSP transforms."""

from __future__ import annotations

import asyncio
import math

from backend.tests.visualization.helpers import (
    PROJ_AF7,
    make_ts_frame,
    new_delta_processor,
)
from backend.visualization.contracts import (
    DataEnvelope,
    EndEnvelope,
    StatusEnvelope,
    StreamEnvelope,
)
from backend.visualization.event_bus import VisualizationEventBus
from backend.visualization.transforms.delta import DualDeltaParams
from backend.visualization.transforms.welch_psd import WelchParams, WelchPsdProcessor
from backend.visualization.worker_pool import BoundedProcessorRunner, DspWorkerPool


def test_welch_psd_propagates_upstream_eof_to_ended_status_envelope() -> None:
    """F01/F02 (C5/C7a): Upstream signal EOF must emit StatusEnvelope(ended) on psd."""

    async def exercise() -> list[StreamEnvelope]:
        bus = VisualizationEventBus()
        pool = DspWorkerPool()
        out_key = "tx:doe96:welch"
        topic = bus.topic(out_key)
        sub = topic.subscribe()

        proc = WelchPsdProcessor(
            params=WelchParams(window_samples=256, hop_samples=32),
            projection=PROJ_AF7,
            stream_output_key=out_key,
            input_output_keys=("replay:a",),
            params_hash="doe96-welch",
        )
        runner = BoundedProcessorRunner(
            processor=proc,
            stream_output_key=out_key,
            output_ids=("psd",),
            pool=pool,
            publish=topic.publish,
        )
        try:
            for start in range(0, 256, 32):
                frame = make_ts_frame(
                    [float((start + i) % 17) for i in range(32)],
                    start_seq=start,
                    stream_key="replay:a",
                    channel="AF7",
                    capture_id="cap-synth",
                )
                runner.on_upstream_envelope(
                    "signal",
                    DataEnvelope(
                        streamOutputKey="replay:a",
                        streamEpoch=1,
                        outputId="raw",
                        payload=frame,
                    ),
                )

            runner.on_upstream_envelope(
                "signal",
                EndEnvelope(
                    streamOutputKey="replay:a",
                    streamEpoch=1,
                    reason="capture_eof",
                ),
            )
            await asyncio.sleep(0.25)
            envelopes: list[StreamEnvelope] = []
            while not sub.queue.empty():
                envelopes.append(sub.queue.get_nowait())
            return envelopes
        finally:
            runner.close()
            pool.shutdown()

    envelopes = asyncio.run(exercise())
    ended = [
        env
        for env in envelopes
        if isinstance(env, StatusEnvelope)
        and env.outputId == "psd"
        and env.slotState == "ended"
    ]
    assert ended, (
        "Expected WelchPsdProcessor to emit StatusEnvelope(ended) on signal EOF"
    )


def test_dual_delta_propagates_aligned_stream_eof_across_all_outputs() -> None:
    """F01/F02: Aligned DualDelta EOF emits StatusEnvelope(ended) on all outputs."""

    async def exercise() -> list[StreamEnvelope]:
        bus = VisualizationEventBus()
        pool = DspWorkerPool()
        out_key = "tx:doe96:delta"
        topic = bus.topic(out_key)
        sub = topic.subscribe()

        proc = new_delta_processor(DualDeltaParams(baseline_policy="paired_window"))
        runner = BoundedProcessorRunner(
            processor=proc,
            stream_output_key=out_key,
            output_ids=(
                "waveform_residual",
                "signed_spectral_delta",
                "relational_metrics",
            ),
            pool=pool,
            publish=topic.publish,
        )
        try:
            for start in range(0, 256, 32):
                fa = make_ts_frame(
                    [10.0 + i * 0.1 for i in range(32)],
                    start_seq=start,
                    stream_key="replay:a",
                    channel="AF7",
                    capture_id="cap-a",
                )
                fb = make_ts_frame(
                    [20.0 + i * 0.1 for i in range(32)],
                    start_seq=start,
                    stream_key="replay:b",
                    channel="AF8",
                    capture_id="cap-b",
                )
                runner.on_upstream_envelope(
                    "slotA",
                    DataEnvelope(
                        streamOutputKey="replay:a",
                        streamEpoch=1,
                        outputId="raw",
                        payload=fa,
                    ),
                )
                runner.on_upstream_envelope(
                    "slotB",
                    DataEnvelope(
                        streamOutputKey="replay:b",
                        streamEpoch=1,
                        outputId="raw",
                        payload=fb,
                    ),
                )

            runner.on_upstream_envelope(
                "slotA",
                EndEnvelope(
                    streamOutputKey="replay:a",
                    streamEpoch=1,
                    reason="capture_eof",
                ),
            )
            await asyncio.sleep(0.25)
            envelopes: list[StreamEnvelope] = []
            while not sub.queue.empty():
                envelopes.append(sub.queue.get_nowait())
            return envelopes
        finally:
            runner.close()
            pool.shutdown()

    envelopes = asyncio.run(exercise())
    ended_outputs = {
        env.outputId
        for env in envelopes
        if isinstance(env, StatusEnvelope) and env.slotState == "ended"
    }
    assert ended_outputs == {
        "waveform_residual",
        "signed_spectral_delta",
        "relational_metrics",
    }


def test_dual_delta_fixed_range_baseline_eof_keeps_running_when_cached() -> None:
    """Guard C24-A: fixed_range_mean slotA EOF keeps running when cached."""

    async def exercise() -> list[StreamEnvelope]:
        bus = VisualizationEventBus()
        pool = DspWorkerPool()
        out_key = "tx:doe96:delta-fixed"
        topic = bus.topic(out_key)
        sub = topic.subscribe()

        proc = new_delta_processor(DualDeltaParams(baseline_policy="fixed_range_mean"))
        runner = BoundedProcessorRunner(
            processor=proc,
            stream_output_key=out_key,
            output_ids=(
                "waveform_residual",
                "signed_spectral_delta",
                "relational_metrics",
            ),
            pool=pool,
            publish=topic.publish,
        )
        try:
            for start in range(0, 1024, 32):
                fa = make_ts_frame(
                    [
                        15.0 * math.sin(math.tau * 10.0 * (start + i) / 256.0)
                        for i in range(32)
                    ],
                    start_seq=start,
                    stream_key="replay:a",
                    channel="AF7",
                    capture_id="cap-a",
                )
                fb = make_ts_frame(
                    [
                        25.0 * math.sin(math.tau * 10.0 * (start + i) / 256.0)
                        for i in range(32)
                    ],
                    start_seq=start,
                    stream_key="replay:b",
                    channel="AF8",
                    capture_id="cap-b",
                )
                runner.on_upstream_envelope(
                    "slotA",
                    DataEnvelope(
                        streamOutputKey="replay:a",
                        streamEpoch=1,
                        outputId="raw",
                        payload=fa,
                    ),
                )
                runner.on_upstream_envelope(
                    "slotB",
                    DataEnvelope(
                        streamOutputKey="replay:b",
                        streamEpoch=1,
                        outputId="raw",
                        payload=fb,
                    ),
                )
                await asyncio.sleep(0.01)

            runner.on_upstream_envelope(
                "slotA",
                EndEnvelope(
                    streamOutputKey="replay:a",
                    streamEpoch=1,
                    reason="capture_eof",
                ),
            )
            await asyncio.sleep(0.25)
            envelopes: list[StreamEnvelope] = []
            while not sub.queue.empty():
                envelopes.append(sub.queue.get_nowait())
            return envelopes
        finally:
            runner.close()
            pool.shutdown()

    envelopes = asyncio.run(exercise())
    spectral_ended_after_cache = [
        env
        for env in envelopes
        if isinstance(env, StatusEnvelope)
        and env.slotState == "ended"
        and env.outputId in ("signed_spectral_delta", "relational_metrics")
    ]
    assert spectral_ended_after_cache == []


def test_dual_delta_fixed_range_insufficient_baseline_eof_propagates_ended() -> None:
    """F07: Short fixed_range_mean slotA EOF emits ended/insufficient."""

    async def exercise() -> list[StreamEnvelope]:
        bus = VisualizationEventBus()
        pool = DspWorkerPool()
        out_key = "tx:doe96:delta-short"
        topic = bus.topic(out_key)
        sub = topic.subscribe()
        proc = new_delta_processor(DualDeltaParams(baseline_policy="fixed_range_mean"))
        runner = BoundedProcessorRunner(
            processor=proc,
            stream_output_key=out_key,
            output_ids=(
                "waveform_residual",
                "signed_spectral_delta",
                "relational_metrics",
            ),
            pool=pool,
            publish=topic.publish,
        )
        try:
            fa = make_ts_frame(
                [10.0 + i * 0.1 for i in range(32)],
                start_seq=0,
                stream_key="replay:a",
                channel="AF7",
                capture_id="cap-a",
            )
            fb = make_ts_frame(
                [20.0 + i * 0.1 for i in range(32)],
                start_seq=0,
                stream_key="replay:b",
                channel="AF8",
                capture_id="cap-b",
            )
            runner.on_upstream_envelope(
                "slotA",
                DataEnvelope(
                    streamOutputKey="replay:a",
                    streamEpoch=1,
                    outputId="raw",
                    payload=fa,
                ),
            )
            runner.on_upstream_envelope(
                "slotB",
                DataEnvelope(
                    streamOutputKey="replay:b",
                    streamEpoch=1,
                    outputId="raw",
                    payload=fb,
                ),
            )
            await asyncio.sleep(0.05)
            runner.on_upstream_envelope(
                "slotA",
                EndEnvelope(
                    streamOutputKey="replay:a",
                    streamEpoch=1,
                    reason="capture_eof",
                ),
            )
            await asyncio.sleep(0.25)
            envelopes: list[StreamEnvelope] = []
            while not sub.queue.empty():
                envelopes.append(sub.queue.get_nowait())
            return envelopes
        finally:
            runner.close()
            pool.shutdown()

    envelopes = asyncio.run(exercise())
    ended_spectral = [
        env
        for env in envelopes
        if isinstance(env, StatusEnvelope)
        and env.slotState == "ended"
        and env.reason == "insufficient_data"
        and env.outputId == "signed_spectral_delta"
    ]
    assert ended_spectral


def test_dual_delta_fixed_range_target_b_eof_emits_ended_after_valid_cache() -> None:
    """F07: After valid cache, target slotB EOF must still emit ended."""

    async def exercise() -> list[StreamEnvelope]:
        bus = VisualizationEventBus()
        pool = DspWorkerPool()
        out_key = "tx:doe96:delta-b-eof"
        topic = bus.topic(out_key)
        sub = topic.subscribe()
        proc = new_delta_processor(DualDeltaParams(baseline_policy="fixed_range_mean"))
        runner = BoundedProcessorRunner(
            processor=proc,
            stream_output_key=out_key,
            output_ids=(
                "waveform_residual",
                "signed_spectral_delta",
                "relational_metrics",
            ),
            pool=pool,
            publish=topic.publish,
        )
        try:
            for start in range(0, 1024, 32):
                fa = make_ts_frame(
                    [
                        15.0 * math.sin(math.tau * 10.0 * (start + i) / 256.0)
                        for i in range(32)
                    ],
                    start_seq=start,
                    stream_key="replay:a",
                    channel="AF7",
                    capture_id="cap-a",
                )
                fb = make_ts_frame(
                    [
                        25.0 * math.sin(math.tau * 10.0 * (start + i) / 256.0)
                        for i in range(32)
                    ],
                    start_seq=start,
                    stream_key="replay:b",
                    channel="AF8",
                    capture_id="cap-b",
                )
                runner.on_upstream_envelope(
                    "slotA",
                    DataEnvelope(
                        streamOutputKey="replay:a",
                        streamEpoch=1,
                        outputId="raw",
                        payload=fa,
                    ),
                )
                runner.on_upstream_envelope(
                    "slotB",
                    DataEnvelope(
                        streamOutputKey="replay:b",
                        streamEpoch=1,
                        outputId="raw",
                        payload=fb,
                    ),
                )
                await asyncio.sleep(0.01)

            runner.on_upstream_envelope(
                "slotA",
                EndEnvelope(
                    streamOutputKey="replay:a", streamEpoch=1, reason="capture_eof"
                ),
            )
            await asyncio.sleep(0.1)
            runner.on_upstream_envelope(
                "slotB",
                EndEnvelope(
                    streamOutputKey="replay:b", streamEpoch=1, reason="capture_eof"
                ),
            )
            await asyncio.sleep(0.25)
            envelopes: list[StreamEnvelope] = []
            while not sub.queue.empty():
                envelopes.append(sub.queue.get_nowait())
            return envelopes
        finally:
            runner.close()
            pool.shutdown()

    envelopes = asyncio.run(exercise())
    ended_outputs = {
        env.outputId
        for env in envelopes
        if isinstance(env, StatusEnvelope) and env.slotState == "ended"
    }
    assert {"signed_spectral_delta", "relational_metrics"} <= ended_outputs
