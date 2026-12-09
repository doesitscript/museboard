"""Bounded off-loop DSP worker pool with per-processor admission mailboxes.

Capability: visualization workspace (Phase 1, C2-D, C2-E, C3-C).
Enforces:
- max_pending = 4 batches per processor instance
- 1 in-flight job per stateful processor (strict FIFO, zero cross-thread races)
- max_global_pending = 32 across all processors (exact slot accounting)
- Overflow drops queued mailbox, increments processor_drop_count, bumps
  processor_epoch, and emits ResetEnvelope(reason="viz_queue_drop")
- Reset/close while a job is in-flight are deferred safely until the prior worker
  finishes, preventing concurrent mutation of processor state.
- Obsolete completions whose (processor_epoch, dependency_epochs) no longer
  match the instance are silently discarded on the event loop.
"""

from __future__ import annotations

import asyncio
from collections import deque
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass

from backend.visualization.contracts import (
    DataEnvelope,
    EndEnvelope,
    RelationalMetricsFrame,
    ResetEnvelope,
    ResetReason,
    SignedSpectralDeltaFrame,
    SlotState,
    StatusEnvelope,
    StreamEnvelope,
    TypedSignalFrame,
)
from backend.visualization.registry import TransformProcessor

MAX_PENDING_PER_PROCESSOR = 4
MAX_GLOBAL_PENDING = 32
DEFAULT_WORKER_THREADS = 2


@dataclass(frozen=True)
class _QueuedBatch:
    slot_id: str
    frame: TypedSignalFrame | None
    submitted_processor_epoch: int
    submitted_dependency_epochs: tuple[tuple[str, int], ...]
    is_slot_end: bool = False
    admission_seq: int = 0


class BoundedProcessorRunner:
    """Manages one stateful TransformProcessor with bounded mailbox and epoch checks."""

    def __init__(  # noqa: PLR0913 -- Explicit bounded-queue controls & callbacks.
        self,
        *,
        stream_output_key: str,
        output_ids: tuple[str, ...] = ("psd",),
        processor: TransformProcessor,
        pool: DspWorkerPool,
        publish: Callable[[StreamEnvelope], None],
        max_pending: int = MAX_PENDING_PER_PROCESSOR,
    ) -> None:
        self.stream_output_key = stream_output_key
        self._output_ids = output_ids
        self._processor = processor
        self._pool = pool
        self._publish = publish
        self._max_pending = max(1, max_pending)
        self._mailbox: deque[_QueuedBatch] = deque()
        # F29 / C23-C: Bounded per-slot terminal map (<= input slot count) keyed
        # by slot_id -> (admission_seq, processor_epoch, dep_epochs) so later or
        # sustained traffic on another slot can never overtake or starve EOF.
        self._pending_slot_ends: dict[
            str, tuple[int, int, tuple[tuple[str, int], ...]]
        ] = {}
        self._admission_seq = 0
        self._in_flight = False
        self._closed = False
        self._close_pending = False
        self._pending_reset: ResetReason | None = None
        self.processor_epoch = 0
        self.processor_drop_count = 0
        self.dependency_epochs: dict[str, int] = {}

    @property
    def pending_count(self) -> int:
        return len(self._mailbox)

    def _dep_snapshot(self) -> tuple[tuple[str, int], ...]:
        return tuple(sorted(self.dependency_epochs.items()))

    def _request_processor_reset(self, reason: ResetReason) -> None:
        """Reset processor immediately if idle, or defer until in-flight job ends."""
        if self._in_flight:
            self._pending_reset = reason
        else:
            self._processor.reset(reason)

    def _emit_status_all(
        self,
        slot_state: SlotState,
        reason: str,
        *,
        detail: str | None = None,
    ) -> None:
        for out_id in self._output_ids:
            self._publish(
                StatusEnvelope(
                    streamOutputKey=self.stream_output_key,
                    streamEpoch=self.processor_epoch,
                    outputId=out_id,
                    scope="upstream_stream",
                    slotState=slot_state,
                    reason=reason,
                    processorDropCount=self.processor_drop_count,
                    detail=detail,
                )
            )

    def on_upstream_envelope(self, slot_id: str, envelope: StreamEnvelope) -> None:
        """Consume an upstream StreamEnvelope on the event loop."""
        if self._closed:
            return
        if isinstance(envelope, ResetEnvelope):
            if envelope.scope == "upstream_stream":
                self.bump_dependency_epoch(
                    slot_id,
                    envelope.streamEpoch,
                    envelope.reason,
                    loop_epoch=envelope.loopEpoch,
                    playback_position_sec=envelope.playbackPositionSec,
                )
            return
        if isinstance(envelope, EndEnvelope):
            prev_dep = self.dependency_epochs.get(slot_id)
            if prev_dep is not None and envelope.streamEpoch < prev_dep:
                return
            if prev_dep is None:
                self.dependency_epochs[slot_id] = envelope.streamEpoch
            # F29 / C23-C: Retain terminal marker per slot with admission order.
            self._admission_seq += 1
            self._pending_slot_ends[slot_id] = (
                self._admission_seq,
                self.processor_epoch,
                self._dep_snapshot(),
            )
            self._schedule_next()
            return
        if isinstance(envelope, DataEnvelope):
            prev_dep = self.dependency_epochs.get(slot_id)
            if prev_dep is not None and envelope.streamEpoch < prev_dep:
                return
            if prev_dep is not None and envelope.streamEpoch > prev_dep:
                self.bump_dependency_epoch(
                    slot_id, envelope.streamEpoch, "source_discontinuity"
                )
            else:
                self.dependency_epochs[slot_id] = envelope.streamEpoch
            self.submit(slot_id, envelope.payload)

    def bump_dependency_epoch(
        self,
        slot_id: str,
        new_dep_epoch: int,
        reason: ResetReason,
        *,
        loop_epoch: int | None = None,
        playback_position_sec: float | None = None,
    ) -> None:
        """Flush queued batches, advance processorEpoch, defer/run reset, emit reset."""
        self.dependency_epochs[slot_id] = new_dep_epoch
        self._pending_slot_ends.pop(slot_id, None)
        self._drop_mailbox()
        self.processor_epoch += 1
        self._request_processor_reset(reason)
        self._publish(
            ResetEnvelope(
                streamOutputKey=self.stream_output_key,
                streamEpoch=self.processor_epoch,
                scope="upstream_stream",
                reason=reason,
                loopEpoch=loop_epoch,
                playbackPositionSec=playback_position_sec,
            )
        )

    def submit(self, slot_id: str, frame: TypedSignalFrame) -> None:
        """Enqueue one batch into the bounded mailbox with exact slot accounting."""
        if self._closed:
            return
        at_local_cap = len(self._mailbox) >= self._max_pending
        acquired_global = (
            False if at_local_cap else self._pool.try_acquire_global_slot()
        )
        if at_local_cap or not acquired_global:
            # Single clean drain path releases exact count of held global slots.
            self._drop_mailbox()
            self.processor_drop_count += 1
            self.processor_epoch += 1
            # C23-C: Carry forward still-current pending slot ends across a
            # mailbox-pressure drop so sustained sibling traffic cannot drop EOF.
            cur_deps = self._dep_snapshot()
            for end_slot, (end_seq, _old_ep, end_deps) in list(
                self._pending_slot_ends.items()
            ):
                if end_deps == cur_deps:
                    self._pending_slot_ends[end_slot] = (
                        end_seq,
                        self.processor_epoch,
                        end_deps,
                    )
                else:
                    self._pending_slot_ends.pop(end_slot, None)
            self._request_processor_reset("viz_queue_drop")
            self._publish(
                ResetEnvelope(
                    streamOutputKey=self.stream_output_key,
                    streamEpoch=self.processor_epoch,
                    scope="upstream_stream",
                    reason="viz_queue_drop",
                )
            )
            self._emit_status_all("gapped", "viz_queue_drop")
            if not self._pool.try_acquire_global_slot():
                self._schedule_next()
                return

        self._admission_seq += 1
        self._mailbox.append(
            _QueuedBatch(
                slot_id=slot_id,
                frame=frame,
                submitted_processor_epoch=self.processor_epoch,
                submitted_dependency_epochs=self._dep_snapshot(),
                admission_seq=self._admission_seq,
            )
        )
        self._schedule_next()

    def _drop_mailbox(self) -> None:
        dropped = len(self._mailbox)
        self._mailbox.clear()
        for _ in range(dropped):
            self._pool.release_global_slot()

    def _pop_ready_slot_end(
        self, *, max_admission_seq: int | None = None
    ) -> _QueuedBatch | None:
        """Pop earliest ready terminal marker admitted before `max_admission_seq`."""
        cur_deps = self._dep_snapshot()
        best: tuple[int, str, int, tuple[tuple[str, int], ...]] | None = None
        for slot_id, (end_seq, ep, deps) in list(self._pending_slot_ends.items()):
            if ep != self.processor_epoch or deps != cur_deps:
                self._pending_slot_ends.pop(slot_id, None)
                continue
            has_earlier_data = any(
                b.slot_id == slot_id and b.admission_seq < end_seq
                for b in self._mailbox
            )
            if has_earlier_data:
                continue
            if max_admission_seq is not None and end_seq >= max_admission_seq:
                continue
            if best is None or end_seq < best[0]:
                best = (end_seq, slot_id, ep, deps)
        if best is None:
            return None
        end_seq, slot_id, ep, deps = best
        self._pending_slot_ends.pop(slot_id, None)
        return _QueuedBatch(
            slot_id=slot_id,
            frame=None,
            submitted_processor_epoch=ep,
            submitted_dependency_epochs=deps,
            is_slot_end=True,
            admission_seq=end_seq,
        )

    def _schedule_next(self) -> None:
        if self._closed or self._in_flight:
            return
        next_data_seq = self._mailbox[0].admission_seq if self._mailbox else None
        batch = self._pop_ready_slot_end(max_admission_seq=next_data_seq)
        if batch is None and self._mailbox:
            batch = self._mailbox.popleft()
            self._pool.release_global_slot()
        if batch is None:
            return
        pending_reset = self._pending_reset
        self._pending_reset = None
        self._in_flight = True
        loop = asyncio.get_running_loop()
        future = loop.run_in_executor(
            self._pool.executor,
            self._run_sync,
            batch,
            pending_reset,
        )
        future.add_done_callback(lambda fut, b=batch: self._on_complete(fut, b))

    def _run_sync(
        self,
        batch: _QueuedBatch,
        pending_reset: ResetReason | None,
    ) -> dict[str, TypedSignalFrame]:
        if pending_reset is not None:
            self._processor.reset(pending_reset)
        if batch.is_slot_end or batch.frame is None:
            marker = getattr(self._processor, "mark_slot_ended", None)
            if callable(marker):
                result = marker(batch.slot_id)
                if isinstance(result, dict):
                    return result  # type: ignore[return-value]
            return {}
        return self._processor.process(
            {batch.slot_id: batch.frame},
            stream_epoch=batch.submitted_processor_epoch,
        )

    @staticmethod
    def _residual_invalidity_from_outputs(
        outputs: dict[str, TypedSignalFrame],
    ) -> tuple[SlotState, str] | None:
        status_map: dict[str, tuple[SlotState, str]] = {
            "blocked_independent_streams": ("error", "blocked_independent_streams"),
            "gapped": ("gapped", "gapped"),
            "insufficient_data": ("ended", "insufficient_data"),
        }
        rel = outputs.get("relational_metrics")
        if isinstance(rel, RelationalMetricsFrame) and rel.pearsonStatus in status_map:
            return status_map[rel.pearsonStatus]
        spec = outputs.get("signed_spectral_delta")
        if isinstance(spec, SignedSpectralDeltaFrame) and spec.status in status_map:
            return status_map[spec.status]
        return None

    def _emit_residual_invalidity_if_needed(
        self,
        outputs: dict[str, TypedSignalFrame],
        batch: _QueuedBatch,
    ) -> None:
        """F29 / C24-A: Emit StatusEnvelope on blocked/gapped/ended/insufficient."""
        terminal_reason = getattr(self._processor, "terminal_status_reason", None)
        if isinstance(terminal_reason, str) and not outputs:
            for out_id in self._output_ids:
                self._publish(
                    StatusEnvelope(
                        streamOutputKey=self.stream_output_key,
                        streamEpoch=batch.submitted_processor_epoch,
                        outputId=out_id,
                        scope="upstream_stream",
                        slotState="ended",
                        reason=terminal_reason,
                        processorDropCount=self.processor_drop_count,
                    )
                )
            return
        if (
            "waveform_residual" not in self._output_ids
            or "waveform_residual" in outputs
        ):
            return
        resolved: tuple[SlotState, str] | None = (
            ("ended", "capture_eof")
            if batch.is_slot_end
            else self._residual_invalidity_from_outputs(outputs)
        )
        if resolved is None:
            return
        slot_state, reason = resolved
        self._publish(
            StatusEnvelope(
                streamOutputKey=self.stream_output_key,
                streamEpoch=batch.submitted_processor_epoch,
                outputId="waveform_residual",
                scope="upstream_stream",
                slotState=slot_state,
                reason=reason,
                processorDropCount=self.processor_drop_count,
            )
        )

    def _on_complete(
        self,
        future: asyncio.Future[dict[str, TypedSignalFrame]],
        batch: _QueuedBatch,
    ) -> None:
        self._in_flight = False
        if self._close_pending:
            self._close_pending = False
            self._processor.close()
            return
        if future.cancelled():
            self._schedule_next()
            return
        error = future.exception()
        is_obsolete = (
            self._closed
            or batch.submitted_processor_epoch != self.processor_epoch
            or batch.submitted_dependency_epochs != self._dep_snapshot()
        )
        if not is_obsolete:
            if error is not None:
                self._emit_status_all("error", "processor_error", detail=str(error))
            else:
                outputs = future.result()
                for output_id, frame in outputs.items():
                    self._publish(
                        DataEnvelope(
                            streamOutputKey=self.stream_output_key,
                            streamEpoch=batch.submitted_processor_epoch,
                            outputId=output_id,
                            payload=frame,
                        )
                    )
                self._emit_residual_invalidity_if_needed(outputs, batch)
        self._schedule_next()

    def close(self) -> None:
        self._closed = True
        self._pending_slot_ends.clear()
        self._drop_mailbox()
        if self._in_flight:
            self._close_pending = True
        else:
            self._processor.close()


class DspWorkerPool:
    """Shared bounded ThreadPoolExecutor and global pending counter."""

    def __init__(
        self,
        *,
        max_workers: int = DEFAULT_WORKER_THREADS,
        max_global_pending: int = MAX_GLOBAL_PENDING,
    ) -> None:
        self.executor = ThreadPoolExecutor(
            max_workers=max(1, max_workers),
            thread_name_prefix="museboard-viz-dsp",
        )
        self._max_global_pending = max(1, max_global_pending)
        self._global_pending = 0

    @property
    def global_pending(self) -> int:
        return self._global_pending

    def try_acquire_global_slot(self) -> bool:
        if self._global_pending >= self._max_global_pending:
            return False
        self._global_pending += 1
        return True

    def release_global_slot(self) -> None:
        if self._global_pending > 0:
            self._global_pending -= 1

    def shutdown(self) -> None:
        self.executor.shutdown(wait=False, cancel_futures=True)
