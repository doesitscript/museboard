/**
 * DOE-96 first-party per-slot availability, inactivity and binding/reset tracking.
 * Related: instance-manager.ts, instance-types.ts and doe96-corrective-f05-f07.test.tsx.
 * A valid fixed_range_mean spectral frame confirms the backend cached reference;
 * that completed reference no longer requires ongoing samples, unlike target B.
 */

import type {
  PaneInactiveReason,
  ResetEvent,
  ResolvedSlotMeta,
  SlotReadinessState,
  TypedSignalFrame,
  VisualizationPluginDescriptor,
} from "./contracts";
import type { ManagedPaneRecord } from "./instance-types";

export const STALE_INPUT_THRESHOLD_SEC = 5.0;

export function resolveTrackedDeliverySlots(
  descriptor: VisualizationPluginDescriptor,
  meta: Readonly<Record<string, ResolvedSlotMeta | null>>,
): string[] {
  const anyBound = Object.values(meta).some((info) => info !== null);
  if (!anyBound) return [];
  if (descriptor.pluginId === "scientific-dual-delta") {
    return ["traceA", "traceB"];
  }
  if (descriptor.pluginId === "butterchurn") {
    return meta.right ? ["left", "right"] : ["left"];
  }
  return Object.entries(meta)
    .filter(([, info]) => info !== null)
    .map(([slotId]) => slotId);
}

export function isFixedRangeMeanPolicy(pane: ManagedPaneRecord): boolean {
  return (
    pane.descriptor.pluginId === "scientific-dual-delta" &&
    pane.config.baselinePolicy === "fixed_range_mean"
  );
}

function isCachedStaticReferenceSlot(
  pane: ManagedPaneRecord,
  slotId: string,
): boolean {
  return (
    isFixedRangeMeanPolicy(pane) &&
    slotId === "traceA" &&
    pane.fixedBaselineStatus === "cached_valid"
  );
}

export function getActiveRequiredSlots(pane: ManagedPaneRecord): string[] {
  return pane.requiredDeliverySlotIds.filter(
    (slotId) => !isCachedStaticReferenceSlot(pane, slotId),
  );
}

function recomputeHasReceivedRequiredData(pane: ManagedPaneRecord): void {
  const activeReq = getActiveRequiredSlots(pane);
  if (activeReq.length > 0) {
    pane.hasReceivedData = activeReq.every((slotId) =>
      pane.slotLastDataArrivalMs.has(slotId),
    );
    return;
  }
  if (pane.lastBindingsMeta === null) {
    pane.hasReceivedData = pane.slotLastDataArrivalMs.size > 0;
    return;
  }
  pane.hasReceivedData = false;
}

export function seedMissingSlotWaitStarts(
  pane: ManagedPaneRecord,
  nowMs: number,
): void {
  for (const slotId of getActiveRequiredSlots(pane)) {
    if (
      !pane.slotLastDataArrivalMs.has(slotId) &&
      !pane.slotWaitStartMs.has(slotId)
    ) {
      pane.slotWaitStartMs.set(slotId, nowMs);
    }
  }
}

export function resetPaneFreshness(
  pane: ManagedPaneRecord,
  slotId?: string,
): void {
  if (slotId) {
    pane.slotLastDataArrivalMs.delete(slotId);
    pane.slotWaitStartMs.delete(slotId);
    pane.slotStates.delete(slotId);
    if (slotId === "traceA" || slotId === "spectralDelta") {
      pane.fixedBaselineStatus = "pending";
    }
    pane.staleSlots = pane.staleSlots.filter((s) => s !== slotId);
    pane.hasNewDataSinceLastRender = false;
    pane.lastRenderMs = null;
    if (pane.staleSlots.length === 0) {
      pane.isStaleInput = false;
      pane.staleDurationSec = 0;
    }
    if (pane.slotLastDataArrivalMs.size === 0) {
      pane.lastDataArrivalMs = null;
    }
    recomputeHasReceivedRequiredData(pane);
    recomputePaneActivity(pane);
    return;
  }
  pane.hasReceivedData = false;
  pane.lastDataArrivalMs = null;
  pane.slotLastDataArrivalMs.clear();
  pane.slotWaitStartMs.clear();
  pane.slotStates.clear();
  pane.fixedBaselineStatus = "pending";
  pane.staleSlots = [];
  pane.isStaleInput = false;
  pane.staleDurationSec = 0;
  pane.hasNewDataSinceLastRender = false;
  pane.lastRenderMs = null;
  recomputePaneActivity(pane);
}

export function clearTerminalSlotStateForLoopWrap(
  pane: ManagedPaneRecord,
  slotId?: string,
): void {
  const keys = slotId ? [slotId] : [...pane.slotStates.keys()];
  for (const key of keys) {
    const st = pane.slotStates.get(key);
    if (st === "ended" || st === "gapped" || st === "error") {
      pane.slotStates.delete(key);
    }
  }
  pane.lastRenderMs = null;
  recomputePaneActivity(pane);
}

function findTrackedTerminalReason(
  pane: ManagedPaneRecord,
): PaneInactiveReason | null {
  const activeReq = getActiveRequiredSlots(pane);
  const keys =
    pane.requiredDeliverySlotIds.length > 0
      ? activeReq
      : [...pane.slotStates.keys()];
  const states: SlotReadinessState[] = [];
  for (const key of keys) {
    const st = pane.slotStates.get(key);
    if (st !== undefined) states.push(st);
  }
  if (states.some((s) => s === "error" || s === "incompatible")) return "error";
  if (states.some((s) => s === "gapped")) return "gapped";
  if (states.some((s) => s === "ended")) return "ended";
  return null;
}

function hasMissingRequiredSlot(
  pane: ManagedPaneRecord,
  activeReq: readonly string[],
): boolean {
  if (activeReq.length === 0) return false;
  return activeReq.some(
    (slotId) =>
      !pane.slotLastDataArrivalMs.has(slotId) ||
      (pane.lastBindingsMeta !== null && !pane.lastBindingsMeta[slotId]),
  );
}

function resolvePaneInactiveReason(
  pane: ManagedPaneRecord,
): PaneInactiveReason | null {
  if (pane.paused) return "paused";
  const allUnbound =
    pane.lastBindingsMeta !== null &&
    Object.values(pane.lastBindingsMeta).every((v) => v === null);
  if (allUnbound) return "unbound";
  if (
    isFixedRangeMeanPolicy(pane) &&
    pane.fixedBaselineStatus === "insufficient"
  ) {
    return pane.slotStates.get("spectralDelta") === "error" ? "error" : "ended";
  }
  const term = findTrackedTerminalReason(pane);
  if (term !== null) return term;
  const activeReq = getActiveRequiredSlots(pane);
  if (pane.isStaleInput) {
    const multiPartial =
      activeReq.length > 1 && pane.staleSlots.length < activeReq.length;
    return multiPartial ? "partial_slot_loss" : "stale_input";
  }
  if (hasMissingRequiredSlot(pane, activeReq) || !pane.hasReceivedData) {
    return "waiting_for_data";
  }
  return null;
}

export function recomputePaneActivity(pane: ManagedPaneRecord): void {
  const reason = resolvePaneInactiveReason(pane);
  pane.inactiveReason = reason;
  pane.isInactive = reason !== null;
}

export function computeStaleDurationSec(
  pane: ManagedPaneRecord,
  hostTimestampMs: number,
): number {
  const activeReq = getActiveRequiredSlots(pane);
  if (pane.requiredDeliverySlotIds.length === 0) {
    if (!pane.hasReceivedData || pane.lastDataArrivalMs === null) return 0;
    return Math.max(0, (hostTimestampMs - pane.lastDataArrivalMs) / 1000);
  }
  let maxAge = 0;
  for (const slotId of activeReq) {
    const refMs =
      pane.slotLastDataArrivalMs.get(slotId) ??
      pane.slotWaitStartMs.get(slotId) ??
      null;
    if (refMs === null) continue;
    const age = Math.max(0, (hostTimestampMs - refMs) / 1000);
    if (age > maxAge) maxAge = age;
  }
  return maxAge;
}

export function computeStaleSlots(
  pane: ManagedPaneRecord,
  hostTimestampMs: number,
): string[] {
  if (pane.requiredDeliverySlotIds.length === 0) return [];
  const stale: string[] = [];
  for (const slotId of getActiveRequiredSlots(pane)) {
    const refMs =
      pane.slotLastDataArrivalMs.get(slotId) ??
      pane.slotWaitStartMs.get(slotId) ??
      null;
    if (refMs === null) continue;
    const age = Math.max(0, (hostTimestampMs - refMs) / 1000);
    if (age > STALE_INPUT_THRESHOLD_SEC) stale.push(slotId);
  }
  return stale;
}

function recordPausedSlotStatus(
  pane: ManagedPaneRecord,
  slotId: string,
  slotState: SlotReadinessState,
): void {
  if (
    slotState === "ended" ||
    slotState === "gapped" ||
    slotState === "error"
  ) {
    pane.slotStates.set(slotId, slotState);
  }
}

function updateFixedBaselineState(
  pane: ManagedPaneRecord,
  slotId: string,
  slotState: SlotReadinessState,
  arrivalNowMs: number | null,
  frame?: TypedSignalFrame | null,
): boolean {
  if (!isFixedRangeMeanPolicy(pane) || slotId !== "spectralDelta") {
    return false;
  }
  const prev = pane.fixedBaselineStatus;
  if (frame?.kind === "signed_spectral_delta") {
    if (frame.status === "valid") {
      pane.fixedBaselineStatus = "cached_valid";
    } else if (
      frame.status === "insufficient_data" ||
      frame.status === "flat"
    ) {
      pane.fixedBaselineStatus = "insufficient";
    }
  } else if (
    frame === undefined &&
    arrivalNowMs !== null &&
    slotState === "ready"
  ) {
    pane.fixedBaselineStatus = "cached_valid";
  } else if (
    arrivalNowMs === null &&
    (slotState === "ended" || slotState === "error" || slotState === "gapped")
  ) {
    pane.fixedBaselineStatus = "insufficient";
  }
  return prev !== pane.fixedBaselineStatus;
}

function updateArrivalTiming(
  pane: ManagedPaneRecord,
  slotId: string,
  arrivalNowMs: number,
): void {
  pane.hasNewDataSinceLastRender = true;
  pane.lastDataArrivalMs = arrivalNowMs;
  pane.slotLastDataArrivalMs.set(slotId, arrivalNowMs);
  pane.slotWaitStartMs.delete(slotId);
  seedMissingSlotWaitStarts(pane, arrivalNowMs);
  recomputeHasReceivedRequiredData(pane);
  pane.staleSlots = computeStaleSlots(pane, arrivalNowMs);
  const staleDurationSec = computeStaleDurationSec(pane, arrivalNowMs);
  pane.isStaleInput = staleDurationSec > STALE_INPUT_THRESHOLD_SEC;
  pane.staleDurationSec = pane.isStaleInput ? staleDurationSec : 0;
}

export function applyResetToPane(
  pane: ManagedPaneRecord,
  event: ResetEvent,
): void {
  const slotId =
    event.scope.kind === "stream" ? event.scope.deliverySlotId : undefined;
  if (event.scope.kind === "stream") {
    pane.slotEpochs[event.scope.deliverySlotId] = event.scope.streamEpoch;
  }
  if (event.reason === "loop_wrap") {
    clearTerminalSlotStateForLoopWrap(pane, slotId);
  } else {
    resetPaneFreshness(pane, slotId);
  }
}

function hasBindingMetaChanged(
  prev: Readonly<Record<string, ResolvedSlotMeta | null>> | null,
  next: Readonly<Record<string, ResolvedSlotMeta | null>>,
): boolean {
  if (!prev) return true;
  const prevKeys = Object.keys(prev);
  const nextKeys = Object.keys(next);
  if (prevKeys.length !== nextKeys.length) return true;
  return nextKeys.some((key) => {
    if (!Object.hasOwn(prev, key)) return true;
    const a = prev[key];
    const b = next[key];
    if (a === null || b === null) return a !== b;
    return (
      a.streamOutputKey !== b.streamOutputKey ||
      a.outputId !== b.outputId ||
      a.streamEpoch !== b.streamEpoch
    );
  });
}

export function applyBindingsToPane(
  pane: ManagedPaneRecord,
  meta: Readonly<Record<string, ResolvedSlotMeta | null>>,
  paneBindingRevision: number,
): void {
  const changed =
    pane.paneBindingRevision !== paneBindingRevision ||
    hasBindingMetaChanged(pane.lastBindingsMeta, meta);
  pane.lastBindingsMeta = meta;
  pane.paneBindingRevision = paneBindingRevision;
  pane.requiredDeliverySlotIds = resolveTrackedDeliverySlots(
    pane.descriptor,
    meta,
  );
  for (const [slotId, info] of Object.entries(meta)) {
    if (info) pane.slotEpochs[slotId] = info.streamEpoch;
  }
  if (changed || pane.requiredDeliverySlotIds.length === 0) {
    resetPaneFreshness(pane);
  }
}

export function applyNonPausedIngestState(
  pane: ManagedPaneRecord,
  slotId: string,
  slotState: SlotReadinessState,
  arrivalNowMs: number | null,
  frame?: TypedSignalFrame | null,
): { readonly notify: boolean; readonly pausedState: boolean | null } {
  if (pane.paused) {
    recordPausedSlotStatus(pane, slotId, slotState);
    return { notify: false, pausedState: null };
  }
  const prevInactive = pane.isInactive;
  const prevReason = pane.inactiveReason;
  const prevStale = pane.isStaleInput;
  pane.slotStates.set(slotId, arrivalNowMs !== null ? "ready" : slotState);
  const baselineChanged = updateFixedBaselineState(
    pane,
    slotId,
    slotState,
    arrivalNowMs,
    frame,
  );
  if (arrivalNowMs !== null) {
    updateArrivalTiming(pane, slotId, arrivalNowMs);
  } else if (baselineChanged) {
    recomputeHasReceivedRequiredData(pane);
    const refNow = pane.lastDataArrivalMs;
    if (refNow !== null) {
      pane.staleSlots = computeStaleSlots(pane, refNow);
      const dur = computeStaleDurationSec(pane, refNow);
      pane.isStaleInput = dur > STALE_INPUT_THRESHOLD_SEC;
      pane.staleDurationSec = pane.isStaleInput ? dur : 0;
    }
  }
  recomputePaneActivity(pane);
  if ((prevStale && !pane.isStaleInput) || (prevInactive && !pane.isInactive)) {
    pane.lastRenderMs = null;
  }
  const changed =
    prevStale !== pane.isStaleInput ||
    prevInactive !== pane.isInactive ||
    prevReason !== pane.inactiveReason;
  return {
    notify: changed,
    pausedState: changed ? pane.isStaleInput || pane.isInactive : null,
  };
}

export function applyPausedStateToPane(
  pane: ManagedPaneRecord,
  paused: boolean,
  nowMs: number,
): boolean {
  pane.paused = paused;
  pane.lastRenderMs = null;
  if (!paused && pane.hasReceivedData) {
    refreshActiveSlotArrivals(pane, nowMs);
  }
  recomputePaneActivity(pane);
  return pane.paused || pane.isStaleInput || pane.isInactive;
}

export function applyConfigToPane(
  pane: ManagedPaneRecord,
  validated: Record<string, unknown>,
): boolean {
  const prevPolicy = pane.config.baselinePolicy;
  pane.config = validated;
  if (
    pane.descriptor.pluginId === "scientific-dual-delta" &&
    validated.baselinePolicy !== prevPolicy
  ) {
    pane.fixedBaselineStatus = "pending";
    recomputePaneActivity(pane);
    return true;
  }
  return false;
}

export function refreshActiveSlotArrivals(
  pane: ManagedPaneRecord,
  nowMs: number,
): void {
  pane.lastDataArrivalMs = nowMs;
  for (const slotId of pane.slotLastDataArrivalMs.keys()) {
    pane.slotLastDataArrivalMs.set(slotId, nowMs);
  }
  for (const slotId of pane.slotWaitStartMs.keys()) {
    pane.slotWaitStartMs.set(slotId, nowMs);
  }
  pane.staleSlots = [];
  pane.isStaleInput = false;
  pane.staleDurationSec = 0;
}
