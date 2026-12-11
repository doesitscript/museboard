"""TODO N18: deterministic input plans and explicit late-work accounting (F06).

No deadline discards input. Counters distinguish planned/emitted/window delivery;
service/hub/writer counters are collected independently by the harness.
"""

from __future__ import annotations

import hashlib
import json
from collections import Counter
from collections.abc import Iterator

PRIMARY_VALUES = [1.0, 2.0, 3.0, 4.0]


def planned_entries(
    period: list[tuple[float, str]], duration: int
) -> Iterator[tuple[float, str]]:
    for cycle in range((duration + 4) // 5):
        for offset, name in period:
            target = cycle * 5 + offset
            if target < duration:
                yield target, name


def expected_counts(
    period: list[tuple[float, str]], duration: int, start: int = 0
) -> dict[str, int]:
    return dict(
        Counter(
            name
            for target, name in planned_entries(period, duration)
            if target >= start
        )
    )


def primary_digest_entry(timestamp_us: int, values: list[float]) -> bytes:
    return json.dumps([timestamp_us, values]).encode()


def expected_primary_digest(period: list[tuple[float, str]], duration: int) -> str:
    digest = hashlib.sha256()
    for target, name in planned_entries(period, duration):
        if name == "eeg":
            digest.update(primary_digest_entry(round(target * 1e6), PRIMARY_VALUES))
    return digest.hexdigest()


def stimulus_fingerprint(period: list[tuple[float, str]], duration: int) -> str:
    """Fingerprint fixed schedule/layout selector/value seed, excluding host clocks."""
    return hashlib.sha256(
        json.dumps(
            {
                "period": period,
                "duration": duration,
                "primary_values": PRIMARY_VALUES,
                "sequence_origin": 2,
            },
            sort_keys=True,
        ).encode()
    ).hexdigest()
