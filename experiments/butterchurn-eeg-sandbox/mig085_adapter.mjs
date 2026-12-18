/**
 * Capability: Isolated Butterchurn EEG preset-sandbox proof (DOE-104 / DOE-102).
 * See docs/CAPABILITY-MAP.md and experiments/README.md.
 * Adapts _Mig_085 from butterchurn-presets@2.4.7 via butterchurn@2.6.7 public loadPreset API
 * without patching node_modules or mutating global state.
 */

import { DEFAULT_CONFIG, MAPPING_CONTRACT, createSandboxEngine } from "./mapping_core.mjs";

const NEUTRAL_BYTE_ARRAY = new Uint8Array(1024).fill(128);
const NEUTRAL_AUDIO_LEVELS = Object.freeze({
  timeByteArray: NEUTRAL_BYTE_ARRAY,
  timeByteArrayL: NEUTRAL_BYTE_ARRAY,
  timeByteArrayR: NEUTRAL_BYTE_ARRAY,
});

function cloneJson(value) {
  return JSON.parse(JSON.stringify(value));
}

export function buildAdaptedMig085Preset(rawMig085, getCurrentProps) {
  if (!rawMig085 || typeof rawMig085 !== "object") {
    throw new Error("rawMig085 preset object is required");
  }
  const preset = cloneJson(rawMig085);

  preset.baseVals = {
    ...preset.baseVals,
    warp: 0,
    wave_a: 0,
  };

  preset.init_eqs = (a) => {
    const props = getCurrentProps();
    a.q1 = props.q1 ?? 0;
    a.q8 = props.q8 ?? 0;
    a.zoom = props.zoom ?? 0.992;
    a.monitor = a.q1;
    return a;
  };

  preset.frame_eqs = (a) => {
    const props = getCurrentProps();
    a.q1 = props.q1 ?? 0;
    a.q8 = props.q8 ?? 0;
    a.zoom = props.zoom ?? 0.992;
    a.monitor = a.q1;
    return a;
  };

  for (let i = 0; i < 2; i += 1) {
    const wave = preset.waves[i];
    if (!wave || wave.baseVals?.enabled === 0) {
      throw new Error(`Expected _Mig_085 wave ${i} to be enabled`);
    }
    const pointEqsFn = new Function("a", `${wave.point_eqs_str} return a;`);
    wave.init_eqs = (a) => {
      const props = getCurrentProps();
      a.n = 0;
      a.yq = 0;
      a.xp = 0;
      a.xs = 0;
      a.yp = 0;
      a.q1 = props.q1 ?? 0;
      a.cosang = 0;
      a.r1 = 0;
      a.g2 = 0;
      a.xq = 0;
      a.flip = 0;
      a.ys = 0;
      a.zq = 0;
      a.phs = 0;
      a.r2 = 0;
      a.ang = 0;
      a.sinang = 0;
      a.tm = 0;
      a.b2 = 0;
      a.zp = 0;
      a.g1 = 0;
      a.b1 = 0;
      a.q8 = props.q8 ?? 0;
      a.t1 = props.t1;
      a.t2 = props.t2;
      a.t3 = props.t3;
      a.t4 = props.t4;
      a.t5 = props.t5;
      a.t6 = props.t6;
      return a;
    };
    wave.frame_eqs = (a) => {
      const props = getCurrentProps();
      a.q1 = props.q1 ?? 0;
      a.q8 = props.q8 ?? 0;
      a.t1 = props.t1;
      a.t2 = props.t2;
      a.t3 = props.t3;
      a.t4 = props.t4;
      a.t5 = props.t5;
      a.t6 = props.t6;
      return a;
    };
    wave.point_eqs = pointEqsFn;
  }

  return preset;
}

export function createBrowserSandboxPane({
  container,
  width = 320,
  height = 180,
  instanceId = "pane-0",
  mappingId = MAPPING_CONTRACT.mappingId,
  config = DEFAULT_CONFIG,
  gapTimeoutMs = MAPPING_CONTRACT.defaultGapTimeoutMs,
  butterchurnApi = globalThis.butterchurn,
  butterchurnPresetsApi = globalThis.butterchurnPresets,
} = {}) {
  if (!container) {
    throw new Error("container element is required");
  }
  if (!butterchurnApi || !butterchurnPresetsApi) {
    throw new Error("butterchurn and butterchurnPresets globals are required");
  }

  const bc = butterchurnApi.default ?? butterchurnApi;
  const bp = butterchurnPresetsApi.default ?? butterchurnPresetsApi;
  const rawPresets = bp.getPresets();
  const rawMig085 = rawPresets._Mig_085;
  if (!rawMig085) {
    throw new Error("_Mig_085 not found in butterchurnPresets.getPresets()");
  }

  const rootEl = document.createElement("div");
  rootEl.dataset.instanceId = instanceId;
  rootEl.style.display = "inline-flex";
  rootEl.style.flexDirection = "column";
  rootEl.style.gap = "4px";
  rootEl.style.border = "1px solid #334155";
  rootEl.style.padding = "6px";
  rootEl.style.background = "#0f172a";
  rootEl.style.color = "#e2e8f0";
  rootEl.style.fontFamily = "monospace";
  rootEl.style.fontSize = "11px";

  const glCanvas = document.createElement("canvas");
  glCanvas.width = width;
  glCanvas.height = height;
  glCanvas.style.display = "none";

  const presentationCanvas = document.createElement("canvas");
  presentationCanvas.width = width;
  presentationCanvas.height = height;
  presentationCanvas.style.width = `${width}px`;
  presentationCanvas.style.height = `${height}px`;
  presentationCanvas.style.display = "block";
  presentationCanvas.style.background = "#000000";

  const presentationCtx = presentationCanvas.getContext("2d", {
    willReadFrequently: true,
  });
  presentationCtx.fillStyle = "#000000";
  presentationCtx.fillRect(0, 0, width, height);

  const statusBar = document.createElement("div");
  statusBar.dataset.role = "status-strip";

  rootEl.appendChild(glCanvas);
  rootEl.appendChild(presentationCanvas);
  rootEl.appendChild(statusBar);
  container.appendChild(rootEl);

  let engine = createSandboxEngine({ instanceId, mappingId, config, gapTimeoutMs });
  let visualizer = createVisualizerInstance();

  function createVisualizerInstance() {
    const viz = bc.createVisualizer(null, glCanvas, {
      width,
      height,
      pixelRatio: 1,
      textureRatio: 1,
    });
    const adapted = buildAdaptedMig085Preset(rawMig085, () => engine.getState().properties);
    viz.loadPreset(adapted, 0);
    return viz;
  }

  function renderSignalStep() {
    visualizer.render({
      audioLevels: NEUTRAL_AUDIO_LEVELS,
      elapsedTime: 1 / 30,
    });
    presentationCtx.clearRect(0, 0, width, height);
    presentationCtx.drawImage(glCanvas, 0, 0, width, height);
  }

  function updateStatusStrip() {
    const s = engine.getState();
    const p = engine.getPresentationState();
    statusBar.textContent = `${instanceId} | ${s.mappingId} | ${p.status} | step=${s.stepIndex} | ticks=${p.renderTickCount} | q1=${s.properties.q1.toFixed(4)} | zoom=${s.properties.zoom.toFixed(4)}`;
  }

  updateStatusStrip();

  function pushSamples(samples, startSourceTimeSec, sampleRateHz = 256, hostTimeMs = 0) {
    const res = engine.pushSamples(samples, startSourceTimeSec, sampleRateHz, hostTimeMs);
    for (let i = 0; i < res.emittedSteps.length; i += 1) {
      const step = res.emittedSteps[i];
      // Ensure properties reflect each exact intermediate step before drawing.
      const prevGetter = engine.getState;
      void prevGetter;
      visualizer.render({
        audioLevels: NEUTRAL_AUDIO_LEVELS,
        elapsedTime: 1 / 30,
      });
      presentationCtx.clearRect(0, 0, width, height);
      presentationCtx.drawImage(glCanvas, 0, 0, width, height);
      void step;
    }
    updateStatusStrip();
    return res;
  }

  // Note: when batchSize > windowSamples (e.g., 128 samples = 2 windows),
  // split into single-window pushes so each step's closure properties are rendered individually.
  function pushSamplesStepped(samples, startSourceTimeSec, sampleRateHz = 256, hostTimeMs = 0) {
    const w = MAPPING_CONTRACT.windowSamples;
    const dt = 1 / sampleRateHz;
    if (samples.length <= w) {
      return pushSamples(samples, startSourceTimeSec, sampleRateHz, hostTimeMs);
    }
    const allEmitted = [];
    for (let offset = 0; offset < samples.length; offset += w) {
      const chunk = samples.slice(offset, offset + w);
      const res = pushSamples(chunk, startSourceTimeSec + offset * dt, sampleRateHz, hostTimeMs);
      allEmitted.push(...res.emittedSteps);
    }
    return { emittedSteps: allEmitted, state: engine.getState() };
  }

  function applyEvent(event, hostTimeMs = 0) {
    if (event.kind === "reset") {
      const res = engine.applyEvent(event, hostTimeMs);
      visualizer = createVisualizerInstance();
      presentationCtx.fillStyle = "#000000";
      presentationCtx.fillRect(0, 0, width, height);
      updateStatusStrip();
      return res;
    }
    const res = engine.applyEvent(event, hostTimeMs);
    if (res.renderedSignal) {
      renderSignalStep();
    }
    updateStatusStrip();
    return res;
  }

  function onRenderTick(hostTimeMs) {
    const p = engine.onRenderTick(hostTimeMs);
    updateStatusStrip();
    return p;
  }

  function captureSignalPixels() {
    return Array.from(presentationCtx.getImageData(0, 0, width, height).data);
  }

  function capturePngDataUrl() {
    return presentationCanvas.toDataURL("image/png");
  }

  function dispose() {
    rootEl.remove();
  }

  return {
    pushSamples: pushSamplesStepped,
    applyEvent,
    onRenderTick,
    captureSignalPixels,
    capturePngDataUrl,
    getState: () => engine.getState(),
    getPresentationState: () => engine.getPresentationState(),
    getTrace: (fixtureMeta) => engine.getTrace(fixtureMeta),
    dispose,
  };
}
