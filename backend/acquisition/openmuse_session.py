"""Async Athena session lifecycle, independent of the BLE implementation.

Capability: Athena acquisition. First-party lifecycle; handshake/characteristics
adapted from OpenMuse muse.py at a9be252188321e269537eabf609bc207be293f8c:
https://github.com/DominiqueMakowski/OpenMuse
Related: openmuse_client.py (BLE), openmuse_packets.py (samples),
openmuse_control.py (CONTROL framing/allowlist), worker_io.py.
Replacement boundary and run checks: docs/CAPABILITY-MAP.md#athena-acquisition.
"""

from __future__ import annotations

import asyncio
from collections.abc import Callable
from contextlib import suppress
from dataclasses import dataclass
from datetime import UTC, datetime
from time import monotonic
from typing import Protocol

from backend.acquisition.openmuse_control import (
    ControlFramingMode,
    ControlReassembler,
    ReassembledControl,
    configured_control_framing_mode,
)
from backend.acquisition.openmuse_packets import (
    PacketDecoder,
    TelemetryPacketDecoder,
)
from backend.acquisition.protocol import ProtocolError
from backend.acquisition.telemetry_hooks import extended_telemetry_enabled

CONTROL = "273e0001-4c4d-454d-96be-f03bac821358"
DATA = ("273e0013-4c4d-454d-96be-f03bac821358", "273e0014-4c4d-454d-96be-f03bac821358")
RAW_DEBUG_MAX_BYTES_PER_FRAME = 2048
QUERY_CONTROL_MIN_INTERVAL_SEC = 5.0


class Connection(Protocol):
    lost: asyncio.Event

    async def connect(self) -> None: ...
    async def subscribe(self, uuid: str, receive: Callable[[bytes], None]) -> None: ...
    async def command(self, token: str) -> None: ...
    async def close(self) -> None: ...


class Sink(Protocol):
    def offer(self, kind: str, /, **payload: object) -> None: ...


@dataclass(frozen=True)
class SessionConfig:
    """Bundled target & optional DOE-89 control/framing options."""

    decoder: PacketDecoder
    sink: Sink
    stop: asyncio.Event
    device_id: str
    commands: asyncio.Queue[dict[str, object]] | None = None
    framing_mode: ControlFramingMode | None = None
    extended_telemetry: bool | None = None


async def run_session(
    connection: Connection,
    decoder: PacketDecoder,
    sink: Sink,
    stop: asyncio.Event,
    device_id: str,
    **options: object,
) -> None:
    """Run one OpenMuse session with optional worker control/framing kwargs."""
    commands = options.get("commands")
    framing_mode = options.get("framing_mode")
    extended_telemetry = options.get("extended_telemetry")
    cfg = SessionConfig(
        decoder=decoder,
        sink=sink,
        stop=stop,
        device_id=device_id,
        commands=commands if isinstance(commands, asyncio.Queue) else None,
        framing_mode=(
            framing_mode  # type: ignore[arg-type]
            if framing_mode in {"muse_length_prefixed", "raw_utf8_stream"}
            else None
        ),
        extended_telemetry=(
            bool(extended_telemetry) if extended_telemetry is not None else None
        ),
    )
    await _Session(connection, cfg).run()


class _Session:
    def __init__(self, connection: Connection, config: SessionConfig) -> None:
        self.connection = connection
        self.decoder = config.decoder
        self.sink = config.sink
        self.stop = config.stop
        self.device_id = config.device_id
        self.commands = config.commands
        self.extended_telemetry = (
            extended_telemetry_enabled()
            if config.extended_telemetry is None
            else config.extended_telemetry
        )
        self.control_reassembler = ControlReassembler(
            config.framing_mode or configured_control_framing_mode()
        )
        self.connected = False
        self.streaming_started = False
        self.first = asyncio.Event()
        self._raw_debug_armed = False
        self._raw_debug_capture_id: str | None = None
        self._raw_debug_generation = 0
        self._last_query_monotonic_sec: float | None = None
        self.failure: asyncio.Future[ProtocolError] = (
            asyncio.get_running_loop().create_future()
        )

    def _emit_raw_debug(
        self,
        uuid: str,
        payload: bytes,
        observed_monotonic_sec: float,
        host_utc: datetime,
    ) -> None:
        if (
            not self._raw_debug_armed
            or self._raw_debug_capture_id is None
            or self._raw_debug_generation < 1
        ):
            return
        self.sink.offer(
            "raw_debug",
            capture_id=self._raw_debug_capture_id,
            debug_generation=self._raw_debug_generation,
            characteristic_uuid=uuid,
            direction="notify",
            payload_hex=payload[:RAW_DEBUG_MAX_BYTES_PER_FRAME].hex(),
            payload_len=len(payload),
            truncated=len(payload) > RAW_DEBUG_MAX_BYTES_PER_FRAME,
            observed_monotonic_sec=observed_monotonic_sec,
            host_utc=host_utc,
        )

    def receive_control(self, payload: bytes) -> None:
        if self.stop.is_set() or self.failure.done():
            return
        obs_mono = monotonic()
        obs_utc = datetime.now(UTC)
        try:
            self._emit_raw_debug(CONTROL, payload, obs_mono, obs_utc)
            if not self.extended_telemetry:
                return
            ctx = "during_capture" if self.streaming_started else "run_handshake"
            for item in self.control_reassembler.feed(
                payload, obs_mono, obs_utc, command_context=ctx
            ):
                self._emit_control_result(item)
        except ProtocolError as error:
            self._fail(error)
        except Exception:
            self._fail(ProtocolError("OpenMuse control callback failed."))

    def _emit_control_result(self, item: ReassembledControl) -> None:
        self.sink.offer(
            "control",
            command_context=item.command_context,
            parse_status=item.parse_status,
            allowlisted=item.allowlisted,
            unknown_key_count=item.unknown_key_count,
            byte_length=item.byte_length,
            observed_monotonic_sec=item.observed_monotonic_sec,
            received_host_utc=item.received_host_utc,
        )
        if item.parse_status == "ok" and item.allowlisted.bp is not None:
            self.sink.offer(
                "battery",
                percent=float(item.allowlisted.bp),
                source_tag="control_bp",
                nominal_rate_hz=0.0,
                payload_bytes_len=item.byte_length,
                trailing_bytes_undecoded=False,
                temperature_c=None,
                voltage_mv=None,
                observed_monotonic_sec=item.observed_monotonic_sec,
                host_utc=item.received_host_utc,
                packet_meta=None,
            )

    def receive(self, uuid: str, payload: bytes) -> None:
        if self.stop.is_set() or self.failure.done():
            return
        obs_mono = monotonic()
        obs_utc = datetime.now(UTC)
        try:
            self._emit_raw_debug(uuid, payload, obs_mono, obs_utc)
            if isinstance(self.decoder, TelemetryPacketDecoder):
                envelopes, standalone_discs = self.decoder.feed_notification(
                    uuid,
                    payload,
                    observed_monotonic_sec=obs_mono,
                    host_utc=obs_utc,
                )
                for envelope in envelopes:
                    self.sink.offer(envelope.kind, **envelope.payload)
                    if envelope.kind == "eeg":
                        self.first.set()
                if self.extended_telemetry:
                    for disc in standalone_discs:
                        self.sink.offer(
                            "discontinuity",
                            kind=disc.kind,
                            characteristic_uuid=disc.characteristic_uuid,
                            stream_name=disc.stream_name,
                            pkt_index=disc.pkt_index,
                            subpkt_tag=disc.subpkt_tag,
                            subpkt_index=disc.subpkt_index,
                            continuity_epoch=disc.continuity_epoch,
                            details=disc.details,
                            observed_monotonic_sec=obs_mono,
                            occurrence_id=disc.occurrence_id,
                            ble_notification_seq=disc.ble_notification_seq,
                            packet_in_notification=disc.packet_in_notification,
                        )
            else:
                for sample in self.decoder.feed(uuid, payload):
                    self.sink.offer(
                        "eeg",
                        timestamp_us=sample.timestamp_us,
                        timestamp_source="sample-relative",
                        observed_monotonic_sec=obs_mono,
                        channels=["TP9", "AF7", "AF8", "TP10"],
                        values=list(sample.values),
                    )
                    self.first.set()
        except ProtocolError as error:
            self._fail(error)
        except Exception:
            self._fail(ProtocolError("OpenMuse decoder callback failed."))

    def _fail(self, error: ProtocolError) -> None:
        if not self.failure.done():
            self.failure.set_result(error)

    async def _run_commands(self) -> None:
        if self.commands is None:
            return
        while not self.stop.is_set():
            command = await self.commands.get()
            name = command.get("command")
            if name == "set_raw_debug":
                self._handle_set_raw_debug(command)
            elif name == "query_control_status":
                await self._handle_query_control_status(command)

    def _handle_set_raw_debug(self, command: dict[str, object]) -> None:
        enabled = bool(command["enabled"])
        capture_id = str(command["capture_id"])
        generation = int(command["debug_generation"])  # type: ignore[arg-type]
        request_id = str(command["request_id"])
        if generation <= self._raw_debug_generation and enabled:
            self.sink.offer(
                "debug_control_ack",
                request_id=request_id,
                capture_id=capture_id,
                debug_generation=generation,
                enabled=enabled,
                applied=False,
                reason="Non-monotonic debug generation rejected.",
            )
            return
        # Mutate state strictly BEFORE offering the ACK event.
        self._raw_debug_generation = max(self._raw_debug_generation, generation)
        if enabled:
            self._raw_debug_capture_id = capture_id
            self._raw_debug_armed = True
        else:
            self._raw_debug_armed = False
            self._raw_debug_capture_id = None
        self.sink.offer(
            "debug_control_ack",
            request_id=request_id,
            capture_id=capture_id,
            debug_generation=self._raw_debug_generation,
            enabled=enabled,
            applied=True,
            reason=None,
        )

    async def _handle_query_control_status(self, command: dict[str, object]) -> None:
        request_id = str(command["request_id"])
        now = monotonic()
        if (
            self._last_query_monotonic_sec is not None
            and (now - self._last_query_monotonic_sec) < QUERY_CONTROL_MIN_INTERVAL_SEC
        ):
            self.sink.offer(
                "control_command_ack",
                command="query_control_status",
                request_id=request_id,
                applied=False,
                reason="Rate limit exceeded; retry after 5.0 s.",
            )
            return
        self._last_query_monotonic_sec = now
        if not self.connected or self.connection.lost.is_set():
            self.sink.offer(
                "control_command_ack",
                command="query_control_status",
                request_id=request_id,
                applied=False,
                reason="Headband connection is unavailable.",
            )
            return
        try:
            await self.connection.command("v6")
            await self.connection.command("s")
        except Exception:
            self.sink.offer(
                "control_command_ack",
                command="query_control_status",
                request_id=request_id,
                applied=False,
                reason="Control status query write failed.",
            )
            return
        self.sink.offer(
            "control_command_ack",
            command="query_control_status",
            request_id=request_id,
            applied=True,
            reason=None,
        )

    async def acquire(self) -> None:
        self.sink.offer("connection", state="connecting", device_id=self.device_id)
        await self.connection.connect()
        self.connected = True
        self.sink.offer("connection", state="connected", device_id=self.device_id)
        await self.connection.subscribe(CONTROL, self.receive_control)
        for uuid in DATA:
            await self.connection.subscribe(
                uuid, lambda data, uuid=uuid: self.receive(uuid, data)
            )
        # Pinned OpenMuse's Athena startup order, with strict command failures.
        for token, delay in [
            ("v6", 0.2),
            ("s", 0.2),
            ("h", 0.2),
            ("p1041", 0.2),
            ("s", 0.2),
            ("dc001", 0.05),
            ("dc001", 0.1),
            ("L1", 0.3),
            ("s", 0.2),
        ]:
            await self.connection.command(token)
            await asyncio.sleep(delay)
        self.streaming_started = True
        try:
            await asyncio.wait_for(self.first.wait(), 10)
        except TimeoutError as error:
            raise ProtocolError(
                "OpenMuse connected but received no decoded EEG."
            ) from error
        await self.stop.wait()

    async def cleanup(self) -> None:
        self._raw_debug_armed = False
        self._raw_debug_capture_id = None
        self.control_reassembler.reset()
        async with asyncio.timeout(6):
            try:
                if self.connected and not self.connection.lost.is_set():
                    await self.connection.command("h")
                    await asyncio.sleep(0.2)
            finally:
                await self.connection.close()

    async def run(self) -> None:
        if self.stop.is_set():
            return
        acquire = asyncio.create_task(self.acquire())
        stopped = asyncio.create_task(self.stop.wait())
        lost = asyncio.create_task(self.connection.lost.wait())
        cmd_task = (
            asyncio.create_task(self._run_commands())
            if self.commands is not None
            else None
        )
        gather_list: list[asyncio.Future[object]] = [
            acquire,  # type: ignore[list-item]
            stopped,  # type: ignore[list-item]
            lost,  # type: ignore[list-item]
        ]
        if cmd_task is not None:
            gather_list.append(cmd_task)  # type: ignore[arg-type]
        tasks = (acquire, stopped, lost)
        try:
            await asyncio.wait(
                (*tasks, self.failure), return_when=asyncio.FIRST_COMPLETED
            )
            if self.failure.done():
                raise self.failure.result()
            if lost.done() and not self.stop.is_set():
                raise ProtocolError("OpenMuse Bluetooth connection was lost.")
            if acquire.done():
                await acquire
        finally:
            if cmd_task is not None:
                cmd_task.cancel()
            for task in tasks:
                task.cancel()
            await asyncio.gather(*gather_list, return_exceptions=True)
            with suppress(Exception):
                self.failure.cancel()
            await self.cleanup()
        self.sink.offer("connection", state="disconnected", device_id=self.device_id)
