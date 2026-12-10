"""Normative open-source artifact and N14-gated contact candidates.

Capability: DOE-89 open derived analytics (`DERIVED-ANALYTICS-CONTRACT.md` §2.2-2.3).
Implements `detectors_v1@1.0.0` (`blink_candidate_v1`, `jaw_clench_candidate_v1`,
`head_motion_candidate_v1`, `contact_quality_candidate_v1`) with strictly causal
auxiliary alignment (`[t_start - 0.10, t_end]`, no lookahead), batch-coverage
span guard, tri-state unknown honesty, and explicit `n14_validated = False`.
Existing `backend/visualization/sync_anchors.py` remains untouched.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

import numpy as np

from backend.acquisition.protocol import (
    PRIMARY_EEG_CHANNELS,
    ArtifactCandidateState,
    ChannelContactCandidate,
)
from backend.analysis.bands_v2 import (
    BROADBAND_MASK_05_45,
    EMG_MASK_NOTCHED,
    MAINS_MASK_48_52,
    MAINS_MASK_58_62,
    MIN_POWER_FLOOR,
    REF_EMG_MASK_4_30,
    SAMPLE_RATE_HZ,
    TOTAL_MASK_V2,
    WINDOW_SAMPLES_V2,
    EvaluatedWindowBands,
    trapz_band,
)

# TODO (DOE-92): Concession — N14 live MS-03 electrode-lift trial moved to DOE-92;
# contact_quality_candidate_v1 keeps n14_validated=False ("...n14_pending") until pass.
DETECTORS_ENGINE_VERSION = "detectors_v1@1.0.0"

AUX_CAUSAL_LOOKBACK_SEC = 0.10
IMU_MIN_SAMPLES = 52
IMU_MIN_SPAN_SEC = 0.80
IMU_MAX_STALENESS_SEC = 0.50

BLINK_AMP_UV = 75.0
BLINK_BILATERAL_UV = 50.0
BLINK_CORR_MIN = 0.5
BLINK_FWHM_MIN_SEC = 0.05
BLINK_FWHM_MAX_SEC = 0.60
BLINK_REFRACTORY_SEC = 0.25
BLINK_BILATERAL_AMP_HALF = 0.5

JAW_EMG_MIN_UV2 = 25.0
JAW_EMG_RATIO_MIN = 1.5
JAW_MIN_CHANNELS = 2
JAW_REFRACTORY_SEC = 0.50

MOTION_ACC_DEV_G = 0.15
MOTION_GYRO_DPS = 20.0
MOTION_REFRACTORY_SEC = 0.25

CONTACT_FLAT_STD_UV = 0.5
OPENMUSE_FULL_SCALE_UV = 1450.0
OPENMUSE_RAIL_LOW_UV = 14.5
OPENMUSE_RAIL_HIGH_UV = 1435.5
CONTACT_RAIL_FRAC_MAX = 0.05
CONTACT_MAINS_RATIO_MAX = 0.60
CONTACT_BROADBAND_STD_MAX_UV = 150.0


@dataclass(frozen=True)
class AlignedImuSample:
    """Causally indexed 6-axis IMU sample."""

    elapsed_sec: float
    sequence: int
    sample_in_subpkt: int
    acc_x: float
    acc_y: float
    acc_z: float
    gyro_x: float
    gyro_y: float
    gyro_z: float
    discontinuity: str = "none"


@dataclass(frozen=True)
class AlignedDrlRefSample:
    """Causally indexed Stage 3A/3B DRL/REF entry."""

    elapsed_sec: float
    sequence: int
    sample_in_subpkt: int
    status: str
    values: tuple[float, ...] = ()


@dataclass(frozen=True)
class DetectorsWindowResult:
    """Combined artifact triggers and per-channel candidate contact statuses."""

    artifacts: dict[str, ArtifactCandidateState]
    contact: dict[str, ChannelContactCandidate]


def select_causal_imu_samples(
    imu_buffer: list[AlignedImuSample],
    t_start: float,
    t_end: float,
    seq_end: int,
) -> list[AlignedImuSample]:
    """Select IMU samples satisfying `(t_aux, seq_aux) <= (t_end, seq_end)` strictly."""
    low = t_start - AUX_CAUSAL_LOOKBACK_SEC
    selected = [
        item
        for item in imu_buffer
        if item.elapsed_sec >= low
        and (item.elapsed_sec, item.sequence) <= (t_end, seq_end)
    ]
    selected.sort(
        key=lambda item: (item.elapsed_sec, item.sequence, item.sample_in_subpkt)
    )
    return selected


@dataclass(frozen=True)
class ImuWindowInput:
    """Bundled aligned IMU context for detector evaluation."""

    samples: list[AlignedImuSample]
    ever_seen: bool = False
    last_elapsed_sec: float | None = None
    gapped_in_window: bool = False


class DetectorsV1Engine:
    """Stateful causal detector runner preserving refractory cooldowns across hops."""

    def __init__(self, *, transport: str = "openmuse") -> None:
        self.transport = transport
        self._last_blink_t_end: float | None = None
        self._last_jaw_t_end: float | None = None
        self._last_motion_t_end: float | None = None

    def evaluate_window(
        self,
        window: EvaluatedWindowBands,
        *,
        imu: ImuWindowInput | None = None,
        drl_ref_state: str = "unavailable_pending_spec",
        stale_stream: bool = False,
    ) -> DetectorsWindowResult:
        """Evaluate blink, jaw clench, head motion, and N14-gated contact."""
        if window.spectral_status == "gapped" or stale_stream:
            unknown = "unknown_stale" if stale_stream else "unknown_gapped"
            artifacts = {
                name: ArtifactCandidateState(triggered=None, status=unknown)  # type: ignore[arg-type]
                for name in ("blink", "jaw_clench", "head_motion")
            }
            c_status = "stale" if stale_stream else "gapped"
            contact = {
                ch: ChannelContactCandidate(channel=ch, status=c_status)  # type: ignore[arg-type]
                for ch in PRIMARY_EEG_CHANNELS
            }
            return DetectorsWindowResult(artifacts=artifacts, contact=contact)

        imu_ctx = imu or ImuWindowInput(samples=[])
        blink = self._eval_blink(window)
        jaw = self._eval_jaw(window)
        motion = self._eval_motion(window, imu_ctx)
        artifacts = {
            "blink": blink,
            "jaw_clench": jaw,
            "head_motion": motion,
        }
        any_artifact = any(state.triggered is True for state in (blink, jaw, motion))
        _ = drl_ref_state
        contact = {
            ch: self._eval_contact_channel(ch, window, any_artifact=any_artifact)
            for ch in PRIMARY_EEG_CHANNELS
        }
        return DetectorsWindowResult(artifacts=artifacts, contact=contact)

    def _eval_blink(self, window: EvaluatedWindowBands) -> ArtifactCandidateState:
        af7 = window.channel_arrays.get("AF7")
        af8 = window.channel_arrays.get("AF8")
        if (
            af7 is None
            or af8 is None
            or len(af7) != WINDOW_SAMPLES_V2
            or len(af8) != WINDOW_SAMPLES_V2
            or not (np.isfinite(af7).all() and np.isfinite(af8).all())
        ):
            return ArtifactCandidateState(
                triggered=None, status="unknown_insufficient_channels"
            )
        x = 0.5 * (af7 + af8)
        d = x - float(np.median(x))
        peak_idx = int(np.argmax(np.abs(d)))
        peak_val = float(d[peak_idx])
        amp = abs(peak_val)
        polarity = 1.0 if peak_val >= 0.0 else -1.0
        fwhm_sec = _contiguous_fwhm_sec(d, peak_idx, polarity, amp)
        bilateral_ok = _blink_bilateral_ok(af7, af8, peak_idx)
        in_refractory = (
            self._last_blink_t_end is not None
            and (window.window_end_elapsed_sec - self._last_blink_t_end)
            < BLINK_REFRACTORY_SEC
        )
        triggered = (
            amp >= BLINK_AMP_UV
            and BLINK_FWHM_MIN_SEC <= fwhm_sec <= BLINK_FWHM_MAX_SEC
            and bilateral_ok
            and not in_refractory
        )
        if triggered:
            self._last_blink_t_end = window.window_end_elapsed_sec
        return ArtifactCandidateState(
            triggered=triggered,
            status="triggered" if triggered else "not_triggered",
            metric_value=amp,
            threshold_value=BLINK_AMP_UV,
            units="uV",
        )

    def _eval_jaw(self, window: EvaluatedWindowBands) -> ArtifactCandidateState:
        valid_psds = [
            psd
            for psd in window.channel_psds.values()
            if psd.status == "valid" and psd.density is not None
        ]
        if len(valid_psds) < JAW_MIN_CHANNELS:
            return ArtifactCandidateState(
                triggered=None, status="unknown_insufficient_channels"
            )
        active = 0
        max_emg = 0.0
        for psd in valid_psds:
            if psd.density is None:
                continue
            p_emg = trapz_band(psd.density, EMG_MASK_NOTCHED)
            p_ref = trapz_band(psd.density, REF_EMG_MASK_4_30)
            ratio = p_emg / max(p_ref, MIN_POWER_FLOOR)
            max_emg = max(max_emg, p_emg)
            if p_emg >= JAW_EMG_MIN_UV2 and ratio >= JAW_EMG_RATIO_MIN:
                active += 1
        in_refractory = (
            self._last_jaw_t_end is not None
            and (window.window_end_elapsed_sec - self._last_jaw_t_end)
            < JAW_REFRACTORY_SEC
        )
        triggered = active >= JAW_MIN_CHANNELS and not in_refractory
        if triggered:
            self._last_jaw_t_end = window.window_end_elapsed_sec
        return ArtifactCandidateState(
            triggered=triggered,
            status="triggered" if triggered else "not_triggered",
            metric_value=max_emg,
            threshold_value=JAW_EMG_MIN_UV2,
            units="uV^2",
        )

    def _eval_motion(
        self, window: EvaluatedWindowBands, imu: ImuWindowInput
    ) -> ArtifactCandidateState:
        if not imu.ever_seen:
            return ArtifactCandidateState(
                triggered=None, status="unknown_missing_stream"
            )
        if imu.gapped_in_window or any(s.discontinuity != "none" for s in imu.samples):
            return ArtifactCandidateState(triggered=None, status="unknown_gapped")
        t_end = window.window_end_elapsed_sec
        if not imu.samples:
            stale = (
                imu.last_elapsed_sec is not None
                and (t_end - imu.last_elapsed_sec) > IMU_MAX_STALENESS_SEC
            )
            return ArtifactCandidateState(
                triggered=None,
                status="unknown_stale" if stale else "unknown_insufficient_coverage",
            )
        if (t_end - imu.samples[-1].elapsed_sec) > IMU_MAX_STALENESS_SEC:
            return ArtifactCandidateState(triggered=None, status="unknown_stale")
        span = imu.samples[-1].elapsed_sec - imu.samples[0].elapsed_sec
        if len(imu.samples) < IMU_MIN_SAMPLES or span < IMU_MIN_SPAN_SEC:
            return ArtifactCandidateState(
                triggered=None, status="unknown_insufficient_coverage"
            )
        acc = np.asarray(
            [
                math.sqrt(s.acc_x * s.acc_x + s.acc_y * s.acc_y + s.acc_z * s.acc_z)
                for s in imu.samples
            ],
            dtype=np.float64,
        )
        gyro = np.asarray(
            [
                math.sqrt(
                    s.gyro_x * s.gyro_x + s.gyro_y * s.gyro_y + s.gyro_z * s.gyro_z
                )
                for s in imu.samples
            ],
            dtype=np.float64,
        )
        acc_dev_peak = float(np.max(np.abs(acc - float(np.median(acc)))))
        gyro_peak = float(np.max(gyro))
        in_refractory = (
            self._last_motion_t_end is not None
            and (t_end - self._last_motion_t_end) < MOTION_REFRACTORY_SEC
        )
        triggered = (
            acc_dev_peak >= MOTION_ACC_DEV_G or gyro_peak >= MOTION_GYRO_DPS
        ) and not in_refractory
        if triggered:
            self._last_motion_t_end = t_end
        return ArtifactCandidateState(
            triggered=triggered,
            status="triggered" if triggered else "not_triggered",
            metric_value=acc_dev_peak,
            threshold_value=MOTION_ACC_DEV_G,
            units="g",
        )

    def _eval_contact_channel(
        self,
        channel: str,
        window: EvaluatedWindowBands,
        *,
        any_artifact: bool,
    ) -> ChannelContactCandidate:
        arr = window.channel_arrays.get(channel)
        psd = window.channel_psds.get(channel)
        if arr is None or psd is None or len(arr) < WINDOW_SAMPLES_V2:
            return ChannelContactCandidate(channel=channel, status="unknown_no_data")
        is_flat = float(np.std(arr, ddof=0)) < CONTACT_FLAT_STD_UV
        railing_fraction: float | None = None
        if self.transport == "openmuse":
            railed = (arr <= OPENMUSE_RAIL_LOW_UV) | (arr >= OPENMUSE_RAIL_HIGH_UV)
            railing_fraction = float(np.mean(railed))
        mains_ratio: float | None = None
        broadband_std_uv: float = 0.0
        if psd.density is not None:
            total_05_100 = trapz_band(psd.density, TOTAL_MASK_V2)
            if total_05_100 > MIN_POWER_FLOOR:
                p_mains = trapz_band(psd.density, MAINS_MASK_48_52) + trapz_band(
                    psd.density, MAINS_MASK_58_62
                )
                mains_ratio = p_mains / total_05_100
            broadband_std_uv = math.sqrt(
                max(trapz_band(psd.density, BROADBAND_MASK_05_45), 0.0)
            )
        poor = (
            is_flat
            or (
                railing_fraction is not None
                and railing_fraction >= CONTACT_RAIL_FRAC_MAX
            )
            or (mains_ratio is not None and mains_ratio >= CONTACT_MAINS_RATIO_MAX)
            or broadband_std_uv >= CONTACT_BROADBAND_STD_MAX_UV
        )
        if poor:
            status = "unverified_candidate_poor"
        elif any_artifact:
            status = "unverified_candidate_artifact_confounded"
        else:
            status = "unverified_candidate_nominal_signal"
        return ChannelContactCandidate(
            channel=channel,
            status=status,
            is_flat=is_flat,
            railing_fraction=railing_fraction,
            mains_ratio=mains_ratio,
            broadband_std_uv=broadband_std_uv,
        )


def _contiguous_fwhm_sec(
    d: np.ndarray, peak_idx: int, polarity: float, amp: float
) -> float:
    half = BLINK_BILATERAL_AMP_HALF * amp
    left = peak_idx
    while left > 0 and (polarity * float(d[left - 1])) >= half:
        left -= 1
    right = peak_idx
    n = len(d)
    while right + 1 < n and (polarity * float(d[right + 1])) >= half:
        right += 1
    return (right - left + 1) / SAMPLE_RATE_HZ


def _blink_bilateral_ok(af7: np.ndarray, af8: np.ndarray, peak_idx: int) -> bool:
    d7 = float(af7[peak_idx] - np.median(af7))
    d8 = float(af8[peak_idx] - np.median(af8))
    if (
        abs(d7) >= BLINK_BILATERAL_UV
        and abs(d8) >= BLINK_BILATERAL_UV
        and ((d7 >= 0 and d8 >= 0) or (d7 < 0 and d8 < 0))
    ):
        return True
    s7 = float(np.std(af7, ddof=0))
    s8 = float(np.std(af8, ddof=0))
    if s7 == 0.0 or s8 == 0.0:
        return False
    corr = float(np.corrcoef(af7, af8)[0, 1])
    return math.isfinite(corr) and corr >= BLINK_CORR_MIN


def evaluate_drl_ref_state(
    drl_samples: list[AlignedDrlRefSample], *, stage3b_enabled: bool = False
) -> ArtifactCandidateState:
    """Explicit Stage 3A unavailability or Stage 3B placeholder summary."""
    if not stage3b_enabled or any(
        item.status == "undecoded_pending_spec" for item in drl_samples
    ):
        return ArtifactCandidateState(triggered=None, status="unavailable_pending_spec")
    if not drl_samples:
        return ArtifactCandidateState(triggered=None, status="unknown_missing_stream")
    return ArtifactCandidateState(triggered=False, status="not_triggered")
