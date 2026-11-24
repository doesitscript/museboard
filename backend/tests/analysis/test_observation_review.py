"""Synthetic signal behavior and source validation for offline review."""

from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from pathlib import Path

import pytest

from backend.analysis import review
from backend.capture.manager import CaptureManager
from backend.capture.models import Capture, CaptureError, MarkerInput, MarkerUpdate


def test_relative_alpha_is_frequency_sensitive_and_scale_invariant(
    captures: CaptureManager, recording: Callable[..., Capture]
) -> None:
    capture = recording()
    report = review.generate_review(captures, capture.id)
    alpha, beta, scaled, flat = report.channels
    assert [channel.name for channel in report.channels] == [
        "TP9",
        "AF7",
        "AF8",
        "TP10",
    ]
    assert report.sample_count == 2048
    assert alpha.alpha_relative == pytest.approx(1)
    assert beta.alpha_relative == pytest.approx(0, abs=1e-6)
    assert scaled.alpha_relative == pytest.approx(alpha.alpha_relative)
    assert (alpha.peak_hz, beta.peak_hz) == (10.0, 20.0)
    assert alpha.valid_windows == len(alpha.alpha_windows) == 3
    assert len(alpha.waveform) <= 2 * 512
    assert max(point.value for point in alpha.waveform) == pytest.approx(1)
    assert min(point.value for point in alpha.waveform) == pytest.approx(-1)
    assert flat.status == "flat"
    assert flat.excluded_windows == 3
    assert (flat.alpha_relative, flat.peak_hz, flat.spectrum) == (None, None, ())
    assert any("unvalidated" in warning for warning in report.warnings)


def test_short_recording_has_waveforms_without_estimated_metrics(
    captures: CaptureManager, recording: Callable[..., Capture]
) -> None:
    capture = recording(127)
    report = review.generate_review(captures, capture.id)
    for channel in report.channels:
        assert channel.status == "insufficient_data"
        assert channel.waveform
        assert channel.valid_windows == 0
        assert channel.alpha_relative is None
        assert channel.peak_hz is None


@pytest.mark.parametrize(
    ("discontinuity", "description"),
    [
        ("gap_at", "host arrival gap"),
        ("change_at", "channel layout change"),
        ("clock_break_at", "sample clock discontinuity"),
    ],
)
def test_a_window_cannot_cross_discontinuous_samples(
    captures: CaptureManager,
    recording: Callable[..., Capture],
    discontinuity: str,
    description: str,
) -> None:
    capture = recording(**{discontinuity: 1024})
    report = review.generate_review(captures, capture.id)
    assert report.channels[0].valid_windows == 2
    assert report.channels[0].excluded_windows == 1
    assert report.channels[0].alpha_relative == pytest.approx(1)
    assert any(description in warning for warning in report.warnings)


def test_completed_range_matches_csv_and_revisions_have_distinct_snapshots(
    captures: CaptureManager, recording: Callable[..., Capture]
) -> None:
    capture = recording()
    start = captures.add_marker(
        capture.id,
        MarkerInput(
            kind="range_start",
            label="invisible_light_manipulation",
            tags=("incantation_observation",),
            at_seconds=1,
        ),
    )
    captures.add_marker(capture.id, MarkerInput(kind="range_end", at_seconds=5))
    assert start.range_id is not None
    first = review.generate_review(captures, capture.id, start.range_id)
    csv_rows = sum(1 for _ in captures.range_csv(capture.id, start.range_id)) - 1
    assert first.sample_count == csv_rows // 4 == 1025
    assert first.labels == ("invisible_light_manipulation", "incantation_observation")
    source = captures.root / capture.id / "samples.ndjson"
    assert first.source_sha256 == sha256(source.read_bytes()).hexdigest()
    assert review.generate_review(captures, capture.id, start.range_id) == first

    captures.edit_marker(
        capture.id, start.id, MarkerUpdate(label="corrected", at_seconds=1)
    )
    updated = review.generate_review(captures, capture.id, start.range_id)
    assert updated.id != first.id
    assert updated.source_sha256 == first.source_sha256
    assert updated.markers[0].history[0].label == first.markers[0].label
    reopened = CaptureManager(captures.store.database, captures.root)
    assert review.get_review(reopened, capture.id, first.id) == first


@pytest.mark.parametrize(
    ("corruption", "message"),
    [
        (b"{}\n", "invalid sample row"),
        (b'{"event":', "incomplete sample row"),
        (b"\xff\n", "invalid sample row"),
    ],
)
def test_malformed_recording_is_rejected_without_publishing(
    captures: CaptureManager,
    recording: Callable[..., Capture],
    corruption: bytes,
    message: str,
) -> None:
    capture = recording(1)
    folder = captures.root / capture.id
    (folder / "samples.ndjson").write_bytes(corruption)
    with pytest.raises(CaptureError, match=message):
        review.generate_review(captures, capture.id)
    assert not (folder / "analysis").exists()


def test_selected_count_limit_is_enforced_before_publishing(
    captures: CaptureManager,
    recording: Callable[..., Capture],
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(review, "MAX_SELECTED_SAMPLES", 16)
    capture = recording(32)
    with pytest.raises(CaptureError, match="16"):
        review.generate_review(captures, capture.id)
    assert not (captures.root / capture.id / "analysis").exists()


def test_more_than_four_channels_is_rejected(
    captures: CaptureManager, recording: Callable[..., Capture]
) -> None:
    capture = recording(1, channels=("a", "b", "c", "d", "e"))
    with pytest.raises(CaptureError, match="four channels"):
        review.generate_review(captures, capture.id)


def test_capture_and_analysis_path_symlinks_are_rejected(
    captures: CaptureManager, recording: Callable[..., Capture], tmp_path: Path
) -> None:
    capture = recording(1)
    folder = captures.root / capture.id
    elsewhere = tmp_path / "elsewhere"
    folder.rename(elsewhere)
    folder.symlink_to(elsewhere, target_is_directory=True)
    with pytest.raises(CaptureError, match="path"):
        review.generate_review(captures, capture.id)

    folder.unlink()
    elsewhere.rename(folder)
    elsewhere.mkdir()
    (folder / "analysis").symlink_to(elsewhere, target_is_directory=True)
    with pytest.raises(CaptureError, match="path"):
        review.generate_review(captures, capture.id)
    assert list(elsewhere.iterdir()) == []


def test_saved_spectrum_covers_only_the_dashboard_frequency_band(
    captures: CaptureManager, recording: Callable[..., Capture]
) -> None:
    report = review.generate_review(captures, recording(1024).id)
    alpha, _, scaled, _ = report.channels
    assert len(alpha.spectrum) == 161
    assert (alpha.spectrum[0].frequency_hz, alpha.spectrum[-1].frequency_hz) == (
        0.0,
        40.0,
    )
    alpha_peak = next(point for point in alpha.spectrum if point.frequency_hz == 10)
    scaled_peak = next(point for point in scaled.spectrum if point.frequency_hz == 10)
    assert scaled_peak.power == pytest.approx(64 * alpha_peak.power)


def test_closed_interrupted_capture_with_valid_rows_reports_its_status(
    captures: CaptureManager, recording: Callable[..., Capture]
) -> None:
    capture = recording(1024)
    captures.store.save(capture.model_copy(update={"status": "interrupted"}))
    report = review.generate_review(captures, capture.id)
    assert report.capture_status == "interrupted"
    assert report.sample_count == 1024
    assert any("incomplete capture" in warning for warning in report.warnings)


def test_interrupted_capture_explicitly_omits_one_partial_tail(
    captures: CaptureManager, recording: Callable[..., Capture]
) -> None:
    capture = recording(1024)
    captures.store.save(capture.model_copy(update={"status": "interrupted"}))
    source = captures.root / capture.id / "samples.ndjson"
    with source.open("ab") as output:
        output.write(b'{"elapsed_seconds":4,')
    report = review.generate_review(captures, capture.id)
    assert report.sample_count == 1024
    assert report.source_sha256 == sha256(source.read_bytes()).hexdigest()
    assert any("partial final sample row" in warning for warning in report.warnings)


def test_concurrent_generation_reuses_one_immutable_report(
    captures: CaptureManager, recording: Callable[..., Capture]
) -> None:
    capture = recording(1024)
    with ThreadPoolExecutor(max_workers=2) as pool:
        first = pool.submit(review.generate_review, captures, capture.id)
        second = pool.submit(review.generate_review, captures, capture.id)
        assert first.result() == second.result()
    folder = captures.root / capture.id / "analysis"
    assert [path.name for path in folder.iterdir()] == [f"{first.result().id}.json"]


def test_old_saved_review_keeps_its_digest_when_marker_context_is_absent(
    captures: CaptureManager, recording: Callable[..., Capture]
) -> None:
    """Synthetic old report: additive defaults must preserve its content hash."""
    capture = recording(1024)
    point = captures.add_marker(capture.id, MarkerInput(at_seconds=1))
    captures.edit_marker(
        capture.id, point.id, MarkerUpdate(label="revised", at_seconds=1)
    )
    report = review.generate_review(captures, capture.id)
    body = report.model_dump_json(
        exclude={
            "id": True,
            "created_at": True,
            "markers": {
                "__all__": {
                    "signal_context": True,
                    "history": {"__all__": {"signal_context": True}},
                }
            },
        }
    )
    legacy_id = sha256(body.encode()).hexdigest()
    legacy = report.model_copy(update={"id": legacy_id})
    payload = legacy.model_dump_json(
        exclude={
            "markers": {
                "__all__": {
                    "signal_context": True,
                    "history": {"__all__": {"signal_context": True}},
                }
            },
        }
    )
    path = captures.root / capture.id / "analysis" / f"{legacy_id}.json"
    path.write_text(payload)
    loaded = review.get_review(captures, capture.id, legacy_id)
    assert loaded.id == legacy_id
    assert loaded.markers[0].signal_context == "unverified"
    assert path.read_text() == payload
