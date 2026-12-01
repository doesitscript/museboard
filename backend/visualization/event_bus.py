"""Bounded non-blocking visualization pub/sub with isolated slow-subscriber drops.

Capability: visualization workspace (Phase 1, C2-B, C3-C).
- Contiguous batching (1 <= N <= 64) splits immediately before any discontinuity.
- Slow WebSocket subscriber backpressure increments ONLY that subscriber's
  subscriberDropCount and emits scope="subscriber_ws" status/reset without
  bumping upstream streamEpoch or affecting healthy sibling subscribers.
"""

from __future__ import annotations

import asyncio
from collections import deque
from collections.abc import Callable
from contextlib import suppress
from dataclasses import dataclass, field
from time import monotonic
from typing import Literal
from uuid import uuid4

from backend.acquisition.protocol import EegEvent
from backend.visualization.contracts import (
    DEFAULT_SAMPLE_RATE_HZ,
    MAX_BATCH_SAMPLES,
    ChannelMeta,
    DataEnvelope,
    DerivationProvenance,
    ElapsedOrigin,
    EndEnvelope,
    ReplayPositionMeta,
    ResetEnvelope,
    SourceDiscontinuityReason,
    StatusEnvelope,
    StreamEnvelope,
    TimeSeriesFrame,
    TimestampSource,
    canonical_sha256,
)

ARRIVAL_GAP_SECONDS = 1.0
TICK_US = 1_000_000.0 / DEFAULT_SAMPLE_RATE_HZ
DEFAULT_SUBSCRIBER_QUEUE_SIZE = 64
DEFAULT_LIVE_BATCH_SIZE = 16
DEFAULT_LIVE_INGEST_MAXSIZE = 1024
_CONSUMER_SLICE_LIMIT = 64


@dataclass(frozen=True)
class SampleTimingPoint:
    """Compact sample timing/layout snapshot for discontinuity classification."""

    channels: tuple[str, ...]
    timestamp_us: int
    timestamp_source: TimestampSource
    elapsed_sec: float


def detect_discontinuity(
    previous: SampleTimingPoint,
    current: SampleTimingPoint,
    *,
    sample_rate_hz: float = DEFAULT_SAMPLE_RATE_HZ,
) -> tuple[SourceDiscontinuityReason, float]:
    """Classify discontinuity between consecutive samples matching spectral.py rules."""
    if previous.channels != current.channels:
        return "channel_layout_change", max(
            0.0, current.elapsed_sec - previous.elapsed_sec
        )
    host_gap = current.elapsed_sec - previous.elapsed_sec
    if host_gap > ARRIVAL_GAP_SECONDS:
        return "host_arrival_gap", host_gap
    tick_us = 1_000_000.0 / sample_rate_hz
    delta_us = current.timestamp_us - previous.timestamp_us
    tolerance = 1.0 if current.timestamp_source == "sample-relative" else tick_us / 4.0
    if previous.timestamp_source != current.timestamp_source or not (
        tick_us - tolerance <= delta_us <= tick_us + tolerance
    ):
        return "sample_clock_discontinuity", max(0.0, host_gap)
    return "none", 0.0


@dataclass
class ContiguousBatchAccumulator:
    """Collect contiguous samples up to batch_size (<= 64), splitting on breaks."""

    stream_output_key: str
    producer_id: str
    producer_version: str
    elapsed_origin: ElapsedOrigin
    sample_rate_hz: float = DEFAULT_SAMPLE_RATE_HZ
    batch_size: int = DEFAULT_LIVE_BATCH_SIZE
    source_run_id: str | None = None
    capture_id: str | None = None
    _last_channels: tuple[str, ...] | None = None
    _last_ts_us: int = 0
    _last_ts_source: TimestampSource = "sample-relative"
    _last_elapsed: float = 0.0
    _pending_channels: tuple[str, ...] = ()
    _pending_ts_source: TimestampSource = "sample-relative"
    _pending_seqs: list[int] = field(default_factory=list)
    _pending_ts: list[int] = field(default_factory=list)
    _pending_elapsed: list[float] = field(default_factory=list)
    _pending_samples: list[tuple[float, ...]] = field(default_factory=list)
    _pending_discontinuity: SourceDiscontinuityReason = "none"
    _pending_gap_sec: float = 0.0
    _pending_transport_drops: int = 0
    _pending_replay: ReplayPositionMeta | None = None

    def __post_init__(self) -> None:
        self.batch_size = max(1, min(self.batch_size, MAX_BATCH_SAMPLES))

    def reset_history(self) -> None:
        """Clear pending samples and continuity tracking on seek/wrap/restart."""
        self._last_channels = None
        self._clear_pending()

    def push_sample(  # noqa: PLR0913 -- Per-sample coordinates must remain explicit.
        self,
        *,
        sequence: int,
        timestamp_us: int,
        timestamp_source: TimestampSource,
        elapsed_sec: float,
        channels: tuple[str, ...],
        values: tuple[float, ...],
        stream_epoch: int,
        replay: ReplayPositionMeta | None = None,
        transport_drops: int = 0,
    ) -> list[TimeSeriesFrame]:
        """Accept one sample; return 0, 1, or 2 contiguous TimeSeriesFrames."""
        emitted: list[TimeSeriesFrame] = []
        discontinuity: SourceDiscontinuityReason = "none"
        gap_sec = 0.0
        if transport_drops > 0 and self._pending_samples:
            emitted.append(self._build_frame(stream_epoch))
        if self._last_channels is not None:
            discontinuity, gap_sec = detect_discontinuity(
                SampleTimingPoint(
                    channels=self._last_channels,
                    timestamp_us=self._last_ts_us,
                    timestamp_source=self._last_ts_source,
                    elapsed_sec=self._last_elapsed,
                ),
                SampleTimingPoint(
                    channels=channels,
                    timestamp_us=timestamp_us,
                    timestamp_source=timestamp_source,
                    elapsed_sec=elapsed_sec,
                ),
                sample_rate_hz=self.sample_rate_hz,
            )
            if discontinuity != "none" and self._pending_samples:
                emitted.append(self._build_frame(stream_epoch))

        if not self._pending_samples:
            self._pending_channels = channels
            self._pending_ts_source = timestamp_source
            self._pending_discontinuity = discontinuity
            self._pending_gap_sec = gap_sec
            self._pending_transport_drops = max(0, transport_drops)
            self._pending_replay = replay

        self._pending_seqs.append(sequence)
        self._pending_ts.append(timestamp_us)
        self._pending_elapsed.append(elapsed_sec)
        self._pending_samples.append(values)

        self._last_channels = channels
        self._last_ts_us = timestamp_us
        self._last_ts_source = timestamp_source
        self._last_elapsed = elapsed_sec

        if len(self._pending_samples) >= self.batch_size:
            emitted.append(self._build_frame(stream_epoch))
        return emitted

    def flush(self, stream_epoch: int) -> TimeSeriesFrame | None:
        """Emit any remaining buffered contiguous samples."""
        if not self._pending_samples:
            return None
        return self._build_frame(stream_epoch)

    def _clear_pending(self) -> None:
        self._pending_channels = ()
        self._pending_seqs = []
        self._pending_ts = []
        self._pending_elapsed = []
        self._pending_samples = []
        self._pending_discontinuity = "none"
        self._pending_gap_sec = 0.0
        self._pending_transport_drops = 0
        self._pending_replay = None

    def _build_frame(self, stream_epoch: int) -> TimeSeriesFrame:
        channel_meta = tuple(
            ChannelMeta(
                channelId=name,
                label=name,
                units="uV",
                aggregationKind="single_channel",
            )
            for name in self._pending_channels
        )
        provenance = DerivationProvenance(
            streamOutputKey=self.stream_output_key,
            producerId=self.producer_id,
            producerVersion=self.producer_version,
            sourceRunId=self.source_run_id,
            captureId=self.capture_id,
            inputOutputKeys=(),
            paramsHash=canonical_sha256({"sample_rate_hz": self.sample_rate_hz}),
        )
        frame = TimeSeriesFrame(
            domain="raw_signal",
            streamEpoch=stream_epoch,
            provenance=provenance,
            sampleRateHz=self.sample_rate_hz,
            timestampSource=self._pending_ts_source,
            elapsedOrigin=self.elapsed_origin,
            replay=self._pending_replay,
            discontinuityBeforeFirstSample=self._pending_discontinuity,
            gapDurationBeforeFirstSampleSec=self._pending_gap_sec,
            vizTransportDropCountBeforeBatch=self._pending_transport_drops,
            channels=channel_meta,
            sampleSequences=tuple(self._pending_seqs),
            sampleTimestampsUs=tuple(self._pending_ts),
            elapsedSecs=tuple(self._pending_elapsed),
            samples=tuple(self._pending_samples),
        )
        self._clear_pending()
        return frame


class IsolatedSubscriber:
    """One bounded subscriber queue with subscriber-local drop isolation (C3-C)."""

    def __init__(
        self,
        stream_output_key: str,
        *,
        outputs: frozenset[str] | None = None,
        maxsize: int = DEFAULT_SUBSCRIBER_QUEUE_SIZE,
    ) -> None:
        self.id = uuid4().hex
        self.stream_output_key = stream_output_key
        self.outputs = outputs
        self.queue: asyncio.Queue[StreamEnvelope] = asyncio.Queue(maxsize=maxsize)
        self.subscriber_drop_count = 0
        self._closed = False

    def accepts(self, envelope: StreamEnvelope) -> bool:
        if self.outputs is None:
            return True
        if isinstance(envelope, DataEnvelope | StatusEnvelope):
            return envelope.outputId in self.outputs
        return True

    def offer(self, envelope: StreamEnvelope) -> None:
        """Non-blocking publish; overflow isolates subscriber_ws drops."""
        if self._closed or not self.accepts(envelope):
            return
        try:
            self.queue.put_nowait(envelope)
            return
        except asyncio.QueueFull:
            pass
        # Drop oldest queued item so slow subscriber never blocks siblings.
        with suppress(asyncio.QueueEmpty):
            self.queue.get_nowait()
        self.subscriber_drop_count += 1
        # Make space for isolated subscriber_ws reset notice on data overflow.
        if isinstance(envelope, DataEnvelope):
            notice = ResetEnvelope(
                streamOutputKey=envelope.streamOutputKey,
                streamEpoch=envelope.streamEpoch,
                scope="subscriber_ws",
                reason="viz_queue_drop",
                subscriberDropCount=self.subscriber_drop_count,
            )
            with suppress(asyncio.QueueFull):
                self.queue.put_nowait(notice)
            return
        with suppress(asyncio.QueueFull):
            self.queue.put_nowait(envelope)

    def close(self) -> None:
        self._closed = True


class StreamTopic:
    """In-memory pub/sub topic for one streamOutputKey with isolated subscribers."""

    def __init__(self, stream_output_key: str) -> None:
        self.stream_output_key = stream_output_key
        self.stream_epoch = 0
        self.slot_state: str = "warming_up"
        self._subscribers: dict[str, IsolatedSubscriber] = {}
        self._internal_callbacks: dict[str, Callable[[StreamEnvelope], None]] = {}

    def subscribe(
        self,
        *,
        outputs: frozenset[str] | None = None,
        maxsize: int = DEFAULT_SUBSCRIBER_QUEUE_SIZE,
    ) -> IsolatedSubscriber:
        sub = IsolatedSubscriber(
            self.stream_output_key, outputs=outputs, maxsize=maxsize
        )
        self._subscribers[sub.id] = sub
        return sub

    def unsubscribe(self, subscriber_id: str) -> None:
        sub = self._subscribers.pop(subscriber_id, None)
        if sub is not None:
            sub.close()

    def add_internal_listener(self, callback: Callable[[StreamEnvelope], None]) -> str:
        listener_id = uuid4().hex
        self._internal_callbacks[listener_id] = callback
        return listener_id

    def remove_internal_listener(self, listener_id: str) -> None:
        self._internal_callbacks.pop(listener_id, None)

    def publish(self, envelope: StreamEnvelope) -> None:
        self.stream_epoch = envelope.streamEpoch
        if isinstance(envelope, DataEnvelope):
            self.slot_state = "ready"
        elif isinstance(envelope, StatusEnvelope):
            self.slot_state = envelope.slotState
        elif isinstance(envelope, EndEnvelope):
            self.slot_state = "ended"
        for sub in tuple(self._subscribers.values()):
            sub.offer(envelope)
        for callback in tuple(self._internal_callbacks.values()):
            with suppress(Exception):
                callback(envelope)


@dataclass(frozen=True, slots=True)
class _LiveIngestItem:
    kind: Literal["sample", "end"]
    run_id: str
    arrival_sec: float
    event: EegEvent | None = None


class VisualizationEventBus:
    """Bounded enqueue-only bridge from AcquisitionService live EEG to viz topics.

    F15: offer_live_eeg() and end_live_session() only push to a bounded deque and
    signal an asyncio.Event; batch construction, topic publishing, and internal
    listener fan-out execute strictly on the bus's owned consumer task.
    """

    def __init__(
        self,
        *,
        live_batch_size: int = DEFAULT_LIVE_BATCH_SIZE,
        live_ingest_maxsize: int = DEFAULT_LIVE_INGEST_MAXSIZE,
    ) -> None:
        self._live_batch_size = max(1, min(live_batch_size, MAX_BATCH_SAMPLES))
        self._live_ingest_maxsize = max(1, live_ingest_maxsize)
        self._topics: dict[str, StreamTopic] = {}
        self._live_origins: dict[str, float] = {}
        self._live_accumulators: dict[str, ContiguousBatchAccumulator] = {}
        self._live_channels: dict[str, tuple[str, ...]] = {}
        self._active_run_id: str | None = None
        self._live_queue: deque[_LiveIngestItem] = deque()
        self._live_ingest_drops: dict[str, int] = {}
        self.live_ingest_drop_count = 0
        self._wake_event: asyncio.Event | None = None
        self._idle_event: asyncio.Event | None = None
        self._consumer_task: asyncio.Task[None] | None = None
        self._processing = False
        self._closed = False

    @property
    def active_run_id(self) -> str | None:
        return self._active_run_id

    def live_channels(self, run_id: str) -> tuple[str, ...]:
        return self._live_channels.get(run_id, ("TP9", "AF7", "AF8", "TP10"))

    def topic(self, stream_output_key: str) -> StreamTopic:
        existing = self._topics.get(stream_output_key)
        if existing is None:
            existing = StreamTopic(stream_output_key)
            self._topics[stream_output_key] = existing
        return existing

    def has_topic(self, stream_output_key: str) -> bool:
        return stream_output_key in self._topics

    def remove_topic(self, stream_output_key: str) -> None:
        self._topics.pop(stream_output_key, None)

    def start(self) -> None:
        """Start the owned live-ingest consumer task on the running event loop."""
        if self._closed:
            return
        if self._consumer_task is not None and not self._consumer_task.done():
            return
        try:
            loop = asyncio.get_running_loop()
        except RuntimeError:
            return
        if self._wake_event is None:
            self._wake_event = asyncio.Event()
        if self._idle_event is None:
            self._idle_event = asyncio.Event()
        if not self._live_queue and not self._processing:
            self._idle_event.set()
        else:
            self._idle_event.clear()
            self._wake_event.set()
        self._consumer_task = loop.create_task(
            self._run_live_consumer(), name="museboard-viz-live-consumer"
        )

    async def drain_live(self, *, timeout: float = 5.0) -> None:
        """Wait until all currently queued live samples/ends have been processed."""
        self.start()
        if not self._live_queue and not self._processing:
            return
        if self._idle_event is None:
            return
        await asyncio.wait_for(self._idle_event.wait(), timeout=timeout)

    async def close(self) -> None:
        """Stop accepting live items and cancel the owned consumer task cleanly."""
        self._closed = True
        task = self._consumer_task
        self._consumer_task = None
        if task is not None and not task.done():
            task.cancel()
            with suppress(asyncio.CancelledError):
                await task
        self._live_queue.clear()
        self._processing = False
        if self._idle_event is not None:
            self._idle_event.set()

    def _drop_oldest_sample_locked(self) -> None:
        """Drop the oldest sample item when bounded ingest queue is saturated."""
        dropped_run: str | None = None
        for idx, item in enumerate(self._live_queue):
            if item.kind == "sample":
                del self._live_queue[idx]
                dropped_run = item.run_id
                break
        else:
            if self._live_queue:
                dropped = self._live_queue.popleft()
                dropped_run = dropped.run_id
        if dropped_run is not None:
            self._live_ingest_drops[dropped_run] = (
                self._live_ingest_drops.get(dropped_run, 0) + 1
            )
            self.live_ingest_drop_count += 1

    def offer_live_eeg(self, run_id: str, event: EegEvent) -> None:
        """Strictly O(1) bounded enqueue hook for AcquisitionService (F15)."""
        if self._closed:
            return
        self._active_run_id = run_id
        self._live_channels[run_id] = tuple(event.channels)
        if len(self._live_queue) >= self._live_ingest_maxsize:
            self._drop_oldest_sample_locked()
        self._live_queue.append(
            _LiveIngestItem(
                kind="sample",
                run_id=run_id,
                arrival_sec=monotonic(),
                event=event,
            )
        )
        if self._idle_event is not None:
            self._idle_event.clear()
        if self._wake_event is not None:
            self._wake_event.set()

    def end_live_session(self, run_id: str) -> None:
        """Enqueue a session-end sentinel so flush + EndEnvelope stay FIFO-ordered."""
        if self._closed:
            return
        if len(self._live_queue) >= self._live_ingest_maxsize:
            self._drop_oldest_sample_locked()
        self._live_queue.append(
            _LiveIngestItem(
                kind="end",
                run_id=run_id,
                arrival_sec=monotonic(),
            )
        )
        if self._idle_event is not None:
            self._idle_event.clear()
        if self._wake_event is not None:
            self._wake_event.set()

    async def _run_live_consumer(self) -> None:
        if self._wake_event is None or self._idle_event is None:
            return
        while not self._closed:
            if not self._live_queue:
                self._processing = False
                self._idle_event.set()
                self._wake_event.clear()
                await self._wake_event.wait()
                continue
            self._processing = True
            self._idle_event.clear()
            processed = 0
            while self._live_queue and processed < _CONSUMER_SLICE_LIMIT:
                item = self._live_queue.popleft()
                if item.kind == "sample" and item.event is not None:
                    self._process_live_sample(item.run_id, item.event, item.arrival_sec)
                elif item.kind == "end":
                    self._process_live_end(item.run_id)
                processed += 1
            await asyncio.sleep(0)

    def _process_live_sample(
        self, run_id: str, event: EegEvent, arrival_sec: float
    ) -> None:
        key = f"live:{run_id}"
        origin = self._live_origins.setdefault(run_id, arrival_sec)
        elapsed_sec = max(0.0, arrival_sec - origin)
        channels = tuple(event.channels)
        self._live_channels[run_id] = channels
        acc = self._live_accumulators.get(run_id)
        if acc is None:
            acc = ContiguousBatchAccumulator(
                stream_output_key=key,
                producer_id="source:live",
                producer_version="1.0.0",
                elapsed_origin="live_session_start",
                batch_size=self._live_batch_size,
                source_run_id=run_id,
            )
            self._live_accumulators[run_id] = acc
        topic = self.topic(key)
        drops = self._live_ingest_drops.pop(run_id, 0)
        if drops > 0:
            topic.publish(
                ResetEnvelope(
                    streamOutputKey=key,
                    streamEpoch=topic.stream_epoch,
                    scope="upstream_stream",
                    reason="viz_queue_drop",
                )
            )
        frames = acc.push_sample(
            sequence=event.sequence,
            timestamp_us=event.timestamp_us,
            timestamp_source=event.timestamp_source,
            elapsed_sec=elapsed_sec,
            channels=channels,
            values=tuple(float(v) for v in event.values),
            stream_epoch=topic.stream_epoch,
            transport_drops=drops,
        )
        for frame in frames:
            topic.publish(
                DataEnvelope(
                    streamOutputKey=key,
                    streamEpoch=frame.streamEpoch,
                    outputId="raw",
                    payload=frame,
                )
            )

    def flush_live(self, run_id: str) -> None:
        """Flush buffered samples for a live run (used on session end or tests)."""
        acc = self._live_accumulators.get(run_id)
        key = f"live:{run_id}"
        if acc is None or key not in self._topics:
            return
        topic = self._topics[key]
        frame = acc.flush(topic.stream_epoch)
        if frame is not None:
            topic.publish(
                DataEnvelope(
                    streamOutputKey=key,
                    streamEpoch=frame.streamEpoch,
                    outputId="raw",
                    payload=frame,
                )
            )

    def _process_live_end(self, run_id: str) -> None:
        self.flush_live(run_id)
        key = f"live:{run_id}"
        if key in self._topics:
            topic = self._topics[key]
            topic.publish(
                EndEnvelope(
                    streamOutputKey=key,
                    streamEpoch=topic.stream_epoch,
                    reason="live_session_ended",
                )
            )
            self.remove_topic(key)
        self._live_accumulators.pop(run_id, None)
        self._live_origins.pop(run_id, None)
        self._live_channels.pop(run_id, None)
        self._live_ingest_drops.pop(run_id, None)
        if self._active_run_id == run_id:
            self._active_run_id = None
