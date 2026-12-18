// @vitest-environment jsdom
/**
 * Synthetic regression suite for DOE-96:
 * - C1/C2: Pre-first-input unmistakable inactivity + zero autonomous Butterchurn motion
 * - C3: Synthetic changed-input contrast in ButterchurnWaveformAdapter
 * - C5/C6/C7a/C8: Per-slot freshness, source-switch freshness reset, PSD inline state, Dual Delta slot states
 * - C9: Continuing sibling slot cannot mask a stopped required slot
 */

import { describe, expect, it, vi } from "vitest";
import type {
  DataIngestEvent,
  PsdSpectrumFrame,
  TimeSeriesFrame,
  VisualizationRendererInstance,
} from "./contracts";
import { GpuContextLeasePool } from "./gpu-budget";
import { PaneInstanceManager, type HostScheduler } from "./instance-manager";
import { ButterchurnWaveformAdapter } from "./plugins/butterchurn/adapter";
import {
  butterchurnPlugin,
  createButterchurnRenderer,
} from "./plugins/butterchurn";
import { dualDeltaPlugin } from "./plugins/scientific/dual-delta";
import { psdBandsPlugin } from "./plugins/scientific/psd-bands";
import { spectrogramPlugin } from "./plugins/scientific/spectrogram";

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

function makeTsIngest(
  slotId: string,
  values: readonly number[],
  channelId = "AF7",
  streamKey = "replay:synth-a",
): DataIngestEvent {
  const frame: TimeSeriesFrame = {
    schemaVersion: 1,
    kind: "time_series",
    domain: "raw_signal",
    streamEpoch: 1,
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
  return {
    paneBindingRevision: 1,
    deliverySlotId: slotId,
    streamOutputKey: streamKey,
    streamEpoch: 1,
    slotState: "ready",
    frame,
    error: null,
    processorDropCount: 0,
    subscriberDropCount: 0,
  };
}

function makePsdIngest(
  slotState: DataIngestEvent["slotState"],
  frame: PsdSpectrumFrame | null,
): DataIngestEvent {
  return {
    paneBindingRevision: 1,
    deliverySlotId: "spectrum",
    streamOutputKey: "tx:synth:welch",
    streamEpoch: 1,
    slotState,
    frame,
    error: null,
    processorDropCount: 0,
    subscriberDropCount: 0,
  };
}

function makeValidPsdFrame(): PsdSpectrumFrame {
  const freqs = [1, 4, 10, 20, 40];
  const power = [2.0, 4.0, 12.0, 3.0, 1.0];
  return {
    schemaVersion: 1,
    kind: "psd_spectrum",
    inputDomain: "raw_signal",
    streamEpoch: 1,
    window: {
      startSequence: 0,
      endSequence: 255,
      startSampleTimestampUs: 0,
      endSampleTimestampUs: 996030,
      timestampSource: "sample-relative",
      centerElapsedSec: 0.5,
      elapsedOrigin: "capture_start",
      windowSampleCount: 256,
      replay: null,
    },
    provenance: {
      streamOutputKey: "tx:synth:welch",
      producerId: "welch_psd",
      producerVersion: "1.0.0",
      inputOutputKeys: ["replay:synth-a"],
      paramsHash: "synth-welch",
    },
    sampleRateHz: 256,
    windowSamples: 256,
    hopSamples: 32,
    windowFn: "hann_periodic",
    detrend: "constant",
    scaling: "density",
    units: "uV^2/Hz",
    frequenciesHz: freqs,
    channels: [
      {
        channelId: "AF7",
        aggregationKind: "single_channel",
        status: "valid",
        psdUv2PerHz: power,
        bandsUv2: { delta: 4, theta: 4, alpha: 12, beta: 3, gamma: 1 },
        bandsRelative: {
          delta: 0.17,
          theta: 0.17,
          alpha: 0.5,
          beta: 0.12,
          gamma: 0.04,
        },
        centroidHz: 11.2,
        spectralEntropy: 0.65,
        dominantHz: 10.0,
      },
    ],
  };
}

function makeDualDeltaStub(): VisualizationRendererInstance {
  return {
    mount: () => Promise.resolve(),
    resize: () => undefined,
    onVisibilityChange: () => undefined,
    onBindingsChange: () => undefined,
    onConfigChange: () => undefined,
    onMarkersChange: () => undefined,
    ingest: () => undefined,
    reset: () => undefined,
    render: () => undefined,
    onPauseStateChange: () => undefined,
    dispose: () => undefined,
    describeMapping: () => [],
  };
}

describe("DOE-96 synthetic regressions: per-slot freshness and EOF", () => {
  it("C1/C2: marks pane inactive before first EEG and Butterchurn performs 0 pre-EEG renders", async () => {
    const renderCalls: number[] = [];
    const loader = vi.fn(() =>
      Promise.resolve({
        createVisualizer: () => ({
          setRendererSize: vi.fn(),
          loadPreset: vi.fn(),
          render: vi.fn(() => {
            renderCalls.push(1);
          }),
        }),
        getPresets: () => ({
          _Mig_085: {
            name: "_Mig_085",
            baseVals: { warp: 0, wave_a: 0 },
            warp: "",
            comp: "",
            waves: [{}, {}],
          },
        }),
      }),
    );

    const { scheduler, nowMs } = createManualScheduler();
    const mgr = new PaneInstanceManager(new GpuContextLeasePool(4), scheduler);
    const descriptor = {
      ...butterchurnPlugin,
      createInstance: (
        init: Parameters<typeof butterchurnPlugin.createInstance>[0],
      ) => createButterchurnRenderer(init, loader),
    };
    const container = document.createElement("div");

    await mgr.mountPane({
      paneId: "bc-pre",
      descriptor,
      container,
      initialConfig: butterchurnPlugin.defaultConfig(),
      initialVisible: true,
    });

    const preSnap = mgr.getSnapshot("bc-pre");
    expect(preSnap?.hasReceivedAnyData).toBe(false);
    expect(preSnap?.isInactive).toBe(true);

    mgr.stepFrame(116);
    nowMs.value = 200;
    mgr.stepFrame(200);
    expect(renderCalls).toHaveLength(0);

    const sixtyFour = Array.from({ length: 64 }, (_, i) =>
      i % 2 === 0 ? 12 : -12,
    );
    mgr.ingest("bc-pre", makeTsIngest("left", sixtyFour), 200);
    mgr.stepFrame(250);
    expect(mgr.getSnapshot("bc-pre")?.hasReceivedAnyData).toBe(true);
    expect(mgr.getSnapshot("bc-pre")?.isInactive).toBe(false);
    expect(renderCalls.length).toBeGreaterThanOrEqual(1);

    mgr.ingest(
      "bc-pre",
      {
        paneBindingRevision: 1,
        deliverySlotId: "left",
        streamOutputKey: "replay:synth-a",
        streamEpoch: 1,
        slotState: "ended",
        frame: null,
        error: null,
        processorDropCount: 0,
        subscriberDropCount: 0,
      },
      250,
    );
    const callsAtEnd = renderCalls.length;
    nowMs.value = 300;
    mgr.stepFrame(300);
    expect(renderCalls).toHaveLength(callsAtEnd);
    expect(mgr.getSnapshot("bc-pre")?.isInactive).toBe(true);
    mgr.dispose();
  });

  it("C9/C8: tracks per-slot staleness independently and resets on setBindings", async () => {
    const { scheduler, nowMs } = createManualScheduler();
    const mgr = new PaneInstanceManager(new GpuContextLeasePool(4), scheduler);
    const container = document.createElement("div");
    const dummy = makeDualDeltaStub();
    const desc = { ...dualDeltaPlugin, createInstance: () => dummy };
    await mgr.mountPane({
      paneId: "dual-c9",
      descriptor: desc,
      container,
      initialConfig: dualDeltaPlugin.defaultConfig(),
    });
    mgr.setBindings(
      "dual-c9",
      {
        traceA: {
          deliverySlotId: "traceA",
          sourceLabel: "Replay A",
          streamOutputKey: "replay:a",
          outputId: "raw",
          streamEpoch: 1,
          projection: {
            channels: ["AF7"],
            aggregationKind: "single_channel",
          },
        },
        traceB: {
          deliverySlotId: "traceB",
          sourceLabel: "Replay B",
          streamOutputKey: "replay:b",
          outputId: "raw",
          streamEpoch: 1,
          projection: {
            channels: ["AF8"],
            aggregationKind: "single_channel",
          },
        },
      },
      1,
    );

    mgr.ingest(
      "dual-c9",
      makeTsIngest("traceA", [1, 2], "AF7", "replay:a"),
      100,
    );
    mgr.ingest(
      "dual-c9",
      makeTsIngest("traceB", [3, 4], "AF8", "replay:b"),
      100,
    );

    nowMs.value = 5600;
    mgr.ingest(
      "dual-c9",
      makeTsIngest("traceB", [5, 6], "AF8", "replay:b"),
      5600,
    );
    mgr.stepFrame(5600);

    const snap = mgr.getSnapshot("dual-c9");
    expect(snap?.isStaleInput).toBe(true);
    expect(snap?.staleSlots).toContain("traceA");
    expect(snap?.staleSlots).not.toContain("traceB");
    expect(snap?.isInactive).toBe(true);

    mgr.setBindings("dual-c9", { traceA: null, traceB: null }, 2);
    const afterSwitch = mgr.getSnapshot("dual-c9");
    expect(afterSwitch?.isStaleInput).toBe(false);
    expect(afterSwitch?.hasReceivedAnyData).toBe(false);
    expect(afterSwitch?.isInactive).toBe(true);
    mgr.dispose();
  });
});

describe("DOE-96 synthetic regressions: renderer inline states & contrast", () => {
  it("PsdBandsRenderer preserves inline State: ended even after lastPsd exists", async () => {
    const container = document.createElement("div");
    const renderer = psdBandsPlugin.createInstance({
      paneId: "psd-eof",
      initialConfig: psdBandsPlugin.defaultConfig(),
    });
    await renderer.mount(container, new AbortController().signal);
    renderer.ingest(makePsdIngest("ready", makeValidPsdFrame()));
    renderer.render({
      paneBindingRevision: 1,
      clockOwnerSlotId: "spectrum",
      hostTimestampMs: 100,
      hostDeltaSec: 0.016,
      recordingDeltaSinceLastRenderSec: 0.016,
      hasNewDataSinceLastRender: true,
      isStaleInput: false,
      staleDurationSec: 0,
      paused: false,
      slotEpochs: { spectrum: 1 },
    });

    renderer.ingest(makePsdIngest("ended", null));
    renderer.render({
      paneBindingRevision: 1,
      clockOwnerSlotId: "spectrum",
      hostTimestampMs: 200,
      hostDeltaSec: 0.016,
      recordingDeltaSinceLastRenderSec: 0,
      hasNewDataSinceLastRender: false,
      isStaleInput: false,
      staleDurationSec: 0,
      paused: false,
      slotEpochs: { spectrum: 1 },
    });

    expect(container.textContent).toContain("State: ended");
    renderer.dispose();
  });

  it("C3: ButterchurnWaveformAdapter output changes with differing EEG amplitudes", () => {
    const adapter = new ButterchurnWaveformAdapter();
    adapter.ingestSlot("left", [0, 0, 0, 0]);
    const lowBytes = new Uint8Array(
      adapter.packAudioLevels(100, false).timeByteArrayL,
    );
    adapter.ingestSlot("left", [100, -100, 90, -90]);
    const highBytes = new Uint8Array(
      adapter.packAudioLevels(100, false).timeByteArrayL,
    );
    expect(lowBytes).not.toEqual(highBytes);
  });

  it("DualDeltaRenderer surfaces inline per-slot status for traceA and traceB", async () => {
    const container = document.createElement("div");
    const renderer = dualDeltaPlugin.createInstance({
      paneId: "dd-inline",
      initialConfig: dualDeltaPlugin.defaultConfig(),
    });
    await renderer.mount(container, new AbortController().signal);
    renderer.ingest(makeTsIngest("traceA", [1, 2], "AF7", "replay:a"));
    renderer.ingest(makeTsIngest("traceB", [3, 4], "AF8", "replay:b"));
    renderer.ingest({
      paneBindingRevision: 1,
      deliverySlotId: "traceA",
      streamOutputKey: "replay:a",
      streamEpoch: 1,
      slotState: "ended",
      frame: null,
      error: null,
      processorDropCount: 0,
      subscriberDropCount: 0,
    });
    renderer.render({
      paneBindingRevision: 1,
      clockOwnerSlotId: "traceA",
      hostTimestampMs: 120,
      hostDeltaSec: 0.016,
      recordingDeltaSinceLastRenderSec: 0,
      hasNewDataSinceLastRender: false,
      isStaleInput: false,
      staleDurationSec: 0,
      paused: false,
      slotEpochs: { traceA: 1, traceB: 1 },
    });
    expect(container.textContent).toContain("A:ended");
    expect(container.textContent).toContain("B:ready");
    renderer.dispose();
  });

  it("preserves activity across loop_wrap and idempotent setBindings, and keeps Spectrogram Frames monotonic on loop_wrap", async () => {
    const { scheduler } = createManualScheduler();
    const mgr = new PaneInstanceManager(new GpuContextLeasePool(4), scheduler);
    const container = document.createElement("div");
    await mgr.mountPane({
      paneId: "spec-loop",
      descriptor: spectrogramPlugin,
      container,
      initialConfig: spectrogramPlugin.defaultConfig(),
      initialVisible: true,
    });
    const meta = {
      spectrum: {
        deliverySlotId: "spectrum",
        sourceLabel: "Replay Welch",
        streamOutputKey: "tx:synth:welch",
        outputId: "psd",
        streamEpoch: 1,
        projection: { channels: ["AF7"], aggregationKind: "single_channel" },
      },
    } as const;
    mgr.setBindings("spec-loop", meta, 1);
    mgr.ingest("spec-loop", makePsdIngest("ready", makeValidPsdFrame()), 150);
    mgr.stepFrame(180);
    expect(mgr.getSnapshot("spec-loop")?.isInactive).toBe(false);
    expect(container.textContent).toContain("Columns: 1 · Frames: 1");

    // Idempotent setBindings with unchanged revision and metadata must keep freshness active.
    mgr.setBindings("spec-loop", meta, 1);
    expect(mgr.getSnapshot("spec-loop")?.hasReceivedAnyData).toBe(true);
    expect(mgr.getSnapshot("spec-loop")?.isInactive).toBe(false);

    // Clear a transient terminal status + verify loop_wrap keeps activity and monotonic Frames.
    mgr.ingest("spec-loop", makePsdIngest("ended", null), 200);
    expect(mgr.getSnapshot("spec-loop")?.isInactive).toBe(true);
    mgr.reset("spec-loop", {
      scope: {
        kind: "stream",
        deliverySlotId: "spectrum",
        streamOutputKey: "tx:synth:welch",
        streamEpoch: 2,
      },
      reason: "loop_wrap",
      loopEpoch: 1,
      playbackPositionSec: 0,
    });
    expect(mgr.getSnapshot("spec-loop")?.isInactive).toBe(false);
    expect(mgr.getSnapshot("spec-loop")?.hasReceivedAnyData).toBe(true);
    expect(container.textContent).toContain("Columns: 0 · Frames: 1");

    // Explicit seek still resets Frames to 0 and clears freshness.
    mgr.reset("spec-loop", {
      scope: {
        kind: "stream",
        deliverySlotId: "spectrum",
        streamOutputKey: "tx:synth:welch",
        streamEpoch: 3,
      },
      reason: "seek",
      loopEpoch: null,
      playbackPositionSec: 0,
    });
    expect(mgr.getSnapshot("spec-loop")?.hasReceivedAnyData).toBe(false);
    expect(mgr.getSnapshot("spec-loop")?.isInactive).toBe(true);
    expect(container.textContent).toContain("Columns: 0 · Frames: 0");
    mgr.dispose();
  });
});
