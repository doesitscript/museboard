/**
 * Capability: Isolated Butterchurn EEG preset-sandbox proof (DOE-104 / DOE-102).
 * W05 unit, adapter, cross-preset boundary, and negative-verifier regressions.
 */

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import {
  MAPPING_CONTRACT,
  MIG085_CENTROID_CONTRACT,
  STAR_ORNAMENT_CONTRACT,
  computeWindowFeatures,
  createSandboxEngine,
} from "./mapping_core.mjs";
import { buildAdaptedStarOrnamentPreset } from "./star_ornament_adapter.mjs";
import { validateTraceForReplay } from "./replay_trace.mjs";
import { generateSineFixture } from "./synthetic_fixtures.mjs";

const require = createRequire(import.meta.url);
const butterchurnPresets = require("butterchurn-presets");
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const replayCliPath = path.join(__dirname, "replay_trace.mjs");

function buildTraceForMapping(mappingId, { amplitudeUv = 40, freqHz = 24, steps = 2 } = {}) {
  const fix = generateSineFixture({ dcOffsetUv: 15, amplitudeUv, freqHz, durationSec: 2 });
  const eng = createSandboxEngine({ mappingId });
  for (let i = 0; i < steps; i += 1) {
    eng.pushSamples(fix.samples.slice(i * 64, (i + 1) * 64), i * 0.25, 256, i * 250);
  }
  const tr = eng.getTrace(fix.meta);
  const lastStep = tr.steps[steps - 1];
  tr.checkpoints = {
    [steps]: {
      stepIndex: steps,
      properties: { ...lastStep.properties },
      features: { ...lastStep.features },
      rgbaSha256: "b".repeat(64),
      pngBase64: "iVBORw0KGgo=",
    },
  };
  return tr;
}

function runReplayCliExpectFail(traceObj, checkpoint) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "doe104-w05-neg-"));
  try {
    const traceFile = path.join(tmpDir, "corrupt-w05-trace.json");
    const outFile = path.join(tmpDir, "out.json");
    fs.writeFileSync(traceFile, JSON.stringify(traceObj, null, 2));
    const res = spawnSync(
      process.execPath,
      [replayCliPath, "--trace", traceFile, "--checkpoint", String(checkpoint), "--out", outFile],
      { encoding: "utf8" },
    );
    assert.notEqual(res.status, 0, `Expected non-zero exit, got ${res.status}`);
    if (fs.existsSync(outFile)) {
      const report = JSON.parse(fs.readFileSync(outFile, "utf8"));
      assert.equal(report.allPassed, false);
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

test("W05 shared Hann DFT separates 8 Hz vs 24 Hz and enforces spectral validity floor", () => {
  const quiet = generateSineFixture({ dcOffsetUv: 15, amplitudeUv: 0.1, freqHz: 8, durationSec: 1 }).samples.slice(0, 64);
  const alpha8 = generateSineFixture({ dcOffsetUv: 15, amplitudeUv: 40, freqHz: 8, durationSec: 1 }).samples.slice(0, 64);
  const beta24 = generateSineFixture({ dcOffsetUv: 15, amplitudeUv: 40, freqHz: 24, durationSec: 1 }).samples.slice(0, 64);

  const fQuiet = computeWindowFeatures(quiet);
  const fAlpha = computeWindowFeatures(alpha8);
  const fBeta = computeWindowFeatures(beta24);

  assert.equal(fQuiet.spectralValid, false);
  assert.equal(fQuiet.spectralCentroidHz, null);
  assert.equal(fQuiet.centroidNorm, 0);

  assert.equal(fAlpha.spectralValid, true);
  assert.ok(fAlpha.alphaBandPowerUv2 > 400);
  assert.ok(fAlpha.spectralCentroidHz >= 7.5 && fAlpha.spectralCentroidHz <= 10.5);
  assert.ok(fAlpha.centroidNorm < 0.2);

  assert.equal(fBeta.spectralValid, true);
  assert.ok(fBeta.betaBandPowerUv2 > 400);
  assert.ok(fBeta.spectralCentroidHz >= 22 && fBeta.spectralCentroidHz <= 26);
  assert.ok(fBeta.centroidNorm >= 0.5);
});

test("W05 _Mig_085 Mapping B bounds and transactional replayable mapping_change event", () => {
  const fix24 = generateSineFixture({ dcOffsetUv: 15, amplitudeUv: 40, freqHz: 24, durationSec: 2 });
  const eng = createSandboxEngine({ mappingId: MAPPING_CONTRACT.mappingId });
  eng.pushSamples(fix24.samples.slice(0, 64), 0, 256, 0);

  // Reject cross-preset mapping switch transactionally
  assert.throws(
    () =>
      eng.applyEvent(
        {
          kind: "mapping_change",
          mappingId: STAR_ORNAMENT_CONTRACT.mappingId,
          sourceTimeSec: 0.25,
        },
        250,
      ),
    /crosses presets|Cannot switch mapping across presets/,
  );
  assert.equal(eng.getState().mappingId, MAPPING_CONTRACT.mappingId);

  // Valid intra-preset switch to Mapping B
  eng.applyEvent(
    {
      kind: "mapping_change",
      mappingId: MIG085_CENTROID_CONTRACT.mappingId,
      sourceTimeSec: 0.25,
    },
    250,
  );
  eng.pushSamples(fix24.samples.slice(64, 128), 0.25, 256, 250);
  const s = eng.getState();
  assert.equal(s.mappingId, MIG085_CENTROID_CONTRACT.mappingId);
  assert.equal(s.properties.q8, 1);
  assert.ok(s.properties.q1 > 0 && s.properties.q1 <= 5.34);

  const tr = eng.getTrace(fix24.meta);
  assert.equal(tr.mappingId, MAPPING_CONTRACT.mappingId);
  assert.equal(tr.steps[0].mappingId, MAPPING_CONTRACT.mappingId);
  assert.equal(tr.steps[1].mappingId, MIG085_CENTROID_CONTRACT.mappingId);
  assert.ok(tr.events.some((e) => e.kind === "mapping_change"));
});

test("W05 buildAdaptedStarOrnamentPreset preserves shapes, isolates source, and mutes warp/wave_a", () => {
  const raw = butterchurnPresets.getPresets()["Zylot - Star Ornament"];
  const rawBefore = JSON.stringify(raw);
  const props = {
    orbitAngle: 1.4,
    shapeRad: 0.3,
    orbitRadius: 0.2,
    satRad: 0.1,
    centerShiftX: 0.05,
    centerShiftY: -0.04,
    vertexRot: 0.08,
    vertexZoomDelta: 0.02,
    borderAlpha: 0.85,
    r1: 0.7,
    g1: 0.6,
    b1: 0.5,
    r2: 0.6,
    g2: 0.5,
    b2: 0.4,
  };
  const adapted = buildAdaptedStarOrnamentPreset(raw, () => props);
  assert.equal(JSON.stringify(raw), rawBefore);
  assert.equal(adapted.baseVals.warp, 0);
  assert.equal(adapted.baseVals.wave_a, 0);

  const frameState = adapted.frame_eqs({ rad: 0.5 });
  const pxOut = adapted.pixel_eqs(frameState);
  assert.equal(pxOut.rot, 0.08);
  assert.equal(pxOut.zoom, 1.01);

  const s0Out = adapted.shapes[0].frame_eqs({});
  assert.equal(s0Out.x, 0.55);
  assert.equal(s0Out.rad, 0.3);
  assert.equal(s0Out.border_a, 0.85);
});

test("W05 _Mig_085 Mapping B energyGate keeps +-2 uV bounded small while +-40 uV reaches positive control", () => {
  const small24 = generateSineFixture({ dcOffsetUv: 15, amplitudeUv: 2, freqHz: 24, durationSec: 5 });
  const large24 = generateSineFixture({ dcOffsetUv: 15, amplitudeUv: 40, freqHz: 24, durationSec: 5 });
  const run = (samples) => {
    const eng = createSandboxEngine({ mappingId: MIG085_CENTROID_CONTRACT.mappingId });
    for (let o = 0; o < samples.length; o += 64) {
      eng.pushSamples(samples.slice(o, o + 64), o / 256, 256, o);
    }
    return eng.getState();
  };
  const sSmall = run(small24.samples);
  const sLarge = run(large24.samples);
  assert.ok(sSmall.properties.q1 > 0 && sSmall.properties.q1 <= 0.15, `sSmall q1=${sSmall.properties.q1}`);
  assert.equal(sSmall.properties.q8, 0);
  assert.ok(sLarge.properties.q1 >= 2.0, `sLarge q1=${sLarge.properties.q1}`);
  assert.equal(sLarge.properties.q8, 1);
});

test("W05 negative verifier rejects unknown mappingId, preset mismatch, and bad Star Ornament state/checkpoint", () => {
  const trStar = buildTraceForMapping(STAR_ORNAMENT_CONTRACT.mappingId, { freqHz: 10, steps: 2 });
  assert.ok(validateTraceForReplay(trStar, 2));

  const badPreset = structuredClone(trStar);
  badPreset.presetName = "_Mig_085";
  assert.throws(() => validateTraceForReplay(badPreset, 2), /Unsupported presetName/);
  runReplayCliExpectFail(badPreset, 2);

  const badInit = structuredClone(trStar);
  badInit.initialState.properties.orbitAngle = 42;
  assert.throws(() => validateTraceForReplay(badInit, 2), /Unsupported initialState\.properties/);
  runReplayCliExpectFail(badInit, 2);

  const badMigB = buildTraceForMapping(MIG085_CENTROID_CONTRACT.mappingId, { freqHz: 24, steps: 2 });
  badMigB.checkpoints["2"].properties.q8 = 99;
  assert.throws(() => validateTraceForReplay(badMigB, 2), /Checkpoint 2 properties disagree/);
  runReplayCliExpectFail(badMigB, 2);

  const unknownMap = structuredClone(trStar);
  unknownMap.mappingId = "nonexistent_mapping_v99";
  assert.throws(() => validateTraceForReplay(unknownMap, 2), /Unsupported mappingId/);
  runReplayCliExpectFail(unknownMap, 2);
});
