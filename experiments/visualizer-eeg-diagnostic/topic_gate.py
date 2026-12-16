"""Isolated stream-topic gate for silent hold and latched terminal diagnostics.

Used ONLY by experiments/visualizer-eeg-diagnostic/diag_server.py and its unit
tests. Production VisualizationEventBus and StreamTopic code paths remain
untouched when this module is not installed on a bus instance.
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass, field
from time import monotonic
from typing import Literal

from backend.visualization.contracts import (
    DataEnvelope,
    EndEnvelope,
    ResetEnvelope,
    SlotState,
    StatusEnvelope,
    StreamEnvelope,
)
from backend.visualization.event_bus import StreamTopic, VisualizationEventBus

TopicGateMode = Literal["open", "held_silent", "latched_terminal"]


@dataclass
class TopicGateRecord:
    """Mutable per-topic gate state and non-personal telemetry counters."""

    stream_output_key: str
    mode: TopicGateMode = "open"
    terminal_kind: SlotState | None = None
    reason: str | None = None
    latched_epoch: int | None = None
    attempted: int = 0
    forwarded: int = 0
    dropped: int = 0
    attempted_after_stop: int = 0
    forwarded_after_stop: int = 0
    dropped_after_stop: int = 0
    data_forwarded: int = 0
    data_forwarded_after_stop: int = 0
    data_dropped_after_stop: int = 0
    last_data_publish_ms: float | None = None
    last_publish_ms: float | None = None
    t_source_stop_ms: float | None = None
    t_terminal_arrival_ms: float | None = None
    outputs_attempted: dict[str, int] = field(default_factory=dict)
    outputs_forwarded: dict[str, int] = field(default_factory=dict)
    outputs_dropped: dict[str, int] = field(default_factory=dict)

    def to_dict(self, topic: StreamTopic | None = None) -> dict[str, object]:
        return {
            "stream_output_key": self.stream_output_key,
            "mode": self.mode,
            "terminal_kind": self.terminal_kind,
            "reason": self.reason,
            "latched_epoch": self.latched_epoch,
            "attempted": self.attempted,
            "forwarded": self.forwarded,
            "dropped": self.dropped,
            "attempted_after_stop": self.attempted_after_stop,
            "forwarded_after_stop": self.forwarded_after_stop,
            "dropped_after_stop": self.dropped_after_stop,
            "data_forwarded": self.data_forwarded,
            "data_forwarded_after_stop": self.data_forwarded_after_stop,
            "data_dropped_after_stop": self.data_dropped_after_stop,
            "last_data_publish_ms": self.last_data_publish_ms,
            "last_publish_ms": self.last_publish_ms,
            "t_source_stop_ms": self.t_source_stop_ms,
            "t_terminal_arrival_ms": self.t_terminal_arrival_ms,
            "outputs_attempted": dict(self.outputs_attempted),
            "outputs_forwarded": dict(self.outputs_forwarded),
            "outputs_dropped": dict(self.outputs_dropped),
            "slot_state": topic.slot_state if topic is not None else None,
            "stream_epoch": topic.stream_epoch if topic is not None else None,
            "active": topic is not None,
        }


class TopicGateManager:
    """Wraps StreamTopic.publish on one VisualizationEventBus instance."""

    def __init__(self, clock_ms: Callable[[], float] | None = None) -> None:
        self._clock_ms = clock_ms or (lambda: round(monotonic() * 1000.0, 3))
        self._bus: VisualizationEventBus | None = None
        self._orig_topic_fn: Callable[[str], StreamTopic] | None = None
        self._orig_publishes: dict[str, Callable[[StreamEnvelope], None]] = {}
        self._records: dict[str, TopicGateRecord] = {}
        self._wrapped_topics: dict[str, StreamTopic] = {}

    def install(self, bus: VisualizationEventBus) -> None:
        """Install topic publish gating onto an isolated VisualizationEventBus."""
        if self._bus is bus:
            return
        self._bus = bus
        self._orig_topic_fn = bus.topic
        for topic in list(bus._topics.values()):
            self._wrap_topic(topic)

        original_topic = bus.topic

        def gated_topic(stream_output_key: str) -> StreamTopic:
            topic = original_topic(stream_output_key)
            self._wrap_topic(topic)
            return topic

        bus.topic = gated_topic  # type: ignore[method-assign]

    def record_for(self, stream_output_key: str) -> TopicGateRecord:
        record = self._records.get(stream_output_key)
        if record is None:
            record = TopicGateRecord(stream_output_key=stream_output_key)
            self._records[stream_output_key] = record
        return record

    def hold_silent(self, stream_output_key: str) -> TopicGateRecord:
        """Drop subsequent DataEnvelopes silently without emitting pause/end/error."""
        if self._resolve_existing_topic(stream_output_key) is None:
            raise KeyError(f"Unknown topic: {stream_output_key}")
        record = self.record_for(stream_output_key)
        record.mode = "held_silent"
        record.terminal_kind = None
        record.reason = "diag_silent_hold"
        record.latched_epoch = None
        record.t_source_stop_ms = self._clock_ms()
        record.attempted_after_stop = 0
        record.forwarded_after_stop = 0
        record.dropped_after_stop = 0
        record.data_forwarded_after_stop = 0
        record.data_dropped_after_stop = 0
        return record

    def terminate(
        self,
        stream_output_key: str,
        *,
        terminal_kind: Literal["ended", "error", "gapped"] = "ended",
        reason: str = "capture_eof",
    ) -> TopicGateRecord:
        """Inject one terminal at the current epoch; latch stale overwrites."""
        topic = self._resolve_existing_topic(stream_output_key)
        if topic is None:
            raise KeyError(f"Unknown topic: {stream_output_key}")

        record = self.record_for(stream_output_key)
        now_ms = self._clock_ms()
        epoch = topic.stream_epoch
        record.mode = "latched_terminal"
        record.terminal_kind = terminal_kind
        record.reason = reason
        record.latched_epoch = epoch
        record.t_source_stop_ms = now_ms
        record.t_terminal_arrival_ms = now_ms
        record.attempted_after_stop = 0
        record.forwarded_after_stop = 0
        record.dropped_after_stop = 0
        record.data_forwarded_after_stop = 0
        record.data_dropped_after_stop = 0

        if terminal_kind == "ended":
            end_reason: Literal["capture_eof", "live_session_ended", "transform_closed"]
            if reason in ("capture_eof", "live_session_ended", "transform_closed"):
                end_reason = reason  # type: ignore[assignment]
            elif stream_output_key.startswith("live:"):
                end_reason = "live_session_ended"
            elif stream_output_key.startswith("tx:"):
                end_reason = "transform_closed"
            else:
                end_reason = "capture_eof"
            envelope: StreamEnvelope = EndEnvelope(
                streamOutputKey=stream_output_key,
                streamEpoch=epoch,
                reason=end_reason,
            )
        else:
            output_id = _default_output_id(stream_output_key)
            envelope = StatusEnvelope(
                streamOutputKey=stream_output_key,
                streamEpoch=epoch,
                outputId=output_id,
                scope="upstream_stream",
                slotState=terminal_kind,
                reason=reason,
            )

        orig_publish = self._orig_publishes.get(stream_output_key) or topic.publish
        orig_publish(envelope)
        record.forwarded += 1
        record.last_publish_ms = now_ms
        return record

    def resume(self, stream_output_key: str) -> TopicGateRecord:
        """Re-open gate for normal delivery."""
        record = self.record_for(stream_output_key)
        record.mode = "open"
        record.terminal_kind = None
        record.reason = None
        record.latched_epoch = None
        return record

    def clear_all(self) -> None:
        """Reset all gate modes back to open and prune closed topics."""
        active_keys = set(self._bus._topics) if self._bus is not None else set()
        for key in list(self._records):
            if key not in active_keys:
                self._records.pop(key, None)
                self._orig_publishes.pop(key, None)
                self._wrapped_topics.pop(key, None)
            else:
                self.resume(key)

    def snapshot(self) -> list[dict[str, object]]:
        topics = self._bus._topics if self._bus is not None else {}
        keys = sorted(set(self._records) | set(topics))
        return [self.record_for(key).to_dict(topics.get(key)) for key in keys]

    def _resolve_existing_topic(self, stream_output_key: str) -> StreamTopic | None:
        if self._bus is None:
            return None
        return self._bus._topics.get(stream_output_key)

    def _wrap_topic(self, topic: StreamTopic) -> None:
        key = topic.stream_output_key
        if self._wrapped_topics.get(key) is topic:
            return
        # A sharing key can outlive its released transform. Gate the new topic,
        # and never inject a terminal into the old instance's dead listeners.
        self._wrapped_topics[key] = topic
        self._records[key] = TopicGateRecord(stream_output_key=key)
        orig_publish = topic.publish
        self._orig_publishes[key] = orig_publish
        self.record_for(key)

        def gated_publish(envelope: StreamEnvelope) -> None:
            self._handle_publish(topic, orig_publish, envelope)

        topic.publish = gated_publish  # type: ignore[method-assign]

    def _handle_publish(
        self,
        topic: StreamTopic,
        orig_publish: Callable[[StreamEnvelope], None],
        envelope: StreamEnvelope,
    ) -> None:
        key = topic.stream_output_key
        record = self.record_for(key)
        now_ms = self._clock_ms()
        output_id = getattr(envelope, "outputId", None)

        record.attempted += 1
        if output_id is not None:
            record.outputs_attempted[output_id] = (
                record.outputs_attempted.get(output_id, 0) + 1
            )
        if record.t_source_stop_ms is not None and record.mode != "open":
            record.attempted_after_stop += 1

        if self._should_clear_latch(record, envelope):
            record.mode = "open"
            record.terminal_kind = None
            record.reason = None
            record.latched_epoch = None

        if self._should_drop(record, envelope):
            record.dropped += 1
            if output_id is not None:
                record.outputs_dropped[output_id] = (
                    record.outputs_dropped.get(output_id, 0) + 1
                )
            if record.t_source_stop_ms is not None:
                record.dropped_after_stop += 1
                if isinstance(envelope, DataEnvelope):
                    record.data_dropped_after_stop += 1
            return

        self._record_forwarded(record, envelope, now_ms)
        orig_publish(envelope)

    @staticmethod
    def _record_forwarded(
        record: TopicGateRecord, envelope: StreamEnvelope, now_ms: float
    ) -> None:
        output_id = getattr(envelope, "outputId", None)
        record.forwarded += 1
        record.last_publish_ms = now_ms
        if isinstance(envelope, DataEnvelope):
            record.data_forwarded += 1
            record.last_data_publish_ms = now_ms
            if record.t_source_stop_ms is not None and record.mode != "open":
                record.data_forwarded_after_stop += 1
        if output_id is not None:
            record.outputs_forwarded[output_id] = (
                record.outputs_forwarded.get(output_id, 0) + 1
            )
        if record.t_source_stop_ms is not None and record.mode != "open":
            record.forwarded_after_stop += 1
        if isinstance(envelope, EndEnvelope) or (
            isinstance(envelope, StatusEnvelope)
            and envelope.slotState in ("ended", "error", "gapped")
        ):
            record.t_terminal_arrival_ms = now_ms

    @staticmethod
    def _should_clear_latch(record: TopicGateRecord, envelope: StreamEnvelope) -> bool:
        if record.mode != "latched_terminal" or record.latched_epoch is None:
            return False
        if (
            isinstance(envelope, ResetEnvelope)
            and envelope.streamEpoch > record.latched_epoch
        ):
            return True
        return envelope.streamEpoch > record.latched_epoch

    @staticmethod
    def _should_drop(record: TopicGateRecord, envelope: StreamEnvelope) -> bool:
        if record.mode == "open":
            return False
        warming = (
            isinstance(envelope, StatusEnvelope) and envelope.slotState == "warming_up"
        )
        if record.mode == "held_silent":
            # Loop wraps must not reset host freshness during a silent loss.
            # Explicit seek/restart/teardown remain available to the operator.
            return (
                isinstance(envelope, DataEnvelope)
                or warming
                or isinstance(envelope, ResetEnvelope)
                and envelope.reason == "loop_wrap"
            )
        same_epoch = (
            record.latched_epoch is None or envelope.streamEpoch <= record.latched_epoch
        )
        return same_epoch and (
            isinstance(envelope, DataEnvelope | EndEnvelope) or warming
        )


def _default_output_id(stream_output_key: str) -> str:
    if ":" in stream_output_key:
        tail = stream_output_key.rsplit(":", 1)[-1]
        if tail:
            return tail
    return "primary"
