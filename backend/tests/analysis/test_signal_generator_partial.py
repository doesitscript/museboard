"""Generator-first TDD, grouped by function with reusable data/setup fixtures.

Naming: test_<function>_<scenario>_<expected_behavior>. Signal data stays in
memory; file output and detector integration are deferred.

Run with: uv tool run --from pytest-watcher ptw backend/tests   --runner .venv/bin/pytest --now   backend/tests/analysis/test_signal_generator.py --no-cov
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
