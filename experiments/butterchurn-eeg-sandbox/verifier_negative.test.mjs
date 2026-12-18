/**
 * Capability: Isolated Butterchurn EEG preset-sandbox proof (DOE-104 / DOE-102).
 * Negative verifier regressions (F03): proves replay_trace.mjs and validateTraceForReplay
 * fail closed (non-zero exit, allPassed !== true) on corrupted contracts, missing numerical
 * expectations, unsupported schema/mapping metadata, missing checkpoints, or NaN fields.
 */

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createSandboxEngine } from "./mapping_core.mjs";
import { generateSineFixture } from "./synthetic_fixtures.mjs";
import { strictMaxObjDiff, validateTraceForReplay } from "./replay_trace.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const replayCliPath = path.join(__dirname, "replay_trace.mjs");

function buildValidSyntheticTrace() {
  const fix = generateSineFixture({ amplitudeUv: 40, durationSec: 1 });
  const eng = createSandboxEngine();
  eng.pushSamples(fix.samples.slice(0, 64), 0, 256, 0);
  const tr = eng.getTrace(fix.meta);
  tr.checkpoints = {
    1: {
      stepIndex: 1,
      properties: { ...tr.steps[0].properties },
      features: { ...tr.steps[0].features },
      rgbaSha256: "a".repeat(64),
      pngBase64: "iVBORw0KGgo=",
    },
  };
  return tr;
}

function runReplayCliExpectFail(traceObj, checkpoint = 1) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "doe104-neg-"));
  try {
    const traceFile = path.join(tmpDir, "corrupt-trace.json");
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

test("F03: strictMaxObjDiff rejects missing, null, or NaN fields instead of returning 0", () => {
  assert.throws(
    () => strictMaxObjDiff({ q1: 1 }, {}, ["q1"], "properties"),
    /must be a finite number/,
  );
  assert.throws(
    () => strictMaxObjDiff({ q1: 1 }, { q1: Number.NaN }, ["q1"], "properties"),
    /must be a finite number/,
  );
  assert.throws(
    () => strictMaxObjDiff({ q1: null }, { q1: 1 }, ["q1"], "properties"),
    /must be a finite number/,
  );
});

test("F03: altered contract.vRefUv=5000 fails closed in validator and CLI", () => {
  const tr = buildValidSyntheticTrace();
  tr.contract.vRefUv = 5000;
  assert.throws(() => validateTraceForReplay(tr, 1), /Trace contract mismatch for vRefUv/);
  runReplayCliExpectFail(tr, 1);
});

test("F03: empty expected step properties and features fail closed in validator and CLI", () => {
  const tr = buildValidSyntheticTrace();
  tr.steps[0].properties = {};
  tr.steps[0].features = {};
  assert.throws(() => validateTraceForReplay(tr, 1), /must be a finite number/);
  runReplayCliExpectFail(tr, 1);
});

test("F03: loosened tolerances, wrong mappingId, missing operations, and missing checkpoint fail closed", () => {
  const looseTol = buildValidSyntheticTrace();
  looseTol.contract.tolerances.numericalMaxAbsDiff = 1.0;
  assert.throws(() => validateTraceForReplay(looseTol, 1), /exceeds contract limit/);
  runReplayCliExpectFail(looseTol, 1);

  const wrongMapping = buildValidSyntheticTrace();
  wrongMapping.mappingId = "unverified_mapping";
  assert.throws(() => validateTraceForReplay(wrongMapping, 1), /Unsupported mappingId/);
  runReplayCliExpectFail(wrongMapping, 1);

  const noOps = buildValidSyntheticTrace();
  delete noOps.operations;
  assert.throws(() => validateTraceForReplay(noOps, 1), /non-empty ordered operations array/);
  runReplayCliExpectFail(noOps, 1);

  const noCheckpoint = buildValidSyntheticTrace();
  delete noCheckpoint.checkpoints["1"];
  assert.throws(() => validateTraceForReplay(noCheckpoint, 1), /checkpoints\["1"\] is missing/);
  runReplayCliExpectFail(noCheckpoint, 1);
});

test("F03: finite but unsupported initialState fields fail closed in validator and CLI", () => {
  const badInitProp = buildValidSyntheticTrace();
  badInitProp.initialState.properties.q1 = 123;
  assert.throws(() => validateTraceForReplay(badInitProp, 1), /Unsupported initialState\.properties/);
  runReplayCliExpectFail(badInitProp, 1);

  const badInitStatus = buildValidSyntheticTrace();
  badInitStatus.initialState.status = "active";
  assert.throws(() => validateTraceForReplay(badInitStatus, 1), /Unsupported initialState\.status/);
  runReplayCliExpectFail(badInitStatus, 1);
});

test("F03: disagreeing checkpoint and step expectations fail closed in validator and CLI", () => {
  const disagreeProp = buildValidSyntheticTrace();
  disagreeProp.checkpoints["1"].properties.q1 = 999;
  assert.throws(
    () => validateTraceForReplay(disagreeProp, 1),
    /Checkpoint 1 properties disagree with step 1/,
  );
  runReplayCliExpectFail(disagreeProp, 1);

  const disagreeFeature = buildValidSyntheticTrace();
  disagreeFeature.checkpoints["1"].features.acRmsUv = 999;
  assert.throws(
    () => validateTraceForReplay(disagreeFeature, 1),
    /Checkpoint 1 features disagree with step 1/,
  );
  runReplayCliExpectFail(disagreeFeature, 1);
});
