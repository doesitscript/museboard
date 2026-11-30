"""Synthetic gap bookmarks; never reads a participant recording."""

# TODO N18: repeat gap bookmarks and recovery with the real MS-03 separately.
import csv
import io
import time
from datetime import UTC, datetime, timedelta

import pytest

from backend.acquisition.protocol import EegEvent
from backend.acquisition.store import Run
from backend.capture.manager import CaptureManager
from backend.capture.models import CaptureError, MarkerInput, MarkerUpdate


def test_gap_clicks_keep_actual_time_context_edits_exports_and_reopen(
    tmp_path, monkeypatch
):
    captures = CaptureManager(tmp_path / "meta.sqlite", tmp_path / "recordings")
    run = Run(
        id="synthetic",
        case_id="macos-8.0.5",
        sdk_version="8.0.5",
        status="running",
        started_at=datetime.now(UTC),
        source_hash="synthetic",
    )
    capture = captures.start(run)
    writer = captures.writers[capture.id]
    clock = [1.0]
    monkeypatch.setattr(
        "backend.capture.writer.monotonic", lambda: writer.origin + clock[0]
    )
    event = EegEvent(
        schema_version=1,
        sdk_version="8.0.5",
        sequence=1,
        type="eeg",
        timestamp_us=1,
        channels=["TP9"],
        values=[1.0],
    )
    captures.offer(run.id, event)
    for _ in range(100):
        if writer.snapshot()[0] == 1:
            break
        time.sleep(0.005)
    assert writer.snapshot()[0] == 1
    clock[0] = 4.0
    clicked = capture.started_at + timedelta(seconds=3)
    gap = captures.add_marker(
        capture.id, MarkerInput(label="incantation_observation", clicked_at=clicked)
    )
    assert gap.at_seconds == 3
    assert gap.signal_context == "no_nearby_saved_eeg"
    nearby = captures.add_marker(capture.id, MarkerInput(at_seconds=1))
    assert nearby.signal_context == "nearby_saved_eeg"
    changed = captures.edit_marker(
        capture.id, gap.id, MarkerUpdate(label=gap.label, at_seconds=1)
    )
    assert changed.signal_context == "nearby_saved_eeg"
    assert changed.original_at_seconds == 3
    captures.edit_marker(
        capture.id, gap.id, MarkerUpdate(label=gap.label, at_seconds=3)
    )
    captures.stop(capture.id)
    reopened = CaptureManager(tmp_path / "meta.sqlite", tmp_path / "recordings")
    saved = reopened.markers(capture.id)[0]
    assert saved.signal_context == "no_nearby_saved_eeg"
    assert saved.clicked_at == clicked
    rows = list(csv.DictReader(io.StringIO("".join(reopened.markers_csv(capture.id)))))
    assert rows[0]["signal_context"] == "no_nearby_saved_eeg"
    assert reopened.manifest(capture.id)["markers"] == [
        marker.model_dump(mode="json") for marker in reopened.markers(capture.id)
    ]
    with pytest.raises(CaptureError, match="outside"):
        reopened.add_marker(capture.id, MarkerInput(at_seconds=99))
