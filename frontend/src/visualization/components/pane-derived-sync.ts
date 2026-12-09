/**
 * Pane-owned derived transform DAG reconstruction & transactional lease
 * ownership (C17-A, C18-B).
 *
 * Reconstructs reachable derived transform graphs topologically on top of this
 * pane's synchronized capture replays without modifying sibling producers.
 * Newly acquired nodes stay provisional for the sync pass and are either
 * committed atomically or unwound completely on cancellation/error without
 * disturbing reused committed or newer-pass ownership.
 */

import { CHANNEL_MODE_PRESETS } from "../channel-modes";
import { adaptProjectionToOutputChannels } from "./pane-binding-helpers";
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
  readonly outputSnapshot?: ActiveOutputInventory;
  readonly captureIds?: readonly string[];
  readonly upstreamNodeKeys?: readonly string[];
}

export interface ProvisionalDerivedTracker {
  readonly staged: Map<string, OwnedDerivedLease>;
  readonly createdLeaseIds: string[];
  readonly retainedKeys: Set<string>;
}

export function createProvisionalDerivedTracker(): ProvisionalDerivedTracker {
  return {
    staged: new Map<string, OwnedDerivedLease>(),
    createdLeaseIds: [],
    retainedKeys: new Set<string>(),
  };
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
  readonly provisional: ProvisionalDerivedTracker;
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

/** Unwind all uncommitted leases created during a cancelled or failed sync pass (C18-B). */
export async function unwindProvisionalDerivedLeases(
  api: VisualizationApi | undefined,
  tracker: ProvisionalDerivedTracker,
): Promise<void> {
  const toRelease = [...tracker.createdLeaseIds].toReversed();
  tracker.createdLeaseIds.length = 0;
  tracker.staged.clear();
  for (const leaseId of toRelease) {
    await api?.releaseLease(leaseId).catch(() => undefined);
  }
}

/** Commit staged leases into the pane owner map and release replaced/obsolete leases. */
export async function commitProvisionalDerivedLeases(
  api: VisualizationApi | undefined,
  ref: { current: Record<string, OwnedDerivedLease | null> } | undefined,
  tracker: ProvisionalDerivedTracker,
): Promise<void> {
  if (!ref) return;
  const obsoleteLeaseIds: string[] = [];
  const nextMap: Record<string, OwnedDerivedLease | null> = {};

  for (const [key, lease] of Object.entries(ref.current)) {
    if (!lease) continue;
    const replacement = tracker.staged.get(key);
    if (replacement) {
      if (replacement.leaseId !== lease.leaseId) {
        obsoleteLeaseIds.push(lease.leaseId);
      }
      nextMap[key] = replacement;
    } else if (tracker.retainedKeys.has(key)) {
      nextMap[key] = lease;
    } else {
      obsoleteLeaseIds.push(lease.leaseId);
    }
  }
  for (const [key, stagedLease] of tracker.staged.entries()) {
    nextMap[key] = stagedLease;
  }
  ref.current = nextMap;
  tracker.createdLeaseIds.length = 0;
  tracker.staged.clear();

  for (const leaseId of obsoleteLeaseIds) {
    await api?.releaseLease(leaseId).catch(() => undefined);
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

export function hasOwnedDerivedForSource(
  paneId: string,
  sourceValue: string,
  derivedOwnedLeasesRef?: {
    current: Record<string, OwnedDerivedLease | null>;
  },
): boolean {
  if (!sourceValue.startsWith("derived:") || !derivedOwnedLeasesRef) {
    return false;
  }
  const [rootKey] = sourceValue.slice("derived:".length).split("|");
  return Boolean(derivedOwnedLeasesRef.current[`${paneId}:${rootKey}`]);
}

/**
 * Return all originating capture IDs needed to reconstruct a `derived:` DAG
 * under pane ownership, falling back to this pane's already-owned snapshot
 * when the original producer has closed (C25-A / F33).
 */
export function collectReconstructibleCaptureIds(
  sourceValue: string,
  inventory: VisualizationSourcesInventory | null,
  ownedCtx?: {
    readonly paneId: string;
    readonly derivedOwnedLeasesRef?: {
      current: Record<string, OwnedDerivedLease | null>;
    };
  },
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

  if (walk(rootKey)) return [...captures];
  if (ownedCtx?.derivedOwnedLeasesRef) {
    const owned =
      ownedCtx.derivedOwnedLeasesRef.current[`${ownedCtx.paneId}:${rootKey}`];
    if (owned?.captureIds?.length) return owned.captureIds;
  }
  return [];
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
  readonly provisional: ProvisionalDerivedTracker;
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
  const staged = ctx.provisional.staged.get(nodeKey);
  if (staged?.specKey === specKey) {
    ctx.provisional.retainedKeys.add(nodeKey);
    ctx.nodeMemo.set(origStreamKey, staged.streamOutputKey);
    return staged.streamOutputKey;
  }
  const committed = ctx.derivedOwnedLeasesRef.current[nodeKey];
  if (committed?.specKey === specKey) {
    ctx.provisional.retainedKeys.add(nodeKey);
    ctx.nodeMemo.set(origStreamKey, committed.streamOutputKey);
    return committed.streamOutputKey;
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
  ctx.provisional.createdLeaseIds.push(created.lease_id);
  if (!ctx.isAlive()) return null;
  const lease: OwnedDerivedLease = {
    leaseId: created.lease_id,
    streamOutputKey: created.stream_output_key,
    specKey,
    outputSnapshot: out,
    captureIds: [...ctx.captureBindings.keys()],
    upstreamNodeKeys: [...ctx.provisional.retainedKeys],
  };
  ctx.provisional.staged.set(nodeKey, lease);
  ctx.provisional.retainedKeys.add(nodeKey);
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

function retainOwnedSubgraph(
  ctx: ReconstructCtx,
  nodeKey: string,
  committed: OwnedDerivedLease,
): void {
  ctx.provisional.retainedKeys.add(nodeKey);
  for (const upKey of committed.upstreamNodeKeys ?? []) {
    if (ctx.derivedOwnedLeasesRef.current[upKey]) {
      ctx.provisional.retainedKeys.add(upKey);
    }
  }
}

async function reconstructDerivedNode(
  ctx: ReconstructCtx,
  origStreamKey: string,
): Promise<string | null> {
  const memoHit = ctx.nodeMemo.get(origStreamKey);
  if (memoHit) return memoHit;
  if (ctx.visiting.has(origStreamKey)) return null;
  const out = findOutput(ctx.inventory, origStreamKey);
  if (!out) {
    // C25-A / F33: Original producer closed; retain this pane's owned clone if active.
    const nodeKey = `${ctx.paneId}:${origStreamKey}`;
    const committed = ctx.derivedOwnedLeasesRef.current[nodeKey];
    if (committed) {
      retainOwnedSubgraph(ctx, nodeKey, committed);
      ctx.nodeMemo.set(origStreamKey, committed.streamOutputKey);
      return committed.streamOutputKey;
    }
    return null;
  }
  const inputEntries = Object.entries(out.input_bindings ?? {});
  if (
    out.resource_kind !== "transform" ||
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
  const committedRoot =
    derivedOwnedLeasesRef.current[`${opts.paneId}:${streamKey}`];
  const out =
    findOutput(opts.inventory, streamKey) ??
    (committedRoot
      ? (findOutput(opts.inventory, committedRoot.streamOutputKey) ??
        committedRoot.outputSnapshot)
      : undefined);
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
      provisional: opts.provisional,
      visiting: new Set<string>(),
      isAlive: opts.isAlive,
    },
    streamKey,
  );
  if (!ownedKey) return null;
  const kind = out.output_ids[outId] as
    UserSlotBinding["payloadKind"] | undefined;
  if (!kind) return null;
  const baseProjection =
    CHANNEL_MODE_PRESETS.find((m) => m.id === opts.channelModeId)?.projection ??
    CHANNEL_MODE_PRESETS[0].projection;
  const projection = adaptProjectionToOutputChannels(
    baseProjection,
    out.channels,
  );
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
