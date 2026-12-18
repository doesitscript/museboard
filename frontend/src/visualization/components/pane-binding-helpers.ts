/**
 * Helper functions for useVisualizationPane: source/replay/derived binding
 * resolution and StreamManager + TransformBinder bridge creation.
 */

import { CHANNEL_MODE_PRESETS } from "../channel-modes";
import type {
  ChannelProjectionSpec,
  DriverMappingEntry,
  IncompatibleInputError,
  UserSlotBinding,
  VisualizationApi,
  VisualizationSourcesInventory,
} from "../contracts";
import type { WorkspacePaneModel } from "../experiment-serializer";
import type { PaneInstanceManager } from "../instance-manager";
import type { MarkerOverlayChannel } from "../marker-channel";
import type { InputTraceDetail, SlotLiveTelemetry } from "../pane-traceability";
import type { ManagedReplay, PlaybackManager } from "../playback-manager";
import { StreamManager } from "../stream-manager";
import { TransformBinder } from "../transform-binder";

export async function releaseReplayRef(
  replayIdRef: { current: string | null },
  playbackManager: PlaybackManager,
): Promise<void> {
  if (!replayIdRef.current) return;
  const oldId = replayIdRef.current;
  replayIdRef.current = null;
  await playbackManager.releaseReplay(oldId);
}

function buildReplayRequest(pane: WorkspacePaneModel, capId: string) {
  return {
    paneId: pane.paneId,
    subscriptionKey: `replay:${pane.paneId}`,
    captureId: capId,
    groupId: pane.groupId,
    memberOffsetSec: pane.memberOffsetSec ?? 0,
    startSeconds: pane.startSeconds ?? 0,
    endSeconds: pane.endSeconds ?? null,
    loop: pane.loop,
    speed: pane.speed,
  };
}

function replayBoundsOrOffsetChanged(
  existing: ManagedReplay,
  pane: WorkspacePaneModel,
): boolean {
  return (
    existing.startSeconds !== (pane.startSeconds ?? 0) ||
    existing.endSeconds !== (pane.endSeconds ?? null) ||
    existing.memberOffsetSec !== (pane.memberOffsetSec ?? 0)
  );
}

async function tryReuseExistingReplay(opts: {
  readonly existing: ManagedReplay | undefined;
  readonly pane: WorkspacePaneModel;
  readonly capId: string;
  readonly playbackManager: PlaybackManager;
  readonly onReplaySelected?: (playbackId: string) => void;
}): Promise<ManagedReplay | null> {
  const { existing, pane, capId, playbackManager, onReplaySelected } = opts;
  if (!existing || replayBoundsOrOffsetChanged(existing, pane)) return null;
  if (existing.captureId !== capId) return null;
  if (existing.groupId === pane.groupId) {
    // C20-A: Claim/reserve the exact selected replay BEFORE awaiting control.
    onReplaySelected?.(existing.playbackId);
    if (existing.loop !== pane.loop || existing.speed !== pane.speed) {
      await playbackManager.control(existing.playbackId, {
        action: existing.paused ? "pause" : "play",
        loop: pane.loop,
        speed: pane.speed,
      });
    }
    return existing;
  }
  if (existing.groupId !== null && pane.groupId === null) {
    onReplaySelected?.(existing.playbackId);
    await playbackManager.control(existing.playbackId, { action: "unlink" });
    return existing;
  }
  return null;
}

async function reconcileCaptureReplay(opts: {
  readonly pane: WorkspacePaneModel;
  readonly capId: string;
  readonly playbackManager: PlaybackManager;
  readonly replayIdRef: { current: string | null };
  readonly isAlive: () => boolean;
  readonly onReplaySelected?: (playbackId: string) => void;
}): Promise<ManagedReplay | null> {
  const {
    pane,
    capId,
    playbackManager,
    replayIdRef,
    isAlive,
    onReplaySelected,
  } = opts;
  const existing = replayIdRef.current
    ? playbackManager.getReplay(replayIdRef.current)
    : undefined;
  const reused = await tryReuseExistingReplay({
    existing,
    pane,
    capId,
    playbackManager,
    onReplaySelected,
  });
  if (reused) return reused;
  if (!isAlive()) return null;

  await releaseReplayRef(replayIdRef, playbackManager);
  if (!isAlive()) return null;
  const started = await playbackManager.startReplay(
    buildReplayRequest(pane, capId),
  );
  if (!isAlive()) {
    await playbackManager.releaseReplay(started.playbackId);
    return null;
  }
  replayIdRef.current = started.playbackId;
  // C20-A: Claim newly created replay before marker/metadata waits.
  onReplaySelected?.(started.playbackId);
  return started;
}

async function resolveCaptureBinding(
  args: {
    readonly pane: WorkspacePaneModel;
    readonly playbackManager: PlaybackManager;
    readonly markerChannel: MarkerOverlayChannel | null;
    readonly instanceManager: PaneInstanceManager;
    readonly replayIdRef: { current: string | null };
    readonly isAlive: () => boolean;
    readonly onReplaySelected?: (playbackId: string) => void;
  },
  slotId: string,
  projection: ChannelProjectionSpec,
): Promise<UserSlotBinding | null> {
  const {
    pane,
    playbackManager,
    markerChannel,
    instanceManager,
    replayIdRef,
    isAlive,
    onReplaySelected,
  } = args;
  const capId = pane.sourceValue.slice("capture:".length);
  const managed = await reconcileCaptureReplay({
    pane,
    capId,
    playbackManager,
    replayIdRef,
    isAlive,
    onReplaySelected,
  });
  if (!managed || !isAlive()) return null;

  if (markerChannel) {
    const overlays = await markerChannel
      .loadOverlays({ captureId: capId })
      .catch(() => []);
    if (isAlive()) instanceManager.setMarkers(pane.paneId, overlays);
  }
  return {
    slotId,
    sourceLabel: `Capture ${capId}`,
    streamOutputKey: managed.streamOutputKey,
    outputId: "raw",
    payloadKind: "time_series",
    units: "uV",
    projection,
  };
}

/**
 * F30: Adapt a preset channel projection to the actual channels published by a
 * derived output (e.g. `AF8-AF7` on `waveform_residual`), preserving truthful
 * derived channel identity instead of requesting an absent raw electrode.
 */
export function adaptProjectionToOutputChannels(
  projection: ChannelProjectionSpec,
  availableChannels: readonly string[],
): ChannelProjectionSpec {
  if (availableChannels.length === 0) {
    return projection;
  }
  if (availableChannels.length === 1) {
    return {
      channels: [availableChannels[0]],
      aggregationKind: "single_channel",
    };
  }
  if (projection.channels === "ALL") {
    return projection;
  }
  if (projection.channels.every((ch) => availableChannels.includes(ch))) {
    return projection;
  }
  if (projection.aggregationKind === "single_channel") {
    return {
      channels: [availableChannels[0]],
      aggregationKind: "single_channel",
    };
  }
  return {
    channels: [...availableChannels],
    aggregationKind: projection.aggregationKind,
  };
}

export function resolveDerivedBinding(
  sourceValue: string,
  slotId: string,
  inventory: VisualizationSourcesInventory | null,
  projection: ChannelProjectionSpec,
): UserSlotBinding | null {
  const [streamKey, outId] = sourceValue.slice("derived:".length).split("|");
  const activeOut = inventory?.active_outputs.find(
    (o) => o.stream_output_key === streamKey,
  );
  const kind = activeOut?.output_ids[outId];
  if (!activeOut || !kind) return null;
  const adapted = adaptProjectionToOutputChannels(
    projection,
    activeOut.channels,
  );
  return {
    slotId,
    sourceLabel: activeOut.label,
    streamOutputKey: streamKey,
    outputId: outId,
    payloadKind: kind,
    units: activeOut.units_by_output[outId] ?? "uV",
    projection: adapted,
  };
}

export async function resolvePaneBinding(opts: {
  readonly pane: WorkspacePaneModel;
  readonly slotId: string;
  readonly inventory: VisualizationSourcesInventory | null;
  readonly playbackManager: PlaybackManager;
  readonly markerChannel: MarkerOverlayChannel | null;
  readonly instanceManager: PaneInstanceManager;
  readonly replayIdRef: { current: string | null };
  readonly isAlive: () => boolean;
  readonly onReplaySelected?: (playbackId: string) => void;
}): Promise<UserSlotBinding | null> {
  const {
    pane,
    slotId,
    inventory,
    playbackManager,
    instanceManager,
    replayIdRef,
  } = opts;
  const projection =
    CHANNEL_MODE_PRESETS.find((m) => m.id === pane.channelModeId)?.projection ??
    CHANNEL_MODE_PRESETS[0].projection;

  if (pane.sourceValue === "live") {
    await releaseReplayRef(replayIdRef, playbackManager);
    instanceManager.setMarkers(pane.paneId, []);
    const live = inventory?.live;
    if (!live) return null;
    return {
      slotId,
      sourceLabel: `Live (${live.run_id})`,
      streamOutputKey: live.stream_output_key,
      outputId: live.output_id,
      payloadKind: live.payload_kind,
      units: live.units,
      projection,
    };
  }
  if (pane.sourceValue.startsWith("capture:")) {
    return resolveCaptureBinding(opts, slotId, projection);
  }
  await releaseReplayRef(replayIdRef, playbackManager);
  instanceManager.setMarkers(pane.paneId, []);
  if (pane.sourceValue.startsWith("derived:")) {
    return resolveDerivedBinding(
      pane.sourceValue,
      slotId,
      inventory,
      projection,
    );
  }
  return null;
}

export function createPaneStreamBridge(opts: {
  readonly paneId: string;
  readonly clientId: string;
  readonly primarySlotIdRef: { readonly current: string };
  readonly api: VisualizationApi;
  readonly instanceManager: PaneInstanceManager;
  readonly onInventoryDirty: () => void;
  readonly setIncompatibleError: (
    err: IncompatibleInputError | string | null,
  ) => void;
  readonly setPositionSec: (sec: number) => void;
  readonly onSlotTelemetry?: (slotId: string, tel: SlotLiveTelemetry) => void;
  readonly setMappingEntries: (entries: readonly DriverMappingEntry[]) => void;
  readonly setInstanceTraceDetails?: (
    details: readonly InputTraceDetail[],
  ) => void;
}) {
  const {
    paneId,
    clientId,
    primarySlotIdRef,
    api,
    instanceManager,
    onInventoryDirty,
    setIncompatibleError,
    setPositionSec,
    onSlotTelemetry,
    setMappingEntries,
    setInstanceTraceDetails,
  } = opts;
  const syncInstanceMeta = () => {
    const inst = instanceManager.getInstance(paneId);
    if (!inst) return;
    if (inst.describeTraceDetails) {
      setInstanceTraceDetails?.(inst.describeTraceDetails());
      setMappingEntries(inst.describeMapping());
    }
  };
  const streams = new StreamManager(api, {
    onIngest: (event) => {
      if (event.slotState === "incompatible" || event.slotState === "error") {
        setIncompatibleError(event.error);
      } else if (event.slotState === "paused") {
        instanceManager.setPaused(paneId, true);
      } else if (event.frame) {
        setIncompatibleError(null);
      }
      const ts =
        event.frame?.kind === "time_series"
          ? (event.frame.replay?.playbackPositionSec ??
            event.frame.elapsedSecs.at(-1))
          : undefined;
      onSlotTelemetry?.(event.deliverySlotId, {
        timestampSec: ts,
        slotState: event.slotState,
      });
      // C16-B: Only the authoritative primary slot drives the pane transport scrubber.
      if (
        ts !== undefined &&
        event.frame?.kind === "time_series" &&
        event.frame.replay &&
        event.deliverySlotId === primarySlotIdRef.current
      ) {
        setPositionSec(ts);
      }
      instanceManager.ingest(paneId, event);
      syncInstanceMeta();
    },
    onReset: (resetEv) => {
      instanceManager.reset(paneId, resetEv);
      syncInstanceMeta();
    },
    onError: (_slot, msg) => {
      setIncompatibleError(msg);
    },
  });
  const binder = new TransformBinder(api, clientId, paneId, {
    onSlotActivated: (lease, rev, resetEvents) => {
      for (const r of resetEvents) instanceManager.reset(paneId, r);
      streams.attachLease({
        streamOutputKey: lease.streamOutputKey,
        leaseId: lease.leaseId,
        initialStreamEpoch: lease.streamEpoch,
        paneBindingRevision: rev,
        routes: lease.routes.map((rt) => ({
          deliverySlotId: rt.deliverySlotId,
          outputId: rt.outputId,
          clientProjection: lease.mode === "direct" ? rt.projection : null,
        })),
      });
      onInventoryDirty();
    },
    onSlotDeactivated: (slotId) => {
      streams.detachSlot(slotId);
    },
    onProjectionSwapped: (lease, rev, resetEv) => {
      streams.updateClientProjection(
        lease.deliverySlotId,
        lease.projection,
        rev,
      );
      instanceManager.reset(paneId, resetEv);
    },
    onBindingsChange: (meta, rev) => {
      instanceManager.setBindings(paneId, meta, rev);
      const inst = instanceManager.getInstance(paneId);
      if (inst) {
        setMappingEntries(inst.describeMapping());
        setInstanceTraceDetails?.(inst.describeTraceDetails?.() ?? []);
      }
    },
    onBindingError: (_slot, msg) => {
      setIncompatibleError(msg);
    },
  });
  return { streams, binder };
}
