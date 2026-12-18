/**
 * Schema, config validation, and colormaps for Plugin 04 (Spectrogram).
 */

import type { ConfigFieldSpec } from "../../contracts";

export interface SpectrogramConfig extends Record<string, unknown> {
  readonly windowSamples: string;
  readonly hopSamples: string;
  readonly detrend: string;
  readonly scaleMode: string;
  readonly signedScaleMode: string;
  readonly minDb: number;
  readonly maxDb: number;
  readonly pMax: number;
}

export const DEFAULT_SPEC_CONFIG: SpectrogramConfig = {
  windowSamples: "512",
  hopSamples: "64",
  detrend: "constant",
  scaleMode: "db",
  signedScaleMode: "symlog",
  minDb: -30,
  maxDb: 30,
  pMax: 50,
};

function pickEnum(
  raw: unknown,
  allowed: readonly string[],
  fallback: string,
): string {
  return typeof raw === "string" && allowed.includes(raw) ? raw : fallback;
}

function clampFinite(
  raw: unknown,
  min: number,
  max: number,
  fallback: number,
): number {
  if (typeof raw !== "number" || !Number.isFinite(raw)) return fallback;
  return Math.min(max, Math.max(min, raw));
}

export function validateSpecConfig(raw: unknown): SpectrogramConfig {
  const o =
    typeof raw === "object" && raw !== null
      ? (raw as Record<string, unknown>)
      : {};
  const minDb = clampFinite(o.minDb, -80, 0, -30);
  const rawMax = clampFinite(o.maxDb, -20, 80, 30);
  return {
    windowSamples: pickEnum(
      o.windowSamples,
      ["256", "512", "1024"],
      DEFAULT_SPEC_CONFIG.windowSamples,
    ),
    hopSamples: pickEnum(
      o.hopSamples,
      ["16", "32", "64"],
      DEFAULT_SPEC_CONFIG.hopSamples,
    ),
    detrend: pickEnum(o.detrend, ["constant", "none"], "constant"),
    scaleMode: pickEnum(o.scaleMode, ["db", "linear"], "db"),
    signedScaleMode: pickEnum(
      o.signedScaleMode,
      ["symlog", "linear_signed"],
      "symlog",
    ),
    minDb,
    maxDb: rawMax > minDb ? rawMax : minDb + 10,
    pMax: clampFinite(o.pMax, 1, 500, 50),
  };
}

export function sequentialColor(t: number): [number, number, number] {
  const v = Math.min(1, Math.max(0, t));
  return [
    Math.round(20 + 225 * Math.pow(v, 1.5)),
    Math.round(32 + 195 * Math.sin(v * Math.PI * 0.78)),
    Math.round(62 + 140 * (1 - Math.abs(v - 0.35))),
  ];
}

export function divergingColor(signed: number): [number, number, number] {
  const v = Math.min(1, Math.max(-1, signed));
  if (v >= 0) {
    return [
      245,
      Math.round(245 * (1 - v * 0.78)),
      Math.round(245 * (1 - v * 0.85)),
    ];
  }
  const a = -v;
  return [
    Math.round(245 * (1 - a * 0.82)),
    Math.round(245 * (1 - a * 0.45)),
    245,
  ];
}

export const SPECTROGRAM_CONFIG_FIELDS: readonly ConfigFieldSpec[] = [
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
    key: "scaleMode",
    label: "Nonneg Power Scale",
    type: "enum",
    options: [
      { value: "db", label: "Calibrated dB" },
      { value: "linear", label: "Linear µV²/Hz" },
    ],
  },
  {
    key: "signedScaleMode",
    label: "Signed Delta Scale",
    type: "enum",
    options: [
      { value: "symlog", label: "Clamped Symlog" },
      { value: "linear_signed", label: "Linear Signed" },
    ],
  },
  {
    key: "minDb",
    label: "Min dB",
    type: "number",
    min: -80,
    max: 0,
    step: 5,
    unit: "dB",
  },
  {
    key: "maxDb",
    label: "Max dB",
    type: "number",
    min: -20,
    max: 80,
    step: 5,
    unit: "dB",
  },
  {
    key: "pMax",
    label: "Linear / Delta Max",
    type: "number",
    min: 1,
    max: 500,
    step: 5,
    unit: "µV²/Hz",
  },
];
