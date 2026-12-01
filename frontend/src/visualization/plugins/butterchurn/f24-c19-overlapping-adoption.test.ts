/**
 * C19-A deterministic overlapping-pass replay adoption regressions (deferred
 * promises, zero sleeps):
 * - Pass 1 creates pb1 and waits on transform; Pass 1 is cancelled; Pass 2
 *   adopts pb1 (and cap:* secondary clocks) and commits; Pass 1 settles ->
 *   releases ONLY Pass 1's abandoned transform(s), preserving pb1/pb2,
 *   continued pause/seek controls, and sibling isolation.
 * - Pass 1 parent rejection after Pass 2 adoption preserves Pass 2's replay.
 * - Both overlapping passes failing/cancelling (in either settle order)
 *   immediately release the shared provisional replay to zero active leases.
 */

import { afterEach, describe, expect, it, vi } from "vitest";
import { evaluatePaneClockPlan } from "../../pane-clock-policy";
import {
  syncPaneBindings,
  type OwnedDerivedLease,
} from "../../components/pane-sync";
import { clearReplayLedger } from "../../components/pane-replay-ownership";
import { dispatchReplayControl } from "../../components/pane-transport";
import { butterchurnPlugin as BUTTERCHURN_PLUGIN } from "./index";
import {
  makeC17Harness,
  makeC17Inventory,
  makeC17Pane,
} from "./f24-c17-test-helpers";

const SLOTS = BUTTERCHURN_PLUGIN.userInputSlots;

interface Deferred<T = void> {
  readonly promise: Promise<T>;
  readonly resolve: (value: T | PromiseLike<T>) => void;
  readonly reject: (reason?: unknown) => void;
}

function createDeferred<T = void>(): Deferred<T> {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("C19-A: overlapping sync-pass replay adoption (primary & secondary cap:*)", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("preserves primary replay adopted by Pass 2 when Pass 1 cancels and settles late, and keeps pause/seek controls live", async () => {
    const inv = makeC17Inventory();
    const pass1TxGate = createDeferred();
    const pass1Started = createDeferred();

    const h = makeC17Harness({
      onCreateTransform: (_body, idx) => {
        if (idx === 1) {
          pass1Started.resolve();
          return pass1TxGate.promise;
        }
        return Promise.resolve();
      },
    });
    const replayRef = { current: null as string | null };
    const secRef = { current: {} as Record<string, string | null> };
    const leases: { current: Record<string, OwnedDerivedLease | null> } = {
      current: {},
    };
    const pane = makeC17Pane();

    // Start independent sibling replay on cap-a to verify zero interference
    const sibReplay = { current: null as string | null };
    await syncPaneBindings({
      descriptor: BUTTERCHURN_PLUGIN,
      pane: makeC17Pane({
        paneId: "sib-pane",
        secondarySlots: {
          right: { sourceValue: "live", channelModeId: "AF8" },
        },
      }),
      binder: h.binder,
      api: h.api,
      clientId: "c19-client",
      inventory: inv,
      playbackManager: h.playbackManager,
      markerChannel: null,
      instanceManager: h.instanceManager,
      replayIdRef: sibReplay,
      secondaryReplayIdsRef: { current: {} },
      derivedOwnedLeasesRef: { current: {} },
      isAlive: () => true,
      setIncompatibleError: vi.fn(),
      setMappingEntries: vi.fn(),
    });
    expect(sibReplay.current).toBe("pb-1");

    // Pass 1 creates pb-2 and waits at createTransformInstance (idx 1)
    let alive1 = true;
    const pass1Promise = syncPaneBindings({
      descriptor: BUTTERCHURN_PLUGIN,
      pane,
      binder: h.binder,
      api: h.api,
      clientId: "c19-client",
      inventory: inv,
      playbackManager: h.playbackManager,
      markerChannel: null,
      instanceManager: h.instanceManager,
      replayIdRef: replayRef,
      secondaryReplayIdsRef: secRef,
      derivedOwnedLeasesRef: leases,
      isAlive: () => alive1,
      setIncompatibleError: vi.fn(),
      setMappingEntries: vi.fn(),
    });
    await pass1Started.promise;
    expect(replayRef.current).toBe("pb-2");

    // Cancel Pass 1; Pass 2 adopts pb-2 and commits tx (idx 2)
    alive1 = false;
    await syncPaneBindings({
      descriptor: BUTTERCHURN_PLUGIN,
      pane,
      binder: h.binder,
      api: h.api,
      clientId: "c19-client",
      inventory: inv,
      playbackManager: h.playbackManager,
      markerChannel: null,
      instanceManager: h.instanceManager,
      replayIdRef: replayRef,
      secondaryReplayIdsRef: secRef,
      derivedOwnedLeasesRef: leases,
      isAlive: () => true,
      setIncompatibleError: vi.fn(),
      setMappingEntries: vi.fn(),
    });
    const pass2Lease = leases.current["bc-c17:tx:gain7"];
    expect(pass2Lease).toBeTruthy();

    // Now settle Pass 1's pending transform response
    pass1TxGate.resolve();
    await pass1Promise;

    // Pass 1 released ONLY its own abandoned transform, NOT pb-2 or sibling pb-1
    expect(h.releases).toEqual(["lease-tx-4"]);
    expect(replayRef.current).toBe("pb-2");
    expect(leases.current["bc-c17:tx:gain7"]).toEqual(pass2Lease);
    expect(h.playbackManager.listReplays().map((r) => r.playbackId)).toEqual([
      "pb-1",
      "pb-2",
    ]);

    // Continued pause and seek controls still reach pb-2 cleanly
    const plan = evaluatePaneClockPlan(pane, SLOTS, inv);
    dispatchReplayControl({
      replayId: replayRef.current,
      secondaryReplayIds: secRef.current,
      pane,
      primarySlotId: "left",
      clockPlan: plan,
      playbackManager: h.playbackManager,
      action: "pause",
      extras: {},
      setIncompatibleError: vi.fn(),
    });
    dispatchReplayControl({
      replayId: replayRef.current,
      secondaryReplayIds: secRef.current,
      pane,
      primarySlotId: "left",
      clockPlan: plan,
      playbackManager: h.playbackManager,
      action: "seek",
      extras: { at_seconds: 16 },
      setIncompatibleError: vi.fn(),
    });
    expect(h.controls).toEqual([
      { id: "pb-2", body: { action: "pause" } },
      { id: "pb-2", body: { action: "seek", at_seconds: 16 } },
    ]);

    // Final teardown leaves zero replays
    clearReplayLedger(replayRef);
    clearReplayLedger(sibReplay);
    await h.playbackManager.releaseReplay("pb-2");
    await h.playbackManager.releaseReplay("pb-1");
    expect(h.playbackManager.listReplays()).toHaveLength(0);
  });
});

describe("C19-A: secondary cap:* replay adoption across overlapping passes", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("preserves both primary and secondary cap:* clocks adopted by Pass 2 when Pass 1 settles late", async () => {
    const inv = makeC17Inventory();
    const pass1Gate = createDeferred();
    const pass1Started = createDeferred();
    const h = makeC17Harness({
      onCreateTransform: (_body, idx) => {
        if (idx === 1) {
          pass1Started.resolve();
          return pass1Gate.promise;
        }
        return Promise.resolve();
      },
    });
    const replayRef = { current: null as string | null };
    const secRef = { current: {} as Record<string, string | null> };
    const leases: { current: Record<string, OwnedDerivedLease | null> } = {
      current: {},
    };
    const pane = makeC17Pane({
      sourceValue: "derived:tx:multi2|combined",
      channelModeId: "AF7",
      startSeconds: undefined,
      endSeconds: undefined,
      secondarySlots: { right: { sourceValue: "live", channelModeId: "AF8" } },
    });

    let alive1 = true;
    const pass1 = syncPaneBindings({
      descriptor: BUTTERCHURN_PLUGIN,
      pane,
      binder: h.binder,
      api: h.api,
      clientId: "c19-client",
      inventory: inv,
      playbackManager: h.playbackManager,
      markerChannel: null,
      instanceManager: h.instanceManager,
      replayIdRef: replayRef,
      secondaryReplayIdsRef: secRef,
      derivedOwnedLeasesRef: leases,
      isAlive: () => alive1,
      setIncompatibleError: vi.fn(),
      setMappingEntries: vi.fn(),
    });
    await pass1Started.promise;

    alive1 = false;
    await syncPaneBindings({
      descriptor: BUTTERCHURN_PLUGIN,
      pane,
      binder: h.binder,
      api: h.api,
      clientId: "c19-client",
      inventory: inv,
      playbackManager: h.playbackManager,
      markerChannel: null,
      instanceManager: h.instanceManager,
      replayIdRef: replayRef,
      secondaryReplayIdsRef: secRef,
      derivedOwnedLeasesRef: leases,
      isAlive: () => true,
      setIncompatibleError: vi.fn(),
      setMappingEntries: vi.fn(),
    });

    pass1Gate.resolve();
    await pass1;

    expect(replayRef.current).toBe("pb-1");
    expect(secRef.current).toEqual({ "cap:cap-b": "pb-2" });
    expect(h.playbackManager.listReplays()).toHaveLength(2);
    expect(h.releases).toEqual(["lease-tx-4"]);

    const plan = evaluatePaneClockPlan(pane, SLOTS, inv);
    dispatchReplayControl({
      replayId: replayRef.current,
      secondaryReplayIds: secRef.current,
      pane,
      primarySlotId: "left",
      clockPlan: plan,
      playbackManager: h.playbackManager,
      action: "seek",
      extras: { at_seconds: 15 },
      setIncompatibleError: vi.fn(),
    });
    expect(h.controls).toEqual([
      { id: "pb-1", body: { action: "seek", at_seconds: 15 } },
      { id: "pb-2", body: { action: "seek", at_seconds: 40 } },
    ]);
  });
});

describe("C19-A: parent rejection and mutual-cancellation cleanup", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("releases provisional replay immediately when BOTH overlapping passes cancel or reject (in either settle order)", async () => {
    const inv = makeC17Inventory();
    const g1 = createDeferred();
    const g2 = createDeferred();
    const s1 = createDeferred();
    const s2 = createDeferred();

    const h = makeC17Harness({
      onCreateTransform: (_body, idx) => {
        if (idx === 1) {
          s1.resolve();
          return g1.promise;
        }
        s2.resolve();
        return g2.promise;
      },
    });
    const replayRef = { current: null as string | null };
    const secRef = { current: {} as Record<string, string | null> };
    const leases: { current: Record<string, OwnedDerivedLease | null> } = {
      current: {},
    };
    const pane = makeC17Pane();

    let alive1 = true;
    let alive2 = true;
    const p1 = syncPaneBindings({
      descriptor: BUTTERCHURN_PLUGIN,
      pane,
      binder: h.binder,
      api: h.api,
      clientId: "c19-client",
      inventory: inv,
      playbackManager: h.playbackManager,
      markerChannel: null,
      instanceManager: h.instanceManager,
      replayIdRef: replayRef,
      secondaryReplayIdsRef: secRef,
      derivedOwnedLeasesRef: leases,
      isAlive: () => alive1,
      setIncompatibleError: vi.fn(),
      setMappingEntries: vi.fn(),
    });
    await s1.promise;
    alive1 = false;

    const p2 = syncPaneBindings({
      descriptor: BUTTERCHURN_PLUGIN,
      pane,
      binder: h.binder,
      api: h.api,
      clientId: "c19-client",
      inventory: inv,
      playbackManager: h.playbackManager,
      markerChannel: null,
      instanceManager: h.instanceManager,
      replayIdRef: replayRef,
      secondaryReplayIdsRef: secRef,
      derivedOwnedLeasesRef: leases,
      isAlive: () => alive2,
      setIncompatibleError: vi.fn(),
      setMappingEntries: vi.fn(),
    });
    await s2.promise;

    // Pass 2 rejects FIRST while Pass 1 still holds pb-1 -> pb-1 stays alive until Pass 1 unwinds
    alive2 = false;
    g2.reject(new Error("pass2 failed"));
    await expect(p2).rejects.toThrow("pass2 failed");
    expect(replayRef.current).toBe("pb-1");

    // Now Pass 1 unwinds -> nobody holds pb-1 -> pb-1 is released immediately!
    g1.resolve();
    await p1;
    expect(replayRef.current).toBeNull();
    expect(h.playbackManager.listReplays()).toHaveLength(0);
    expect(leases.current).toEqual({});
    expect(h.releases).toContain("lease-raw-1");
  });
});
