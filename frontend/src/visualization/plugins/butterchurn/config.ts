/**
 * Configuration schema, validation, truthful read-only capabilities, and
 * single-line ⓘ mapping disclosures for Plugin 02 (Butterchurn Presets, UD-01a).
 */

import type {
  ConfigFieldSpec,
  DriverMappingEntry,
  RendererCapabilities,
  ResolvedSlotMeta,
} from "../../contracts";

export interface ButterchurnConfig extends Record<string, unknown> {
  readonly vRefUv: number;
  readonly detrendConstant: boolean;
  readonly blendSeconds: number;
  readonly maxFps: "60" | "30" | "15";
  readonly presetName: string;
}

export const DEFAULT_BUTTERCHURN_CONFIG: ButterchurnConfig = {
  vRefUv: 100,
  detrendConstant: true,
  blendSeconds: 1.5,
  maxFps: "60",
  presetName: "",
};

export const BUTTERCHURN_CONFIG_FIELDS: readonly ConfigFieldSpec[] = [
  {
    key: "vRefUv",
    label: "Fixed Scale V_ref",
    type: "number",
    min: 10,
    max: 500,
    step: 10,
    unit: "µV",
  },
  {
    key: "detrendConstant",
    label: "Constant Detrend",
    type: "boolean",
  },
  {
    key: "blendSeconds",
    label: "Preset Blend",
    type: "number",
    min: 0,
    max: 5,
    step: 0.5,
    unit: "s",
  },
  {
    key: "maxFps",
    label: "Max FPS",
    type: "enum",
    options: [
      { value: "60", label: "60 fps" },
      { value: "30", label: "30 fps" },
      { value: "15", label: "15 fps" },
    ],
  },
];

export const BUTTERCHURN_CAPABILITIES: RendererCapabilities = {
  gpuContextKind: "webgl2",
  gpuContextsRequired: 1,
  supportsFixedScaling: true,
  supportsDetrend: true,
  supportsDynamicNormalizationToggle: false,
  supportsSmoothingToggle: false,
  supportsPresetCatalog: true,
  supportsSeed: false,
  engineInternalEffects: [
    "Stock engine AGC (longAvg) & smoothing active (butterchurn@2.6.7 — read-only, cannot be disabled)",
    "Stock internal FFT uses audio-bucket splits (verify true Hz in Scientific PSD or Spectrogram)",
    "Unseeded Math.random() & FPS-estimated clock (supportsSeed: false — exploratory visuals are not seed-reproducible)",
  ],
};

function clampFinite(
  val: unknown,
  fallback: number,
  min: number,
  max: number,
): number {
  if (typeof val !== "number" || !Number.isFinite(val)) return fallback;
  return Math.min(max, Math.max(min, val));
}

export function validateButterchurnConfig(raw: unknown): ButterchurnConfig {
  const o =
    typeof raw === "object" && raw !== null
      ? (raw as Record<string, unknown>)
      : {};
  const maxFps =
    o.maxFps === "60" || o.maxFps === "30" || o.maxFps === "15"
      ? o.maxFps
      : DEFAULT_BUTTERCHURN_CONFIG.maxFps;
  return {
    vRefUv: clampFinite(o.vRefUv, DEFAULT_BUTTERCHURN_CONFIG.vRefUv, 10, 500),
    detrendConstant:
      typeof o.detrendConstant === "boolean"
        ? o.detrendConstant
        : DEFAULT_BUTTERCHURN_CONFIG.detrendConstant,
    blendSeconds: clampFinite(
      o.blendSeconds,
      DEFAULT_BUTTERCHURN_CONFIG.blendSeconds,
      0,
      5,
    ),
    maxFps,
    presetName:
      typeof o.presetName === "string"
        ? o.presetName
        : DEFAULT_BUTTERCHURN_CONFIG.presetName,
  };
}

function slotChannelName(
  meta: ResolvedSlotMeta | null | undefined,
  fallback: string,
): string {
  if (!meta) return fallback;
  return meta.projection.channels === "ALL"
    ? "ALL"
    : meta.projection.channels.join(",");
}

export function describeButterchurnMapping(
  config: ButterchurnConfig,
  bindings: Readonly<Record<string, ResolvedSlotMeta | null>>,
  clippedSamples: number,
): readonly DriverMappingEntry[] {
  const leftCh = slotChannelName(bindings.left, "AF7");
  const rightCh = slotChannelName(bindings.right, "AF8");
  const detrend = config.detrendConstant ? "ON" : "OFF";
  return [
    {
      id: "bc-input",
      line: `Left / Right Input → ${leftCh} & ${rightCh} (1,024-sample µV ÷ ${String(config.vRefUv)} µV fixed, Detrend ${detrend}, ${String(clippedSamples)} clips)`,
      severity: "normal",
      compatibilityClass: "MECHANICAL",
      activeLayer: "mapping",
    },
    {
      id: "bc-playback",
      line: `Playback → Active stepping stopped cleanly on pause (max ${config.maxFps} fps)`,
      severity: "normal",
      compatibilityClass: "ENGINE_INTERNAL",
      activeLayer: "mapping",
    },
    {
      id: "bc-agc",
      line: "Stock engine AGC (longAvg) & smoothing always active — conceals µV amplitude ratios",
      severity: "caveat",
      compatibilityClass: "NO_DIRECT_EQUIVALENT",
      activeLayer: "engine_internal",
    },
    {
      id: "bc-fft",
      line: "Stock internal FFT uses audio-bucket splits — verify true Hz in PSD or Spectrogram",
      severity: "caveat",
      compatibilityClass: "MECHANICAL",
      activeLayer: "engine_internal",
    },
    {
      id: "bc-random",
      line: "Unseeded Math.random() & FPS-estimated clock — exploratory visuals are not seed-reproducible",
      severity: "caveat",
      compatibilityClass: "ENGINE_INTERNAL",
      activeLayer: "engine_internal",
    },
    {
      id: "bc-quant",
      line: "8-bit waveform quantization (0..255, ±0.5 LSB) — use Scientific panes for exact µV",
      severity: "caveat",
      compatibilityClass: "MECHANICAL",
      activeLayer: "mapping",
    },
    {
      id: "bc-gates",
      line: "Contact quality unverified (N14) · Sample-relative clock uncalibrated (N13)",
      severity: "caveat",
      compatibilityClass: "NO_DIRECT_EQUIVALENT",
      activeLayer: "telemetry",
    },
  ];
}
