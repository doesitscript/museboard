"""Three opt-in teaching tests: a known shape, input validation, then detection.

First-party tests for Generator.py and the existing stored-session algorithm
seam. Two behavioral failures are intentional at this lesson's starting point;
see README.md for individual commands and the red-to-green teaching sequence.
"""

# ruff: noqa: S101, PLR2004 -- Same assertion/literal policy as backend/tests.
# TODO N18: Synthetic fixtures are not physical blink/contact/timing acceptance.

from pathlib import Path

import pytest

import Generator
from backend.analysis.algorithms import (
    SpikeAnalysisPayload,
    SpikeCandidate,
    run_algorithm,
)
from backend.analysis.spike_candidates import BlinkSpikeCandidates
from backend.visualization.sync_anchors import detect_blink_candidates_from_rows
from experiments.generator_tdd.synthetic import make_triangle_rows, save_stopped_capture


def test_01_triangle_has_known_values() -> None:
    """Characterization: four 1 ms samples of a 200 mV triangular pulse."""
    actual = Generator.eval_spike_fn(duration=4, peak=200.0)

    assert actual == {0: 0.0, 1: 100.0, 2: 200.0, 3: 100.0}


def test_02_negative_recording_duration_is_rejected() -> None:
    """A negative duration is invalid, rather than a valid empty recording."""
    with pytest.raises(ValueError, match="duration"):
        Generator.eval_data_fn(duration=-1)


def test_03_generated_pulse_is_found_by_registered_algorithm(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Functional: invented pulse -> canonical stopped capture -> algorithm result."""
    # Start with a quiet signal so this lesson tests one clear peak, not noise.
    # pytest restores the learner's original baseline function after the test.
    monkeypatch.setattr(Generator, "fn_data", lambda _time: 0.0)
    rows = make_triangle_rows()
    assert len(rows) == 512
    assert rows[256].elapsed_seconds == 1.0
    assert rows[256].event.values == [250_000.0]

    # Positive control: the existing detector can consume the generated input.
    # Expected time/amplitude come from our explicit pulse, not detector output.
    reference = detect_blink_candidates_from_rows(
        "synthetic-generator-tdd", rows, threshold_uv=75_000.0
    )
    assert len(reference.candidates) == 1
    assert reference.candidates[0].at_seconds == 1.0
    assert reference.candidates[0].peak_uv == 250_000.0
    assert reference.candidates[0].confirmed is False

    captures, capture = save_stopped_capture(tmp_path, rows)
    sample_path = captures.root / capture.id / "samples.ndjson"
    original_bytes = sample_path.read_bytes()
    run = run_algorithm(BlinkSpikeCandidates.descriptor.id, captures, capture.id)
    result = SpikeAnalysisPayload.model_validate(run.result)

    assert sample_path.read_bytes() == original_bytes
    # The current implementation_pending result is the intended behavioral red.
    assert result.status == "complete"
    assert result.candidates == (
        SpikeCandidate(channel="AF7", elapsed_seconds=1.0, amplitude=250_000.0),
    )
