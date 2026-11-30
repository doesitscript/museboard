"""Isolated SQLite and canonical capture-file fixtures."""

# TODO N18: Verify real clock/units/contact/loss with an available MS-03.
# All values below are synthetic and exercise the offline reader only.

from collections.abc import Callable
from datetime import UTC, datetime
from math import pi, sin
from pathlib import Path

import pytest

from backend.acquisition.protocol import EegEvent
from backend.capture.manager import CaptureManager
from backend.capture.models import Capture
from backend.capture.samples import SampleRow

CHANNELS = ("TP9", "AF7", "AF8", "TP10")


@pytest.fixture
def captures(tmp_path: Path) -> CaptureManager:
    return CaptureManager(tmp_path / "metadata.sqlite", tmp_path / "recordings")


@pytest.fixture
def recording(captures: CaptureManager) -> Callable[..., Capture]:
    def make_recording(
        count: int = 2048,
        *,
        gap_at: int | None = None,
        change_at: int | None = None,
        clock_break_at: int | None = None,
        channels: tuple[str, ...] = CHANNELS,
    ) -> Capture:
        now = datetime.now(UTC)
        capture = Capture(
            id="a" * 32,
            run_id="synthetic",
            sdk_version="8.0.8",
            transport="fixture",
            transport_version="1",
            source_hash="synthetic",
            started_at=now,
            ended_at=now,
            status="stopped",
            sample_count=count,
            elapsed_seconds=count / 256 + (2 if gap_at is not None else 0),
        )
        captures.store.save(capture)
        folder = captures.root / capture.id
        folder.mkdir(parents=True)
        with (folder / "samples.ndjson").open("w", encoding="utf-8") as source:
            for index in range(count):
                seconds = index / 256
                alpha = sin(2 * pi * 10 * seconds)
                beta = sin(2 * pi * 20 * seconds)
                names = list(channels)
                values = [alpha, beta, 8 * alpha, 1, 0][: len(names)]
                if change_at is not None and index >= change_at:
                    names.reverse()
                    values.reverse()
                row = SampleRow(
                    elapsed_seconds=seconds
                    + (2 if gap_at is not None and index >= gap_at else 0),
                    event=EegEvent(
                        schema_version=1,
                        sdk_version=capture.sdk_version,
                        type="eeg",
                        sequence=index,
                        timestamp_us=index * 1_000_000 // 256
                        + (
                            10_000
                            if clock_break_at is not None and index >= clock_break_at
                            else 0
                        ),
                        timestamp_source="sample-relative",
                        channels=names,
                        values=values,
                    ),
                )
                source.write(row.model_dump_json() + "\n")
        return capture

    return make_recording
