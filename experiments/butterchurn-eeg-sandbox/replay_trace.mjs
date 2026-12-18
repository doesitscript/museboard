/**
 * Capability: Isolated Butterchurn EEG preset-sandbox proof (DOE-104 / DOE-102).
 * Standalone fail-closed fresh-run trace reconstruction CLI (W03 / F02 / F03 / W05).
 * Dispatches validation by trace.mappingId and presetName across supported mappings,
 * enforces schema/contract/initialState/checkpoint consistency, and replays ordered
 * operations (including reset, gap_start, gap_end, config_change, and mapping_change).
 */

import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import {
  createInitialState,
  getMappingContract,
  validateAndNormalizeConfig,
} from "./mapping_core.mjs";
import { startSandboxServer } from "./sandbox_server.mjs";
import {
  compareRgbaArrays,
  passesReplayImageGate,
  sha256Hex,
} from "./run_proof_matrix.mjs";

const EXACT_CONTRACT_KEYS = [
  "channelId",
  "units",
  "sampleRateHz",
  "windowSamples",
  "hopSamples",
  "deadbandUv",
  "vRefUv",
  "q1Decay",
  "q1Gain",
  "zoomBase",
  "zoomScale",
  "gapTimestampFactor",
];

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i += 2) {
    const key = argv[i];
    const val = argv[i + 1];
    if (key.startsWith("--")) {
      args[key.slice(2)] = val;
    }
  }
  return args;
}

export function strictMaxObjDiff(actual, expected, requiredKeys, label = "object") {
  if (!actual || typeof actual !== "object") {
    throw new Error(`Missing or non-object actual ${label}`);
  }
  if (!expected || typeof expected !== "object") {
    throw new Error(`Missing or non-object expected ${label}`);
  }
  let maxDiff = 0;
  for (const k of requiredKeys) {
    const aVal = actual[k];
    const eVal = expected[k];
    if (typeof aVal !== "number" || !Number.isFinite(aVal)) {
      throw new Error(`Actual ${label}.${k} must be a finite number, got ${String(aVal)}`);
    }
    if (typeof eVal !== "number" || !Number.isFinite(eVal)) {
      throw new Error(`Expected ${label}.${k} must be a finite number, got ${String(eVal)}`);
    }
    const d = Math.abs(aVal - eVal);
    if (d > maxDiff) maxDiff = d;
  }
  return maxDiff;
}

function assertFiniteNumber(val, label) {
  if (typeof val !== "number" || !Number.isFinite(val)) {
    throw new Error(`${label} must be a finite number, got ${String(val)}`);
  }
}

export function validateTraceForReplay(trace, checkpointStep) {
  if (!trace || typeof trace !== "object" || Array.isArray(trace)) {
    throw new Error("Trace must be a JSON object");
  }
  if (!Number.isInteger(checkpointStep) || checkpointStep < 1) {
    throw new Error(`Invalid checkpoint step: ${String(checkpointStep)}`);
  }

  const initialContract = getMappingContract(trace.mappingId);

  if (trace.schemaVersion !== initialContract.schemaVersion) {
    throw new Error(
      `Unsupported trace schemaVersion: ${String(trace.schemaVersion)} !== ${initialContract.schemaVersion}`,
    );
  }
  if (trace.presetName !== initialContract.presetName) {
    throw new Error(
      `Unsupported presetName for ${initialContract.mappingId}: ${String(trace.presetName)} !== ${initialContract.presetName}`,
    );
  }
  if (trace.engineVersion !== initialContract.engineVersion) {
    throw new Error(
      `Unsupported engineVersion: ${String(trace.engineVersion)} !== ${initialContract.engineVersion}`,
    );
  }

  if (!trace.contract || typeof trace.contract !== "object") {
    throw new Error("Trace is missing contract metadata");
  }
  for (const key of EXACT_CONTRACT_KEYS) {
    if (trace.contract[key] !== initialContract[key]) {
      throw new Error(
        `Trace contract mismatch for ${key}: ${String(trace.contract[key])} !== ${String(initialContract[key])}`,
      );
    }
  }
  if (typeof initialContract.spectralPowerFloorUv2 === "number") {
    if (trace.contract.spectralPowerFloorUv2 !== initialContract.spectralPowerFloorUv2) {
      throw new Error(
        `Trace contract mismatch for spectralPowerFloorUv2: ${String(trace.contract.spectralPowerFloorUv2)} !== ${String(initialContract.spectralPowerFloorUv2)}`,
      );
    }
    if (trace.contract.bandPowerRefUv2 !== initialContract.bandPowerRefUv2) {
      throw new Error(
        `Trace contract mismatch for bandPowerRefUv2: ${String(trace.contract.bandPowerRefUv2)} !== ${String(initialContract.bandPowerRefUv2)}`,
      );
    }
  }
  if (typeof initialContract.spectralEnergyScaleUv2 === "number") {
    if (trace.contract.spectralEnergyScaleUv2 !== initialContract.spectralEnergyScaleUv2) {
      throw new Error(
        `Trace contract mismatch for spectralEnergyScaleUv2: ${String(trace.contract.spectralEnergyScaleUv2)} !== ${String(initialContract.spectralEnergyScaleUv2)}`,
      );
    }
  }
  assertFiniteNumber(trace.contract.gapTimeoutMs, "trace.contract.gapTimeoutMs");
  if (trace.contract.gapTimeoutMs <= 0) {
    throw new Error("trace.contract.gapTimeoutMs must be > 0");
  }

  const tol = trace.contract.tolerances;
  if (!tol || typeof tol !== "object") {
    throw new Error("Trace contract is missing tolerances");
  }
  const expectedTol = initialContract.tolerances;
  for (const [key, maxAllowed] of Object.entries({
    numericalMaxAbsDiff: expectedTol.numericalMaxAbsDiff,
    imageReplayMapeMax: expectedTol.imageReplayMapeMax,
    imageReplayMaxChannelDiff: expectedTol.imageReplayMaxChannelDiff,
    imageReplayFractionGt2Max: expectedTol.imageReplayFractionGt2Max,
  })) {
    assertFiniteNumber(tol[key], `trace.contract.tolerances.${key}`);
    if (tol[key] < 0 || tol[key] > maxAllowed) {
      throw new Error(
        `Trace tolerance ${key}=${tol[key]} exceeds contract limit ${maxAllowed}`,
      );
    }
  }

  if (!trace.initialState || typeof trace.initialState !== "object") {
    throw new Error("Trace is missing initialState");
  }
  if (
    trace.initialState.mappingId !== undefined &&
    trace.initialState.mappingId !== initialContract.mappingId
  ) {
    throw new Error(
      `Unsupported initialState.mappingId: ${String(trace.initialState.mappingId)} !== ${initialContract.mappingId}`,
    );
  }
  if (
    trace.initialState.presetName !== undefined &&
    trace.initialState.presetName !== initialContract.presetName
  ) {
    throw new Error(
      `Unsupported initialState.presetName: ${String(trace.initialState.presetName)} !== ${initialContract.presetName}`,
    );
  }
  const normalizedInitConfig = validateAndNormalizeConfig(
    trace.initialState.config,
    undefined,
    initialContract,
  );
  const supportedInitial = createInitialState(normalizedInitConfig, initialContract);
  if (trace.initialState.stepIndex !== supportedInitial.stepIndex) {
    throw new Error(
      `Unsupported initialState.stepIndex: expected ${supportedInitial.stepIndex}, got ${String(trace.initialState.stepIndex)}`,
    );
  }
  if (trace.initialState.eventIndex !== supportedInitial.eventIndex) {
    throw new Error(
      `Unsupported initialState.eventIndex: expected ${supportedInitial.eventIndex}, got ${String(trace.initialState.eventIndex)}`,
    );
  }
  if (trace.initialState.signalRenderCount !== supportedInitial.signalRenderCount) {
    throw new Error(
      `Unsupported initialState.signalRenderCount: expected ${supportedInitial.signalRenderCount}, got ${String(trace.initialState.signalRenderCount)}`,
    );
  }
  if (trace.initialState.lastSourceTimeSec !== supportedInitial.lastSourceTimeSec) {
    throw new Error(
      `Unsupported initialState.lastSourceTimeSec: expected null, got ${String(trace.initialState.lastSourceTimeSec)}`,
    );
  }
  if (trace.initialState.inGap !== supportedInitial.inGap) {
    throw new Error(
      `Unsupported initialState.inGap: expected ${String(supportedInitial.inGap)}, got ${String(trace.initialState.inGap)}`,
    );
  }
  if (trace.initialState.status !== supportedInitial.status) {
    throw new Error(
      `Unsupported initialState.status: expected ${supportedInitial.status}, got ${String(trace.initialState.status)}`,
    );
  }
  const initPropDiff = strictMaxObjDiff(
    trace.initialState.properties,
    supportedInitial.properties,
    initialContract.propertyKeys,
    "initialState.properties",
  );
  if (initPropDiff > tol.numericalMaxAbsDiff) {
    throw new Error(
      `Unsupported initialState.properties: maxDiff=${initPropDiff} > ${tol.numericalMaxAbsDiff}`,
    );
  }

  if (!Array.isArray(trace.operations) || trace.operations.length === 0) {
    throw new Error("Trace must include a non-empty ordered operations array");
  }
  for (let i = 0; i < trace.operations.length; i += 1) {
    const op = trace.operations[i];
    if (!op || typeof op !== "object") {
      throw new Error(`Trace operations[${i}] must be an object`);
    }
    assertFiniteNumber(op.hostTimeMs, `operations[${i}].hostTimeMs`);
    if (op.hostTimeMs < 0) {
      throw new Error(`operations[${i}].hostTimeMs must be >= 0`);
    }
    if (op.op === "samples") {
      if (!Array.isArray(op.samples) || op.samples.length === 0) {
        throw new Error(`operations[${i}].samples must be a non-empty array`);
      }
      assertFiniteNumber(op.startSourceTimeSec, `operations[${i}].startSourceTimeSec`);
      if (op.startSourceTimeSec < 0) {
        throw new Error(`operations[${i}].startSourceTimeSec must be >= 0`);
      }
      if (op.sampleRateHz !== initialContract.sampleRateHz) {
        throw new Error(`operations[${i}].sampleRateHz mismatch`);
      }
      for (let j = 0; j < op.samples.length; j += 1) {
        assertFiniteNumber(op.samples[j], `operations[${i}].samples[${j}]`);
      }
    } else if (op.op === "event") {
      if (typeof op.kind !== "string" || op.kind.length === 0) {
        throw new Error(`operations[${i}].kind must be a non-empty string`);
      }
      if (op.kind === "mapping_change") {
        const target = getMappingContract(op.payload?.mappingId);
        if (target.presetName !== initialContract.presetName) {
          throw new Error(
            `operations[${i}] mapping_change crosses preset boundary (${target.presetName} !== ${initialContract.presetName})`,
          );
        }
      }
    } else {
      throw new Error(`Unsupported operations[${i}].op: ${String(op.op)}`);
    }
  }

  if (!Array.isArray(trace.steps)) {
    throw new Error("Trace is missing steps array");
  }
  const expectedStep = trace.steps.find((s) => s && s.stepIndex === checkpointStep);
  if (!expectedStep) {
    throw new Error(`Checkpoint step ${checkpointStep} not found in trace.steps`);
  }
  const stepContract = getMappingContract(expectedStep.mappingId ?? trace.mappingId);
  if (stepContract.presetName !== initialContract.presetName) {
    throw new Error(
      `Checkpoint step ${checkpointStep} mappingId ${stepContract.mappingId} belongs to ${stepContract.presetName}, not ${initialContract.presetName}`,
    );
  }
  assertFiniteNumber(expectedStep.windowStartSec, `step[${checkpointStep}].windowStartSec`);
  assertFiniteNumber(expectedStep.windowEndSec, `step[${checkpointStep}].windowEndSec`);
  validateAndNormalizeConfig(expectedStep.config, undefined, stepContract);
  strictMaxObjDiff(
    expectedStep.features,
    expectedStep.features,
    stepContract.featureKeys,
    `step[${checkpointStep}].features`,
  );
  strictMaxObjDiff(
    expectedStep.properties,
    expectedStep.properties,
    stepContract.propertyKeys,
    `step[${checkpointStep}].properties`,
  );

  const expectedCheckpoint = trace.checkpoints?.[String(checkpointStep)];
  if (!expectedCheckpoint || typeof expectedCheckpoint !== "object") {
    throw new Error(`Trace checkpoints["${checkpointStep}"] is missing`);
  }
  if (
    typeof expectedCheckpoint.rgbaSha256 !== "string" ||
    !/^[0-9a-f]{64}$/i.test(expectedCheckpoint.rgbaSha256)
  ) {
    throw new Error(`Trace checkpoints["${checkpointStep}"].rgbaSha256 is missing or invalid`);
  }
  if (
    typeof expectedCheckpoint.pngBase64 !== "string" ||
    expectedCheckpoint.pngBase64.length === 0
  ) {
    throw new Error(`Trace checkpoints["${checkpointStep}"].pngBase64 is missing`);
  }
  const ckptFeatureDiff = strictMaxObjDiff(
    expectedCheckpoint.features,
    expectedStep.features,
    stepContract.featureKeys,
    `checkpoints[${checkpointStep}].features`,
  );
  if (ckptFeatureDiff > tol.numericalMaxAbsDiff) {
    throw new Error(
      `Checkpoint ${checkpointStep} features disagree with step ${checkpointStep}: maxDiff=${ckptFeatureDiff} > ${tol.numericalMaxAbsDiff}`,
    );
  }
  const ckptPropDiff = strictMaxObjDiff(
    expectedCheckpoint.properties,
    expectedStep.properties,
    stepContract.propertyKeys,
    `checkpoints[${checkpointStep}].properties`,
  );
  if (ckptPropDiff > tol.numericalMaxAbsDiff) {
    throw new Error(
      `Checkpoint ${checkpointStep} properties disagree with step ${checkpointStep}: maxDiff=${ckptPropDiff} > ${tol.numericalMaxAbsDiff}`,
    );
  }

  return {
    initialContract,
    stepContract,
    expectedStep,
    expectedCheckpoint,
    tolerances: tol,
  };
}

async function main() {
  const args = parseArgs(process.argv);
  if (!args.trace) {
    throw new Error("--trace <path> is required");
  }
  const tracePath = path.resolve(args.trace);
  const checkpointStep = Number(args.checkpoint ?? 25);
  const outPath = args.out
    ? path.resolve(args.out)
    : path.join(path.dirname(tracePath), "replay-verification.json");

  let trace;
  let validated;
  try {
    trace = JSON.parse(fs.readFileSync(tracePath, "utf8"));
    validated = validateTraceForReplay(trace, checkpointStep);
  } catch (err) {
    const failureReport = {
      tracePath,
      checkpointStep,
      reconstructedAt: new Date().toISOString(),
      allPassed: false,
      validationError: err instanceof Error ? err.message : String(err),
    };
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, JSON.stringify(failureReport, null, 2));
    console.error(`Replay validation failed: ${failureReport.validationError}`);
    process.exitCode = 1;
    return;
  }

  const { stepContract, expectedStep, expectedCheckpoint, tolerances: tol } = validated;

  const server = await startSandboxServer({ port: 0 });
  const browser = await chromium.launch({ headless: true });

  try {
    const context = await browser.newContext({ viewport: { width: 1100, height: 800 } });
    const page = await context.newPage();
    await page.goto(server.url, { waitUntil: "networkidle" });
    await page.waitForFunction(() => window.__SANDBOX_READY__ === true);

    const replayResult = await page.evaluate(
      ({ traceData, targetStep }) => {
        const H = window.__SANDBOX_HARNESS__;
        const pane = H.createSandboxPaneForMapping({
          container: H.getStage(),
          instanceId: `replay-${traceData.instanceId}`,
          mappingId: traceData.mappingId,
          config: traceData.initialState.config,
          gapTimeoutMs: traceData.contract.gapTimeoutMs,
        });

        for (let i = 0; i < traceData.operations.length; i += 1) {
          const op = traceData.operations[i];
          if (op.op === "event") {
            if (op.kind === "implicit_gap_detected") {
              continue;
            }
            if (op.kind === "silent_timeout_gap") {
              pane.onRenderTick(op.hostTimeMs);
              continue;
            }
            if (op.kind === "reset") {
              pane.applyEvent(
                {
                  kind: "reset",
                  mappingId: op.payload?.mappingId,
                  config: op.payload?.config,
                  sourceTimeSec: op.sourceTimeSec,
                  payload: op.payload,
                },
                op.hostTimeMs,
              );
              continue;
            }
            if (op.kind === "mapping_change") {
              pane.applyEvent(
                {
                  kind: "mapping_change",
                  mappingId: op.payload?.mappingId,
                  config: op.payload?.config,
                  sourceTimeSec: op.sourceTimeSec,
                },
                op.hostTimeMs,
              );
              continue;
            }
            if (op.kind === "config_change") {
              pane.applyEvent(
                {
                  kind: "config_change",
                  config: op.payload,
                  sourceTimeSec: op.sourceTimeSec,
                },
                op.hostTimeMs,
              );
              continue;
            }
            pane.applyEvent(
              {
                kind: op.kind,
                sourceTimeSec: op.sourceTimeSec,
                payload: op.payload,
              },
              op.hostTimeMs,
            );
          } else if (op.op === "samples") {
            const res = pane.pushSamples(
              op.samples,
              op.startSourceTimeSec,
              op.sampleRateHz,
              op.hostTimeMs,
            );
            if (res.state.stepIndex >= targetStep) {
              break;
            }
          }
        }

        const state = pane.getState();
        const pixels = pane.captureSignalPixels();
        const pngDataUrl = pane.capturePngDataUrl();
        pane.dispose();
        return {
          state,
          pixels,
          pngDataUrl,
          webglInfo: H.getWebglInfo(),
        };
      },
      { traceData: trace, targetStep: checkpointStep },
    );

    const propertyDiff = strictMaxObjDiff(
      replayResult.state.properties,
      expectedStep.properties,
      stepContract.propertyKeys,
      "properties",
    );
    const featureDiff = strictMaxObjDiff(
      replayResult.state.lastFeatures,
      expectedStep.features,
      stepContract.featureKeys,
      "features",
    );
    const sourceTimeDiff = Math.abs(
      replayResult.state.lastSourceTimeSec - expectedStep.windowEndSec,
    );
    const stepAndConfigMatch =
      replayResult.state.stepIndex === checkpointStep &&
      replayResult.state.status === "active" &&
      replayResult.state.mappingId === stepContract.mappingId &&
      sourceTimeDiff <= tol.numericalMaxAbsDiff &&
      replayResult.state.config.phaseGain === expectedStep.config.phaseGain &&
      replayResult.state.config.colorPaletteMode === expectedStep.config.colorPaletteMode;

    const expectedPixels = await page.evaluate(async (b64) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
      });
      const c = document.createElement("canvas");
      c.width = 320;
      c.height = 180;
      const ctx = c.getContext("2d");
      ctx.drawImage(img, 0, 0);
      return Array.from(ctx.getImageData(0, 0, 320, 180).data);
    }, expectedCheckpoint.pngBase64);

    const cmp = compareRgbaArrays(replayResult.pixels, expectedPixels);
    const imageComparison = {
      ...cmp,
      expectedSha256: expectedCheckpoint.rgbaSha256,
      reconstructedSha256: sha256Hex(replayResult.pixels),
      exactSha256Match: sha256Hex(replayResult.pixels) === expectedCheckpoint.rgbaSha256,
    };

    const screenshotOut = path.join(
      path.dirname(outPath),
      "screenshots",
      `reconstructed-${stepContract.mappingId}-step-${checkpointStep}.png`,
    );
    fs.mkdirSync(path.dirname(screenshotOut), { recursive: true });
    fs.writeFileSync(
      screenshotOut,
      Buffer.from(replayResult.pngDataUrl.replace(/^data:image\/png;base64,/, ""), "base64"),
    );

    const numericalPass =
      stepAndConfigMatch &&
      propertyDiff <= tol.numericalMaxAbsDiff &&
      featureDiff <= tol.numericalMaxAbsDiff;
    const imagePass = passesReplayImageGate(imageComparison, tol);

    const report = {
      schemaVersion: trace.schemaVersion,
      mappingId: stepContract.mappingId,
      presetName: stepContract.presetName,
      tracePath,
      checkpointStep,
      reconstructedAt: new Date().toISOString(),
      environment: {
        ...replayResult.webglInfo,
        nodeVersion: process.version,
      },
      tolerances: tol,
      numerical: {
        passed: numericalPass,
        stepAndConfigMatch,
        sourceTimeAbsDiff: sourceTimeDiff,
        maxPropertyAbsDiff: propertyDiff,
        maxFeatureAbsDiff: featureDiff,
        expectedProperties: expectedStep.properties,
        reconstructedProperties: replayResult.state.properties,
      },
      image: {
        passed: imagePass,
        screenshotPath: screenshotOut,
        comparison: imageComparison,
      },
      allPassed: numericalPass && imagePass,
    };

    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, JSON.stringify(report, null, 2));
    console.log(
      `Replay [${stepContract.mappingId}] checkpoint ${checkpointStep}: numericalPass=${numericalPass} (maxPropDiff=${propertyDiff}), imagePass=${imagePass} (MAPE=${imageComparison.mape}, maxCh=${imageComparison.maxChannelDiff}, fracGt2=${imageComparison.fractionPixelsDiffGt2})`,
    );
    console.log(`Saved replay verification to ${outPath}`);

    if (!report.allPassed) {
      process.exitCode = 1;
    }
  } finally {
    await browser.close();
    await server.close();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  await main();
}
