"""Observation labels: first-party contracts, synthetic capture data only.

TODO N18: validate real labeling/recording with the powered MS-03 separately.
Related: capture/models.py, manager.py, store.py and first-pass observation plan.
"""

import time

import pytest
from pydantic import TypeAdapter, ValidationError

from backend.capture.manager import CaptureManager
from backend.capture.models import Marker, MarkerInput, MarkerUpdate
from backend.tests.acquisition.test_capture import eeg, run


def test_incantation_context_survives_range_edits_and_database_reopen(tmp_path):
    manager = CaptureManager(tmp_path / "db.sqlite", tmp_path / "recordings")
    capture = manager.start(run())
    manager.offer("synthetic", eeg())
    time.sleep(0.03)
    manager.stop(capture.id)
    start = manager.add_marker(
        capture.id,
        MarkerInput(
            kind="range_start",
            label="invisible_light_manipulation",
            tags=("incantation_observation", "self_reported_exhaustion"),
            at_seconds=0,
        ),
    )
    end = manager.add_marker(capture.id, MarkerInput(kind="range_end", at_seconds=0.01))
    assert end.tags == start.tags
    changed = manager.edit_marker(
        capture.id,
        start.id,
        MarkerUpdate(
            label="incantation_observation",
            tags=("invisible_light_manipulation",),
            at_seconds=0,
        ),
    )
    assert changed.history[0].tags == start.tags
    reopened = CaptureManager(tmp_path / "db.sqlite", tmp_path / "recordings")
    saved = reopened.markers(capture.id)
    assert all(item.label == "incantation_observation" for item in saved)
    assert all(item.tags == ("invisible_light_manipulation",) for item in saved)
    assert (
        next(item for item in saved if item.id == end.id).at_seconds == end.at_seconds
    )
    assert "incantation_observation" in "".join(reopened.markers_csv(capture.id))
    assert "tags" in "".join(reopened.markers_csv(capture.id))
    snapshot = TypeAdapter(list[Marker]).validate_python(
        reopened.manifest(capture.id)["markers"]
    )
    assert snapshot[0].tags == ("invisible_light_manipulation",)


def test_legacy_clients_preserve_existing_tags_when_omitted_from_correction(tmp_path):
    manager = CaptureManager(tmp_path / "db.sqlite", tmp_path / "recordings")
    capture = manager.start(run())
    time.sleep(0.01)
    manager.stop(capture.id)
    marker = manager.add_marker(
        capture.id,
        MarkerInput(
            label="incantation_observation",
            tags=("self_reported_exhaustion",),
            at_seconds=0,
        ),
    )
    changed = manager.edit_marker(
        capture.id,
        marker.id,
        MarkerUpdate(label="incantation_observation", at_seconds=0),
    )
    assert changed.tags == marker.tags
    old = marker.model_dump()
    old.pop("tags")
    assert Marker.model_validate(old).tags == ()


@pytest.mark.parametrize("tags", [("",), ("x", "x"), tuple(str(i) for i in range(13))])
def test_invalid_additional_observation_labels_are_rejected(tags):
    with pytest.raises(ValidationError):
        MarkerInput(tags=tags)


def test_time_only_legacy_range_correction_does_not_rename_its_peer(tmp_path):
    captures = CaptureManager(tmp_path / "db.sqlite", tmp_path / "recordings")
    capture = captures.start(run())
    time.sleep(0.02)
    captures.stop(capture.id)
    start = captures.add_marker(
        capture.id, MarkerInput(kind="range_start", label="original", at_seconds=0)
    )
    end = captures.add_marker(
        capture.id, MarkerInput(kind="range_end", at_seconds=0.01)
    )
    captures.store.save_marker(end.model_copy(update={"label": "legacy endpoint"}))
    captures.edit_marker(
        capture.id, start.id, MarkerUpdate(label="original", at_seconds=0.001)
    )
    peer = next(item for item in captures.markers(capture.id) if item.id == end.id)
    assert peer.label == "legacy endpoint"
    assert peer.revision == 0
