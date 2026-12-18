/**
 * Capability: Isolated Butterchurn EEG preset-sandbox proof (DOE-104 / DOE-102).
 * Browser WebGL2 proof matrix (W03) exercising all 10 behavior cases and saving
 * machine-readable trace, summary JSON, and screenshots under .artifacts/doe-104-sandbox/.
 */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { MAPPING_CONTRACT } from "./mapping_core.mjs";
import { startSandboxServer } from "./sandbox_server.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..", "..");
const defaultOutDir = path.join(repoRoot, ".artifacts", "doe-104-sandbox");

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

export function compareRgbaArrays(a, b, width = 320, height = 180) {
  if (a.length !== b.length) {
    throw new Error(`RGBA length mismatch: ${a.length} vs ${b.length}`);
  }
  const pixelCount = width * height;
  let totalAbsDiff = 0;
  let maxChannelDiff = 0;
  let pixelsDiffGt2 = 0;
  let pixelsChangedAny = 0;

  for (let p = 0; p < pixelCount; p += 1) {
    const idx = p * 4;
    let pixMax = 0;
    for (let c = 0; c < 4; c += 1) {
      const diff = Math.abs(a[idx + c] - b[idx + c]);
      totalAbsDiff += diff;
      if (diff > pixMax) pixMax = diff;
      if (diff > maxChannelDiff) maxChannelDiff = diff;
    }
    if (pixMax > 0) pixelsChangedAny += 1;
    if (pixMax > 2) pixelsDiffGt2 += 1;
  }

  const mape = totalAbsDiff / (pixelCount * 4);
  const fractionPixelsDiffGt2 = pixelsDiffGt2 / pixelCount;

  const centroidA = computeLuminanceCentroid(a, width, height);
  const centroidB = computeLuminanceCentroid(b, width, height);
  const centroidShiftPx = Math.hypot(
    centroidA.cx - centroidB.cx,
    centroidA.cy - centroidB.cy,
  );

  return {
    mape,
    maxChannelDiff,
    pixelsChangedAny,
    pixelsDiffGt2,
    fractionPixelsDiffGt2,
    centroidShiftPx,
    centroidA,
    centroidB,
  };
}

export function computeLuminanceCentroid(rgba, width = 320, height = 180) {
  let sumLum = 0;
  let sumX = 0;
  let sumY = 0;
  let nonBlackPixels = 0;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const idx = (y * width + x) * 4;
      const lum = 0.2126 * rgba[idx] + 0.7152 * rgba[idx + 1] + 0.0722 * rgba[idx + 2];
      if (lum > 4) {
        nonBlackPixels += 1;
      }
      sumLum += lum;
      sumX += x * lum;
      sumY += y * lum;
    }
  }

  return {
    cx: sumLum > 0 ? sumX / sumLum : width / 2,
    cy: sumLum > 0 ? sumY / sumLum : height / 2,
    meanLuminance: sumLum / (width * height),
    nonBlackRatio: nonBlackPixels / (width * height),
  };
}

export function passesReplayImageGate(cmp, tol = MAPPING_CONTRACT.tolerances) {
  return (
    cmp.mape <= tol.imageReplayMapeMax &&
    cmp.maxChannelDiff <= tol.imageReplayMaxChannelDiff &&
    cmp.fractionPixelsDiffGt2 <= tol.imageReplayFractionGt2Max
  );
}

export function sha256Hex(bufferOrArray) {
  return crypto.createHash("sha256").update(Uint8Array.from(bufferOrArray)).digest("hex");
}

function saveDataUrlPng(dataUrl, filePath) {
  const base64 = dataUrl.replace(/^data:image\/png;base64,/, "");
  fs.writeFileSync(filePath, Buffer.from(base64, "base64"));
}

function maxPropDiff(a, b) {
  const keys = ["q1", "zoom", "t1", "t2", "t3", "t4", "t5", "t6"];
  let maxDiff = 0;
  for (const k of keys) {
    const d = Math.abs(a[k] - b[k]);
    if (d > maxDiff) maxDiff = d;
  }
  return maxDiff;
}

function parseOutDirArg(argv) {
  const idx = argv.indexOf("--out-dir");
  if (idx !== -1 && argv[idx + 1]) {
    return path.resolve(argv[idx + 1]);
  }
  return defaultOutDir;
}

async function main() {
  const outDir = parseOutDirArg(process.argv);
  ensureDir(outDir);
  const screenshotsDir = path.join(outDir, "screenshots");
  ensureDir(screenshotsDir);

  const server = await startSandboxServer({ port: 0 });
  const browser = await chromium.launch({ headless: true });

  const cases = [];
  const recordCase = (id, passed, details) => {
    cases.push({ id, passed, details });
    const tag = passed ? "PASS" : "FAIL";
    console.log(`[${tag}] ${id}`);
  };

  try {
    const context = await browser.newContext({ viewport: { width: 1100, height: 800 } });
    const page = await context.newPage();
    const pageErrors = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto(server.url, { waitUntil: "networkidle" });
    await page.waitForFunction(() => window.__SANDBOX_READY__ === true);

    const envInfo = await page.evaluate(() => ({
      ...window.__SANDBOX_HARNESS__.getWebglInfo(),
    }));
    envInfo.nodeVersion = process.version;
    envInfo.executedAt = new Date().toISOString();

    if (!envInfo.webgl2) {
      throw new Error("WebGL2 is unavailable in headless Chromium");
    }

    // 1. No first input
    const case1 = await page.evaluate(() => {
      const H = window.__SANDBOX_HARNESS__;
      const pane = H.createBrowserSandboxPane({
        container: H.getStage(),
        instanceId: "case1-no-input",
      });
      for (let t = 0; t < 15; t += 1) {
        pane.onRenderTick((t + 1) * 33);
      }
      const state = pane.getState();
      const pres = pane.getPresentationState();
      const pixels = pane.captureSignalPixels();
      const nonZero = pixels.some((v, idx) => idx % 4 !== 3 && v !== 0);
      pane.dispose();
      return { state, pres, nonZero };
    });
    recordCase(
      "01_no_first_input",
      case1.state.stepIndex === 0 &&
        case1.state.signalRenderCount === 0 &&
        case1.state.status === "waiting_for_first_input" &&
        case1.pres.renderTickCount === 15 &&
        !case1.nonZero,
      case1,
    );

    // Helper inside page to run a sine or noisy fixture and collect step checkpoints
    const runFixtureInBrowser = async ({
      instanceId,
      fixtureConfig,
      batchSize = 64,
      ticksPerStep = 1,
      events = [],
      captureAtSteps = [20, 40],
      extraEndTicks = 0,
    }) => {
      return page.evaluate((args) => {
        const H = window.__SANDBOX_HARNESS__;
        const pane = H.createBrowserSandboxPane({
          container: H.getStage(),
          instanceId: args.instanceId,
        });
        const fixture =
          args.fixtureConfig.kind === "noisy"
            ? H.generateNoisyFixture(args.fixtureConfig.params)
            : H.generateSineFixture(args.fixtureConfig.params);

        const fsHz = fixture.meta.sampleRateHz;
        const dt = 1 / fsHz;
        const captures = {};
        const eventsSorted = [...args.events].sort(
          (a, b) => a.atSampleIndex - b.atSampleIndex,
        );
        let eventPtr = 0;
        let hostMs = 0;

        for (let offset = 0; offset < fixture.samples.length; offset += args.batchSize) {
          while (
            eventPtr < eventsSorted.length &&
            eventsSorted[eventPtr].atSampleIndex <= offset
          ) {
            const ev = eventsSorted[eventPtr];
            pane.applyEvent(ev.event, hostMs);
            eventPtr += 1;
          }

          const end = Math.min(offset + args.batchSize, fixture.samples.length);
          const chunk = fixture.samples.slice(offset, end);
          const res = pane.pushSamples(chunk, offset * dt, fsHz, hostMs);
          hostMs += (chunk.length / fsHz) * 1000;

          for (let t = 0; t < args.ticksPerStep; t += 1) {
            pane.onRenderTick(hostMs + t * 16);
          }

          for (const step of res.emittedSteps) {
            if (args.captureAtSteps.includes(step.stepIndex)) {
              captures[step.stepIndex] = {
                stepIndex: step.stepIndex,
                properties: step.properties,
                features: step.features,
                pixels: pane.captureSignalPixels(),
                pngDataUrl: pane.capturePngDataUrl(),
              };
            }
          }
        }

        // Capture after any trailing config_change at end or extra ticks
        const beforeExtraTicksPixels = pane.captureSignalPixels();
        for (let e = 0; e < args.extraEndTicks; e += 1) {
          pane.onRenderTick(hostMs + (e + 1) * 16);
        }
        const afterExtraTicksPixels = pane.captureSignalPixels();

        const trace = pane.getTrace(fixture.meta);
        const finalState = pane.getState();
        const finalPres = pane.getPresentationState();
        pane.dispose();
        return {
          captures,
          beforeExtraTicksPixels,
          afterExtraTicksPixels,
          trace,
          finalState,
          finalPres,
        };
      }, {
        instanceId,
        fixtureConfig,
        batchSize,
        ticksPerStep,
        events,
        captureAtSteps,
        extraEndTicks,
      });
    };

    // 2. Constant valid input (15 uV, 10s = 40 steps)
    const constRun = await runFixtureInBrowser({
      instanceId: "case2-constant",
      fixtureConfig: {
        kind: "sine",
        params: { id: "constant_valid", dcOffsetUv: 15.0, amplitudeUv: 0.0, durationSec: 10.0 },
      },
      captureAtSteps: [1, 20, 40],
      extraEndTicks: 25,
    });
    const constTickDiff = compareRgbaArrays(
      constRun.beforeExtraTicksPixels,
      constRun.afterExtraTicksPixels,
    );
    const constMaxQ1 = Math.max(...constRun.trace.steps.map((s) => Math.abs(s.properties.q1)));
    saveDataUrlPng(
      constRun.captures[20].pngDataUrl,
      path.join(screenshotsDir, "constant-valid-step-20.png"),
    );
    recordCase(
      "02_constant_valid",
      constRun.finalState.stepIndex === 40 &&
        constMaxQ1 === 0 &&
        constTickDiff.mape === MAPPING_CONTRACT.tolerances.imageGapAndTickMapeMax &&
        constRun.finalPres.renderTickCount === 65,
      {
        steps: constRun.finalState.stepIndex,
        maxAbsQ1: constMaxQ1,
        extraTickMape: constTickDiff.mape,
        extraTickPixelsChanged: constTickDiff.pixelsChangedAny,
        centroidStep20: computeLuminanceCentroid(constRun.captures[20].pixels),
      },
    );

    // 3. Below-resolution tiny variation (±0.10 uV at 8 Hz = 2 exact cycles/window -> AC RMS ~0.0707 uV <= 0.25 uV)
    const belowResRun = await runFixtureInBrowser({
      instanceId: "case3-below-res",
      fixtureConfig: {
        kind: "sine",
        params: {
          id: "below_resolution_tiny",
          dcOffsetUv: 15.0,
          amplitudeUv: 0.1,
          freqHz: 8.0,
          durationSec: 10.0,
        },
      },
      captureAtSteps: [20, 40],
    });
    const belowMaxQ1 = Math.max(...belowResRun.trace.steps.map((s) => Math.abs(s.properties.q1)));
    const belowVsConst20 = compareRgbaArrays(
      belowResRun.captures[20].pixels,
      constRun.captures[20].pixels,
    );
    recordCase(
      "03_below_resolution_tiny",
      belowMaxQ1 === 0 && passesReplayImageGate(belowVsConst20),
      {
        maxAcRmsUv: Math.max(...belowResRun.trace.steps.map((s) => s.features.acRmsUv)),
        maxAbsQ1: belowMaxQ1,
        mapeVsConstantStep20: belowVsConst20.mape,
        maxChannelDiffVsConstantStep20: belowVsConst20.maxChannelDiff,
        fractionPixelsDiffGt2VsConstantStep20: belowVsConst20.fractionPixelsDiffGt2,
      },
    );

    // 4. Above-resolution small variation (±2.0 uV -> AC RMS ~1.414 uV > 0.25 uV)
    const smallResRun = await runFixtureInBrowser({
      instanceId: "case4-above-res-small",
      fixtureConfig: {
        kind: "sine",
        params: {
          id: "above_resolution_small",
          dcOffsetUv: 15.0,
          amplitudeUv: 2.0,
          freqHz: 10.0,
          durationSec: 10.0,
        },
      },
      captureAtSteps: [20, 40],
    });
    const smallMaxQ1 = Math.max(...smallResRun.trace.steps.map((s) => Math.abs(s.properties.q1)));
    let smallMaxDeltaQ1 = 0;
    for (let i = 0; i < smallResRun.trace.steps.length; i += 1) {
      const prev = i === 0 ? 0 : smallResRun.trace.steps[i - 1].properties.q1;
      const d = Math.abs(smallResRun.trace.steps[i].properties.q1 - prev);
      if (d > smallMaxDeltaQ1) smallMaxDeltaQ1 = d;
    }
    const smallVsConst20 = compareRgbaArrays(
      smallResRun.captures[20].pixels,
      constRun.captures[20].pixels,
    );
    saveDataUrlPng(
      smallResRun.captures[20].pngDataUrl,
      path.join(screenshotsDir, "above-resolution-small-step-20.png"),
    );

    // 5. Larger controlled positive control (±40.0 uV -> AC RMS ~28.28 uV)
    const largeRun = await runFixtureInBrowser({
      instanceId: "case5-large-positive",
      fixtureConfig: {
        kind: "sine",
        params: {
          id: "large_positive_control",
          dcOffsetUv: 15.0,
          amplitudeUv: 40.0,
          freqHz: 10.0,
          durationSec: 10.0,
        },
      },
      captureAtSteps: [1, 4, 10, 20, 25, 40],
    });
    const largeQ1Step20 = largeRun.captures[20].properties.q1;
    const largeQ1Step40 = largeRun.captures[40].properties.q1;
    const largeVsConst20 = compareRgbaArrays(
      largeRun.captures[20].pixels,
      constRun.captures[20].pixels,
    );
    saveDataUrlPng(
      largeRun.captures[20].pngDataUrl,
      path.join(screenshotsDir, "large-positive-step-20.png"),
    );

    recordCase(
      "04_above_resolution_small",
      smallMaxQ1 > 0 &&
        smallMaxDeltaQ1 <= 0.02 &&
        smallMaxQ1 <= 0.2 &&
        smallVsConst20.mape <
          MAPPING_CONTRACT.tolerances.smallVariationMaxRatioToPositive *
            largeVsConst20.mape,
      {
        maxDeltaQ1: smallMaxDeltaQ1,
        maxQ1Horizon40: smallMaxQ1,
        mapeVsConstantStep20: smallVsConst20.mape,
        ratioToPositiveMape: smallVsConst20.mape / largeVsConst20.mape,
      },
    );

    recordCase(
      "05_large_positive_control",
      largeQ1Step20 >= 2.0 &&
        largeQ1Step40 >= 2.0 &&
        largeVsConst20.mape >= MAPPING_CONTRACT.tolerances.positiveControlMapeMin &&
        largeVsConst20.centroidShiftPx >=
          MAPPING_CONTRACT.tolerances.positiveControlCentroidShiftPxMin,
      {
        q1Step20: largeQ1Step20,
        q1Step40: largeQ1Step40,
        zoomStep20: largeRun.captures[20].properties.zoom,
        mapeVsConstantStep20: largeVsConst20.mape,
        centroidShiftPxVsConstantStep20: largeVsConst20.centroidShiftPx,
      },
    );

    // 6. Explicit configuration event at sample 1280 (t = 5.0s, right after step 20)
    const configEventRun = await runFixtureInBrowser({
      instanceId: "case6-config-event",
      fixtureConfig: {
        kind: "sine",
        params: {
          id: "large_positive_control_with_config_event",
          dcOffsetUv: 15.0,
          amplitudeUv: 40.0,
          freqHz: 10.0,
          durationSec: 10.0,
        },
      },
      events: [
        {
          atSampleIndex: 1280,
          event: {
            kind: "config_change",
            sourceTimeSec: 5.0,
            config: { phaseGain: 1.5, colorPaletteMode: "inverted" },
          },
        },
      ],
      captureAtSteps: [20, 25, 40],
    });
    const preEventDiffVsBaseline = compareRgbaArrays(
      configEventRun.captures[20].pixels,
      largeRun.captures[20].pixels,
    );
    const postEventDiffVsBaselineStep25 = compareRgbaArrays(
      configEventRun.captures[25].pixels,
      largeRun.captures[25].pixels,
    );
    const postEventVsStep20 = compareRgbaArrays(
      configEventRun.captures[25].pixels,
      configEventRun.captures[20].pixels,
    );
    saveDataUrlPng(
      configEventRun.captures[25].pngDataUrl,
      path.join(screenshotsDir, "config-event-step-25.png"),
    );

    // Save the canonical trace artifact (W03) with step-25 checkpoint hash + base64 PNG for fresh replay
    const traceArtifactPath = path.join(outDir, "trace-large-positive-control.json");
    const relTracePath = path.relative(repoRoot, traceArtifactPath);
    const relReplayOutPath = path.relative(
      repoRoot,
      path.join(outDir, "replay-verification.json"),
    );
    const traceArtifact = {
      ...configEventRun.trace,
      replayCommand: `node experiments/butterchurn-eeg-sandbox/replay_trace.mjs --trace ${relTracePath} --checkpoint 25 --out ${relReplayOutPath}`,
      checkpoints: {
        20: {
          stepIndex: 20,
          properties: configEventRun.captures[20].properties,
          features: configEventRun.captures[20].features,
          rgbaSha256: sha256Hex(configEventRun.captures[20].pixels),
          pngBase64: configEventRun.captures[20].pngDataUrl.replace(
            /^data:image\/png;base64,/,
            "",
          ),
        },
        25: {
          stepIndex: 25,
          properties: configEventRun.captures[25].properties,
          features: configEventRun.captures[25].features,
          rgbaSha256: sha256Hex(configEventRun.captures[25].pixels),
          pngBase64: configEventRun.captures[25].pngDataUrl.replace(
            /^data:image\/png;base64,/,
            "",
          ),
        },
      },
    };
    fs.writeFileSync(traceArtifactPath, JSON.stringify(traceArtifact, null, 2));

    recordCase(
      "06_explicit_config_event",
      passesReplayImageGate(preEventDiffVsBaseline) &&
        configEventRun.captures[25].properties.q1 > largeRun.captures[25].properties.q1 &&
        postEventDiffVsBaselineStep25.mape >= 5.0 &&
        postEventVsStep20.mape >= 1.0 &&
        configEventRun.trace.events.some((e) => e.kind === "config_change"),
      {
        preEventStep20MapeVsBaseline: preEventDiffVsBaseline.mape,
        preEventStep20MaxChannelDiff: preEventDiffVsBaseline.maxChannelDiff,
        preEventStep20FractionGt2: preEventDiffVsBaseline.fractionPixelsDiffGt2,
        postEventStep25MapeVsBaselineStep25: postEventDiffVsBaselineStep25.mape,
        postEventStep25MapeVsStep20: postEventVsStep20.mape,
        baselineStep25Q1: largeRun.captures[25].properties.q1,
        step25Q1: configEventRun.captures[25].properties.q1,
        step40Q1: configEventRun.captures[40].properties.q1,
        step25Colors: {
          t1: configEventRun.captures[25].properties.t1,
          t3: configEventRun.captures[25].properties.t3,
        },
      },
    );

    // 7. Delivered noisy input (mulberry32 ±18 uV)
    const noisyRun = await runFixtureInBrowser({
      instanceId: "case7-noisy",
      fixtureConfig: {
        kind: "noisy",
        params: { id: "delivered_noisy", dcOffsetUv: 8.0, halfRangeUv: 18.0, seed: 10401 },
      },
      captureAtSteps: [20, 40],
    });
    const noisyMaxQ1 = Math.max(...noisyRun.trace.steps.map((s) => s.properties.q1));
    const noisyMinQ1 = Math.min(...noisyRun.trace.steps.map((s) => s.properties.q1));
    const noisyVsConst20 = compareRgbaArrays(
      noisyRun.captures[20].pixels,
      constRun.captures[20].pixels,
    );
    recordCase(
      "07_delivered_noisy",
      noisyRun.finalState.status === "active" &&
        noisyRun.finalState.stepIndex === 40 &&
        noisyMinQ1 > 0 &&
        noisyMaxQ1 <= 6.0 &&
        noisyVsConst20.mape >= 1.0,
      {
        minQ1: noisyMinQ1,
        maxQ1: noisyMaxQ1,
        mapeVsConstantStep20: noisyVsConst20.mape,
      },
    );

    // 8. Missing interval (explicit gap_start + 30 silent ticks + silent timeout test + resume)
    const gapRun = await page.evaluate(() => {
      const H = window.__SANDBOX_HARNESS__;
      const pane = H.createBrowserSandboxPane({
        container: H.getStage(),
        instanceId: "case8-gap-resume",
        gapTimeoutMs: 500,
      });
      const fixture = H.generateSineFixture({
        id: "gap_resume_sine",
        dcOffsetUv: 15.0,
        amplitudeUv: 40.0,
        freqHz: 10.0,
        durationSec: 5.0,
      });
      const dt = 1 / 256;
      // 2.5s = 640 samples = 10 steps
      for (let offset = 0; offset < 640; offset += 64) {
        pane.pushSamples(fixture.samples.slice(offset, offset + 64), offset * dt, 256, offset * dt * 1000);
      }
      const beforeGapState = pane.getState();
      const beforeGapPixels = pane.captureSignalPixels();
      const beforeGapPng = pane.capturePngDataUrl();

      // Push partial 20 samples then trigger gap_start -> must discard partial buffer
      pane.pushSamples(fixture.samples.slice(640, 660), 2.5, 256, 2500);
      pane.applyEvent({ kind: "gap_start", sourceTimeSec: 2.58 }, 2600);
      for (let t = 1; t <= 30; t += 1) {
        pane.onRenderTick(2600 + t * 50);
      }
      const duringGapState = pane.getState();
      const duringGapPres = pane.getPresentationState();
      const duringGapPixels = pane.captureSignalPixels();

      // Resume at sourceTimeSec = 5.0 with gap_end and 640 samples (2.5s -> 10 more steps)
      pane.applyEvent({ kind: "gap_end", sourceTimeSec: 5.0 }, 5000);
      let firstResumeStep = null;
      for (let offset = 0; offset < 640; offset += 64) {
        const res = pane.pushSamples(
          fixture.samples.slice(640 + offset, 640 + offset + 64),
          5.0 + offset * dt,
          256,
          5000 + offset * dt * 1000,
        );
        if (!firstResumeStep && res.emittedSteps.length > 0) {
          firstResumeStep = res.emittedSteps[0];
        }
      }
      const afterResumeState = pane.getState();
      const afterResumePng = pane.capturePngDataUrl();

      // Also verify silent arrival timeout detection delay on a second pane
      const timeoutPane = H.createBrowserSandboxPane({
        container: H.getStage(),
        instanceId: "case8-timeout-check",
        gapTimeoutMs: 500,
      });
      timeoutPane.pushSamples(fixture.samples.slice(0, 64), 0, 256, 1000);
      const tick499 = timeoutPane.onRenderTick(1499);
      const tick500 = timeoutPane.onRenderTick(1500);
      const timeoutState = timeoutPane.getState();

      pane.dispose();
      timeoutPane.dispose();
      return {
        beforeGapState,
        duringGapState,
        duringGapPres,
        firstResumeStep,
        afterResumeState,
        beforeGapPixels,
        duringGapPixels,
        beforeGapPng,
        afterResumePng,
        tick499,
        tick500,
        timeoutState,
      };
    });
    const gapPixelDiff = compareRgbaArrays(gapRun.beforeGapPixels, gapRun.duringGapPixels);
    saveDataUrlPng(gapRun.beforeGapPng, path.join(screenshotsDir, "gap-before.png"));
    saveDataUrlPng(gapRun.afterResumePng, path.join(screenshotsDir, "gap-after-resume.png"));

    // Expected q1 right after resume step 11 = 0.9 * q1[10] + 0.6 * rmsNorm[11] (no extra decay over gap)
    const expectedResumeQ1 =
      0.9 * gapRun.beforeGapState.properties.q1 +
      0.6 * gapRun.firstResumeStep.features.rmsNorm;

    recordCase(
      "08_missing_interval_and_resume",
      gapRun.duringGapState.stepIndex === gapRun.beforeGapState.stepIndex &&
        gapRun.duringGapState.signalRenderCount === gapRun.beforeGapState.signalRenderCount &&
        gapRun.duringGapState.status === "missing_input" &&
        gapRun.duringGapPres.renderTickCount === 30 &&
        gapPixelDiff.mape === MAPPING_CONTRACT.tolerances.imageGapAndTickMapeMax &&
        gapRun.afterResumeState.stepIndex === 20 &&
        gapRun.afterResumeState.status === "active" &&
        Math.abs(gapRun.firstResumeStep.properties.q1 - expectedResumeQ1) <=
          MAPPING_CONTRACT.tolerances.numericalMaxAbsDiff &&
        gapRun.tick499.status === "active" &&
        gapRun.tick500.status === "missing_input" &&
        gapRun.timeoutState.inGap === true,
      {
        stepBeforeGap: gapRun.beforeGapState.stepIndex,
        stepDuringGap: gapRun.duringGapState.stepIndex,
        stepAfterResume: gapRun.afterResumeState.stepIndex,
        duringGapRenderTicks: gapRun.duringGapPres.renderTickCount,
        gapPixelMape: gapPixelDiff.mape,
        timeoutAt499ms: gapRun.tick499.status,
        timeoutAt500ms: gapRun.tick500.status,
      },
    );

    // 9. Batching (16 vs 64 vs 128) & render cadence (15 Hz vs 60 Hz) invariance
    const batch16Run = await runFixtureInBrowser({
      instanceId: "case9-batch16",
      fixtureConfig: {
        kind: "sine",
        params: { id: "batch16", dcOffsetUv: 15.0, amplitudeUv: 40.0, freqHz: 10.0, durationSec: 10.0 },
      },
      batchSize: 16,
      ticksPerStep: 15,
      captureAtSteps: [20, 40],
    });
    const batch128Run = await runFixtureInBrowser({
      instanceId: "case9-batch128",
      fixtureConfig: {
        kind: "sine",
        params: { id: "batch128", dcOffsetUv: 15.0, amplitudeUv: 40.0, freqHz: 10.0, durationSec: 10.0 },
      },
      batchSize: 128,
      ticksPerStep: 1,
      captureAtSteps: [20, 40],
    });
    const batch16StateDiff = maxPropDiff(
      batch16Run.captures[40].properties,
      largeRun.captures[40].properties,
    );
    const batch128StateDiff = maxPropDiff(
      batch128Run.captures[40].properties,
      largeRun.captures[40].properties,
    );
    const batch16ImgDiff = compareRgbaArrays(
      batch16Run.captures[40].pixels,
      largeRun.captures[40].pixels,
    );
    const batch128ImgDiff = compareRgbaArrays(
      batch128Run.captures[40].pixels,
      largeRun.captures[40].pixels,
    );
    recordCase(
      "09_batching_and_cadence_invariance",
      batch16StateDiff <= MAPPING_CONTRACT.tolerances.numericalMaxAbsDiff &&
        batch128StateDiff <= MAPPING_CONTRACT.tolerances.numericalMaxAbsDiff &&
        passesReplayImageGate(batch16ImgDiff) &&
        passesReplayImageGate(batch128ImgDiff),
      {
        batch16StateMaxDiff: batch16StateDiff,
        batch128StateMaxDiff: batch128StateDiff,
        batch16ImageMape: batch16ImgDiff.mape,
        batch16MaxChannelDiff: batch16ImgDiff.maxChannelDiff,
        batch16FractionGt2: batch16ImgDiff.fractionPixelsDiffGt2,
        batch128ImageMape: batch128ImgDiff.mape,
        batch128MaxChannelDiff: batch128ImgDiff.maxChannelDiff,
        batch128FractionGt2: batch128ImgDiff.fractionPixelsDiffGt2,
      },
    );

    // 10. Multi-pane simultaneous isolation (Pane A constant + Pane B large + config_event)
    const multiPane = await page.evaluate(() => {
      const H = window.__SANDBOX_HARNESS__;
      const paneA = H.createBrowserSandboxPane({
        container: H.getStage(),
        instanceId: "case10-paneA-constant",
      });
      const paneB = H.createBrowserSandboxPane({
        container: H.getStage(),
        instanceId: "case10-paneB-large",
      });
      const fixA = H.generateSineFixture({
        id: "const",
        dcOffsetUv: 15.0,
        amplitudeUv: 0.0,
        durationSec: 10.0,
      });
      const fixB = H.generateSineFixture({
        id: "large",
        dcOffsetUv: 15.0,
        amplitudeUv: 40.0,
        freqHz: 10.0,
        durationSec: 10.0,
      });
      const dt = 1 / 256;
      for (let offset = 0; offset < fixA.samples.length; offset += 64) {
        if (offset === 1280) {
          paneB.applyEvent(
            {
              kind: "config_change",
              sourceTimeSec: 5.0,
              config: { phaseGain: 1.5, colorPaletteMode: "inverted" },
            },
            offset,
          );
        }
        paneA.pushSamples(fixA.samples.slice(offset, offset + 64), offset * dt, 256, offset);
        paneB.pushSamples(fixB.samples.slice(offset, offset + 64), offset * dt, 256, offset);
      }
      const res = {
        paneAState: paneA.getState(),
        paneBState: paneB.getState(),
        paneAPixels: paneA.captureSignalPixels(),
        paneBPixels: paneB.captureSignalPixels(),
      };
      paneA.dispose();
      paneB.dispose();
      return res;
    });
    const paneAIsolationImg = compareRgbaArrays(
      multiPane.paneAPixels,
      constRun.captures[40].pixels,
    );
    const paneBIsolationImg = compareRgbaArrays(
      multiPane.paneBPixels,
      configEventRun.captures[40].pixels,
    );
    const paneAStateDiff = maxPropDiff(
      multiPane.paneAState.properties,
      constRun.captures[40].properties,
    );
    const paneBStateDiff = maxPropDiff(
      multiPane.paneBState.properties,
      configEventRun.captures[40].properties,
    );
    recordCase(
      "10_multi_pane_isolation",
      paneAStateDiff <= MAPPING_CONTRACT.tolerances.numericalMaxAbsDiff &&
        paneBStateDiff <= MAPPING_CONTRACT.tolerances.numericalMaxAbsDiff &&
        passesReplayImageGate(paneAIsolationImg) &&
        passesReplayImageGate(paneBIsolationImg),
      {
        paneAStateDiff,
        paneBStateDiff,
        paneAImageMape: paneAIsolationImg.mape,
        paneAMaxChannelDiff: paneAIsolationImg.maxChannelDiff,
        paneAFractionGt2: paneAIsolationImg.fractionPixelsDiffGt2,
        paneBImageMape: paneBIsolationImg.mape,
        paneBMaxChannelDiff: paneBIsolationImg.maxChannelDiff,
        paneBFractionGt2: paneBIsolationImg.fractionPixelsDiffGt2,
      },
    );

    // 11. Non-default reset + explicit gap/resume trace (F02)
    const gapResetRun = await page.evaluate(() => {
      const H = window.__SANDBOX_HARNESS__;
      const pane = H.createBrowserSandboxPane({
        container: H.getStage(),
        instanceId: "case11-gap-reset",
        gapTimeoutMs: 500,
      });
      const fix = H.generateSineFixture({
        id: "gap_reset_fixture",
        dcOffsetUv: 15.0,
        amplitudeUv: 40.0,
        freqHz: 10.0,
        durationSec: 5.0,
      });
      const dt = 1 / 256;
      // Pre-reset activity that must be cleared cleanly
      pane.pushSamples(fix.samples.slice(0, 128), 0, 256, 0);
      pane.applyEvent(
        {
          kind: "reset",
          sourceTimeSec: 0,
          config: { phaseGain: 1.5, colorPaletteMode: "inverted" },
        },
        500,
      );
      // 10 post-reset active steps (0..2.5s)
      for (let o = 0; o < 640; o += 64) {
        pane.pushSamples(fix.samples.slice(o, o + 64), o * dt, 256, 500 + o * dt * 1000);
      }
      const beforeGapPixels = pane.captureSignalPixels();
      // 20 partial samples discarded by gap_start, then 20 silent ticks
      pane.pushSamples(fix.samples.slice(640, 660), 2.5, 256, 3000);
      pane.applyEvent({ kind: "gap_start", sourceTimeSec: 2.58 }, 3100);
      for (let t = 1; t <= 20; t += 1) {
        pane.onRenderTick(3100 + t * 50);
      }
      const duringGapPixels = pane.captureSignalPixels();
      // Resume at 5.0s with 5 active steps -> step 15
      pane.applyEvent({ kind: "gap_end", sourceTimeSec: 5.0 }, 5000);
      for (let o = 0; o < 320; o += 64) {
        pane.pushSamples(
          fix.samples.slice(640 + o, 640 + o + 64),
          5.0 + o * dt,
          256,
          5000 + o * dt * 1000,
        );
      }
      const finalState = pane.getState();
      const finalPixels = pane.captureSignalPixels();
      const finalPng = pane.capturePngDataUrl();
      const trace = pane.getTrace(fix.meta);
      pane.dispose();
      return {
        beforeGapPixels,
        duringGapPixels,
        finalState,
        finalPixels,
        finalPng,
        trace,
      };
    });
    const gapResetGapDiff = compareRgbaArrays(
      gapResetRun.beforeGapPixels,
      gapResetRun.duringGapPixels,
    );
    saveDataUrlPng(
      gapResetRun.finalPng,
      path.join(screenshotsDir, "gap-reset-step-15.png"),
    );
    const gapResetTracePath = path.join(outDir, "trace-gap-and-reset.json");
    const relGapResetTracePath = path.relative(repoRoot, gapResetTracePath);
    const relGapResetReplayOut = path.relative(
      repoRoot,
      path.join(outDir, "replay-gap-reset-step15.json"),
    );
    const gapResetTraceArtifact = {
      ...gapResetRun.trace,
      replayCommand: `node experiments/butterchurn-eeg-sandbox/replay_trace.mjs --trace ${relGapResetTracePath} --checkpoint 15 --out ${relGapResetReplayOut}`,
      checkpoints: {
        15: {
          stepIndex: 15,
          properties: gapResetRun.finalState.properties,
          features: gapResetRun.finalState.lastFeatures,
          rgbaSha256: sha256Hex(gapResetRun.finalPixels),
          pngBase64: gapResetRun.finalPng.replace(/^data:image\/png;base64,/, ""),
        },
      },
    };
    fs.writeFileSync(gapResetTracePath, JSON.stringify(gapResetTraceArtifact, null, 2));

    recordCase(
      "11_gap_and_nondefault_reset_trace",
      gapResetRun.finalState.stepIndex === 15 &&
        gapResetRun.trace.initialState.config.phaseGain === 1.5 &&
        gapResetRun.trace.initialState.config.colorPaletteMode === "inverted" &&
        gapResetRun.trace.events[0]?.kind === "reset" &&
        gapResetRun.trace.events[0]?.payload?.config?.phaseGain === 1.5 &&
        gapResetRun.trace.events[0]?.payload?.config?.colorPaletteMode === "inverted" &&
        gapResetGapDiff.mape === MAPPING_CONTRACT.tolerances.imageGapAndTickMapeMax &&
        Array.isArray(gapResetRun.trace.operations) &&
        gapResetRun.trace.operations.length > 0,
      {
        initialConfig: gapResetRun.trace.initialState.config,
        resetPayload: gapResetRun.trace.events[0]?.payload,
        finalStepIndex: gapResetRun.finalState.stepIndex,
        finalQ1: gapResetRun.finalState.properties.q1,
        gapPixelMape: gapResetGapDiff.mape,
        operationCount: gapResetRun.trace.operations.length,
        tracePath: gapResetTracePath,
      },
    );

    const allPassed = cases.every((c) => c.passed) && pageErrors.length === 0;
    const summary = {
      schemaVersion: MAPPING_CONTRACT.schemaVersion,
      mappingId: MAPPING_CONTRACT.mappingId,
      presetName: MAPPING_CONTRACT.presetName,
      environment: envInfo,
      tolerances: MAPPING_CONTRACT.tolerances,
      pageErrors,
      totalCases: cases.length,
      passedCases: cases.filter((c) => c.passed).length,
      allPassed,
      cases,
    };

    const summaryPath = path.join(outDir, "proof-matrix-summary.json");
    fs.writeFileSync(summaryPath, JSON.stringify(summary, null, 2));
    console.log(`Saved summary to ${summaryPath}`);
    console.log(`Saved trace to ${traceArtifactPath}`);
    console.log(`Saved gap/reset trace to ${gapResetTracePath}`);

    if (!allPassed) {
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
