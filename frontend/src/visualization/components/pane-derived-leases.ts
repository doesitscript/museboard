/**
 * Transactional lease types and provisional commit/unwind helpers for
 * pane-owned derived transform DAG reconstruction (C17-A, C18-B, C26-A).
 */

import type {
  ActiveOutputInventory,
  ChannelProjectionSpec,
  VisualizationApi,
} from "../contracts";

export type OwnedDerivedInputOrigin =
  | { readonly kind: "transform"; readonly origStreamKey: string }
  | { readonly kind: "capture"; readonly captureId: string }
  | { readonly kind: "direct"; readonly streamOutputKey: string };

export interface OwnedDerivedLease {
  readonly leaseId: string;
  readonly streamOutputKey: string;
  readonly specKey: string;
  readonly outputSnapshot?: ActiveOutputInventory;
  readonly inputOrigins?: Readonly<Record<string, OwnedDerivedInputOrigin>>;
  readonly remappedBindings?: Readonly<
    Record<
      string,
      {
        readonly stream_output_key: string;
        readonly output_id: string;
        readonly projection: ChannelProjectionSpec;
      }
    >
  >;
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
