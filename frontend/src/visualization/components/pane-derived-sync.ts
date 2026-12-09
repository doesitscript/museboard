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
  OwnedDerivedInputOrigin,
  OwnedDerivedLease,
  ProvisionalDerivedTracker,
} from "./pane-derived-leases";
import type {
  ActiveOutputInventory,
  ChannelProjectionSpec,
  UserSlotBinding,
  VisualizationApi,
  VisualizationSourcesInventory,
} from "../contracts";

export {
  commitProvisionalDerivedLeases,
  createProvisionalDerivedTracker,
  releaseOwnedDerivedLease,
  unwindProvisionalDerivedLeases,
  type OwnedDerivedInputOrigin,
  type OwnedDerivedLease,
  type ProvisionalDerivedTracker,
} from "./pane-derived-leases";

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

function fallbackCaptureIdsFromOwned(
  streamKey: string,
  captures: Set<string>,
  ownedCtx?: {
    readonly paneId: string;
    readonly derivedOwnedLeasesRef?: {
      current: Record<string, OwnedDerivedLease | null>;
    };
  },
): boolean {
  const owned =
    ownedCtx?.derivedOwnedLeasesRef?.current[`${ownedCtx.paneId}:${streamKey}`];
  if (!owned?.captureIds?.length) return false;
  for (const cid of owned.captureIds) captures.add(cid);
  return true;
}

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
    if (!out) {
      if (!fallbackCaptureIdsFromOwned(streamKey, captures, ownedCtx)) {
        return false;
      }
      visited.add(streamKey);
      return true;
    }
    if (out.resource_kind !== "transform") {
      if (out.capture_id) captures.add(out.capture_id);
      visited.add(streamKey);
      return true;
    }
    const entries = Object.values(out.input_bindings ?? {});
    if (!out.transform_id || entries.length === 0) return false;
    visiting.add(streamKey);
    const allOk = entries.every((bind) => walk(bind.stream_output_key));
    visiting.delete(streamKey);
    if (!allOk) return false;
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
  readonly provisional: ProvisionalDerivedTracker;
  readonly visiting: Set<string>;
  readonly isAlive: () => boolean;
}

interface NodeLeaseMeta {
  readonly origStreamKey: string;
  readonly out: ActiveOutputInventory;
  readonly remapped: InputBindingMap;
  readonly inputOrigins: Readonly<Record<string, OwnedDerivedInputOrigin>>;
  readonly captureIds: readonly string[];
  readonly upstreamNodeKeys: readonly string[];
}

async function ensureNodeLease(
  ctx: ReconstructCtx,
  meta: NodeLeaseMeta,
): Promise<string | null> {
  const { origStreamKey, out, remapped } = meta;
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
    inputOrigins: meta.inputOrigins,
    remappedBindings: remapped,
    captureIds: meta.captureIds,
    upstreamNodeKeys: meta.upstreamNodeKeys,
  };
  ctx.provisional.staged.set(nodeKey, lease);
  ctx.provisional.retainedKeys.add(nodeKey);
  ctx.nodeMemo.set(origStreamKey, created.stream_output_key);
  return created.stream_output_key;
}

interface RemappedInputResult {
  readonly binding: InputBindingMap[string];
  readonly rebound: boolean;
  readonly origin: OwnedDerivedInputOrigin;
  readonly captureIds: readonly string[];
  readonly upstreamNodeKeys: readonly string[];
}

function collectOwnedCaptureIds(
  ctx: ReconstructCtx,
  origStreamKey: string,
): readonly string[] {
  const nodeKey = `${ctx.paneId}:${origStreamKey}`;
  const entry =
    ctx.provisional.staged.get(nodeKey) ??
    ctx.derivedOwnedLeasesRef.current[nodeKey];
  return entry?.captureIds ?? [];
}

async function remapTransformInput(
  ctx: ReconstructCtx,
  origUpKey: string,
  bind: InputBindingMap[string],
): Promise<RemappedInputResult | null> {
  const ownedUpKey = await reconstructDerivedNode(ctx, origUpKey);
  if (!ownedUpKey) return null;
  const upNodeKey = `${ctx.paneId}:${origUpKey}`;
  const upEntry =
    ctx.provisional.staged.get(upNodeKey) ??
    ctx.derivedOwnedLeasesRef.current[upNodeKey];
  return {
    rebound: true,
    origin: { kind: "transform", origStreamKey: origUpKey },
    captureIds: collectOwnedCaptureIds(ctx, origUpKey),
    upstreamNodeKeys: [upNodeKey, ...(upEntry?.upstreamNodeKeys ?? [])],
    binding: {
      stream_output_key: ownedUpKey,
      output_id: bind.output_id,
      projection: bind.projection,
    },
  };
}

async function remapDetachedInputBinding(
  ctx: ReconstructCtx,
  bind: InputBindingMap[string],
  committedOrigin: OwnedDerivedInputOrigin | undefined,
): Promise<RemappedInputResult | null> {
  const fallbackOrigin: OwnedDerivedInputOrigin | undefined =
    committedOrigin ??
    (ctx.derivedOwnedLeasesRef.current[
      `${ctx.paneId}:${bind.stream_output_key}`
    ]
      ? { kind: "transform", origStreamKey: bind.stream_output_key }
      : undefined);
  if (!fallbackOrigin) return null;
  if (fallbackOrigin.kind === "transform") {
    return remapTransformInput(ctx, fallbackOrigin.origStreamKey, bind);
  }
  if (fallbackOrigin.kind === "capture") {
    const ownedCap = ctx.captureBindings.get(fallbackOrigin.captureId);
    if (!ownedCap) return null;
    return {
      rebound: true,
      origin: fallbackOrigin,
      captureIds: [fallbackOrigin.captureId],
      upstreamNodeKeys: [],
      binding: {
        stream_output_key: ownedCap.streamOutputKey,
        output_id: bind.output_id,
        projection: bind.projection,
      },
    };
  }
  if (!findOutput(ctx.inventory, fallbackOrigin.streamOutputKey)) return null;
  return {
    rebound: false,
    origin: fallbackOrigin,
    captureIds: [],
    upstreamNodeKeys: [],
    binding: {
      stream_output_key: fallbackOrigin.streamOutputKey,
      output_id: bind.output_id,
      projection: bind.projection,
    },
  };
}

async function remapSingleInputBinding(
  ctx: ReconstructCtx,
  bind: InputBindingMap[string],
  committedOrigin: OwnedDerivedInputOrigin | undefined,
): Promise<RemappedInputResult | null> {
  const upOut = findOutput(ctx.inventory, bind.stream_output_key);
  if (!upOut) return remapDetachedInputBinding(ctx, bind, committedOrigin);
  if (upOut.resource_kind === "transform") {
    return remapTransformInput(ctx, bind.stream_output_key, bind);
  }
  if (upOut.capture_id) {
    const ownedCap = ctx.captureBindings.get(upOut.capture_id);
    return {
      rebound: Boolean(ownedCap),
      origin: { kind: "capture", captureId: upOut.capture_id },
      captureIds: [upOut.capture_id],
      upstreamNodeKeys: [],
      binding: {
        stream_output_key: ownedCap
          ? ownedCap.streamOutputKey
          : bind.stream_output_key,
        output_id: bind.output_id,
        projection: bind.projection,
      },
    };
  }
  return {
    rebound: false,
    origin: { kind: "direct", streamOutputKey: bind.stream_output_key },
    captureIds: [],
    upstreamNodeKeys: [],
    binding: {
      stream_output_key: bind.stream_output_key,
      output_id: bind.output_id,
      projection: bind.projection,
    },
  };
}

async function collectRemappedInputs(
  ctx: ReconstructCtx,
  inputEntries: readonly [string, InputBindingMap[string]][],
  committed: OwnedDerivedLease | null | undefined,
): Promise<Omit<NodeLeaseMeta, "origStreamKey" | "out"> | null> {
  const remapped: InputBindingMap = {};
  const inputOrigins: Record<string, OwnedDerivedInputOrigin> = {};
  const captureIdSet = new Set<string>();
  const upstreamNodeSet = new Set<string>();
  let reboundCount = 0;

  for (const [inSlot, bind] of inputEntries) {
    const res = await remapSingleInputBinding(
      ctx,
      bind,
      committed?.inputOrigins?.[inSlot],
    );
    if (!res) return null;
    if (res.rebound) reboundCount += 1;
    remapped[inSlot] = res.binding;
    inputOrigins[inSlot] = res.origin;
    for (const cid of res.captureIds) captureIdSet.add(cid);
    for (const upKey of res.upstreamNodeKeys) upstreamNodeSet.add(upKey);
  }
  if (reboundCount === 0) return null;
  return {
    remapped,
    inputOrigins,
    captureIds: [...captureIdSet],
    upstreamNodeKeys: [...upstreamNodeSet],
  };
}

async function reconstructDerivedNode(
  ctx: ReconstructCtx,
  origStreamKey: string,
): Promise<string | null> {
  const memoHit = ctx.nodeMemo.get(origStreamKey);
  if (memoHit) return memoHit;
  if (ctx.visiting.has(origStreamKey)) return null;
  const committed =
    ctx.derivedOwnedLeasesRef.current[`${ctx.paneId}:${origStreamKey}`];
  const out =
    findOutput(ctx.inventory, origStreamKey) ?? committed?.outputSnapshot;
  const inputEntries = Object.entries(out?.input_bindings ?? {});
  if (
    out?.resource_kind !== "transform" ||
    !out.transform_id ||
    inputEntries.length === 0
  ) {
    return null;
  }
  ctx.visiting.add(origStreamKey);
  const collected = await collectRemappedInputs(ctx, inputEntries, committed);
  ctx.visiting.delete(origStreamKey);
  if (!collected) return null;
  return ensureNodeLease(ctx, { origStreamKey, out, ...collected });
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
