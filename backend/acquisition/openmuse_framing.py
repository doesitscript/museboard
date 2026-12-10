"""Bounded first-party Athena packet/subpacket framing and integrity tracking.

Capability: Athena acquisition / DOE-89 phases 1 & 3 (`PRODUCER-CONTRACT.md`).
Reconciles pinned OpenMuse `decode.py` (`a9be252188321e269537eabf609bc207be293f8c`)
and `eugenehp/muse-rs` (`0293bc791c2c53a1c5a2c4e1047bbcc4f5836d2a`, Apache-2.0)
header metadata without mutating `.venv` site-packages or claiming physical N13/N14.
Related: openmuse_packets.py, openmuse_session.py, protocol.py.
"""

from __future__ import annotations

import math
import struct
from collections import deque
from dataclasses import dataclass, field
from typing import Literal

from backend.acquisition.protocol import (
    AUX_EEG_CHANNELS,
    IMU_CHANNELS,
    OPTICS_CHANNEL_MAP,
    PRIMARY_EEG_CHANNELS,
    DiscontinuityKind,
    PacketTimingMeta,
)

MAX_BLE_NOTIFICATION_BYTES = 1024
MAX_PACKETS_PER_NOTIFICATION = 32
MAX_SUBPACKETS_PER_PACKET = 32
MAX_CONSECUTIVE_MALFORMED_NOTIFICATIONS = 100

PACKET_HEADER_SIZE = 14
SUBPACKET_HEADER_SIZE = 5
DEVICE_CLOCK_HZ = 256_000
WRAP_PREV_TICK_MIN = 0xF000_0000
WRAP_CURR_TICK_MAX = 0x1000_0000
CLOCK_RESET_TICKS = 5 * DEVICE_CLOCK_HZ

SKIP_DELTA_MIN = 2
SKIP_DELTA_MAX = 64
OOO_DELTA_MIN = 192
OOO_DELTA_MAX = 255

TAG_EEG4 = 0x11
TAG_EEG8 = 0x12
TAG_IMU = 0x47
TAG_DRL_REF = 0x53
TAG_BAT_VAR = 0x88
TAG_BAT_20 = 0x98
BAT_MIN_LEN = 2
EEG4_CHANNELS = 4
EEG8_CHANNELS = 8

ACC_SCALE = 0.0000610352
GYRO_SCALE = -0.0074768
OPTICS_SCALE = 1.0 / 32768.0
# TODO (DOE-92): Concession — EEG_SCALE uses OpenMuse's nominal factor, not bench
# microvolt phantom calibration; fw 3.1.29 CONTROL framing, 0x88 trailing bytes, and
# Stage 3B 0x53 decoding (stage3b_enabled=False) await live capture in Linear DOE-92.
EEG_SCALE = 1450.0 / 16383.0

HOST_GAP_THRESHOLD_SEC: dict[str, float | None] = {
    "eeg": 1.0,
    "aux_eeg": 1.0,
    "optics": 1.0,
    "imu": 1.0,
    "drl_ref": 1.0,
    "battery": 15.0,
    "control": None,
}

FIXED_SUBPACKET_LENGTHS: dict[int, int] = {
    0x11: 28,
    0x12: 28,
    0x34: 30,
    0x35: 40,
    0x36: 40,
    0x47: 36,
    0x53: 24,
    0x98: 20,
}

AFFECTED_DATA_STREAMS: tuple[str, ...] = (
    "eeg",
    "aux_eeg",
    "optics",
    "imu",
    "battery",
    "drl_ref",
)

ClockClass = Literal[
    "clock_initial",
    "clock_32bit_wrap",
    "clock_duplicate_group",
    "clock_normal_advance",
    "hardware_clock_inversion",
    "clock_large_backward_anomaly",
    "clock_reset_jump",
]


@dataclass(frozen=True)
class DiscontinuityRecord:
    """Audit event emitted once per detected gap/order/clock discontinuity."""

    kind: DiscontinuityKind
    characteristic_uuid: str
    stream_name: str
    pkt_index: int
    subpkt_tag: int | None
    subpkt_index: int | None
    continuity_epoch: int
    details: str
    occurrence_id: str | None = None
    ble_notification_seq: int | None = None
    packet_in_notification: int | None = None


@dataclass(frozen=True)
class DecodedSubpacketItem:
    """Single decoded measurement (or Stage 3A 0x53 placeholder) with timing meta."""

    kind: Literal["eeg", "aux_eeg", "optics", "imu", "battery", "drl_ref"]
    channels: tuple[str, ...]
    values: tuple[float, ...]
    nominal_rate_hz: float
    packet_meta: PacketTimingMeta
    source_tag: str
    payload_bytes_len: int = 0
    trailing_bytes_undecoded: bool = False
    drl_ref_status: Literal["undecoded_pending_spec", "decoded_unvalidated"] = (
        "undecoded_pending_spec"
    )
    drl_ref_units: Literal["none", "raw_u16_adc"] = "none"


@dataclass(frozen=True)
class NotificationDecodeResult:
    """Structured output for one BLE notification after bounded framing."""

    items: tuple[DecodedSubpacketItem, ...]
    discontinuities: tuple[DiscontinuityRecord, ...]
    malformed_packets: int
    malformed_subpackets: int
    protocol_fatal: str | None = None


@dataclass
class _CounterScope:
    continuity_epoch: int = 0
    hw_counter: int | None = None
    last_observed_sec: float | None = None
    seen_recent: deque[tuple[int, int]] = field(
        default_factory=lambda: deque(maxlen=16)
    )
    active_non_zero: bool = False


class PacketIntegrityTracker:
    """Tracks packet counters, candidate subpacket counters, & 32-bit clocks."""

    def __init__(self) -> None:
        self._pkt_scopes: dict[str, _CounterScope] = {}
        self._subpkt_scopes: dict[tuple[str, int, int], _CounterScope] = {}
        self._last_tick: dict[str, int] = {}
        self.continuity_epoch = 0
        self.wrap_count = 0
        self.clock_wrap_epoch = 0
        self.duplicate_count = 0
        self.out_of_order_count = 0
        self.skipped_counter_steps = 0
        self.clock_inversion_count = 0
        self.host_gap_count = 0

    def evaluate_clock(self, char_uuid: str, curr_tick: int) -> ClockClass:
        """Classify 32-bit device ticks via the exhaustive 6-branch partition."""
        prev_tick = self._last_tick.get(char_uuid)
        self._last_tick[char_uuid] = curr_tick
        if prev_tick is None:
            return "clock_initial"
        dt_raw = curr_tick - prev_tick
        result: ClockClass = "clock_reset_jump"
        if prev_tick > WRAP_PREV_TICK_MIN and curr_tick < WRAP_CURR_TICK_MAX:
            self.clock_wrap_epoch += 1
            result = "clock_32bit_wrap"
        elif dt_raw == 0:
            result = "clock_duplicate_group"
        elif 0 < dt_raw <= CLOCK_RESET_TICKS:
            result = "clock_normal_advance"
        elif -DEVICE_CLOCK_HZ <= dt_raw < 0:
            self.clock_inversion_count += 1
            result = "hardware_clock_inversion"
        elif -CLOCK_RESET_TICKS <= dt_raw < -DEVICE_CLOCK_HZ:
            self.continuity_epoch += 1
            result = "clock_large_backward_anomaly"
        else:
            self.continuity_epoch += 1
        return result

    def evaluate_packet_counter(
        self,
        char_uuid: str,
        curr: int,
        observed_sec: float,
        *,
        stream_name: str,
        clock_class: ClockClass,
    ) -> DiscontinuityKind:
        """Evaluate packet counter once per packet cleanly."""
        scope = self._pkt_scopes.setdefault(char_uuid, _CounterScope())
        threshold = HOST_GAP_THRESHOLD_SEC.get(stream_name, 1.0)
        kind = self._step_counter_scope(
            scope, curr, observed_sec, threshold, is_subpacket=False
        )
        if kind == "none":
            if clock_class == "clock_large_backward_anomaly":
                return "clock_large_backward_anomaly"
            if clock_class == "clock_reset_jump":
                return "clock_reset_jump"
        return kind

    def evaluate_subpacket_counter(
        self,
        key: tuple[str, int, int],
        curr: int,
        observed_sec: float,
        *,
        stream_name: str,
        has_openmuse_index: bool,
    ) -> DiscontinuityKind:
        """Evaluate subpacket counter when verified or actively non-zero."""
        scope = self._subpkt_scopes.setdefault(key, _CounterScope())
        if curr != 0:
            scope.active_non_zero = True
        if not has_openmuse_index and not scope.active_non_zero:
            scope.last_observed_sec = observed_sec
            return "none"
        threshold = HOST_GAP_THRESHOLD_SEC.get(stream_name, 1.0)
        return self._step_counter_scope(
            scope, curr, observed_sec, threshold, is_subpacket=True
        )

    def _step_counter_scope(
        self,
        scope: _CounterScope,
        curr: int,
        observed_sec: float,
        threshold: float | None,
        *,
        is_subpacket: bool,
    ) -> DiscontinuityKind:
        last_obs = scope.last_observed_sec
        scope.last_observed_sec = observed_sec
        if (
            threshold is not None
            and last_obs is not None
            and (observed_sec - last_obs) > threshold
        ):
            self.host_gap_count += 1
            return self._trigger_epoch_reset(scope, curr)
        if scope.hw_counter is None:
            scope.hw_counter = curr
            scope.seen_recent.append((self.continuity_epoch, curr))
            return "none"
        if (self.continuity_epoch, curr) in scope.seen_recent:
            self.duplicate_count += 1
            return "duplicate_counter"
        return self._classify_delta(scope, curr, is_subpacket=is_subpacket)

    def _trigger_epoch_reset(
        self, scope: _CounterScope, curr: int
    ) -> DiscontinuityKind:
        self.continuity_epoch += 1
        scope.continuity_epoch = self.continuity_epoch
        scope.hw_counter = curr
        scope.seen_recent.clear()
        scope.seen_recent.append((self.continuity_epoch, curr))
        return "ambiguous_gap_or_reset"

    def _classify_delta(
        self, scope: _CounterScope, curr: int, *, is_subpacket: bool
    ) -> DiscontinuityKind:
        hw = scope.hw_counter
        if hw is None:
            return "none"
        delta = (curr - hw) % 256
        if delta == 1:
            if curr < hw:
                self.wrap_count += 1
            scope.hw_counter = curr
            scope.seen_recent.append((self.continuity_epoch, curr))
            return "none"
        if SKIP_DELTA_MIN <= delta <= SKIP_DELTA_MAX:
            self.skipped_counter_steps += delta - 1
            scope.hw_counter = curr
            scope.seen_recent.append((self.continuity_epoch, curr))
            return "inferred_subpacket_skip" if is_subpacket else "inferred_packet_skip"
        if OOO_DELTA_MIN <= delta <= OOO_DELTA_MAX:
            self.out_of_order_count += 1
            scope.seen_recent.append((self.continuity_epoch, curr))
            return "out_of_order_counter"
        return self._trigger_epoch_reset(scope, curr)


@dataclass(frozen=True)
class _PacketContext:
    char_uuid: str
    pkt: bytes
    ble_seq: int
    packet_in_notification: int
    pkt_index: int
    pkt_time_raw: int
    raw_pkt_unknown1_hex: str
    pkt_id_tag: int
    pkt_disc: DiscontinuityKind
    pkt_disc_occurrence_id: str | None
    observed_sec: float


@dataclass(frozen=True)
class _SubpacketContext:
    tag: int
    data_bytes: bytes
    subpkt_pos: int
    openmuse_idx: int | None
    raw_ctr: int
    raw_unk_hex: str
    disc: DiscontinuityKind
    disc_occurrence_id: str | None
    remaining_after_start: int


class AthenaFramingDecoder:
    """First-party bounded Athena BLE decoder preserving header metadata."""

    def __init__(self, *, stage3b_enabled: bool = False) -> None:
        self.stage3b_enabled = stage3b_enabled
        self.tracker = PacketIntegrityTracker()
        self.ble_notification_seq = 0
        self.consecutive_malformed_notifications = 0
        self.malformed_packet_count = 0
        self.malformed_subpacket_count = 0
        self.drl_ref_seen_count = 0
        self._pending_stream_disc: dict[
            tuple[str, str], tuple[DiscontinuityKind, str]
        ] = {}

    def decode_notification(
        self, char_uuid: str, payload: bytes, observed_monotonic_sec: float
    ) -> NotificationDecodeResult:
        """Walk packets and subpackets inside strict byte/count limits."""
        seq = self.ble_notification_seq
        self.ble_notification_seq += 1
        if len(payload) > MAX_BLE_NOTIFICATION_BYTES:
            return self._record_malformed_notification(
                [],
                [],
                malformed_packets=1,
                malformed_subpackets=0,
                char_uuid=char_uuid,
                ble_seq=seq,
            )
        items: list[DecodedSubpacketItem] = []
        discontinuities: list[DiscontinuityRecord] = []
        malformed_pkts = 0
        malformed_subpkts = 0
        offset = 0
        packet_idx = 0
        while offset < len(payload):
            if packet_idx >= MAX_PACKETS_PER_NOTIFICATION:
                malformed_pkts += 1
                break
            pkt_len = _validate_packet_bounds(payload, offset)
            if pkt_len is None:
                malformed_pkts += 1
                break
            pkt = payload[offset : offset + pkt_len]
            pkt_items, pkt_discs, sub_err, fatal = self._decode_packet(
                char_uuid, pkt, seq, packet_idx, observed_monotonic_sec
            )
            if fatal is not None:
                return NotificationDecodeResult(
                    (), (), malformed_pkts + 1, sub_err, fatal
                )
            items.extend(pkt_items)
            discontinuities.extend(pkt_discs)
            malformed_subpkts += sub_err
            offset += pkt_len
            packet_idx += 1
        if malformed_pkts == 0 and items:
            self.consecutive_malformed_notifications = 0
            return NotificationDecodeResult(
                tuple(items), tuple(discontinuities), 0, malformed_subpkts
            )
        return self._record_malformed_notification(
            items,
            discontinuities,
            malformed_pkts,
            malformed_subpkts,
            char_uuid=char_uuid,
            ble_seq=seq,
            packet_in_notification=packet_idx,
        )

    def _mark_pending_break(
        self,
        char_uuid: str,
        kind: DiscontinuityKind,
        occ_id: str,
        streams: tuple[str, ...] = AFFECTED_DATA_STREAMS,
    ) -> None:
        for stream_kind in streams:
            self._pending_stream_disc[(char_uuid, stream_kind)] = (kind, occ_id)

    def _record_malformed_notification(  # noqa: PLR0913
        self,
        items: list[DecodedSubpacketItem],
        discontinuities: list[DiscontinuityRecord],
        malformed_packets: int,
        malformed_subpackets: int,
        *,
        char_uuid: str = "",
        ble_seq: int = 0,
        packet_in_notification: int = 0,
    ) -> NotificationDecodeResult:
        if char_uuid and malformed_packets > 0:
            self.tracker.continuity_epoch += 1
            occ_id = (
                f"{char_uuid}:{ble_seq}:{packet_in_notification}:"
                "malformed:ambiguous_gap_or_reset"
            )
            discontinuities.append(
                DiscontinuityRecord(
                    kind="ambiguous_gap_or_reset",
                    characteristic_uuid=char_uuid,
                    stream_name="unknown",
                    pkt_index=0,
                    subpkt_tag=None,
                    subpkt_index=None,
                    continuity_epoch=self.tracker.continuity_epoch,
                    details="malformed notification or trailing packet bytes",
                    occurrence_id=occ_id,
                    ble_notification_seq=ble_seq,
                    packet_in_notification=packet_in_notification,
                )
            )
            self._mark_pending_break(char_uuid, "ambiguous_gap_or_reset", occ_id)
        self.malformed_packet_count += malformed_packets
        self.malformed_subpacket_count += malformed_subpackets
        fatal: str | None = None
        if malformed_packets > 0 or not items:
            self.consecutive_malformed_notifications += 1
            if (
                self.consecutive_malformed_notifications
                > MAX_CONSECUTIVE_MALFORMED_NOTIFICATIONS
            ):
                fatal = "Too many consecutive malformed Athena notifications."
        return NotificationDecodeResult(
            tuple(items),
            tuple(discontinuities),
            malformed_packets,
            malformed_subpackets,
            fatal,
        )

    def _decode_packet(
        self,
        char_uuid: str,
        pkt: bytes,
        ble_seq: int,
        packet_in_notification: int,
        observed_sec: float,
    ) -> tuple[list[DecodedSubpacketItem], list[DiscontinuityRecord], int, str | None]:
        pkt_index = pkt[1]
        pkt_time_raw = struct.unpack_from("<I", pkt, 2)[0]
        raw_pkt_unknown1_hex = pkt[6:9].hex()
        pkt_id_tag = pkt[9]
        primary_stream = _stream_name_for_tag(pkt_id_tag)
        clock_class = self.tracker.evaluate_clock(char_uuid, pkt_time_raw)
        pkt_disc = self.tracker.evaluate_packet_counter(
            char_uuid,
            pkt_index,
            observed_sec,
            stream_name=primary_stream,
            clock_class=clock_class,
        )
        items: list[DecodedSubpacketItem] = []
        discs: list[DiscontinuityRecord] = []
        pkt_occ: str | None = None
        if pkt_disc != "none":
            pkt_occ = f"{char_uuid}:{ble_seq}:{packet_in_notification}:pkt:{pkt_disc}"
            discs.append(
                DiscontinuityRecord(
                    kind=pkt_disc,
                    characteristic_uuid=char_uuid,
                    stream_name=primary_stream,
                    pkt_index=pkt_index,
                    subpkt_tag=pkt_id_tag,
                    subpkt_index=None,
                    continuity_epoch=self.tracker.continuity_epoch,
                    details=f"packet counter or clock {clock_class}",
                    occurrence_id=pkt_occ,
                    ble_notification_seq=ble_seq,
                    packet_in_notification=packet_in_notification,
                )
            )
            self._mark_pending_break(char_uuid, pkt_disc, pkt_occ)
        ctx = _PacketContext(
            char_uuid=char_uuid,
            pkt=pkt,
            ble_seq=ble_seq,
            packet_in_notification=packet_in_notification,
            pkt_index=pkt_index,
            pkt_time_raw=pkt_time_raw,
            raw_pkt_unknown1_hex=raw_pkt_unknown1_hex,
            pkt_id_tag=pkt_id_tag,
            pkt_disc=pkt_disc,
            pkt_disc_occurrence_id=pkt_occ,
            observed_sec=observed_sec,
        )
        sub_err, fatal = self._walk_subpackets(ctx, items, discs)
        return items, discs, sub_err, fatal

    def _walk_subpackets(
        self,
        ctx: _PacketContext,
        items: list[DecodedSubpacketItem],
        discs: list[DiscontinuityRecord],
    ) -> tuple[int, str | None]:
        idx = PACKET_HEADER_SIZE
        subpkt_pos = 0
        sub_err = 0
        while subpkt_pos < MAX_SUBPACKETS_PER_PACKET:
            parsed = _next_subpacket_slice(ctx.pkt, idx, subpkt_pos, ctx.pkt_id_tag)
            if parsed is None:
                if idx < len(ctx.pkt):
                    truncated, bad_tag = _is_truncated_subpacket(
                        ctx.pkt, idx, subpkt_pos, ctx.pkt_id_tag
                    )
                    if truncated:
                        sub_err += 1
                        self._record_truncated_subpacket(
                            ctx, bad_tag, subpkt_pos, discs
                        )
                break
            tag, openmuse_idx, raw_ctr, raw_unk_hex, data_bytes, next_idx = parsed
            stream_name = _stream_name_for_tag(tag)
            sub_disc = self.tracker.evaluate_subpacket_counter(
                (ctx.char_uuid, tag, subpkt_pos),
                raw_ctr,
                ctx.observed_sec,
                stream_name=stream_name,
                has_openmuse_index=openmuse_idx is not None,
            )
            if ctx.pkt_disc == "none" and sub_disc != "none":
                sub_occ = (
                    f"{ctx.char_uuid}:{ctx.ble_seq}:{ctx.packet_in_notification}:"
                    f"sub:{subpkt_pos}:{sub_disc}"
                )
                discs.append(
                    DiscontinuityRecord(
                        kind=sub_disc,
                        characteristic_uuid=ctx.char_uuid,
                        stream_name=stream_name,
                        pkt_index=ctx.pkt_index,
                        subpkt_tag=tag,
                        subpkt_index=openmuse_idx,
                        continuity_epoch=self.tracker.continuity_epoch,
                        details="candidate subpacket counter anomaly",
                        occurrence_id=sub_occ,
                        ble_notification_seq=ctx.ble_seq,
                        packet_in_notification=ctx.packet_in_notification,
                    )
                )
                targets: tuple[str, ...] = (
                    ("eeg", "aux_eeg")
                    if tag == TAG_EEG8
                    else (stream_name,)
                    if stream_name in AFFECTED_DATA_STREAMS
                    else AFFECTED_DATA_STREAMS
                )
                self._mark_pending_break(ctx.char_uuid, sub_disc, sub_occ, targets)
            sub_ctx = _SubpacketContext(
                tag=tag,
                data_bytes=data_bytes,
                subpkt_pos=subpkt_pos,
                openmuse_idx=openmuse_idx,
                raw_ctr=raw_ctr,
                raw_unk_hex=raw_unk_hex,
                disc=ctx.pkt_disc,
                disc_occurrence_id=ctx.pkt_disc_occurrence_id,
                remaining_after_start=len(ctx.pkt) - (next_idx - len(data_bytes)),
            )
            sub_items, fatal = self._emit_subpacket(ctx, sub_ctx)
            if fatal is not None:
                return sub_err + 1, fatal
            items.extend(sub_items)
            idx = next_idx
            subpkt_pos += 1
            if idx >= len(ctx.pkt):
                break
        return sub_err, None

    def _record_truncated_subpacket(
        self,
        ctx: _PacketContext,
        bad_tag: int,
        subpkt_pos: int,
        discs: list[DiscontinuityRecord],
    ) -> None:
        self.tracker.continuity_epoch += 1
        occ_id = (
            f"{ctx.char_uuid}:{ctx.ble_seq}:{ctx.packet_in_notification}:"
            f"submal:{subpkt_pos}:ambiguous_gap_or_reset"
        )
        discs.append(
            DiscontinuityRecord(
                kind="ambiguous_gap_or_reset",
                characteristic_uuid=ctx.char_uuid,
                stream_name=_stream_name_for_tag(bad_tag),
                pkt_index=ctx.pkt_index,
                subpkt_tag=bad_tag,
                subpkt_index=None,
                continuity_epoch=self.tracker.continuity_epoch,
                details="malformed or truncated subpacket",
                occurrence_id=occ_id,
                ble_notification_seq=ctx.ble_seq,
                packet_in_notification=ctx.packet_in_notification,
            )
        )
        self._mark_pending_break(ctx.char_uuid, "ambiguous_gap_or_reset", occ_id)

    def _emit_subpacket(
        self,
        ctx: _PacketContext,
        sub: _SubpacketContext,
    ) -> tuple[list[DecodedSubpacketItem], str | None]:
        try:
            decoded_rows = _decode_tag_rows(
                sub.tag, sub.data_bytes, stage3b_enabled=self.stage3b_enabled
            )
        except ValueError as error:
            return [], str(error)
        if sub.tag == TAG_DRL_REF:
            self.drl_ref_seen_count += 1
        out: list[DecodedSubpacketItem] = []
        for spec in decoded_rows:
            rate = spec.nominal_rate_hz
            s_idx = spec.sample_in_subpkt
            s_count = spec.samples_in_subpkt
            offset_sec = 0.0 if s_idx == s_count - 1 else -(s_count - 1 - s_idx) / rate
            pending = self._pending_stream_disc.pop((ctx.char_uuid, spec.kind), None)
            if pending is not None:
                row_disc, row_occ = pending
            else:
                row_disc, row_occ = "none", None
            meta = PacketTimingMeta(
                ble_notification_seq=ctx.ble_seq,
                characteristic_uuid=ctx.char_uuid,
                packet_in_notification=ctx.packet_in_notification,
                pkt_index=ctx.pkt_index,
                pkt_time_raw=ctx.pkt_time_raw,
                pkt_id_tag=ctx.pkt_id_tag,
                subpkt_tag=sub.tag,
                subpkt_position=sub.subpkt_pos,
                openmuse_subpkt_index=sub.openmuse_idx,
                raw_pkt_unknown1_hex=ctx.raw_pkt_unknown1_hex,
                raw_subpkt_counter_byte=sub.raw_ctr,
                raw_subpkt_unknown_hex=sub.raw_unk_hex,
                candidate_sensor_counter=sub.raw_ctr,
                counter_semantics_validated=False,
                sample_in_subpkt=s_idx,
                samples_in_subpkt=s_count,
                nominal_subpkt_offset_sec=offset_sec,
                continuity_epoch=self.tracker.continuity_epoch,
                physical_discontinuity_before=row_disc,
                discontinuity_occurrence_id=row_occ,
            )
            out.append(
                DecodedSubpacketItem(
                    kind=spec.kind,
                    channels=spec.channels,
                    values=spec.values,
                    nominal_rate_hz=rate,
                    packet_meta=meta,
                    source_tag=f"0x{sub.tag:02x}",
                    payload_bytes_len=(
                        sub.remaining_after_start
                        if sub.tag == TAG_BAT_VAR
                        else len(sub.data_bytes)
                    ),
                    trailing_bytes_undecoded=(
                        sub.remaining_after_start > BAT_MIN_LEN
                        if sub.tag == TAG_BAT_VAR
                        else sub.tag == TAG_BAT_20
                    ),
                    drl_ref_status=spec.drl_ref_status,
                    drl_ref_units=spec.drl_ref_units,
                )
            )
        return out, None


@dataclass(frozen=True)
class _RowSpec:
    kind: Literal["eeg", "aux_eeg", "optics", "imu", "battery", "drl_ref"]
    channels: tuple[str, ...]
    values: tuple[float, ...]
    nominal_rate_hz: float
    sample_in_subpkt: int = 0
    samples_in_subpkt: int = 1
    drl_ref_status: Literal["undecoded_pending_spec", "decoded_unvalidated"] = (
        "undecoded_pending_spec"
    )
    drl_ref_units: Literal["none", "raw_u16_adc"] = "none"


def _validate_packet_bounds(payload: bytes, offset: int) -> int | None:
    if offset + PACKET_HEADER_SIZE > len(payload):
        return None
    pkt_len = payload[offset]
    if pkt_len < PACKET_HEADER_SIZE or offset + pkt_len > len(payload):
        return None
    return pkt_len


def _next_subpacket_slice(
    pkt: bytes, idx: int, subpkt_pos: int, pkt_id_tag: int
) -> tuple[int, int | None, int, str, bytes, int] | None:
    if subpkt_pos == 0:
        tag = pkt_id_tag
        openmuse_idx = None
        raw_ctr = pkt[10]
        raw_unk_hex = pkt[11:14].hex()
        start = PACKET_HEADER_SIZE
    else:
        if idx + SUBPACKET_HEADER_SIZE > len(pkt):
            return None
        tag = pkt[idx]
        openmuse_idx = pkt[idx + 1]
        raw_ctr = openmuse_idx
        raw_unk_hex = pkt[idx + 2 : idx + SUBPACKET_HEADER_SIZE].hex()
        start = idx + SUBPACKET_HEADER_SIZE
    if tag == TAG_BAT_VAR:
        if start + BAT_MIN_LEN > len(pkt):
            return None
        return tag, openmuse_idx, raw_ctr, raw_unk_hex, pkt[start : len(pkt)], len(pkt)
    data_len = FIXED_SUBPACKET_LENGTHS.get(tag)
    if data_len is None or start + data_len > len(pkt):
        return None
    return (
        tag,
        openmuse_idx,
        raw_ctr,
        raw_unk_hex,
        pkt[start : start + data_len],
        start + data_len,
    )


def _is_truncated_subpacket(
    pkt: bytes, idx: int, subpkt_pos: int, pkt_id_tag: int
) -> tuple[bool, int]:
    """Distinguish unknown tags from truncated known headers/subpackets."""
    if subpkt_pos == 0:
        tag = pkt_id_tag
        return tag == TAG_BAT_VAR or tag in FIXED_SUBPACKET_LENGTHS, tag
    if idx + SUBPACKET_HEADER_SIZE > len(pkt):
        return True, pkt[idx]
    tag = pkt[idx]
    return tag == TAG_BAT_VAR or tag in FIXED_SUBPACKET_LENGTHS, tag


def _stream_name_for_tag(tag: int) -> str:
    if tag in {TAG_EEG4, TAG_EEG8}:
        return "eeg"
    if tag in {0x34, 0x35, 0x36}:
        return "optics"
    if tag == TAG_IMU:
        return "imu"
    if tag in {TAG_BAT_VAR, TAG_BAT_20}:
        return "battery"
    if tag == TAG_DRL_REF:
        return "drl_ref"
    return "eeg"


def _unpack_bits_lsb(
    data_bytes: bytes, n_bytes: int, bit_width: int, count: int
) -> list[int]:
    bits = [
        (byte >> bit_pos) & 1 for byte in data_bytes[:n_bytes] for bit_pos in range(8)
    ]
    values: list[int] = []
    for index in range(count):
        bit_start = index * bit_width
        val = 0
        for bit_idx in range(bit_width):
            if bits[bit_start + bit_idx]:
                val |= 1 << bit_idx
        values.append(val)
    return values


def _decode_tag_rows(
    tag: int, data_bytes: bytes, *, stage3b_enabled: bool
) -> list[_RowSpec]:
    decoders = {
        TAG_EEG4: lambda: _decode_eeg_rows(data_bytes, n_channels=EEG4_CHANNELS),
        TAG_EEG8: lambda: _decode_eeg_rows(data_bytes, n_channels=EEG8_CHANNELS),
        0x34: lambda: _decode_optics_rows(tag, data_bytes),
        0x35: lambda: _decode_optics_rows(tag, data_bytes),
        0x36: lambda: _decode_optics_rows(tag, data_bytes),
        TAG_IMU: lambda: _decode_imu_rows(data_bytes),
        TAG_BAT_VAR: lambda: _decode_battery_row(tag, data_bytes),
        TAG_BAT_20: lambda: _decode_battery_row(tag, data_bytes),
        TAG_DRL_REF: lambda: _decode_drl_ref_rows(
            data_bytes, stage3b_enabled=stage3b_enabled
        ),
    }
    handler = decoders.get(tag)
    return handler() if handler is not None else []


def _decode_eeg_rows(data_bytes: bytes, *, n_channels: int) -> list[_RowSpec]:
    n_samples = 4 if n_channels == EEG4_CHANNELS else 2
    ints = _unpack_bits_lsb(data_bytes, 28, 14, n_samples * n_channels)
    rows: list[_RowSpec] = []
    for sample_idx in range(n_samples):
        base = sample_idx * n_channels
        scaled = [ints[base + ch] * EEG_SCALE for ch in range(n_channels)]
        if not all(math.isfinite(val) for val in scaled):
            raise ValueError("Invalid nonfinite EEG sample.")
        rows.append(
            _RowSpec(
                "eeg",
                PRIMARY_EEG_CHANNELS,
                tuple(scaled[:EEG4_CHANNELS]),
                256.0,
                sample_in_subpkt=sample_idx,
                samples_in_subpkt=n_samples,
            )
        )
        if n_channels == EEG8_CHANNELS:
            rows.append(
                _RowSpec(
                    "aux_eeg",
                    AUX_EEG_CHANNELS,
                    tuple(scaled[EEG4_CHANNELS:EEG8_CHANNELS]),
                    256.0,
                    sample_in_subpkt=sample_idx,
                    samples_in_subpkt=n_samples,
                )
            )
    return rows


def _decode_optics_rows(tag: int, data_bytes: bytes) -> list[_RowSpec]:
    spec = {
        0x34: ("0x34", 4, 3, 30),
        0x35: ("0x35", 8, 2, 40),
        0x36: ("0x36", 16, 1, 40),
    }
    tag_str, n_channels, n_samples, byte_count = spec[tag]
    channels = OPTICS_CHANNEL_MAP[tag_str]
    ints = _unpack_bits_lsb(data_bytes, byte_count, 20, n_samples * n_channels)
    rows: list[_RowSpec] = []
    for sample_idx in range(n_samples):
        base = sample_idx * n_channels
        scaled = tuple(ints[base + ch] * OPTICS_SCALE for ch in range(n_channels))
        if all(math.isfinite(val) for val in scaled):
            rows.append(
                _RowSpec(
                    "optics",
                    channels,
                    scaled,
                    64.0,
                    sample_in_subpkt=sample_idx,
                    samples_in_subpkt=n_samples,
                )
            )
    return rows


def _decode_imu_rows(data_bytes: bytes) -> list[_RowSpec]:
    unpacked = struct.unpack("<18h", data_bytes[:36])
    rows: list[_RowSpec] = []
    for sample_idx in range(3):
        base = sample_idx * 6
        vals = (
            unpacked[base] * ACC_SCALE,
            unpacked[base + 1] * ACC_SCALE,
            unpacked[base + 2] * ACC_SCALE,
            unpacked[base + 3] * GYRO_SCALE,
            unpacked[base + 4] * GYRO_SCALE,
            unpacked[base + 5] * GYRO_SCALE,
        )
        if all(math.isfinite(val) for val in vals):
            rows.append(
                _RowSpec(
                    "imu",
                    IMU_CHANNELS,
                    vals,
                    52.0,
                    sample_in_subpkt=sample_idx,
                    samples_in_subpkt=3,
                )
            )
    return rows


def _decode_battery_row(tag: int, data_bytes: bytes) -> list[_RowSpec]:
    raw_soc = struct.unpack_from("<H", data_bytes, 0)[0]
    percent = min(100.0, max(0.0, raw_soc / 256.0))
    rate = 1.0 if tag == TAG_BAT_20 else 0.2
    return [_RowSpec("battery", ("BATTERY_PERCENT",), (percent,), rate, 0, 1)]


def _decode_drl_ref_rows(data_bytes: bytes, *, stage3b_enabled: bool) -> list[_RowSpec]:
    # Reference: eugenehp/muse-rs 0293bc791c2c53a1c5a2c4e1047bbcc4f5836d2a (Apache-2.0)
    # Stage 3A remains undecoded_pending_spec until Stage 3B physical verification.
    if not stage3b_enabled:
        return [
            _RowSpec(
                "drl_ref",
                (),
                (),
                32.0,
                0,
                1,
                drl_ref_status="undecoded_pending_spec",
                drl_ref_units="none",
            )
        ]
    u16s = struct.unpack("<12H", data_bytes[:24])
    return [
        _RowSpec(
            "drl_ref",
            ("DRL_REF_CH0_RAW", "DRL_REF_CH1_RAW"),
            (float(u16s[idx * 2]), float(u16s[idx * 2 + 1])),
            32.0,
            idx,
            6,
            drl_ref_status="decoded_unvalidated",
            drl_ref_units="raw_u16_adc",
        )
        for idx in range(6)
    ]
