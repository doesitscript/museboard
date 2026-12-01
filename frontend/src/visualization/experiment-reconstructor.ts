/**
 * Topological runtime reconstructor for saved ExperimentRecords (F16 / C10-A).
 *
 * After complete runtime teardown, instantiates fresh backend replays (honoring
 * exact startSeconds, endSeconds, fresh logicalPlaybackGroup IDs, member offsets,
 * and loop/speed policy) and chained transforms in topological DAG order.
 */

import type {
  CreateTransformBody,
  ExperimentRecord,
  ExperimentSpec,
  LogicalSourceSpec,
  LogicalTransformSpec,
  VisualizationApi,
  VisualizationSourcesInventory,
} from "./contracts";
import {
  reconstructPanesFromExperiment,
  type WorkspacePaneModel,
} from "./experiment-serializer";
import type { PlaybackManager } from "./playback-manager";

export interface ReconstructedExperimentRuntime {
  readonly panes: readonly WorkspacePaneModel[];
  readonly resolvedTransformKeys: ReadonlyMap<string, string>;
  readonly resolvedGroupIds: ReadonlyMap<string, string>;
  readonly leaseIds: readonly string[];
  readonly replayIds: readonly string[];
}

interface SourcePlaybackPolicy {
  readonly runtimeGroupId: string | null;
  readonly memberOffsetSec: number;
  readonly loop: boolean;
  readonly speed: number;
}

let reopenNonceSeq = 0;
function mintReopenNonce(): string {
  reopenNonceSeq += 1;
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID().slice(0, 8);
  }
  return `${String(Date.now())}-${String(reopenNonceSeq)}`;
}

function topologicalOrder(
  transforms: readonly LogicalTransformSpec[],
): readonly LogicalTransformSpec[] {
  const byId = new Map(transforms.map((t) => [t.logicalTransformId, t]));
  const ordered: LogicalTransformSpec[] = [];
  const state = new Map<string, "visiting" | "done">();

  function visit(tx: LogicalTransformSpec): void {
    const st = state.get(tx.logicalTransformId);
    if (st === "done") return;
    if (st === "visiting") {
      throw new Error(
        `Cyclic transform dependency at ${tx.logicalTransformId}`,
      );
    }
    state.set(tx.logicalTransformId, "visiting");
    for (const ref of Object.values(tx.inputRefs)) {
      if (ref.refKind === "transform") {
        const dep = byId.get(ref.logicalId);
        if (dep) visit(dep);
      }
    }
    state.set(tx.logicalTransformId, "done");
    ordered.push(tx);
  }

  for (const tx of transforms) {
    visit(tx);
  }
  return ordered;
}

export function allocateFreshGroupIds(
  spec: ExperimentSpec,
  recordId: string,
  nonce = mintReopenNonce(),
): Map<string, string> {
  const resolvedGroupIds = new Map<string, string>();
  for (const grp of spec.logicalPlaybackGroups) {
    resolvedGroupIds.set(
      grp.logicalGroupId,
      `grp-${recordId.slice(0, 8)}-${grp.logicalGroupId}-${nonce}`,
    );
  }
  for (const pane of spec.panes) {
    const rawGroupId = pane.localPlayback.logicalGroupId;
    if (rawGroupId && !resolvedGroupIds.has(rawGroupId)) {
      resolvedGroupIds.set(
        rawGroupId,
        `grp-${recordId.slice(0, 8)}-${rawGroupId}-${nonce}`,
      );
    }
  }
  return resolvedGroupIds;
}

function applyExplicitSourcePolicies(
  sources: readonly LogicalSourceSpec[],
  policyBySourceId: Map<string, SourcePlaybackPolicy>,
): void {
  for (const src of sources) {
    if (policyBySourceId.has(src.logicalId)) continue;
    const hasLoop = src.loop !== undefined && src.loop !== null;
    const hasSpeed = src.speed !== undefined && src.speed !== null;
    if (!hasLoop && !hasSpeed) continue;
    policyBySourceId.set(src.logicalId, {
      runtimeGroupId: null,
      memberOffsetSec: 0,
      loop: src.loop ?? true,
      speed: src.speed ?? 1.0,
    });
  }
}

function applyLegacyPanePolicies(
  spec: ExperimentSpec,
  resolvedGroupIds: ReadonlyMap<string, string>,
  policyBySourceId: Map<string, SourcePlaybackPolicy>,
): void {
  for (const pane of spec.panes) {
    const ref = pane.userSlotRefs.signal ?? Object.values(pane.userSlotRefs)[0];
    if (ref?.refKind !== "source" || policyBySourceId.has(ref.logicalId)) {
      continue;
    }
    const grpId = pane.localPlayback.logicalGroupId
      ? (resolvedGroupIds.get(pane.localPlayback.logicalGroupId) ?? null)
      : null;
    policyBySourceId.set(ref.logicalId, {
      runtimeGroupId: grpId,
      memberOffsetSec: 0,
      loop: pane.localPlayback.loop,
      speed: pane.localPlayback.speed,
    });
  }
}

function buildSourcePolicies(
  spec: ExperimentSpec,
  recordId: string,
  nonce: string,
): {
  readonly resolvedGroupIds: Map<string, string>;
  readonly policyBySourceId: Map<string, SourcePlaybackPolicy>;
} {
  const resolvedGroupIds = allocateFreshGroupIds(spec, recordId, nonce);
  const policyBySourceId = new Map<string, SourcePlaybackPolicy>();

  // 1. Map every logicalPlaybackGroup member to its fresh runtime group ID.
  for (const grp of spec.logicalPlaybackGroups) {
    const freshGroupId = resolvedGroupIds.get(grp.logicalGroupId) ?? null;
    for (const member of grp.members) {
      policyBySourceId.set(member.logicalSourceId, {
        runtimeGroupId: freshGroupId,
        memberOffsetSec: member.memberOffsetSec,
        loop: grp.loop,
        speed: grp.speed,
      });
    }
  }

  // 2. Preserve explicit loop/speed persisted on ungrouped logicalSources (C11-A).
  applyExplicitSourcePolicies(spec.logicalSources, policyBySourceId);

  // 3. Legacy v1 fallback for direct-source panes whose logicalSource omitted loop/speed.
  applyLegacyPanePolicies(spec, resolvedGroupIds, policyBySourceId);

  return { resolvedGroupIds, policyBySourceId };
}

function isCaptureUsable(
  capId: string | null,
  missingSet: ReadonlySet<string>,
  inventory: VisualizationSourcesInventory | null,
  availableCaptures: ReadonlySet<string>,
): capId is string {
  if (!capId || missingSet.has(capId)) return false;
  return inventory === null || availableCaptures.has(capId);
}

function buildReopenReplayParams(opts: {
  readonly recordId: string;
  readonly nonce: string;
  readonly logicalId: string;
  readonly captureId: string;
  readonly src: LogicalSourceSpec;
  readonly policy: SourcePlaybackPolicy | undefined;
}) {
  return {
    paneId: `exp-${opts.recordId}-${opts.nonce}`,
    subscriptionKey: `exp-src:${opts.logicalId}:${opts.nonce}`,
    captureId: opts.captureId,
    groupId: opts.policy?.runtimeGroupId ?? null,
    memberOffsetSec: opts.policy?.memberOffsetSec ?? 0,
    startSeconds: opts.src.startSeconds ?? 0,
    endSeconds: opts.src.endSeconds ?? null,
    loop: opts.policy?.loop ?? true,
    speed: opts.policy?.speed ?? 1.0,
  };
}

export async function reconstructExperimentGraph(opts: {
  readonly record: ExperimentRecord;
  readonly inventory: VisualizationSourcesInventory | null;
  readonly client: VisualizationApi;
  readonly playbackManager: PlaybackManager;
  readonly clientId: string;
}): Promise<ReconstructedExperimentRuntime> {
  const { record, inventory, client, playbackManager, clientId } = opts;
  if (record.unsupportedSchemaVersion || !record.spec) {
    return {
      panes: [],
      resolvedTransformKeys: new Map(),
      resolvedGroupIds: new Map(),
      leaseIds: [],
      replayIds: [],
    };
  }
  const spec = record.spec;
  const nonce = mintReopenNonce();
  const sourceById = new Map<string, LogicalSourceSpec>(
    spec.logicalSources.map((s) => [s.logicalId, s]),
  );
  const { resolvedGroupIds, policyBySourceId } = buildSourcePolicies(
    spec,
    record.id,
    nonce,
  );
  const availableCaptures = new Set(
    (inventory?.captures ?? []).map((c) => c.capture_id),
  );
  const missingSet = new Set(record.missingCaptureIds);

  const sourceStreamKeys = new Map<string, string>();
  const resolvedTransformKeys = new Map<string, string>();
  const leaseIds: string[] = [];
  const replayIds: string[] = [];

  async function ensureSourceKey(logicalId: string): Promise<string | null> {
    const existing = sourceStreamKeys.get(logicalId);
    if (existing) return existing;
    const src = sourceById.get(logicalId);
    if (!src) return null;
    if (src.kind === "live") {
      const liveKey = inventory?.live?.stream_output_key ?? null;
      if (liveKey) sourceStreamKeys.set(logicalId, liveKey);
      return liveKey;
    }
    const capId = src.captureId ?? null;
    if (!isCaptureUsable(capId, missingSet, inventory, availableCaptures)) {
      return null;
    }
    const replay = await playbackManager.startReplay(
      buildReopenReplayParams({
        recordId: record.id,
        nonce,
        logicalId,
        captureId: capId,
        src,
        policy: policyBySourceId.get(logicalId),
      }),
    );
    replayIds.push(replay.playbackId);
    sourceStreamKeys.set(logicalId, replay.streamOutputKey);
    return replay.streamOutputKey;
  }

  for (const tx of topologicalOrder(spec.logicalTransforms)) {
    const inputBindings: Record<
      string,
      CreateTransformBody["input_bindings"][string]
    > = {};
    let resolvable = true;
    for (const [slotId, ref] of Object.entries(tx.inputRefs)) {
      const streamKey =
        ref.refKind === "source"
          ? await ensureSourceKey(ref.logicalId)
          : (resolvedTransformKeys.get(ref.logicalId) ?? null);
      if (!streamKey) {
        resolvable = false;
        break;
      }
      inputBindings[slotId] = {
        stream_output_key: streamKey,
        output_id: ref.outputId,
        projection: ref.projection,
      };
    }
    if (!resolvable) continue;

    const reply = await client.createTransformInstance({
      client_id: clientId,
      pane_id: `exp-${record.id}-${nonce}`,
      subscription_key: `exp-tx:${tx.logicalTransformId}:${nonce}`,
      acquisition_token: `tok-${tx.logicalTransformId}-${nonce}`,
      transform_id: tx.transformId,
      transform_version: tx.transformVersion,
      input_bindings: inputBindings,
      params: { ...tx.params },
    });
    leaseIds.push(reply.lease_id);
    resolvedTransformKeys.set(tx.logicalTransformId, reply.stream_output_key);
  }

  const panes = reconstructPanesFromExperiment(
    record,
    inventory,
    resolvedTransformKeys,
    resolvedGroupIds,
  );
  return {
    panes,
    resolvedTransformKeys,
    resolvedGroupIds,
    leaseIds,
    replayIds,
  };
}
