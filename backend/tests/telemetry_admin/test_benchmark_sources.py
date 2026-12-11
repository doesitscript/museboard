"""TODO N18: benchmark inputs must pass the production schema before measurement."""

import asyncio

import pytest

from backend.acquisition.protocol import OPTICS_CHANNEL_MAP, OpticsEvent
from backend.tests.telemetry_admin import benchmark
from backend.tests.telemetry_admin.benchmark import event_for, preflight_factories


@pytest.mark.parametrize("seq", [1, 2])
def test_optics_source_layout_values_and_packet_tag_agree(seq: int) -> None:
    event = event_for("optics", seq, 10.0)
    validated = OpticsEvent.model_validate(event.model_dump())
    assert tuple(validated.channels) == OPTICS_CHANNEL_MAP[validated.source_tag]
    assert len(validated.values) == len(validated.channels)
    assert validated.packet_meta.subpkt_tag == int(validated.source_tag, 16)


def test_all_measured_factory_branches_are_preflighted() -> None:
    checked = preflight_factories()
    assert checked["optics:1"] == 16
    assert checked["optics:2"] == 4
    assert (
        checked["live_session"] == checked["capture_aligned"] == checked["state"] == 1
    )


def test_late_consumer_drains_same_input_and_reports_lateness(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    async def exercise() -> None:
        adapter = benchmark.PacedAdapter("B", 1)
        adapter.paced = False
        adapter.raw_enabled = False
        adapter.raw_done.set()
        adapter.ready.set()
        adapter.acks.put_nowait(None)
        names = []
        async for event in adapter.events("synthetic"):
            names.append(event.type)
            if event.type == "eeg":
                await asyncio.sleep(1.05)
        assert names == ["connection", "eeg", "discontinuity", "connection"]
        assert dict(adapter.emitted) == {"eeg": 1, "discontinuity": 1}
        assert adapter.deadline_counts["discontinuity"] == 0
        assert adapter.max_lag_sec >= 1.0

    monkeypatch.setattr(benchmark, "WARMUP_SEC", 0)
    monkeypatch.setattr(
        benchmark, "schedule", lambda *_: [(0.0, "eeg"), (0.0, "discontinuity")]
    )
    asyncio.run(exercise())
