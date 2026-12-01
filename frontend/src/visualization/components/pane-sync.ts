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
import type { SecondarySlotControl } from "./InputControls";
import { releaseReplayRef, resolvePaneBinding } from "./pane-binding-helpers";
import {
  releaseOwnedDerivedLease,
  tryAcquirePaneOwnedDerived,
  type OwnedDerivedLease,
} from "./pane-derived-sync";

export type { OwnedDerivedLease } from "./pane-derived-sync";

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

async function resolveSecondaryBinding(
  a: SyncPaneBindingsArgs,
  slotId: string,
  captureBindings: Map<string, UserSlotBinding>,
  eff: EffectiveSlotWindow | undefined,
): Promise<UserSlotBinding | null> {
  const sel = defaultSecondarySelection(a.pane, slotId);
  const slotReplayBox = {
    current: a.secondaryReplayIdsRef?.current[slotId] ?? null,
  };
  if (sel.sourceValue.startsWith("capture:")) {
    await releaseOwnedDerivedLease(a.api, a.derivedOwnedLeasesRef, slotId);
    const existingCap = captureBindings.get(
      sel.sourceValue.slice("capture:".length),
    );
    if (existingCap) {
      await releaseReplayRef(slotReplayBox, a.playbackManager);
      if (a.secondaryReplayIdsRef)
        a.secondaryReplayIdsRef.current[slotId] = null;
      const projection =
        CHANNEL_MODE_PRESETS.find((m) => m.id === sel.channelModeId)
          ?.projection ?? CHANNEL_MODE_PRESETS[0].projection;
      return { ...existingCap, slotId, projection };
    }
  } else if (sel.sourceValue.startsWith("derived:")) {
    await releaseReplayRef(slotReplayBox, a.playbackManager);
    if (a.secondaryReplayIdsRef) a.secondaryReplayIdsRef.current[slotId] = null;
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
      isAlive: a.isAlive,
    });
    if (owned) return owned;
  } else {
    await releaseOwnedDerivedLease(a.api, a.derivedOwnedLeasesRef, slotId);
  }
  const binding = await resolvePaneBinding({
    pane: buildSecondaryPaneModel(a.pane, slotId, sel, eff),
    slotId,
    inventory: a.inventory,
    playbackManager: a.playbackManager,
    markerChannel: null,
    instanceManager: a.instanceManager,
    replayIdRef: slotReplayBox,
    isAlive: a.isAlive,
  });
  if (a.secondaryReplayIdsRef) {
    a.secondaryReplayIdsRef.current[slotId] = slotReplayBox.current;
  }
  if (binding && sel.sourceValue.startsWith("capture:")) {
    captureBindings.set(sel.sourceValue.slice("capture:".length), binding);
  }
  return binding;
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

function applyEffectivePrimary(
  pane: WorkspacePaneModel,
  plan: PaneClockPlan,
  primarySlotId: string,
): WorkspacePaneModel {
  const eff = plan.effectiveBySlot[primarySlotId] as
    EffectiveSlotWindow | undefined;
  if (!eff) return pane;
  return {
    ...pane,
    startSeconds: eff.startSeconds,
    endSeconds: eff.endSeconds,
    speed: eff.speed,
    loop: eff.loop,
  };
}

function seedCaptureBindings(
  sourceValue: string,
  binding: UserSlotBinding | null,
): Map<string, UserSlotBinding> {
  const map = new Map<string, UserSlotBinding>();
  if (binding && sourceValue.startsWith("capture:")) {
    map.set(sourceValue.slice("capture:".length), binding);
  }
  return map;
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
  const primarySpec = descriptor.userInputSlots.at(0);
  const primarySlotId = primarySpec?.slotId ?? "signal";
  const primaryBinding = await resolvePaneBinding({
    pane: applyEffectivePrimary(pane, plan, primarySlotId),
    slotId: primarySlotId,
    inventory: a.inventory,
    playbackManager: a.playbackManager,
    markerChannel: a.markerChannel,
    instanceManager,
    replayIdRef: a.replayIdRef,
    isAlive,
  });
  if (!isAlive()) return;
  if (
    primaryBinding &&
    primarySpec &&
    !primarySpec.acceptedKinds.includes(primaryBinding.payloadKind)
  ) {
    a.setIncompatibleError({
      code: "incompatible_payload_kind",
      slotId: primarySpec.slotId,
      expected: primarySpec.acceptedKinds.join(" | "),
      actual: primaryBinding.payloadKind,
      message: `${descriptor.displayName} does not accept ${primaryBinding.payloadKind}`,
    });
    await binder.reconcile([]);
    return;
  }
  const captureBindings = seedCaptureBindings(pane.sourceValue, primaryBinding);
  const userBindings: Record<string, UserSlotBinding | null> = {
    [primarySlotId]: primaryBinding,
  };
  for (const extraSpec of descriptor.userInputSlots.slice(1)) {
    const extraBinding = await resolveSecondaryBinding(
      a,
      extraSpec.slotId,
      captureBindings,
      plan.effectiveBySlot[extraSpec.slotId],
    );
    if (!isAlive()) return;
    userBindings[extraSpec.slotId] = extraBinding;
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

export function buildSecondaryControls(
  descriptor: VisualizationPluginDescriptor | null,
  pane: WorkspacePaneModel,
  effectiveChannelMode: string,
): readonly SecondarySlotControl[] {
  return (descriptor?.userInputSlots.slice(1) ?? []).map((spec) => {
    const existing = pane.secondarySlots?.[spec.slotId];
    return {
      slotId: spec.slotId,
      label: spec.label,
      sourceValue: existing?.sourceValue ?? pane.sourceValue,
      channelModeId:
        existing?.channelModeId ??
        (spec.slotId === "right" && effectiveChannelMode === "ALL"
          ? "AF8"
          : effectiveChannelMode),
      startSeconds: existing?.startSeconds,
      endSeconds: existing?.endSeconds,
    };
  });
}

function primaryToSlotSelection(
  pane: WorkspacePaneModel,
  primaryCh: string,
): PaneSlotSelection {
  return {
    sourceValue: pane.sourceValue,
    channelModeId: primaryCh,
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

function promotedPrimaryPatch(
  pane: WorkspacePaneModel,
  second: SecondarySlotControl,
  sec: PaneSlotSelection | undefined,
): Partial<WorkspacePaneModel> {
  return {
    sourceValue: second.sourceValue,
    channelModeId: second.channelModeId,
    primaryLogicalSourceId: sec?.logicalSourceId ?? null,
    loop: sec?.loop ?? pane.loop,
    speed: sec?.speed ?? pane.speed,
    startSeconds: sec?.startSeconds,
    endSeconds: sec?.endSeconds,
    groupId: sec?.groupId ?? null,
    memberOffsetSec: sec?.memberOffsetSec,
    logicalTransformGraph: sec?.logicalTransformGraph ?? null,
  };
}

export function buildSwapSlotsPatch(
  pane: WorkspacePaneModel,
  second: SecondarySlotControl,
  effectiveChannelMode: string,
): Partial<WorkspacePaneModel> {
  const primaryCh =
    effectiveChannelMode === "ALL" ? "AF7" : effectiveChannelMode;
  const sec = pane.secondarySlots?.[second.slotId];
  return {
    ...promotedPrimaryPatch(pane, second, sec),
    secondarySlots: {
      ...pane.secondarySlots,
      [second.slotId]: primaryToSlotSelection(pane, primaryCh),
    },
  };
}

export function buildSecondarySlotPatch(
  pane: WorkspacePaneModel,
  secondaryControls: readonly SecondarySlotControl[],
  slotId: string,
  patch: Partial<PaneSlotSelection>,
  effectiveChannelMode: string,
): Partial<WorkspacePaneModel> {
  const current = secondaryControls.find((s) => s.slotId === slotId);
  const existing = pane.secondarySlots?.[slotId];
  const nextSource =
    patch.sourceValue ?? current?.sourceValue ?? pane.sourceValue;
  const sourceChanged =
    patch.sourceValue !== undefined &&
    patch.sourceValue !== (existing?.sourceValue ?? current?.sourceValue);
  return {
    secondarySlots: {
      ...pane.secondarySlots,
      [slotId]: {
        ...(sourceChanged ? {} : existing),
        ...patch,
        sourceValue: nextSource,
        channelModeId:
          patch.channelModeId ?? current?.channelModeId ?? effectiveChannelMode,
      },
    },
  };
}

export function patchUniformPlayback(
  pane: WorkspacePaneModel,
  patch: Partial<{ readonly loop: boolean; readonly speed: number }>,
): Partial<WorkspacePaneModel> {
  if (!pane.secondarySlots) return patch;
  const secondarySlots = Object.fromEntries(
    Object.entries(pane.secondarySlots).map(([k, v]) => [
      k,
      { ...v, ...patch },
    ]),
  );
  return { ...patch, secondarySlots };
}
