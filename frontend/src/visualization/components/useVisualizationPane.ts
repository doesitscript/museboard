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
    const isAlive = () => guard.alive;
    void getPlugin(pane.pluginId).then(async (loaded) => {
      if (!isAlive()) return;
      if (!loaded) {
        onUpdatePane(pane.paneId, { missingPluginId: pane.pluginId });
        return;
      }
      setLoadedDesc(loaded);
      const container = hostRef.current;
      if (!container) return;
      const initialCfg = loaded.validateConfig({
        ...loaded.defaultConfig(),
        ...paneRef.current.pluginConfig,
      });
      const snap = await instanceManager.mountPane({
        paneId: pane.paneId,
        descriptor: loaded,
        container,
        initialConfig: initialCfg,
        initialVisible: visibleRef.current,
        onStateChange: (next) => {
          if (isAlive()) setSnapshot(next);
        },
      });
      if (!isAlive()) return;
      setSnapshot(snap);
      const binder = binderRef.current;
      if (binder) {
        instanceManager.setBindings(
          pane.paneId,
          binder.getResolvedMeta(),
          binder.getRevision(),
        );
      }
      const inst = instanceManager.getInstance(pane.paneId);
      if (inst) setMappingEntries(inst.describeMapping());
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
      setMappingEntries,
    });
    binderRef.current = binder;
    return () => {
      binderRef.current = null;
      streams.dispose();
      void binder.dispose();
      void releaseReplayRef(replayIdRef, playbackManager);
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

  useEffect(() => {
    if (!descriptor) return undefined;
    const guard = { alive: true };
    const isAlive = () => guard.alive;
    const activeDesc = descriptor;
    const currentPane = paneRef.current;

    const syncBindings = () =>
      syncPaneBindings({
        descriptor: activeDesc,
        pane: currentPane,
        binder: binderRef.current,
        inventory: inventoryRef.current,
        playbackManager,
        markerChannel,
        instanceManager,
        replayIdRef,
        isAlive,
        setIncompatibleError,
        setMappingEntries,
      });

    void syncBindings().catch((reason: unknown) => {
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
    pane.groupId,
    configSig,
    liveRunId,
    derivedReady,
  ]);

  function controlReplay(
    action: "play" | "pause" | "restart" | "seek",
    extras: { at_seconds?: number; speed?: number; loop?: boolean } = {},
  ) {
    const pbId = replayIdRef.current;
    if (!pbId) return;
    const target = pane.groupId ?? pbId;
    void playbackManager
      .control(target, { action, ...extras })
      .catch((err: unknown) => {
        setIncompatibleError(
          err instanceof Error ? err.message : "Replay control failed",
        );
      });
  }

  return {
    hostRef,
    descriptor,
    snapshot,
    incompatibleError,
    setIncompatibleError,
    mappingEntries,
    positionSec,
    setPositionSec,
    controlReplay,
    reloadPane: () => {
      setMountNonce((n) => n + 1);
    },
  };
}
