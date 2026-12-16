"""Bounded, repeatable in-memory demo of the learner's generator and detector.

First-party teaching capability, requested December 10, 2026. No capture writes,
BLE calls or global random seeding. See docs/CAPABILITY-MAP.md for removal.
"""

import random

from pydantic import BaseModel

from backend.analysis.algorithms import SpikeCandidate
from backend.analysis.signal_generator import add_spikes, eval_data_fn
from backend.analysis.spike_candidates import THRESHOLD, detect_spikes


class SpikeDemo(BaseModel):
    source: str = "synthetic"
    sample_rate_hz: int = 1000
    injected_spikes: int = 3
    threshold: float = THRESHOLD
    samples: tuple[float, ...]
    candidates: tuple[SpikeCandidate, ...]


def generate_spike_demo() -> SpikeDemo:
    """Return three invented pulses plus baseline at the original 1000 Hz rate."""
    data = eval_data_fn(3000)
    add_spikes(3, data, random_source=random.Random(83))  # noqa: S311 -- Repeatable demo.
    return SpikeDemo(
        samples=tuple(data.values()),
        candidates=detect_spikes(
            ("synthetic", milliseconds / 1000, value)
            for milliseconds, value in data.items()
        ),
    )
