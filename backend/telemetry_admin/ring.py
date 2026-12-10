"""Fixed O(1) slot rings, 75 counters, and frozen-origin round-robin poll.

Implements `HUB-CONTRACT.md` §2.1, §2.3, §3.1–§3.3:
- 1-based ring indexing `(seq - 1) % capacity`; bounds from retained entries.
- `(hub_generation, raw_epoch)` sequence domain for `raw_debug` with pull-time reader
  reconciliation (`HubRawRevokedNotice`, zero fabricated overrun, idempotent `peek`).
- Canonical topic normalization (`CANONICAL_RING_TOPICS`) and frozen per-pass
  `scan_start` round-robin delivery (no starvation; fitting siblings advance).
"""

from __future__ import annotations

from dataclasses import dataclass, field

from backend.telemetry_admin.contracts import (
    CANONICAL_RING_TOPICS,
    CANONICAL_TOPIC_COUNT,
    CANONICAL_TOPIC_INDEX,
    MAX_PAUSED_TTL_SEC,
    RING_CAPACITIES,
    SUBSCRIBER_IDLE_LEASE_SEC,
    ControlParseStatusCounterSet,
    DiscontinuityKindCounterSet,
    GlobalHubCounterSet,
    HubBlockedTopic,
    HubCountersSnapshot,
    HubPollResult,
    HubRawRevokedNotice,
    HubRecordEnvelope,
    HubRingTopic,
    HubSessionView,
    HubTopicGap,
    IgnoredVariantCounterSet,
    NonRingFamilyCounterSet,
    RawRevocationReason,
    RingFamilyCounterSet,
)


@dataclass(slots=True)
class MutableRingCounters:
    received: int = 0
    accepted: int = 0
    rejected_oversize: int = 0
    rejected_invalid: int = 0
    ring_evicted: int = 0

    def snapshot(self) -> RingFamilyCounterSet:
        return RingFamilyCounterSet(
            received=self.received,
            accepted=self.accepted,
            rejected_oversize=self.rejected_oversize,
            rejected_invalid=self.rejected_invalid,
            ring_evicted=self.ring_evicted,
        )


@dataclass(slots=True)
class MutableNonRingCounters:
    received: int = 0
    accepted: int = 0
    rejected_oversize: int = 0
    rejected_invalid: int = 0

    def snapshot(self) -> NonRingFamilyCounterSet:
        return NonRingFamilyCounterSet(
            received=self.received,
            accepted=self.accepted,
            rejected_oversize=self.rejected_oversize,
            rejected_invalid=self.rejected_invalid,
        )


class HubCountersStore:
    """Mutable holder exporting exact 6-struct / 75-scalar immutable snapshot."""

    def __init__(self) -> None:
        self.ring: dict[HubRingTopic, MutableRingCounters] = {
            topic: MutableRingCounters() for topic in CANONICAL_RING_TOPICS
        }
        self.non_ring: dict[str, MutableNonRingCounters] = {
            "battery": MutableNonRingCounters(),
            "control": MutableNonRingCounters(),
            "derived": MutableNonRingCounters(),
        }
        self.discontinuity: dict[str, int] = {
            "inferred_packet_skip": 0,
            "inferred_subpacket_skip": 0,
            "duplicate_counter": 0,
            "out_of_order_counter": 0,
            "ambiguous_gap_or_reset": 0,
            "host_arrival_gap": 0,
            "clock_large_backward_anomaly": 0,
            "clock_reset_jump": 0,
            "none": 0,
        }
        self.control_status: dict[str, int] = {
            "ok": 0,
            "framing_error": 0,
            "partial_truncated": 0,
            "invalid_json": 0,
            "invalid_utf8": 0,
            "oversized_dropped": 0,
        }
        self.ignored: dict[str, int] = {
            "devices": 0,
            "connection": 0,
            "log": 0,
            "error": 0,
            "debug_control_ack": 0,
            "control_command_ack": 0,
        }
        self.raw_auth_rejected_total = 0
        self.stale_run_rejected_total = 0
        self.wrong_thread_rejected_total = 0
        self.subscriber_idle_expired_total = 0
        self.subscriber_capacity_rejected_total = 0

    def snapshot(self, *, hub_generation: int, raw_epoch: int) -> HubCountersSnapshot:
        return HubCountersSnapshot(
            ring_families={t: self.ring[t].snapshot() for t in CANONICAL_RING_TOPICS},
            non_ring_families={
                "battery": self.non_ring["battery"].snapshot(),
                "control": self.non_ring["control"].snapshot(),
                "derived": self.non_ring["derived"].snapshot(),
            },
            discontinuity_delivered=DiscontinuityKindCounterSet(**self.discontinuity),
            control_parse_statuses=ControlParseStatusCounterSet(**self.control_status),
            ignored_variants=IgnoredVariantCounterSet(**self.ignored),
            global_counters=GlobalHubCounterSet(
                raw_auth_rejected_total=self.raw_auth_rejected_total,
                stale_run_rejected_total=self.stale_run_rejected_total,
                wrong_thread_rejected_total=self.wrong_thread_rejected_total,
                subscriber_idle_expired_total=self.subscriber_idle_expired_total,
                subscriber_capacity_rejected_total=self.subscriber_capacity_rejected_total,
                hub_generation=hub_generation,
                raw_epoch=raw_epoch,
            ),
        )


class FixedSlotRing:
    """Wait-free fixed-capacity 1-based indexed circular buffer."""

    def __init__(self, topic: HubRingTopic) -> None:
        cap, max_slot_bytes = RING_CAPACITIES[topic]
        self.topic = topic
        self.capacity = cap
        self.max_slot_bytes = max_slot_bytes
        self.slots: list[HubRecordEnvelope | None] = [None] * cap
        self.count = 0
        self.charged_bytes = 0
        self.next_seq = 1
        self.oldest_seq: int | None = None
        self.newest_seq: int | None = None

    def allocate_seq(self) -> int:
        """Reserve next 1-based sequence index for append."""
        return self.next_seq

    def append(self, envelope: HubRecordEnvelope) -> bool:
        """Store envelope in O(1); returns True if an older entry was evicted."""
        seq = self.next_seq
        self.next_seq = seq + 1
        slot_idx = (seq - 1) % self.capacity
        existing = self.slots[slot_idx]
        evicted = existing is not None
        if existing is not None:
            self.charged_bytes -= existing.charged_bytes
        self.slots[slot_idx] = envelope
        self.charged_bytes += envelope.charged_bytes
        self.count = min(self.count + 1, self.capacity)
        self.newest_seq = seq
        self.oldest_seq = self.newest_seq - self.count + 1
        return evicted

    def at(self, seq: int) -> HubRecordEnvelope:
        """Return retained record for seq; caller must guard bounds first."""
        rec = self.slots[(seq - 1) % self.capacity]
        if rec is None or rec.hub_seq != seq:
            raise RuntimeError("Hub ring cursor guard violated.")
        return rec

    def purge(self) -> None:
        """Zero all references cleanly and reset bounds to empty 1-based origin."""
        for idx in range(self.capacity):
            self.slots[idx] = None
        self.count = 0
        self.charged_bytes = 0
        self.next_seq = 1
        self.oldest_seq = None
        self.newest_seq = None


@dataclass(slots=True)
class SubscriberSlot:
    """Mutable per-subscriber pull cursor and lease state."""

    handle_id: str
    subscriber_name: str
    topics: tuple[HubRingTopic, ...]
    include_raw_debug: bool
    pause_exempt: bool
    last_seen_generation: int
    last_seen_raw_epoch: int
    cursors: dict[HubRingTopic, int]
    missed_by_topic: dict[HubRingTopic, int] = field(default_factory=dict)
    rr_next_canonical_idx: int = 0
    delivered_total: int = 0
    reset_count: int = 0
    last_activity_monotonic_sec: float = 0.0
    paused: bool = False
    paused_since_monotonic_sec: float | None = None

    def is_expired(self, now_mono: float) -> bool:
        if self.paused and self.pause_exempt:
            paused_since = (
                self.paused_since_monotonic_sec
                if self.paused_since_monotonic_sec is not None
                else self.last_activity_monotonic_sec
            )
            return (now_mono - paused_since) > MAX_PAUSED_TTL_SEC
        return (now_mono - self.last_activity_monotonic_sec) > SUBSCRIBER_IDLE_LEASE_SEC


def reconcile_raw_and_overruns(  # noqa: PLR0913, PLR0917 -- Explicit pure inputs.
    sub: SubscriberSlot,
    rings: dict[HubRingTopic, FixedSlotRing],
    eligible: tuple[HubRingTopic, ...],
    *,
    raw_epoch: int,
    raw_reason: RawRevocationReason | None,
    raw_gates_ok: bool,
) -> tuple[
    dict[HubRingTopic, int],
    int,
    dict[HubRingTopic, int],
    list[HubTopicGap],
    HubRawRevokedNotice | None,
]:
    """Perform non-mutating temporary reconciliation for raw_epoch and ring overruns."""
    temp_cursor = dict(sub.cursors)
    temp_raw_epoch = sub.last_seen_raw_epoch
    temp_missed = dict(sub.missed_by_topic)
    gaps: list[HubTopicGap] = []
    revoked_notice: HubRawRevokedNotice | None = None

    if "raw_debug" in eligible and sub.last_seen_raw_epoch != raw_epoch:
        revoked_notice = HubRawRevokedNotice(
            previous_raw_epoch=sub.last_seen_raw_epoch,
            current_raw_epoch=raw_epoch,
            reason=raw_reason,
        )
        temp_cursor["raw_debug"] = 1
        temp_raw_epoch = raw_epoch

    for topic in eligible:
        if topic == "raw_debug" and not (sub.include_raw_debug and raw_gates_ok):
            continue
        ring = rings[topic]
        if ring.oldest_seq is not None and temp_cursor[topic] < ring.oldest_seq:
            missed = ring.oldest_seq - temp_cursor[topic]
            gaps.append(
                HubTopicGap(
                    topic=topic,
                    expected_seq=temp_cursor[topic],
                    resumed_at_seq=ring.oldest_seq,
                    missed_count=missed,
                )
            )
            temp_missed[topic] = temp_missed.get(topic, 0) + missed
            temp_cursor[topic] = ring.oldest_seq

    return temp_cursor, temp_raw_epoch, temp_missed, gaps, revoked_notice


def _has_remaining_eligible(
    rings: dict[HubRingTopic, FixedSlotRing],
    eligible: tuple[HubRingTopic, ...],
    temp_cursor: dict[HubRingTopic, int],
    *,
    include_raw: bool,
    raw_gates_ok: bool,
) -> bool:
    for topic in eligible:
        if topic == "raw_debug" and not (include_raw and raw_gates_ok):
            continue
        ring = rings[topic]
        if ring.count > 0 and temp_cursor[topic] < ring.next_seq:
            return True
    return False


def _initial_pass_start(
    eligible: tuple[HubRingTopic, ...], rr_next_canonical_idx: int
) -> int:
    for idx, topic in enumerate(eligible):
        if CANONICAL_TOPIC_INDEX[topic] >= rr_next_canonical_idx:
            return idx
    return 0


def _run_frozen_origin_rr_pass(  # noqa: PLR0913, PLR0917 -- Explicit pure inputs.
    eligible: tuple[HubRingTopic, ...],
    scan_start: int,
    rings: dict[HubRingTopic, FixedSlotRing],
    temp_cursor: dict[HubRingTopic, int],
    blocked: dict[HubRingTopic, HubBlockedTopic],
    records: list[HubRecordEnvelope],
    local_bytes: int,
    *,
    max_records: int,
    max_bytes: int,
    include_raw: bool,
    raw_gates_ok: bool,
) -> tuple[bool, int | None, int]:
    """Execute one inner round-robin pass keeping scan_start immutable."""
    count_topics = len(eligible)
    progressed = False
    pass_last_idx: int | None = None
    for offset in range(count_topics):
        idx = (scan_start + offset) % count_topics
        topic = eligible[idx]
        if topic in blocked:
            continue
        if topic == "raw_debug" and not (include_raw and raw_gates_ok):
            continue
        ring = rings[topic]
        if ring.count == 0 or temp_cursor[topic] >= ring.next_seq:
            continue
        rec = ring.at(temp_cursor[topic])
        if local_bytes + rec.charged_bytes > max_bytes:
            blocked[topic] = HubBlockedTopic(
                topic=topic,
                next_record_bytes=rec.charged_bytes,
                exceeds_poll_max_bytes=(rec.charged_bytes > max_bytes),
            )
            continue
        records.append(rec)
        local_bytes += rec.charged_bytes
        temp_cursor[topic] += 1
        progressed = True
        pass_last_idx = idx
        if len(records) == max_records:
            break
    return progressed, pass_last_idx, local_bytes


def execute_poll(  # noqa: PLR0913, PLR0917 -- Explicit pure inputs.
    sub: SubscriberSlot,
    rings: dict[HubRingTopic, FixedSlotRing],
    eligible: tuple[HubRingTopic, ...],
    *,
    hub_generation: int,
    raw_epoch: int,
    raw_reason: RawRevocationReason | None,
    raw_gates_ok: bool,
    session_view: HubSessionView,
    max_records: int,
    max_bytes: int,
    cursor_mode: str,
) -> HubPollResult:
    """Execute bounded pull-based poll with frozen-origin fairness & peek parity."""
    is_peek = cursor_mode == "peek"
    if sub.last_seen_generation != hub_generation:
        if not is_peek:
            for topic in sub.topics:
                sub.cursors[topic] = 1
            sub.last_seen_generation = hub_generation
            sub.last_seen_raw_epoch = raw_epoch
            sub.reset_count += 1
        return HubPollResult(
            status="reset",
            is_peek=is_peek,
            hub_generation=hub_generation,
            raw_epoch=raw_epoch,
            records=(),
            blocked_topics=(),
            topic_gaps=(),
            raw_revoked_notice=None,
            has_more=False,
            required_bytes=None,
            session_view=session_view,
        )

    temp_cursor, temp_raw_epoch, temp_missed, gaps, revoked_notice = (
        reconcile_raw_and_overruns(
            sub,
            rings,
            eligible,
            raw_epoch=raw_epoch,
            raw_reason=raw_reason,
            raw_gates_ok=raw_gates_ok,
        )
    )

    next_start = _initial_pass_start(eligible, sub.rr_next_canonical_idx)
    local_bytes = 0
    records: list[HubRecordEnvelope] = []
    blocked: dict[HubRingTopic, HubBlockedTopic] = {}
    last_delivered_idx: int | None = None
    count_topics = len(eligible)

    while len(records) < max_records:
        progressed, pass_last_idx, local_bytes = _run_frozen_origin_rr_pass(
            eligible,
            next_start,
            rings,
            temp_cursor,
            blocked,
            records,
            local_bytes,
            max_records=max_records,
            max_bytes=max_bytes,
            include_raw=sub.include_raw_debug,
            raw_gates_ok=raw_gates_ok,
        )
        if not progressed or pass_last_idx is None:
            break
        last_delivered_idx = pass_last_idx
        next_start = (pass_last_idx + 1) % count_topics

    if not is_peek:
        sub.cursors = temp_cursor
        sub.last_seen_raw_epoch = temp_raw_epoch
        sub.missed_by_topic = temp_missed
        sub.delivered_total += len(records)
        if last_delivered_idx is not None:
            sub.rr_next_canonical_idx = (
                CANONICAL_TOPIC_INDEX[eligible[last_delivered_idx]] + 1
            ) % CANONICAL_TOPIC_COUNT

    if records:
        status = "ok"
        required_bytes = None
        has_more = _has_remaining_eligible(
            rings,
            eligible,
            temp_cursor,
            include_raw=sub.include_raw_debug,
            raw_gates_ok=raw_gates_ok,
        )
    elif blocked:
        status = "record_exceeds_poll_budget"
        required_bytes = min(b.next_record_bytes for b in blocked.values())
        has_more = True
    else:
        status = "empty"
        required_bytes = None
        has_more = False

    return HubPollResult(
        status=status,
        is_peek=is_peek,
        hub_generation=hub_generation,
        raw_epoch=raw_epoch,
        records=tuple(records),
        blocked_topics=tuple(blocked.values()),
        topic_gaps=tuple(gaps),
        raw_revoked_notice=revoked_notice,
        has_more=has_more,
        required_bytes=required_bytes,
        session_view=session_view,
    )
