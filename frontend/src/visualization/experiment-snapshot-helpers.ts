/**
 * Logical transform graph snapshot capture, import, and reachable-DAG pruning
 * helpers for detached derived-source Save/Reopen (C26-A, C27-B, C28-A, C28-B).
 */

import type {
  ChannelProjectionSpec,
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
  recordGroupMember,
  type BuildAccum,
  type LogicalTransformGraphSnapshot,
  type SourceSpecOptions,
} from "./experiment-serializer-helpers";

export interface DetachedSnapshotOverride {
  readonly startSeconds?: number | null;
  readonly endSeconds?: number | null;
  readonly loop?: boolean;
  readonly speed?: number;
  readonly groupId?: string | null;
  readonly memberOffsetSec?: number;
}

interface EffectiveGroupOwnership {
  readonly groupId: string | null;
  readonly memberOffsetSec: number | null;
}

function resolveSnapshotSourceGroup(
  srcId: string,
  snapshot: LogicalTransformGraphSnapshot,
  singleCapOverride?: DetachedSnapshotOverride,
): EffectiveGroupOwnership {
  if (
    singleCapOverride &&
    (singleCapOverride.groupId != null ||
      singleCapOverride.memberOffsetSec !== undefined)
  ) {
    const existingGrp = snapshot.logicalPlaybackGroups?.find((g) =>
      g.members.some((m) => m.logicalSourceId === srcId),
    );
    return {
      groupId:
        singleCapOverride.groupId ??
        existingGrp?.logicalGroupId ??
        `derived-offset:${String(singleCapOverride.memberOffsetSec ?? 0)}`,
      memberOffsetSec: singleCapOverride.memberOffsetSec ?? 0,
    };
  }
  for (const grp of snapshot.logicalPlaybackGroups ?? []) {
    const member = grp.members.find((m) => m.logicalSourceId === srcId);
    if (member) {
      return {
        groupId: grp.logicalGroupId,
        memberOffsetSec: member.memberOffsetSec,
      };
    }
  }
  return { groupId: null, memberOffsetSec: null };
}

function snapshotSourceKey(
  src: LogicalSourceSpec,
  ownership: EffectiveGroupOwnership,
): string {
  const parts = [
    src.captureId ?? "",
    src.startSeconds ?? "",
    src.endSeconds ?? "",
    src.loop ?? "",
    src.speed ?? "",
    ownership.groupId ?? "",
    ownership.memberOffsetSec ?? "",
  ];
  return `snapshot:${parts.map(String).join(":")}`;
}

function snapshotSourceOpts(
  src: LogicalSourceSpec,
  ownership: EffectiveGroupOwnership,
): SourceSpecOptions {
  if (src.kind !== "capture") {
    return { sourceKey: "live", captureId: null };
  }
  return {
    sourceKey: snapshotSourceKey(src, ownership),
    captureId: src.captureId ?? null,
    startSeconds: src.startSeconds ?? null,
    endSeconds: src.endSeconds ?? null,
    loop: src.loop ?? null,
    speed: src.speed ?? null,
    markerRangeId: src.markerRangeId ?? null,
    markerRevisionSnapshot: src.markerRevisionSnapshot ?? null,
  };
}

function applySingleSourceOverride(
  src: LogicalSourceSpec,
  override: DetachedSnapshotOverride | undefined,
): LogicalSourceSpec {
  if (!override || src.kind !== "capture" || !src.captureId) return src;
  return {
    ...src,
    ...(override.startSeconds !== undefined && override.startSeconds !== null
      ? { startSeconds: override.startSeconds }
      : {}),
    ...(override.endSeconds !== undefined && override.endSeconds !== null
      ? { endSeconds: override.endSeconds }
      : {}),
    ...(src.loop == null && override.loop !== undefined
      ? { loop: override.loop }
      : {}),
    ...(src.speed == null && override.speed !== undefined
      ? { speed: override.speed }
      : {}),
  };
}

function importSnapshotSources(
  snapshot: LogicalTransformGraphSnapshot,
  acc: BuildAccum,
  override?: DetachedSnapshotOverride,
): Map<string, string> {
  const srcMap = new Map<string, string>();
  const captureCount = snapshot.logicalSources.filter(
    (s) => s.kind === "capture" && Boolean(s.captureId),
  ).length;
  const singleCapOverride = captureCount === 1 ? override : undefined;

  for (const src of snapshot.logicalSources) {
    const effectiveSrc = applySingleSourceOverride(src, singleCapOverride);
    const ownership = resolveSnapshotSourceGroup(
      src.logicalId,
      snapshot,
      effectiveSrc.kind === "capture" ? singleCapOverride : undefined,
    );
    const mappedId = ensureLogicalSource(
      acc,
      snapshotSourceOpts(effectiveSrc, ownership),
    );
    srcMap.set(src.logicalId, mappedId);
    if (effectiveSrc.kind === "capture" && ownership.groupId !== null) {
      recordGroupMember(
        acc,
        ownership.groupId,
        {
          logicalSourceId: mappedId,
          memberOffsetSec: ownership.memberOffsetSec ?? 0,
        },
        {
          loop: effectiveSrc.loop ?? singleCapOverride?.loop ?? true,
          speed: effectiveSrc.speed ?? singleCapOverride?.speed ?? 1,
        },
      );
    }
  }
  return srcMap;
}

function canonicalTransformKey(
  tx: LogicalTransformSpec,
  remappedInputs: Readonly<Record<string, LogicalInputRef>>,
): string {
  const sortedInputs = Object.fromEntries(
    Object.entries(remappedInputs).sort(([a], [b]) => a.localeCompare(b)),
  );
  return `txspec:${JSON.stringify({
    transformId: tx.transformId,
    transformVersion: tx.transformVersion,
    params: tx.params,
    inputRefs: sortedInputs,
  })}`;
}

export function importGraphSnapshot(
  snapshot: LogicalTransformGraphSnapshot,
  acc: BuildAccum,
  override?: DetachedSnapshotOverride,
): string {
  const srcMap = importSnapshotSources(snapshot, acc, override);
  const txMap = new Map<string, string>();
  for (const tx of snapshot.logicalTransforms) {
    const remappedInputs: Record<string, LogicalInputRef> = {};
    for (const [slotId, ref] of Object.entries(tx.inputRefs)) {
      const targetMap = ref.refKind === "source" ? srcMap : txMap;
      remappedInputs[slotId] = {
        ...ref,
        logicalId: targetMap.get(ref.logicalId) ?? ref.logicalId,
      };
    }
    // C28-A / F34: Deduplicate by canonical effective transform + remapped
    // inputs (never snapshot-local `tx-1`), preserving intentional sharing for
    // genuinely identical graphs while keeping distinct graphs separate.
    const cacheKey = canonicalTransformKey(tx, remappedInputs);
    const existing = acc.transformIdByStreamKey.get(cacheKey);
    if (existing) {
      txMap.set(tx.logicalTransformId, existing);
      continue;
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

/**
 * Prune a full ExperimentSpec down to ONLY the transforms, sources, and
 * playback-group members reachable from `targetTransformId` (C28-B / F34).
 */
export function pruneGraphToTarget(
  spec: ExperimentSpec,
  targetTransformId: string,
  outputId: string,
): LogicalTransformGraphSnapshot {
  const txById = new Map(
    spec.logicalTransforms.map((t) => [t.logicalTransformId, t]),
  );
  const srcById = new Map(spec.logicalSources.map((s) => [s.logicalId, s]));
  const visitedTx = new Set<string>();
  const orderedTx: LogicalTransformSpec[] = [];
  const reachableSrcIds = new Set<string>();
  const orderedSrc: LogicalSourceSpec[] = [];

  function visitTx(txId: string): void {
    if (visitedTx.has(txId)) return;
    visitedTx.add(txId);
    const tx = txById.get(txId);
    if (!tx) return;
    for (const ref of Object.values(tx.inputRefs)) {
      if (ref.refKind === "transform") {
        visitTx(ref.logicalId);
      } else if (!reachableSrcIds.has(ref.logicalId)) {
        reachableSrcIds.add(ref.logicalId);
        const src = srcById.get(ref.logicalId);
        if (src) orderedSrc.push(src);
      }
    }
    orderedTx.push(tx);
  }

  visitTx(targetTransformId);
  const prunedGroups: LogicalPlaybackGroupSpec[] = [];
  for (const grp of spec.logicalPlaybackGroups) {
    const members = grp.members.filter((m) =>
      reachableSrcIds.has(m.logicalSourceId),
    );
    if (members.length > 0) {
      prunedGroups.push({ ...grp, members });
    }
  }
  return {
    logicalSources: orderedSrc,
    ...(prunedGroups.length > 0 ? { logicalPlaybackGroups: prunedGroups } : {}),
    logicalTransforms: orderedTx,
    targetTransformId,
    outputId,
  };
}

export function snapshotLogicalTransformGraph(
  sourceValue: string,
  inventory: VisualizationSourcesInventory | null,
): LogicalTransformGraphSnapshot | null {
  if (!sourceValue.startsWith("derived:")) return null;
  const [streamKey, outId] = sourceValue.slice("derived:".length).split("|");
  const activeOut = findActiveOutput(inventory, streamKey);
  if (activeOut?.resource_kind !== "transform") return null;
  const acc: BuildAccum = {
    logicalSources: [],
    logicalTransforms: [],
    sourceIdByKey: new Map(),
    transformIdByStreamKey: new Map(),
    groupMembers: new Map(),
    inventory,
  };
  const fallbackProj: ChannelProjectionSpec = {
    channels: "ALL",
    aggregationKind: "multi_channel_independent",
  };
  const targetTransformId = ensureLogicalTransform(
    streamKey,
    activeOut,
    fallbackProj,
    acc,
    new Set(),
  );
  const logicalPlaybackGroups: LogicalPlaybackGroupSpec[] = [
    ...acc.groupMembers.entries(),
  ].map(([logicalGroupId, grp]) => ({
    logicalGroupId,
    loop: grp.loop,
    speed: grp.speed,
    members: [...grp.membersBySourceId.values()],
  }));
  return {
    logicalSources: acc.logicalSources,
    ...(logicalPlaybackGroups.length > 0 ? { logicalPlaybackGroups } : {}),
    logicalTransforms: acc.logicalTransforms,
    targetTransformId,
    outputId: outId || (Object.keys(activeOut.output_ids).at(0) ?? "psd"),
  };
}
