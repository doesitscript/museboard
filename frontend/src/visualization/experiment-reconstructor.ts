/**
 * Topological runtime reconstructor for saved ExperimentRecords (F16).
 *
 * After complete runtime teardown, instantiates fresh backend replay +
 * transform leases in topological DAG order preserving exact transform versions,
 * normalized parameters, sharing identity, and multi-hop transform chains.
 */

import type {
  CreateTransformBody,
  ExperimentRecord,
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
  readonly leaseIds: readonly string[];
  readonly replayIds: readonly string[];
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
      leaseIds: [],
      replayIds: [],
    };
  }
  const spec = record.spec;
  const sourceById = new Map<string, LogicalSourceSpec>(
    spec.logicalSources.map((s) => [s.logicalId, s]),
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
    if (
      !capId ||
      missingSet.has(capId) ||
      (inventory !== null && !availableCaptures.has(capId))
    ) {
      return null;
    }
    const replay = await playbackManager.startReplay({
      paneId: `exp-${record.id}`,
      subscriptionKey: `exp-src:${logicalId}`,
      captureId: capId,
      groupId: null,
      loop: true,
      speed: 1.0,
    });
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
      pane_id: `exp-${record.id}`,
      subscription_key: `exp-tx:${tx.logicalTransformId}`,
      acquisition_token: `tok-${tx.logicalTransformId}-${String(Date.now())}`,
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
  );
  return { panes, resolvedTransformKeys, leaseIds, replayIds };
}
