"""Synthetic teaching-detector tests; no physical blink validation (TODO N18)."""

import pytest

from backend.analysis.spike_candidates import detect_spikes
from backend.capture.models import CaptureError


def test_detector_returns_one_absolute_peak_per_channel_excursion():
    samples = [
        ("AF7", 0.000, 0.0),
        ("AF7", 0.001, 160.0),
        ("AF7", 0.002, 220.0),
        ("AF7", 0.003, 0.0),
        ("AF8", 0.001, -210.0),
        ("AF8", 0.002, -180.0),
    ]
    result = detect_spikes(iter(samples))
    assert [(p.channel, p.elapsed_seconds, p.amplitude) for p in result] == [
        ("AF8", 0.001, -210.0),
        ("AF7", 0.002, 220.0),
    ]


def test_detector_splits_gaps_and_clock_resets():
    result = detect_spikes(
        iter(
            [
                ("AF7", 0.1, 200.0),
                ("AF7", 0.2, 210.0),
                ("AF7", 0.0, 220.0),
            ]
        )
    )
    assert len(result) == 3


def test_detector_returns_no_candidates_for_baseline():
    assert detect_spikes(iter([("AF7", 0.0, 3.0)])) == ()


def test_detector_refuses_unbounded_results():
    samples = (
        ("AF7", index / 1000, 200.0 if index % 2 == 0 else 0.0) for index in range(2002)
    )
    with pytest.raises(CaptureError, match="limit is 1000"):
        detect_spikes(samples)
