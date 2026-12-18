/**
 * Audited preset & authored mapping registry for MuseBoard's Route A Butterchurn
 * sandbox (W07 / W08). Only presets passing audit-gate.ts are exposed.
 */

import {
  buildAdaptedMig049Preset,
  buildAdaptedSmashingFractalsPreset,
  buildAdaptedTrueVisionaryPreset,
  buildAdaptedWildVortPreset,
} from "./adapters/archetype-adapters";
import { buildAdaptedMig085Preset } from "./adapters/mig085";
import { buildAdaptedStarOrnamentPreset } from "./adapters/star-ornament";
import { assertCompliantAdaptedPreset } from "./audit-gate";
import type {
  ArchetypePresetProperties,
  Mig085Properties,
  PresetAuditRecord,
  SandboxMappingContract,
  SandboxProperties,
  StarOrnamentProperties,
  StockPresetRecord,
} from "./types";

export const DEFAULT_AUDITED_PRESET_NAME = "_Mig_085";
export const DEFAULT_MAPPING_ID = "mig085_r02_rms_r01_mean_v1";

export const MIG085_RMS_CONTRACT: SandboxMappingContract = {
  mappingSchemaVersion: "1.0.0",
  mappingId: "mig085_r02_rms_r01_mean_v1",
  displayLabel: "R02 AC RMS Twist + R01 Mean Glow",
  presetName: "_Mig_085",
  summaryFormula:
    "q1[k] = 0.90*q1[k-1] + 0.60*rmsNorm*phaseGain; zoom = 0.992 - 0.020*rmsNorm; t1..t6 = light(rmsNorm) ± 0.30*meanNorm",
  windowSamples: 64,
  hopSamples: 64,
  defaultSampleRateHz: 256,
  defaultDeadbandUv: 0.25,
  defaultVRefUv: 50.0,
  spectralPowerFloorUv2: 1.0,
  spectralEnergyScaleUv2: 100.0,
  bandPowerRefUv2: 500.0,
  q1Decay: 0.9,
  q1Gain: 0.6,
  zoomBase: 0.992,
  zoomScale: 0.02,
  gapTimestampFactor: 1.5,
  defaultGapTimeoutMs: 500,
  propertyKeys: ["q1", "q8", "zoom", "t1", "t2", "t3", "t4", "t5", "t6"],
};

export const MIG085_CENTROID_CONTRACT: SandboxMappingContract = {
  mappingSchemaVersion: "1.0.0",
  mappingId: "mig085_r05_centroid_r03_band_v1",
  displayLabel: "R05 Spectral Centroid Twist + R03 Alpha Zoom",
  presetName: "_Mig_085",
  summaryFormula:
    "q1[k] = 0.85*q1[k-1] + 0.80*centroidNorm*energyGate*phaseGain; q8 = (centroidNorm>=0.5 && energyGate>=0.25)?1:0; zoom = 0.994 - 0.030*alphaBandNorm",
  windowSamples: 64,
  hopSamples: 64,
  defaultSampleRateHz: 256,
  defaultDeadbandUv: 0.25,
  defaultVRefUv: 50.0,
  spectralPowerFloorUv2: 1.0,
  spectralEnergyScaleUv2: 100.0,
  bandPowerRefUv2: 500.0,
  q1Decay: 0.85,
  q1Gain: 0.8,
  zoomBase: 0.994,
  zoomScale: 0.03,
  gapTimestampFactor: 1.5,
  defaultGapTimeoutMs: 500,
  propertyKeys: ["q1", "q8", "zoom", "t1", "t2", "t3", "t4", "t5", "t6"],
};

export const STAR_ORNAMENT_CONTRACT: SandboxMappingContract = {
  mappingSchemaVersion: "1.0.0",
  mappingId: "star_ornament_r02_orbit_r01_shift_v1",
  displayLabel: "R02 Orbit + R01/R05 Shift & Pixel Warp",
  presetName: "Zylot - Star Ornament",
  summaryFormula:
    "orbitAngle[k] = 0.90*orbitAngle[k-1] + 0.55*rmsNorm*phaseGain; shapeRad = 0.14+0.62*rmsNorm; centerShift = (0.22*meanNorm, 0.18*centroidNorm); pixel zoom/rot from rmsNorm",
  windowSamples: 64,
  hopSamples: 64,
  defaultSampleRateHz: 256,
  defaultDeadbandUv: 0.25,
  defaultVRefUv: 50.0,
  spectralPowerFloorUv2: 1.0,
  spectralEnergyScaleUv2: 100.0,
  bandPowerRefUv2: 500.0,
  q1Decay: 0.9,
  q1Gain: 0.55,
  zoomBase: 1.0,
  zoomScale: 0.06,
  gapTimestampFactor: 1.5,
  defaultGapTimeoutMs: 500,
  propertyKeys: [
    "orbitAngle",
    "shapeRad",
    "orbitRadius",
    "satRad",
    "centerShiftX",
    "centerShiftY",
    "vertexRot",
    "vertexZoomDelta",
    "borderAlpha",
    "r1",
    "g1",
    "b1",
    "r2",
    "g2",
    "b2",
  ],
};

const ARCHETYPE_PROPERTY_KEYS = [
  "phase",
  "primaryRad",
  "secondaryRad",
  "shiftX",
  "shiftY",
  "vertexRot",
  "vertexZoomDelta",
  "zoom",
  "winding",
  "r1",
  "g1",
  "b1",
  "r2",
  "g2",
  "b2",
] as const;

export const WILD_VORT_CONTRACT: SandboxMappingContract = {
  mappingSchemaVersion: "1.0.0",
  mappingId: "wild_vort_r02_twist_r05_centroid_v1",
  displayLabel: "R02 Vortex Twist + R05 Centroid Core",
  presetName: "Goody - The Wild Vort",
  summaryFormula:
    "phase[k] = 0.88*phase[k-1] + 0.65*rmsNorm*phaseGain; pixel rot = (0.25*rmsNorm)*sin(3*ang + phase); shapeRad = 0.45+0.90*rmsNorm; shiftY = 0.16*centroidNorm",
  windowSamples: 64,
  hopSamples: 64,
  defaultSampleRateHz: 256,
  defaultDeadbandUv: 0.25,
  defaultVRefUv: 50.0,
  spectralPowerFloorUv2: 1.0,
  spectralEnergyScaleUv2: 100.0,
  bandPowerRefUv2: 500.0,
  q1Decay: 0.88,
  q1Gain: 0.65,
  zoomBase: 0.96,
  zoomScale: 0.04,
  gapTimestampFactor: 1.5,
  defaultGapTimeoutMs: 500,
  propertyKeys: ARCHETYPE_PROPERTY_KEYS,
};

export const MIG049_CONTRACT: SandboxMappingContract = {
  mappingSchemaVersion: "1.0.0",
  mappingId: "mig049_r02_rms_r03_alpha_bloom_v1",
  displayLabel: "R02 RMS Polygons + R03 Alpha Bloom",
  presetName: "_Mig_049",
  summaryFormula:
    "phase[k] = 0.90*phase[k-1] + 0.50*rmsNorm*phaseGain; primaryRad = 0.28+0.48*alphaBandNorm; secondaryRad = 0.16+0.34*rmsNorm; zoom = 1.01 - 0.025*alphaBandNorm",
  windowSamples: 64,
  hopSamples: 64,
  defaultSampleRateHz: 256,
  defaultDeadbandUv: 0.25,
  defaultVRefUv: 50.0,
  spectralPowerFloorUv2: 1.0,
  spectralEnergyScaleUv2: 100.0,
  bandPowerRefUv2: 500.0,
  q1Decay: 0.9,
  q1Gain: 0.5,
  zoomBase: 1.01,
  zoomScale: 0.025,
  gapTimestampFactor: 1.5,
  defaultGapTimeoutMs: 500,
  propertyKeys: ARCHETYPE_PROPERTY_KEYS,
};

export const TRUE_VISIONARY_CONTRACT: SandboxMappingContract = {
  mappingSchemaVersion: "1.0.0",
  mappingId: "true_visionary_r02_spiral_r05_winding_v1",
  displayLabel: "R02 Spiral Radius + R05 Centroid Winding",
  presetName: "Zylot - True Visionary (Final Mix)",
  summaryFormula:
    "phase[k] = 0.86*phase[k-1] + 0.70*rmsNorm*phaseGain; wave radius = 0.10+0.28*rmsNorm; winding = 6.283*(1+3*centroidNorm); pixel zoom = 1+0.04*rmsNorm*rad",
  windowSamples: 64,
  hopSamples: 64,
  defaultSampleRateHz: 256,
  defaultDeadbandUv: 0.25,
  defaultVRefUv: 50.0,
  spectralPowerFloorUv2: 1.0,
  spectralEnergyScaleUv2: 100.0,
  bandPowerRefUv2: 500.0,
  q1Decay: 0.86,
  q1Gain: 0.7,
  zoomBase: 0.996,
  zoomScale: 0.04,
  gapTimestampFactor: 1.5,
  defaultGapTimeoutMs: 500,
  propertyKeys: ARCHETYPE_PROPERTY_KEYS,
};

export const SMASHING_FRACTALS_CONTRACT: SandboxMappingContract = {
  mappingSchemaVersion: "1.0.0",
  mappingId: "smashing_fractals_r02_rings_r01_tint_v1",
  displayLabel: "R02 Concentric Rings + R01 Mean Tint",
  presetName: "Flexi - smashing fractals [acid etching mix]",
  summaryFormula:
    "phase[k] = 0.90*phase[k-1] + 0.52*rmsNorm*phaseGain; rings rad = (0.35, 0.72, 1.0)*(0.24+0.68*rmsNorm); shiftX = 0.18*meanNorm; zoom = 0.995 - 0.02*rmsNorm",
  windowSamples: 64,
  hopSamples: 64,
  defaultSampleRateHz: 256,
  defaultDeadbandUv: 0.25,
  defaultVRefUv: 50.0,
  spectralPowerFloorUv2: 1.0,
  spectralEnergyScaleUv2: 100.0,
  bandPowerRefUv2: 500.0,
  q1Decay: 0.9,
  q1Gain: 0.52,
  zoomBase: 0.995,
  zoomScale: 0.02,
  gapTimestampFactor: 1.5,
  defaultGapTimeoutMs: 500,
  propertyKeys: ARCHETYPE_PROPERTY_KEYS,
};

export const SANDBOX_MAPPINGS: Readonly<
  Record<string, SandboxMappingContract>
> = {
  [MIG085_RMS_CONTRACT.mappingId]: MIG085_RMS_CONTRACT,
  [MIG085_CENTROID_CONTRACT.mappingId]: MIG085_CENTROID_CONTRACT,
  [STAR_ORNAMENT_CONTRACT.mappingId]: STAR_ORNAMENT_CONTRACT,
  [WILD_VORT_CONTRACT.mappingId]: WILD_VORT_CONTRACT,
  [MIG049_CONTRACT.mappingId]: MIG049_CONTRACT,
  [TRUE_VISIONARY_CONTRACT.mappingId]: TRUE_VISIONARY_CONTRACT,
  [SMASHING_FRACTALS_CONTRACT.mappingId]: SMASHING_FRACTALS_CONTRACT,
};

export const AUDITED_PRESETS: Readonly<Record<string, PresetAuditRecord>> = {
  _Mig_085: {
    presetName: "_Mig_085",
    presetPackage: "butterchurn-presets@2.4.7",
    engineVersion: "butterchurn@2.6.7",
    disposition: "compliant_closure_adapted",
    controlAccessRoute: "public_api_loadPreset_js_closures",
    structuralSummary:
      "2 custom waves, custom warp/comp GLSL shaders, no pixel_eqs",
    defaultMappingId: MIG085_RMS_CONTRACT.mappingId,
    allowedMappingIds: [
      MIG085_RMS_CONTRACT.mappingId,
      MIG085_CENTROID_CONTRACT.mappingId,
    ],
    retainedControls: [
      "q1",
      "q8",
      "zoom",
      "waves[0..1] colors & alpha mode",
      "warp/comp feedback shaders",
    ],
    mutedInfluences: [
      "baseVals.warp=0",
      "baseVals.wave_a=0",
      "blendTime=0",
      "neutral 128 audioLevels",
    ],
    notes: "Audited noise/rand/time-free custom shaders (Cycles 001-005).",
  },
  "Zylot - Star Ornament": {
    presetName: "Zylot - Star Ornament",
    presetPackage: "butterchurn-presets@2.4.7",
    engineVersion: "butterchurn@2.6.7",
    disposition: "compliant_closure_adapted",
    controlAccessRoute: "public_api_loadPreset_js_closures",
    structuralSummary:
      "4 custom shapes (1 star + 3 textured satellites), per-vertex pixel_eqs, default warp/comp",
    defaultMappingId: STAR_ORNAMENT_CONTRACT.mappingId,
    allowedMappingIds: [STAR_ORNAMENT_CONTRACT.mappingId],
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
    notes: "Audited default warp/comp shaders (Cycle 005).",
  },
  "Goody - The Wild Vort": {
    presetName: "Goody - The Wild Vort",
    presetPackage: "butterchurn-presets@2.4.7",
    engineVersion: "butterchurn@2.6.7",
    disposition: "compliant_closure_adapted",
    controlAccessRoute: "public_api_loadPreset_js_closures",
    structuralSummary:
      "Mirrored custom warp/comp vortex shaders, 1 textured 20-sided additive shape, angular pixel_eqs",
    defaultMappingId: WILD_VORT_CONTRACT.mappingId,
    allowedMappingIds: [WILD_VORT_CONTRACT.mappingId],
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
    notes: "Audited noise/rand/time-free mirrored vortex shaders (W09).",
  },
  _Mig_049: {
    presetName: "_Mig_049",
    presetPackage: "butterchurn-presets@2.4.7",
    engineVersion: "butterchurn@2.6.7",
    disposition: "compliant_closure_adapted",
    controlAccessRoute: "public_api_loadPreset_js_closures",
    structuralSummary:
      "Painterly blur-edge custom warp/comp shaders, 3 custom shapes (2 textured + 1 core), no pixel_eqs",
    defaultMappingId: MIG049_CONTRACT.mappingId,
    allowedMappingIds: [MIG049_CONTRACT.mappingId],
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
    notes: "Audited noise/rand/time-free custom shaders (W09).",
  },
  "Zylot - True Visionary (Final Mix)": {
    presetName: "Zylot - True Visionary (Final Mix)",
    presetPackage: "butterchurn-presets@2.4.7",
    engineVersion: "butterchurn@2.6.7",
    disposition: "compliant_closure_adapted",
    controlAccessRoute: "public_api_loadPreset_js_closures",
    structuralSummary:
      "Custom warp/comp shaders, 1 custom parametric spiral wave (point_eqs), radial pixel_eqs",
    defaultMappingId: TRUE_VISIONARY_CONTRACT.mappingId,
    allowedMappingIds: [TRUE_VISIONARY_CONTRACT.mappingId],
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
    notes: "Audited noise/rand/time-free custom shaders + spiral wave (W09).",
  },
  "Flexi - smashing fractals [acid etching mix]": {
    presetName: "Flexi - smashing fractals [acid etching mix]",
    presetPackage: "butterchurn-presets@2.4.7",
    engineVersion: "butterchurn@2.6.7",
    disposition: "compliant_closure_adapted",
    controlAccessRoute: "public_api_loadPreset_js_closures",
    structuralSummary:
      "Acid-etching blur-gradient custom warp/comp shaders, 3 concentric 100-sided additive shapes, no pixel_eqs",
    defaultMappingId: SMASHING_FRACTALS_CONTRACT.mappingId,
    allowedMappingIds: [SMASHING_FRACTALS_CONTRACT.mappingId],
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
    notes: "Audited noise/rand/time-free acid-etching shaders (W09).",
  },
};

export const AUDITED_PRESET_NAMES: readonly string[] =
  Object.keys(AUDITED_PRESETS);

export function getAuditedPresetRecord(
  presetName: string,
): PresetAuditRecord | null {
  return Object.prototype.hasOwnProperty.call(AUDITED_PRESETS, presetName)
    ? AUDITED_PRESETS[presetName]
    : null;
}

export function isAuditedPreset(presetName: string): boolean {
  return getAuditedPresetRecord(presetName) !== null;
}

export function getMappingsForPreset(
  presetName: string,
): readonly SandboxMappingContract[] {
  const rec = getAuditedPresetRecord(presetName);
  if (!rec) return [];
  return rec.allowedMappingIds.map((id) => SANDBOX_MAPPINGS[id]);
}

export function getMappingContract(mappingId: string): SandboxMappingContract {
  if (!Object.prototype.hasOwnProperty.call(SANDBOX_MAPPINGS, mappingId)) {
    throw new Error(`Unsupported mappingId: ${mappingId}`);
  }
  return SANDBOX_MAPPINGS[mappingId];
}

export function resolveMappingForPreset(
  presetName: string,
  requestedMappingId?: string,
): SandboxMappingContract {
  const rec = getAuditedPresetRecord(presetName);
  if (!rec) {
    throw new Error(
      `Preset ${presetName} is not in the audited sandbox registry.`,
    );
  }
  if (
    requestedMappingId &&
    rec.allowedMappingIds.includes(requestedMappingId)
  ) {
    return getMappingContract(requestedMappingId);
  }
  return getMappingContract(rec.defaultMappingId);
}

function adaptPresetByName(
  presetName: string,
  raw: StockPresetRecord,
  getCurrentProps: () => SandboxProperties,
): StockPresetRecord {
  const getArch = () => getCurrentProps() as ArchetypePresetProperties;
  switch (presetName) {
    case "Zylot - Star Ornament":
      return buildAdaptedStarOrnamentPreset(
        raw,
        () => getCurrentProps() as StarOrnamentProperties,
      );
    case "Goody - The Wild Vort":
      return buildAdaptedWildVortPreset(raw, getArch);
    case "_Mig_049":
      return buildAdaptedMig049Preset(raw, getArch);
    case "Zylot - True Visionary (Final Mix)":
      return buildAdaptedTrueVisionaryPreset(raw, getArch);
    case "Flexi - smashing fractals [acid etching mix]":
      return buildAdaptedSmashingFractalsPreset(raw, getArch);
    default:
      return buildAdaptedMig085Preset(
        raw,
        () => getCurrentProps() as Mig085Properties,
      );
  }
}

export function buildCompliantPreset(
  presetName: string,
  rawPresets: Readonly<Record<string, StockPresetRecord>>,
  getCurrentProps: () => SandboxProperties,
): StockPresetRecord {
  const rec = getAuditedPresetRecord(presetName);
  if (!rec) {
    throw new Error(`Unsupported/un-audited Butterchurn preset: ${presetName}`);
  }
  const raw = rawPresets[presetName] as StockPresetRecord | undefined;
  if (!raw) {
    throw new Error(`Stock preset missing from bundle: ${presetName}`);
  }
  const adapted = adaptPresetByName(presetName, raw, getCurrentProps);
  assertCompliantAdaptedPreset(rec, adapted);
  return adapted;
}
