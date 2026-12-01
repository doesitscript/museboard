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
  type BuildAccum,
  type LogicalTransformGraphSnapshot,
} from "./experiment-serializer-helpers";
import { getLoadedPlugin, hasPlugin } from "./registry";

export type { LogicalTransformGraphSnapshot } from "./experiment-serializer-helpers";

export interface WorkspacePaneModel {
  readonly paneId: string;
  readonly title: string;
  readonly pluginId: string;
  readonly pluginConfig: Record<string, unknown>;
  readonly sourceValue: string;
  readonly channelModeId: string;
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
  if (pane.startSeconds !== undefined || pane.endSeconds !== undefined) {
    return `pane:${pane.paneId}:capture:${captureId}`;
  }
  return `capture:${captureId}:${pane.groupId ?? "indep"}:${String(pane.memberOffsetSec ?? 0)}:${String(pane.loop)}:${String(pane.speed)}`;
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
      const txId = importGraphSnapshot(pane.logicalTransformGraph, acc);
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

  const paneSpecs: ExperimentPaneSpec[] = panes.map((pane) => {
    const inputRef = serializePaneInputRef(pane, acc);
    const loaded = getLoadedPlugin(pane.pluginId);
    const primarySlotId = loaded?.userInputSlots.at(0)?.slotId ?? "signal";
    return {
      paneId: pane.paneId,
      title: pane.title,
      pluginId: pane.pluginId,
      pluginVersion: loaded?.pluginVersion ?? "1.0.0",
      configSchemaVersion: loaded?.configSchemaVersion ?? 1,
      pluginConfig: { ...pane.pluginConfig },
      presetId: null,
      userSlotRefs: { [primarySlotId]: inputRef },
      localPlayback: {
        loop: pane.loop,
        speed: pane.speed,
        ...(pane.startSeconds !== undefined && pane.startSeconds !== null
          ? { startSeconds: pane.startSeconds }
          : {}),
        ...(pane.endSeconds !== undefined && pane.endSeconds !== null
          ? { endSeconds: pane.endSeconds }
          : {}),
        logicalGroupId: pane.sourceValue.startsWith("capture:")
          ? pane.groupId
          : null,
      },
    };
  });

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
  readonly memberOffsetBySource: ReadonlyMap<string, number>;
  readonly availableCaptures: ReadonlySet<string>;
  readonly missingSet: ReadonlySet<string>;
  readonly inventoryPresent: boolean;
  readonly resolvedTransformKeys?: ReadonlyMap<string, string>;
  readonly resolvedGroupIds?: ReadonlyMap<string, string>;
}

function resolveReconstructedSource(
  pane: ExperimentPaneSpec,
  ref: LogicalInputRef | null | undefined,
  ctx: ReconstructCtx,
) {
  let sourceValue = "live";
  let logicalTransformGraph: LogicalTransformGraphSnapshot | null = null;
  let startSeconds = pane.localPlayback.startSeconds;
  let endSeconds = pane.localPlayback.endSeconds;
  let memberOffsetSec: number | undefined;

  if (ref?.refKind === "transform") {
    const runtimeKey =
      ctx.resolvedTransformKeys?.get(ref.logicalId) ??
      `logical:${ref.logicalId}`;
    sourceValue = `derived:${runtimeKey}|${ref.outputId}`;
    logicalTransformGraph = {
      logicalSources: ctx.spec.logicalSources,
      logicalPlaybackGroups: ctx.spec.logicalPlaybackGroups,
      logicalTransforms: ctx.spec.logicalTransforms,
      targetTransformId: ref.logicalId,
      outputId: ref.outputId,
    };
  } else if (ref?.refKind === "source") {
    const src = ctx.sourceById.get(ref.logicalId);
    if (src?.kind === "capture" && src.captureId) {
      sourceValue = `capture:${src.captureId}`;
      startSeconds = src.startSeconds ?? startSeconds;
      endSeconds = src.endSeconds ?? endSeconds;
      memberOffsetSec = ctx.memberOffsetBySource.get(src.logicalId);
    }
  }
  return {
    sourceValue,
    logicalTransformGraph,
    startSeconds,
    endSeconds,
    memberOffsetSec,
  };
}

function reconstructOnePane(
  pane: ExperimentPaneSpec,
  ctx: ReconstructCtx,
): WorkspacePaneModel {
  const ref = pane.userSlotRefs.signal ?? Object.values(pane.userSlotRefs)[0];
  const reachableCaps = collectReachableCaptures(
    ref,
    ctx.sourceById,
    ctx.transformById,
  );
  const missingCap =
    reachableCaps.find(
      (cid) =>
        ctx.missingSet.has(cid) ||
        (ctx.inventoryPresent && !ctx.availableCaptures.has(cid)),
    ) ?? null;

  const resolved = resolveReconstructedSource(pane, ref, ctx);
  const rawGroupId = pane.localPlayback.logicalGroupId ?? null;
  const mappedGroupId = rawGroupId
    ? (ctx.resolvedGroupIds?.get(rawGroupId) ?? rawGroupId)
    : null;

  return {
    paneId: pane.paneId,
    title: pane.title,
    pluginId: pane.pluginId,
    pluginConfig: { ...pane.pluginConfig },
    sourceValue: resolved.sourceValue,
    channelModeId: ref
      ? modeIdFromProjection(
          ref.projection.channels,
          ref.projection.aggregationKind,
        )
      : "ALL",
    loop: pane.localPlayback.loop,
    speed: pane.localPlayback.speed,
    groupId: mappedGroupId,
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
  const memberOffsetBySource = new Map<string, number>();
  for (const grp of spec.logicalPlaybackGroups) {
    for (const m of grp.members) {
      memberOffsetBySource.set(m.logicalSourceId, m.memberOffsetSec);
    }
  }
  const ctx: ReconstructCtx = {
    spec,
    sourceById: new Map(spec.logicalSources.map((src) => [src.logicalId, src])),
    transformById: new Map(
      spec.logicalTransforms.map((tx) => [tx.logicalTransformId, tx]),
    ),
    memberOffsetBySource,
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
