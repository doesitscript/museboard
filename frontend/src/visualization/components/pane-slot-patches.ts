/**
 * Pure UI slot-patch and secondary-control helpers extracted from pane-sync.ts
 * to keep module size within lint limits.
 */

import { useEffect, type RefObject } from "react";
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
import { snapshotLogicalTransformGraph } from "../experiment-serializer-helpers";
import type {
  PaneInstanceManager,
  PaneStateSnapshot,
} from "../instance-manager";
import type { InputTraceDetail } from "../pane-traceability";
import { getPlugin } from "../registry";
import type { TransformBinder } from "../transform-binder";
import type { SecondarySlotControl } from "./InputControls";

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

export function buildDeliveryLabelMap(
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

export function checkPrimaryPayloadKind(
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

function resolveSecondaryGraph(
  patch: Partial<PaneSlotSelection>,
  existing: PaneSlotSelection | undefined,
  nextSource: string,
  sourceChanged: boolean,
  inventory: VisualizationSourcesInventory | null,
): PaneSlotSelection["logicalTransformGraph"] {
  if (patch.logicalTransformGraph !== undefined) {
    return patch.logicalTransformGraph;
  }
  if (sourceChanged) {
    return snapshotLogicalTransformGraph(nextSource, inventory);
  }
  return existing?.logicalTransformGraph;
}

export function buildSecondarySlotPatch(
  pane: WorkspacePaneModel,
  secondaryControls: readonly SecondarySlotControl[],
  slotId: string,
  patch: Partial<PaneSlotSelection>,
  opts: {
    readonly effectiveChannelMode: string;
    readonly inventory?: VisualizationSourcesInventory | null;
  },
): Partial<WorkspacePaneModel> {
  const current = secondaryControls.find((s) => s.slotId === slotId);
  const existing = pane.secondarySlots?.[slotId];
  const nextSource =
    patch.sourceValue ?? current?.sourceValue ?? pane.sourceValue;
  const sourceChanged =
    patch.sourceValue !== undefined &&
    patch.sourceValue !== (existing?.sourceValue ?? current?.sourceValue);
  const nextGraph = resolveSecondaryGraph(
    patch,
    existing,
    nextSource,
    sourceChanged,
    opts.inventory ?? null,
  );
  const channelModeId =
    patch.channelModeId ?? current?.channelModeId ?? opts.effectiveChannelMode;
  return {
    secondarySlots: {
      ...pane.secondarySlots,
      [slotId]: {
        ...(sourceChanged ? {} : existing),
        ...patch,
        sourceValue: nextSource,
        channelModeId,
        ...(nextGraph !== undefined
          ? { logicalTransformGraph: nextGraph }
          : {}),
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

function syncMountedPaneBindings(
  paneId: string,
  binder: TransformBinder | null,
  instanceManager: PaneInstanceManager,
  setMappingEntries: (entries: readonly DriverMappingEntry[]) => void,
  setInstanceTraceDetails: (details: readonly InputTraceDetail[]) => void,
): void {
  if (binder) {
    instanceManager.setBindings(
      paneId,
      binder.getResolvedMeta(),
      binder.getRevision(),
    );
  }
  const inst = instanceManager.getInstance(paneId);
  if (inst) {
    setMappingEntries(inst.describeMapping());
    setInstanceTraceDetails(inst.describeTraceDetails?.() ?? []);
  }
}

export async function mountLoadedDescriptor(opts: {
  readonly pane: WorkspacePaneModel;
  readonly paneRef: { current: WorkspacePaneModel };
  readonly visibleRef: { current: boolean };
  readonly hostRef: { current: HTMLDivElement | null };
  readonly binderRef: { current: TransformBinder | null };
  readonly instanceManager: PaneInstanceManager;
  readonly onUpdatePane: (
    paneId: string,
    patch: Partial<WorkspacePaneModel>,
  ) => void;
  readonly setLoadedDesc: (d: VisualizationPluginDescriptor | null) => void;
  readonly setSnapshot: (s: PaneStateSnapshot | null) => void;
  readonly setMappingEntries: (entries: readonly DriverMappingEntry[]) => void;
  readonly setInstanceTraceDetails: (
    details: readonly InputTraceDetail[],
  ) => void;
  readonly isAlive: () => boolean;
}): Promise<void> {
  const loaded = await getPlugin(opts.pane.pluginId);
  if (!opts.isAlive()) return;
  if (!loaded) {
    opts.onUpdatePane(opts.pane.paneId, {
      missingPluginId: opts.pane.pluginId,
    });
    return;
  }
  opts.setLoadedDesc(loaded);
  const container = opts.hostRef.current;
  if (!container) return;
  const loadedSchemaVer = opts.paneRef.current.loadedConfigSchemaVersion;
  const rawConfig =
    loadedSchemaVer !== undefined &&
    loadedSchemaVer < loaded.configSchemaVersion &&
    loaded.migrateConfig
      ? loaded.migrateConfig(loadedSchemaVer, opts.paneRef.current.pluginConfig)
      : opts.paneRef.current.pluginConfig;
  const initialCfg = loaded.validateConfig({
    ...loaded.defaultConfig(),
    ...rawConfig,
  });
  if (
    loadedSchemaVer !== undefined &&
    loadedSchemaVer < loaded.configSchemaVersion
  ) {
    opts.onUpdatePane(opts.pane.paneId, {
      pluginConfig: initialCfg,
      loadedConfigSchemaVersion: loaded.configSchemaVersion,
    });
  }
  const snap = await opts.instanceManager.mountPane({
    paneId: opts.pane.paneId,
    descriptor: loaded,
    container,
    initialConfig: initialCfg,
    initialVisible: opts.visibleRef.current,
    onStateChange: (next) => {
      if (opts.isAlive()) opts.setSnapshot(next);
    },
    onConfigUpdate: (patch) => {
      if (opts.isAlive()) {
        opts.onUpdatePane(opts.pane.paneId, {
          pluginConfig: { ...opts.paneRef.current.pluginConfig, ...patch },
          loadedConfigSchemaVersion: loaded.configSchemaVersion,
        });
      }
    },
  });
  if (!opts.isAlive()) return;
  opts.setSnapshot(snap);
  syncMountedPaneBindings(
    opts.pane.paneId,
    opts.binderRef.current,
    opts.instanceManager,
    opts.setMappingEntries,
    opts.setInstanceTraceDetails,
  );
}
