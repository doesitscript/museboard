"""Deterministic bounded CONTROL JSON reassembler & strict allowlist.

Capability: Athena acquisition / DOE-89 CONTROL (`PRODUCER-CONTRACT.md`).
Operates in a single explicitly configured framing mode per session
(`muse_length_prefixed` or `raw_utf8_stream`) with fail-closed framing recovery,
strict UTF-8 incremental decoding, combined `{}`+`[]` nesting bounds, and strict
field allowlisting (`fw, hw, rc, bp, preset, ps`).
Related: openmuse_session.py, protocol.py, CAPTURE-AND-PRIVACY-CONTRACT.md §2.6.
"""

from __future__ import annotations

import codecs
import json
import os
from collections import deque
from dataclasses import dataclass
from datetime import datetime
from typing import Literal

from backend.acquisition.protocol import ControlAllowlistSnapshot

MAX_CONTROL_BUFFER_BYTES = 4096
MAX_CONTROL_CONTAINER_DEPTH = 16
MAX_CONTROL_MESSAGES_PER_MIN = 120
CONTROL_FRAGMENT_TIMEOUT_SEC = 5.0
MIN_PREFIXED_FRAME_BYTES = 2
RATE_LIMIT_WINDOW_SEC = 60.0
MAX_BATTERY_PERCENT = 100.0

ControlFramingMode = Literal["muse_length_prefixed", "raw_utf8_stream"]
ParseStatus = Literal[
    "ok",
    "framing_error",
    "partial_truncated",
    "invalid_json",
    "invalid_utf8",
    "oversized_dropped",
]

ALLOWED_CONTROL_KEYS = frozenset({"fw", "hw", "rc", "bp", "preset", "ps"})


def configured_control_framing_mode() -> ControlFramingMode:
    """Resolve explicit incoming CONTROL framing mode from environment."""
    raw = os.environ.get(
        "MUSEBOARD_CONTROL_FRAMING_MODE", "muse_length_prefixed"
    ).strip()
    if raw in {"muse_length_prefixed", "raw_utf8_stream"}:
        return raw  # type: ignore[return-value]
    return "muse_length_prefixed"


@dataclass(frozen=True)
class ReassembledControl:
    """Result emitted for each parsed object or bounded failure transition."""

    parse_status: ParseStatus
    allowlisted: ControlAllowlistSnapshot
    unknown_key_count: int
    byte_length: int
    observed_monotonic_sec: float
    received_host_utc: datetime
    command_context: str | None = None


class ControlReassembler:
    """Strict explicit-mode CONTROL reassembler with zero raw-byte logging."""

    def __init__(
        self,
        framing_mode: ControlFramingMode = "muse_length_prefixed",
    ) -> None:
        if framing_mode not in {"muse_length_prefixed", "raw_utf8_stream"}:
            raise ValueError(f"Unsupported CONTROL framing mode: {framing_mode}")
        self.framing_mode: ControlFramingMode = framing_mode
        self._utf8 = codecs.getincrementaldecoder("utf-8")(errors="strict")
        self._text_buf: list[str] = []
        self._byte_len = 0
        self._in_string = False
        self._escape_next = False
        self._brace_depth = 0
        self._bracket_depth = 0
        self._fragment_started_sec: float | None = None
        self._recent_timestamps: deque[float] = deque()
        self.framing_error_count = 0

    def reset(self) -> None:
        """Reset all partial buffering and decoder state on error or disconnect."""
        self._utf8.reset()
        self._text_buf.clear()
        self._byte_len = 0
        self._in_string = False
        self._escape_next = False
        self._brace_depth = 0
        self._bracket_depth = 0
        self._fragment_started_sec = None

    def tick(
        self,
        observed_monotonic_sec: float,
        host_utc: datetime,
        *,
        command_context: str | None = None,
    ) -> list[ReassembledControl]:
        """Expire a stalled incomplete fragment after `CONTROL_FRAGMENT_TIMEOUT_SEC`."""
        if (
            self._fragment_started_sec is not None
            and (observed_monotonic_sec - self._fragment_started_sec)
            > CONTROL_FRAGMENT_TIMEOUT_SEC
        ):
            dropped_len = self._byte_len
            self.reset()
            return [
                self._failure_result(
                    "partial_truncated",
                    dropped_len,
                    observed_monotonic_sec,
                    host_utc,
                    command_context=command_context,
                )
            ]
        return []

    def feed(
        self,
        payload: bytes,
        observed_monotonic_sec: float,
        host_utc: datetime,
        *,
        command_context: str | None = None,
    ) -> list[ReassembledControl]:
        """Consume one incoming `273e0001` notification under the fixed framing mode."""
        results = self.tick(
            observed_monotonic_sec, host_utc, command_context=command_context
        )
        chunk = self._extract_chunk(payload)
        if chunk is None:
            self.framing_error_count += 1
            self.reset()
            results.append(
                self._failure_result(
                    "framing_error",
                    len(payload),
                    observed_monotonic_sec,
                    host_utc,
                    command_context=command_context,
                )
            )
            return results
        if not chunk:
            return results
        try:
            text = self._utf8.decode(chunk, final=False)
        except UnicodeDecodeError:
            self.reset()
            results.append(
                self._failure_result(
                    "invalid_utf8",
                    len(chunk),
                    observed_monotonic_sec,
                    host_utc,
                    command_context=command_context,
                )
            )
            return results
        return results + self._consume_text(
            text,
            observed_monotonic_sec,
            host_utc,
            command_context=command_context,
        )

    def _extract_chunk(self, payload: bytes) -> bytes | None:
        if self.framing_mode == "raw_utf8_stream":
            return payload.rstrip(b"\x00")
        if len(payload) < MIN_PREFIXED_FRAME_BYTES:
            return None
        declared_len = payload[0]
        if not 1 <= declared_len <= len(payload) - 1:
            return None
        trailing = payload[1 + declared_len :]
        if any(byte != 0 for byte in trailing):
            return None
        return payload[1 : 1 + declared_len]

    def _consume_text(
        self,
        text: str,
        observed_sec: float,
        host_utc: datetime,
        *,
        command_context: str | None,
    ) -> list[ReassembledControl]:
        out: list[ReassembledControl] = []
        for ch in text:
            event = self._step_char(
                ch, observed_sec, host_utc, command_context=command_context
            )
            if event is not None:
                out.append(event)
        return out

    def _step_char(
        self,
        ch: str,
        observed_sec: float,
        host_utc: datetime,
        *,
        command_context: str | None,
    ) -> ReassembledControl | None:
        if self._brace_depth == 0 and self._bracket_depth == 0:
            if ch != "{":
                return None
            self._fragment_started_sec = observed_sec
            self._brace_depth = 1
            return self._append_char(ch, observed_sec, host_utc, command_context)
        event = self._append_char(ch, observed_sec, host_utc, command_context)
        if event is not None:
            return event
        if self._in_string:
            if self._escape_next:
                self._escape_next = False
            elif ch == "\\":
                self._escape_next = True
            elif ch == '"':
                self._in_string = False
            return None
        return self._step_structural_char(ch, observed_sec, host_utc, command_context)

    def _append_char(
        self,
        ch: str,
        observed_sec: float,
        host_utc: datetime,
        command_context: str | None,
    ) -> ReassembledControl | None:
        self._text_buf.append(ch)
        self._byte_len += len(ch.encode("utf-8"))
        if self._byte_len <= MAX_CONTROL_BUFFER_BYTES:
            return None
        dropped_len = self._byte_len
        self.reset()
        return self._failure_result(
            "oversized_dropped",
            dropped_len,
            observed_sec,
            host_utc,
            command_context=command_context,
        )

    def _step_structural_char(
        self,
        ch: str,
        observed_sec: float,
        host_utc: datetime,
        command_context: str | None,
    ) -> ReassembledControl | None:
        if ch == '"':
            self._in_string = True
            return None
        if ch == "{":
            self._brace_depth += 1
        elif ch == "}":
            self._brace_depth -= 1
        elif ch == "[":
            self._bracket_depth += 1
        elif ch == "]" and self._bracket_depth > 0:
            self._bracket_depth -= 1
        if (self._brace_depth + self._bracket_depth) > MAX_CONTROL_CONTAINER_DEPTH:
            dropped_len = self._byte_len
            self.reset()
            return self._failure_result(
                "oversized_dropped",
                dropped_len,
                observed_sec,
                host_utc,
                command_context=command_context,
            )
        if self._brace_depth == 0:
            return self._finalize_object(observed_sec, host_utc, command_context)
        return None

    def _finalize_object(
        self, observed_sec: float, host_utc: datetime, command_context: str | None
    ) -> ReassembledControl | None:
        raw_obj = "".join(self._text_buf)
        byte_len = self._byte_len
        self.reset()
        while (
            self._recent_timestamps
            and (observed_sec - self._recent_timestamps[0]) >= RATE_LIMIT_WINDOW_SEC
        ):
            self._recent_timestamps.popleft()
        if len(self._recent_timestamps) >= MAX_CONTROL_MESSAGES_PER_MIN:
            return self._failure_result(
                "oversized_dropped",
                byte_len,
                observed_sec,
                host_utc,
                command_context=command_context,
            )
        self._recent_timestamps.append(observed_sec)
        try:
            parsed = json.loads(raw_obj)
        except ValueError:
            return self._failure_result(
                "invalid_json",
                byte_len,
                observed_sec,
                host_utc,
                command_context=command_context,
            )
        if not isinstance(parsed, dict):
            return self._failure_result(
                "invalid_json",
                byte_len,
                observed_sec,
                host_utc,
                command_context=command_context,
            )
        return _allowlist_dict(
            parsed, byte_len, observed_sec, host_utc, command_context
        )

    @staticmethod
    def _failure_result(
        parse_status: ParseStatus,
        byte_length: int,
        observed_sec: float,
        host_utc: datetime,
        *,
        command_context: str | None = None,
    ) -> ReassembledControl:
        return ReassembledControl(
            parse_status=parse_status,
            allowlisted=ControlAllowlistSnapshot(
                captured_monotonic_sec=observed_sec,
                captured_host_utc=host_utc,
                source="unavailable",
            ),
            unknown_key_count=0,
            byte_length=byte_length,
            observed_monotonic_sec=observed_sec,
            received_host_utc=host_utc,
            command_context=command_context,
        )


def _str_or_none(value: object, max_len: int) -> str | None:
    if isinstance(value, str) and value:
        return value[:max_len]
    return None


def _int_or_none(value: object) -> int | None:
    if isinstance(value, int) and not isinstance(value, bool):
        return value
    return None


def _bp_or_none(value: object) -> float | None:
    if isinstance(value, (int, float)) and not isinstance(value, bool):
        fval = float(value)
        if 0.0 <= fval <= MAX_BATTERY_PERCENT:
            return fval
    return None


def _allowlist_dict(
    parsed: dict[object, object],
    byte_length: int,
    observed_sec: float,
    host_utc: datetime,
    command_context: str | None,
) -> ReassembledControl:
    unknown_count = sum(1 for key in parsed if key not in ALLOWED_CONTROL_KEYS)
    source: Literal["run_handshake", "during_capture"] = (
        "during_capture" if command_context == "during_capture" else "run_handshake"
    )
    snapshot = ControlAllowlistSnapshot(
        fw=_str_or_none(parsed.get("fw"), 64),
        hw=_str_or_none(parsed.get("hw"), 64),
        rc=_int_or_none(parsed.get("rc")),
        bp=_bp_or_none(parsed.get("bp")),
        preset=_str_or_none(parsed.get("preset"), 32),
        ps=_int_or_none(parsed.get("ps")),
        captured_monotonic_sec=observed_sec,
        captured_host_utc=host_utc,
        source=source,
    )
    return ReassembledControl(
        parse_status="ok",
        allowlisted=snapshot,
        unknown_key_count=unknown_count,
        byte_length=byte_length,
        observed_monotonic_sec=observed_sec,
        received_host_utc=host_utc,
        command_context=command_context,
    )
