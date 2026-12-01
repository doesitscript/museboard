import { describe, expect, it, vi } from "vitest";
import type {
  AcquireLeaseReply,
  CreateTransformReply,
  StreamSubscriptionRequest,
} from "./contracts";
import { createFakeVizApi } from "./stream-playback-markers.test";
import { TransformBinder } from "./transform-binder";

interface Deferred<T> {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (reason?: unknown) => void;
}

function deferred<T>(): Deferred<T> {
  let resolveFn: (value: T) => void = () => undefined;
  let rejectFn: (reason?: unknown) => void = () => undefined;
  const promise = new Promise<T>((res, rej) => {
    resolveFn = res;
    rejectFn = rej;
  });
  return { promise, resolve: resolveFn, reject: rejectFn };
}

describe("TransformBinder declarative binding and C4-A races", () => {
  it("resolves Live -> Raw with zero transforms and derived outputs directly", async () => {
    const fake = createFakeVizApi();
    const activated: string[] = [];
    const binder = new TransformBinder(fake.api, "client-1", "pane-1", {
      onSlotActivated: (lease) => activated.push(lease.leaseId),
      onSlotDeactivated: vi.fn(),
      onProjectionSwapped: vi.fn(),
      onBindingsChange: vi.fn(),
    });

    await binder.reconcile([
      {
        subscriptionKey: "slot:primary",
        deliverySlotId: "primary",
        mode: "direct",
        streamOutputKey: "live:run-1",
        outputId: "raw",
        projection: {
          channels: "ALL",
          aggregationKind: "multi_channel_independent",
        },
      },
    ]);
    expect(fake.leaseCalls).toHaveLength(1);
    expect(fake.transformCalls).toHaveLength(0);
    expect(activated).toHaveLength(1);

    await binder.reconcile([
      {
        subscriptionKey: "slot:primary",
        deliverySlotId: "primary",
        mode: "direct",
        streamOutputKey: "live:run-1",
        outputId: "raw",
        projection: {
          channels: "ALL",
          aggregationKind: "multi_channel_independent",
        },
      },
    ]);
    expect(fake.leaseCalls).toHaveLength(1);

    await binder.reconcile([
      {
        subscriptionKey: "slot:primary",
        deliverySlotId: "primary",
        mode: "direct",
        streamOutputKey: "xform:delta-1",
        outputId: "waveform_residual",
        projection: {
          channels: ["AF7"],
          aggregationKind: "single_channel",
        },
      },
    ]);
    expect(fake.leaseCalls).toHaveLength(2);
    expect(fake.transformCalls).toHaveLength(0);

    const dualDeltaReqs: StreamSubscriptionRequest[] = [
      "traceA",
      "traceB",
      "spectral_delta",
      "waveform_residual",
      "relational_metrics",
    ].map((slotId) => ({
      subscriptionKey: `slot:${slotId}`,
      deliverySlotId: slotId,
      mode: "direct" as const,
      streamOutputKey:
        slotId === "traceA" || slotId === "traceB"
          ? "live:run-1"
          : "xform:dual-1",
      outputId: slotId,
      projection: { channels: ["AF7"], aggregationKind: "single_channel" },
    }));
    await binder.reconcile(dualDeltaReqs);
    expect(binder.getActiveLeases()).toHaveLength(5);

    await binder.dispose();
    expect(fake.activeLeases.size).toBe(0);
  });
});

describe("TransformBinder C4-A rapid switches and out-of-order responses", () => {
  it("handles rapid Live A -> Replay B -> Live A and Welch 256 -> 512 races with retries & out-of-order responses (C4-A)", async () => {
    const fake = createFakeVizApi();
    const attachedLeases: string[] = [];
    const deactivatedSlots: string[] = [];

    const pane1 = new TransformBinder(fake.api, "client-1", "pane-1", {
      onSlotActivated: (lease) => attachedLeases.push(lease.leaseId),
      onSlotDeactivated: (slot) => deactivatedSlots.push(slot),
      onProjectionSwapped: vi.fn(),
      onBindingsChange: vi.fn(),
    });
    const pane2 = new TransformBinder(fake.api, "client-1", "pane-2", {
      onSlotActivated: vi.fn(),
      onSlotDeactivated: vi.fn(),
      onProjectionSwapped: vi.fn(),
      onBindingsChange: vi.fn(),
    });

    const traceBReq: StreamSubscriptionRequest = {
      subscriptionKey: "slot:traceB",
      deliverySlotId: "traceB",
      mode: "direct",
      streamOutputKey: "live:run-B",
      outputId: "raw",
      projection: { channels: ["AF8"], aggregationKind: "single_channel" },
    };
    const liveAReq: StreamSubscriptionRequest = {
      subscriptionKey: "slot:traceA",
      deliverySlotId: "traceA",
      mode: "direct",
      streamOutputKey: "live:run-A",
      outputId: "raw",
      projection: { channels: ["AF7"], aggregationKind: "single_channel" },
    };
    const replayBReq: StreamSubscriptionRequest = {
      ...liveAReq,
      streamOutputKey: "replay:pb-B",
    };

    const welch256Req: StreamSubscriptionRequest = {
      subscriptionKey: "slot:psd",
      deliverySlotId: "psd",
      mode: "transform",
      transformId: "welch_psd",
      transformVersion: "1.0.0",
      inputBindings: {
        signal: {
          streamOutputKey: "live:run-A",
          outputId: "raw",
          projection: { channels: ["AF7"], aggregationKind: "single_channel" },
        },
      },
      params: { window_samples: 256, hop_samples: 32 },
      outputId: "psd",
    };
    const welch512Req: StreamSubscriptionRequest = {
      ...welch256Req,
      params: { window_samples: 512, hop_samples: 32 },
    };

    await pane1.reconcile([liveAReq, traceBReq, welch256Req]);
    await pane2.reconcile([welch256Req]);
    const initialTraceBLease = pane1
      .getActiveLeases()
      .find((l) => l.deliverySlotId === "traceB")?.leaseId;
    const pane2WelchLease = pane2.getActiveLeases()[0].leaseId;

    const replayBDeferred = deferred<AcquireLeaseReply>();
    const replayDDeferred = deferred<AcquireLeaseReply>();
    const tokensSeenForReplayB: string[] = [];
    let replayBAttempts = 0;

    fake.acquireImpl.mockImplementation((body) => {
      fake.leaseCalls.push(body);
      if (body.stream_output_key === "replay:pb-B") {
        tokensSeenForReplayB.push(body.acquisition_token);
        replayBAttempts += 1;
        if (replayBAttempts === 1) {
          return Promise.reject(new Error("Backend returned HTTP 503"));
        }
        return replayBDeferred.promise;
      }
      return replayDDeferred.promise;
    });

    const welch512Deferred = deferred<CreateTransformReply>();
    fake.transformImpl.mockImplementationOnce((body) => {
      fake.transformCalls.push(body);
      return welch512Deferred.promise;
    });

    const switchToReplay = pane1.reconcile([
      replayBReq,
      traceBReq,
      welch512Req,
    ]);
    // Allow transient 503 attempt 1 to trigger true same-token retry BEFORE switching back.
    await Promise.resolve();
    await Promise.resolve();
    const switchBackToLiveA = pane1.reconcile([
      liveAReq,
      traceBReq,
      welch512Req,
    ]);

    fake.activeLeases.set("tlease-welch512", "xform:welch512");
    welch512Deferred.resolve({
      instance_key: "xform:welch512",
      stream_output_key: "xform:welch512",
      output_ids: ["psd"],
      stream_epoch: 0,
      lease_id: "tlease-welch512",
    });
    fake.activeLeases.set("lease-replayB-stale", "replay:pb-B");
    replayBDeferred.resolve({
      lease_id: "lease-replayB-stale",
      stream_output_key: "replay:pb-B",
      output_id: "raw",
      stream_epoch: 0,
      initial_slot_state: "warming_up",
    });

    await Promise.all([switchToReplay, switchBackToLiveA]);

    expect(tokensSeenForReplayB).toHaveLength(2);
    expect(tokensSeenForReplayB[0]).toBe(tokensSeenForReplayB[1]);
    expect(attachedLeases).not.toContain("lease-replayB-stale");
    expect(fake.releasedLeases).toContain("lease-replayB-stale");
    expect(
      pane1.getActiveLeases().find((l) => l.deliverySlotId === "traceA")
        ?.streamOutputKey,
    ).toBe("live:run-A");
    expect(
      pane1.getActiveLeases().find((l) => l.deliverySlotId === "psd")?.leaseId,
    ).toBe("tlease-welch512");

    // Out-of-order two new acquisitions: Replay C (slow) -> Replay D (fast) -> Replay C arrives late.
    const replayCDeferred = deferred<AcquireLeaseReply>();
    fake.acquireImpl.mockImplementation((body) => {
      fake.leaseCalls.push(body);
      return body.stream_output_key === "replay:pb-C"
        ? replayCDeferred.promise
        : replayDDeferred.promise;
    });
    const toC = pane1.reconcile([
      { ...liveAReq, streamOutputKey: "replay:pb-C" },
      traceBReq,
      welch512Req,
    ]);
    const toD = pane1.reconcile([
      { ...liveAReq, streamOutputKey: "replay:pb-D" },
      traceBReq,
      welch512Req,
    ]);
    fake.activeLeases.set("lease-replayD-final", "replay:pb-D");
    replayDDeferred.resolve({
      lease_id: "lease-replayD-final",
      stream_output_key: "replay:pb-D",
      output_id: "raw",
      stream_epoch: 0,
      initial_slot_state: "warming_up",
    });
    fake.activeLeases.set("lease-replayC-stale", "replay:pb-C");
    replayCDeferred.resolve({
      lease_id: "lease-replayC-stale",
      stream_output_key: "replay:pb-C",
      output_id: "raw",
      stream_epoch: 0,
      initial_slot_state: "warming_up",
    });
    await Promise.all([toC, toD]);

    expect(attachedLeases).not.toContain("lease-replayC-stale");
    expect(fake.releasedLeases).toContain("lease-replayC-stale");
    expect(
      pane1.getActiveLeases().find((l) => l.deliverySlotId === "traceA")
        ?.leaseId,
    ).toBe("lease-replayD-final");
    expect(deactivatedSlots).not.toContain("traceB");
    expect(
      pane1.getActiveLeases().find((l) => l.deliverySlotId === "traceB")
        ?.leaseId,
    ).toBe(initialTraceBLease);
    expect(fake.activeLeases.has(pane2WelchLease)).toBe(true);

    await pane1.dispose();
    await pane2.dispose();
    expect(fake.activeLeases.size).toBe(0);
  });
});
