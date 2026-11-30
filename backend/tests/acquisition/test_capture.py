"""Synthetic capture/annotation contracts; no Bluetooth or personal recordings."""

# TODO N18 (live): repeat recording/markers/export with the powered MS-03.
# Keep these automated fixtures synthetic; live evidence is a separate check.

import csv
import io
import json
import time
from datetime import UTC, datetime, timedelta
from pathlib import Path
from threading import Event

import pytest

from backend.acquisition.protocol import EegEvent
from backend.acquisition.store import Run
from backend.capture.manager import CaptureManager
from backend.capture.models import CaptureError, MarkerInput, MarkerUpdate
from backend.capture.samples import CSV_CHUNK_CHARS, chunk_rows
from backend.capture.writer import SampleWriter


def run():
    return Run(
        id="synthetic",
        case_id="macos-8.0.5",
        sdk_version="8.0.5",
        status="running",
        started_at=datetime.now(UTC),
        source_hash="synthetic",
        transport="openmuse",
        transport_version="0.1.8",
    )


def eeg(sequence=1):
    return EegEvent(
        schema_version=1,
        sdk_version="8.0.5",
        sequence=sequence,
        type="eeg",
        timestamp_us=sequence * 3906,
        timestamp_source="sample-relative",
        channels=["TP9", "AF7", "AF8", "TP10"],
        values=[1.25, -2.5, 3.75, 4.0],
    )


def manager(tmp_path, **kwargs):
    return CaptureManager(
        tmp_path / "metadata.sqlite", tmp_path / "recordings", **kwargs
    )


def test_opt_in_exact_samples_markers_corrections_and_reopen(tmp_path):
    captures = manager(tmp_path)
    captures.offer("synthetic", eeg())
    assert not (tmp_path / "recordings").exists()
    recording = captures.start(run())
    captures.offer("other-run", eeg())
    captures.offer("synthetic", eeg(2))
    time.sleep(0.02)
    clicked = recording.started_at + timedelta(milliseconds=5)
    point = captures.add_marker(
        recording.id, MarkerInput(label="Interesting", clicked_at=clicked)
    )
    start = captures.add_marker(
        recording.id, MarkerInput(kind="range_start", label="eyes open", at_seconds=0)
    )
    end = captures.add_marker(
        recording.id, MarkerInput(kind="range_end", label="ignored", at_seconds=0.01)
    )
    assert end.range_id == start.range_id
    assert end.label == "eyes open"
    stopped = captures.stop(recording.id)
    assert stopped.status == "stopped"
    assert stopped.sample_count == 1
    changed = captures.edit_marker(
        recording.id, point.id, MarkerUpdate(label="blink", at_seconds=0.01)
    )
    assert changed.original_at_seconds == pytest.approx(0.005)
    assert changed.at_seconds == 0.01
    assert changed.revision == 1
    assert changed.history[0].label == "Interesting"
    reopened = manager(tmp_path)
    assert reopened.get(recording.id).sample_count == 1
    assert reopened.markers(recording.id)[-1].kind == "range_end"
    values = list(
        csv.DictReader(io.StringIO("".join(reopened.samples_csv(recording.id))))
    )
    assert [row["channel"] for row in values] == ["TP9", "AF7", "AF8", "TP10"]
    assert [float(row["value"]) for row in values] == [1.25, -2.5, 3.75, 4.0]
    assert {row["sequence"] for row in values} == {"2"}
    manifest = reopened.manifest(recording.id)
    assert manifest["clock_validation"] == "unvalidated"
    assert manifest["markers"] == [
        item.model_dump(mode="json") for item in reopened.markers(recording.id)
    ]
    sample_file = tmp_path / "recordings" / recording.id / "samples.ndjson"
    assert json.loads(sample_file.read_text())["event"]["values"] == [
        1.25,
        -2.5,
        3.75,
        4.0,
    ]


def test_ranges_and_retroactive_times_are_validated_on_the_backend(tmp_path):
    captures = manager(tmp_path)
    recording = captures.start(run())
    with pytest.raises(CaptureError, match="already"):
        captures.start(run())
    with pytest.raises(CaptureError, match="open range"):
        captures.add_marker(recording.id, MarkerInput(kind="range_end"))
    start = captures.add_marker(
        recording.id, MarkerInput(kind="range_start", at_seconds=0)
    )
    with pytest.raises(CaptureError, match="open range"):
        captures.add_marker(recording.id, MarkerInput(kind="range_start", at_seconds=0))
    time.sleep(0.02)
    end = captures.add_marker(
        recording.id, MarkerInput(kind="range_end", at_seconds=0.01)
    )
    with pytest.raises(CaptureError, match="start"):
        captures.edit_marker(
            recording.id, start.id, MarkerUpdate(label="later", at_seconds=0.015)
        )
    captures.stop(recording.id)
    with pytest.raises(CaptureError, match="time"):
        captures.add_marker(recording.id, MarkerInput())
    with pytest.raises(CaptureError, match="outside"):
        captures.edit_marker(
            recording.id, end.id, MarkerUpdate(label="future", at_seconds=100)
        )
    captures.add_marker(
        recording.id, MarkerInput(label="retrospective", at_seconds=0.005)
    )
    with pytest.raises(CaptureError, match="unknown"):
        captures.get("../../private")


def test_queue_overflow_is_explicit_and_does_not_block_acquisition(
    tmp_path, monkeypatch
):
    entered, release = Event(), Event()
    original = SampleWriter.write

    def slow_write(self, row):
        entered.set()
        assert release.wait(2)
        original(self, row)

    monkeypatch.setattr(SampleWriter, "write", slow_write)
    captures = manager(tmp_path, queue_limit=1)
    recording = captures.start(run())
    captures.offer("synthetic", eeg(1))
    assert entered.wait(1)
    captures.offer("synthetic", eeg(2))
    before = time.monotonic()
    captures.offer("synthetic", eeg(3))
    assert time.monotonic() - before < 0.1
    release.set()
    stopped = captures.stop(recording.id)
    assert stopped.status == "failed"
    assert stopped.message is not None
    assert "queue" in stopped.message
    assert stopped.sample_count == 2


def test_disk_error_is_not_a_successful_recording(tmp_path, monkeypatch):
    def fail_write(self, row):
        raise OSError("synthetic disk full; do not expose raw error")

    monkeypatch.setattr(SampleWriter, "write", fail_write)
    captures = manager(tmp_path)
    recording = captures.start(run())
    captures.offer("synthetic", eeg())
    stopped = captures.stop(recording.id)
    assert stopped.status == "failed"
    assert stopped.sample_count == 0
    assert stopped.message == "Recording file write failed."


def test_restart_marks_incomplete_capture_and_retains_open_range(tmp_path):
    captures = manager(tmp_path)
    recording = captures.start(run())
    captures.add_marker(recording.id, MarkerInput(kind="range_start", at_seconds=0))
    captures.stop(recording.id, reason="Connection ended; recording segment closed.")
    manifest = captures.manifest(recording.id)
    assert manifest["open_range"] is not None
    assert manifest["message"] == "Connection ended; recording segment closed."
    # Simulate an interrupted process's persisted metadata, without a live writer.
    captures.store.save(
        captures.get(recording.id).model_copy(
            update={"status": "recording", "ended_at": None}
        )
    )
    reopened = manager(tmp_path)
    assert reopened.get(recording.id).status == "interrupted"


def test_indexed_range_export_matches_exact_interval_and_corrected_bounds(tmp_path):
    captures = manager(tmp_path)
    recording = captures.start(run())
    for sequence in range(700):
        captures.offer("synthetic", eeg(sequence))
    stopped = captures.stop(recording.id)
    assert stopped.sample_count == 700
    rows = list(
        csv.DictReader(io.StringIO("".join(captures.samples_csv(recording.id))))
    )
    start_time = float(rows[350 * 4]["elapsed_seconds"])
    end_time = float(rows[550 * 4]["elapsed_seconds"])
    start = captures.add_marker(
        recording.id, MarkerInput(kind="range_start", at_seconds=start_time)
    )
    end = captures.add_marker(
        recording.id, MarkerInput(kind="range_end", at_seconds=end_time)
    )
    assert start.range_id == end.range_id
    assert start.range_id is not None
    offset = captures.store.first_block(recording.id, start_time, end_time)
    assert offset is not None
    assert offset > 0
    actual = list(
        csv.DictReader(
            io.StringIO("".join(captures.range_csv(recording.id, start.range_id)))
        )
    )
    expected = [
        row for row in rows if start_time <= float(row["elapsed_seconds"]) <= end_time
    ]
    assert actual == [row | {"range_id": start.range_id} for row in expected]
    captures.edit_marker(
        recording.id, end.id, MarkerUpdate(label=end.label, at_seconds=start_time)
    )
    assert (
        len(
            list(
                csv.DictReader(
                    io.StringIO(
                        "".join(captures.range_csv(recording.id, start.range_id))
                    )
                )
            )
        )
        == 4
    )


def test_interrupted_file_recovers_valid_prefix_and_rebuilds_index(tmp_path):
    captures = manager(tmp_path)
    recording = captures.start(run())
    captures.offer("synthetic", eeg())
    captures.stop(recording.id)
    sample_file = tmp_path / "recordings" / recording.id / "samples.ndjson"
    with sample_file.open("a") as output:
        output.write('{"elapsed_seconds":')
    captures.store.save(
        captures.get(recording.id).model_copy(
            update={"status": "recording", "sample_count": 0, "ended_at": None}
        )
    )
    reopened = manager(tmp_path)
    restored = reopened.get(recording.id)
    assert restored.status == "interrupted"
    assert restored.sample_count == 1
    assert (
        len(
            list(
                csv.DictReader(io.StringIO("".join(reopened.samples_csv(recording.id))))
            )
        )
        == 4
    )


def test_range_mode_end_stops_and_extracts_without_stopping_connection(tmp_path):
    captures = manager(tmp_path)
    recording = captures.start(run(), mode="range")
    captures.add_marker(recording.id, MarkerInput(kind="range_start", at_seconds=0))
    captures.offer("synthetic", eeg())
    time.sleep(0.02)
    end = captures.add_marker(recording.id, MarkerInput(kind="range_end"))
    assert captures.get(recording.id).status == "stopped"
    assert end.range_id is not None
    assert (
        len(
            list(
                csv.DictReader(
                    io.StringIO("".join(captures.range_csv(recording.id, end.range_id)))
                )
            )
        )
        == 4
    )


def test_manifest_write_failure_is_reported_on_stop(tmp_path, monkeypatch):
    captures = manager(tmp_path)
    recording = captures.start(run())
    original = Path.write_text

    def fail_manifest(self, *args, **kwargs):
        if self.name.startswith("manifest"):
            raise OSError("synthetic write failure")
        return original(self, *args, **kwargs)

    monkeypatch.setattr(Path, "write_text", fail_manifest)
    stopped = captures.stop(recording.id)
    assert stopped.status == "failed"
    assert stopped.message == "Recording manifest write failed."


def test_csv_chunks_preserve_order_without_buffering_the_whole_export():
    rows = (f"{index}\n" for index in range(40000))
    chunks = list(chunk_rows(rows))
    assert len(chunks) > 1
    assert max(map(len, chunks)) < CSV_CHUNK_CHARS + 10
    assert "".join(chunks) == "".join(f"{index}\n" for index in range(40000))
