/**
 * Runtime decoders for saved visualization experiment summaries, specs, and records (H8).
 */

import type {
  ChannelAggregationKind,
  ChannelProjectionSpec,
  ExperimentPaneSpec,
  ExperimentRecord,
  ExperimentSpec,
  ExperimentSummary,
  LocalPlaybackSpec,
  LogicalInputRef,
  LogicalPlaybackGroupSpec,
  LogicalSourceSpec,
  LogicalTransformSpec,
} from "./contracts";
import {
  asBool,
  asEnum,
  asFinite,
  asInt,
  asNonNegFinite,
  asObj,
  asOptFinite,
  asOptInt,
  asOptStr,
  asPosFinite,
  asStr,
  asStringArray,
  assertRecursiveFinite,
} from "./decode-primitives";

const AGGREGATIONS: readonly ChannelAggregationKind[] = [
  "single_channel",
  "multi_channel_independent",
  "pre_fft_waveform_mean",
  "post_fft_power_mean",
];

function decodeProjection(raw: unknown, label: string): ChannelProjectionSpec {
  const o = asObj(raw, label);
  const aggregationKind = asEnum(
    o.aggregationKind,
    AGGREGATIONS,
    `${label}.aggregationKind`,
  );
  const channels =
    o.channels === "ALL"
      ? "ALL"
      : asStringArray(o.channels, `${label}.channels`);
  if (channels !== "ALL" && channels.length === 0) {
    throw new Error(`${label}.channels must be nonempty`);
  }
  if (aggregationKind === "single_channel") {
    if (channels === "ALL" || channels.length !== 1) {
      throw new Error(`${label}: single_channel requires exactly one channel`);
    }
  }
  return { channels, aggregationKind };
}

function decodeInputRef(raw: unknown, label: string): LogicalInputRef {
  const o = asObj(raw, label);
  return {
    refKind: asEnum(
      o.refKind,
      ["source", "transform"] as const,
      `${label}.refKind`,
    ),
    logicalId: asStr(o.logicalId, `${label}.logicalId`),
    outputId: asStr(o.outputId, `${label}.outputId`),
    projection: decodeProjection(o.projection, `${label}.projection`),
  };
}

function decodeLogicalSource(raw: unknown, idx: number): LogicalSourceSpec {
  const label = `logicalSources[${String(idx)}]`;
  const o = asObj(raw, label);
  const loop =
    o.loop === undefined || o.loop === null
      ? null
      : asBool(o.loop, `${label}.loop`);
  const speed =
    o.speed === undefined || o.speed === null
      ? null
      : asPosFinite(o.speed, `${label}.speed`);
  if (speed !== null && speed > 4.0) {
    throw new Error(`${label}.speed must be <= 4.0`);
  }
  return {
    logicalId: asStr(o.logicalId, `${label}.logicalId`),
    kind: asEnum(o.kind, ["live", "capture"] as const, `${label}.kind`),
    captureId: asOptStr(o.captureId, `${label}.captureId`),
    startSeconds: asOptFinite(o.startSeconds, `${label}.startSeconds`),
    endSeconds: asOptFinite(o.endSeconds, `${label}.endSeconds`),
    ...(loop !== null ? { loop } : {}),
    ...(speed !== null ? { speed } : {}),
    markerRangeId: asOptStr(o.markerRangeId, `${label}.markerRangeId`),
    markerRevisionSnapshot: asOptInt(
      o.markerRevisionSnapshot,
      `${label}.markerRevisionSnapshot`,
      0,
    ),
  };
}

function decodePlaybackGroup(
  raw: unknown,
  idx: number,
): LogicalPlaybackGroupSpec {
  const label = `logicalPlaybackGroups[${String(idx)}]`;
  const o = asObj(raw, label);
  if (!Array.isArray(o.members)) {
    throw new Error(`Expected array for ${label}.members`);
  }
  const speed = asPosFinite(o.speed, `${label}.speed`);
  if (speed > 4.0) throw new Error(`${label}.speed must be <= 4.0`);
  return {
    logicalGroupId: asStr(o.logicalGroupId, `${label}.logicalGroupId`),
    loop: asBool(o.loop, `${label}.loop`),
    speed,
    members: o.members.map((m, mIdx) => {
      const mo = asObj(m, `${label}.members[${String(mIdx)}]`);
      return {
        logicalSourceId: asStr(mo.logicalSourceId, "logicalSourceId"),
        memberOffsetSec: asFinite(mo.memberOffsetSec ?? 0, "memberOffsetSec"),
        syncAnchorMarkerId: asOptStr(
          mo.syncAnchorMarkerId,
          "syncAnchorMarkerId",
        ),
        syncAnchorRevision: asOptInt(
          mo.syncAnchorRevision,
          "syncAnchorRevision",
          0,
        ),
      };
    }),
  };
}

function decodeLogicalTransform(
  raw: unknown,
  idx: number,
): LogicalTransformSpec {
  const label = `logicalTransforms[${String(idx)}]`;
  const o = asObj(raw, label);
  const params = asObj(o.params ?? {}, `${label}.params`);
  assertRecursiveFinite(params, `${label}.params`);
  const refsRaw = asObj(o.inputRefs ?? {}, `${label}.inputRefs`);
  const inputRefs: Record<string, LogicalInputRef> = {};
  for (const [k, v] of Object.entries(refsRaw)) {
    inputRefs[k] = decodeInputRef(v, `${label}.inputRefs.${k}`);
  }
  return {
    logicalTransformId: asStr(
      o.logicalTransformId,
      `${label}.logicalTransformId`,
    ),
    transformId: asStr(o.transformId, `${label}.transformId`),
    transformVersion: asStr(o.transformVersion, `${label}.transformVersion`),
    params,
    inputRefs,
  };
}

function decodeLocalPlayback(raw: unknown, label: string): LocalPlaybackSpec {
  const o = asObj(raw, label);
  const speed = asPosFinite(o.speed, `${label}.speed`);
  if (speed > 4.0) throw new Error(`${label}.speed must be <= 4.0`);
  const startSeconds =
    o.startSeconds === null || o.startSeconds === undefined
      ? null
      : asNonNegFinite(o.startSeconds, `${label}.startSeconds`);
  const endSeconds =
    o.endSeconds === null || o.endSeconds === undefined
      ? null
      : asNonNegFinite(o.endSeconds, `${label}.endSeconds`);
  return {
    loop: asBool(o.loop, `${label}.loop`),
    speed,
    startSeconds,
    endSeconds,
    logicalGroupId: asOptStr(o.logicalGroupId, `${label}.logicalGroupId`),
  };
}

function decodePaneSpec(raw: unknown, idx: number): ExperimentPaneSpec {
  const label = `panes[${String(idx)}]`;
  const o = asObj(raw, label);
  const pluginConfig = asObj(o.pluginConfig ?? {}, `${label}.pluginConfig`);
  assertRecursiveFinite(pluginConfig, `${label}.pluginConfig`);
  const refsRaw = asObj(o.userSlotRefs ?? {}, `${label}.userSlotRefs`);
  const userSlotRefs: Record<string, LogicalInputRef | null> = {};
  for (const [k, v] of Object.entries(refsRaw)) {
    userSlotRefs[k] =
      v === null || v === undefined
        ? null
        : decodeInputRef(v, `${label}.userSlotRefs.${k}`);
  }
  return {
    paneId: asStr(o.paneId, `${label}.paneId`),
    title: asStr(o.title, `${label}.title`),
    pluginId: asStr(o.pluginId, `${label}.pluginId`),
    pluginVersion: asStr(o.pluginVersion, `${label}.pluginVersion`),
    configSchemaVersion: asInt(
      o.configSchemaVersion,
      `${label}.configSchemaVersion`,
      1,
    ),
    pluginConfig,
    presetId: asOptStr(o.presetId, `${label}.presetId`),
    userSlotRefs,
    localPlayback: decodeLocalPlayback(
      o.localPlayback,
      `${label}.localPlayback`,
    ),
  };
}

export function decodeExperimentSpec(raw: unknown): ExperimentSpec {
  const o = asObj(raw, "ExperimentSpec");
  const layout = asObj(o.layout ?? {}, "layout");
  assertRecursiveFinite(layout, "layout");
  if (!Array.isArray(o.logicalSources)) {
    throw new Error("Expected array for logicalSources");
  }
  if (!Array.isArray(o.logicalPlaybackGroups)) {
    throw new Error("Expected array for logicalPlaybackGroups");
  }
  if (!Array.isArray(o.logicalTransforms)) {
    throw new Error("Expected array for logicalTransforms");
  }
  if (!Array.isArray(o.panes)) {
    throw new Error("Expected array for panes");
  }
  return {
    experimentSchemaVersion: asInt(
      o.experimentSchemaVersion,
      "experimentSchemaVersion",
      1,
    ),
    name: asStr(o.name, "name"),
    description: typeof o.description === "string" ? o.description : "",
    logicalSources: o.logicalSources.map(decodeLogicalSource),
    logicalPlaybackGroups: o.logicalPlaybackGroups.map(decodePlaybackGroup),
    logicalTransforms: o.logicalTransforms.map(decodeLogicalTransform),
    panes: o.panes.map(decodePaneSpec),
    layout,
  };
}

export function decodeExperimentSummary(raw: unknown): ExperimentSummary {
  const o = asObj(raw, "ExperimentSummary");
  return {
    id: asStr(o.id, "id"),
    name: asStr(o.name, "name"),
    description: typeof o.description === "string" ? o.description : "",
    experimentSchemaVersion: asInt(
      o.experimentSchemaVersion,
      "experimentSchemaVersion",
      1,
    ),
    paneCount: asInt(o.paneCount, "paneCount"),
    createdAt: asStr(o.createdAt, "createdAt"),
    updatedAt: asStr(o.updatedAt, "updatedAt"),
  };
}

export function decodeExperimentRecord(raw: unknown): ExperimentRecord {
  const o = asObj(raw, "ExperimentRecord");
  const unsupported = asBool(
    o.unsupportedSchemaVersion ?? false,
    "unsupportedSchemaVersion",
  );
  const specObj =
    o.spec === null || o.spec === undefined
      ? null
      : decodeExperimentSpec(o.spec);
  const rawSpecObj =
    o.rawSpec === null || o.rawSpec === undefined
      ? null
      : asObj(o.rawSpec, "rawSpec");
  const missingCaptureIds = Array.isArray(o.missingCaptureIds)
    ? o.missingCaptureIds.map((item, idx) =>
        asStr(item, `missingCaptureIds[${String(idx)}]`),
      )
    : [];
  const markerDriftWarnings = Array.isArray(o.markerDriftWarnings)
    ? o.markerDriftWarnings.map((item, idx) => {
        const w = asObj(item, `markerDriftWarnings[${String(idx)}]`);
        return {
          logicalSourceId: asStr(w.logicalSourceId, "logicalSourceId"),
          captureId: asStr(w.captureId, "captureId"),
          markerRangeId: asStr(w.markerRangeId, "markerRangeId"),
          savedRevision: asInt(w.savedRevision, "savedRevision"),
          currentRevision: asOptInt(w.currentRevision, "currentRevision", 0),
        };
      })
    : [];
  return {
    id: asStr(o.id, "id"),
    createdAt: asStr(o.createdAt, "createdAt"),
    updatedAt: asStr(o.updatedAt, "updatedAt"),
    spec: specObj,
    rawSpec: rawSpecObj,
    missingCaptureIds,
    markerDriftWarnings,
    unsupportedSchemaVersion: unsupported,
  };
}
