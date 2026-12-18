/**
 * Config validation and target property equations for the Route A sandbox engine.
 * Extracted from engine.ts to keep every module focused and under ESLint limits.
 */

import { clampNumber } from "./features";
import {
  MIG049_CONTRACT,
  MIG085_CENTROID_CONTRACT,
  SMASHING_FRACTALS_CONTRACT,
  STAR_ORNAMENT_CONTRACT,
  TRUE_VISIONARY_CONTRACT,
  WILD_VORT_CONTRACT,
} from "./registry";
import type {
  ArchetypePresetProperties,
  ColorPaletteMode,
  Mig085Properties,
  SandboxEngineConfig,
  SandboxFeatureVector,
  SandboxMappingContract,
  SandboxProperties,
  StarOrnamentProperties,
} from "./types";

export const DEFAULT_ENGINE_CONFIG: SandboxEngineConfig = {
  vRefUv: 50.0,
  deadbandUv: 0.25,
  phaseGain: 1.0,
  colorPaletteMode: "default",
};

function validateNumberField(
  val: unknown,
  fallback: number,
  bounds: { readonly name: string; readonly min: number; readonly max: number },
): number {
  if (val === undefined) return fallback;
  if (typeof val !== "number" || !Number.isFinite(val)) {
    throw new Error(`Invalid config.${bounds.name}: expected finite number`);
  }
  if (val < bounds.min || val > bounds.max) {
    throw new Error(
      `Invalid config.${bounds.name}: expected [${String(bounds.min)}, ${String(bounds.max)}], got ${String(val)}`,
    );
  }
  return val;
}

export function validateEngineConfig(
  raw: Partial<SandboxEngineConfig> | undefined,
  base: SandboxEngineConfig = DEFAULT_ENGINE_CONFIG,
): SandboxEngineConfig {
  if (!raw) return { ...base };
  const vRefUv = validateNumberField(raw.vRefUv, base.vRefUv, {
    name: "vRefUv",
    min: 10,
    max: 500,
  });
  const deadbandUv = validateNumberField(raw.deadbandUv, base.deadbandUv, {
    name: "deadbandUv",
    min: 0,
    max: 5,
  });
  const phaseGain = validateNumberField(raw.phaseGain, base.phaseGain, {
    name: "phaseGain",
    min: 0,
    max: 10,
  });
  const rawMode: unknown = raw.colorPaletteMode ?? base.colorPaletteMode;
  if (rawMode !== "default" && rawMode !== "inverted") {
    throw new Error(`Invalid config.colorPaletteMode: ${String(rawMode)}`);
  }
  return {
    vRefUv,
    deadbandUv,
    phaseGain,
    colorPaletteMode: rawMode,
  };
}

function isArchetypeMapping(mappingId: string): boolean {
  return (
    mappingId === WILD_VORT_CONTRACT.mappingId ||
    mappingId === MIG049_CONTRACT.mappingId ||
    mappingId === TRUE_VISIONARY_CONTRACT.mappingId ||
    mappingId === SMASHING_FRACTALS_CONTRACT.mappingId
  );
}

function createInitialArchetypeProperties(
  contract: SandboxMappingContract,
): ArchetypePresetProperties {
  return {
    phase: 0,
    primaryRad:
      contract.mappingId === WILD_VORT_CONTRACT.mappingId ? 0.45 : 0.24,
    secondaryRad: 0.16,
    shiftX: 0,
    shiftY: 0,
    vertexRot: 0,
    vertexZoomDelta: 0,
    zoom: contract.zoomBase,
    winding: 6.283,
    r1: 0.22,
    g1: 0.22 * 0.85,
    b1: 0.22,
    r2: 0.22 * 0.8,
    g2: 0.22 * 0.9,
    b2: 0.22,
  };
}

export function createInitialProperties(
  contract: SandboxMappingContract,
): SandboxProperties {
  if (isArchetypeMapping(contract.mappingId)) {
    return createInitialArchetypeProperties(contract);
  }
  if (contract.mappingId === STAR_ORNAMENT_CONTRACT.mappingId) {
    return {
      orbitAngle: 0,
      shapeRad: 0.14,
      orbitRadius: 0.08,
      satRad: 0.05,
      centerShiftX: 0,
      centerShiftY: 0,
      vertexRot: 0,
      vertexZoomDelta: 0,
      borderAlpha: 0,
      r1: 0.22,
      g1: 0.22 * 0.85,
      b1: 0.22,
      r2: 0.22 * 0.8,
      g2: 0.22 * 0.9,
      b2: 0.22,
    };
  }
  if (contract.mappingId === MIG085_CENTROID_CONTRACT.mappingId) {
    return {
      q1: 0,
      q8: 0,
      zoom: contract.zoomBase,
      t1: 0.16,
      t2: 0.16 * 0.8,
      t3: 0.16,
      t4: 0.16 * 0.7,
      t5: 0.16 * 0.85,
      t6: 0.16 * 0.95,
    };
  }
  return {
    q1: 0,
    q8: 0,
    zoom: contract.zoomBase,
    t1: 0.18,
    t2: 0.18 * 0.85,
    t3: 0.18,
    t4: 0.18 * 0.75,
    t5: 0.18 * 0.9,
    t6: 0.18 * 0.95,
  };
}

function computeMigRmsColors(
  rmsNorm: number,
  meanNorm: number,
  mode: ColorPaletteMode,
): Pick<Mig085Properties, "t1" | "t2" | "t3" | "t4" | "t5" | "t6"> {
  const baseLight = 0.18 + 0.72 * rmsNorm;
  const warmShift = 0.3 * meanNorm;
  const c1 = clampNumber(baseLight + warmShift, 0.08, 1);
  const c2 = clampNumber(baseLight * 0.85, 0.08, 1);
  const c3 = clampNumber(baseLight - warmShift, 0.08, 1);
  const c4 = clampNumber(baseLight * 0.75 + 0.5 * warmShift, 0.08, 1);
  const c5 = clampNumber(baseLight * 0.9, 0.08, 1);
  const c6 = clampNumber(baseLight * 0.95 - 0.5 * warmShift, 0.08, 1);
  if (mode === "inverted") {
    return { t1: c3, t2: c2, t3: c1, t4: c6, t5: c5, t6: c4 };
  }
  return { t1: c1, t2: c2, t3: c3, t4: c4, t5: c5, t6: c6 };
}

function computeMigCentroidColors(
  alphaBandNorm: number,
  gatedCentroidNorm: number,
  spectralValid: boolean,
  mode: ColorPaletteMode,
): Pick<Mig085Properties, "t1" | "t2" | "t3" | "t4" | "t5" | "t6"> {
  const baseLight = 0.16 + 0.74 * alphaBandNorm;
  const tilt = spectralValid ? 0.34 * (gatedCentroidNorm - 0.5) : 0;
  const c1 = clampNumber(baseLight + tilt, 0.08, 1);
  const c2 = clampNumber(baseLight * 0.8, 0.08, 1);
  const c3 = clampNumber(baseLight - tilt, 0.08, 1);
  const c4 = clampNumber(baseLight * 0.7 + 0.5 * tilt, 0.08, 1);
  const c5 = clampNumber(baseLight * 0.85, 0.08, 1);
  const c6 = clampNumber(baseLight * 0.95 - 0.5 * tilt, 0.08, 1);
  if (mode === "inverted") {
    return { t1: c3, t2: c2, t3: c1, t4: c6, t5: c5, t6: c4 };
  }
  return { t1: c1, t2: c2, t3: c3, t4: c4, t5: c5, t6: c6 };
}

function computeStarColors(
  rmsNorm: number,
  meanNorm: number,
  mode: ColorPaletteMode,
): Pick<StarOrnamentProperties, "r1" | "g1" | "b1" | "r2" | "g2" | "b2"> {
  const baseLight = 0.22 + 0.72 * rmsNorm;
  const warmShift = 0.28 * meanNorm;
  const r1 = clampNumber(baseLight + warmShift, 0.08, 1);
  const g1 = clampNumber(baseLight * 0.85, 0.08, 1);
  const b1 = clampNumber(baseLight - warmShift, 0.08, 1);
  const r2 = clampNumber(baseLight * 0.8 + 0.4 * warmShift, 0.08, 1);
  const g2 = clampNumber(baseLight * 0.9, 0.08, 1);
  const b2 = clampNumber(baseLight - 0.4 * warmShift, 0.08, 1);
  if (mode === "inverted") {
    return { r1: b1, g1, b1: r1, r2: b2, g2, b2: r2 };
  }
  return { r1, g1, b1, r2, g2, b2 };
}

function computeCentroidEnergyGate(
  spectralTotalPowerUv2: number,
  contract: SandboxMappingContract,
): number {
  return clampNumber(
    Math.max(0, spectralTotalPowerUv2 - contract.spectralPowerFloorUv2) /
      contract.spectralEnergyScaleUv2,
    0,
    1,
  );
}

function computeArchetypeProperties(opts: {
  readonly features: SandboxFeatureVector;
  readonly prevProperties: ArchetypePresetProperties;
  readonly config: SandboxEngineConfig;
  readonly contract: SandboxMappingContract;
}): ArchetypePresetProperties {
  const { features, prevProperties, config, contract } = opts;
  const phase =
    contract.q1Decay * prevProperties.phase +
    contract.q1Gain * features.rmsNorm * config.phaseGain;
  const dir = config.colorPaletteMode === "inverted" ? -1 : 1;
  const colors = computeStarColors(
    features.rmsNorm,
    features.meanNorm,
    config.colorPaletteMode,
  );
  if (contract.mappingId === WILD_VORT_CONTRACT.mappingId) {
    return {
      phase,
      primaryRad: 0.45 + 0.9 * features.rmsNorm,
      secondaryRad: 0.2 + 0.4 * features.centroidNorm,
      shiftX: 0.14 * features.meanNorm,
      shiftY: 0.16 * features.centroidNorm,
      vertexRot: 0.25 * features.rmsNorm * dir,
      vertexZoomDelta: contract.zoomScale * features.rmsNorm,
      zoom: contract.zoomBase + contract.zoomScale * features.rmsNorm,
      winding: 3.0,
      ...colors,
    };
  }
  if (contract.mappingId === MIG049_CONTRACT.mappingId) {
    return {
      phase,
      primaryRad: 0.28 + 0.48 * features.alphaBandNorm,
      secondaryRad: 0.16 + 0.34 * features.rmsNorm,
      shiftX: 0.12 * features.meanNorm,
      shiftY: 0.12 * features.alphaBandNorm,
      vertexRot: 0.08 * features.rmsNorm * dir,
      vertexZoomDelta: 0,
      zoom: contract.zoomBase - contract.zoomScale * features.alphaBandNorm,
      winding: 1.0,
      ...colors,
    };
  }
  if (contract.mappingId === TRUE_VISIONARY_CONTRACT.mappingId) {
    return {
      phase,
      primaryRad: 0.1 + 0.28 * features.rmsNorm,
      secondaryRad: 0.08 + 0.2 * features.centroidNorm,
      shiftX: 0.1 * features.meanNorm,
      shiftY: 0.1 * features.centroidNorm,
      vertexRot: 0.14 * features.rmsNorm * dir,
      vertexZoomDelta: contract.zoomScale * features.rmsNorm,
      zoom: contract.zoomBase,
      winding: 6.283 * (1 + 3 * features.centroidNorm),
      ...colors,
    };
  }
  return {
    phase,
    primaryRad: 0.24 + 0.68 * features.rmsNorm,
    secondaryRad: 0.14 + 0.42 * features.rmsNorm,
    shiftX: 0.18 * features.meanNorm,
    shiftY: 0.12 * features.centroidNorm,
    vertexRot: 0.1 * features.rmsNorm * dir,
    vertexZoomDelta: 0,
    zoom: contract.zoomBase - contract.zoomScale * features.rmsNorm,
    winding: 1.0,
    ...colors,
  };
}

export function computeTargetProperties(opts: {
  readonly features: SandboxFeatureVector;
  readonly prevProperties: SandboxProperties;
  readonly config: SandboxEngineConfig;
  readonly contract: SandboxMappingContract;
}): SandboxProperties {
  const { features, prevProperties, config, contract } = opts;
  if (isArchetypeMapping(contract.mappingId)) {
    return computeArchetypeProperties({
      features,
      prevProperties: prevProperties as ArchetypePresetProperties,
      config,
      contract,
    });
  }
  if (contract.mappingId === STAR_ORNAMENT_CONTRACT.mappingId) {
    const prevAngle = (prevProperties as StarOrnamentProperties).orbitAngle;
    const orbitAngle =
      contract.q1Decay * prevAngle +
      contract.q1Gain * features.rmsNorm * config.phaseGain;
    return {
      orbitAngle,
      shapeRad: 0.14 + 0.62 * features.rmsNorm,
      orbitRadius: 0.08 + 0.26 * features.rmsNorm,
      satRad: 0.05 + 0.2 * features.rmsNorm,
      centerShiftX: 0.22 * features.meanNorm,
      centerShiftY: 0.18 * features.centroidNorm,
      vertexRot:
        0.16 *
        features.rmsNorm *
        (config.colorPaletteMode === "inverted" ? -1 : 1),
      vertexZoomDelta: contract.zoomScale * features.rmsNorm,
      borderAlpha: features.rmsNorm >= 0.35 ? 0.9 : 0,
      ...computeStarColors(
        features.rmsNorm,
        features.meanNorm,
        config.colorPaletteMode,
      ),
    };
  }

  if (contract.mappingId === MIG085_CENTROID_CONTRACT.mappingId) {
    const prevQ1 = (prevProperties as Mig085Properties).q1;
    const energyGate = computeCentroidEnergyGate(
      features.spectralTotalPowerUv2,
      contract,
    );
    const q1 =
      contract.q1Decay * prevQ1 +
      contract.q1Gain * features.centroidNorm * energyGate * config.phaseGain;
    const q8 =
      features.spectralValid &&
      energyGate >= 0.25 &&
      features.centroidNorm >= 0.5
        ? 1
        : 0;
    const zoom =
      contract.zoomBase - contract.zoomScale * features.alphaBandNorm;
    return {
      q1,
      q8,
      zoom,
      ...computeMigCentroidColors(
        features.alphaBandNorm,
        features.centroidNorm * energyGate,
        features.spectralValid,
        config.colorPaletteMode,
      ),
    };
  }

  const prevQ1 = (prevProperties as Mig085Properties).q1;
  const q1 =
    contract.q1Decay * prevQ1 +
    contract.q1Gain * features.rmsNorm * config.phaseGain;
  const zoom = contract.zoomBase - contract.zoomScale * features.rmsNorm;
  return {
    q1,
    q8: 0,
    zoom,
    ...computeMigRmsColors(
      features.rmsNorm,
      features.meanNorm,
      config.colorPaletteMode,
    ),
  };
}

export function recomputeStaticProperties(opts: {
  readonly features: SandboxFeatureVector;
  readonly currentProperties: SandboxProperties;
  readonly config: SandboxEngineConfig;
  readonly contract: SandboxMappingContract;
}): SandboxProperties {
  const { features, currentProperties, config, contract } = opts;
  if (isArchetypeMapping(contract.mappingId)) {
    const cur = currentProperties as ArchetypePresetProperties;
    const dir = config.colorPaletteMode === "inverted" ? -1 : 1;
    return {
      ...cur,
      vertexRot: Math.abs(cur.vertexRot) * dir,
      ...computeStarColors(
        features.rmsNorm,
        features.meanNorm,
        config.colorPaletteMode,
      ),
    };
  }
  if (contract.mappingId === STAR_ORNAMENT_CONTRACT.mappingId) {
    const cur = currentProperties as StarOrnamentProperties;
    return {
      ...cur,
      vertexRot:
        0.16 *
        features.rmsNorm *
        (config.colorPaletteMode === "inverted" ? -1 : 1),
      ...computeStarColors(
        features.rmsNorm,
        features.meanNorm,
        config.colorPaletteMode,
      ),
    };
  }
  const cur = currentProperties as Mig085Properties;
  if (contract.mappingId === MIG085_CENTROID_CONTRACT.mappingId) {
    const energyGate = computeCentroidEnergyGate(
      features.spectralTotalPowerUv2,
      contract,
    );
    return {
      ...cur,
      ...computeMigCentroidColors(
        features.alphaBandNorm,
        features.centroidNorm * energyGate,
        features.spectralValid,
        config.colorPaletteMode,
      ),
    };
  }
  return {
    ...cur,
    ...computeMigRmsColors(
      features.rmsNorm,
      features.meanNorm,
      config.colorPaletteMode,
    ),
  };
}
