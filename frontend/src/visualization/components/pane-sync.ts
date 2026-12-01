/**
 * Helpers extracted from useVisualizationPane to keep that hook within the
 * project's function-size limits: binding synchronisation and resize wiring.
 */

import { useEffect, type RefObject } from "react";
import type {
  DriverMappingEntry,
  IncompatibleInputError,
  VisualizationPluginDescriptor,
} from "../contracts";
import type { WorkspacePaneModel } from "../experiment-serializer";
import type { PaneInstanceManager } from "../instance-manager";
import type { MarkerOverlayChannel } from "../marker-channel";
import type { PlaybackManager } from "../playback-manager";
import type { TransformBinder } from "../transform-binder";
import type { VisualizationSourcesInventory } from "../contracts";
import { resolvePaneBinding } from "./pane-binding-helpers";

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
  readonly isAlive: () => boolean;
  readonly setIncompatibleError: (
    e: IncompatibleInputError | string | null,
  ) => void;
  readonly setMappingEntries: (m: readonly DriverMappingEntry[]) => void;
}

/** Resolve the pane's source, validate it, and reconcile subscriptions. */
export async function syncPaneBindings(a: SyncPaneBindingsArgs): Promise<void> {
  const { descriptor, pane, binder, instanceManager, isAlive } = a;
  if (!binder) return;
  const slotSpec = descriptor.userInputSlots.at(0);
  const slotId = slotSpec?.slotId ?? "signal";
  const binding = await resolvePaneBinding({
    pane,
    slotId,
    inventory: a.inventory,
    playbackManager: a.playbackManager,
    markerChannel: a.markerChannel,
    instanceManager,
    replayIdRef: a.replayIdRef,
    isAlive,
  });
  if (!isAlive()) return;
  if (
    binding &&
    slotSpec &&
    !slotSpec.acceptedKinds.includes(binding.payloadKind)
  ) {
    a.setIncompatibleError({
      code: "incompatible_payload_kind",
      slotId: slotSpec.slotId,
      expected: slotSpec.acceptedKinds.join(" | "),
      actual: binding.payloadKind,
      message: `${descriptor.displayName} does not accept ${binding.payloadKind}`,
    });
    await binder.reconcile([]);
    return;
  }
  const validatedCfg = descriptor.validateConfig({
    ...descriptor.defaultConfig(),
    ...pane.pluginConfig,
  });
  instanceManager.setConfig(pane.paneId, validatedCfg);
  const reqs = descriptor.resolveSubscriptions(
    { [slotId]: binding },
    validatedCfg,
  );
  const labelMap: Record<string, string> = {};
  if (binding) {
    for (const ds of descriptor.deliverySlots) {
      labelMap[ds.deliverySlotId] = binding.sourceLabel ?? "";
    }
  }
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
