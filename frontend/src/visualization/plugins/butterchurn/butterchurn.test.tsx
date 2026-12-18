// @vitest-environment jsdom
/**
 * Unit, Route A compliance, Condition C1/C2, and W08 UI tests for Butterchurn Plugin 02:
 * - Preserved ButterchurnWaveformAdapter packing unit tests (legacy coverage)
 * - Two isolated instances with independent audited presets & mapping switches
 * - Condition C2: 0 visualizer.render() inside ingest()/onConfigChange() & 0 on extra RAF ticks
 * - DOE-96 pause/stale/gap/reset freeze + webglcontextlost/restored recreation
 * - Truthful read-only SettingsDrawer disclosures, RED ⓘ caveats & W08 lineage trace details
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

function makeAuditedStubPresets(): Readonly<
  Record<string, Readonly<Record<string, unknown>>>
> {
  return {
    _Mig_085: {
      name: "_Mig_085",
      baseVals: { warp: 0, wave_a: 0 },
      warp: "",
      comp: "",
      waves: [{ baseVals: { enabled: 1 } }, { baseVals: { enabled: 1 } }],
    },
    "Zylot - Star Ornament": {
      name: "Zylot - Star Ornament",
      baseVals: { warp: 0, wave_a: 0 },
      warp: "",
      comp: "",
      shapes: [
        { baseVals: { enabled: 1 } },
        { baseVals: { enabled: 1 } },
        { baseVals: { enabled: 1 } },
        { baseVals: { enabled: 1 } },
      ],
    },
    "Excluded Noisy Preset": {
      name: "Excluded Noisy Preset",
      baseVals: { warp: 0, wave_a: 0 },
      warp: "shader_body { ret = tex2D(sampler_noise_lq, uv).xyz; }",
      comp: "",
    },
  };
}

function makeFakeEngineLoader() {
  const createdCanvases: HTMLCanvasElement[] = [];
  const createdVisualizers: ReturnType<typeof makeFakeVisualizer>[] = [];
  const presets = makeAuditedStubPresets();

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
  startSampleIndex = 0,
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
    sampleSequences: values.map((_, i) => startSampleIndex + i),
    sampleTimestampsUs: values.map((_, i) => (startSampleIndex + i) * 3906),
    elapsedSecs: values.map((_, i) => (startSampleIndex + i) / 256),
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

function makeSine64(amplitudeUv = 40, freqHz = 24, phaseSamples = 0): number[] {
  return Array.from(
    { length: 64 },
    (_, i) =>
      15 +
      amplitudeUv * Math.sin((2 * Math.PI * freqHz * (phaseSamples + i)) / 256),
  );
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

describe("ButterchurnWaveformAdapter — preserved legacy buffer packing tests", () => {
  it("pads unfilled leading bytes with 128 on init/reset and derives mono mix", () => {
    const adapter = new ButterchurnWaveformAdapter();
    const initial = adapter.packAudioLevels(100, true);
    expect(initial.timeByteArray).toHaveLength(BUTTERCHURN_BUFFER_LENGTH);
    expect(initial.timeByteArray.every((b) => b === 128)).toBe(true);
    adapter.ingestSlot("left", [100, -100, 200, 0]);
    adapter.ingestSlot("right", [0, 0, 0, 0]);
    const packed = adapter.packAudioLevels(100, false);
    expect(packed.clippedSamples).toBe(1);
    adapter.reset();
    expect(adapter.getIngestedSampleCount("left")).toBe(0);
  });
});

describe("ButterchurnPlugin (Route A) — audited presets, Condition C2 queuing & recovery", () => {
  it("exposes only audited compliant presets in HUD, switches mappings, and isolates sibling panes", async () => {
    const engine = makeFakeEngineLoader();
    const c1 = document.createElement("div");
    const c2 = document.createElement("div");
    const updates1: Record<string, unknown>[] = [];
    const r1 = createButterchurnRenderer(
      {
        paneId: "bc-1",
        initialConfig: butterchurnPlugin.defaultConfig(),
        onConfigUpdate: (patch) => updates1.push(patch),
      },
      engine.loader,
    );
    const r2 = createButterchurnRenderer(
      {
        paneId: "bc-2",
        initialConfig: {
          ...butterchurnPlugin.defaultConfig(),
          presetName: "Zylot - Star Ornament",
        },
      },
      engine.loader,
    );

    const ac = new AbortController();
    await r1.mount(c1, ac.signal);
    await r2.mount(c2, ac.signal);

    const presetOptions = [
      ...c1.querySelectorAll<HTMLOptionElement>(
        "[data-testid='butterchurn-preset-select'] option",
      ),
    ].map((o) => o.value);
    expect(presetOptions).toEqual(["_Mig_085", "Zylot - Star Ornament"]);
    expect(presetOptions).not.toContain("Excluded Noisy Preset");

    const mappingSel1 = c1.querySelector<HTMLSelectElement>(
      "[data-testid='butterchurn-mapping-select']",
    );
    expect(mappingSel1?.value).toBe("mig085_r02_rms_r01_mean_v1");
    if (mappingSel1) {
      mappingSel1.value = "mig085_r05_centroid_r03_band_v1";
      mappingSel1.dispatchEvent(new Event("change"));
    }
    expect(updates1).toContainEqual({
      mappingId: "mig085_r05_centroid_r03_band_v1",
      migratedFromPreset: undefined,
    });

    // Cycle r1 via HUD to Star Ornament; r2 stays untouched
    const nextBtn = c1.querySelector<HTMLButtonElement>(
      "[data-testid='butterchurn-preset-next']",
    );
    nextBtn?.click();
    expect(engine.createdVisualizers[0].loadedPresets).toHaveLength(2);
    expect(engine.createdVisualizers[1].loadedPresets).toHaveLength(1);
    expect(engine.createdVisualizers[0].loadedPresets[0].blend).toBe(0);

    r1.dispose();
    r2.dispose();
  });

  it("enforces Condition C2 (0 renders inside ingest/config, 0 renders on extra RAF ticks or pause/stale)", async () => {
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
      paneId: "bc-c2",
      descriptor,
      container,
      initialConfig: butterchurnPlugin.defaultConfig(),
      initialVisible: true,
    });
    const fakeViz = engine.createdVisualizers[0];

    // Before 64 samples complete: 0 renders
    im.ingest(
      "bc-c2",
      makeTsEvent("left", makeSine64().slice(0, 16), "AF7", 0),
    );
    expect(fakeViz.renderCalls).toHaveLength(0);
    im.stepFrame(100);
    expect(fakeViz.renderCalls).toHaveLength(0);

    // Complete 64-sample window: ingest() still calls visualizer.render() 0 times (Condition C2!)
    im.ingest("bc-c2", makeTsEvent("left", makeSine64().slice(16), "AF7", 16));
    expect(fakeViz.renderCalls).toHaveLength(0);

    // Pause BEFORE stepFrame -> queued step stays deferred cleanly (0 renders)
    im.setPaused("bc-c2", true);
    im.resize("bc-c2", 640, 480, 2);
    im.stepFrame(150);
    expect(fakeViz.renderCalls).toHaveLength(0);
    expect(fakeViz.resizeCalls).toHaveLength(1);

    // Unpause + active render tick -> drains exactly 1 render with neutral 128 audio buffers
    im.setPaused("bc-c2", false);
    expect(fakeViz.resizeCalls).toHaveLength(2);
    expect(fakeViz.resizeCalls[1]).toEqual([1280, 960]);
    im.stepFrame(200);
    expect(fakeViz.renderCalls).toHaveLength(1);
    expect(
      fakeViz.renderCalls[0].audioLevels.timeByteArray.every((b) => b === 128),
    ).toBe(true);
    expect(fakeViz.renderCalls[0].elapsedTime).toBeCloseTo(1 / 30, 6);

    // Extra RAF ticks without new EEG windows -> ZERO additional visualizer.render() calls
    im.stepFrame(216);
    im.stepFrame(232);
    im.stepFrame(248);
    expect(fakeViz.renderCalls).toHaveLength(1);

    im.dispose();
  });

  it("recreates fresh canvas on webglcontextrestored and resumes via render(tick)", async () => {
    const engine = makeFakeEngineLoader();
    const container = document.createElement("div");
    const renderer = createButterchurnRenderer(
      {
        paneId: "bc-ctx",
        initialConfig: {
          ...butterchurnPlugin.defaultConfig(),
          presetName: "Zylot - Star Ornament",
        },
      },
      engine.loader,
    );
    await renderer.mount(container, new AbortController().signal);
    renderer.ingest(makeTsEvent("left", makeSine64(), "AF7", 0));
    renderer.render(makeTick({ hostTimestampMs: 100 }));
    expect(engine.createdVisualizers[0].renderCalls).toHaveLength(1);

    const oldCanvas = engine.createdCanvases[0];
    oldCanvas.dispatchEvent(
      new Event("webglcontextlost", { cancelable: true }),
    );
    oldCanvas.dispatchEvent(new Event("webglcontextrestored"));
    expect(engine.createdVisualizers[1].renderCalls).toHaveLength(0);

    renderer.render(makeTick({ hostTimestampMs: 200 }));
    expect(engine.createdVisualizers[1].renderCalls).toHaveLength(1);
    renderer.dispose();
  });

  it("exposes truthful SettingsDrawer fields, ⓘ caveats, W08 trace details, and lineage export without raw EEG", async () => {
    expect(butterchurnPlugin.configSchemaVersion).toBe(2);
    expect(butterchurnPlugin.capabilities.supportsSeed).toBe(false);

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
    expect(drawer.textContent).toContain("Fixed Scale V_ref");
    expect(drawer.textContent).toContain("Deadband Threshold");
    expect(drawer.textContent).toContain("Phase Gain");
    expect(drawer.textContent).toContain("Palette Mode");
    unmount();

    const engine = makeFakeEngineLoader();
    const inst = createButterchurnRenderer(
      { paneId: "bc-map", initialConfig: butterchurnPlugin.defaultConfig() },
      engine.loader,
    );
    await inst.mount(
      document.createElement("div"),
      new AbortController().signal,
    );
    inst.ingest(makeTsEvent("left", makeSine64(), "AF7", 0));

    const entries = inst.describeMapping();
    expect(entries.length).toBeGreaterThanOrEqual(5);
    for (const entry of entries) {
      expect(entry.line).not.toContain("\n");
    }
    const caveats = entries.filter((e) => e.severity === "caveat");
    expect(caveats.some((c) => c.line.includes("AGC"))).toBe(true);
    expect(caveats.some((c) => c.line.includes("N14"))).toBe(true);

    const details = inst.describeTraceDetails?.() ?? [];
    expect(details).toHaveLength(3);
    expect(details[0].lines.join(" ")).toContain("mig085_r02_rms_r01_mean_v1");

    const snap = inst.exportLineageSnapshot?.() ?? {};
    expect(snap.presetName).toBe("_Mig_085");
    const boundaries = snap.boundaries as Record<string, unknown> | undefined;
    expect(boundaries?.rawEegSamplesIncluded).toBe(false);
    expect(boundaries?.pixelDataIncluded).toBe(false);
    expect(JSON.stringify(snap)).not.toContain('"samples"');

    inst.dispose();
  });
});

describe("ButterchurnPlugin (Route A) — stream signature and timestamp bridging", () => {
  it("clamps sub-half-sample 3906us quantization without gaps, and resets cleanly on backward jumps and streamEpoch changes", async () => {
    const engine = makeFakeEngineLoader();
    const renderer = createButterchurnRenderer(
      {
        paneId: "bc-stream-bridge",
        initialConfig: butterchurnPlugin.defaultConfig(),
      },
      engine.loader,
    );
    await renderer.mount(
      document.createElement("div"),
      new AbortController().signal,
    );

    const sine64 = makeSine64();
    // 1) Two 32-sample batches with integer 3906us timestamp quantization must accumulate cleanly
    // into 1 full 64-sample step with zero spurious gap events.
    renderer.ingest(makeTsEvent("left", sine64.slice(0, 32), "AF7", 0));
    renderer.ingest(makeTsEvent("left", sine64.slice(32, 64), "AF7", 32));
    renderer.render(makeTick({ hostTimestampMs: 100 }));
    expect(engine.createdVisualizers[0].renderCalls).toHaveLength(1);
    const snap1 = renderer.exportLineageSnapshot?.() as {
      readonly recentEvents?: readonly { readonly kind: string }[];
      readonly recentSteps?: readonly unknown[];
    };
    expect(snap1.recentSteps).toHaveLength(1);
    expect(
      snap1.recentEvents?.some((ev) => ev.kind === "gap_start") ?? false,
    ).toBe(false);

    // 2) Genuine backward timestamp jump (> half sample) on same stream signature resets cleanly
    renderer.ingest(makeTsEvent("left", sine64, "AF7", 0));
    renderer.render(makeTick({ hostTimestampMs: 200 }));
    expect(engine.createdVisualizers[0].renderCalls).toHaveLength(2);
    const snap2 = renderer.exportLineageSnapshot?.() as {
      readonly recentEvents?: readonly {
        readonly kind: string;
        readonly reason?: string;
      }[];
    };
    expect(
      snap2.recentEvents?.some(
        (ev) => ev.kind === "reset" && ev.reason === "source_discontinuity",
      ) ?? false,
    ).toBe(true);

    // 3) Stream epoch increment triggers clean source_switch reset and continues rendering
    const nextEpochBase = makeTsEvent("left", makeSine64(), "AF7", 0);
    const nextEpochEvent: DataIngestEvent = {
      ...nextEpochBase,
      streamEpoch: 2,
    };
    renderer.ingest(nextEpochEvent);
    renderer.render(makeTick({ hostTimestampMs: 300 }));
    expect(engine.createdVisualizers[0].renderCalls).toHaveLength(3);
    const snap3 = renderer.exportLineageSnapshot?.() as {
      readonly recentEvents?: readonly {
        readonly kind: string;
        readonly reason?: string;
      }[];
    };
    expect(
      snap3.recentEvents?.some(
        (ev) => ev.kind === "reset" && ev.reason === "source_switch",
      ) ?? false,
    ).toBe(true);
    renderer.dispose();
  });
});
