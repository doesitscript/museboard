"""TelemetryAdminHub: bounded passive DOE-90 observer & pull subscription hub."""

from __future__ import annotations

import asyncio
import os
import threading
import time
from collections.abc import Callable
from contextlib import suppress
from typing import Literal
from uuid import uuid4

from backend.acquisition.protocol import (
    AuxEegEvent,
    BatteryEvent,
    ConnectionEvent,
    ControlCommandAckEvent,
    ControlEvent,
    DebugControlAckEvent,
    DerivedAnalyticsSnapshot,
    DevicesEvent,
    DiscontinuityEvent,
    DrlRefEvent,
    EegEvent,
    ErrorEvent,
    ImuEvent,
    LogEvent,
    NativeEvent,
    OpticsEvent,
    RawDebugEvent,
)
from backend.acquisition.telemetry_hooks import UNAVAILABLE_ITEMS, ProducerSessionState
from backend.telemetry_admin.contracts import (
    CANONICAL_RING_TOPICS,
    DEFAULT_ENVELOPE_CHARGE_BYTES,
    HARD_MAX_EVENT_BYTES,
    HARD_MAX_POLL_BYTES,
    HARD_MAX_POLL_RECORDS,
    HUB_CONTRACT_VERSION,
    MAINTENANCE_INTERVAL_SEC,
    MAX_ID_STR_BYTES,
    MAX_SUBSCRIBERS,
    MIN_POLL_BYTES,
    PRODUCER_CONTRACT_VERSION_EXPECTED,
    RING_CAPACITIES,
    RING_SLOT_BYTES_RAW,
    RING_SLOT_BYTES_STANDARD,
    VALIDATION_GATES_OPEN,
    WIRE_SCHEMA_VERSION_EXPECTED,
    HubCapacityError,
    HubClosedError,
    HubConfig,
    HubDuplicateSubscriberError,
    HubInvalidArgumentError,
    HubOversizeError,
    HubPollResult,
    HubPrivilegeError,
    HubRecordEnvelope,
    HubRingPayload,
    HubRingTopic,
    HubSnapshot,
    HubSubscriberLag,
    HubSubscriberStatus,
    HubSubscription,
    HubThreadAffinityError,
    HubUnknownHandleError,
    charge_strings_and_scalars,
    check_finite_float,
    check_utf8_bound,
    map_battery_event,
    map_control_event,
    map_discontinuity_event,
    map_drl_ref_event,
    map_raw_debug_event,
    map_sample_event,
    normalize_topics,
    validate_subscriber_name,
)
from backend.telemetry_admin.lifecycle import LifecycleStateMachine
from backend.telemetry_admin.ring import (
    FixedSlotRing,
    HubCountersStore,
    SubscriberSlot,
    execute_poll,
)

_DISABLED_VALUES = frozenset({"0", "false", "off", "no"})
_VALID_START_FROM = frozenset({"latest", "earliest"})
_VALID_CURSOR_MODES = frozenset({"auto_advance", "peek"})


def telemetry_hub_enabled() -> bool:
    """Return True only when MUSEBOARD_ENABLE_TELEMETRY_HUB is explicitly truthy."""
    raw = os.environ.get("MUSEBOARD_ENABLE_TELEMETRY_HUB", "0").strip().lower()
    return raw not in _DISABLED_VALUES


def telemetry_hub_allow_raw_debug() -> bool:
    """Return True only when MUSEBOARD_TELEMETRY_HUB_ALLOW_RAW_DEBUG is truthy."""
    raw = os.environ.get("MUSEBOARD_TELEMETRY_HUB_ALLOW_RAW_DEBUG", "0").strip().lower()
    return raw not in _DISABLED_VALUES


class TelemetryAdminHub:
    """Passive bounded observer hub implementing TelemetryProducerObserver."""

    def __init__(
        self,
        config: HubConfig | None = None,
        *,
        allow_raw_debug: bool | None = None,
        clock: Callable[[], float] | None = None,
    ) -> None:
        effective_raw = (
            bool(allow_raw_debug)
            if allow_raw_debug is not None
            else (config.allow_raw_debug if config is not None else False)
        )
        self.allow_raw_debug = effective_raw
        self._clock: Callable[[], float] = (
            clock if clock is not None else time.monotonic
        )
        self._loop_thread_id = threading.get_ident()
        self._closed = False
        self._counters = HubCountersStore()
        self._rings: dict[HubRingTopic, FixedSlotRing] = {
            topic: FixedSlotRing(topic) for topic in CANONICAL_RING_TOPICS
        }
        self._lifecycle = LifecycleStateMachine(allow_raw_debug=effective_raw)
        self._subscribers: dict[str, SubscriberSlot] = {}
        self._subscriber_names: dict[str, str] = {}
        self._maintenance_task: asyncio.Task[None] | None = None

    def start_maintenance_loop(self) -> None:
        """Start optional 1.0 s subscriber lease maintenance task on the active loop."""
        self._require_loop_thread()
        if self._closed or self._maintenance_task is not None:
            return
        with suppress(RuntimeError):
            loop = asyncio.get_running_loop()
            self._maintenance_task = loop.create_task(self._maintenance_runner())

    async def _maintenance_runner(self) -> None:
        while not self._closed:
            await asyncio.sleep(MAINTENANCE_INTERVAL_SEC)
            if not self._closed:
                self.sweep_leases()

    def _require_loop_thread(self) -> None:
        if threading.get_ident() != self._loop_thread_id:
            self._counters.wrong_thread_rejected_total += 1
            raise HubThreadAffinityError(
                "Hub methods must run only on the owning event loop thread."
            )

    def _require_open(self) -> None:
        if self._closed:
            raise HubClosedError("TelemetryAdminHub has been closed.")

    def on_session_state(self, state: ProducerSessionState) -> None:
        self._require_loop_thread()
        if self._closed:
            return
        if not self._lifecycle.apply_session_state(
            state,
            self._rings,
            self._rings["raw_debug"],
        ):
            self._counters.stale_run_rejected_total += 1

    def on_derived_snapshot(
        self, run_id: str, snapshot: DerivedAnalyticsSnapshot
    ) -> None:
        self._require_loop_thread()
        if self._closed:
            return
        ctr = self._counters.non_ring["derived"]
        ctr.received += 1
        if self._lifecycle.is_stale_run(run_id) or snapshot.run_id != run_id:
            self._counters.stale_run_rejected_total += 1
            ctr.rejected_invalid += 1
            return
        try:
            self._lifecycle.store_derived_snapshot(snapshot)
        except HubInvalidArgumentError as exc:
            if isinstance(exc, HubOversizeError):
                ctr.rejected_oversize += 1
            else:
                ctr.rejected_invalid += 1
            return
        ctr.accepted += 1

    def on_telemetry_event(
        self, run_id: str, observed_monotonic_sec: float, event: NativeEvent
    ) -> None:
        self._require_loop_thread()
        if self._closed:
            return
        if self._lifecycle.is_stale_run(run_id):
            self._counters.stale_run_rejected_total += 1
            return
        try:
            obs_sec = check_finite_float(observed_monotonic_sec)
        except HubInvalidArgumentError:
            return
        if isinstance(event, (EegEvent, AuxEegEvent, OpticsEvent, ImuEvent)):
            self._admit_sample(run_id, obs_sec, event)
        elif isinstance(event, DrlRefEvent):
            self._admit_drl_ref(run_id, obs_sec, event)
        elif isinstance(event, DiscontinuityEvent):
            self._admit_discontinuity(run_id, obs_sec, event)
        elif isinstance(event, RawDebugEvent):
            self._admit_raw_debug(run_id, obs_sec, event)
        else:
            self._admit_non_ring_or_control(obs_sec, event)

    def _admit_sample(
        self,
        run_id: str,
        obs_sec: float,
        event: EegEvent | AuxEegEvent | OpticsEvent | ImuEvent,
    ) -> None:
        topic: Literal["eeg", "aux_eeg", "optics", "imu"] = event.type
        ctr = self._counters.ring[topic]
        ctr.received += 1
        try:
            payload, charged = map_sample_event(topic, event, obs_sec)
        except HubOversizeError:
            ctr.rejected_oversize += 1
            return
        except HubInvalidArgumentError:
            ctr.rejected_invalid += 1
            return
        if charged > RING_SLOT_BYTES_STANDARD or charged > HARD_MAX_EVENT_BYTES:
            ctr.rejected_oversize += 1
            return
        self._push_ring_record(
            topic, run_id, payload, int(event.sequence), obs_sec, charged
        )

    def _admit_drl_ref(self, run_id: str, obs_sec: float, event: DrlRefEvent) -> None:
        ctr = self._counters.ring["drl_ref"]
        ctr.received += 1
        try:
            payload, charged = map_drl_ref_event(event, obs_sec)
        except HubOversizeError:
            ctr.rejected_oversize += 1
            return
        except HubInvalidArgumentError:
            ctr.rejected_invalid += 1
            return
        if charged > RING_SLOT_BYTES_STANDARD:
            ctr.rejected_oversize += 1
            return
        self._push_ring_record(
            "drl_ref",
            run_id,
            payload,
            int(event.sequence),
            obs_sec,
            charged,
            stream_status=event.status,
        )

    def _admit_discontinuity(
        self, run_id: str, obs_sec: float, event: DiscontinuityEvent
    ) -> None:
        ctr = self._counters.ring["discontinuity"]
        ctr.received += 1
        try:
            payload, charged = map_discontinuity_event(event, obs_sec)
        except HubOversizeError:
            ctr.rejected_oversize += 1
            return
        except HubInvalidArgumentError:
            ctr.rejected_invalid += 1
            return
        if charged > RING_SLOT_BYTES_STANDARD:
            ctr.rejected_oversize += 1
            return
        self._counters.discontinuity[event.kind] += 1
        self._push_ring_record(
            "discontinuity", run_id, payload, int(event.sequence), obs_sec, charged
        )

    def _admit_raw_debug(
        self, run_id: str, obs_sec: float, event: RawDebugEvent
    ) -> None:
        ctr = self._counters.ring["raw_debug"]
        ctr.received += 1
        if not self._lifecycle.raw_event_matches_active_gates(
            event.capture_id, int(event.debug_generation)
        ):
            self._counters.raw_auth_rejected_total += 1
            ctr.rejected_invalid += 1
            return
        try:
            payload, charged = map_raw_debug_event(event, obs_sec)
        except HubInvalidArgumentError:
            ctr.rejected_oversize += 1
            return
        if charged > RING_SLOT_BYTES_RAW:
            ctr.rejected_oversize += 1
            return
        self._push_ring_record(
            "raw_debug", run_id, payload, int(event.sequence), obs_sec, charged
        )

    def _push_ring_record(  # noqa: PLR0913, PLR0917 -- Internal admission helper.
        self,
        topic: HubRingTopic,
        run_id: str,
        payload: HubRingPayload,
        wire_seq: int,
        obs_sec: float,
        charged: int,
        *,
        stream_status: str | None = None,
    ) -> None:
        ring = self._rings[topic]
        cap_id, membership = self._lifecycle.current_capture_attribution()
        seq = ring.allocate_seq()
        raw_ep = self._lifecycle.raw_epoch if topic == "raw_debug" else None
        # Include retained envelope identity strings and scalars in the poll charge;
        # the mapper already reserved the single envelope/payload header.
        charged += (
            charge_strings_and_scalars(
                (
                    HUB_CONTRACT_VERSION,
                    PRODUCER_CONTRACT_VERSION_EXPECTED,
                    run_id,
                    cap_id,
                    topic,
                    membership,
                ),
                scalar_count=7,
            )
            - DEFAULT_ENVELOPE_CHARGE_BYTES
        )
        if charged > ring.max_slot_bytes:
            self._counters.ring[topic].rejected_oversize += 1
            return
        env = HubRecordEnvelope(
            hub_contract_version=HUB_CONTRACT_VERSION,
            producer_contract_version=PRODUCER_CONTRACT_VERSION_EXPECTED,
            wire_schema_version=WIRE_SCHEMA_VERSION_EXPECTED,
            hub_generation=self._lifecycle.hub_generation,
            raw_epoch=raw_ep,
            run_id=check_utf8_bound(run_id, MAX_ID_STR_BYTES),
            admitted_capture_id=cap_id,
            capture_membership_status=membership,
            topic=topic,
            hub_seq=seq,
            wire_sequence=wire_seq,
            observed_monotonic_sec=payload.observed_monotonic_sec,
            charged_bytes=charged,
            payload=payload,
        )
        evicted = ring.append(env)
        ctr = self._counters.ring[topic]
        ctr.accepted += 1
        if evicted:
            ctr.ring_evicted += 1
        if topic in {"eeg", "aux_eeg", "optics", "imu", "drl_ref"}:
            self._lifecycle.record_telemetry_freshness(
                topic, payload.observed_monotonic_sec, status=stream_status
            )

    def _admit_non_ring_or_control(self, obs_sec: float, event: NativeEvent) -> None:
        if isinstance(event, BatteryEvent):
            self._admit_battery(obs_sec, event)
        elif isinstance(event, ControlEvent):
            self._admit_control(obs_sec, event)
        elif isinstance(event, DevicesEvent):
            self._counters.ignored["devices"] += 1
        elif isinstance(event, ConnectionEvent):
            self._counters.ignored["connection"] += 1
            self._lifecycle.handle_connection_event(
                event, obs_sec, self._rings["raw_debug"]
            )
        elif isinstance(event, LogEvent):
            self._counters.ignored["log"] += 1
        elif isinstance(event, ErrorEvent):
            self._counters.ignored["error"] += 1
            self._lifecycle.handle_error_event(event, obs_sec, self._rings["raw_debug"])
        elif isinstance(event, DebugControlAckEvent):
            self._counters.ignored["debug_control_ack"] += 1
        elif isinstance(event, ControlCommandAckEvent):
            self._counters.ignored["control_command_ack"] += 1

    def _admit_battery(self, obs_sec: float, event: BatteryEvent) -> None:
        ctr = self._counters.non_ring["battery"]
        ctr.received += 1
        try:
            mapped = map_battery_event(event, obs_sec)
        except HubInvalidArgumentError:
            ctr.rejected_invalid += 1
            return
        self._lifecycle.latest_battery = mapped
        self._lifecycle.battery_version += 1
        self._lifecycle.record_telemetry_freshness(
            "battery", mapped.observed_monotonic_sec
        )
        ctr.accepted += 1

    def _admit_control(self, obs_sec: float, event: ControlEvent) -> None:
        ctr = self._counters.non_ring["control"]
        ctr.received += 1
        self._counters.control_status[event.parse_status] += 1
        try:
            mapped = map_control_event(event, obs_sec)
        except HubInvalidArgumentError:
            ctr.rejected_oversize += 1
            return
        self._lifecycle.latest_control = mapped
        self._lifecycle.control_version += 1
        if event.parse_status == "ok":
            self._lifecycle.record_telemetry_freshness(
                "control", mapped.observed_monotonic_sec
            )
        ctr.accepted += 1

    def subscribe(
        self,
        subscriber_name: str,
        topics: frozenset[HubRingTopic] | set[HubRingTopic] | tuple[HubRingTopic, ...],
        *,
        include_raw_debug: bool = False,
        start_from: Literal["latest", "earliest"] = "latest",
        pause_exempt: bool = False,
    ) -> HubSubscription:
        """Register bounded pull subscriber on the owning event loop."""
        self._require_loop_thread()
        self._require_open()
        clean_name = validate_subscriber_name(subscriber_name)
        ordered = normalize_topics(topics)
        if start_from not in _VALID_START_FROM:
            raise HubInvalidArgumentError("start_from must be 'latest' or 'earliest'.")
        if not isinstance(pause_exempt, bool) or not isinstance(
            include_raw_debug, bool
        ):
            raise HubInvalidArgumentError("Boolean flags must be bool.")
        if ("raw_debug" in ordered or include_raw_debug) and not self.allow_raw_debug:
            self._counters.raw_auth_rejected_total += 1
            raise HubPrivilegeError("raw_debug subscription disabled by hub config.")
        if "raw_debug" in ordered and not include_raw_debug:
            raise HubPrivilegeError(
                "include_raw_debug=True required for raw_debug topic."
            )
        if len(self._subscribers) >= MAX_SUBSCRIBERS:
            self._counters.subscriber_capacity_rejected_total += 1
            raise HubCapacityError("MAX_SUBSCRIBERS reached.")
        if clean_name in self._subscriber_names:
            raise HubDuplicateSubscriberError(
                "Duplicate subscriber_name already active."
            )

        now_mono = self._clock()
        cursors: dict[HubRingTopic, int] = {}
        for topic in ordered:
            ring = self._rings[topic]
            if start_from == "latest":
                cursors[topic] = ring.next_seq
            else:
                cursors[topic] = ring.oldest_seq if ring.oldest_seq is not None else 1

        handle_id = f"sub-{uuid4().hex}"
        slot = SubscriberSlot(
            handle_id=handle_id,
            subscriber_name=clean_name,
            topics=ordered,
            include_raw_debug=include_raw_debug,
            pause_exempt=pause_exempt,
            last_seen_generation=self._lifecycle.hub_generation,
            last_seen_raw_epoch=self._lifecycle.raw_epoch,
            cursors=cursors,
            last_activity_monotonic_sec=now_mono,
        )
        self._subscribers[handle_id] = slot
        self._subscriber_names[clean_name] = handle_id
        return HubSubscription(
            handle_id=handle_id,
            subscriber_name=clean_name,
            topics=ordered,
            include_raw_debug=include_raw_debug,
            pause_exempt=pause_exempt,
            hub_generation=self._lifecycle.hub_generation,
            raw_epoch=self._lifecycle.raw_epoch,
        )

    def poll(
        self,
        handle_id: str,
        *,
        max_records: int = HARD_MAX_POLL_RECORDS,
        max_bytes: int = HARD_MAX_POLL_BYTES,
        topics: frozenset[HubRingTopic]
        | set[HubRingTopic]
        | tuple[HubRingTopic, ...]
        | None = None,
        cursor_mode: Literal["auto_advance", "peek"] = "auto_advance",
    ) -> HubPollResult:
        """Pull up to max_records / max_bytes fairly across subscribed rings."""
        self._require_loop_thread()
        self._require_open()
        sub = self._subscribers.get(handle_id)
        if sub is None:
            raise HubUnknownHandleError("Unknown subscriber handle_id.")
        if (
            isinstance(max_records, bool)
            or not isinstance(max_records, int)
            or not (1 <= max_records <= HARD_MAX_POLL_RECORDS)
        ):
            raise HubInvalidArgumentError("max_records must be in 1..128.")
        if (
            isinstance(max_bytes, bool)
            or not isinstance(max_bytes, int)
            or not (MIN_POLL_BYTES <= max_bytes <= HARD_MAX_POLL_BYTES)
        ):
            raise HubInvalidArgumentError("max_bytes must be in 1024..262144.")
        if cursor_mode not in _VALID_CURSOR_MODES:
            raise HubInvalidArgumentError(
                "cursor_mode must be 'auto_advance' or 'peek'."
            )
        eligible = (
            sub.topics
            if topics is None
            else normalize_topics(topics, allowed_subset=frozenset(sub.topics))
        )

        sub.last_activity_monotonic_sec = self._clock()
        return execute_poll(
            sub,
            self._rings,
            eligible,
            hub_generation=self._lifecycle.hub_generation,
            raw_epoch=self._lifecycle.raw_epoch,
            raw_reason=self._lifecycle.last_raw_revocation_reason,
            raw_gates_ok=self._lifecycle.raw_gates_hold_now(),
            session_view=self._lifecycle.session_view(),
            max_records=max_records,
            max_bytes=max_bytes,
            cursor_mode=cursor_mode,
        )

    def snapshot(self, handle_id: str | None = None) -> HubSnapshot:
        """Return bounded consistent hub snapshot (never includes raw BLE bytes)."""
        self._require_loop_thread()
        self._require_open()
        now_mono = self._clock()
        if handle_id is not None:
            sub = self._subscribers.get(handle_id)
            if sub is None:
                raise HubUnknownHandleError("Unknown subscriber handle_id.")
            sub.last_activity_monotonic_sec = now_mono

        lags = tuple(self._subscriber_lag(sub) for sub in self._subscribers.values())
        return HubSnapshot(
            hub_contract_version=HUB_CONTRACT_VERSION,
            lifecycle_state=self._lifecycle.lifecycle_state,
            state_version=self._lifecycle.state_version,
            battery_version=self._lifecycle.battery_version,
            control_version=self._lifecycle.control_version,
            derived_versions=dict(self._lifecycle.derived_versions),
            session_view=self._lifecycle.session_view(),
            prior_terminal_state=self._lifecycle.prior_terminal_state,
            stream_freshness=self._lifecycle.evaluate_freshness_table(now_mono),
            latest_battery=self._lifecycle.latest_battery,
            latest_control=self._lifecycle.latest_control,
            latest_error_summary=self._lifecycle.latest_error_summary,
            derived_snapshots=self._lifecycle.derived_snapshots_at(now_mono),
            counters=self._counters.snapshot(
                hub_generation=self._lifecycle.hub_generation,
                raw_epoch=self._lifecycle.raw_epoch,
            ),
            subscriber_lags=lags,
            validation_gates=VALIDATION_GATES_OPEN,
            unavailable_items=dict(UNAVAILABLE_ITEMS),
            total_ring_charged_bytes=sum(r.charged_bytes for r in self._rings.values()),
            allow_raw_debug=self.allow_raw_debug,
        )

    def _subscriber_lag(self, sub: SubscriberSlot) -> HubSubscriberLag:
        pending: dict[HubRingTopic, int] = {}
        for topic in sub.topics:
            if topic == "raw_debug" and (
                sub.last_seen_raw_epoch != self._lifecycle.raw_epoch
                or not self._lifecycle.raw_gates_hold_now()
            ):
                pending[topic] = 0
                continue
            ring = self._rings[topic]
            if ring.count == 0:
                pending[topic] = 0
            else:
                effective_cur = max(sub.cursors[topic], ring.oldest_seq or 1)
                pending[topic] = max(0, ring.next_seq - effective_cur)
        return HubSubscriberLag(
            handle_id=sub.handle_id,
            subscriber_name=sub.subscriber_name,
            paused=sub.paused,
            pause_exempt=sub.pause_exempt,
            delivered_total=sub.delivered_total,
            missed_total=sum(sub.missed_by_topic.values()),
            reset_count=sub.reset_count,
            pending_by_topic=pending,
        )

    def set_paused(self, handle_id: str, paused: bool) -> HubSubscriberStatus:
        self._require_loop_thread()
        self._require_open()
        if not isinstance(paused, bool):
            raise HubInvalidArgumentError("paused must be a bool.")
        sub = self._subscribers.get(handle_id)
        if sub is None:
            raise HubUnknownHandleError("Unknown subscriber handle_id.")
        now_mono = self._clock()
        sub.last_activity_monotonic_sec = now_mono
        sub.paused = paused
        sub.paused_since_monotonic_sec = now_mono if paused else None
        return HubSubscriberStatus(
            handle_id=sub.handle_id,
            subscriber_name=sub.subscriber_name,
            paused=sub.paused,
            pause_exempt=sub.pause_exempt,
            delivered_total=sub.delivered_total,
            reset_count=sub.reset_count,
        )

    def unsubscribe(self, handle_id: str) -> bool:
        self._require_loop_thread()
        sub = self._subscribers.pop(handle_id, None)
        if sub is None:
            return False
        self._subscriber_names.pop(sub.subscriber_name, None)
        return True

    def sweep_leases(self) -> int:
        """Expire idle or expired-paused subscribers cleanly in O(<=8)."""
        self._require_loop_thread()
        if self._closed:
            return 0
        now_mono = self._clock()
        expired = [
            handle_id
            for handle_id, sub in self._subscribers.items()
            if sub.is_expired(now_mono)
        ]
        for handle_id in expired:
            self.unsubscribe(handle_id)
            self._counters.subscriber_idle_expired_total += 1
        return len(expired)

    def close(self) -> None:
        """Idempotent teardown clearing rings, derived slots, and handles."""
        self._require_loop_thread()
        if self._closed:
            return
        self._closed = True
        if self._maintenance_task is not None and not self._maintenance_task.done():
            self._maintenance_task.cancel()
        self._maintenance_task = None
        for ring in self._rings.values():
            ring.purge()
        self._lifecycle.raw_epoch += 1
        self._lifecycle.last_raw_revocation_reason = "closed"
        self._lifecycle.close()
        self._subscribers.clear()
        self._subscriber_names.clear()


__all__ = [
    "RING_CAPACITIES",
    "TelemetryAdminHub",
    "telemetry_hub_allow_raw_debug",
    "telemetry_hub_enabled",
]
