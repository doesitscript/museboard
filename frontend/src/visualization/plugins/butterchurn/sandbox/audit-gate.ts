/**
 * Static and runtime preset compliance gate for W07 / W09 (Route A).
 *
 * Ensures un-audited presets or presets containing unadapted GLSL
 * sampler_noise_*, rand_frame, rand_preset, or time references never
 * silently run as EEG-driven sandboxes.
 */

import type {
  PresetAuditRecord,
  PresetStaticAuditResult,
  StockPresetRecord,
} from "./types";

interface TokenRule {
  readonly tokenName: string;
  readonly pattern: RegExp;
}

const STATIC_FORBIDDEN_RULES: readonly TokenRule[] = [
  { tokenName: "sampler_noise_*", pattern: /\bsampler_noise_\w+\b/ },
  { tokenName: "rand_frame", pattern: /\brand_frame\b/ },
  { tokenName: "rand_preset", pattern: /\brand_preset\b/ },
  { tokenName: "time", pattern: /\btime\b/ },
];

function readShaderText(
  preset: StockPresetRecord,
  key: "warp" | "comp",
): string {
  const val = preset[key];
  return typeof val === "string" ? val : "";
}

function findForbiddenTokens(combinedShader: string): readonly string[] {
  const found: string[] = [];
  for (const rule of STATIC_FORBIDDEN_RULES) {
    if (rule.pattern.test(combinedShader)) {
      found.push(rule.tokenName);
    }
  }
  return found;
}

export function auditPresetStatic(
  presetName: string,
  rawPreset: StockPresetRecord,
): PresetStaticAuditResult {
  const warpText = readShaderText(rawPreset, "warp");
  const compText = readShaderText(rawPreset, "comp");
  const forbiddenShaderTokens = findForbiddenTokens(`${warpText}\n${compText}`);
  return {
    presetName,
    hasCustomWarp: warpText.trim().length > 0,
    hasCustomComp: compText.trim().length > 0,
    forbiddenShaderTokens,
    shaderClean: forbiddenShaderTokens.length === 0,
  };
}

function assertBaseValsMuted(
  presetName: string,
  adapted: StockPresetRecord,
): void {
  const baseVals = adapted.baseVals as Record<string, unknown> | undefined;
  if (!baseVals || typeof baseVals !== "object") {
    throw new Error(
      `Adapted preset ${presetName} is missing baseVals compliance block.`,
    );
  }
  if (baseVals.warp !== 0) {
    throw new Error(
      `Adapted preset ${presetName} must set baseVals.warp = 0 (got ${String(baseVals.warp)}).`,
    );
  }
  if (baseVals.wave_a !== 0) {
    throw new Error(
      `Adapted preset ${presetName} must set baseVals.wave_a = 0 (got ${String(baseVals.wave_a)}).`,
    );
  }
}

export function assertCompliantAdaptedPreset(
  record: PresetAuditRecord,
  adaptedPreset: StockPresetRecord,
): PresetStaticAuditResult {
  if (record.disposition === "unsupported_excluded") {
    throw new Error(
      `Preset ${record.presetName} is marked unsupported_excluded and cannot run in the EEG sandbox.`,
    );
  }
  const audit = auditPresetStatic(record.presetName, adaptedPreset);
  if (!audit.shaderClean) {
    throw new Error(
      `Preset ${record.presetName} failed static shader gate: forbidden tokens [${audit.forbiddenShaderTokens.join(", ")}].`,
    );
  }
  assertBaseValsMuted(record.presetName, adaptedPreset);
  return audit;
}
