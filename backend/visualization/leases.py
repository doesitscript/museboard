"""Single-owner ResourceLeaseManager for direct outputs, replay, groups, and transforms.

Capability: visualization workspace (Phase 1, C2-C, C3-B, C3-C, C4-A).
Implements:
- 4-tuple (client_id, pane_id, subscription_key, acquisition_token) idempotency,
  409 payload-mismatch conflict, and 60 s released-token tombstone enforcement
  checked BEFORE upstream resource lookup.
- Direct-output lease acquisition on Live EEG, Replay, or Derived Transform outputs.
- Transform deduplication by canonical SharingKey with rollback on mid-creation
  failure and recursive teardown to 0 leases when consumers close.
- Coordinated PlaybackGroup loop_wrap & seek validation before mutation.
- Single active WebSocket per lease_id with exception-safe superseding & teardown.
"""

from __future__ import annotations

import asyncio
from collections.abc import Awaitable, Callable, Mapping
from contextlib import suppress
from dataclasses import dataclass, field
from time import monotonic
from typing import Literal
from uuid import uuid4

from pydantic import BaseModel, ValidationError

from backend.acquisition.service import AcquisitionService
from backend.capture.models import CaptureError
from backend.visualization.contracts import (
    ChannelProjectionSpec,
    DataEnvelope,
    EndEnvelope,
    SignalPayloadKind,
    SlotState,
    StatusEnvelope,
    StreamEnvelope,
    canonical_sha256,
)
from backend.visualization.event_bus import VisualizationEventBus
from backend.visualization.registry import (
    RegistryError,
    SourceProvider,
    SourceProviderDescriptor,
    SourceRegistry,
    TransformDefinition,
    TransformInputBinding,
    TransformInputSlotSpec,
    TransformRegistry,
    compute_sharing_key,
)
from backend.visualization.sources import (
    CaptureReplayInstance,
    PlaybackGroup,
    peek_capture_channels,
)
from backend.visualization.worker_pool import BoundedProcessorRunner, DspWorkerPool

TOMBSTONE_TTL_SEC = 60.0
LEASE_GRACE_SEC = 15.0
MAX_REPLAY_SPEED = 4.0

TupleKey = tuple[str, str, str, str]


class VizNotFoundError(LookupError):
    """Requested capture, stream, replay, group, or lease target was not found (404)."""


class VizValidationError(ValueError):
    """Requested parameters, channels, or transform graph are invalid (422)."""


class LeaseConflictError(RuntimeError):
    """409 Conflict with structured error code for C4-A token/version rules."""

    def __init__(self, code: str, detail: str) -> None:
        super().__init__(detail)
        self.code = code
        self.detail = detail


@dataclass
class OutputDescriptor:
    """Published stream output metadata for GET /sources and POST /leases."""

    stream_output_key: str
    resource_kind: Literal["live", "replay", "transform", "source_provider"]
    resource_id: str
    output_ids: dict[str, SignalPayloadKind]
    units_by_output: dict[str, str]
    channels: tuple[str, ...]
    label: str
    capture_id: str | None = None
    run_id: str | None = None
    transform_id: str | None = None
    transform_version: str | None = None
    sharing_key: str | None = None
    transform_params: dict[str, object] | None = None
    input_bindings: dict[str, dict[str, object]] | None = None
    sample_rate_hz: float = 256.0


@dataclass
class LeaseRecord:
    """Single active lease record owning one reference on one stream resource."""

    lease_id: str
    tuple_key: TupleKey | None
    payload_hash: str | None
    stream_output_key: str
    output_ids: tuple[str, ...]
    resource_kind: Literal["live", "replay", "transform", "source_provider"]
    resource_id: str
    is_internal: bool = False
    created_at: float = field(default_factory=monotonic)
    last_activity_at: float = field(default_factory=monotonic)
    active_ws_cancel: Callable[[], Awaitable[None]] | None = None


@dataclass
class ManagedSourceStream:
    """Active registered SourceProvider stream managed by single-owner leases (F17)."""

    stream_output_key: str
    source_kind: str
    version: str
    cancel_event: asyncio.Event
    task: asyncio.Task[None] | None = None


@dataclass
class ManagedTransform:
    """Active shared transform instance tracked by canonical SharingKey."""

    sharing_key: str
    stream_output_key: str
    transform_id: str
    transform_version: str
    output_ids: tuple[str, ...]
    runner: BoundedProcessorRunner
    upstream_keys: tuple[str, ...]
    internal_lease_ids: list[str] = field(default_factory=list)
    listener_handles: list[tuple[str, str]] = field(default_factory=list)


@dataclass(frozen=True)
class LeaseAcquisitionResult:
    """Returned on POST /leases, POST /replay, and POST /transforms/instances."""

    lease_id: str
    stream_output_key: str
    output_ids: tuple[str, ...]
    stream_epoch: int
    initial_slot_state: SlotState
    playback_id: str | None = None
    group_id: str | None = None
    instance_key: str | None = None


def _coerce_slot_state(raw: str) -> SlotState:
    if raw in {"warming_up", "gapped", "ended", "paused", "error"}:
        return raw  # type: ignore[return-value]
    return "warming_up"


class ResourceLeaseManager:
    """Owns active visualization leases, replays, playback groups, and transforms."""

    def __init__(  # noqa: PLR0913 -- Core visualization subsystems wired explicitly.
        self,
        *,
        acquisition: AcquisitionService,
        bus: VisualizationEventBus,
        source_registry: SourceRegistry,
        transform_registry: TransformRegistry,
        worker_pool: DspWorkerPool,
        tombstone_ttl_sec: float = TOMBSTONE_TTL_SEC,
        lease_grace_sec: float = LEASE_GRACE_SEC,
    ) -> None:
        self._acquisition = acquisition
        self._bus = bus
        self._source_registry = source_registry
        self._transform_registry = transform_registry
        self._worker_pool = worker_pool
        self._tombstone_ttl_sec = tombstone_ttl_sec
        self._lease_grace_sec = lease_grace_sec

        self._leases: dict[str, LeaseRecord] = {}
        self._tuple_to_lease: dict[TupleKey, str] = {}
        self._tombstones: dict[TupleKey, float] = {}
        self._replays: dict[str, CaptureReplayInstance] = {}
        self._groups: dict[str, PlaybackGroup] = {}
        self._source_streams: dict[str, ManagedSourceStream] = {}
        self._transforms: dict[str, ManagedTransform] = {}
        self._stream_to_transform: dict[str, str] = {}
        self._outputs: dict[str, OutputDescriptor] = {}
        self._reaper_task: asyncio.Task[None] | None = None

    @property
    def active_lease_count(self) -> int:
        return sum(1 for lease in self._leases.values() if not lease.is_internal)

    @property
    def total_lease_count(self) -> int:
        return len(self._leases)

    @property
    def active_replay_count(self) -> int:
        return len(self._replays)

    @property
    def active_transform_count(self) -> int:
        return len(self._transforms)

    def start_reaper(self) -> None:
        if self._reaper_task is None or self._reaper_task.done():
            self._reaper_task = asyncio.create_task(self._reaper_loop())

    async def close(self) -> None:
        if self._reaper_task is not None:
            self._reaper_task.cancel()
            await asyncio.gather(self._reaper_task, return_exceptions=True)
            self._reaper_task = None
        for lease_id in list(self._leases.keys()):
            await self.release_lease(lease_id)

    async def _reaper_loop(self) -> None:
        try:
            while True:
                await asyncio.sleep(max(1.0, min(5.0, self._lease_grace_sec / 2.0)))
                await self.reap_expired_leases()
        except asyncio.CancelledError:
            return

    async def reap_expired_leases(self) -> int:
        """Expire unattached external leases past grace window and prune tombstones."""
        now = monotonic()
        self._prune_tombstones(now)
        expired = [
            lease_id
            for lease_id, lease in self._leases.items()
            if not lease.is_internal
            and lease.active_ws_cancel is None
            and (now - lease.last_activity_at) > self._lease_grace_sec
        ]
        for lease_id in expired:
            await self.release_lease(lease_id)
        return len(expired)

    def _prune_tombstones(self, now: float) -> None:
        stale = [
            key for key, expires_at in self._tombstones.items() if expires_at <= now
        ]
        for key in stale:
            self._tombstones.pop(key, None)

    def _assert_not_tombstoned(self, tuple_key: TupleKey) -> None:
        """Check released-token tombstone BEFORE resolving or validating resources."""
        self._prune_tombstones(monotonic())
        if tuple_key in self._tombstones:
            raise LeaseConflictError(
                "acquisition_token_released",
                "This acquisition_token was already released and cannot be reused.",
            )

    def _check_tuple(
        self, tuple_key: TupleKey, payload_hash: str
    ) -> LeaseRecord | None:
        self._assert_not_tombstoned(tuple_key)
        existing_id = self._tuple_to_lease.get(tuple_key)
        if existing_id is None:
            return None
        existing = self._leases.get(existing_id)
        if existing is None:
            self._tuple_to_lease.pop(tuple_key, None)
            return None
        if existing.payload_hash != payload_hash:
            raise LeaseConflictError(
                "acquisition_token_payload_mismatch",
                "acquisition_token was already bound to a different request payload.",
            )
        existing.last_activity_at = monotonic()
        return existing

    def _resolve_output(self, stream_output_key: str) -> OutputDescriptor:
        if stream_output_key.startswith("live:"):
            run_id = stream_output_key.removeprefix("live:")
            current = self._acquisition.current_session()
            if current is None or current.id != run_id:
                raise VizNotFoundError(
                    f"Live stream {stream_output_key!r} is not active."
                )
            channels = self._bus.live_channels(run_id)
            return OutputDescriptor(
                stream_output_key=stream_output_key,
                resource_kind="live",
                resource_id=run_id,
                output_ids={"raw": "time_series"},
                units_by_output={"raw": "uV"},
                channels=channels,
                label=f"Live EEG ({run_id[:8]})",
                run_id=run_id,
            )
        desc = self._outputs.get(stream_output_key)
        if desc is None:
            raise VizNotFoundError(f"Unknown stream_output_key {stream_output_key!r}.")
        return desc

    def _validate_projection_for_output(
        self,
        descriptor: OutputDescriptor,
        output_id: str,
        projection: ChannelProjectionSpec,
    ) -> None:
        if output_id not in descriptor.output_ids:
            raise VizValidationError(
                f"Output {output_id!r} not offered by {descriptor.stream_output_key!r}."
            )
        if projection.channels != "ALL" and descriptor.channels:
            missing = [
                ch for ch in projection.channels if ch not in descriptor.channels
            ]
            if missing:
                raise VizValidationError(
                    f"Unknown channels {missing} for {descriptor.stream_output_key!r}."
                )

    def acquire_direct_lease(  # noqa: PLR0913 -- Matches POST /leases contract fields.
        self,
        *,
        client_id: str,
        pane_id: str,
        subscription_key: str,
        acquisition_token: str,
        stream_output_key: str,
        output_id: str,
        projection: ChannelProjectionSpec,
    ) -> LeaseAcquisitionResult:
        """Acquire an independent consumer lease on any active stream output."""
        tuple_key: TupleKey = (
            client_id,
            pane_id,
            subscription_key,
            acquisition_token,
        )
        self._assert_not_tombstoned(tuple_key)
        payload_hash = canonical_sha256(
            {
                "kind": "direct",
                "stream_output_key": stream_output_key,
                "output_id": output_id,
                "projection": projection.model_dump(mode="json"),
            }
        )
        existing = self._check_tuple(tuple_key, payload_hash)
        if existing is not None:
            topic = self._bus.topic(existing.stream_output_key)
            return LeaseAcquisitionResult(
                lease_id=existing.lease_id,
                stream_output_key=existing.stream_output_key,
                output_ids=existing.output_ids,
                stream_epoch=topic.stream_epoch,
                initial_slot_state=_coerce_slot_state(topic.slot_state),
            )

        descriptor = self._resolve_output(stream_output_key)
        self._validate_projection_for_output(descriptor, output_id, projection)
        topic = self._bus.topic(stream_output_key)
        lease = LeaseRecord(
            lease_id=uuid4().hex,
            tuple_key=tuple_key,
            payload_hash=payload_hash,
            stream_output_key=stream_output_key,
            output_ids=(output_id,),
            resource_kind=descriptor.resource_kind,
            resource_id=descriptor.resource_id,
        )
        self._leases[lease.lease_id] = lease
        self._tuple_to_lease[tuple_key] = lease.lease_id
        return LeaseAcquisitionResult(
            lease_id=lease.lease_id,
            stream_output_key=stream_output_key,
            output_ids=(output_id,),
            stream_epoch=topic.stream_epoch,
            initial_slot_state=_coerce_slot_state(topic.slot_state),
        )

    def acquire_source_lease(  # noqa: PLR0913 -- Matches registered source open contract (F17).
        self,
        *,
        client_id: str,
        pane_id: str,
        subscription_key: str,
        acquisition_token: str,
        source_kind: str,
        source_version: str | None = None,
        params: dict[str, object] | None = None,
        output_id: str = "raw",
        projection: ChannelProjectionSpec | None = None,
    ) -> LeaseAcquisitionResult:
        """Open or share a registered SourceProvider via SourceRegistry (F17)."""
        tuple_key: TupleKey = (
            client_id,
            pane_id,
            subscription_key,
            acquisition_token,
        )
        self._assert_not_tombstoned(tuple_key)

        try:
            provider = self._source_registry.get(source_kind, source_version)
        except RegistryError as error:
            raise VizValidationError(str(error)) from error

        try:
            validated_params = provider.params_model.model_validate(params or {})
        except ValidationError as error:
            raise VizValidationError(str(error)) from error

        normalized_params = validated_params.model_dump(mode="json")
        eff_projection = projection or ChannelProjectionSpec(
            channels="ALL", aggregationKind="multi_channel_independent"
        )
        payload_hash = canonical_sha256(
            {
                "kind": "source_provider",
                "source_kind": provider.source_kind,
                "source_version": provider.version,
                "params": normalized_params,
                "output_id": output_id,
                "projection": eff_projection.model_dump(mode="json"),
            }
        )
        existing = self._check_tuple(tuple_key, payload_hash)
        if existing is not None:
            topic = self._bus.topic(existing.stream_output_key)
            return LeaseAcquisitionResult(
                lease_id=existing.lease_id,
                stream_output_key=existing.stream_output_key,
                output_ids=existing.output_ids,
                stream_epoch=topic.stream_epoch,
                initial_slot_state=_coerce_slot_state(topic.slot_state),
            )

        desc = provider.describe()
        params_hash = canonical_sha256(normalized_params)[:16]
        stream_output_key = f"src:{provider.source_kind}:{params_hash}"
        if stream_output_key not in self._source_streams:
            self._start_source_stream(
                stream_output_key=stream_output_key,
                provider=provider,
                validated_params=validated_params,
                params_hash=params_hash,
                desc=desc,
            )

        descriptor = self._outputs[stream_output_key]
        self._validate_projection_for_output(descriptor, output_id, eff_projection)
        topic = self._bus.topic(stream_output_key)
        lease = LeaseRecord(
            lease_id=uuid4().hex,
            tuple_key=tuple_key,
            payload_hash=payload_hash,
            stream_output_key=stream_output_key,
            output_ids=(output_id,),
            resource_kind="source_provider",
            resource_id=stream_output_key,
        )
        self._leases[lease.lease_id] = lease
        self._tuple_to_lease[tuple_key] = lease.lease_id
        return LeaseAcquisitionResult(
            lease_id=lease.lease_id,
            stream_output_key=stream_output_key,
            output_ids=(output_id,),
            stream_epoch=topic.stream_epoch,
            initial_slot_state=_coerce_slot_state(topic.slot_state),
        )

    def _start_source_stream(  # noqa: PLR0913 -- Internal helper for F17 provider pump.
        self,
        *,
        stream_output_key: str,
        provider: SourceProvider,
        validated_params: object,
        params_hash: str,
        desc: SourceProviderDescriptor,
    ) -> None:
        cancel_event = asyncio.Event()
        stream_iter = provider.open_stream(validated_params, cancel_event)  # type: ignore[arg-type]
        topic = self._bus.topic(stream_output_key)

        async def _pump() -> None:
            try:
                async for envelope in stream_iter:
                    if cancel_event.is_set():
                        break
                    topic.publish(envelope)
            except asyncio.CancelledError:
                return
            finally:
                cancel_event.set()
                aclose = getattr(stream_iter, "aclose", None)
                if callable(aclose):
                    with suppress(Exception):
                        closing = aclose()
                        if asyncio.iscoroutine(closing):
                            await closing

        task = asyncio.create_task(
            _pump(), name=f"museboard-src-{provider.source_kind}"
        )
        self._source_streams[stream_output_key] = ManagedSourceStream(
            stream_output_key=stream_output_key,
            source_kind=provider.source_kind,
            version=provider.version,
            cancel_event=cancel_event,
            task=task,
        )
        self._outputs[stream_output_key] = OutputDescriptor(
            stream_output_key=stream_output_key,
            resource_kind="source_provider",
            resource_id=stream_output_key,
            output_ids={"raw": desc.output_kind},
            units_by_output={"raw": desc.units},
            channels=(),
            label=f"{desc.display_name} ({params_hash[:8]})",
            sample_rate_hz=desc.sample_rate_hz,
        )

    def _on_group_loop_wrap(self, group_id: str, member_loop_epoch: int) -> None:
        """Advance PlaybackGroup clock once and resynchronize all group members."""
        group = self._groups.get(group_id)
        if group is None or member_loop_epoch != group.loop_epoch:
            return
        group.loop_epoch += 1
        group.seek_to(0.0)
        for member_id in list(group.member_ids):
            member = self._replays.get(member_id)
            if member is not None:
                member.sync_from_group("loop_wrap", 0.0, reason="loop_wrap")

    def acquire_replay_lease(  # noqa: PLR0913 -- Matches POST /replay contract fields.
        self,
        *,
        client_id: str,
        pane_id: str,
        subscription_key: str,
        acquisition_token: str,
        capture_id: str,
        group_id: str | None = None,
        member_offset_sec: float = 0.0,
        start_seconds: float = 0.0,
        end_seconds: float | None = None,
        loop: bool = True,
        speed: float = 1.0,
    ) -> LeaseAcquisitionResult:
        """Create a CaptureReplayInstance (optionally joining a PlaybackGroup)."""
        tuple_key: TupleKey = (
            client_id,
            pane_id,
            subscription_key,
            acquisition_token,
        )
        self._assert_not_tombstoned(tuple_key)
        if speed <= 0.0 or speed > MAX_REPLAY_SPEED:
            raise VizValidationError("Replay speed must be in (0, 4.0].")
        if start_seconds < 0.0:
            raise VizValidationError("start_seconds must be >= 0.")
        if end_seconds is not None and end_seconds <= start_seconds:
            raise VizValidationError("end_seconds must exceed start_seconds.")

        payload_hash = canonical_sha256(
            {
                "kind": "replay",
                "capture_id": capture_id,
                "group_id": group_id,
                "member_offset_sec": member_offset_sec,
                "start_seconds": start_seconds,
                "end_seconds": end_seconds,
                "loop": loop,
                "speed": speed,
            }
        )
        existing = self._check_tuple(tuple_key, payload_hash)
        if existing is not None:
            replay = self._replays[existing.resource_id]
            topic = self._bus.topic(replay.stream_output_key)
            return LeaseAcquisitionResult(
                lease_id=existing.lease_id,
                stream_output_key=replay.stream_output_key,
                output_ids=("raw",),
                stream_epoch=replay.stream_epoch,
                initial_slot_state=_coerce_slot_state(topic.slot_state),
                playback_id=replay.playback_id,
                group_id=replay.group.group_id if replay.group else None,
            )

        try:
            capture = self._acquisition.captures.get(capture_id)
        except CaptureError as error:
            raise VizNotFoundError(str(error)) from error

        new_group: PlaybackGroup | None = None
        group: PlaybackGroup | None = None
        if group_id is not None:
            group = self._groups.get(group_id)
            if group is None:
                new_group = PlaybackGroup(group_id=group_id, loop=loop, speed=speed)
                group = new_group

        playback_id = uuid4().hex
        channels = peek_capture_channels(self._acquisition.captures, capture.id)
        replay = CaptureReplayInstance(
            playback_id=playback_id,
            capture_id=capture.id,
            captures=self._acquisition.captures,
            bus=self._bus,
            start_seconds=start_seconds,
            end_seconds=end_seconds,
            loop=loop,
            speed=speed,
            group=group,
            member_offset_sec=member_offset_sec,
            on_group_loop_wrap=self._on_group_loop_wrap,
        )
        # Register new group only after CaptureReplayInstance construction succeeds.
        if new_group is not None and group_id is not None:
            self._groups[group_id] = new_group
        if group is not None:
            group.member_ids.add(playback_id)
        self._replays[playback_id] = replay
        self._outputs[replay.stream_output_key] = OutputDescriptor(
            stream_output_key=replay.stream_output_key,
            resource_kind="replay",
            resource_id=playback_id,
            output_ids={"raw": "time_series"},
            units_by_output={"raw": "uV"},
            channels=channels,
            label=f"Replay {capture.id[:8]}",
            capture_id=capture.id,
        )
        topic = self._bus.topic(replay.stream_output_key)
        topic.stream_epoch = replay.stream_epoch
        replay.start()

        lease = LeaseRecord(
            lease_id=uuid4().hex,
            tuple_key=tuple_key,
            payload_hash=payload_hash,
            stream_output_key=replay.stream_output_key,
            output_ids=("raw",),
            resource_kind="replay",
            resource_id=playback_id,
        )
        self._leases[lease.lease_id] = lease
        self._tuple_to_lease[tuple_key] = lease.lease_id
        return LeaseAcquisitionResult(
            lease_id=lease.lease_id,
            stream_output_key=replay.stream_output_key,
            output_ids=("raw",),
            stream_epoch=replay.stream_epoch,
            initial_slot_state=_coerce_slot_state(topic.slot_state),
            playback_id=playback_id,
            group_id=group.group_id if group else None,
        )

    def update_replay(
        self,
        playback_or_group_id: str,
        *,
        action: str,
        at_seconds: float | None = None,
        loop: bool | None = None,
        speed: float | None = None,
    ) -> dict[str, object]:
        """Control an individual CaptureReplayInstance or a whole PlaybackGroup."""
        if speed is not None and (speed <= 0.0 or speed > MAX_REPLAY_SPEED):
            raise VizValidationError("Replay speed must be in (0, 4.0].")
        if at_seconds is not None and at_seconds < 0.0:
            raise VizValidationError("Seek position must be >= 0.")

        if playback_or_group_id in self._groups:
            if action == "unlink":
                raise VizValidationError("unlink applies to a member playback_id only.")
            return self._update_group(
                self._groups[playback_or_group_id],
                action=action,
                at_seconds=at_seconds,
                loop=loop,
                speed=speed,
            )

        replay = self._replays.get(playback_or_group_id)
        if replay is None:
            raise VizNotFoundError(
                f"Unknown playback or group id {playback_or_group_id!r}."
            )
        if replay.group is not None and action != "unlink":
            raise VizValidationError(
                f"Playback {replay.playback_id!r} belongs to group "
                f"{replay.group.group_id!r}; control the group or unlink first."
            )
        if (
            action == "seek"
            and at_seconds is not None
            and replay.duration_sec > 0.0
            and at_seconds > replay.duration_sec
        ):
            raise VizValidationError("Seek position exceeds capture duration.")

        former_group = replay.group
        replay.apply_control(
            action=action, at_seconds=at_seconds, loop=loop, speed=speed
        )
        if former_group is not None and not former_group.member_ids:
            self._groups.pop(former_group.group_id, None)
        return {
            "id": replay.playback_id,
            "kind": "playback",
            "stream_epoch": replay.stream_epoch,
            "paused": replay.effective_paused,
            "loop": replay.effective_loop,
            "speed": replay.effective_speed,
            "position_seconds": replay.position_sec,
            "group_id": replay.group.group_id if replay.group else None,
        }

    def _validate_group_seek_target(
        self, group: PlaybackGroup, action: str, at_seconds: float | None
    ) -> float | None:
        if action not in {"seek", "restart"}:
            return None
        target = 0.0 if action == "restart" or at_seconds is None else at_seconds
        for member_id in list(group.member_ids):
            member = self._replays.get(member_id)
            if (
                member is not None
                and member.duration_sec > 0.0
                and (target + member.member_offset_sec) > member.duration_sec
            ):
                raise VizValidationError(
                    "Group seek exceeds a member capture duration."
                )
        return target

    def _update_group(
        self,
        group: PlaybackGroup,
        *,
        action: str,
        at_seconds: float | None,
        loop: bool | None,
        speed: float | None,
    ) -> dict[str, object]:
        target = self._validate_group_seek_target(group, action, at_seconds)
        if loop is not None:
            group.loop = loop
        if speed is not None:
            group.set_speed(speed)
        if action == "pause":
            group.set_paused(True)
        elif action == "play":
            group.set_paused(False)
        elif target is not None:
            group.seek_to(target)

        sync_target = group.current_position_sec() if action == "restart" else target
        for member_id in list(group.member_ids):
            member = self._replays.get(member_id)
            if member is not None:
                member.sync_from_group(action, sync_target)
        return {
            "id": group.group_id,
            "kind": "group",
            "stream_epoch": group.stream_epoch,
            "paused": group.paused,
            "loop": group.loop,
            "speed": group.speed,
            "position_seconds": group.current_position_sec(),
            "member_ids": sorted(group.member_ids),
        }

    def acquire_transform_lease(  # noqa: PLR0913 -- Matches POST /transforms/instances.
        self,
        *,
        client_id: str,
        pane_id: str,
        subscription_key: str,
        acquisition_token: str,
        transform_id: str,
        transform_version: str,
        input_bindings: dict[str, TransformInputBinding],
        params: dict[str, object],
    ) -> LeaseAcquisitionResult:
        """Acquire or share a registered TransformInstance by canonical SharingKey."""
        tuple_key: TupleKey = (
            client_id,
            pane_id,
            subscription_key,
            acquisition_token,
        )
        # Tombstone check MUST precede upstream/param resolution (C4-A).
        self._assert_not_tombstoned(tuple_key)

        try:
            definition = self._transform_registry.get(transform_id, transform_version)
        except RegistryError as error:
            raise VizValidationError(str(error)) from error

        effective_params = dict(params)
        if (
            transform_id == "dual_delta"
            and effective_params.get("baseline_policy") == "fixed_range_mean"
            and not effective_params.get("baseline_capture_id")
            and "slotA" in input_bindings
        ):
            slot_a_desc = self._outputs.get(input_bindings["slotA"].stream_output_key)
            if slot_a_desc is not None and slot_a_desc.capture_id is not None:
                effective_params["baseline_capture_id"] = slot_a_desc.capture_id
                replay_a = self._replays.get(slot_a_desc.resource_id)
                if replay_a is not None:
                    if effective_params.get("baseline_start_sec") is None:
                        effective_params["baseline_start_sec"] = replay_a.start_seconds
                    if (
                        effective_params.get("baseline_end_sec") is None
                        and replay_a.end_seconds is not None
                    ):
                        effective_params["baseline_end_sec"] = replay_a.end_seconds

        try:
            validated_params = definition.params_model.model_validate(effective_params)
        except ValidationError as error:
            raise VizValidationError(str(error)) from error

        normalized_params = validated_params.model_dump(mode="json")
        self._validate_transform_inputs(definition.input_slots, input_bindings)

        sharing_key = compute_sharing_key(
            transform_id=transform_id,
            transform_version=transform_version,
            input_bindings=input_bindings,
            normalized_params=normalized_params,
        )
        payload_hash = canonical_sha256(
            {"kind": "transform", "sharing_key": sharing_key}
        )
        existing = self._check_tuple(tuple_key, payload_hash)
        if existing is not None:
            managed = self._transforms[existing.resource_id]
            topic = self._bus.topic(managed.stream_output_key)
            return LeaseAcquisitionResult(
                lease_id=existing.lease_id,
                stream_output_key=managed.stream_output_key,
                output_ids=managed.output_ids,
                stream_epoch=topic.stream_epoch,
                initial_slot_state=_coerce_slot_state(topic.slot_state),
                instance_key=managed.sharing_key,
            )

        managed = self._transforms.get(sharing_key)
        if managed is None:
            managed = self._create_managed_transform(
                sharing_key=sharing_key,
                definition=definition,
                validated_params=validated_params,
                normalized_params=normalized_params,
                input_bindings=input_bindings,
            )

        topic = self._bus.topic(managed.stream_output_key)
        lease = LeaseRecord(
            lease_id=uuid4().hex,
            tuple_key=tuple_key,
            payload_hash=payload_hash,
            stream_output_key=managed.stream_output_key,
            output_ids=managed.output_ids,
            resource_kind="transform",
            resource_id=managed.sharing_key,
        )
        self._leases[lease.lease_id] = lease
        self._tuple_to_lease[tuple_key] = lease.lease_id
        return LeaseAcquisitionResult(
            lease_id=lease.lease_id,
            stream_output_key=managed.stream_output_key,
            output_ids=managed.output_ids,
            stream_epoch=topic.stream_epoch,
            initial_slot_state=_coerce_slot_state(topic.slot_state),
            instance_key=managed.sharing_key,
        )

    def _validate_transform_inputs(
        self,
        slot_specs: Mapping[str, TransformInputSlotSpec],
        input_bindings: dict[str, TransformInputBinding],
    ) -> None:
        extra_slots = sorted(set(input_bindings) - set(slot_specs))
        if extra_slots:
            raise VizValidationError(f"Unknown transform input slot(s): {extra_slots}.")
        for slot_id, spec in slot_specs.items():
            binding = input_bindings.get(slot_id)
            if binding is None:
                if spec.required:
                    raise VizValidationError(
                        f"Missing required input slot {slot_id!r}."
                    )
                continue
            descriptor = self._resolve_output(binding.stream_output_key)
            self._validate_projection_for_output(
                descriptor, binding.output_id, binding.projection
            )
            kind = descriptor.output_ids[binding.output_id]
            units = descriptor.units_by_output[binding.output_id]
            if kind not in spec.accepted_kinds:
                raise VizValidationError(
                    f"Slot {slot_id!r} requires {spec.accepted_kinds}, got {kind!r}."
                )
            if units not in spec.accepted_units:
                raise VizValidationError(
                    f"Slot {slot_id!r} needs {spec.accepted_units}, got {units!r}."
                )
        if "slotA" in input_bindings and "slotB" in input_bindings:
            desc_a = self._resolve_output(input_bindings["slotA"].stream_output_key)
            desc_b = self._resolve_output(input_bindings["slotB"].stream_output_key)
            if abs(desc_a.sample_rate_hz - desc_b.sample_rate_hz) > 1e-6:  # noqa: PLR2004
                raise VizValidationError(
                    f"Mismatched sample rates: slotA={desc_a.sample_rate_hz} Hz, "
                    f"slotB={desc_b.sample_rate_hz} Hz."
                )

    def _slot_label_for_binding(self, binding: TransformInputBinding) -> str:
        upstream = self._resolve_output(binding.stream_output_key)
        names = (
            upstream.channels
            if binding.projection.channels == "ALL"
            else binding.projection.channels
        )
        if not names:
            return "signal"
        return names[0] if len(names) == 1 else f"mean({','.join(names)})"

    def _derive_output_channels(
        self, input_bindings: dict[str, TransformInputBinding]
    ) -> tuple[str, ...]:
        """Compute declared output channel IDs from the input projection(s)."""
        if "slotA" in input_bindings and "slotB" in input_bindings:
            label_a = self._slot_label_for_binding(input_bindings["slotA"])
            label_b = self._slot_label_for_binding(input_bindings["slotB"])
            return (f"{label_b}-{label_a}",)
        primary = input_bindings.get("signal") or next(iter(input_bindings.values()))
        upstream = self._resolve_output(primary.stream_output_key)
        names = (
            upstream.channels
            if primary.projection.channels == "ALL"
            else primary.projection.channels
        )
        kind = primary.projection.aggregationKind
        if kind == "pre_fft_waveform_mean":
            return (f"waveform_mix_mean({','.join(names)})",)
        if kind == "post_fft_power_mean":
            return (f"spectral_power_mean({','.join(names)})",)
        return tuple(names)

    def _derive_output_sample_rate(
        self, input_bindings: dict[str, TransformInputBinding]
    ) -> float:
        """C23-B/F28: Propagate truthful input sample rate onto derived outputs."""
        primary = (
            input_bindings.get("slotA")
            or input_bindings.get("signal")
            or next(iter(input_bindings.values()))
        )
        upstream = self._resolve_output(primary.stream_output_key)
        return float(upstream.sample_rate_hz)

    def _create_managed_transform(
        self,
        *,
        sharing_key: str,
        definition: TransformDefinition,
        validated_params: BaseModel,
        normalized_params: dict[str, object],
        input_bindings: dict[str, TransformInputBinding],
    ) -> ManagedTransform:
        stream_output_key = f"tx:{sharing_key[:16]}"
        upstream_keys = tuple(
            binding.stream_output_key for binding in input_bindings.values()
        )
        if self._creates_cycle(stream_output_key, upstream_keys):
            raise VizValidationError("Cyclic transform dependency graph rejected.")

        projections = {
            slot: binding.projection for slot, binding in input_bindings.items()
        }
        output_ids = tuple(definition.output_schemas.keys())
        processor = definition.create_processor(
            validated_params,
            projections,
            stream_output_key=stream_output_key,
            input_output_keys=upstream_keys,
            params_hash=canonical_sha256(normalized_params),
        )
        topic = self._bus.topic(stream_output_key)
        runner = BoundedProcessorRunner(
            stream_output_key=stream_output_key,
            output_ids=output_ids,
            processor=processor,
            pool=self._worker_pool,
            publish=topic.publish,
        )
        managed = ManagedTransform(
            sharing_key=sharing_key,
            stream_output_key=stream_output_key,
            transform_id=definition.transform_id,
            transform_version=definition.version,
            output_ids=output_ids,
            runner=runner,
            upstream_keys=upstream_keys,
        )
        try:
            for slot_id, binding in input_bindings.items():
                upstream_desc = self._resolve_output(binding.stream_output_key)
                internal_lease = LeaseRecord(
                    lease_id=f"int-{uuid4().hex}",
                    tuple_key=None,
                    payload_hash=None,
                    stream_output_key=binding.stream_output_key,
                    output_ids=(binding.output_id,),
                    resource_kind=upstream_desc.resource_kind,
                    resource_id=upstream_desc.resource_id,
                    is_internal=True,
                )
                self._leases[internal_lease.lease_id] = internal_lease
                managed.internal_lease_ids.append(internal_lease.lease_id)

                upstream_topic = self._bus.topic(binding.stream_output_key)
                runner.dependency_epochs[slot_id] = upstream_topic.stream_epoch
                listener_id = upstream_topic.add_internal_listener(
                    self._make_transform_listener(slot_id, binding.output_id, runner)
                )
                managed.listener_handles.append(
                    (binding.stream_output_key, listener_id)
                )
            out_channels = self._derive_output_channels(input_bindings)
        except Exception:
            for upstream_key, listener_id in managed.listener_handles:
                if self._bus.has_topic(upstream_key):
                    self._bus.topic(upstream_key).remove_internal_listener(listener_id)
            for internal_id in managed.internal_lease_ids:
                self._leases.pop(internal_id, None)
            runner.close()
            self._bus.remove_topic(stream_output_key)
            raise

        out_sample_rate = self._derive_output_sample_rate(input_bindings)
        self._transforms[sharing_key] = managed
        self._stream_to_transform[stream_output_key] = sharing_key
        self._outputs[stream_output_key] = OutputDescriptor(
            stream_output_key=stream_output_key,
            resource_kind="transform",
            resource_id=sharing_key,
            output_ids={
                out_id: schema.payload_kind
                for out_id, schema in definition.output_schemas.items()
            },
            units_by_output={
                out_id: schema.units
                for out_id, schema in definition.output_schemas.items()
            },
            channels=out_channels,
            sample_rate_hz=out_sample_rate,
            label=f"{definition.transform_id}@{definition.version} ({sharing_key[:8]})",
            transform_id=definition.transform_id,
            transform_version=definition.version,
            sharing_key=sharing_key,
            transform_params=dict(normalized_params),
            input_bindings={
                slot_id: {
                    "stream_output_key": binding.stream_output_key,
                    "output_id": binding.output_id,
                    "projection": binding.projection.model_dump(mode="json"),
                }
                for slot_id, binding in input_bindings.items()
            },
        )
        return managed

    @staticmethod
    def _make_transform_listener(
        slot: str, out_id: str, target: BoundedProcessorRunner
    ) -> Callable[[StreamEnvelope], None]:
        def _handle(env: StreamEnvelope) -> None:
            if (
                isinstance(env, DataEnvelope | StatusEnvelope)
                and env.outputId != out_id
            ):
                return
            target.on_upstream_envelope(slot, env)

        return _handle

    def _creates_cycle(
        self, candidate_key: str, upstream_keys: tuple[str, ...]
    ) -> bool:
        visited: set[str] = set()
        stack = list(upstream_keys)
        while stack:
            current = stack.pop()
            if current == candidate_key:
                return True
            if current in visited:
                continue
            visited.add(current)
            tx_key = self._stream_to_transform.get(current)
            if tx_key is not None and tx_key in self._transforms:
                stack.extend(self._transforms[tx_key].upstream_keys)
        return False

    def get_lease(self, lease_id: str) -> LeaseRecord | None:
        return self._leases.get(lease_id)

    async def attach_websocket(
        self,
        lease_id: str,
        stream_output_key: str,
        requested_outputs: tuple[str, ...],
        cancel_callback: Callable[[], Awaitable[None]],
    ) -> tuple[LeaseRecord, int, SlotState]:
        """Bind a WS to an active lease, superseding any prior WS cleanly."""
        lease = self._leases.get(lease_id)
        if lease is None or lease.is_internal:
            raise VizNotFoundError("Unknown or expired lease_id.")
        if lease.stream_output_key != stream_output_key:
            raise VizValidationError("lease_id does not belong to stream_output_key.")
        if requested_outputs:
            unknown = [o for o in requested_outputs if o not in lease.output_ids]
            if unknown:
                raise VizValidationError(f"Outputs {unknown} not permitted by lease.")
        prior_cancel = lease.active_ws_cancel
        lease.active_ws_cancel = cancel_callback
        lease.last_activity_at = monotonic()
        if prior_cancel is not None:
            with suppress(Exception):
                await prior_cancel()
        topic = self._bus.topic(stream_output_key)
        return lease, topic.stream_epoch, _coerce_slot_state(topic.slot_state)

    def detach_websocket(
        self, lease_id: str, cancel_callback: Callable[[], Awaitable[None]]
    ) -> None:
        lease = self._leases.get(lease_id)
        if lease is not None and lease.active_ws_cancel is cancel_callback:
            lease.active_ws_cancel = None
            lease.last_activity_at = monotonic()

    async def release_lease(self, lease_id: str) -> None:
        """Idempotently release lease_id and tear down unreferenced resources."""
        lease = self._leases.pop(lease_id, None)
        if lease is None:
            return
        if lease.tuple_key is not None:
            self._tuple_to_lease.pop(lease.tuple_key, None)
            self._tombstones[lease.tuple_key] = monotonic() + self._tombstone_ttl_sec
        if lease.active_ws_cancel is not None:
            cancel_fn = lease.active_ws_cancel
            lease.active_ws_cancel = None
            with suppress(Exception):
                await cancel_fn()

        still_referenced = any(
            other.resource_kind == lease.resource_kind
            and other.resource_id == lease.resource_id
            for other in self._leases.values()
        )
        if still_referenced:
            return

        if lease.resource_kind == "replay":
            replay = self._replays.pop(lease.resource_id, None)
            if replay is not None:
                group = replay.group
                await replay.stop()
                self._outputs.pop(replay.stream_output_key, None)
                self._bus.remove_topic(replay.stream_output_key)
                if group is not None and not group.member_ids:
                    self._groups.pop(group.group_id, None)
        elif lease.resource_kind == "transform":
            await self._teardown_transform(lease.resource_id)
        elif lease.resource_kind == "source_provider":
            await self._teardown_source_stream(lease.resource_id)

    async def _teardown_source_stream(self, stream_output_key: str) -> None:
        managed_src = self._source_streams.pop(stream_output_key, None)
        if managed_src is None:
            return
        managed_src.cancel_event.set()
        if managed_src.task is not None and not managed_src.task.done():
            managed_src.task.cancel()
            await asyncio.gather(managed_src.task, return_exceptions=True)
        self._outputs.pop(managed_src.stream_output_key, None)
        self._bus.remove_topic(managed_src.stream_output_key)

    async def _teardown_transform(self, sharing_key: str) -> None:
        managed = self._transforms.pop(sharing_key, None)
        if managed is None:
            return
        self._stream_to_transform.pop(managed.stream_output_key, None)
        self._outputs.pop(managed.stream_output_key, None)
        for upstream_key, listener_id in managed.listener_handles:
            if self._bus.has_topic(upstream_key):
                self._bus.topic(upstream_key).remove_internal_listener(listener_id)
        managed.runner.close()
        if self._bus.has_topic(managed.stream_output_key):
            topic = self._bus.topic(managed.stream_output_key)
            topic.publish(
                EndEnvelope(
                    streamOutputKey=managed.stream_output_key,
                    streamEpoch=managed.runner.processor_epoch,
                    reason="transform_closed",
                )
            )
            self._bus.remove_topic(managed.stream_output_key)
        for internal_id in managed.internal_lease_ids:
            await self.release_lease(internal_id)

    def _capture_marker_ranges(self, capture_id: str) -> list[dict[str, object]]:
        markers = self._acquisition.captures.store.markers(capture_id)
        starts: dict[str, tuple[float, str, int]] = {}
        ends: dict[str, tuple[float, int]] = {}
        for marker in markers:
            if marker.range_id is None:
                continue
            if marker.kind == "range_start":
                starts[marker.range_id] = (
                    float(marker.at_seconds),
                    marker.label,
                    marker.revision,
                )
            elif marker.kind == "range_end":
                ends[marker.range_id] = (float(marker.at_seconds), marker.revision)
        ranges: list[dict[str, object]] = []
        for range_id, (start_sec, label, start_rev) in starts.items():
            end_pair = ends.get(range_id)
            ranges.append(
                {
                    "range_id": range_id,
                    "label": label,
                    "start_seconds": start_sec,
                    "end_seconds": end_pair[0] if end_pair is not None else None,
                    "revision": max(start_rev, end_pair[1] if end_pair else start_rev),
                }
            )
        return ranges

    def list_available_sources(self) -> dict[str, object]:
        """Build GET /api/visualization/sources inventory of available streams."""
        current = self._acquisition.current_session()
        live_info = None
        if current is not None:
            live_key = f"live:{current.id}"
            live_info = {
                "run_id": current.id,
                "stream_output_key": live_key,
                "output_id": "raw",
                "payload_kind": "time_series",
                "units": "uV",
                "channels": list(self._bus.live_channels(current.id)),
            }
        captures = [
            {
                "capture_id": cap.id,
                "status": cap.status,
                "sample_count": cap.sample_count,
                "elapsed_seconds": cap.elapsed_seconds,
                "started_at": cap.started_at.isoformat(),
                "mode": cap.mode,
                "marker_ranges": self._capture_marker_ranges(cap.id),
            }
            for cap in self._acquisition.captures.list()
        ]
        groups = [
            {
                "group_id": grp.group_id,
                "loop": grp.loop,
                "speed": grp.speed,
                "paused": grp.paused,
                "stream_epoch": grp.stream_epoch,
                "position_seconds": grp.current_position_sec(),
                "member_ids": sorted(grp.member_ids),
            }
            for grp in self._groups.values()
        ]
        active_outputs = []
        for desc in self._outputs.values():
            replay_obj = (
                self._replays.get(desc.resource_id)
                if desc.resource_kind == "replay"
                else None
            )
            active_outputs.append(
                {
                    "stream_output_key": desc.stream_output_key,
                    "resource_kind": desc.resource_kind,
                    "label": desc.label,
                    "output_ids": desc.output_ids,
                    "units_by_output": desc.units_by_output,
                    "channels": list(desc.channels),
                    "capture_id": desc.capture_id,
                    "transform_id": desc.transform_id,
                    "transform_version": desc.transform_version,
                    "transform_params": desc.transform_params,
                    "input_bindings": desc.input_bindings,
                    "start_seconds": (
                        replay_obj.start_seconds if replay_obj is not None else None
                    ),
                    "end_seconds": (
                        replay_obj.end_seconds if replay_obj is not None else None
                    ),
                    "loop": (
                        replay_obj.effective_loop if replay_obj is not None else None
                    ),
                    "speed": (
                        replay_obj.effective_speed if replay_obj is not None else None
                    ),
                    "group_id": (
                        replay_obj.group.group_id
                        if replay_obj is not None and replay_obj.group is not None
                        else None
                    ),
                    "member_offset_sec": (
                        replay_obj.member_offset_sec if replay_obj is not None else None
                    ),
                }
            )
        providers = [
            {
                "source_kind": p.source_kind,
                "version": p.version,
                "display_name": p.display_name,
                "output_kind": p.output_kind,
                "units": p.units,
            }
            for p in self._source_registry.list_descriptors()
        ]
        return {
            "live": live_info,
            "captures": captures,
            "playback_groups": groups,
            "active_outputs": active_outputs,
            "providers": providers,
        }

    def initial_handshake_envelope(
        self, stream_output_key: str, output_id: str
    ) -> StatusEnvelope:
        """Build the initial status envelope sent before data on WS connect."""
        topic = self._bus.topic(stream_output_key)
        return StatusEnvelope(
            streamOutputKey=stream_output_key,
            streamEpoch=topic.stream_epoch,
            outputId=output_id,
            scope="upstream_stream",
            slotState=_coerce_slot_state(topic.slot_state),
            reason="ws_handshake",
        )
