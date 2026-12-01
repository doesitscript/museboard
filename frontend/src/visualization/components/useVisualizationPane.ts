/**
 * Custom React hook coordinating a single visualization pane's plugin lifecycle,
 * TransformBinder, StreamManager, PlaybackManager, MarkerOverlayChannel, and resize.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import type {
  DriverMappingEntry,
  IncompatibleInputError,
  MarkerOverlayItem,
  VisualizationApi,
  VisualizationPluginDescriptor,
  VisualizationSourcesInventory,
} from "../contracts";
import type { WorkspacePaneModel } from "../experiment-serializer";
import type {
  PaneInstanceManager,
  PaneStateSnapshot,
} from "../instance-manager";
import type { MarkerOverlayChannel } from "../marker-channel";
import { evaluatePaneClockPlan } from "../pane-clock-policy";
import { buildPaneTraceabilityEntries } from "../pane-traceability";
import type { PlaybackManager } from "../playback-manager";
import { getPlugin } from "../registry";
import type { TransformBinder } from "../transform-binder";
import {
  createPaneStreamBridge,
  releaseReplayRef,
} from "./pane-binding-helpers";
import {
  isDerivedSourceActive,
  syncPaneBindings,
  usePaneResize,
} from "./pane-sync";

export interface UseVisualizationPaneArgs {
  readonly pane: WorkspacePaneModel;
  readonly clientId: string;
  readonly api: VisualizationApi;
  readonly instanceManager: PaneInstanceManager;
  readonly playbackManager: PlaybackManager;
  readonly markerChannel: MarkerOverlayChannel | null;
  readonly inventory: VisualizationSourcesInventory | null;
  readonly visible: boolean;
  readonly onUpdatePane: (
    paneId: string,
    patch: Partial<WorkspacePaneModel>,
  ) => void;
  readonly onInventoryDirty: () => void;
}

function releaseSecondaryReplays(
  ref: { current: Record<string, string | null> },
  playbackManager: PlaybackManager,
): void {
  for (const id of Object.values(ref.current)) {
    if (id) void playbackManager.releaseReplay(id);
  }
  ref.current = {};
}

function syncMountedPaneBindings(
  paneId: string,
  binder: TransformBinder | null,
  instanceManager: PaneInstanceManager,
  setMappingEntries: (entries: readonly DriverMappingEntry[]) => void,
): void {
  if (binder) {
    instanceManager.setBindings(
      paneId,
      binder.getResolvedMeta(),
      binder.getRevision(),
    );
  }
  const inst = instanceManager.getInstance(paneId);
  if (inst) setMappingEntries(inst.describeMapping());
}

function computeSecondarySeekAt(
  secOrigin: number,
  secEnd: number | null | undefined,
  seekDelta: number,
): number {
  const rawAt = Math.max(secOrigin, secOrigin + seekDelta);
  if (secEnd !== undefined && secEnd !== null) return Math.min(secEnd, rawAt);
  return rawAt;
}

function dispatchSecondaryReplays(opts: {
  readonly secondaryReplayIds: Readonly<Record<string, string | null>>;
  readonly pane: WorkspacePaneModel;
  readonly seekDelta: number | null;
  readonly extras: { at_seconds?: number; speed?: number; loop?: boolean };
  readonly sentTargets: Set<string>;
  readonly send: (
    target: string,
    extras: { at_seconds?: number; speed?: number; loop?: boolean },
  ) => void;
}): void {
  for (const [slotId, pbId] of Object.entries(opts.secondaryReplayIds)) {
    if (!pbId) continue;
    const secSel = opts.pane.secondarySlots?.[slotId];
    const target = secSel?.groupId ?? pbId;
    if (opts.sentTargets.has(target)) continue;
    opts.sentTargets.add(target);
    const nextExtras =
      opts.seekDelta === null
        ? opts.extras
        : {
            ...opts.extras,
            at_seconds: computeSecondarySeekAt(
              secSel?.startSeconds ?? 0,
              secSel?.endSeconds,
              opts.seekDelta,
            ),
          };
    opts.send(target, nextExtras);
  }
}

function dispatchReplayControl(opts: {
  readonly replayId: string | null;
  readonly secondaryReplayIds: Readonly<Record<string, string | null>>;
  readonly pane: WorkspacePaneModel;
  readonly playbackManager: PlaybackManager;
  readonly action: "play" | "pause" | "restart" | "seek";
  readonly extras: { at_seconds?: number; speed?: number; loop?: boolean };
  readonly setIncompatibleError: (
    err: IncompatibleInputError | string | null,
  ) => void;
}): void {
  const send = (
    target: string,
    extras: { at_seconds?: number; speed?: number; loop?: boolean },
  ) => {
    void opts.playbackManager
      .control(target, { action: opts.action, ...extras })
      .catch((err: unknown) => {
        opts.setIncompatibleError(
          err instanceof Error ? err.message : "Replay control failed",
        );
      });
  };
  const sentTargets = new Set<string>();
  if (opts.replayId) {
    const primaryTarget = opts.pane.groupId ?? opts.replayId;
    sentTargets.add(primaryTarget);
    send(primaryTarget, opts.extras);
  }
  const seekDelta =
    opts.action === "seek" && opts.extras.at_seconds !== undefined
      ? opts.extras.at_seconds - (opts.pane.startSeconds ?? 0)
      : null;
  dispatchSecondaryReplays({
    secondaryReplayIds: opts.secondaryReplayIds,
    pane: opts.pane,
    seekDelta,
    extras: opts.extras,
    sentTargets,
    send,
  });
}

function usePaneTraceabilityEntries(opts: {
  readonly pane: WorkspacePaneModel;
  readonly descriptor: VisualizationPluginDescriptor | null;
  readonly inventory: VisualizationSourcesInventory | null;
  readonly markerChannel: MarkerOverlayChannel | null;
  readonly mappingEntries: readonly DriverMappingEntry[];
  readonly slotTimestampsSec: Readonly<Record<string, number | undefined>>;
}): readonly DriverMappingEntry[] {
  const {
    pane,
    descriptor,
    inventory,
    markerChannel,
    mappingEntries,
    slotTimestampsSec,
  } = opts;
  const [markersByCapture, setMarkersByCapture] = useState<
    Readonly<Record<string, readonly MarkerOverlayItem[]>>
  >({});
  const slots = useMemo(
    () => descriptor?.userInputSlots ?? [{ slotId: "signal", label: "Signal" }],
    [descriptor],
  );
  const clockPlan = useMemo(
    () => evaluatePaneClockPlan(pane, slots, inventory),
    [inventory, pane, slots],
  );
  const captureIdsKey = clockPlan.uniqueCaptureIds.join(",");

  useEffect(() => {
    if (!markerChannel || clockPlan.uniqueCaptureIds.length === 0) return;
    let alive = true;
    void Promise.all(
      clockPlan.uniqueCaptureIds.map(async (cid) => {
        const items = await markerChannel
          .loadOverlays({ captureId: cid })
          .catch(() => [] as readonly MarkerOverlayItem[]);
        return [cid, items] as const;
      }),
    ).then((pairs) => {
      if (alive) setMarkersByCapture(Object.fromEntries(pairs));
    });
    return () => {
      alive = false;
    };
  }, [captureIdsKey, clockPlan.uniqueCaptureIds, markerChannel]);

  return useMemo(() => {
    const trace = buildPaneTraceabilityEntries({
      pane,
      slots,
      plan: clockPlan,
      inventory,
      markersByCapture,
      slotTimestampsSec,
    });
    return [...mappingEntries, ...trace];
  }, [
    clockPlan,
    inventory,
    mappingEntries,
    markersByCapture,
    pane,
    slotTimestampsSec,
    slots,
  ]);
}

async function mountLoadedDescriptor(opts: {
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
  const initialCfg = loaded.validateConfig({
    ...loaded.defaultConfig(),
    ...opts.paneRef.current.pluginConfig,
  });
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
  );
}

export function useVisualizationPane(args: UseVisualizationPaneArgs) {
  const {
    pane,
    clientId,
    api,
    instanceManager,
    playbackManager,
    markerChannel,
    inventory,
    visible,
    onUpdatePane,
    onInventoryDirty,
  } = args;

  const hostRef = useRef<HTMLDivElement | null>(null);
  const binderRef = useRef<TransformBinder | null>(null);
  const replayIdRef = useRef<string | null>(null);
  const secondaryReplayIdsRef = useRef<Record<string, string | null>>({});
  const paneRef = useRef(pane);
  const visibleRef = useRef(visible);
  const inventoryRef = useRef(inventory);

  const [loadedDesc, setLoadedDesc] =
    useState<VisualizationPluginDescriptor | null>(null);
  const [snapshot, setSnapshot] = useState<PaneStateSnapshot | null>(null);
  const [incompatibleError, setIncompatibleError] = useState<
    IncompatibleInputError | string | null
  >(null);
  const [mappingEntries, setMappingEntries] = useState<
    readonly DriverMappingEntry[]
  >([]);
  const [slotTimestampsSec, setSlotTimestampsSec] = useState<
    Readonly<Record<string, number | undefined>>
  >({});
  const [positionSec, setPositionSec] = useState(0);
  const [mountNonce, setMountNonce] = useState(0);

  useEffect(() => {
    paneRef.current = pane;
    inventoryRef.current = inventory;
  }, [pane, inventory]);

  useEffect(() => {
    visibleRef.current = visible;
    instanceManager.setVisibility(pane.paneId, visible);
  }, [instanceManager, pane.paneId, visible]);

  const descriptor =
    loadedDesc?.pluginId === pane.pluginId &&
    !pane.missingCaptureId &&
    !pane.missingPluginId
      ? loadedDesc
      : null;

  useEffect(() => {
    if (pane.missingPluginId || pane.missingCaptureId) return undefined;
    const guard = { alive: true };
    void mountLoadedDescriptor({
      pane: paneRef.current,
      paneRef,
      visibleRef,
      hostRef,
      binderRef,
      instanceManager,
      onUpdatePane,
      setLoadedDesc,
      setSnapshot,
      setMappingEntries,
      isAlive: () => guard.alive,
    });
    return () => {
      guard.alive = false;
      instanceManager.disposePane(pane.paneId);
    };
  }, [
    instanceManager,
    mountNonce,
    onUpdatePane,
    pane.missingCaptureId,
    pane.missingPluginId,
    pane.paneId,
    pane.pluginId,
  ]);

  usePaneResize(hostRef, instanceManager, pane.paneId);

  useEffect(() => {
    const { streams, binder } = createPaneStreamBridge({
      paneId: pane.paneId,
      clientId,
      api,
      instanceManager,
      onInventoryDirty,
      setIncompatibleError,
      setPositionSec,
      onSlotTimestamp: (slotId, sec) => {
        setSlotTimestampsSec((prev) =>
          prev[slotId] === sec ? prev : { ...prev, [slotId]: sec },
        );
      },
      setMappingEntries,
    });
    binderRef.current = binder;
    return () => {
      binderRef.current = null;
      streams.dispose();
      void binder.dispose();
      void releaseReplayRef(replayIdRef, playbackManager);
      releaseSecondaryReplays(secondaryReplayIdsRef, playbackManager);
    };
  }, [
    api,
    clientId,
    instanceManager,
    onInventoryDirty,
    pane.paneId,
    playbackManager,
  ]);

  const liveRunId = inventory?.live?.run_id ?? null;
  const derivedReady = isDerivedSourceActive(pane.sourceValue, inventory);
  const configSig = JSON.stringify(pane.pluginConfig);
  const secondarySlotsSig = JSON.stringify(pane.secondarySlots ?? null);

  useEffect(() => {
    if (!descriptor) return undefined;
    const guard = { alive: true };
    const isAlive = () => guard.alive;
    void syncPaneBindings({
      descriptor,
      pane: paneRef.current,
      binder: binderRef.current,
      inventory: inventoryRef.current,
      playbackManager,
      markerChannel,
      instanceManager,
      replayIdRef,
      secondaryReplayIdsRef,
      isAlive,
      setIncompatibleError,
      setMappingEntries,
    }).catch((reason: unknown) => {
      if (isAlive()) {
        setIncompatibleError(
          reason instanceof Error ? reason.message : "Failed to bind source",
        );
      }
    });
    return () => {
      guard.alive = false;
    };
  }, [
    descriptor,
    instanceManager,
    markerChannel,
    playbackManager,
    pane.paneId,
    pane.sourceValue,
    pane.channelModeId,
    pane.primaryLogicalSourceId,
    pane.groupId,
    pane.startSeconds,
    pane.endSeconds,
    pane.memberOffsetSec,
    configSig,
    secondarySlotsSig,
    liveRunId,
    derivedReady,
  ]);

  const combinedMappingEntries = usePaneTraceabilityEntries({
    pane,
    descriptor,
    inventory,
    markerChannel,
    mappingEntries,
    slotTimestampsSec,
  });

  const controlReplay = (
    action: "play" | "pause" | "restart" | "seek",
    extras: { at_seconds?: number; speed?: number; loop?: boolean } = {},
  ) => {
    dispatchReplayControl({
      replayId: replayIdRef.current,
      secondaryReplayIds: secondaryReplayIdsRef.current,
      pane,
      playbackManager,
      action,
      extras,
      setIncompatibleError,
    });
  };

  return {
    hostRef,
    descriptor,
    snapshot,
    incompatibleError,
    setIncompatibleError,
    mappingEntries: combinedMappingEntries,
    positionSec,
    setPositionSec,
    controlReplay,
    reloadPane: () => {
      setMountNonce((n) => n + 1);
    },
  };
}
