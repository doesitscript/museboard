/**
 * Plugin 05: Live Welch PSD & Canonical 5-Band Spectrum (Canvas2D, 0 WebGL contexts).
 *
 * Capability: visualization workspace (Phase 3, first_pass_visualizations/05).
 * Shares identical welch_psd@1.0.0 SharingKey with Plugin 04 Spectrogram when
 * bound to the same time_series + window/hop/detrend/projection, or binds
 * directly to psd_spectrum / signed_spectral_delta outputs.
 */

import type {
  CanonicalBands,
  DataIngestEvent,
  DriverMappingEntry,
  PsdSpectrumFrame,
  ResolvedSlotMeta,
  SignedSpectralDeltaFrame,
  StreamSubscriptionRequest,
  UserSlotBinding,
  VisualizationPluginDescriptor,
  VisualizationRendererInstance,
} from "../../contracts";

export interface PsdBandsConfig extends Record<string, unknown> {
  readonly windowSamples: string;
  readonly hopSamples: string;
  readonly detrend: string;
  readonly psdScale: string;
  readonly bandMode: string;
  readonly absoluteBandMaxUv2: number;
}

const DEFAULT_PSD_CONFIG: PsdBandsConfig = {
  windowSamples: "512",
  hopSamples: "64",
  detrend: "constant",
  psdScale: "log",
  bandMode: "relative",
  absoluteBandMaxUv2: 500,
};

const BAND_KEYS: readonly (keyof CanonicalBands)[] = [
  "delta",
  "theta",
  "alpha",
  "beta",
  "gamma",
];
const BAND_LABELS: Readonly<Record<keyof CanonicalBands, string>> = {
  delta: "Delta (1–4 Hz)",
  theta: "Theta (4–8 Hz)",
  alpha: "Alpha (8–13 Hz)",
  beta: "Beta (13–30 Hz)",
  gamma: "Gamma (30–45 Hz)",
};

const CURVE_COLORS = ["#16695e", "#2e7db8", "#c76e29", "#854fad"];

function validatePsdConfig(raw: unknown): PsdBandsConfig {
  const o =
    typeof raw === "object" && raw !== null
      ? (raw as Record<string, unknown>)
      : {};
  const win =
    typeof o.windowSamples === "string" &&
    ["256", "512", "1024"].includes(o.windowSamples)
      ? o.windowSamples
      : DEFAULT_PSD_CONFIG.windowSamples;
  const hop =
    typeof o.hopSamples === "string" &&
    ["16", "32", "64"].includes(o.hopSamples)
      ? o.hopSamples
      : DEFAULT_PSD_CONFIG.hopSamples;
  const detrend =
    o.detrend === "none" || o.detrend === "constant" ? o.detrend : "constant";
  const psdScale =
    o.psdScale === "linear" || o.psdScale === "log" ? o.psdScale : "log";
  const bandMode =
    o.bandMode === "absolute" || o.bandMode === "relative"
      ? o.bandMode
      : "relative";
  const rawMax =
    typeof o.absoluteBandMaxUv2 === "number" &&
    Number.isFinite(o.absoluteBandMaxUv2)
      ? o.absoluteBandMaxUv2
      : 500;
  const absoluteBandMaxUv2 = Math.min(5000, Math.max(10, rawMax));
  return {
    windowSamples: win,
    hopSamples: hop,
    detrend,
    psdScale,
    bandMode,
    absoluteBandMaxUv2,
  };
}

class PsdBandsRenderer implements VisualizationRendererInstance<PsdBandsConfig> {
  private config: PsdBandsConfig;
  private container: HTMLElement | null = null;
  private rootEl: HTMLDivElement | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private metricsEl: HTMLDivElement | null = null;
  private bandsEl: HTMLDivElement | null = null;

  private lastPsd: PsdSpectrumFrame | null = null;
  private lastDelta: SignedSpectralDeltaFrame | null = null;
  private slotState = "unbound";
  private activeAggregation = "single_channel";
  private bindings: Readonly<Record<string, ResolvedSlotMeta | null>> = {};
  private dirty = true;

  constructor(initialConfig: PsdBandsConfig) {
    this.config = initialConfig;
  }

  mount(container: HTMLElement): Promise<void> {
    this.container = container;
    const root = document.createElement("div");
    root.className = "viz-psd-wrap";
    root.dataset.testid = "plugin-scientific-psd-bands";

    const metrics = document.createElement("div");
    metrics.className = "viz-canvas-hud";
    const canvas = document.createElement("canvas");
    canvas.className = "viz-canvas viz-psd-curve";
    canvas.width = 420;
    canvas.height = 140;
    const bands = document.createElement("div");
    bands.className = "viz-band-bars";

    root.append(metrics, canvas, bands);
    container.replaceChildren(root);
    this.rootEl = root;
    this.metricsEl = metrics;
    this.canvas = canvas;
    this.bandsEl = bands;
    this.dirty = true;
    this.paint();
    return Promise.resolve();
  }

  ingest(event: DataIngestEvent): void {
    this.slotState = event.slotState;
    if (event.frame?.kind === "psd_spectrum") {
      this.lastPsd = event.frame;
      this.lastDelta = null;
      const first = event.frame.channels.at(0);
      if (first) this.activeAggregation = first.aggregationKind;
    } else if (event.frame?.kind === "signed_spectral_delta") {
      this.lastDelta = event.frame;
      this.lastPsd = null;
    }
    this.dirty = true;
  }

  render(): void {
    if (!this.dirty) return;
    this.paint();
  }

  reset(): void {
    this.lastPsd = null;
    this.lastDelta = null;
    this.dirty = true;
    this.paint();
  }

  onBindingsChange(
    meta: Readonly<Record<string, ResolvedSlotMeta | null>>,
  ): void {
    this.bindings = meta;
    this.dirty = true;
    this.paint();
  }

  onConfigChange(nextConfig: PsdBandsConfig): void {
    this.config = nextConfig;
    this.dirty = true;
    this.paint();
  }

  onVisibilityChange(): void {
    // Canvas2D uses zero WebGL contexts.
  }

  resize(width: number): void {
    if (!this.canvas || width <= 0) return;
    this.canvas.width = Math.max(240, Math.round(width));
    this.dirty = true;
    this.paint();
  }

  describeMapping(): readonly DriverMappingEntry[] {
    let aggLine = `Active channel mode: ${this.activeAggregation}.`;
    if (this.activeAggregation === "pre_fft_waveform_mean") {
      aggLine =
        "Active channel mix: waveform_mix_mean (averages waveforms before FFT; opposite phases can cancel).";
    } else if (this.activeAggregation === "post_fft_power_mean") {
      aggLine =
        "Active channel mix: spectral_power_mean (averages per-channel PSD power after FFT; phase-invariant).";
    }
    return [
      {
        id: "psd-welch",
        line: `Welch PSD (${this.config.windowSamples}/${this.config.hopSamples}, Hann, ${this.config.detrend}) & 5 canonical EEG bands (${this.config.bandMode}).`,
        severity: "normal",
        compatibilityClass: "DIRECT",
        activeLayer: "mapping",
      },
      {
        id: "psd-agg",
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
    if (this.container) this.container.replaceChildren();
    this.container = null;
    this.rootEl = null;
    this.canvas = null;
    this.metricsEl = null;
    this.bandsEl = null;
  }

  private paint(): void {
    this.dirty = false;
    if (!this.rootEl || !this.metricsEl || !this.bandsEl) return;

    if (this.lastPsd) {
      this.paintPsd(this.lastPsd);
      return;
    }
    if (this.lastDelta) {
      this.paintDelta(this.lastDelta);
      return;
    }

    const src = this.bindings.spectrum?.sourceLabel ?? "unbound";
    this.metricsEl.textContent = `Welch ${this.config.windowSamples}/${this.config.hopSamples} · ${src} · State: ${this.slotState}`;
    this.bandsEl.textContent = "Waiting for Welch PSD window...";
  }

  private paintPsd(frame: PsdSpectrumFrame): void {
    const ch = frame.channels.at(0);
    if (!ch) return;
    const fmt = (v: number | null, unit: string) =>
      v === null ? "—" : `${v.toFixed(2)} ${unit}`;
    const chSummary =
      frame.channels.length > 1
        ? `${frame.channels.map((c) => c.channelId).join("/")} (first: ${ch.channelId})`
        : ch.channelId;
    if (this.metricsEl) {
      this.metricsEl.textContent = `${chSummary} (${ch.status}) · Centroid: ${fmt(ch.centroidHz, "Hz")} · Peak: ${fmt(ch.dominantHz, "Hz")} · Entropy: ${fmt(ch.spectralEntropy, "")} · State: ${this.slotState}`;
    }

    const curves = frame.channels
      .map((c) => c.psdUv2PerHz)
      .filter((arr): arr is readonly number[] => arr !== null);
    this.drawCurves(frame.frequenciesHz, curves, false);
    this.renderBandBars(
      this.config.bandMode === "relative" ? ch.bandsRelative : ch.bandsUv2,
      this.config.bandMode === "relative",
    );
  }

  private paintDelta(frame: SignedSpectralDeltaFrame): void {
    const fmt = (v: number | null, unit: string) => {
      if (v === null) return "—";
      const prefix = v >= 0 ? "+" : "";
      return `${prefix}${v.toFixed(2)} ${unit}`;
    };
    if (this.metricsEl) {
      this.metricsEl.textContent = `Delta ${frame.labelB} − ${frame.labelA} (${frame.status}) · ΔCentroid: ${fmt(frame.deltaCentroidHz, "Hz")} · ΔEntropy: ${fmt(frame.deltaEntropy, "")} · State: ${this.slotState}`;
    }
    this.drawCurves(
      frame.frequenciesHz,
      frame.psdDeltaUv2PerHz ? [frame.psdDeltaUv2PerHz] : [],
      true,
    );
    if (this.bandsEl) {
      const items = BAND_KEYS.map((key) => {
        const dv = frame.bandDeltaUv2?.[key] ?? null;
        if (dv === null) return `${key}: —`;
        const prefix = dv >= 0 ? "+" : "";
        return `${key}: ${prefix}${dv.toFixed(2)} µV²`;
      });
      this.bandsEl.textContent = items.join(" · ");
    }
  }

  private drawCurves(
    freqs: readonly number[],
    seriesList: readonly (readonly number[])[],
    signed: boolean,
  ): void {
    const ctx = this.canvas?.getContext("2d");
    if (!ctx || !this.canvas) return;
    const { width, height } = this.canvas;
    ctx.clearRect(0, 0, width, height);
    if (seriesList.length === 0) return;

    // Fixed calibrated Y-axis bounds (no per-frame auto-scaling; M7).
    const useLog = !signed && this.config.psdScale === "log";
    let minV = 0;
    let maxV = 100;
    if (signed) {
      minV = -50;
      maxV = 50;
    } else if (useLog) {
      minV = -4;
      maxV = 4;
    }
    const span = maxV - minV;
    const maxFreq = Math.max(1, freqs.at(-1) ?? 60);

    seriesList.forEach((values, sIdx) => {
      ctx.strokeStyle = CURVE_COLORS[sIdx % CURVE_COLORS.length];
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let i = 0; i < values.length; i += 1) {
        const raw = useLog ? Math.log10(Math.max(1e-12, values[i])) : values[i];
        const clamped = Math.min(maxV, Math.max(minV, raw));
        const x = ((freqs[i] ?? i) / maxFreq) * width;
        const y = height - 8 - ((clamped - minV) / span) * (height - 16);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    });
  }

  private renderBandBars(
    bands: CanonicalBands | null,
    isRelative: boolean,
  ): void {
    if (!this.bandsEl) return;
    if (!bands) {
      this.bandsEl.textContent =
        "Bands unavailable (flat / warming up / gapped).";
      return;
    }
    // F19: Fixed calibrated scale in absolute mode (zero per-window auto-rescaling).
    const maxVal = isRelative ? 1 : this.config.absoluteBandMaxUv2;
    const rows = BAND_KEYS.map((k) => {
      const row = document.createElement("div");
      row.className = "viz-band-row";
      const val = bands[k];
      const clipped = !isRelative && val > maxVal;
      row.dataset.clipped = clipped ? "true" : "false";
      const pct = Math.min(100, Math.max(0, (val / maxVal) * 100));
      const label = document.createElement("span");
      label.textContent = BAND_LABELS[k];
      const bar = document.createElement("div");
      bar.className = "viz-band-track";
      const fill = document.createElement("div");
      fill.className = "viz-band-fill";
      fill.style.width = `${pct.toFixed(1)}%`;
      bar.appendChild(fill);
      const num = document.createElement("span");
      if (isRelative) {
        num.textContent = `${(val * 100).toFixed(1)}%`;
      } else {
        const clipTag = clipped ? ` (clipped >${String(maxVal)})` : "";
        num.textContent = `${val.toFixed(2)} µV²${clipTag}`;
      }
      row.append(label, bar, num);
      return row;
    });
    this.bandsEl.replaceChildren(...rows);
  }
}

export const psdBandsPlugin: VisualizationPluginDescriptor<PsdBandsConfig> = {
  pluginId: "scientific-psd-bands",
  pluginVersion: "1.0.0",
  contractVersion: 1,
  configSchemaVersion: 1,
  displayName: "Live Welch PSD & Canonical 5-Band Spectrum",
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
  configFields: [
    {
      key: "windowSamples",
      label: "Welch Window",
      type: "enum",
      options: [
        { value: "256", label: "256 samples (1.0 s)" },
        { value: "512", label: "512 samples (2.0 s)" },
        { value: "1024", label: "1024 samples (4.0 s)" },
      ],
    },
    {
      key: "hopSamples",
      label: "Welch Hop",
      type: "enum",
      options: [
        { value: "16", label: "16 samples" },
        { value: "32", label: "32 samples" },
        { value: "64", label: "64 samples" },
      ],
    },
    {
      key: "detrend",
      label: "Welch Detrend",
      type: "enum",
      options: [
        { value: "constant", label: "Constant (DC remove)" },
        { value: "none", label: "None" },
      ],
    },
    {
      key: "psdScale",
      label: "PSD Y-Axis",
      type: "enum",
      options: [
        { value: "log", label: "Log10" },
        { value: "linear", label: "Linear" },
      ],
    },
    {
      key: "bandMode",
      label: "Band Bar Mode",
      type: "enum",
      options: [
        { value: "relative", label: "Relative %" },
        { value: "absolute", label: "Absolute µV²" },
      ],
    },
    {
      key: "absoluteBandMaxUv2",
      label: "Absolute Band Fixed Max",
      type: "number",
      min: 10,
      max: 5000,
      step: 50,
      unit: "µV²",
    },
  ],
  capabilities: {
    gpuContextKind: "canvas2d",
    gpuContextsRequired: 0,
    supportsFixedScaling: true,
    supportsDetrend: true,
    supportsDynamicNormalizationToggle: false,
    supportsSmoothingToggle: false,
    supportsPresetCatalog: false,
    supportsSeed: false,
    engineInternalEffects: [],
  },
  defaultConfig: () => ({ ...DEFAULT_PSD_CONFIG }),
  validateConfig: validatePsdConfig,
  resolveSubscriptions: (
    userBindings: Readonly<Record<string, UserSlotBinding | null>>,
    config: PsdBandsConfig,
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
  createInstance: (init) => new PsdBandsRenderer(init.initialConfig),
};
