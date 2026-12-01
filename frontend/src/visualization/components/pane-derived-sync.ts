/**
 * Pane-owned derived transform DAG reconstruction & lease ownership (C17-A).
 *
 * Reconstructs reachable derived transform graphs topologically on top of this
 * pane's synchronized capture replays without modifying sibling producers,
 * preserving every transform node, parameter, projection, and output ID, and
 * releasing obsolete owned leases on replacement, fallback, cancellation, or
 * disposal.
 */

import { CHANNEL_MODE_PRESETS } from "../channel-modes";
import type {
  ActiveOutputInventory,
  ChannelProjectionSpec,
  UserSlotBinding,
  VisualizationApi,
  VisualizationSourcesInventory,
} from "../contracts";

export interface OwnedDerivedLease {
  readonly leaseId: string;
  readonly streamOutputKey: string;
  readonly specKey: string;
}

export interface PaneDerivedSyncOpts {
  readonly api?: VisualizationApi;
  readonly clientId?: string;
  readonly paneId: string;
  readonly slotId: string;
  readonly sourceValue: string;
  readonly channelModeId: string;
  readonly inventory: VisualizationSourcesInventory | null;
  readonly captureBindings: ReadonlyMap<string, UserSlotBinding>;
  readonly derivedOwnedLeasesRef?: {
    current: Record<string, OwnedDerivedLease | null>;
  };
  readonly nodeMemo: Map<string, string>;
  readonly retainedKeys: Set<string>;
  readonly isAlive: () => boolean;
}

type InputBindingMap = Record<
  string,
  {
    readonly stream_output_key: string;
    readonly output_id: string;
    readonly projection: ChannelProjectionSpec;
  }
>;

function mintDerivedToken(paneId: string, nodeTag: string): string {
  const safeTag = nodeTag.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 24);
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return `drv-${paneId}-${safeTag}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `drv-${paneId}-${safeTag}-${String(Date.now())}`;
}

function omitLeaseKey(
  map: Record<string, OwnedDerivedLease | null>,
  keyToRemove: string,
): Record<string, OwnedDerivedLease | null> {
  return Object.fromEntries(
    Object.entries(map).filter(([k]) => k !== keyToRemove),
  );
}

export async function releaseOwnedDerivedLease(
  api: VisualizationApi | undefined,
  ref: { current: Record<string, OwnedDerivedLease | null> } | undefined,
  key: string,
): Promise<void> {
  const existing = ref?.current[key];
  if (!existing) return;
  ref.current = omitLeaseKey(ref.current, key);
  await api?.releaseLease(existing.leaseId).catch(() => undefined);
}

/** Release every owned derived lease whose key was not retained in this sync pass. */
export async function releaseObsoleteDerivedLeases(
  api: VisualizationApi | undefined,
  ref: { current: Record<string, OwnedDerivedLease | null> } | undefined,
  retainedKeys: ReadonlySet<string>,
): Promise<void> {
  if (!ref) return;
  const obsolete = Object.entries(ref.current).filter(
    ([key, lease]) => Boolean(lease) && !retainedKeys.has(key),
  );
  for (const [key, lease] of obsolete) {
    if (!lease) continue;
    ref.current = omitLeaseKey(ref.current, key);
    await api?.releaseLease(lease.leaseId).catch(() => undefined);
  }
}

function findOutput(
  inventory: VisualizationSourcesInventory | null,
  streamKey: string,
): ActiveOutputInventory | undefined {
  return inventory?.active_outputs.find(
    (o) => o.stream_output_key === streamKey,
  );
}

/**
 * Return all originating capture IDs needed to reconstruct a `derived:` DAG
 * under pane ownership. Returns empty when the transform graph is opaque or
 * lacks complete transform/input definitions.
 */
export function collectReconstructibleCaptureIds(
  sourceValue: string,
  inventory: VisualizationSourcesInventory | null,
): readonly string[] {
  if (!sourceValue.startsWith("derived:")) return [];
  const [rootKey] = sourceValue.slice("derived:".length).split("|");
  const captures = new Set<string>();
  const visiting = new Set<string>();
  const visited = new Set<string>();

  function walk(streamKey: string): boolean {
    if (visited.has(streamKey)) return true;
    if (visiting.has(streamKey)) return false;
    const out = findOutput(inventory, streamKey);
    if (!out) return false;
    if (out.resource_kind !== "transform") {
      if (out.capture_id) captures.add(out.capture_id);
      visited.add(streamKey);
      return true;
    }
    const entries = Object.values(out.input_bindings ?? {});
    if (!out.transform_id || entries.length === 0) return false;
    visiting.add(streamKey);
    for (const bind of entries) {
      if (!walk(bind.stream_output_key)) return false;
    }
    visiting.delete(streamKey);
    visited.add(streamKey);
    return true;
  }

  return walk(rootKey) ? [...captures] : [];
}

interface ReconstructCtx {
  readonly api: VisualizationApi;
  readonly clientId: string;
  readonly paneId: string;
  readonly inventory: VisualizationSourcesInventory | null;
  readonly captureBindings: ReadonlyMap<string, UserSlotBinding>;
  readonly derivedOwnedLeasesRef: {
    current: Record<string, OwnedDerivedLease | null>;
  };
  readonly nodeMemo: Map<string, string>;
  readonly retainedKeys: Set<string>;
  readonly visiting: Set<string>;
  readonly isAlive: () => boolean;
}

async function ensureNodeLease(
  ctx: ReconstructCtx,
  origStreamKey: string,
  out: ActiveOutputInventory,
  remapped: InputBindingMap,
): Promise<string | null> {
  const nodeKey = `${ctx.paneId}:${origStreamKey}`;
  const specKey = JSON.stringify({
    tx: out.transform_id,
    ver: out.transform_version ?? "1.0.0",
    params: out.transform_params ?? {},
    remapped,
  });
  const cached = ctx.derivedOwnedLeasesRef.current[nodeKey];
  if (cached?.specKey === specKey) {
    ctx.retainedKeys.add(nodeKey);
    ctx.nodeMemo.set(origStreamKey, cached.streamOutputKey);
    return cached.streamOutputKey;
  }
  const created = await ctx.api.createTransformInstance({
    client_id: ctx.clientId,
    pane_id: ctx.paneId,
    subscription_key: `derived:${nodeKey}`,
    acquisition_token: mintDerivedToken(ctx.paneId, origStreamKey),
    transform_id: out.transform_id ?? "",
    transform_version: out.transform_version ?? "1.0.0",
    input_bindings: remapped,
    params: out.transform_params ?? {},
  });
  if (!ctx.isAlive()) {
    await ctx.api.releaseLease(created.lease_id).catch(() => undefined);
    return null;
  }
  if (cached) {
    await ctx.api.releaseLease(cached.leaseId).catch(() => undefined);
  }
  ctx.derivedOwnedLeasesRef.current[nodeKey] = {
    leaseId: created.lease_id,
    streamOutputKey: created.stream_output_key,
    specKey,
  };
  ctx.retainedKeys.add(nodeKey);
  ctx.nodeMemo.set(origStreamKey, created.stream_output_key);
  return created.stream_output_key;
}

async function remapSingleInputBinding(
  ctx: ReconstructCtx,
  bind: InputBindingMap[string],
): Promise<{
  readonly binding: InputBindingMap[string];
  readonly rebound: boolean;
} | null> {
  const upOut = findOutput(ctx.inventory, bind.stream_output_key);
  if (!upOut) return null;
  if (upOut.resource_kind === "transform") {
    const ownedUpKey = await reconstructDerivedNode(
      ctx,
      bind.stream_output_key,
    );
    if (!ownedUpKey) return null;
    return {
      rebound: true,
      binding: {
        stream_output_key: ownedUpKey,
        output_id: bind.output_id,
        projection: bind.projection,
      },
    };
  }
  const ownedCap = upOut.capture_id
    ? ctx.captureBindings.get(upOut.capture_id)
    : undefined;
  return {
    rebound: Boolean(ownedCap),
    binding: {
      stream_output_key: ownedCap
        ? ownedCap.streamOutputKey
        : bind.stream_output_key,
      output_id: bind.output_id,
      projection: bind.projection,
    },
  };
}

async function reconstructDerivedNode(
  ctx: ReconstructCtx,
  origStreamKey: string,
): Promise<string | null> {
  const memoHit = ctx.nodeMemo.get(origStreamKey);
  if (memoHit) return memoHit;
  if (ctx.visiting.has(origStreamKey)) return null;
  const out = findOutput(ctx.inventory, origStreamKey);
  const inputEntries = Object.entries(out?.input_bindings ?? {});
  if (
    out?.resource_kind !== "transform" ||
    !out.transform_id ||
    inputEntries.length === 0
  ) {
    return null;
  }
  ctx.visiting.add(origStreamKey);
  const remapped: InputBindingMap = {};
  let reboundCount = 0;

  for (const [inSlot, bind] of inputEntries) {
    const res = await remapSingleInputBinding(ctx, bind);
    if (!res) {
      ctx.visiting.delete(origStreamKey);
      return null;
    }
    if (res.rebound) reboundCount += 1;
    remapped[inSlot] = res.binding;
  }
  ctx.visiting.delete(origStreamKey);
  if (reboundCount === 0) return null;
  return ensureNodeLease(ctx, origStreamKey, out, remapped);
}

export async function tryAcquirePaneOwnedDerived(
  opts: PaneDerivedSyncOpts,
): Promise<UserSlotBinding | null> {
  const { api, clientId, derivedOwnedLeasesRef, slotId, sourceValue } = opts;
  if (!api || !clientId || !derivedOwnedLeasesRef) return null;
  const [streamKey, outId] = sourceValue.slice("derived:".length).split("|");
  const out = findOutput(opts.inventory, streamKey);
  if (out?.resource_kind !== "transform") return null;

  const ownedKey = await reconstructDerivedNode(
    {
      api,
      clientId,
      paneId: opts.paneId,
      inventory: opts.inventory,
      captureBindings: opts.captureBindings,
      derivedOwnedLeasesRef,
      nodeMemo: opts.nodeMemo,
      retainedKeys: opts.retainedKeys,
      visiting: new Set<string>(),
      isAlive: opts.isAlive,
    },
    streamKey,
  );
  if (!ownedKey) return null;
  const kind = out.output_ids[outId] as
    UserSlotBinding["payloadKind"] | undefined;
  if (!kind) return null;
  const projection =
    CHANNEL_MODE_PRESETS.find((m) => m.id === opts.channelModeId)?.projection ??
    CHANNEL_MODE_PRESETS[0].projection;
  return {
    slotId,
    sourceLabel: `${out.label} (pane-synced)`,
    streamOutputKey: ownedKey,
    outputId: outId,
    payloadKind: kind,
    units: out.units_by_output[outId] ?? "uV",
    projection,
  };
}
