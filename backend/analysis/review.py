"""Read canonical capture rows and publish immutable, private derived reports.

First-party offline review. Canonical format: backend.capture.samples.SampleRow.
Marker and range semantics follow CaptureManager. Reopening a saved report only
reads its own JSON. Run guide: docs/brain-model-research/FIRST-PASS-IMPLEMENTATION.md.
"""

import os
import re
from contextlib import suppress
from datetime import UTC, datetime
from hashlib import sha256
from pathlib import Path
from tempfile import NamedTemporaryFile

from pydantic import ValidationError

from backend.acquisition.protocol import MAX_EVENT_BYTES
from backend.analysis.models import (
    MAX_CHANNELS,
    MAX_SELECTED_SAMPLES,
    Review,
    ReviewIndex,
)
from backend.analysis.spectral import WindowAnalysis
from backend.capture.manager import CaptureManager
from backend.capture.models import Capture, CaptureError, Marker
from backend.capture.samples import SampleRow

CAPTURE_ID = re.compile(r"[0-9a-f]{32}")
REPORT_ID = re.compile(r"[0-9a-f]{64}")
MAX_REPORT_BYTES = 16 * 1024 * 1024
METHOD_WARNINGS = (
    "256 Hz is nominal. Physical sample timing, channel units, and packet loss "
    "are unvalidated. Contact quality is unknown.",
    "Waveform and window times use elapsed host observation time.",
    "Relative alpha is exploratory frequency power. Labels are user observations, "
    "and alpha does not measure a mental state or establish a cause.",
)


class ReviewNotFound(CaptureError):
    """The requested report does not exist for this recording."""


def _capture_folder(captures: CaptureManager, capture_id: str) -> Path:
    if not CAPTURE_ID.fullmatch(capture_id):
        raise CaptureError("Invalid recording path.")
    folder = captures.root / capture_id
    if folder.is_symlink():
        raise CaptureError("Invalid recording path.")
    return folder


def _analysis_folder(folder: Path) -> Path:
    analysis = folder / "analysis"
    if analysis.is_symlink() or (analysis.exists() and not analysis.is_dir()):
        raise CaptureError("Invalid analysis path.")
    return analysis


def _capture_metadata(captures: CaptureManager, capture_id: str) -> Capture:
    # The manager's live status accessor can reconcile a finished writer. Review
    # only reads the already persisted capture and leaves reconciliation to capture.
    capture = captures.store.get(capture_id)
    if capture is None:
        raise CaptureError("Recording is unknown.")
    return capture


def _range_selection(
    capture: Capture, markers: list[Marker], range_id: str | None
) -> tuple[float, float, tuple[Marker, ...]]:
    if range_id is None:
        return 0.0, capture.elapsed_seconds, tuple(markers)
    pair = {marker.kind: marker for marker in markers if marker.range_id == range_id}
    if "range_start" not in pair or "range_end" not in pair:
        raise CaptureError("A completed range is required for review.")
    start, end = pair["range_start"].at_seconds, pair["range_end"].at_seconds
    if not 0 <= start <= end <= capture.elapsed_seconds:
        raise CaptureError("Invalid recording range boundaries.")
    return (
        start,
        end,
        tuple(marker for marker in markers if start <= marker.at_seconds <= end),
    )


def _read_row(line: bytes) -> SampleRow:
    if not line.endswith(b"\n"):
        raise CaptureError("Recording has an incomplete sample row.")
    try:
        row = SampleRow.model_validate_json(line)
    except ValidationError:
        raise CaptureError("Recording has an invalid sample row.") from None
    if len(row.event.channels) > MAX_CHANNELS:
        raise CaptureError("Analysis supports at most four channels.")
    return row


def _file_identity(info: os.stat_result) -> tuple[int, ...]:
    return info.st_dev, info.st_ino, info.st_size, info.st_mtime_ns, info.st_ctime_ns


def _analyze_source(
    path: Path, capture: Capture, start: float, end: float, *, whole: bool
) -> tuple[WindowAnalysis, str, bool]:
    if path.is_symlink() or not path.is_file():
        raise CaptureError(
            "Recording sample file is unavailable or has an invalid path."
        )
    analysis = WindowAnalysis(start, end)
    digest = sha256()
    last_elapsed, source_size = 0.0, 0
    partial_tail = False
    try:
        with path.open("rb") as source:
            original = os.fstat(source.fileno())
            while line := source.readline(MAX_EVENT_BYTES + 1024):
                digest.update(line)
                if (
                    capture.status in {"failed", "interrupted"}
                    and not line.endswith(b"\n")
                    and source.tell() == original.st_size
                ):
                    partial_tail = True
                    break
                row = _read_row(line)
                if row.elapsed_seconds < last_elapsed:
                    raise CaptureError(
                        "Recording sample elapsed times are out of order."
                    )
                last_elapsed = row.elapsed_seconds
                source_size += 1
                if whole or start <= last_elapsed <= end:
                    if analysis.sample_count >= MAX_SELECTED_SAMPLES:
                        raise CaptureError(
                            f"Review is limited to {MAX_SELECTED_SAMPLES:,} "
                            "selected samples."
                        )
                    analysis.add(row)
            if (
                _file_identity(original) != _file_identity(path.stat())
                or path.is_symlink()
            ):
                raise CaptureError("Recording sample file changed during review.")
    except OSError:
        raise CaptureError("Recording samples could not be read.") from None
    if source_size != capture.sample_count:
        raise CaptureError(
            "Recording sample count differs from saved capture metadata."
        )
    return analysis, digest.hexdigest(), partial_tail


def _report_id(report: Review, *, from_saved: bool = False) -> str:
    # Creation time is excluded so retries and concurrent requests share a report.
    # Hashing the derived payload detects changes to its data as well as provenance.
    # Bookmark continuity adds optional marker context. Validate old saved reports
    # against fields actually present on disk, without injecting new defaults.
    content = report.model_dump_json(
        exclude={"id", "created_at"}, exclude_unset=from_saved
    )
    return sha256(content.encode("utf-8")).hexdigest()


def _read_saved(path: Path, capture_id: str, report_id: str) -> Review:
    if path.is_symlink() or (path.exists() and not path.is_file()):
        raise CaptureError("Invalid saved review path.")
    try:
        with path.open("rb") as source:
            content = source.read(MAX_REPORT_BYTES + 1)
        if len(content) > MAX_REPORT_BYTES:
            raise CaptureError("Saved review exceeds the offline review size limit.")
        report = Review.model_validate_json(content)
    except FileNotFoundError:
        raise ReviewNotFound("Saved review was not found.") from None
    except (OSError, ValidationError):
        raise CaptureError("Saved review is invalid or unavailable.") from None
    if (
        report.capture_id != capture_id
        or report.id != report_id
        or report.id != _report_id(report, from_saved=True)
    ):
        raise CaptureError("Saved review has an invalid content identifier.")
    return report


def _publish(folder: Path, report: Review) -> Review:
    payload = report.model_dump_json().encode("utf-8")
    if len(payload) > MAX_REPORT_BYTES:
        raise CaptureError("Review exceeds the offline review size limit.")
    destination = folder / f"{report.id}.json"
    temporary: Path | None = None
    try:
        folder.mkdir(mode=0o700, exist_ok=True)
        with NamedTemporaryFile(dir=folder, prefix=".review-", delete=False) as output:
            temporary = Path(output.name)
            output.write(payload)
            output.flush()
            os.fsync(output.fileno())
        # A hard link publishes complete content without replacing an existing
        # immutable report, even when two analysis requests finish together.
        os.link(temporary, destination)
    except FileExistsError:
        return _read_saved(destination, report.capture_id, report.id)
    except OSError:
        raise CaptureError("Review storage could not be written.") from None
    finally:
        if temporary is not None:
            with suppress(OSError):
                temporary.unlink()
    return report


def generate_review(
    captures: CaptureManager, capture_id: str, range_id: str | None = None
) -> Review:
    """Generate a bounded review against one source file and marker snapshot."""
    folder = _capture_folder(captures, capture_id)
    with captures.lock:
        capture = _capture_metadata(captures, capture_id)
        writer = captures.writers.get(capture_id)
        if capture.status == "recording" or (
            writer is not None and not writer.done.is_set()
        ):
            raise CaptureError("Stop recording before creating a review.")
        markers = captures.store.markers(capture_id)
    start, end, selected_markers = _range_selection(capture, markers, range_id)
    analysis, checksum, partial_tail = _analyze_source(
        folder / "samples.ndjson", capture, start, end, whole=range_id is None
    )
    warnings = _review_warnings(capture, analysis, partial_tail=partial_tail)
    report = Review(
        id="0" * 64,
        capture_id=capture.id,
        range_id=range_id,
        created_at=datetime.now(UTC),
        capture_status=capture.status,
        source_sha256=checksum,
        sample_count=analysis.sample_count,
        labels=tuple(
            dict.fromkeys(
                label
                for marker in selected_markers
                for label in (marker.label, *marker.tags)
            )
        ),
        markers=selected_markers,
        channels=analysis.finish(),
        warnings=warnings,
    )
    return _publish(
        _analysis_folder(_capture_folder(captures, capture_id)),
        report.model_copy(update={"id": _report_id(report)}),
    )


def _review_warnings(
    capture: Capture, analysis: WindowAnalysis, *, partial_tail: bool
) -> tuple[str, ...]:
    warnings: list[str] = list(METHOD_WARNINGS)
    if capture.status != "stopped":
        warnings.append("This recording ended with incomplete capture status.")
    if partial_tail:
        warnings.append("The analysis omitted the partial final sample row.")
    if analysis.observed_breaks:
        warnings.append(
            "Detected discontinuities that invalidate any spanning windows: "
            + ", ".join(sorted(analysis.observed_breaks))
            + "."
        )
    return tuple(warnings)


def get_review(captures: CaptureManager, capture_id: str, report_id: str) -> Review:
    """Reopen a report without rereading the recording or its latest markers."""
    if not REPORT_ID.fullmatch(report_id):
        raise CaptureError("Invalid review identifier.")
    folder = _capture_folder(captures, capture_id)
    _capture_metadata(captures, capture_id)
    return _read_saved(
        _analysis_folder(folder) / f"{report_id}.json", capture_id, report_id
    )


def list_reviews(captures: CaptureManager, capture_id: str) -> list[ReviewIndex]:
    """Return saved report metadata without sending signal values."""
    folder = _capture_folder(captures, capture_id)
    _capture_metadata(captures, capture_id)
    analysis = _analysis_folder(folder)
    if not analysis.exists():
        return []
    try:
        reports = [
            _read_saved(path, capture_id, path.stem).index()
            for path in analysis.glob("*.json")
            if REPORT_ID.fullmatch(path.stem)
        ]
    except OSError:
        raise CaptureError("Saved reviews could not be listed.") from None
    return sorted(
        reports, key=lambda report: (report.created_at, report.id), reverse=True
    )
