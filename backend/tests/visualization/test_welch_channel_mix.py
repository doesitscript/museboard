"""Phase 1 tests: Welch PSD accuracy, 4x=16x power, mixes & SharingKey."""

from __future__ import annotations

import math

import numpy as np
import pytest
from pydantic import ValidationError

from backend.visualization.contracts import (
    ChannelMeta,
    ChannelProjectionSpec,
    DerivationProvenance,
    PsdSpectrumFrame,
    TimeSeriesFrame,
)
from backend.visualization.registry import (
    TransformInputBinding,
    compute_baseline_cache_key,
    compute_sharing_key,
)
from backend.visualization.transforms.welch_psd import WelchParams, WelchPsdTransform


def _build_sine_batches(
    *,
    num_samples: int = 512,
    fs: float = 256.0,
    ch0_fn=None,
    ch1_fn=None,
) -> list[TimeSeriesFrame]:
    ch0_fn = ch0_fn or (lambda t: 10.0 * math.sin(math.tau * 10.0 * t))
    ch1_fn = ch1_fn or (lambda t: 10.0 * math.sin(math.tau * 20.0 * t))
    batches: list[TimeSeriesFrame] = []
    batch_size = 64
    for start in range(0, num_samples, batch_size):
        end = min(num_samples, start + batch_size)
        seqs = tuple(range(start, end))
        ts_us = tuple(round((i / fs) * 1_000_000) for i in seqs)
        elapsed = tuple(i / fs for i in seqs)
        samples = tuple((ch0_fn(i / fs), ch1_fn(i / fs)) for i in seqs)
        batches.append(
            TimeSeriesFrame(
                streamEpoch=0,
                provenance=DerivationProvenance(
                    streamOutputKey="live:test",
                    producerId="source:live",
                    producerVersion="1.0.0",
                    paramsHash="p",
                ),
                sampleRateHz=fs,
                timestampSource="sample-relative",
                elapsedOrigin="live_session_start",
                channels=(
                    ChannelMeta(channelId="AF7", label="AF7"),
                    ChannelMeta(channelId="AF8", label="AF8"),
                ),
                sampleSequences=seqs,
                sampleTimestampsUs=ts_us,
                elapsedSecs=elapsed,
                samples=samples,
            )
        )
    return batches


def _run_welch(
    batches: list[TimeSeriesFrame],
    projection: ChannelProjectionSpec,
    params: WelchParams | None = None,
) -> PsdSpectrumFrame:
    tx = WelchPsdTransform()
    proc = tx.create_processor(
        params or WelchParams(window_samples=256, hop_samples=32),
        {"signal": projection},
        stream_output_key="tx:test",
        input_output_keys=("live:test",),
        params_hash="h",
    )
    latest: PsdSpectrumFrame | None = None
    for batch in batches:
        out = proc.process({"signal": batch}, stream_epoch=0)
        if "psd" in out:
            frame = out["psd"]
            assert isinstance(frame, PsdSpectrumFrame)
            latest = frame
    assert latest is not None
    return latest


def test_welch_recovers_10hz_and_20hz_peaks_and_4x_amplitude_yields_16x_power() -> None:
    """10 Hz & 20 Hz peaks recover within +/-0.5 Hz; 4x amp -> 16x PSD power."""
    proj = ChannelProjectionSpec(
        channels=("AF7", "AF8"), aggregationKind="multi_channel_independent"
    )
    frame_1x = _run_welch(_build_sine_batches(), proj)
    assert len(frame_1x.channels) == 2
    af7_1x, af8_1x = frame_1x.channels
    assert af7_1x.status == "valid"
    assert af8_1x.status == "valid"
    assert af7_1x.dominantHz is not None
    assert abs(af7_1x.dominantHz - 10.0) <= 0.5
    assert af8_1x.dominantHz is not None
    assert abs(af8_1x.dominantHz - 20.0) <= 0.5
    assert af7_1x.bandsUv2 is not None
    assert af7_1x.bandsUv2.alpha > af7_1x.bandsUv2.beta
    assert af8_1x.bandsUv2 is not None
    assert af8_1x.bandsUv2.beta > af8_1x.bandsUv2.alpha
    assert af7_1x.spectralEntropy is not None
    assert 0.0 <= af7_1x.spectralEntropy <= 1.0

    # 4x unclipped float amplitude -> exact 16x PSD power (rtol = 1e-12)
    batches_4x = _build_sine_batches(
        ch0_fn=lambda t: 40.0 * math.sin(math.tau * 10.0 * t),
        ch1_fn=lambda t: 40.0 * math.sin(math.tau * 20.0 * t),
    )
    frame_4x = _run_welch(batches_4x, proj)
    assert frame_1x.channels[0].psdUv2PerHz is not None
    assert frame_4x.channels[0].psdUv2PerHz is not None
    p1 = np.asarray(frame_1x.channels[0].psdUv2PerHz, dtype=np.float64)
    p4 = np.asarray(frame_4x.channels[0].psdUv2PerHz, dtype=np.float64)
    np.testing.assert_allclose(p4, p1 * 16.0, rtol=1e-12, atol=1e-12)


def test_flat_signal_emits_flat_status_with_nulls_and_zero_nan() -> None:
    """Flat signal emits status='flat' and null metrics without NaN/Infinity."""
    flat_batches = _build_sine_batches(ch0_fn=lambda _t: 5.0, ch1_fn=lambda _t: 5.0)
    frame = _run_welch(
        flat_batches,
        ChannelProjectionSpec(channels=("AF7",), aggregationKind="single_channel"),
    )
    ch = frame.channels[0]
    assert ch.status == "flat"
    assert ch.psdUv2PerHz is None
    assert ch.bandsRelative is None
    assert ch.centroidHz is None
    assert ch.spectralEntropy is None
    assert ch.dominantHz is None


def test_opposite_phase_proves_waveform_mix_mean_differs_from_spectral_power_mean() -> (
    None
):
    """Opposite-phase cancels in pre-FFT mix and keeps power in post-FFT mean."""
    opposite_batches = _build_sine_batches(
        ch0_fn=lambda t: 20.0 * math.sin(math.tau * 10.0 * t),
        ch1_fn=lambda t: -20.0 * math.sin(math.tau * 10.0 * t),
    )
    pre_fft = _run_welch(
        opposite_batches,
        ChannelProjectionSpec(
            channels=("AF7", "AF8"), aggregationKind="pre_fft_waveform_mean"
        ),
    )
    post_fft = _run_welch(
        opposite_batches,
        ChannelProjectionSpec(
            channels=("AF7", "AF8"), aggregationKind="post_fft_power_mean"
        ),
    )

    assert pre_fft.channels[0].aggregationKind == "pre_fft_waveform_mean"
    assert pre_fft.channels[0].status == "flat"
    assert post_fft.channels[0].aggregationKind == "post_fft_power_mean"
    assert post_fft.channels[0].status == "valid"
    assert post_fft.channels[0].bandsUv2 is not None
    assert post_fft.channels[0].bandsUv2.alpha > 50.0

    # One active + one flat channel: post_fft_power_mean MUST average over 2 (not 1)
    one_flat_batches = _build_sine_batches(
        ch0_fn=lambda t: 20.0 * math.sin(math.tau * 10.0 * t),
        ch1_fn=lambda _t: 5.0,
    )
    single_active = _run_welch(
        one_flat_batches,
        ChannelProjectionSpec(channels=("AF7",), aggregationKind="single_channel"),
    )
    mean_with_flat = _run_welch(
        one_flat_batches,
        ChannelProjectionSpec(
            channels=("AF7", "AF8"), aggregationKind="post_fft_power_mean"
        ),
    )
    assert single_active.channels[0].psdUv2PerHz is not None
    assert mean_with_flat.channels[0].psdUv2PerHz is not None
    np.testing.assert_allclose(
        np.asarray(mean_with_flat.channels[0].psdUv2PerHz, dtype=np.float64),
        np.asarray(single_active.channels[0].psdUv2PerHz, dtype=np.float64) * 0.5,
        rtol=1e-12,
        atol=1e-12,
    )


def test_sharing_key_and_baseline_cache_key_rules() -> None:
    """SharingKey separates channels/aggregation/DSP params and shares identical."""
    b_af7 = {
        "signal": TransformInputBinding(
            stream_output_key="live:r1",
            output_id="raw",
            projection=ChannelProjectionSpec(
                channels=("AF7",), aggregationKind="single_channel"
            ),
        )
    }
    b_af8 = {
        "signal": TransformInputBinding(
            stream_output_key="live:r1",
            output_id="raw",
            projection=ChannelProjectionSpec(
                channels=("AF8",), aggregationKind="single_channel"
            ),
        )
    }
    b_pre = {
        "signal": TransformInputBinding(
            stream_output_key="live:r1",
            output_id="raw",
            projection=ChannelProjectionSpec(
                channels=("AF7", "AF8"), aggregationKind="pre_fft_waveform_mean"
            ),
        )
    }
    b_post = {
        "signal": TransformInputBinding(
            stream_output_key="live:r1",
            output_id="raw",
            projection=ChannelProjectionSpec(
                channels=("AF7", "AF8"), aggregationKind="post_fft_power_mean"
            ),
        )
    }
    params_256 = WelchParams(window_samples=256, hop_samples=32).model_dump(mode="json")
    params_512 = WelchParams(window_samples=512, hop_samples=32).model_dump(mode="json")

    k1 = compute_sharing_key(
        transform_id="welch_psd",
        transform_version="1.0.0",
        input_bindings=b_af7,
        normalized_params=params_256,
    )
    k1_dup = compute_sharing_key(
        transform_id="welch_psd",
        transform_version="1.0.0",
        input_bindings=b_af7,
        normalized_params=params_256,
    )
    k_af8 = compute_sharing_key(
        transform_id="welch_psd",
        transform_version="1.0.0",
        input_bindings=b_af8,
        normalized_params=params_256,
    )
    k_512 = compute_sharing_key(
        transform_id="welch_psd",
        transform_version="1.0.0",
        input_bindings=b_af7,
        normalized_params=params_512,
    )
    k_pre = compute_sharing_key(
        transform_id="welch_psd",
        transform_version="1.0.0",
        input_bindings=b_pre,
        normalized_params=params_256,
    )
    k_post = compute_sharing_key(
        transform_id="welch_psd",
        transform_version="1.0.0",
        input_bindings=b_post,
        normalized_params=params_256,
    )

    assert k1 == k1_dup
    assert len({k1, k_af8, k_512, k_pre, k_post}) == 5

    # Presentation-only fields are rejected by WelchParams -> never enter SharingKey
    with pytest.raises(ValidationError):
        WelchParams.model_validate({"window_samples": 256, "scaleUv": 200})

    # BaselineCacheKey sensitivity check
    bc1 = compute_baseline_cache_key(
        capture_id="cap1",
        range_start_sec=0.0,
        range_end_sec=10.0,
        marker_revision_snapshot=1,
        channels=("AF7",),
        aggregation_kind="single_channel",
        welch_transform_version="1.0.0",
        window_samples=256,
        hop_samples=32,
        window_fn="hann_periodic",
        detrend="constant",
        freq_range_hz=(0.5, 100.0),
    )
    bc2 = compute_baseline_cache_key(
        capture_id="cap1",
        range_start_sec=0.0,
        range_end_sec=10.0,
        marker_revision_snapshot=2,
        channels=("AF7",),
        aggregation_kind="single_channel",
        welch_transform_version="1.0.0",
        window_samples=256,
        hop_samples=32,
        window_fn="hann_periodic",
        detrend="constant",
        freq_range_hz=(0.5, 100.0),
    )
    assert bc1 != bc2
