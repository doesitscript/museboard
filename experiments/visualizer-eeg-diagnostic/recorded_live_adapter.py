"""Recorded-EEG AcquisitionService Adapter for isolated live-path diagnostics.

Streams previously recorded EegEvent samples through AcquisitionService without
touching Bluetooth hardware or modifying OpenMuse/LibMuse adapters.
"""

from __future__ import annotations

import asyncio
from collections.abc import AsyncGenerator, Callable
from contextlib import suppress
from dataclasses import dataclass, field
from pathlib import Path
from time import monotonic
from typing import Literal

from backend.acquisition.protocol import (
    ConnectionEvent,
    Device,
    EegEvent,
    ErrorEvent,
    NativeEvent,
)
from backend.capture.samples import SampleRow, read_samples

DEFAULT_SDK_VERSION = "0.1.8"
DIAG_DEVICE_ID = "diag-recorded-ms03"
DIAG_DEVICE_NAME = "Muse-S (Recorded Diagnostic)"


@dataclass
class LiveAdapterConfig:
    """Mutable config applied to newly started or active RecordedLiveAdapter sessions."""

    capture_alias: str = "cap_A"
    capture_dir: Path | None = None
    start_seconds: float = 0.0
    end_seconds: float | None = None
    speed: float = 1.0
    loop: bool = True
    start_held: bool = False
    swap_af_channels: bool = False


@dataclass
class LiveAdapterState:
    """Runtime telemetry tracked across the active diagnostic live adapter."""

    status: Literal[
        "idle", "connected_held", "streaming", "held_silent", "disconnected", "error"
    ] = "idle"
    samples_emitted: int = 0
    events_emitted: int = 0
    t_source_stop_ms: float | None = None
    last_emit_ms: float | None = None
    error_message: str | None = None


class RecordedLiveController:
    """Shared controller coordinating diag HTTP endpoints and active RecordedLiveAdapter."""

    def __init__(
        self,
        capture_dirs: dict[str, Path],
        *,
        clock_ms: Callable[[], float] | None = None,
    ) -> None:
        self.capture_dirs = dict(capture_dirs)
        self._clock_ms = clock_ms or (lambda: round(monotonic() * 1000.0, 3))
        default_alias = "cap_A" if "cap_A" in self.capture_dirs else next(iter(self.capture_dirs), "cap_A")
        self.config = LiveAdapterConfig(
            capture_alias=default_alias,
            capture_dir=self.capture_dirs.get(default_alias),
        )
        self.state = LiveAdapterState()
        self._active_adapter: RecordedLiveAdapter | None = None

    def configure(
        self,
        *,
        capture_alias: str | None = None,
        start_seconds: float | None = None,
        end_seconds: float | None = None,
        speed: float | None = None,
        loop: bool | None = None,
        start_held: bool | None = None,
        swap_af_channels: bool | None = None,
    ) -> dict[str, object]:
        if capture_alias is not None:
            if capture_alias not in self.capture_dirs:
                raise KeyError(f"Unknown capture alias: {capture_alias}")
            self.config.capture_alias = capture_alias
            self.config.capture_dir = self.capture_dirs[capture_alias]
        if start_seconds is not None:
            self.config.start_seconds = max(0.0, start_seconds)
        if end_seconds is not None:
            self.config.end_seconds = end_seconds
        elif capture_alias is not None:
            self.config.end_seconds = None
        if speed is not None:
            self.config.speed = max(0.1, min(4.0, speed))
        if loop is not None:
            self.config.loop = loop
        if start_held is not None:
            self.config.start_held = start_held
        if swap_af_channels is not None:
            self.config.swap_af_channels = swap_af_channels
        return self.stats()

    def create_adapter(self) -> RecordedLiveAdapter:
        adapter = RecordedLiveAdapter(self)
        self._active_adapter = adapter
        return adapter

    def hold_silent(self) -> dict[str, object]:
        self.state.t_source_stop_ms = self._clock_ms()
        self.state.status = "held_silent"
        if self._active_adapter is not None:
            self._active_adapter.hold_silent()
        return self.stats()

    def resume(self) -> dict[str, object]:
        self.state.t_source_stop_ms = None
        if self._active_adapter is not None:
            self._active_adapter.resume()
        return self.stats()

    def trigger_disconnect(self) -> dict[str, object]:
        self.state.t_source_stop_ms = self._clock_ms()
        if self._active_adapter is not None:
            self._active_adapter.trigger_disconnect()
        return self.stats()

    def trigger_error(self, message: str = "diag_injected_live_error") -> dict[str, object]:
        self.state.t_source_stop_ms = self._clock_ms()
        self.state.error_message = message
        if self._active_adapter is not None:
            self._active_adapter.trigger_error(message)
        return self.stats()

    def stats(self) -> dict[str, object]:
        return {
            "capture_alias": self.config.capture_alias,
            "start_seconds": self.config.start_seconds,
            "end_seconds": self.config.end_seconds,
            "speed": self.config.speed,
            "loop": self.config.loop,
            "start_held": self.config.start_held,
            "swap_af_channels": self.config.swap_af_channels,
            "status": self.state.status,
            "samples_emitted": self.state.samples_emitted,
            "events_emitted": self.state.events_emitted,
            "t_source_stop_ms": self.state.t_source_stop_ms,
            "last_emit_ms": self.state.last_emit_ms,
            "error_message": self.state.error_message,
        }


class RecordedLiveAdapter:
    """Adapter yielding ConnectionEvent and recorded EegEvents under controller gates."""

    def __init__(self, controller: RecordedLiveController) -> None:
        self._controller = controller
        self._gate_open = asyncio.Event()
        self._wake = asyncio.Event()
        self._stop_requested = False
        self._terminal_action: tuple[str, str] | None = None
        self._stopped_flag = False

    async def prepare(self) -> None:
        return None

    async def scan(self) -> list[Device]:
        return [Device(id=DIAG_DEVICE_ID, name=DIAG_DEVICE_NAME)]

    def hold_silent(self) -> None:
        self._gate_open.clear()
        self._wake.set()

    def resume(self) -> None:
        self._controller.state.status = "streaming"
        self._gate_open.set()
        self._wake.set()

    def trigger_disconnect(self) -> None:
        self._terminal_action = ("disconnect", "diag_forced_disconnect")
        self._wake.set()

    def trigger_error(self, message: str) -> None:
        self._terminal_action = ("error", message)
        self._wake.set()

    async def disconnect(self) -> None:
        self.trigger_disconnect()

    async def stop(self) -> None:
        self._stop_requested = True
        self._stopped_flag = True
        self._wake.set()

    async def events(self, device_id: str) -> AsyncGenerator[NativeEvent, None]:
        ctrl = self._controller
        state = ctrl.state
        cfg = ctrl.config
        state.samples_emitted = 0
        state.events_emitted = 0
        state.t_source_stop_ms = None
        state.error_message = None

        if cfg.start_held:
            self._gate_open.clear()
            state.status = "connected_held"
        else:
            self._gate_open.set()
            state.status = "streaming"

        seq = 0
        yield ConnectionEvent(
            schema_version=1,
            sdk_version=DEFAULT_SDK_VERSION,
            sequence=seq,
            transport="openmuse",
            type="connection",
            state="connected",
            device_id=device_id,
        )
        seq += 1
        state.events_emitted += 1

        while not self._stop_requested:
            terminal = self._check_terminal(device_id, seq)
            if terminal is not None:
                yield terminal
                return

            if not self._gate_open.is_set():
                await self._wait_until_unblocked()
                continue

            capture_dir = cfg.capture_dir
            if capture_dir is None:
                state.status = "error"
                yield ErrorEvent(
                    schema_version=1,
                    sdk_version=DEFAULT_SDK_VERSION,
                    sequence=seq,
                    transport="openmuse",
                    type="error",
                    message="Diagnostic capture directory is not configured.",
                )
                return

            rows = _load_window_rows(
                capture_dir / "samples.ndjson",
                start_seconds=cfg.start_seconds,
                end_seconds=cfg.end_seconds,
            )
            if not rows:
                state.status = "disconnected"
                yield ConnectionEvent(
                    schema_version=1,
                    sdk_version=DEFAULT_SDK_VERSION,
                    sequence=seq,
                    transport="openmuse",
                    type="connection",
                    state="disconnected",
                    device_id=device_id,
                )
                return

            prev_elapsed = rows[0].elapsed_seconds
            mono_base_us = int(monotonic() * 1_000_000)
            source_base_us = rows[0].event.timestamp_us
            for row in rows:
                while not self._gate_open.is_set() and not self._stop_requested:
                    terminal = self._check_terminal(device_id, seq)
                    if terminal is not None:
                        yield terminal
                        return
                    await self._wait_until_unblocked()
                if self._stop_requested:
                    return
                terminal = self._check_terminal(device_id, seq)
                if terminal is not None:
                    yield terminal
                    return

                dt_sec = max(0.0, (row.elapsed_seconds - prev_elapsed) / max(0.1, cfg.speed))
                prev_elapsed = row.elapsed_seconds
                if dt_sec > 0.0:
                    await self._interruptible_sleep(min(dt_sec, 0.25))
                    if self._stop_requested:
                        return
                    terminal = self._check_terminal(device_id, seq)
                    if terminal is not None:
                        yield terminal
                        return
                    if not self._gate_open.is_set():
                        continue

                rel_us = max(0, row.event.timestamp_us - source_base_us)
                ts_us = mono_base_us + int(rel_us / max(0.1, cfg.speed))
                channels, values = _maybe_swap_channels(
                    list(row.event.channels),
                    list(row.event.values),
                    swap_af=cfg.swap_af_channels,
                )
                state.status = "streaming"
                state.samples_emitted += 1
                state.events_emitted += 1
                state.last_emit_ms = ctrl._clock_ms()
                yield EegEvent(
                    schema_version=1,
                    sdk_version=DEFAULT_SDK_VERSION,
                    sequence=seq,
                    transport="openmuse",
                    type="eeg",
                    timestamp_us=ts_us,
                    timestamp_source=row.event.timestamp_source,
                    channels=channels,
                    values=values,
                )
                seq += 1

            if not cfg.loop:
                state.status = "disconnected"
                yield ConnectionEvent(
                    schema_version=1,
                    sdk_version=DEFAULT_SDK_VERSION,
                    sequence=seq,
                    transport="openmuse",
                    type="connection",
                    state="disconnected",
                    device_id=device_id,
                )
                return

    def _check_terminal(self, device_id: str, seq: int) -> NativeEvent | None:
        if self._terminal_action is None:
            return None
        kind, message = self._terminal_action
        self._terminal_action = None
        if kind == "error":
            self._controller.state.status = "error"
            return ErrorEvent(
                schema_version=1,
                sdk_version=DEFAULT_SDK_VERSION,
                sequence=seq,
                transport="openmuse",
                type="error",
                message=message,
            )
        self._controller.state.status = "disconnected"
        return ConnectionEvent(
            schema_version=1,
            sdk_version=DEFAULT_SDK_VERSION,
            sequence=seq,
            transport="openmuse",
            type="connection",
            state="disconnected",
            device_id=device_id,
        )

    async def _wait_until_unblocked(self) -> None:
        self._wake.clear()
        if self._stop_requested or self._terminal_action is not None or self._gate_open.is_set():
            return
        with suppress(asyncio.CancelledError):
            await self._wake.wait()

    async def _interruptible_sleep(self, duration_sec: float) -> None:
        self._wake.clear()
        with suppress(TimeoutError, asyncio.CancelledError):
            await asyncio.wait_for(self._wake.wait(), timeout=duration_sec)


def _load_window_rows(
    samples_path: Path,
    *,
    start_seconds: float,
    end_seconds: float | None,
) -> list[SampleRow]:
    rows: list[SampleRow] = []
    for _offset, row in read_samples(samples_path, allow_partial=False):
        if row.elapsed_seconds < start_seconds:
            continue
        if end_seconds is not None and row.elapsed_seconds > end_seconds:
            break
        rows.append(row)
    return rows


def _maybe_swap_channels(
    channels: list[str], values: list[float], *, swap_af: bool
) -> tuple[list[str], list[float]]:
    if not swap_af:
        return channels, values
    try:
        idx_af7 = channels.index("AF7")
        idx_af8 = channels.index("AF8")
    except ValueError:
        return channels, values
    out_values = list(values)
    out_values[idx_af7], out_values[idx_af8] = out_values[idx_af8], out_values[idx_af7]
    return channels, out_values
