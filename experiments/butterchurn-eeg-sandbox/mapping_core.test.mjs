/**
 * Capability: Isolated Butterchurn EEG preset-sandbox proof (DOE-104 / DOE-102).
 * Focused unit/regression tests for mapping_core.mjs and mig085_adapter.mjs (W04 + F01/F02).
 */

import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import {
  MAPPING_CONTRACT,
  computeWindowFeatures,
  createSandboxEngine,
} from "./mapping_core.mjs";
import { buildAdaptedMig085Preset } from "./mig085_adapter.mjs";
import { generateSineFixture, generateNoisyFixture } from "./synthetic_fixtures.mjs";

const require = createRequire(import.meta.url);
const butterchurnPresets = require("butterchurn-presets");

test("below-resolution vs above-resolution small vs large positive control bounds", () => {
  const constFix = generateSineFixture({ dcOffsetUv: 15, amplitudeUv: 0, durationSec: 10 });
  const belowFix = generateSineFixture({ dcOffsetUv: 15, amplitudeUv: 0.1, durationSec: 10 });
  const smallFix = generateSineFixture({ dcOffsetUv: 15, amplitudeUv: 2.0, durationSec: 10 });
  const largeFix = generateSineFixture({ dcOffsetUv: 15, amplitudeUv: 40.0, durationSec: 10 });

  const run = (samples) => {
    const eng = createSandboxEngine();
    for (let o = 0; o < samples.length; o += 64) {
      eng.pushSamples(samples.slice(o, o + 64), o / 256, 256, (o / 256) * 1000);
    }
    return eng.getTrace();
  };

  const tConst = run(constFix.samples);
  const tBelow = run(belowFix.samples);
  const tSmall = run(smallFix.samples);
  const tLarge = run(largeFix.samples);

  assert.equal(Math.max(...tConst.steps.map((s) => Math.abs(s.properties.q1))), 0);
  assert.equal(Math.max(...tBelow.steps.map((s) => Math.abs(s.properties.q1))), 0);

  const smallMaxQ1 = Math.max(...tSmall.steps.map((s) => Math.abs(s.properties.q1)));
  assert.ok(smallMaxQ1 > 0 && smallMaxQ1 <= 0.2, `smallMaxQ1=${smallMaxQ1}`);
  for (let i = 0; i < tSmall.steps.length; i += 1) {
    const prev = i === 0 ? 0 : tSmall.steps[i - 1].properties.q1;
    assert.ok(Math.abs(tSmall.steps[i].properties.q1 - prev) <= 0.02);
  }

  assert.ok(tLarge.steps[19].properties.q1 >= 2.0);
  assert.ok(tLarge.steps[39].properties.q1 >= 2.0);
});

test("infinite-horizon q1 stability over 400 steps (100 s) with max input", () => {
  const eng = createSandboxEngine();
  const saturatedSamples = new Array(64).fill(0).map((_, i) => (i % 2 === 0 ? 150 : -150));
  for (let k = 0; k < 400; k += 1) {
    eng.pushSamples(saturatedSamples, k * 0.25, 256, k * 250);
  }
  const q1 = eng.getState().properties.q1;
  assert.ok(q1 <= 6.0 && q1 > 5.9, `expected leaky ceiling <= 6.0, got ${q1}`);
});

test("gap detection (explicit, implicit timestamp jump, silent timeout) and clean resume", () => {
  const eng = createSandboxEngine({ gapTimeoutMs: 500 });
  const fix = generateSineFixture({ dcOffsetUv: 15, amplitudeUv: 40, durationSec: 5 });

  for (let o = 0; o < 640; o += 64) {
    eng.pushSamples(fix.samples.slice(o, o + 64), o / 256, 256, (o / 256) * 1000);
  }
  const q1BeforeGap = eng.getState().properties.q1;

  // Partial 16 samples + explicit gap_start -> discards partial buffer, zero signal render
  eng.pushSamples(fix.samples.slice(640, 656), 2.5, 256, 2500);
  eng.applyEvent({ kind: "gap_start", sourceTimeSec: 2.56 }, 2560);
  for (let t = 1; t <= 20; t += 1) {
    eng.onRenderTick(2560 + t * 50);
  }
  assert.equal(eng.getState().stepIndex, 10);
  assert.equal(eng.getState().signalRenderCount, 10);
  assert.equal(eng.getState().status, "missing_input");

  // Resume with full 64-sample window
  eng.applyEvent({ kind: "gap_end", sourceTimeSec: 5.0 }, 5000);
  const res = eng.pushSamples(fix.samples.slice(640, 704), 5.0, 256, 5000);
  assert.equal(res.emittedSteps.length, 1);
  const expectedQ1 = 0.9 * q1BeforeGap + 0.6 * res.emittedSteps[0].features.rmsNorm;
  assert.ok(Math.abs(res.emittedSteps[0].properties.q1 - expectedQ1) <= 1e-12);

  // Implicit timestamp discontinuity (> 1.5 * dt) discards partial buffer
  eng.pushSamples(fix.samples.slice(704, 720), 5.25, 256, 5250);
  const jumpRes = eng.pushSamples(fix.samples.slice(720, 784), 6.0, 256, 6000);
  assert.equal(jumpRes.emittedSteps.length, 1);
  assert.equal(jumpRes.emittedSteps[0].windowStartSec, 6.0);

  // Silent arrival timeout
  const tEng = createSandboxEngine({ gapTimeoutMs: 500 });
  tEng.pushSamples(fix.samples.slice(0, 64), 0, 256, 1000);
  assert.equal(tEng.onRenderTick(1499).status, "active");
  assert.equal(tEng.onRenderTick(1500).status, "missing_input");
});

test("extra render ticks and batch sizes (16 vs 64 vs 128) do not alter source-timeline state", () => {
  const fix = generateNoisyFixture({ seed: 10401, durationSec: 5 });

  const runBatched = (batchSize, ticksPerBatch) => {
    const eng = createSandboxEngine();
    let hostMs = 0;
    for (let o = 0; o < fix.samples.length; o += batchSize) {
      eng.pushSamples(fix.samples.slice(o, o + batchSize), o / 256, 256, hostMs);
      hostMs += (batchSize / 256) * 1000;
      for (let t = 0; t < ticksPerBatch; t += 1) {
        eng.onRenderTick(hostMs + t * 5);
      }
    }
    return eng.getState();
  };

  const s16 = runBatched(16, 8);
  const s64 = runBatched(64, 1);
  const s128 = runBatched(128, 3);

  assert.equal(s16.stepIndex, s64.stepIndex);
  assert.equal(s128.stepIndex, s64.stepIndex);
  assert.equal(s16.signalRenderCount, s64.signalRenderCount);
  assert.ok(Math.abs(s16.properties.q1 - s64.properties.q1) <= 1e-12);
  assert.ok(Math.abs(s128.properties.q1 - s64.properties.q1) <= 1e-12);
});

test("non-finite samples throw instead of silently fabricating zeros", () => {
  assert.throws(() =>
    computeWindowFeatures([Number.NaN, ...new Array(63).fill(0)], MAPPING_CONTRACT),
  );
});

test("F01: duplicate, overlapping, or backward source timestamps are rejected transactionally", () => {
  const samples = generateSineFixture({ amplitudeUv: 40, durationSec: 1 }).samples.slice(0, 64);
  const eng = createSandboxEngine();
  eng.pushSamples(samples, 0, 256, 0);
  const before = eng.getState();

  assert.throws(() => eng.pushSamples(samples, 0, 256, 250), /Non-monotonic/);
  assert.throws(() => eng.pushSamples(samples, 0.125, 256, 250), /Non-monotonic/);
  assert.throws(() => eng.pushSamples(samples, -0.25, 256, 250), /Invalid startSourceTimeSec/);

  const after = eng.getState();
  assert.equal(after.stepIndex, before.stepIndex);
  assert.equal(after.properties.q1, before.properties.q1);
  assert.equal(after.lastSourceTimeSec, before.lastSourceTimeSec);

  // Subsequent valid monotonic interval succeeds cleanly
  eng.pushSamples(samples, 0.25, 256, 500);
  assert.equal(eng.getState().stepIndex, 2);
});

test("F01: rejected NaN/Infinity sample window does not poison pendingSamples", () => {
  const samples = generateSineFixture({ amplitudeUv: 40, durationSec: 1 }).samples.slice(0, 64);
  const eng = createSandboxEngine();
  // Push valid 16 samples first
  eng.pushSamples(samples.slice(0, 16), 0, 256, 0);
  // Push invalid window containing NaN -> must reject transactionally
  assert.throws(
    () => eng.pushSamples([Number.NaN, ...new Array(63).fill(0)], 16 / 256, 256, 100),
    /Non-finite sample/,
  );
  // Next valid 48 samples complete the 64-sample window cleanly without poisoning
  const res = eng.pushSamples(samples.slice(16, 64), 16 / 256, 256, 250);
  assert.equal(res.emittedSteps.length, 1);
  assert.equal(eng.getState().stepIndex, 1);

  // And full NaN window at step 0 leaves subsequent full valid window clean
  const eng2 = createSandboxEngine();
  assert.throws(() =>
    eng2.pushSamples([Number.NaN, ...new Array(63).fill(0)], 0, 256, 0),
  );
  eng2.pushSamples(samples, 0.25, 256, 250);
  assert.equal(eng2.getState().stepIndex, 1);
});

test("F01: non-finite and out-of-range config values are rejected without corrupting state", () => {
  const samples = generateSineFixture({ amplitudeUv: 40, durationSec: 1 }).samples.slice(0, 64);
  assert.throws(() => createSandboxEngine({ config: { phaseGain: Number.NaN } }));
  assert.throws(() => createSandboxEngine({ config: { phaseGain: -0.1 } }));
  assert.throws(() => createSandboxEngine({ config: { phaseGain: 10.5 } }));
  assert.throws(() => createSandboxEngine({ config: { colorPaletteMode: "neon" } }));

  const eng = createSandboxEngine();
  eng.pushSamples(samples, 0, 256, 0);
  assert.throws(() =>
    eng.applyEvent({ kind: "config_change", sourceTimeSec: 0.25, config: { phaseGain: Number.NaN } }),
  );
  assert.throws(() =>
    eng.applyEvent({
      kind: "config_change",
      sourceTimeSec: 0.25,
      config: { phaseGain: Number.POSITIVE_INFINITY },
    }),
  );
  assert.throws(() =>
    eng.applyEvent({
      kind: "config_change",
      sourceTimeSec: 0.25,
      config: { colorPaletteMode: "bogus" },
    }),
  );

  eng.pushSamples(samples, 0.25, 256, 250);
  assert.ok(Number.isFinite(eng.getState().properties.q1));
  assert.equal(eng.getState().config.phaseGain, 1.0);
  assert.equal(eng.getState().config.colorPaletteMode, "default");
});

test("F02: reset with non-default config updates trace.initialState, reset payload, and ordered operations", () => {
  const fix = generateSineFixture({ amplitudeUv: 40, durationSec: 2 });
  const eng = createSandboxEngine();
  eng.pushSamples(fix.samples.slice(0, 64), 0, 256, 0);
  eng.applyEvent(
    { kind: "reset", sourceTimeSec: 0, config: { phaseGain: 1.5, colorPaletteMode: "inverted" } },
    100,
  );
  eng.pushSamples(fix.samples.slice(0, 64), 0, 256, 100);
  eng.applyEvent({ kind: "gap_start", sourceTimeSec: 0.25 }, 200);
  eng.applyEvent({ kind: "gap_end", sourceTimeSec: 1.0 }, 1000);
  eng.pushSamples(fix.samples.slice(64, 128), 1.0, 256, 1000);

  const trace = eng.getTrace(fix.meta);
  assert.deepEqual(trace.initialState.config, { phaseGain: 1.5, colorPaletteMode: "inverted" });
  assert.deepEqual(trace.steps[0].config, { phaseGain: 1.5, colorPaletteMode: "inverted" });
  assert.equal(trace.events[0].kind, "reset");
  assert.deepEqual(trace.events[0].payload.config, { phaseGain: 1.5, colorPaletteMode: "inverted" });
  assert.deepEqual(
    trace.operations.map((o) => (o.op === "event" ? `event:${o.kind}` : "samples")),
    ["event:reset", "samples", "event:gap_start", "event:gap_end", "samples"],
  );
});

test("buildAdaptedMig085Preset preserves shaders & point_eqs, mutes warp/wave_a, and isolates source", () => {
  const raw = butterchurnPresets.getPresets()._Mig_085;
  const rawJsonBefore = JSON.stringify(raw);
  const props = { q1: 1.25, zoom: 0.985, t1: 0.4, t2: 0.5, t3: 0.6, t4: 0.7, t5: 0.8, t6: 0.9 };
  const adapted = buildAdaptedMig085Preset(raw, () => props);

  assert.equal(JSON.stringify(raw), rawJsonBefore);
  assert.equal(adapted.baseVals.warp, 0);
  assert.equal(adapted.baseVals.wave_a, 0);
  assert.equal(adapted.warp, raw.warp);
  assert.equal(adapted.comp, raw.comp);
  assert.equal(adapted.waves[0].point_eqs_str, raw.waves[0].point_eqs_str);
  assert.equal(adapted.waves[1].point_eqs_str, raw.waves[1].point_eqs_str);

  const frameOut = adapted.frame_eqs({});
  assert.equal(frameOut.q1, 1.25);
  assert.equal(frameOut.zoom, 0.985);

  const w0Frame = adapted.waves[0].frame_eqs({});
  assert.equal(w0Frame.t1, 0.4);
  assert.equal(w0Frame.t6, 0.9);
});
