"""Background off-loop DOE-89 live telemetry analytics runner.

Capability: DOE-89 Phase 4 open derived analytics (`DERIVED-ANALYTICS-CONTRACT.md`).
Consumes `TelemetryProducerObserver` directly inside `AcquisitionService` lifespan
without any Visualization Workspace or browser dependency, running dedicated
bounded per-stream queues (`eeg=1024, imu=512, drl_ref=256, control=64`),
isolated `live_session` and `capture_aligned` scopes sharing exact capture
`origin`, consumable drop recovery, and `call_soon_threadsafe` UI/hub delivery.
Rollback seam: export `MUSEBOARD_ENABLE_EXTENDED_TELEMETRY=0`.
"""

from __future__ import annotations

import asyncio
import time
from collections import deque
from contextlib import suppress
from dataclasses import dataclass
from threading import Condition, Thread
from typing import TYPE_CHECKING

from backend.acquisition.protocol import (
    BAND_KEYS,
    PRIMARY_EEG_CHANNELS,
    ArtifactCandidateState,
    ChannelBandsSnapshot,
    ChannelContactCandidate,
    DerivedAnalyticsSnapshot,
    NativeEvent,
)
from backend.acquisition.telemetry_hooks import (
    ProducerSessionState,
    TelemetryProducerObserver,
)
from backend.analysis.bands_v2 import (
    SCORE_ENGINE_VERSION,
    SPECTRAL_ENGINE_VERSION,
    BaselineMode,
    EvaluatedWindowBands,
    StreamingBandsEngine,
    WindowEegInput,
)
from backend.analysis.detectors_v1 import (
    DETECTORS_ENGINE_VERSION,
    AlignedDrlRefSample,
    AlignedImuSample,
    DetectorsV1Engine,
    ImuWindowInput,
    select_causal_imu_samples,
)

if TYPE_CHECKING:
    from backend.acquisition.service import AcquisitionService

EEG_LIVE_QUEUE_LIMIT = 1024
IMU_LIVE_QUEUE_LIMIT = 512
DRL_LIVE_QUEUE_LIMIT = 256
CONTROL_LIVE_QUEUE_LIMIT = 64
IMU_RECOVERY_MIN_SAMPLES = 52
STALE_THRESHOLD_SEC = 2.0
MAX_CLOSING_RUNS = 4
MAX_ENDED_RUN_IDS = 64
_WORKER_STOP = object()
_WORKER_IDLE = object()


@dataclass(frozen=True)
class _QueuedEeg:
    run_id: str
    obs_sec: float
    capture_id: str | None
    capture_origin: float | None
    session_origin: float
    sequence: int
    channels: tuple[str, ...]
    values: tuple[float, ...]
    continuity_epoch: int
    discontinuity: str


@dataclass(frozen=True)
class _QueuedImu:
    run_id: str
    obs_sec: float
    capture_id: str | None
    capture_origin: float | None
    session_origin: float
    sequence: int
    sample_in_subpkt: int
    values: tuple[float, float, float, float, float, float]
    discontinuity: str


@dataclass(frozen=True)
class _SnapshotParams:
    eeg_obs_sec: float
    eeg_drop_total: int
    diverged: bool
    freshness: str = "fresh"
    stale_for_sec: float | None = None


@dataclass(frozen=True)
class _WorkBatch:
    run_id: str
    eeg_item: _QueuedEeg | None
    imu_items: list[_QueuedImu]
    consumed_eeg_drop: bool
    consumed_imu_drop: bool
    drop_total: int
    any_diverged: bool


@dataclass
class _RunContext:
    """Per-run isolated queues, active/closing capture scopes, and live scope."""

    run_id: str
    session_origin: float
    live_scope: _ScopeState
    capture_scopes: dict[str, _ScopeState]
    closing_captures: deque[str]
    eeg_queue: deque[_QueuedEeg]
    imu_queue: deque[_QueuedImu]
    active_capture_id: str | None = None
    active_capture_origin: float | None = None
    pending_eeg_drop_gap: bool = False
    pending_imu_drop_gap: bool = False
    eeg_drop_count_total: int = 0
    imu_drop_count_total: int = 0
    closing: bool = False
    ended_published: bool = False


@dataclass(frozen=True)
class _ScopeConfig:
    run_id: str
    capture_id: str | None
    scope: str
    origin_sec: float
    transport: str = "openmuse"
    baseline_mode: BaselineMode = "causal_rolling"


class _ScopeState:
    """Isolated DSP + detector + aligned auxiliary buffer for one origin scope."""

    def __init__(self, cfg: _ScopeConfig) -> None:
        self.run_id = cfg.run_id
        self.capture_id = cfg.capture_id
        self.scope = cfg.scope
        self.origin_sec = cfg.origin_sec
        self.elapsed_origin = (
            "capture_start" if cfg.scope == "capture_aligned" else "live_session_start"
        )
        self.bands = StreamingBandsEngine(baseline_mode=cfg.baseline_mode)
        self.detectors = DetectorsV1Engine(transport=cfg.transport)
        self.pending_imu: deque[_QueuedImu] = deque(maxlen=IMU_LIVE_QUEUE_LIMIT)
        self.pending_imu_drop_at: tuple[float, int] | None = None
        self.imu_buffer: deque[AlignedImuSample] = deque(maxlen=IMU_LIVE_QUEUE_LIMIT)
        self.drl_buffer: deque[AlignedDrlRefSample] = deque(maxlen=DRL_LIVE_QUEUE_LIMIT)
        self.imu_ever_seen = False
        self.last_imu_elapsed: float | None = None
        self.imu_gapped = False
        self.imu_valid_since_gap = 0
        self.last_eeg_obs_sec: float | None = None
        self.last_stale_obs_mark: float | None = None
        self.last_win: EvaluatedWindowBands | None = None
        self.last_snapshot: DerivedAnalyticsSnapshot | None = None
        self.last_drop_total = 0
        self.last_any_diverged = False

    def enqueue_pending_imu(self, item: _QueuedImu) -> None:
        self.pending_imu.append(item)

    def advance_imu_through(self, eeg_obs_sec: float, eeg_seq: int) -> None:
        """Advance auxiliary state strictly causally up to `(eeg_obs_sec, eeg_seq)`."""
        key = (eeg_obs_sec, eeg_seq)
        while self.pending_imu:
            head = self.pending_imu[0]
            if (head.obs_sec, head.sequence) > key:
                break
            self.pending_imu.popleft()
            self._apply_imu_sample(head)
        if self.pending_imu_drop_at is not None and self.pending_imu_drop_at <= key:
            self.mark_imu_drop()
            self.pending_imu_drop_at = None

    def _apply_imu_sample(self, item: _QueuedImu) -> None:
        elapsed = max(0.0, item.obs_sec - self.origin_sec)
        self.imu_ever_seen = True
        self.last_imu_elapsed = elapsed
        if item.discontinuity != "none":
            self.imu_gapped = True
            self.imu_valid_since_gap = 0
        elif self.imu_gapped:
            self.imu_valid_since_gap += 1
            if self.imu_valid_since_gap >= IMU_RECOVERY_MIN_SAMPLES:
                self.imu_gapped = False
        vals = item.values
        self.imu_buffer.append(
            AlignedImuSample(
                elapsed_sec=elapsed,
                sequence=item.sequence,
                sample_in_subpkt=item.sample_in_subpkt,
                acc_x=vals[0],
                acc_y=vals[1],
                acc_z=vals[2],
                gyro_x=vals[3],
                gyro_y=vals[4],
                gyro_z=vals[5],
                discontinuity=item.discontinuity,
            )
        )

    def mark_imu_drop(self) -> None:
        self.imu_gapped = True
        self.imu_valid_since_gap = 0
        self.imu_buffer.clear()

    def build_snapshot(
        self, win: EvaluatedWindowBands, params: _SnapshotParams
    ) -> DerivedAnalyticsSnapshot:
        self.last_eeg_obs_sec = params.eeg_obs_sec
        self.last_stale_obs_mark = None
        self.last_win = win
        self.last_drop_total = params.eeg_drop_total
        self.last_any_diverged = params.diverged
        aligned_imu = select_causal_imu_samples(
            list(self.imu_buffer),
            win.window_start_elapsed_sec,
            win.window_end_elapsed_sec,
            win.window_end_sequence,
        )
        det = self.detectors.evaluate_window(
            win,
            imu=ImuWindowInput(
                samples=aligned_imu,
                ever_seen=self.imu_ever_seen,
                last_elapsed_sec=self.last_imu_elapsed,
                gapped_in_window=self.imu_gapped,
            ),
            stale_stream=(params.freshness == "stale"),
        )
        parity = (
            "diverged_live_consumer_drops_occurred"
            if params.diverged
            else "comparable_zero_consumer_drops"
        )
        artifacts: dict[str, ArtifactCandidateState] = det.artifacts
        snap = DerivedAnalyticsSnapshot(
            algorithm_versions={
                "spectral": SPECTRAL_ENGINE_VERSION,
                "score": SCORE_ENGINE_VERSION,
                "detectors": DETECTORS_ENGINE_VERSION,
            },
            run_id=self.run_id,
            capture_id=self.capture_id,
            scope=self.scope,  # type: ignore[arg-type]
            live_offline_parity_status=parity,  # type: ignore[arg-type]
            window_index=win.window_index,
            window_start_elapsed_sec=win.window_start_elapsed_sec,
            window_end_elapsed_sec=win.window_end_elapsed_sec,
            window_center_elapsed_sec=win.window_center_elapsed_sec,
            elapsed_origin=self.elapsed_origin,  # type: ignore[arg-type]
            window_start_sequence=win.window_start_sequence,
            window_end_sequence=win.window_end_sequence,
            window_sample_count=win.window_sample_count,
            freshness=params.freshness,  # type: ignore[arg-type]
            last_eeg_observed_monotonic_sec=params.eeg_obs_sec,
            stale_for_sec=params.stale_for_sec,
            baseline_mode=self.bands.baseline_mode,
            baseline_origin=self.elapsed_origin,  # type: ignore[arg-type]
            baseline_windows_collected=win.baseline_windows_collected,
            spectral_status=win.spectral_status,
            channels=win.channels,
            mean_spectrum=win.mean_spectrum,
            artifacts=artifacts,  # type: ignore[arg-type]
            contact=det.contact,
            discontinuity_summary=win.discontinuity_summary,
            analytics_drop_in_window=win.analytics_drop_in_window,
            analytics_drop_count_total=params.eeg_drop_total,
            validation_gates={
                "timing_units": "n13_unvalidated",
                "contact": "n14_unvalidated",
                "keepalive": "n17_open",
            },
        )
        self.last_snapshot = snap
        return snap

    def build_stale_snapshot(self, age_sec: float) -> DerivedAnalyticsSnapshot | None:
        if self.last_win is None or self.last_eeg_obs_sec is None:
            return None
        win = self.last_win
        det = self.detectors.evaluate_window(
            win,
            imu=ImuWindowInput(
                samples=[],
                ever_seen=self.imu_ever_seen,
                last_elapsed_sec=self.last_imu_elapsed,
                gapped_in_window=self.imu_gapped,
            ),
            stale_stream=True,
        )
        gapped_ch = {
            ch: ChannelBandsSnapshot(
                channel=ch,
                status="gapped",
                session_score={b: None for b in BAND_KEYS},
                score_status={b: "unavailable" for b in BAND_KEYS},
            )
            for ch in win.channels
        }
        gapped_mean = ChannelBandsSnapshot(
            channel="mean",
            status="gapped",
            session_score={b: None for b in BAND_KEYS},
            score_status={b: "unavailable" for b in BAND_KEYS},
        )
        parity = (
            "diverged_live_consumer_drops_occurred"
            if self.last_any_diverged
            else "comparable_zero_consumer_drops"
        )
        return DerivedAnalyticsSnapshot(
            algorithm_versions={
                "spectral": SPECTRAL_ENGINE_VERSION,
                "score": SCORE_ENGINE_VERSION,
                "detectors": DETECTORS_ENGINE_VERSION,
            },
            run_id=self.run_id,
            capture_id=self.capture_id,
            scope=self.scope,  # type: ignore[arg-type]
            live_offline_parity_status=parity,  # type: ignore[arg-type]
            window_index=win.window_index,
            window_start_elapsed_sec=win.window_start_elapsed_sec,
            window_end_elapsed_sec=win.window_end_elapsed_sec,
            window_center_elapsed_sec=win.window_center_elapsed_sec,
            elapsed_origin=self.elapsed_origin,  # type: ignore[arg-type]
            window_start_sequence=win.window_start_sequence,
            window_end_sequence=win.window_end_sequence,
            window_sample_count=win.window_sample_count,
            freshness="stale",
            last_eeg_observed_monotonic_sec=self.last_eeg_obs_sec,
            stale_for_sec=age_sec,
            baseline_mode=self.bands.baseline_mode,
            baseline_origin=self.elapsed_origin,  # type: ignore[arg-type]
            baseline_windows_collected=win.baseline_windows_collected,
            spectral_status="stale",
            channels=gapped_ch,
            mean_spectrum=gapped_mean,
            artifacts=det.artifacts,  # type: ignore[arg-type]
            contact=det.contact,
            discontinuity_summary=win.discontinuity_summary,
            analytics_drop_in_window=False,
            analytics_drop_count_total=self.last_drop_total,
            validation_gates={
                "timing_units": "n13_unvalidated",
                "contact": "n14_unvalidated",
                "keepalive": "n17_open",
            },
        )

    def build_ended_snapshot(self) -> DerivedAnalyticsSnapshot:
        if self.last_snapshot is not None:
            return self.last_snapshot.model_copy(
                update={"freshness": "ended", "stale_for_sec": None}
            )
        empty_mean = ChannelBandsSnapshot(
            channel="mean",
            status="gapped",
            session_score={b: None for b in BAND_KEYS},
            score_status={b: "unavailable" for b in BAND_KEYS},
        )
        return DerivedAnalyticsSnapshot(
            algorithm_versions={
                "spectral": SPECTRAL_ENGINE_VERSION,
                "score": SCORE_ENGINE_VERSION,
                "detectors": DETECTORS_ENGINE_VERSION,
            },
            run_id=self.run_id,
            capture_id=self.capture_id,
            scope=self.scope,  # type: ignore[arg-type]
            live_offline_parity_status="comparable_zero_consumer_drops",
            window_index=0,
            window_start_elapsed_sec=0.0,
            window_end_elapsed_sec=0.0,
            window_center_elapsed_sec=0.0,
            elapsed_origin=self.elapsed_origin,  # type: ignore[arg-type]
            window_start_sequence=0,
            window_end_sequence=0,
            window_sample_count=0,
            freshness="ended",
            last_eeg_observed_monotonic_sec=self.last_eeg_obs_sec,
            stale_for_sec=None,
            baseline_mode=self.bands.baseline_mode,
            baseline_origin=self.elapsed_origin,  # type: ignore[arg-type]
            baseline_windows_collected=0,
            spectral_status="gapped",
            channels={},
            mean_spectrum=empty_mean,
            artifacts={
                "blink": ArtifactCandidateState(
                    triggered=None, status="unknown_insufficient_channels"
                ),
                "jaw_clench": ArtifactCandidateState(
                    triggered=None, status="unknown_insufficient_channels"
                ),
                "head_motion": ArtifactCandidateState(
                    triggered=None, status="unknown_missing_stream"
                ),
            },
            contact={
                ch: ChannelContactCandidate(channel=ch, status="unknown_no_data")
                for ch in PRIMARY_EEG_CHANNELS
            },
            discontinuity_summary={},
            analytics_drop_in_window=False,
            analytics_drop_count_total=self.last_drop_total,
            validation_gates={
                "timing_units": "n13_unvalidated",
                "contact": "n14_unvalidated",
                "keepalive": "n17_open",
            },
        )


class LiveTelemetryAnalytics(TelemetryProducerObserver):
    """Dedicated background analytics thread driven by producer events."""

    def __init__(
        self,
        service: AcquisitionService,
        *,
        baseline_mode: BaselineMode = "causal_rolling",
    ) -> None:
        self._service = service
        self._baseline_mode: BaselineMode = baseline_mode
        self._cond = Condition()
        self._drl_queue: deque[object] = deque(maxlen=DRL_LIVE_QUEUE_LIMIT)
        self._control_queue: deque[object] = deque(maxlen=CONTROL_LIVE_QUEUE_LIMIT)
        self._runs: dict[str, _RunContext] = {}
        self._active_run_id: str | None = None
        self._transport: str = "openmuse"
        self._loop: asyncio.AbstractEventLoop | None = None
        self._stopping = False
        self._ended_runs: deque[str] = deque(maxlen=MAX_ENDED_RUN_IDS)
        self.worker_error_count = 0
        self.evicted_closing_runs_count = 0
        self.shutdown_incomplete_count = 0
        self._thread = Thread(
            target=self._worker_loop, name="museboard-analytics", daemon=True
        )
        self._thread.start()

    def _active_ctx(self) -> _RunContext | None:
        if self._active_run_id is None:
            return None
        return self._runs.get(self._active_run_id)

    @property
    def eeg_drop_count_total(self) -> int:
        ctx = self._active_ctx()
        return ctx.eeg_drop_count_total if ctx is not None else 0

    @eeg_drop_count_total.setter
    def eeg_drop_count_total(self, value: int) -> None:
        ctx = self._active_ctx()
        if ctx is not None:
            ctx.eeg_drop_count_total = value

    @property
    def imu_drop_count_total(self) -> int:
        ctx = self._active_ctx()
        return ctx.imu_drop_count_total if ctx is not None else 0

    @imu_drop_count_total.setter
    def imu_drop_count_total(self, value: int) -> None:
        ctx = self._active_ctx()
        if ctx is not None:
            ctx.imu_drop_count_total = value

    @property
    def pending_eeg_drop_gap(self) -> bool:
        ctx = self._active_ctx()
        return ctx.pending_eeg_drop_gap if ctx is not None else False

    @pending_eeg_drop_gap.setter
    def pending_eeg_drop_gap(self, value: bool) -> None:
        ctx = self._active_ctx()
        if ctx is not None:
            ctx.pending_eeg_drop_gap = value

    @property
    def pending_imu_drop_gap(self) -> bool:
        ctx = self._active_ctx()
        return ctx.pending_imu_drop_gap if ctx is not None else False

    @pending_imu_drop_gap.setter
    def pending_imu_drop_gap(self, value: bool) -> None:
        ctx = self._active_ctx()
        if ctx is not None:
            ctx.pending_imu_drop_gap = value

    def _capture_loop(self) -> None:
        if self._loop is None:
            with suppress(RuntimeError):
                self._loop = asyncio.get_running_loop()

    def _ensure_run_ctx(self, run_id: str, origin_sec: float) -> _RunContext:
        existing = self._runs.get(run_id)
        if existing is not None:
            self._active_run_id = run_id
            return existing
        if (
            self._active_run_id is not None
            and self._active_run_id != run_id
            and self._active_run_id in self._runs
        ):
            prev = self._runs[self._active_run_id]
            prev.closing = True
            for cid in prev.capture_scopes:
                if cid not in prev.closing_captures:
                    prev.closing_captures.append(cid)
        ctx = _RunContext(
            run_id=run_id,
            session_origin=origin_sec,
            live_scope=_ScopeState(
                _ScopeConfig(
                    run_id=run_id,
                    capture_id=None,
                    scope="live_session",
                    origin_sec=origin_sec,
                    transport=self._transport,
                    baseline_mode=self._baseline_mode,
                )
            ),
            capture_scopes={},
            closing_captures=deque(),
            eeg_queue=deque(),
            imu_queue=deque(),
        )
        self._runs[run_id] = ctx
        self._active_run_id = run_id
        self._enforce_closing_run_bound()
        return ctx

    def _enforce_closing_run_bound(self) -> None:
        closing_ids = [
            rid
            for rid, item in self._runs.items()
            if item.closing and rid != self._active_run_id
        ]
        while len(closing_ids) > MAX_CLOSING_RUNS:
            evict_id = closing_ids.pop(0)
            self._runs.pop(evict_id, None)
            self.evicted_closing_runs_count += 1

    def on_session_state(self, state: ProducerSessionState) -> None:
        """Track session start/end cleanly without dropping prior closing runs."""
        self._capture_loop()
        with self._cond:
            self._transport = state.transport
            if state.session_ended and state.run_id not in self._ended_runs:
                self._ended_runs.append(state.run_id)
                ctx = self._runs.get(state.run_id)
                if ctx is not None:
                    ctx.closing = True
                    ctx.active_capture_id = None
                    ctx.active_capture_origin = None
                    for cid in ctx.capture_scopes:
                        if cid not in ctx.closing_captures:
                            ctx.closing_captures.append(cid)
                self._cond.notify_all()

    def on_derived_snapshot(
        self, run_id: str, snapshot: DerivedAnalyticsSnapshot
    ) -> None:
        """No-op: live runner produces derived snapshots rather than consuming them."""
        _ = (run_id, snapshot)

    def on_capture_started(
        self, run_id: str, capture_id: str, origin_sec: float
    ) -> None:
        """Bind capture_aligned scope atomically using CaptureManager's exact origin."""
        self._capture_loop()
        with self._cond:
            if run_id in self._ended_runs:
                return
            ctx = self._ensure_run_ctx(run_id, origin_sec)
            ctx.active_capture_id = capture_id
            ctx.active_capture_origin = origin_sec
            ctx.capture_scopes[capture_id] = _ScopeState(
                _ScopeConfig(
                    run_id=run_id,
                    capture_id=capture_id,
                    scope="capture_aligned",
                    origin_sec=origin_sec,
                    transport=self._transport,
                    baseline_mode=self._baseline_mode,
                )
            )
            self._cond.notify_all()

    def on_capture_stopped(self, run_id: str, capture_id: str) -> None:
        """Queue bounded drain & terminal publish instead of discarding pending work."""
        with self._cond:
            ctx = self._runs.get(run_id)
            if ctx is None:
                return
            if ctx.active_capture_id == capture_id:
                ctx.active_capture_id = None
                ctx.active_capture_origin = None
            if (
                capture_id in ctx.capture_scopes
                and capture_id not in ctx.closing_captures
            ):
                ctx.closing_captures.append(capture_id)
            self._cond.notify_all()

    def on_telemetry_event(
        self, run_id: str, observed_monotonic_sec: float, event: NativeEvent
    ) -> None:
        """Enqueue incoming essential telemetry without blocking the event loop."""
        self._capture_loop()
        with self._cond:
            if run_id in self._ended_runs:
                return
            ctx = self._ensure_run_ctx(run_id, observed_monotonic_sec)
            if event.type == "eeg":
                self._enqueue_eeg(run_id, observed_monotonic_sec, event, ctx=ctx)
            elif event.type == "imu":
                self._enqueue_imu(run_id, observed_monotonic_sec, event, ctx=ctx)
            elif event.type == "drl_ref":
                self._drl_queue.append(event)
            elif event.type == "control":
                self._control_queue.append(event)
            self._cond.notify_all()

    def _reset_for_run(self, run_id: str, origin_sec: float) -> None:
        """Reset/create `run_id` context cleanly (preserves other closing runs)."""
        self._runs.pop(run_id, None)
        self._ensure_run_ctx(run_id, origin_sec)

    def _enqueue_eeg(
        self,
        run_id: str,
        obs_sec: float,
        event: NativeEvent,
        *,
        ctx: _RunContext | None = None,
    ) -> None:
        if event.type != "eeg":
            return
        target = ctx or self._ensure_run_ctx(run_id, obs_sec)
        if len(target.eeg_queue) >= EEG_LIVE_QUEUE_LIMIT:
            target.eeg_queue.popleft()
            target.eeg_drop_count_total += 1
            target.pending_eeg_drop_gap = True
        meta = event.packet_meta
        target.eeg_queue.append(
            _QueuedEeg(
                run_id=run_id,
                obs_sec=obs_sec,
                capture_id=target.active_capture_id,
                capture_origin=target.active_capture_origin,
                session_origin=target.session_origin,
                sequence=event.sequence,
                channels=tuple(event.channels),
                values=tuple(float(v) for v in event.values),
                continuity_epoch=meta.continuity_epoch if meta else 0,
                discontinuity=(meta.physical_discontinuity_before if meta else "none"),
            )
        )

    def _enqueue_imu(
        self,
        run_id: str,
        obs_sec: float,
        event: NativeEvent,
        *,
        ctx: _RunContext | None = None,
    ) -> None:
        if event.type != "imu":
            return
        target = ctx or self._ensure_run_ctx(run_id, obs_sec)
        if len(target.imu_queue) >= IMU_LIVE_QUEUE_LIMIT:
            target.imu_queue.popleft()
            target.imu_drop_count_total += 1
            target.pending_imu_drop_gap = True
        meta = event.packet_meta
        vals = event.values
        target.imu_queue.append(
            _QueuedImu(
                run_id=run_id,
                obs_sec=obs_sec,
                capture_id=target.active_capture_id,
                capture_origin=target.active_capture_origin,
                session_origin=target.session_origin,
                sequence=event.sequence,
                sample_in_subpkt=meta.sample_in_subpkt if meta else 0,
                values=(
                    float(vals[0]),
                    float(vals[1]),
                    float(vals[2]),
                    float(vals[3]),
                    float(vals[4]),
                    float(vals[5]),
                ),
                discontinuity=(meta.physical_discontinuity_before if meta else "none"),
            )
        )

    def _has_pending_work(self) -> bool:
        return any(
            ctx.eeg_queue
            or ctx.imu_queue
            or ctx.pending_eeg_drop_gap
            or ctx.pending_imu_drop_gap
            or ctx.closing_captures
            or (ctx.closing and not ctx.ended_published)
            for ctx in self._runs.values()
        )

    def drain_idle(self, timeout: float = 2.0) -> bool:
        """Wait until all queued samples and closing scopes finish."""
        deadline = time.monotonic() + timeout
        with self._cond:
            while self._has_pending_work():
                rem = deadline - time.monotonic()
                if rem <= 0:
                    return False
                self._cond.wait(timeout=min(0.02, rem))
        return True

    def close(self, timeout: float = 2.0) -> None:
        """Stop background DSP thread cleanly, tracking any undrained work."""
        with self._cond:
            self._stopping = True
            self._cond.notify_all()
        self._thread.join(timeout=timeout)
        with self._cond:
            self.shutdown_incomplete_count = sum(
                len(ctx.eeg_queue)
                + len(ctx.imu_queue)
                + len(ctx.closing_captures)
                + (1 if ctx.closing and not ctx.ended_published else 0)
                for ctx in self._runs.values()
            )

    def _worker_loop(self) -> None:
        while True:
            try:
                batch = self._next_batch()
                if batch is _WORKER_STOP:
                    return
                if isinstance(batch, _WorkBatch):
                    self._process_batch(batch)
                self._finalize_closing_scopes()
                self._check_stale_scopes()
            except Exception:
                self.worker_error_count += 1

    def _pick_ready_run(self) -> _RunContext | None:
        closing_candidate: _RunContext | None = None
        active_candidate: _RunContext | None = None
        for ctx in self._runs.values():
            has_batch = bool(
                ctx.eeg_queue
                or ctx.imu_queue
                or ctx.pending_eeg_drop_gap
                or ctx.pending_imu_drop_gap
            )
            if not has_batch:
                continue
            if ctx.closing:
                closing_candidate = ctx
                break
            if active_candidate is None:
                active_candidate = ctx
        return closing_candidate or active_candidate

    def _next_batch(self) -> _WorkBatch | object:
        with self._cond:
            while not self._stopping and not self._has_pending_work():
                if not self._cond.wait(timeout=0.04):
                    return _WORKER_IDLE
            if self._stopping and not self._has_pending_work():
                return _WORKER_STOP
            ctx = self._pick_ready_run()
            if ctx is None:
                return _WORKER_IDLE
            imu_items = list(ctx.imu_queue)
            ctx.imu_queue.clear()
            eeg_item = ctx.eeg_queue.popleft() if ctx.eeg_queue else None
            c_eeg_drop = ctx.pending_eeg_drop_gap
            c_imu_drop = ctx.pending_imu_drop_gap
            ctx.pending_eeg_drop_gap = False
            ctx.pending_imu_drop_gap = False
            any_div = (ctx.eeg_drop_count_total + ctx.imu_drop_count_total) > 0
            out = _WorkBatch(
                run_id=ctx.run_id,
                eeg_item=eeg_item,
                imu_items=imu_items,
                consumed_eeg_drop=c_eeg_drop,
                consumed_imu_drop=c_imu_drop,
                drop_total=ctx.eeg_drop_count_total,
                any_diverged=any_div,
            )
            self._cond.notify_all()
            return out

    def _process_batch(self, batch: _WorkBatch) -> None:
        with self._cond:
            ctx = self._runs.get(batch.run_id)
            if ctx is None:
                return
            targets: list[_ScopeState] = [ctx.live_scope]
            targets.extend(ctx.capture_scopes.values())
        for scope in targets:
            self._apply_batch_to_scope(scope, batch)

    def _apply_batch_to_scope(self, scope: _ScopeState, batch: _WorkBatch) -> None:
        is_cap = scope.scope == "capture_aligned"
        for imu in batch.imu_items:
            if imu.run_id == scope.run_id and (
                not is_cap or imu.capture_id == scope.capture_id
            ):
                scope.enqueue_pending_imu(imu)
        if batch.consumed_imu_drop:
            scope.pending_imu_drop_at = (
                (batch.eeg_item.obs_sec, batch.eeg_item.sequence)
                if batch.eeg_item is not None
                else None
            )
            if scope.pending_imu_drop_at is None:
                scope.mark_imu_drop()
        if batch.consumed_eeg_drop:
            obs = batch.eeg_item.obs_sec if batch.eeg_item else 0.0
            seq = batch.eeg_item.sequence if batch.eeg_item else 0
            self._emit_gap(scope, obs, seq, batch.drop_total, batch.any_diverged)
        eeg_item = batch.eeg_item
        if (
            eeg_item is not None
            and eeg_item.run_id == scope.run_id
            and (not is_cap or eeg_item.capture_id == scope.capture_id)
        ):
            self._step_eeg(scope, eeg_item, batch.drop_total, batch.any_diverged)

    def _finalize_closing_scopes(self) -> None:
        ended_snaps: list[tuple[str, DerivedAnalyticsSnapshot]] = []
        with self._cond:
            finished_run_ids: list[str] = []
            for rid, ctx in self._runs.items():
                pending_caps = {
                    item.capture_id for item in ctx.eeg_queue if item.capture_id
                }
                for _ in range(len(ctx.closing_captures)):
                    cid = ctx.closing_captures.popleft()
                    if cid in pending_caps:
                        ctx.closing_captures.append(cid)
                        continue
                    cap_scope = ctx.capture_scopes.pop(cid, None)
                    if cap_scope is not None:
                        ended_snaps.append((rid, cap_scope.build_ended_snapshot()))
                if (
                    ctx.closing
                    and not ctx.ended_published
                    and not ctx.eeg_queue
                    and not ctx.imu_queue
                    and not ctx.closing_captures
                ):
                    ctx.ended_published = True
                    ended_snaps.append((rid, ctx.live_scope.build_ended_snapshot()))
                    finished_run_ids.append(rid)
            for rid in finished_run_ids:
                self._runs.pop(rid, None)
                if self._active_run_id == rid:
                    self._active_run_id = None
            if finished_run_ids or ended_snaps:
                self._cond.notify_all()
        for rid, snap in ended_snaps:
            self._post_snapshot(rid, snap)

    def _check_stale_scopes(self) -> None:
        now = time.monotonic()
        stale_snaps: list[tuple[str, DerivedAnalyticsSnapshot]] = []
        with self._cond:
            scopes: list[_ScopeState] = []
            for rid, ctx in self._runs.items():
                if not ctx.closing and rid not in self._ended_runs:
                    scopes.append(ctx.live_scope)
                    if (
                        ctx.active_capture_id is not None
                        and ctx.active_capture_id in ctx.capture_scopes
                    ):
                        scopes.append(ctx.capture_scopes[ctx.active_capture_id])
        for scope in scopes:
            last_obs = scope.last_eeg_obs_sec
            if last_obs is None or scope.last_win is None:
                continue
            age = now - last_obs
            if age > STALE_THRESHOLD_SEC and scope.last_stale_obs_mark != last_obs:
                scope.last_stale_obs_mark = last_obs
                snap = scope.build_stale_snapshot(age)
                if snap is not None:
                    stale_snaps.append((scope.run_id, snap))
        for rid, snap in stale_snaps:
            self._post_snapshot(rid, snap)

    def _emit_gap(
        self,
        scope: _ScopeState,
        obs_sec: float,
        sequence: int,
        drop_total: int,
        any_diverged: bool,
    ) -> None:
        elapsed = max(0.0, obs_sec - scope.origin_sec)
        win = scope.bands.push_gap(
            elapsed_sec=elapsed,
            sequence=sequence,
            reason="live_consumer_drop",
            analytics_drop=True,
        )
        snap = scope.build_snapshot(
            win,
            _SnapshotParams(obs_sec, drop_total, any_diverged),
        )
        self._post_snapshot(scope.run_id, snap)

    def _step_eeg(
        self,
        scope: _ScopeState,
        item: _QueuedEeg,
        drop_total: int,
        any_diverged: bool,
    ) -> None:
        scope.advance_imu_through(item.obs_sec, item.sequence)
        elapsed = max(0.0, item.obs_sec - scope.origin_sec)
        win = scope.bands.push_sample(
            WindowEegInput(
                elapsed_sec=elapsed,
                sequence=item.sequence,
                observed_monotonic_sec=item.obs_sec,
                channels=item.channels,
                values=item.values,
                continuity_epoch=item.continuity_epoch,
                discontinuity=item.discontinuity,
            )
        )
        if win is not None:
            snap = scope.build_snapshot(
                win,
                _SnapshotParams(item.obs_sec, drop_total, any_diverged),
            )
            self._post_snapshot(scope.run_id, snap)

    def _post_snapshot(self, run_id: str, snapshot: DerivedAnalyticsSnapshot) -> None:
        loop = self._loop
        if loop is not None and not loop.is_closed():
            with suppress(RuntimeError):
                loop.call_soon_threadsafe(
                    self._service.publish_derived_snapshot, run_id, snapshot
                )
