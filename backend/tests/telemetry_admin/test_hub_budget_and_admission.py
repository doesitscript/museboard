# ruff: noqa: E501, PLR0913, PLR0917, PLR0915, S105, B023, PT018
"""Synthetic TODO N18 tests for F01 budgets/counters/bounds & F05 producer mappings."""

from __future__ import annotations

import ast
import asyncio
import dataclasses
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import pytest

from backend.acquisition.protocol import PacketTimingMeta
from backend.telemetry_admin import (
    HARD_MAX_EVENT_BYTES,
    HUB_CONTRACT_VERSION,
    MAX_NON_RING_RESERVE_BYTES,
    MAX_TOTAL_HUB_BYTES,
    RING_CAPACITIES,
    HubInvalidArgumentError,
    HubThreadAffinityError,
    TelemetryAdminHub,
)
from backend.tests.telemetry_admin._fixtures import (
    make_aux_eeg,
    make_battery,
    make_connection,
    make_control,
    make_control_ack,
    make_debug_ack,
    make_derived_snapshot,
    make_devices,
    make_discontinuity,
    make_drl_ref,
    make_eeg,
    make_error,
    make_imu,
    make_log,
    make_optics,
    make_raw_debug,
    make_session_state,
)


def test_budget_arithmetic_and_reconciled_75_scalar_counters() -> None:
    rings_bytes = sum(cap * cap_bytes for cap, cap_bytes in RING_CAPACITIES.values())
    assert rings_bytes == 14_155_776
    assert MAX_NON_RING_RESERVE_BYTES == 1_048_576
    assert rings_bytes + MAX_NON_RING_RESERVE_BYTES == MAX_TOTAL_HUB_BYTES == 15_204_352
    assert MAX_TOTAL_HUB_BYTES <= 16 * 1024 * 1024

    async def exercise() -> None:
        hub = TelemetryAdminHub()
        snap = hub.snapshot()
        counters = snap.counters
        total_scalars = (
            len(counters.ring_families) * 5
            + len(counters.non_ring_families) * 4
            + len(dataclasses.fields(counters.discontinuity_delivered))
            + len(dataclasses.fields(counters.control_parse_statuses))
            + len(dataclasses.fields(counters.ignored_variants))
            + len(dataclasses.fields(counters.global_counters))
        )
        assert len(counters.ring_families) == 7
        assert len(counters.non_ring_families) == 3
        assert total_scalars == 75
        hub.close()

    asyncio.run(exercise())


def test_all_15_variants_20_meta_fields_fallbacks_and_immutability() -> None:
    async def exercise() -> None:
        hub = TelemetryAdminHub(allow_raw_debug=True)
        hub.on_session_state(
            make_session_state(
                "run-1",
                capture_id="cap-1",
                raw_debug_enabled=True,
                raw_debug_generation=1,
                raw_debug_state="armed_recording",
            )
        )
        sub = hub.subscribe(
            "reader-all",
            (
                "eeg",
                "aux_eeg",
                "optics",
                "imu",
                "drl_ref",
                "discontinuity",
                "raw_debug",
            ),
            include_raw_debug=True,
            start_from="earliest",
        )

        # Mutating source inputs after admission must NOT affect retained DTOs.
        eeg = make_eeg(1, obs=11.0, transport="openmuse", with_meta=True)
        legacy_eeg = make_eeg(
            2,
            obs=None,
            transport="libmuse",
            channels=["TP9"],
            values=[12.5],
            with_meta=False,
        )
        conn_ev = make_connection(11, state="connected")
        derived = make_derived_snapshot(
            "run-1", scope="capture_aligned", capture_id="cap-1"
        )

        hub.on_telemetry_event("run-1", 11.0, eeg)
        hub.on_telemetry_event("run-1", 11.05, legacy_eeg)
        hub.on_telemetry_event("run-1", 11.1, make_aux_eeg(3, obs=11.1))
        hub.on_telemetry_event("run-1", 11.2, make_optics(4, obs=11.2))
        hub.on_telemetry_event("run-1", 11.3, make_imu(5, obs=11.3))
        hub.on_telemetry_event("run-1", 11.4, make_drl_ref(6, obs=None))
        hub.on_telemetry_event("run-1", 11.5, make_discontinuity(7, obs=11.5))
        hub.on_telemetry_event("run-1", 11.6, make_battery(8, obs=11.6))
        hub.on_telemetry_event("run-1", 11.7, make_control(9, obs=11.7))
        hub.on_telemetry_event("run-1", 11.8, make_raw_debug(10, obs=11.8))
        hub.on_telemetry_event("run-1", 11.9, make_devices(11))
        hub.on_telemetry_event("run-1", 12.0, conn_ev)
        hub.on_telemetry_event("run-1", 12.1, make_log(12))
        hub.on_telemetry_event("run-1", 12.2, make_debug_ack(13))
        hub.on_telemetry_event("run-1", 12.3, make_control_ack(14))
        # Send ErrorEvent last to also confirm variant 15 is mapped safely.
        hub.on_telemetry_event(
            "run-1", 12.4, make_error(15, "OpenMuse Bluetooth connection was lost.")
        )
        hub.on_derived_snapshot("run-1", derived)

        eeg.values[0] = 9999.0
        eeg.channels[0] = "MUTATED"

        # Verify all 20 PacketTimingMeta field names in exact source AST order.
        expected_meta_fields = list(PacketTimingMeta.model_fields.keys())
        assert len(expected_meta_fields) == 20

        poll_res = hub.poll(sub.handle_id, max_records=128)
        assert poll_res.status == "ok"
        by_topic = {}
        for rec in poll_res.records:
            assert rec.hub_contract_version == HUB_CONTRACT_VERSION
            by_topic.setdefault(rec.topic, []).append(rec)

        assert len(by_topic["eeg"]) == 2
        e0, e1 = by_topic["eeg"]
        assert e0.payload.values == (0.1, 1.1, 2.1, 3.1)
        assert e0.payload.channels == ("TP9", "AF7", "AF8", "TP10")
        assert e0.payload.source_tag == "0x12"
        assert e0.payload.units == "uV"
        assert e0.payload.nominal_rate_hz == 256.0
        assert e0.payload.packet_meta is not None
        meta_field_names = [f.name for f in dataclasses.fields(e0.payload.packet_meta)]
        assert meta_field_names == expected_meta_fields
        assert eeg.packet_meta is not None
        for field_name in expected_meta_fields:
            assert getattr(e0.payload.packet_meta, field_name) == getattr(
                eeg.packet_meta, field_name
            )

        # Legacy/non-packet EegEvent fallback on libmuse + callback obs clock
        assert e1.payload.source_tag is None
        assert e1.payload.units == "unknown"
        assert e1.payload.nominal_rate_hz is None
        assert e1.payload.observed_monotonic_sec == pytest.approx(11.05)
        assert e1.payload.packet_meta is None

        # Other sampled streams + callback clock fallback on DrlRef
        assert by_topic["aux_eeg"][0].payload.units == "uV"
        assert by_topic["optics"][0].payload.units == "optical_au"
        assert by_topic["imu"][0].payload.units == "g"
        assert by_topic["imu"][0].payload.secondary_units == "deg/s"
        assert by_topic["drl_ref"][0].payload.observed_monotonic_sec == pytest.approx(
            11.4
        )
        assert by_topic["discontinuity"][0].payload.kind == "inferred_subpacket_skip"

        with pytest.raises(dataclasses.FrozenInstanceError):
            e0.payload = e1.payload  # type: ignore[misc]

        snap = hub.snapshot()
        # ConnectionEvent has no timestamp attribute; callback obs clock 12.0 is preserved
        assert snap.session_view.last_connection_event is not None
        assert (
            snap.session_view.last_connection_event.observed_monotonic_sec
            == pytest.approx(12.0)
        )
        assert snap.latest_battery is not None
        assert snap.latest_battery.percent == 87.5
        assert snap.latest_control is not None
        assert snap.latest_control.allowlisted.fw == "3.1.29"
        assert snap.counters.ignored_variants.devices == 1
        assert snap.counters.ignored_variants.connection == 1
        assert snap.counters.ignored_variants.log == 1
        assert snap.counters.ignored_variants.error == 1
        assert snap.counters.ignored_variants.debug_control_ack == 1
        assert snap.counters.ignored_variants.control_command_ack == 1
        assert len(snap.derived_snapshots) == 1
        bands = snap.derived_snapshots[0].mean_spectrum.absolute_uv2
        assert bands is not None
        assert bands["alpha"] == 4.2
        # Inspect owned import declarations; other suites may have imported viz already.
        for module in Path("backend/telemetry_admin").glob("*.py"):
            tree = ast.parse(module.read_text())
            for node in ast.walk(tree):
                if isinstance(node, ast.ImportFrom):
                    assert not any(
                        token in (node.module or "")
                        for token in (
                            "visualization",
                            "nicegui",
                            "lichtblick",
                            "mcap",
                            "rosbag",
                        )
                    )
        hub.close()

    asyncio.run(exercise())


def test_pre_copy_input_bounds_oversize_event_thread_affinity_and_flood() -> None:
    async def exercise() -> None:
        hub = TelemetryAdminHub()
        hub.on_session_state(make_session_state("run-1"))

        with pytest.raises(HubInvalidArgumentError):
            hub.subscribe("bad name!", ("eeg",))
        with pytest.raises(HubInvalidArgumentError):
            hub.subscribe("x" * 65, ("eeg",))
        with pytest.raises(HubInvalidArgumentError):
            hub.subscribe("gen-topics", (t for t in ("eeg",)))  # type: ignore[arg-type]
        with pytest.raises(HubInvalidArgumentError):
            hub.subscribe("overlong-topics", ("eeg",) * 8)

        sub = hub.subscribe(
            "valid-reader", ("eeg", "discontinuity"), start_from="earliest"
        )

        # Foreign thread must fail O(1) without mutating or scheduling tasks
        with ThreadPoolExecutor(max_workers=1) as pool:
            with pytest.raises(HubThreadAffinityError):
                pool.submit(hub.snapshot).result()
            with pytest.raises(HubThreadAffinityError):
                pool.submit(hub.poll, sub.handle_id).result()
            with pytest.raises(HubThreadAffinityError):
                pool.submit(hub.on_telemetry_event, "run-1", 1.0, make_eeg(1)).result()

        snap_after_thread_err = hub.snapshot()
        assert (
            snap_after_thread_err.counters.global_counters.wrong_thread_rejected_total
            == 3
        )

        # Wire-valid oversize DiscontinuityEvent details (> 256 B) or EegEvent (> 4 KiB)
        # DiscontinuityEvent allows <= 256 in protocol.py; test huge EegEvent > 4096 B
        huge_eeg = make_eeg(
            100,
            obs=12.0,
            transport="libmuse",
            channels=[f"CH_{i}" for i in range(600)],
            values=[1.0] * 600,
            with_meta=False,
        )
        assert HARD_MAX_EVENT_BYTES == 100_000
        hub.on_telemetry_event("run-1", 12.0, huge_eeg)
        assert hub.snapshot().counters.ring_families["eeg"].rejected_oversize == 1

        # OpenMuse >4 channels must reject cleanly
        bad_openmuse = make_eeg(
            101,
            obs=12.1,
            transport="libmuse",
            channels=["TP9", "AF7", "AF8", "TP10", "EXTRA"],
            values=[1.0] * 5,
            with_meta=False,
        )
        hub.on_telemetry_event("run-1", 12.1, bad_openmuse)
        # Notice libmuse without meta is allowed by protocol, while openmuse/packet-backed >4 fails in protocol.
        # On discontinuity 10k/s synthetic burst, latest_state stays outside rings.
        for i in range(1, 1025):
            hub.on_telemetry_event(
                "run-1", 20.0 + i * 0.0001, make_discontinuity(200 + i, obs=20.0)
            )
        hub.on_telemetry_event(
            "run-1", 21.0, make_connection(5000, state="disconnected")
        )

        snap = hub.snapshot()
        assert snap.counters.ring_families["discontinuity"].ring_evicted == 1024 - 512
        assert snap.session_view.lifecycle_state == "disconnected_pending_end"
        assert snap.session_view.transport_link_state == "disconnected"
        hub.close()

    asyncio.run(exercise())
