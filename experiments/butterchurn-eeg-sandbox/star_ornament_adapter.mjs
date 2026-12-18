/**
 * Capability: Isolated Butterchurn EEG preset-sandbox proof (DOE-104 / DOE-102).
 * See docs/CAPABILITY-MAP.md and experiments/README.md.
 * Adapts "Zylot - Star Ornament" from butterchurn-presets@2.4.7 via butterchurn@2.6.7
 * public loadPreset API without patching node_modules or mutating global state.
 */

import {
  DEFAULT_CONFIG,
  STAR_ORNAMENT_CONTRACT,
  createSandboxEngine,
} from "./mapping_core.mjs";

const NEUTRAL_BYTE_ARRAY = new Uint8Array(1024).fill(128);
const NEUTRAL_AUDIO_LEVELS = Object.freeze({
  timeByteArray: NEUTRAL_BYTE_ARRAY,
  timeByteArrayL: NEUTRAL_BYTE_ARRAY,
  timeByteArrayR: NEUTRAL_BYTE_ARRAY,
});

function cloneJson(value) {
  return JSON.parse(JSON.stringify(value));
}

export function buildAdaptedStarOrnamentPreset(rawStarOrnament, getCurrentProps) {
  if (!rawStarOrnament || typeof rawStarOrnament !== "object") {
    throw new Error("rawStarOrnament preset object is required");
  }
  const preset = cloneJson(rawStarOrnament);

  preset.baseVals = {
    ...preset.baseVals,
    warp: 0,
    wave_a: 0,
    decay: 0.97,
  };

  preset.init_eqs = (a) => {
    const props = getCurrentProps();
    a.q1 = props.centerShiftX;
    a.q2 = props.centerShiftY;
    a.q3 = props.vertexRot;
    a.q4 = props.vertexZoomDelta;
    a.decay = 0.97;
    a.warp = 0;
    return a;
  };

  preset.frame_eqs = (a) => {
    const props = getCurrentProps();
    a.q1 = props.centerShiftX;
    a.q2 = props.centerShiftY;
    a.q3 = props.vertexRot;
    a.q4 = props.vertexZoomDelta;
    a.decay = 0.97;
    a.warp = 0;
    return a;
  };

  preset.pixel_eqs = (a) => {
    a.zoom = 1.0 + (a.q4 ?? 0) * (1.0 - Math.min(1.0, a.rad ?? 0));
    a.rot = a.q3 ?? 0;
    return a;
  };

  // shapes[0]: central 3-sided star polygon
  if (!preset.shapes?.[0] || preset.shapes[0].baseVals?.enabled === 0) {
    throw new Error("Expected Zylot - Star Ornament shape 0 to be enabled");
  }
  preset.shapes[0].init_eqs = (a) => {
    const props = getCurrentProps();
    a.x = 0.5 + props.centerShiftX;
    a.y = 0.5 + props.centerShiftY;
    a.rad = props.shapeRad;
    a.ang = props.orbitAngle;
    a.r = props.r1;
    a.g = props.g1;
    a.b = props.b1;
    a.r2 = props.r2;
    a.g2 = props.g2;
    a.b2 = props.b2;
    a.a = 1.0;
    a.a2 = 1.0;
    a.border_a = props.borderAlpha;
    return a;
  };
  preset.shapes[0].frame_eqs = (a) => {
    const props = getCurrentProps();
    a.x = 0.5 + props.centerShiftX;
    a.y = 0.5 + props.centerShiftY;
    a.rad = props.shapeRad;
    a.ang = props.orbitAngle;
    a.r = props.r1;
    a.g = props.g1;
    a.b = props.b1;
    a.r2 = props.r2;
    a.g2 = props.g2;
    a.b2 = props.b2;
    a.a = 1.0;
    a.a2 = 1.0;
    a.border_a = props.borderAlpha;
    return a;
  };

  // shapes[1..3]: three orbiting textured additive satellites at 120-degree phase spacing
  const phaseOffsets = [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3];
  for (let i = 1; i <= 3; i += 1) {
    const shape = preset.shapes[i];
    if (!shape || shape.baseVals?.enabled === 0) {
      throw new Error(`Expected Zylot - Star Ornament shape ${i} to be enabled`);
    }
    const phaseOffset = phaseOffsets[i - 1];
    shape.init_eqs = (a) => {
      const props = getCurrentProps();
      const angle = props.orbitAngle + phaseOffset;
      a.x = 0.5 + props.centerShiftX + props.orbitRadius * Math.sin(angle);
      a.y = 0.5 + props.centerShiftY + props.orbitRadius * Math.cos(angle);
      a.rad = props.satRad;
      a.r = props.r1;
      a.g = props.g1;
      a.b = props.b1;
      a.r2 = props.r2;
      a.g2 = props.g2;
      a.b2 = props.b2;
      return a;
    };
    shape.frame_eqs = (a) => {
      const props = getCurrentProps();
      const angle = props.orbitAngle + phaseOffset;
      a.x = 0.5 + props.centerShiftX + props.orbitRadius * Math.sin(angle);
      a.y = 0.5 + props.centerShiftY + props.orbitRadius * Math.cos(angle);
      a.rad = props.satRad;
      a.r = props.r1;
      a.g = props.g1;
      a.b = props.b1;
      a.r2 = props.r2;
      a.g2 = props.g2;
      a.b2 = props.b2;
      return a;
    };
  }

  return preset;
}

export function createStarOrnamentSandboxPane({
  container,
  width = 320,
  height = 180,
  instanceId = "star-pane-0",
  mappingId = STAR_ORNAMENT_CONTRACT.mappingId,
  config = DEFAULT_CONFIG,
  gapTimeoutMs = STAR_ORNAMENT_CONTRACT.defaultGapTimeoutMs,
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
  const rawStar = rawPresets["Zylot - Star Ornament"];
  if (!rawStar) {
    throw new Error("Zylot - Star Ornament not found in butterchurnPresets.getPresets()");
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
    const adapted = buildAdaptedStarOrnamentPreset(rawStar, () => engine.getState().properties);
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
    statusBar.textContent = `${instanceId} | ${s.mappingId} | ${p.status} | step=${s.stepIndex} | ticks=${p.renderTickCount} | orbit=${s.properties.orbitAngle.toFixed(4)} | rad=${s.properties.shapeRad.toFixed(4)}`;
  }

  updateStatusStrip();

  function pushSamples(samples, startSourceTimeSec, sampleRateHz = 256, hostTimeMs = 0) {
    const res = engine.pushSamples(samples, startSourceTimeSec, sampleRateHz, hostTimeMs);
    for (let i = 0; i < res.emittedSteps.length; i += 1) {
      visualizer.render({
        audioLevels: NEUTRAL_AUDIO_LEVELS,
        elapsedTime: 1 / 30,
      });
      presentationCtx.clearRect(0, 0, width, height);
      presentationCtx.drawImage(glCanvas, 0, 0, width, height);
    }
    updateStatusStrip();
    return res;
  }

  function pushSamplesStepped(samples, startSourceTimeSec, sampleRateHz = 256, hostTimeMs = 0) {
    const w = STAR_ORNAMENT_CONTRACT.windowSamples;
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
