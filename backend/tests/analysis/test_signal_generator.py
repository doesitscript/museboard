"""Compact contracts for the teaching generator and its dashboard demo.

Run: uv run --no-sync pytest backend/tests/analysis/test_signal_generator.py --no-cov
"""

# TODO N18: Synthetic examples do not validate physical timing, units or contact.

import random

import pytest

from backend.analysis import signal_generator


class TestEvalDataFn:
    @pytest.mark.parametrize("duration", [-1, 10_001])
    def test_eval_data_fn_invalid_duration_raises_value_error(self, duration: int):
        with pytest.raises(ValueError, match="duration"):
            signal_generator.eval_data_fn(duration)

    def test_eval_data_fn_one_ms_returns_sample_at_zero(self):
        assert signal_generator.eval_data_fn(duration=1) == {0: 3.0}

    def test_eval_data_fn_zero_duration_returns_empty(self):
        assert signal_generator.eval_data_fn(duration=0) == {}


class TestEvalSpikeFn:
    def test_eval_spike_fn_four_ms_returns_triangle(self):
        assert signal_generator.eval_spike_fn(4, 200.0) == {
            0: 0.0,
            1: 100.0,
            2: 200.0,
            3: 100.0,
        }


class TestAddSpikes:
    def test_add_spikes_latest_start_preserves_full_padding(self, monkeypatch):
        data = dict.fromkeys(range(1050), 0.0)
        rng = random.Random(83)  # noqa: S311 -- Synthetic examples only.
        monkeypatch.setattr(rng, "sample", lambda population, _count: [population[-1]])
        signal_generator.add_spikes(1, data, random_source=rng)
        assert list(data) == list(range(1050))
        assert any(value > 0 for value in data.values())
        assert all(data[t] == 0 for t in range(500))
        assert all(data[t] == 0 for t in range(550, 1050))

    def test_add_spikes_zero_leaves_input_unchanged(self):
        data = {0: 3.0}
        signal_generator.add_spikes(0, data)
        assert data == {0: 3.0}

    def test_add_spikes_impossible_count_does_not_mutate(self):
        data = dict.fromkeys(range(1050), 0.0)
        original = data.copy()
        with pytest.raises(ValueError, match="Not enough room"):
            signal_generator.add_spikes(2, data)
        assert data == original
