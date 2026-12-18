/**
 * Capability: Isolated Butterchurn EEG preset-sandbox proof (DOE-104 / DOE-102).
 * Deterministic synthetic EEG-like fixtures (never private or recorded EEG).
 */

export function createMulberry32(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateSineFixture({
  id,
  dcOffsetUv = 15.0,
  amplitudeUv = 0.0,
  freqHz = 10.0,
  durationSec = 10.0,
  sampleRateHz = 256,
} = {}) {
  const totalSamples = Math.round(durationSec * sampleRateHz);
  const samples = new Array(totalSamples);
  for (let i = 0; i < totalSamples; i += 1) {
    const t = i / sampleRateHz;
    samples[i] = dcOffsetUv + amplitudeUv * Math.sin(2 * Math.PI * freqHz * t);
  }
  return {
    meta: {
      fixtureId: id,
      generator: "sine",
      dcOffsetUv,
      amplitudeUv,
      freqHz,
      durationSec,
      sampleRateHz,
      totalSamples,
    },
    samples,
  };
}

export function generateNoisyFixture({
  id = "delivered_noisy",
  dcOffsetUv = 8.0,
  halfRangeUv = 18.0,
  seed = 10401,
  durationSec = 10.0,
  sampleRateHz = 256,
} = {}) {
  const totalSamples = Math.round(durationSec * sampleRateHz);
  const rng = createMulberry32(seed);
  const samples = new Array(totalSamples);
  for (let i = 0; i < totalSamples; i += 1) {
    samples[i] = dcOffsetUv + (rng() * 2 - 1) * halfRangeUv;
  }
  return {
    meta: {
      fixtureId: id,
      generator: "mulberry32_uniform_noise",
      seed,
      dcOffsetUv,
      halfRangeUv,
      durationSec,
      sampleRateHz,
      totalSamples,
    },
    samples,
  };
}

export function reconstructSamplesFromFixtureMeta(meta) {
  if (!meta || typeof meta.generator !== "string") {
    throw new Error("Fixture metadata with generator is required");
  }
  if (meta.generator === "sine") {
    return generateSineFixture({
      id: meta.fixtureId,
      dcOffsetUv: meta.dcOffsetUv,
      amplitudeUv: meta.amplitudeUv,
      freqHz: meta.freqHz,
      durationSec: meta.durationSec,
      sampleRateHz: meta.sampleRateHz,
    });
  }
  if (meta.generator === "mulberry32_uniform_noise") {
    return generateNoisyFixture({
      id: meta.fixtureId,
      dcOffsetUv: meta.dcOffsetUv,
      halfRangeUv: meta.halfRangeUv,
      seed: meta.seed,
      durationSec: meta.durationSec,
      sampleRateHz: meta.sampleRateHz,
    });
  }
  throw new Error(`Unknown fixture generator: ${meta.generator}`);
}
