/**
 * DOM, canvas snapshot, WebGL context release, and HUD builder helpers
 * for ButterchurnRenderer (extracted to keep renderer.ts concise & clean).
 */

import type { ButterchurnEngineModule, ButterchurnVisualizer } from "./runtime";
import { buildCompliantPreset, getMappingsForPreset } from "./sandbox/registry";
import type { SandboxProperties, StockPresetRecord } from "./sandbox/types";

export function releaseCanvasWebglContext(
  canvas: HTMLCanvasElement | null,
): void {
  if (!canvas) return;
  try {
    const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    const ext = gl?.getExtension("WEBGL_lose_context");
    ext?.loseContext();
  } catch {
    // jsdom or already-lost context; safe to ignore.
  }
}

export function clear2dCanvas(canvas: HTMLCanvasElement | null): void {
  if (!canvas) return;
  try {
    const ctx2d = canvas.getContext("2d");
    if (ctx2d && canvas.width > 0 && canvas.height > 0) {
      ctx2d.clearRect(0, 0, canvas.width, canvas.height);
    }
  } catch {
    // jsdom does not implement 2D canvas drawing.
  }
}

export function capture2dSnapshot(
  source: HTMLCanvasElement | null,
  target: HTMLCanvasElement | null,
): void {
  if (!source || !target) return;
  if (target.width !== source.width || target.height !== source.height) {
    target.width = source.width;
    target.height = source.height;
  }
  try {
    const ctx2d = target.getContext("2d");
    ctx2d?.drawImage(source, 0, 0);
  } catch {
    // jsdom does not implement 2D canvas drawing.
  }
}

export function triggerJsonDownload(filename: string, payload: unknown): void {
  if (typeof document === "undefined" || typeof URL === "undefined") return;
  if (typeof URL.createObjectURL !== "function") return;
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function createButterchurnHudDom(opts: {
  readonly presetNames: readonly string[];
  readonly onPresetChange: (presetName: string) => void;
  readonly onMappingChange: (mappingId: string) => void;
  readonly onNextPreset: () => void;
  readonly onExportLineage: () => void;
}): {
  readonly hud: HTMLDivElement;
  readonly presetSelectEl: HTMLSelectElement;
  readonly mappingSelectEl: HTMLSelectElement;
} {
  const hud = document.createElement("div");
  hud.className = "viz-canvas-hud viz-butterchurn-hud";

  const presetSelectEl = document.createElement("select");
  presetSelectEl.setAttribute("aria-label", "Butterchurn preset");
  presetSelectEl.dataset.testid = "butterchurn-preset-select";
  for (const name of opts.presetNames) {
    const opt = document.createElement("option");
    opt.value = name;
    opt.textContent = name;
    presetSelectEl.append(opt);
  }
  presetSelectEl.addEventListener("change", () => {
    opts.onPresetChange(presetSelectEl.value);
  });

  const mappingSelectEl = document.createElement("select");
  mappingSelectEl.setAttribute("aria-label", "EEG mapping");
  mappingSelectEl.dataset.testid = "butterchurn-mapping-select";
  mappingSelectEl.addEventListener("change", () => {
    opts.onMappingChange(mappingSelectEl.value);
  });

  const nextBtn = document.createElement("button");
  nextBtn.type = "button";
  nextBtn.textContent = "Next Preset";
  nextBtn.dataset.testid = "butterchurn-preset-next";
  nextBtn.addEventListener("click", opts.onNextPreset);

  const exportBtn = document.createElement("button");
  exportBtn.type = "button";
  exportBtn.textContent = "Export Lineage";
  exportBtn.dataset.testid = "butterchurn-export-lineage";
  exportBtn.addEventListener("click", opts.onExportLineage);

  hud.append(presetSelectEl, mappingSelectEl, nextBtn, exportBtn);
  return { hud, presetSelectEl, mappingSelectEl };
}

export function syncButterchurnHudSelectors(opts: {
  readonly presetSelectEl: HTMLSelectElement | null;
  readonly mappingSelectEl: HTMLSelectElement | null;
  readonly curPreset: string;
  readonly curMapping: string;
}): void {
  if (opts.presetSelectEl && opts.presetSelectEl.value !== opts.curPreset) {
    opts.presetSelectEl.value = opts.curPreset;
  }
  if (opts.mappingSelectEl) {
    const mappings = getMappingsForPreset(opts.curPreset);
    opts.mappingSelectEl.replaceChildren();
    for (const m of mappings) {
      const opt = document.createElement("option");
      opt.value = m.mappingId;
      opt.textContent = m.displayLabel;
      opts.mappingSelectEl.append(opt);
    }
    opts.mappingSelectEl.value = opts.curMapping;
  }
}

export function createButterchurnStageDom(): {
  readonly wrapper: HTMLDivElement;
  readonly stage: HTMLDivElement;
  readonly snapshot: HTMLCanvasElement;
} {
  const wrapper = document.createElement("div");
  wrapper.className = "viz-canvas-wrap viz-butterchurn-wrap";
  wrapper.dataset.testid = "plugin-butterchurn";

  const stage = document.createElement("div");
  stage.className = "viz-butterchurn-stage";
  stage.style.position = "relative";
  stage.style.width = "100%";
  stage.style.height = "100%";

  const snapshot = document.createElement("canvas");
  snapshot.className = "viz-butterchurn-snapshot";
  snapshot.dataset.testid = "butterchurn-frozen-snapshot";
  snapshot.style.display = "none";
  snapshot.style.position = "absolute";
  snapshot.style.inset = "0";
  snapshot.style.width = "100%";
  snapshot.style.height = "100%";
  snapshot.style.pointerEvents = "none";
  stage.append(snapshot);

  return { wrapper, stage, snapshot };
}

export interface CanvasMountHandles {
  readonly canvas: HTMLCanvasElement;
  readonly visualizer: ButterchurnVisualizer;
  readonly detach: () => void;
}

export function mountFreshButterchurnCanvas(opts: {
  readonly engine: ButterchurnEngineModule;
  readonly stageEl: HTMLDivElement;
  readonly snapshotCanvas: HTMLCanvasElement | null;
  readonly oldCanvas: HTMLCanvasElement | null;
  readonly oldDetach: (() => void) | null;
  readonly pixelW: number;
  readonly pixelH: number;
  readonly activePreset: string;
  readonly stockPresets: Readonly<Record<string, StockPresetRecord>>;
  readonly getProps: () => SandboxProperties;
  readonly onLost: () => void;
  readonly onRestored: () => void;
}): CanvasMountHandles {
  opts.oldDetach?.();
  if (opts.oldCanvas) {
    releaseCanvasWebglContext(opts.oldCanvas);
    opts.oldCanvas.remove();
  }

  const canvas = document.createElement("canvas");
  canvas.className = "viz-canvas";
  canvas.dataset.testid = "butterchurn-canvas";
  canvas.width = opts.pixelW;
  canvas.height = opts.pixelH;
  canvas.style.width = "100%";
  canvas.style.height = "100%";

  const lostHandler = (ev: Event) => {
    ev.preventDefault();
    opts.onLost();
  };
  const restoredHandler = () => {
    opts.onRestored();
  };
  canvas.addEventListener("webglcontextlost", lostHandler);
  canvas.addEventListener("webglcontextrestored", restoredHandler);

  if (opts.snapshotCanvas) {
    opts.stageEl.insertBefore(canvas, opts.snapshotCanvas);
  } else {
    opts.stageEl.append(canvas);
  }

  const visualizer = opts.engine.createVisualizer(null, canvas, {
    width: opts.pixelW,
    height: opts.pixelH,
    pixelRatio: 1,
    textureRatio: 1,
  });
  visualizer.setRendererSize(opts.pixelW, opts.pixelH);
  const adapted = buildCompliantPreset(
    opts.activePreset,
    opts.stockPresets,
    opts.getProps,
  );
  visualizer.loadPreset(adapted, 0);

  return {
    canvas,
    visualizer,
    detach: () => {
      canvas.removeEventListener("webglcontextlost", lostHandler);
      canvas.removeEventListener("webglcontextrestored", restoredHandler);
    },
  };
}
