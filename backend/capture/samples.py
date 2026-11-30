"""Streaming sample validation and indexed CSV reads with bounded memory.

Capability: activity capture. First-party sample/index reader and CSV export.
Related: writer.py (file format/index), manager.py (ranges), api.py (downloads).
Read compatibility and test commands: docs/CAPABILITY-MAP.md#activity-capture.
"""

from collections.abc import Iterator
from pathlib import Path

from pydantic import BaseModel, Field, FiniteFloat, ValidationError

from backend.acquisition.protocol import MAX_EVENT_BYTES, EegEvent
from backend.capture.models import CaptureError


class SampleRow(BaseModel):
    elapsed_seconds: FiniteFloat = Field(ge=0)
    event: EegEvent


def read_samples(
    path: Path, *, offset: int = 0, allow_partial: bool = False
) -> Iterator[tuple[int, SampleRow]]:
    with path.open(encoding="utf-8") as source:
        source.seek(offset)
        while True:
            position = source.tell()
            line = source.readline(MAX_EVENT_BYTES + 1024)
            if not line:
                return
            if not line.endswith("\n"):
                if allow_partial:
                    return
                raise CaptureError("Recording has an incomplete sample row.")
            try:
                yield position, SampleRow.model_validate_json(line)
            except ValidationError:
                raise CaptureError("Recording has an invalid sample row.") from None


CSV_CHUNK_CHARS = 65536


def chunk_rows(rows: Iterator[str]) -> Iterator[str]:
    """Batch CSV rows so streaming does not switch threads for every sample."""
    buffer: list[str] = []
    count = 0
    for row in rows:
        buffer.append(row)
        count += len(row)
        if count >= CSV_CHUNK_CHARS:
            yield "".join(buffer)
            buffer, count = [], 0
    if buffer:
        yield "".join(buffer)
