// @vitest-environment jsdom
/**
 * Phase 4 unit tests for Butterchurn Plugin 02:
 * - 1,024-byte adapter packing, 128 warmup/reset padding, clip counting, zero duplication
 * - Two isolated instances with independent presets/configs & SettingsDrawer edit preservation
 * - Pause/stale & pause-resize frozen-snapshot policy (0 visualizer.render() calls while paused/stale),
 *   including through PaneInstanceManager.setPaused() + resize() and 15 FPS elapsedTime accuracy
 * - AbortSignal mount cancel, idempotent dispose/eviction + remount, webglcontextlost/restored
 *   fresh-canvas recreation
 * - Truthful read-only SettingsDrawer disclosures (zero fake AGC/seed toggles) & RED ⓘ caveats
 */

import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SettingsDrawer } from "../../components/SettingsDrawer";
import type {
  DataIngestEvent,
  RenderTickState,
  TimeSeriesFrame,
} from "../../contracts";
import { GpuContextLeasePool } from "../../gpu-budget";
import { PaneInstanceManager } from "../../instance-manager";
import {
  BUTTERCHURN_BUFFER_LENGTH,
  ButterchurnWaveformAdapter,
} from "./adapter";
import { butterchurnPlugin, createButterchurnRenderer } from "./index";
import type {
  ButterchurnAudioLevels,
  ButterchurnEngineModule,
  ButterchurnVisualizer,
} from "./runtime";

function makeFakeVisualizer() {
  const renderCalls: {
    readonly audioLevels: ButterchurnAudioLevels;
    readonly elapsedTime: number;
  }[] = [];
  const resizeCalls: [number, number][] = [];
  const loadedPresets: { readonly preset: unknown; readonly blend: number }[] =
    [];

  const visualizer: ButterchurnVisualizer = {
    setRendererSize: vi.fn((w: number, h: number) => {
      resizeCalls.push([w, h]);
    }),
    loadPreset: vi.fn(
      (preset: Readonly<Record<string, unknown>>, blend?: number) => {
        loadedPresets.push({ preset, blend: blend ?? 0 });
      },
    ),
    render: vi.fn(
      (opts: {
        readonly audioLevels: ButterchurnAudioLevels;
        readonly elapsedTime: number;
      }) => {
        renderCalls.push({
          audioLevels: {
            timeByteArray: new Uint8Array(opts.audioLevels.timeByteArray),
            timeByteArrayL: new Uint8Array(opts.audioLevels.timeByteArrayL),
            timeByteArrayR: new Uint8Array(opts.audioLevels.timeByteArrayR),
          },
          elapsedTime: opts.elapsedTime,
        });
      },
    ),
  };

  return { visualizer, renderCalls, resizeCalls, loadedPresets };
}

function makeFakeEngineLoader() {
  const createdCanvases: HTMLCanvasElement[] = [];
  const createdVisualizers: ReturnType<typeof makeFakeVisualizer>[] = [];
  const presets: Readonly<Record<string, Readonly<Record<string, unknown>>>> = {
    "Preset Alpha": { name: "Preset Alpha" },
    "Preset Beta": { name: "Preset Beta" },
  };

  const loader = vi.fn((): Promise<ButterchurnEngineModule> => {
    return Promise.resolve({
      createVisualizer: (_ctx, canvas) => {
        createdCanvases.push(canvas);
        const fake = makeFakeVisualizer();
        createdVisualizers.push(fake);
        return fake.visualizer;
      },
      getPresets: () => presets,
    });
  });

  return { loader, createdCanvases, createdVisualizers };
}

function makeTsEvent(
  slotId: "left" | "right",
  values: readonly number[],
  channelId = slotId === "left" ? "AF7" : "AF8",
): DataIngestEvent {
  const frame: TimeSeriesFrame = {
    schemaVersion: 1,
    kind: "time_series",
    domain: "raw_signal",
    streamEpoch: 1,
    provenance: {
      streamOutputKey: "live:run-1",
      producerId: "live_eeg",
      producerVersion: "1.0.0",
      inputOutputKeys: [],
      paramsHash: "test",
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
    streamOutputKey: "live:run-1",
    streamEpoch: 1,
    slotState: "ready",
    frame,
    error: null,
    processorDropCount: 0,
    subscriberDropCount: 0,
  };
}

function makeTick(overrides: Partial<RenderTickState> = {}): RenderTickState {
  return {
    paneBindingRevision: 1,
    clockOwnerSlotId: "left",
    hostTimestampMs: 100,
    hostDeltaSec: 0.016,
    recordingDeltaSinceLastRenderSec: 0.016,
    hasNewDataSinceLastRender: true,
    isStaleInput: false,
    staleDurationSec: 0,
    paused: false,
    slotEpochs: { left: 1, right: 1 },
    ...overrides,
  };
}

describe("ButterchurnWaveformAdapter — 1,024-byte packing & warmup padding", () => {
  it("pads unfilled leading bytes with 128 on init/reset, scales linearly with clip counting, and derives mono mix", () => {
    const adapter = new ButterchurnWaveformAdapter();
    const initial = adapter.packAudioLevels(100, true);
    expect(initial.timeByteArray).toHaveLength(BUTTERCHURN_BUFFER_LENGTH);
    expect(initial.timeByteArrayL).toHaveLength(BUTTERCHURN_BUFFER_LENGTH);
    expect(initial.timeByteArrayR).toHaveLength(BUTTERCHURN_BUFFER_LENGTH);
    expect(initial.timeByteArray.every((b) => b === 128)).toBe(true);
    expect(initial.clippedSamples).toBe(0);

    adapter.ingestSlot("left", [100, -100, 200, 0]);
    adapter.ingestSlot("right", [0, 0, 0, 0]);
    const packed = adapter.packAudioLevels(100, false);
    expect(packed.timeByteArrayL[0]).toBe(128);
    expect(packed.timeByteArrayL[1019]).toBe(128);
    expect(packed.timeByteArrayL[1020]).toBe(255);
    expect(packed.timeByteArrayL[1021]).toBe(1);
    expect(packed.timeByteArrayL[1022]).toBe(255);
    expect(packed.timeByteArrayL[1023]).toBe(128);
    expect(packed.clippedSamples).toBe(1);
    expect(packed.timeByteArray[1020]).toBe(Math.round((255 + 128) / 2));

    adapter.reset();
    const afterReset = adapter.packAudioLevels(100, true);
    expect(afterReset.timeByteArrayL.every((b) => b === 128)).toBe(true);
    expect(adapter.getIngestedSampleCount("left")).toBe(0);
  });

  it("ingests 4x64 batches as exactly 256 unique samples with zero duplication", () => {
    const adapter = new ButterchurnWaveformAdapter();
    const batch = Array.from({ length: 64 }, (_, i) => i - 32);
    for (let b = 0; b < 4; b += 1) {
      adapter.ingestSlot("left", batch);
    }
    expect(adapter.getIngestedSampleCount("left")).toBe(256);
    for (let f = 0; f < 60; f += 1) {
      adapter.packAudioLevels(100, true);
    }
    expect(adapter.getIngestedSampleCount("left")).toBe(256);
  });
});

describe("ButterchurnPlugin — isolation, pause/resize & context recovery", () => {
  it("runs two isolated instances with independent presets and preserves HUD preset across SettingsDrawer edits", async () => {
    const engine = makeFakeEngineLoader();
    const c1 = document.createElement("div");
    const c2 = document.createElement("div");
    const r1 = createButterchurnRenderer(
      {
        paneId: "bc-1",
        initialConfig: {
          ...butterchurnPlugin.defaultConfig(),
          presetName: "Preset Alpha",
        },
      },
      engine.loader,
    );
    const r2 = createButterchurnRenderer(
      {
        paneId: "bc-2",
        initialConfig: {
          ...butterchurnPlugin.defaultConfig(),
          presetName: "Preset Beta",
        },
      },
      engine.loader,
    );

    const ac = new AbortController();
    await r1.mount(c1, ac.signal);
    await r2.mount(c2, ac.signal);
    expect(engine.createdVisualizers).toHaveLength(2);
    expect(engine.createdVisualizers[0].loadedPresets[0].preset).toEqual({
      name: "Preset Alpha",
    });
    expect(engine.createdVisualizers[1].loadedPresets[0].preset).toEqual({
      name: "Preset Beta",
    });

    // Cycle r1 via HUD to Preset Beta, then edit vRefUv in SettingsDrawer (presetName: "")
    const nextBtn = c1.querySelector<HTMLButtonElement>(
      "[data-testid='butterchurn-preset-next']",
    );
    nextBtn?.click();
    expect(engine.createdVisualizers[0].loadedPresets).toHaveLength(2);
    r1.onConfigChange({
      ...butterchurnPlugin.defaultConfig(),
      vRefUv: 250,
      presetName: "",
    });
    // Must NOT revert preset back to Preset Alpha
    expect(engine.createdVisualizers[0].loadedPresets).toHaveLength(2);
    expect(engine.createdVisualizers[1].loadedPresets).toHaveLength(1);

    r1.dispose();
    r2.dispose();
  });

  it("defers pause-resize under PaneInstanceManager, stops render() on pause/stale, and preserves 15 FPS elapsedTime", async () => {
    const engine = makeFakeEngineLoader();
    const im = new PaneInstanceManager(new GpuContextLeasePool());
    const descriptor = {
      ...butterchurnPlugin,
      createInstance: (
        init: Parameters<typeof butterchurnPlugin.createInstance>[0],
      ) => createButterchurnRenderer(init, engine.loader),
    };
    const container = document.createElement("div");
    await im.mountPane({
      paneId: "bc-pm",
      descriptor,
      container,
      initialConfig: { ...butterchurnPlugin.defaultConfig(), maxFps: "15" },
      initialVisible: true,
    });
    const fakeViz = engine.createdVisualizers[0];

    im.ingest("bc-pm", makeTsEvent("left", [25, -25, 50, -50]));
    im.stepFrame(100);
    im.stepFrame(116); // throttled by 15 fps (66.7 ms)
    im.stepFrame(170); // 70 ms since last render -> elapsedTime === 0.07 s!
    expect(fakeViz.renderCalls).toHaveLength(2);
    expect(fakeViz.renderCalls[1].elapsedTime).toBeCloseTo(0.07, 4);

    // Pause via PaneInstanceManager -> resize -> verify 0 extra render() and deferred setRendererSize
    im.setPaused("bc-pm", true);
    im.resize("bc-pm", 640, 480, 2);
    im.stepFrame(250);
    expect(fakeViz.renderCalls).toHaveLength(2);
    expect(fakeViz.resizeCalls).toHaveLength(1);

    // Resume via PaneInstanceManager -> applies deferred setRendererSize(1280, 960)
    im.setPaused("bc-pm", false);
    expect(fakeViz.resizeCalls).toHaveLength(2);
    expect(fakeViz.resizeCalls[1]).toEqual([1280, 960]);
    im.stepFrame(320);
    expect(fakeViz.renderCalls).toHaveLength(3);
    im.dispose();
  });

  it("honors AbortSignal mount cancellation and recreates a fresh canvas on webglcontextrestored", async () => {
    const engine = makeFakeEngineLoader();
    const aborted = new AbortController();
    aborted.abort();
    const cancelled = createButterchurnRenderer(
      { paneId: "bc-abort", initialConfig: butterchurnPlugin.defaultConfig() },
      engine.loader,
    );
    await cancelled.mount(document.createElement("div"), aborted.signal);
    expect(engine.createdVisualizers).toHaveLength(0);

    const onContextLost = vi.fn();
    const onContextRestored = vi.fn();
    const container = document.createElement("div");
    const renderer = createButterchurnRenderer(
      {
        paneId: "bc-ctx",
        initialConfig: {
          ...butterchurnPlugin.defaultConfig(),
          presetName: "Preset Beta",
        },
        onContextLost,
        onContextRestored,
      },
      engine.loader,
    );
    await renderer.mount(container, new AbortController().signal);
    const oldCanvas = engine.createdCanvases[0];
    const oldViz = engine.createdVisualizers[0];

    const lostEv = new Event("webglcontextlost", { cancelable: true });
    oldCanvas.dispatchEvent(lostEv);
    expect(lostEv.defaultPrevented).toBe(true);
    expect(onContextLost).toHaveBeenCalledTimes(1);

    renderer.render(makeTick({ hostTimestampMs: 120 }));
    expect(oldViz.renderCalls).toHaveLength(0);

    oldCanvas.dispatchEvent(new Event("webglcontextrestored"));
    expect(onContextRestored).toHaveBeenCalledTimes(1);
    expect(engine.createdCanvases).toHaveLength(2);
    expect(engine.createdCanvases[1]).not.toBe(oldCanvas);
    expect(engine.createdVisualizers[1].loadedPresets[0].preset).toEqual({
      name: "Preset Beta",
    });

    renderer.render(makeTick({ hostTimestampMs: 200 }));
    expect(oldViz.renderCalls).toHaveLength(0);
    expect(engine.createdVisualizers[1].renderCalls).toHaveLength(1);
    renderer.dispose();
  });
});

describe("ButterchurnPlugin — disclosures, stereo subscriptions & slot reset", () => {
  it("exposes truthful read-only disclosures in SettingsDrawer and single-line RED ⓘ caveats (UD-01a)", () => {
    expect(butterchurnPlugin.capabilities.supportsSeed).toBe(false);
    expect(
      butterchurnPlugin.capabilities.supportsDynamicNormalizationToggle,
    ).toBe(false);
    expect(butterchurnPlugin.capabilities.supportsSmoothingToggle).toBe(false);
    expect(butterchurnPlugin.capabilities.gpuContextsRequired).toBe(1);

    const { unmount } = render(
      <SettingsDrawer
        paneId="bc-ui"
        configFields={butterchurnPlugin.configFields}
        config={butterchurnPlugin.defaultConfig()}
        capabilities={butterchurnPlugin.capabilities}
        onChange={vi.fn()}
      />,
    );
    const drawer = screen.getByTestId("settings-drawer-bc-ui");
    expect(drawer.textContent).toContain(
      "Engine-internal behavior (read-only)",
    );
    expect(drawer.textContent).toContain("AGC");
    expect(drawer.textContent).toContain("Math.random()");
    const labels = [...drawer.querySelectorAll("label")].map(
      (el) => el.textContent,
    );
    expect(labels.join(" ").toLowerCase()).not.toContain("dynamic");
    expect(labels.join(" ").toLowerCase()).not.toContain("seed");
    unmount();

    const inst = butterchurnPlugin.createInstance({
      paneId: "bc-map",
      initialConfig: butterchurnPlugin.defaultConfig(),
    });
    const entries = inst.describeMapping();
    expect(entries.length).toBeGreaterThanOrEqual(6);
    for (const entry of entries) {
      expect(entry.line).not.toContain("\n");
    }
    const caveats = entries.filter((e) => e.severity === "caveat");
    expect(caveats.length).toBeGreaterThanOrEqual(4);
    expect(caveats.some((c) => c.line.includes("AGC"))).toBe(true);
    expect(caveats.some((c) => c.line.includes("Math.random()"))).toBe(true);
    expect(caveats.some((c) => c.line.includes("N14"))).toBe(true);
    inst.dispose();
  });

  it("resolves stereo left/right subscriptions, supports slot-scoped reset, and eviction remount", async () => {
    const reqs = butterchurnPlugin.resolveSubscriptions(
      {
        left: {
          slotId: "left",
          streamOutputKey: "live:run-1",
          outputId: "raw",
          payloadKind: "time_series",
          units: "uV",
          projection: {
            channels: "ALL",
            aggregationKind: "multi_channel_independent",
          },
        },
      },
      butterchurnPlugin.defaultConfig(),
    );
    expect(reqs).toHaveLength(2);
    expect(reqs[0]).toMatchObject({
      mode: "direct",
      deliverySlotId: "left",
      projection: { channels: ["AF7"], aggregationKind: "single_channel" },
    });
    expect(reqs[1]).toMatchObject({
      mode: "direct",
      deliverySlotId: "right",
      projection: { channels: ["AF8"], aggregationKind: "single_channel" },
    });

    const engine = makeFakeEngineLoader();
    const container = document.createElement("div");
    const r = createButterchurnRenderer(
      { paneId: "bc-reset", initialConfig: butterchurnPlugin.defaultConfig() },
      engine.loader,
    );
    await r.mount(container, new AbortController().signal);
    r.ingest(makeTsEvent("left", [-50, 50]));
    r.ingest(makeTsEvent("right", [-50, 50]));
    r.reset({
      scope: {
        kind: "pane_binding",
        paneBindingRevision: 2,
        deliverySlotId: "left",
      },
      reason: "config_change",
      loopEpoch: null,
      playbackPositionSec: null,
    });
    r.render(makeTick({ hostTimestampMs: 400 }));
    const lastCall = engine.createdVisualizers[0].renderCalls[0];
    expect(lastCall.audioLevels.timeByteArrayL[1023]).toBe(128);
    expect(lastCall.audioLevels.timeByteArrayR[1023]).not.toBe(128);

    r.dispose();
    const remounted = createButterchurnRenderer(
      {
        paneId: "bc-reset",
        initialConfig: {
          ...butterchurnPlugin.defaultConfig(),
          presetName: "Preset Beta",
        },
      },
      engine.loader,
    );
    await remounted.mount(container, new AbortController().signal);
    expect(engine.createdVisualizers).toHaveLength(2);
    expect(engine.createdVisualizers[1].loadedPresets[0].preset).toEqual({
      name: "Preset Beta",
    });
    remounted.dispose();
  });
});
