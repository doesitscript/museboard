/**
 * Reproducible W09 100-preset static audit for `butterchurn-presets@2.4.7`.
 *
 * Inspects warp/comp GLSL tokens (sampler_noise_*, rand_frame, rand_preset, time),
 * init_eqs/frame_eqs/pixel_eqs, waves[0..3], shapes[0..3], and baseVals across all
 * 100 installed stock presets and emits machine-readable `CATALOG-AUDIT.json`
 * matching the W06 §3.2 disposition taxonomy:
 *   - compliant_closure_adapted
 *   - shader_adapted_with_provenance
 *   - unsupported_excluded
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import butterchurnPresets from "butterchurn-presets";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "../..");
const DEFAULT_OUT = path.join(
  REPO_ROOT,
  "docs/plans/2026-12-16--doe-104-butterchurn-eeg-mappings/CATALOG-AUDIT.json",
);

const STATIC_FORBIDDEN_RULES = [
  { tokenName: "sampler_noise_*", pattern: /\bsampler_noise_\w+\b/ },
  { tokenName: "rand_frame", pattern: /\brand_frame\b/ },
  { tokenName: "rand_preset", pattern: /\brand_preset\b/ },
  { tokenName: "time", pattern: /\btime\b/ },
];

export const AUTHORED_COMPLIANT_PRESETS = {
  _Mig_085: {
    disposition: "compliant_closure_adapted",
    archetype: "custom_waves_plus_custom_shaders",
    mappingIds: [
      "mig085_r02_rms_r01_mean_v1",
      "mig085_r05_centroid_r03_band_v1",
    ],
    retainedControls: [
      "q1",
      "q8",
      "zoom",
      "waves[0..1] point_eqs 3D ribbon geometry, colors & alpha mode",
      "warp/comp feedback shaders",
    ],
    mutedInfluences: [
      "baseVals.warp=0",
      "baseVals.wave_a=0",
      "blendTime=0",
      "neutral 128 audioLevels",
    ],
  },
  "Zylot - Star Ornament": {
    disposition: "compliant_closure_adapted",
    archetype: "custom_shapes_plus_pixel_eqs_default_shaders",
    mappingIds: ["star_ornament_r02_orbit_r01_shift_v1"],
    retainedControls: [
      "shapes[0] x/y/rad/ang/a/a2/border_a/RGB",
      "shapes[1..3] orbit/rad/RGB",
      "pixel_eqs zoom & rot",
    ],
    mutedInfluences: [
      "baseVals.warp=0",
      "baseVals.wave_a=0",
      "blendTime=0",
      "neutral 128 audioLevels",
      "stock bass/treb/Math.sin(time) closures replaced",
    ],
  },
  "Goody - The Wild Vort": {
    disposition: "compliant_closure_adapted",
    archetype: "mirrored_vortex_shaders_plus_shape_and_angular_pixel_eqs",
    mappingIds: ["wild_vort_r02_twist_r05_centroid_v1"],
    retainedControls: [
      "shapes[0] 20-sided textured additive core x/y/rad/ang/RGB",
      "pixel_eqs angular vortex rot(ang, q1)",
      "zoom & mirrored warp/comp feedback shaders",
    ],
    mutedInfluences: [
      "baseVals.warp=0",
      "baseVals.wave_a=0",
      "blendTime=0",
      "neutral 128 audioLevels",
      "stock pixel_eqs time/mid_att replaced with host phase",
    ],
  },
  _Mig_049: {
    disposition: "compliant_closure_adapted",
    archetype: "painterly_blur_shaders_plus_three_shapes",
    mappingIds: ["mig049_r02_rms_r03_alpha_bloom_v1"],
    retainedControls: [
      "shapes[0..1] textured feedback polygons rad/ang/x/y/RGB",
      "shapes[2] central core polygon rad/ang/RGB",
      "zoom/rot & custom warp/comp blur-edge shaders",
    ],
    mutedInfluences: [
      "baseVals.warp=0",
      "baseVals.wave_a=0",
      "blendTime=0",
      "neutral 128 audioLevels",
      "stock bass_att/treb/time closures replaced",
    ],
  },
  "Zylot - True Visionary (Final Mix)": {
    disposition: "compliant_closure_adapted",
    archetype: "custom_wave_plus_radial_pixel_eqs_and_custom_shaders",
    mappingIds: ["true_visionary_r02_spiral_r05_winding_v1"],
    retainedControls: [
      "waves[0] parametric spiral point_eqs x/y/RGB/a",
      "pixel_eqs radial zoom & rot",
      "custom warp/comp feedback shaders",
    ],
    mutedInfluences: [
      "baseVals.warp=0",
      "baseVals.wave_a=0",
      "blendTime=0",
      "neutral 128 audioLevels",
      "stock bass/treb/time wave & pixel_eqs replaced",
    ],
  },
  "Flexi - smashing fractals [acid etching mix]": {
    disposition: "compliant_closure_adapted",
    archetype: "acid_etching_shaders_plus_concentric_shapes",
    mappingIds: ["smashing_fractals_r02_rings_r01_tint_v1"],
    retainedControls: [
      "shapes[0..2] concentric 100-sided additive rings rad/ang/x/y/RGB",
      "zoom & custom blur-gradient acid-etching warp/comp shaders",
    ],
    mutedInfluences: [
      "baseVals.warp=0",
      "baseVals.wave_a=0",
      "blendTime=0",
      "neutral 128 audioLevels",
      "stock bass/treb/fps closures replaced",
    ],
  },
};

function scanTokens(text) {
  const found = [];
  for (const rule of STATIC_FORBIDDEN_RULES) {
    if (rule.pattern.test(text)) {
      found.push(rule.tokenName);
    }
  }
  return found;
}

export function buildCatalogAudit() {
  const presets = butterchurnPresets.getPresets();
  const names = Object.keys(presets).sort();
  const entries = [];

  for (const presetName of names) {
    const raw = presets[presetName];
    const warpText = typeof raw.warp === "string" ? raw.warp : "";
    const compText = typeof raw.comp === "string" ? raw.comp : "";
    const warpTokens = scanTokens(warpText);
    const compTokens = scanTokens(compText);
    const forbiddenShaderTokens = [
      ...new Set([...warpTokens, ...compTokens]),
    ].sort();
    const shaderClean = forbiddenShaderTokens.length === 0;

    const waves = Array.isArray(raw.waves) ? raw.waves : [];
    const shapes = Array.isArray(raw.shapes) ? raw.shapes : [];
    const enabledWaves = waves.filter(
      (w) => w?.baseVals?.enabled !== undefined && w.baseVals.enabled !== 0,
    );
    const enabledShapes = shapes.filter(
      (s) => s?.baseVals?.enabled !== undefined && s.baseVals.enabled !== 0,
    );
    const hasCustomWavePointEqs = enabledWaves.some(
      (w) => typeof w.point_eqs_str === "string" && w.point_eqs_str.trim().length > 0,
    );
    const hasPixelEqs =
      typeof raw.pixel_eqs_str === "string" && raw.pixel_eqs_str.trim().length > 0;
    const hasInitEqs =
      typeof raw.init_eqs_str === "string" && raw.init_eqs_str.trim().length > 0;
    const hasFrameEqs =
      typeof raw.frame_eqs_str === "string" && raw.frame_eqs_str.trim().length > 0;

    const authored = AUTHORED_COMPLIANT_PRESETS[presetName] ?? null;
    if (authored && !shaderClean) {
      throw new Error(
        `Authored preset ${presetName} unexpectedly contains forbidden shader tokens: ${forbiddenShaderTokens.join(", ")}`,
      );
    }

    let disposition;
    let exclusionCategory = null;
    let reason;
    let retainedControls = [];
    let mutedInfluences = [];
    let mappingIds = [];
    let archetype = null;

    if (authored) {
      disposition = authored.disposition;
      archetype = authored.archetype;
      mappingIds = authored.mappingIds;
      retainedControls = authored.retainedControls;
      mutedInfluences = authored.mutedInfluences;
      reason =
        "Zero forbidden GLSL tokens in warp/comp; authored Route A closure adapter passes audit-gate.ts.";
    } else if (!shaderClean) {
      disposition = "unsupported_excluded";
      exclusionCategory = "shader_noise_rand_or_time";
      reason = `Unadapted GLSL warp/comp shader contains forbidden token(s): ${forbiddenShaderTokens.join(", ")}.`;
    } else {
      disposition = "unsupported_excluded";
      exclusionCategory = "clean_shader_unadapted_equations";
      reason =
        "Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded.";
    }

    entries.push({
      presetName,
      disposition,
      exclusionCategory,
      archetype,
      mappingIds,
      shaderClean,
      hasCustomWarp: warpText.trim().length > 0,
      hasCustomComp: compText.trim().length > 0,
      forbiddenShaderTokens,
      warpForbiddenTokens: warpTokens,
      compForbiddenTokens: compTokens,
      enabledWaveCount: enabledWaves.length,
      hasCustomWavePointEqs,
      enabledShapeCount: enabledShapes.length,
      hasInitEqs,
      hasFrameEqs,
      hasPixelEqs,
      baseValsSummary: {
        warp: raw.baseVals?.warp ?? null,
        wave_a: raw.baseVals?.wave_a ?? null,
        decay: raw.baseVals?.decay ?? null,
        zoom: raw.baseVals?.zoom ?? null,
        rot: raw.baseVals?.rot ?? null,
      },
      retainedControls,
      mutedInfluences,
      reason,
    });
  }

  const summary = {
    totalPresets: entries.length,
    cleanShaderPresets: entries.filter((e) => e.shaderClean).length,
    shaderBlockedPresets: entries.filter((e) => !e.shaderClean).length,
    byDisposition: {
      compliant_closure_adapted: entries.filter(
        (e) => e.disposition === "compliant_closure_adapted",
      ).length,
      shader_adapted_with_provenance: entries.filter(
        (e) => e.disposition === "shader_adapted_with_provenance",
      ).length,
      unsupported_excluded: entries.filter(
        (e) => e.disposition === "unsupported_excluded",
      ).length,
    },
    excludedBreakdown: {
      shader_noise_rand_or_time: entries.filter(
        (e) => e.exclusionCategory === "shader_noise_rand_or_time",
      ).length,
      clean_shader_unadapted_equations: entries.filter(
        (e) => e.exclusionCategory === "clean_shader_unadapted_equations",
      ).length,
    },
  };

  return {
    schemaVersion: "1.0.0",
    presetPackage: "butterchurn-presets@2.4.7",
    engineVersion: "butterchurn@2.6.7",
    auditRules: STATIC_FORBIDDEN_RULES.map((r) => r.tokenName),
    summary,
    presets: entries,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const outIdx = args.indexOf("--out");
  const outPath =
    outIdx >= 0 && args[outIdx + 1] ? path.resolve(args[outIdx + 1]) : DEFAULT_OUT;
  const report = buildCatalogAudit();
  fs.writeFileSync(outPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");
  console.log(JSON.stringify(report.summary, null, 2));
}
