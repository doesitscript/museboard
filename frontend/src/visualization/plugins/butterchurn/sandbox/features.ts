/**
 * Deterministic Float64 feature extraction & 64-point Hann DFT (W07).
 *
 * Ports verified math from experiments/butterchurn-eeg-sandbox/mapping_core.mjs
 * with strict finite-sample guards and unit-preserving parseval normalization.
 */

import type { SandboxFeatureVector, SandboxMappingContract } from "./types";

export function clampNumber(value: number, min: number, max: number): number {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

const HANN_WINDOW_64 = new Float64Array(64);
let hannSum64 = 0;
for (let i = 0; i < 64; i += 1) {
  const w = 0.5 * (1 - Math.cos((2 * Math.PI * i) / 63));
  HANN_WINDOW_64[i] = w;
  hannSum64 += w;
}

interface HannSpectralResult {
  readonly alphaBandPowerUv2: number;
  readonly alphaBandNorm: number;
  readonly betaBandPowerUv2: number;
  readonly betaBandNorm: number;
  readonly spectralTotalPowerUv2: number;
  readonly spectralValid: boolean;
  readonly spectralCentroidHz: number | null;
  readonly centroidNorm: number;
}

function computeBinPowerUv2(
  samples: readonly number[],
  meanUv: number,
  binK: number,
  normSum: number,
): number {
  const n = samples.length;
  let re = 0;
  let im = 0;
  const baseAngle = (2 * Math.PI * binK) / n;
  for (let i = 0; i < n; i += 1) {
    const taper = n === 64 ? HANN_WINDOW_64[i] : 1;
    const centered = (samples[i] - meanUv) * taper;
    const angle = baseAngle * i;
    re += centered * Math.cos(angle);
    im -= centered * Math.sin(angle);
  }
  return (2 * (re * re + im * im)) / (normSum * normSum);
}

function computeHannSpectralFeatures(opts: {
  readonly samples: readonly number[];
  readonly meanUv: number;
  readonly sampleRateHz: number;
  readonly spectralFloorUv2: number;
  readonly bandRefUv2: number;
}): HannSpectralResult {
  const { samples, meanUv, sampleRateHz, spectralFloorUv2, bandRefUv2 } = opts;
  const n = samples.length;
  const df = sampleRateHz / n;
  const normSum = n === 64 ? hannSum64 : n;
  let alphaBandPowerUv2 = 0;
  let betaBandPowerUv2 = 0;
  let spectralTotalPowerUv2 = 0;
  let weightedFreqSum = 0;

  for (let k = 1; k <= 16; k += 1) {
    const powerUv2 = computeBinPowerUv2(samples, meanUv, k, normSum);
    const freqHz = k * df;
    spectralTotalPowerUv2 += powerUv2;
    weightedFreqSum += freqHz * powerUv2;
    if (freqHz >= 8 && freqHz <= 12) alphaBandPowerUv2 += powerUv2;
    if (freqHz >= 16 && freqHz <= 32) betaBandPowerUv2 += powerUv2;
  }

  const spectralValid = spectralTotalPowerUv2 >= spectralFloorUv2;
  const spectralCentroidHz =
    spectralValid && spectralTotalPowerUv2 > 0
      ? weightedFreqSum / spectralTotalPowerUv2
      : null;
  const centroidNorm =
    spectralCentroidHz !== null
      ? clampNumber((spectralCentroidHz - 8.0) / 24.0, 0, 1)
      : 0;

  return {
    alphaBandPowerUv2,
    alphaBandNorm: clampNumber(
      Math.max(0, alphaBandPowerUv2 - spectralFloorUv2) / bandRefUv2,
      0,
      1,
    ),
    betaBandPowerUv2,
    betaBandNorm: clampNumber(
      Math.max(0, betaBandPowerUv2 - spectralFloorUv2) / bandRefUv2,
      0,
      1,
    ),
    spectralTotalPowerUv2,
    spectralValid,
    spectralCentroidHz,
    centroidNorm,
  };
}

export function computeWindowFeatures(opts: {
  readonly samples: readonly number[];
  readonly contract: SandboxMappingContract;
  readonly sampleRateHz: number;
  readonly vRefUv: number;
  readonly deadbandUv: number;
}): SandboxFeatureVector {
  const { samples, contract, sampleRateHz, vRefUv, deadbandUv } = opts;
  const n = samples.length;
  if (n !== contract.windowSamples) {
    throw new Error(
      `Expected ${String(contract.windowSamples)} samples, got ${String(n)}`,
    );
  }
  let sum = 0;
  for (let i = 0; i < n; i += 1) {
    const val = samples[i];
    if (!Number.isFinite(val)) {
      throw new Error(`Non-finite sample at index ${String(i)}`);
    }
    sum += val;
  }
  const meanUv = sum / n;
  let sqDiffSum = 0;
  for (let i = 0; i < n; i += 1) {
    const diff = samples[i] - meanUv;
    sqDiffSum += diff * diff;
  }
  const acRmsUv = Math.sqrt(sqDiffSum / n);
  const effectiveRmsUv = Math.max(0, acRmsUv - deadbandUv);
  const rawRmsRatio = effectiveRmsUv / vRefUv;
  const rmsNorm = clampNumber(rawRmsRatio, 0, 1);

  const absMean = Math.abs(meanUv);
  const effectiveMeanUv =
    absMean <= deadbandUv ? 0 : Math.sign(meanUv) * (absMean - deadbandUv);
  const rawMeanRatio = effectiveMeanUv / vRefUv;
  const meanNorm = clampNumber(rawMeanRatio, -1, 1);

  const spectral = computeHannSpectralFeatures({
    samples,
    meanUv,
    sampleRateHz,
    spectralFloorUv2: contract.spectralPowerFloorUv2,
    bandRefUv2: contract.bandPowerRefUv2,
  });

  return {
    sampleCount: n,
    meanUv,
    acRmsUv,
    effectiveRmsUv,
    rmsNorm,
    rmsSaturated: rawRmsRatio > 1,
    effectiveMeanUv,
    meanNorm,
    meanSaturated: Math.abs(rawMeanRatio) > 1,
    ...spectral,
  };
}
