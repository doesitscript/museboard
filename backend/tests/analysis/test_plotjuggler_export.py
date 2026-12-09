"""Synthetic export checks only; these fixtures are not hardware evidence."""

# TODO N18: Validate real timing, units, packet loss and contact with an available
# MS-03. No personal recording is used by these tests.

import csv
import json
from hashlib import sha256
from pathlib import Path

import pytest

from backend.capture.manager import CaptureManager
from backend.capture.models import CaptureError, MarkerInput, MarkerUpdate
from backend.capture.samples import SampleRow, read_samples
from experiments.plotjuggler import export as plotjuggler_export
from experiments.plotjuggler.export import (
    export_capture,
    fetch_capture_snapshot,
    main,
)


def _read_csv(path: Path) -> tuple[list[str], list[dict[str, str]]]:
    with path.open(encoding="utf-8", newline="") as source:
        reader = csv.DictReader(source)
        return list(reader.fieldnames or ()), list(reader)


def test_export_preserves_channels_markers_sequences_and_provenance(
    captures: CaptureManager, recording, tmp_path: Path
) -> None:
    capture = recording(8)
    marker = captures.add_marker(
        capture.id,
        MarkerInput(
            kind="range_start",
            label="single-blink",
            tags=("colleague-observation",),
            at_seconds=0.005,
        ),
    )
    captures.edit_marker(
        capture.id,
        marker.id,
        MarkerUpdate(
            label="corrected-blink",
            tags=("reviewed",),
            at_seconds=0.007,
        ),
    )
    source_path = captures.root / capture.id / "samples.ndjson"
    source_hash = sha256(source_path.read_bytes()).hexdigest()

    destination = tmp_path / "plotjuggler"
    manifest = export_capture(
        captures, capture.id, destination, source_revision="synthetic-revision"
    )

    headers, rows = _read_csv(destination / "segment-0001.csv")
    assert headers == [
        "elapsed_seconds",
        "sample_seconds",
        "TP9",
        "AF7",
        "AF8",
        "TP10",
    ]
    assert len(rows) == capture.sample_count
    expected = list(read_samples(source_path))
    for row, (_, original) in zip(rows, expected, strict=True):
        assert float(row["elapsed_seconds"]) == original.elapsed_seconds
        assert float(row["sample_seconds"]) == pytest.approx(
            (original.event.timestamp_us - expected[0][1].event.timestamp_us)
            / 1_000_000
        )
        assert [float(row[name]) for name in headers[2:]] == original.event.values

    _, sequence_rows = _read_csv(destination / "segment-0001-sequence.csv")
    assert [int(row["sequence"]) for row in sequence_rows] == list(range(8))
    markers = json.loads((destination / "markers.json").read_text(encoding="utf-8"))
    saved = markers["markers"][0]
    assert saved["at_seconds"] == 0.007
    assert saved["original_at_seconds"] == 0.005
    assert saved["history"][0]["label"] == "single-blink"
    assert saved["tags"] == ["reviewed"]
    assert markers["open_range_start_marker_ids"] == [marker.id]
    assert manifest["canonical_samples_sha256"] == source_hash
    assert manifest["marker_snapshot_sha256"]
    assert manifest["source_revision"] == "synthetic-revision"
    assert manifest["frame_count"] == 8
    assert manifest["segments"][0]["elapsed_clock_origin_seconds"] == 0
    assert manifest["segments"][0]["sample_clock_origin_us"] == 0
    for name, digest in manifest["output_file_sha256"].items():
        assert sha256((destination / name).read_bytes()).hexdigest() == digest
    assert sha256(source_path.read_bytes()).hexdigest() == source_hash


@pytest.mark.parametrize(
    ("break_name", "reason"),
    [
        ("gap_at", "host arrival gap"),
        ("change_at", "channel layout change"),
        ("clock_break_at", "sample clock discontinuity"),
    ],
)
def test_export_splits_existing_analysis_discontinuities(
    captures: CaptureManager,
    recording,
    tmp_path: Path,
    break_name: str,
    reason: str,
) -> None:
    capture = recording(8, **{break_name: 4})
    manifest = export_capture(
        captures,
        capture.id,
        tmp_path / "plotjuggler",
        source_revision="synthetic-revision",
    )
    segments = manifest["segments"]
    assert len(segments) == 2
    assert reason in segments[1]["break_before"]
    assert sum(segment["frame_count"] for segment in segments) == 8


def test_repeated_timestamps_remain_distinct_rows(
    captures: CaptureManager, recording, tmp_path: Path
) -> None:
    capture = recording(3)
    path = captures.root / capture.id / "samples.ndjson"
    rows = [row for _, row in read_samples(path)]
    rows[1] = rows[1].model_copy(
        update={
            "event": rows[1].event.model_copy(update={"timestamp_us": 0}),
        }
    )
    path.write_text(
        "".join(f"{row.model_dump_json()}\n" for row in rows), encoding="utf-8"
    )

    manifest = export_capture(
        captures,
        capture.id,
        tmp_path / "plotjuggler",
        source_revision="synthetic-revision",
    )

    assert manifest["frame_count"] == 3
    assert len(manifest["segments"]) == 3
    sequences = []
    for segment in manifest["segments"]:
        _, records = _read_csv(tmp_path / "plotjuggler" / segment["sequence_file"])
        sequences.extend(int(record["sequence"]) for record in records)
    assert sequences == [0, 1, 2]


def test_nonincreasing_elapsed_time_starts_a_new_segment(
    captures: CaptureManager, recording, tmp_path: Path
) -> None:
    capture = recording(3)
    path = captures.root / capture.id / "samples.ndjson"
    rows = [row for _, row in read_samples(path)]
    rows[1] = rows[1].model_copy(update={"elapsed_seconds": rows[0].elapsed_seconds})
    path.write_text(
        "".join(f"{row.model_dump_json()}\n" for row in rows), encoding="utf-8"
    )

    manifest = export_capture(
        captures,
        capture.id,
        tmp_path / "plotjuggler",
        source_revision="synthetic-revision",
    )

    assert len(manifest["segments"]) == 2
    assert manifest["segments"][1]["break_before"] == ["non-increasing elapsed time"]


def test_incomplete_tail_is_omitted_only_for_interrupted_capture(
    captures: CaptureManager, recording, tmp_path: Path
) -> None:
    capture = recording(3)
    captures.store.save(capture.model_copy(update={"status": "interrupted"}))
    path = captures.root / capture.id / "samples.ndjson"
    with path.open("ab") as output:
        output.write(b'{"partial":')

    manifest = export_capture(
        captures,
        capture.id,
        tmp_path / "plotjuggler",
        source_revision="synthetic-revision",
    )

    assert manifest["frame_count"] == 3
    assert manifest["partial_tail_omitted"] is True
    assert any(
        "partial final sample row" in warning for warning in manifest["warnings"]
    )


def test_source_mutation_during_export_does_not_publish_files(
    captures: CaptureManager,
    recording,
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    capture = recording(3)
    source_path = captures.root / capture.id / "samples.ndjson"
    original = plotjuggler_export.sample_breaks

    def mutate_after_first(previous: SampleRow, current: SampleRow):
        yield from original(previous, current)
        if current.event.sequence == 1:
            last_row = source_path.read_bytes().splitlines()[-1]
            with source_path.open("ab") as output:
                output.write(last_row + b"\n")

    monkeypatch.setattr(plotjuggler_export, "sample_breaks", mutate_after_first)
    destination = tmp_path / "plotjuggler"

    with pytest.raises(CaptureError, match="changed during analysis"):
        export_capture(
            captures,
            capture.id,
            destination,
            source_revision="synthetic-revision",
        )
    assert not destination.exists()


def test_fetch_snapshot_reads_local_api_manifest_only(
    captures: CaptureManager,
    recording,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    capture = recording(1)
    markers = captures.store.markers(capture.id)
    payload = json.dumps(
        {
            **capture.model_dump(mode="json"),
            "markers": [marker.model_dump(mode="json") for marker in markers],
        }
    ).encode()

    class Response:
        status = 200

        def read(self, limit: int) -> bytes:
            assert len(payload) <= limit
            return payload

    class Connection:
        def request(self, method: str, target: str, *, headers: dict[str, str]) -> None:
            assert method == "GET"
            assert target == f"/api/captures/{capture.id}/manifest"
            assert headers == {"Accept": "application/json"}

        def getresponse(self) -> Response:
            return Response()

        def close(self) -> None:
            return None

    def fake_connection(host: str, *, port: int, timeout: float) -> Connection:
        assert host == "127.0.0.1"
        assert port == 8000
        assert timeout == plotjuggler_export.API_TIMEOUT_SECONDS
        return Connection()

    monkeypatch.setattr(
        plotjuggler_export.http.client, "HTTPConnection", fake_connection
    )

    snapshot = fetch_capture_snapshot(
        "http://127.0.0.1:8000", captures.root, capture.id
    )

    assert snapshot.capture.id == capture.id
    assert snapshot.markers(capture.id) == []


def test_cli_requires_explicit_capture_and_writes_only_export_summary(
    captures: CaptureManager,
    recording,
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
    capsys: pytest.CaptureFixture[str],
) -> None:
    capture = recording(3)
    snapshot = plotjuggler_export.CaptureSnapshot(
        captures.root, capture, tuple(captures.store.markers(capture.id))
    )

    def fake_snapshot(_api_base: str, _root: Path, capture_id: str):
        assert capture_id == capture.id
        return snapshot

    monkeypatch.setattr(
        plotjuggler_export,
        "fetch_capture_snapshot",
        fake_snapshot,
    )
    monkeypatch.setenv("MUSEBOARD_API_BASE", "http://127.0.0.1:8000")
    monkeypatch.setenv("MUSEBOARD_RECORDINGS_ROOT", str(captures.root))
    destination = captures.root / capture.id / "plotjuggler"

    result = main(
        [
            "--capture-id",
            capture.id,
            "--source-revision",
            "synthetic-revision",
            "--output-dir",
            str(destination),
        ]
    )

    assert result == 0
    assert "Exported 3 frames in 1 segment(s)" in capsys.readouterr().out
    manifest = json.loads((destination / "manifest.json").read_text(encoding="utf-8"))
    assert manifest["source_revision"] == "synthetic-revision"


def test_export_refuses_an_existing_destination(
    captures: CaptureManager, recording, tmp_path: Path
) -> None:
    capture = recording(1)
    destination = tmp_path / "plotjuggler"
    destination.mkdir()
    (destination / "keep.txt").write_text("leave unchanged", encoding="utf-8")

    with pytest.raises(CaptureError, match="already exists"):
        export_capture(
            captures,
            capture.id,
            destination,
            source_revision="synthetic-revision",
        )

    assert (destination / "keep.txt").read_text(encoding="utf-8") == "leave unchanged"


def test_export_requires_a_source_revision(
    captures: CaptureManager, recording, tmp_path: Path
) -> None:
    capture = recording(1)
    destination = tmp_path / "plotjuggler"

    with pytest.raises(CaptureError, match="source revision is required"):
        export_capture(captures, capture.id, destination, source_revision=" ")

    assert not destination.exists()


def test_export_refuses_an_active_capture(
    captures: CaptureManager, recording, tmp_path: Path
) -> None:
    capture = recording(1)
    captures.store.save(capture.model_copy(update={"status": "recording"}))
    destination = tmp_path / "plotjuggler"

    with pytest.raises(CaptureError, match="Stop recording"):
        export_capture(
            captures,
            capture.id,
            destination,
            source_revision="synthetic-revision",
        )

    assert not destination.exists()
