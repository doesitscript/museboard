# ruff: noqa: E501
"""Cycle 022 backend remediation regressions (F26-F29, F30 backend, F32).

Verifies:
- F26 (C22-A): bounded independent & one-sided DSP state + clean recovery.
- F27 (C22-B): real production selected-range Welch-mean baseline & canonical cache
  on a nonstationary multi-window capture through FastAPI/VisualizationService.
- F28 (C22-C): committed coordinate frontier, coordinate-hole gap flush, nonzero
  sequence origin, and real HTTP 422 mismatched-rate rejection at POST /transforms/instances.
- F29 (C22-D): bounded FIFO terminal delivery under full mailbox/global saturation
  and explicit waveform_residual StatusEnvelope on ended/gapped/blocked states.
- F30 (C22-E backend): truthful derived channel `AF8-AF7` published in /sources.
- F32 (C22-G): temporary DB and temporary recordings root isolation assertions.
"""

from __future__ import annotations

import asyncio
import math
import threading
from collections.abc import AsyncIterator, Mapping
from datetime import UTC, datetime
from pathlib import Path

import numpy as np
import pytest
from fastapi.testclient import TestClient
from pydantic import BaseModel

from backend.acquisition.protocol import EegEvent
from backend.app import create_app
from backend.capture.models import Capture
from backend.capture.samples import SampleRow
from backend.visualization.contracts import (
    ChannelMeta,
    ChannelProjectionSpec,
    DataEnvelope,
    DerivationProvenance,
    EndEnvelope,
    ReplayPositionMeta,
    SignedSpectralDeltaFrame,
    StatusEnvelope,
    StreamEnvelope,
    TimeSeriesFrame,
    TypedSignalFrame,
)
from backend.visualization.registry import SourceProviderDescriptor
from backend.visualization.transforms.delta import (
    DualDeltaParams,
    DualDeltaProcessor,
    build_capture_baseline_loader,
)
from backend.visualization.transforms.welch_psd import (
    WelchParams,
    _compute_single_welch,
)
from backend.visualization.worker_pool import BoundedProcessorRunner, DspWorkerPool

FS = 256.0
PROJ_AF7 = ChannelProjectionSpec(channels=("AF7",), aggregationKind="single_channel")
PROJ_AF8 = ChannelProjectionSpec(channels=("AF8",), aggregationKind="single_channel")


def _make_ts(  # noqa: PLR0913 -- Test fixture helper.
    values: list[float],
    *,
    start_seq: int,
    stream_key: str,
    channel: str = "AF7",
    elapsed_offset_sec: float = 0.0,
    capture_id: str | None = "cap-1",
    source_run_id: str | None = None,
) -> TimeSeriesFrame:
    seqs = tuple(start_seq + i for i in range(len(values)))
    dt_us = round(1_000_000.0 / FS)
    ts_us = tuple(seq * dt_us for seq in seqs)
    elapsed = tuple(elapsed_offset_sec + (i / FS) for i in range(len(values)))
    replay = (
        ReplayPositionMeta(
            playbackInstanceId="pb-1",
            playbackGroupId=None,
            playbackPositionSec=elapsed[-1],
            loopEpoch=0,
            speed=1.0,
            paused=False,
        )
        if capture_id is not None
        else None
    )
    return TimeSeriesFrame(
        streamEpoch=0,
        provenance=DerivationProvenance(
            streamOutputKey=stream_key,
            producerId="test",
            producerVersion="1.0.0",
            sourceRunId=source_run_id,
            captureId=capture_id,
            paramsHash="p",
        ),
        sampleRateHz=FS,
        timestampSource="sample-relative",
        elapsedOrigin="capture_start" if capture_id else "live_session_start",
        replay=replay,
        channels=(
            ChannelMeta(
                channelId=channel,
                label=channel,
                units="uV",
                aggregationKind="single_channel",
            ),
        ),
        sampleSequences=seqs,
        sampleTimestampsUs=ts_us,
        elapsedSecs=elapsed,
        samples=tuple((float(v),) for v in values),
    )


def test_f26_bounded_independent_and_one_sided_state_with_recovery() -> None:
    """F26: independent and one-sided paths stay bounded and recover cleanly."""
    # 1) Sustained independent comparison (6,400 samples/input) retains 0 pending pairs.
    indep_proc = DualDeltaProcessor(
        params=DualDeltaParams(
            baseline_policy="live_window_vs_replay_window",
            window_samples=256,
            max_skew_samples=64,
        ),
        projection_a=PROJ_AF7,
        projection_b=PROJ_AF8,
        stream_output_key="tx:f26-indep",
        input_output_keys=("replay:a", "live:run-1"),
        params_hash="h",
    )
    for start in range(0, 6400, 64):
        t = np.arange(start, start + 64, dtype=np.float64) / FS
        vals = (10.0 * np.sin(2.0 * math.pi * 10.0 * t)).tolist()
        fa = _make_ts(
            vals,
            start_seq=start,
            stream_key="replay:a",
            channel="AF7",
            capture_id="cap-a",
        )
        fb = _make_ts(
            vals,
            start_seq=start,
            stream_key="live:run-1",
            channel="AF8",
            capture_id=None,
            source_run_id="run-1",
        )
        indep_proc.process({"slotA": fa, "slotB": fb}, stream_epoch=0)

    assert len(indep_proc._pending_a) == 0  # noqa: SLF001
    assert len(indep_proc._pending_b) == 0  # noqa: SLF001
    assert len(indep_proc._indep_a) == 256  # noqa: SLF001
    assert len(indep_proc._indep_b) == 256  # noqa: SLF001

    # 2) One-sided startup (3,200 samples from A before B arrives) stays <= max_skew_samples,
    #    then recovers validly when B arrives at the current coordinate.
    one_sided = DualDeltaProcessor(
        params=DualDeltaParams(max_skew_samples=64),
        projection_a=PROJ_AF7,
        projection_b=PROJ_AF8,
        stream_output_key="tx:f26-one",
        input_output_keys=("replay:s", "replay:s"),
        params_hash="h",
    )
    for start in range(0, 3200, 64):
        fa = _make_ts(
            [1.0] * 64,
            start_seq=start,
            stream_key="replay:s",
            channel="AF7",
            capture_id="cap-s",
        )
        one_sided.process({"slotA": fa}, stream_epoch=0)
        assert len(one_sided._pending_a) <= 64  # noqa: SLF001

    # B arrives matching the latest 64 retained coordinates (3136..3199) -> clean recovery!
    fb_rec = _make_ts(
        [3.0] * 64,
        start_seq=3136,
        stream_key="replay:s",
        channel="AF8",
        capture_id="cap-s",
    )
    rec_out = one_sided.process({"slotB": fb_rec}, stream_epoch=0)
    res = rec_out.get("waveform_residual")
    assert isinstance(res, TimeSeriesFrame)
    assert res.sampleSequences[0] == 3136
    assert res.samples[0] == (2.0,)


def test_f28_frontier_contiguity_gap_flush_and_nonzero_origin() -> None:
    """F28: late batches dropped, coordinate holes flush window, nonzero origins preserved."""
    proc = DualDeltaProcessor(
        params=DualDeltaParams(window_samples=64, hop_samples=32, max_skew_samples=64),
        projection_a=PROJ_AF7,
        projection_b=PROJ_AF8,
        stream_output_key="tx:f28",
        input_output_keys=("replay:s", "replay:s"),
        params_hash="h",
    )
    # Non-zero sequence origin (5032..5063) with elapsed starting at 12.5s
    t1 = np.arange(32, dtype=np.float64) / FS
    s1 = (12.0 * np.sin(2.0 * math.pi * 10.0 * t1)).tolist()
    fa_hi = _make_ts(
        s1,
        start_seq=5032,
        stream_key="replay:s",
        channel="AF7",
        elapsed_offset_sec=12.5,
        capture_id="cap-nz",
    )
    fb_hi = _make_ts(
        [v * 2.0 for v in s1],
        start_seq=5032,
        stream_key="replay:s",
        channel="AF8",
        elapsed_offset_sec=12.5,
        capture_id="cap-nz",
    )
    out1 = proc.process({"slotA": fa_hi, "slotB": fb_hi}, stream_epoch=0)
    res1 = out1.get("waveform_residual")
    assert isinstance(res1, TimeSeriesFrame)
    assert res1.sampleSequences[0] == 5032
    assert math.isclose(res1.elapsedSecs[0], 12.5, abs_tol=1e-6)

    # Late out-of-order batch (5000..5031) behind committed frontier -> dropped (no backward emission)
    fa_lo = _make_ts(
        s1,
        start_seq=5000,
        stream_key="replay:s",
        channel="AF7",
        elapsed_offset_sec=12.375,
        capture_id="cap-nz",
    )
    fb_lo = _make_ts(
        s1,
        start_seq=5000,
        stream_key="replay:s",
        channel="AF8",
        elapsed_offset_sec=12.375,
        capture_id="cap-nz",
    )
    assert proc.process({"slotA": fa_lo, "slotB": fb_lo}, stream_epoch=0) == {}

    # Coordinate hole: jump from 5063 to 5160..5191 -> flushes window, emits gapped & discontinuity
    fa_jump = _make_ts(
        s1,
        start_seq=5160,
        stream_key="replay:s",
        channel="AF7",
        elapsed_offset_sec=13.0,
        capture_id="cap-nz",
    )
    fb_jump = _make_ts(
        [v * 2.0 for v in s1],
        start_seq=5160,
        stream_key="replay:s",
        channel="AF8",
        elapsed_offset_sec=13.0,
        capture_id="cap-nz",
    )
    out_gap = proc.process({"slotA": fa_jump, "slotB": fb_jump}, stream_epoch=0)
    res_gap = out_gap.get("waveform_residual")
    sd_gap = out_gap.get("signed_spectral_delta")
    assert isinstance(res_gap, TimeSeriesFrame)
    assert res_gap.discontinuityBeforeFirstSample == "sample_clock_discontinuity"
    assert isinstance(sd_gap, SignedSpectralDeltaFrame)
    assert sd_gap.status == "gapped"
    assert sd_gap.inputWindowA.windowSampleCount == 32


def test_f27_production_selected_range_baseline_and_f28_http_422_and_f30_channels(  # noqa: PLR0915
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """F27/F28/F30/F32: real selected-range Welch mean, HTTP 422 rate mismatch, AF8-AF7 channel."""
    monkeypatch.setenv("MUSEBOARD_DB", str(tmp_path / "c22.sqlite"))
    monkeypatch.setenv("MUSEBOARD_RECORDINGS_ROOT", str(tmp_path / "recordings"))
    monkeypatch.setenv("MUSEBOARD_ENABLE_VISUALIZATION", "1")
    app = create_app()

    class _RateParams(BaseModel):
        tag: str = "rate"

    class _RateSource:
        def __init__(self, kind: str, fs: float) -> None:
            self._kind = kind
            self._fs = fs

        @property
        def source_kind(self) -> str:
            return self._kind

        @property
        def version(self) -> str:
            return "1.0.0"

        @property
        def params_model(self) -> type[BaseModel]:
            return _RateParams

        def describe(self) -> SourceProviderDescriptor:
            return SourceProviderDescriptor(
                source_kind=self._kind,
                version="1.0.0",
                display_name=self._kind,
                output_kind="time_series",
                units="uV",
                sample_rate_hz=self._fs,
            )

        async def open_stream(
            self, params: BaseModel, cancel_event: asyncio.Event
        ) -> AsyncIterator[StreamEnvelope]:
            del params
            await cancel_event.wait()
            if False:
                yield  # pragma: no cover

    with TestClient(app) as client:
        captures = app.state.acquisition_service.captures
        assert app.state.acquisition_service.store.path.resolve().is_relative_to(
            tmp_path.resolve()
        )
        assert captures.root.resolve().is_relative_to(tmp_path.resolve())

        # Create nonstationary 4 s capture: 0..2s = 10 uV 10 Hz, 2..4s = 40 uV 10 Hz
        n = int(4.0 * FS)
        t = np.arange(n, dtype=np.float64) / FS
        amp = np.where(t < 2.0, 10.0, 40.0)
        sig = amp * np.sin(2.0 * math.pi * 10.0 * t)
        now = datetime.now(UTC)
        cap = Capture(
            id="cap-nonstat",
            run_id="run-ns",
            sdk_version="openmuse-bleak",
            transport="openmuse",
            transport_version="0.1.0",
            source_hash="sha256:ns",
            status="stopped",
            started_at=now,
            ended_at=now,
            sample_count=n,
            elapsed_seconds=4.0,
        )
        captures.store.save(cap)
        samples_file = captures.root / cap.id / "samples.ndjson"
        samples_file.parent.mkdir(parents=True, exist_ok=True)
        with samples_file.open("w", encoding="utf-8") as fh:
            for idx in range(n):
                sr = SampleRow(
                    elapsed_seconds=float(t[idx]),
                    event=EegEvent(
                        schema_version=1,
                        sdk_version="openmuse-bleak",
                        type="eeg",
                        sequence=1000 + idx,
                        timestamp_us=round(float(t[idx]) * 1_000_000.0),
                        timestamp_source="sample-relative",
                        channels=["AF7", "AF8"],
                        values=[float(sig[idx]), float(sig[idx] * 0.5)],
                    ),
                )
                fh.write(sr.model_dump_json() + "\n")

        # Verify production build_capture_baseline_loader computes full [0, 4]s mean != first window!
        loader = build_capture_baseline_loader(captures)
        p_fixed = DualDeltaParams(
            baseline_policy="fixed_range_mean",
            baseline_capture_id="cap-nonstat",
            baseline_start_sec=0.0,
            baseline_end_sec=4.0,
            window_samples=256,
            hop_samples=64,
        )
        loaded = loader(p_fixed, PROJ_AF7, FS)
        assert loaded is not None
        assert loaded.window.startSequence == 1000
        assert loaded.window.endSequence == 1000 + n - 1
        assert loaded.window.windowSampleCount == n
        first_win = _compute_single_welch(
            sig[:256], fs=FS, params=WelchParams(window_samples=256, hop_samples=64)
        )
        assert first_win is not None
        # Mean over [0, 4]s (10 uV + 40 uV) is dramatically larger than first window (10 uV only)
        assert float(np.max(loaded.mean_density)) > float(np.max(first_win[1])) * 4.0

        # Verify F30 backend: dual_delta publishes truthful derived channel ["AF8-AF7"] in /sources
        rp = client.post(
            "/api/visualization/replay",
            json={
                "client_id": "c22",
                "pane_id": "p1",
                "subscription_key": "rp1",
                "acquisition_token": "tok-rp1",
                "capture_id": "cap-nonstat",
                "start_seconds": 0.0,
                "end_seconds": 4.0,
                "loop": True,
                "speed": 1.0,
            },
        )
        assert rp.status_code == 201
        rp_key = rp.json()["stream_output_key"]
        tx = client.post(
            "/api/visualization/transforms/instances",
            json={
                "client_id": "c22",
                "pane_id": "p1",
                "subscription_key": "tx:dual",
                "acquisition_token": "tok-tx1",
                "transform_id": "dual_delta",
                "transform_version": "1.0.0",
                "input_bindings": {
                    "slotA": {
                        "stream_output_key": rp_key,
                        "output_id": "raw",
                        "projection": {
                            "channels": ["AF7"],
                            "aggregationKind": "single_channel",
                        },
                    },
                    "slotB": {
                        "stream_output_key": rp_key,
                        "output_id": "raw",
                        "projection": {
                            "channels": ["AF8"],
                            "aggregationKind": "single_channel",
                        },
                    },
                },
                "params": {"baseline_policy": "fixed_range_mean"},
            },
        )
        assert tx.status_code == 201
        tx_key = tx.json()["stream_output_key"]
        sources = client.get("/api/visualization/sources").json()
        tx_entry = next(
            o for o in sources["active_outputs"] if o["stream_output_key"] == tx_key
        )
        assert tx_entry["channels"] == ["AF8-AF7"]

        # Verify F28 HTTP 422 on mismatched sample rates between two registered sources
        viz = app.state.visualization_service
        viz.source_registry.register(_RateSource("fixture_256", 256.0))
        viz.source_registry.register(_RateSource("fixture_128", 128.0))
        s256 = client.post(
            "/api/visualization/sources/open",
            json={
                "client_id": "c22",
                "pane_id": "p2",
                "subscription_key": "s256",
                "acquisition_token": "tok-256",
                "source_kind": "fixture_256",
            },
        )
        s128 = client.post(
            "/api/visualization/sources/open",
            json={
                "client_id": "c22",
                "pane_id": "p2",
                "subscription_key": "s128",
                "acquisition_token": "tok-128",
                "source_kind": "fixture_128",
            },
        )
        assert s256.status_code == 201
        assert s128.status_code == 201
        bad_rate = client.post(
            "/api/visualization/transforms/instances",
            json={
                "client_id": "c22",
                "pane_id": "p2",
                "subscription_key": "tx:badrate",
                "acquisition_token": "tok-badrate",
                "transform_id": "dual_delta",
                "transform_version": "1.0.0",
                "input_bindings": {
                    "slotA": {
                        "stream_output_key": s256.json()["stream_output_key"],
                        "output_id": "raw",
                        "projection": {
                            "channels": "ALL",
                            "aggregationKind": "multi_channel_independent",
                        },
                    },
                    "slotB": {
                        "stream_output_key": s128.json()["stream_output_key"],
                        "output_id": "raw",
                        "projection": {
                            "channels": "ALL",
                            "aggregationKind": "multi_channel_independent",
                        },
                    },
                },
                "params": {},
            },
        )
        assert bad_rate.status_code == 422
        assert "Mismatched sample rates" in bad_rate.json()["detail"]

        # Clean up leases to 0
        for lid in (
            tx.json()["lease_id"],
            rp.json()["lease_id"],
            s256.json()["lease_id"],
            s128.json()["lease_id"],
        ):
            assert client.delete(f"/api/visualization/leases/{lid}").status_code == 204
        assert viz.leases.active_lease_count == 0


@pytest.mark.anyio
async def test_f29_bounded_fifo_terminal_delivery_under_saturation() -> None:
    """F29: EndEnvelope is delivered in FIFO order even when mailbox & global pool are full."""
    started = threading.Event()
    release = threading.Event()
    order: list[str] = []

    class _BlockingProc:
        def process(
            self,
            slot_inputs: Mapping[str, TypedSignalFrame],
            *,
            stream_epoch: int,
        ) -> dict[str, TypedSignalFrame]:
            del stream_epoch
            slot = next(iter(slot_inputs))
            order.append(f"data:{slot}")
            if len(order) == 1:
                started.set()
                release.wait(timeout=3.0)
            return {}

        def mark_slot_ended(self, slot_id: str) -> dict[str, TypedSignalFrame]:
            order.append(f"end:{slot_id}")
            return {}

        def reset(self, reason: str) -> None:
            del reason

        def close(self) -> None:
            pass

    published: list[StreamEnvelope] = []
    pool = DspWorkerPool(max_workers=1, max_global_pending=1)
    runner = BoundedProcessorRunner(
        stream_output_key="tx:f29",
        output_ids=("waveform_residual", "signed_spectral_delta", "relational_metrics"),
        processor=_BlockingProc(),  # type: ignore[arg-type]
        pool=pool,
        publish=published.append,
        max_pending=1,
    )
    f0 = _make_ts([1.0, 2.0], start_seq=0, stream_key="replay:a", channel="AF7")
    f1 = _make_ts([3.0, 4.0], start_seq=2, stream_key="replay:a", channel="AF7")
    runner.on_upstream_envelope(
        "slotA",
        DataEnvelope(
            streamOutputKey="replay:a", streamEpoch=0, outputId="raw", payload=f0
        ),
    )
    assert await asyncio.to_thread(started.wait, 2.0)
    # Saturate both local (1) and global (1) slots with a second data batch, then offer EOF!
    runner.on_upstream_envelope(
        "slotA",
        DataEnvelope(
            streamOutputKey="replay:a", streamEpoch=0, outputId="raw", payload=f1
        ),
    )
    runner.on_upstream_envelope(
        "slotA",
        EndEnvelope(streamOutputKey="replay:a", streamEpoch=0, reason="capture_eof"),
    )
    release.set()
    for _ in range(100):
        if "end:slotA" in order:
            break
        await asyncio.sleep(0.01)

    assert order == ["data:slotA", "data:slotA", "end:slotA"]
    assert any(
        isinstance(e, StatusEnvelope)
        and e.outputId == "waveform_residual"
        and e.slotState == "ended"
        and e.reason == "capture_eof"
        for e in published
    )
    runner.close()
    pool.shutdown()
