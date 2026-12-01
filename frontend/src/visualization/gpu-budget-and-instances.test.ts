// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import type {
  DataIngestEvent,
  RenderTickState,
  ResetEvent,
  TimeSeriesFrame,
  VisualizationPluginDescriptor,
  VisualizationRendererInstance,
} from "./contracts";
import {
  DEFAULT_MAX_RESIDENT_WEBGL_CONTEXTS,
  GpuContextLeasePool,
} from "./gpu-budget";
import {
  PaneInstanceManager,
  type HostScheduler,
  type PaneStateSnapshot,
} from "./instance-manager";
import {
  clearPluginsForTest,
  getPlugin,
  hasPlugin,
  listPluginIds,
  registerPlugin,
  unregisterPlugin,
} from "./registry";

function createManualScheduler() {
  let nowMs = 0;
  let nextHandle = 1;
  const scheduler: HostScheduler = {
    requestFrame: () => {
      const h = nextHandle;
      nextHandle += 1;
      return h;
    },
    cancelFrame: () => undefined,
    now: () => nowMs,
  };
  return {
    scheduler,
    setNow: (ms: number) => {
      nowMs = ms;
    },
  };
}

interface SpyRenderer extends VisualizationRendererInstance {
  readonly ingestedSequences: number[];
  readonly renderTicks: RenderTickState[];
  readonly resets: ResetEvent[];
  readonly disposeCalls: { count: number };
  triggerContextLost: () => void;
  triggerContextRestored: () => void;
}

function makeTestPlugin(opts: {
  pluginId?: string;
  gpuContexts?: number;
  mountDelay?: Promise<void>;
  onMountStart?: () => void;
  failOnRender?: boolean;
}) {
  const instances: SpyRenderer[] = [];
  const descriptor: VisualizationPluginDescriptor = {
    pluginId: opts.pluginId ?? "test-webgl",
    pluginVersion: "1.0.0",
    contractVersion: 1,
    configSchemaVersion: 1,
    displayName: "Test WebGL Plugin",
    mode: "scientific",
    userInputSlots: [],
    deliverySlots: [
      { deliverySlotId: "primary", acceptedKinds: ["time_series"] },
    ],
    configFields: [],
    capabilities: {
      gpuContextKind: (opts.gpuContexts ?? 1) > 0 ? "webgl2" : "none",
      gpuContextsRequired: opts.gpuContexts ?? 1,
      supportsFixedScaling: true,
      supportsDetrend: true,
      supportsDynamicNormalizationToggle: false,
      supportsSmoothingToggle: false,
      supportsPresetCatalog: false,
      supportsSeed: false,
      engineInternalEffects: [],
    },
    defaultConfig: () => ({}),
    validateConfig: (raw) =>
      typeof raw === "object" && raw !== null
        ? { ...(raw as Record<string, unknown>) }
        : {},
    resolveSubscriptions: () => [],
    createInstance: (init) => {
      const ingestedSequences: number[] = [];
      const renderTicks: RenderTickState[] = [];
      const resets: ResetEvent[] = [];
      const disposeCalls = { count: 0 };
      const inst: SpyRenderer = {
        ingestedSequences,
        renderTicks,
        resets,
        disposeCalls,
        triggerContextLost: () => {
          init.onContextLost?.();
        },
        triggerContextRestored: () => {
          init.onContextRestored?.();
        },
        mount: async (_container, signal) => {
          opts.onMountStart?.();
          if (opts.mountDelay) await opts.mountDelay;
          if (signal.aborted) throw new Error("Mount aborted");
        },
        ingest: (event: DataIngestEvent) => {
          if (event.frame?.kind === "time_series") {
            ingestedSequences.push(...event.frame.sampleSequences);
          }
        },
        render: (tick: RenderTickState) => {
          if (opts.failOnRender) throw new Error("Simulated renderer crash");
          renderTicks.push(tick);
        },
        reset: (ev: ResetEvent) => {
          resets.push(ev);
        },
        onBindingsChange: vi.fn(),
        onConfigChange: vi.fn(),
        onMarkersChange: vi.fn(),
        onVisibilityChange: vi.fn(),
        resize: vi.fn(),
        describeMapping: () => [],
        dispose: () => {
          disposeCalls.count += 1;
        },
      };
      instances.push(inst);
      return inst;
    },
  };
  return { descriptor, instances };
}

function makeBatchEvent(
  startSeq: number,
  count: number,
  epoch = 0,
): DataIngestEvent {
  const frame: TimeSeriesFrame = {
    schemaVersion: 1,
    kind: "time_series",
    domain: "raw_signal",
    streamEpoch: epoch,
    provenance: {
      streamOutputKey: "live:run-1",
      producerId: "muse_live",
      producerVersion: "1.0.0",
      inputOutputKeys: [],
      paramsHash: "p",
    },
    sampleRateHz: 256,
    timestampSource: "sample-relative",
    elapsedOrigin: "live_session_start",
    replay: null,
    discontinuityBeforeFirstSample: "none",
    gapDurationBeforeFirstSampleSec: 0,
    vizTransportDropCountBeforeBatch: 0,
    channels: [
      {
        channelId: "AF7",
        label: "AF7",
        units: "uV",
        aggregationKind: "single_channel",
      },
    ],
    sampleSequences: Array.from({ length: count }, (_, i) => startSeq + i),
    sampleTimestampsUs: Array.from(
      { length: count },
      (_, i) => (startSeq + i) * 3906,
    ),
    elapsedSecs: Array.from({ length: count }, (_, i) => (startSeq + i) / 256),
    samples: Array.from({ length: count }, (_, i) => [startSeq + i]),
  };
  return {
    paneBindingRevision: 1,
    deliverySlotId: "primary",
    streamOutputKey: "live:run-1",
    streamEpoch: epoch,
    slotState: "ready",
    frame,
    error: null,
    processorDropCount: 0,
    subscriberDropCount: 0,
  };
}

describe("GpuContextLeasePool and PaneInstanceManager (C2-D, C2-E, C3-D)", () => {
  it("acquires GPU lease before mount(), enforces resident cap via LRU hidden eviction, and reactivates cleanly", async () => {
    expect(DEFAULT_MAX_RESIDENT_WEBGL_CONTEXTS).toBe(6);
    const pool = new GpuContextLeasePool(2);
    const { scheduler } = createManualScheduler();
    const mgr = new PaneInstanceManager(pool, scheduler);
    const container = document.createElement("div");

    let leaseHeldAtMountStart = false;
    const { descriptor, instances } = makeTestPlugin({
      gpuContexts: 1,
      onMountStart: () => {
        leaseHeldAtMountStart = pool.getResidentCount() >= 1;
      },
    });

    await mgr.mountPane({
      paneId: "p1",
      descriptor,
      container,
      initialConfig: {},
    });
    expect(leaseHeldAtMountStart).toBe(true);
    await mgr.mountPane({
      paneId: "p2",
      descriptor,
      container,
      initialConfig: {},
    });
    expect(pool.getResidentCount()).toBe(2);

    mgr.setVisibility("p1", false);
    expect(mgr.getSnapshot("p1")?.state).toBe("suspended_hidden");
    expect(pool.getResidentCount()).toBe(2);

    const snap3 = await mgr.mountPane({
      paneId: "p3",
      descriptor,
      container,
      initialConfig: {},
    });
    expect(snap3.state).toBe("active");
    expect(pool.getResidentCount()).toBe(2);
    expect(mgr.getSnapshot("p1")?.state).toBe("evicted_budget");
    expect(instances[0].disposeCalls.count).toBe(1);

    const snap4 = await mgr.mountPane({
      paneId: "p4",
      descriptor,
      container,
      initialConfig: {},
    });
    expect(snap4.state).toBe("evicted_budget");
    expect(pool.getResidentCount()).toBe(2);

    mgr.setVisibility("p2", false);
    const reactivated = await mgr.reactivateEvictedPane("p1");
    expect(reactivated?.state).toBe("active");
    expect(mgr.getSnapshot("p2")?.state).toBe("evicted_budget");
    expect(pool.getResidentCount()).toBe(2);

    mgr.dispose();
    expect(pool.getResidentCount()).toBe(0);
  });

  it("handles AbortSignal during mount, context lost/restored, scoped reset, idempotent dispose, and error isolation", async () => {
    const pool = new GpuContextLeasePool(4);
    const { scheduler } = createManualScheduler();
    const mgr = new PaneInstanceManager(pool, scheduler);
    const container = document.createElement("div");

    let finishMount: () => void = () => undefined;
    const mountDelay = new Promise<void>((res) => {
      finishMount = res;
    });
    const slow = makeTestPlugin({ mountDelay });
    const mountPromise = mgr.mountPane({
      paneId: "abort-me",
      descriptor: slow.descriptor,
      container,
      initialConfig: {},
    });
    mgr.disposePane("abort-me");
    finishMount();
    const abortedSnap = await mountPromise;
    expect(abortedSnap.state).toBe("disposed");
    expect(pool.getResidentCount()).toBe(0);

    const states: PaneStateSnapshot["state"][] = [];
    const normal = makeTestPlugin({});
    await mgr.mountPane({
      paneId: "ctx-pane",
      descriptor: normal.descriptor,
      container,
      initialConfig: {},
      onStateChange: (s) => states.push(s.state),
    });
    const inst = normal.instances[0];
    inst.triggerContextLost();
    expect(mgr.getSnapshot("ctx-pane")?.state).toBe("context_lost");
    mgr.stepFrame(100);
    expect(inst.renderTicks).toHaveLength(0);

    inst.triggerContextRestored();
    expect(mgr.getSnapshot("ctx-pane")?.state).toBe("active");
    mgr.reset("ctx-pane", {
      scope: {
        kind: "stream",
        deliverySlotId: "primary",
        streamOutputKey: "replay:1",
        streamEpoch: 2,
      },
      reason: "seek",
      loopEpoch: 0,
      playbackPositionSec: 3.0,
    });
    expect(inst.resets).toHaveLength(1);
    expect(states).toContain("context_lost");

    mgr.disposePane("ctx-pane");
    mgr.disposePane("ctx-pane");
    expect(inst.disposeCalls.count).toBe(1);

    const crasher = makeTestPlugin({ failOnRender: true });
    await mgr.mountPane({
      paneId: "crash-pane",
      descriptor: crasher.descriptor,
      container,
      initialConfig: {},
    });
    mgr.stepFrame(200);
    expect(mgr.getSnapshot("crash-pane")?.state).toBe("error_isolated");
    expect(pool.getResidentCount()).toBe(0);

    mgr.dispose();
  });
});

describe("PaneInstanceManager C3-D cadence and plugin registry", () => {
  it("delivers 256 unique samples across 60 RAF ticks with zero duplication, pause gating, stale halt, and hide/show continuity (C3-D)", async () => {
    const pool = new GpuContextLeasePool(6);
    const { scheduler, setNow } = createManualScheduler();
    const mgr = new PaneInstanceManager(pool, scheduler);
    const container = document.createElement("div");
    const { descriptor, instances } = makeTestPlugin({ gpuContexts: 1 });

    await mgr.mountPane({
      paneId: "stream-pane",
      descriptor,
      container,
      initialConfig: {},
      maxFps: 60,
    });
    const inst = instances[0];

    const batchTicks = new Map<number, number>([
      [0, 0],
      [15, 64],
      [30, 128],
      [45, 192],
    ]);
    for (let tick = 0; tick < 60; tick += 1) {
      const nowMs = tick * (1000 / 60);
      setNow(nowMs);
      const startSeq = batchTicks.get(tick);
      if (startSeq !== undefined) {
        mgr.ingest("stream-pane", makeBatchEvent(startSeq, 64), nowMs);
      }
      mgr.stepFrame(nowMs);
    }

    expect(inst.ingestedSequences).toHaveLength(256);
    expect(new Set(inst.ingestedSequences).size).toBe(256);
    expect(inst.renderTicks.length).toBeGreaterThanOrEqual(55);

    const rendersBeforePause = inst.renderTicks.length;
    mgr.setPaused("stream-pane", true);
    setNow(1100);
    mgr.ingest("stream-pane", makeBatchEvent(256, 64), 1100);
    mgr.stepFrame(1100);
    expect(inst.ingestedSequences).toHaveLength(256);
    expect(inst.renderTicks).toHaveLength(rendersBeforePause);

    mgr.setPaused("stream-pane", false);
    mgr.setVisibility("stream-pane", false);
    setNow(1200);
    mgr.ingest("stream-pane", makeBatchEvent(256, 64), 1200);
    mgr.stepFrame(1200);
    expect(inst.ingestedSequences).toHaveLength(320);
    expect(new Set(inst.ingestedSequences).size).toBe(320);
    expect(inst.renderTicks).toHaveLength(rendersBeforePause);

    mgr.setVisibility("stream-pane", true);
    setNow(1250);
    mgr.stepFrame(1250);
    expect(inst.ingestedSequences).toHaveLength(320);
    expect(inst.renderTicks).toHaveLength(rendersBeforePause + 1);

    const rendersBeforeStale = inst.renderTicks.length;
    setNow(6500);
    mgr.stepFrame(6500);
    expect(mgr.getSnapshot("stream-pane")?.isStaleInput).toBe(true);
    expect(inst.renderTicks).toHaveLength(rendersBeforeStale);

    setNow(6600);
    mgr.ingest("stream-pane", makeBatchEvent(320, 64), 6600);
    mgr.stepFrame(6600);
    expect(mgr.getSnapshot("stream-pane")?.isStaleInput).toBe(false);
    expect(inst.renderTicks).toHaveLength(rendersBeforeStale + 1);

    mgr.dispose();
  });

  it("lazy-loads, caches, lists, and unregisters plugins in registry.ts", async () => {
    clearPluginsForTest();
    const { descriptor } = makeTestPlugin({ pluginId: "lazy-1" });
    const loader = vi.fn(() => Promise.resolve(descriptor));
    registerPlugin("lazy-1", loader);
    expect(hasPlugin("lazy-1")).toBe(true);
    expect(listPluginIds()).toEqual(["lazy-1"]);

    const first = await getPlugin("lazy-1");
    const second = await getPlugin("lazy-1");
    expect(first?.pluginId).toBe("lazy-1");
    expect(second).toBe(first);
    expect(loader).toHaveBeenCalledTimes(1);

    unregisterPlugin("lazy-1");
    expect(await getPlugin("lazy-1")).toBeNull();
  });
});
