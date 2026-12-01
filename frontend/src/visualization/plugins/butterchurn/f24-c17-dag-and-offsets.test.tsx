/**
 * C17-A regressions:
 * - Order-independent pane-owned capture clocks & topological nested DAG
 *   reconstruction (swapped derived primary, all-derived inputs, nested
 *   gain7 -> gain3 preserving output_id/params/projections)
 * - Partial missing upstream branch propagation (`timingUnmappable` + reject)
 * - Immediate obsolete owned lease release on fallback/replacement & cancel
 */

import { afterEach, describe, expect, it, vi } from "vitest";
import { evaluatePaneClockPlan } from "../../pane-clock-policy";
import {
  syncPaneBindings,
  type OwnedDerivedLease,
} from "../../components/pane-sync";
import { butterchurnPlugin as BUTTERCHURN_PLUGIN } from "./index";
import {
  makeC17Harness,
  makeC17Inventory,
  makeC17Pane,
} from "./f24-c17-test-helpers";

const SLOTS = BUTTERCHURN_PLUGIN.userInputSlots;

describe("C17-A: order-independent DAG ownership and nested reconstruction", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("owns replay and transform identically when derived is swapped into primary or all slots are derived", async () => {
    const inv = makeC17Inventory();
    const hSwapped = makeC17Harness();
    const swappedReplay = { current: null as string | null };
    await syncPaneBindings({
      descriptor: BUTTERCHURN_PLUGIN,
      pane: makeC17Pane({
        sourceValue: "derived:tx:gain7|filtered",
        channelModeId: "AF8",
        startSeconds: undefined,
        endSeconds: undefined,
        secondarySlots: {
          right: {
            sourceValue: "capture:cap-a",
            channelModeId: "AF7",
            startSeconds: 10,
            endSeconds: 30,
          },
        },
      }),
      binder: hSwapped.binder,
      api: hSwapped.api,
      clientId: "c17-client",
      inventory: inv,
      playbackManager: hSwapped.playbackManager,
      markerChannel: null,
      instanceManager: hSwapped.instanceManager,
      replayIdRef: swappedReplay,
      secondaryReplayIdsRef: { current: {} },
      derivedOwnedLeasesRef: { current: {} },
      isAlive: () => true,
      setIncompatibleError: vi.fn(),
      setMappingEntries: vi.fn(),
    });
    expect(hSwapped.replays).toHaveLength(1);
    expect(hSwapped.transforms).toHaveLength(1);
    expect(hSwapped.controls).toEqual([]);
    expect(swappedReplay.current).toBe("pb-1");
    expect(hSwapped.reconciled[0].map((r) => r.streamOutputKey)).toEqual([
      "owned:tx-2",
      "owned:raw-1",
    ]);

    const hBoth = makeC17Harness();
    const bothReplay = { current: null as string | null };
    await syncPaneBindings({
      descriptor: BUTTERCHURN_PLUGIN,
      pane: makeC17Pane({
        sourceValue: "derived:tx:gain7|filtered",
        channelModeId: "AF7",
        startSeconds: undefined,
        endSeconds: undefined,
        secondarySlots: {
          right: {
            sourceValue: "derived:tx:gain7|filtered",
            channelModeId: "AF8",
          },
        },
      }),
      binder: hBoth.binder,
      api: hBoth.api,
      clientId: "c17-client",
      inventory: inv,
      playbackManager: hBoth.playbackManager,
      markerChannel: null,
      instanceManager: hBoth.instanceManager,
      replayIdRef: bothReplay,
      secondaryReplayIdsRef: { current: {} },
      derivedOwnedLeasesRef: { current: {} },
      isAlive: () => true,
      setIncompatibleError: vi.fn(),
      setMappingEntries: vi.fn(),
    });
    expect(hBoth.replays).toHaveLength(1);
    expect(hBoth.transforms).toHaveLength(1);
    expect(bothReplay.current).toBe("pb-1");
    expect(hBoth.reconciled[0].map((r) => r.streamOutputKey)).toEqual([
      "owned:tx-2",
      "owned:tx-2",
    ]);
  });

  it("reconstructs nested derived DAG topologically (gain7 -> gain3) preserving output_ids and params", async () => {
    const h = makeC17Harness();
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
      clientId: "c17-client",
      inventory: makeC17Inventory(),
      playbackManager: h.playbackManager,
      markerChannel: null,
      instanceManager: h.instanceManager,
      replayIdRef: { current: null },
      secondaryReplayIdsRef: { current: {} },
      derivedOwnedLeasesRef: { current: {} },
      isAlive: () => true,
      setIncompatibleError: vi.fn(),
      setMappingEntries: vi.fn(),
    });
    expect(h.replays).toHaveLength(1);
    expect(h.transforms).toHaveLength(2);
    expect(h.transforms[0]).toMatchObject({
      transform_id: "test_gain",
      params: { gain: 7 },
      input_bindings: {
        signal: { stream_output_key: "owned:raw-1", output_id: "raw" },
      },
    });
    expect(h.transforms[1]).toMatchObject({
      transform_id: "test_gain",
      params: { gain: 3 },
      input_bindings: {
        signal: { stream_output_key: "owned:tx-2", output_id: "filtered" },
      },
    });
  });
});

describe("C17-A: partial missing upstream branches and obsolete/cancel lease cleanup", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("rejects partial missing upstream metadata and releases obsolete/cancelled owned leases immediately", async () => {
    const inv = makeC17Inventory();
    const plan = evaluatePaneClockPlan(
      makeC17Pane({
        secondarySlots: {
          right: {
            sourceValue: "derived:tx:partial-missing|filtered",
            channelModeId: "AF8",
          },
        },
      }),
      SLOTS,
      inv,
    );
    expect(plan.compatible).toBe(false);
    expect(plan.error?.code).toBe("unmappable_upstream_timing");
    expect(plan.lineageBySlot.right.timingUnmappable).toBe(true);

    const h = makeC17Harness();
    const leases: { current: Record<string, OwnedDerivedLease | null> } = {
      current: {},
    };
    const replayRef = { current: null as string | null };
    const secReplays = { current: {} as Record<string, string | null> };
    await syncPaneBindings({
      descriptor: BUTTERCHURN_PLUGIN,
      pane: makeC17Pane(),
      binder: h.binder,
      api: h.api,
      clientId: "c17-client",
      inventory: inv,
      playbackManager: h.playbackManager,
      markerChannel: null,
      instanceManager: h.instanceManager,
      replayIdRef: replayRef,
      secondaryReplayIdsRef: secReplays,
      derivedOwnedLeasesRef: leases,
      isAlive: () => true,
      setIncompatibleError: vi.fn(),
      setMappingEntries: vi.fn(),
    });
    await syncPaneBindings({
      descriptor: BUTTERCHURN_PLUGIN,
      pane: makeC17Pane({
        secondarySlots: {
          right: {
            sourceValue: "derived:tx:opaque-b|filtered",
            channelModeId: "AF8",
          },
        },
      }),
      binder: h.binder,
      api: h.api,
      clientId: "c17-client",
      inventory: inv,
      playbackManager: h.playbackManager,
      markerChannel: null,
      instanceManager: h.instanceManager,
      replayIdRef: replayRef,
      secondaryReplayIdsRef: secReplays,
      derivedOwnedLeasesRef: leases,
      isAlive: () => true,
      setIncompatibleError: vi.fn(),
      setMappingEntries: vi.fn(),
    });
    expect(h.releases).toContain("lease-tx-2");
    expect(Object.keys(leases.current)).toHaveLength(0);

    let alive = true;
    const hCancel = makeC17Harness({
      onCreateTransform: () => {
        alive = false;
        return Promise.resolve();
      },
    });
    const cancelLeases: {
      current: Record<string, OwnedDerivedLease | null>;
    } = { current: {} };
    await syncPaneBindings({
      descriptor: BUTTERCHURN_PLUGIN,
      pane: makeC17Pane(),
      binder: hCancel.binder,
      api: hCancel.api,
      clientId: "c17-client",
      inventory: inv,
      playbackManager: hCancel.playbackManager,
      markerChannel: null,
      instanceManager: hCancel.instanceManager,
      replayIdRef: { current: null },
      secondaryReplayIdsRef: { current: {} },
      derivedOwnedLeasesRef: cancelLeases,
      isAlive: () => alive,
      setIncompatibleError: vi.fn(),
      setMappingEntries: vi.fn(),
    });
    expect(hCancel.releases).toContain("lease-tx-2");
    expect(Object.keys(cancelLeases.current)).toHaveLength(0);
  });
});
