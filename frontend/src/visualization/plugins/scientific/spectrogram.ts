/**
 * Plugin 04: Scrolling Time-Frequency Spectrogram — WebGL2 texture heatmap
 * (H1, M3, M7).
 *
 * Retains raw float columns so presentation scale edits recolor history
 * immediately without backend churn, and renders via SpectrogramWebglSurface
 * on WebGL2 (Canvas2D fallback only when WebGL2 is unavailable in jsdom).
 */

import type {
  DataIngestEvent,
  DriverMappingEntry,
  PsdSpectrumFrame,
  ResetEvent,
  ResolvedSlotMeta,
  SignedSpectralDeltaFrame,
  StreamSubscriptionRequest,
  UserSlotBinding,
  VisualizationPluginDescriptor,
  VisualizationRendererInstance,
} from "../../contracts";
import { scaleNonnegPsd, scaleSignedDelta } from "../../math/scaling";
import {
  DEFAULT_SPEC_CONFIG,
  divergingColor,
  sequentialColor,
  SPECTROGRAM_CONFIG_FIELDS,
  validateSpecConfig,
  type SpectrogramConfig,
} from "./spectrogram-config";
import { SpectrogramWebglSurface } from "./spectrogram-gl";

export type { SpectrogramConfig } from "./spectrogram-config";

const MAX_COLUMNS = 160;
const DISPLAY_BINS = 64;

interface RawColumn {
  readonly signed: boolean;
  readonly values: Float32Array | null; // null => blank gap/warming column
}

class SpectrogramRenderer implements VisualizationRendererInstance<SpectrogramConfig> {
  private config: SpectrogramConfig;
  private readonly onContextLost?: () => void;
  private readonly onContextRestored?: () => void;

  private container: HTMLElement | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private fallbackCanvas: HTMLCanvasElement | null = null;
  private hudEl: HTMLDivElement | null = null;
  private surface: SpectrogramWebglSurface | null = null;
  private rawColumns: RawColumn[] = [];
  private ingestedFrames = 0;
  private pixelBuf = new Uint8Array(MAX_COLUMNS * DISPLAY_BINS * 4);
  private isSignedMode = false;
  private clippedBinCount = 0;
  private slotState = "unbound";
  private lastStatus = "warming_up";
  private activeAggregation = "single_channel";
  private bindings: Readonly<Record<string, ResolvedSlotMeta | null>> = {};
  private dirty = true;
  private lostHandler: ((ev: Event) => void) | null = null;
  private restoredHandler: (() => void) | null = null;

  constructor(
    initialConfig: SpectrogramConfig,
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
    wrapper.dataset.testid = "plugin-scientific-spectrogram";

    const hud = document.createElement("div");
    hud.className = "viz-canvas-hud";
    const canvas = document.createElement("canvas");
    canvas.className = "viz-canvas";
    canvas.width = Math.max(MAX_COLUMNS, container.clientWidth || 320);
    canvas.height = Math.max(DISPLAY_BINS, container.clientHeight || 160);

    wrapper.append(hud, canvas);
    container.replaceChildren(wrapper);
    this.hudEl = hud;
    this.canvas = canvas;

    this.lostHandler = (ev: Event) => {
      ev.preventDefault();
      this.surface?.dispose(false);
      this.surface = null;
      this.onContextLost?.();
    };
    this.restoredHandler = () => {
      this.initSurface();
      this.dirty = true;
      this.paint();
      this.onContextRestored?.();
    };
    canvas.addEventListener("webglcontextlost", this.lostHandler);
    canvas.addEventListener("webglcontextrestored", this.restoredHandler);
    this.initSurface();
    this.dirty = true;
    this.updateHud();
    return Promise.resolve();
  }

  ingest(event: DataIngestEvent): void {
    this.slotState = event.slotState;
    if (event.frame?.kind === "psd_spectrum") {
      this.pushPsdColumn(event.frame);
    } else if (event.frame?.kind === "signed_spectral_delta") {
      this.pushDeltaColumn(event.frame);
    } else if (
      event.slotState === "gapped" ||
      event.slotState === "warming_up"
    ) {
      this.lastStatus = event.slotState;
      this.pushRawColumn({ signed: this.isSignedMode, values: null });
    }
    this.dirty = true;
  }

  render(): void {
    if (!this.dirty) return;
    this.dirty = false;
    this.paint();
    this.updateHud();
  }

  reset(event?: ResetEvent): void {
    this.rawColumns = [];
    if (event?.reason !== "loop_wrap") {
      this.ingestedFrames = 0;
    }
    this.clippedBinCount = 0;
    this.dirty = true;
    this.paint();
    this.updateHud();
  }

  onBindingsChange(
    meta: Readonly<Record<string, ResolvedSlotMeta | null>>,
  ): void {
    this.bindings = meta;
    this.dirty = true;
    this.updateHud();
  }

  onConfigChange(nextConfig: SpectrogramConfig): void {
    this.config = nextConfig;
    this.dirty = true;
    this.paint();
    this.updateHud();
  }

  onVisibilityChange(): void {
    // Rendering halted while suspended_hidden by PaneInstanceManager.
  }

  resize(width: number, height: number, dpr: number): void {
    if (!this.canvas || width <= 0 || height <= 0) return;
    const scale = Math.max(1, dpr);
    this.canvas.width = Math.round(width * scale);
    this.canvas.height = Math.round(height * scale);
    this.dirty = true;
    this.paint();
  }

  describeMapping(): readonly DriverMappingEntry[] {
    const scaleDesc = this.isSignedMode
      ? `Signed diverging scale: ${this.config.signedScaleMode} (±${String(this.config.pMax)} µV²/Hz, never log10 on negatives).`
      : `Nonnegative Welch PSD scale: ${this.config.scaleMode} (${String(this.config.minDb)}..${String(this.config.maxDb)} dB, Hann ${this.config.windowSamples}/${this.config.hopSamples}).`;
    let aggLine = `Active channel mode: ${this.activeAggregation}.`;
    if (this.activeAggregation === "pre_fft_waveform_mean") {
      aggLine =
        "Active mix waveform_mix_mean: averages waveforms before FFT (opposite phases cancel).";
    } else if (this.activeAggregation === "post_fft_power_mean") {
      aggLine =
        "Active mix spectral_power_mean: averages per-channel PSD after FFT (phase-invariant).";
    }
    return [
      {
        id: "spec-scale",
        line: scaleDesc,
        severity: "normal",
        compatibilityClass: "DIRECT",
        activeLayer: "mapping",
      },
      {
        id: "spec-agg",
        line: aggLine,
        severity:
          this.activeAggregation === "pre_fft_waveform_mean"
            ? "caveat"
            : "normal",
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
  }

  dispose(): void {
    if (this.canvas) {
      if (this.lostHandler) {
        this.canvas.removeEventListener("webglcontextlost", this.lostHandler);
      }
      if (this.restoredHandler) {
        this.canvas.removeEventListener(
          "webglcontextrestored",
          this.restoredHandler,
        );
      }
    }
    this.surface?.dispose(true);
    this.surface = null;
    this.canvas = null;
    this.fallbackCanvas = null;
    this.hudEl = null;
    this.container?.replaceChildren();
    this.container = null;
  }

  private initSurface(): void {
    const gl = this.canvas?.getContext("webgl2") ?? null;
    this.surface = gl
      ? new SpectrogramWebglSurface(gl, MAX_COLUMNS, DISPLAY_BINS)
      : null;
  }

  private pushPsdColumn(frame: PsdSpectrumFrame): void {
    this.isSignedMode = false;
    const ch = frame.channels.at(0);
    if (!ch) return;
    this.lastStatus = ch.status;
    this.activeAggregation = ch.aggregationKind;
    if (!ch.psdUv2PerHz || ch.status !== "valid") {
      this.pushRawColumn({ signed: false, values: null });
      return;
    }
    this.ingestedFrames += 1;
    this.pushRawColumn({
      signed: false,
      values: this.resampleBins(ch.psdUv2PerHz),
    });
  }

  private pushDeltaColumn(frame: SignedSpectralDeltaFrame): void {
    this.isSignedMode = true;
    this.lastStatus = frame.status;
    if (!frame.psdDeltaUv2PerHz || frame.status !== "valid") {
      this.pushRawColumn({ signed: true, values: null });
      return;
    }
    this.ingestedFrames += 1;
    this.pushRawColumn({
      signed: true,
      values: this.resampleBins(frame.psdDeltaUv2PerHz),
    });
  }

  private resampleBins(src: readonly number[]): Float32Array {
    const out = new Float32Array(DISPLAY_BINS);
    for (let y = 0; y < DISPLAY_BINS; y += 1) {
      const idx = Math.min(
        src.length - 1,
        Math.floor((y / DISPLAY_BINS) * src.length),
      );
      out[y] = src[idx] ?? 0;
    }
    return out;
  }

  private pushRawColumn(col: RawColumn): void {
    this.rawColumns.push(col);
    if (this.rawColumns.length > MAX_COLUMNS) {
      this.rawColumns.shift();
    }
  }

  private paintSingleColumn(
    col: RawColumn,
    dstX: number,
    mode: "linear" | "db",
    signedMode: "linear_signed" | "symlog",
  ): number {
    let colClips = 0;
    for (let y = 0; y < DISPLAY_BINS; y += 1) {
      const row = DISPLAY_BINS - 1 - y;
      const dst = (row * MAX_COLUMNS + dstX) * 4;
      if (!col.values) {
        this.pixelBuf[dst] = 32;
        this.pixelBuf[dst + 1] = 38;
        this.pixelBuf[dst + 2] = 44;
        continue;
      }
      const scaled = col.signed
        ? scaleSignedDelta(col.values[y], signedMode, {
            deltaPMax: this.config.pMax,
          })
        : scaleNonnegPsd(col.values[y], mode, {
            pMax: this.config.pMax,
            minDb: this.config.minDb,
            maxDb: this.config.maxDb,
          });
      if (scaled.clipped) colClips += 1;
      const [r, g, b] = col.signed
        ? divergingColor(scaled.value)
        : sequentialColor(scaled.value);
      this.pixelBuf[dst] = r;
      this.pixelBuf[dst + 1] = g;
      this.pixelBuf[dst + 2] = b;
    }
    return colClips;
  }

  private rebuildPixelBuffer(): void {
    this.pixelBuf.fill(20);
    for (let i = 3; i < this.pixelBuf.length; i += 4) {
      this.pixelBuf[i] = 255;
    }
    const mode = this.config.scaleMode === "linear" ? "linear" : "db";
    const signedMode =
      this.config.signedScaleMode === "linear_signed"
        ? "linear_signed"
        : "symlog";
    const offset = MAX_COLUMNS - this.rawColumns.length;
    let lastClips = 0;
    for (let x = 0; x < this.rawColumns.length; x += 1) {
      lastClips = this.paintSingleColumn(
        this.rawColumns[x],
        offset + x,
        mode,
        signedMode,
      );
    }
    this.clippedBinCount = lastClips;
  }

  private paint(): void {
    if (!this.canvas) return;
    this.rebuildPixelBuffer();
    if (this.surface) {
      this.surface.draw(this.pixelBuf, this.canvas.width, this.canvas.height);
      return;
    }
    const ctx = this.canvas.getContext("2d");
    if (!ctx) return;
    if (!this.fallbackCanvas) {
      const offscreen = document.createElement("canvas");
      offscreen.width = MAX_COLUMNS;
      offscreen.height = DISPLAY_BINS;
      this.fallbackCanvas = offscreen;
    }
    const offCtx = this.fallbackCanvas.getContext("2d");
    if (!offCtx) return;
    const img = offCtx.createImageData(MAX_COLUMNS, DISPLAY_BINS);
    img.data.set(this.pixelBuf);
    offCtx.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      this.fallbackCanvas,
      0,
      0,
      MAX_COLUMNS,
      DISPLAY_BINS,
      0,
      0,
      this.canvas.width,
      this.canvas.height,
    );
  }

  private updateHud(): void {
    if (!this.hudEl) return;
    const src = this.bindings.spectrum?.sourceLabel ?? "unbound";
    const scaleTag = this.isSignedMode
      ? `Signed (${this.config.signedScaleMode})`
      : `PSD (${this.config.scaleMode})`;
    this.hudEl.textContent = `${scaleTag} · Welch ${this.config.windowSamples}/${this.config.hopSamples} · ${src} · State: ${this.slotState}/${this.lastStatus} · Columns: ${String(this.rawColumns.length)} · Frames: ${String(this.ingestedFrames)} · Clipped bins: ${String(this.clippedBinCount)}`;
  }
}

export const spectrogramPlugin: VisualizationPluginDescriptor<SpectrogramConfig> =
  {
    pluginId: "scientific-spectrogram",
    pluginVersion: "1.0.0",
    contractVersion: 1,
    configSchemaVersion: 1,
    displayName: "Scrolling Time-Frequency Spectrogram",
    mode: "scientific",
    userInputSlots: [
      {
        slotId: "signal",
        label: "Signal or Spectrum",
        required: true,
        acceptedKinds: ["time_series", "psd_spectrum", "signed_spectral_delta"],
        acceptedUnits: ["uV", "uV^2/Hz", "signed_uV^2/Hz"],
        channelArity: "any",
        quickCycleEligible: true,
      },
    ],
    deliverySlots: [
      {
        deliverySlotId: "spectrum",
        acceptedKinds: ["psd_spectrum", "signed_spectral_delta"],
      },
    ],
    configFields: SPECTROGRAM_CONFIG_FIELDS,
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
    defaultConfig: () => ({ ...DEFAULT_SPEC_CONFIG }),
    validateConfig: validateSpecConfig,
    resolveSubscriptions: (
      userBindings: Readonly<Record<string, UserSlotBinding | null>>,
      config: SpectrogramConfig,
    ): readonly StreamSubscriptionRequest[] => {
      const sig = userBindings.signal;
      if (!sig) return [];
      if (
        sig.payloadKind === "psd_spectrum" ||
        sig.payloadKind === "signed_spectral_delta"
      ) {
        return [
          {
            subscriptionKey: "slot:spectrum",
            deliverySlotId: "spectrum",
            mode: "direct",
            streamOutputKey: sig.streamOutputKey,
            outputId: sig.outputId,
            projection: sig.projection,
          },
        ];
      }
      if (sig.payloadKind !== "time_series") return [];
      return [
        {
          subscriptionKey: "slot:spectrum",
          deliverySlotId: "spectrum",
          mode: "transform",
          transformId: "welch_psd",
          transformVersion: "1.0.0",
          inputBindings: {
            signal: {
              streamOutputKey: sig.streamOutputKey,
              outputId: sig.outputId,
              projection: sig.projection,
            },
          },
          params: {
            window_samples: Number(config.windowSamples),
            hop_samples: Number(config.hopSamples),
            detrend: config.detrend,
          },
          outputId: "psd",
        },
      ];
    },
    createInstance: (init) =>
      new SpectrogramRenderer(
        init.initialConfig,
        init.onContextLost,
        init.onContextRestored,
      ),
  };
