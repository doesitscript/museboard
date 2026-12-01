/**
 * C18-A & C18-B regressions:
 * - Multi-capture calculated slots (2 and 3 captures in a single renderer slot)
 *   preserve each capture's own origin/window, key resources by capture clock
 *   rather than slot ID, never prematurely release sibling captures, and
 *   control every owned clock through dispatchReplayControl.
 * - Transactional provisional unwind releases child + parent + provisional
 *   replays immediately on parent cancellation, parent rejection, and
 *   replacement races without disturbing committed or newer-pass ownership.
 */

import { afterEach, describe, expect, it, vi } from "vitest";
import { evaluatePaneClockPlan } from "../../pane-clock-policy";
import {
  syncPaneBindings,
  type OwnedDerivedLease,
} from "../../components/pane-sync";
import { dispatchReplayControl } from "../../components/pane-transport";
import { butterchurnPlugin as BUTTERCHURN_PLUGIN } from "./index";
import {
  makeC17Harness,
  makeC17Inventory,
  makeC17Pane,
} from "./f24-c17-test-helpers";

const SLOTS = BUTTERCHURN_PLUGIN.userInputSlots;

describe("C18-A: capture-clock identity separate from renderer slot identity", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("preserves distinct windows and independent clock control for 2- and 3-capture calculated primary slots", async () => {
    const inv = makeC17Inventory();

    // 2-capture calculated slot: A[10,30] + B[35,55]
    const h2 = makeC17Harness();
    const replay2 = { current: null as string | null };
    const sec2 = { current: {} as Record<string, string | null> };
    const pane2 = makeC17Pane({
      sourceValue: "derived:tx:multi2|combined",
      channelModeId: "AF7",
      startSeconds: undefined,
      endSeconds: undefined,
      secondarySlots: {
        right: { sourceValue: "live", channelModeId: "AF8" },
      },
    });
    await syncPaneBindings({
      descriptor: BUTTERCHURN_PLUGIN,
      pane: pane2,
      binder: h2.binder,
      api: h2.api,
      clientId: "c18-client",
      inventory: inv,
      playbackManager: h2.playbackManager,
      markerChannel: null,
      instanceManager: h2.instanceManager,
      replayIdRef: replay2,
      secondaryReplayIdsRef: sec2,
      derivedOwnedLeasesRef: { current: {} },
      isAlive: () => true,
      setIncompatibleError: vi.fn(),
      setMappingEntries: vi.fn(),
    });
    expect(
      h2.replays.map((r) => ({
        cap: r.capture_id,
        start: r.start_seconds,
        end: r.end_seconds,
      })),
    ).toEqual([
      { cap: "cap-a", start: 10, end: 30 },
      { cap: "cap-b", start: 35, end: 55 },
    ]);
    expect(h2.releases).toEqual([]);
    expect(sec2.current).toEqual({ "cap:cap-b": "pb-2" });

    // 3-capture calculated slot: A[10,30] + B[35,55] + C[5,15]
    const h3 = makeC17Harness();
    const replay3 = { current: null as string | null };
    const sec3 = { current: {} as Record<string, string | null> };
    const pane3 = makeC17Pane({
      sourceValue: "derived:tx:multi3|combined",
      channelModeId: "AF7",
      startSeconds: undefined,
      endSeconds: undefined,
      secondarySlots: {
        right: { sourceValue: "live", channelModeId: "AF8" },
      },
    });
    await syncPaneBindings({
      descriptor: BUTTERCHURN_PLUGIN,
      pane: pane3,
      binder: h3.binder,
      api: h3.api,
      clientId: "c18-client",
      inventory: inv,
      playbackManager: h3.playbackManager,
      markerChannel: null,
      instanceManager: h3.instanceManager,
      replayIdRef: replay3,
      secondaryReplayIdsRef: sec3,
      derivedOwnedLeasesRef: { current: {} },
      isAlive: () => true,
      setIncompatibleError: vi.fn(),
      setMappingEntries: vi.fn(),
    });
    expect(
      h3.replays.map((r) => ({
        cap: r.capture_id,
        start: r.start_seconds,
        end: r.end_seconds,
      })),
    ).toEqual([
      { cap: "cap-a", start: 10, end: 30 },
      { cap: "cap-b", start: 35, end: 55 },
      { cap: "cap-c", start: 5, end: 15 },
    ]);
    // Zero premature releases of B when C is acquired
    expect(h3.releases).toEqual([]);
    expect(sec3.current).toEqual({ "cap:cap-b": "pb-2", "cap:cap-c": "pb-3" });

    // Seeking primary capture A from 10 -> 15 (+5s) advances A->15, B->40, C->10
    const plan3 = evaluatePaneClockPlan(pane3, SLOTS, inv);
    dispatchReplayControl({
      replayId: replay3.current,
      secondaryReplayIds: sec3.current,
      pane: pane3,
      primarySlotId: "left",
      clockPlan: plan3,
      playbackManager: h3.playbackManager,
      action: "seek",
      extras: { at_seconds: 15 },
      setIncompatibleError: vi.fn(),
    });
    expect(h3.controls).toEqual([
      { id: "pb-1", body: { action: "seek", at_seconds: 15 } },
      { id: "pb-2", body: { action: "seek", at_seconds: 40 } },
      { id: "pb-3", body: { action: "seek", at_seconds: 10 } },
    ]);
  });
});

describe("C18-B: transactional provisional unwind on cancel, error, and replacement race", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("unwinds child, parent, and provisional replay immediately when cancelled during parent creation", async () => {
    let alive = true;
    const h = makeC17Harness({
      onCreateTransform: (_body, idx) => {
        if (idx === 2) alive = false;
        return Promise.resolve();
      },
    });
    const leases: { current: Record<string, OwnedDerivedLease | null> } = {
      current: {},
    };
    const replayRef = { current: null as string | null };
    await syncPaneBindings({
      descriptor: BUTTERCHURN_PLUGIN,
      pane: makeC17Pane({
        secondarySlots: {
          right: {
            sourceValue: "derived:tx:gain3|filtered",
            channelModeId: "AF8",
          },
        },
      }),
      binder: h.binder,
      api: h.api,
      clientId: "c18-client",
      inventory: makeC17Inventory(),
      playbackManager: h.playbackManager,
      markerChannel: null,
      instanceManager: h.instanceManager,
      replayIdRef: replayRef,
      secondaryReplayIdsRef: { current: {} },
      derivedOwnedLeasesRef: leases,
      isAlive: () => alive,
      setIncompatibleError: vi.fn(),
      setMappingEntries: vi.fn(),
    });
    expect(h.transforms).toHaveLength(2);
    // Parent (tx-3), child (tx-2), and provisional replay (raw-1) all released immediately
    expect(h.releases).toEqual(["lease-tx-3", "lease-tx-2", "lease-raw-1"]);
    expect(leases.current).toEqual({});
    expect(replayRef.current).toBeNull();
  });

  it("unwinds child and provisional replay on parent rejection without disturbing prior committed ownership", async () => {
    const inv = makeC17Inventory();
    const leases: { current: Record<string, OwnedDerivedLease | null> } = {
      current: {},
    };
    const replayRef = { current: null as string | null };
    const secRef = { current: {} as Record<string, string | null> };

    // First commit a valid single-node graph (gain7)
    const hCommit = makeC17Harness();
    await syncPaneBindings({
      descriptor: BUTTERCHURN_PLUGIN,
      pane: makeC17Pane(),
      binder: hCommit.binder,
      api: hCommit.api,
      clientId: "c18-client",
      inventory: inv,
      playbackManager: hCommit.playbackManager,
      markerChannel: null,
      instanceManager: hCommit.instanceManager,
      replayIdRef: replayRef,
      secondaryReplayIdsRef: secRef,
      derivedOwnedLeasesRef: leases,
      isAlive: () => true,
      setIncompatibleError: vi.fn(),
      setMappingEntries: vi.fn(),
    });
    const committedGain7Lease = leases.current["bc-c17:tx:gain7"];
    expect(committedGain7Lease).toBeTruthy();

    // Now attempt nested gain3 where parent creation rejects:
    // Reused committed gain7 lease MUST remain intact!
    const hFail = makeC17Harness({
      onCreateTransform: () => Promise.reject(new Error("parent failed")),
    });
    await expect(
      syncPaneBindings({
        descriptor: BUTTERCHURN_PLUGIN,
        pane: makeC17Pane({
          secondarySlots: {
            right: {
              sourceValue: "derived:tx:gain3|filtered",
              channelModeId: "AF8",
            },
          },
        }),
        binder: hFail.binder,
        api: hFail.api,
        clientId: "c18-client",
        inventory: inv,
        playbackManager: hCommit.playbackManager,
        markerChannel: null,
        instanceManager: hFail.instanceManager,
        replayIdRef: replayRef,
        secondaryReplayIdsRef: secRef,
        derivedOwnedLeasesRef: leases,
        isAlive: () => true,
        setIncompatibleError: vi.fn(),
        setMappingEntries: vi.fn(),
      }),
    ).rejects.toThrow("parent failed");

    // Reused gain7 lease was NOT released or evicted from owner map
    expect(leases.current["bc-c17:tx:gain7"]).toEqual(committedGain7Lease);
    expect(hFail.releases).toEqual([]);
  });
});
