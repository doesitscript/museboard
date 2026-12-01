/**
 * Runtime decoders for visualization REST replies (M3).
 */

import type {
  AcquireLeaseReply,
  CreateReplayReply,
  CreateTransformReply,
  RegisteredTransformDescriptor,
  UpdateReplayReply,
  VisualizationSourcesInventory,
  VisualizationStatusReply,
} from "./experiment-contracts";
import {
  asBool,
  asEnum,
  asFinite,
  asInt,
  asObj,
  asOptStr,
  asPosFinite,
  asStr,
  asStringArray,
} from "./decode-primitives";

const SLOT_STATES = [
  "warming_up",
  "gapped",
  "ended",
  "paused",
  "error",
] as const;

export function decodeVisualizationStatus(
  raw: unknown,
): VisualizationStatusReply {
  const o = asObj(raw, "VisualizationStatusReply");
  return {
    enabled: asBool(o.enabled, "enabled"),
    live_run_id: asOptStr(o.live_run_id, "live_run_id"),
    capture_count: asInt(o.capture_count, "capture_count"),
    active_leases: asInt(o.active_leases, "active_leases"),
    active_replays: asInt(o.active_replays, "active_replays"),
    active_transforms: asInt(o.active_transforms, "active_transforms"),
  };
}

export function decodeAcquireLeaseReply(raw: unknown): AcquireLeaseReply {
  const o = asObj(raw, "AcquireLeaseReply");
  return {
    lease_id: asStr(o.lease_id, "lease_id"),
    stream_output_key: asStr(o.stream_output_key, "stream_output_key"),
    output_id: asStr(o.output_id, "output_id"),
    stream_epoch: asInt(o.stream_epoch, "stream_epoch"),
    initial_slot_state: asEnum(
      o.initial_slot_state,
      SLOT_STATES,
      "initial_slot_state",
    ),
  };
}

export function decodeCreateReplayReply(raw: unknown): CreateReplayReply {
  const o = asObj(raw, "CreateReplayReply");
  return {
    playback_id: asStr(o.playback_id, "playback_id"),
    group_id: asOptStr(o.group_id, "group_id"),
    stream_output_key: asStr(o.stream_output_key, "stream_output_key"),
    stream_epoch: asInt(o.stream_epoch, "stream_epoch"),
    lease_id: asStr(o.lease_id, "lease_id"),
  };
}

export function decodeUpdateReplayReply(raw: unknown): UpdateReplayReply {
  const o = asObj(raw, "UpdateReplayReply");
  return {
    id: asStr(o.id, "id"),
    kind: asEnum(o.kind, ["playback", "group"] as const, "kind"),
    stream_epoch: asInt(o.stream_epoch, "stream_epoch"),
    paused: asBool(o.paused, "paused"),
    loop: asBool(o.loop, "loop"),
    speed: asPosFinite(o.speed, "speed"),
    position_seconds: asFinite(o.position_seconds, "position_seconds"),
    group_id: asOptStr(o.group_id, "group_id"),
    member_ids:
      o.member_ids === null || o.member_ids === undefined
        ? null
        : asStringArray(o.member_ids, "member_ids"),
  };
}

export function decodeCreateTransformReply(raw: unknown): CreateTransformReply {
  const o = asObj(raw, "CreateTransformReply");
  return {
    instance_key: asStr(o.instance_key, "instance_key"),
    stream_output_key: asStr(o.stream_output_key, "stream_output_key"),
    output_ids: asStringArray(o.output_ids, "output_ids"),
    stream_epoch: asInt(o.stream_epoch, "stream_epoch"),
    lease_id: asStr(o.lease_id, "lease_id"),
  };
}

export function decodeVisualizationSources(
  raw: unknown,
): VisualizationSourcesInventory {
  const o = asObj(raw, "VisualizationSourcesInventory");
  if (
    !Array.isArray(o.captures) ||
    !Array.isArray(o.playback_groups) ||
    !Array.isArray(o.active_outputs)
  ) {
    throw new Error("Invalid VisualizationSourcesInventory arrays");
  }
  return o as unknown as VisualizationSourcesInventory;
}

export function decodeTransformDescriptors(
  raw: unknown,
): readonly RegisteredTransformDescriptor[] {
  if (!Array.isArray(raw)) {
    throw new Error("Expected array for RegisteredTransformDescriptor[]");
  }
  return raw.map((item, idx) => {
    const o = asObj(item, `transforms[${String(idx)}]`);
    asStr(o.transform_id, "transform_id");
    asStr(o.version, "version");
    return o as unknown as RegisteredTransformDescriptor;
  });
}
