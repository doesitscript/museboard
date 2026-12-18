/**
 * Capability: Isolated Butterchurn EEG preset-sandbox proof (DOE-104 / DOE-102).
 * See docs/CAPABILITY-MAP.md and experiments/README.md.
 * Pure source-time/event-driven mapping core supporting:
 *  - _Mig_085 Mapping A (mig085_r02_rms_r01_mean_v1)
 *  - _Mig_085 Mapping B (mig085_r05_centroid_r03_band_v1)
 *  - Zylot - Star Ornament (star_ornament_r02_orbit_r01_shift_v1)
 * Exploratory synthetic mappings only; no physiological or contact claims.
 */

const SHARED_TOLERANCES = Object.freeze({
  numericalMaxAbsDiff: 1e-12,
  imageReplayMapeMax: 0.5,
  imageReplayMaxChannelDiff: 2,
  imageReplayFractionGt2Max: 0.001,
  imageGapAndTickMapeMax: 0.0,
  positiveControlMapeMin: 5.0,
  positiveControlCentroidShiftPxMin: 2.0,
  smallVariationMaxRatioToPositive: 0.5,
});

const SHARED_CONFIG_BOUNDS = Object.freeze({
  phaseGainMin: 0.0,
  phaseGainMax: 10.0,
  colorPaletteModes: Object.freeze(["default", "inverted"]),
});

const BASE_FEATURE_KEYS = Object.freeze([
  "meanUv",
  "acRmsUv",
  "effectiveRmsUv",
  "rmsNorm",
  "effectiveMeanUv",
  "meanNorm",
]);

const SPECTRAL_FEATURE_KEYS = Object.freeze([
  ...BASE_FEATURE_KEYS,
  "alphaBandPowerUv2",
  "alphaBandNorm",
  "betaBandPowerUv2",
  "betaBandNorm",
  "spectralTotalPowerUv2",
  "centroidNorm",
]);

export const MAPPING_CONTRACT = Object.freeze({
  schemaVersion: "1.0.0",
  mappingId: "mig085_r02_rms_r01_mean_v1",
  presetName: "_Mig_085",
  presetPackage: "butterchurn-presets@2.4.7",
  engineVersion: "butterchurn@2.6.7",
  channelId: "AF7",
  units: "uV",
  sampleRateHz: 256,
  windowSamples: 64,
  hopSamples: 64,
  deadbandUv: 0.25,
  vRefUv: 50.0,
  q1Decay: 0.9,
  q1Gain: 0.6,
  zoomBase: 0.992,
  zoomScale: 0.02,
  gapTimestampFactor: 1.5,
  defaultGapTimeoutMs: 500,
  horizonSec: 10.0,
  horizonSteps: 40,
  warmupSteps: 1,
  checkpoints: [1, 4, 10, 20, 40],
  propertyKeys: Object.freeze(["q1", "zoom", "t1", "t2", "t3", "t4", "t5", "t6"]),
  featureKeys: BASE_FEATURE_KEYS,
  configBounds: SHARED_CONFIG_BOUNDS,
  tolerances: SHARED_TOLERANCES,
});

export const MIG085_CENTROID_CONTRACT = Object.freeze({
  schemaVersion: "1.0.0",
  mappingId: "mig085_r05_centroid_r03_band_v1",
  presetName: "_Mig_085",
  presetPackage: "butterchurn-presets@2.4.7",
  engineVersion: "butterchurn@2.6.7",
  channelId: "AF7",
  units: "uV",
  sampleRateHz: 256,
  windowSamples: 64,
  hopSamples: 64,
  deadbandUv: 0.25,
  vRefUv: 50.0,
  spectralPowerFloorUv2: 1.0,
  spectralEnergyScaleUv2: 100.0,
  bandPowerRefUv2: 500.0,
  q1Decay: 0.85,
  q1Gain: 0.8,
  zoomBase: 0.994,
  zoomScale: 0.03,
  gapTimestampFactor: 1.5,
  defaultGapTimeoutMs: 500,
  horizonSec: 10.0,
  horizonSteps: 40,
  warmupSteps: 1,
  checkpoints: [1, 4, 10, 20, 40],
  propertyKeys: Object.freeze(["q1", "q8", "zoom", "t1", "t2", "t3", "t4", "t5", "t6"]),
  featureKeys: SPECTRAL_FEATURE_KEYS,
  configBounds: SHARED_CONFIG_BOUNDS,
  tolerances: SHARED_TOLERANCES,
});

export const STAR_ORNAMENT_CONTRACT = Object.freeze({
  schemaVersion: "1.0.0",
  mappingId: "star_ornament_r02_orbit_r01_shift_v1",
  presetName: "Zylot - Star Ornament",
  presetPackage: "butterchurn-presets@2.4.7",
  engineVersion: "butterchurn@2.6.7",
  channelId: "AF7",
  units: "uV",
  sampleRateHz: 256,
  windowSamples: 64,
  hopSamples: 64,
  deadbandUv: 0.25,
  vRefUv: 50.0,
  spectralPowerFloorUv2: 1.0,
  bandPowerRefUv2: 500.0,
  q1Decay: 0.9,
  q1Gain: 0.55,
  zoomBase: 1.0,
  zoomScale: 0.06,
  gapTimestampFactor: 1.5,
  defaultGapTimeoutMs: 500,
  horizonSec: 10.0,
  horizonSteps: 40,
  warmupSteps: 1,
  checkpoints: [1, 4, 10, 20, 40],
  propertyKeys: Object.freeze([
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
  ]),
  featureKeys: SPECTRAL_FEATURE_KEYS,
  configBounds: SHARED_CONFIG_BOUNDS,
  tolerances: SHARED_TOLERANCES,
});

export const MAPPING_REGISTRY = Object.freeze({
  [MAPPING_CONTRACT.mappingId]: MAPPING_CONTRACT,
  [MIG085_CENTROID_CONTRACT.mappingId]: MIG085_CENTROID_CONTRACT,
  [STAR_ORNAMENT_CONTRACT.mappingId]: STAR_ORNAMENT_CONTRACT,
});

export function getMappingContract(mappingId) {
  if (typeof mappingId !== "string" || !Object.prototype.hasOwnProperty.call(MAPPING_REGISTRY, mappingId)) {
    throw new Error(`Unsupported mappingId: ${String(mappingId)}`);
  }
  return MAPPING_REGISTRY[mappingId];
}

export const DEFAULT_CONFIG = Object.freeze({
  phaseGain: 1.0,
  colorPaletteMode: "default",
});

export function clamp(value, min, max) {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

export function validateAndNormalizeConfig(
  inputConfig,
  baseConfig = DEFAULT_CONFIG,
  contract = MAPPING_CONTRACT,
) {
  const bounds = contract.configBounds ?? SHARED_CONFIG_BOUNDS;
  if (inputConfig === undefined || inputConfig === null) {
    return {
      phaseGain: baseConfig.phaseGain,
      colorPaletteMode: baseConfig.colorPaletteMode,
    };
  }
  if (typeof inputConfig !== "object" || Array.isArray(inputConfig)) {
    throw new Error("Config must be a plain object");
  }

  let phaseGain = baseConfig.phaseGain;
  if (Object.prototype.hasOwnProperty.call(inputConfig, "phaseGain") && inputConfig.phaseGain !== undefined) {
    if (
      typeof inputConfig.phaseGain !== "number" ||
      !Number.isFinite(inputConfig.phaseGain) ||
      inputConfig.phaseGain < bounds.phaseGainMin ||
      inputConfig.phaseGain > bounds.phaseGainMax
    ) {
      throw new Error(
        `Invalid config.phaseGain: expected finite number in [${bounds.phaseGainMin}, ${bounds.phaseGainMax}], got ${String(inputConfig.phaseGain)}`,
      );
    }
    phaseGain = inputConfig.phaseGain;
  }

  let colorPaletteMode = baseConfig.colorPaletteMode;
  if (
    Object.prototype.hasOwnProperty.call(inputConfig, "colorPaletteMode") &&
    inputConfig.colorPaletteMode !== undefined
  ) {
    if (!bounds.colorPaletteModes.includes(inputConfig.colorPaletteMode)) {
      throw new Error(
        `Invalid config.colorPaletteMode: expected one of ${bounds.colorPaletteModes.join(", ")}, got ${String(inputConfig.colorPaletteMode)}`,
      );
    }
    colorPaletteMode = inputConfig.colorPaletteMode;
  }

  return { phaseGain, colorPaletteMode };
}

export function createInitialProperties(contract = MAPPING_CONTRACT) {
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
    zoom: contract.zoomBase,
    t1: 0.18,
    t2: 0.18 * 0.85,
    t3: 0.18,
    t4: 0.18 * 0.75,
    t5: 0.18 * 0.9,
    t6: 0.18 * 0.95,
  };
}

export function createInitialState(config = DEFAULT_CONFIG, contract = MAPPING_CONTRACT) {
  const validatedConfig = validateAndNormalizeConfig(config, DEFAULT_CONFIG, contract);
  return {
    stepIndex: 0,
    eventIndex: 0,
    signalRenderCount: 0,
    lastSourceTimeSec: null,
    lastWindowRange: null,
    inGap: false,
    status: "waiting_for_first_input",
    mappingId: contract.mappingId,
    presetName: contract.presetName,
    config: validatedConfig,
    lastFeatures: null,
    properties: createInitialProperties(contract),
  };
}

// Precompute 64-point Hann taper & DFT trig tables for deterministic shared spectral features
const HANN_WINDOW_64 = new Float64Array(64);
let hannSum64 = 0;
for (let n = 0; n < 64; n += 1) {
  const w = 0.5 * (1 - Math.cos((2 * Math.PI * n) / 63));
  HANN_WINDOW_64[n] = w;
  hannSum64 += w;
}

export function computeHannSpectralFeatures(
  samples,
  meanUv,
  sampleRateHz = 256,
  spectralFloorUv2 = 1.0,
  bandRefUv2 = 500.0,
) {
  const n = samples.length;
  const df = sampleRateHz / n; // 4 Hz per bin for N=64, fs=256
  const maxBin = 16; // 4..64 Hz
  let alphaBandPowerUv2 = 0;
  let betaBandPowerUv2 = 0;
  let spectralTotalPowerUv2 = 0;
  let weightedFreqSum = 0;

  for (let k = 1; k <= maxBin; k += 1) {
    let re = 0;
    let im = 0;
    const baseAngle = (2 * Math.PI * k) / n;
    for (let i = 0; i < n; i += 1) {
      const wVal = (samples[i] - meanUv) * (n === 64 ? HANN_WINDOW_64[i] : 1);
      const angle = baseAngle * i;
      re += wVal * Math.cos(angle);
      im -= wVal * Math.sin(angle);
    }
    const normSum = n === 64 ? hannSum64 : n;
    const powerUv2 = (2 * (re * re + im * im)) / (normSum * normSum);
    const freqHz = k * df;
    spectralTotalPowerUv2 += powerUv2;
    weightedFreqSum += freqHz * powerUv2;
    if (freqHz >= 8 && freqHz <= 12) {
      alphaBandPowerUv2 += powerUv2;
    }
    if (freqHz >= 16 && freqHz <= 32) {
      betaBandPowerUv2 += powerUv2;
    }
  }

  const spectralValid = spectralTotalPowerUv2 >= spectralFloorUv2;
  const spectralCentroidHz = spectralValid ? weightedFreqSum / spectralTotalPowerUv2 : null;
  const centroidNorm = spectralValid ? clamp((spectralCentroidHz - 8.0) / 24.0, 0, 1) : 0;
  const alphaBandNorm = clamp(Math.max(0, alphaBandPowerUv2 - spectralFloorUv2) / bandRefUv2, 0, 1);
  const betaBandNorm = clamp(Math.max(0, betaBandPowerUv2 - spectralFloorUv2) / bandRefUv2, 0, 1);

  return {
    alphaBandPowerUv2,
    alphaBandNorm,
    betaBandPowerUv2,
    betaBandNorm,
    spectralTotalPowerUv2,
    spectralValid,
    spectralCentroidHz,
    centroidNorm,
  };
}

export function computeWindowFeatures(samples, contract = MAPPING_CONTRACT) {
  const n = samples.length;
  if (n !== contract.windowSamples) {
    throw new Error(`Expected ${contract.windowSamples} samples, got ${n}`);
  }
  let sum = 0;
  for (let i = 0; i < n; i += 1) {
    const val = samples[i];
    if (typeof val !== "number" || !Number.isFinite(val)) {
      throw new Error(`Non-finite sample at index ${i}`);
    }
    sum += val;
  }
  const meanUv = sum / n;
  let sqDiffSum = 0;
  for (let i = 0; i < n; i += 1) {
    const d = samples[i] - meanUv;
    sqDiffSum += d * d;
  }
  const acRmsUv = Math.sqrt(sqDiffSum / n);
  const effectiveRmsUv = Math.max(0, acRmsUv - contract.deadbandUv);
  const rawRmsRatio = effectiveRmsUv / contract.vRefUv;
  const rmsNorm = clamp(rawRmsRatio, 0, 1);
  const rmsSaturated = rawRmsRatio > 1;

  const absMean = Math.abs(meanUv);
  const effectiveMeanUv =
    absMean <= contract.deadbandUv
      ? 0
      : Math.sign(meanUv) * (absMean - contract.deadbandUv);
  const rawMeanRatio = effectiveMeanUv / contract.vRefUv;
  const meanNorm = clamp(rawMeanRatio, -1, 1);
  const meanSaturated = Math.abs(rawMeanRatio) > 1;

  const spectral = computeHannSpectralFeatures(
    samples,
    meanUv,
    contract.sampleRateHz,
    contract.spectralPowerFloorUv2 ?? 1.0,
    contract.bandPowerRefUv2 ?? 500.0,
  );

  return {
    sampleCount: n,
    meanUv,
    acRmsUv,
    effectiveRmsUv,
    rmsNorm,
    rmsSaturated,
    effectiveMeanUv,
    meanNorm,
    meanSaturated,
    ...spectral,
  };
}

export function computeColors(rmsNorm, meanNorm, colorPaletteMode) {
  const baseLight = 0.18 + 0.72 * rmsNorm;
  const warmShift = 0.3 * meanNorm;
  const c1 = clamp(baseLight + warmShift, 0.08, 1);
  const c2 = clamp(baseLight * 0.85, 0.08, 1);
  const c3 = clamp(baseLight - warmShift, 0.08, 1);
  const c4 = clamp(baseLight * 0.75 + 0.5 * warmShift, 0.08, 1);
  const c5 = clamp(baseLight * 0.9, 0.08, 1);
  const c6 = clamp(baseLight * 0.95 - 0.5 * warmShift, 0.08, 1);
  if (colorPaletteMode === "inverted") {
    return { t1: c3, t2: c2, t3: c1, t4: c6, t5: c5, t6: c4 };
  }
  return { t1: c1, t2: c2, t3: c3, t4: c4, t5: c5, t6: c6 };
}

export function computeCentroidColors(alphaBandNorm, centroidNorm, spectralValid, colorPaletteMode) {
  const baseLight = 0.16 + 0.74 * alphaBandNorm;
  const tilt = spectralValid ? 0.34 * (centroidNorm - 0.5) : 0;
  const c1 = clamp(baseLight + tilt, 0.08, 1);
  const c2 = clamp(baseLight * 0.8, 0.08, 1);
  const c3 = clamp(baseLight - tilt, 0.08, 1);
  const c4 = clamp(baseLight * 0.7 + 0.5 * tilt, 0.08, 1);
  const c5 = clamp(baseLight * 0.85, 0.08, 1);
  const c6 = clamp(baseLight * 0.95 - 0.5 * tilt, 0.08, 1);
  if (colorPaletteMode === "inverted") {
    return { t1: c3, t2: c2, t3: c1, t4: c6, t5: c5, t6: c4 };
  }
  return { t1: c1, t2: c2, t3: c3, t4: c4, t5: c5, t6: c6 };
}

export function computeStarOrnamentColors(rmsNorm, meanNorm, colorPaletteMode) {
  const baseLight = 0.22 + 0.72 * rmsNorm;
  const warmShift = 0.28 * meanNorm;
  const r1 = clamp(baseLight + warmShift, 0.08, 1);
  const g1 = clamp(baseLight * 0.85, 0.08, 1);
  const b1 = clamp(baseLight - warmShift, 0.08, 1);
  const r2 = clamp(baseLight * 0.8 + 0.4 * warmShift, 0.08, 1);
  const g2 = clamp(baseLight * 0.9, 0.08, 1);
  const b2 = clamp(baseLight - 0.4 * warmShift, 0.08, 1);
  if (colorPaletteMode === "inverted") {
    return { r1: b1, g1, b1: r1, r2: b2, g2, b2: r2 };
  }
  return { r1, g1, b1, r2, g2, b2 };
}

export function computeTargetProperties(
  features,
  prevProperties,
  config,
  contract = MAPPING_CONTRACT,
) {
  if (contract.mappingId === STAR_ORNAMENT_CONTRACT.mappingId) {
    const prevAngle = typeof prevProperties.orbitAngle === "number" ? prevProperties.orbitAngle : 0;
    const orbitAngle =
      contract.q1Decay * prevAngle +
      contract.q1Gain * features.rmsNorm * config.phaseGain;
    const shapeRad = 0.14 + 0.62 * features.rmsNorm;
    const orbitRadius = 0.08 + 0.26 * features.rmsNorm;
    const satRad = 0.05 + 0.2 * features.rmsNorm;
    const centerShiftX = 0.22 * features.meanNorm;
    const centerShiftY = 0.18 * features.centroidNorm;
    const vertexRot =
      0.16 * features.rmsNorm * (config.colorPaletteMode === "inverted" ? -1 : 1);
    const vertexZoomDelta = contract.zoomScale * features.rmsNorm;
    const borderAlpha = features.rmsNorm >= 0.35 ? 0.9 : 0.0;
    const colors = computeStarOrnamentColors(
      features.rmsNorm,
      features.meanNorm,
      config.colorPaletteMode,
    );
    return {
      orbitAngle,
      shapeRad,
      orbitRadius,
      satRad,
      centerShiftX,
      centerShiftY,
      vertexRot,
      vertexZoomDelta,
      borderAlpha,
      ...colors,
    };
  }

  if (contract.mappingId === MIG085_CENTROID_CONTRACT.mappingId) {
    const prevQ1 = typeof prevProperties.q1 === "number" ? prevProperties.q1 : 0;
    const energyGate = clamp(
      Math.max(0, features.spectralTotalPowerUv2 - contract.spectralPowerFloorUv2) /
        contract.spectralEnergyScaleUv2,
      0,
      1,
    );
    const q1 =
      contract.q1Decay * prevQ1 +
      contract.q1Gain * features.centroidNorm * energyGate * config.phaseGain;
    const q8 = features.spectralValid && energyGate >= 0.25 && features.centroidNorm >= 0.5 ? 1 : 0;
    const zoom = contract.zoomBase - contract.zoomScale * features.alphaBandNorm;
    const colors = computeCentroidColors(
      features.alphaBandNorm,
      features.centroidNorm * energyGate,
      features.spectralValid,
      config.colorPaletteMode,
    );
    return { q1, q8, zoom, ...colors };
  }

  const prevQ1 = typeof prevProperties.q1 === "number" ? prevProperties.q1 : 0;
  const q1 =
    contract.q1Decay * prevQ1 +
    contract.q1Gain * features.rmsNorm * config.phaseGain;
  const zoom = contract.zoomBase - contract.zoomScale * features.rmsNorm;
  const colors = computeColors(
    features.rmsNorm,
    features.meanNorm,
    config.colorPaletteMode,
  );
  return { q1, zoom, ...colors };
}

export function recomputeStaticPropertiesOnConfigChange(
  features,
  currentProperties,
  config,
  contract,
) {
  if (contract.mappingId === STAR_ORNAMENT_CONTRACT.mappingId) {
    const vertexRot =
      0.16 * features.rmsNorm * (config.colorPaletteMode === "inverted" ? -1 : 1);
    const colors = computeStarOrnamentColors(
      features.rmsNorm,
      features.meanNorm,
      config.colorPaletteMode,
    );
    return { ...currentProperties, vertexRot, ...colors };
  }
  if (contract.mappingId === MIG085_CENTROID_CONTRACT.mappingId) {
    const energyGate = clamp(
      Math.max(0, features.spectralTotalPowerUv2 - contract.spectralPowerFloorUv2) /
        contract.spectralEnergyScaleUv2,
      0,
      1,
    );
    const colors = computeCentroidColors(
      features.alphaBandNorm,
      features.centroidNorm * energyGate,
      features.spectralValid,
      config.colorPaletteMode,
    );
    return { ...currentProperties, ...colors };
  }
  const colors = computeColors(
    features.rmsNorm,
    features.meanNorm,
    config.colorPaletteMode,
  );
  return { ...currentProperties, ...colors };
}

export function createSandboxEngine({
  instanceId = "sandbox-0",
  mappingId = null,
  config = DEFAULT_CONFIG,
  gapTimeoutMs = MAPPING_CONTRACT.defaultGapTimeoutMs,
  contract = null,
} = {}) {
  const initialContract =
    contract ?? (mappingId ? getMappingContract(mappingId) : MAPPING_CONTRACT);
  if (typeof gapTimeoutMs !== "number" || !Number.isFinite(gapTimeoutMs) || gapTimeoutMs <= 0) {
    throw new Error(`Invalid gapTimeoutMs: ${String(gapTimeoutMs)}`);
  }

  let activeContract = initialContract;
  const engineBaseConfig = validateAndNormalizeConfig(config, DEFAULT_CONFIG, activeContract);
  let initialState = createInitialState(engineBaseConfig, activeContract);
  let state = createInitialState(engineBaseConfig, activeContract);
  let pendingSamples = [];
  let pendingStartSec = null;
  let lastSampleTimestampSec = null;
  let lastArrivalHostMs = null;

  let presentationState = {
    renderTickCount: 0,
    presentationTimeMs: 0,
    status: state.status,
  };

  const traceSteps = [];
  const traceEvents = [];
  const traceOperations = [];

  function cloneState() {
    return {
      ...state,
      config: { ...state.config },
      lastWindowRange: state.lastWindowRange ? { ...state.lastWindowRange } : null,
      lastFeatures: state.lastFeatures ? { ...state.lastFeatures } : null,
      properties: { ...state.properties },
    };
  }

  function recordEvent(kind, payload, sourceTimeSec, hostTimeMs) {
    state.eventIndex += 1;
    const clonedPayload = payload ? JSON.parse(JSON.stringify(payload)) : {};
    const entry = {
      eventIndex: state.eventIndex,
      kind,
      sourceTimeSec: sourceTimeSec ?? state.lastSourceTimeSec,
      stepIndexAfter: state.stepIndex,
      payload: clonedPayload,
    };
    traceEvents.push(entry);
    traceOperations.push({
      op: "event",
      eventIndex: entry.eventIndex,
      kind: entry.kind,
      sourceTimeSec: entry.sourceTimeSec,
      hostTimeMs,
      payload: JSON.parse(JSON.stringify(clonedPayload)),
    });
    return entry;
  }

  function applyConfigUpdate(newConfig, sourceTimeSec, hostTimeMs) {
    const validatedConfig = validateAndNormalizeConfig(newConfig, state.config, activeContract);
    state.config = validatedConfig;
    if (state.lastFeatures) {
      state.properties = recomputeStaticPropertiesOnConfigChange(
        state.lastFeatures,
        state.properties,
        state.config,
        activeContract,
      );
      state.signalRenderCount += 1;
    }
    const eventEntry = recordEvent("config_change", state.config, sourceTimeSec, hostTimeMs);
    return {
      renderedSignal: state.lastFeatures !== null,
      event: eventEntry,
      state: cloneState(),
    };
  }

  function applyMappingChange(targetMappingId, nextConfigInput, sourceTimeSec, hostTimeMs) {
    const targetContract = getMappingContract(targetMappingId);
    if (targetContract.presetName !== activeContract.presetName) {
      throw new Error(
        `Cannot switch mapping across presets: current=${activeContract.presetName}, target=${targetContract.presetName}`,
      );
    }
    const validatedConfig = validateAndNormalizeConfig(
      nextConfigInput,
      state.config,
      targetContract,
    );
    activeContract = targetContract;
    state.mappingId = targetContract.mappingId;
    state.config = validatedConfig;
    const resetProps = createInitialProperties(targetContract);
    if (state.lastFeatures) {
      state.properties = computeTargetProperties(
        state.lastFeatures,
        resetProps,
        state.config,
        targetContract,
      );
      state.signalRenderCount += 1;
    } else {
      state.properties = resetProps;
    }
    const eventEntry = recordEvent(
      "mapping_change",
      { mappingId: targetContract.mappingId, config: { ...state.config } },
      sourceTimeSec,
      hostTimeMs,
    );
    return {
      renderedSignal: state.lastFeatures !== null,
      event: eventEntry,
      state: cloneState(),
    };
  }

  function pushSamples(
    samples,
    startSourceTimeSec,
    sampleRateHz = activeContract.sampleRateHz,
    hostTimeMs = 0,
  ) {
    if (!Array.isArray(samples) && !ArrayBuffer.isView(samples)) {
      throw new Error("samples must be an Array or TypedArray");
    }
    if (sampleRateHz !== activeContract.sampleRateHz) {
      throw new Error(
        `Expected sampleRateHz=${activeContract.sampleRateHz}, got ${sampleRateHz}`,
      );
    }
    if (
      typeof startSourceTimeSec !== "number" ||
      !Number.isFinite(startSourceTimeSec) ||
      startSourceTimeSec < 0
    ) {
      throw new Error(`Invalid startSourceTimeSec: ${String(startSourceTimeSec)}`);
    }
    if (typeof hostTimeMs !== "number" || !Number.isFinite(hostTimeMs) || hostTimeMs < 0) {
      throw new Error(`Invalid hostTimeMs: ${String(hostTimeMs)}`);
    }

    const numericSamples = new Array(samples.length);
    for (let i = 0; i < samples.length; i += 1) {
      const val = samples[i];
      if (typeof val !== "number" || !Number.isFinite(val)) {
        throw new Error(`Non-finite sample at index ${i}`);
      }
      numericSamples[i] = val;
    }

    if (numericSamples.length === 0) {
      return { emittedSteps: [], state: cloneState() };
    }

    const dt = 1 / sampleRateHz;
    const prevTimestampRef =
      lastSampleTimestampSec !== null ? lastSampleTimestampSec : state.lastSourceTimeSec;
    if (prevTimestampRef !== null && startSourceTimeSec <= prevTimestampRef + 0.5 * dt) {
      throw new Error(
        `Non-monotonic or overlapping source timestamp: startSourceTimeSec=${startSourceTimeSec} <= prev=${prevTimestampRef}`,
      );
    }

    const emittedSteps = [];

    if (
      lastSampleTimestampSec !== null &&
      startSourceTimeSec - lastSampleTimestampSec > activeContract.gapTimestampFactor * dt
    ) {
      pendingSamples = [];
      pendingStartSec = null;
      state.inGap = true;
      state.status = "missing_input";
      presentationState.status = "missing_input";
      recordEvent(
        "implicit_gap_detected",
        {
          prevSampleTimestampSec: lastSampleTimestampSec,
          nextSampleTimestampSec: startSourceTimeSec,
          droppedPartialSamples: true,
        },
        startSourceTimeSec,
        hostTimeMs,
      );
    }

    lastArrivalHostMs = hostTimeMs;
    traceOperations.push({
      op: "samples",
      startSourceTimeSec,
      sampleRateHz,
      hostTimeMs,
      samples: numericSamples,
    });

    for (let i = 0; i < numericSamples.length; i += 1) {
      const sampleTimeSec = startSourceTimeSec + i * dt;
      if (pendingSamples.length === 0) {
        pendingStartSec = sampleTimeSec;
      }
      pendingSamples.push(numericSamples[i]);
      lastSampleTimestampSec = sampleTimeSec;

      if (pendingSamples.length === activeContract.windowSamples) {
        const windowEndSec = sampleTimeSec;
        const features = computeWindowFeatures(pendingSamples, activeContract);
        const nextProperties = computeTargetProperties(
          features,
          state.properties,
          state.config,
          activeContract,
        );
        state.stepIndex += 1;
        state.signalRenderCount += 1;
        state.inGap = false;
        state.status = "active";
        state.lastSourceTimeSec = windowEndSec;
        state.lastWindowRange = {
          startSec: pendingStartSec,
          endSec: windowEndSec,
          sampleCount: activeContract.windowSamples,
        };
        state.lastFeatures = features;
        state.properties = nextProperties;
        presentationState.status = "active";

        const stepRecord = {
          stepIndex: state.stepIndex,
          signalRenderCount: state.signalRenderCount,
          mappingId: activeContract.mappingId,
          windowStartSec: pendingStartSec,
          windowEndSec,
          sampleCount: activeContract.windowSamples,
          config: { ...state.config },
          features: { ...features },
          properties: { ...nextProperties },
        };
        traceSteps.push(stepRecord);
        emittedSteps.push(stepRecord);

        pendingSamples = [];
        pendingStartSec = null;
      }
    }

    return {
      emittedSteps,
      state: cloneState(),
    };
  }

  function applyEvent(event, hostTimeMs = 0) {
    if (!event || typeof event.kind !== "string") {
      throw new Error("Event must have a string kind");
    }
    if (typeof hostTimeMs !== "number" || !Number.isFinite(hostTimeMs) || hostTimeMs < 0) {
      throw new Error(`Invalid hostTimeMs: ${String(hostTimeMs)}`);
    }
    if (
      event.sourceTimeSec !== undefined &&
      event.sourceTimeSec !== null &&
      (typeof event.sourceTimeSec !== "number" ||
        !Number.isFinite(event.sourceTimeSec) ||
        event.sourceTimeSec < 0)
    ) {
      throw new Error(`Invalid event.sourceTimeSec: ${String(event.sourceTimeSec)}`);
    }

    if (event.kind === "config_change") {
      return applyConfigUpdate(event.config, event.sourceTimeSec ?? null, hostTimeMs);
    }
    if (event.kind === "mapping_change") {
      return applyMappingChange(
        event.mappingId,
        event.config,
        event.sourceTimeSec ?? null,
        hostTimeMs,
      );
    }
    if (event.kind === "gap_start") {
      pendingSamples = [];
      pendingStartSec = null;
      lastSampleTimestampSec = null;
      state.inGap = true;
      state.status = "missing_input";
      presentationState.status = "missing_input";
      const entry = recordEvent(
        "gap_start",
        event.payload ?? {},
        event.sourceTimeSec ?? null,
        hostTimeMs,
      );
      return { renderedSignal: false, event: entry, state: cloneState() };
    }
    if (event.kind === "gap_end") {
      pendingSamples = [];
      pendingStartSec = null;
      lastSampleTimestampSec = null;
      lastArrivalHostMs = hostTimeMs;
      state.inGap = false;
      state.status = state.stepIndex > 0 ? "resuming" : "waiting_for_first_input";
      presentationState.status = state.status;
      const entry = recordEvent(
        "gap_end",
        event.payload ?? {},
        event.sourceTimeSec ?? null,
        hostTimeMs,
      );
      return { renderedSignal: false, event: entry, state: cloneState() };
    }
    if (event.kind === "reset") {
      const targetContract = event.mappingId
        ? getMappingContract(event.mappingId)
        : initialContract;
      if (targetContract.presetName !== initialContract.presetName) {
        throw new Error(
          `Cannot reset across presets: current=${initialContract.presetName}, target=${targetContract.presetName}`,
        );
      }
      const resetConfig = validateAndNormalizeConfig(
        event.config,
        engineBaseConfig,
        targetContract,
      );
      activeContract = targetContract;
      initialState = createInitialState(resetConfig, targetContract);
      state = createInitialState(resetConfig, targetContract);
      pendingSamples = [];
      pendingStartSec = null;
      lastSampleTimestampSec = null;
      lastArrivalHostMs = null;
      presentationState = {
        renderTickCount: 0,
        presentationTimeMs: 0,
        status: state.status,
      };
      traceSteps.length = 0;
      traceEvents.length = 0;
      traceOperations.length = 0;
      const resetPayload = {
        ...(event.payload ?? {}),
        mappingId: targetContract.mappingId,
        config: { ...state.config },
      };
      const entry = recordEvent("reset", resetPayload, event.sourceTimeSec ?? 0, hostTimeMs);
      return { renderedSignal: false, event: entry, state: cloneState() };
    }
    if (event.kind === "marker") {
      const entry = recordEvent(
        "marker",
        event.payload ?? {},
        event.sourceTimeSec ?? null,
        hostTimeMs,
      );
      return { renderedSignal: false, event: entry, state: cloneState() };
    }
    throw new Error(`Unsupported event kind: ${event.kind}`);
  }

  function onRenderTick(hostTimeMs) {
    if (typeof hostTimeMs !== "number" || !Number.isFinite(hostTimeMs) || hostTimeMs < 0) {
      throw new Error(`Invalid hostTimeMs: ${String(hostTimeMs)}`);
    }
    presentationState.renderTickCount += 1;
    presentationState.presentationTimeMs = hostTimeMs;
    if (
      lastArrivalHostMs !== null &&
      !state.inGap &&
      hostTimeMs - lastArrivalHostMs >= gapTimeoutMs
    ) {
      pendingSamples = [];
      pendingStartSec = null;
      state.inGap = true;
      state.status = "missing_input";
      presentationState.status = "missing_input";
      recordEvent(
        "silent_timeout_gap",
        { gapTimeoutMs, hostElapsedSinceArrivalMs: hostTimeMs - lastArrivalHostMs },
        state.lastSourceTimeSec,
        hostTimeMs,
      );
    } else {
      presentationState.status = state.status;
    }
    return { ...presentationState };
  }

  function getTrace(fixtureMeta = null) {
    const initContract = getMappingContract(initialState.mappingId);
    const contractSnapshot = {
      channelId: initContract.channelId,
      units: initContract.units,
      sampleRateHz: initContract.sampleRateHz,
      windowSamples: initContract.windowSamples,
      hopSamples: initContract.hopSamples,
      deadbandUv: initContract.deadbandUv,
      vRefUv: initContract.vRefUv,
      q1Decay: initContract.q1Decay,
      q1Gain: initContract.q1Gain,
      zoomBase: initContract.zoomBase,
      zoomScale: initContract.zoomScale,
      gapTimestampFactor: initContract.gapTimestampFactor,
      gapTimeoutMs,
      configBounds: {
        phaseGainMin: initContract.configBounds.phaseGainMin,
        phaseGainMax: initContract.configBounds.phaseGainMax,
        colorPaletteModes: [...initContract.configBounds.colorPaletteModes],
      },
      tolerances: { ...initContract.tolerances },
    };
    if (typeof initContract.spectralPowerFloorUv2 === "number") {
      contractSnapshot.spectralPowerFloorUv2 = initContract.spectralPowerFloorUv2;
      contractSnapshot.bandPowerRefUv2 = initContract.bandPowerRefUv2;
    }
    if (typeof initContract.spectralEnergyScaleUv2 === "number") {
      contractSnapshot.spectralEnergyScaleUv2 = initContract.spectralEnergyScaleUv2;
    }
    return {
      schemaVersion: initContract.schemaVersion,
      instanceId,
      mappingId: initialState.mappingId,
      presetName: initContract.presetName,
      presetPackage: initContract.presetPackage,
      engineVersion: initContract.engineVersion,
      contract: contractSnapshot,
      fixture: fixtureMeta,
      initialState: {
        ...initialState,
        config: { ...initialState.config },
        properties: { ...initialState.properties },
      },
      steps: traceSteps.map((s) => ({
        ...s,
        config: { ...s.config },
        features: { ...s.features },
        properties: { ...s.properties },
      })),
      events: traceEvents.map((e) => ({
        ...e,
        payload: JSON.parse(JSON.stringify(e.payload)),
      })),
      operations: traceOperations.map((op) => JSON.parse(JSON.stringify(op))),
    };
  }

  return {
    pushSamples,
    applyEvent,
    onRenderTick,
    getState: cloneState,
    getPresentationState: () => ({ ...presentationState }),
    getTrace,
  };
}
