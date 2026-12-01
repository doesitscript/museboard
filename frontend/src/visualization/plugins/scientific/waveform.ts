/**
 * Plugin 03: Calibrated Multichannel Waveform — webgl-plot@1.1.2 (H2, M3, L5).
 *
 * Breaks trace lines at hardware discontinuities and viz transport drops (never
 * bridging straight lines across gaps or drawing unpopulated leading baselines)
 * in both WebGL2 (multi-segment WebglLinePlot) and Canvas2D fallback.
 */

import { WebglPlot, type WebglLinePlot } from "webgl-plot";
import type {
  DataIngestEvent,
  DriverMappingEntry,
  MarkerOverlayItem,
  ResolvedSlotMeta,
  StreamSubscriptionRequest,
  TimeSeriesFrame,
  UserSlotBinding,
  VisualizationPluginDescriptor,
  VisualizationRendererInstance,
} from "../../contracts";
import { scaleLinearUv } from "../../math/scaling";
import {
  computeSegments,
  computeTimeXNormalized,
  DEFAULT_WAVEFORM_CONFIG,
  renderMarkerOverlayNodes,
  TRACE_COLORS,
  TRACE_HEX,
  trimWaveformHistory,
  validateWaveformConfig,
  WAVEFORM_CONFIG_FIELDS,
  type ContiguousSegment,
  type WaveformConfig,
} from "./waveform-helpers";

export type { WaveformConfig } from "./waveform-helpers";

class WaveformRenderer implements VisualizationRendererInstance<WaveformConfig> {
  private config: WaveformConfig;
  private readonly onContextLost?: () => void;
  private readonly onContextRestored?: () => void;

  private container: HTMLElement | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private hudEl: HTMLDivElement | null = null;
  private markerOverlayEl: HTMLDivElement | null = null;
  private gl: WebGL2RenderingContext | null = null;
  private wglp: WebglPlot | null = null;
  private linePlotter: WebglLinePlot | null = null;

  private sampleRateHz = 256;
  private channelNames: string[] = [];
  private buffers: number[][] = [];
  private elapsedSecs: number[] = [];
  private gapIndices = new Set<number>();
  private clippedCount = 0;
  private gapCount = 0;
  private slotState = "unbound";
  private bindings: Readonly<Record<string, ResolvedSlotMeta | null>> = {};
  private markers: readonly MarkerOverlayItem[] = [];
  private dirty = true;
  private lostHandler: ((ev: Event) => void) | null = null;
  private restoredHandler: (() => void) | null = null;

  constructor(
    initialConfig: WaveformConfig,
    onContextLost?: () => void,
    onContextRestored?: () => void,
  ) {
    this.config = initialConfig;
    this.onContextLost = onContextLost;
    this.onContextRestored = onContextRestored;
  }

  mount(container: HTMLElement): Promise<void> {
    this.container = container;
    const wrapper = document.createElement("div");
    wrapper.className = "viz-canvas-wrap";
    wrapper.dataset.testid = "plugin-scientific-waveform";

    const hud = document.createElement("div");
    hud.className = "viz-canvas-hud";
    const stage = document.createElement("div");
    stage.className = "viz-canvas-stage";
    const canvas = document.createElement("canvas");
    canvas.className = "viz-canvas";
    canvas.width = Math.max(320, container.clientWidth || 480);
    canvas.height = Math.max(180, container.clientHeight || 240);
    const markerOverlay = document.createElement("div");
    markerOverlay.className = "viz-waveform-markers";
    markerOverlay.dataset.testid = "waveform-marker-overlay";

    stage.append(canvas, markerOverlay);
    wrapper.append(hud, stage);
    container.replaceChildren(wrapper);
    this.hudEl = hud;
    this.canvas = canvas;
    this.markerOverlayEl = markerOverlay;

    this.lostHandler = (ev: Event) => {
      ev.preventDefault();
      this.onContextLost?.();
    };
    this.restoredHandler = () => {
      this.initWebglPlot();
      this.dirty = true;
      this.drawFrame();
      this.onContextRestored?.();
    };
    canvas.addEventListener("webglcontextlost", this.lostHandler);
    canvas.addEventListener("webglcontextrestored", this.restoredHandler);

    this.initWebglPlot();
    this.dirty = true;
    this.updateHud();
    return Promise.resolve();
  }

  ingest(event: DataIngestEvent): void {
    this.slotState = event.slotState;
    if (event.frame?.kind === "time_series") {
      this.appendFrame(event.frame);
    }
    this.dirty = true;
  }

  render(): void {
    if (!this.dirty) return;
    this.dirty = false;
    this.drawFrame();
    this.updateHud();
  }

  reset(): void {
    this.buffers = this.channelNames.map(() => []);
    this.elapsedSecs = [];
    this.gapIndices.clear();
    this.clippedCount = 0;
    this.gapCount = 0;
    this.clearCanvas();
    this.markerOverlayEl?.replaceChildren();
    this.dirty = true;
    this.updateHud();
  }

  onBindingsChange(
    meta: Readonly<Record<string, ResolvedSlotMeta | null>>,
  ): void {
    this.bindings = meta;
    this.dirty = true;
    this.updateHud();
  }

  onConfigChange(nextConfig: WaveformConfig): void {
    this.config = nextConfig;
    this.trimBuffers();
    this.dirty = true;
    this.drawFrame();
    this.updateHud();
  }

  onMarkersChange(markers: readonly MarkerOverlayItem[]): void {
    this.markers = markers;
    this.dirty = true;
    this.updateHud();
  }

  onVisibilityChange(): void {
    // Rendering halts via PaneInstanceManager while suspended_hidden.
  }

  resize(width: number, height: number, dpr: number): void {
    if (!this.canvas || width <= 0 || height <= 0) return;
    const scale = Math.max(1, dpr);
    this.canvas.width = Math.round(width * scale);
    this.canvas.height = Math.round(height * scale);
    this.dirty = true;
    this.drawFrame();
  }

  describeMapping(): readonly DriverMappingEntry[] {
    const primary = this.bindings.primary ?? null;
    const agg =
      primary?.projection.aggregationKind ?? "multi_channel_independent";
    const entries: DriverMappingEntry[] = [
      {
        id: "wf-linear-scale",
        line: `Fixed linear amplitude scale: ±${String(this.config.scaleUv)} µV across ${this.config.windowSeconds} s window (zero AGC).`,
        severity: "normal",
        compatibilityClass: "DIRECT",
        activeLayer: "mapping",
      },
      {
        id: "wf-detrend",
        line: this.config.detrendConstant
          ? "Constant per-channel DC mean subtraction enabled for display."
          : "Raw DC baseline preserved (no detrending).",
        severity: "normal",
        compatibilityClass: "MECHANICAL",
        activeLayer: "mapping",
      },
      {
        id: "caveat-contact-n14",
        line: "Electrode contact quality is unknown until independently validated (N14).",
        severity: "caveat",
        compatibilityClass: "NO_DIRECT_EQUIVALENT",
        activeLayer: "telemetry",
      },
      {
        id: "caveat-timing-n13",
        line: "Reference timing, packet loss, and scaling are not independently validated (N13).",
        severity: "caveat",
        compatibilityClass: "MECHANICAL",
        activeLayer: "telemetry",
      },
      {
        id: "caveat-keepalive-n17",
        line: "Sustained connection and keepalive stability remain pending validation (N17).",
        severity: "caveat",
        compatibilityClass: "NO_DIRECT_EQUIVALENT",
        activeLayer: "telemetry",
      },
    ];
    if (agg === "pre_fft_waveform_mean") {
      entries.push({
        id: "caveat-waveform-mix",
        line: "Active mix waveform_mix_mean averages channels before plotting (opposite phases cancel).",
        severity: "caveat",
        compatibilityClass: "MECHANICAL",
        activeLayer: "mapping",
      });
    }
    return entries;
  }

  dispose(): void {
    this.linePlotter?.cleanup();
    this.linePlotter = null;
    if (this.canvas) {
      if (this.lostHandler)
        this.canvas.removeEventListener("webglcontextlost", this.lostHandler);
      if (this.restoredHandler)
        this.canvas.removeEventListener(
          "webglcontextrestored",
          this.restoredHandler,
        );
    }
    this.gl?.getExtension("WEBGL_lose_context")?.loseContext();
    this.gl = null;
    this.wglp = null;
    this.canvas = null;
    this.hudEl = null;
    this.container?.replaceChildren();
    this.container = null;
  }

  private initWebglPlot(): void {
    if (!this.canvas) return;
    try {
      const gl = this.canvas.getContext("webgl2");
      this.gl = gl;
      if (!gl) {
        this.wglp = null;
        return;
      }
      this.wglp = new WebglPlot(this.canvas, {
        backgroundColor: [0.98, 0.99, 0.99, 1],
      });
      this.linePlotter = null;
    } catch {
      this.gl = null;
      this.wglp = null;
    }
  }

  private clearCanvas(): void {
    if (this.wglp) {
      this.wglp.clear();
      return;
    }
    if (!this.canvas) return;
    const ctx = this.canvas.getContext("2d");
    ctx?.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  private targetPointCount(): number {
    const sec = Number(this.config.windowSeconds) || 5;
    return Math.max(64, Math.round(sec * Math.max(32, this.sampleRateHz)));
  }

  private windowDurationSec(): number {
    return Math.max(0.5, Number(this.config.windowSeconds) || 5);
  }

  private windowBounds(): { readonly start: number; readonly end: number } {
    const winSec = this.windowDurationSec();
    const end = this.elapsedSecs.at(-1) ?? winSec;
    const start = Math.max(0, end - winSec);
    return { start, end: Math.max(end, start + winSec) };
  }

  private appendFrame(frame: TimeSeriesFrame): void {
    this.sampleRateHz = frame.sampleRateHz;
    const names = frame.channels.map((c) => c.channelId);
    if (names.join(",") !== this.channelNames.join(",")) {
      this.channelNames = names;
      this.buffers = names.map(() => []);
      this.elapsedSecs = [];
      this.gapIndices.clear();
    }
    if (
      frame.discontinuityBeforeFirstSample !== "none" ||
      frame.vizTransportDropCountBeforeBatch > 0
    ) {
      this.gapCount += 1;
      const idx = this.elapsedSecs.length;
      if (idx > 0) this.gapIndices.add(idx);
    }
    const dt = 1 / Math.max(1, this.sampleRateHz);
    for (let i = 0; i < frame.samples.length; i += 1) {
      const row = frame.samples[i];
      const t = frame.elapsedSecs[i] ?? (this.elapsedSecs.at(-1) ?? 0) + dt;
      this.elapsedSecs.push(t);
      for (let c = 0; c < this.buffers.length; c += 1) {
        this.buffers[c].push(row[c] ?? 0);
      }
    }
    this.trimBuffers();
  }

  private trimBuffers(): void {
    this.gapIndices = trimWaveformHistory(
      this.elapsedSecs,
      this.buffers,
      this.gapIndices,
      this.windowDurationSec(),
      this.targetPointCount() * 2,
    );
  }

  private computeScaledChannels(): {
    readonly scaled: readonly Float32Array[];
    readonly clips: number;
  } {
    const nCh = this.buffers.length;
    const laneHeight = 2 / Math.max(1, nCh);
    let clips = 0;
    const scaled: Float32Array[] = [];
    for (let c = 0; c < nCh; c += 1) {
      const buf = this.buffers[c];
      let mean = 0;
      if (this.config.detrendConstant && buf.length > 0) {
        for (const v of buf) mean += v;
        mean /= buf.length;
      }
      const laneCenter = 1 - laneHeight * (c + 0.5);
      const out = new Float32Array(buf.length);
      for (let i = 0; i < buf.length; i += 1) {
        const s = scaleLinearUv(buf[i], this.config.scaleUv, mean);
        if (s.clipped) clips += 1;
        out[i] = laneCenter + s.value * (laneHeight * 0.44);
      }
      scaled.push(out);
    }
    return { scaled, clips };
  }

  private drawFrame(): void {
    const nCh = this.buffers.length;
    if (nCh === 0 || !this.canvas) return;
    const len = this.elapsedSecs.length;
    const { start: winStart, end: winEnd } = this.windowBounds();
    if (this.markerOverlayEl) {
      renderMarkerOverlayNodes(
        this.markerOverlayEl,
        this.markers,
        winStart,
        winEnd,
        this.config.showMarkers,
      );
    }
    if (len < 2) {
      this.clearCanvas();
      return;
    }
    const { scaled, clips } = this.computeScaledChannels();
    this.clippedCount = clips;
    const segments = computeSegments(len, this.gapIndices);
    const winSpan = Math.max(1e-6, winEnd - winStart);

    if (this.wglp) {
      this.drawWebglSegments(scaled, segments, winStart, winSpan);
    } else {
      this.drawCanvas2dSegments(scaled, segments, winStart, winSpan);
    }
  }

  private drawWebglSegments(
    scaled: readonly Float32Array[],
    segments: readonly ContiguousSegment[],
    winStart: number,
    winSpan: number,
  ): void {
    if (!this.wglp) return;
    this.wglp.clear();
    const lines: {
      points: Float32Array;
      color: [number, number, number, number];
    }[] = [];
    for (let c = 0; c < scaled.length; c += 1) {
      const chY = scaled[c];
      const color = TRACE_COLORS[c % TRACE_COLORS.length];
      for (const seg of segments) {
        const count = seg.endIdx - seg.startIdx;
        const pts = new Float32Array(count * 2);
        for (let k = 0; k < count; k += 1) {
          const i = seg.startIdx + k;
          const frac = computeTimeXNormalized(
            this.elapsedSecs[i],
            winStart,
            winSpan,
          );
          pts[k * 2] = -1 + 2 * frac;
          pts[k * 2 + 1] = chY[i];
        }
        lines.push({ points: pts, color });
      }
    }
    if (lines.length === 0) return;
    this.linePlotter?.cleanup();
    this.linePlotter = this.wglp.newThinLinePlotter(lines.length);
    this.linePlotter.initLines(lines);
    this.linePlotter.draw();
  }

  private drawCanvas2dSegments(
    scaled: readonly Float32Array[],
    segments: readonly ContiguousSegment[],
    winStart: number,
    winSpan: number,
  ): void {
    const ctx = this.canvas?.getContext("2d");
    if (!ctx || !this.canvas) return;
    const { width, height } = this.canvas;
    ctx.clearRect(0, 0, width, height);

    // Highlight gap intervals across their exact elapsed duration [tPrev, tCurr] (F19).
    ctx.fillStyle = "rgba(180, 35, 24, 0.14)";
    for (const g of this.gapIndices) {
      const tCurr = this.elapsedSecs[g];
      const tPrev = this.elapsedSecs[g - 1] ?? tCurr;
      const x0 = computeTimeXNormalized(tPrev, winStart, winSpan) * width;
      const x1 = computeTimeXNormalized(tCurr, winStart, winSpan) * width;
      ctx.fillRect(x0, 0, Math.max(3, x1 - x0), height);
    }

    for (let c = 0; c < scaled.length; c += 1) {
      const chY = scaled[c];
      ctx.strokeStyle = TRACE_HEX[c % TRACE_HEX.length];
      ctx.beginPath();
      for (const seg of segments) {
        for (let i = seg.startIdx; i < seg.endIdx; i += 1) {
          const x =
            computeTimeXNormalized(this.elapsedSecs[i], winStart, winSpan) *
            width;
          const y = ((1 - chY[i]) / 2) * height;
          if (i === seg.startIdx) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
    }
  }

  private updateHud(): void {
    if (!this.hudEl) return;
    const chLabel =
      this.channelNames.length > 0 ? this.channelNames.join(", ") : "unbound";
    const markerSuffix =
      this.config.showMarkers && this.markers.length > 0
        ? ` · Markers: ${String(this.markers.length)}`
        : "";
    this.hudEl.textContent = `±${String(this.config.scaleUv)} µV · ${this.config.windowSeconds}s · ${chLabel} · State: ${this.slotState} · Clipped: ${String(this.clippedCount)} · Gaps: ${String(this.gapCount)}${markerSuffix}`;
  }
}

export const waveformPlugin: VisualizationPluginDescriptor<WaveformConfig> = {
  pluginId: "scientific-waveform",
  pluginVersion: "1.0.0",
  contractVersion: 1,
  configSchemaVersion: 1,
  displayName: "Calibrated Multichannel Waveform",
  mode: "scientific",
  userInputSlots: [
    {
      slotId: "signal",
      label: "Signal",
      required: true,
      acceptedKinds: ["time_series"],
      acceptedUnits: ["uV"],
      channelArity: "any",
      quickCycleEligible: true,
    },
  ],
  deliverySlots: [
    { deliverySlotId: "primary", acceptedKinds: ["time_series"] },
  ],
  configFields: WAVEFORM_CONFIG_FIELDS,
  capabilities: {
    gpuContextKind: "webgl2",
    gpuContextsRequired: 1,
    supportsFixedScaling: true,
    supportsDetrend: true,
    supportsDynamicNormalizationToggle: false,
    supportsSmoothingToggle: false,
    supportsPresetCatalog: false,
    supportsSeed: false,
    engineInternalEffects: [],
  },
  defaultConfig: () => ({ ...DEFAULT_WAVEFORM_CONFIG }),
  validateConfig: validateWaveformConfig,
  resolveSubscriptions: (
    userBindings: Readonly<Record<string, UserSlotBinding | null>>,
  ): readonly StreamSubscriptionRequest[] => {
    const sig = userBindings.signal;
    if (sig?.payloadKind !== "time_series") return [];
    return [
      {
        subscriptionKey: "slot:primary",
        deliverySlotId: "primary",
        mode: "direct",
        streamOutputKey: sig.streamOutputKey,
        outputId: sig.outputId,
        projection: sig.projection,
      },
    ];
  },
  createInstance: (init) =>
    new WaveformRenderer(
      init.initialConfig,
      init.onContextLost,
      init.onContextRestored,
    ),
};
