/**
 * Internal graph-building and snapshot-import helpers for experiment-serializer.ts.
 */

import type {
  ActiveOutputInventory,
  ChannelProjectionSpec,
  ExperimentPaneSpec,
  ExperimentSpec,
  LogicalInputRef,
  LogicalPlaybackGroupSpec,
  LogicalPlaybackMember,
  LogicalSourceSpec,
  LogicalTransformSpec,
  VisualizationSourcesInventory,
} from "./contracts";

export interface LogicalTransformGraphSnapshot {
  readonly logicalSources: readonly LogicalSourceSpec[];
  readonly logicalPlaybackGroups?: readonly LogicalPlaybackGroupSpec[];
  readonly logicalTransforms: readonly LogicalTransformSpec[];
  readonly targetTransformId: string;
  readonly outputId: string;
}

export interface GroupAccum {
  loop: boolean;
  speed: number;
  readonly membersBySourceId: Map<string, LogicalPlaybackMember>;
}

export interface BuildAccum {
  readonly logicalSources: LogicalSourceSpec[];
  readonly logicalTransforms: LogicalTransformSpec[];
  readonly sourceIdByKey: Map<string, string>;
  readonly transformIdByStreamKey: Map<string, string>;
  readonly groupMembers: Map<string, GroupAccum>;
  readonly inventory: VisualizationSourcesInventory | null;
}

export interface SourceSpecOptions {
  readonly sourceKey: string;
  readonly captureId: string | null;
  readonly startSeconds?: number | null;
  readonly endSeconds?: number | null;
  readonly loop?: boolean | null;
  readonly speed?: number | null;
  readonly markerRangeId?: string | null;
  readonly markerRevisionSnapshot?: number | null;
}

export function ensureLogicalSource(
  acc: BuildAccum,
  opts: SourceSpecOptions,
): string {
  const existing = acc.sourceIdByKey.get(opts.sourceKey);
  if (existing) return existing;
  const logicalId = `src-${String(acc.logicalSources.length + 1)}`;
  acc.sourceIdByKey.set(opts.sourceKey, logicalId);
  const spec: LogicalSourceSpec = {
    logicalId,
    kind: opts.captureId ? "capture" : "live",
    captureId: opts.captureId,
    ...(opts.startSeconds !== undefined && opts.startSeconds !== null
      ? { startSeconds: opts.startSeconds }
      : {}),
    ...(opts.endSeconds !== undefined && opts.endSeconds !== null
      ? { endSeconds: opts.endSeconds }
      : {}),
    ...(opts.loop !== undefined && opts.loop !== null
      ? { loop: opts.loop }
      : {}),
    ...(opts.speed !== undefined && opts.speed !== null
      ? { speed: opts.speed }
      : {}),
    ...(opts.markerRangeId ? { markerRangeId: opts.markerRangeId } : {}),
    ...(opts.markerRevisionSnapshot !== undefined &&
    opts.markerRevisionSnapshot !== null
      ? { markerRevisionSnapshot: opts.markerRevisionSnapshot }
      : {}),
  };
  acc.logicalSources.push(spec);
  return logicalId;
}

export function recordGroupMember(
  acc: BuildAccum,
  groupId: string,
  member: LogicalPlaybackMember,
  policy: { readonly loop: boolean; readonly speed: number },
): void {
  const existing = acc.groupMembers.get(groupId) ?? {
    loop: policy.loop,
    speed: policy.speed,
    membersBySourceId: new Map<string, LogicalPlaybackMember>(),
  };
  existing.membersBySourceId.set(member.logicalSourceId, member);
  acc.groupMembers.set(groupId, existing);
}

export function findActiveOutput(
  inventory: VisualizationSourcesInventory | null,
  streamKey: string,
): ActiveOutputInventory | undefined {
  return inventory?.active_outputs.find(
    (o) => o.stream_output_key === streamKey,
  );
}

function upstreamSourceOpts(
  streamKey: string,
  upstream: ActiveOutputInventory | undefined,
): SourceSpecOptions {
  const captureId = upstream?.capture_id ?? null;
  if (!captureId || !upstream) {
    return { sourceKey: "live", captureId: null };
  }
  return {
    sourceKey: `stream:${streamKey}`,
    captureId,
    startSeconds: upstream.start_seconds ?? null,
    endSeconds: upstream.end_seconds ?? null,
    loop: upstream.loop ?? null,
    speed: upstream.speed ?? null,
  };
}

function recordUpstreamSource(
  streamKey: string,
  upstream: ActiveOutputInventory | undefined,
  acc: BuildAccum,
): string {
  const opts = upstreamSourceOpts(streamKey, upstream);
  const logicalSourceId = ensureLogicalSource(acc, opts);
  if (opts.captureId && upstream?.group_id) {
    recordGroupMember(
      acc,
      upstream.group_id,
      {
        logicalSourceId,
        memberOffsetSec: upstream.member_offset_sec ?? 0,
      },
      { loop: upstream.loop ?? true, speed: upstream.speed ?? 1.0 },
    );
  }
  return logicalSourceId;
}

export function ensureLogicalTransform(
  streamKey: string,
  activeOut: ActiveOutputInventory | undefined,
  fallbackProjection: ChannelProjectionSpec,
  acc: BuildAccum,
  visiting: Set<string>,
): string {
  const existing = acc.transformIdByStreamKey.get(streamKey);
  if (existing) return existing;

  visiting.add(streamKey);
  const inputRefs = buildTransformInputRefs(
    activeOut,
    fallbackProjection,
    acc,
    visiting,
  );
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

function buildTransformInputRefs(
  activeOut: ActiveOutputInventory | undefined,
  fallbackProjection: ChannelProjectionSpec,
  acc: BuildAccum,
  visiting: Set<string>,
): Record<string, LogicalInputRef> {
  const bindings = activeOut?.input_bindings;
  if (!bindings || Object.keys(bindings).length === 0) {
    const captureId = activeOut?.capture_id ?? null;
    const backingSrcId = ensureLogicalSource(acc, {
      sourceKey: captureId ? `capture:${captureId}` : "live",
      captureId,
    });
    return {
      signal: {
        refKind: "source",
        logicalId: backingSrcId,
        outputId: "raw",
        projection: fallbackProjection,
      },
    };
  }
  const inputRefs: Record<string, LogicalInputRef> = {};
  for (const [slotId, binding] of Object.entries(bindings)) {
    const upstream = findActiveOutput(acc.inventory, binding.stream_output_key);
    if (
      upstream?.resource_kind === "transform" &&
      !visiting.has(binding.stream_output_key)
    ) {
      const upstreamTxId = ensureLogicalTransform(
        binding.stream_output_key,
        upstream,
        binding.projection,
        acc,
        visiting,
      );
      inputRefs[slotId] = {
        refKind: "transform",
        logicalId: upstreamTxId,
        outputId: binding.output_id,
        projection: binding.projection,
      };
    } else {
      const logicalSourceId = recordUpstreamSource(
        binding.stream_output_key,
        upstream,
        acc,
      );
      inputRefs[slotId] = {
        refKind: "source",
        logicalId: logicalSourceId,
        outputId: binding.output_id,
        projection: binding.projection,
      };
    }
  }
  return inputRefs;
}

function snapshotSourceOpts(src: LogicalSourceSpec): SourceSpecOptions {
  if (src.kind !== "capture") {
    return { sourceKey: "live", captureId: null };
  }
  const parts = [
    src.logicalId,
    src.captureId ?? "",
    src.startSeconds ?? "",
    src.endSeconds ?? "",
    src.loop ?? "",
    src.speed ?? "",
  ];
  return {
    sourceKey: `snapshot:${parts.map(String).join(":")}`,
    captureId: src.captureId ?? null,
    startSeconds: src.startSeconds ?? null,
    endSeconds: src.endSeconds ?? null,
    loop: src.loop ?? null,
    speed: src.speed ?? null,
    markerRangeId: src.markerRangeId ?? null,
    markerRevisionSnapshot: src.markerRevisionSnapshot ?? null,
  };
}

function importSnapshotSources(
  snapshot: LogicalTransformGraphSnapshot,
  acc: BuildAccum,
): Map<string, string> {
  const srcMap = new Map<string, string>();
  for (const src of snapshot.logicalSources) {
    srcMap.set(
      src.logicalId,
      ensureLogicalSource(acc, snapshotSourceOpts(src)),
    );
  }
  for (const grp of snapshot.logicalPlaybackGroups ?? []) {
    for (const member of grp.members) {
      recordGroupMember(
        acc,
        grp.logicalGroupId,
        {
          ...member,
          logicalSourceId:
            srcMap.get(member.logicalSourceId) ?? member.logicalSourceId,
        },
        { loop: grp.loop, speed: grp.speed },
      );
    }
  }
  return srcMap;
}

export function importGraphSnapshot(
  snapshot: LogicalTransformGraphSnapshot,
  acc: BuildAccum,
): string {
  const srcMap = importSnapshotSources(snapshot, acc);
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
      const targetMap = ref.refKind === "source" ? srcMap : txMap;
      remappedInputs[slotId] = {
        ...ref,
        logicalId: targetMap.get(ref.logicalId) ?? ref.logicalId,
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

export interface GroupMemberMeta {
  readonly logicalGroupId: string;
  readonly loop: boolean;
  readonly speed: number;
  readonly memberOffsetSec: number;
}

export interface SlotReconstructDeps {
  readonly spec: ExperimentSpec;
  readonly sourceById: ReadonlyMap<string, LogicalSourceSpec>;
  readonly groupBySource: ReadonlyMap<string, GroupMemberMeta>;
  readonly resolvedTransformKeys?: ReadonlyMap<string, string>;
  readonly resolvedGroupIds?: ReadonlyMap<string, string>;
}

function mapGroupId(
  rawGroupId: string | null | undefined,
  resolvedGroupIds?: ReadonlyMap<string, string>,
): string | null {
  if (!rawGroupId) return null;
  return resolvedGroupIds?.get(rawGroupId) ?? rawGroupId;
}

function defaultSlotMeta(
  pane: ExperimentPaneSpec,
  deps: SlotReconstructDeps,
  isPrimary: boolean,
) {
  return {
    sourceValue: "live",
    logicalSourceId: null as string | null,
    logicalTransformGraph: null as LogicalTransformGraphSnapshot | null,
    startSeconds: isPrimary ? pane.localPlayback.startSeconds : undefined,
    endSeconds: isPrimary ? pane.localPlayback.endSeconds : undefined,
    loop: pane.localPlayback.loop,
    speed: pane.localPlayback.speed,
    groupId: isPrimary
      ? mapGroupId(pane.localPlayback.logicalGroupId, deps.resolvedGroupIds)
      : null,
    memberOffsetSec: undefined as number | undefined,
  };
}

function resolveCaptureSlotMeta(
  base: ReturnType<typeof defaultSlotMeta>,
  ref: LogicalInputRef,
  deps: SlotReconstructDeps,
) {
  const src = deps.sourceById.get(ref.logicalId);
  if (src?.kind !== "capture" || !src.captureId) {
    return { ...base, logicalSourceId: ref.logicalId };
  }
  const grp = deps.groupBySource.get(ref.logicalId);
  return {
    ...base,
    sourceValue: `capture:${src.captureId}`,
    logicalSourceId: ref.logicalId,
    startSeconds: src.startSeconds ?? base.startSeconds,
    endSeconds: src.endSeconds ?? base.endSeconds,
    loop: grp?.loop ?? src.loop ?? base.loop,
    speed: grp?.speed ?? src.speed ?? base.speed,
    groupId: grp
      ? mapGroupId(grp.logicalGroupId, deps.resolvedGroupIds)
      : base.groupId,
    memberOffsetSec: grp?.memberOffsetSec,
  };
}

export function resolveReconstructedSlot(
  pane: ExperimentPaneSpec,
  ref: LogicalInputRef | null | undefined,
  deps: SlotReconstructDeps,
  isPrimary: boolean,
) {
  const base = defaultSlotMeta(pane, deps, isPrimary);
  if (ref?.refKind === "transform") {
    const runtimeKey =
      deps.resolvedTransformKeys?.get(ref.logicalId) ??
      `logical:${ref.logicalId}`;
    return {
      ...base,
      sourceValue: `derived:${runtimeKey}|${ref.outputId}`,
      logicalTransformGraph: {
        logicalSources: deps.spec.logicalSources,
        logicalPlaybackGroups: deps.spec.logicalPlaybackGroups,
        logicalTransforms: deps.spec.logicalTransforms,
        targetTransformId: ref.logicalId,
        outputId: ref.outputId,
      },
    };
  }
  if (ref?.refKind !== "source") return base;
  return resolveCaptureSlotMeta(base, ref, deps);
}
