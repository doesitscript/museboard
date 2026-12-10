"""Bounded, symlink-safe readers and CSV exports for DOE-89 telemetry streams.

Capability: activity capture / DOE-89 streams (`CAPTURE-AND-PRIVACY-CONTRACT.md` §1.6).
Reads `aux_eeg.ndjson`, `optics.ndjson`, `imu.ndjson`, `battery.ndjson`,
`control.ndjson`, `drl_ref.ndjson`, and `discontinuities.ndjson` cleanly with
bounded line lengths and rejects `debug_raw_ble` or symlinked paths.
"""

from __future__ import annotations

import json
from collections.abc import Iterator
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, FiniteFloat, ValidationError

from backend.acquisition.protocol import (
    MAX_EVENT_BYTES,
    AuxEegEvent,
    BatteryEvent,
    ControlEvent,
    DrlRefEvent,
    ImuEvent,
    OpticsEvent,
)
from backend.capture.models import Capture, CaptureError
from backend.capture.storage_guard import (
    ensure_no_symlink_in_subtree,
    validate_private_storage_root,
)

ExportableTelemetryStream = Literal[
    "aux_eeg",
    "optics",
    "imu",
    "battery",
    "control",
    "drl_ref",
    "discontinuities",
]

STREAM_FILENAMES: dict[str, str] = {
    "aux_eeg": "aux_eeg.ndjson",
    "optics": "optics.ndjson",
    "imu": "imu.ndjson",
    "battery": "battery.ndjson",
    "control": "control.ndjson",
    "drl_ref": "drl_ref.ndjson",
    "discontinuities": "discontinuities.ndjson",
}

MAX_TELEMETRY_LINE_BYTES = MAX_EVENT_BYTES + 1024


class TelemetryEnvelopeRow(BaseModel):
    """Envelope persisted per line for optional non-primary telemetry NDJSON files."""

    model_config = ConfigDict(extra="allow")
    stream_schema_version: Literal[1] = 1
    elapsed_seconds: FiniteFloat = Field(ge=0.0)
    event: dict[str, object] | None = None


def read_telemetry_ndjson(
    root: Path,
    project_root: Path,
    capture_id: str,
    stream_name: str,
    *,
    allow_partial: bool = False,
) -> Iterator[dict[str, object]]:
    """Yield validated JSON objects from one optional stream NDJSON file."""
    if stream_name == "debug_raw_ble" or stream_name not in STREAM_FILENAMES:
        raise CaptureError("Unsupported telemetry export stream.")
    validate_private_storage_root(root, project_root)
    path = root / capture_id / STREAM_FILENAMES[stream_name]
    ensure_no_symlink_in_subtree(root, path)
    if not path.is_file():
        raise CaptureError(f"Telemetry stream {stream_name} is unavailable.")
    yield from _iter_ndjson_file(path, allow_partial=allow_partial)


def _iter_ndjson_file(
    path: Path, *, allow_partial: bool
) -> Iterator[dict[str, object]]:
    with path.open("r", encoding="utf-8") as source:
        while True:
            line = source.readline(MAX_TELEMETRY_LINE_BYTES)
            if not line:
                return
            if not line.endswith("\n"):
                if allow_partial:
                    return
                raise CaptureError("Recording has an incomplete telemetry row.")
            try:
                parsed = json.loads(line)
            except ValueError as error:
                if allow_partial:
                    return
                raise CaptureError("Recording has an invalid telemetry row.") from error
            if not isinstance(parsed, dict) or "elapsed_seconds" not in parsed:
                raise CaptureError("Recording telemetry row lacks required metadata.")
            yield parsed


@dataclass
class RecoveredStreamScan:
    """Recovered prefix metrics and observed layout metadata from an NDJSON stream."""

    row_count: int
    byte_count: int
    first_elapsed: float | None
    last_elapsed: float | None
    partial: bool
    observed_channels: list[str] = field(default_factory=list)
    observed_source_tags: list[str] = field(default_factory=list)
    observed_nominal_rates_hz: list[float] = field(default_factory=list)
    observed_variants: list[dict[str, Any]] = field(default_factory=list)


def scan_ndjson_recovery_details(
    root: Path, project_root: Path, path: Path
) -> RecoveredStreamScan:
    """Count valid prefix rows, elapsed bounds, and observed layout metadata."""
    from backend.capture.writer import (  # noqa: PLC0415
        StreamStats,
        update_observed_stream_layout,
    )

    ensure_no_symlink_in_subtree(root, path)
    validate_private_storage_root(root, project_root)
    rows = 0
    bytes_read = 0
    first_elapsed: float | None = None
    last_elapsed: float | None = None
    partial = False
    tmp_stats = StreamStats()
    with path.open("rb") as source:
        while raw_line := source.readline(MAX_TELEMETRY_LINE_BYTES):
            if not raw_line.endswith(b"\n"):
                partial = True
                break
            try:
                parsed = json.loads(raw_line.decode("utf-8"))
                elapsed = float(parsed["elapsed_seconds"])
            except (UnicodeDecodeError, ValueError, KeyError, TypeError):
                partial = True
                break
            rows += 1
            bytes_read += len(raw_line)
            if first_elapsed is None:
                first_elapsed = elapsed
            last_elapsed = elapsed
            if isinstance(parsed, dict):
                update_observed_stream_layout(tmp_stats, parsed)
    return RecoveredStreamScan(
        row_count=rows,
        byte_count=bytes_read,
        first_elapsed=first_elapsed,
        last_elapsed=last_elapsed,
        partial=partial,
        observed_channels=tmp_stats.observed_channels,
        observed_source_tags=tmp_stats.observed_source_tags,
        observed_nominal_rates_hz=tmp_stats.observed_nominal_rates_hz,
        observed_variants=tmp_stats.observed_variants,
    )


def scan_ndjson_recovery(
    root: Path, project_root: Path, path: Path
) -> tuple[int, int, float | None, float | None, bool]:
    """Count valid prefix rows/bytes/elapsed bounds for crash recovery."""
    details = scan_ndjson_recovery_details(root, project_root, path)
    return (
        details.row_count,
        details.byte_count,
        details.first_elapsed,
        details.last_elapsed,
        details.partial,
    )


def export_telemetry_stream_csv(
    root: Path,
    project_root: Path,
    capture: Capture,
    stream_name: ExportableTelemetryStream,
) -> Iterator[str]:
    """Stream typed CSV rows for one decoded auxiliary telemetry or audit stream."""
    from backend.capture.manager import csv_row  # noqa: PLC0415

    allow_partial = capture.status in {"failed", "interrupted"}
    rows = read_telemetry_ndjson(
        root, project_root, capture.id, stream_name, allow_partial=allow_partial
    )
    if stream_name in {"aux_eeg", "optics", "imu", "drl_ref"}:
        yield csv_row(
            [
                "sequence",
                "elapsed_seconds",
                "timestamp_us",
                "timestamp_source",
                "channel",
                "value",
                "capture_id",
            ]
        )
        for row in rows:
            yield from _channel_csv_rows(stream_name, row, capture.id, csv_row)
    elif stream_name == "battery":
        yield csv_row(
            [
                "sequence",
                "elapsed_seconds",
                "percent",
                "source_tag",
                "payload_bytes_len",
                "trailing_bytes_undecoded",
                "capture_id",
            ]
        )
        for row in rows:
            yield _battery_csv_row(row, capture.id, csv_row)
    elif stream_name == "control":
        yield csv_row(
            [
                "sequence",
                "elapsed_seconds",
                "parse_status",
                "command_context",
                "fw",
                "hw",
                "rc",
                "bp",
                "preset",
                "ps",
                "unknown_key_count",
                "capture_id",
            ]
        )
        for row in rows:
            yield _control_csv_row(row, capture.id, csv_row)
    else:
        yield csv_row(
            [
                "elapsed_seconds",
                "kind",
                "characteristic_uuid",
                "pkt_index",
                "subpkt_tag",
                "subpkt_index",
                "continuity_epoch",
                "details",
                "capture_id",
            ]
        )
        for row in rows:
            yield csv_row(
                [
                    row.get("elapsed_seconds"),
                    row.get("kind"),
                    row.get("characteristic_uuid"),
                    row.get("pkt_index"),
                    row.get("subpkt_tag"),
                    row.get("subpkt_index"),
                    row.get("continuity_epoch"),
                    row.get("details"),
                    capture.id,
                ]
            )


def _channel_csv_rows(
    stream_name: str,
    row: dict[str, object],
    capture_id: str,
    csv_row_fn: object,
) -> Iterator[str]:
    model_cls = {
        "aux_eeg": AuxEegEvent,
        "optics": OpticsEvent,
        "imu": ImuEvent,
        "drl_ref": DrlRefEvent,
    }[stream_name]
    try:
        event = model_cls.model_validate_json(json.dumps(row.get("event")))
    except (ValidationError, TypeError, ValueError) as error:
        raise CaptureError("Recording has an invalid telemetry sample row.") from error
    elapsed = row["elapsed_seconds"]
    if not event.channels and stream_name == "drl_ref":
        yield csv_row_fn(  # type: ignore[operator]
            [
                event.sequence,
                elapsed,
                event.timestamp_us,
                event.timestamp_source,
                event.status,
                "",
                capture_id,
            ]
        )
        return
    for channel, value in zip(event.channels, event.values, strict=True):
        yield csv_row_fn(  # type: ignore[operator]
            [
                event.sequence,
                elapsed,
                event.timestamp_us,
                event.timestamp_source,
                channel,
                value,
                capture_id,
            ]
        )


def _battery_csv_row(
    row: dict[str, object], capture_id: str, csv_row_fn: object
) -> str:
    try:
        event = BatteryEvent.model_validate_json(json.dumps(row.get("event")))
    except (ValidationError, TypeError, ValueError) as error:
        raise CaptureError("Recording has an invalid battery row.") from error
    return csv_row_fn(  # type: ignore[operator]
        [
            event.sequence,
            row["elapsed_seconds"],
            event.percent,
            event.source_tag,
            event.payload_bytes_len,
            event.trailing_bytes_undecoded,
            capture_id,
        ]
    )


def _control_csv_row(
    row: dict[str, object], capture_id: str, csv_row_fn: object
) -> str:
    try:
        event = ControlEvent.model_validate_json(json.dumps(row.get("event")))
    except (ValidationError, TypeError, ValueError) as error:
        raise CaptureError("Recording has an invalid control row.") from error
    snap = event.allowlisted
    return csv_row_fn(  # type: ignore[operator]
        [
            event.sequence,
            row["elapsed_seconds"],
            event.parse_status,
            event.command_context or "",
            snap.fw or "",
            snap.hw or "",
            snap.rc if snap.rc is not None else "",
            snap.bp if snap.bp is not None else "",
            snap.preset or "",
            snap.ps if snap.ps is not None else "",
            event.unknown_key_count,
            capture_id,
        ]
    )
