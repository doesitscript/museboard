/**
 * Helpers extracted from useVisualizationPane to keep that hook within the
 * project's function-size limits: binding synchronisation and resize wiring.
 */

import type { RefObject } from "react";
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
import type { InputTraceDetail } from "../pane-traceability";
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
  commitProvisionalDerivedLeases,
  createProvisionalDerivedTracker,
  releaseOwnedDerivedLease,
  tryAcquirePaneOwnedDerived,
  unwindProvisionalDerivedLeases,
  type OwnedDerivedLease,
  type ProvisionalDerivedTracker,
} from "./pane-derived-sync";

export type { OwnedDerivedLease } from "./pane-derived-sync";
import {
  beginReplayPass,
  claimReplayForPass,
  clearReplayLedger,
  commitReplayPass,
  hasActiveReplayHolders,
  unwindReplayPass,
  type ReplayPassOwnership,
} from "./pane-replay-ownership";
import {
  buildDeliveryLabelMap,
  checkPrimaryPayloadKind,
} from "./pane-slot-patches";
export {
  buildSecondaryControls,
  buildSecondarySlotPatch,
  buildSwapSlotsPatch,
  isDerivedSourceActive,
  patchUniformPlayback,
  usePaneResize,
} from "./pane-slot-patches";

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
  readonly setInstanceTraceDetails?: (d: readonly InputTraceDetail[]) => void;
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
  clearReplayLedger(a.replayIdRef);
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
  readonly clockKey: string;
  readonly consumerSlotId: string;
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
  readonly isPrimaryCapture: boolean;
  readonly sel: PaneSlotSelection;
  readonly plan: PaneClockPlan;
}): WorkspacePaneModel {
  const { pane, captureId, isPrimaryCapture, sel, plan } = opts;
  const clk = plan.captureClocks[captureId] as
    PaneClockPlan["captureClocks"][string] | undefined;
  return {
    ...pane,
    paneId: isPrimaryCapture ? pane.paneId : `${pane.paneId}:cap:${captureId}`,
    sourceValue: `capture:${captureId}`,
    channelModeId: sel.channelModeId,
    primaryLogicalSourceId: sel.logicalSourceId ?? null,
    loop: clk?.loop ?? sel.loop ?? pane.loop,
    speed: clk?.speed ?? plan.uniformSpeed,
    groupId: clk?.groupId ?? null,
    startSeconds: clk?.startSeconds,
    endSeconds: clk?.endSeconds,
    memberOffsetSec: clk?.memberOffsetSec,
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
      capIds = collectReconstructibleCaptureIds(sel.sourceValue, a.inventory, {
        paneId: a.pane.paneId,
        derivedOwnedLeasesRef: a.derivedOwnedLeasesRef,
      });
    }
    for (const cid of capIds) {
      if (isPrimary && primaryCaptureId === null) primaryCaptureId = cid;
      if (!specs.has(cid)) {
        const isPrimaryCap = cid === primaryCaptureId;
        specs.set(cid, {
          captureId: cid,
          clockKey: `cap:${cid}`,
          consumerSlotId: slotId,
          isPrimaryCapture: isPrimaryCap,
          replayModel: buildCaptureReplayModel({
            pane: a.pane,
            captureId: cid,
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
  replayPass: ReplayPassOwnership,
): Promise<UserSlotBinding | null> {
  if (spec.isPrimaryCapture) {
    return resolvePaneBinding({
      pane: spec.replayModel,
      slotId: spec.consumerSlotId,
      inventory: a.inventory,
      playbackManager: a.playbackManager,
      markerChannel: a.markerChannel,
      instanceManager: a.instanceManager,
      replayIdRef: a.replayIdRef,
      isAlive: a.isAlive,
      onReplaySelected: (playbackId) => {
        claimReplayForPass(a.replayIdRef, replayPass, {
          key: "__primary__",
          isPrimary: true,
          playbackId,
        });
      },
    });
  }
  const secondaryRef = {
    get current(): string | null {
      return a.secondaryReplayIdsRef?.current[spec.clockKey] ?? null;
    },
    set current(val: string | null) {
      if (a.secondaryReplayIdsRef) {
        a.secondaryReplayIdsRef.current[spec.clockKey] = val;
      }
    },
  };
  return resolvePaneBinding({
    pane: spec.replayModel,
    slotId: spec.consumerSlotId,
    inventory: a.inventory,
    playbackManager: a.playbackManager,
    markerChannel: null,
    instanceManager: a.instanceManager,
    replayIdRef: secondaryRef,
    isAlive: a.isAlive,
    onReplaySelected: (playbackId) => {
      claimReplayForPass(a.replayIdRef, replayPass, {
        key: spec.clockKey,
        isPrimary: false,
        playbackId,
      });
    },
  });
}

async function releaseUnusedReplaysOnCommit(
  a: SyncPaneBindingsArgs,
  hasPrimaryCapture: boolean,
  retainedSecondaryKeys: ReadonlySet<string>,
): Promise<void> {
  if (
    !hasPrimaryCapture &&
    a.replayIdRef.current &&
    !hasActiveReplayHolders(a.replayIdRef, a.replayIdRef.current)
  ) {
    await releaseReplayRef(a.replayIdRef, a.playbackManager);
  }
  if (!a.secondaryReplayIdsRef) return;
  for (const [key, pbId] of Object.entries(a.secondaryReplayIdsRef.current)) {
    if (
      pbId &&
      !retainedSecondaryKeys.has(key) &&
      !hasActiveReplayHolders(a.replayIdRef, pbId)
    ) {
      a.secondaryReplayIdsRef.current[key] = null;
      await a.playbackManager.releaseReplay(pbId);
    }
  }
}

async function acquirePaneCaptureClocks(
  a: SyncPaneBindingsArgs,
  plan: PaneClockPlan,
  replayPass: ReplayPassOwnership,
): Promise<{
  readonly bindings: Map<string, UserSlotBinding>;
  readonly hasPrimaryCapture: boolean;
  readonly retainedSecondaryKeys: Set<string>;
} | null> {
  const specs = collectCaptureClockSpecs(a, plan);
  const bindings = new Map<string, UserSlotBinding>();
  const retainedSecondaryKeys = new Set<string>();
  let hasPrimaryCapture = false;

  for (const [cid, spec] of specs.entries()) {
    if (spec.isPrimaryCapture) hasPrimaryCapture = true;
    else retainedSecondaryKeys.add(spec.clockKey);
    const binding = await acquireOneCaptureClock(a, spec, replayPass);
    if (!a.isAlive()) return null;
    if (binding) bindings.set(cid, binding);
  }
  return { bindings, hasPrimaryCapture, retainedSecondaryKeys };
}

async function resolveSlotBinding(opts: {
  readonly a: SyncPaneBindingsArgs;
  readonly slotId: string;
  readonly isPrimary: boolean;
  readonly plan: PaneClockPlan;
  readonly captureBindings: ReadonlyMap<string, UserSlotBinding>;
  readonly nodeMemo: Map<string, string>;
  readonly provisional: ProvisionalDerivedTracker;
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
      provisional: opts.provisional,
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

async function finalizePaneReconcile(
  a: SyncPaneBindingsArgs,
  userBindings: Readonly<Record<string, UserSlotBinding | null>>,
  primarySlotId: string,
): Promise<void> {
  const { descriptor, pane, binder, instanceManager, isAlive } = a;
  if (!binder) return;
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
  if (isAlive() && inst) {
    a.setMappingEntries(inst.describeMapping());
    a.setInstanceTraceDetails?.(inst.describeTraceDetails?.() ?? []);
  }
}

/** Resolve all declared pane user slots, validate UD-02 clock rules, and reconcile subscriptions. */
export async function syncPaneBindings(a: SyncPaneBindingsArgs): Promise<void> {
  const { descriptor, pane, binder, isAlive } = a;
  if (!binder) return;
  const plan = evaluatePaneClockPlan(
    pane,
    descriptor.userInputSlots,
    a.inventory,
    a.derivedOwnedLeasesRef?.current,
  );
  if (!plan.compatible && plan.error) {
    a.setIncompatibleError(plan.error);
    await releaseAllPaneReplays(a);
    await binder.reconcile([]);
    return;
  }
  a.setIncompatibleError(null);
  const replayPass = beginReplayPass(a.replayIdRef);
  const provisional = createProvisionalDerivedTracker();
  const unwindAll = async () => {
    await unwindProvisionalDerivedLeases(a.api, provisional);
    await unwindReplayPass({
      replayIdRef: a.replayIdRef,
      secondaryReplayIdsRef: a.secondaryReplayIdsRef,
      playbackManager: a.playbackManager,
      pass: replayPass,
    });
  };

  try {
    const acquired = await acquirePaneCaptureClocks(a, plan, replayPass);
    if (!acquired || !isAlive()) {
      await unwindAll();
      return;
    }

    const nodeMemo = new Map<string, string>();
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
        captureBindings: acquired.bindings,
        nodeMemo,
        provisional,
      });
      if (!isAlive()) {
        await unwindAll();
        return;
      }
      userBindings[slotId] = binding;
    }

    await commitProvisionalDerivedLeases(
      a.api,
      a.derivedOwnedLeasesRef,
      provisional,
    );
    const retainedIds = new Set(replayPass.claims.map((c) => c.playbackId));
    commitReplayPass(a.replayIdRef, replayPass, retainedIds);
    await releaseUnusedReplaysOnCommit(
      a,
      acquired.hasPrimaryCapture,
      acquired.retainedSecondaryKeys,
    );
    if (!isAlive()) return;
    await finalizePaneReconcile(a, userBindings, primarySlotId);
  } catch (err: unknown) {
    await unwindAll();
    throw err;
  }
}
