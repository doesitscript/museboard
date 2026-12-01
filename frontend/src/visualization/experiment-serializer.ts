/**
 * Logical ExperimentSpec serializer and pure reconstructor (C2-G, H7, F16).
 *
 * Persists validated logical sources, playback groups, and full transform DAG
 * topology + normalized parameters from active runtime bindings (never `{}` or
 * collapsed raw sources).
 */

import { CHANNEL_MODE_PRESETS } from "./channel-modes";
import type {
  ActiveOutputInventory,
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
import { getLoadedPlugin, hasPlugin } from "./registry";

export interface LogicalTransformGraphSnapshot {
  readonly logicalSources: readonly LogicalSourceSpec[];
  readonly logicalTransforms: readonly LogicalTransformSpec[];
  readonly targetTransformId: string;
  readonly outputId: string;
}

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

interface BuildAccum {
  readonly logicalSources: LogicalSourceSpec[];
  readonly logicalTransforms: LogicalTransformSpec[];
  readonly sourceIdByKey: Map<string, string>;
  readonly transformIdByStreamKey: Map<string, string>;
  readonly groupMembers: Map<
    string,
    { loop: boolean; speed: number; sourceIds: Set<string> }
  >;
  readonly inventory: VisualizationSourcesInventory | null;
}

function ensureLogicalSource(
  acc: BuildAccum,
  captureId: string | null,
): string {
  const key = captureId ? `capture:${captureId}` : "live";
  const existing = acc.sourceIdByKey.get(key);
  if (existing) return existing;
  const logicalId = `src-${String(acc.logicalSources.length + 1)}`;
  acc.sourceIdByKey.set(key, logicalId);
  acc.logicalSources.push({
    logicalId,
    kind: captureId ? "capture" : "live",
    captureId,
  });
  return logicalId;
}

function findActiveOutput(
  inventory: VisualizationSourcesInventory | null,
  streamKey: string,
): ActiveOutputInventory | undefined {
  return inventory?.active_outputs.find(
    (o) => o.stream_output_key === streamKey,
  );
}

function resolveUpstreamInputRef(
  streamKey: string,
  outputId: string,
  projection: ChannelProjectionSpec,
  acc: BuildAccum,
  visiting: Set<string>,
): LogicalInputRef {
  const upstream = findActiveOutput(acc.inventory, streamKey);
  if (upstream?.resource_kind === "transform" && !visiting.has(streamKey)) {
    const upstreamTxId = ensureLogicalTransform(
      streamKey,
      upstream,
      projection,
      acc,
      visiting,
    );
    return {
      refKind: "transform",
      logicalId: upstreamTxId,
      outputId,
      projection,
    };
  }
  const captureId = upstream?.capture_id ?? null;
  const logicalSourceId = ensureLogicalSource(acc, captureId);
  return {
    refKind: "source",
    logicalId: logicalSourceId,
    outputId,
    projection,
  };
}

function ensureLogicalTransform(
  streamKey: string,
  activeOut: ActiveOutputInventory | undefined,
  fallbackProjection: ChannelProjectionSpec,
  acc: BuildAccum,
  visiting: Set<string>,
): string {
  const existing = acc.transformIdByStreamKey.get(streamKey);
  if (existing) return existing;

  visiting.add(streamKey);
  const inputRefs: Record<string, LogicalInputRef> = {};
  const bindings = activeOut?.input_bindings;
  if (bindings && Object.keys(bindings).length > 0) {
    for (const [slotId, binding] of Object.entries(bindings)) {
      inputRefs[slotId] = resolveUpstreamInputRef(
        binding.stream_output_key,
        binding.output_id,
        binding.projection,
        acc,
        visiting,
      );
    }
  } else {
    const backingSrcId = ensureLogicalSource(
      acc,
      activeOut?.capture_id ?? null,
    );
    inputRefs.signal = {
      refKind: "source",
      logicalId: backingSrcId,
      outputId: "raw",
      projection: fallbackProjection,
    };
  }
  visiting.delete(streamKey);

  const txLogicalId = `tx-${String(acc.logicalTransforms.length + 1)}`;
  acc.transformIdByStreamKey.set(streamKey, txLogicalId);
  acc.logicalTransforms.push({
    logicalTransformId: txLogicalId,
    transformId: activeOut?.transform_id ?? "welch_psd",
    transformVersion: activeOut?.transform_version ?? "1.0.0",
    params: activeOut?.transform_params
      ? { ...activeOut.transform_params }
      : {},
    inputRefs,
  });
  return txLogicalId;
}

function importGraphSnapshot(
  snapshot: LogicalTransformGraphSnapshot,
  acc: BuildAccum,
): string {
  const srcMap = new Map<string, string>();
  for (const src of snapshot.logicalSources) {
    srcMap.set(
      src.logicalId,
      ensureLogicalSource(
        acc,
        src.kind === "capture" ? (src.captureId ?? null) : null,
      ),
    );
  }
  const txMap = new Map<string, string>();
  for (const tx of snapshot.logicalTransforms) {
    const cacheKey = `snapshot:${tx.logicalTransformId}:${JSON.stringify(tx.params)}`;
    const existing = acc.transformIdByStreamKey.get(cacheKey);
    if (existing) {
      txMap.set(tx.logicalTransformId, existing);
      continue;
    }
    const remappedInputs: Record<string, LogicalInputRef> = {};
    for (const [slotId, ref] of Object.entries(tx.inputRefs)) {
      remappedInputs[slotId] = {
        ...ref,
        logicalId:
          ref.refKind === "source"
            ? (srcMap.get(ref.logicalId) ?? ref.logicalId)
            : (txMap.get(ref.logicalId) ?? ref.logicalId),
      };
    }
    const nextId = `tx-${String(acc.logicalTransforms.length + 1)}`;
    acc.transformIdByStreamKey.set(cacheKey, nextId);
    txMap.set(tx.logicalTransformId, nextId);
    acc.logicalTransforms.push({
      logicalTransformId: nextId,
      transformId: tx.transformId,
      transformVersion: tx.transformVersion,
      params: { ...tx.params },
      inputRefs: remappedInputs,
    });
  }
  return txMap.get(snapshot.targetTransformId) ?? snapshot.targetTransformId;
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
  const logicalSourceId = ensureLogicalSource(acc, captureId);
  if (captureId && pane.groupId) {
    const existingGroup = acc.groupMembers.get(pane.groupId) ?? {
      loop: pane.loop,
      speed: pane.speed,
      sourceIds: new Set<string>(),
    };
    existingGroup.sourceIds.add(logicalSourceId);
    acc.groupMembers.set(pane.groupId, existingGroup);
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
    members: [...info.sourceIds].map((logicalSourceId) => ({
      logicalSourceId,
      memberOffsetSec: 0,
    })),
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

export function reconstructPanesFromExperiment(
  record: ExperimentRecord,
  inventory: VisualizationSourcesInventory | null,
  resolvedTransformKeys?: ReadonlyMap<string, string>,
): readonly WorkspacePaneModel[] {
  if (record.unsupportedSchemaVersion || !record.spec) {
    return [];
  }
  const spec = record.spec;
  const sourceById = new Map(
    spec.logicalSources.map((src) => [src.logicalId, src]),
  );
  const transformById = new Map(
    spec.logicalTransforms.map((tx) => [tx.logicalTransformId, tx]),
  );
  const availableCaptures = new Set(
    (inventory?.captures ?? []).map((c) => c.capture_id),
  );
  const missingSet = new Set(record.missingCaptureIds);

  return spec.panes.map((pane) => {
    const ref = pane.userSlotRefs.signal ?? Object.values(pane.userSlotRefs)[0];
    const reachableCaps = collectReachableCaptures(
      ref,
      sourceById,
      transformById,
    );
    const missingCap =
      reachableCaps.find(
        (cid) =>
          missingSet.has(cid) ||
          (inventory !== null && !availableCaptures.has(cid)),
      ) ?? null;

    let sourceValue = "live";
    let logicalTransformGraph: LogicalTransformGraphSnapshot | null = null;
    if (ref?.refKind === "transform") {
      const runtimeKey =
        resolvedTransformKeys?.get(ref.logicalId) ?? `logical:${ref.logicalId}`;
      sourceValue = `derived:${runtimeKey}|${ref.outputId}`;
      logicalTransformGraph = {
        logicalSources: spec.logicalSources,
        logicalTransforms: spec.logicalTransforms,
        targetTransformId: ref.logicalId,
        outputId: ref.outputId,
      };
    } else if (ref?.refKind === "source") {
      const src = sourceById.get(ref.logicalId);
      if (src?.kind === "capture" && src.captureId) {
        sourceValue = `capture:${src.captureId}`;
      }
    }

    return {
      paneId: pane.paneId,
      title: pane.title,
      pluginId: pane.pluginId,
      pluginConfig: { ...pane.pluginConfig },
      sourceValue,
      channelModeId: ref
        ? modeIdFromProjection(
            ref.projection.channels,
            ref.projection.aggregationKind,
          )
        : "ALL",
      loop: pane.localPlayback.loop,
      speed: pane.localPlayback.speed,
      groupId: pane.localPlayback.logicalGroupId ?? null,
      missingCaptureId: missingCap,
      missingPluginId: hasPlugin(pane.pluginId) ? null : pane.pluginId,
      logicalTransformGraph,
    };
  });
}
