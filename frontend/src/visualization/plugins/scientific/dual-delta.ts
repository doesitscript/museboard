/**
 * Plugin 06: Dual-Input Comparison & Residual Delta (Canvas2D, 0 WebGL contexts).
 *
 * Capability: visualization workspace (Phase 5, first_pass_visualizations/06).
 * Declares two user input slots (`slotA`, `slotB`) and all five delivery slots
 * (`traceA`, `traceB`, `residual`, `spectralDelta`, `relational`) resolved
 * through host `TransformBinder` (`dual_delta@1.0.0`).
 */

import type {
  DataIngestEvent,
  DriverMappingEntry,
  RelationalMetricsFrame,
  ResetEvent,
  ResolvedSlotMeta,
  SignedSpectralDeltaFrame,
  StreamSubscriptionRequest,
  TimeSeriesFrame,
  UserSlotBinding,
  VisualizationPluginDescriptor,
  VisualizationRendererInstance,
} from "../../contracts";
import {
  DEFAULT_DUAL_DELTA_CONFIG,
  DUAL_DELTA_CONFIG_FIELDS,
  validateDualDeltaConfig,
  type DualDeltaConfig,
} from "./dual-delta-config";

export type { DualDeltaConfig } from "./dual-delta-config";

const MAX_TRACE_SAMPLES = 512;
const BAND_ORDER = ["delta", "theta", "alpha", "beta", "gamma"] as const;

function appendRing(target: number[], frame: TimeSeriesFrame): void {
  for (const row of frame.samples) {
    const val = row[0] ?? 0;
    if (Number.isFinite(val)) target.push(val);
  }
  if (target.length > MAX_TRACE_SAMPLES) {
    target.splice(0, target.length - MAX_TRACE_SAMPLES);
  }
}

function formatBandSummary(
  frame: SignedSpectralDeltaFrame | null,
  view: "diff_uv2" | "log2_ratio",
): string {
  if (!frame) return "Spectral Delta (PSD_B − PSD_A): awaiting window";
  if (frame.status !== "valid") {
    return `Spectral Delta: ${frame.status} [${frame.alignmentMode}]`;
  }
  const source =
    view === "log2_ratio" ? frame.bandLog2Ratio : frame.bandDeltaUv2;
  const parts = BAND_ORDER.map((b) => {
    const v = source?.[b];
    if (v === null || v === undefined || !Number.isFinite(v)) return `${b}: —`;
    const sign = v >= 0 ? "+" : "";
    return `${b}: ${sign}${v.toFixed(2)}`;
  });
  const unit = view === "log2_ratio" ? "log2" : "uV²";
  return `PSD_B − PSD_A (${unit}, ${frame.baselinePolicy ?? "paired"}): ${parts.join(" · ")}`;
}

function formatRelationalSummary(frame: RelationalMetricsFrame | null): string {
  if (!frame) return "Relational: awaiting aligned window";
  const rText =
    frame.pearsonStatus === "valid" && frame.pearsonR !== null
      ? `ρ=${frame.pearsonR.toFixed(3)}`
      : `ρ=${frame.pearsonStatus}`;
  const cohText =
    frame.coherenceStatus === "valid" && frame.coherence?.length
      ? `C_mean=${(
          frame.coherence.reduce((acc, v) => acc + v, 0) /
          frame.coherence.length
        ).toFixed(2)}`
      : `coherence=${frame.coherenceStatus}`;
  const phaseText =
    frame.phaseStatus === "valid" && frame.phaseDiffRad !== null
      ? `Δφ=${frame.phaseDiffRad.toFixed(2)} rad`
      : `phase=${frame.phaseStatus}`;
  return `[${frame.alignmentMode}] ${rText} · ${cohText} · ${phaseText}`;
}

class DualDeltaRenderer implements VisualizationRendererInstance<DualDeltaConfig> {
  private config: DualDeltaConfig;
  private rootEl: HTMLDivElement | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private spectralEl: HTMLDivElement | null = null;
  private relationalEl: HTMLDivElement | null = null;

  private readonly traceA: number[] = [];
  private readonly traceB: number[] = [];
  private readonly residual: number[] = [];
  private lastSpectral: SignedSpectralDeltaFrame | null = null;
  private lastRelational: RelationalMetricsFrame | null = null;
  private bindings: Readonly<Record<string, ResolvedSlotMeta | null>> = {};
  private dirty = true;

  constructor(initialConfig: DualDeltaConfig) {
    this.config = initialConfig;
  }

  mount(container: HTMLElement): Promise<void> {
    const root = document.createElement("div");
    root.className = "viz-psd-wrap";
    root.dataset.testid = "plugin-scientific-dual-delta";

    const canvas = document.createElement("canvas");
    canvas.className = "viz-canvas";
    canvas.width = Math.max(240, container.clientWidth || 320);
    canvas.height = Math.max(
      120,
      Math.floor((container.clientHeight || 200) * 0.55),
    );

    const spectralEl = document.createElement("div");
    spectralEl.className = "viz-psd-metrics";
    spectralEl.dataset.testid = "dual-delta-spectral-summary";

    const relationalEl = document.createElement("div");
    relationalEl.className = "viz-psd-metrics";
    relationalEl.dataset.testid = "dual-delta-relational-summary";

    root.append(canvas, spectralEl, relationalEl);
    container.replaceChildren(root);
    this.rootEl = root;
    this.canvas = canvas;
    this.spectralEl = spectralEl;
    this.relationalEl = relationalEl;
    this.dirty = true;
    this.paint();
    return Promise.resolve();
  }

  ingest(event: DataIngestEvent): void {
    const f = event.frame;
    if (f) {
      this.ingestFrame(event.deliverySlotId, f);
    }
    this.dirty = true;
  }

  private ingestFrame(
    slotId: string,
    frame: NonNullable<DataIngestEvent["frame"]>,
  ): void {
    if (frame.kind === "time_series") {
      if (slotId === "traceA") appendRing(this.traceA, frame);
      else if (slotId === "traceB") appendRing(this.traceB, frame);
      else if (slotId === "residual") appendRing(this.residual, frame);
      return;
    }
    if (frame.kind === "signed_spectral_delta" && slotId === "spectralDelta") {
      this.lastSpectral = frame;
    } else if (frame.kind === "relational_metrics" && slotId === "relational") {
      this.lastRelational = frame;
    }
  }

  render(): void {
    if (!this.dirty) return;
    this.dirty = false;
    this.paint();
  }

  reset(event: ResetEvent): void {
    const slot =
      event.scope.kind === "stream" ? event.scope.deliverySlotId : null;
    if (!slot || slot === "traceA") this.traceA.length = 0;
    if (!slot || slot === "traceB") this.traceB.length = 0;
    if (!slot || slot === "residual") this.residual.length = 0;
    if (!slot || slot === "spectralDelta") this.lastSpectral = null;
    if (!slot || slot === "relational") this.lastRelational = null;
    this.dirty = true;
  }

  onConfigChange(next: DualDeltaConfig): void {
    this.config = next;
    this.dirty = true;
  }

  onVisibilityChange(visible: boolean): void {
    if (visible) this.dirty = true;
  }

  onBindingsChange(
    meta: Readonly<Record<string, ResolvedSlotMeta | null>>,
  ): void {
    this.bindings = meta;
    this.dirty = true;
  }

  resize(widthCss: number, heightCss: number): void {
    if (!this.canvas) return;
    this.canvas.width = Math.max(160, Math.floor(widthCss));
    this.canvas.height = Math.max(80, Math.floor(heightCss * 0.55));
    this.dirty = true;
  }

  describeMapping(): readonly DriverMappingEntry[] {
    const aLabel = this.bindings.traceA?.sourceLabel ?? "Slot A (unbound)";
    const bLabel = this.bindings.traceB?.sourceLabel ?? "Slot B (unbound)";
    const mode =
      this.lastRelational?.alignmentMode ??
      this.lastSpectral?.alignmentMode ??
      "pending";
    const entries: DriverMappingEntry[] = [
      {
        id: "dual-inputs",
        line: `Inputs → A: ${aLabel} · B: ${bLabel} [${mode}]`,
        severity: "normal",
        compatibilityClass: "DIRECT",
        activeLayer: "mapping",
      },
      {
        id: "dual-spectral",
        line: `Spectral Delta → Signed PSD_B − PSD_A (${this.config.baselinePolicy}, distinct from PSD(B − A))`,
        severity: "normal",
        compatibilityClass: "DIRECT",
        activeLayer: "mapping",
      },
      {
        id: "dual-dyn-norm",
        line: "Dynamic Normalization → None (deferred in v1 per UD-01a; exact signed differences)",
        severity: "normal",
        compatibilityClass: "NO_DIRECT_EQUIVALENT",
        activeLayer: "mapping",
      },
    ];
    if (mode !== "shared_clock" && mode !== "pending") {
      entries.push({
        id: "dual-clock-gate",
        line:
          mode === "independent_streams"
            ? "Independent streams — residual, coherence & phase BLOCKED"
            : "Linked playback offset — coherence & phase BLOCKED (not shared_clock)",
        severity: "caveat",
        compatibilityClass: "NO_DIRECT_EQUIVALENT",
        activeLayer: "telemetry",
      });
    }
    entries.push({
      id: "dual-hw-gates",
      line: "Contact quality unverified (N14) · Clock uncalibrated (N13)",
      severity: "caveat",
      compatibilityClass: "NO_DIRECT_EQUIVALENT",
      activeLayer: "telemetry",
    });
    return entries;
  }

  dispose(): void {
    this.rootEl?.remove();
    this.rootEl = null;
    this.canvas = null;
    this.spectralEl = null;
    this.relationalEl = null;
    this.traceA.length = 0;
    this.traceB.length = 0;
    this.residual.length = 0;
  }

  private drawSeries(
    ctx: CanvasRenderingContext2D,
    values: readonly number[],
    color: string,
    w: number,
    h: number,
  ): void {
    if (values.length < 2) return;
    const scale = this.config.scaleUv;
    const mid = h / 2;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < values.length; i += 1) {
      const x = (i / (values.length - 1)) * w;
      const y = mid - Math.max(-1, Math.min(1, values[i] / scale)) * (h * 0.42);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  private paint(): void {
    if (this.spectralEl) {
      this.spectralEl.textContent = formatBandSummary(
        this.lastSpectral,
        this.config.spectralView,
      );
    }
    if (this.relationalEl) {
      this.relationalEl.textContent = formatRelationalSummary(
        this.lastRelational,
      );
    }
    if (!this.canvas) return;
    const ctx = this.canvas.getContext("2d");
    if (!ctx) return;
    const { width: w, height: h } = this.canvas;
    ctx.fillStyle = "#0e1518";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#2b3a40";
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();
    if (this.config.showTraceA) {
      this.drawSeries(ctx, this.traceA, "#2e7db8", w, h);
    }
    if (this.config.showTraceB) {
      this.drawSeries(ctx, this.traceB, "#c76e29", w, h);
    }
    if (this.config.showResidual) {
      this.drawSeries(ctx, this.residual, "#33c29c", w, h);
    }
  }
}

export const dualDeltaPlugin: VisualizationPluginDescriptor<DualDeltaConfig> = {
  pluginId: "scientific-dual-delta",
  pluginVersion: "1.0.0",
  contractVersion: 1,
  configSchemaVersion: 1,
  displayName: "06 Dual Delta (A vs B)",
  mode: "scientific",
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
  userInputSlots: [
    {
      slotId: "slotA",
      label: "Reference (A)",
      acceptedKinds: ["time_series"],
      acceptedUnits: ["uV"],
      channelArity: "single",
      required: true,
      quickCycleEligible: true,
    },
    {
      slotId: "slotB",
      label: "Target (B)",
      acceptedKinds: ["time_series"],
      acceptedUnits: ["uV"],
      channelArity: "single",
      required: true,
      quickCycleEligible: true,
    },
  ],
  deliverySlots: [
    { deliverySlotId: "traceA", acceptedKinds: ["time_series"] },
    { deliverySlotId: "traceB", acceptedKinds: ["time_series"] },
    { deliverySlotId: "residual", acceptedKinds: ["time_series"] },
    {
      deliverySlotId: "spectralDelta",
      acceptedKinds: ["signed_spectral_delta"],
    },
    {
      deliverySlotId: "relational",
      acceptedKinds: ["relational_metrics"],
    },
  ],
  configFields: DUAL_DELTA_CONFIG_FIELDS,
  defaultConfig: () => ({ ...DEFAULT_DUAL_DELTA_CONFIG }),
  validateConfig: validateDualDeltaConfig,
  resolveSubscriptions(
    userBindings: Readonly<Record<string, UserSlotBinding | null>>,
    config: DualDeltaConfig,
  ): readonly StreamSubscriptionRequest[] {
    const reqs: StreamSubscriptionRequest[] = [];
    const slotA = userBindings.slotA;
    const slotB = userBindings.slotB;
    if (slotA) {
      reqs.push({
        mode: "direct",
        subscriptionKey: "slot:traceA",
        deliverySlotId: "traceA",
        streamOutputKey: slotA.streamOutputKey,
        outputId: slotA.outputId,
        projection: slotA.projection,
      });
    }
    if (slotB) {
      reqs.push({
        mode: "direct",
        subscriptionKey: "slot:traceB",
        deliverySlotId: "traceB",
        streamOutputKey: slotB.streamOutputKey,
        outputId: slotB.outputId,
        projection: slotB.projection,
      });
    }
    if (slotA && slotB) {
      const inputBindings = {
        slotA: {
          streamOutputKey: slotA.streamOutputKey,
          outputId: slotA.outputId,
          projection: slotA.projection,
        },
        slotB: {
          streamOutputKey: slotB.streamOutputKey,
          outputId: slotB.outputId,
          projection: slotB.projection,
        },
      };
      const params = {
        sync_offset_us: config.syncOffsetUs,
        baseline_policy: config.baselinePolicy,
        correlation_window_samples: Number(config.correlationWindowSec) * 256,
      };
      const routes = [
        { outputId: "waveform_residual", deliverySlotId: "residual" },
        { outputId: "signed_spectral_delta", deliverySlotId: "spectralDelta" },
        { outputId: "relational_metrics", deliverySlotId: "relational" },
      ] as const;
      for (const route of routes) {
        reqs.push({
          mode: "transform",
          subscriptionKey: "tx:dual_delta",
          deliverySlotId: route.deliverySlotId,
          transformId: "dual_delta",
          transformVersion: "1.0.0",
          inputBindings,
          params,
          outputId: route.outputId,
        });
      }
    }
    return reqs;
  },
  createInstance(init) {
    return new DualDeltaRenderer(init.initialConfig);
  },
};
