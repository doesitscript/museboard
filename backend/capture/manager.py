"""One optional recording sink per live run, with persistent editable markers.

Capability: activity capture. First-party orchestration of optional recording,
editable markers and exact exports; not imported from a research repository.
Related: api.py, store.py, writer.py, telemetry_readers.py, storage_guard.py,
and acquisition/service.py.
Run/data-preservation boundaries: docs/CAPABILITY-MAP.md#activity-capture.
"""

from __future__ import annotations

import csv
import io
import json
import os
from collections import deque
from collections.abc import Callable, Iterator
from contextlib import suppress
from datetime import UTC, datetime
from pathlib import Path
from threading import RLock
from time import monotonic
from typing import Any, Literal
from uuid import uuid4

from backend.acquisition.protocol import (
    AUX_EEG_CHANNELS,
    IMU_CHANNELS,
    OPTICS_CHANNEL_MAP,
    PRIMARY_EEG_CHANNELS,
    ControlAllowlistSnapshot,
    DiscontinuityEvent,
    EegEvent,
    NativeEvent,
    RawDebugEvent,
)
from backend.acquisition.store import Run
from backend.acquisition.telemetry_hooks import (
    extended_telemetry_enabled,
    initial_stream_states,
)
from backend.capture.marker_context import signal_context
from backend.capture.models import (
    TELEMETRY_STREAM_NAMES,
    Capture,
    CaptureError,
    Marker,
    MarkerInput,
    MarkerRevision,
    MarkerUpdate,
)
from backend.capture.samples import read_samples
from backend.capture.storage_guard import (
    ensure_no_symlink_in_subtree,
    validate_private_output_path,
    validate_private_storage_root,
)
from backend.capture.store import CaptureStore
from backend.capture.telemetry_readers import (
    STREAM_FILENAMES,
    ExportableTelemetryStream,
    export_telemetry_stream_csv,
    scan_ndjson_recovery_details,
)
from backend.capture.writer import (
    INDEX_BLOCK_SIZE,
    SampleWriter,
    StreamStats,
    TelemetryStreamWriter,
    TelemetryWriterConfig,
    configured_max_debug_bytes,
)

MARKER_LIMIT = 10000
DEFAULT_PROJECT_ROOT = Path(__file__).resolve().parents[2]

_STREAM_META: dict[str, dict[str, object]] = {
    "samples": {
        "file": "samples.ndjson",
        "expected_nominal_rate_hz": 256.0,
        "expected_channels": list(PRIMARY_EEG_CHANNELS),
        "expected_variants": [
            {
                "source_tag": "0x11/0x12",
                "channels": list(PRIMARY_EEG_CHANNELS),
                "nominal_rate_hz": 256.0,
            }
        ],
        "units": "uV (unvalidated N13)",
        "clock_provenance": (
            "host monotonic observation (elapsed_seconds) + nominal sample-relative"
        ),
    },
    "aux_eeg": {
        "file": "aux_eeg.ndjson",
        "expected_nominal_rate_hz": 256.0,
        "expected_channels": list(AUX_EEG_CHANNELS),
        "expected_variants": [
            {
                "source_tag": "0x12",
                "channels": list(AUX_EEG_CHANNELS),
                "nominal_rate_hz": 256.0,
            }
        ],
        "units": "uV (unvalidated N13)",
        "clock_provenance": "host monotonic observation + PacketTimingMeta",
    },
    "optics": {
        "file": "optics.ndjson",
        "expected_nominal_rate_hz": 64.0,
        "expected_channels": None,
        "expected_variants": [
            {
                "source_tag": tag,
                "channels": list(ch_list),
                "nominal_rate_hz": 64.0,
            }
            for tag, ch_list in OPTICS_CHANNEL_MAP.items()
        ],
        "units": "optical_au",
        "clock_provenance": "host monotonic observation + PacketTimingMeta",
    },
    "imu": {
        "file": "imu.ndjson",
        "expected_nominal_rate_hz": 52.0,
        "expected_channels": list(IMU_CHANNELS),
        "expected_variants": [
            {
                "source_tag": "0x47",
                "channels": list(IMU_CHANNELS),
                "nominal_rate_hz": 52.0,
            }
        ],
        "units": "g / deg/s",
        "clock_provenance": "host monotonic observation + PacketTimingMeta",
    },
    "battery": {
        "file": "battery.ndjson",
        "expected_nominal_rate_hz": None,
        "expected_channels": ["BATTERY_PERCENT"],
        "expected_variants": [
            {
                "source_tag": "0x88",
                "channels": ["BATTERY_PERCENT"],
                "nominal_rate_hz": 0.2,
            },
            {
                "source_tag": "0x98",
                "channels": ["BATTERY_PERCENT"],
                "nominal_rate_hz": 0.2,
            },
            {
                "source_tag": "control_bp",
                "channels": ["BATTERY_PERCENT"],
                "nominal_rate_hz": 0.0,
            },
        ],
        "units": "percent",
        "clock_provenance": "host monotonic observation",
    },
    "control": {
        "file": "control.ndjson",
        "expected_nominal_rate_hz": None,
        "expected_channels": ["CONTROL_ALLOWLIST"],
        "expected_variants": [],
        "units": "metadata_json",
        "clock_provenance": "host monotonic observation",
    },
    "drl_ref": {
        "file": "drl_ref.ndjson",
        "expected_nominal_rate_hz": 32.0,
        "expected_channels": [],
        "expected_variants": [],
        "units": "none (Stage 3A undecoded_pending_spec)",
        "clock_provenance": "host monotonic observation + PacketTimingMeta",
    },
    "discontinuities": {
        "file": "discontinuities.ndjson",
        "expected_nominal_rate_hz": None,
        "expected_channels": [],
        "expected_variants": [],
        "units": "audit_event",
        "clock_provenance": "host monotonic observation",
    },
    "debug_raw_ble": {
        "file": "debug_raw_ble.ndjson",
        "expected_nominal_rate_hz": None,
        "expected_channels": [],
        "expected_variants": [],
        "units": "hex_bytes",
        "clock_provenance": "host monotonic observation",
    },
}

MAX_DISCONTINUITY_DEDUP = 4096


class _BoundedDedup:
    """Bounded FIFO deduplication cache for discontinuity occurrence keys."""

    def __init__(self, maxlen: int = MAX_DISCONTINUITY_DEDUP) -> None:
        self._order: deque[tuple[object, ...]] = deque()
        self._keys: set[tuple[object, ...]] = set()
        self._maxlen = maxlen

    def add_if_new(self, key: tuple[object, ...]) -> bool:
        if key in self._keys:
            return False
        if len(self._order) >= self._maxlen:
            oldest = self._order.popleft()
            self._keys.discard(oldest)
        self._order.append(key)
        self._keys.add(key)
        return True


class CaptureManager:
    def __init__(
        self,
        database: Path,
        root: Path,
        *,
        queue_limit: int = 2048,
        project_root: Path | None = None,
    ):
        self.root = root
        self.project_root = project_root or DEFAULT_PROJECT_ROOT
        self.store = CaptureStore(database)
        self.queue_limit = queue_limit
        self.lock = RLock()
        self.writers: dict[str, SampleWriter] = {}
        self.telemetry_writers: dict[str, TelemetryStreamWriter] = {}
        self.by_run: dict[str, str] = {}
        self._handshakes: dict[str, ControlAllowlistSnapshot] = {}
        self._presets: dict[str, str | None] = {}
        self._discontinuity_counts: dict[str, dict[str, int]] = {}
        self._recorded_discontinuities: dict[str, _BoundedDedup] = {}
        self._recovered_stats: dict[str, dict[str, StreamStats]] = {}
        # A process restart cannot truthfully continue the old segment/clock.
        for capture in self.store.list():
            if capture.status == "recording":
                self._recover(capture)

    def _recover(self, capture: Capture) -> None:
        count, elapsed, block_offset, block_first = 0, 0.0, 0, 0.0
        self.store.clear_blocks(capture.id)
        try:
            for position, row in read_samples(
                self.root / capture.id / "samples.ndjson"
            ):
                if count % INDEX_BLOCK_SIZE == 0:
                    block_offset, block_first = position, row.elapsed_seconds
                count += 1
                elapsed = row.elapsed_seconds
                if count % INDEX_BLOCK_SIZE == 0:
                    self.store.add_block(capture.id, block_offset, block_first, elapsed)
        except (OSError, CaptureError):
            pass
        if count % INDEX_BLOCK_SIZE:
            self.store.add_block(capture.id, block_offset, block_first, elapsed)
        telemetry_counts, incomplete, extra_elapsed = self._recover_optional_streams(
            capture.id
        )
        recovered = capture.model_copy(
            update={
                "status": "interrupted",
                "ended_at": datetime.now(UTC),
                "sample_count": count,
                "elapsed_seconds": max(elapsed, extra_elapsed, capture.elapsed_seconds),
                "message": "Service restarted; recording segment is incomplete.",
                "telemetry_stream_counts": telemetry_counts,
                "raw_debug_enabled": False,
                "streams_incomplete": tuple(incomplete),
            }
        )
        self.store.save(recovered)
        self._save_manifest(recovered)

    def _recover_optional_streams(
        self, capture_id: str
    ) -> tuple[dict[str, int], list[str], float]:
        folder = self.root / capture_id
        counts: dict[str, int] = {}
        incomplete: list[str] = []
        rec_stats: dict[str, StreamStats] = {}
        max_elapsed = 0.0
        names = (*TELEMETRY_STREAM_NAMES, "debug_raw_ble")
        for name in names:
            filename = (
                "debug_raw_ble.ndjson"
                if name == "debug_raw_ble"
                else STREAM_FILENAMES[name]
            )
            path = folder / filename
            if not path.exists():
                continue
            try:
                details = scan_ndjson_recovery_details(
                    self.root, self.project_root, path
                )
            except (OSError, CaptureError):
                incomplete.append(name)
                rec_stats[name] = StreamStats(completeness="incomplete")
                continue
            byte_count = path.stat().st_size if path.is_file() else 0
            if details.row_count > 0:
                counts[name] = details.row_count
            if details.last_elapsed is not None:
                max_elapsed = max(max_elapsed, details.last_elapsed)
            if details.partial:
                incomplete.append(name)
            rec_stats[name] = StreamStats(
                row_count=details.row_count,
                byte_count=byte_count,
                first_elapsed_seconds=details.first_elapsed,
                last_elapsed_seconds=details.last_elapsed,
                completeness="incomplete" if details.partial else "complete",
                observed_channels=details.observed_channels,
                observed_source_tags=details.observed_source_tags,
                observed_nominal_rates_hz=details.observed_nominal_rates_hz,
                observed_variants=details.observed_variants,
            )
            if name == "discontinuities" and details.row_count > 0:
                self._discontinuity_counts[capture_id] = _scan_discontinuity_counts(
                    self.root, self.project_root, capture_id
                )
        self._recovered_stats[capture_id] = rec_stats
        return counts, incomplete, max_elapsed

    def start(  # noqa: PLR0913 -- Preserves optional telemetry metadata hooks at startup.
        self,
        run: Run,
        *,
        mode: Literal["continuous", "range"] = "continuous",
        handshake_snapshot: ControlAllowlistSnapshot | None = None,
        preset: str | None = "p1041",
        on_debug_cap_stop: Callable[[str, int, str], None] | None = None,
        attach_run: bool = True,
    ) -> Capture:
        with self.lock:
            self._ensure_previous_stopped(run.id)
            validate_private_storage_root(self.root, self.project_root)
            capture = Capture(
                id=uuid4().hex,
                run_id=run.id,
                mode=mode,
                sdk_version=run.sdk_version,
                transport=run.transport,
                transport_version=run.transport_version,
                source_hash=run.source_hash,
                started_at=datetime.now(UTC),
            )
            origin = monotonic()
            folder = self.root / capture.id
            validate_private_output_path(
                self.root, folder / "samples.ndjson", self.project_root
            )
            validate_private_output_path(
                self.root, folder / "manifest.json", self.project_root
            )
            validate_private_output_path(
                self.root, folder / "manifest.tmp", self.project_root
            )
            try:
                self.root.mkdir(parents=True, exist_ok=True, mode=0o700)
                ensure_no_symlink_in_subtree(self.root, folder)
                folder.mkdir(mode=0o700)
                self.store.save(capture)
                writer = SampleWriter(
                    folder / "samples.ndjson",
                    origin,
                    self.queue_limit,
                    lambda offset, start, end: self.store.add_block(
                        capture.id, offset, start, end
                    ),
                )
                tel_writer: TelemetryStreamWriter | None = None
                if extended_telemetry_enabled():
                    tel_writer = TelemetryStreamWriter(
                        folder,
                        self.root,
                        self.project_root,
                        origin,
                        TelemetryWriterConfig(
                            on_debug_cap_stop=on_debug_cap_stop,
                            capture_id=capture.id,
                            on_fatal_error=self._on_telemetry_fatal_error,
                        ),
                    )
            except OSError as error:
                self._mark_start_failed(capture)
                raise CaptureError("Recording storage could not be opened.") from error
            self.writers[capture.id] = writer
            if tel_writer is not None:
                self.telemetry_writers[capture.id] = tel_writer
            if attach_run:
                self.by_run[run.id] = capture.id
            if handshake_snapshot is not None:
                self._handshakes[capture.id] = handshake_snapshot
            self._presets[capture.id] = preset
            self._discontinuity_counts[capture.id] = {}
            self._recorded_discontinuities[capture.id] = _BoundedDedup()
            self.store.save(capture)
            return capture

    def attach_run(self, run_id: str, capture_id: str) -> None:
        """Bind `run_id -> capture_id` synchronously on the acquisition loop thread."""
        with self.lock:
            self.by_run[run_id] = capture_id

    def active_origin(self, capture_id: str) -> float | None:
        """Return the exact monotonic origin shared by an active capture's writers."""
        writer = self.writers.get(capture_id)
        return writer.origin if writer is not None else None

    def _ensure_previous_stopped(self, run_id: str) -> None:
        if run_id not in self.by_run:
            return
        previous_id = self.by_run[run_id]
        previous = self.get(previous_id)
        if previous.status == "recording":
            raise CaptureError("A recording is already active for this connection.")
        previous_writer = self.writers.get(previous_id)
        if previous_writer and not previous_writer.done.is_set():
            previous_writer.thread.join(timeout=2)
        if previous_writer and not previous_writer.done.is_set():
            raise CaptureError("Previous recording is still closing.")
        self.stop(previous_id)

    def _on_telemetry_fatal_error(self, capture_id: str, error_msg: str) -> None:
        with self.lock:
            writer = self.writers.get(capture_id)
            tel_writer = self.telemetry_writers.get(capture_id)
            if writer is not None:
                writer.finish()
        if writer is not None:
            writer.thread.join(timeout=2)
        self._finalize_stopped_capture(capture_id, writer, tel_writer, error_msg)

    def _mark_start_failed(self, capture: Capture) -> None:
        self.store.save(
            capture.model_copy(
                update={
                    "status": "failed",
                    "ended_at": datetime.now(UTC),
                    "message": "Recording storage could not be opened.",
                }
            )
        )

    def offer(
        self,
        run_id: str,
        event: EegEvent,
        *,
        observed_monotonic_sec: float | None = None,
    ) -> None:
        capture_id = self.by_run.get(run_id)
        if not capture_id:
            return
        writer = self.writers.get(capture_id)
        if writer is not None:
            writer.offer(event, observed_monotonic_sec=observed_monotonic_sec)
        self._maybe_record_discontinuity(
            capture_id, event, observed_monotonic_sec=observed_monotonic_sec
        )

    def offer_telemetry(
        self,
        run_id: str,
        event: NativeEvent,
        *,
        observed_monotonic_sec: float | None = None,
    ) -> None:
        """Persist non-debug telemetry event if capture is active and enabled."""
        capture_id = self.by_run.get(run_id)
        if not capture_id:
            return
        writer = self.telemetry_writers.get(capture_id)
        if writer is None:
            return
        if event.type == "control":
            self._handshakes[capture_id] = event.allowlisted
        if event.type not in {
            "aux_eeg",
            "optics",
            "imu",
            "battery",
            "control",
            "drl_ref",
        }:
            return
        row: dict[str, object] = {
            "stream_schema_version": 1,
            "event": event.model_dump(mode="json"),
        }
        writer.offer_telemetry(
            event.type, row, observed_monotonic_sec=observed_monotonic_sec
        )
        self._maybe_record_discontinuity(
            capture_id, event, observed_monotonic_sec=observed_monotonic_sec
        )

    def _maybe_record_discontinuity(
        self,
        capture_id: str,
        event: NativeEvent,
        *,
        observed_monotonic_sec: float | None = None,
    ) -> None:
        meta = getattr(event, "packet_meta", None)
        if meta is None or meta.physical_discontinuity_before == "none":
            return
        self._write_discontinuity_row(
            capture_id,
            kind=meta.physical_discontinuity_before,
            characteristic_uuid=meta.characteristic_uuid,
            pkt_index=meta.pkt_index,
            subpkt_tag=meta.subpkt_tag,
            subpkt_index=meta.openmuse_subpkt_index,
            continuity_epoch=meta.continuity_epoch,
            details=f"{event.type} {meta.physical_discontinuity_before}",
            observed_monotonic_sec=observed_monotonic_sec,
            occurrence_id=meta.discontinuity_occurrence_id,
            ble_notification_seq=meta.ble_notification_seq,
            packet_in_notification=meta.packet_in_notification,
        )

    def record_discontinuity(self, run_id: str, event: DiscontinuityEvent) -> None:
        """Persist standalone packet/framing discontinuity from no-sample packets."""
        capture_id = self.by_run.get(run_id)
        if not capture_id:
            return
        self._write_discontinuity_row(
            capture_id,
            kind=event.kind,
            characteristic_uuid=event.characteristic_uuid,
            pkt_index=event.pkt_index,
            subpkt_tag=event.subpkt_tag,
            subpkt_index=event.subpkt_index,
            continuity_epoch=event.continuity_epoch,
            details=event.details,
            observed_monotonic_sec=event.observed_monotonic_sec,
            occurrence_id=event.occurrence_id,
            ble_notification_seq=event.ble_notification_seq,
            packet_in_notification=event.packet_in_notification,
        )

    def _write_discontinuity_row(  # noqa: PLR0913
        self,
        capture_id: str,
        *,
        kind: str,
        characteristic_uuid: str,
        pkt_index: int,
        subpkt_tag: int | None,
        subpkt_index: int | None,
        continuity_epoch: int,
        details: str,
        observed_monotonic_sec: float | None,
        occurrence_id: str | None = None,
        ble_notification_seq: int | None = None,
        packet_in_notification: int | None = None,
    ) -> None:
        obs_round = (
            round(observed_monotonic_sec, 6)
            if observed_monotonic_sec is not None
            else None
        )
        dedup_key: tuple[object, ...] = (
            ("occ", occurrence_id)
            if occurrence_id
            else (
                "coord",
                continuity_epoch,
                characteristic_uuid,
                kind,
                ble_notification_seq,
                packet_in_notification,
                pkt_index,
                subpkt_tag,
                subpkt_index,
                obs_round,
            )
        )
        with self.lock:
            seen = self._recorded_discontinuities.setdefault(
                capture_id, _BoundedDedup()
            )
            if not seen.add_if_new(dedup_key):
                return
            counts = self._discontinuity_counts.setdefault(capture_id, {})
            counts[kind] = counts.get(kind, 0) + 1
            writer = self.telemetry_writers.get(capture_id)
        if writer is None:
            return
        row: dict[str, object] = {
            "stream_schema_version": 1,
            "kind": kind,
            "characteristic_uuid": characteristic_uuid,
            "pkt_index": pkt_index,
            "subpkt_tag": subpkt_tag,
            "subpkt_index": subpkt_index,
            "continuity_epoch": continuity_epoch,
            "details": details,
            "occurrence_id": occurrence_id,
            "ble_notification_seq": ble_notification_seq,
            "packet_in_notification": packet_in_notification,
        }
        writer.offer_telemetry(
            "discontinuities", row, observed_monotonic_sec=observed_monotonic_sec
        )

    def prepare_debug_sink(self, capture_id: str, generation: int) -> Path:
        with self.lock:
            capture = self.get(capture_id)
            if capture.status != "recording":
                raise CaptureError("Cannot arm raw debug unless recording is active.")
            tel_writer = self.telemetry_writers.get(capture_id)
            if tel_writer is None:
                raise CaptureError("Extended telemetry storage is disabled.")
            return tel_writer.prepare_debug_sink(capture_id, generation)

    def unbind_debug_sink(
        self,
        capture_id: str,
        generation: int,
        *,
        cleanup_empty_new: bool = False,
    ) -> None:
        tel_writer = self.telemetry_writers.get(capture_id)
        if tel_writer is not None:
            tel_writer.unbind_debug_sink(
                capture_id, generation, cleanup_empty_new=cleanup_empty_new
            )

    def offer_raw_debug(
        self,
        event: RawDebugEvent,
        *,
        observed_monotonic_sec: float | None = None,
    ) -> bool:
        tel_writer = self.telemetry_writers.get(event.capture_id)
        if tel_writer is None:
            return False
        return tel_writer.offer_raw_debug(
            event, observed_monotonic_sec=observed_monotonic_sec
        )

    def get(self, capture_id: str) -> Capture:
        with self.lock:
            capture = self.store.get(capture_id)
            if capture is None:
                raise CaptureError("Recording is unknown.")
            writer = self.writers.get(capture_id)
            if writer is not None:
                capture = self._merge_live_writer_state(capture, writer)
            return capture

    def _merge_live_writer_state(
        self, capture: Capture, writer: SampleWriter
    ) -> Capture:
        count, elapsed, error = writer.snapshot()
        updates: dict[str, object] = {
            "sample_count": count,
            "elapsed_seconds": elapsed,
        }
        tel_writer = self.telemetry_writers.get(capture.id)
        tel_error: str | None = None
        if tel_writer is not None:
            t_counts, raw_en, incomplete = tel_writer.snapshot_counts()
            updates["telemetry_stream_counts"] = t_counts
            updates["raw_debug_enabled"] = raw_en
            updates["streams_incomplete"] = incomplete
            tel_error = tel_writer.error
        effective_error = error or tel_error
        if tel_error is not None and not writer.stopping.is_set():
            writer.finish()
        if (
            writer.done.is_set() or tel_error is not None
        ) and capture.status == "recording":
            updates.update(
                status="failed" if effective_error else "stopped",
                ended_at=capture.ended_at or datetime.now(UTC),
                message=effective_error or capture.message,
            )
            if self.by_run.get(capture.run_id) == capture.id:
                self.by_run.pop(capture.run_id, None)
        capture = capture.model_copy(update=updates)
        if writer.done.is_set() or tel_error is not None:
            self.store.save(capture)
        return capture

    def list(self) -> list[Capture]:
        return [self.get(capture.id) for capture in self.store.list()]

    def stop(self, capture_id: str, *, reason: str | None = None) -> Capture:
        with self.lock:
            capture = self.get(capture_id)
            writer = self.writers.get(capture_id)
            tel_writer = self.telemetry_writers.get(capture_id)
            if writer is None and tel_writer is None:
                return capture
            if writer is not None:
                writer.finish()
            if tel_writer is not None:
                tel_writer.finish()
        if writer is not None:
            writer.thread.join(timeout=5)
        if tel_writer is not None:
            tel_writer.thread.join(timeout=5)
        return self._finalize_stopped_capture(capture_id, writer, tel_writer, reason)

    def _finalize_stopped_capture(
        self,
        capture_id: str,
        writer: SampleWriter | None,
        tel_writer: TelemetryStreamWriter | None,
        reason: str | None,
    ) -> Capture:
        with self.lock:
            capture = self.get(capture_id)
            updates: dict[str, object] = {}
            incomplete = list(capture.streams_incomplete)
            if writer is not None and not writer.done.is_set():
                updates.update(
                    status="failed",
                    ended_at=datetime.now(UTC),
                    message="Recording writer did not finish; data is incomplete.",
                )
            elif tel_writer is not None and not tel_writer.done.is_set():
                incomplete = sorted(set(incomplete) | {"telemetry_flush_timeout"})
                updates.update(
                    status="failed",
                    ended_at=datetime.now(UTC),
                    message="Telemetry writer did not finish; data is incomplete.",
                    streams_incomplete=tuple(incomplete),
                )
            elif tel_writer is not None and tel_writer.error is not None:
                updates.update(
                    status="failed",
                    ended_at=capture.ended_at or datetime.now(UTC),
                    message=tel_writer.error,
                )
            elif reason and not capture.message:
                updates["message"] = reason
            if tel_writer is not None:
                t_counts, _, t_inc = tel_writer.snapshot_counts()
                updates["telemetry_stream_counts"] = t_counts
                updates["raw_debug_enabled"] = False
                if t_inc:
                    updates["streams_incomplete"] = tuple(
                        sorted(set(incomplete) | set(t_inc))
                    )
            if updates:
                capture = capture.model_copy(update=updates)
            self.store.save(capture)
            # Save manifest before popping live writers so stats/cap persist.
            self._save_manifest(capture)
            all_done = (writer is None or writer.done.is_set()) and (
                tel_writer is None or tel_writer.done.is_set()
            )
            if all_done:
                self.writers.pop(capture_id, None)
                self.telemetry_writers.pop(capture_id, None)
                if self.by_run.get(capture.run_id) == capture_id:
                    self.by_run.pop(capture.run_id, None)
            return self.get(capture.id)

    def has_run(self, run_id: str) -> bool:
        return run_id in self.by_run

    def stop_run(self, run_id: str, reason: str) -> None:
        capture_id = self.by_run.get(run_id)
        if capture_id:
            self.stop(capture_id, reason=reason)

    def markers(self, capture_id: str) -> list[Marker]:
        self.get(capture_id)
        return self.store.markers(capture_id)

    @staticmethod
    def _open_range(markers: list[Marker]) -> Marker | None:
        ended = {marker.range_id for marker in markers if marker.kind == "range_end"}
        return next(
            (
                marker
                for marker in markers
                if marker.kind == "range_start" and marker.range_id not in ended
            ),
            None,
        )

    @staticmethod
    def _validate_time(capture: Capture, at_seconds: float) -> None:
        if not 0 <= at_seconds <= capture.elapsed_seconds:
            raise CaptureError("Marker time is outside this recording.")

    def add_marker(self, capture_id: str, body: MarkerInput) -> Marker:
        with self.lock:
            capture = self.get(capture_id)
            at = body.at_seconds
            if at is None:
                if capture.status != "recording":
                    raise CaptureError(
                        "Enter a retrospective marker time for a stopped recording."
                    )
                at = (
                    (body.clicked_at - capture.started_at).total_seconds()
                    if body.clicked_at
                    else capture.elapsed_seconds
                )
            self._validate_time(capture, at)
            markers = self.store.markers(capture_id)
            opened = self._open_range(markers)
            if len(markers) >= MARKER_LIMIT:
                raise CaptureError("Recording marker limit reached.")
            if body.kind == "range_start" and opened:
                raise CaptureError("Finish the open range before starting another.")
            if body.kind == "range_end" and opened is None:
                raise CaptureError("There is no open range to end.")
            if body.kind == "range_end" and opened and at < opened.at_seconds:
                raise CaptureError("Range end cannot precede its start.")
            marker = Marker(
                id=uuid4().hex,
                capture_id=capture_id,
                signal_context=signal_context(self.root, self.store, capture_id, at),
                kind=body.kind,
                label=opened.label
                if body.kind == "range_end" and opened
                else body.label,
                tags=opened.tags if body.kind == "range_end" and opened else body.tags,
                at_seconds=at,
                original_at_seconds=at,
                clicked_at=body.clicked_at,
                received_at=datetime.now(UTC),
                range_id=(opened.range_id if opened else None)
                if body.kind == "range_end"
                else uuid4().hex
                if body.kind == "range_start"
                else None,
            )
            self.store.save_marker(marker)
            if capture.status != "recording":
                self._save_manifest(capture)
        if (
            body.kind == "range_end"
            and capture.mode == "range"
            and capture.status == "recording"
        ):
            self.stop(capture_id)
        return marker

    def edit_marker(
        self, capture_id: str, marker_id: str, body: MarkerUpdate
    ) -> Marker:
        with self.lock:
            capture = self.get(capture_id)
            self._validate_time(capture, body.at_seconds)
            markers = self.store.markers(capture_id)
            marker = next((item for item in markers if item.id == marker_id), None)
            if marker is None:
                raise CaptureError("Marker is unknown for this recording.")
            other = (
                next(
                    (
                        item
                        for item in markers
                        if item.id != marker.id and item.range_id == marker.range_id
                    ),
                    None,
                )
                if marker.range_id
                else None
            )
            if other and (
                (marker.kind == "range_start" and body.at_seconds > other.at_seconds)
                or (marker.kind == "range_end" and body.at_seconds < other.at_seconds)
            ):
                raise CaptureError("Range end cannot precede its start.")
            changed = revise_marker(marker, body)
            if body.at_seconds != marker.at_seconds:
                changed = changed.model_copy(
                    update={
                        "signal_context": signal_context(
                            self.root, self.store, capture_id, body.at_seconds
                        )
                    }
                )
            changes = [changed]
            changes.extend(revise_range_peer(marker, changed, other))
            self.store.save_markers(changes)
            if capture.status != "recording":
                self._save_manifest(capture)
            return changed

    def manifest(self, capture_id: str) -> dict[str, object]:
        capture = self.get(capture_id)
        markers = self.markers(capture_id)
        opened = self._open_range(markers)
        on_disk = (
            self._load_manifest_from_disk(capture_id)
            if self.telemetry_writers.get(capture_id) is None
            else None
        )
        handshake = self._handshakes.get(capture_id)
        if (
            handshake is None
            and on_disk
            and isinstance(on_disk.get("handshake_snapshot"), dict)
        ):
            handshake = ControlAllowlistSnapshot.model_validate_json(
                json.dumps(on_disk["handshake_snapshot"])
            )
        streams = self._build_streams_manifest(capture, on_disk)
        tel_writer = self.telemetry_writers.get(capture_id)
        disc_counts = self._resolve_disc_counts(capture_id, on_disk)
        debug_policy = self._resolve_debug_policy(capture, tel_writer, on_disk)
        return {
            **capture.model_dump(mode="json"),
            "manifest_schema_version": 2,
            "clock_validation": "unvalidated",
            "marker_clock": (
                "Seconds from recording start; compare to sample elapsed_seconds."
            ),
            "signal_context_meaning": (
                "Evidence at marker save/edit time: saved frames "
                "within +/-1 host second. "
                "Does not establish continuous coverage, units or electrode contact."
            ),
            "samples_file": "samples.ndjson",
            "index_block_frames": INDEX_BLOCK_SIZE,
            "contact_quality": "unknown",
            "units_validation": "unvalidated",
            "sample_format": "Decoded EEG events; not original Bluetooth packets.",
            "elapsed_clock": (
                "Host monotonic observation time; click timestamps use "
                "browser UTC relative to recording start."
            ),
            "open_range": opened.range_id if opened else None,
            "markers": [marker.model_dump(mode="json") for marker in markers],
            "handshake_snapshot": (
                handshake.model_dump(mode="json") if handshake is not None else None
            ),
            "streams": streams,
            "integrity_summary": {
                "discontinuity_counts": disc_counts,
                "streams_incomplete": list(capture.streams_incomplete),
            },
            "raw_debug_policy": debug_policy,
        }

    def _load_manifest_from_disk(self, capture_id: str) -> dict[str, Any] | None:
        path = self.root / capture_id / "manifest.json"
        if not path.is_file() or path.is_symlink():
            return None
        try:
            loaded = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            return None
        return loaded if isinstance(loaded, dict) else None

    def _resolve_disc_counts(
        self, capture_id: str, on_disk: dict[str, Any] | None
    ) -> dict[str, int]:
        mem = self._discontinuity_counts.get(capture_id)
        if mem:
            return dict(mem)
        if on_disk and isinstance(on_disk.get("integrity_summary"), dict):
            saved = on_disk["integrity_summary"].get("discontinuity_counts")
            if isinstance(saved, dict):
                return {str(k): int(v) for k, v in saved.items()}
        return {}

    def _resolve_debug_policy(
        self,
        capture: Capture,
        tel_writer: TelemetryStreamWriter | None,
        on_disk: dict[str, Any] | None,
    ) -> dict[str, object]:
        if tel_writer is not None:
            dbg_exists = (self.root / capture.id / "debug_raw_ble.ndjson").exists()
            return {
                "default_enabled": False,
                "enabled_during_capture": bool(
                    capture.raw_debug_enabled
                    or tel_writer.debug_stats.row_count > 0
                    or dbg_exists
                ),
                "max_bytes": tel_writer.max_debug_bytes,
                "completeness": tel_writer.debug_stats.completeness,
            }
        if on_disk and isinstance(on_disk.get("raw_debug_policy"), dict):
            return dict(on_disk["raw_debug_policy"])
        dbg_exists = (self.root / capture.id / "debug_raw_ble.ndjson").exists()
        return {
            "default_enabled": False,
            "enabled_during_capture": bool(capture.raw_debug_enabled or dbg_exists),
            "max_bytes": configured_max_debug_bytes(),
            "completeness": "complete" if dbg_exists else "disabled_by_default",
        }

    def _build_streams_manifest(
        self, capture: Capture, on_disk: dict[str, Any] | None = None
    ) -> dict[str, object]:
        tel_writer = self.telemetry_writers.get(capture.id)
        writer = self.writers.get(capture.id)
        rec_stats = self._recovered_stats.get(capture.id)
        disk_streams = (
            on_disk.get("streams")
            if on_disk and isinstance(on_disk.get("streams"), dict)
            else None
        )
        avail = initial_stream_states(
            capture.transport or "openmuse", self._presets.get(capture.id, "p1041")
        )
        folder = self.root / capture.id
        entries: dict[str, object] = {}
        for name, meta in _STREAM_META.items():
            filename = str(meta["file"])
            path = folder / filename
            saved_entry = (
                disk_streams.get(name)
                if isinstance(disk_streams, dict)
                and isinstance(disk_streams.get(name), dict)
                else None
            )
            stats = _stats_for_stream(
                name, capture, path, tel_writer, writer, rec_stats, saved_entry
            )
            availability = (
                str(saved_entry["availability_status"])
                if tel_writer is None
                and saved_entry is not None
                and isinstance(saved_entry.get("availability_status"), str)
                else _manifest_availability(
                    name,
                    capture,
                    stats.row_count,
                    avail.get(name, "expected_not_yet_observed"),
                )
            )
            observed_ch = list(stats.observed_channels) if stats.row_count > 0 else []
            observed_rate: float | None = (
                stats.observed_nominal_rates_hz[0]
                if stats.row_count > 0 and len(stats.observed_nominal_rates_hz) == 1
                else None
            )
            entries[name] = {
                "file": filename,
                "stream_schema_version": 1,
                "availability_status": availability,
                "row_count": stats.row_count,
                "byte_count": stats.byte_count,
                "first_elapsed_seconds": stats.first_elapsed_seconds,
                "last_elapsed_seconds": stats.last_elapsed_seconds,
                "nominal_rate_hz": observed_rate,
                "channels": observed_ch,
                "observed_channels": list(stats.observed_channels),
                "observed_source_tags": list(stats.observed_source_tags),
                "observed_nominal_rates_hz": list(stats.observed_nominal_rates_hz),
                "observed_variants": [dict(v) for v in stats.observed_variants],
                "expected_channels": meta["expected_channels"],
                "expected_nominal_rate_hz": meta["expected_nominal_rate_hz"],
                "expected_variants": meta["expected_variants"],
                "units": meta["units"],
                "clock_provenance": meta["clock_provenance"],
                "completeness": stats.completeness,
                "error": stats.error,
            }
        return entries

    def _save_manifest(self, capture: Capture) -> None:
        path = self.root / capture.id / "manifest.json"
        temporary = path.with_suffix(".tmp")
        try:
            validate_private_output_path(self.root, path, self.project_root)
            validate_private_output_path(self.root, temporary, self.project_root)
            temporary.write_text(json.dumps(self.manifest(capture.id), indent=2) + "\n")
            os.chmod(temporary, 0o600)
            with temporary.open("rb") as source:
                os.fsync(source.fileno())
            temporary.replace(path)
        except (OSError, CaptureError):
            with suppress(OSError):
                temporary.unlink(missing_ok=True)
            self.store.save(
                capture.model_copy(
                    update={
                        "status": "failed",
                        "message": "Recording manifest write failed.",
                    }
                )
            )

    def ensure_exportable(self, capture_id: str) -> Capture:
        capture = self.get(capture_id)
        if capture.status == "recording":
            raise CaptureError("Stop recording before exporting samples.")
        if not (self.root / capture.id / "samples.ndjson").is_file():
            raise CaptureError("Recording sample file is unavailable.")
        return capture

    def stream_csv(
        self, capture_id: str, stream_name: ExportableTelemetryStream
    ) -> Iterator[str]:
        if stream_name not in STREAM_FILENAMES:
            raise CaptureError("Unsupported telemetry export stream.")
        capture = self.ensure_exportable(capture_id)
        return export_telemetry_stream_csv(
            self.root, self.project_root, capture, stream_name
        )

    def samples_csv(self, capture_id: str) -> Iterator[str]:
        capture = self.ensure_exportable(capture_id)
        path = self.root / capture.id / "samples.ndjson"
        yield csv_row(
            [
                "sequence",
                "elapsed_seconds",
                "timestamp_us",
                "timestamp_source",
                "channel",
                "value",
                "capture_id",
                "range_id",
            ]
        )
        for _, row in read_samples(
            path, allow_partial=capture.status in {"failed", "interrupted"}
        ):
            yield from sample_csv_rows(row.event, row.elapsed_seconds, capture.id)

    def range_csv(self, capture_id: str, range_id: str) -> Iterator[str]:
        capture, start, end = self.range_bounds(capture_id, range_id)
        yield csv_row(
            [
                "sequence",
                "elapsed_seconds",
                "timestamp_us",
                "timestamp_source",
                "channel",
                "value",
                "capture_id",
                "range_id",
            ]
        )
        offset = self.store.first_block(capture.id, start, end) or 0
        for _, row in read_samples(
            self.root / capture.id / "samples.ndjson",
            offset=offset,
            allow_partial=capture.status in {"failed", "interrupted"},
        ):
            if row.elapsed_seconds > end:
                break
            if row.elapsed_seconds >= start:
                yield from sample_csv_rows(
                    row.event, row.elapsed_seconds, capture.id, range_id
                )

    def range_bounds(
        self, capture_id: str, range_id: str
    ) -> tuple[Capture, float, float]:
        capture = self.ensure_exportable(capture_id)
        pair = {
            marker.kind: marker
            for marker in self.markers(capture_id)
            if marker.range_id == range_id
        }
        if "range_start" not in pair or "range_end" not in pair:
            raise CaptureError("A completed range is required for export.")
        return capture, pair["range_start"].at_seconds, pair["range_end"].at_seconds

    def markers_csv(self, capture_id: str) -> Iterator[str]:
        yield csv_row(
            [
                "id",
                "kind",
                "label",
                "at_seconds",
                "original_at_seconds",
                "range_id",
                "revision",
                "clicked_at",
                "received_at",
                "tags",
                "history",
                "signal_context",
            ]
        )
        for marker in self.markers(capture_id):
            yield csv_row(
                [
                    marker.id,
                    marker.kind,
                    marker.label,
                    marker.at_seconds,
                    marker.original_at_seconds,
                    marker.range_id or "",
                    marker.revision,
                    str(marker.clicked_at or ""),
                    str(marker.received_at),
                    json.dumps(marker.tags),
                    json.dumps(
                        [item.model_dump(mode="json") for item in marker.history]
                    ),
                    marker.signal_context,
                ]
            )


def _scan_discontinuity_counts(
    root: Path, project_root: Path, capture_id: str
) -> dict[str, int]:
    from backend.capture.telemetry_readers import read_telemetry_ndjson  # noqa: PLC0415

    counts: dict[str, int] = {}
    with suppress(OSError, CaptureError):
        for row in read_telemetry_ndjson(
            root, project_root, capture_id, "discontinuities", allow_partial=True
        ):
            kind = str(row.get("kind", ""))
            if kind:
                counts[kind] = counts.get(kind, 0) + 1
    return counts


def _stats_for_stream(  # noqa: PLR0913, PLR0917 -- Combines live/recovered/saved stats sources cleanly.
    name: str,
    capture: Capture,
    path: Path,
    tel_writer: TelemetryStreamWriter | None,
    writer: SampleWriter | None = None,
    rec_stats: dict[str, StreamStats] | None = None,
    saved_entry: dict[str, Any] | None = None,
) -> StreamStats:
    if name == "samples":
        byte_count = path.stat().st_size if path.is_file() else 0
        first_el = (
            writer.first_sample_elapsed
            if writer is not None and writer.first_sample_elapsed is not None
            else (
                saved_entry.get("first_elapsed_seconds")
                if saved_entry is not None
                else (0.0 if capture.sample_count else None)
            )
        )
        obs_ch = (
            list(writer.observed_channels)
            if writer is not None and writer.observed_channels
            else (
                list(saved_entry.get("observed_channels", []))
                if saved_entry is not None
                else (list(PRIMARY_EEG_CHANNELS) if capture.sample_count else [])
            )
        )
        obs_rates = [256.0] if capture.sample_count else []
        return StreamStats(
            row_count=capture.sample_count,
            byte_count=byte_count,
            first_elapsed_seconds=first_el
            if isinstance(first_el, (int, float))
            else None,
            last_elapsed_seconds=capture.elapsed_seconds
            if capture.sample_count
            else None,
            completeness="complete" if capture.status == "stopped" else capture.status,
            observed_channels=obs_ch,
            observed_nominal_rates_hz=obs_rates,
        )
    if tel_writer is not None:
        return (
            tel_writer.debug_stats
            if name == "debug_raw_ble"
            else tel_writer.stats[name]
        )
    if rec_stats is not None and name in rec_stats:
        return rec_stats[name]
    if saved_entry is not None:
        fe = saved_entry.get("first_elapsed_seconds")
        le = saved_entry.get("last_elapsed_seconds")
        err = saved_entry.get("error")
        return StreamStats(
            row_count=int(saved_entry.get("row_count", 0)),
            byte_count=int(saved_entry.get("byte_count", 0)),
            first_elapsed_seconds=float(fe) if isinstance(fe, (int, float)) else None,
            last_elapsed_seconds=float(le) if isinstance(le, (int, float)) else None,
            completeness=str(saved_entry.get("completeness", "complete")),
            error=str(err) if isinstance(err, str) else None,
            observed_channels=[
                str(c) for c in saved_entry.get("observed_channels", [])
            ],
            observed_source_tags=[
                str(t) for t in saved_entry.get("observed_source_tags", [])
            ],
            observed_nominal_rates_hz=[
                float(r)
                for r in saved_entry.get("observed_nominal_rates_hz", [])
                if isinstance(r, (int, float)) and not isinstance(r, bool)
            ],
            observed_variants=[
                dict(v)
                for v in saved_entry.get("observed_variants", [])
                if isinstance(v, dict)
            ],
        )
    count = capture.telemetry_stream_counts.get(name, 0)
    byte_count = path.stat().st_size if path.is_file() else 0
    comp = (
        "incomplete"
        if name in capture.streams_incomplete
        else (
            "disabled_by_default"
            if name == "debug_raw_ble" and count == 0
            else "complete"
        )
    )
    return StreamStats(row_count=count, byte_count=byte_count, completeness=comp)


def _manifest_availability(
    name: str, capture: Capture, row_count: int, initial_state: str
) -> str:
    if name == "debug_raw_ble":
        return "live_unvalidated" if row_count > 0 else "disabled_by_default"
    if name == "discontinuities":
        return "live_unvalidated" if row_count > 0 else "expected_not_yet_observed"
    if row_count == 0:
        return initial_state
    if name == "drl_ref":
        return "undecoded_pending_spec"
    return "live_unvalidated"


def revise_range_peer(
    before: Marker, after: Marker, peer: Marker | None
) -> list[Marker]:
    """Propagate only edited fields; preserve divergent legacy endpoint metadata."""
    if peer is None:
        return []
    label = after.label if before.label != after.label else peer.label
    tags = after.tags if before.tags != after.tags else peer.tags
    if (label, tags) == (peer.label, peer.tags):
        return []
    return [
        revise_marker(
            peer, MarkerUpdate(label=label, tags=tags, at_seconds=peer.at_seconds)
        )
    ]


def revise_marker(marker: Marker, body: MarkerUpdate) -> Marker:
    """Activity observations: preserve metadata when old clients omit tags."""
    return marker.model_copy(
        update={
            "label": body.label,
            "tags": marker.tags if body.tags is None else body.tags,
            "at_seconds": body.at_seconds,
            "revision": marker.revision + 1,
            "history": (
                *marker.history,
                MarkerRevision(
                    label=marker.label,
                    signal_context=marker.signal_context,
                    tags=marker.tags,
                    at_seconds=marker.at_seconds,
                    changed_at=datetime.now(UTC),
                ),
            ),
        }
    )


def csv_row(values: list[object]) -> str:
    output = io.StringIO()
    csv.writer(output).writerow(values)
    return output.getvalue()


def sample_csv_rows(
    event: EegEvent, elapsed: float, capture_id: str, range_id: str = ""
) -> Iterator[str]:
    for channel, value in zip(event.channels, event.values, strict=True):
        yield csv_row(
            [
                event.sequence,
                elapsed,
                event.timestamp_us,
                event.timestamp_source,
                channel,
                value,
                capture_id,
                range_id,
            ]
        )
