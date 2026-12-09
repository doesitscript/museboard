"""Permanent behavioral regressions for Codex Cycle 023 findings (C23-A–C23-C).

Covers:
- C23-A / F27: O(window_samples) whole-range Welch baseline without 60 s truncation,
  derived-source baseline completion on EOF, explicit insufficient_data on empty EOF,
  and full-service emitted fixed_range_mean subtraction with isolated tmp_path storage.
- C23-B / F28: Explicit clock discontinuity / +10 s gap handling (flush, gapped status,
  forwarded residual gap metadata, downstream Welch) and truthful derived sample-rate
  propagation (128 Hz residual + 128 Hz raw -> 201; + 256 Hz raw -> 422).
- C23-C / F29: Bounded FIFO terminal admission ordering so later or sustained sibling
  traffic cannot overtake or starve EOF, in both slot orders and under mailbox drops.
"""

from __future__ import annotations

import asyncio
import math
import threading
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import pytest
from fastapi.testclient import TestClient
from pydantic import BaseModel

from backend.acquisition.protocol import EegEvent
from backend.app import create_app
from backend.capture.models import Capture
from backend.capture.samples import SampleRow
from backend.tests.visualization.test_delta_and_sync import (
    _make_ts_frame,
    _new_delta_processor,
)
from backend.visualization.contracts import (
    ChannelProjectionSpec,
    DataEnvelope,
    EndEnvelope,
    ResetEnvelope,
    SignedSpectralDeltaFrame,
    TimeSeriesFrame,
    TypedSignalFrame,
)
from backend.visualization.registry import SourceProviderDescriptor
from backend.visualization.transforms.delta import (
    DualDeltaParams,
    build_capture_baseline_loader,
)
from backend.visualization.transforms.welch_psd import WelchParams, WelchPsdProcessor
from backend.visualization.worker_pool import BoundedProcessorRunner, DspWorkerPool


def _sine_frame(  # noqa: PLR0913 -- Test fixture factory.
    start: int,
    *,
    slot: str = "A",
    capture_id: str | None = "same",
    source_run_id: str | None = None,
    n: int = 32,
    freq_hz: float = 10.0,
    amp_uv: float = 10.0,
    stream_key: str | None = None,
) -> TimeSeriesFrame:
    vals = [
        amp_uv * math.sin(math.tau * freq_hz * (start + i) / 256.0) for i in range(n)
    ]
    return _make_ts_frame(
        vals,
        start_seq=start,
        stream_key=stream_key or f"c23:{slot}",
        channel="AF7" if slot == "A" else "AF8",
        capture_id=capture_id,
        source_run_id=source_run_id,
    )


def test_c23a_streaming_64sec_no_truncation_and_derived_baseline_completion(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """C23-A / F27: 64 s baseline never truncates; derived A completes on EOF."""
    proc_long = _new_delta_processor(
        DualDeltaParams(
            baseline_policy="fixed_range_mean",
            baseline_start_sec=0.0,
            baseline_end_sec=64.0,
            window_samples=256,
            hop_samples=256,
        )
    )
    out: dict[str, TypedSignalFrame] = {}
    for start in range(0, 64 * 256, 64):
        out = proc_long.process(
            {
                "slotA": _sine_frame(start, slot="A", capture_id="cap-a", n=64),
                "slotB": _sine_frame(start, slot="B", capture_id="cap-b", n=64),
            },
            stream_epoch=0,
        )
    spec_long = out["signed_spectral_delta"]
    assert isinstance(spec_long, SignedSpectralDeltaFrame)
    assert spec_long.status == "valid"
    assert spec_long.inputWindowA.windowSampleCount == 16384
    assert spec_long.inputWindowA.endSequence == 16383
    assert proc_long._cached_baseline is not None
    assert proc_long._streaming_baseline_acc is None

    # Derived-source A with real production loader completes on EOF.
    monkeypatch.setenv("MUSEBOARD_RECORDINGS_ROOT", str(tmp_path / "recordings"))
    db_path = tmp_path / "c23a-derived.sqlite"
    with TestClient(create_app(database=db_path)) as client:
        captures = client.app.state.acquisition_service.captures  # type: ignore[attr-defined]
        assert captures.root.resolve().is_relative_to(tmp_path.resolve())
        loader = build_capture_baseline_loader(captures)
        proc_derived = _new_delta_processor(
            DualDeltaParams(
                baseline_policy="fixed_range_mean",
                baseline_start_sec=0.0,
                baseline_end_sec=4.0,
            ),
            baseline_loader=loader,
        )
        for start in range(0, 1024, 32):
            proc_derived.process(
                {
                    "slotA": _sine_frame(
                        start,
                        slot="A",
                        capture_id="cap-a",
                        stream_key="tx:gain-baseline",
                        amp_uv=20.0,
                    ),
                    "slotB": _sine_frame(
                        start,
                        slot="B",
                        capture_id=None,
                        source_run_id="live-b",
                        stream_key="live:other",
                        amp_uv=10.0,
                    ),
                },
                stream_epoch=0,
            )
        proc_derived.mark_slot_ended("slotA")
        assert proc_derived._cached_baseline is not None
        assert proc_derived._cached_baseline.window.windowSampleCount == 1024
        post_eof = proc_derived.process(
            {
                "slotB": _sine_frame(
                    1024,
                    slot="B",
                    capture_id=None,
                    source_run_id="live-b",
                    stream_key="live:other",
                    amp_uv=10.0,
                )
            },
            stream_epoch=0,
        )
        assert "signed_spectral_delta" in post_eof
        assert "relational_metrics" in post_eof
        spec_derived = post_eof["signed_spectral_delta"]
        assert isinstance(spec_derived, SignedSpectralDeltaFrame)
        assert spec_derived.status == "valid"
        assert spec_derived.baselinePolicy == "fixed_range_mean"

        # Insufficient derived baseline on EOF reports explicit insufficient_data.
        proc_short = _new_delta_processor(
            DualDeltaParams(
                baseline_policy="fixed_range_mean",
                baseline_start_sec=0.0,
                baseline_end_sec=4.0,
                window_samples=256,
            ),
            baseline_loader=loader,
        )
        for b_start in range(0, 256, 64):
            proc_short.process(
                {
                    "slotA": _sine_frame(
                        0, slot="A", capture_id="cap-a", stream_key="tx:short"
                    )
                    if b_start == 0
                    else _sine_frame(
                        32, slot="A", capture_id="cap-a", stream_key="tx:short"
                    ),
                    "slotB": _sine_frame(
                        b_start, slot="B", capture_id=None, source_run_id="live-b", n=64
                    ),
                },
                stream_epoch=0,
            )
        proc_short.mark_slot_ended("slotA")
        short_out = proc_short.process(
            {
                "slotB": _sine_frame(
                    256, slot="B", capture_id=None, source_run_id="live-b", n=64
                )
            },
            stream_epoch=0,
        )
        spec_short = short_out["signed_spectral_delta"]
        assert isinstance(spec_short, SignedSpectralDeltaFrame)
        assert spec_short.status == "insufficient_data"


def test_c23a_service_emitted_fixed_baseline_subtraction(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """C23-A / F27: Verify emitted fixed_range_mean output via VisualizationService."""
    monkeypatch.setenv("MUSEBOARD_RECORDINGS_ROOT", str(tmp_path / "recordings"))
    db_path = tmp_path / "c23a-service.sqlite"
    with TestClient(create_app(database=db_path)) as client:
        acq = client.app.state.acquisition_service  # type: ignore[attr-defined]
        viz = client.app.state.visualization_service  # type: ignore[attr-defined]
        assert acq.captures.root.resolve().is_relative_to(tmp_path.resolve())

        cap_id = "cap-c23a-nonstat"
        cap_dir = acq.captures.root / cap_id
        cap_dir.mkdir(parents=True, exist_ok=True)
        with (cap_dir / "samples.ndjson").open("w", encoding="utf-8") as fh:
            for seq in range(1024):
                t = seq / 256.0
                freq = 10.0 if seq < 512 else 20.0
                v = 10.0 * math.sin(math.tau * freq * t)
                ev = EegEvent(
                    schema_version=1,
                    sdk_version="0.1.8",
                    type="eeg",
                    sequence=seq,
                    timestamp_us=round(t * 1_000_000),
                    channels=["TP9", "AF7", "AF8", "TP10"],
                    values=[v, v, v, v],
                )
                fh.write(
                    SampleRow(elapsed_seconds=t, event=ev).model_dump_json() + "\n"
                )
        now = datetime.now(UTC)
        acq.captures.store.save(
            Capture(
                id=cap_id,
                run_id="run-c23a",
                sdk_version="openmuse-bleak",
                transport="openmuse",
                transport_version="0.1.0",
                source_hash="sha256:c23a",
                status="stopped",
                started_at=now,
                ended_at=now,
                sample_count=1024,
                elapsed_seconds=4.0,
            )
        )

        r1 = client.post(
            "/api/visualization/replay",
            json={
                "client_id": "c23a",
                "pane_id": "p1",
                "subscription_key": "rA",
                "acquisition_token": "rA-1",
                "capture_id": cap_id,
                "start_seconds": 0.0,
                "end_seconds": 4.0,
                "loop": False,
                "speed": 4.0,
            },
        )
        assert r1.status_code == 201, r1.text
        key_a = r1.json()["stream_output_key"]

        proj_a = {"channels": ["AF7"], "aggregationKind": "single_channel"}
        proj_b = {"channels": ["AF8"], "aggregationKind": "single_channel"}
        tx = client.post(
            "/api/visualization/transforms/instances",
            json={
                "client_id": "c23a",
                "pane_id": "p1",
                "subscription_key": "tx-fixed",
                "acquisition_token": "tx-fixed-1",
                "transform_id": "dual_delta",
                "transform_version": "1.0.0",
                "input_bindings": {
                    "slotA": {
                        "stream_output_key": key_a,
                        "output_id": "raw",
                        "projection": proj_a,
                    },
                    "slotB": {
                        "stream_output_key": key_a,
                        "output_id": "raw",
                        "projection": proj_b,
                    },
                },
                "params": {
                    "baseline_policy": "fixed_range_mean",
                    "window_samples": 256,
                    "hop_samples": 128,
                },
            },
        )
        assert tx.status_code == 201, tx.text
        tx_key = tx.json()["stream_output_key"]

        emitted: list[SignedSpectralDeltaFrame] = []
        done = threading.Event()

        def _on_env(env: object) -> None:
            if (
                isinstance(env, DataEnvelope)
                and isinstance(env.payload, SignedSpectralDeltaFrame)
                and env.payload.status == "valid"
            ):
                emitted.append(env.payload)
                done.set()

        topic = viz.bus.topic(tx_key)
        lid = topic.add_internal_listener(_on_env)
        try:
            assert done.wait(timeout=5.0), "Expected valid fixed_range_mean frame"
        finally:
            topic.remove_internal_listener(lid)
            client.delete(f"/api/visualization/leases/{tx.json()['lease_id']}")
            client.delete(f"/api/visualization/leases/{r1.json()['lease_id']}")

        frame = emitted[0]
        assert frame.baselinePolicy == "fixed_range_mean"
        assert frame.inputWindowA.windowSampleCount == 1024
        assert frame.inputWindowA.startSequence == 0
        assert frame.inputWindowA.endSequence == 1023
        assert viz.leases.active_lease_count == 0


def test_c23b_explicit_clock_gap_and_derived_sample_rate_chain(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """C23-B / F28: Explicit clock gaps + downstream Welch + derived 128 Hz chain."""
    proc = _new_delta_processor(
        DualDeltaParams(
            window_samples=64, correlation_window_samples=64, hop_samples=32
        )
    )
    first_out = proc.process(
        {"slotA": _sine_frame(0, slot="A"), "slotB": _sine_frame(0, slot="B")},
        stream_epoch=0,
    )
    assert "waveform_residual" in first_out

    def _with_clock_gap(f: TimeSeriesFrame) -> TimeSeriesFrame:
        return f.model_copy(
            update={
                "elapsedSecs": tuple(t + 10.0 for t in f.elapsedSecs),
                "sampleTimestampsUs": tuple(
                    t + 10_000_000 for t in f.sampleTimestampsUs
                ),
                "discontinuityBeforeFirstSample": "sample_clock_discontinuity",
                "gapDurationBeforeFirstSampleSec": 10.0,
            }
        )

    second_out = proc.process(
        {
            "slotA": _with_clock_gap(_sine_frame(32, slot="A")),
            "slotB": _with_clock_gap(_sine_frame(32, slot="B")),
        },
        stream_epoch=0,
    )
    spec = second_out["signed_spectral_delta"]
    res = second_out["waveform_residual"]
    assert isinstance(spec, SignedSpectralDeltaFrame)
    assert isinstance(res, TimeSeriesFrame)
    assert spec.status == "gapped"
    assert spec.inputWindowA.windowSampleCount == 32
    assert spec.inputWindowA.centerElapsedSec > 10.0
    assert res.discontinuityBeforeFirstSample == "sample_clock_discontinuity"
    assert res.gapDurationBeforeFirstSampleSec == pytest.approx(10.0)

    welch = WelchPsdProcessor(
        params=WelchParams(window_samples=64, hop_samples=32),
        projection=ChannelProjectionSpec(
            channels=("AF8-AF7",), aggregationKind="single_channel"
        ),
        stream_output_key="tx:down-welch",
        input_output_keys=("tx:dual-1",),
        params_hash="h",
    )
    w1 = welch.process({"signal": first_out["waveform_residual"]}, stream_epoch=0)
    assert getattr(w1.get("psd"), "channels", [None])[0].status == "warming_up"
    w2 = welch.process({"signal": res}, stream_epoch=0)
    assert getattr(w2.get("psd"), "channels", [None])[0].status in {
        "warming_up",
        "gapped",
    }

    class _RateParams(BaseModel):
        tag: str = "x"

    class _RateSource:
        version = "1.0.0"
        params_model = _RateParams

        def __init__(self, kind: str, rate_hz: float) -> None:
            self.source_kind = kind
            self._rate_hz = rate_hz

        def describe(self) -> SourceProviderDescriptor:
            return SourceProviderDescriptor(
                source_kind=self.source_kind,
                version=self.version,
                display_name=f"Synthetic {self._rate_hz} Hz",
                output_kind="time_series",
                units="uV",
                sample_rate_hz=self._rate_hz,
            )

        async def open_stream(self, params: Any, cancel_event: asyncio.Event) -> Any:
            del params
            await cancel_event.wait()
            if False:  # pragma: no cover
                yield

    monkeypatch.setenv("MUSEBOARD_RECORDINGS_ROOT", str(tmp_path / "recordings"))
    with TestClient(create_app(database=tmp_path / "c23b-rates.sqlite")) as client:
        viz = client.app.state.visualization_service  # type: ignore[attr-defined]
        viz.source_registry.register(_RateSource("c23_128", 128.0))
        viz.source_registry.register(_RateSource("c23_256", 256.0))
        s128 = client.post(
            "/api/visualization/sources/open",
            json={
                "client_id": "c23b",
                "pane_id": "p",
                "subscription_key": "s128",
                "acquisition_token": "s128-1",
                "source_kind": "c23_128",
            },
        )
        s256 = client.post(
            "/api/visualization/sources/open",
            json={
                "client_id": "c23b",
                "pane_id": "p",
                "subscription_key": "s256",
                "acquisition_token": "s256-1",
                "source_kind": "c23_256",
            },
        )
        assert s128.status_code == 201
        assert s256.status_code == 201
        k128 = s128.json()["stream_output_key"]
        k256 = s256.json()["stream_output_key"]
        raw_proj = {"channels": ["AF7"], "aggregationKind": "single_channel"}
        res_proj = {"channels": ["AF7-AF7"], "aggregationKind": "single_channel"}

        tx1 = client.post(
            "/api/visualization/transforms/instances",
            json={
                "client_id": "c23b",
                "pane_id": "p",
                "subscription_key": "tx1",
                "acquisition_token": "tx1",
                "transform_id": "dual_delta",
                "transform_version": "1.0.0",
                "input_bindings": {
                    "slotA": {
                        "stream_output_key": k128,
                        "output_id": "raw",
                        "projection": raw_proj,
                    },
                    "slotB": {
                        "stream_output_key": k128,
                        "output_id": "raw",
                        "projection": raw_proj,
                    },
                },
                "params": {},
            },
        )
        assert tx1.status_code == 201, tx1.text
        tx1_key = tx1.json()["stream_output_key"]

        tx2 = client.post(
            "/api/visualization/transforms/instances",
            json={
                "client_id": "c23b",
                "pane_id": "p",
                "subscription_key": "tx2",
                "acquisition_token": "tx2",
                "transform_id": "dual_delta",
                "transform_version": "1.0.0",
                "input_bindings": {
                    "slotA": {
                        "stream_output_key": tx1_key,
                        "output_id": "waveform_residual",
                        "projection": res_proj,
                    },
                    "slotB": {
                        "stream_output_key": k128,
                        "output_id": "raw",
                        "projection": raw_proj,
                    },
                },
                "params": {},
            },
        )
        assert tx2.status_code == 201, tx2.text

        tx_bad = client.post(
            "/api/visualization/transforms/instances",
            json={
                "client_id": "c23b",
                "pane_id": "p",
                "subscription_key": "txbad",
                "acquisition_token": "txbad",
                "transform_id": "dual_delta",
                "transform_version": "1.0.0",
                "input_bindings": {
                    "slotA": {
                        "stream_output_key": tx1_key,
                        "output_id": "waveform_residual",
                        "projection": res_proj,
                    },
                    "slotB": {
                        "stream_output_key": k256,
                        "output_id": "raw",
                        "projection": raw_proj,
                    },
                },
                "params": {},
            },
        )
        assert tx_bad.status_code == 422
        assert "Mismatched sample rates" in tx_bad.json()["detail"]

        for resp in (tx2, tx1, s256, s128):
            client.delete(f"/api/visualization/leases/{resp.json()['lease_id']}")
        assert viz.leases.active_lease_count == 0


async def _run_fifo_order_case(primary: str, secondary: str) -> list[str]:
    started = threading.Event()
    gate = threading.Event()
    order: list[str] = []

    class _OrderProc:
        def process(
            self, inputs: dict[str, TypedSignalFrame], *, stream_epoch: int
        ) -> dict[str, TypedSignalFrame]:
            del stream_epoch
            slot = next(iter(inputs))
            order.append(f"data:{slot}")
            if len(order) == 1:
                started.set()
                gate.wait(3.0)
            return {}

        def mark_slot_ended(self, slot_id: str) -> dict[str, TypedSignalFrame]:
            order.append(f"end:{slot_id}")
            return {}

        def reset(self, reason: Any) -> None:
            del reason

        def close(self) -> None:
            pass

    pool = DspWorkerPool(max_workers=1)
    runner = BoundedProcessorRunner(
        stream_output_key="tx:c23c-order",
        processor=_OrderProc(),  # type: ignore[arg-type]
        pool=pool,
        publish=lambda _env: None,
        max_pending=4,
    )
    runner.dependency_epochs.update({"slotA": 0, "slotB": 0})
    runner.submit(primary, _sine_frame(0, slot="A"))
    await asyncio.to_thread(started.wait, 2.0)
    runner.submit(primary, _sine_frame(32, slot="A"))
    runner.on_upstream_envelope(
        primary,
        EndEnvelope(
            streamOutputKey=f"c23:{primary}", streamEpoch=0, reason="capture_eof"
        ),
    )
    runner.submit(secondary, _sine_frame(0, slot="B"))
    gate.set()
    for _ in range(200):
        if len(order) == 4:
            break
        await asyncio.sleep(0.005)
    runner.close()
    pool.shutdown()
    return order


@pytest.mark.anyio
async def test_c23c_fifo_terminal_ordering_and_sustained_traffic_no_starvation() -> (
    None
):
    """C23-C / F29: Later/sustained B traffic cannot overtake or starve EOF A."""
    for primary, secondary in (("slotA", "slotB"), ("slotB", "slotA")):
        order = await _run_fifo_order_case(primary, secondary)
        assert order == [
            f"data:{primary}",
            f"data:{primary}",
            f"end:{primary}",
            f"data:{secondary}",
        ]

    started2 = threading.Event()
    gate2 = threading.Event()
    ends_seen: list[str] = []

    class _PressureProc:
        def process(
            self, inputs: dict[str, TypedSignalFrame], *, stream_epoch: int
        ) -> dict[str, TypedSignalFrame]:
            del inputs, stream_epoch
            if not started2.is_set():
                started2.set()
                gate2.wait(3.0)
            return {}

        def mark_slot_ended(self, slot_id: str) -> dict[str, TypedSignalFrame]:
            ends_seen.append(slot_id)
            return {}

        def reset(self, reason: Any) -> None:
            del reason

        def close(self) -> None:
            pass

    pool2 = DspWorkerPool(max_workers=1, max_global_pending=2)
    runner2 = BoundedProcessorRunner(
        stream_output_key="tx:c23c-pressure",
        processor=_PressureProc(),  # type: ignore[arg-type]
        pool=pool2,
        publish=lambda _env: None,
        max_pending=2,
    )
    runner2.dependency_epochs.update({"slotA": 0, "slotB": 0})
    runner2.submit("slotA", _sine_frame(0, slot="A"))
    await asyncio.to_thread(started2.wait, 2.0)
    runner2.on_upstream_envelope(
        "slotA",
        EndEnvelope(streamOutputKey="c23:A", streamEpoch=0, reason="capture_eof"),
    )
    for i in range(6):
        runner2.submit("slotB", _sine_frame(i * 32, slot="B"))
    assert runner2.processor_drop_count >= 1
    gate2.set()
    for _ in range(200):
        if "slotA" in ends_seen:
            break
        await asyncio.sleep(0.005)
    assert ends_seen == ["slotA"]

    runner2.on_upstream_envelope(
        "slotA",
        ResetEnvelope(
            streamOutputKey="c23:A",
            streamEpoch=1,
            scope="upstream_stream",
            reason="seek",
        ),
    )
    runner2.on_upstream_envelope(
        "slotA",
        EndEnvelope(streamOutputKey="c23:A", streamEpoch=0, reason="capture_eof"),
    )
    await asyncio.sleep(0.05)
    assert ends_seen == ["slotA"]
    runner2.close()
    pool2.shutdown()
