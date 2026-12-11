"""Lifecycle state machine, capture attribution, freshness, and raw gates for DOE-90."""

from __future__ import annotations

from collections import deque
from dataclasses import replace

from backend.acquisition.protocol import (
    ConnectionEvent,
    DerivedAnalyticsSnapshot,
    ErrorEvent,
    StreamAvailabilityState,
)
from backend.acquisition.telemetry_hooks import (
    EXTENDED_STREAMS,
    STREAM_STALE_THRESHOLDS_SEC,
    ProducerSessionState,
    evaluate_stream_freshness,
)
from backend.telemetry_admin.contracts import (
    MAX_CONTROL_PRESET_BYTES,
    MAX_DERIVED_SCOPES,
    MAX_ENDED_RUN_IDS,
    MAX_ID_STR_BYTES,
    CaptureFinalizationState,
    CaptureMembershipStatus,
    HubBatteryLatest,
    HubConnectionSummary,
    HubControlAllowlist,
    HubControlLatest,
    HubDerivedSnapshot,
    HubRingTopic,
    HubSafeErrorSummary,
    HubSessionView,
    HubStreamFreshness,
    LifecycleState,
    RawRevocationReason,
    TransportLinkState,
    check_finite_float,
    check_utf8_bound,
    classify_safe_error,
    map_control_allowlist,
    map_derived_snapshot,
)
from backend.telemetry_admin.ring import FixedSlotRing

EEG_STALE_THRESHOLD_SEC = 2.0
RAW_ARMED_STATE = "armed_recording"


class LifecycleStateMachine:
    """Single-active-run lifecycle, freshness, derived slots, raw-gate tracker."""

    def __init__(self, *, allow_raw_debug: bool) -> None:
        self.allow_raw_debug = allow_raw_debug
        self.hub_generation = 0
        self.raw_epoch = 0
        self.last_raw_revocation_reason: RawRevocationReason | None = None
        self.run_raw_revoked_terminal = False

        self.active_run_id: str | None = None
        self.capture_id: str | None = None
        self.transport: str | None = None
        self.device_id: str | None = None
        self.preset: str | None = None
        self.connected = False
        self.session_ended = False
        self.lifecycle_state: LifecycleState = "idle"
        self.transport_link_state: TransportLinkState = "unknown"
        self.capture_finalization_state: CaptureFinalizationState = "not_capturing"
        self.raw_debug_enabled = False
        self.raw_debug_generation = 0
        self.raw_debug_state = "off"
        self.handshake_snapshot: HubControlAllowlist | None = None
        self.last_connection_event: HubConnectionSummary | None = None

        self.prior_terminal_state: HubSessionView | None = None
        self.ended_run_ids: deque[str] = deque(maxlen=MAX_ENDED_RUN_IDS)

        self.latest_battery: HubBatteryLatest | None = None
        self.latest_control: HubControlLatest | None = None
        self.latest_error_summary: HubSafeErrorSummary | None = None

        self.state_version = 0
        self.battery_version = 0
        self.control_version = 0
        self.derived_slots: dict[tuple[str, str, str | None], HubDerivedSnapshot] = {}
        self.derived_versions: dict[str, int] = {}

        self.stream_states: dict[str, StreamAvailabilityState] = {
            name: "expected_not_yet_observed" for name in EXTENDED_STREAMS
        }
        self.stream_last_observed: dict[str, float | None] = {
            name: None for name in EXTENDED_STREAMS
        }

    def is_stale_run(self, run_id: str) -> bool:
        """Reject events/snapshots for ended runs or non-active run IDs."""
        return (
            run_id in self.ended_run_ids
            or self.active_run_id is None
            or run_id != self.active_run_id
        )

    def raw_gates_hold_now(self) -> bool:
        """Check §5.3 live raw gates (excluding subscriber handle & hub close)."""
        return (
            self.allow_raw_debug
            and not self.run_raw_revoked_terminal
            and self.lifecycle_state == "active"
            and self.raw_debug_enabled
            and self.raw_debug_state == RAW_ARMED_STATE
            and self.capture_id is not None
            and len(self.capture_id) > 0
            and self.raw_debug_generation >= 1
        )

    def raw_event_matches_active_gates(
        self, capture_id: str, debug_generation: int
    ) -> bool:
        """Verify RawDebugEvent metadata matches active armed capture & generation."""
        return (
            self.raw_gates_hold_now()
            and capture_id == self.capture_id
            and debug_generation == self.raw_debug_generation
        )

    def revoke_raw(
        self,
        raw_ring: FixedSlotRing,
        reason: RawRevocationReason,
        *,
        terminal: bool = False,
    ) -> None:
        """Purge raw ring immediately, bump raw_epoch, and optionally latch run."""
        raw_ring.purge()
        self.raw_epoch += 1
        self.last_raw_revocation_reason = reason
        if terminal:
            self.run_raw_revoked_terminal = True
            self.raw_debug_enabled = False
            self.raw_debug_state = "off"

    def _begin_new_run(
        self,
        state: ProducerSessionState,
        rings: dict[HubRingTopic, FixedSlotRing],
        raw_ring: FixedSlotRing,
    ) -> None:
        if (
            self.active_run_id is not None
            and self.active_run_id not in self.ended_run_ids
        ):
            self.ended_run_ids.append(self.active_run_id)
        self.hub_generation += 1
        for ring in rings.values():
            ring.purge()
        if self.active_run_id is not None:
            self.raw_epoch += 1
            self.last_raw_revocation_reason = "session_ended"
        raw_ring.purge()
        self.run_raw_revoked_terminal = False
        self.active_run_id = check_utf8_bound(state.run_id, MAX_ID_STR_BYTES)
        self.capture_id = (
            check_utf8_bound(state.capture_id, MAX_ID_STR_BYTES)
            if state.capture_id is not None
            else None
        )
        self.transport = state.transport
        self.device_id = check_utf8_bound(state.device_id, MAX_ID_STR_BYTES)
        self.preset = (
            check_utf8_bound(state.preset, MAX_CONTROL_PRESET_BYTES)
            if state.preset is not None
            else None
        )
        self.connected = bool(state.connected)
        self.session_ended = bool(state.session_ended)
        self.lifecycle_state = "ended" if state.session_ended else "active"
        self.transport_link_state = "connected" if state.connected else "unknown"
        self.capture_finalization_state = (
            "capturing" if self.capture_id is not None else "not_capturing"
        )
        self.raw_debug_enabled = bool(state.raw_debug_enabled)
        self.raw_debug_generation = int(state.raw_debug_generation)
        self.raw_debug_state = state.raw_debug_state
        self.handshake_snapshot = (
            map_control_allowlist(state.handshake_snapshot)
            if state.handshake_snapshot is not None
            else None
        )
        self.last_connection_event = None
        self.latest_battery = None
        self.latest_control = None
        self.latest_error_summary = None
        self.derived_slots.clear()
        self.derived_versions.clear()
        self.stream_states = {
            k: state.stream_states.get(k, "expected_not_yet_observed")
            for k in EXTENDED_STREAMS
        }
        self.stream_last_observed = {
            k: state.stream_last_observed_monotonic_sec.get(k) for k in EXTENDED_STREAMS
        }
        self.state_version += 1

    def _merge_stream_tables(self, state: ProducerSessionState) -> None:
        for stream in EXTENDED_STREAMS:
            incoming_state = state.stream_states.get(
                stream, "expected_not_yet_observed"
            )
            incoming_ts = state.stream_last_observed_monotonic_sec.get(stream)
            cur_ts = self.stream_last_observed.get(stream)
            if cur_ts is not None:
                if incoming_ts is not None and incoming_ts > cur_ts:
                    self.stream_last_observed[stream] = check_finite_float(incoming_ts)
                    self.stream_states[stream] = incoming_state
                continue
            self.stream_states[stream] = incoming_state
            if incoming_ts is not None:
                self.stream_last_observed[stream] = check_finite_float(incoming_ts)

    def _detect_raw_boundary(
        self,
        prev_capture: str | None,
        prev_armed: bool,
        prev_gen: int,
        state: ProducerSessionState,
    ) -> RawRevocationReason | None:
        new_armed = bool(
            state.raw_debug_enabled and state.raw_debug_state == RAW_ARMED_STATE
        )
        if state.session_ended and not self.run_raw_revoked_terminal:
            return "session_ended"
        if prev_capture is not None and state.capture_id is None:
            return "capture_stopped"
        if state.capture_id != prev_capture:
            return "capture_changed"
        if prev_armed and not new_armed:
            return "disarmed"
        if prev_armed and new_armed and int(state.raw_debug_generation) != prev_gen:
            return "debug_generation_changed"
        return None

    @staticmethod
    def _validate_state(state: ProducerSessionState) -> None:
        # Validate fixed dimensions before mutating any lifecycle or privacy state.
        check_utf8_bound(state.run_id, MAX_ID_STR_BYTES)
        check_utf8_bound(state.device_id, MAX_ID_STR_BYTES)
        if state.capture_id is not None:
            check_utf8_bound(state.capture_id, MAX_ID_STR_BYTES)
        if state.preset is not None:
            check_utf8_bound(state.preset, MAX_CONTROL_PRESET_BYTES)
        if state.handshake_snapshot is not None:
            map_control_allowlist(state.handshake_snapshot)
        for stream in EXTENDED_STREAMS:
            stamp = state.stream_last_observed_monotonic_sec.get(stream)
            if stamp is not None:
                check_finite_float(stamp)

    def apply_session_state(  # noqa: C901 -- Linear state reconciliation per contract.
        self,
        state: ProducerSessionState,
        rings: dict[HubRingTopic, FixedSlotRing],
        raw_ring: FixedSlotRing,
    ) -> bool:
        """Apply authoritative session state update; returns False if stale run."""
        if state.run_id in self.ended_run_ids:
            return False
        self._validate_state(state)
        if self.active_run_id is None or state.run_id != self.active_run_id:
            self._begin_new_run(state, rings, raw_ring)
            if state.session_ended:
                self.revoke_raw(raw_ring, "session_ended", terminal=True)
                self.ended_run_ids.append(state.run_id)
                self.prior_terminal_state = self.session_view()
            return True

        prev_capture = self.capture_id
        prev_armed = bool(
            self.raw_debug_enabled and self.raw_debug_state == RAW_ARMED_STATE
        )
        prev_gen = self.raw_debug_generation

        self.capture_id = (
            check_utf8_bound(state.capture_id, MAX_ID_STR_BYTES)
            if state.capture_id is not None
            else None
        )
        self.transport = state.transport
        self.device_id = check_utf8_bound(state.device_id, MAX_ID_STR_BYTES)
        if state.preset is not None:
            self.preset = check_utf8_bound(state.preset, MAX_CONTROL_PRESET_BYTES)
        self.connected = bool(state.connected)
        if state.handshake_snapshot is not None:
            self.handshake_snapshot = map_control_allowlist(state.handshake_snapshot)
        self._merge_stream_tables(state)

        reason = self._detect_raw_boundary(prev_capture, prev_armed, prev_gen, state)
        if reason is not None:
            self.revoke_raw(raw_ring, reason, terminal=state.session_ended)

        if state.session_ended:
            self.session_ended = True
            self.lifecycle_state = "ended"
            self.capture_finalization_state = "not_capturing"
            self.run_raw_revoked_terminal = True
            self.raw_debug_enabled = False
            self.raw_debug_state = "off"
            if state.run_id not in self.ended_run_ids:
                self.ended_run_ids.append(state.run_id)
            self.prior_terminal_state = self.session_view()
        elif not self.run_raw_revoked_terminal:
            self.raw_debug_enabled = bool(state.raw_debug_enabled)
            self.raw_debug_generation = int(state.raw_debug_generation)
            self.raw_debug_state = state.raw_debug_state
            self.capture_finalization_state = (
                "capturing" if self.capture_id is not None else "not_capturing"
            )
            if self.lifecycle_state == "idle":
                self.lifecycle_state = "active"
            if self.transport_link_state == "unknown" and state.connected:
                self.transport_link_state = "connected"

        self.state_version += 1
        return True

    def record_telemetry_freshness(
        self, stream: str, obs_sec: float, *, status: str | None = None
    ) -> None:
        """Update per-stream monotonic observation timestamp directly on callback."""
        if stream not in EXTENDED_STREAMS:
            return
        previous = self.stream_last_observed.get(stream)
        self.stream_last_observed[stream] = (
            max(previous, obs_sec) if previous is not None else obs_sec
        )
        if stream == "drl_ref" and status == "undecoded_pending_spec":
            self.stream_states[stream] = "undecoded_pending_spec"
        else:
            self.stream_states[stream] = "live_unvalidated"

    def handle_connection_event(
        self,
        event: ConnectionEvent,
        obs_sec: float,
        raw_ring: FixedSlotRing,
    ) -> None:
        dev_id = check_utf8_bound(event.device_id, MAX_ID_STR_BYTES)
        self.last_connection_event = HubConnectionSummary(
            state=event.state,
            device_id=dev_id,
            observed_monotonic_sec=check_finite_float(obs_sec),
            wire_sequence=int(event.sequence),
        )
        if event.state == "disconnected":
            self.connected = False
            self.lifecycle_state = "disconnected_pending_end"
            self.transport_link_state = "disconnected"
            self.capture_finalization_state = (
                "unknown_finalizing" if self.capture_id is not None else "not_capturing"
            )
            self.revoke_raw(raw_ring, "disconnected", terminal=True)
        elif not self.run_raw_revoked_terminal:
            self.connected = event.state == "connected"
            self.transport_link_state = event.state
        self.state_version += 1

    def handle_error_event(
        self,
        event: ErrorEvent,
        obs_sec: float,
        raw_ring: FixedSlotRing,
    ) -> None:
        self.latest_error_summary = classify_safe_error(event, obs_sec)
        self.lifecycle_state = "failed_pending_end"
        self.transport_link_state = "failed_unconfirmed_cause"
        self.capture_finalization_state = (
            "unknown_finalizing" if self.capture_id is not None else "not_capturing"
        )
        self.revoke_raw(raw_ring, "terminal_error", terminal=True)
        self.state_version += 1

    def store_derived_snapshot(
        self, snap: DerivedAnalyticsSnapshot
    ) -> HubDerivedSnapshot:
        mapped = map_derived_snapshot(snap)
        key = (mapped.run_id, mapped.scope, mapped.capture_id)
        if key in self.derived_slots:
            del self.derived_slots[key]
        elif len(self.derived_slots) >= MAX_DERIVED_SCOPES:
            oldest_key = next(iter(self.derived_slots))
            del self.derived_slots[oldest_key]
            old_run, old_scope, old_cap = oldest_key
            self.derived_versions.pop(
                f"{old_run}:{old_scope}:{old_cap or 'none'}", None
            )
        self.derived_slots[key] = mapped
        ver_key = f"{mapped.run_id}:{mapped.scope}:{mapped.capture_id or 'none'}"
        self.derived_versions[ver_key] = self.derived_versions.get(ver_key, 0) + 1
        return mapped

    def current_capture_attribution(self) -> tuple[str | None, CaptureMembershipStatus]:
        if self.capture_id is None:
            return None, "no_active_capture"
        return self.capture_id, "unproven_session_scope"

    def evaluate_freshness_table(
        self, now_mono: float
    ) -> dict[str, HubStreamFreshness]:
        evaluated = evaluate_stream_freshness(
            self.stream_states, self.stream_last_observed, now_mono
        )
        result: dict[str, HubStreamFreshness] = {}
        for stream in EXTENDED_STREAMS:
            seen_at = self.stream_last_observed.get(stream)
            threshold = STREAM_STALE_THRESHOLDS_SEC.get(stream)
            age = (now_mono - seen_at) if seen_at is not None else None
            result[stream] = HubStreamFreshness(
                stream=stream,
                availability=evaluated[stream],
                last_observed_monotonic_sec=seen_at,
                age_sec=age,
                stale_threshold_sec=threshold,
            )
        return result

    def derived_snapshots_at(self, now_mono: float) -> tuple[HubDerivedSnapshot, ...]:
        out: list[HubDerivedSnapshot] = []
        for slot in self.derived_slots.values():
            eff = slot.freshness
            stale_for = slot.stale_for_sec
            if slot.last_eeg_observed_monotonic_sec is not None:
                elapsed = now_mono - slot.last_eeg_observed_monotonic_sec
                if elapsed > EEG_STALE_THRESHOLD_SEC:
                    eff = "stale"
                    stale_for = max(stale_for or 0.0, elapsed)
            if self.lifecycle_state == "ended":
                eff = "ended"
            out.append(
                replace(
                    slot,
                    effective_freshness=eff,
                    effective_stale_for_sec=stale_for,
                )
            )
        return tuple(out)

    def session_view(self) -> HubSessionView:
        return HubSessionView(
            hub_generation=self.hub_generation,
            raw_epoch=self.raw_epoch,
            run_id=self.active_run_id,
            capture_id=self.capture_id,
            transport=self.transport,
            device_id=self.device_id,
            preset=self.preset,
            connected=self.connected,
            session_ended=self.session_ended,
            lifecycle_state=self.lifecycle_state,
            transport_link_state=self.transport_link_state,
            capture_finalization_state=self.capture_finalization_state,
            raw_debug_enabled=self.raw_debug_enabled,
            raw_debug_generation=self.raw_debug_generation,
            raw_debug_state=self.raw_debug_state,
            run_raw_revoked_terminal=self.run_raw_revoked_terminal,
            handshake_snapshot=self.handshake_snapshot,
            last_connection_event=self.last_connection_event,
        )

    def close(self) -> None:
        self.lifecycle_state = "closed"
        self.derived_slots.clear()
        self.derived_versions.clear()
        self.latest_battery = None
        self.latest_control = None
        self.latest_error_summary = None
