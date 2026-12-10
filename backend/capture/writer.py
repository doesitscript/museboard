"""Bounded, nonblocking capture input with file writes on dedicated threads.

Capability: activity capture. First-party threaded file sinks and sparse index.
Preserves `SampleWriter` (`samples.ndjson`) while adding `TelemetryStreamWriter`
(`CAPTURE-AND-PRIVACY-CONTRACT.md` §1.2, §1.4, §2.3, §2.5-2.6) for auxiliary
streams, discontinuities, and opt-in bounded raw BLE debug files.
"""

from __future__ import annotations

import json
import os
from collections.abc import Callable
from contextlib import suppress
from dataclasses import dataclass, field
from pathlib import Path
from queue import Empty, Full, Queue
from threading import Event, Lock, Thread
from time import monotonic, sleep
from typing import Any, TextIO

from backend.acquisition.protocol import EegEvent, RawDebugEvent
from backend.capture.models import TELEMETRY_STREAM_NAMES, CaptureError
from backend.capture.storage_guard import validate_private_output_path
from backend.capture.telemetry_readers import STREAM_FILENAMES

INDEX_BLOCK_SIZE = 256
AUX_QUEUE_LIMIT = 4096
DEBUG_QUEUE_LIMIT = 2048
MIN_DEBUG_CAPTURE_BYTES = 1024 * 1024
MAX_DEBUG_CAPTURE_BYTES = 512 * 1024 * 1024
DEFAULT_DEBUG_CAPTURE_BYTES = 64 * 1024 * 1024


def configured_max_debug_bytes() -> int:
    """Resolve raw-debug capture cap in bytes clamped to [1 MiB, 512 MiB]."""
    raw = os.environ.get("MUSEBOARD_MAX_DEBUG_CAPTURE_BYTES", "").strip()
    if not raw:
        return DEFAULT_DEBUG_CAPTURE_BYTES
    try:
        parsed = int(raw)
    except ValueError:
        return DEFAULT_DEBUG_CAPTURE_BYTES
    return max(MIN_DEBUG_CAPTURE_BYTES, min(MAX_DEBUG_CAPTURE_BYTES, parsed))


def _open_private_text_file(path: Path, *, allow_existing: bool = False) -> TextIO:
    nofollow = getattr(os, "O_NOFOLLOW", 0)
    flags = os.O_WRONLY | os.O_CREAT | nofollow
    flags |= os.O_APPEND if allow_existing and path.exists() else os.O_EXCL
    descriptor = os.open(path, flags, 0o600)
    os.chmod(descriptor, 0o600)
    return os.fdopen(descriptor, "a" if allow_existing else "w", encoding="utf-8")


@dataclass
class StreamStats:
    """Mutable per-stream telemetry file counters and observed layout metadata."""

    row_count: int = 0
    byte_count: int = 0
    first_elapsed_seconds: float | None = None
    last_elapsed_seconds: float | None = None
    completeness: str = "complete"
    error: str | None = None
    observed_channels: list[str] = field(default_factory=list)
    observed_source_tags: list[str] = field(default_factory=list)
    observed_nominal_rates_hz: list[float] = field(default_factory=list)
    observed_variants: list[dict[str, Any]] = field(default_factory=list)


def update_observed_stream_layout(stats: StreamStats, row: dict[str, object]) -> None:
    """Accumulate observed channels/tags/rates from a persisted NDJSON row."""
    raw_event = row.get("event")
    if not isinstance(raw_event, dict):
        return
    channels_raw = raw_event.get("channels")
    ch_list = (
        [str(ch) for ch in channels_raw]
        if isinstance(channels_raw, list)
        and all(isinstance(c, str) for c in channels_raw)
        else []
    )
    if raw_event.get("type") == "control" and not ch_list:
        ch_list = ["CONTROL_ALLOWLIST"]
    for ch in ch_list:
        if ch not in stats.observed_channels:
            stats.observed_channels.append(ch)
    source_tag = raw_event.get("source_tag")
    tag_str = source_tag if isinstance(source_tag, str) and source_tag else None
    if tag_str is not None and tag_str not in stats.observed_source_tags:
        stats.observed_source_tags.append(tag_str)
    rate_raw = raw_event.get("nominal_rate_hz")
    rate_val = (
        float(rate_raw)
        if isinstance(rate_raw, (int, float)) and not isinstance(rate_raw, bool)
        else None
    )
    if rate_val is not None and rate_val not in stats.observed_nominal_rates_hz:
        stats.observed_nominal_rates_hz.append(rate_val)
    if tag_str is not None or ch_list or rate_val is not None:
        variant: dict[str, Any] = {
            "source_tag": tag_str,
            "channels": ch_list,
            "nominal_rate_hz": rate_val,
        }
        if variant not in stats.observed_variants:
            stats.observed_variants.append(variant)


class SampleWriter:
    """Dedicated bounded writer for canonical 4-channel `samples.ndjson`."""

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
        self.max_sample_elapsed = 0.0
        self.first_sample_elapsed: float | None = None
        self.observed_channels: list[str] = []
        descriptor = os.open(
            path,
            os.O_WRONLY | os.O_CREAT | os.O_EXCL | getattr(os, "O_NOFOLLOW", 0),
            0o600,
        )
        self.file: TextIO = os.fdopen(descriptor, "w", encoding="utf-8")
        self.thread = Thread(target=self._run, name="museboard-recording", daemon=True)
        self.thread.start()

    def offer(
        self, event: EegEvent, *, observed_monotonic_sec: float | None = None
    ) -> None:
        with self.lock:
            if self.stopping.is_set():
                return
            obs = (
                observed_monotonic_sec
                if observed_monotonic_sec is not None
                else monotonic()
            )
            elapsed = max(0.0, obs - self.origin)
            row = {
                "elapsed_seconds": elapsed,
                "event": event.model_dump(),
            }
            try:
                self.queue.put_nowait(row)
            except Full:
                self.error = "Recording queue overflow; data is incomplete."
                self._finish()
            else:
                self.max_sample_elapsed = max(self.max_sample_elapsed, elapsed)
                if self.first_sample_elapsed is None:
                    self.first_sample_elapsed = elapsed
                for ch in event.channels:
                    if ch not in self.observed_channels:
                        self.observed_channels.append(ch)

    def _finish(self) -> None:
        if not self.stopping.is_set():
            self.elapsed = max(self.max_sample_elapsed, 0.0, monotonic() - self.origin)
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
                self.elapsed
                if self.stopping.is_set()
                else max(self.max_sample_elapsed, 0.0, monotonic() - self.origin)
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


@dataclass(frozen=True)
class TelemetryWriterConfig:
    """Bounded queue and debug byte limits for TelemetryStreamWriter."""

    aux_queue_limit: int = AUX_QUEUE_LIMIT
    debug_queue_limit: int = DEBUG_QUEUE_LIMIT
    max_debug_bytes: int | None = None
    on_debug_cap_stop: Callable[[str, int, str], None] | None = None
    capture_id: str | None = None
    on_fatal_error: Callable[[str, str], None] | None = None


class TelemetryStreamWriter:
    """Dedicated bounded writer for DOE-89 auxiliary streams and raw BLE debug."""

    def __init__(
        self,
        folder: Path,
        root: Path,
        project_root: Path,
        origin: float,
        config: TelemetryWriterConfig | None = None,
    ) -> None:
        cfg = config or TelemetryWriterConfig()
        self.folder = folder
        self.root = root
        self.project_root = project_root
        self.origin = origin
        self.max_debug_bytes = (
            cfg.max_debug_bytes
            if cfg.max_debug_bytes is not None
            else configured_max_debug_bytes()
        )
        self.on_debug_cap_stop = cfg.on_debug_cap_stop
        self._capture_id = cfg.capture_id
        self.on_fatal_error = cfg.on_fatal_error
        self.aux_queue: Queue[tuple[str, dict[str, object]]] = Queue(
            maxsize=cfg.aux_queue_limit
        )
        self.debug_queue: Queue[tuple[str, int, dict[str, object]]] = Queue(
            maxsize=cfg.debug_queue_limit
        )
        self.lock = Lock()
        self.stopping = Event()
        self.done = Event()
        self.error: str | None = None
        self.stats: dict[str, StreamStats] = {
            name: StreamStats() for name in TELEMETRY_STREAM_NAMES
        }
        self.debug_stats = StreamStats(completeness="disabled_by_default")
        self._handles: dict[str, TextIO] = {}
        self._debug_handle: TextIO | None = None
        self._debug_path = folder / "debug_raw_ble.ndjson"
        self.debug_enabled = False
        self._debug_accepting = False
        self.bound_capture_id: str | None = None
        self.bound_generation: int = 0
        self._debug_created_in_step = False
        self._debug_cap_stopped = False
        self.stale_debug_events_dropped = 0
        self.thread = Thread(
            target=self._run, name="museboard-telemetry-recording", daemon=True
        )
        self.thread.start()

    def prepare_debug_sink(self, capture_id: str, generation: int) -> Path:
        """Validate private root/target & open `debug_raw_ble.ndjson`."""
        with self.lock:
            if self.stopping.is_set() or self.done.is_set():
                raise CaptureError("Cannot arm raw debug on a stopped capture.")
            validate_private_output_path(self.root, self._debug_path, self.project_root)
            existed = self._debug_path.exists()
            if self._debug_handle is None:
                self._debug_handle = _open_private_text_file(
                    self._debug_path, allow_existing=existed
                )
            self._debug_created_in_step = not existed
            self._debug_cap_stopped = False
            self._debug_accepting = True
            self.bound_capture_id = capture_id
            self.bound_generation = generation
            self.debug_enabled = True
            self.debug_stats.completeness = "complete"
            self.debug_stats.error = None
            return self._debug_path

    def unbind_debug_sink(
        self,
        capture_id: str,
        generation: int,
        *,
        cleanup_empty_new: bool = False,
    ) -> None:
        """Disable and close raw-debug sink, removing an empty newly created file."""
        should_wait = False
        with self.lock:
            if (
                self.bound_capture_id == capture_id
                and generation >= self.bound_generation
            ):
                self._debug_accepting = False
                should_wait = not cleanup_empty_new
        if should_wait:
            for _ in range(250):
                if self.debug_queue.empty() or self.done.is_set():
                    break
                sleep(0.002)
        with self.lock:
            if (
                self.bound_capture_id == capture_id
                and generation >= self.bound_generation
            ):
                self._debug_accepting = False
                self.debug_enabled = False
                self.bound_capture_id = None
            handle = self._debug_handle
            self._debug_handle = None
            if handle is not None:
                with suppress(OSError):
                    handle.flush()
                    os.fsync(handle.fileno())
                with suppress(OSError):
                    handle.close()
            if (
                cleanup_empty_new
                and self._debug_created_in_step
                and self.debug_stats.byte_count == 0
                and self._debug_path.exists()
                and not self._debug_path.is_symlink()
            ):
                with suppress(OSError):
                    self._debug_path.unlink()
            self._debug_created_in_step = False

    def offer_telemetry(
        self,
        stream_name: str,
        row: dict[str, object],
        *,
        observed_monotonic_sec: float | None = None,
    ) -> None:
        """Enqueue one typed non-debug telemetry envelope without blocking."""
        if stream_name not in STREAM_FILENAMES:
            return
        with self.lock:
            if self.stopping.is_set():
                return
            if "elapsed_seconds" not in row:
                obs = (
                    observed_monotonic_sec
                    if observed_monotonic_sec is not None
                    else monotonic()
                )
                row = {"elapsed_seconds": max(0.0, obs - self.origin), **row}
            try:
                self.aux_queue.put_nowait((stream_name, row))
            except Full:
                msg = f"Telemetry queue overflow on {stream_name}; data is incomplete."
                self.stats[stream_name].completeness = "incomplete_overflow"
                self.stats[stream_name].error = msg
                self.error = msg
                self._finish()
                notify = True
        if "notify" in locals() and self._capture_id and self.on_fatal_error:
            with suppress(Exception):
                self.on_fatal_error(self._capture_id, self.error or "")

    def offer_raw_debug(
        self,
        event: RawDebugEvent,
        *,
        observed_monotonic_sec: float | None = None,
    ) -> bool:
        """Enqueue raw-debug frame only when bound capture/generation matches."""
        with self.lock:
            if (
                self.stopping.is_set()
                or not self.debug_enabled
                or not self._debug_accepting
                or self._debug_cap_stopped
                or (event.capture_id, event.debug_generation)
                != (self.bound_capture_id, self.bound_generation)
            ):
                self.stale_debug_events_dropped += 1
                return False
            obs = (
                observed_monotonic_sec
                if observed_monotonic_sec is not None
                else event.observed_monotonic_sec
            )
            elapsed = max(0.0, obs - self.origin)
            row: dict[str, object] = {
                "stream_schema_version": 1,
                "elapsed_seconds": elapsed,
                "event": event.model_dump(mode="json"),
            }
            try:
                self.debug_queue.put_nowait(
                    (event.capture_id, event.debug_generation, row)
                )
                return True
            except Full:
                self._stop_debug_only("incomplete_overflow")
                return False

    def _stop_debug_only(self, completeness: str) -> None:
        capture_id = self.bound_capture_id
        generation = self.bound_generation
        self._debug_accepting = False
        self.debug_enabled = False
        self._debug_cap_stopped = True
        self.debug_stats.completeness = completeness
        handle = self._debug_handle
        self._debug_handle = None
        if handle is not None:
            with suppress(OSError):
                handle.flush()
                os.fsync(handle.fileno())
            with suppress(OSError):
                handle.close()
        if capture_id and self.on_debug_cap_stop is not None:
            with suppress(Exception):
                self.on_debug_cap_stop(capture_id, generation, completeness)

    def _finish(self) -> None:
        if not self.stopping.is_set():
            self.stopping.set()

    def finish(self) -> None:
        with self.lock:
            self._finish()

    def snapshot_counts(self) -> tuple[dict[str, int], bool, tuple[str, ...]]:
        with self.lock:
            counts = {
                name: st.row_count
                for name, st in self.stats.items()
                if st.row_count > 0
            }
            if self.debug_stats.row_count > 0:
                counts["debug_raw_ble"] = self.debug_stats.row_count
            incomplete = tuple(
                name for name, st in self.stats.items() if st.completeness != "complete"
            )
            return counts, self.debug_enabled, incomplete

    def _run(self) -> None:
        fatal_msg: str | None = None
        try:
            while not (
                self.stopping.is_set()
                and self.aux_queue.empty()
                and self.debug_queue.empty()
            ):
                progressed = False
                item: tuple[str, dict[str, object]] | None = None
                with suppress(Empty):
                    item = self.aux_queue.get(timeout=0.005)
                if item is not None:
                    stream_name, row = item
                    try:
                        self._write_aux_row(stream_name, row)
                    except (OSError, CaptureError, ValueError):
                        fatal_msg = "Telemetry recording file write failed."
                        with self.lock:
                            self.stats[
                                stream_name
                            ].completeness = "incomplete_write_error"
                            self.stats[stream_name].error = fatal_msg
                            self.error = fatal_msg
                            self._finish()
                        self.aux_queue.task_done()
                        break
                    self.aux_queue.task_done()
                    progressed = True
                while not self.debug_queue.empty():
                    cap_id, gen, drow = self.debug_queue.get_nowait()
                    self._write_debug_row(cap_id, gen, drow)
                    self.debug_queue.task_done()
                    progressed = True
                if not progressed and self.stopping.is_set():
                    break
            self._flush_all()
        except Exception:
            fatal_msg = "Telemetry recording file write failed."
            with self.lock:
                self.error = fatal_msg
                self._finish()
        finally:
            self._close_all_handles()
            self.done.set()
        if fatal_msg is not None and self._capture_id and self.on_fatal_error:
            with suppress(Exception):
                self.on_fatal_error(self._capture_id, fatal_msg)

    def _write_aux_row(self, stream_name: str, row: dict[str, object]) -> None:
        line = json.dumps(row, allow_nan=False) + "\n"
        handle = self._handles.get(stream_name)
        if handle is None:
            path = self.folder / STREAM_FILENAMES[stream_name]
            validate_private_output_path(self.root, path, self.project_root)
            handle = _open_private_text_file(path, allow_existing=False)
            self._handles[stream_name] = handle
        handle.write(line)
        handle.flush()
        elapsed = float(row["elapsed_seconds"])  # type: ignore[arg-type]
        n_bytes = len(line.encode("utf-8"))
        with self.lock:
            st = self.stats[stream_name]
            st.row_count += 1
            st.byte_count += n_bytes
            if st.first_elapsed_seconds is None:
                st.first_elapsed_seconds = elapsed
            st.last_elapsed_seconds = elapsed
            update_observed_stream_layout(st, row)

    def _write_debug_row(
        self, capture_id: str, generation: int, row: dict[str, object]
    ) -> None:
        line = json.dumps(row, allow_nan=False) + "\n"
        n_bytes = len(line.encode("utf-8"))
        with self.lock:
            if (
                not self.debug_enabled
                or self._debug_cap_stopped
                or (capture_id, generation)
                != (self.bound_capture_id, self.bound_generation)
                or self._debug_handle is None
            ):
                return
            if self.debug_stats.byte_count + n_bytes > self.max_debug_bytes:
                self._stop_debug_only("stopped_byte_limit_reached")
                return
            handle = self._debug_handle
        # Write outside lock while single-writer thread owns file mutations
        try:
            handle.write(line)
            handle.flush()
        except OSError:
            with self.lock:
                self._stop_debug_only("incomplete_write_error")
            return
        elapsed = float(row["elapsed_seconds"])  # type: ignore[arg-type]
        with self.lock:
            st = self.debug_stats
            st.row_count += 1
            st.byte_count += n_bytes
            if st.first_elapsed_seconds is None:
                st.first_elapsed_seconds = elapsed
            st.last_elapsed_seconds = elapsed

    def _flush_all(self) -> None:
        for handle in list(self._handles.values()):
            handle.flush()
            os.fsync(handle.fileno())
        with self.lock:
            if self._debug_handle is not None:
                self._debug_handle.flush()
                os.fsync(self._debug_handle.fileno())

    def _close_all_handles(self) -> None:
        for handle in list(self._handles.values()):
            with suppress(OSError):
                handle.close()
        self._handles.clear()
        with self.lock:
            if self._debug_handle is not None:
                with suppress(OSError):
                    self._debug_handle.close()
                self._debug_handle = None
