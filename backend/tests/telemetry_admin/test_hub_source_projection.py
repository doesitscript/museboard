"""TODO N18: lossless producer projection and clock-only decay, Cycle 005 F05."""

from __future__ import annotations

import dataclasses
from collections.abc import Mapping

from backend.telemetry_admin import TelemetryAdminHub
from backend.tests.telemetry_admin._fixtures import (
    make_derived_snapshot,
    make_session_state,
)


def _plain(value: object) -> object:
    if isinstance(value, Mapping):
        return {k: _plain(v) for k, v in value.items()}
    if dataclasses.is_dataclass(value) and not isinstance(value, type):
        return {
            f.name: _plain(getattr(value, f.name)) for f in dataclasses.fields(value)
        }
    if isinstance(value, tuple):
        return [_plain(v) for v in value]
    return value


def test_every_derived_source_field_and_nested_mapping_key_survives() -> None:
    hub = TelemetryAdminHub(clock=lambda: 10.0)
    hub.on_session_state(make_session_state("run-1"))
    source = make_derived_snapshot("run-1", last_eeg_obs=10.0).model_copy(
        update={"stale_for_sec": 0.0}
    )
    # The producer schema allows mapping keys distinct from the nested channel label.
    source.channels["alias-TP9"] = source.channels.pop("TP9")
    source.contact["contact-alias"] = source.contact.pop("TP9")
    hub.on_derived_snapshot("run-1", source)
    projected = hub.snapshot().derived_snapshots[0]
    assert projected.baseline_windows_required == 20
    assert projected.baseline_window_cap == 240
    reconstructed = {
        name: getattr(projected, name) for name in type(source).model_fields
    }
    for name in ("algorithm_versions", "discontinuity_summary", "validation_gates"):
        reconstructed[name] = dict(reconstructed[name])
    reconstructed["channels"] = {
        k: _plain(v)
        for k, v in zip(projected.channel_keys, projected.channels, strict=True)
    }
    reconstructed["contact"] = {
        k: _plain(v)
        for k, v in zip(projected.contact_keys, projected.contact, strict=True)
    }
    artifacts = {}
    for item in projected.artifacts:
        plain = _plain(item)
        assert isinstance(plain, dict)
        plain.pop("name")
        artifacts[item.name] = plain
    reconstructed["artifacts"] = artifacts
    reconstructed["mean_spectrum"] = _plain(projected.mean_spectrum)
    assert reconstructed == source.model_dump()
    source.channels.clear()
    assert projected.channel_keys == ("alias-TP9",)
    hub.close()


def test_clock_decay_and_run_end_keep_source_freshness_and_limits() -> None:
    now = 10.0
    hub = TelemetryAdminHub(clock=lambda: now)
    hub.on_session_state(make_session_state("run-1"))
    source = make_derived_snapshot("run-1", last_eeg_obs=10.0).model_copy(
        update={"freshness": "fresh", "stale_for_sec": 0.0}
    )
    hub.on_derived_snapshot("run-1", source)
    before = hub.snapshot().derived_snapshots[0]
    now = 13.0
    stale = hub.snapshot().derived_snapshots[0]
    assert before.effective_freshness == "fresh"
    assert stale.effective_freshness == "stale"
    assert stale.effective_stale_for_sec == 3.0
    assert stale.freshness == "fresh"
    assert stale.stale_for_sec == 0.0
    hub.on_session_state(
        make_session_state("run-1", session_ended=True, connected=False)
    )
    ended = hub.snapshot().derived_snapshots[0]
    assert ended.effective_freshness == "ended"
    for view in (before, stale, ended):
        assert view.freshness == source.freshness
        assert view.stale_for_sec == source.stale_for_sec
        assert view.baseline_windows_required == source.baseline_windows_required
        assert view.baseline_window_cap == source.baseline_window_cap
    hub.close()
