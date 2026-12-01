/**
 * StreamManager envelope routing, epoch filtering, error/close handling and
 * multiplexed-lease edge cases (synthetic envelopes only).
 */
import { describe, expect, it, vi } from "vitest";
import type {
  DataIngestEvent,
  ResetEvent,
  StreamEnvelope,
  TypedSignalFrame,
  VisualizationApi,
} from "./contracts";
import { StreamManager } from "./stream-manager";

interface Captured {
  onEnvelope: (e: StreamEnvelope) => void;
  onError: (m: string) => void;
  onClose: (e?: { code?: number; reason?: string }) => void;
  unsub: ReturnType<typeof vi.fn>;
}

function setup() {
  const sockets: Captured[] = [];
  const ingests: DataIngestEvent[] = [];
  const resets: ResetEvent[] = [];
  const closes: [string, number | undefined][] = [];
  const errors: [string, string][] = [];
  const api = {
    subscribeStream: vi.fn(
      (
        _key: string,
        _lease: string,
        _outs: readonly string[],
        cb: {
          onEnvelope: Captured["onEnvelope"];
          onError: Captured["onError"];
          onClose: Captured["onClose"];
        },
      ) => {
        const unsub = vi.fn();
        sockets.push({ ...cb, unsub });
        return unsub;
      },
    ),
  } as unknown as VisualizationApi;
  const mgr = new StreamManager(api, {
    onIngest: (e) => ingests.push(e),
    onReset: (r) => resets.push(r),
    onError: (s, m) => errors.push([s, m]),
    onClose: (s, c) => closes.push([s, c]),
  });
  return { mgr, sockets, ingests, resets, closes, errors };
}

const KEY = "live:r1";
const psdFrame = { kind: "psd_spectrum" } as unknown as TypedSignalFrame;
const tsFrame = {
  kind: "time_series",
  channels: [{ channelId: "AF7" }],
  samples: [[1]],
  sampleSequences: [0],
  sampleTimestampsUs: [0],
  elapsedSecs: [0],
} as unknown as TypedSignalFrame;

function attach(mgr: StreamManager, projection = null as never) {
  mgr.attachLease({
    streamOutputKey: KEY,
    leaseId: "L1",
    initialStreamEpoch: 1,
    paneBindingRevision: 3,
    routes: [
      { deliverySlotId: "a", outputId: "raw", clientProjection: projection },
      { deliverySlotId: "b", outputId: "psd", clientProjection: null },
    ],
  });
}

describe("StreamManager", () => {
  it("routes data by outputId and ignores stale epochs / foreign keys", () => {
    const { mgr, sockets, ingests, resets } = setup();
    attach(mgr);
    const s = sockets[0];
    expect(mgr.getExpectedEpoch("a")).toBe(1);
    expect(mgr.getExpectedEpoch("zzz")).toBeNull();
    expect(mgr.getSlotEpochs()).toEqual({ a: 1, b: 1 });

    s.onEnvelope({
      envelopeType: "data",
      streamOutputKey: KEY,
      streamEpoch: 1,
      outputId: "psd",
      payload: psdFrame,
    });
    expect(ingests.at(-1)?.deliverySlotId).toBe("b");
    expect(ingests.at(-1)?.slotState).toBe("ready");

    s.onEnvelope({
      envelopeType: "data",
      streamOutputKey: "other",
      streamEpoch: 1,
      outputId: "psd",
      payload: psdFrame,
    });
    s.onEnvelope({
      envelopeType: "data",
      streamOutputKey: KEY,
      streamEpoch: 0,
      outputId: "psd",
      payload: psdFrame,
    });
    s.onEnvelope({
      envelopeType: "data",
      streamOutputKey: KEY,
      streamEpoch: 1,
      outputId: "unknown",
      payload: psdFrame,
    });
    expect(ingests).toHaveLength(1);

    // A newer epoch advances the route and emits a discontinuity reset.
    s.onEnvelope({
      envelopeType: "data",
      streamOutputKey: KEY,
      streamEpoch: 2,
      outputId: "psd",
      payload: psdFrame,
    });
    expect(resets.at(-1)?.scope.kind).toBe("stream");
    expect(mgr.getExpectedEpoch("b")).toBe(2);
  });

  it("handles status, reset, subscriber drops and end envelopes", () => {
    const { mgr, sockets, ingests, resets } = setup();
    attach(mgr);
    const s = sockets[0];
    s.onEnvelope({
      envelopeType: "status",
      streamOutputKey: KEY,
      streamEpoch: 2,
      outputId: "raw",
      scope: "upstream_stream",
      slotState: "error",
      reason: "r",
      detail: "boom",
      processorDropCount: 1,
      subscriberDropCount: 0,
    });
    expect(ingests.at(-1)?.error).toBe("boom");
    expect(mgr.getExpectedEpoch("a")).toBe(2);

    s.onEnvelope({
      envelopeType: "reset",
      streamOutputKey: KEY,
      streamEpoch: 3,
      scope: "upstream_stream",
      reason: "seek",
      loopEpoch: 1,
      playbackPositionSec: 0,
      subscriberDropCount: 0,
    } as unknown as StreamEnvelope);
    expect(mgr.getExpectedEpoch("a")).toBe(3);

    const before = resets.length;
    s.onEnvelope({
      envelopeType: "reset",
      streamOutputKey: KEY,
      streamEpoch: 3,
      scope: "subscriber_ws",
      reason: "subscriber_queue_drop",
      loopEpoch: null,
      playbackPositionSec: null,
      subscriberDropCount: 4,
    } as unknown as StreamEnvelope);
    expect(resets.length - before).toBe(2);
    expect(mgr.getExpectedEpoch("a")).toBe(3);

    s.onEnvelope({
      envelopeType: "end",
      streamOutputKey: KEY,
      streamEpoch: 4,
      reason: "capture_eof",
      finalSequence: null,
    });
    expect(ingests.at(-1)?.slotState).toBe("ended");
    expect(mgr.getExpectedEpoch("a")).toBe(4);
  });

  it("reports incompatible input when a projected channel is missing", () => {
    const { mgr, sockets, ingests } = setup();
    attach(mgr, {
      channels: ["TP10"],
      aggregationKind: "single_channel",
    } as never);
    sockets[0].onEnvelope({
      envelopeType: "data",
      streamOutputKey: KEY,
      streamEpoch: 1,
      outputId: "raw",
      payload: tsFrame,
    });
    expect(ingests.at(-1)?.slotState).toBe("incompatible");
  });

  it("emits errors, abnormal and normal closes, then ignores stale sockets", () => {
    const { mgr, sockets, ingests, closes, errors } = setup();
    attach(mgr);
    sockets[0].onError("ws broke");
    expect(errors).toHaveLength(2);
    expect(ingests.at(-1)?.slotState).toBe("error");

    sockets[0].onClose({ code: 4404, reason: "" });
    expect(closes.map((c) => c[1])).toEqual([4404, 4404]);
    expect(JSON.stringify(ingests.at(-1)?.error)).toContain("4404");
    expect(mgr.getSlotEpochs()).toEqual({});
    sockets[0].onClose({ code: 1006 });
    sockets[0].onError("late");
    expect(closes).toHaveLength(2);

    attach(mgr);
    sockets[1].onClose();
    expect(closes.at(-1)?.[1]).toBe(1000);
  });

  it("swaps projections, detaches slots/leases and disposes", () => {
    const { mgr, sockets, ingests } = setup();
    attach(mgr);
    expect(
      mgr.updateClientProjection(
        "a",
        { channels: "ALL", aggregationKind: "all" } as never,
        9,
      ),
    ).toBe(true);
    expect(mgr.updateClientProjection("nope", {} as never, 9)).toBe(false);

    mgr.detachSlot("a");
    mgr.detachSlot("a");
    expect(sockets[0].unsub).not.toHaveBeenCalled();
    mgr.detachSlot("b");
    expect(sockets[0].unsub).toHaveBeenCalledTimes(1);

    attach(mgr);
    mgr.detachLease("L1");
    expect(sockets[1].unsub).toHaveBeenCalled();
    mgr.detachLease("L1");

    attach(mgr);
    sockets[2].onEnvelope({
      envelopeType: "end",
      streamOutputKey: KEY,
      streamEpoch: 1,
      reason: "capture_eof",
      finalSequence: null,
    });
    const n = ingests.length;
    mgr.dispose();
    sockets[2].onEnvelope({
      envelopeType: "end",
      streamOutputKey: KEY,
      streamEpoch: 9,
      reason: "capture_eof",
      finalSequence: null,
    });
    expect(ingests).toHaveLength(n);
    attach(mgr);
    expect(sockets).toHaveLength(3);
    mgr.attachLease({
      streamOutputKey: KEY,
      leaseId: "L2",
      initialStreamEpoch: 0,
      paneBindingRevision: 0,
      routes: [],
    });
  });
});
