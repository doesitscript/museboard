"""Export a validated stopped capture as gap-aware PlotJuggler CSV segments.

First-party offline adapter based on PlotJuggler 4.2.1 CSV Loader behavior.
Related sources: PlotJuggler 4.2.1 at
https://github.com/PlotJuggler/PlotJuggler/tree/a6889a2ff5c0c56b3cccb286cb1218a66829496d
and CSV Loader at
https://github.com/PlotJuggler/pj-official-plugins/tree/62a67ebba8efbdaceabfca86e08c81dcd5164d5b.
This adapts file/time contracts; no upstream code is copied.
"""

from __future__ import annotations

import argparse
import csv
import http.client
import json
import os
import sys
import tempfile
from collections.abc import Iterable
from dataclasses import dataclass, field
from datetime import UTC, datetime
from hashlib import sha256
from pathlib import Path
from typing import Literal, Protocol, TextIO, TypedDict
from urllib.parse import urlparse

from pydantic import ValidationError

from backend.analysis.source import (
    CAPTURE_ID,
    AnalysisSource,
    CaptureAccess,
    load_analysis_source,
)
from backend.analysis.spectral import sample_breaks
from backend.capture.models import Capture, CaptureError, Marker
from backend.capture.samples import SampleRow
from experiments.plotjuggler import EXPORTER_VERSION

PROJECT_ROOT = Path(__file__).resolve().parents[2]
RESERVED_COLUMNS = frozenset({"elapsed_seconds", "sample_seconds"})
MAX_METADATA_BYTES = 16 * 1024 * 1024
API_TIMEOUT_SECONDS = 5
MAX_API_PORT = 65535
HTTP_OK = 200
BreakReason = Literal[
    "channel layout change",
    "sample clock discontinuity",
    "host arrival gap",
    "non-increasing elapsed time",
]


class SegmentManifest(TypedDict):
    number: int
    csv_file: str
    sequence_file: str
    frame_count: int
    first_sequence: int
    last_sequence: int
    first_elapsed_seconds: float
    last_elapsed_seconds: float
    elapsed_clock_origin_seconds: float
    sample_clock_origin_us: int
    timestamp_source: str
    channels: list[str]
    break_before: list[str]


class ExportManifest(TypedDict):
    schema_version: int
    exporter_version: str
    source_revision: str
    created_at: str
    capture_id: str
    capture_status: str
    frame_count: int
    segment_count: int
    partial_tail_omitted: bool
    canonical_samples_sha256: str
    marker_snapshot_sha256: str
    segments: list[SegmentManifest]
    channel_units: str
    timing_limit: str
    warnings: list[str]
    output_file_sha256: dict[str, str]
    manifest_hash_note: str


class CsvWriter(Protocol):
    def writerow(self, row: Iterable[object]) -> None: ...


@dataclass(frozen=True)
class CaptureSnapshot:
    """Read-only metadata snapshot for the source validator and exporter."""

    root: Path
    capture: Capture
    marker_rows: tuple[Marker, ...]

    def get(self, capture_id: str) -> Capture:
        if capture_id != self.capture.id:
            raise CaptureError("Recording is unknown.")
        return self.capture

    def markers(self, capture_id: str) -> list[Marker]:
        if capture_id != self.capture.id:
            raise CaptureError("Recording is unknown.")
        return list(self.marker_rows)


@dataclass
class SegmentWriter:
    number: int
    csv_path: Path
    sequence_path: Path
    channels: tuple[str, ...]
    timestamp_source: str
    break_before: tuple[str, ...]
    timestamp_origin_us: int
    first_row: SampleRow
    csv_file: TextIO
    sequence_file: TextIO
    csv_writer: CsvWriter
    sequence_writer: CsvWriter
    frame_count: int = 0
    last_row: SampleRow = field(init=False)

    def __post_init__(self) -> None:
        self.last_row = self.first_row

    @classmethod
    def open(
        cls,
        output: Path,
        number: int,
        first: SampleRow,
        break_before: tuple[str, ...],
    ) -> SegmentWriter:
        event = first.event
        channels = tuple(event.channels)
        if RESERVED_COLUMNS.intersection(channels):
            raise CaptureError(
                "A channel name conflicts with a PlotJuggler clock column."
            )
        stem = f"segment-{number:04d}"
        csv_path = output / f"{stem}.csv"
        sequence_path = output / f"{stem}-sequence.csv"
        csv_file = csv_path.open("w", encoding="utf-8", newline="")
        try:
            sequence_file = sequence_path.open("w", encoding="utf-8", newline="")
        except OSError:
            csv_file.close()
            raise
        try:
            csv_writer = csv.writer(csv_file)
            sequence_writer = csv.writer(sequence_file)
            csv_writer.writerow(("elapsed_seconds", "sample_seconds", *channels))
            sequence_writer.writerow(("row_index", "sequence"))
            writer = cls(
                number=number,
                csv_path=csv_path,
                sequence_path=sequence_path,
                channels=channels,
                timestamp_source=event.timestamp_source,
                break_before=break_before,
                timestamp_origin_us=event.timestamp_us,
                first_row=first,
                csv_file=csv_file,
                sequence_file=sequence_file,
                csv_writer=csv_writer,
                sequence_writer=sequence_writer,
            )
            writer.add(first)
            return writer
        except (OSError, csv.Error, CaptureError):
            csv_file.close()
            sequence_file.close()
            raise

    def add(self, row: SampleRow) -> None:
        event = row.event
        if tuple(event.channels) != self.channels:
            raise CaptureError("A channel layout changed within an export segment.")
        self.csv_writer.writerow(
            (
                row.elapsed_seconds,
                (event.timestamp_us - self.timestamp_origin_us) / 1_000_000,
                *event.values,
            )
        )
        self.sequence_writer.writerow((self.frame_count, event.sequence))
        self.frame_count += 1
        self.last_row = row

    def close(self) -> None:
        self.csv_file.close()
        self.sequence_file.close()

    def manifest(self) -> SegmentManifest:
        return {
            "number": self.number,
            "csv_file": self.csv_path.name,
            "sequence_file": self.sequence_path.name,
            "frame_count": self.frame_count,
            "first_sequence": self.first_row.event.sequence,
            "last_sequence": self.last_row.event.sequence,
            "first_elapsed_seconds": self.first_row.elapsed_seconds,
            "last_elapsed_seconds": self.last_row.elapsed_seconds,
            "elapsed_clock_origin_seconds": self.first_row.elapsed_seconds,
            "sample_clock_origin_us": self.timestamp_origin_us,
            "timestamp_source": self.timestamp_source,
            "channels": list(self.channels),
            "break_before": list(self.break_before),
        }


def fetch_capture_snapshot(
    api_base: str, recordings_root: Path, capture_id: str
) -> CaptureSnapshot:
    """Fetch metadata only from the loopback API; never open SQLite on Windows."""
    if not CAPTURE_ID.fullmatch(capture_id):
        raise CaptureError("Invalid recording path.")
    if recordings_root.is_symlink() or not recordings_root.is_dir():
        raise CaptureError("Configured recordings directory is unavailable.")
    host, port = _loopback_api(api_base)
    payload = _request_manifest(host, port, capture_id)
    try:
        manifest = json.loads(payload)
        if not isinstance(manifest, dict) or not isinstance(
            manifest.get("markers"), list
        ):
            raise TypeError
        capture_data = {
            name: manifest[name] for name in Capture.model_fields if name in manifest
        }
        capture = Capture.model_validate(capture_data)
        markers = tuple(Marker.model_validate(marker) for marker in manifest["markers"])
    except (json.JSONDecodeError, ValidationError, TypeError, KeyError):
        raise CaptureError("Capture metadata is invalid.") from None
    if capture.id != capture_id or any(
        marker.capture_id != capture_id for marker in markers
    ):
        raise CaptureError("Capture metadata does not match the requested recording.")
    return CaptureSnapshot(recordings_root, capture, markers)


def _loopback_api(api_base: str) -> tuple[str, int]:
    try:
        parsed_base = urlparse(api_base)
        hostname = parsed_base.hostname
        port = parsed_base.port
    except ValueError:
        raise CaptureError(
            "The MuseBoard API must use a loopback HTTP address."
        ) from None
    if (
        parsed_base.scheme != "http"
        or hostname not in {"127.0.0.1", "localhost", "::1"}
        or parsed_base.path not in {"", "/"}
        or parsed_base.query
        or parsed_base.fragment
        or parsed_base.username is not None
        or parsed_base.password is not None
        or (port is not None and not 1 <= port <= MAX_API_PORT)
    ):
        raise CaptureError("The MuseBoard API must use a loopback HTTP address.")
    return hostname, port or 80


def _request_manifest(host: str, port: int, capture_id: str) -> bytes:
    connection = http.client.HTTPConnection(
        host, port=port, timeout=API_TIMEOUT_SECONDS
    )
    try:
        connection.request(
            "GET",
            f"/api/captures/{capture_id}/manifest",
            headers={"Accept": "application/json"},
        )
        response = connection.getresponse()
        if response.status != HTTP_OK:
            raise CaptureError(
                "Capture metadata API returned an unsuccessful response."
            )
        payload = response.read(MAX_METADATA_BYTES + 1)
    except (OSError, http.client.HTTPException, TimeoutError):
        raise CaptureError("Capture metadata API is unavailable.") from None
    finally:
        connection.close()
    if len(payload) > MAX_METADATA_BYTES:
        raise CaptureError("Capture metadata exceeds the export size limit.")
    return payload


def export_capture(
    captures: CaptureAccess,
    capture_id: str,
    output_dir: Path,
    *,
    source_revision: str,
) -> ExportManifest:
    """Write a private, content-identified set of CSVs and provenance sidecars."""
    if not source_revision.strip():
        raise CaptureError("Exporter source revision is required.")
    source = load_analysis_source(captures, capture_id)
    target = output_dir
    if target.exists() or target.is_symlink():
        raise CaptureError("Export destination already exists.")
    parent = target.parent
    if parent.is_symlink() or not parent.is_dir():
        raise CaptureError("Export destination parent is unavailable.")

    temporary_path: Path | None = None
    try:
        temporary_path = Path(tempfile.mkdtemp(prefix=f".{target.name}-", dir=parent))
        if os.name == "posix":
            temporary_path.chmod(0o700)
        segments = _write_segments(source, temporary_path)
        source.verify_unchanged()
        _write_json(
            temporary_path / "capture.json",
            source.capture.model_dump(mode="json"),
        )
        _write_json(
            temporary_path / "markers.json",
            _marker_snapshot(source),
        )
        file_hashes = {
            path.name: _sha256_file(path)
            for path in sorted(temporary_path.iterdir())
            if path.is_file()
        }
        segment_manifests = [segment.manifest() for segment in segments]
        manifest: ExportManifest = {
            "schema_version": 1,
            "exporter_version": EXPORTER_VERSION,
            "source_revision": source_revision,
            "created_at": datetime.now(UTC).isoformat(),
            "capture_id": source.capture.id,
            "capture_status": source.capture.status,
            "frame_count": sum(segment.frame_count for segment in segments),
            "segment_count": len(segments),
            "partial_tail_omitted": source.partial_tail,
            "canonical_samples_sha256": source.source_sha256,
            "marker_snapshot_sha256": source.marker_snapshot_sha256,
            "segments": segment_manifests,
            "channel_units": "Unknown; stored values are preserved unchanged.",
            "timing_limit": (
                "Physical timing and sample loss are unvalidated; sequence jumps "
                "alone do not establish packet loss."
            ),
            "warnings": list(source.warnings),
            "output_file_sha256": file_hashes,
            "manifest_hash_note": "The manifest does not hash itself.",
        }
        _write_json(temporary_path / "manifest.json", manifest)
        source.verify_unchanged()
        if target.exists() or target.is_symlink():
            raise CaptureError("Export destination already exists.")
        os.rename(temporary_path, target)
        temporary_path = None
        return manifest
    except CaptureError:
        raise
    except OSError:
        raise CaptureError("PlotJuggler export could not be written.") from None
    finally:
        if temporary_path is not None:
            _remove_temporary_directory(temporary_path)


def _write_segments(source: AnalysisSource, output: Path) -> list[SegmentWriter]:
    segments: list[SegmentWriter] = []
    current: SegmentWriter | None = None
    previous: SampleRow | None = None
    try:
        for row in source.samples():
            breaks: list[BreakReason] = (
                list(sample_breaks(previous, row)) if previous is not None else []
            )
            if previous is not None and row.elapsed_seconds <= previous.elapsed_seconds:
                breaks.append("non-increasing elapsed time")
            if current is None or breaks:
                if current is not None:
                    current.close()
                current = SegmentWriter.open(
                    output,
                    len(segments) + 1,
                    row,
                    tuple(dict.fromkeys(breaks)),
                )
                segments.append(current)
            else:
                current.add(row)
            previous = row
        if current is not None:
            current.close()
    except (OSError, csv.Error):
        raise CaptureError("Recording samples could not be exported.") from None
    finally:
        for segment in segments:
            if not segment.csv_file.closed or not segment.sequence_file.closed:
                segment.close()
    if not segments:
        raise CaptureError("Recording contains no complete samples to export.")
    return segments


def _marker_snapshot(source: AnalysisSource) -> dict[str, object]:
    markers = source.marker_snapshot
    ended_ranges = {marker.range_id for marker in markers if marker.kind == "range_end"}
    open_ranges = [
        marker.id
        for marker in markers
        if marker.kind == "range_start" and marker.range_id not in ended_ranges
    ]
    return {
        "capture_id": source.capture.id,
        "marker_snapshot_sha256": source.marker_snapshot_sha256,
        "markers": [marker.model_dump(mode="json") for marker in markers],
        "open_range_start_marker_ids": open_ranges,
    }


def _write_json(path: Path, payload: object) -> None:
    with path.open("w", encoding="utf-8", newline="\n") as output:
        json.dump(payload, output, ensure_ascii=False, indent=2, allow_nan=False)
        output.write("\n")
    if os.name == "posix":
        path.chmod(0o600)


def _sha256_file(path: Path) -> str:
    digest = sha256()
    with path.open("rb") as source:
        for block in iter(lambda: source.read(65536), b""):
            digest.update(block)
    return digest.hexdigest()


def _remove_temporary_directory(path: Path) -> None:
    # This path is created exclusively by this export invocation.
    for child in path.iterdir():
        child.unlink()
    path.rmdir()


def _configured_paths() -> tuple[str, Path]:
    api_base = os.environ.get("MUSEBOARD_API_BASE", "http://127.0.0.1:8000")
    recordings_setting = os.environ.get("MUSEBOARD_RECORDINGS_ROOT")
    recordings = (
        Path(recordings_setting) if recordings_setting else PROJECT_ROOT / "recordings"
    )
    return api_base, recordings


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Export one stopped MuseBoard capture for PlotJuggler."
    )
    parser.add_argument("--capture-id", required=True)
    parser.add_argument("--output-dir", required=True, type=Path)
    parser.add_argument("--source-revision", required=True)
    parser.add_argument("--api-base")
    parser.add_argument("--recordings-root", type=Path)
    arguments = parser.parse_args(argv)
    configured_api, configured_recordings = _configured_paths()
    api_base = arguments.api_base or configured_api
    recordings = arguments.recordings_root or configured_recordings
    try:
        captures = fetch_capture_snapshot(api_base, recordings, arguments.capture_id)
        manifest = export_capture(
            captures,
            arguments.capture_id,
            arguments.output_dir,
            source_revision=arguments.source_revision,
        )
    except CaptureError as error:
        print(f"{parser.prog}: {error}", file=sys.stderr)
        return 2
    print(
        f"Exported {manifest['frame_count']} frames in "
        f"{manifest['segment_count']} segment(s) to {arguments.output_dir}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
