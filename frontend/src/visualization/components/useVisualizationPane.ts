/**
 * Custom React hook coordinating a single visualization pane's plugin lifecycle,
 * TransformBinder, StreamManager, PlaybackManager, MarkerOverlayChannel, and resize.
 */

import { useEffect, useRef, useState } from "react";
import type {
  DriverMappingEntry,
  IncompatibleInputError,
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
import type { InputTraceDetail, SlotLiveTelemetry } from "../pane-traceability";
import type { PlaybackManager } from "../playback-manager";
import type { TransformBinder } from "../transform-binder";
import {
  createPaneStreamBridge,
  releaseReplayRef,
} from "./pane-binding-helpers";
import { hasOwnedDerivedForSource } from "./pane-derived-sync";
import { clearReplayLedger } from "./pane-replay-ownership";
import { mountLoadedDescriptor } from "./pane-slot-patches";
import {
  isDerivedSourceActive,
  syncPaneBindings,
  usePaneResize,
  type OwnedDerivedLease,
} from "./pane-sync";
import {
  dispatchReplayControl,
  usePaneTraceabilityState,
} from "./pane-transport";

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

function releaseDerivedOwnedLeases(
  ref: { current: Record<string, OwnedDerivedLease | null> },
  api: VisualizationApi,
): void {
  for (const item of Object.values(ref.current)) {
    if (item) void api.releaseLease(item.leaseId).catch(() => undefined);
  }
  ref.current = {};
}

function mergeSlotTelemetry(
  prev: Readonly<Record<string, SlotLiveTelemetry | undefined>>,
  slotId: string,
  tel: SlotLiveTelemetry,
): Readonly<Record<string, SlotLiveTelemetry | undefined>> {
  const cur = prev[slotId];
  if (
    cur?.timestampSec === tel.timestampSec &&
    cur?.slotState === tel.slotState
  ) {
    return prev;
  }
  return {
    ...prev,
    [slotId]: {
      timestampSec: tel.timestampSec ?? cur?.timestampSec,
      slotState: tel.slotState,
    },
  };
}

function usePaneStreamBridge(opts: {
  readonly paneId: string;
  readonly clientId: string;
  readonly api: VisualizationApi;
  readonly instanceManager: PaneInstanceManager;
  readonly playbackManager: PlaybackManager;
  readonly onInventoryDirty: () => void;
  readonly binderRef: { current: TransformBinder | null };
  readonly primarySlotIdRef: { current: string };
  readonly replayIdRef: { current: string | null };
  readonly secondaryReplayIdsRef: { current: Record<string, string | null> };
  readonly derivedOwnedLeasesRef: {
    current: Record<string, OwnedDerivedLease | null>;
  };
  readonly setIncompatibleError: (
    err: IncompatibleInputError | string | null,
  ) => void;
  readonly setPositionSec: (sec: number) => void;
  readonly setSlotTelemetry: React.Dispatch<
    React.SetStateAction<
      Readonly<Record<string, SlotLiveTelemetry | undefined>>
    >
  >;
  readonly setMappingEntries: (entries: readonly DriverMappingEntry[]) => void;
  readonly setInstanceTraceDetails: (
    details: readonly InputTraceDetail[],
  ) => void;
}): void {
  const {
    paneId,
    clientId,
    api,
    instanceManager,
    playbackManager,
    onInventoryDirty,
    binderRef,
    primarySlotIdRef,
    replayIdRef,
    secondaryReplayIdsRef,
    derivedOwnedLeasesRef,
    setIncompatibleError,
    setPositionSec,
    setSlotTelemetry,
    setMappingEntries,
    setInstanceTraceDetails,
  } = opts;
  useEffect(() => {
    const { streams, binder } = createPaneStreamBridge({
      paneId,
      clientId,
      primarySlotIdRef,
      api,
      instanceManager,
      onInventoryDirty,
      setIncompatibleError,
      setPositionSec,
      onSlotTelemetry: (slotId, tel) => {
        setSlotTelemetry((prev) => mergeSlotTelemetry(prev, slotId, tel));
      },
      setMappingEntries,
      setInstanceTraceDetails,
    });
    binderRef.current = binder;
    return () => {
      binderRef.current = null;
      streams.dispose();
      void binder.dispose();
      clearReplayLedger(replayIdRef);
      void releaseReplayRef(replayIdRef, playbackManager);
      releaseSecondaryReplays(secondaryReplayIdsRef, playbackManager);
      releaseDerivedOwnedLeases(derivedOwnedLeasesRef, api);
    };
  }, [
    api,
    binderRef,
    clientId,
    derivedOwnedLeasesRef,
    instanceManager,
    onInventoryDirty,
    paneId,
    playbackManager,
    primarySlotIdRef,
    replayIdRef,
    secondaryReplayIdsRef,
    setIncompatibleError,
    setInstanceTraceDetails,
    setMappingEntries,
    setPositionSec,
    setSlotTelemetry,
  ]);
}

function arePaneDerivedSourcesReady(
  pane: WorkspacePaneModel,
  inventory: VisualizationSourcesInventory | null,
  derivedOwnedLeasesRef: {
    current: Record<string, OwnedDerivedLease | null>;
  },
): boolean {
  const sources = [
    pane.sourceValue,
    ...Object.values(pane.secondarySlots ?? {}).map((s) => s.sourceValue),
  ];
  return sources.every(
    (sv) =>
      !sv.startsWith("derived:") ||
      isDerivedSourceActive(sv, inventory) ||
      hasOwnedDerivedForSource(pane.paneId, sv, derivedOwnedLeasesRef),
  );
}

function buildBindingKeys(
  pane: WorkspacePaneModel,
  inventory: VisualizationSourcesInventory | null,
  derivedOwnedLeasesRef: {
    current: Record<string, OwnedDerivedLease | null>;
  },
): { telemetryResetKey: string; bindingSyncKey: string } {
  const liveRunId = inventory?.live?.run_id ?? null;
  const derivedReady = arePaneDerivedSourcesReady(
    pane,
    inventory,
    derivedOwnedLeasesRef,
  );
  const configSig = JSON.stringify(pane.pluginConfig);
  const secondarySlotsSig = JSON.stringify(pane.secondarySlots ?? null);
  const windowTuple = [
    pane.groupId ?? null,
    pane.startSeconds ?? null,
    pane.endSeconds ?? null,
    pane.memberOffsetSec ?? null,
  ];
  return {
    telemetryResetKey: JSON.stringify([
      pane.sourceValue,
      ...windowTuple,
      pane.speed,
      pane.loop,
      secondarySlotsSig,
    ]),
    bindingSyncKey: JSON.stringify([
      pane.paneId,
      pane.sourceValue,
      pane.channelModeId,
      pane.primaryLogicalSourceId ?? null,
      ...windowTuple,
      configSig,
      secondarySlotsSig,
      liveRunId,
      derivedReady,
    ]),
  };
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
  const derivedOwnedLeasesRef = useRef<
    Record<string, OwnedDerivedLease | null>
  >({});
  const primarySlotIdRef = useRef<string>("signal");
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
  const [instanceTraceDetails, setInstanceTraceDetails] = useState<
    readonly InputTraceDetail[]
  >([]);
  const [slotTelemetry, setSlotTelemetry] = useState<
    Readonly<Record<string, SlotLiveTelemetry | undefined>>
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
  const primarySlotId = descriptor?.userInputSlots.at(0)?.slotId ?? "signal";
  useEffect(() => {
    primarySlotIdRef.current = primarySlotId;
  }, [primarySlotId]);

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
      setInstanceTraceDetails,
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

  usePaneStreamBridge({
    paneId: pane.paneId,
    clientId,
    api,
    instanceManager,
    playbackManager,
    onInventoryDirty,
    binderRef,
    primarySlotIdRef,
    replayIdRef,
    secondaryReplayIdsRef,
    derivedOwnedLeasesRef,
    setIncompatibleError,
    setPositionSec,
    setSlotTelemetry,
    setMappingEntries,
    setInstanceTraceDetails,
  });

  const { telemetryResetKey, bindingSyncKey } = buildBindingKeys(
    pane,
    inventory,
    derivedOwnedLeasesRef,
  );

  useEffect(() => {
    setSlotTelemetry({});
  }, [telemetryResetKey]);

  useEffect(() => {
    if (!descriptor) return undefined;
    const guard = { alive: true };
    const isAlive = () => guard.alive;
    void syncPaneBindings({
      descriptor,
      pane: paneRef.current,
      binder: binderRef.current,
      api,
      clientId,
      inventory: inventoryRef.current,
      playbackManager,
      markerChannel,
      instanceManager,
      replayIdRef,
      secondaryReplayIdsRef,
      derivedOwnedLeasesRef,
      isAlive,
      setIncompatibleError,
      setMappingEntries,
      setInstanceTraceDetails,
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
    api,
    bindingSyncKey,
    clientId,
    descriptor,
    instanceManager,
    markerChannel,
    playbackManager,
  ]);

  const { clockPlan, combinedMappingEntries, traceDetails } =
    usePaneTraceabilityState({
      pane,
      descriptor,
      inventory,
      ownedDerivedLeases: derivedOwnedLeasesRef.current,
      markerChannel,
      mappingEntries,
      instanceTraceDetails,
      slotTelemetry,
    });

  const controlReplay = (
    action: "play" | "pause" | "restart" | "seek",
    extras: { at_seconds?: number; speed?: number; loop?: boolean } = {},
  ) => {
    dispatchReplayControl({
      replayId: replayIdRef.current,
      secondaryReplayIds: secondaryReplayIdsRef.current,
      pane,
      primarySlotId,
      clockPlan,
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
    clockPlan,
    mappingEntries: combinedMappingEntries,
    traceDetails,
    positionSec,
    setPositionSec,
    controlReplay,
    reloadPane: () => {
      setMountNonce((n) => n + 1);
    },
  };
}
