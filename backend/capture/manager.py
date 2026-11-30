"""One optional recording sink per live run, with persistent editable markers.

Capability: activity capture. First-party orchestration of optional recording,
editable markers and exact exports; not imported from a research repository.
Related: api.py, store.py, writer.py, samples.py and labs/service.py.
Run/data-preservation boundaries: docs/CAPABILITY-MAP.md#activity-capture.
"""

from __future__ import annotations

import csv
import io
import json
from collections.abc import Iterator
from datetime import UTC, datetime
from pathlib import Path
from threading import RLock
from time import monotonic
from typing import Literal
from uuid import uuid4

from backend.acquisition.protocol import EegEvent
from backend.acquisition.store import Run
from backend.capture.marker_context import signal_context
from backend.capture.models import (
    Capture,
    CaptureError,
    Marker,
    MarkerInput,
    MarkerRevision,
    MarkerUpdate,
)
from backend.capture.samples import read_samples
from backend.capture.store import CaptureStore
from backend.capture.writer import INDEX_BLOCK_SIZE, SampleWriter

MARKER_LIMIT = 10000


class CaptureManager:
    def __init__(self, database: Path, root: Path, *, queue_limit: int = 2048):
        self.root = root
        self.store = CaptureStore(database)
        self.queue_limit = queue_limit
        self.lock = RLock()
        self.writers: dict[str, SampleWriter] = {}
        self.by_run: dict[str, str] = {}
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
            # Preserve the valid prefix and mark the whole segment incomplete.
            pass
        if count % INDEX_BLOCK_SIZE:
            self.store.add_block(capture.id, block_offset, block_first, elapsed)
        recovered = capture.model_copy(
            update={
                "status": "interrupted",
                "ended_at": datetime.now(UTC),
                "sample_count": count,
                "elapsed_seconds": max(elapsed, capture.elapsed_seconds),
                "message": "Service restarted; recording segment is incomplete.",
            }
        )
        self.store.save(recovered)
        self._save_manifest(recovered)

    def start(
        self, run: Run, *, mode: Literal["continuous", "range"] = "continuous"
    ) -> Capture:
        with self.lock:
            if run.id in self.by_run:
                previous = self.get(self.by_run[run.id])
                if previous.status == "recording":
                    raise CaptureError(
                        "A recording is already active for this connection."
                    )
            previous_id = self.by_run.get(run.id)
            if previous_id:
                previous_writer = self.writers.get(previous_id)
                if previous_writer and not previous_writer.done.is_set():
                    raise CaptureError("Previous recording is still closing.")
                self.stop(previous_id)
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
            try:
                self.root.mkdir(parents=True, exist_ok=True, mode=0o700)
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
            except OSError as error:
                self.store.save(
                    capture.model_copy(
                        update={
                            "status": "failed",
                            "ended_at": datetime.now(UTC),
                            "message": "Recording storage could not be opened.",
                        }
                    )
                )
                raise CaptureError("Recording storage could not be opened.") from error
            self.writers[capture.id] = writer
            self.by_run[run.id] = capture.id
            self.store.save(capture)
            return capture

    def offer(self, run_id: str, event: EegEvent) -> None:
        # No SQLite/file access on the acquisition event path.
        capture_id = self.by_run.get(run_id)
        writer = self.writers.get(capture_id) if capture_id else None
        if writer is not None:
            writer.offer(event)

    def get(self, capture_id: str) -> Capture:
        with self.lock:
            capture = self.store.get(capture_id)
            if capture is None:
                raise CaptureError("Recording is unknown.")
            writer = self.writers.get(capture_id)
            if writer is not None:
                count, elapsed, error = writer.snapshot()
                updates: dict[str, object] = {
                    "sample_count": count,
                    "elapsed_seconds": elapsed,
                }
                if writer.done.is_set() and capture.status == "recording":
                    updates.update(
                        status="failed" if error else "stopped",
                        ended_at=capture.ended_at or datetime.now(UTC),
                        message=error or capture.message,
                    )
                capture = capture.model_copy(update=updates)
                if writer.done.is_set():
                    self.store.save(capture)
            return capture

    def list(self) -> list[Capture]:
        return [self.get(capture.id) for capture in self.store.list()]

    def stop(self, capture_id: str, *, reason: str | None = None) -> Capture:
        with self.lock:
            capture = self.get(capture_id)
            writer = self.writers.get(capture_id)
            if writer is None:
                return capture
            writer.finish()
        # Joining without the manager lock keeps offer() and status calls bounded.
        writer.thread.join(timeout=5)
        with self.lock:
            capture = self.get(capture_id)
            if not writer.done.is_set():
                capture = capture.model_copy(
                    update={
                        "status": "failed",
                        "ended_at": datetime.now(UTC),
                        "message": "Recording writer did not finish; "
                        "data is incomplete.",
                    }
                )
            elif reason and not capture.message:
                capture = capture.model_copy(update={"message": reason})
            self.store.save(capture)
            if writer.done.is_set():
                self.writers.pop(capture_id, None)
                if self.by_run.get(capture.run_id) == capture_id:
                    self.by_run.pop(capture.run_id, None)
            self._save_manifest(capture)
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
        return {
            **capture.model_dump(mode="json"),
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
        }

    def _save_manifest(self, capture: Capture) -> None:
        path = self.root / capture.id / "manifest.json"
        try:
            temporary = path.with_suffix(".tmp")
            temporary.write_text(json.dumps(self.manifest(capture.id), indent=2) + "\n")
            temporary.replace(path)
        except OSError:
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
