"""Synthetic tone separation, spectral parity, and gap tests (DOE-108/116/117/120).

Verifies:
1. Canonical 5-band EEG edges and Slice 1 validated 2.0 s / 0.25 s Welch defaults.
2. >90% band separation on synthetic 6 Hz (theta), 10 Hz (alpha), and 20 Hz (beta).
3. Cross-mode numerical parity between batch offline review
   (`backend/analysis/spectral.py`) and streaming/replay Welch PSD
   (`backend/visualization/transforms/welch_psd.py`), plus canonical band-edge parity
   with `experiments/eeg-lab/loader.py`.
4. Explicit gap vs. constant valid input vs. noisy input semantics (DOE-117 / VC-02).
"""

from __future__ import annotations

import ast
import math
from pathlib import Path

import numpy as np
import pytest

from backend.acquisition.protocol import EegEvent
from backend.analysis.models import (
    ALPHA_BAND_HZ,
    CANONICAL_EEG_BANDS_HZ,
    SAMPLE_RATE_HZ,
    WINDOW_SAMPLES,
)
from backend.analysis.spectral import WindowAnalysis
from backend.capture.samples import SampleRow
from backend.visualization.contracts import (
    ChannelMeta,
    ChannelProjectionSpec,
    DerivationProvenance,
    PsdSpectrumFrame,
    TimeSeriesFrame,
)
from backend.visualization.transforms.welch_psd import (
    BAND_EDGES_HZ,
    WelchParams,
    WelchPsdProcessor,
)

FS = float(SAMPLE_RATE_HZ)


def _make_sample_rows(
    values: np.ndarray,
    *,
    channel: str = "AF7",
    gap_after_index: int | None = None,
    gap_seconds: float = 2.0,
) -> list[SampleRow]:
    rows: list[SampleRow] = []
    elapsed_offset = 0.0
    for i, val in enumerate(values):
        if gap_after_index is not None and i == gap_after_index + 1:
            elapsed_offset += gap_seconds
        elapsed = i / FS + elapsed_offset
        event = EegEvent(
            schema_version=1,
            sdk_version="0.1.8",
            sequence=i,
            transport="openmuse",
            type="eeg",
            timestamp_us=round(i * 1_000_000 / FS),
            timestamp_source="sample-relative",
            channels=[channel],
            values=[float(val)],
        )
        rows.append(SampleRow(elapsed_seconds=elapsed, event=event))
    return rows


def _make_time_series_frame(
    values: np.ndarray,
    *,
    start_seq: int = 0,
    start_elapsed: float = 0.0,
    discontinuity: str = "none",
    channel: str = "AF7",
) -> TimeSeriesFrame:
    n = len(values)
    seqs = tuple(start_seq + i for i in range(n))
    ts_us = tuple(round((start_seq + i) * 1_000_000 / FS) for i in range(n))
    elapsed = tuple(start_elapsed + i / FS for i in range(n))
    samples = tuple((float(v),) for v in values)
    return TimeSeriesFrame(
        domain="raw_signal",
        streamEpoch=0,
        sampleRateHz=FS,
        timestampSource="sample-relative",
        elapsedOrigin="capture_start",
        discontinuityBeforeFirstSample=discontinuity,  # type: ignore[arg-type]
        channels=(ChannelMeta(channelId=channel, label=channel, units="uV"),),
        sampleSequences=seqs,
        sampleTimestampsUs=ts_us,
        elapsedSecs=elapsed,
        samples=samples,
        provenance=DerivationProvenance(
            streamOutputKey="replay:parity:raw",
            producerId="source:synthetic_parity",
            producerVersion="1.0.0",
            inputOutputKeys=(),
            paramsHash="synthetic",
        ),
    )


def _run_welch_stream(
    values: np.ndarray,
    *,
    params: WelchParams,
    chunk_size: int = 64,
    discontinuity_at_chunk: int | None = None,
) -> list[PsdSpectrumFrame]:
    proc = WelchPsdProcessor(
        params=params,
        projection=ChannelProjectionSpec(
            channels=("AF7",), aggregationKind="single_channel"
        ),
        stream_output_key="tx:parity:welch",
        input_output_keys=("replay:parity:raw",),
        params_hash="parity-test",
    )
    frames: list[PsdSpectrumFrame] = []
    for chunk_idx, start in enumerate(range(0, len(values), chunk_size)):
        chunk = values[start : start + chunk_size]
        disc = "host_arrival_gap" if discontinuity_at_chunk == chunk_idx else "none"
        ts_frame = _make_time_series_frame(
            chunk,
            start_seq=start,
            start_elapsed=start / FS,
            discontinuity=disc,
        )
        out = proc.process({"signal": ts_frame}, stream_epoch=0)
        psd = out.get("psd")
        if isinstance(psd, PsdSpectrumFrame):
            frames.append(psd)
    return frames


def test_canonical_band_edges_and_defaults_reconciled_across_repo() -> None:
    assert BAND_EDGES_HZ == CANONICAL_EEG_BANDS_HZ
    assert ALPHA_BAND_HZ == (8, 13)
    assert CANONICAL_EEG_BANDS_HZ["alpha"] == (8.0, 13.0)

    # Confirm Slice 1 validated WelchParams defaults (2.0 s / 0.25 s @ 256 Hz).
    defaults = WelchParams()
    assert defaults.window_samples == 512
    assert defaults.hop_samples == 64

    # Confirm experiments/eeg-lab/loader.py declares the exact same canonical edges
    # without importing lab dependencies into the production backend environment.
    loader_path = (
        Path(__file__).resolve().parents[3] / "experiments" / "eeg-lab" / "loader.py"
    )
    tree = ast.parse(loader_path.read_text(encoding="utf-8"))
    lab_bands: dict[str, tuple[float, float]] | None = None
    for node in tree.body:
        if (
            isinstance(node, ast.AnnAssign)
            and isinstance(node.target, ast.Name)
            and node.target.id == "EEG_BANDS_HZ"
            and node.value is not None
        ):
            lab_bands = ast.literal_eval(node.value)
            break
    assert lab_bands == CANONICAL_EEG_BANDS_HZ


@pytest.mark.parametrize(
    ("tone_hz", "expected_band"),
    [(6.0, "theta"), (10.0, "alpha"), (20.0, "beta")],
)
def test_synthetic_6_10_20_hz_tones_exceed_90_percent_band_separation(
    tone_hz: float, expected_band: str
) -> None:
    t = np.arange(WINDOW_SAMPLES, dtype=np.float64) / FS  # 4.0 s
    signal = 25.0 * np.sin(math.tau * tone_hz * t)

    # Default 2.0 s (512-sample, 0.5 Hz bin) streaming Welch transform
    frames = _run_welch_stream(signal, params=WelchParams())
    valid_frames = [f for f in frames if f.channels[0].status == "valid"]
    assert valid_frames
    ch = valid_frames[-1].channels[0]
    assert ch.bandsRelative is not None
    assert getattr(ch.bandsRelative, expected_band) > 0.90
    assert ch.dominantHz == pytest.approx(tone_hz, abs=0.5)


def test_cross_mode_parity_between_batch_spectral_and_streaming_welch_psd() -> None:
    # 6.0 s deterministic mix of 6 Hz theta + 10 Hz alpha + 20 Hz beta
    n_samples = int(6.0 * FS)
    t = np.arange(n_samples, dtype=np.float64) / FS
    signal = (
        8.0 * np.sin(math.tau * 6.0 * t)
        + 24.0 * np.sin(math.tau * 10.0 * t)
        + 12.0 * np.sin(math.tau * 20.0 * t)
    )

    # 1. Batch offline review (backend/analysis/spectral.py: 4.0 s window, 1-40 Hz)
    rows = _make_sample_rows(signal)
    batch = WindowAnalysis(start=0.0, end=rows[-1].elapsed_seconds)
    for row in rows:
        batch.add(row)
    batch_ch = batch.finish()[0]
    assert batch_ch.status == "valid"
    assert batch_ch.alpha_relative is not None
    assert batch_ch.peak_hz == pytest.approx(10.0)

    # 2. Matched 4.0 s (1024-sample) streaming WelchPsdProcessor on 1-40 Hz
    matched_params = WelchParams(
        window_samples=WINDOW_SAMPLES,
        hop_samples=512,
        freq_min_hz=1.0,
        freq_max_hz=40.0,
    )
    matched_frames = [
        f
        for f in _run_welch_stream(signal, params=matched_params)
        if f.channels[0].status == "valid"
    ]
    assert matched_frames
    matched_ch = matched_frames[-1].channels[0]
    assert matched_ch.bandsRelative is not None
    assert matched_ch.dominantHz == pytest.approx(batch_ch.peak_hz)
    # Normalization band differs only in 40-45 Hz (zero signal power here).
    assert matched_ch.bandsRelative.alpha == pytest.approx(
        batch_ch.alpha_relative, abs=1e-4
    )

    # 3. Default 2.0 s (512-sample) streaming WelchPsdProcessor on multi-tone mix
    default_frames = [
        f
        for f in _run_welch_stream(signal, params=WelchParams())
        if f.channels[0].status == "valid"
    ]
    assert default_frames
    default_ch = default_frames[-1].channels[0]
    assert default_ch.bandsRelative is not None
    assert default_ch.dominantHz == pytest.approx(batch_ch.peak_hz)
    assert default_ch.bandsRelative.alpha == pytest.approx(
        batch_ch.alpha_relative, abs=0.02
    )


def test_gap_constant_and_noisy_input_semantics_across_backend_modes() -> None:
    # A. Missing gap: never fabricate zeros or phantom power
    t = np.arange(1536, dtype=np.float64) / FS  # 6.0 s
    sine_10hz = 20.0 * np.sin(math.tau * 10.0 * t)

    # Streaming WelchPsdProcessor resets on discontinuity and emits status="gapped"
    gap_frames = _run_welch_stream(
        sine_10hz,
        params=WelchParams(),
        chunk_size=64,
        discontinuity_at_chunk=10,
    )
    gapped = [f for f in gap_frames if f.channels[0].status == "gapped"]
    assert gapped, "Expected explicit gapped status frame after source discontinuity."
    assert gapped[0].channels[0].bandsUv2 is None
    assert gapped[0].channels[0].bandsRelative is None

    # Batch WindowAnalysis excludes gap-spanning windows cleanly
    gapped_rows = _make_sample_rows(sine_10hz, gap_after_index=768, gap_seconds=2.0)
    batch_gap = WindowAnalysis(start=0.0, end=gapped_rows[-1].elapsed_seconds)
    for row in gapped_rows:
        batch_gap.add(row)
    gap_ch = batch_gap.finish()[0]
    assert gap_ch.excluded_windows > 0
    assert "host arrival gap" in batch_gap.observed_breaks

    # B. Constant valid input: bounded flat status, zero NaN/crash
    constant_signal = np.full(1024, 42.0, dtype=np.float64)
    const_frames = _run_welch_stream(constant_signal, params=WelchParams())
    non_warmup = [f for f in const_frames if f.channels[0].status != "warming_up"]
    assert non_warmup
    assert all(f.channels[0].status == "flat" for f in non_warmup)
    assert all(f.channels[0].bandsUv2 is None for f in non_warmup)

    const_rows = _make_sample_rows(constant_signal)
    batch_const = WindowAnalysis(start=0.0, end=const_rows[-1].elapsed_seconds)
    for row in const_rows:
        batch_const.add(row)
    const_ch = batch_const.finish()[0]
    assert const_ch.status == "flat"
    assert const_ch.alpha_relative is None
    assert const_ch.valid_windows == 0

    # C. Noisy valid input: preserved as measured variance (never zeroed or NaN)
    rng = np.random.default_rng(7)
    noisy_signal = rng.normal(0.0, 15.0, size=1024)
    noisy_frames = [
        f
        for f in _run_welch_stream(noisy_signal, params=WelchParams())
        if f.channels[0].status == "valid"
    ]
    assert noisy_frames
    noisy_bands = noisy_frames[-1].channels[0].bandsUv2
    assert noisy_bands is not None
    total_uv2 = (
        noisy_bands.delta
        + noisy_bands.theta
        + noisy_bands.alpha
        + noisy_bands.beta
        + noisy_bands.gamma
    )
    assert math.isfinite(total_uv2)
    assert total_uv2 > 20.0

    noisy_rows = _make_sample_rows(noisy_signal)
    batch_noisy = WindowAnalysis(start=0.0, end=noisy_rows[-1].elapsed_seconds)
    for row in noisy_rows:
        batch_noisy.add(row)
    noisy_ch = batch_noisy.finish()[0]
    assert noisy_ch.status == "valid"
    assert noisy_ch.alpha_relative is not None
    assert 0.0 < noisy_ch.alpha_relative < 1.0
