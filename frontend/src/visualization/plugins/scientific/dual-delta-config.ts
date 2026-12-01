/**
 * Configuration schema and validator for Plugin 06 (`scientific-dual-delta`).
 */

import type { ConfigFieldSpec } from "../../contracts";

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
