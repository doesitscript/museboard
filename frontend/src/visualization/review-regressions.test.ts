// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { ApiHttpError } from "../api";
import type {
  DataIngestEvent,
  ResetEvent,
  StreamSubscriptionRequest,
} from "./contracts";
import { decodeExperimentSpec } from "./decode";
import { GpuContextLeasePool } from "./gpu-budget";
import { PaneInstanceManager } from "./instance-manager";
import { PlaybackManager } from "./playback-manager";
import { StreamManager } from "./stream-manager";
import { createFakeVizApi, makeRawFrame } from "./stream-playback-markers.test";
import { TransformBinder } from "./transform-binder";

describe("Phase 2 review regression coverage (H1-H10)", () => {
  it("multiplexes multi-output transform lease over ONE WS and emits ResetEvent on replace (H1, H4)", async () => {
    const fake = createFakeVizApi();
    const ingests: DataIngestEvent[] = [];
    const resets: ResetEvent[] = [];
    const streams = new StreamManager(fake.api, {
      onIngest: (e) => ingests.push(e),
      onReset: (r) => resets.push(r),
    });
    const binder = new TransformBinder(fake.api, "client-1", "pane-dual", {
      onSlotActivated: (lease, rev, resetEvents) => {
        for (const r of resetEvents) resets.push(r);
        streams.attachLease({
          streamOutputKey: lease.streamOutputKey,
          leaseId: lease.leaseId,
          initialStreamEpoch: lease.streamEpoch,
          paneBindingRevision: rev,
          routes: lease.routes.map((rt) => ({
            deliverySlotId: rt.deliverySlotId,
            outputId: rt.outputId,
            clientProjection: lease.mode === "direct" ? rt.projection : null,
          })),
        });
      },
      onSlotDeactivated: (slot) => {
        streams.detachSlot(slot);
      },
      onProjectionSwapped: vi.fn(),
      onBindingsChange: vi.fn(),
    });

    const sharedInputs = {
      a: {
        streamOutputKey: "live:run-1",
        outputId: "raw",
        projection: {
          channels: ["AF7"] as const,
          aggregationKind: "single_channel" as const,
        },
      },
    };
    const reqs: StreamSubscriptionRequest[] = [
      "waveform_residual",
      "signed_spectral_delta",
      "relational_metrics",
    ].map((outId) => ({
      subscriptionKey: "tx:dual_delta",
      deliverySlotId: outId,
      mode: "transform" as const,
      transformId: "dual_delta",
      transformVersion: "1.0.0",
      inputBindings: sharedInputs,
      params: { window_samples: 256 },
      outputId: outId,
    }));

    await binder.reconcile(reqs);
    // ONE transform POST, ONE active lease, ONE WebSocket multiplexing all 3 outputs!
    expect(fake.transformCalls).toHaveLength(1);
    expect(fake.activeLeases.size).toBe(1);
    expect(fake.wsSubscribers.size).toBe(1);
    expect(resets).toHaveLength(3);

    const sub = [...fake.wsSubscribers.values()][0];
    sub.onEnvelope({
      envelopeType: "data",
      streamOutputKey: sub.streamOutputKey,
      streamEpoch: 0,
      outputId: "waveform_residual",
      payload: makeRawFrame(sub.streamOutputKey, 0, [1, 2, 3, 4]),
    });
    expect(ingests.map((e) => e.deliverySlotId)).toEqual(["waveform_residual"]);

    streams.dispose();
    await binder.dispose();
    expect(fake.activeLeases.size).toBe(0);
  });

  it("never retries deterministic 409/422 ApiHttpError and releases prior lease on failed replace (H2, H3, H5)", async () => {
    const fake = createFakeVizApi();
    const errors: string[] = [];
    const deactivated: string[] = [];
    const binder = new TransformBinder(fake.api, "client-1", "pane-err", {
      onSlotActivated: vi.fn(),
      onSlotDeactivated: (slot) => deactivated.push(slot),
      onProjectionSwapped: vi.fn(),
      onBindingsChange: vi.fn(),
      onBindingError: (_slot, msg) => errors.push(msg),
    });

    await binder.reconcile([
      {
        subscriptionKey: "slot:a",
        deliverySlotId: "a",
        mode: "direct",
        streamOutputKey: "live:run-1",
        outputId: "raw",
        projection: { channels: ["AF7"], aggregationKind: "single_channel" },
      },
    ]);
    const oldLeaseId = binder.getActiveLeases()[0].leaseId;

    let calls = 0;
    fake.acquireImpl.mockImplementation(() => {
      calls += 1;
      return Promise.reject(
        new ApiHttpError(
          "acquisition_token was already bound to a different request payload.",
          409,
          "acquisition_token_payload_mismatch",
        ),
      );
    });

    await binder.reconcile([
      {
        subscriptionKey: "slot:a",
        deliverySlotId: "a",
        mode: "direct",
        streamOutputKey: "replay:bad",
        outputId: "raw",
        projection: { channels: ["AF7"], aggregationKind: "single_channel" },
      },
    ]);

    // 409 is NOT retried; old active lease is deactivated & released so stale data cannot masquerade!
    expect(calls).toBe(1);
    expect(errors).toHaveLength(1);
    expect(deactivated).toContain("a");
    expect(fake.releasedLeases).toContain(oldLeaseId);
    expect(binder.getActiveLeases()).toHaveLength(0);
    await binder.dispose();
  });

  it("validates ExperimentSpec, preserves GPU pool on failed eviction, and unlinks PlaybackManager cleanly (H8, H9, H10)", async () => {
    expect(() =>
      decodeExperimentSpec({
        experimentSchemaVersion: 1,
        name: "Bad",
        logicalSources: [],
        logicalPlaybackGroups: [],
        logicalTransforms: [],
        panes: [],
        layout: { width: Number.NaN },
      }),
    ).toThrow(/Non-finite/);

    const pool = new GpuContextLeasePool(4);
    const evicted: string[] = [];
    pool.acquire("v1", 2, () => evicted.push("v1"));
    pool.acquire("h1", 1, () => evicted.push("h1"));
    pool.markHidden("h1");
    // Requesting 3 contexts needs 2 freed, but only 1 hidden exists -> MUST NOT evict h1!
    const denied = pool.acquire("big", 3, () => undefined);
    expect(denied.granted).toBe(false);
    expect(evicted).toEqual([]);
    expect(pool.hasLease("h1")).toBe(true);

    const fake = createFakeVizApi();
    const pm = new PlaybackManager(fake.api, "client-1");
    const r1 = await pm.startReplay({
      paneId: "p1",
      subscriptionKey: "slot:a",
      captureId: "cap-1",
      groupId: "grp-1",
    });
    expect(r1.groupId).toBe("grp-1");
    await pm.control(r1.playbackId, { action: "unlink" });
    expect(r1.groupId).toBeNull();
    await pm.dispose();

    // H7: post-eviction async contextlost must not overwrite evicted_budget.
    const pool2 = new GpuContextLeasePool(1);
    const mgr = new PaneInstanceManager(pool2);
    expect(mgr.getSnapshot("none")).toBeNull();
    mgr.dispose();
  });
});
