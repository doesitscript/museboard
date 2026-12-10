"""Synthetic TODO N18 tests for deterministic explicit CONTROL framing & allowlist."""

from __future__ import annotations

from datetime import UTC, datetime

from backend.acquisition.openmuse_control import (
    CONTROL_FRAGMENT_TIMEOUT_SEC,
    ControlReassembler,
)


def _now() -> datetime:
    return datetime.now(UTC)


def _prefixed(chunk: bytes, *, nul_pad: int = 0) -> bytes:
    return bytes([len(chunk)]) + chunk + (b"\x00" * nul_pad)


def test_cycle003_active_string_continuation_under_explicit_modes():
    # Exact Cycle 003 proving vector: b'{"fw":"' + b'2' + b'x'*48 + b'"}'
    part1 = b'{"fw":"'
    part2 = b"2" + (b"x" * 48) + b'"}'
    assert len(part2) == 51
    assert part2[0] == ord("2") == 50

    # Under raw_utf8_stream, byte 0 ('2') is preserved verbatim
    raw_mode = ControlReassembler("raw_utf8_stream")
    assert raw_mode.feed(part1, 1.0, _now()) == []
    res_raw = raw_mode.feed(part2, 1.1, _now())
    assert len(res_raw) == 1
    assert res_raw[0].parse_status == "ok"
    assert res_raw[0].allowlisted.fw == "2" + ("x" * 48)

    # Under muse_length_prefixed, unprefixed b'{"fw":"' fails closed immediately
    pref_mode = ControlReassembler("muse_length_prefixed")
    res_fail = pref_mode.feed(part1, 1.0, _now())
    assert len(res_fail) == 1
    assert res_fail[0].parse_status == "framing_error"

    # Under muse_length_prefixed, genuine prefixed frames preserve all 49 chars
    pref_mode_ok = ControlReassembler("muse_length_prefixed")
    assert pref_mode_ok.feed(_prefixed(part1), 1.0, _now()) == []
    res_ok = pref_mode_ok.feed(_prefixed(part2, nul_pad=2), 1.1, _now())
    assert len(res_ok) == 1
    assert res_ok[0].parse_status == "ok"
    assert res_ok[0].allowlisted.fw == "2" + ("x" * 48)


def test_coalesced_escaped_braces_and_strict_allowlist():
    mode = ControlReassembler("muse_length_prefixed")
    payload = _prefixed(
        b'noise{"fw":"3.1.{29}","hn":"SECRET_NAME","sn":"SN123","mac":"AA:BB","id":"ID1"}'
        b'{"bp":87.5,"rc":0,"preset":"p1041","ps":1}'
    )
    results = mode.feed(payload, 2.0, _now())
    assert len(results) == 2
    assert results[0].parse_status == "ok"
    assert results[0].allowlisted.fw == "3.1.{29}"
    assert results[0].unknown_key_count == 4
    dumped = results[0].allowlisted.model_dump_json()
    for secret in ("SECRET_NAME", "SN123", "AA:BB", "ID1"):
        assert secret not in dumped
    assert results[1].allowlisted.bp == 87.5
    assert results[1].allowlisted.preset == "p1041"


def test_split_utf8_invalid_utf8_nesting_overflow_and_timeout_recovery():
    mode = ControlReassembler("raw_utf8_stream")
    # Split valid 2-byte UTF-8 char across chunks: e with acute accent
    msg = '{"fw":"caf\u00e9"}'.encode("utf-8")
    cut = msg.index(b"\xc3") + 1
    assert mode.feed(msg[:cut], 1.0, _now()) == []
    valid = mode.feed(msg[cut:], 1.1, _now())
    assert len(valid) == 1
    assert valid[0].parse_status == "ok"
    assert valid[0].allowlisted.fw == "caf\u00e9"

    # Invalid UTF-8 resets safely without logging private bytes
    bad_utf8 = mode.feed(b'{"hn":"secret"\xff}', 1.2, _now())
    assert len(bad_utf8) == 1
    assert bad_utf8[0].parse_status == "invalid_utf8"
    assert "secret" not in bad_utf8[0].allowlisted.model_dump_json()

    # Combined {} + [] depth > 16 triggers oversized_dropped
    deep = b'{"a":' + (b"[" * 16) + b"1" + (b"]" * 16) + b"}"
    deep_res = mode.feed(deep, 1.3, _now())
    assert len(deep_res) == 1
    assert deep_res[0].parse_status == "oversized_dropped"

    # > 4096 B overflow
    big_res = mode.feed(b'{"fw":"' + (b"a" * 4100) + b'"}', 1.4, _now())
    assert len(big_res) == 1
    assert big_res[0].parse_status == "oversized_dropped"

    # Nonzero trailing byte fails closed in muse_length_prefixed
    pmode = ControlReassembler("muse_length_prefixed")
    bad_trail = bytes([4]) + b'{"a"' + b"\x01"
    trail_res = pmode.feed(bad_trail, 1.5, _now())
    assert trail_res[0].parse_status == "framing_error"

    # Fragment timeout > 5.0 s
    assert mode.feed(b'{"fw":"3', 10.0, _now()) == []
    expired = mode.tick(10.0 + CONTROL_FRAGMENT_TIMEOUT_SEC + 0.1, _now())
    assert len(expired) == 1
    assert expired[0].parse_status == "partial_truncated"
