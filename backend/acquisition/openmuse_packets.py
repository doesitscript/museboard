"""Validate the upstream decoder boundary and emit typed Athena telemetry samples.

Capability: Athena acquisition. First-party validation/channel/time wrapper around
the pinned OpenMuse parser (`a9be252188321e269537eabf609bc207be293f8c`) and DOE-89
bounded framing (`openmuse_framing.py`); decoded values are not contact scores.
Related: openmuse_framing.py, openmuse_client.py, openmuse_session.py, protocol.py.
Replacement boundary and run checks: docs/CAPABILITY-MAP.md#athena-acquisition.
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Literal

import numpy as np
from numpy.typing import NDArray
from pydantic import BaseModel, ConfigDict, Field, ValidationError

from backend.acquisition.openmuse_framing import (
    AthenaFramingDecoder,
    DecodedSubpacketItem,
    DiscontinuityRecord,
)
from backend.acquisition.protocol import (
    PacketTimingMeta,
    ProtocolError,
)

PRIMARY_CHANNELS = ("TP9", "AF7", "AF8", "TP10")


class _Block(BaseModel):
    model_config = ConfigDict(arbitrary_types_allowed=True)

    data: NDArray[np.float64]
    n_samples: int = Field(gt=0, le=256)
    n_channels: Literal[4, 8]


class _Decoded(BaseModel):
    eeg: list[_Block] = Field(alias="EEG", max_length=256)


@dataclass(frozen=True)
class Sample:
    timestamp_us: int
    values: tuple[float, ...]


@dataclass(frozen=True)
class TelemetryEnvelope:
    """Single worker-sink-ready event payload produced from one Athena subpacket."""

    kind: Literal["eeg", "aux_eeg", "optics", "imu", "battery", "drl_ref"]
    payload: dict[str, object]
    discontinuities: tuple[DiscontinuityRecord, ...] = ()


class PacketDecoder:
    """Convert decoded Athena blocks into explicitly sample-relative EEG."""

    def __init__(self, parse: Callable[[str], object]) -> None:
        self.parse = parse
        self._samples = 0

    def feed(self, characteristic: str, payload: bytes) -> list[Sample]:
        message = f"{datetime.now(UTC).isoformat()}\t{characteristic}\t{payload.hex()}"
        try:
            blocks = _Decoded.model_validate(self.parse(message)).eeg
            for block in blocks:
                if block.data.shape != (block.n_samples, block.n_channels):
                    raise ValueError("shape")
                if not np.isfinite(block.data).all():
                    raise ValueError("nonfinite")
            samples = []
            for block in blocks:
                for row in block.data:
                    samples.append(
                        Sample(
                            self._samples * 1_000_000 // 256,
                            tuple(float(value) for value in row[:4]),
                        )
                    )
                    self._samples += 1
            return samples
        except (ValidationError, ValueError, TypeError, IndexError) as error:
            # Upstream decoder errors may contain signal values; do not echo them.
            raise ProtocolError("Invalid OpenMuse EEG packet") from error


class TelemetryPacketDecoder(PacketDecoder):
    """Full DOE-89 bounded Athena decoder emitting EEG + auxiliary/battery/0x53."""

    def __init__(
        self,
        parse: Callable[[str], object],
        *,
        extended_telemetry: bool = True,
        stage3b_enabled: bool = False,
    ) -> None:
        super().__init__(parse)
        self.extended_telemetry = extended_telemetry
        self.framing = AthenaFramingDecoder(stage3b_enabled=stage3b_enabled)
        self._sample_counts: dict[str, int] = {
            "eeg": 0,
            "aux_eeg": 0,
            "optics": 0,
            "imu": 0,
            "drl_ref": 0,
        }

    def feed_notification(
        self,
        characteristic: str,
        payload: bytes,
        *,
        observed_monotonic_sec: float,
        host_utc: datetime,
    ) -> tuple[list[TelemetryEnvelope], tuple[DiscontinuityRecord, ...]]:
        """Decode one BLE notification into typed telemetry & audit breaks."""
        result = self.framing.decode_notification(
            characteristic, payload, observed_monotonic_sec
        )
        if result.protocol_fatal is not None:
            raise ProtocolError(result.protocol_fatal)
        envelopes: list[TelemetryEnvelope] = []
        for idx, item in enumerate(result.items):
            if not self.extended_telemetry and item.kind != "eeg":
                continue
            item_discs = result.discontinuities if idx == 0 else ()
            envelopes.append(
                TelemetryEnvelope(
                    kind=item.kind,
                    payload=self._build_payload(item, observed_monotonic_sec, host_utc),
                    discontinuities=item_discs,
                )
            )
        return envelopes, result.discontinuities

    def _next_timestamp_us(self, stream_key: str, rate_hz: float) -> int:
        count = self._sample_counts[stream_key]
        self._sample_counts[stream_key] = count + 1
        return int(count * 1_000_000 // int(rate_hz))

    def _build_payload(
        self,
        item: DecodedSubpacketItem,
        observed_monotonic_sec: float,
        host_utc: datetime,
    ) -> dict[str, object]:
        meta: PacketTimingMeta = item.packet_meta
        if item.kind == "battery":
            return {
                "channels": ("BATTERY_PERCENT",),
                "percent": float(item.values[0]),
                "source_tag": item.source_tag,
                "nominal_rate_hz": float(item.nominal_rate_hz),
                "payload_bytes_len": item.payload_bytes_len,
                "trailing_bytes_undecoded": item.trailing_bytes_undecoded,
                "temperature_c": None,
                "voltage_mv": None,
                "observed_monotonic_sec": observed_monotonic_sec,
                "host_utc": host_utc,
                "packet_meta": meta,
            }
        ts_us = self._next_timestamp_us(item.kind, item.nominal_rate_hz)
        base: dict[str, object] = {
            "timestamp_us": ts_us,
            "timestamp_source": "sample-relative",
            "observed_monotonic_sec": observed_monotonic_sec,
            "packet_meta": meta,
            "channels": list(item.channels),
            "values": list(item.values),
        }
        if item.kind == "optics":
            base["source_tag"] = item.source_tag
        elif item.kind == "drl_ref":
            base["status"] = item.drl_ref_status
            base["source_tag"] = "0x53"
            base["nominal_rate_hz"] = 32.0
            base["payload_bytes_len"] = 24
            base["units"] = item.drl_ref_units
        return base
