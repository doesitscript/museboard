/**
 * Per-pane ButterchurnRenderer implementation for Plugin 02
 * (Phase 4, F01, F06, F11, F13, C2-F, C3-D).
 */

import type {
  DataIngestEvent,
  DriverMappingEntry,
  RenderTickState,
  ResetEvent,
  ResolvedSlotMeta,
  VisualizationRendererInstance,
} from "../../contracts";
import { ButterchurnWaveformAdapter } from "./adapter";
import { describeButterchurnMapping, type ButterchurnConfig } from "./config";
import {
  loadButterchurnEngine,
  type ButterchurnEngineLoader,
  type ButterchurnEngineModule,
  type ButterchurnVisualizer,
} from "./runtime";

interface PendingSize {
  readonly width: number;
  readonly height: number;
  readonly dpr: number;
}

function releaseCanvasWebglContext(canvas: HTMLCanvasElement | null): void {
  if (!canvas) return;
  try {
    const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    const ext = gl?.getExtension("WEBGL_lose_context");
    ext?.loseContext();
  } catch {
    // jsdom or already-lost context; safe to ignore.
  }
}

export class ButterchurnRenderer implements VisualizationRendererInstance<ButterchurnConfig> {
  private config: ButterchurnConfig;
  private readonly loadEngine: ButterchurnEngineLoader;
  private readonly onContextLost?: () => void;
  private readonly onContextRestored?: () => void;
  private readonly onFatalError?: (err: Error) => void;
  private readonly onConfigUpdate?: (patch: Record<string, unknown>) => void;
  private readonly adapter = new ButterchurnWaveformAdapter();

  private engine: ButterchurnEngineModule | null = null;
  private presets: Readonly<Record<string, Readonly<Record<string, unknown>>>> =
    {};
  private presetNames: readonly string[] = [];
  private activePresetName = "";

  private container: HTMLElement | null = null;
  private stageEl: HTMLDivElement | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private snapshotCanvas: HTMLCanvasElement | null = null;
  private presetSelectEl: HTMLSelectElement | null = null;
  private visualizer: ButterchurnVisualizer | null = null;
  private lostHandler: ((ev: Event) => void) | null = null;
  private restoredHandler: (() => void) | null = null;

  private bindings: Readonly<Record<string, ResolvedSlotMeta | null>> = {};
  private slotStates: Record<string, string> = {};
  private visible = true;
  private disposed = false;
  private contextLost = false;
  private pausedOrStale = false;
  private pendingResize: PendingSize | null = null;
  private cssWidth = 320;
  private cssHeight = 200;
  private dpr = 1;
  private lastRenderMs = -Infinity;

  constructor(
    initialConfig: ButterchurnConfig,
    loadEngine: ButterchurnEngineLoader,
    callbacks: {
      readonly onContextLost?: () => void;
      readonly onContextRestored?: () => void;
      readonly onFatalError?: (err: Error) => void;
      readonly onConfigUpdate?: (patch: Record<string, unknown>) => void;
    } = {},
  ) {
    this.config = initialConfig;
    this.loadEngine = loadEngine;
    this.onContextLost = callbacks.onContextLost;
    this.onContextRestored = callbacks.onContextRestored;
    this.onFatalError = callbacks.onFatalError;
    this.onConfigUpdate = callbacks.onConfigUpdate;
  }

  private isAlive(signal?: AbortSignal): boolean {
    return !this.disposed && !(signal?.aborted ?? false);
  }

  async mount(container: HTMLElement, signal: AbortSignal): Promise<void> {
    if (!this.isAlive(signal)) return;
    this.container = container;
    this.cssWidth = Math.max(160, container.clientWidth || 320);
    this.cssHeight = Math.max(120, container.clientHeight || 200);
    this.dpr =
      typeof window !== "undefined" ? Math.max(1, window.devicePixelRatio) : 1;

    const engine = await this.loadEngine();
    if (!this.isAlive(signal)) return;

    this.engine = engine;
    this.presets = engine.getPresets();
    this.presetNames = Object.keys(this.presets);
    this.activePresetName = this.resolvePresetName(this.config.presetName);

    const wrapper = document.createElement("div");
    wrapper.className = "viz-canvas-wrap viz-butterchurn-wrap";
    wrapper.dataset.testid = "plugin-butterchurn";

    const hud = this.buildHud();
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

    this.stageEl = stage;
    this.snapshotCanvas = snapshot;
    stage.append(snapshot);
    wrapper.append(hud, stage);
    container.replaceChildren(wrapper);

    this.createFreshCanvasAndVisualizer(0);
  }

  ingest(event: DataIngestEvent): void {
    if (this.disposed) return;
    const slot = event.deliverySlotId === "right" ? "right" : "left";
    this.slotStates[slot] = event.frame !== null ? "ready" : event.slotState;
    if (
      (event.slotState === "ended" ||
        event.slotState === "gapped" ||
        event.slotState === "error") &&
      event.frame === null
    ) {
      // C16-B / DOE-96: Clear ended/gapped/error slot buffer to neutral 128
      // and freeze immediately so no autonomous motion masquerades as live EEG.
      if (event.deliverySlotId === "left" || event.deliverySlotId === "right") {
        this.adapter.reset(event.deliverySlotId);
      }
      this.onPauseStateChange(true);
      return;
    }
    if (event.frame?.kind !== "time_series") return;
    const values = event.frame.samples.map((row) => row[0] ?? 0);
    this.adapter.ingestSlot(slot, values);
  }

  private hasTerminalBoundSlot(): boolean {
    const keys = Object.keys(this.bindings).filter(
      (k) => this.bindings[k] !== null,
    );
    const activeKeys = keys.length > 0 ? keys : Object.keys(this.slotStates);
    return activeKeys.some((k) => {
      const s = this.slotStates[k];
      return s === "ended" || s === "gapped" || s === "error" || s === "paused";
    });
  }

  render(tick: RenderTickState): void {
    if (
      this.disposed ||
      !this.visible ||
      this.contextLost ||
      !this.visualizer
    ) {
      return;
    }
    if (
      tick.paused ||
      tick.isStaleInput ||
      tick.hasReceivedAnyData === false ||
      Boolean(tick.inactiveReason) ||
      this.hasTerminalBoundSlot()
    ) {
      this.onPauseStateChange(true);
      // F11/F13/C2-F/DOE-96: ZERO visualizer.render() calls while paused, stale,
      // awaiting first EEG, or in terminal slot state.
      return;
    }
    if (this.pausedOrStale) {
      this.onPauseStateChange(false);
    }

    const minFrameGapMs = 1000 / Number(this.config.maxFps);
    if (
      Number.isFinite(this.lastRenderMs) &&
      tick.hostTimestampMs - this.lastRenderMs < minFrameGapMs - 0.5
    ) {
      return;
    }
    const deltaSec = Number.isFinite(this.lastRenderMs)
      ? (tick.hostTimestampMs - this.lastRenderMs) / 1000
      : tick.hostDeltaSec;
    this.lastRenderMs = tick.hostTimestampMs;

    const audioLevels = this.adapter.packAudioLevels(
      this.config.vRefUv,
      this.config.detrendConstant,
    );
    // C2-F: elapsedTime must stay strictly > 0 so stock Butterchurn never hits
    // its wall-clock fallback; speed is applied once at the backend emitter.
    this.visualizer.render({
      audioLevels,
      elapsedTime: Math.max(1e-4, deltaSec),
    });
    // F13: Capture 2D backing snapshot synchronously while the non-preserved
    // WebGL2 drawing buffer still holds the freshly rendered frame.
    this.captureFrozenSnapshot();
  }

  onPauseStateChange(pausedOrStale: boolean): void {
    if (this.disposed || pausedOrStale === this.pausedOrStale) return;
    this.pausedOrStale = pausedOrStale;
    if (pausedOrStale) {
      this.lastRenderMs = -Infinity;
      this.showFrozenSnapshot();
    } else {
      this.hideFrozenSnapshot();
      if (this.pendingResize) {
        const next = this.pendingResize;
        this.pendingResize = null;
        this.applyActiveResize(next);
      }
    }
  }

  reset(event: ResetEvent): void {
    const slotId = event.scope.deliverySlotId;
    if (slotId === "left") {
      this.adapter.reset("left");
      delete this.slotStates.left;
    } else if (slotId === "right") {
      this.adapter.reset("right");
      delete this.slotStates.right;
    } else {
      this.adapter.reset();
      this.slotStates = {};
    }
  }

  onBindingsChange(
    meta: Readonly<Record<string, ResolvedSlotMeta | null>>,
  ): void {
    const nextStates: Record<string, string> = {};
    for (const [slotId, nextInfo] of Object.entries(meta)) {
      const prevInfo = this.bindings[slotId];
      const prevState = this.slotStates[slotId];
      if (
        prevState &&
        nextInfo &&
        prevInfo?.streamOutputKey === nextInfo.streamOutputKey &&
        prevInfo.outputId === nextInfo.outputId &&
        prevInfo.streamEpoch === nextInfo.streamEpoch
      ) {
        nextStates[slotId] = prevState;
      }
    }
    this.bindings = meta;
    this.slotStates = nextStates;
  }

  onConfigChange(nextConfig: ButterchurnConfig): void {
    this.config = nextConfig;
    if (nextConfig.presetName.length > 0) {
      const nextPreset = this.resolvePresetName(nextConfig.presetName);
      if (nextPreset && nextPreset !== this.activePresetName) {
        this.selectPreset(nextPreset, nextConfig.blendSeconds);
      }
    }
  }

  onVisibilityChange(visible: boolean): void {
    this.visible = visible;
  }

  resize(width: number, height: number, dpr: number): void {
    if (this.disposed || width <= 0 || height <= 0) return;
    const next: PendingSize = {
      width: Math.max(1, Math.round(width)),
      height: Math.max(1, Math.round(height)),
      dpr: Math.max(1, dpr),
    };
    if (this.pausedOrStale) {
      // F13: Defer WebGL resize while paused so the frozen 2D snapshot scales
      // cleanly with 0 visualizer.render() calls.
      this.pendingResize = next;
      return;
    }
    this.applyActiveResize(next);
  }

  describeMapping(): readonly DriverMappingEntry[] {
    return describeButterchurnMapping(
      this.config,
      this.bindings,
      this.adapter.getLastClippedSamples(),
    );
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.detachCanvasListeners();
    releaseCanvasWebglContext(this.canvas);
    this.visualizer = null;
    this.canvas = null;
    this.snapshotCanvas = null;
    this.stageEl = null;
    this.presetSelectEl = null;
    this.container?.replaceChildren();
    this.container = null;
  }

  private resolvePresetName(requested: string): string {
    if (requested && requested in this.presets) return requested;
    return this.presetNames[0] ?? "";
  }

  private selectPreset(
    name: string,
    blendSeconds: number,
    notifyHost = false,
  ): void {
    const preset = this.presets[name] as
      Readonly<Record<string, unknown>> | undefined;
    if (!preset) return;
    this.activePresetName = name;
    this.config = { ...this.config, presetName: name };
    if (this.presetSelectEl && this.presetSelectEl.value !== name) {
      this.presetSelectEl.value = name;
    }
    if (this.visualizer && !this.contextLost) {
      this.visualizer.loadPreset(preset, blendSeconds);
    }
    if (notifyHost) {
      this.onConfigUpdate?.({ presetName: name });
    }
  }

  private cyclePreset(delta: 1 | -1): void {
    if (this.presetNames.length === 0) return;
    const idx = Math.max(0, this.presetNames.indexOf(this.activePresetName));
    const nextIdx =
      (idx + delta + this.presetNames.length) % this.presetNames.length;
    this.selectPreset(
      this.presetNames[nextIdx],
      this.config.blendSeconds,
      true,
    );
  }

  private buildHud(): HTMLDivElement {
    const hud = document.createElement("div");
    hud.className = "viz-canvas-hud viz-butterchurn-hud";

    const select = document.createElement("select");
    select.setAttribute("aria-label", "Butterchurn preset");
    select.dataset.testid = "butterchurn-preset-select";
    for (const name of this.presetNames) {
      const opt = document.createElement("option");
      opt.value = name;
      opt.textContent = name;
      select.append(opt);
    }
    select.value = this.activePresetName;
    select.addEventListener("change", () => {
      this.selectPreset(select.value, this.config.blendSeconds, true);
    });

    const nextBtn = document.createElement("button");
    nextBtn.type = "button";
    nextBtn.textContent = "Next Preset";
    nextBtn.dataset.testid = "butterchurn-preset-next";
    nextBtn.addEventListener("click", () => {
      this.cyclePreset(1);
    });

    this.presetSelectEl = select;
    hud.append(select, nextBtn);
    return hud;
  }

  private detachCanvasListeners(): void {
    if (this.canvas && this.lostHandler) {
      this.canvas.removeEventListener("webglcontextlost", this.lostHandler);
    }
    if (this.canvas && this.restoredHandler) {
      this.canvas.removeEventListener(
        "webglcontextrestored",
        this.restoredHandler,
      );
    }
    this.lostHandler = null;
    this.restoredHandler = null;
  }

  private createFreshCanvasAndVisualizer(blendSeconds: number): void {
    if (!this.engine || !this.stageEl || this.disposed) return;
    const oldCanvas = this.canvas;
    this.detachCanvasListeners();
    this.visualizer = null;
    if (oldCanvas) {
      // F25: Explicitly release the restored/old WebGL context BEFORE
      // allocating its replacement so gpuContextsRequired: 1 is never exceeded.
      releaseCanvasWebglContext(oldCanvas);
      oldCanvas.remove();
      this.canvas = null;
    }

    const canvas = document.createElement("canvas");
    canvas.className = "viz-canvas";
    canvas.dataset.testid = "butterchurn-canvas";
    const pixelW = Math.max(1, Math.round(this.cssWidth * this.dpr));
    const pixelH = Math.max(1, Math.round(this.cssHeight * this.dpr));
    canvas.width = pixelW;
    canvas.height = pixelH;
    canvas.style.width = "100%";
    canvas.style.height = "100%";

    this.lostHandler = (ev: Event) => {
      ev.preventDefault();
      this.contextLost = true;
      this.visualizer = null;
      this.onContextLost?.();
    };
    this.restoredHandler = () => {
      if (this.disposed) return;
      // F11: Direct render() on an invalidated Butterchurn instance draws 0
      // pixels after webglcontextrestored — recreate a fresh canvas & visualizer.
      try {
        this.contextLost = false;
        this.adapter.reset();
        this.createFreshCanvasAndVisualizer(0);
        this.onContextRestored?.();
      } catch (err: unknown) {
        this.onFatalError?.(
          err instanceof Error
            ? err
            : new Error("Butterchurn context restoration failed"),
        );
      }
    };
    canvas.addEventListener("webglcontextlost", this.lostHandler);
    canvas.addEventListener("webglcontextrestored", this.restoredHandler);

    if (this.snapshotCanvas) {
      this.stageEl.insertBefore(canvas, this.snapshotCanvas);
    } else {
      this.stageEl.append(canvas);
    }
    this.canvas = canvas;

    const viz = this.engine.createVisualizer(null, canvas, {
      width: pixelW,
      height: pixelH,
      pixelRatio: 1,
      textureRatio: 1,
    });
    viz.setRendererSize(pixelW, pixelH);
    this.visualizer = viz;
    if (this.activePresetName && this.activePresetName in this.presets) {
      viz.loadPreset(this.presets[this.activePresetName], blendSeconds);
    }
  }

  private applyActiveResize(next: PendingSize): void {
    this.cssWidth = next.width;
    this.cssHeight = next.height;
    this.dpr = next.dpr;
    const pixelW = Math.max(1, Math.round(next.width * next.dpr));
    const pixelH = Math.max(1, Math.round(next.height * next.dpr));
    if (this.canvas) {
      this.canvas.width = pixelW;
      this.canvas.height = pixelH;
    }
    if (this.visualizer && !this.contextLost) {
      this.visualizer.setRendererSize(pixelW, pixelH);
    }
  }

  private captureFrozenSnapshot(): void {
    if (!this.canvas || !this.snapshotCanvas) return;
    if (
      this.snapshotCanvas.width !== this.canvas.width ||
      this.snapshotCanvas.height !== this.canvas.height
    ) {
      this.snapshotCanvas.width = this.canvas.width;
      this.snapshotCanvas.height = this.canvas.height;
    }
    try {
      const ctx2d = this.snapshotCanvas.getContext("2d");
      ctx2d?.drawImage(this.canvas, 0, 0);
    } catch {
      // jsdom does not implement 2D canvas drawing.
    }
  }

  private showFrozenSnapshot(): void {
    if (this.snapshotCanvas) {
      this.snapshotCanvas.style.display = "block";
    }
  }

  private hideFrozenSnapshot(): void {
    if (this.snapshotCanvas) {
      this.snapshotCanvas.style.display = "none";
    }
  }
}

export function createButterchurnRenderer(
  init: {
    readonly paneId: string;
    readonly initialConfig: ButterchurnConfig;
    readonly onContextLost?: () => void;
    readonly onContextRestored?: () => void;
    readonly onFatalError?: (err: Error) => void;
    readonly onConfigUpdate?: (patch: Record<string, unknown>) => void;
  },
  loader: ButterchurnEngineLoader = loadButterchurnEngine,
): VisualizationRendererInstance<ButterchurnConfig> {
  return new ButterchurnRenderer(init.initialConfig, loader, {
    onContextLost: init.onContextLost,
    onContextRestored: init.onContextRestored,
    onFatalError: init.onFatalError,
    onConfigUpdate: init.onConfigUpdate,
  });
}
