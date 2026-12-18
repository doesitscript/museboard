// @vitest-environment jsdom
/**
 * Committed typed regressions for DOE-96 Cycle 004 corrective findings F05, F06, F07:
 * - F05: Never-received required slot masked by streaming sibling (A missing, B missing, null required, optional Butterchurn right, post-reset)
 * - F06: Butterchurn terminal freeze preserved across unchanged metadata refreshes + genuine recovery
 * - F07: Dual Delta fixed_range_mean valid cached baseline A EOF keeps comparison active while insufficient baseline & target B loss report inactive
 * Physical validation remains open in DOE-103; synthetic frames/fake engines do not certify physical capture.
 */

import { describe, expect, it, vi } from "vitest";
import type {
  DataIngestEvent,
  ResolvedSlotMeta,
  SignedSpectralDeltaFrame,
  TimeSeriesFrame,
  VisualizationRendererInstance,
} from "./contracts";
import { decodeStreamEnvelope } from "./decode";
import { GpuContextLeasePool } from "./gpu-budget";
import { PaneInstanceManager, type HostScheduler } from "./instance-manager";
import {
  butterchurnPlugin,
  createButterchurnRenderer,
} from "./plugins/butterchurn";
import { dualDeltaPlugin } from "./plugins/scientific/dual-delta";

function createManualScheduler(): {
  scheduler: HostScheduler;
  nowMs: { value: number };
} {
  const nowMs = { value: 100 };
  let nextHandle = 1;
  const scheduler: HostScheduler = {
    requestFrame: () => nextHandle++,
    cancelFrame: () => undefined,
    now: () => nowMs.value,
  };
  return { scheduler, nowMs };
}

function makeSlotMeta(
  deliverySlotId: string,
  streamOutputKey: string,
  channel = "AF7",
  streamEpoch = 1,
): ResolvedSlotMeta {
  return {
    deliverySlotId,
    sourceLabel: streamOutputKey,
    streamOutputKey,
    outputId: "raw",
    streamEpoch,
    projection: { channels: [channel], aggregationKind: "single_channel" },
  };
}

function makeTsEvent(
  slotId: string,
  streamKey: string,
  values: readonly number[],
  channelId = "AF7",
  streamEpoch = 1,
): DataIngestEvent {
  const frame: TimeSeriesFrame = {
    schemaVersion: 1,
    kind: "time_series",
    domain: "raw_signal",
    streamEpoch,
    provenance: {
      streamOutputKey: streamKey,
      producerId: "capture_replay",
      producerVersion: "1.0.0",
      inputOutputKeys: [],
      paramsHash: "synth",
    },
    sampleRateHz: 256,
    timestampSource: "sample-relative",
    elapsedOrigin: "capture_start",
    replay: null,
    discontinuityBeforeFirstSample: "none",
    gapDurationBeforeFirstSampleSec: 0,
    vizTransportDropCountBeforeBatch: 0,
    channels: [
      {
        channelId,
        label: channelId,
        units: "uV",
        aggregationKind: "single_channel",
      },
    ],
    sampleSequences: values.map((_, i) => i),
    sampleTimestampsUs: values.map((_, i) => i * 3906),
    elapsedSecs: values.map((_, i) => i / 256),
    samples: values.map((v) => [v]),
  };
  return makeSlotEvent(slotId, streamKey, "ready", frame, streamEpoch);
}

const noop = () => undefined;

function makeDualDeltaStub(): VisualizationRendererInstance {
  return {
    mount: () => Promise.resolve(),
    resize: noop,
    onVisibilityChange: noop,
    onBindingsChange: noop,
    onConfigChange: noop,
    onMarkersChange: noop,
    ingest: noop,
    reset: noop,
    render: noop,
    onPauseStateChange: noop,
    dispose: noop,
    describeMapping: () => [],
  };
}

function makeBcDesc(onRender: () => void) {
  const p = { baseVals: { warp: 0, wave_a: 0 }, waves: [{}, {}] };
  return {
    ...butterchurnPlugin,
    createInstance: (
      init: Parameters<typeof butterchurnPlugin.createInstance>[0],
    ) =>
      createButterchurnRenderer(init, () =>
        Promise.resolve({
          createVisualizer: () => ({
            setRendererSize: vi.fn(),
            loadPreset: vi.fn(),
            render: onRender,
          }),
          getPresets: () => ({ _Mig_085: p }),
        }),
      ),
  };
}

function makeSlotEvent(
  slotId: string,
  streamKey: string,
  slotState: DataIngestEvent["slotState"],
  frame: DataIngestEvent["frame"] = null,
  streamEpoch = 1,
): DataIngestEvent {
  return {
    paneBindingRevision: 1,
    deliverySlotId: slotId,
    streamOutputKey: streamKey,
    streamEpoch,
    slotState,
    frame,
    error: null,
    processorDropCount: 0,
    subscriberDropCount: 0,
  };
}

function makeDualDeltaDescriptor() {
  return {
    ...dualDeltaPlugin,
    createInstance: () => makeDualDeltaStub(),
  };
}

function makeFixedDeltaBindings(): Readonly<
  Record<string, ResolvedSlotMeta | null>
> {
  return {
    traceA: makeSlotMeta("traceA", "replay:a", "AF7"),
    traceB: makeSlotMeta("traceB", "live:b", "AF8"),
    spectralDelta: {
      deliverySlotId: "spectralDelta",
      sourceLabel: "dual_delta",
      streamOutputKey: "tx:delta-fixed",
      outputId: "signed_spectral_delta",
      streamEpoch: 1,
      projection: {
        channels: ["AF8-AF7"],
        aggregationKind: "single_channel",
      },
    },
  };
}

function makeSeekReset(deliverySlotId: string, streamOutputKey: string) {
  return {
    scope: {
      kind: "stream" as const,
      deliverySlotId,
      streamOutputKey,
      streamEpoch: 2,
    },
    reason: "seek" as const,
    loopEpoch: null,
    playbackPositionSec: 0,
  };
}

function makeWindowCoord(
  elapsedOrigin: "capture_start" | "live_session_start",
) {
  return {
    startSequence: 0,
    endSequence: 255,
    startSampleTimestampUs: 0,
    endSampleTimestampUs: 996030,
    timestampSource: "sample-relative" as const,
    centerElapsedSec: 0.5,
    elapsedOrigin,
    windowSampleCount: 256,
    replay: null,
  };
}

function makeSignedDeltaFrame(): SignedSpectralDeltaFrame {
  return {
    schemaVersion: 1,
    kind: "signed_spectral_delta",
    streamEpoch: 1,
    inputWindowA: makeWindowCoord("capture_start"),
    inputWindowB: makeWindowCoord("live_session_start"),
    baselinePolicy: "fixed_range_mean",
    provenance: {
      streamOutputKey: "tx:delta-fixed",
      producerId: "dual_delta",
      producerVersion: "1.0.0",
      inputOutputKeys: ["replay:a", "live:b"],
      paramsHash: "fixed-hash",
    },
    labelA: "AF7",
    labelB: "AF8",
    alignmentMode: "independent_streams",
    syncOffsetUs: 0,
    status: "valid",
    units: "signed_uV^2/Hz",
    frequenciesHz: [2, 10, 20],
    psdDeltaUv2PerHz: [1.2, 4.5, -0.5],
    bandDeltaUv2: {
      delta: 1.0,
      theta: 0.5,
      alpha: 4.5,
      beta: -0.5,
      gamma: 0.1,
    },
    bandLog2Ratio: null,
    bandLog2Status: {
      delta: "zero_denominator",
      theta: "zero_denominator",
      alpha: "zero_denominator",
      beta: "zero_denominator",
      gamma: "zero_denominator",
    },
    deltaCentroidHz: 2.1,
    deltaEntropy: 0.1,
  };
}

describe("F05: per-required-slot first-frame availability", () => {
  it("keeps Dual Delta inactive when required A never emits while B continues 0..12s, and vice versa", async () => {
    for (const [emitting, missing] of [
      ["traceB", "traceA"],
      ["traceA", "traceB"],
    ] as const) {
      const { scheduler, nowMs } = createManualScheduler();
      const mgr = new PaneInstanceManager(
        new GpuContextLeasePool(4),
        scheduler,
      );
      await mgr.mountPane({
        paneId: `f05-${missing}`,
        descriptor: makeDualDeltaDescriptor(),
        container: document.createElement("div"),
        initialConfig: dualDeltaPlugin.defaultConfig(),
      });
      mgr.setBindings(
        `f05-${missing}`,
        {
          traceA: makeSlotMeta("traceA", "replay:a", "AF7"),
          traceB: makeSlotMeta("traceB", "replay:b", "AF8"),
        },
        1,
      );

      for (let t = 0; t <= 5000; t += 1000) {
        nowMs.value = t;
        mgr.ingest(
          `f05-${missing}`,
          makeTsEvent(
            emitting,
            emitting === "traceA" ? "replay:a" : "replay:b",
            [5, -5],
          ),
          t,
        );
        mgr.stepFrame(t);
        const snap = mgr.getSnapshot(`f05-${missing}`);
        expect(snap?.hasReceivedAnyData).toBe(false);
        expect(snap?.isInactive).toBe(true);
        expect(snap?.isStaleInput).toBe(false);
        expect(snap?.inactiveReason).toBe("waiting_for_data");
      }
      for (let t = 6000; t <= 12000; t += 1000) {
        nowMs.value = t;
        mgr.ingest(
          `f05-${missing}`,
          makeTsEvent(
            emitting,
            emitting === "traceA" ? "replay:a" : "replay:b",
            [5, -5],
          ),
          t,
        );
        mgr.stepFrame(t);
        const snap = mgr.getSnapshot(`f05-${missing}`);
        expect(snap?.hasReceivedAnyData).toBe(false);
        expect(snap?.isInactive).toBe(true);
        expect(snap?.isStaleInput).toBe(true);
        expect(snap?.staleSlots).toEqual([missing]);
        expect(snap?.inactiveReason).toBe("partial_slot_loss");
      }
      mgr.dispose();
    }
  });

  it("treats null required binding as inactive, allows optional Butterchurn right: null, and marks post-reset slot missing", async () => {
    const { scheduler, nowMs } = createManualScheduler();
    const mgr = new PaneInstanceManager(new GpuContextLeasePool(4), scheduler);

    // Dual Delta with traceA unbound (null) while traceB streams -> inactive
    await mgr.mountPane({
      paneId: "f05-null-req",
      descriptor: makeDualDeltaDescriptor(),
      container: document.createElement("div"),
      initialConfig: dualDeltaPlugin.defaultConfig(),
    });
    mgr.setBindings(
      "f05-null-req",
      { traceA: null, traceB: makeSlotMeta("traceB", "replay:b", "AF8") },
      1,
    );
    mgr.ingest("f05-null-req", makeTsEvent("traceB", "replay:b", [1, 2]), 100);
    expect(mgr.getSnapshot("f05-null-req")?.isInactive).toBe(true);

    // Butterchurn optional right: null -> active with left only; missing required left -> frozen
    let leftOnlyRenders = 0;

    await mgr.mountPane({
      paneId: "bc-opt-right",
      descriptor: makeBcDesc(() => {
        leftOnlyRenders += 1;
      }),
      container: document.createElement("div"),
      initialConfig: butterchurnPlugin.defaultConfig(),
    });
    mgr.setBindings(
      "bc-opt-right",
      { left: makeSlotMeta("left", "replay:a", "AF7"), right: null },
      1,
    );
    const s = new Array<number>(64).fill(10);
    mgr.ingest("bc-opt-right", makeTsEvent("left", "replay:a", s), 100);
    mgr.stepFrame(100);
    expect(mgr.getSnapshot("bc-opt-right")?.isInactive).toBe(false);
    expect(leftOnlyRenders).toBe(1);

    // One-slot reset clears readiness until that slot emits again
    nowMs.value = 200;
    mgr.reset("bc-opt-right", makeSeekReset("left", "replay:a"));
    mgr.stepFrame(200);
    expect(mgr.getSnapshot("bc-opt-right")?.isInactive).toBe(true);
    expect(leftOnlyRenders).toBe(1);

    // Required left missing (null) while optional right streams -> stays frozen at 0 renders
    let rightOnlyRenders = 0;
    await mgr.mountPane({
      paneId: "bc-missing-left",
      descriptor: makeBcDesc(() => {
        rightOnlyRenders += 1;
      }),
      container: document.createElement("div"),
      initialConfig: butterchurnPlugin.defaultConfig(),
    });
    mgr.setBindings(
      "bc-missing-left",
      { left: null, right: makeSlotMeta("right", "replay:b", "AF8") },
      1,
    );
    mgr.ingest(
      "bc-missing-left",
      makeTsEvent("right", "replay:b", [4, -4]),
      100,
    );
    mgr.stepFrame(100);
    expect(mgr.getSnapshot("bc-missing-left")?.isInactive).toBe(true);
    expect(rightOnlyRenders).toBe(0);
    mgr.dispose();
  });
});

describe("F06: Butterchurn terminal freeze survives idempotent metadata refresh", () => {
  it("performs 0 extra engine renders after EOF across identical setBindings, then recovers on seek/new data", async () => {
    let calls = 0;
    const { scheduler, nowMs } = createManualScheduler();
    const mgr = new PaneInstanceManager(new GpuContextLeasePool(4), scheduler);
    await mgr.mountPane({
      paneId: "f06-bc",
      descriptor: makeBcDesc(() => {
        calls += 1;
      }),
      container: document.createElement("div"),
      initialConfig: butterchurnPlugin.defaultConfig(),
    });
    const meta = {
      left: makeSlotMeta("left", "replay:a", "AF7"),
    };
    mgr.setBindings("f06-bc", meta, 1);
    const s = new Array<number>(64).fill(10);
    mgr.ingest("f06-bc", makeTsEvent("left", "replay:a", s), 100);
    mgr.stepFrame(100);
    expect(calls).toBe(1);

    mgr.ingest("f06-bc", makeSlotEvent("left", "replay:a", "ended"), 110);
    mgr.stepFrame(150);
    expect(mgr.getSnapshot("f06-bc")?.inactiveReason).toBe("ended");
    expect(calls).toBe(1);

    // Unchanged setBindings refresh must NOT thaw Butterchurn
    mgr.setBindings("f06-bc", meta, 1);
    nowMs.value = 200;
    mgr.stepFrame(200);
    expect(calls).toBe(1);
    expect(mgr.getSnapshot("f06-bc")?.inactiveReason).toBe("ended");

    // Genuine recovery: seek reset + fresh EEG resumes rendering cleanly
    mgr.reset("f06-bc", makeSeekReset("left", "replay:a"));
    mgr.ingest("f06-bc", makeTsEvent("left", "replay:a", s, "AF7", 2), 250);
    nowMs.value = 250;
    mgr.stepFrame(250);
    expect(mgr.getSnapshot("f06-bc")?.isInactive).toBe(false);
    expect(calls).toBe(2);
    mgr.dispose();
  });
});

describe("F07: Dual Delta fixed_range_mean cached baseline vs genuine failure/loss", () => {
  it("stays active and shows A:cached (static) when baseline A hits EOF after valid cache, while marking target B loss inactive", async () => {
    const { scheduler, nowMs } = createManualScheduler();
    const mgr = new PaneInstanceManager(new GpuContextLeasePool(4), scheduler);
    const container = document.createElement("div");
    await mgr.mountPane({
      paneId: "f07-fixed",
      descriptor: dualDeltaPlugin,
      container,
      initialConfig: {
        ...dualDeltaPlugin.defaultConfig(),
        baselinePolicy: "fixed_range_mean",
      },
    });
    mgr.setBindings("f07-fixed", makeFixedDeltaBindings(), 1);

    // Wire-decoded valid signed_spectral_delta envelope sets cached baseline
    const wireSpectral = decodeStreamEnvelope({
      envelopeType: "data",
      schemaVersion: 1,
      streamOutputKey: "tx:delta-fixed",
      streamEpoch: 1,
      outputId: "signed_spectral_delta",
      payload: makeSignedDeltaFrame(),
    });
    expect(wireSpectral.envelopeType).toBe("data");
    mgr.ingest("f07-fixed", makeTsEvent("traceA", "replay:a", [1, -1]), 100);
    mgr.ingest(
      "f07-fixed",
      makeTsEvent("traceB", "live:b", [2, -2], "AF8"),
      100,
    );
    const deltaFrame =
      wireSpectral.envelopeType === "data" ? wireSpectral.payload : null;
    mgr.ingest(
      "f07-fixed",
      makeSlotEvent("spectralDelta", "tx:delta-fixed", "ready", deltaFrame),
      120,
    );

    // Now baseline A reaches EOF while target B keeps streaming cleanly past 5s
    mgr.ingest("f07-fixed", makeSlotEvent("traceA", "replay:a", "ended"), 200);
    nowMs.value = 7000;
    mgr.ingest(
      "f07-fixed",
      makeTsEvent("traceB", "live:b", [3, -3], "AF8"),
      7000,
    );
    mgr.stepFrame(7000);
    expect(mgr.getSnapshot("f07-fixed")?.isInactive).toBe(false);
    expect(mgr.getSnapshot("f07-fixed")?.staleSlots).toEqual([]);
    expect(container.textContent).toContain("A:cached (static)");
    expect(container.textContent).toContain("B:ready");

    // True target B silent stall (>5s) must STILL trigger stale inactivity!
    nowMs.value = 13000;
    mgr.stepFrame(13000);
    expect(mgr.getSnapshot("f07-fixed")?.isInactive).toBe(true);
    expect(mgr.getSnapshot("f07-fixed")?.inactiveReason).toBe("stale_input");
    expect(mgr.getSnapshot("f07-fixed")?.staleSlots).toEqual(["traceB"]);
    mgr.dispose();
  });

  it("marks insufficient/failed fixed_range_mean baseline inactive", async () => {
    const { scheduler } = createManualScheduler();
    const mgr = new PaneInstanceManager(new GpuContextLeasePool(4), scheduler);
    await mgr.mountPane({
      paneId: "f07-insuff",
      descriptor: dualDeltaPlugin,
      container: document.createElement("div"),
      initialConfig: {
        ...dualDeltaPlugin.defaultConfig(),
        baselinePolicy: "fixed_range_mean",
      },
    });
    mgr.setBindings("f07-insuff", makeFixedDeltaBindings(), 1);
    mgr.ingest(
      "f07-insuff",
      makeTsEvent("traceB", "live:b", [2, -2], "AF8"),
      100,
    );
    mgr.ingest(
      "f07-insuff",
      makeSlotEvent("spectralDelta", "tx:delta-fixed", "ended"),
      150,
    );
    expect(mgr.getSnapshot("f07-insuff")?.isInactive).toBe(true);
    expect(mgr.getSnapshot("f07-insuff")?.inactiveReason).toBe("ended");
    mgr.dispose();
  });
});
