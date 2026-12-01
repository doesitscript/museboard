import { describe, expect, it, vi } from "vitest";
import type {
  AcquireLeaseBody,
  AcquireLeaseReply,
  CreateReplayBody,
  CreateReplayReply,
  CreateTransformBody,
  CreateTransformReply,
  DataIngestEvent,
  ResetEvent,
  StreamEnvelope,
  UpdateReplayBody,
  UpdateReplayReply,
  VisualizationApi,
} from "./contracts";
import { MarkerOverlayChannel } from "./marker-channel";
import { computeRecordingDeltaSec, PlaybackManager } from "./playback-manager";
import { StreamManager } from "./stream-manager";
import { TransformBinder } from "./transform-binder";

export function makeRawFrame(
  streamOutputKey: string,
  epoch: number,
  values: number[],
) {
  return {
    schemaVersion: 1 as const,
    kind: "time_series" as const,
    domain: "raw_signal" as const,
    streamEpoch: epoch,
    provenance: {
      streamOutputKey,
      producerId: "muse_live",
      producerVersion: "1.0.0",
      inputOutputKeys: [],
      paramsHash: "p1",
    },
    sampleRateHz: 256,
    timestampSource: "sample-relative" as const,
    elapsedOrigin: "live_session_start" as const,
    replay: null,
    discontinuityBeforeFirstSample: "none" as const,
    gapDurationBeforeFirstSampleSec: 0,
    vizTransportDropCountBeforeBatch: 0,
    channels: [
      {
        channelId: "TP9",
        label: "TP9",
        units: "uV" as const,
        aggregationKind: "multi_channel_independent" as const,
      },
      {
        channelId: "AF7",
        label: "AF7",
        units: "uV" as const,
        aggregationKind: "multi_channel_independent" as const,
      },
      {
        channelId: "AF8",
        label: "AF8",
        units: "uV" as const,
        aggregationKind: "multi_channel_independent" as const,
      },
      {
        channelId: "TP10",
        label: "TP10",
        units: "uV" as const,
        aggregationKind: "multi_channel_independent" as const,
      },
    ],
    sampleSequences: [1],
    sampleTimestampsUs: [3906],
    elapsedSecs: [1 / 256],
    samples: [values],
  };
}

export function createFakeVizApi() {
  const activeLeases = new Map<string, string>();
  const releasedLeases: string[] = [];
  const leaseCalls: AcquireLeaseBody[] = [];
  const transformCalls: CreateTransformBody[] = [];
  const wsSubscribers = new Map<
    string,
    {
      streamOutputKey: string;
      leaseId: string;
      onEnvelope: (env: StreamEnvelope) => void;
    }
  >();
  let leaseSeq = 0;
  let replaySeq = 0;

  const acquireImpl = vi.fn(
    (body: AcquireLeaseBody): Promise<AcquireLeaseReply> => {
      leaseCalls.push(body);
      leaseSeq += 1;
      const leaseId = `lease-${String(leaseSeq)}`;
      activeLeases.set(leaseId, body.stream_output_key);
      return Promise.resolve({
        lease_id: leaseId,
        stream_output_key: body.stream_output_key,
        output_id: body.output_id,
        stream_epoch: 0,
        initial_slot_state: "warming_up",
      });
    },
  );

  const transformImpl = vi.fn(
    (body: CreateTransformBody): Promise<CreateTransformReply> => {
      transformCalls.push(body);
      leaseSeq += 1;
      const leaseId = `tlease-${String(leaseSeq)}`;
      const key = `xform:${body.transform_id}:${JSON.stringify(body.params)}`;
      activeLeases.set(leaseId, key);
      return Promise.resolve({
        instance_key: key,
        stream_output_key: key,
        output_ids: ["psd"],
        stream_epoch: 0,
        lease_id: leaseId,
      });
    },
  );

  const createReplayImpl = vi.fn(
    (body: CreateReplayBody): Promise<CreateReplayReply> => {
      replaySeq += 1;
      const leaseId = `rlease-${String(replaySeq)}`;
      const playbackId = `pb-${String(replaySeq)}`;
      activeLeases.set(leaseId, `replay:${playbackId}`);
      return Promise.resolve({
        playback_id: playbackId,
        group_id: body.group_id ?? null,
        stream_output_key: `replay:${playbackId}`,
        stream_epoch: 0,
        lease_id: leaseId,
      });
    },
  );

  const updateReplayImpl = vi.fn(
    (id: string, body: UpdateReplayBody): Promise<UpdateReplayReply> =>
      Promise.resolve({
        id,
        kind: id.startsWith("grp") ? "group" : "playback",
        stream_epoch: body.action === "seek" ? 2 : 1,
        paused: body.action === "pause",
        loop: body.loop ?? true,
        speed: body.speed ?? 1.0,
        position_seconds: body.at_seconds ?? 0,
        group_id: id.startsWith("grp") ? id : null,
        member_ids: id.startsWith("grp") ? ["pb-1", "pb-2"] : null,
      }),
  );

  const subscribeImpl: VisualizationApi["subscribeStream"] = vi.fn(
    (
      streamOutputKey: string,
      leaseId: string,
      _outputs: readonly string[],
      callbacks: {
        readonly onEnvelope: (envelope: StreamEnvelope) => void;
        readonly onError: (message: string) => void;
        readonly onClose: () => void;
      },
    ) => {
      const subId = `${leaseId}:${streamOutputKey}`;
      wsSubscribers.set(subId, {
        streamOutputKey,
        leaseId,
        onEnvelope: callbacks.onEnvelope,
      });
      return () => {
        wsSubscribers.delete(subId);
      };
    },
  );

  const api: VisualizationApi = {
    status: vi.fn(),
    sources: vi.fn(),
    acquireLease: acquireImpl,
    createReplay: createReplayImpl,
    updateReplay: updateReplayImpl,
    createTransformInstance: transformImpl,
    releaseLease: vi.fn((leaseId: string) => {
      releasedLeases.push(leaseId);
      activeLeases.delete(leaseId);
      return Promise.resolve();
    }),
    listExperiments: vi.fn(),
    createExperiment: vi.fn(),
    getExperiment: vi.fn(),
    updateExperiment: vi.fn(),
    duplicateExperiment: vi.fn(),
    exportExperimentUrl: vi.fn(
      (id: string) => `/api/visualization/experiments/${id}/export`,
    ),
    importExperiment: vi.fn(),
    deleteExperiment: vi.fn(),
    subscribeStream: subscribeImpl,
  };

  return {
    api,
    activeLeases,
    releasedLeases,
    leaseCalls,
    transformCalls,
    wsSubscribers,
    acquireImpl,
    transformImpl,
  };
}

describe("StreamManager, PlaybackManager, and MarkerOverlayChannel (C3-A, C3-C, C2-H)", () => {
  it("handles stereo client-side channel projection swap without backend churn or sibling interruption (C3-A)", async () => {
    const fake = createFakeVizApi();
    const resets: ResetEvent[] = [];
    const ingests: DataIngestEvent[] = [];
    const bindingsUpdates: number[] = [];

    const streams = new StreamManager(fake.api, {
      onIngest: (e) => ingests.push(e),
      onReset: (r) => resets.push(r),
    });

    const binder = new TransformBinder(fake.api, "client-1", "pane-stereo", {
      onSlotActivated: (lease, rev) => {
        streams.attachSlot({
          deliverySlotId: lease.deliverySlotId,
          streamOutputKey: lease.streamOutputKey,
          leaseId: lease.leaseId,
          outputId: lease.outputId,
          initialStreamEpoch: lease.streamEpoch,
          paneBindingRevision: rev,
          clientProjection: lease.mode === "direct" ? lease.projection : null,
        });
      },
      onSlotDeactivated: (slot) => {
        streams.detachSlot(slot);
      },
      onProjectionSwapped: (lease, rev, resetEvent) => {
        streams.updateClientProjection(
          lease.deliverySlotId,
          lease.projection,
          rev,
        );
        resets.push(resetEvent);
      },
      onBindingsChange: (_meta, rev) => {
        bindingsUpdates.push(rev);
      },
    });

    await binder.reconcile([
      {
        subscriptionKey: "slot:left",
        deliverySlotId: "left",
        mode: "direct",
        streamOutputKey: "live:run-1",
        outputId: "raw",
        projection: { channels: ["AF7"], aggregationKind: "single_channel" },
      },
      {
        subscriptionKey: "slot:right",
        deliverySlotId: "right",
        mode: "direct",
        streamOutputKey: "live:run-1",
        outputId: "raw",
        projection: { channels: ["AF8"], aggregationKind: "single_channel" },
      },
    ]);
    expect(fake.leaseCalls).toHaveLength(2);

    await binder.reconcile([
      {
        subscriptionKey: "slot:left",
        deliverySlotId: "left",
        mode: "direct",
        streamOutputKey: "live:run-1",
        outputId: "raw",
        projection: { channels: ["TP9"], aggregationKind: "single_channel" },
      },
      {
        subscriptionKey: "slot:right",
        deliverySlotId: "right",
        mode: "direct",
        streamOutputKey: "live:run-1",
        outputId: "raw",
        projection: { channels: ["AF8"], aggregationKind: "single_channel" },
      },
    ]);
    expect(fake.leaseCalls).toHaveLength(2);
    expect(fake.releasedLeases).toHaveLength(0);
    expect(resets).toHaveLength(1);
    expect(resets[0].scope).toEqual({
      kind: "pane_binding",
      paneBindingRevision: binder.getRevision(),
      deliverySlotId: "left",
    });
    expect(bindingsUpdates.at(-1)).toBe(binder.getRevision());

    const frame = makeRawFrame("live:run-1", 0, [11, 22, 33, 44]);
    for (const sub of fake.wsSubscribers.values()) {
      sub.onEnvelope({
        envelopeType: "data",
        streamOutputKey: "live:run-1",
        streamEpoch: 0,
        outputId: "raw",
        payload: frame,
      });
    }

    const leftEv = ingests.find((e) => e.deliverySlotId === "left");
    const rightEv = ingests.find((e) => e.deliverySlotId === "right");
    expect(
      leftEv?.frame?.kind === "time_series" ? leftEv.frame.samples : null,
    ).toEqual([[11]]);
    expect(
      rightEv?.frame?.kind === "time_series" ? rightEv.frame.samples : null,
    ).toEqual([[33]]);

    streams.dispose();
    await binder.dispose();
  });

  it("enforces unequal per-slot epochs and isolates subscriber_ws drop notices (C3-C)", () => {
    const fake = createFakeVizApi();
    const ingests: DataIngestEvent[] = [];
    const resets: ResetEvent[] = [];

    const streams = new StreamManager(fake.api, {
      onIngest: (e) => ingests.push(e),
      onReset: (r) => resets.push(r),
    });

    streams.attachSlot({
      deliverySlotId: "liveSlot",
      streamOutputKey: "live:run-1",
      leaseId: "l-live",
      outputId: "raw",
      initialStreamEpoch: 0,
      paneBindingRevision: 1,
      clientProjection: null,
    });
    streams.attachSlot({
      deliverySlotId: "replaySlot",
      streamOutputKey: "replay:pb-1",
      leaseId: "l-replay",
      outputId: "raw",
      initialStreamEpoch: 3,
      paneBindingRevision: 1,
      clientProjection: null,
    });

    const liveSub = fake.wsSubscribers.get("l-live:live:run-1");
    const replaySub = fake.wsSubscribers.get("l-replay:replay:pb-1");

    replaySub?.onEnvelope({
      envelopeType: "data",
      streamOutputKey: "replay:pb-1",
      streamEpoch: 2,
      outputId: "raw",
      payload: makeRawFrame("replay:pb-1", 2, [1, 2, 3, 4]),
    });
    expect(ingests).toHaveLength(0);

    liveSub?.onEnvelope({
      envelopeType: "data",
      streamOutputKey: "live:run-1",
      streamEpoch: 0,
      outputId: "raw",
      payload: makeRawFrame("live:run-1", 0, [5, 6, 7, 8]),
    });
    replaySub?.onEnvelope({
      envelopeType: "data",
      streamOutputKey: "replay:pb-1",
      streamEpoch: 3,
      outputId: "raw",
      payload: makeRawFrame("replay:pb-1", 3, [9, 10, 11, 12]),
    });
    expect(ingests).toHaveLength(2);
    expect(streams.getSlotEpochs()).toEqual({ liveSlot: 0, replaySlot: 3 });

    liveSub?.onEnvelope({
      envelopeType: "reset",
      streamOutputKey: "live:run-1",
      streamEpoch: 0,
      scope: "subscriber_ws",
      reason: "viz_queue_drop",
      loopEpoch: null,
      playbackPositionSec: null,
      subscriberDropCount: 12,
    });
    expect(streams.getExpectedEpoch("liveSlot")).toBe(0);
    expect(streams.getExpectedEpoch("replaySlot")).toBe(3);
    expect(resets.at(-1)?.scope).toEqual({
      kind: "subscriber_ws",
      deliverySlotId: "liveSlot",
      subscriberDropCount: 12,
    });

    streams.dispose();
  });
});

describe("PlaybackManager and MarkerOverlayChannel (C2-H)", () => {
  it("applies single speed conversion in PlaybackManager and maps markers in MarkerOverlayChannel (C2-H)", async () => {
    expect(computeRecordingDeltaSec(0.5, 2.0, false)).toBe(1.0);
    expect(computeRecordingDeltaSec(0.5, 2.0, true)).toBe(0);

    const fake = createFakeVizApi();
    const pm = new PlaybackManager(fake.api, "client-1");
    const r1 = await pm.startReplay({
      paneId: "p1",
      subscriptionKey: "slot:a",
      captureId: "cap-1",
      groupId: "grp-1",
      speed: 2.0,
    });
    const r2 = await pm.startReplay({
      paneId: "p2",
      subscriptionKey: "slot:b",
      captureId: "cap-2",
      groupId: "grp-1",
      speed: 2.0,
    });
    await pm.control("grp-1", { action: "seek", at_seconds: 5.0 });
    expect(r1.streamEpoch).toBe(2);
    expect(r2.streamEpoch).toBe(2);
    await pm.dispose();
    expect(fake.activeLeases.size).toBe(0);

    const markersFn = vi.fn(() =>
      Promise.resolve([
        {
          id: "m1",
          capture_id: "cap-1",
          kind: "point" as const,
          label: "Before range",
          tags: [],
          at_seconds: 1.0,
          original_at_seconds: 1.0,
          clicked_at: null,
          received_at: "2026-11-30T12:00:00Z",
          range_id: null,
          revision: 1,
          history: [],
        },
        {
          id: "m2",
          capture_id: "cap-1",
          kind: "point" as const,
          label: "Triple blink anchor",
          tags: ["sync_anchor:blink_pulse"],
          at_seconds: 12.5,
          original_at_seconds: 12.5,
          clicked_at: null,
          received_at: "2026-11-30T12:00:00Z",
          range_id: null,
          revision: 2,
          history: [],
        },
      ]),
    );
    const channel = new MarkerOverlayChannel({ markers: markersFn });
    const overlays = await channel.loadOverlays({
      captureId: "cap-1",
      rangeStartSec: 10.0,
      rangeEndSec: 20.0,
      syncOffsetUs: 500_000,
    });
    expect(overlays).toHaveLength(1);
    expect(overlays[0].displayAtSeconds).toBeCloseTo(3.0, 6);
    expect(overlays[0].isSyncAnchor).toBe(true);
    await channel.loadOverlays({ captureId: "cap-1", rangeStartSec: 10.0 });
    expect(markersFn).toHaveBeenCalledTimes(1);
  });
});
