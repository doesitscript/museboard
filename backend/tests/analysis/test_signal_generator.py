"""Generator-first TDD, grouped by function with reusable data/setup fixtures.

Naming: test_<function>_<scenario>_<expected_behavior>. Signal data stays in
memory; file output and detector integration are deferred. Teaching guide:
docs/plans/2026-12-08--mvp-stored-session-analysis_Teaching/WALKTHROUGH.md.
"""

# TODO N18: Synthetic examples do not validate physical timing, units or contact.

import random

import pytest

from backend.tests.support import signal_generator


@pytest.fixture
def expected_triangle_samples() -> dict[int, float]:
    """Independent expected output for a four-ms triangle with a 200 mV peak."""
    return {0: 0.0, 1: 100.0, 2: 200.0, 3: 100.0}


@pytest.fixture
def zero_baseline_samples(monkeypatch: pytest.MonkeyPatch) -> dict[int, float]:
    """Fresh in-memory signal; control the baseline, keep generation real."""
    monkeypatch.setattr(signal_generator, "fn_data", lambda _time: 0.0)
    return signal_generator.eval_data_fn(duration=1050)


@pytest.fixture
def latest_insertion_random(monkeypatch: pytest.MonkeyPatch) -> random.Random:
    """Install a local random source that selects the latest permitted start."""
    random_source = random.Random(83)  # noqa: S311 -- Repeatable synthetic input.
    monkeypatch.setattr(
        random_source, "sample", lambda population, _count: [population[-1]]
    )
    monkeypatch.setattr(signal_generator, "random", random_source)
    return random_source


class TestEvalSpikeFn:
    """Behavior of signal_generator.eval_spike_fn()."""

    def test_eval_spike_fn_four_ms_returns_expected_samples(
        self, expected_triangle_samples: dict[int, float]
    ) -> None:
        # Arrange: the fixture supplies expected values independently of the code.
        duration_ms = 4
        peak_mv = 200.0

        # Act: run the learner's real triangle generator.
        actual_samples = signal_generator.eval_spike_fn(
            duration=duration_ms, peak=peak_mv
        )

        # Assert: compare every timestamp and value with the known answer.
        assert actual_samples == expected_triangle_samples


class TestEvalDataFn:
    """Behavior of signal_generator.eval_data_fn()."""

    def test_eval_data_fn_negative_duration_raises_value_error(self) -> None:
        duration_ms = -1

        with pytest.raises(ValueError, match="duration"):
            signal_generator.eval_data_fn(duration=duration_ms)


class TestAddSpikes:
    """Behavior of signal_generator.add_spikes()."""

    @pytest.mark.usefixtures("latest_insertion_random")
    def test_add_spikes_latest_start_preserves_end_padding(
        self, zero_baseline_samples: dict[int, float]
    ) -> None:
        # Arrange: a new dictionary for this test, supplied by its data fixture.
        fake_file = zero_baseline_samples

        # Act: keep placement, pulse generation and mutation real.
        signal_generator.add_spikes(num_spikes=1, data=fake_file)

        # Assert: preserve timestamps and padding, and actually insert a pulse.
        assert list(fake_file) == list(range(1050))
        assert any(value > 0.0 for value in fake_file.values())
        assert all(fake_file[time] == 0.0 for time in range(500))
        assert all(fake_file[time] == 0.0 for time in range(550, 1050))
