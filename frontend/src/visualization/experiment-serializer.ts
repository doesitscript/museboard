/**
 * Logical ExperimentSpec serializer and pure reconstructor (C2-G, H7, F16).
 */

import { CHANNEL_MODE_PRESETS } from "./channel-modes";
import type {
  ChannelProjectionSpec,
  ExperimentPaneSpec,
  ExperimentRecord,
  ExperimentSpec,
  LogicalInputRef,
  LogicalPlaybackGroupSpec,
  LogicalSourceSpec,
  LogicalTransformSpec,
  VisualizationSourcesInventory,
} from "./contracts";
import {
  ensureLogicalSource,
  ensureLogicalTransform,
  findActiveOutput,
  importGraphSnapshot,
  recordGroupMember,
  resolveReconstructedSlot,
  type BuildAccum,
  type GroupMemberMeta,
  type LogicalTransformGraphSnapshot,
} from "./experiment-serializer-helpers";
import { getLoadedPlugin, hasPlugin } from "./registry";

export type { LogicalTransformGraphSnapshot } from "./experiment-serializer-helpers";

export interface PaneSlotSelection {
  readonly sourceValue: string;
  readonly channelModeId: string;
  readonly logicalSourceId?: string | null;
  readonly loop?: boolean;
  readonly speed?: number;
  readonly startSeconds?: number | null;
  readonly endSeconds?: number | null;
  readonly groupId?: string | null;
  readonly memberOffsetSec?: number;
  readonly logicalTransformGraph?: LogicalTransformGraphSnapshot | null;
}

export interface WorkspacePaneModel {
  readonly paneId: string;
  readonly title: string;
  readonly pluginId: string;
  readonly pluginConfig: Record<string, unknown>;
  readonly loadedConfigSchemaVersion?: number;
  readonly sourceValue: string;
  readonly channelModeId: string;
  readonly primaryLogicalSourceId?: string | null;
  readonly secondarySlots?: Readonly<Record<string, PaneSlotSelection>>;
  readonly loop: boolean;
  readonly speed: number;
  readonly groupId: string | null;
  readonly startSeconds?: number | null;
  readonly endSeconds?: number | null;
  readonly memberOffsetSec?: number;
  readonly missingCaptureId?: string | null;
  readonly missingPluginId?: string | null;
  readonly logicalTransformGraph?: LogicalTransformGraphSnapshot | null;
}

function projectionForMode(modeId: string): ChannelProjectionSpec {
  return (
    CHANNEL_MODE_PRESETS.find((m) => m.id === modeId)?.projection ??
    CHANNEL_MODE_PRESETS[0].projection
  );
}

function modeIdFromProjection(
  channels: readonly string[] | "ALL",
  aggregationKind: string,
): string {
  if (aggregationKind === "pre_fft_waveform_mean") return "waveform_mix_mean";
  if (aggregationKind === "post_fft_power_mean") return "spectral_power_mean";
  if (channels === "ALL") return "ALL";
  if (channels.length === 1) return channels[0];
  return "ALL";
}

function buildCaptureSourceKey(
  pane: WorkspacePaneModel,
  captureId: string | null,
): string {
  if (!captureId) return "live";
  const policyKey = `${pane.groupId ?? "indep"}:${String(pane.memberOffsetSec ?? 0)}:${String(pane.startSeconds ?? "")}:${String(pane.endSeconds ?? "")}:${String(pane.loop)}:${String(pane.speed)}`;
  if (pane.primaryLogicalSourceId) {
    return `logical:${pane.primaryLogicalSourceId}:capture:${captureId}:${policyKey}`;
  }
  if (pane.startSeconds !== undefined || pane.endSeconds !== undefined) {
    return `pane:${pane.paneId}:capture:${captureId}:${policyKey}`;
  }
  return `capture:${captureId}:${policyKey}`;
}

function serializePaneInputRef(
  pane: WorkspacePaneModel,
  acc: BuildAccum,
): LogicalInputRef {
  const projection = projectionForMode(pane.channelModeId);
  if (pane.sourceValue.startsWith("derived:")) {
    const [streamKey, outId] = pane.sourceValue
      .slice("derived:".length)
      .split("|");
    const activeOut = findActiveOutput(acc.inventory, streamKey);
    if (!activeOut && pane.logicalTransformGraph) {
      const txId = importGraphSnapshot(pane.logicalTransformGraph, acc, {
        startSeconds: pane.startSeconds,
        endSeconds: pane.endSeconds,
        loop: pane.loop,
        speed: pane.speed,
        groupId: pane.groupId,
        memberOffsetSec: pane.memberOffsetSec,
      });
      return {
        refKind: "transform",
        logicalId: txId,
        outputId: outId || pane.logicalTransformGraph.outputId,
        projection,
      };
    }
    const txLogicalId = ensureLogicalTransform(
      streamKey,
      activeOut,
      projection,
      acc,
      new Set(),
    );
    return {
      refKind: "transform",
      logicalId: txLogicalId,
      outputId: outId || "psd",
      projection,
    };
  }

  const captureId = pane.sourceValue.startsWith("capture:")
    ? pane.sourceValue.slice("capture:".length)
    : null;
  const logicalSourceId = ensureLogicalSource(acc, {
    sourceKey: buildCaptureSourceKey(pane, captureId),
    captureId,
    startSeconds: pane.startSeconds ?? null,
    endSeconds: pane.endSeconds ?? null,
    loop: captureId ? pane.loop : null,
    speed: captureId ? pane.speed : null,
  });
  if (captureId && pane.groupId) {
    recordGroupMember(
      acc,
      pane.groupId,
      { logicalSourceId, memberOffsetSec: pane.memberOffsetSec ?? 0 },
      { loop: pane.loop, speed: pane.speed },
    );
  }
  return {
    refKind: "source",
    logicalId: logicalSourceId,
    outputId: "raw",
    projection,
  };
}

function buildPaneSlotRefs(
  pane: WorkspacePaneModel,
  primarySlotId: string,
  acc: BuildAccum,
): Record<string, LogicalInputRef | null> {
  const userSlotRefs: Record<string, LogicalInputRef | null> = {
    [primarySlotId]: serializePaneInputRef(pane, acc),
  };
  for (const [slotId, sel] of Object.entries(pane.secondarySlots ?? {})) {
    if (slotId === primarySlotId) continue;
    userSlotRefs[slotId] = serializePaneInputRef(
      {
        ...pane,
        paneId: `${pane.paneId}:${slotId}`,
        sourceValue: sel.sourceValue,
        channelModeId: sel.channelModeId,
        primaryLogicalSourceId: sel.logicalSourceId ?? null,
        loop: sel.loop ?? pane.loop,
        speed: sel.speed ?? pane.speed,
        startSeconds: sel.startSeconds,
        endSeconds: sel.endSeconds,
        groupId: sel.groupId ?? null,
        memberOffsetSec: sel.memberOffsetSec,
        logicalTransformGraph: sel.logicalTransformGraph ?? null,
      },
      acc,
    );
  }
  return userSlotRefs;
}

function buildLocalPlayback(pane: WorkspacePaneModel) {
  return {
    loop: pane.loop,
    speed: pane.speed,
    ...(pane.startSeconds !== undefined && pane.startSeconds !== null
      ? { startSeconds: pane.startSeconds }
      : {}),
    ...(pane.endSeconds !== undefined && pane.endSeconds !== null
      ? { endSeconds: pane.endSeconds }
      : {}),
    logicalGroupId:
      pane.sourceValue.startsWith("capture:") ||
      pane.sourceValue.startsWith("derived:")
        ? pane.groupId
        : null,
  };
}

function resolvePaneConfigVersion(
  pane: WorkspacePaneModel,
  loadedSchemaVersion: number | undefined,
): number {
  if (loadedSchemaVersion !== undefined) return loadedSchemaVersion;
  if (pane.loadedConfigSchemaVersion !== undefined) {
    return pane.loadedConfigSchemaVersion;
  }
  return pane.pluginId === "butterchurn" &&
    typeof pane.pluginConfig.mappingId === "string"
    ? 2
    : 1;
}

function serializeOnePane(
  pane: WorkspacePaneModel,
  acc: BuildAccum,
): ExperimentPaneSpec {
  const loaded = getLoadedPlugin(pane.pluginId);
  const defaultPrimary =
    pane.pluginId === "butterchurn" || pane.secondarySlots?.right
      ? "left"
      : "signal";
  const primarySlotId = loaded?.userInputSlots.at(0)?.slotId ?? defaultPrimary;
  const rawPreset = pane.pluginConfig.presetName;
  const presetId =
    typeof rawPreset === "string" && rawPreset.length > 0 ? rawPreset : null;
  return {
    paneId: pane.paneId,
    title: pane.title,
    pluginId: pane.pluginId,
    pluginVersion: loaded?.pluginVersion ?? "1.0.0",
    configSchemaVersion: resolvePaneConfigVersion(
      pane,
      loaded?.configSchemaVersion,
    ),
    pluginConfig: { ...pane.pluginConfig },
    presetId,
    userSlotRefs: buildPaneSlotRefs(pane, primarySlotId, acc),
    localPlayback: buildLocalPlayback(pane),
  };
}

export function buildExperimentSpec(
  name: string,
  description: string,
  panes: readonly WorkspacePaneModel[],
  layout: Record<string, unknown> = {},
  inventory: VisualizationSourcesInventory | null = null,
): ExperimentSpec {
  const acc: BuildAccum = {
    logicalSources: [],
    logicalTransforms: [],
    sourceIdByKey: new Map(),
    transformIdByStreamKey: new Map(),
    groupMembers: new Map(),
    inventory,
  };

  const paneSpecs: ExperimentPaneSpec[] = panes.map((pane) =>
    serializeOnePane(pane, acc),
  );

  const logicalPlaybackGroups: LogicalPlaybackGroupSpec[] = [
    ...acc.groupMembers.entries(),
  ].map(([logicalGroupId, info]) => ({
    logicalGroupId,
    loop: info.loop,
    speed: info.speed,
    members: [...info.membersBySourceId.values()],
  }));

  return {
    experimentSchemaVersion: 1,
    name,
    description,
    logicalSources: acc.logicalSources,
    logicalPlaybackGroups,
    logicalTransforms: acc.logicalTransforms,
    panes: paneSpecs,
    layout,
  };
}

function collectReachableCaptures(
  ref: LogicalInputRef | null | undefined,
  sourceById: ReadonlyMap<string, LogicalSourceSpec>,
  transformById: ReadonlyMap<string, LogicalTransformSpec>,
  visited = new Set<string>(),
): string[] {
  if (!ref) return [];
  if (ref.refKind === "source") {
    const src = sourceById.get(ref.logicalId);
    return src?.kind === "capture" && src.captureId ? [src.captureId] : [];
  }
  if (visited.has(ref.logicalId)) return [];
  visited.add(ref.logicalId);
  const tx = transformById.get(ref.logicalId);
  if (!tx) return [];
  const caps: string[] = [];
  for (const upstream of Object.values(tx.inputRefs)) {
    caps.push(
      ...collectReachableCaptures(upstream, sourceById, transformById, visited),
    );
  }
  return caps;
}

interface ReconstructCtx {
  readonly spec: ExperimentSpec;
  readonly sourceById: ReadonlyMap<string, LogicalSourceSpec>;
  readonly transformById: ReadonlyMap<string, LogicalTransformSpec>;
  readonly groupBySource: ReadonlyMap<string, GroupMemberMeta>;
  readonly availableCaptures: ReadonlySet<string>;
  readonly missingSet: ReadonlySet<string>;
  readonly inventoryPresent: boolean;
  readonly resolvedTransformKeys?: ReadonlyMap<string, string>;
  readonly resolvedGroupIds?: ReadonlyMap<string, string>;
}

function reconstructSecondarySlots(
  pane: ExperimentPaneSpec,
  primarySlotKey: string,
  ctx: ReconstructCtx,
): Readonly<Record<string, PaneSlotSelection>> | undefined {
  const result: Record<string, PaneSlotSelection> = {};
  for (const [slotId, slotRef] of Object.entries(pane.userSlotRefs)) {
    if (slotId === primarySlotKey || !slotRef) continue;
    const resolved = resolveReconstructedSlot(pane, slotRef, ctx, false);
    result[slotId] = {
      sourceValue: resolved.sourceValue,
      channelModeId: modeIdFromProjection(
        slotRef.projection.channels,
        slotRef.projection.aggregationKind,
      ),
      logicalSourceId: resolved.logicalSourceId,
      loop: resolved.loop,
      speed: resolved.speed,
      startSeconds: resolved.startSeconds,
      endSeconds: resolved.endSeconds,
      groupId: resolved.groupId,
      memberOffsetSec: resolved.memberOffsetSec,
      logicalTransformGraph: resolved.logicalTransformGraph,
    };
  }
  return Object.keys(result).length > 0 ? result : undefined;
}

function pickPrimarySlotKey(
  refs: Readonly<Record<string, LogicalInputRef | null>>,
): string {
  if ("signal" in refs) return "signal";
  if ("left" in refs) return "left";
  return Object.keys(refs)[0] ?? "signal";
}

function reconstructOnePane(
  pane: ExperimentPaneSpec,
  ctx: ReconstructCtx,
): WorkspacePaneModel {
  const primarySlotKey = pickPrimarySlotKey(pane.userSlotRefs);
  const ref = pane.userSlotRefs[primarySlotKey];
  const reachableCaps = Object.values(pane.userSlotRefs).flatMap((r) =>
    collectReachableCaptures(r, ctx.sourceById, ctx.transformById),
  );
  const missingCap =
    reachableCaps.find(
      (cid) =>
        ctx.missingSet.has(cid) ||
        (ctx.inventoryPresent && !ctx.availableCaptures.has(cid)),
    ) ?? null;

  const resolved = resolveReconstructedSlot(pane, ref, ctx, true);
  const secondarySlots = reconstructSecondarySlots(pane, primarySlotKey, ctx);
  const rawPluginConfig: Record<string, unknown> = { ...pane.pluginConfig };
  if (
    pane.presetId &&
    (typeof rawPluginConfig.presetName !== "string" ||
      rawPluginConfig.presetName.length === 0)
  ) {
    rawPluginConfig.presetName = pane.presetId;
  }
  const loaded = getLoadedPlugin(pane.pluginId);
  let pluginConfig: Record<string, unknown> = rawPluginConfig;
  let loadedConfigSchemaVersion = pane.configSchemaVersion;
  if (
    loaded &&
    pane.configSchemaVersion < loaded.configSchemaVersion &&
    loaded.migrateConfig
  ) {
    pluginConfig = loaded.migrateConfig(
      pane.configSchemaVersion,
      rawPluginConfig,
    );
    loadedConfigSchemaVersion = loaded.configSchemaVersion;
  }

  return {
    paneId: pane.paneId,
    title: pane.title,
    pluginId: pane.pluginId,
    pluginConfig,
    loadedConfigSchemaVersion,
    sourceValue: resolved.sourceValue,
    channelModeId: ref
      ? modeIdFromProjection(
          ref.projection.channels,
          ref.projection.aggregationKind,
        )
      : "ALL",
    primaryLogicalSourceId: resolved.logicalSourceId,
    ...(secondarySlots ? { secondarySlots } : {}),
    loop: resolved.loop,
    speed: resolved.speed,
    groupId: resolved.groupId,
    startSeconds: resolved.startSeconds,
    endSeconds: resolved.endSeconds,
    memberOffsetSec: resolved.memberOffsetSec,
    missingCaptureId: missingCap,
    missingPluginId: hasPlugin(pane.pluginId) ? null : pane.pluginId,
    logicalTransformGraph: resolved.logicalTransformGraph,
  };
}

export function reconstructPanesFromExperiment(
  record: ExperimentRecord,
  inventory: VisualizationSourcesInventory | null,
  resolvedTransformKeys?: ReadonlyMap<string, string>,
  resolvedGroupIds?: ReadonlyMap<string, string>,
): readonly WorkspacePaneModel[] {
  if (record.unsupportedSchemaVersion || !record.spec) {
    return [];
  }
  const spec = record.spec;
  const groupBySource = new Map<string, GroupMemberMeta>();
  for (const grp of spec.logicalPlaybackGroups) {
    for (const m of grp.members) {
      groupBySource.set(m.logicalSourceId, {
        logicalGroupId: grp.logicalGroupId,
        loop: grp.loop,
        speed: grp.speed,
        memberOffsetSec: m.memberOffsetSec,
      });
    }
  }
  const ctx: ReconstructCtx = {
    spec,
    sourceById: new Map(spec.logicalSources.map((src) => [src.logicalId, src])),
    transformById: new Map(
      spec.logicalTransforms.map((tx) => [tx.logicalTransformId, tx]),
    ),
    groupBySource,
    availableCaptures: new Set(
      (inventory?.captures ?? []).map((c) => c.capture_id),
    ),
    missingSet: new Set(record.missingCaptureIds),
    inventoryPresent: inventory !== null,
    resolvedTransformKeys,
    resolvedGroupIds,
  };
  return spec.panes.map((pane) => reconstructOnePane(pane, ctx));
}
