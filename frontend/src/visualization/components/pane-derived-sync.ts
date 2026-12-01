/**
 * Pane-owned derived transform synchronization helper (C16-A).
 *
 * Rebinds supported derived transform inputs to this pane's own synchronized
 * capture replay without seeking or modifying any sibling pane's shared producer.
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
  readonly isAlive: () => boolean;
}

function mintDerivedToken(paneId: string, slotId: string): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return `drv-${paneId}-${slotId}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `drv-${paneId}-${slotId}-${String(Date.now())}`;
}

export async function releaseOwnedDerivedLease(
  api: VisualizationApi | undefined,
  ref: { current: Record<string, OwnedDerivedLease | null> } | undefined,
  slotId: string,
): Promise<void> {
  const existing = ref?.current[slotId];
  if (!existing) return;
  ref.current[slotId] = null;
  await api?.releaseLease(existing.leaseId).catch(() => undefined);
}

function buildRemappedInputBindings(
  out: ActiveOutputInventory,
  inventory: VisualizationSourcesInventory | null,
  captureBindings: ReadonlyMap<string, UserSlotBinding>,
) {
  const remapped: Record<
    string,
    {
      readonly stream_output_key: string;
      readonly output_id: string;
      readonly projection: ChannelProjectionSpec;
    }
  > = {};
  let reboundCount = 0;
  for (const [inSlot, bind] of Object.entries(out.input_bindings ?? {})) {
    const upOut = inventory?.active_outputs.find(
      (o) => o.stream_output_key === bind.stream_output_key,
    );
    const owned = upOut?.capture_id
      ? captureBindings.get(upOut.capture_id)
      : undefined;
    if (owned) reboundCount += 1;
    remapped[inSlot] = {
      stream_output_key: owned ? owned.streamOutputKey : bind.stream_output_key,
      output_id: bind.output_id,
      projection: bind.projection,
    };
  }
  return { remapped, reboundCount };
}

async function ensureOwnedTransformKey(opts: {
  readonly api: VisualizationApi;
  readonly clientId: string;
  readonly paneId: string;
  readonly slotId: string;
  readonly out: ActiveOutputInventory;
  readonly remapped: ReturnType<typeof buildRemappedInputBindings>["remapped"];
  readonly derivedOwnedLeasesRef: {
    current: Record<string, OwnedDerivedLease | null>;
  };
  readonly isAlive: () => boolean;
}): Promise<string | null> {
  const {
    api,
    clientId,
    paneId,
    slotId,
    out,
    remapped,
    derivedOwnedLeasesRef,
  } = opts;
  const specKey = JSON.stringify({
    tx: out.transform_id,
    ver: out.transform_version ?? "1.0.0",
    params: out.transform_params ?? {},
    remapped,
  });
  const cached = derivedOwnedLeasesRef.current[slotId];
  if (cached?.specKey === specKey) return cached.streamOutputKey;

  await releaseOwnedDerivedLease(api, derivedOwnedLeasesRef, slotId);
  const created = await api.createTransformInstance({
    client_id: clientId,
    pane_id: `${paneId}:${slotId}`,
    subscription_key: `derived:${paneId}:${slotId}`,
    acquisition_token: mintDerivedToken(paneId, slotId),
    transform_id: out.transform_id ?? "",
    transform_version: out.transform_version ?? "1.0.0",
    input_bindings: remapped,
    params: out.transform_params ?? {},
  });
  if (!opts.isAlive()) {
    await api.releaseLease(created.lease_id).catch(() => undefined);
    return null;
  }
  derivedOwnedLeasesRef.current[slotId] = {
    leaseId: created.lease_id,
    streamOutputKey: created.stream_output_key,
    specKey,
  };
  return created.stream_output_key;
}

export async function tryAcquirePaneOwnedDerived(
  opts: PaneDerivedSyncOpts,
): Promise<UserSlotBinding | null> {
  const { api, clientId, derivedOwnedLeasesRef, slotId, sourceValue } = opts;
  if (!api || !clientId || !derivedOwnedLeasesRef) return null;
  const [streamKey, outId] = sourceValue.slice("derived:".length).split("|");
  const out = opts.inventory?.active_outputs.find(
    (o) => o.stream_output_key === streamKey,
  );
  if (
    out?.resource_kind !== "transform" ||
    !out.transform_id ||
    !out.input_bindings
  ) {
    return null;
  }
  const { remapped, reboundCount } = buildRemappedInputBindings(
    out,
    opts.inventory,
    opts.captureBindings,
  );
  if (reboundCount === 0) return null;

  const ownedKey = await ensureOwnedTransformKey({
    api,
    clientId,
    paneId: opts.paneId,
    slotId,
    out,
    remapped,
    derivedOwnedLeasesRef,
    isAlive: opts.isAlive,
  });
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
