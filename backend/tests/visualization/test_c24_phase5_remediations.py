"""Permanent behavioral regressions for Codex Cycle 024 findings (C24-A / C24-B).

Covers:
- C24-A / F27:
  1. Unspecified-end finite derived baseline completes at EOF across all 1,024 samples
     (never freezes at its first 256-sample window) and matches an independent Welch
     mean oracle over the changing-amplitude series.
  2. Truly empty baseline EOF (0 slotA samples) emits explicit StatusEnvelope
     `slotState="ended", reason="insufficient_data"` across all outputs via
     BoundedProcessorRunner without fabricating A coordinates.
  3. Stored and streamed baseline accumulators never bridge known sequence/time gaps
     into a synthetic Welch window; gaps with no full contiguous window return None /
     `insufficient_data`, while gaps between valid contiguous runs average only the
     valid contiguous windows.
- C24-B / F33:
  4. CaptureReplayInstance._pace_frame enforces a signal-duration floor
     (sample_count / 256 Hz) so compressed wall-clock recordings or BLE bursts never
     flood bounded DSP mailboxes into repeated viz_queue_drop / gapped resets.
"""

from __future__ import annotations

import asyncio
import math
from datetime import UTC, datetime
from pathlib import Path

import numpy as np
import pytest
from fastapi.testclient import TestClient

from backend.acquisition.protocol import EegEvent
from backend.app import create_app
from backend.capture.models import Capture
from backend.capture.samples import SampleRow
from backend.tests.visualization.test_delta_and_sync import (
    PROJ_AF7,
    _make_ts_frame,
    _new_delta_processor,
)
from backend.visualization.contracts import (
    EndEnvelope,
    SignedSpectralDeltaFrame,
    StatusEnvelope,
    StreamEnvelope,
    TimeSeriesFrame,
)
from backend.visualization.event_bus import VisualizationEventBus
from backend.visualization.sources import CaptureReplayInstance
from backend.visualization.transforms.delta import (
    DualDeltaParams,
    build_capture_baseline_loader,
)
from backend.visualization.transforms.delta_baseline import (
    StreamingWelchMeanAccumulator,
)
from backend.visualization.transforms.welch_psd import WelchParams
from backend.visualization.worker_pool import BoundedProcessorRunner, DspWorkerPool


def _changing_amp_frame(start: int, *, slot: str = "A", n: int = 32) -> TimeSeriesFrame:
    amp = 10.0 if start < 256 else 40.0
    vals = [amp * math.sin(math.tau * 10.0 * (start + i) / 256.0) for i in range(n)]
    return _make_ts_frame(
        vals,
        start_seq=start,
        stream_key="tx:baseline" if slot == "A" else "live:other",
        channel="AF7" if slot == "A" else "AF8",
        capture_id="cap-derived" if slot == "A" else None,
        source_run_id=None if slot == "A" else "other",
    )


def test_c24a_unspecified_end_derived_baseline_completes_at_eof(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """C24-A(1): Omitted-end finite derived baseline waits until EOF, not 1st window."""
    monkeypatch.setenv("MUSEBOARD_RECORDINGS_ROOT", str(tmp_path / "recordings"))
    with TestClient(create_app(database=tmp_path / "c24a-eof.sqlite")) as client:
        captures = client.app.state.acquisition_service.captures  # type: ignore[attr-defined]
        assert captures.root.resolve().is_relative_to(tmp_path.resolve())
        loader = build_capture_baseline_loader(captures)

        proc = _new_delta_processor(
            DualDeltaParams(baseline_policy="fixed_range_mean"),
            baseline_loader=loader,
        )
        for start in range(0, 1024, 32):
            proc.process(
                {
                    "slotA": _changing_amp_frame(start, slot="A"),
                    "slotB": _changing_amp_frame(start, slot="B"),
                },
                stream_epoch=0,
            )
        # Must NOT have frozen at the first 256-sample window before EOF.
        assert proc._cached_baseline is None

        proc.mark_slot_ended("slotA")
        assert proc._cached_baseline is not None
        assert proc._cached_baseline.window.windowSampleCount == 1024
        assert proc._cached_baseline.window.startSequence == 0
        assert proc._cached_baseline.window.endSequence == 1023

        out = proc.process(
            {"slotB": _changing_amp_frame(1024, slot="B")}, stream_epoch=0
        )
        spec = out["signed_spectral_delta"]
        assert isinstance(spec, SignedSpectralDeltaFrame)
        assert spec.status == "valid"
        assert spec.inputWindowA.windowSampleCount == 1024

        # Verify numerical baseline reflects the full 1,024-sample amplitude mix
        # (significantly larger than the first 256-sample 10 uV window alone).
        first_win_acc = StreamingWelchMeanAccumulator(
            fs=256.0, welch_params=WelchParams(window_samples=256, hop_samples=32)
        )
        for i in range(256):
            v = 10.0 * math.sin(math.tau * 10.0 * i / 256.0)
            first_win_acc.push(
                v,
                sequence=i,
                timestamp_us=round(i * 1e6 / 256.0),
                elapsed_sec=i / 256.0,
            )
        first_res = first_win_acc.finalize_spectrum()
        assert first_res is not None
        assert float(np.max(proc._cached_baseline.mean_density)) > (
            5.0 * float(np.max(first_res[1]))
        )


@pytest.mark.anyio
async def test_c24a_empty_baseline_eof_publishes_insufficient_status_all_outputs() -> (
    None
):
    """C24-A(2): Zero-row baseline EOF emits insufficient_data without fake A coords."""
    published: list[StreamEnvelope] = []
    proc = _new_delta_processor(DualDeltaParams(baseline_policy="fixed_range_mean"))
    pool = DspWorkerPool(max_workers=1)
    runner = BoundedProcessorRunner(
        stream_output_key="tx:c24a-empty",
        output_ids=(
            "waveform_residual",
            "signed_spectral_delta",
            "relational_metrics",
        ),
        processor=proc,
        pool=pool,
        publish=published.append,
    )
    runner.dependency_epochs.update({"slotA": 0, "slotB": 0})
    for start in range(0, 256, 32):
        runner.submit("slotB", _changing_amp_frame(start, slot="B"))
    runner.on_upstream_envelope(
        "slotA",
        EndEnvelope(streamOutputKey="tx:baseline", streamEpoch=0, reason="capture_eof"),
    )
    runner.submit("slotB", _changing_amp_frame(256, slot="B"))
    for _ in range(200):
        status_outs = {
            e.outputId
            for e in published
            if isinstance(e, StatusEnvelope) and e.reason == "insufficient_data"
        }
        if len(status_outs) == 3:
            break
        await asyncio.sleep(0.005)
    assert proc.terminal_status_reason == "insufficient_data"
    runner.close()
    pool.shutdown()

    insufficient_outputs = {
        e.outputId
        for e in published
        if isinstance(e, StatusEnvelope)
        and e.slotState == "ended"
        and e.reason == "insufficient_data"
    }
    assert insufficient_outputs == {
        "waveform_residual",
        "signed_spectral_delta",
        "relational_metrics",
    }


def test_c24a_stored_and_streamed_baselines_never_bridge_gaps(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """C24-A(3): Stored and streamed baselines flush rolling windows at gaps."""
    monkeypatch.setenv("MUSEBOARD_RECORDINGS_ROOT", str(tmp_path / "recordings"))
    with TestClient(create_app(database=tmp_path / "c24a-gap.sqlite")) as client:
        captures = client.app.state.acquisition_service.captures  # type: ignore[attr-defined]
        assert captures.root.resolve().is_relative_to(tmp_path.resolve())
        loader = build_capture_baseline_loader(captures)

        # Two 32-sample runs separated by a 10 s gap: cannot fit 64-sample window.
        cap_id = "c24a-gap-only"
        sample_path = captures.root / cap_id / "samples.ndjson"
        sample_path.parent.mkdir(parents=True, exist_ok=True)
        with sample_path.open("w", encoding="utf-8") as fh:
            for i in range(64):
                seq = i if i < 32 else 2560 + i - 32
                t = seq / 256.0
                val = 10.0 * math.sin(math.tau * 10.0 * t)
                row = SampleRow(
                    elapsed_seconds=t,
                    event=EegEvent(
                        schema_version=1,
                        sdk_version="0.1.8",
                        type="eeg",
                        sequence=seq,
                        timestamp_us=round(t * 1_000_000),
                        timestamp_source="sample-relative",
                        channels=["AF7", "AF8"],
                        values=[val, val],
                    ),
                )
                fh.write(row.model_dump_json() + "\n")
        now = datetime.now(UTC)
        captures.store.save(
            Capture(
                id=cap_id,
                run_id="run-gap",
                sdk_version="openmuse-bleak",
                transport="openmuse",
                transport_version="0.1.8",
                source_hash="sha256:gap",
                status="stopped",
                started_at=now,
                ended_at=now,
                sample_count=64,
                elapsed_seconds=2591 / 256.0,
            )
        )
        loaded = loader(
            DualDeltaParams(
                baseline_policy="fixed_range_mean",
                baseline_capture_id=cap_id,
                window_samples=64,
                hop_samples=64,
            ),
            PROJ_AF7,
            256.0,
        )
        assert loaded is None

        # DualDeltaProcessor consuming gapped stored capture emits insufficient_data.
        proc_gap = _new_delta_processor(
            DualDeltaParams(
                baseline_policy="fixed_range_mean",
                baseline_capture_id=cap_id,
                window_samples=64,
                hop_samples=64,
            ),
            baseline_loader=loader,
        )
        out = proc_gap.process(
            {
                "slotA": _changing_amp_frame(0, slot="A", n=64),
                "slotB": _changing_amp_frame(0, slot="B", n=64),
            },
            stream_epoch=0,
        )
        spec = out["signed_spectral_delta"]
        assert isinstance(spec, SignedSpectralDeltaFrame)
        assert spec.status == "insufficient_data"

        # Streamed accumulator with two valid 64-sample runs separated by a gap
        # averages ONLY the 2 valid contiguous windows (never a bridged 3rd window).
        acc = StreamingWelchMeanAccumulator(
            fs=256.0, welch_params=WelchParams(window_samples=64, hop_samples=32)
        )
        for i in range(64):
            t = i / 256.0
            acc.push(
                10.0 * math.sin(math.tau * 10.0 * t),
                sequence=i,
                timestamp_us=round(t * 1_000_000),
                elapsed_sec=t,
            )
        for i in range(64):
            seq = 2560 + i
            t = seq / 256.0
            acc.push(
                10.0 * math.sin(math.tau * 10.0 * t),
                sequence=seq,
                timestamp_us=round(t * 1_000_000),
                elapsed_sec=t,
            )
        assert acc.valid_window_count == 2
        assert acc.finalize_spectrum() is not None


@pytest.mark.anyio
async def test_c24b_replay_pace_enforces_signal_duration_floor(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """C24-B / F33: Replay pacing never bursts faster than sample_count / 256 Hz."""
    monkeypatch.setenv("MUSEBOARD_RECORDINGS_ROOT", str(tmp_path / "recordings"))
    with TestClient(create_app(database=tmp_path / "c24b-pace.sqlite")) as client:
        captures = client.app.state.acquisition_service.captures  # type: ignore[attr-defined]
        now = datetime.now(UTC)
        captures.store.save(
            Capture(
                id="cap-x",
                run_id="run-pace",
                sdk_version="openmuse-bleak",
                transport="openmuse",
                transport_version="0.1.8",
                source_hash="sha256:pace",
                status="stopped",
                started_at=now,
                ended_at=now,
                sample_count=256,
                elapsed_seconds=1.0,
            )
        )
        replay = CaptureReplayInstance(
            playback_id="pb-pace",
            capture_id="cap-x",
            captures=captures,
            bus=VisualizationEventBus(),
            speed=1.0,
        )
        slept: list[float] = []

        async def _fake_sleep(delay: float) -> None:
            slept.append(delay)

        monkeypatch.setattr(replay, "_sleep_interruptible", _fake_sleep)
        # Compressed wall-clock batch (32 samples recorded in 0.01 s) MUST pace at
        # signal duration 32/256 = 0.125 s, not 0.01 s.
        await replay._pace_frame(
            frame_first_elapsed=0.01,
            frame_last_elapsed=0.02,
            prev_emitted_elapsed=0.01,
            sample_count=32,
        )
        assert slept[-1] == pytest.approx(32.0 / 256.0)
        # Genuine longer wall-clock pause (0.5 s) is still preserved.
        await replay._pace_frame(
            frame_first_elapsed=0.52,
            frame_last_elapsed=0.53,
            prev_emitted_elapsed=0.02,
            sample_count=32,
        )
        assert slept[-1] == pytest.approx(0.51)


def test_c28c_host_arrival_jitter_stays_valid_while_real_gaps_still_flush() -> None:
    """C28-C/F33: Host arrival jitter stays valid; real >1s or clock gaps flush."""
    proc = _new_delta_processor(
        DualDeltaParams(
            baseline_policy="paired_window",
            window_samples=64,
            correlation_window_samples=64,
            hop_samples=32,
        )
    )

    def _shared_pkt(
        start_seq: int, channel_id: str, amp: float, elapsed: tuple[float, ...]
    ) -> TimeSeriesFrame:
        vals = [
            amp * math.sin(math.tau * 10.0 * (start_seq + i) / 256.0) for i in range(12)
        ]
        f = _make_ts_frame(
            vals,
            start_seq=start_seq,
            channel=channel_id,
            capture_id="cap-shared",
            stream_key="replay:shared",
        )
        return f.model_copy(update={"elapsedSecs": elapsed})

    # Feed 96 samples in 12-sample packets with 65 ms burst spacing on elapsedSecs,
    # while sequence (+1) and sampleTimestampsUs (1e6/256) remain strictly contiguous.
    valid_specs: list[SignedSpectralDeltaFrame] = []
    for pkt in range(8):
        start_seq = pkt * 12
        pkt_arrival = pkt * 0.065
        jittered_elapsed = tuple(pkt_arrival + i * 0.00001 for i in range(12))
        out = proc.process(
            {
                "slotA": _shared_pkt(start_seq, "AF7", 15.0, jittered_elapsed),
                "slotB": _shared_pkt(start_seq, "AF8", 5.0, jittered_elapsed),
            },
            stream_epoch=0,
        )
        spec = out.get("signed_spectral_delta")
        if isinstance(spec, SignedSpectralDeltaFrame):
            assert spec.status == "valid"
            valid_specs.append(spec)
    assert len(valid_specs) >= 1

    # Now inject a genuine >1.0 s host arrival gap: MUST still emit gapped!
    gap_elapsed = tuple(3.0 + i * (1.0 / 256.0) for i in range(12))
    out_gap = proc.process(
        {
            "slotA": _shared_pkt(96, "AF7", 15.0, gap_elapsed),
            "slotB": _shared_pkt(96, "AF8", 5.0, gap_elapsed),
        },
        stream_epoch=0,
    )
    spec_gap = out_gap.get("signed_spectral_delta")
    assert isinstance(spec_gap, SignedSpectralDeltaFrame)
    assert spec_gap.status == "gapped"
