"""Built-in LiveSourceProvider, PlaybackGroup clock, and CaptureReplayInstance.

Capability: visualization workspace (Phase 1, C2-C, C2-H, C3-A, C3-C).
- PlaybackGroup owns ONLY a shared virtual timeline clock; each member is an
  independent CaptureReplayInstance with its own capture_id and file reader.
- Coordinated group loop_wrap advances group epoch once and synchronizes all
  group members cleanly without epoch divergence.
- Seek uses CaptureStore.block_before() (assisted by additive blocks_start index)
  with safe scanning into unindexed recording tails via backend/capture/samples.py.
"""

from __future__ import annotations

import asyncio
from collections.abc import AsyncIterator, Callable
from contextlib import suppress
from dataclasses import dataclass, field
from time import monotonic
from uuid import uuid4

from pydantic import BaseModel, ConfigDict, Field, FiniteFloat

from backend.capture.manager import CaptureManager
from backend.capture.samples import SampleRow, read_samples
from backend.visualization.contracts import (
    DataEnvelope,
    EndEnvelope,
    ReplayPositionMeta,
    ResetEnvelope,
    ResetReason,
    StatusEnvelope,
    StreamEnvelope,
)
from backend.visualization.event_bus import (
    ContiguousBatchAccumulator,
    VisualizationEventBus,
)
from backend.visualization.registry import SourceProviderDescriptor

DEFAULT_REPLAY_BATCH_SAMPLES = 32
DEFAULT_REPLAY_CHUNK_ROWS = 256
DEFAULT_REPLAY_SAMPLE_RATE = 256.0
MIN_SLEEP_SEC = 0.002


class LiveSourceParams(BaseModel):
    """Strict params model for LiveSourceProvider."""

    model_config = ConfigDict(extra="forbid", frozen=True)
    run_id: str = Field(min_length=1)


class CaptureReplayParams(BaseModel):
    """Strict params model for CaptureReplaySourceProvider."""

    model_config = ConfigDict(extra="forbid", frozen=True)
    capture_id: str = Field(min_length=1)
    start_seconds: FiniteFloat = Field(default=0.0, ge=0.0)
    end_seconds: FiniteFloat | None = Field(default=None, ge=0.0)
    loop: bool = True
    speed: FiniteFloat = Field(default=1.0, gt=0.0, le=4.0)


@dataclass
class PlaybackGroup:
    """Advancing shared virtual clock coordinating replay instances (F18)."""

    group_id: str
    loop: bool = True
    speed: float = 1.0
    paused: bool = False
    group_position_sec: float = 0.0
    stream_epoch: int = 0
    loop_epoch: int = 0
    member_ids: set[str] = field(default_factory=set)
    eof_member_ids: set[str] = field(default_factory=set)
    _anchor_pos_sec: float = 0.0
    _anchor_wall_sec: float = field(default_factory=monotonic)

    def current_position_sec(self, now: float | None = None) -> float:
        """Return the current advancing virtual timeline position in seconds."""
        if self.paused:
            self.group_position_sec = self._anchor_pos_sec
            return self._anchor_pos_sec
        wall = monotonic() if now is None else now
        elapsed_wall = max(0.0, wall - self._anchor_wall_sec)
        pos = self._anchor_pos_sec + elapsed_wall * self.speed
        self.group_position_sec = pos
        return pos

    def snapshot_anchor(self, now: float | None = None) -> float:
        """Freeze advancing position into anchor before mutating speed/pause."""
        wall = monotonic() if now is None else now
        pos = self.current_position_sec(wall)
        self._anchor_pos_sec = pos
        self._anchor_wall_sec = wall
        self.group_position_sec = pos
        return pos

    def seek_to(self, position_sec: float) -> int:
        """Jump the virtual clock to position_sec and bump stream_epoch."""
        target = max(0.0, float(position_sec))
        self._anchor_pos_sec = target
        self._anchor_wall_sec = monotonic()
        self.group_position_sec = target
        self.eof_member_ids.clear()
        return self.bump_epoch()

    def set_paused(self, paused: bool) -> None:
        self.snapshot_anchor()
        self.paused = paused

    def set_speed(self, speed: float) -> None:
        self.snapshot_anchor()
        self.speed = speed

    def bump_epoch(self) -> int:
        self.stream_epoch += 1
        return self.stream_epoch


def read_capture_chunk(  # noqa: PLR0913 -- Explicit bounded chunk window parameters.
    *,
    captures: CaptureManager,
    capture_id: str,
    byte_offset: int,
    start_seconds: float,
    end_seconds: float | None,
    max_rows: int = DEFAULT_REPLAY_CHUNK_ROWS,
) -> tuple[list[SampleRow], int, bool, float]:
    """Read <= max_rows from byte_offset; return (rows, next_offset, eof, max_el)."""
    capture = captures.get(capture_id)
    sample_file = captures.root / capture.id / "samples.ndjson"
    max_elapsed = float(capture.elapsed_seconds)
    if not sample_file.exists():
        return [], byte_offset, True, max_elapsed

    limit = max(1, max_rows)
    rows: list[SampleRow] = []
    next_offset = byte_offset
    reached_eof = True
    for pos, row in read_samples(sample_file, offset=byte_offset, allow_partial=True):
        next_offset = pos
        max_elapsed = max(max_elapsed, float(row.elapsed_seconds))
        if row.elapsed_seconds < start_seconds:
            continue
        if end_seconds is not None and row.elapsed_seconds > end_seconds:
            reached_eof = True
            break
        rows.append(row)
        if len(rows) >= limit:
            reached_eof = False
            break
    return rows, next_offset, reached_eof, max_elapsed


def load_capture_window_rows(
    *,
    captures: CaptureManager,
    capture_id: str,
    start_seconds: float,
    end_seconds: float | None,
) -> tuple[list[SampleRow], float]:
    """Read small test window; replay runtime uses bounded read_capture_chunk."""
    capture = captures.get(capture_id)
    offset = captures.store.block_before(capture.id, start_seconds)
    all_rows: list[SampleRow] = []
    max_elapsed = float(capture.elapsed_seconds)
    while True:
        chunk, next_offset, eof, seen_max = read_capture_chunk(
            captures=captures,
            capture_id=capture.id,
            byte_offset=offset,
            start_seconds=start_seconds,
            end_seconds=end_seconds,
            max_rows=DEFAULT_REPLAY_CHUNK_ROWS,
        )
        all_rows.extend(chunk)
        max_elapsed = max(max_elapsed, seen_max)
        if eof or next_offset <= offset:
            break
        offset = next_offset
    return all_rows, max_elapsed


def peek_capture_channels(captures: CaptureManager, capture_id: str) -> tuple[str, ...]:
    """Inspect first sample row to discover actual capture channel names."""
    capture = captures.get(capture_id)
    sample_file = captures.root / capture.id / "samples.ndjson"
    if not sample_file.exists():
        return ("TP9", "AF7", "AF8", "TP10")
    for _pos, row in read_samples(sample_file, offset=0, allow_partial=True):
        return tuple(row.event.channels)
    return ("TP9", "AF7", "AF8", "TP10")


class CaptureReplayInstance:
    """Independent capture reader and paced replay loop (optionally grouped)."""

    def __init__(  # noqa: PLR0913 -- Replay bounds, group link, and publisher are explicit.
        self,
        *,
        playback_id: str,
        capture_id: str,
        captures: CaptureManager,
        bus: VisualizationEventBus,
        start_seconds: float = 0.0,
        end_seconds: float | None = None,
        loop: bool = True,
        speed: float = 1.0,
        group: PlaybackGroup | None = None,
        member_offset_sec: float = 0.0,
        on_group_loop_wrap: Callable[[str, int], None] | None = None,
        batch_samples: int = DEFAULT_REPLAY_BATCH_SAMPLES,
    ) -> None:
        self.playback_id = playback_id
        self.stream_output_key = f"replay:{playback_id}"
        self.capture_id = capture_id
        self._captures = captures
        self._bus = bus
        self.start_seconds = start_seconds
        self.end_seconds = end_seconds
        self.loop = loop
        self.speed = speed
        self.paused = False
        self.group = group
        self.member_offset_sec = member_offset_sec
        self._on_group_loop_wrap = on_group_loop_wrap
        initial_pos = start_seconds
        if group is not None:
            initial_pos = max(
                start_seconds, group.current_position_sec() + member_offset_sec
            )
        self.position_sec = initial_pos
        self.stream_epoch = group.stream_epoch if group else 0
        self.loop_epoch = group.loop_epoch if group else 0
        self._batch_samples = max(1, min(batch_samples, 64))
        self._chunk_rows = DEFAULT_REPLAY_CHUNK_ROWS
        self._cancel_event = asyncio.Event()
        self._wake_event = asyncio.Event()
        self._seek_requested = False
        self._pending_reset_reason: ResetReason | None = None
        self._task: asyncio.Task[None] | None = None
        self.duration_sec = float(captures.get(capture_id).elapsed_seconds)

    @property
    def effective_loop(self) -> bool:
        return self.group.loop if self.group else self.loop

    @property
    def effective_speed(self) -> float:
        return self.group.speed if self.group else self.speed

    @property
    def effective_paused(self) -> bool:
        return self.group.paused if self.group else self.paused

    def start(self) -> None:
        if self._task is None or self._task.done():
            self._task = asyncio.create_task(self._run_loop())

    def apply_control(
        self,
        *,
        action: str,
        at_seconds: float | None = None,
        loop: bool | None = None,
        speed: float | None = None,
    ) -> None:
        """Apply play/pause/seek/restart/unlink to this replay instance."""
        if loop is not None:
            self.loop = loop
        if speed is not None:
            self.speed = speed
        if action == "pause":
            self.paused = True
            self._publish_status("paused", "paused")
        elif action == "play":
            self.paused = False
            self._wake_event.set()
        elif action == "seek":
            target = (
                self.start_seconds
                if at_seconds is None
                else max(self.start_seconds, at_seconds + self.member_offset_sec)
            )
            self._request_seek(target, "seek")
        elif action == "restart":
            self._request_seek(self.start_seconds, "seek")
        elif action == "unlink" and self.group is not None:
            self.group.member_ids.discard(self.playback_id)
            self.group.eof_member_ids.discard(self.playback_id)
            self.loop = self.group.loop
            self.speed = self.group.speed
            self.paused = self.group.paused
            self.group = None

    def sync_from_group(
        self,
        action: str,
        at_seconds: float | None = None,
        *,
        reason: ResetReason = "seek",
    ) -> None:
        """Apply a coordinated PlaybackGroup command to this member reader."""
        if self.group is None:
            return
        self.stream_epoch = self.group.stream_epoch
        self.loop_epoch = self.group.loop_epoch
        self._bus.topic(self.stream_output_key).stream_epoch = self.stream_epoch
        if action == "pause":
            self._publish_status("paused", "paused")
        elif action == "play":
            self._wake_event.set()
        elif action in {"seek", "restart", "loop_wrap"}:
            base = (
                self.start_seconds
                if action in {"restart", "loop_wrap"} or at_seconds is None
                else at_seconds
            )
            target = max(self.start_seconds, base + self.member_offset_sec)
            self._request_seek(target, reason, use_group_epoch=True)

    def _request_seek(
        self,
        target_sec: float,
        reason: ResetReason,
        *,
        use_group_epoch: bool = False,
    ) -> None:
        if not use_group_epoch:
            self.stream_epoch += 1
        self._bus.topic(self.stream_output_key).stream_epoch = self.stream_epoch
        self.position_sec = target_sec
        self._seek_requested = True
        self._pending_reset_reason = reason
        self._wake_event.set()

    def _publish_status(self, slot_state: str, reason: str) -> None:
        topic = self._bus.topic(self.stream_output_key)
        topic.publish(
            StatusEnvelope(
                streamOutputKey=self.stream_output_key,
                streamEpoch=self.stream_epoch,
                outputId="raw",
                scope="upstream_stream",
                slotState="paused" if slot_state == "paused" else "warming_up",
                reason=reason,
            )
        )

    async def stop(self) -> None:
        self._cancel_event.set()
        self._wake_event.set()
        if self._task is not None:
            self._task.cancel()
            await asyncio.gather(self._task, return_exceptions=True)
            self._task = None
        if self.group is not None:
            self.group.member_ids.discard(self.playback_id)
            self.group.eof_member_ids.discard(self.playback_id)

    def _replay_meta(self) -> ReplayPositionMeta:
        return ReplayPositionMeta(
            playbackInstanceId=self.playback_id,
            playbackGroupId=self.group.group_id if self.group else None,
            playbackPositionSec=max(0.0, self.position_sec),
            loopEpoch=self.loop_epoch,
            speed=self.effective_speed,
            paused=self.effective_paused,
        )

    async def _wait_for_wake(self) -> None:
        """Wait for seek/play without clearing an already-pending seek wakeup."""
        if self._seek_requested or self._cancel_event.is_set():
            return
        self._wake_event.clear()
        if self._seek_requested or self._cancel_event.is_set():
            return
        await self._wake_event.wait()

    async def _sleep_interruptible(self, delay_sec: float) -> None:
        if delay_sec <= 0.0 or self._seek_requested or self._cancel_event.is_set():
            return
        self._wake_event.clear()
        if self._seek_requested or self._cancel_event.is_set():
            return
        with suppress(TimeoutError):
            await asyncio.wait_for(self._wake_event.wait(), timeout=delay_sec)

    async def _pace_frame(
        self,
        *,
        frame_first_elapsed: float,
        frame_last_elapsed: float,
        prev_emitted_elapsed: float | None,
        sample_count: int,
    ) -> None:
        """Pace replay against PlaybackGroup clock or signal/elapsed delta (F18/F33)."""
        signal_delta_sec = sample_count / DEFAULT_REPLAY_SAMPLE_RATE
        if self.group is not None:
            target_group_pos = frame_last_elapsed - self.member_offset_sec
            current_group_pos = self.group.current_position_sec()
            delta_virtual = target_group_pos - current_group_pos
            if delta_virtual > 0.0:
                await self._sleep_interruptible(
                    max(MIN_SLEEP_SEC, delta_virtual / self.effective_speed)
                )
            else:
                await self._sleep_interruptible(MIN_SLEEP_SEC)
            return

        if (
            prev_emitted_elapsed is not None
            and frame_last_elapsed > prev_emitted_elapsed
        ):
            elapsed_delta = frame_last_elapsed - prev_emitted_elapsed
        elif frame_last_elapsed > frame_first_elapsed:
            elapsed_delta = frame_last_elapsed - frame_first_elapsed
        else:
            elapsed_delta = signal_delta_sec
        # F33: Never burst faster than the signal's own sample-clock duration
        # (prevents compressed wall-clock recordings / BLE bursts from flooding
        # bounded DSP mailboxes into repeated viz_queue_drop / gapped resets).
        delta_sec = max(elapsed_delta, signal_delta_sec)
        await self._sleep_interruptible(
            max(MIN_SLEEP_SEC, delta_sec / self.effective_speed)
        )

    async def _run_loop(self) -> None:  # noqa: C901, PLR0912, PLR0915 -- Replay state machine loop.
        topic = self._bus.topic(self.stream_output_key)
        acc = ContiguousBatchAccumulator(
            stream_output_key=self.stream_output_key,
            producer_id="source:capture_replay",
            producer_version="1.0.0",
            elapsed_origin="capture_start",
            batch_size=self._batch_samples,
            capture_id=self.capture_id,
        )
        while not self._cancel_event.is_set():
            if self._seek_requested:
                reason = self._pending_reset_reason or "seek"
                self._seek_requested = False
                self._pending_reset_reason = None
                acc.reset_history()
                topic.publish(
                    ResetEnvelope(
                        streamOutputKey=self.stream_output_key,
                        streamEpoch=self.stream_epoch,
                        scope="upstream_stream",
                        reason=reason,
                        loopEpoch=self.loop_epoch,
                        playbackPositionSec=self.position_sec,
                    )
                )

            read_epoch = self.stream_epoch
            cursor_start_sec = self.position_sec
            byte_offset = await asyncio.to_thread(
                self._captures.store.block_before, self.capture_id, cursor_start_sec
            )
            if self._cancel_event.is_set():
                return
            if self._seek_requested or read_epoch != self.stream_epoch:
                continue

            interrupted = False
            any_rows_emitted = False
            last_sequence: int | None = None
            prev_emitted_elapsed: float | None = None

            while not self._cancel_event.is_set():
                chunk, next_offset, reached_eof, max_elapsed = await asyncio.to_thread(
                    read_capture_chunk,
                    captures=self._captures,
                    capture_id=self.capture_id,
                    byte_offset=byte_offset,
                    start_seconds=cursor_start_sec,
                    end_seconds=self.end_seconds,
                    max_rows=self._chunk_rows,
                )
                if self._cancel_event.is_set():
                    return
                if self._seek_requested or read_epoch != self.stream_epoch:
                    interrupted = True
                    break
                self.duration_sec = max(self.duration_sec, max_elapsed)
                byte_offset = next_offset

                for row in chunk:
                    if self._cancel_event.is_set():
                        return
                    while self.effective_paused and not self._cancel_event.is_set():
                        if self._seek_requested:
                            break
                        await self._wait_for_wake()
                    if self._seek_requested or read_epoch != self.stream_epoch:
                        interrupted = True
                        break
                    any_rows_emitted = True
                    last_sequence = row.event.sequence
                    self.position_sec = float(row.elapsed_seconds)
                    frames = acc.push_sample(
                        sequence=row.event.sequence,
                        timestamp_us=row.event.timestamp_us,
                        timestamp_source=row.event.timestamp_source,
                        elapsed_sec=float(row.elapsed_seconds),
                        channels=tuple(row.event.channels),
                        values=tuple(float(v) for v in row.event.values),
                        stream_epoch=read_epoch,
                        replay=self._replay_meta(),
                    )
                    for frame in frames:
                        await self._pace_frame(
                            frame_first_elapsed=frame.elapsedSecs[0],
                            frame_last_elapsed=frame.elapsedSecs[-1],
                            prev_emitted_elapsed=prev_emitted_elapsed,
                            sample_count=len(frame.samples),
                        )
                        if self._cancel_event.is_set():
                            return
                        if self._seek_requested or read_epoch != self.stream_epoch:
                            interrupted = True
                            break
                        prev_emitted_elapsed = frame.elapsedSecs[-1]
                        topic.publish(
                            DataEnvelope(
                                streamOutputKey=self.stream_output_key,
                                streamEpoch=read_epoch,
                                outputId="raw",
                                payload=frame,
                            )
                        )
                    if interrupted:
                        break

                if interrupted or reached_eof:
                    break

            if interrupted or self._seek_requested or read_epoch != self.stream_epoch:
                continue

            tail = acc.flush(read_epoch)
            if tail is not None:
                await self._pace_frame(
                    frame_first_elapsed=tail.elapsedSecs[0],
                    frame_last_elapsed=tail.elapsedSecs[-1],
                    prev_emitted_elapsed=prev_emitted_elapsed,
                    sample_count=len(tail.samples),
                )
                if self._cancel_event.is_set():
                    return
                if self._seek_requested or read_epoch != self.stream_epoch:
                    continue
                topic.publish(
                    DataEnvelope(
                        streamOutputKey=self.stream_output_key,
                        streamEpoch=read_epoch,
                        outputId="raw",
                        payload=tail,
                    )
                )

            if not any_rows_emitted and self.group is None:
                topic.publish(
                    EndEnvelope(
                        streamOutputKey=self.stream_output_key,
                        streamEpoch=self.stream_epoch,
                        reason="capture_eof",
                    )
                )
                await self._wait_for_wake()
                continue

            if self.effective_loop:
                if self.group is not None and self._on_group_loop_wrap is not None:
                    self.group.eof_member_ids.add(self.playback_id)
                    if self.group.member_ids <= self.group.eof_member_ids:
                        self._on_group_loop_wrap(self.group.group_id, self.loop_epoch)
                    else:
                        topic.publish(
                            StatusEnvelope(
                                streamOutputKey=self.stream_output_key,
                                streamEpoch=read_epoch,
                                outputId="raw",
                                scope="upstream_stream",
                                slotState="ended",
                                reason="member_eof_waiting_group",
                            )
                        )
                        await self._wait_for_wake()
                else:
                    self.loop_epoch += 1
                    self._request_seek(self.start_seconds, "loop_wrap")
            else:
                topic.publish(
                    EndEnvelope(
                        streamOutputKey=self.stream_output_key,
                        streamEpoch=read_epoch,
                        reason="capture_eof",
                        finalSequence=last_sequence,
                    )
                )
                await self._wait_for_wake()


class LiveSourceProvider:
    """Registered SourceProvider for active AcquisitionService live EEG."""

    source_kind = "live"
    version = "1.0.0"
    params_model = LiveSourceParams

    def __init__(self, bus: VisualizationEventBus) -> None:
        self._bus = bus

    def describe(self) -> SourceProviderDescriptor:
        return SourceProviderDescriptor(
            source_kind=self.source_kind,
            version=self.version,
            display_name="Live EEG Stream",
            output_kind="time_series",
            units="uV",
        )

    async def open_stream(
        self,
        params: BaseModel,
        cancel_event: asyncio.Event,
    ) -> AsyncIterator[StreamEnvelope]:
        if not isinstance(params, LiveSourceParams):
            raise TypeError("LiveSourceProvider requires LiveSourceParams.")
        key = f"live:{params.run_id}"
        topic = self._bus.topic(key)
        sub = topic.subscribe()
        try:
            while not cancel_event.is_set():
                get_task = asyncio.create_task(sub.queue.get())
                cancel_task = asyncio.create_task(cancel_event.wait())
                done, pending = await asyncio.wait(
                    {get_task, cancel_task},
                    return_when=asyncio.FIRST_COMPLETED,
                )
                for task in pending:
                    task.cancel()
                    with suppress(asyncio.CancelledError):
                        await task
                if cancel_task in done:
                    return
                envelope = get_task.result()
                yield envelope
                if isinstance(envelope, EndEnvelope):
                    return
        finally:
            topic.unsubscribe(sub.id)


class CaptureReplaySourceProvider:
    """Registered SourceProvider for saved capture replay."""

    source_kind = "capture_replay"
    version = "1.0.0"
    params_model = CaptureReplayParams

    def __init__(
        self,
        captures: CaptureManager,
        bus: VisualizationEventBus,
        *,
        on_register_instance: Callable[[CaptureReplayInstance], None] | None = None,
    ) -> None:
        self._captures = captures
        self._bus = bus
        self._on_register = on_register_instance

    def describe(self) -> SourceProviderDescriptor:
        return SourceProviderDescriptor(
            source_kind=self.source_kind,
            version=self.version,
            display_name="Saved Capture Replay",
            output_kind="time_series",
            units="uV",
        )

    async def open_stream(
        self,
        params: BaseModel,
        cancel_event: asyncio.Event,
    ) -> AsyncIterator[StreamEnvelope]:
        if not isinstance(params, CaptureReplayParams):
            raise TypeError("CaptureReplaySourceProvider requires CaptureReplayParams.")
        instance = CaptureReplayInstance(
            playback_id=uuid4().hex,
            capture_id=params.capture_id,
            captures=self._captures,
            bus=self._bus,
            start_seconds=float(params.start_seconds),
            end_seconds=(
                float(params.end_seconds) if params.end_seconds is not None else None
            ),
            loop=params.loop,
            speed=float(params.speed),
        )
        if self._on_register is not None:
            self._on_register(instance)
        topic = self._bus.topic(instance.stream_output_key)
        sub = topic.subscribe()
        instance.start()
        try:
            while not cancel_event.is_set():
                get_task = asyncio.create_task(sub.queue.get())
                cancel_task = asyncio.create_task(cancel_event.wait())
                done, pending = await asyncio.wait(
                    {get_task, cancel_task},
                    return_when=asyncio.FIRST_COMPLETED,
                )
                for task in pending:
                    task.cancel()
                    with suppress(asyncio.CancelledError):
                        await task
                if cancel_task in done:
                    return
                yield get_task.result()
        finally:
            topic.unsubscribe(sub.id)
            await instance.stop()
            self._bus.remove_topic(instance.stream_output_key)
