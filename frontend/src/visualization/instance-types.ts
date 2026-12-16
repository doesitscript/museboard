/**
 * Types, factory helpers, and default host RAF scheduler for PaneInstanceManager.
 */

import type {
  MarkerOverlayItem,
  PaneInactiveReason,
  RenderTickState,
  ResolvedSlotMeta,
  SlotReadinessState,
  TypedSignalFrame,
  VisualizationPluginDescriptor,
  VisualizationRendererInstance,
} from "./contracts";
import {
  computeStaleDurationSec,
  computeStaleSlots,
  recomputePaneActivity,
  seedMissingSlotWaitStarts,
  STALE_INPUT_THRESHOLD_SEC,
} from "./instance-freshness";

export {
  applyBindingsToPane,
  applyConfigToPane,
  applyNonPausedIngestState,
  applyPausedStateToPane,
  applyResetToPane,
  clearTerminalSlotStateForLoopWrap,
  computeStaleDurationSec,
  computeStaleSlots,
  recomputePaneActivity,
  refreshActiveSlotArrivals,
  resetPaneFreshness,
  resolveTrackedDeliverySlots,
  STALE_INPUT_THRESHOLD_SEC,
} from "./instance-freshness";

export type PaneLifecycleState =
  | "unmounted"
  | "acquiring_gpu"
  | "mounting"
  | "active"
  | "suspended_hidden"
  | "evicted_budget"
  | "context_lost"
  | "error_isolated"
  | "disposed";

export interface PaneStateSnapshot {
  readonly paneId: string;
  readonly state: PaneLifecycleState;
  readonly paused: boolean;
  readonly isStaleInput: boolean;
  readonly staleDurationSec: number;
  readonly hasReceivedAnyData: boolean;
  readonly isInactive: boolean;
  readonly inactiveReason: PaneInactiveReason | null;
  readonly staleSlots: readonly string[];
  readonly errorMessage: string | null;
}

export interface MountPaneRequest {
  readonly paneId: string;
  readonly descriptor: VisualizationPluginDescriptor;
  readonly container: HTMLElement;
  readonly initialConfig: Record<string, unknown>;
  readonly initialVisible?: boolean;
  readonly clockOwnerSlotId?: string;
  readonly maxFps?: number;
  readonly onStateChange?: (snapshot: PaneStateSnapshot) => void;
  readonly onConfigUpdate?: (patch: Record<string, unknown>) => void;
}

export interface CachedPaneSeed {
  readonly bindings: Readonly<Record<string, ResolvedSlotMeta | null>> | null;
  readonly rev: number;
  readonly markers: readonly MarkerOverlayItem[] | null;
  readonly size: { width: number; height: number; dpr: number } | null;
  readonly paused: boolean;
  readonly slotEpochs: Record<string, number>;
}

export interface ManagedPaneRecord {
  readonly paneId: string;
  readonly descriptor: VisualizationPluginDescriptor;
  readonly container: HTMLElement;
  readonly clockOwnerSlotId: string;
  readonly maxFps: number;
  readonly onStateChange?: (snapshot: PaneStateSnapshot) => void;
  readonly onConfigUpdate?: (patch: Record<string, unknown>) => void;
  config: Record<string, unknown>;
  state: PaneLifecycleState;
  instance: VisualizationRendererInstance | null;
  mountAbort: AbortController | null;
  paused: boolean;
  visible: boolean;
  hasNewDataSinceLastRender: boolean;
  lastRenderMs: number | null;
  lastDataArrivalMs: number | null;
  hasReceivedData: boolean;
  requiredDeliverySlotIds: string[];
  slotLastDataArrivalMs: Map<string, number>;
  slotWaitStartMs: Map<string, number>;
  slotStates: Map<string, SlotReadinessState>;
  fixedBaselineStatus: "pending" | "cached_valid" | "insufficient";
  staleSlots: string[];
  inactiveReason: PaneInactiveReason | null;
  isInactive: boolean;
  isStaleInput: boolean;
  staleDurationSec: number;
  errorMessage: string | null;
  paneBindingRevision: number;
  slotEpochs: Record<string, number>;
  lastBindingsMeta: Readonly<Record<string, ResolvedSlotMeta | null>> | null;
  lastMarkers: readonly MarkerOverlayItem[] | null;
  lastSize: { width: number; height: number; dpr: number } | null;
  disposedInstance: boolean;
}

export interface HostScheduler {
  requestFrame(cb: (timestampMs: number) => void): number;
  cancelFrame(handle: number): void;
  now(): number;
}

export const defaultScheduler: HostScheduler = {
  requestFrame: (cb) => window.requestAnimationFrame(cb),
  cancelFrame: (handle) => {
    window.cancelAnimationFrame(handle);
  },
  now: () => performance.now(),
};

function emptySeed(): CachedPaneSeed {
  return {
    bindings: null,
    rev: 0,
    markers: null,
    size: null,
    paused: false,
    slotEpochs: {},
  };
}

export function createManagedPaneRecord(
  req: MountPaneRequest,
  validatedConfig: Record<string, unknown>,
  seed?: CachedPaneSeed,
): ManagedPaneRecord {
  const s = seed ?? emptySeed();
  const firstSlot = req.descriptor.deliverySlots.at(0)?.deliverySlotId;
  return {
    paneId: req.paneId,
    descriptor: req.descriptor,
    container: req.container,
    clockOwnerSlotId: req.clockOwnerSlotId ?? firstSlot ?? "primary",
    maxFps: req.maxFps ?? 60,
    onStateChange: req.onStateChange,
    onConfigUpdate: req.onConfigUpdate,
    config: validatedConfig,
    state: "acquiring_gpu",
    instance: null,
    mountAbort: null,
    paused: s.paused,
    visible: req.initialVisible ?? true,
    hasNewDataSinceLastRender: false,
    lastRenderMs: null,
    lastDataArrivalMs: null,
    hasReceivedData: false,
    requiredDeliverySlotIds: [],
    slotLastDataArrivalMs: new Map(),
    slotWaitStartMs: new Map(),
    slotStates: new Map(),
    fixedBaselineStatus: "pending",
    staleSlots: [],
    inactiveReason: "waiting_for_data",
    isInactive: true,
    isStaleInput: false,
    staleDurationSec: 0,
    errorMessage: null,
    paneBindingRevision: s.rev,
    slotEpochs: { ...s.slotEpochs },
    lastBindingsMeta: s.bindings,
    lastMarkers: s.markers,
    lastSize: s.size,
    disposedInstance: false,
  };
}

export function snapshotOfPane(pane: ManagedPaneRecord): PaneStateSnapshot {
  return {
    paneId: pane.paneId,
    state: pane.state,
    paused: pane.paused,
    isStaleInput: pane.isStaleInput,
    staleDurationSec: pane.staleDurationSec,
    hasReceivedAnyData: pane.hasReceivedData,
    isInactive: pane.isInactive,
    inactiveReason: pane.inactiveReason,
    staleSlots: [...pane.staleSlots],
    errorMessage: pane.errorMessage,
  };
}

export function preparePaneTick(
  pane: ManagedPaneRecord,
  hostTimestampMs: number,
  replaySpeed: number,
  onNotify: () => void,
): RenderTickState | null {
  if (pane.state !== "active" || !pane.instance || pane.paused) return null;
  seedMissingSlotWaitStarts(pane, hostTimestampMs);
  const staleDurationSec = computeStaleDurationSec(pane, hostTimestampMs);
  const nextStaleSlots = computeStaleSlots(pane, hostTimestampMs);
  const staleNow = staleDurationSec > STALE_INPUT_THRESHOLD_SEC;
  const slotsChanged =
    nextStaleSlots.length !== pane.staleSlots.length ||
    nextStaleSlots.some((s, i) => s !== pane.staleSlots[i]);
  if (staleNow !== pane.isStaleInput || slotsChanged) {
    pane.isStaleInput = staleNow;
    pane.staleDurationSec = staleDurationSec;
    pane.staleSlots = nextStaleSlots;
    recomputePaneActivity(pane);
    if (staleNow) pane.lastRenderMs = null;
    onNotify();
  } else if (staleNow) {
    pane.staleDurationSec = staleDurationSec;
  }
  if (staleNow) return null;

  const minFrameMs = 1000 / Math.max(1, pane.maxFps);
  if (
    pane.lastRenderMs !== null &&
    hostTimestampMs - pane.lastRenderMs < minFrameMs - 0.5
  ) {
    return null;
  }
  const hostDeltaSec =
    pane.lastRenderMs === null
      ? 0
      : Math.max(0, (hostTimestampMs - pane.lastRenderMs) / 1000);
  pane.lastRenderMs = hostTimestampMs;
  const tick: RenderTickState = {
    paneBindingRevision: pane.paneBindingRevision,
    clockOwnerSlotId: pane.clockOwnerSlotId,
    hostTimestampMs,
    hostDeltaSec,
    recordingDeltaSinceLastRenderSec: hostDeltaSec * replaySpeed,
    hasNewDataSinceLastRender: pane.hasNewDataSinceLastRender,
    isStaleInput: false,
    staleDurationSec,
    paused: false,
    hasReceivedAnyData: pane.hasReceivedData,
    inactiveReason: pane.inactiveReason,
    slotEpochs: { ...pane.slotEpochs },
  };
  pane.hasNewDataSinceLastRender = false;
  return tick;
}

export function applyCachedPaneState(
  record: ManagedPaneRecord,
  instance: VisualizationRendererInstance,
): void {
  if (record.lastBindingsMeta) {
    instance.onBindingsChange(
      record.lastBindingsMeta,
      record.paneBindingRevision,
    );
  }
  if (record.lastMarkers && instance.onMarkersChange) {
    instance.onMarkersChange(record.lastMarkers);
  }
  if (record.lastSize) {
    instance.resize(
      record.lastSize.width,
      record.lastSize.height,
      record.lastSize.dpr,
    );
  }
}

export function disposeManagedInstance(pane: ManagedPaneRecord): void {
  if (!pane.instance || pane.disposedInstance) return;
  pane.disposedInstance = true;
  const inst = pane.instance;
  pane.instance = null;
  try {
    inst.dispose();
  } catch {
    // Idempotent teardown even if renderer dispose throws.
  }
}

export function extractFrameReplaySpeed(frame: TypedSignalFrame): number {
  if (frame.kind === "time_series") {
    return frame.replay?.speed ?? 1;
  }
  if (frame.kind === "psd_spectrum") {
    return frame.window.replay?.speed ?? 1;
  }
  return 1;
}
