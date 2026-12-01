/**
 * C20-A deterministic early-adoption ownership regressions (deferred promises,
 * zero sleeps):
 * - Claiming a reused/created replay BEFORE awaiting updateReplay (loop/speed
 *   policy change) or markerChannel.loadOverlays protects the replay when an
 *   older cancelled pass unwinds (via resolve OR rejection) during that wait.
 * - Covers both primary and secondary `cap:*` clocks, continued pause/seek
 *   controls, and immediate zero-resource cleanup when newer passes also
 *   cancel or error during the pending control wait (in either unwind order).
 */

import { afterEach, describe, expect, it, vi } from "vitest";
import { evaluatePaneClockPlan } from "../../pane-clock-policy";
import {
  syncPaneBindings,
  type OwnedDerivedLease,
} from "../../components/pane-sync";
import { clearReplayLedger } from "../../components/pane-replay-ownership";
import { dispatchReplayControl } from "../../components/pane-transport";
import type { MarkerOverlayChannel } from "../../marker-channel";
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

function makeSyncArgs(opts: {
  readonly h: ReturnType<typeof makeC17Harness>;
  readonly inv: ReturnType<typeof makeC17Inventory>;
  readonly pane: ReturnType<typeof makeC17Pane>;
  readonly replayRef: { current: string | null };
  readonly secRef: { current: Record<string, string | null> };
  readonly leases: { current: Record<string, OwnedDerivedLease | null> };
  readonly isAlive: () => boolean;
  readonly markerChannel?: MarkerOverlayChannel | null;
}) {
  return {
    descriptor: BUTTERCHURN_PLUGIN,
    pane: opts.pane,
    binder: opts.h.binder,
    api: opts.h.api,
    clientId: "c20-client",
    inventory: opts.inv,
    playbackManager: opts.h.playbackManager,
    markerChannel: opts.markerChannel ?? null,
    instanceManager: opts.h.instanceManager,
    replayIdRef: opts.replayRef,
    secondaryReplayIdsRef: opts.secRef,
    derivedOwnedLeasesRef: opts.leases,
    isAlive: opts.isAlive,
    setIncompatibleError: vi.fn(),
    setMappingEntries: vi.fn(),
  };
}

async function stagePrimaryControlWaitRace() {
  const inv = makeC17Inventory();
  const tx1Gate = createDeferred();
  const tx1Started = createDeferred();
  const ctrlGate = createDeferred();
  const ctrlStarted = createDeferred();
  const h = makeC17Harness({
    onCreateTransform: (_body, idx) => {
      if (idx === 1) {
        tx1Started.resolve();
        return tx1Gate.promise;
      }
      return Promise.resolve();
    },
    onUpdateReplay: (_id, _body, idx) => {
      if (idx === 1) {
        ctrlStarted.resolve();
        return ctrlGate.promise;
      }
      return Promise.resolve();
    },
  });
  const replayRef = { current: null as string | null };
  const secRef = { current: {} as Record<string, string | null> };
  const leases: { current: Record<string, OwnedDerivedLease | null> } = {
    current: {},
  };
  const pane1 = makeC17Pane({ loop: true });
  const pane2 = makeC17Pane({ loop: false });

  let alive1 = true;
  let alive2 = true;
  const p1 = syncPaneBindings(
    makeSyncArgs({
      h,
      inv,
      pane: pane1,
      replayRef,
      secRef,
      leases,
      isAlive: () => alive1,
    }),
  );
  await tx1Started.promise;

  alive1 = false;
  const p2 = syncPaneBindings(
    makeSyncArgs({
      h,
      inv,
      pane: pane2,
      replayRef,
      secRef,
      leases,
      isAlive: () => alive2,
    }),
  );
  await ctrlStarted.promise;

  return {
    inv,
    h,
    replayRef,
    secRef,
    pane2,
    tx1Gate,
    ctrlGate,
    p1,
    p2,
    cancelPass2: () => {
      alive2 = false;
    },
  };
}

describe("C20-A: primary replay claimed before pending updateReplay / marker waits", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("preserves primary replay when older pass resolves late during newer pass updateReplay and keeps controls live", async () => {
    const s = await stagePrimaryControlWaitRace();

    s.tx1Gate.resolve();
    await s.p1;
    expect(s.replayRef.current).toBe("pb-1");
    expect(s.h.playbackManager.listReplays()).toHaveLength(1);
    expect(s.h.releases).not.toContain("lease-raw-1");

    s.ctrlGate.resolve();
    await s.p2;
    expect(s.replayRef.current).toBe("pb-1");
    expect(s.h.playbackManager.listReplays()).toHaveLength(1);

    const plan = evaluatePaneClockPlan(s.pane2, SLOTS, s.inv);
    dispatchReplayControl({
      replayId: s.replayRef.current,
      secondaryReplayIds: s.secRef.current,
      pane: s.pane2,
      primarySlotId: "left",
      clockPlan: plan,
      playbackManager: s.h.playbackManager,
      action: "pause",
      extras: {},
      setIncompatibleError: vi.fn(),
    });
    dispatchReplayControl({
      replayId: s.replayRef.current,
      secondaryReplayIds: s.secRef.current,
      pane: s.pane2,
      primarySlotId: "left",
      clockPlan: plan,
      playbackManager: s.h.playbackManager,
      action: "seek",
      extras: { at_seconds: 18 },
      setIncompatibleError: vi.fn(),
    });
    expect(s.h.controls.slice(-2)).toEqual([
      { id: "pb-1", body: { action: "pause" } },
      { id: "pb-1", body: { action: "seek", at_seconds: 18 } },
    ]);

    clearReplayLedger(s.replayRef);
    await s.h.playbackManager.releaseReplay("pb-1");
    expect(s.h.playbackManager.listReplays()).toHaveLength(0);
  });

  it("preserves primary replay when older pass rejects during newer pass updateReplay", async () => {
    const s = await stagePrimaryControlWaitRace();

    s.tx1Gate.reject(new Error("old tx failed"));
    await expect(s.p1).rejects.toThrow("old tx failed");
    expect(s.replayRef.current).toBe("pb-1");
    expect(s.h.playbackManager.listReplays()).toHaveLength(1);
    expect(s.h.releases).not.toContain("lease-raw-1");

    s.ctrlGate.resolve();
    await s.p2;
    expect(s.replayRef.current).toBe("pb-1");
    expect(s.h.playbackManager.listReplays()).toHaveLength(1);
  });

  it("preserves primary replay when older pass unwinds while newer pass awaits markerChannel.loadOverlays", async () => {
    const inv = makeC17Inventory();
    const tx1Gate = createDeferred();
    const tx1Started = createDeferred();
    const markerGate = createDeferred<readonly []>();
    const markerStarted = createDeferred();
    let markerCalls = 0;

    const markerChannel = {
      loadOverlays: vi.fn(() => {
        markerCalls += 1;
        if (markerCalls === 2) {
          markerStarted.resolve();
          return markerGate.promise;
        }
        return Promise.resolve([]);
      }),
    } as unknown as MarkerOverlayChannel;

    const h = makeC17Harness({
      onCreateTransform: (_body, idx) => {
        if (idx === 1) {
          tx1Started.resolve();
          return tx1Gate.promise;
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

    let alive1 = true;
    const p1 = syncPaneBindings(
      makeSyncArgs({
        h,
        inv,
        pane,
        replayRef,
        secRef,
        leases,
        isAlive: () => alive1,
        markerChannel,
      }),
    );
    await tx1Started.promise;

    alive1 = false;
    const p2 = syncPaneBindings(
      makeSyncArgs({
        h,
        inv,
        pane,
        replayRef,
        secRef,
        leases,
        isAlive: () => true,
        markerChannel,
      }),
    );
    await markerStarted.promise;

    tx1Gate.resolve();
    await p1;
    expect(replayRef.current).toBe("pb-1");
    expect(h.playbackManager.listReplays()).toHaveLength(1);

    markerGate.resolve([]);
    await p2;
    expect(replayRef.current).toBe("pb-1");
    expect(h.playbackManager.listReplays()).toHaveLength(1);
    expect(h.releases).toEqual(["lease-tx-2"]);
  });
});

describe("C20-A: secondary cap:* pending updateReplay and last-holder cleanup", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("preserves secondary cap:* clock when older pass unwinds while newer pass awaits updateReplay on cap:cap-b", async () => {
    const inv = makeC17Inventory();
    const tx1Gate = createDeferred();
    const tx1Started = createDeferred();
    const secCtrlGate = createDeferred();
    const secCtrlStarted = createDeferred();

    const h = makeC17Harness({
      onCreateTransform: (_body, idx) => {
        if (idx === 1) {
          tx1Started.resolve();
          return tx1Gate.promise;
        }
        return Promise.resolve();
      },
      onUpdateReplay: (id) => {
        if (id === "pb-2") {
          secCtrlStarted.resolve();
          return secCtrlGate.promise;
        }
        return Promise.resolve();
      },
    });
    const replayRef = { current: null as string | null };
    const secRef = { current: {} as Record<string, string | null> };
    const leases: { current: Record<string, OwnedDerivedLease | null> } = {
      current: {},
    };
    const pane1 = makeC17Pane({
      sourceValue: "derived:tx:multi2|combined",
      channelModeId: "AF7",
      speed: 1,
      startSeconds: undefined,
      endSeconds: undefined,
      secondarySlots: { right: { sourceValue: "live", channelModeId: "AF8" } },
    });
    const pane2 = { ...pane1, speed: 2 };

    let alive1 = true;
    const p1 = syncPaneBindings(
      makeSyncArgs({
        h,
        inv,
        pane: pane1,
        replayRef,
        secRef,
        leases,
        isAlive: () => alive1,
      }),
    );
    await tx1Started.promise;

    alive1 = false;
    const p2 = syncPaneBindings(
      makeSyncArgs({
        h,
        inv,
        pane: pane2,
        replayRef,
        secRef,
        leases,
        isAlive: () => true,
      }),
    );
    await secCtrlStarted.promise;

    tx1Gate.resolve();
    await p1;
    expect(replayRef.current).toBe("pb-1");
    expect(secRef.current).toEqual({ "cap:cap-b": "pb-2" });
    expect(h.playbackManager.listReplays()).toHaveLength(2);

    secCtrlGate.resolve();
    await p2;
    expect(replayRef.current).toBe("pb-1");
    expect(secRef.current).toEqual({ "cap:cap-b": "pb-2" });
    expect(h.playbackManager.listReplays()).toHaveLength(2);
    expect(h.releases).toEqual(["lease-tx-3"]);

    const plan = evaluatePaneClockPlan(pane2, SLOTS, inv);
    dispatchReplayControl({
      replayId: replayRef.current,
      secondaryReplayIds: secRef.current,
      pane: pane2,
      primarySlotId: "left",
      clockPlan: plan,
      playbackManager: h.playbackManager,
      action: "seek",
      extras: { at_seconds: 15 },
      setIncompatibleError: vi.fn(),
    });
    expect(h.controls.slice(-2)).toEqual([
      { id: "pb-1", body: { action: "seek", at_seconds: 15 } },
      { id: "pb-2", body: { action: "seek", at_seconds: 40 } },
    ]);
  });

  it("releases replay immediately when older unwinds first and newer cancels during pending updateReplay", async () => {
    const s = await stagePrimaryControlWaitRace();

    s.tx1Gate.resolve();
    await s.p1;
    expect(s.replayRef.current).toBe("pb-1");

    s.cancelPass2();
    s.ctrlGate.resolve();
    await s.p2;
    expect(s.replayRef.current).toBeNull();
    expect(s.h.playbackManager.listReplays()).toHaveLength(0);
    expect(s.h.releases).toContain("lease-raw-1");
  });

  it("releases replay immediately when newer errors during pending updateReplay and older unwinds second", async () => {
    const s = await stagePrimaryControlWaitRace();

    s.cancelPass2();
    s.ctrlGate.reject(new Error("control rejected"));
    await expect(s.p2).rejects.toThrow("control rejected");
    expect(s.replayRef.current).toBe("pb-1");

    s.tx1Gate.resolve();
    await s.p1;
    expect(s.replayRef.current).toBeNull();
    expect(s.h.playbackManager.listReplays()).toHaveLength(0);
    expect(s.h.releases).toContain("lease-raw-1");
  });
});
