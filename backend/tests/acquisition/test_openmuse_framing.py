"""Synthetic TODO N18 tests for bounded Athena packet/subpacket framing and F02/F07."""

from __future__ import annotations

import struct

import pytest

from backend.acquisition.openmuse_framing import (
    ACC_SCALE,
    DEVICE_CLOCK_HZ,
    EEG_SCALE,
    GYRO_SCALE,
    MAX_CONSECUTIVE_MALFORMED_NOTIFICATIONS,
    OPTICS_SCALE,
    AthenaFramingDecoder,
    PacketIntegrityTracker,
)


def _pack_bits_lsb(values: list[int], width: int, n_bytes: int) -> bytes:
    out = bytearray(n_bytes)
    for idx, val in enumerate(values):
        for bit_pos in range(width):
            if (val >> bit_pos) & 1:
                abs_bit = idx * width + bit_pos
                out[abs_bit // 8] |= 1 << (abs_bit % 8)
    return bytes(out)


def _packet_header(  # noqa: PLR0913
    *,
    pkt_index: int = 1,
    pkt_time_raw: int = 256_000,
    pkt_unknown1: bytes = b"\x01\x02\x03",
    pkt_id_tag: int = 0x12,
    subpkt_counter: int = 0,
    subpkt_unknown: bytes = b"\xaa\xbb\xcc",
    payload_len: int = 28,
) -> bytearray:
    header = bytearray(14)
    header[0] = 14 + payload_len
    header[1] = pkt_index & 0xFF
    struct.pack_into("<I", header, 2, pkt_time_raw & 0xFFFF_FFFF)
    header[6:9] = pkt_unknown1[:3]
    header[9] = pkt_id_tag & 0xFF
    header[10] = subpkt_counter & 0xFF
    header[11:14] = subpkt_unknown[:3]
    return header


def _subpkt_header(
    tag: int, counter: int = 0, unknown: bytes = b"\x11\x22\x33"
) -> bytes:
    return bytes([tag & 0xFF, counter & 0xFF]) + unknown[:3]


def test_eeg8_primary_and_aux_plus_raw_header_preservation():
    # TODO N18 (synthetic): physical N13 timing/scaling requires live MS-03 trial.
    decoder = AthenaFramingDecoder()
    raw = list(range(1, 17))
    eeg_bytes = _pack_bits_lsb(raw, 14, 28)
    pkt = (
        _packet_header(
            pkt_index=7,
            pkt_time_raw=512_000,
            pkt_unknown1=b"\x0a\x0b\x0c",
            pkt_id_tag=0x12,
            subpkt_counter=42,
            subpkt_unknown=b"\xd1\xd2\xd3",
            payload_len=len(eeg_bytes),
        )
        + eeg_bytes
    )

    result = decoder.decode_notification(
        "273e0013", bytes(pkt), observed_monotonic_sec=10.0
    )
    assert result.protocol_fatal is None
    assert result.malformed_packets == 0
    eeg_items = [item for item in result.items if item.kind == "eeg"]
    aux_items = [item for item in result.items if item.kind == "aux_eeg"]
    assert len(eeg_items) == 2
    assert len(aux_items) == 2
    assert eeg_items[0].channels == ("TP9", "AF7", "AF8", "TP10")
    assert aux_items[0].channels == ("AUX_1", "AUX_2", "AUX_3", "AUX_4")
    assert eeg_items[0].values == pytest.approx(tuple(v * EEG_SCALE for v in raw[:4]))
    assert aux_items[0].values == pytest.approx(tuple(v * EEG_SCALE for v in raw[4:8]))
    meta = eeg_items[0].packet_meta
    assert meta.openmuse_subpkt_index is None
    assert meta.raw_pkt_unknown1_hex == "0a0b0c"
    assert meta.raw_subpkt_counter_byte == 42
    assert meta.raw_subpkt_unknown_hex == "d1d2d3"
    assert meta.candidate_sensor_counter == 42
    assert meta.counter_semantics_validated is False
    assert meta.nominal_subpkt_offset_sec < 0.0
    assert eeg_items[1].packet_meta.nominal_subpkt_offset_sec == 0.0


def test_optics_variants_and_imu_exact_units_and_channels():
    # TODO N18 (synthetic): physical N13/N14 validation remains open.
    decoder = AthenaFramingDecoder()
    # 0x34: 4 ch x 3 samples = 12 values in 30 B; secondary 0x47 (36 B) + 0x36 (40 B)
    optics4_vals = [100 * (i + 1) for i in range(12)]
    optics4_bytes = _pack_bits_lsb(optics4_vals, 20, 30)
    imu_ints = [16384, 0, -16384, 100, -100, 0] * 3
    imu_bytes = struct.pack("<18h", *imu_ints)
    optics16_vals = [32768 + i for i in range(16)]
    optics16_bytes = _pack_bits_lsb(optics16_vals, 20, 40)

    total_data = (
        optics4_bytes
        + _subpkt_header(0x47, counter=1)
        + imu_bytes
        + _subpkt_header(0x36, counter=1)
        + optics16_bytes
    )
    pkt = (
        _packet_header(
            pkt_index=1, pkt_id_tag=0x34, subpkt_counter=1, payload_len=len(total_data)
        )
        + total_data
    )
    res = decoder.decode_notification("273e0014", bytes(pkt), 2.0)
    assert res.malformed_packets == 0
    opt4 = [i for i in res.items if i.source_tag == "0x34"]
    opt16 = [i for i in res.items if i.source_tag == "0x36"]
    imus = [i for i in res.items if i.kind == "imu"]
    assert len(opt4) == 3
    assert opt4[0].values == pytest.approx(
        tuple(v * OPTICS_SCALE for v in optics4_vals[:4])
    )
    assert len(opt16) == 1
    assert len(opt16[0].channels) == 16
    assert len(imus) == 3
    assert imus[0].packet_meta.openmuse_subpkt_index == 1
    assert imus[0].values == pytest.approx(
        (
            16384 * ACC_SCALE,
            0.0,
            -16384 * ACC_SCALE,
            100 * GYRO_SCALE,
            -100 * GYRO_SCALE,
            0.0,
        )
    )


def test_stage3a_0x53_and_variable_0x88_in_both_primary_and_secondary_positions():
    # TODO N18 (synthetic): physical MS-03 fw 3.1.29 0x53/0x88 trailing bytes open.
    decoder = AthenaFramingDecoder(stage3b_enabled=False)
    drl_payload = bytes(range(24))
    bat_2b = struct.pack("<H", int(75.5 * 256))
    bat_188b = struct.pack("<H", int(60.0 * 256)) + bytes(186)
    bat_230b = struct.pack("<H", int(50.0 * 256)) + bytes(228)

    # Packet 1: primary 0x53 followed by secondary 2 B 0x88
    p1_data = drl_payload + _subpkt_header(0x88, counter=1) + bat_2b
    p1 = (
        _packet_header(pkt_index=1, pkt_id_tag=0x53, payload_len=len(p1_data)) + p1_data
    )
    # Packet 2: primary 188 B 0x88 (trailing bytes skipped, not parsed as subpackets)
    p2 = (
        _packet_header(pkt_index=2, pkt_id_tag=0x88, payload_len=len(bat_188b))
        + bat_188b
    )
    # Packet 3: primary 230 B 0x88 + secondary 0x53 in another packet
    p3 = (
        _packet_header(pkt_index=3, pkt_id_tag=0x88, payload_len=len(bat_230b))
        + bat_230b
    )
    eeg_bytes = _pack_bits_lsb([0] * 16, 14, 28)
    p4_data = eeg_bytes + _subpkt_header(0x53, counter=1) + drl_payload
    p4 = (
        _packet_header(pkt_index=4, pkt_id_tag=0x11, payload_len=len(p4_data)) + p4_data
    )

    res = decoder.decode_notification("273e0013", bytes(p1 + p2 + p3 + p4), 5.0)
    assert res.malformed_packets == 0
    assert res.malformed_subpackets == 0
    drls = [item for item in res.items if item.kind == "drl_ref"]
    bats = [item for item in res.items if item.kind == "battery"]
    assert len(drls) == 2
    assert all(d.drl_ref_status == "undecoded_pending_spec" for d in drls)
    assert all(d.channels == () and d.values == () for d in drls)
    assert bats[0].values == pytest.approx((75.5,))
    assert bats[0].trailing_bytes_undecoded is False
    assert bats[1].values == pytest.approx((60.0,))
    assert bats[1].trailing_bytes_undecoded is True
    assert bats[2].values == pytest.approx((50.0,))
    assert bats[2].payload_bytes_len == 230

    # Truncated 1-byte 0x88 must abort cleanly with malformed_subpacket without crash
    p_trunc = _packet_header(pkt_index=5, pkt_id_tag=0x88, payload_len=1) + b"\x01"
    res_trunc = decoder.decode_notification("273e0013", bytes(p_trunc), 5.5)
    assert res_trunc.malformed_subpackets == 1
    assert res_trunc.items == ()


@pytest.mark.parametrize("bad_len", [0, 1, 5, 13, 255])
def test_malformed_pkt_len_terminates_safely_and_recovers_on_next_notification(bad_len):
    decoder = AthenaFramingDecoder()
    eeg_bytes = _pack_bits_lsb([100] * 16, 14, 28)
    valid_pkt = _packet_header(pkt_index=1, pkt_id_tag=0x11, payload_len=28) + eeg_bytes
    bad_pkt = bytearray(20)
    bad_pkt[0] = bad_len

    # Valid packet BEFORE malformed tail in the same notification still decodes
    combined = bytes(valid_pkt + bad_pkt)
    res1 = decoder.decode_notification("273e0013", combined, 1.0)
    assert len(res1.items) == 4
    assert res1.malformed_packets == 1

    # Next valid notification decodes normally and resets consecutive malformed streak
    valid_next = (
        _packet_header(pkt_index=2, pkt_id_tag=0x11, payload_len=28) + eeg_bytes
    )
    res2 = decoder.decode_notification("273e0013", bytes(valid_next), 1.1)
    assert len(res2.items) == 4
    assert res2.malformed_packets == 0
    assert decoder.consecutive_malformed_notifications == 0


def test_consecutive_malformed_notifications_abort_after_threshold():
    decoder = AthenaFramingDecoder()
    bad = b"\x00" * 16
    for _ in range(MAX_CONSECUTIVE_MALFORMED_NOTIFICATIONS):
        res = decoder.decode_notification("273e0013", bad, 1.0)
        assert res.protocol_fatal is None
    fatal_res = decoder.decode_notification("273e0013", bad, 1.1)
    assert fatal_res.protocol_fatal is not None


def test_f02_precedence_reorder_gap_sparse_battery_and_32bit_clock_partition():
    # TODO N18 (synthetic): physical N13 timing validation remains open.
    tracker = PacketIntegrityTracker()

    # 1.5 s host gap with delta == 1 MUST override consecutive advance
    assert (
        tracker.evaluate_packet_counter(
            "c1", 7, 1.0, stream_name="eeg", clock_class="clock_initial"
        )
        == "none"
    )
    assert (
        tracker.evaluate_packet_counter(
            "c1", 8, 2.5, stream_name="eeg", clock_class="clock_normal_advance"
        )
        == "ambiguous_gap_or_reset"
    )
    assert tracker.continuity_epoch == 1

    # Reorder trace 7 -> 10 -> 9 -> 11 on separate characteristic c2
    assert (
        tracker.evaluate_packet_counter(
            "c2", 7, 1.0, stream_name="eeg", clock_class="clock_initial"
        )
        == "none"
    )
    assert (
        tracker.evaluate_packet_counter(
            "c2", 10, 1.01, stream_name="eeg", clock_class="clock_normal_advance"
        )
        == "inferred_packet_skip"
    )
    assert (
        tracker.evaluate_packet_counter(
            "c2", 9, 1.02, stream_name="eeg", clock_class="clock_normal_advance"
        )
        == "out_of_order_counter"
    )
    # High-water mark stayed at 10, so 11 is normal advance (no double skip)
    assert (
        tracker.evaluate_packet_counter(
            "c2", 11, 1.03, stream_name="eeg", clock_class="clock_normal_advance"
        )
        == "none"
    )
    assert (
        tracker.evaluate_packet_counter(
            "c2", 10, 1.04, stream_name="eeg", clock_class="clock_normal_advance"
        )
        == "duplicate_counter"
    )

    # Wrap 255 -> 0 is normal
    tracker.evaluate_packet_counter(
        "c_wrap", 255, 1.0, stream_name="eeg", clock_class="clock_initial"
    )
    assert (
        tracker.evaluate_packet_counter(
            "c_wrap", 0, 1.01, stream_name="eeg", clock_class="clock_normal_advance"
        )
        == "none"
    )
    assert tracker.wrap_count == 1

    # Sparse 0x88 battery 5.5 s apart stays normal under 15.0 s threshold
    tracker.evaluate_packet_counter(
        "bat", 1, 1.0, stream_name="battery", clock_class="clock_initial"
    )
    assert (
        tracker.evaluate_packet_counter(
            "bat", 2, 6.5, stream_name="battery", clock_class="clock_normal_advance"
        )
        == "none"
    )

    # All 6 branches of 32-bit pkt_time_raw partition
    assert tracker.evaluate_clock("clk", 0xFFFF_FF00) == "clock_initial"
    assert tracker.evaluate_clock("clk", 0x0000_0100) == "clock_32bit_wrap"
    assert tracker.evaluate_clock("clk", 0x0000_0100) == "clock_duplicate_group"
    assert (
        tracker.evaluate_clock("clk", 0x0000_0100 + 256_000) == "clock_normal_advance"
    )
    assert (
        tracker.evaluate_clock("clk", 0x0000_0100 + 251_000)
        == "hardware_clock_inversion"
    )
    epoch_before = tracker.continuity_epoch
    assert (
        tracker.evaluate_clock(
            "clk", 0x0000_0100 + 251_000 - int(2.5 * DEVICE_CLOCK_HZ)
        )
        == "clock_large_backward_anomaly"
    )
    assert tracker.continuity_epoch == epoch_before + 1
    assert tracker.evaluate_clock("clk", 10_000_000) == "clock_reset_jump"
    assert tracker.continuity_epoch == epoch_before + 2


def test_f18_discontinuity_preserved_across_no_sample_unknown_tag_packet():
    # TODO N18 (synthetic): preserves skipped packet counter across empty packet.
    decoder = AthenaFramingDecoder()
    eeg_vals = list(range(1, 17))
    eeg_bytes = _pack_bits_lsb(eeg_vals, 14, 28)

    # Packet 1: valid 4-ch EEG at pkt_index=1
    p1 = (
        _packet_header(pkt_index=1, pkt_id_tag=0x11, payload_len=len(eeg_bytes))
        + eeg_bytes
    )
    r1 = decoder.decode_notification("273e0013", bytes(p1), 1.0)
    assert r1.discontinuities == ()

    # Packet 2: unknown tag 0x99 at pkt_index=3 -> emits 0 samples, skips index 2
    p2 = _packet_header(pkt_index=3, pkt_id_tag=0x99, payload_len=2) + b"\x00\x00"
    r2 = decoder.decode_notification("273e0013", bytes(p2), 1.01)
    assert len(r2.items) == 0
    assert any(d.kind == "inferred_packet_skip" for d in r2.discontinuities)

    # Packet 3: valid EEG at pkt_index=4 -> must still surface prior discontinuity
    p3 = (
        _packet_header(pkt_index=4, pkt_id_tag=0x11, payload_len=len(eeg_bytes))
        + eeg_bytes
    )
    r3 = decoder.decode_notification("273e0013", bytes(p3), 1.02)
    eeg3 = [i for i in r3.items if i.kind == "eeg"]
    assert len(eeg3) == 4
    assert eeg3[0].packet_meta.physical_discontinuity_before == "inferred_packet_skip"


def test_f18_intervening_battery_does_not_consume_pending_eeg_break():
    # TODO N18 (synthetic): Cycle 006 F18 508 EEG -> unknown skip -> battery -> 4 EEG.
    from backend.analysis.bands_v2 import (  # noqa: PLC0415
        SAMPLE_RATE_HZ,
        StreamingBandsEngine,
        WindowEegInput,
    )

    decoder = AthenaFramingDecoder()
    eeg_vals = [10 + i for i in range(16)]
    eeg_bytes = _pack_bits_lsb(eeg_vals, 14, 28)
    bat_bytes = struct.pack("<H", int(80.0 * 256))

    engine = StreamingBandsEngine()
    sample_idx = 0
    for idx in range(127):
        res = decoder.decode_notification(
            "273e0013",
            bytes(
                _packet_header(
                    pkt_index=idx, pkt_id_tag=0x11, payload_len=len(eeg_bytes)
                )
                + eeg_bytes
            ),
            1.0 + idx * 0.015625,
        )
        for item in res.items:
            if item.kind == "eeg":
                win = engine.push_sample(
                    WindowEegInput(
                        elapsed_sec=sample_idx / SAMPLE_RATE_HZ,
                        sequence=sample_idx,
                        observed_monotonic_sec=1.0 + sample_idx / SAMPLE_RATE_HZ,
                        channels=item.channels,
                        values=item.values,
                        continuity_epoch=item.packet_meta.continuity_epoch,
                        discontinuity=item.packet_meta.physical_discontinuity_before,
                    )
                )
                assert win is None
                sample_idx += 1
    assert sample_idx == 508

    # Unknown-tag packet 128 at pkt_index=128 skips 127 (0 emitted items)
    r_unk = decoder.decode_notification(
        "273e0013",
        bytes(
            _packet_header(pkt_index=128, pkt_id_tag=0x99, payload_len=2) + b"\x00\x00"
        ),
        3.0,
    )
    assert r_unk.items == ()
    assert len(r_unk.discontinuities) == 1
    occ_id = getattr(r_unk.discontinuities[0], "occurrence_id", None)
    assert isinstance(occ_id, str)
    assert occ_id

    # Intervening battery packet 129 gets the break, MUST NOT consume pending EEG break
    r_bat = decoder.decode_notification(
        "273e0013",
        bytes(
            _packet_header(pkt_index=129, pkt_id_tag=0x88, payload_len=len(bat_bytes))
            + bat_bytes
        ),
        3.01,
    )
    assert len(r_bat.items) == 1
    assert r_bat.items[0].kind == "battery"
    assert (
        r_bat.items[0].packet_meta.physical_discontinuity_before
        == "inferred_packet_skip"
    )
    assert r_bat.items[0].packet_meta.discontinuity_occurrence_id == occ_id

    # Next EEG packet 130 (4 samples -> total 512) MUST still see inferred_packet_skip
    r_eeg_after = decoder.decode_notification(
        "273e0013",
        bytes(
            _packet_header(pkt_index=130, pkt_id_tag=0x11, payload_len=len(eeg_bytes))
            + eeg_bytes
        ),
        3.02,
    )
    assert len(r_eeg_after.items) == 4
    assert (
        r_eeg_after.items[0].packet_meta.physical_discontinuity_before
        == "inferred_packet_skip"
    )
    assert r_eeg_after.items[0].packet_meta.discontinuity_occurrence_id == occ_id

    emitted_windows = []
    for item in r_eeg_after.items:
        win = engine.push_sample(
            WindowEegInput(
                elapsed_sec=sample_idx / SAMPLE_RATE_HZ,
                sequence=sample_idx,
                observed_monotonic_sec=1.0 + sample_idx / SAMPLE_RATE_HZ,
                channels=item.channels,
                values=item.values,
                continuity_epoch=item.packet_meta.continuity_epoch,
                discontinuity=item.packet_meta.physical_discontinuity_before,
            )
        )
        if win is not None:
            emitted_windows.append(win)
        sample_idx += 1
    assert len(emitted_windows) == 1
    assert emitted_windows[0].spectral_status == "gapped"
    assert emitted_windows[0].discontinuity_summary == {"inferred_packet_skip": 1}

    # >= 21 windows (450 packets = 1800 samples) exceed 20-window warmup & reach 'valid'
    recovered = []
    for k in range(450):
        pkt_idx = (131 + k) % 256
        res = decoder.decode_notification(
            "273e0013",
            bytes(
                _packet_header(
                    pkt_index=pkt_idx, pkt_id_tag=0x11, payload_len=len(eeg_bytes)
                )
                + eeg_bytes
            ),
            4.0 + k * 0.015625,
        )
        for item in res.items:
            win = engine.push_sample(
                WindowEegInput(
                    elapsed_sec=sample_idx / SAMPLE_RATE_HZ,
                    sequence=sample_idx,
                    observed_monotonic_sec=1.0 + sample_idx / SAMPLE_RATE_HZ,
                    channels=item.channels,
                    values=item.values,
                    continuity_epoch=item.packet_meta.continuity_epoch,
                    discontinuity=item.packet_meta.physical_discontinuity_before,
                )
            )
            if win is not None:
                recovered.append(win)
            sample_idx += 1
    assert any(w.spectral_status in {"warming_up", "valid"} for w in recovered)
    assert recovered[-1].spectral_status == "valid"


def test_f18_wrap_skip_and_mixed_imu_preserves_eeg_break():
    # TODO N18 (synthetic): wrap skip (255 -> 1) and IMU before EEG break preservation.
    decoder = AthenaFramingDecoder()
    eeg_vals = [10 + i for i in range(16)]
    eeg_bytes = _pack_bits_lsb(eeg_vals, 14, 28)
    decoder.decode_notification(
        "273e0013",
        bytes(
            _packet_header(pkt_index=255, pkt_id_tag=0x11, payload_len=len(eeg_bytes))
            + eeg_bytes
        ),
        10.0,
    )
    r_wrap = decoder.decode_notification(
        "273e0013",
        bytes(
            _packet_header(pkt_index=1, pkt_id_tag=0x99, payload_len=2) + b"\x00\x00"
        ),
        10.01,
    )
    assert len(r_wrap.discontinuities) == 1
    assert r_wrap.discontinuities[0].kind == "inferred_packet_skip"
    imu_bytes = struct.pack("<6h", 0, 0, 16384, 0, 0, 0) * 3
    r_imu = decoder.decode_notification(
        "273e0013",
        bytes(
            _packet_header(pkt_index=2, pkt_id_tag=0x47, payload_len=len(imu_bytes))
            + imu_bytes
        ),
        10.02,
    )
    assert any(
        i.kind == "imu"
        and i.packet_meta.physical_discontinuity_before == "inferred_packet_skip"
        for i in r_imu.items
    )
    r_eeg2 = decoder.decode_notification(
        "273e0013",
        bytes(
            _packet_header(pkt_index=3, pkt_id_tag=0x11, payload_len=len(eeg_bytes))
            + eeg_bytes
        ),
        10.03,
    )
    assert r_eeg2.items[0].kind == "eeg"
    assert (
        r_eeg2.items[0].packet_meta.physical_discontinuity_before
        == "inferred_packet_skip"
    )
    assert (
        r_eeg2.items[0].packet_meta.discontinuity_occurrence_id
        == r_wrap.discontinuities[0].occurrence_id
    )


def test_f18_coalesced_notification_preserves_before_invalidates_after_and_recovers():
    # TODO N18 (synthetic): Cycle 007 F18 exact coalesced 76 B notification & tails.
    from backend.analysis.bands_v2 import (  # noqa: PLC0415
        SAMPLE_RATE_HZ,
        StreamingBandsEngine,
        WindowEegInput,
    )

    decoder = AthenaFramingDecoder()
    eeg_vals = [10 + i for i in range(16)]
    eeg_bytes = _pack_bits_lsb(eeg_vals, 14, 28)
    bat_bytes = struct.pack("<H", int(80.0 * 256))
    engine = StreamingBandsEngine()
    sample_idx = 0
    for idx in range(127):
        res = decoder.decode_notification(
            "273e0013",
            bytes(
                _packet_header(
                    pkt_index=idx, pkt_id_tag=0x11, payload_len=len(eeg_bytes)
                )
                + eeg_bytes
            ),
            1.0 + idx * 0.015625,
        )
        for item in res.items:
            if item.kind == "eeg":
                win = engine.push_sample(
                    WindowEegInput(
                        elapsed_sec=sample_idx / SAMPLE_RATE_HZ,
                        sequence=sample_idx,
                        observed_monotonic_sec=1.0 + sample_idx / SAMPLE_RATE_HZ,
                        channels=item.channels,
                        values=item.values,
                        continuity_epoch=item.packet_meta.continuity_epoch,
                        discontinuity=item.packet_meta.physical_discontinuity_before,
                    )
                )
                assert win is None
                sample_idx += 1
    assert sample_idx == 508

    # Concatenate pkt 128 (unknown 0x99), pkt 129 (0x88 2B), pkt 130 (0x11 4-ch = 76B)
    p128 = _packet_header(pkt_index=128, pkt_id_tag=0x99, payload_len=4) + b"\x00" * 4
    p129 = _packet_header(pkt_index=129, pkt_id_tag=0x88, payload_len=2) + bat_bytes
    p130 = (
        _packet_header(pkt_index=130, pkt_id_tag=0x11, payload_len=len(eeg_bytes))
        + eeg_bytes
    )
    coalesced = bytes(p128 + p129 + p130)
    assert len(coalesced) == 76
    r_coal = decoder.decode_notification("273e0013", coalesced, 3.0)
    assert len(r_coal.discontinuities) == 1
    occ_id = r_coal.discontinuities[0].occurrence_id
    assert occ_id is not None
    assert r_coal.items[0].kind == "battery"
    assert (
        r_coal.items[0].packet_meta.physical_discontinuity_before
        == "inferred_packet_skip"
    )
    assert r_coal.items[0].packet_meta.discontinuity_occurrence_id == occ_id
    eeg_after = [i for i in r_coal.items if i.kind == "eeg"]
    assert len(eeg_after) == 4
    assert (
        eeg_after[0].packet_meta.physical_discontinuity_before == "inferred_packet_skip"
    )
    assert eeg_after[0].packet_meta.discontinuity_occurrence_id == occ_id

    emitted = []
    for item in eeg_after:
        win = engine.push_sample(
            WindowEegInput(
                elapsed_sec=sample_idx / SAMPLE_RATE_HZ,
                sequence=sample_idx,
                observed_monotonic_sec=1.0 + sample_idx / SAMPLE_RATE_HZ,
                channels=item.channels,
                values=item.values,
                continuity_epoch=item.packet_meta.continuity_epoch,
                discontinuity=item.packet_meta.physical_discontinuity_before,
            )
        )
        if win is not None:
            emitted.append(win)
        sample_idx += 1
    assert len(emitted) == 1
    assert emitted[0].spectral_status == "gapped"
    assert emitted[0].discontinuity_summary == {"inferred_packet_skip": 1}


def test_f18_coalesced_before_skip_and_truncated_secondary_preserve_prior_rows():
    # TODO N18 (synthetic): Cycle 007 F18 split valid-before vs invalid-after rows.
    decoder = AthenaFramingDecoder()
    eeg_bytes = _pack_bits_lsb([10 + i for i in range(16)], 14, 28)
    bat_bytes = struct.pack("<H", int(80.0 * 256))

    # Valid EEG BEFORE break + skip + battery + EEG AFTER break in ONE notification
    before_pkt = (
        _packet_header(pkt_index=1, pkt_id_tag=0x11, payload_len=len(eeg_bytes))
        + eeg_bytes
    )
    skip_pkt = _packet_header(pkt_index=3, pkt_id_tag=0x99, payload_len=2) + b"\x00\x00"
    bat2 = _packet_header(pkt_index=4, pkt_id_tag=0x88, payload_len=2) + bat_bytes
    after_pkt = (
        _packet_header(pkt_index=5, pkt_id_tag=0x11, payload_len=len(eeg_bytes))
        + eeg_bytes
    )
    r_split = decoder.decode_notification(
        "273e0013", bytes(before_pkt + skip_pkt + bat2 + after_pkt), 5.0
    )
    assert len(r_split.discontinuities) == 1
    assert all(
        item.packet_meta.physical_discontinuity_before == "none"
        for item in r_split.items[:4]
    )
    assert r_split.items[4].kind == "battery"
    assert (
        r_split.items[4].packet_meta.physical_discontinuity_before
        == "inferred_packet_skip"
    )
    assert r_split.items[5].kind == "eeg"
    assert (
        r_split.items[5].packet_meta.physical_discontinuity_before
        == "inferred_packet_skip"
    )

    # Valid primary EEG + truncated secondary subpacket + EEG in ONE notification
    d3 = AthenaFramingDecoder()
    p_sec_trunc = (
        _packet_header(
            pkt_index=1,
            pkt_id_tag=0x11,
            payload_len=len(eeg_bytes) + 6,
        )
        + eeg_bytes
        + _subpkt_header(0x47, counter=1)
        + b"\x00"  # 36-byte IMU truncated to 1 byte
    )
    p_after_sec = (
        _packet_header(pkt_index=2, pkt_id_tag=0x11, payload_len=len(eeg_bytes))
        + eeg_bytes
    )
    r_sec = d3.decode_notification("273e0013", bytes(p_sec_trunc + p_after_sec), 6.0)
    assert len(r_sec.discontinuities) >= 1
    assert any(d.kind == "ambiguous_gap_or_reset" for d in r_sec.discontinuities)
    assert r_sec.items[0].packet_meta.physical_discontinuity_before == "none"
    assert (
        r_sec.items[4].packet_meta.physical_discontinuity_before
        == "ambiguous_gap_or_reset"
    )
