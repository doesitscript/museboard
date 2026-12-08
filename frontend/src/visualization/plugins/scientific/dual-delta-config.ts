/**
 * Configuration schema and validator for Plugin 06 (`scientific-dual-delta`).
 */

import type {
  ConfigFieldSpec,
  RelationalMetricsFrame,
  SignedSpectralDeltaFrame,
  SlotReadinessState,
} from "../../contracts";

export interface DualDeltaConfig extends Record<string, unknown> {
  readonly scaleUv: number;
  readonly deltaPMax: number;
  readonly spectralView: "diff_uv2" | "log2_ratio";
  readonly baselinePolicy:
    "paired_window" | "fixed_range_mean" | "live_window_vs_replay_window";
  readonly correlationWindowSec: "1" | "2" | "4";
  readonly showTraceA: boolean;
  readonly showTraceB: boolean;
  readonly showResidual: boolean;
  readonly syncOffsetUs: number;
}

export const DEFAULT_DUAL_DELTA_CONFIG: DualDeltaConfig = {
  scaleUv: 150,
  deltaPMax: 50,
  spectralView: "diff_uv2",
  baselinePolicy: "paired_window",
  correlationWindowSec: "1",
  showTraceA: true,
  showTraceB: true,
  showResidual: true,
  syncOffsetUs: 0,
};

function clampFinite(raw: unknown, fallback: number, lo: number, hi: number) {
  if (typeof raw !== "number" || !Number.isFinite(raw)) return fallback;
  return Math.min(hi, Math.max(lo, raw));
}

export function validateDualDeltaConfig(raw: unknown): DualDeltaConfig {
  const o =
    typeof raw === "object" && raw !== null
      ? (raw as Record<string, unknown>)
      : {};
  const spectralView =
    o.spectralView === "log2_ratio" ? "log2_ratio" : "diff_uv2";
  const baselinePolicy =
    o.baselinePolicy === "fixed_range_mean" ||
    o.baselinePolicy === "live_window_vs_replay_window"
      ? o.baselinePolicy
      : "paired_window";
  const correlationWindowSec =
    o.correlationWindowSec === "2" || o.correlationWindowSec === "4"
      ? o.correlationWindowSec
      : "1";
  return {
    scaleUv: clampFinite(o.scaleUv, 150, 25, 500),
    deltaPMax: clampFinite(o.deltaPMax, 50, 1, 500),
    spectralView,
    baselinePolicy,
    correlationWindowSec,
    showTraceA: o.showTraceA !== false,
    showTraceB: o.showTraceB !== false,
    showResidual: o.showResidual !== false,
    syncOffsetUs: Math.round(
      clampFinite(o.syncOffsetUs, 0, -60_000_000, 60_000_000),
    ),
  };
}

export const DUAL_DELTA_CONFIG_FIELDS: readonly ConfigFieldSpec[] = [
  {
    key: "scaleUv",
    label: "Amplitude Scale",
    type: "number",
    min: 25,
    max: 500,
    step: 5,
    unit: "µV",
  },
  {
    key: "deltaPMax",
    label: "Delta Power Range",
    type: "number",
    min: 1,
    max: 500,
    step: 5,
    unit: "µV²/Hz",
  },
  {
    key: "spectralView",
    label: "Spectral Delta View",
    type: "enum",
    options: [
      { value: "diff_uv2", label: "Signed Diff (µV²)" },
      { value: "log2_ratio", label: "Log2 Ratio" },
    ],
  },
  {
    key: "baselinePolicy",
    label: "Baseline Policy",
    type: "enum",
    options: [
      { value: "paired_window", label: "Paired Window" },
      { value: "fixed_range_mean", label: "Fixed Range Mean" },
      {
        value: "live_window_vs_replay_window",
        label: "Live vs Replay Window",
      },
    ],
  },
  {
    key: "correlationWindowSec",
    label: "Correlation Window",
    type: "enum",
    options: [
      { value: "1", label: "1 s (256)" },
      { value: "2", label: "2 s (512)" },
      { value: "4", label: "4 s (1024)" },
    ],
  },
  { key: "showTraceA", label: "Show Trace A", type: "boolean" },
  { key: "showTraceB", label: "Show Trace B", type: "boolean" },
  { key: "showResidual", label: "Show Residual (B − A)", type: "boolean" },
  {
    key: "syncOffsetUs",
    label: "Confirmed Sync Offset",
    type: "number",
    min: -60000000,
    max: 60000000,
    step: 1000,
    unit: "µs",
  },
];

const BAND_ORDER = ["delta", "theta", "alpha", "beta", "gamma"] as const;

export function formatBandSummary(
  frame: SignedSpectralDeltaFrame | null,
  view: "diff_uv2" | "log2_ratio",
  slotState: SlotReadinessState,
): string {
  if (!frame) {
    return slotState === "unbound" || slotState === "warming_up"
      ? "Spectral Delta (PSD_B − PSD_A): awaiting window"
      : `Spectral Delta (PSD_B − PSD_A): ${slotState}`;
  }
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

export function formatRelationalSummary(
  frame: RelationalMetricsFrame | null,
  residualState: SlotReadinessState,
): string {
  if (!frame) return `Relational: ${residualState} (awaiting aligned window)`;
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
  return `[${frame.alignmentMode}] ${rText} · ${cohText} · ${phaseText} · residual=${residualState}`;
}

function drawSpectralCurve(
  ctx: CanvasRenderingContext2D,
  deltaBins: readonly number[],
  maxVal: number,
  curveW: number,
  h: number,
): void {
  const mid = h / 2;
  ctx.strokeStyle = "#5ec4d6";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i < deltaBins.length; i += 1) {
    const x = (i / (deltaBins.length - 1)) * curveW;
    const norm = Math.max(-1, Math.min(1, deltaBins[i] / maxVal));
    const y = mid - norm * (h * 0.42);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function drawBandBars(
  ctx: CanvasRenderingContext2D,
  source: Readonly<Record<string, number | null>> | null | undefined,
  bandScale: number,
  bounds: { readonly barsX: number; readonly w: number; readonly h: number },
): void {
  const { barsX, w, h } = bounds;
  const mid = h / 2;
  const barsW = Math.max(40, w - barsX - 6);
  const barStep = barsW / BAND_ORDER.length;
  for (let i = 0; i < BAND_ORDER.length; i += 1) {
    const val = source?.[BAND_ORDER[i]];
    if (typeof val !== "number" || !Number.isFinite(val)) continue;
    const norm = Math.max(-1, Math.min(1, val / bandScale));
    const barH = Math.abs(norm) * (h * 0.42);
    const x = barsX + i * barStep + 2;
    const bw = Math.max(4, barStep - 4);
    ctx.fillStyle = norm >= 0 ? "#e07a3f" : "#3a8fd4";
    ctx.fillRect(x, norm >= 0 ? mid - barH : mid, bw, Math.max(1, barH));
  }
}

export function drawSignedSpectralChart(
  ctx: CanvasRenderingContext2D,
  frame: SignedSpectralDeltaFrame | null,
  config: DualDeltaConfig,
  w: number,
  h: number,
): void {
  ctx.fillStyle = "#0b1215";
  ctx.fillRect(0, 0, w, h);
  const mid = h / 2;
  ctx.strokeStyle = "#33474f";
  ctx.beginPath();
  ctx.moveTo(0, mid);
  ctx.lineTo(w, mid);
  ctx.stroke();
  if (frame?.status !== "valid") return;

  const curveW = Math.floor(w * 0.62);
  const maxVal = Math.max(1, config.deltaPMax);
  if ((frame.psdDeltaUv2PerHz?.length ?? 0) >= 2 && frame.psdDeltaUv2PerHz) {
    drawSpectralCurve(ctx, frame.psdDeltaUv2PerHz, maxVal, curveW, h);
  }
  const source =
    config.spectralView === "log2_ratio"
      ? frame.bandLog2Ratio
      : frame.bandDeltaUv2;
  const bandScale = config.spectralView === "log2_ratio" ? 4.0 : maxVal;
  drawBandBars(ctx, source, bandScale, { barsX: curveW + 10, w, h });
}
