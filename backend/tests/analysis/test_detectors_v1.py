"""Synthetic TODO N18 tests for detectors_v1@1.0.0 exact math & N14 gates."""

from __future__ import annotations

import inspect
import math

import numpy as np

from backend.acquisition.protocol import PRIMARY_EEG_CHANNELS
from backend.analysis.bands_v2 import (
    BAND_KEYS,
    SAMPLE_RATE_HZ,
    WINDOW_SAMPLES_V2,
    ChannelPsdResult,
    EvaluatedWindowBands,
    compute_channel_psd,
)
from backend.analysis.bands_v2 import (
    ChannelBandsSnapshot as BandSnap,
)
from backend.analysis.detectors_v1 import (
    AlignedDrlRefSample,
    AlignedImuSample,
    DetectorsV1Engine,
    ImuWindowInput,
    evaluate_drl_ref_state,
    select_causal_imu_samples,
)
from backend.visualization import sync_anchors


def _make_window(
    channel_arrays: dict[str, np.ndarray],
    *,
    t_start: float = 0.0,
    t_end: float = 511 / 256.0,
    seq_end: int = 511,
) -> EvaluatedWindowBands:
    psds: dict[str, ChannelPsdResult] = {
        ch: compute_channel_psd(arr) for ch, arr in channel_arrays.items()
    }
    snaps = {
        ch: BandSnap(
            channel=ch,
            status="valid" if psds[ch].status == "valid" else psds[ch].status,
            absolute_uv2=psds[ch].absolute_uv2,
            absolute_log10=psds[ch].absolute_log10,
            relative=psds[ch].relative,
            session_score={b: None for b in BAND_KEYS},
            score_status={
                b: "warming_up" if psds[ch].status == "valid" else "unavailable"
                for b in BAND_KEYS
            },
        )
        for ch in PRIMARY_EEG_CHANNELS
    }
    mean_snap = snaps["TP9"].model_copy(update={"channel": "mean"})
    return EvaluatedWindowBands(
        window_index=0,
        window_start_elapsed_sec=t_start,
        window_end_elapsed_sec=t_end,
        window_center_elapsed_sec=0.5 * (t_start + t_end),
        window_start_sequence=0,
        window_end_sequence=seq_end,
        window_sample_count=WINDOW_SAMPLES_V2,
        spectral_status="valid",
        channel_arrays=channel_arrays,
        channel_psds=psds,
        channels=snaps,
        mean_spectrum=mean_snap,
        baseline_windows_collected=0,
        analytics_drop_in_window=False,
        discontinuity_summary={},
    )


def _baseline_arrays() -> dict[str, np.ndarray]:
    t = np.arange(WINDOW_SAMPLES_V2, dtype=np.float64) / SAMPLE_RATE_HZ
    sig = 10.0 * math.sqrt(2.0) * np.sin(2.0 * math.pi * 10.0 * t) + 700.0
    return {ch: sig.copy() for ch in PRIMARY_EEG_CHANNELS}


def test_blink_and_jaw_clench_numerical_proving_examples():
    # TODO N18 (synthetic): physical N14 contact/artifact trials remain hardware-gated.
    t = np.arange(WINDOW_SAMPLES_V2, dtype=np.float64) / SAMPLE_RATE_HZ
    det = DetectorsV1Engine()

    # Positive blink: symmetric Gaussian +150 uV pulse sigma=0.060 s on AF7 & AF8
    pulse = 150.0 * np.exp(-0.5 * ((t - 1.0) / 0.060) ** 2)
    arrays = {ch: np.full(WINDOW_SAMPLES_V2, 700.0) for ch in PRIMARY_EEG_CHANNELS}
    arrays["AF7"] = 700.0 + pulse
    arrays["AF8"] = 700.0 + pulse
    res = det.evaluate_window(_make_window(arrays, t_end=2.0))
    assert res.artifacts["blink"].triggered is True

    # Negative 1: quiet 20 uV 10 Hz alpha
    det2 = DetectorsV1Engine()
    q_arrays = {
        ch: 700.0 + 20.0 * np.sin(2.0 * math.pi * 10.0 * t)
        for ch in PRIMARY_EEG_CHANNELS
    }
    assert (
        det2.evaluate_window(_make_window(q_arrays)).artifacts["blink"].triggered
        is False
    )

    # Negative 2: single-sample 200 uV glitch (FWHM = 0.0039 s < 0.05 s)
    g_arrays = {ch: np.full(WINDOW_SAMPLES_V2, 700.0) for ch in PRIMARY_EEG_CHANNELS}
    g_arrays["AF7"][256] += 200.0
    g_arrays["AF8"][256] += 200.0
    assert (
        det2.evaluate_window(_make_window(g_arrays)).artifacts["blink"].triggered
        is False
    )

    # Negative 3: unilateral AF7 pop (+150 uV AF7 only, flat 700 uV AF8)
    u_arrays = {ch: np.full(WINDOW_SAMPLES_V2, 700.0) for ch in PRIMARY_EEG_CHANNELS}
    u_arrays["AF7"] = 700.0 + pulse
    assert (
        det2.evaluate_window(_make_window(u_arrays)).artifacts["blink"].triggered
        is False
    )

    # Positive jaw clench: broadband 40-85 Hz multi-tone >= 25 uV^2 over low 4-30 Hz
    rng = np.random.default_rng(42)
    freqs_emg = np.linspace(40.0, 85.0, 10)
    emg = sum(
        4.5 * np.sin(2.0 * math.pi * f * t + rng.uniform(0, 2 * math.pi))
        for f in freqs_emg
    )
    low = 2.0 * np.sin(2.0 * math.pi * 10.0 * t)
    jaw_arr = _baseline_arrays()
    jaw_arr["TP9"] = 700.0 + emg + low
    jaw_arr["TP10"] = 700.0 + emg + low
    det_jaw = DetectorsV1Engine()
    assert (
        det_jaw.evaluate_window(_make_window(jaw_arr, t_end=2.0))
        .artifacts["jaw_clench"]
        .triggered
        is True
    )

    # Negative jaw clench: pure 60 Hz 20 uV RMS sine excluded by [58, 62] notch mask
    det3 = DetectorsV1Engine()
    hum = 700.0 + 20.0 * math.sqrt(2.0) * np.sin(2.0 * math.pi * 60.0 * t)
    hum_arr = {ch: hum.copy() for ch in PRIMARY_EEG_CHANNELS}
    assert (
        det3.evaluate_window(_make_window(hum_arr)).artifacts["jaw_clench"].triggered
        is False
    )


def test_imu_causal_alignment_coverage_guard_and_motion_examples():
    det = DetectorsV1Engine()
    base = _baseline_arrays()

    # Positive head motion: 52 IMU samples over [0.0, 1.98], one jolt peaking 1.30 g
    imu_pos = [
        AlignedImuSample(
            elapsed_sec=i * 1.95 / 51.0,
            sequence=i,
            sample_in_subpkt=0,
            acc_x=0.0,
            acc_y=0.0,
            acc_z=1.30 if i == 25 else 1.0,
            gyro_x=0.0,
            gyro_y=0.0,
            gyro_z=0.0,
        )
        for i in range(52)
    ]
    res_pos = det.evaluate_window(
        _make_window(base, t_start=0.0, t_end=2.0, seq_end=100),
        imu=ImuWindowInput(samples=imu_pos, ever_seen=True, last_elapsed_sec=1.95),
    )
    assert res_pos.artifacts["head_motion"].triggered is True

    # Negative: static tilt [0.500, 0.0, 0.866] -> mag 1.000 g constant, dev = 0.0
    det2 = DetectorsV1Engine()
    imu_tilt = [
        AlignedImuSample(
            elapsed_sec=i * 1.95 / 51.0,
            sequence=i,
            sample_in_subpkt=0,
            acc_x=0.500,
            acc_y=0.0,
            acc_z=0.8660254,
            gyro_x=0.0,
            gyro_y=0.0,
            gyro_z=0.0,
        )
        for i in range(52)
    ]
    res_tilt = det2.evaluate_window(
        _make_window(base, t_start=0.0, t_end=2.0, seq_end=100),
        imu=ImuWindowInput(samples=imu_tilt, ever_seen=True, last_elapsed_sec=1.95),
    )
    assert res_tilt.artifacts["head_motion"].triggered is False

    # Coverage guard: 52 samples stuffed into identical timestamp (span = 0.0 < 0.80 s)
    imu_burst = [
        AlignedImuSample(1.5, i, 0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0) for i in range(52)
    ]
    res_burst = det2.evaluate_window(
        _make_window(base, t_start=0.0, t_end=2.0, seq_end=100),
        imu=ImuWindowInput(samples=imu_burst, ever_seen=True, last_elapsed_sec=1.5),
    )
    assert res_burst.artifacts["head_motion"].triggered is None
    assert res_burst.artifacts["head_motion"].status == "unknown_insufficient_coverage"

    # Delayed IMU at t_end + 0.05 s is strictly excluded by causal selector
    future_sample = AlignedImuSample(2.05, 101, 0, 0.0, 0.0, 2.0, 0.0, 0.0, 0.0)
    selected = select_causal_imu_samples([*imu_tilt, future_sample], 0.0, 2.0, 100)
    assert future_sample not in selected

    # Missing IMU vs stale IMU vs gapped IMU
    assert (
        det2.evaluate_window(_make_window(base)).artifacts["head_motion"].status
        == "unknown_missing_stream"
    )
    assert (
        det2.evaluate_window(
            _make_window(base, t_end=3.0),
            imu=ImuWindowInput(samples=[], ever_seen=True, last_elapsed_sec=1.0),
        )
        .artifacts["head_motion"]
        .status
        == "unknown_stale"
    )
    assert (
        det2.evaluate_window(
            _make_window(base),
            imu=ImuWindowInput(samples=[], ever_seen=True, gapped_in_window=True),
        )
        .artifacts["head_motion"]
        .status
        == "unknown_gapped"
    )


def test_contact_quality_precedence_and_n14_honesty():
    t = np.arange(WINDOW_SAMPLES_V2, dtype=np.float64) / SAMPLE_RATE_HZ
    det = DetectorsV1Engine(transport="openmuse")

    # 1) Flat constant 700 uV -> poor
    # 2) Railing 51 samples at 1450.0 uV -> poor
    # 3) High 60 Hz mains over tiny 10 Hz even with blink -> poor beats confounded
    # 4) Broadband >= 150 uV RMS noise in 0.5-45 Hz -> poor
    arrays = _baseline_arrays()
    arrays["TP9"] = np.full(WINDOW_SAMPLES_V2, 700.0)
    arrays["AF7"][:51] = 1450.0
    arrays["AF7"][256] += 150.0
    arrays["AF8"] = 700.0 + 20.0 * math.sqrt(2.0) * np.sin(2.0 * math.pi * 60.0 * t)
    arrays["TP10"] = (
        700.0
        + 130.0 * np.sin(2.0 * math.pi * 15.0 * t)
        + 130.0 * np.sin(2.0 * math.pi * 25.0 * t)
        + 130.0 * np.sin(2.0 * math.pi * 35.0 * t)
    )

    res = det.evaluate_window(_make_window(arrays, t_end=2.0))
    for ch in PRIMARY_EEG_CHANNELS:
        assert res.contact[ch].status == "unverified_candidate_poor"
        assert res.contact[ch].n14_validated is False
        assert res.contact[ch].claim_label == "signal_quality_unverified_n14_pending"

    # Artifact-confounded beats nominal: clean 10 uV 10 Hz + symmetrical blink
    det2 = DetectorsV1Engine(transport="openmuse")
    pulse = 150.0 * np.exp(-0.5 * ((t - 1.0) / 0.060) ** 2)
    clean_blink = _baseline_arrays()
    clean_blink["AF7"] += pulse
    clean_blink["AF8"] += pulse
    res_conf = det2.evaluate_window(_make_window(clean_blink, t_end=2.0))
    assert res_conf.contact["TP9"].status == "unverified_candidate_artifact_confounded"

    # Nominal clean signal NEVER claims "good_contact"
    det3 = DetectorsV1Engine(transport="openmuse")
    res_nom = det3.evaluate_window(_make_window(_baseline_arrays(), t_end=2.0))
    assert res_nom.contact["TP9"].status == "unverified_candidate_nominal_signal"
    assert res_nom.contact["TP9"].n14_validated is False

    # Stage 3A DRL/REF stays unavailable_pending_spec & sync_anchors.py stays untouched
    assert (
        evaluate_drl_ref_state(
            [AlignedDrlRefSample(1.0, 0, 0, "undecoded_pending_spec")]
        ).status
        == "unavailable_pending_spec"
    )
    assert "confirmed: Literal[False]" in inspect.getsource(sync_anchors)
