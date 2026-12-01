/**
 * Multi-pane visualization lifecycle FSM and single host RAF RenderClock
 * (H6, H7, M1, L3).
 */

import type {
  DataIngestEvent,
  MarkerOverlayItem,
  ResetEvent,
  ResolvedSlotMeta,
  VisualizationRendererInstance,
} from "./contracts";
import type { GpuContextLeasePool } from "./gpu-budget";
import {
  applyCachedPaneState,
  createManagedPaneRecord,
  defaultScheduler,
  disposeManagedInstance,
  extractFrameReplaySpeed,
  preparePaneTick,
  snapshotOfPane,
  type CachedPaneSeed,
  type HostScheduler,
  type ManagedPaneRecord,
  type MountPaneRequest,
  type PaneStateSnapshot,
} from "./instance-types";

export {
  STALE_INPUT_THRESHOLD_SEC,
  type HostScheduler,
  type MountPaneRequest,
  type PaneLifecycleState,
  type PaneStateSnapshot,
} from "./instance-types";

export class PaneInstanceManager {
  private readonly gpuPool: GpuContextLeasePool;
  private readonly scheduler: HostScheduler;
  private readonly panes = new Map<string, ManagedPaneRecord>();
  private readonly replaySpeedByPane = new Map<string, number>();
  private rafHandle: number | null = null;
  private disposed = false;

  constructor(
    gpuPool: GpuContextLeasePool,
    scheduler: HostScheduler = defaultScheduler,
  ) {
    this.gpuPool = gpuPool;
    this.scheduler = scheduler;
  }

  getSnapshot(paneId: string): PaneStateSnapshot | null {
    const pane = this.panes.get(paneId);
    return pane ? this.snapshotOf(pane) : null;
  }

  getInstance(paneId: string): VisualizationRendererInstance | null {
    return this.panes.get(paneId)?.instance ?? null;
  }

  async mountPane(
    req: MountPaneRequest,
    seed?: CachedPaneSeed,
  ): Promise<PaneStateSnapshot> {
    if (this.disposed) {
      throw new Error("PaneInstanceManager is disposed");
    }
    this.disposePane(req.paneId);

    const validatedConfig = req.descriptor.validateConfig(req.initialConfig);
    const record = createManagedPaneRecord(req, validatedConfig, seed);
    this.panes.set(req.paneId, record);
    this.notify(record);

    const lease = this.gpuPool.acquire(
      req.paneId,
      req.descriptor.capabilities.gpuContextsRequired,
      () => {
        this.evictRecordForBudget(record);
      },
    );
    if (!lease.granted) {
      record.state = "evicted_budget";
      record.errorMessage = `GPU budget full (${String(lease.activeCount)}/${String(lease.limit)} contexts active).`;
      this.notify(record);
      return this.snapshotOf(record);
    }

    return this.runMountAsync(record, req, validatedConfig);
  }

  async reactivateEvictedPane(
    paneId: string,
  ): Promise<PaneStateSnapshot | null> {
    const existing = this.panes.get(paneId);
    if (!existing) return null;
    const seed: CachedPaneSeed = {
      bindings: existing.lastBindingsMeta,
      rev: existing.paneBindingRevision,
      markers: existing.lastMarkers,
      size: existing.lastSize,
      paused: existing.paused,
      slotEpochs: { ...existing.slotEpochs },
    };
    return this.mountPane(
      {
        paneId: existing.paneId,
        descriptor: existing.descriptor,
        container: existing.container,
        initialConfig: existing.config,
        clockOwnerSlotId: existing.clockOwnerSlotId,
        maxFps: existing.maxFps,
        onStateChange: existing.onStateChange,
        onConfigUpdate: existing.onConfigUpdate,
      },
      seed,
    );
  }

  ingest(paneId: string, event: DataIngestEvent, arrivalMs?: number): void {
    const pane = this.panes.get(paneId);
    if (!pane || pane.state === "disposed" || pane.state === "error_isolated") {
      return;
    }
    pane.paneBindingRevision = event.paneBindingRevision;
    pane.slotEpochs[event.deliverySlotId] = event.streamEpoch;
    if (pane.paused) return;

    if (event.frame !== null) {
      this.recordFrameArrival(pane, event, arrivalMs);
    }
    if (
      pane.instance &&
      (pane.state === "active" || pane.state === "suspended_hidden")
    ) {
      try {
        pane.instance.ingest(event);
      } catch (err: unknown) {
        this.isolateRecordError(pane, err);
      }
    }
  }

  reset(paneId: string, event: ResetEvent): void {
    const pane = this.panes.get(paneId);
    if (!pane || pane.state === "disposed") return;
    if (event.scope.kind === "stream") {
      pane.slotEpochs[event.scope.deliverySlotId] = event.scope.streamEpoch;
    }
    const inst = pane.instance;
    if (inst && pane.state !== "error_isolated") {
      this.runSafe(pane, () => {
        inst.reset(event);
      });
    }
  }

  setBindings(
    paneId: string,
    meta: Readonly<Record<string, ResolvedSlotMeta | null>>,
    paneBindingRevision: number,
  ): void {
    const pane = this.panes.get(paneId);
    if (!pane || pane.state === "disposed") return;
    pane.lastBindingsMeta = meta;
    pane.paneBindingRevision = paneBindingRevision;
    for (const [slotId, info] of Object.entries(meta)) {
      if (info) pane.slotEpochs[slotId] = info.streamEpoch;
    }
    const inst = pane.instance;
    if (inst && pane.state !== "error_isolated") {
      this.runSafe(pane, () => {
        inst.onBindingsChange(meta, paneBindingRevision);
      });
    }
  }

  setConfig(paneId: string, nextConfig: Record<string, unknown>): void {
    const pane = this.panes.get(paneId);
    if (!pane || pane.state === "disposed") return;
    const validated = pane.descriptor.validateConfig(nextConfig);
    pane.config = validated;
    const inst = pane.instance;
    if (inst && pane.state !== "error_isolated") {
      this.runSafe(pane, () => {
        inst.onConfigChange(validated);
      });
    }
  }

  setMarkers(paneId: string, markers: readonly MarkerOverlayItem[]): void {
    const pane = this.panes.get(paneId);
    if (!pane || pane.state === "disposed") return;
    pane.lastMarkers = markers;
    const inst = pane.instance;
    if (inst?.onMarkersChange && pane.state !== "error_isolated") {
      this.runSafe(pane, () => {
        inst.onMarkersChange?.(markers);
      });
    }
  }

  setPaused(paneId: string, paused: boolean): void {
    const pane = this.panes.get(paneId);
    if (!pane || pane.state === "disposed") return;
    pane.paused = paused;
    pane.lastRenderMs = null;
    if (!paused && pane.hasReceivedData) {
      pane.lastDataArrivalMs = this.scheduler.now();
      pane.isStaleInput = false;
      pane.staleDurationSec = 0;
    }
    this.safeCallPauseState(pane, pane.paused || pane.isStaleInput);
    this.notify(pane);
    this.syncClockState();
  }

  setVisibility(paneId: string, visible: boolean): void {
    const pane = this.panes.get(paneId);
    if (!pane || pane.state === "disposed") return;
    pane.visible = visible;
    if (!visible && pane.state === "active") {
      pane.state = "suspended_hidden";
      pane.lastRenderMs = null;
      this.gpuPool.markHidden(paneId);
      this.safeCallVisibility(pane, false);
      this.notify(pane);
      this.syncClockState();
    } else if (visible && pane.state === "suspended_hidden") {
      pane.state = "active";
      pane.lastRenderMs = null;
      this.gpuPool.markVisible(paneId);
      this.safeCallVisibility(pane, true);
      this.notify(pane);
      this.syncClockState();
    }
  }

  resize(paneId: string, width: number, height: number, dpr: number): void {
    const pane = this.panes.get(paneId);
    if (!pane || pane.state === "disposed") return;
    pane.lastSize = { width, height, dpr };
    if (
      pane.instance &&
      (pane.state === "active" || pane.state === "suspended_hidden")
    ) {
      try {
        pane.instance.resize(width, height, dpr);
      } catch (err: unknown) {
        this.isolateRecordError(pane, err);
      }
    }
  }

  stepFrame(hostTimestampMs: number): void {
    for (const pane of this.panes.values()) {
      this.tickPane(pane, hostTimestampMs);
    }
  }

  disposePane(paneId: string): void {
    const pane = this.panes.get(paneId);
    if (!pane) return;
    this.panes.delete(paneId);
    this.replaySpeedByPane.delete(paneId);
    pane.mountAbort?.abort();
    pane.mountAbort = null;
    this.safeDisposeInstance(pane);
    this.gpuPool.release(paneId);
    pane.state = "disposed";
    this.notify(pane);
    this.syncClockState();
  }

  dispose(): void {
    this.disposed = true;
    this.stopClock();
    for (const paneId of [...this.panes.keys()]) {
      this.disposePane(paneId);
    }
  }

  private async runMountAsync(
    record: ManagedPaneRecord,
    req: MountPaneRequest,
    validatedConfig: Record<string, unknown>,
  ): Promise<PaneStateSnapshot> {
    const abortController = new AbortController();
    record.mountAbort = abortController;
    record.state = "mounting";
    this.notify(record);

    let instance: VisualizationRendererInstance;
    try {
      instance = req.descriptor.createInstance({
        paneId: req.paneId,
        initialConfig: validatedConfig,
        onContextLost: () => {
          this.handleContextLost(record, instance);
        },
        onContextRestored: () => {
          this.handleContextRestored(record, instance);
        },
        onFatalError: (err) => {
          this.isolateRecordError(record, err);
        },
        onConfigUpdate: (patch) => {
          record.config = { ...record.config, ...patch };
          record.onConfigUpdate?.(patch);
        },
      });
      record.instance = instance;
      await instance.mount(req.container, abortController.signal);
    } catch (reason: unknown) {
      return this.handleMountFailure(record, abortController.signal, reason);
    }

    if (
      abortController.signal.aborted ||
      this.panes.get(record.paneId) !== record
    ) {
      this.safeDisposeInstance(record);
      if (this.panes.get(record.paneId) === record) {
        this.gpuPool.release(record.paneId);
      }
      record.state = "disposed";
      this.notify(record);
      return this.snapshotOf(record);
    }

    this.finalizeMount(record, instance);
    return this.snapshotOf(record);
  }

  private handleMountFailure(
    record: ManagedPaneRecord,
    signal: AbortSignal,
    reason: unknown,
  ): PaneStateSnapshot {
    this.safeDisposeInstance(record);
    if (this.panes.get(record.paneId) !== record) {
      record.state = "disposed";
      return this.snapshotOf(record);
    }
    this.gpuPool.release(record.paneId);
    if (signal.aborted) {
      record.state = "disposed";
      this.notify(record);
      return this.snapshotOf(record);
    }
    this.isolateRecordError(record, reason);
    return this.snapshotOf(record);
  }

  private recordFrameArrival(
    pane: ManagedPaneRecord,
    event: DataIngestEvent,
    arrivalMs?: number,
  ): void {
    pane.hasNewDataSinceLastRender = true;
    pane.hasReceivedData = true;
    pane.lastDataArrivalMs = arrivalMs ?? this.scheduler.now();
    if (event.frame && event.deliverySlotId === pane.clockOwnerSlotId) {
      this.replaySpeedByPane.set(
        pane.paneId,
        extractFrameReplaySpeed(event.frame),
      );
    }
    if (pane.isStaleInput) {
      pane.isStaleInput = false;
      pane.staleDurationSec = 0;
      pane.lastRenderMs = null;
      this.safeCallPauseState(pane, pane.paused);
      this.notify(pane);
      this.syncClockState();
    }
  }

  private finalizeMount(
    record: ManagedPaneRecord,
    instance: VisualizationRendererInstance,
  ): void {
    record.mountAbort = null;
    record.state = record.visible ? "active" : "suspended_hidden";
    if (!record.visible) {
      this.gpuPool.markHidden(record.paneId);
      this.safeCallVisibility(record, false);
    }
    const ok = this.runSafe(record, () => {
      applyCachedPaneState(record, instance);
    });
    if (ok) {
      this.notify(record);
      this.syncClockState();
    }
  }

  private tickPane(pane: ManagedPaneRecord, hostTimestampMs: number): void {
    const tick = preparePaneTick(
      pane,
      hostTimestampMs,
      this.replaySpeedByPane.get(pane.paneId) ?? 1,
      () => {
        this.safeCallPauseState(pane, pane.paused || pane.isStaleInput);
        this.notify(pane);
      },
    );
    const inst = pane.instance;
    if (!tick || !inst) return;
    this.runSafe(pane, () => {
      inst.render(tick);
    });
  }

  private isCurrent(r: ManagedPaneRecord): boolean {
    return this.panes.get(r.paneId) === r && r.state !== "disposed";
  }

  private evictRecordForBudget(r: ManagedPaneRecord): void {
    if (!this.isCurrent(r)) return;
    r.mountAbort?.abort();
    r.mountAbort = null;
    r.lastRenderMs = null;
    this.safeDisposeInstance(r);
    r.state = "evicted_budget";
    r.errorMessage = "Evicted while hidden to stay within WebGL context cap.";
    this.notify(r);
    this.syncClockState();
  }

  private handleContextLost(
    r: ManagedPaneRecord,
    inst: VisualizationRendererInstance,
  ): void {
    if (
      !this.isCurrent(r) ||
      r.instance !== inst ||
      (r.state !== "active" && r.state !== "suspended_hidden")
    ) {
      return;
    }
    r.state = "context_lost";
    r.lastRenderMs = null;
    r.errorMessage = "WebGL context lost.";
    this.notify(r);
    this.syncClockState();
  }

  private handleContextRestored(
    r: ManagedPaneRecord,
    inst: VisualizationRendererInstance,
  ): void {
    if (!this.isCurrent(r) || r.instance !== inst || r.state !== "context_lost")
      return;
    r.errorMessage = null;
    r.lastRenderMs = null;
    r.state = r.visible ? "active" : "suspended_hidden";
    if (!r.visible) {
      this.gpuPool.markHidden(r.paneId);
      this.safeCallVisibility(r, false);
    }
    this.notify(r);
    this.syncClockState();
  }

  private isolateRecordError(r: ManagedPaneRecord, reason: unknown): void {
    if (!this.isCurrent(r)) return;
    r.state = "error_isolated";
    r.lastRenderMs = null;
    r.errorMessage =
      reason instanceof Error ? reason.message : "Renderer error";
    this.safeDisposeInstance(r);
    this.gpuPool.release(r.paneId);
    this.notify(r);
    this.syncClockState();
  }

  private runSafe(pane: ManagedPaneRecord, fn: () => void): boolean {
    try {
      fn();
      return true;
    } catch (err: unknown) {
      this.isolateRecordError(pane, err);
      return false;
    }
  }

  private safeCallPauseState(r: ManagedPaneRecord, paused: boolean): void {
    const fn = r.instance;
    if (fn?.onPauseStateChange && r.state !== "error_isolated") {
      this.runSafe(r, () => {
        fn.onPauseStateChange?.(paused);
      });
    }
  }

  private safeCallVisibility(r: ManagedPaneRecord, visible: boolean): void {
    const inst = r.instance;
    if (inst)
      this.runSafe(r, () => {
        inst.onVisibilityChange(visible);
      });
  }

  private safeDisposeInstance = disposeManagedInstance;
  private snapshotOf = snapshotOfPane;

  private hasActiveRunningPane(): boolean {
    return [...this.panes.values()].some(
      (p) => p.state === "active" && !p.paused,
    );
  }

  private syncClockState(): void {
    if (this.disposed || !this.hasActiveRunningPane()) {
      this.stopClock();
      return;
    }
    if (this.rafHandle !== null) return;
    const loop = (ts: number) => {
      this.rafHandle = null;
      if (this.disposed || !this.hasActiveRunningPane()) return;
      this.stepFrame(ts);
      if (this.hasActiveRunningPane()) {
        this.rafHandle = this.scheduler.requestFrame(loop);
      }
    };
    this.rafHandle = this.scheduler.requestFrame(loop);
  }

  private stopClock(): void {
    if (this.rafHandle === null) return;
    this.scheduler.cancelFrame(this.rafHandle);
    this.rafHandle = null;
  }

  private notify(p: ManagedPaneRecord): void {
    p.onStateChange?.(snapshotOfPane(p));
  }
}
