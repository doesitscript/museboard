"""Bounded, nonblocking capture input with file writes on a dedicated thread.

Capability: activity capture. First-party threaded file sink and sparse index.
Related: samples.py must read this format; manager.py owns recording lifecycle.
Queue/file failure and preservation checks: docs/CAPABILITY-MAP.md#activity-capture.
"""

import json
import os
from collections.abc import Callable
from pathlib import Path
from queue import Empty, Full, Queue
from threading import Event, Lock, Thread
from time import monotonic
from typing import TextIO

from backend.acquisition.protocol import EegEvent

INDEX_BLOCK_SIZE = 256


class SampleWriter:
    def __init__(
        self,
        path: Path,
        origin: float,
        queue_limit: int,
        index: Callable[[int, float, float], None] | None = None,
    ):
        self.index = index
        self.block_count = 0
        self.block_offset = 0
        self.block_first = 0.0
        self.block_last = 0.0
        self.origin = origin
        self.queue: Queue[dict[str, object]] = Queue(maxsize=queue_limit)
        self.lock = Lock()
        self.stopping = Event()
        self.done = Event()
        self.count = 0
        self.error: str | None = None
        self.elapsed = 0.0
        descriptor = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
        self.file: TextIO = os.fdopen(descriptor, "w", encoding="utf-8")
        self.thread = Thread(target=self._run, name="museboard-recording", daemon=True)
        self.thread.start()

    def offer(self, event: EegEvent) -> None:
        with self.lock:
            if self.stopping.is_set():
                return
            row = {
                "elapsed_seconds": monotonic() - self.origin,
                "event": event.model_dump(),
            }
            try:
                self.queue.put_nowait(row)
            except Full:
                self.error = "Recording queue overflow; data is incomplete."
                self._finish()

    def _finish(self) -> None:
        if not self.stopping.is_set():
            self.elapsed = monotonic() - self.origin
            self.stopping.set()

    def finish(self) -> None:
        with self.lock:
            self._finish()

    def write(self, row: dict[str, object]) -> None:
        elapsed = row["elapsed_seconds"]
        if not isinstance(elapsed, float):
            raise ValueError("Invalid recording elapsed time.")
        if self.block_count == 0:
            self.block_offset = self.file.tell()
            self.block_first = elapsed
        self.file.write(json.dumps(row, allow_nan=False) + "\n")
        self.file.flush()
        with self.lock:
            self.count += 1
        self.block_count += 1
        self.block_last = elapsed
        if self.block_count == INDEX_BLOCK_SIZE:
            self._index_block()

    def _index_block(self) -> None:
        if self.block_count and self.index:
            self.index(self.block_offset, self.block_first, self.block_last)
        self.block_count = 0

    def snapshot(self) -> tuple[int, float, str | None]:
        with self.lock:
            elapsed = (
                self.elapsed if self.stopping.is_set() else monotonic() - self.origin
            )
            return self.count, elapsed, self.error

    def _run(self) -> None:
        try:
            with self.file:
                while not (self.stopping.is_set() and self.queue.empty()):
                    try:
                        row = self.queue.get(timeout=0.05)
                    except Empty:
                        continue
                    self.write(row)
                self.file.flush()
                os.fsync(self.file.fileno())
                self._index_block()
        except Exception:
            # Never leak a signal payload, path or vendor exception into logs.
            with self.lock:
                self.error = "Recording file write failed."
                self._finish()
        finally:
            self.done.set()
