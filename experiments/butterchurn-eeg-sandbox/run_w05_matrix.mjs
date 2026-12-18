/**
 * Capability: Isolated Butterchurn EEG preset-sandbox proof (DOE-104 / DOE-102).
 * W05 Browser WebGL2 proof matrix:
 *  - Alternate mapping in _Mig_085 (mig085_r05_centroid_r03_band_v1) + replayable switch
 *  - Structurally different second preset (Zylot - Star Ornament) full VC-01..VC-04 matrix
 *  - Cross-mapping and cross-preset simultaneous pane isolation
 * Writes outputs to --out-dir (default .artifacts/doe-104-sandbox/w05).
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import {
  MAPPING_CONTRACT,
  MIG085_CENTROID_CONTRACT,
  STAR_ORNAMENT_CONTRACT,
} from "./mapping_core.mjs";
import { startSandboxServer } from "./sandbox_server.mjs";
import {
  compareRgbaArrays,
  computeLuminanceCentroid,
  passesReplayImageGate,
  sha256Hex,
} from "./run_proof_matrix.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..", "..");
const defaultOutDir = path.join(repoRoot, ".artifacts", "doe-104-sandbox", "w05");

function parseOutDirArg(argv) {
  const idx = argv.indexOf("--out-dir");
  if (idx !== -1 && argv[idx + 1]) {
    return path.resolve(argv[idx + 1]);
  }
  return defaultOutDir;
}

function saveDataUrlPng(dataUrl, filePath) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const base64 = dataUrl.replace(/^data:image\/png;base64,/, "");
  fs.writeFileSync(filePath, Buffer.from(base64, "base64"));
}

function maxPropDiffByKeys(a, b, keys) {
  let maxDiff = 0;
  for (const k of keys) {
    const d = Math.abs(a[k] - b[k]);
    if (d > maxDiff) maxDiff = d;
  }
  return maxDiff;
}

async function main() {
  const outDir = parseOutDirArg(process.argv);
  const screenshotsDir = path.join(outDir, "screenshots");
  fs.mkdirSync(screenshotsDir, { recursive: true });

  const server = await startSandboxServer({ port: 0 });
  const browser = await chromium.launch({ headless: true });

  const cases = [];
  const recordCase = (id, passed, details) => {
    cases.push({ id, passed, details });
    console.log(`[${passed ? "PASS" : "FAIL"}] ${id}`);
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

    const runPaneFixture = async ({
      instanceId,
      mappingId,
      fixtureConfig,
      batchSize = 64,
      ticksPerStep = 1,
      events = [],
      captureAtSteps = [20],
      extraEndTicks = 0,
    }) => {
      return page.evaluate((args) => {
        const H = window.__SANDBOX_HARNESS__;
        const pane = H.createSandboxPaneForMapping({
          container: H.getStage(),
          instanceId: args.instanceId,
          mappingId: args.mappingId,
        });
        const fixture =
          args.fixtureConfig.kind === "noisy"
            ? H.generateNoisyFixture(args.fixtureConfig.params)
            : H.generateSineFixture(args.fixtureConfig.params);
        const fsHz = fixture.meta.sampleRateHz;
        const dt = 1 / fsHz;
        const captures = {};
        const eventsSorted = [...args.events].sort((a, b) => a.atSampleIndex - b.atSampleIndex);
        let eventPtr = 0;
        let hostMs = 0;

        for (let offset = 0; offset < fixture.samples.length; offset += args.batchSize) {
          while (eventPtr < eventsSorted.length && eventsSorted[eventPtr].atSampleIndex <= offset) {
            pane.applyEvent(eventsSorted[eventPtr].event, hostMs);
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
        mappingId,
        fixtureConfig,
        batchSize,
        ticksPerStep,
        events,
        captureAtSteps,
        extraEndTicks,
      });
    };

    // 1. _Mig_085 Mapping B (spectral centroid + alpha band)
    const migBConst = await runPaneFixture({
      instanceId: "w05-migB-const",
      mappingId: MIG085_CENTROID_CONTRACT.mappingId,
      fixtureConfig: { kind: "sine", params: { id: "migB_const", dcOffsetUv: 15, amplitudeUv: 0, durationSec: 5 } },
      captureAtSteps: [20],
      extraEndTicks: 20,
    });
    const migBSmall24 = await runPaneFixture({
      instanceId: "w05-migB-small24",
      mappingId: MIG085_CENTROID_CONTRACT.mappingId,
      fixtureConfig: { kind: "sine", params: { id: "migB_small24", dcOffsetUv: 15, amplitudeUv: 2, freqHz: 24, durationSec: 5 } },
      captureAtSteps: [20],
    });
    const migBAlpha8 = await runPaneFixture({
      instanceId: "w05-migB-8hz",
      mappingId: MIG085_CENTROID_CONTRACT.mappingId,
      fixtureConfig: { kind: "sine", params: { id: "migB_8hz", dcOffsetUv: 15, amplitudeUv: 40, freqHz: 8, durationSec: 5 } },
      captureAtSteps: [20],
    });
    const migBBeta24 = await runPaneFixture({
      instanceId: "w05-migB-24hz",
      mappingId: MIG085_CENTROID_CONTRACT.mappingId,
      fixtureConfig: { kind: "sine", params: { id: "migB_24hz", dcOffsetUv: 15, amplitudeUv: 40, freqHz: 24, durationSec: 5 } },
      captureAtSteps: [20],
    });

    const migBConstTickDiff = compareRgbaArrays(migBConst.beforeExtraTicksPixels, migBConst.afterExtraTicksPixels);
    const migB24VsConst = compareRgbaArrays(migBBeta24.captures[20].pixels, migBConst.captures[20].pixels);
    const migB24Vs8 = compareRgbaArrays(migBBeta24.captures[20].pixels, migBAlpha8.captures[20].pixels);
    const migBSmallVsConst = compareRgbaArrays(migBSmall24.captures[20].pixels, migBConst.captures[20].pixels);
    saveDataUrlPng(migBAlpha8.captures[20].pngDataUrl, path.join(screenshotsDir, "mig085-mappingB-8hz-step20.png"));
    saveDataUrlPng(migBBeta24.captures[20].pngDataUrl, path.join(screenshotsDir, "mig085-mappingB-24hz-step20.png"));

    recordCase(
      "w05_01_mig085_mapping_b_frequency_and_bounds",
      migBConst.captures[20].properties.q1 === 0 &&
        migBConst.captures[20].features.spectralValid === false &&
        migBConstTickDiff.mape === 0 &&
        migBBeta24.captures[20].properties.q1 >= 2.0 &&
        migBBeta24.captures[20].properties.q8 === 1 &&
        migBAlpha8.captures[20].properties.q8 === 0 &&
        migBAlpha8.captures[20].properties.zoom < migBBeta24.captures[20].properties.zoom &&
        migB24VsConst.mape >= MIG085_CENTROID_CONTRACT.tolerances.positiveControlMapeMin &&
        migB24Vs8.mape >= MIG085_CENTROID_CONTRACT.tolerances.positiveControlMapeMin &&
        migBSmallVsConst.mape < 0.5 * migB24VsConst.mape,
      {
        constQ1: migBConst.captures[20].properties.q1,
        constExtraTickMape: migBConstTickDiff.mape,
        alpha8HzQ1: migBAlpha8.captures[20].properties.q1,
        alpha8HzZoom: migBAlpha8.captures[20].properties.zoom,
        alpha8HzQ8: migBAlpha8.captures[20].properties.q8,
        beta24HzQ1: migBBeta24.captures[20].properties.q1,
        beta24HzZoom: migBBeta24.captures[20].properties.zoom,
        beta24HzQ8: migBBeta24.captures[20].properties.q8,
        mape24HzVsConst: migB24VsConst.mape,
        mape24HzVsSameRms8Hz: migB24Vs8.mape,
        small24HzMapeVsConst: migBSmallVsConst.mape,
      },
    );

    // 2. _Mig_085 replayable mapping_change event (Mapping A -> Mapping B at step 10)
    const switchRun = await page.evaluate(() => {
      const H = window.__SANDBOX_HARNESS__;
      const pane = H.createSandboxPaneForMapping({
        container: H.getStage(),
        instanceId: "w05-mig-switch",
        mappingId: H.MAPPING_CONTRACT.mappingId,
      });
      const fixA = H.generateSineFixture({ id: "switch_10hz", dcOffsetUv: 15, amplitudeUv: 40, freqHz: 10, durationSec: 2.5 });
      const fixB = H.generateSineFixture({ id: "switch_24hz", dcOffsetUv: 15, amplitudeUv: 40, freqHz: 24, durationSec: 2.5 });
      const dt = 1 / 256;
      for (let o = 0; o < 640; o += 64) {
        pane.pushSamples(fixA.samples.slice(o, o + 64), o * dt, 256, o * dt * 1000);
      }
      const beforeSwitchState = pane.getState();
      const beforeSwitchPixels = pane.captureSignalPixels();
      pane.applyEvent({
        kind: "mapping_change",
        mappingId: H.MIG085_CENTROID_CONTRACT.mappingId,
        sourceTimeSec: 2.5,
      }, 2500);
      for (let o = 0; o < 640; o += 64) {
        pane.pushSamples(fixB.samples.slice(o, o + 64), 2.5 + o * dt, 256, 2500 + o * dt * 1000);
      }
      const afterSwitchState = pane.getState();
      const afterSwitchPixels = pane.captureSignalPixels();
      const afterSwitchPng = pane.capturePngDataUrl();
      const trace = pane.getTrace(fixA.meta);
      pane.dispose();
      return {
        beforeSwitchState,
        beforeSwitchPixels,
        afterSwitchState,
        afterSwitchPixels,
        afterSwitchPng,
        trace,
      };
    });

    const switchVisualDiff = compareRgbaArrays(switchRun.afterSwitchPixels, switchRun.beforeSwitchPixels);
    saveDataUrlPng(switchRun.afterSwitchPng, path.join(screenshotsDir, "mig085-switch-step20.png"));
    const switchTracePath = path.join(outDir, "trace-mig085-mapping-switch.json");
    const relSwitchTrace = path.relative(repoRoot, switchTracePath);
    const relSwitchOut = path.relative(repoRoot, path.join(outDir, "replay-mig085-switch-step20.json"));
    const switchTraceArtifact = {
      ...switchRun.trace,
      replayCommand: `node experiments/butterchurn-eeg-sandbox/replay_trace.mjs --trace ${relSwitchTrace} --checkpoint 20 --out ${relSwitchOut}`,
      checkpoints: {
        20: {
          stepIndex: 20,
          properties: switchRun.afterSwitchState.properties,
          features: switchRun.afterSwitchState.lastFeatures,
          rgbaSha256: sha256Hex(switchRun.afterSwitchPixels),
          pngBase64: switchRun.afterSwitchPng.replace(/^data:image\/png;base64,/, ""),
        },
      },
    };
    fs.writeFileSync(switchTracePath, JSON.stringify(switchTraceArtifact, null, 2));

    recordCase(
      "w05_02_mig085_replayable_mapping_switch",
      switchRun.beforeSwitchState.mappingId === MAPPING_CONTRACT.mappingId &&
        switchRun.afterSwitchState.mappingId === MIG085_CENTROID_CONTRACT.mappingId &&
        switchRun.afterSwitchState.stepIndex === 20 &&
        switchRun.afterSwitchState.properties.q8 === 1 &&
        switchVisualDiff.mape >= 5.0 &&
        switchRun.trace.events.some((e) => e.kind === "mapping_change"),
      {
        beforeMapping: switchRun.beforeSwitchState.mappingId,
        afterMapping: switchRun.afterSwitchState.mappingId,
        step20Q1: switchRun.afterSwitchState.properties.q1,
        step20Q8: switchRun.afterSwitchState.properties.q8,
        mapeAfterVsBeforeSwitch: switchVisualDiff.mape,
        tracePath: switchTracePath,
      },
    );

    // 3. Second preset (Zylot - Star Ornament) behavior matrix + trace
    const starNoInput = await page.evaluate(() => {
      const H = window.__SANDBOX_HARNESS__;
      const pane = H.createSandboxPaneForMapping({
        container: H.getStage(),
        instanceId: "w05-star-no-input",
        mappingId: H.STAR_ORNAMENT_CONTRACT.mappingId,
      });
      for (let t = 1; t <= 12; t += 1) pane.onRenderTick(t * 33);
      const state = pane.getState();
      const nonZero = pane.captureSignalPixels().some((v, idx) => idx % 4 !== 3 && v !== 0);
      pane.dispose();
      return { state, nonZero };
    });

    const starConst = await runPaneFixture({
      instanceId: "w05-star-const",
      mappingId: STAR_ORNAMENT_CONTRACT.mappingId,
      fixtureConfig: { kind: "sine", params: { id: "star_const", dcOffsetUv: 15, amplitudeUv: 0, durationSec: 5 } },
      captureAtSteps: [20],
      extraEndTicks: 20,
    });
    const starBelow = await runPaneFixture({
      instanceId: "w05-star-below8hz",
      mappingId: STAR_ORNAMENT_CONTRACT.mappingId,
      fixtureConfig: { kind: "sine", params: { id: "star_below", dcOffsetUv: 15, amplitudeUv: 0.1, freqHz: 8, durationSec: 5 } },
      captureAtSteps: [20],
    });
    const starSmall = await runPaneFixture({
      instanceId: "w05-star-small",
      mappingId: STAR_ORNAMENT_CONTRACT.mappingId,
      fixtureConfig: { kind: "sine", params: { id: "star_small", dcOffsetUv: 15, amplitudeUv: 2, freqHz: 10, durationSec: 5 } },
      captureAtSteps: [20],
    });
    const starLarge = await runPaneFixture({
      instanceId: "w05-star-large",
      mappingId: STAR_ORNAMENT_CONTRACT.mappingId,
      fixtureConfig: { kind: "sine", params: { id: "star_large", dcOffsetUv: 15, amplitudeUv: 40, freqHz: 10, durationSec: 5 } },
      captureAtSteps: [5, 10, 15, 20],
    });
    const starNoisy = await runPaneFixture({
      instanceId: "w05-star-noisy",
      mappingId: STAR_ORNAMENT_CONTRACT.mappingId,
      fixtureConfig: { kind: "noisy", params: { id: "star_noisy", dcOffsetUv: 8, halfRangeUv: 18, seed: 10502, durationSec: 5 } },
      captureAtSteps: [20],
    });
    const starBatch16 = await runPaneFixture({
      instanceId: "w05-star-batch16",
      mappingId: STAR_ORNAMENT_CONTRACT.mappingId,
      fixtureConfig: { kind: "sine", params: { id: "star_batch16", dcOffsetUv: 15, amplitudeUv: 40, freqHz: 10, durationSec: 5 } },
      batchSize: 16,
      ticksPerStep: 12,
      captureAtSteps: [20],
    });
    const starBatch128 = await runPaneFixture({
      instanceId: "w05-star-batch128",
      mappingId: STAR_ORNAMENT_CONTRACT.mappingId,
      fixtureConfig: { kind: "sine", params: { id: "star_batch128", dcOffsetUv: 15, amplitudeUv: 40, freqHz: 10, durationSec: 5 } },
      batchSize: 128,
      ticksPerStep: 1,
      captureAtSteps: [20],
    });

    // Gap + config_change + resume trace on Star Ornament
    const starGapTraceRun = await page.evaluate(() => {
      const H = window.__SANDBOX_HARNESS__;
      const pane = H.createSandboxPaneForMapping({
        container: H.getStage(),
        instanceId: "w05-star-gap-trace",
        mappingId: H.STAR_ORNAMENT_CONTRACT.mappingId,
      });
      const fix = H.generateSineFixture({ id: "star_gap_trace", dcOffsetUv: 15, amplitudeUv: 40, freqHz: 10, durationSec: 5 });
      const dt = 1 / 256;
      for (let o = 0; o < 640; o += 64) {
        pane.pushSamples(fix.samples.slice(o, o + 64), o * dt, 256, o * dt * 1000);
      }
      const beforeGapPixels = pane.captureSignalPixels();
      pane.pushSamples(fix.samples.slice(640, 660), 2.5, 256, 2500);
      pane.applyEvent({ kind: "gap_start", sourceTimeSec: 2.58 }, 2600);
      for (let t = 1; t <= 20; t += 1) pane.onRenderTick(2600 + t * 50);
      const duringGapPixels = pane.captureSignalPixels();
      const duringGapState = pane.getState();

      pane.applyEvent({ kind: "gap_end", sourceTimeSec: 5.0 }, 5000);
      for (let o = 0; o < 640; o += 64) {
        if (o === 320) {
          pane.applyEvent({
            kind: "config_change",
            sourceTimeSec: 6.25,
            config: { phaseGain: 1.5, colorPaletteMode: "inverted" },
          }, 6250);
        }
        pane.pushSamples(fix.samples.slice(640 + o, 640 + o + 64), 5.0 + o * dt, 256, 5000 + o * dt * 1000);
      }
      const finalState = pane.getState();
      const finalPixels = pane.captureSignalPixels();
      const finalPng = pane.capturePngDataUrl();
      const trace = pane.getTrace(fix.meta);
      pane.dispose();
      return {
        beforeGapPixels,
        duringGapPixels,
        duringGapState,
        finalState,
        finalPixels,
        finalPng,
        trace,
      };
    });

    const starConstTickDiff = compareRgbaArrays(starConst.beforeExtraTicksPixels, starConst.afterExtraTicksPixels);
    const starBelowVsConst = compareRgbaArrays(starBelow.captures[20].pixels, starConst.captures[20].pixels);
    const starSmallVsConst = compareRgbaArrays(starSmall.captures[20].pixels, starConst.captures[20].pixels);
    const starLargeVsConst = compareRgbaArrays(starLarge.captures[20].pixels, starConst.captures[20].pixels);
    const starGapDiff = compareRgbaArrays(starGapTraceRun.beforeGapPixels, starGapTraceRun.duringGapPixels);
    const starBatch16StateDiff = maxPropDiffByKeys(starBatch16.captures[20].properties, starLarge.captures[20].properties, STAR_ORNAMENT_CONTRACT.propertyKeys);
    const starBatch128StateDiff = maxPropDiffByKeys(starBatch128.captures[20].properties, starLarge.captures[20].properties, STAR_ORNAMENT_CONTRACT.propertyKeys);
    const starBatch16ImgDiff = compareRgbaArrays(starBatch16.captures[20].pixels, starLarge.captures[20].pixels);
    const starBatch128ImgDiff = compareRgbaArrays(starBatch128.captures[20].pixels, starLarge.captures[20].pixels);

    saveDataUrlPng(starConst.captures[20].pngDataUrl, path.join(screenshotsDir, "star-ornament-constant-step20.png"));
    saveDataUrlPng(starLarge.captures[20].pngDataUrl, path.join(screenshotsDir, "star-ornament-large-step20.png"));
    saveDataUrlPng(starGapTraceRun.finalPng, path.join(screenshotsDir, "star-ornament-trace-step20.png"));

    const starTracePath = path.join(outDir, "trace-star-ornament.json");
    const relStarTrace = path.relative(repoRoot, starTracePath);
    const relStarOut = path.relative(repoRoot, path.join(outDir, "replay-star-ornament-step20.json"));
    const starTraceArtifact = {
      ...starGapTraceRun.trace,
      replayCommand: `node experiments/butterchurn-eeg-sandbox/replay_trace.mjs --trace ${relStarTrace} --checkpoint 20 --out ${relStarOut}`,
      checkpoints: {
        20: {
          stepIndex: 20,
          properties: starGapTraceRun.finalState.properties,
          features: starGapTraceRun.finalState.lastFeatures,
          rgbaSha256: sha256Hex(starGapTraceRun.finalPixels),
          pngBase64: starGapTraceRun.finalPng.replace(/^data:image\/png;base64,/, ""),
        },
      },
    };
    fs.writeFileSync(starTracePath, JSON.stringify(starTraceArtifact, null, 2));

    recordCase(
      "w05_03_star_ornament_behavior_matrix",
      starNoInput.state.stepIndex === 0 &&
        !starNoInput.nonZero &&
        starConst.captures[20].properties.orbitAngle === 0 &&
        starConstTickDiff.mape === 0 &&
        starBelow.captures[20].properties.orbitAngle === 0 &&
        passesReplayImageGate(starBelowVsConst) &&
        starSmall.captures[20].properties.orbitAngle > 0 &&
        starSmall.captures[20].properties.orbitAngle <= 0.25 &&
        starSmallVsConst.mape < 0.5 * starLargeVsConst.mape &&
        starLarge.captures[20].properties.orbitAngle >= 2.0 &&
        starLargeVsConst.mape >= 5.0 &&
        starNoisy.captures[20].properties.orbitAngle > 0 &&
        starGapTraceRun.duringGapState.status === "missing_input" &&
        starGapDiff.mape === 0 &&
        starGapTraceRun.finalState.stepIndex === 20 &&
        starBatch16StateDiff <= 1e-12 &&
        starBatch128StateDiff <= 1e-12 &&
        passesReplayImageGate(starBatch16ImgDiff) &&
        passesReplayImageGate(starBatch128ImgDiff),
      {
        constExtraTickMape: starConstTickDiff.mape,
        below8HzMape: starBelowVsConst.mape,
        smallOrbitAngle: starSmall.captures[20].properties.orbitAngle,
        smallMape: starSmallVsConst.mape,
        largeOrbitAngle: starLarge.captures[20].properties.orbitAngle,
        largeMape: starLargeVsConst.mape,
        largeLuminance: computeLuminanceCentroid(starLarge.captures[20].pixels).meanLuminance,
        noisyOrbitAngle: starNoisy.captures[20].properties.orbitAngle,
        gapPixelMape: starGapDiff.mape,
        batch16ImageMape: starBatch16ImgDiff.mape,
        batch128ImageMape: starBatch128ImgDiff.mape,
        tracePath: starTracePath,
      },
    );

    // 4. Cross-mapping isolation inside _Mig_085 (Mapping A constant vs Mapping B 24 Hz)
    const crossMap = await page.evaluate(() => {
      const H = window.__SANDBOX_HARNESS__;
      const paneA = H.createSandboxPaneForMapping({
        container: H.getStage(),
        instanceId: "w05-iso-migA",
        mappingId: H.MAPPING_CONTRACT.mappingId,
      });
      const paneB = H.createSandboxPaneForMapping({
        container: H.getStage(),
        instanceId: "w05-iso-migB",
        mappingId: H.MIG085_CENTROID_CONTRACT.mappingId,
      });
      const fixConst = H.generateSineFixture({ id: "iso_const", dcOffsetUv: 15, amplitudeUv: 0, durationSec: 5 });
      const fix24 = H.generateSineFixture({ id: "iso_24", dcOffsetUv: 15, amplitudeUv: 40, freqHz: 24, durationSec: 5 });
      const dt = 1 / 256;
      for (let o = 0; o < 1280; o += 64) {
        paneA.pushSamples(fixConst.samples.slice(o, o + 64), o * dt, 256, o);
        paneB.pushSamples(fix24.samples.slice(o, o + 64), o * dt, 256, o);
      }
      const res = {
        stateA: paneA.getState(),
        stateB: paneB.getState(),
        pixelsA: paneA.captureSignalPixels(),
        pixelsB: paneB.captureSignalPixels(),
      };
      paneA.dispose();
      paneB.dispose();
      return res;
    });
    const soloMigAConst = await runPaneFixture({
      instanceId: "w05-solo-migA",
      mappingId: MAPPING_CONTRACT.mappingId,
      fixtureConfig: { kind: "sine", params: { id: "solo_migA", dcOffsetUv: 15, amplitudeUv: 0, durationSec: 5 } },
      captureAtSteps: [20],
    });
    const isoMapAStateDiff = maxPropDiffByKeys(crossMap.stateA.properties, soloMigAConst.captures[20].properties, MAPPING_CONTRACT.propertyKeys);
    const isoMapBStateDiff = maxPropDiffByKeys(crossMap.stateB.properties, migBBeta24.captures[20].properties, MIG085_CENTROID_CONTRACT.propertyKeys);
    const isoMapAImg = compareRgbaArrays(crossMap.pixelsA, soloMigAConst.captures[20].pixels);
    const isoMapBImg = compareRgbaArrays(crossMap.pixelsB, migBBeta24.captures[20].pixels);

    recordCase(
      "w05_04_cross_mapping_isolation_mig085",
      isoMapAStateDiff <= 1e-12 &&
        isoMapBStateDiff <= 1e-12 &&
        passesReplayImageGate(isoMapAImg) &&
        passesReplayImageGate(isoMapBImg),
      {
        isoMapAStateDiff,
        isoMapBStateDiff,
        isoMapAImageMape: isoMapAImg.mape,
        isoMapBImageMape: isoMapBImg.mape,
      },
    );

    // 5. Cross-preset simultaneous isolation (_Mig_085 Mapping B vs Zylot - Star Ornament with gap + config_change)
    const crossPreset = await page.evaluate(() => {
      const H = window.__SANDBOX_HARNESS__;
      const paneMig = H.createSandboxPaneForMapping({
        container: H.getStage(),
        instanceId: "w05-iso-preset-mig",
        mappingId: H.MIG085_CENTROID_CONTRACT.mappingId,
      });
      const paneStar = H.createSandboxPaneForMapping({
        container: H.getStage(),
        instanceId: "w05-iso-preset-star",
        mappingId: H.STAR_ORNAMENT_CONTRACT.mappingId,
      });
      const fix24 = H.generateSineFixture({ id: "iso_24", dcOffsetUv: 15, amplitudeUv: 40, freqHz: 24, durationSec: 5 });
      const fix10 = H.generateSineFixture({ id: "iso_10", dcOffsetUv: 15, amplitudeUv: 40, freqHz: 10, durationSec: 5 });
      const dt = 1 / 256;
      for (let o = 0; o < 1280; o += 64) {
        if (o === 640) {
          paneStar.applyEvent({ kind: "gap_start", sourceTimeSec: 2.5 }, 2500);
          paneStar.applyEvent({ kind: "gap_end", sourceTimeSec: 5.0 }, 5000);
        }
        if (o === 960) {
          paneStar.applyEvent({ kind: "config_change", sourceTimeSec: 6.25, config: { phaseGain: 1.5, colorPaletteMode: "inverted" } }, 6250);
        }
        paneMig.pushSamples(fix24.samples.slice(o, o + 64), o * dt, 256, o);
        const starSourceBase = o >= 640 ? 5.0 + (o - 640) * dt : o * dt;
        paneStar.pushSamples(fix10.samples.slice(o, o + 64), starSourceBase, 256, 5000 + o);
      }
      const res = {
        stateMig: paneMig.getState(),
        stateStar: paneStar.getState(),
        pixelsMig: paneMig.captureSignalPixels(),
        pixelsStar: paneStar.captureSignalPixels(),
      };
      paneMig.dispose();
      paneStar.dispose();
      return res;
    });

    const isoPresetMigDiff = maxPropDiffByKeys(crossPreset.stateMig.properties, migBBeta24.captures[20].properties, MIG085_CENTROID_CONTRACT.propertyKeys);
    const isoPresetStarDiff = maxPropDiffByKeys(crossPreset.stateStar.properties, starGapTraceRun.finalState.properties, STAR_ORNAMENT_CONTRACT.propertyKeys);
    const isoPresetMigImg = compareRgbaArrays(crossPreset.pixelsMig, migBBeta24.captures[20].pixels);
    const isoPresetStarImg = compareRgbaArrays(crossPreset.pixelsStar, starGapTraceRun.finalPixels);

    recordCase(
      "w05_05_cross_preset_isolation",
      isoPresetMigDiff <= 1e-12 &&
        isoPresetStarDiff <= 1e-12 &&
        passesReplayImageGate(isoPresetMigImg) &&
        passesReplayImageGate(isoPresetStarImg),
      {
        isoPresetMigStateDiff: isoPresetMigDiff,
        isoPresetStarStateDiff: isoPresetStarDiff,
        isoPresetMigImageMape: isoPresetMigImg.mape,
        isoPresetStarImageMape: isoPresetStarImg.mape,
      },
    );

    // 6. Explicit config_change on Zylot - Star Ornament at step 5 vs matched baseline step 15
    const starConfigRun = await runPaneFixture({
      instanceId: "w05-star-config-event",
      mappingId: STAR_ORNAMENT_CONTRACT.mappingId,
      fixtureConfig: { kind: "sine", params: { id: "star_config", dcOffsetUv: 15, amplitudeUv: 40, freqHz: 10, durationSec: 5 } },
      events: [
        {
          atSampleIndex: 320,
          event: {
            kind: "config_change",
            sourceTimeSec: 1.25,
            config: { phaseGain: 2.0, colorPaletteMode: "inverted" },
          },
        },
      ],
      captureAtSteps: [5, 15],
    });
    const starPreCfgDiff = compareRgbaArrays(starConfigRun.captures[5].pixels, starLarge.captures[5].pixels);
    const starPostCfgDiff = compareRgbaArrays(starConfigRun.captures[15].pixels, starLarge.captures[15].pixels);
    saveDataUrlPng(starConfigRun.captures[15].pngDataUrl, path.join(screenshotsDir, "star-ornament-config-step15.png"));

    recordCase(
      "w05_06_star_ornament_config_event",
      passesReplayImageGate(starPreCfgDiff) &&
        starConfigRun.captures[15].properties.orbitAngle > starLarge.captures[15].properties.orbitAngle &&
        starPostCfgDiff.mape >= 5.0,
      {
        preEventStep5Mape: starPreCfgDiff.mape,
        baselineStep15Orbit: starLarge.captures[15].properties.orbitAngle,
        configStep15Orbit: starConfigRun.captures[15].properties.orbitAngle,
        postEventStep15MapeVsBaseline: starPostCfgDiff.mape,
      },
    );

    const allPassed = cases.every((c) => c.passed) && pageErrors.length === 0;
    const summary = {
      schemaVersion: "1.0.0",
      slice: "W05",
      environment: envInfo,
      pageErrors,
      totalCases: cases.length,
      passedCases: cases.filter((c) => c.passed).length,
      allPassed,
      cases,
    };
    const summaryPath = path.join(outDir, "w05-matrix-summary.json");
    fs.writeFileSync(summaryPath, JSON.stringify(summary, null, 2));
    console.log(`Saved W05 summary to ${summaryPath}`);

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
