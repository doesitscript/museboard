"""Validated, bounded access to one stopped capture for registered algorithms.

First-party source boundary for the user-directed stored-session algorithm plan.
Keep canonical capture samples read-only and outside algorithm report storage.
"""

import os
import re
from collections.abc import Iterator
from dataclasses import dataclass
from hashlib import sha256
from pathlib import Path
from typing import Protocol

from backend.analysis.models import MAX_CHANNELS, MAX_SELECTED_SAMPLES
from backend.capture.models import Capture, CaptureError, Marker
from backend.capture.samples import SampleRow, read_samples

CAPTURE_ID = re.compile(r"[0-9a-f]{32}")
SOURCE_WARNINGS = (
    "Physical timing, channel units, packet loss and electrode contact are not "
    "independently validated.",
    "Spike candidates are exploratory signal events, not clinical or activity labels.",
)


class CaptureAccess(Protocol):
    @property
    def root(self) -> Path: ...

    def get(self, capture_id: str) -> Capture: ...

    def markers(self, capture_id: str) -> list[Marker]: ...


@dataclass(frozen=True)
class AnalysisSource:
    capture: Capture
    _sample_path: Path
    _sample_identity: tuple[int, ...]
    source_sha256: str
    marker_snapshot: tuple[Marker, ...]
    marker_snapshot_sha256: str
    partial_tail: bool
    warnings: tuple[str, ...]

    def samples(self) -> Iterator[SampleRow]:
        """Return a fresh validated iterator over canonical source rows."""
        for _, row in read_samples(self._sample_path, allow_partial=self.partial_tail):
            yield row

    def verify_unchanged(self) -> None:
        """Ensure the algorithm read the same source bytes that were fingerprinted."""
        digest, identity = _fingerprint(self._sample_path)
        if identity != self._sample_identity or digest != self.source_sha256:
            raise CaptureError("Recording sample file changed during analysis.")


def _file_identity(info: os.stat_result) -> tuple[int, ...]:
    # Windows can report different ctime values from fstat and path.stat for the
    # same open file. Content hashes remain the authoritative mutation check.
    return info.st_dev, info.st_ino, info.st_size, info.st_mtime_ns


def _fingerprint(path: Path) -> tuple[str, tuple[int, ...]]:
    if path.is_symlink() or not path.is_file():
        raise CaptureError(
            "Recording sample file is unavailable or has an invalid path."
        )
    digest = sha256()
    try:
        with path.open("rb") as source:
            original = os.fstat(source.fileno())
            for block in iter(lambda: source.read(65536), b""):
                digest.update(block)
            identity = _file_identity(original)
            if identity != _file_identity(path.stat()) or path.is_symlink():
                raise CaptureError("Recording sample file changed during analysis.")
    except OSError:
        raise CaptureError("Recording samples could not be read.") from None
    return digest.hexdigest(), identity


def _has_partial_tail(path: Path, size: int) -> bool:
    if size == 0:
        return False
    try:
        with path.open("rb") as source:
            source.seek(-1, os.SEEK_END)
            return source.read(1) != b"\n"
    except OSError:
        raise CaptureError("Recording samples could not be read.") from None


def _validate_sample_count(path: Path, capture: Capture, partial_tail: bool) -> None:
    count = 0
    try:
        for _, row in read_samples(path, allow_partial=partial_tail):
            if len(row.event.channels) > MAX_CHANNELS:
                raise CaptureError("Analysis supports at most four channels.")
            count += 1
            if count > MAX_SELECTED_SAMPLES:
                raise CaptureError(
                    f"Analysis is limited to {MAX_SELECTED_SAMPLES:,} samples."
                )
    except OSError:
        raise CaptureError("Recording samples could not be read.") from None
    if count != capture.sample_count:
        raise CaptureError(
            "Recording sample count differs from saved capture metadata."
        )


def load_analysis_source(captures: CaptureAccess, capture_id: str) -> AnalysisSource:
    """Validate metadata and source bytes before handing them to an algorithm."""
    if not CAPTURE_ID.fullmatch(capture_id):
        raise CaptureError("Invalid recording path.")
    capture = captures.get(capture_id)
    if capture.status == "recording":
        raise CaptureError("Stop recording before running an analysis.")

    folder = captures.root / capture_id
    path = folder / "samples.ndjson"
    if folder.is_symlink():
        raise CaptureError("Invalid recording path.")
    source_hash, identity = _fingerprint(path)
    partial_tail = _has_partial_tail(path, identity[2])
    if partial_tail and capture.status not in {"failed", "interrupted"}:
        raise CaptureError("Recording has an incomplete sample row.")
    _validate_sample_count(path, capture, partial_tail)
    if _file_identity(path.stat()) != identity or path.is_symlink():
        raise CaptureError("Recording sample file changed during analysis.")

    markers = tuple(captures.markers(capture_id))
    marker_hash = sha256(
        "\n".join(marker.model_dump_json() for marker in markers).encode("utf-8")
    ).hexdigest()
    warnings = (
        *SOURCE_WARNINGS,
        *(
            ("The analysis omitted the partial final sample row.",)
            if partial_tail
            else ()
        ),
    )
    return AnalysisSource(
        capture=capture,
        _sample_path=path,
        _sample_identity=identity,
        source_sha256=source_hash,
        marker_snapshot=markers,
        marker_snapshot_sha256=marker_hash,
        partial_tail=partial_tail,
        warnings=warnings,
    )
