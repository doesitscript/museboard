/**
 * Per-pane Route A ButterchurnRenderer implementation (W07 / W08).
 *
 * Enforces W06 Condition C2: ingest(), onConfigChange(), and mapping_change ONLY
 * enqueue emitted SandboxProperties snapshots; visualizer.render() runs strictly
 * inside render(tick) with neutral 128 audio buffers, blendTime=0, and full
 * DOE-96/F11/F13/F25 pause/stale/gap/context-loss safeguards.
 */

import type {
  DataIngestEvent,
  DriverMappingEntry,
  MarkerOverlayItem,
  RenderTickState,
  ResetEvent,
  ResolvedSlotMeta,
  VisualizationRendererInstance,
} from "../../contracts";
import type { InputTraceDetail } from "../../pane-traceability";
import {
  buildButterchurnTraceDetails,
  describeButterchurnMapping,
  validateButterchurnConfig,
  type ButterchurnConfig,
} from "./config";
import {
  capture2dSnapshot,
  clear2dCanvas,
  createButterchurnHudDom,
  createButterchurnStageDom,
  mountFreshButterchurnCanvas,
  releaseCanvasWebglContext,
  syncButterchurnHudSelectors,
  triggerJsonDownload,
} from "./renderer-dom";
import {
  applyMappingSwitch,
  applyPresetSwitch,
  applySettingsConfigDiff,
  hasTerminalBoundSlot,
  processLeftTimeSeriesIngest,
  recordUnseenMarkers,
  retainSlotStatesForBindings,
} from "./renderer-events";
import {
  loadButterchurnEngine,
  type ButterchurnEngineLoader,
  type ButterchurnEngineModule,
  type ButterchurnVisualizer,
} from "./runtime";
import { ButterchurnSandboxEngine } from "./sandbox/engine";
import {
  AUDITED_PRESET_NAMES,
  getAuditedPresetRecord,
} from "./sandbox/registry";
import type { SandboxProperties, StockPresetRecord } from "./sandbox/types";

interface PendingSize {
  readonly width: number;
  readonly height: number;
  readonly dpr: number;
}

const NEUTRAL_BYTE_ARRAY = new Uint8Array(1024).fill(128);
const NEUTRAL_AUDIO_LEVELS = {
  timeByteArray: NEUTRAL_BYTE_ARRAY,
  timeByteArrayL: NEUTRAL_BYTE_ARRAY,
  timeByteArrayR: NEUTRAL_BYTE_ARRAY,
};

export class ButterchurnRenderer implements VisualizationRendererInstance<ButterchurnConfig> {
  private config: ButterchurnConfig;
  private readonly paneId: string;
  private readonly loadEngine: ButterchurnEngineLoader;
  private readonly onContextLost?: () => void;
  private readonly onContextRestored?: () => void;
  private readonly onFatalError?: (err: Error) => void;
  private readonly onConfigUpdate?: (patch: Record<string, unknown>) => void;

  private readonly sandbox: ButterchurnSandboxEngine;
  private activeRenderProps: SandboxProperties;
  private pendingRenderSteps: SandboxProperties[] = [];

  private engine: ButterchurnEngineModule | null = null;
  private stockPresets: Readonly<Record<string, StockPresetRecord>> = {};
  private presetNames: readonly string[] = [];

  private container: HTMLElement | null = null;
  private stageEl: HTMLDivElement | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private snapshotCanvas: HTMLCanvasElement | null = null;
  private presetSelectEl: HTMLSelectElement | null = null;
  private mappingSelectEl: HTMLSelectElement | null = null;
  private visualizer: ButterchurnVisualizer | null = null;
  private detachCanvas: (() => void) | null = null;

  private bindings: Readonly<Record<string, ResolvedSlotMeta | null>> = {};
  private slotStates: Record<string, string> = {};
  private readonly seenMarkerIds = new Set<string>();
  private lastSourceTimeSec = 0;
  private leftStreamSig: string | null = null;
  private visible = true;
  private disposed = false;
  private contextLost = false;
  private pausedOrStale = false;
  private pendingResize: PendingSize | null = null;
  private cssWidth = 320;
  private cssHeight = 200;
  private dpr = 1;

  constructor(opts: {
    readonly paneId: string;
    readonly initialConfig: ButterchurnConfig;
    readonly loadEngine: ButterchurnEngineLoader;
    readonly onContextLost?: () => void;
    readonly onContextRestored?: () => void;
    readonly onFatalError?: (err: Error) => void;
    readonly onConfigUpdate?: (patch: Record<string, unknown>) => void;
  }) {
    this.paneId = opts.paneId;
    this.config = validateButterchurnConfig(opts.initialConfig);
    this.loadEngine = opts.loadEngine;
    this.onContextLost = opts.onContextLost;
    this.onContextRestored = opts.onContextRestored;
    this.onFatalError = opts.onFatalError;
    this.onConfigUpdate = opts.onConfigUpdate;

    this.sandbox = new ButterchurnSandboxEngine({
      instanceId: this.paneId,
      mappingId: this.config.mappingId,
      config: {
        vRefUv: this.config.vRefUv,
        deadbandUv: this.config.deadbandUv,
        phaseGain: this.config.phaseGain,
        colorPaletteMode: this.config.colorPaletteMode,
      },
    });
    this.activeRenderProps = this.sandbox.getState().properties;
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
    this.stockPresets = engine.getPresets();
    this.presetNames = AUDITED_PRESET_NAMES.filter(
      (name) => name in this.stockPresets,
    );
    if (this.presetNames.length === 0) {
      throw new Error(
        "No audited compliant Butterchurn presets found in loaded preset bundle.",
      );
    }

    const { hud, presetSelectEl, mappingSelectEl } = createButterchurnHudDom({
      presetNames: this.presetNames,
      onPresetChange: (presetName) => {
        this.switchPreset(presetName, undefined, true);
      },
      onMappingChange: (mappingId) => {
        this.switchMapping(mappingId, true);
      },
      onNextPreset: () => {
        this.cyclePreset(1);
      },
      onExportLineage: () => {
        const snap = this.sandbox.getLineageSnapshot();
        triggerJsonDownload(
          `butterchurn-lineage-${this.paneId}-${snap.mappingId}.json`,
          snap,
        );
      },
    });
    this.presetSelectEl = presetSelectEl;
    this.mappingSelectEl = mappingSelectEl;
    this.syncHudSelectors();

    const { wrapper, stage, snapshot } = createButterchurnStageDom();
    this.stageEl = stage;
    this.snapshotCanvas = snapshot;
    wrapper.append(hud, stage);
    container.replaceChildren(wrapper);

    this.createFreshCanvasAndVisualizer();
  }

  ingest(event: DataIngestEvent): void {
    if (this.disposed) return;
    const slot = event.deliverySlotId === "right" ? "right" : "left";
    this.slotStates[slot] = event.frame !== null ? "ready" : event.slotState;
    if (slot !== "left") return;
    const res = processLeftTimeSeriesIngest({
      event,
      sandbox: this.sandbox,
      activeStreamSig: this.leftStreamSig,
      lastSourceTimeSec: this.lastSourceTimeSec,
      pendingRenderSteps: this.pendingRenderSteps,
      onTerminalPause: () => {
        this.onPauseStateChange(true);
      },
    });
    this.lastSourceTimeSec = res.lastSourceTimeSec;
    this.leftStreamSig = res.nextStreamSig;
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
      hasTerminalBoundSlot(this.bindings, this.slotStates)
    ) {
      this.sandbox.onRenderTick(tick.hostTimestampMs);
      this.onPauseStateChange(true);
      return;
    }
    if (this.pausedOrStale) {
      this.onPauseStateChange(false);
    }
    this.sandbox.onRenderTick(tick.hostTimestampMs);

    if (this.pendingRenderSteps.length === 0) return;

    const queue = this.pendingRenderSteps;
    this.pendingRenderSteps = [];
    for (const props of queue) {
      this.activeRenderProps = props;
      this.visualizer.render({
        audioLevels: NEUTRAL_AUDIO_LEVELS,
        elapsedTime: 1 / 30,
      });
    }
    capture2dSnapshot(this.canvas, this.snapshotCanvas);
  }

  onPauseStateChange(pausedOrStale: boolean): void {
    if (this.disposed || pausedOrStale === this.pausedOrStale) return;
    this.pausedOrStale = pausedOrStale;
    if (pausedOrStale) {
      if (this.snapshotCanvas) this.snapshotCanvas.style.display = "block";
      return;
    }
    if (this.snapshotCanvas) this.snapshotCanvas.style.display = "none";
    if (this.pendingResize) {
      const next = this.pendingResize;
      this.pendingResize = null;
      this.applyActiveResize(next);
    }
  }

  reset(event: ResetEvent): void {
    if (this.disposed) return;
    const slotId = event.scope.deliverySlotId;
    if (slotId && slotId !== "left") {
      const nextStates: Record<string, string> = {};
      for (const [k, v] of Object.entries(this.slotStates)) {
        if (k !== slotId) nextStates[k] = v;
      }
      this.slotStates = nextStates;
      return;
    }
    this.slotStates = {};
    this.pendingRenderSteps = [];
    this.seenMarkerIds.clear();
    this.leftStreamSig = null;
    this.lastSourceTimeSec = event.playbackPositionSec ?? 0;
    this.sandbox.applyEvent({
      kind: "reset",
      reason: event.reason,
      sourceTimeSec: this.lastSourceTimeSec,
    });
    this.activeRenderProps = this.sandbox.getState().properties;
    clear2dCanvas(this.snapshotCanvas);
    this.createFreshCanvasAndVisualizer();
  }

  onBindingsChange(
    meta: Readonly<Record<string, ResolvedSlotMeta | null>>,
  ): void {
    this.slotStates = retainSlotStatesForBindings(
      this.bindings,
      this.slotStates,
      meta,
    );
    this.bindings = meta;
  }

  onConfigChange(rawNext: ButterchurnConfig): void {
    const nextConfig = validateButterchurnConfig(rawNext);
    const curState = this.sandbox.getState();
    this.config = nextConfig;

    if (nextConfig.presetName !== curState.presetName) {
      this.switchPreset(nextConfig.presetName, nextConfig.mappingId, false);
      return;
    }
    if (nextConfig.mappingId !== curState.mappingId) {
      this.switchMapping(nextConfig.mappingId, false);
    }
    applySettingsConfigDiff({
      nextConfig,
      sandbox: this.sandbox,
      lastSourceTimeSec: this.lastSourceTimeSec,
      pendingRenderSteps: this.pendingRenderSteps,
    });
  }

  onMarkersChange(markers: readonly MarkerOverlayItem[]): void {
    recordUnseenMarkers(markers, this.seenMarkerIds, this.sandbox);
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
      this.pendingResize = next;
      return;
    }
    this.applyActiveResize(next);
  }

  describeMapping(): readonly DriverMappingEntry[] {
    const state = this.sandbox.getState();
    const rec = getAuditedPresetRecord(state.presetName);
    const snap = this.sandbox.getLineageSnapshot();
    return describeButterchurnMapping({
      config: this.config,
      bindings: this.bindings,
      state,
      disposition: rec?.disposition ?? "unsupported_excluded",
      recentEventCount: snap.recentEvents.length,
    });
  }

  describeTraceDetails(): readonly InputTraceDetail[] {
    const state = this.sandbox.getState();
    const snap = this.sandbox.getLineageSnapshot();
    return buildButterchurnTraceDetails({
      state,
      disposition: snap.complianceDisposition,
      recentEvents: snap.recentEvents,
      migratedFromPreset: this.config.migratedFromPreset,
    });
  }

  exportLineageSnapshot(): Readonly<Record<string, unknown>> {
    return this.sandbox.getLineageSnapshot() as unknown as Readonly<
      Record<string, unknown>
    >;
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.detachCanvas?.();
    this.detachCanvas = null;
    releaseCanvasWebglContext(this.canvas);
    this.visualizer = null;
    this.canvas = null;
    this.snapshotCanvas = null;
    this.stageEl = null;
    this.presetSelectEl = null;
    this.mappingSelectEl = null;
    this.pendingRenderSteps = [];
    this.container?.replaceChildren();
    this.container = null;
  }

  private switchPreset(
    presetName: string,
    requestedMappingId: string | undefined,
    notifyHost: boolean,
  ): void {
    if (!(presetName in this.stockPresets)) return;
    this.pendingRenderSteps = [];
    this.leftStreamSig = null;
    this.config = applyPresetSwitch({
      presetName,
      requestedMappingId,
      config: this.config,
      sandbox: this.sandbox,
      lastSourceTimeSec: this.lastSourceTimeSec,
      visualizer: this.visualizer,
      contextLost: this.contextLost,
      stockPresets: this.stockPresets,
      getProps: () => this.activeRenderProps,
    });
    this.activeRenderProps = this.sandbox.getState().properties;
    this.syncHudSelectors();
    clear2dCanvas(this.snapshotCanvas);
    if (notifyHost) {
      this.onConfigUpdate?.({
        presetName: this.config.presetName,
        mappingId: this.config.mappingId,
        migratedFromPreset: undefined,
      });
    }
  }

  private switchMapping(mappingId: string, notifyHost: boolean): void {
    this.config = applyMappingSwitch({
      mappingId,
      config: this.config,
      sandbox: this.sandbox,
      lastSourceTimeSec: this.lastSourceTimeSec,
      pendingRenderSteps: this.pendingRenderSteps,
    });
    this.syncHudSelectors();
    if (notifyHost) {
      this.onConfigUpdate?.({
        mappingId: this.config.mappingId,
        migratedFromPreset: undefined,
      });
    }
  }

  private cyclePreset(delta: 1 | -1): void {
    if (this.presetNames.length === 0) return;
    const cur = this.sandbox.getState().presetName;
    const idx = Math.max(0, this.presetNames.indexOf(cur));
    const nextIdx =
      (idx + delta + this.presetNames.length) % this.presetNames.length;
    this.switchPreset(this.presetNames[nextIdx], undefined, true);
  }

  private syncHudSelectors(): void {
    const state = this.sandbox.getState();
    syncButterchurnHudSelectors({
      presetSelectEl: this.presetSelectEl,
      mappingSelectEl: this.mappingSelectEl,
      curPreset: state.presetName,
      curMapping: state.mappingId,
    });
  }

  private createFreshCanvasAndVisualizer(): void {
    if (!this.engine || !this.stageEl || this.disposed) return;
    const pixelW = Math.max(1, Math.round(this.cssWidth * this.dpr));
    const pixelH = Math.max(1, Math.round(this.cssHeight * this.dpr));
    const handles = mountFreshButterchurnCanvas({
      engine: this.engine,
      stageEl: this.stageEl,
      snapshotCanvas: this.snapshotCanvas,
      oldCanvas: this.canvas,
      oldDetach: this.detachCanvas,
      pixelW,
      pixelH,
      activePreset: this.sandbox.getState().presetName,
      stockPresets: this.stockPresets,
      getProps: () => this.activeRenderProps,
      onLost: () => {
        this.contextLost = true;
        this.visualizer = null;
        this.onContextLost?.();
      },
      onRestored: () => {
        if (this.disposed) return;
        try {
          this.contextLost = false;
          this.createFreshCanvasAndVisualizer();
          if (this.sandbox.getState().stepIndex > 0) {
            this.pendingRenderSteps.push({
              ...this.sandbox.getState().properties,
            });
          }
          this.onContextRestored?.();
        } catch (err: unknown) {
          this.onFatalError?.(
            err instanceof Error
              ? err
              : new Error("Butterchurn context restoration failed"),
          );
        }
      },
    });
    this.canvas = handles.canvas;
    this.visualizer = handles.visualizer;
    this.detachCanvas = handles.detach;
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
  return new ButterchurnRenderer({
    paneId: init.paneId,
    initialConfig: init.initialConfig,
    loadEngine: loader,
    onContextLost: init.onContextLost,
    onContextRestored: init.onContextRestored,
    onFatalError: init.onFatalError,
    onConfigUpdate: init.onConfigUpdate,
  });
}
