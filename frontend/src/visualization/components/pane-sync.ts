/**
 * Helpers extracted from useVisualizationPane to keep that hook within the
 * project's function-size limits: binding synchronisation and resize wiring.
 */

import { useEffect, type RefObject } from "react";
import { CHANNEL_MODE_PRESETS } from "../channel-modes";
import type {
  DriverMappingEntry,
  IncompatibleInputError,
  UserSlotBinding,
  VisualizationApi,
  VisualizationPluginDescriptor,
  VisualizationSourcesInventory,
} from "../contracts";
import type {
  PaneSlotSelection,
  WorkspacePaneModel,
} from "../experiment-serializer";
import type { PaneInstanceManager } from "../instance-manager";
import type { MarkerOverlayChannel } from "../marker-channel";
import {
  evaluatePaneClockPlan,
  type EffectiveSlotWindow,
  type PaneClockPlan,
} from "../pane-clock-policy";
import type { PlaybackManager } from "../playback-manager";
import type { TransformBinder } from "../transform-binder";
import { releaseReplayRef, resolvePaneBinding } from "./pane-binding-helpers";
import {
  collectReconstructibleCaptureIds,
  releaseObsoleteDerivedLeases,
  releaseOwnedDerivedLease,
  tryAcquirePaneOwnedDerived,
  type OwnedDerivedLease,
} from "./pane-derived-sync";

export type { OwnedDerivedLease } from "./pane-derived-sync";
export {
  buildSecondaryControls,
  buildSecondarySlotPatch,
  buildSwapSlotsPatch,
  patchUniformPlayback,
} from "./pane-slot-patches";

/** Observe the pane host and forward size changes to the instance manager. */
export function usePaneResize(
  hostRef: RefObject<HTMLDivElement | null>,
  instanceManager: PaneInstanceManager,
  paneId: string,
): void {
  useEffect(() => {
    const el = hostRef.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    const obs = new ResizeObserver((entries) => {
      const rect = entries.at(0)?.contentRect;
      if (!rect || rect.width <= 0 || rect.height <= 0) return;
      instanceManager.resize(
        paneId,
        rect.width,
        rect.height,
        window.devicePixelRatio || 1,
      );
    });
    obs.observe(el);
    return () => {
      obs.disconnect();
    };
  }, [hostRef, instanceManager, paneId]);
}

export interface SyncPaneBindingsArgs {
  readonly descriptor: VisualizationPluginDescriptor;
  readonly pane: WorkspacePaneModel;
  readonly binder: TransformBinder | null;
  readonly api?: VisualizationApi;
  readonly clientId?: string;
  readonly inventory: VisualizationSourcesInventory | null;
  readonly playbackManager: PlaybackManager;
  readonly markerChannel: MarkerOverlayChannel | null;
  readonly instanceManager: PaneInstanceManager;
  readonly replayIdRef: RefObject<string | null>;
  readonly secondaryReplayIdsRef?: RefObject<Record<string, string | null>>;
  readonly derivedOwnedLeasesRef?: RefObject<
    Record<string, OwnedDerivedLease | null>
  >;
  readonly isAlive: () => boolean;
  readonly setIncompatibleError: (
    e: IncompatibleInputError | string | null,
  ) => void;
  readonly setMappingEntries: (m: readonly DriverMappingEntry[]) => void;
}

function defaultSecondarySelection(
  pane: WorkspacePaneModel,
  slotId: string,
): PaneSlotSelection {
  return (
    pane.secondarySlots?.[slotId] ?? {
      sourceValue: pane.sourceValue,
      channelModeId:
        slotId === "right" && pane.channelModeId === "ALL"
          ? "AF8"
          : pane.channelModeId,
    }
  );
}

async function releaseAllPaneReplays(a: SyncPaneBindingsArgs): Promise<void> {
  await releaseReplayRef(a.replayIdRef, a.playbackManager);
  if (a.secondaryReplayIdsRef) {
    for (const [slotId, pbId] of Object.entries(
      a.secondaryReplayIdsRef.current,
    )) {
      if (pbId) {
        a.secondaryReplayIdsRef.current[slotId] = null;
        await a.playbackManager.releaseReplay(pbId);
      }
    }
  }
  if (a.derivedOwnedLeasesRef) {
    for (const slotId of Object.keys(a.derivedOwnedLeasesRef.current)) {
      await releaseOwnedDerivedLease(a.api, a.derivedOwnedLeasesRef, slotId);
    }
  }
}

function buildSecondaryPaneModel(
  pane: WorkspacePaneModel,
  slotId: string,
  sel: PaneSlotSelection,
  eff: EffectiveSlotWindow | undefined,
): WorkspacePaneModel {
  const base: WorkspacePaneModel = {
    ...pane,
    paneId: `${pane.paneId}:${slotId}`,
    sourceValue: sel.sourceValue,
    channelModeId: sel.channelModeId,
    primaryLogicalSourceId: sel.logicalSourceId ?? null,
    loop: sel.loop ?? pane.loop,
    speed: pane.speed,
    groupId: sel.groupId ?? null,
    startSeconds: sel.startSeconds,
    endSeconds: sel.endSeconds,
    memberOffsetSec: sel.memberOffsetSec,
    logicalTransformGraph: sel.logicalTransformGraph ?? null,
  };
  if (!eff) return base;
  return {
    ...base,
    loop: eff.loop,
    speed: eff.speed,
    groupId: eff.groupId,
    startSeconds: eff.startSeconds,
    endSeconds: eff.endSeconds,
    memberOffsetSec: eff.memberOffsetSec,
  };
}

interface CaptureClockSpec {
  readonly captureId: string;
  readonly ownerSlotId: string;
  readonly isPrimaryCapture: boolean;
  readonly replayModel: WorkspacePaneModel;
}

function getSlotSelection(
  pane: WorkspacePaneModel,
  slotId: string,
  isPrimary: boolean,
): PaneSlotSelection {
  if (!isPrimary) return defaultSecondarySelection(pane, slotId);
  return {
    sourceValue: pane.sourceValue,
    channelModeId: pane.channelModeId,
    logicalSourceId: pane.primaryLogicalSourceId ?? null,
    loop: pane.loop,
    speed: pane.speed,
    startSeconds: pane.startSeconds,
    endSeconds: pane.endSeconds,
    groupId: pane.groupId,
    memberOffsetSec: pane.memberOffsetSec,
    logicalTransformGraph: pane.logicalTransformGraph ?? null,
  };
}

function buildCaptureReplayModel(opts: {
  readonly pane: WorkspacePaneModel;
  readonly captureId: string;
  readonly slotId: string;
  readonly isPrimaryCapture: boolean;
  readonly sel: PaneSlotSelection;
  readonly plan: PaneClockPlan;
}): WorkspacePaneModel {
  const { pane, captureId, slotId, isPrimaryCapture, sel, plan } = opts;
  const sync = plan.sameCaptureSync[captureId] as
    PaneClockPlan["sameCaptureSync"][string] | undefined;
  const eff = plan.effectiveBySlot[slotId] as EffectiveSlotWindow | undefined;
  return {
    ...pane,
    paneId: isPrimaryCapture ? pane.paneId : `${pane.paneId}:${slotId}`,
    sourceValue: `capture:${captureId}`,
    channelModeId: sel.channelModeId,
    primaryLogicalSourceId: sel.logicalSourceId ?? null,
    loop: eff?.loop ?? sel.loop ?? pane.loop,
    speed: plan.uniformSpeed,
    groupId: eff?.groupId ?? sel.groupId ?? null,
    startSeconds: sync ? sync.commonStartSec : eff?.startSeconds,
    endSeconds: sync ? sync.commonEndSec : eff?.endSeconds,
    memberOffsetSec: eff?.memberOffsetSec ?? sel.memberOffsetSec,
  };
}

function collectCaptureClockSpecs(
  a: SyncPaneBindingsArgs,
  plan: PaneClockPlan,
): Map<string, CaptureClockSpec> {
  const canOwnDerived = Boolean(a.api && a.clientId && a.derivedOwnedLeasesRef);
  const specs = new Map<string, CaptureClockSpec>();
  const slots = a.descriptor.userInputSlots;
  let primaryCaptureId: string | null = null;

  for (let idx = 0; idx < slots.length; idx += 1) {
    const slotId = slots[idx].slotId;
    const isPrimary = idx === 0;
    const sel = getSlotSelection(a.pane, slotId, isPrimary);
    let capIds: readonly string[] = [];
    if (sel.sourceValue.startsWith("capture:")) {
      capIds = [sel.sourceValue.slice("capture:".length)];
    } else if (canOwnDerived && sel.sourceValue.startsWith("derived:")) {
      capIds = collectReconstructibleCaptureIds(sel.sourceValue, a.inventory);
    }
    for (const cid of capIds) {
      if (isPrimary && primaryCaptureId === null) primaryCaptureId = cid;
      if (!specs.has(cid)) {
        const isPrimaryCap = cid === primaryCaptureId;
        specs.set(cid, {
          captureId: cid,
          ownerSlotId: slotId,
          isPrimaryCapture: isPrimaryCap,
          replayModel: buildCaptureReplayModel({
            pane: a.pane,
            captureId: cid,
            slotId,
            isPrimaryCapture: isPrimaryCap,
            sel,
            plan,
          }),
        });
      }
    }
  }
  return specs;
}

async function acquireOneCaptureClock(
  a: SyncPaneBindingsArgs,
  spec: CaptureClockSpec,
): Promise<UserSlotBinding | null> {
  if (spec.isPrimaryCapture) {
    return resolvePaneBinding({
      pane: spec.replayModel,
      slotId: spec.ownerSlotId,
      inventory: a.inventory,
      playbackManager: a.playbackManager,
      markerChannel: a.markerChannel,
      instanceManager: a.instanceManager,
      replayIdRef: a.replayIdRef,
      isAlive: a.isAlive,
    });
  }
  const box = {
    current: a.secondaryReplayIdsRef?.current[spec.ownerSlotId] ?? null,
  };
  const binding = await resolvePaneBinding({
    pane: spec.replayModel,
    slotId: spec.ownerSlotId,
    inventory: a.inventory,
    playbackManager: a.playbackManager,
    markerChannel: null,
    instanceManager: a.instanceManager,
    replayIdRef: box,
    isAlive: a.isAlive,
  });
  if (a.secondaryReplayIdsRef) {
    a.secondaryReplayIdsRef.current[spec.ownerSlotId] = box.current;
  }
  return binding;
}

async function releaseUnusedSecondaryReplays(
  a: SyncPaneBindingsArgs,
  retainedKeys: ReadonlySet<string>,
): Promise<void> {
  if (!a.secondaryReplayIdsRef) return;
  for (const [key, pbId] of Object.entries(a.secondaryReplayIdsRef.current)) {
    if (pbId && !retainedKeys.has(key)) {
      a.secondaryReplayIdsRef.current[key] = null;
      await a.playbackManager.releaseReplay(pbId);
    }
  }
}

async function acquirePaneCaptureClocks(
  a: SyncPaneBindingsArgs,
  plan: PaneClockPlan,
): Promise<Map<string, UserSlotBinding> | null> {
  const specs = collectCaptureClockSpecs(a, plan);
  const bindings = new Map<string, UserSlotBinding>();
  const retainedSecondaryKeys = new Set<string>();
  let hasPrimaryCapture = false;

  for (const [cid, spec] of specs.entries()) {
    if (spec.isPrimaryCapture) hasPrimaryCapture = true;
    else retainedSecondaryKeys.add(spec.ownerSlotId);
    const binding = await acquireOneCaptureClock(a, spec);
    if (!a.isAlive()) return null;
    if (binding) bindings.set(cid, binding);
  }
  if (!hasPrimaryCapture) {
    await releaseReplayRef(a.replayIdRef, a.playbackManager);
  }
  await releaseUnusedSecondaryReplays(a, retainedSecondaryKeys);
  return bindings;
}

async function resolveSlotBinding(opts: {
  readonly a: SyncPaneBindingsArgs;
  readonly slotId: string;
  readonly isPrimary: boolean;
  readonly plan: PaneClockPlan;
  readonly captureBindings: ReadonlyMap<string, UserSlotBinding>;
  readonly nodeMemo: Map<string, string>;
  readonly retainedDerivedKeys: Set<string>;
}): Promise<UserSlotBinding | null> {
  const { a, slotId, isPrimary, plan, captureBindings } = opts;
  const sel = getSlotSelection(a.pane, slotId, isPrimary);
  const projection =
    CHANNEL_MODE_PRESETS.find((m) => m.id === sel.channelModeId)?.projection ??
    CHANNEL_MODE_PRESETS[0].projection;

  if (sel.sourceValue.startsWith("capture:")) {
    const ownedCap = captureBindings.get(
      sel.sourceValue.slice("capture:".length),
    );
    return ownedCap ? { ...ownedCap, slotId, projection } : null;
  }
  if (sel.sourceValue.startsWith("derived:")) {
    const owned = await tryAcquirePaneOwnedDerived({
      api: a.api,
      clientId: a.clientId,
      paneId: a.pane.paneId,
      slotId,
      sourceValue: sel.sourceValue,
      channelModeId: sel.channelModeId,
      inventory: a.inventory,
      captureBindings,
      derivedOwnedLeasesRef: a.derivedOwnedLeasesRef,
      nodeMemo: opts.nodeMemo,
      retainedKeys: opts.retainedDerivedKeys,
      isAlive: a.isAlive,
    });
    if (owned) return owned;
  }
  const noopRef = { current: null as string | null };
  return resolvePaneBinding({
    pane: buildSecondaryPaneModel(
      a.pane,
      slotId,
      sel,
      plan.effectiveBySlot[slotId],
    ),
    slotId,
    inventory: a.inventory,
    playbackManager: a.playbackManager,
    markerChannel: isPrimary ? a.markerChannel : null,
    instanceManager: a.instanceManager,
    replayIdRef: noopRef,
    isAlive: a.isAlive,
  });
}

function buildDeliveryLabelMap(
  descriptor: VisualizationPluginDescriptor,
  userBindings: Readonly<Record<string, UserSlotBinding | null>>,
  primaryBinding: UserSlotBinding | null,
): Record<string, string> {
  const labelMap: Record<string, string> = {};
  for (const ds of descriptor.deliverySlots) {
    const matched = userBindings[ds.deliverySlotId] ?? primaryBinding;
    if (matched) labelMap[ds.deliverySlotId] = matched.sourceLabel ?? "";
  }
  return labelMap;
}

function checkPrimaryPayloadKind(
  descriptor: VisualizationPluginDescriptor,
  primaryBinding: UserSlotBinding | null,
): IncompatibleInputError | null {
  const primarySpec = descriptor.userInputSlots.at(0);
  if (
    !primaryBinding ||
    !primarySpec ||
    primarySpec.acceptedKinds.includes(primaryBinding.payloadKind)
  ) {
    return null;
  }
  return {
    code: "incompatible_payload_kind",
    slotId: primarySpec.slotId,
    expected: primarySpec.acceptedKinds.join(" | "),
    actual: primaryBinding.payloadKind,
    message: `${descriptor.displayName} does not accept ${primaryBinding.payloadKind}`,
  };
}

/** Resolve all declared pane user slots, validate UD-02 clock rules, and reconcile subscriptions. */
export async function syncPaneBindings(a: SyncPaneBindingsArgs): Promise<void> {
  const { descriptor, pane, binder, instanceManager, isAlive } = a;
  if (!binder) return;
  const plan = evaluatePaneClockPlan(
    pane,
    descriptor.userInputSlots,
    a.inventory,
  );
  if (!plan.compatible && plan.error) {
    a.setIncompatibleError(plan.error);
    await releaseAllPaneReplays(a);
    await binder.reconcile([]);
    return;
  }
  a.setIncompatibleError(null);
  const captureBindings = await acquirePaneCaptureClocks(a, plan);
  if (!captureBindings || !isAlive()) return;

  const nodeMemo = new Map<string, string>();
  const retainedDerivedKeys = new Set<string>();
  const userBindings: Record<string, UserSlotBinding | null> = {};
  const slots = descriptor.userInputSlots;
  const primarySlotId = slots.at(0)?.slotId ?? "signal";

  for (let idx = 0; idx < slots.length; idx += 1) {
    const slotId = slots[idx].slotId;
    const binding = await resolveSlotBinding({
      a,
      slotId,
      isPrimary: idx === 0,
      plan,
      captureBindings,
      nodeMemo,
      retainedDerivedKeys,
    });
    if (!isAlive()) return;
    userBindings[slotId] = binding;
  }

  await releaseObsoleteDerivedLeases(
    a.api,
    a.derivedOwnedLeasesRef,
    retainedDerivedKeys,
  );
  if (!isAlive()) return;

  const primaryBinding = userBindings[primarySlotId] ?? null;
  const kindErr = checkPrimaryPayloadKind(descriptor, primaryBinding);
  if (kindErr) {
    a.setIncompatibleError(kindErr);
    await binder.reconcile([]);
    return;
  }
  const validatedCfg = descriptor.validateConfig({
    ...descriptor.defaultConfig(),
    ...pane.pluginConfig,
  });
  instanceManager.setConfig(pane.paneId, validatedCfg);
  const reqs = descriptor.resolveSubscriptions(userBindings, validatedCfg);
  const labelMap = buildDeliveryLabelMap(
    descriptor,
    userBindings,
    primaryBinding,
  );
  await binder.reconcile(reqs, labelMap);
  const inst = instanceManager.getInstance(pane.paneId);
  if (isAlive() && inst) a.setMappingEntries(inst.describeMapping());
}

/** True when a `derived:<outputKey>|...` source has an active output. */
export function isDerivedSourceActive(
  sourceValue: string,
  inventory: VisualizationSourcesInventory | null,
): boolean {
  if (!sourceValue.startsWith("derived:")) return false;
  const key = sourceValue.slice("derived:".length).split("|")[0];
  return Boolean(
    inventory?.active_outputs.some((o) => o.stream_output_key === key),
  );
}
