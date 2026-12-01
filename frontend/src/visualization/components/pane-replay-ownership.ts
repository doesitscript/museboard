/**
 * Pass-scoped replay ownership and adoption ledger (C19-A).
 *
 * Tracks active overlapping sync passes and committed replay IDs per pane
 * (keyed weakly by the pane's `replayIdRef`) so an abandoned/failed pass
 * unwinds only truly unowned replays and never releases a replay adopted by a
 * newer active or committed pass.
 */

import type { PlaybackManager } from "../playback-manager";

interface ReplayOwnershipLedger {
  nextPassSeq: number;
  readonly activeHolders: Map<string, Set<number>>;
  readonly committedIds: Set<string>;
}

export interface ClaimedReplayEntry {
  readonly key: string;
  readonly isPrimary: boolean;
  readonly playbackId: string;
}

export interface ReplayPassOwnership {
  readonly passSeq: number;
  readonly claims: ClaimedReplayEntry[];
}

const paneLedgers = new WeakMap<object, ReplayOwnershipLedger>();

function getLedger(refKey: object): ReplayOwnershipLedger {
  let ledger = paneLedgers.get(refKey);
  if (!ledger) {
    ledger = {
      nextPassSeq: 0,
      activeHolders: new Map<string, Set<number>>(),
      committedIds: new Set<string>(),
    };
    paneLedgers.set(refKey, ledger);
  }
  return ledger;
}

/** Begin a new sync pass on this pane's replay ownership ledger. */
export function beginReplayPass(refKey: object): ReplayPassOwnership {
  const ledger = getLedger(refKey);
  ledger.nextPassSeq += 1;
  return { passSeq: ledger.nextPassSeq, claims: [] };
}

/** Record that this pass acquired or adopted `playbackId` for `key`. */
export function claimReplayForPass(
  refKey: object,
  pass: ReplayPassOwnership,
  entry: ClaimedReplayEntry,
): void {
  const ledger = getLedger(refKey);
  let holders = ledger.activeHolders.get(entry.playbackId);
  if (!holders) {
    holders = new Set<number>();
    ledger.activeHolders.set(entry.playbackId, holders);
  }
  holders.add(pass.passSeq);
  const alreadyClaimed = pass.claims.some(
    (c) => c.key === entry.key && c.playbackId === entry.playbackId,
  );
  if (!alreadyClaimed) {
    pass.claims.push(entry);
  }
}

/** Mark all replays claimed by this pass as committed and release pass holder marks. */
export function commitReplayPass(
  refKey: object,
  pass: ReplayPassOwnership,
  retainedIds: ReadonlySet<string>,
): void {
  const ledger = getLedger(refKey);
  for (const entry of pass.claims) {
    const holders = ledger.activeHolders.get(entry.playbackId);
    holders?.delete(pass.passSeq);
    if (holders?.size === 0) ledger.activeHolders.delete(entry.playbackId);
    ledger.committedIds.add(entry.playbackId);
  }
  for (const id of [...ledger.committedIds]) {
    if (!retainedIds.has(id)) ledger.committedIds.delete(id);
  }
  pass.claims.length = 0;
}

/**
 * Unwind an abandoned/failed pass: release a claimed replay ONLY when no other
 * active pass holds it and it is not committed by any successful pass.
 */
export async function unwindReplayPass(opts: {
  readonly replayIdRef: { current: string | null };
  readonly secondaryReplayIdsRef?: {
    current: Record<string, string | null>;
  };
  readonly playbackManager: PlaybackManager;
  readonly pass: ReplayPassOwnership;
}): Promise<void> {
  const { replayIdRef, secondaryReplayIdsRef, playbackManager, pass } = opts;
  const ledger = getLedger(replayIdRef);
  const toCheck = [...pass.claims].toReversed();
  pass.claims.length = 0;

  for (const entry of toCheck) {
    const holders = ledger.activeHolders.get(entry.playbackId);
    holders?.delete(pass.passSeq);
    if (holders?.size === 0) ledger.activeHolders.delete(entry.playbackId);

    const hasOtherHolder =
      (ledger.activeHolders.get(entry.playbackId)?.size ?? 0) > 0;
    const isCommitted = ledger.committedIds.has(entry.playbackId);
    if (hasOtherHolder || isCommitted) continue;

    if (entry.isPrimary) {
      if (replayIdRef.current === entry.playbackId) replayIdRef.current = null;
    } else if (secondaryReplayIdsRef?.current[entry.key] === entry.playbackId) {
      secondaryReplayIdsRef.current[entry.key] = null;
    }
    await playbackManager
      .releaseReplay(entry.playbackId)
      .catch(() => undefined);
  }
}

/** Check whether any other active pass still holds `playbackId`. */
export function hasActiveReplayHolders(
  refKey: object,
  playbackId: string,
): boolean {
  const ledger = paneLedgers.get(refKey);
  return (ledger?.activeHolders.get(playbackId)?.size ?? 0) > 0;
}

/** Clear all committed/active ledger entries on full pane teardown/incompatibility. */
export function clearReplayLedger(refKey: object): void {
  const ledger = paneLedgers.get(refKey);
  if (!ledger) return;
  ledger.activeHolders.clear();
  ledger.committedIds.clear();
}
