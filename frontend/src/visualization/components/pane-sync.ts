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
  VisualizationPluginDescriptor,
  VisualizationSourcesInventory,
} from "../contracts";
import type {
  PaneSlotSelection,
  WorkspacePaneModel,
} from "../experiment-serializer";
import type { PaneInstanceManager } from "../instance-manager";
import type { MarkerOverlayChannel } from "../marker-channel";
import type { PlaybackManager } from "../playback-manager";
import type { TransformBinder } from "../transform-binder";
import { releaseReplayRef, resolvePaneBinding } from "./pane-binding-helpers";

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
  readonly inventory: VisualizationSourcesInventory | null;
  readonly playbackManager: PlaybackManager;
  readonly markerChannel: MarkerOverlayChannel | null;
  readonly instanceManager: PaneInstanceManager;
  readonly replayIdRef: RefObject<string | null>;
  readonly secondaryReplayIdsRef?: RefObject<Record<string, string | null>>;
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

function sameSlotBounds(
  pane: WorkspacePaneModel,
  sel: PaneSlotSelection,
): boolean {
  return (
    (sel.startSeconds ?? null) === (pane.startSeconds ?? null) &&
    (sel.endSeconds ?? null) === (pane.endSeconds ?? null) &&
    (sel.memberOffsetSec ?? 0) === (pane.memberOffsetSec ?? 0)
  );
}

function sameSlotPlaybackPolicy(
  pane: WorkspacePaneModel,
  sel: PaneSlotSelection,
): boolean {
  return (
    sameSlotBounds(pane, sel) &&
    (sel.loop ?? pane.loop) === pane.loop &&
    (sel.speed ?? pane.speed) === pane.speed &&
    (sel.groupId ?? null) === (pane.groupId ?? null)
  );
}

function shouldSharePrimaryReader(
  pane: WorkspacePaneModel,
  sel: PaneSlotSelection,
  hasExplicitSecondary: boolean,
): boolean {
  if (
    !sel.sourceValue.startsWith("capture:") ||
    sel.sourceValue !== pane.sourceValue
  ) {
    return false;
  }
  if (!hasExplicitSecondary) return true;
  if (sel.logicalSourceId || pane.primaryLogicalSourceId) {
    return (
      sel.logicalSourceId === pane.primaryLogicalSourceId &&
      sameSlotPlaybackPolicy(pane, sel)
    );
  }
  return sameSlotPlaybackPolicy(pane, sel);
}

async function resolveSecondaryBinding(
  a: SyncPaneBindingsArgs,
  slotId: string,
  primaryBinding: UserSlotBinding | null,
): Promise<UserSlotBinding | null> {
  const hasExplicit = a.pane.secondarySlots?.[slotId] !== undefined;
  const sel = defaultSecondarySelection(a.pane, slotId);
  const slotReplayBox = {
    current: a.secondaryReplayIdsRef?.current[slotId] ?? null,
  };
  if (primaryBinding && shouldSharePrimaryReader(a.pane, sel, hasExplicit)) {
    await releaseReplayRef(slotReplayBox, a.playbackManager);
    if (a.secondaryReplayIdsRef) {
      a.secondaryReplayIdsRef.current[slotId] = null;
    }
    const projection =
      CHANNEL_MODE_PRESETS.find((m) => m.id === sel.channelModeId)
        ?.projection ?? CHANNEL_MODE_PRESETS[0].projection;
    return { ...primaryBinding, slotId, projection };
  }
  const binding = await resolvePaneBinding({
    pane: {
      ...a.pane,
      paneId: `${a.pane.paneId}:${slotId}`,
      sourceValue: sel.sourceValue,
      channelModeId: sel.channelModeId,
      primaryLogicalSourceId: sel.logicalSourceId ?? null,
      loop: sel.loop ?? a.pane.loop,
      speed: sel.speed ?? a.pane.speed,
      groupId: sel.groupId ?? null,
      startSeconds: sel.startSeconds,
      endSeconds: sel.endSeconds,
      memberOffsetSec: sel.memberOffsetSec,
      logicalTransformGraph: sel.logicalTransformGraph ?? null,
    },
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

/** Resolve all declared pane user slots, validate them, and reconcile subscriptions. */
export async function syncPaneBindings(a: SyncPaneBindingsArgs): Promise<void> {
  const { descriptor, pane, binder, instanceManager, isAlive } = a;
  if (!binder) return;
  const primarySpec = descriptor.userInputSlots.at(0);
  const primarySlotId = primarySpec?.slotId ?? "signal";
  const primaryBinding = await resolvePaneBinding({
    pane,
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
  const userBindings: Record<string, UserSlotBinding | null> = {
    [primarySlotId]: primaryBinding,
  };
  for (const extraSpec of descriptor.userInputSlots.slice(1)) {
    const extraBinding = await resolveSecondaryBinding(
      a,
      extraSpec.slotId,
      primaryBinding,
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
