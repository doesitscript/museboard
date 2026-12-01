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

function dispatchReplayControl(opts: {
  readonly replayId: string | null;
  readonly groupId: string | null;
  readonly playbackManager: PlaybackManager;
  readonly action: "play" | "pause" | "restart" | "seek";
  readonly extras: { at_seconds?: number; speed?: number; loop?: boolean };
  readonly setIncompatibleError: (
    err: IncompatibleInputError | string | null,
  ) => void;
}): void {
  if (!opts.replayId) return;
  const target = opts.groupId ?? opts.replayId;
  void opts.playbackManager
    .control(target, { action: opts.action, ...opts.extras })
    .catch((err: unknown) => {
      opts.setIncompatibleError(
        err instanceof Error ? err.message : "Replay control failed",
      );
    });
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

  const controlReplay = (
    action: "play" | "pause" | "restart" | "seek",
    extras: { at_seconds?: number; speed?: number; loop?: boolean } = {},
  ) => {
    dispatchReplayControl({
      replayId: replayIdRef.current,
      groupId: pane.groupId,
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
    mappingEntries,
    positionSec,
    setPositionSec,
    controlReplay,
    reloadPane: () => {
      setMountNonce((n) => n + 1);
    },
  };
}
