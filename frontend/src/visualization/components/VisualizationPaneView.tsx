/**
 * Self-contained single visualization pane view (Phase 3: M1, M4, L4).
 */

import { useEffect, useMemo, useState } from "react";
import type {
  VisualizationApi,
  VisualizationPluginDescriptor,
  VisualizationSourcesInventory,
} from "../contracts";
import type {
  PaneSlotSelection,
  WorkspacePaneModel,
} from "../experiment-serializer";
import type {
  PaneInstanceManager,
  PaneStateSnapshot,
} from "../instance-manager";
import type { MarkerOverlayChannel } from "../marker-channel";
import type { PlaybackManager } from "../playback-manager";
import { InputControls, type SecondarySlotControl } from "./InputControls";
import { PaneErrorBoundary } from "./PaneErrorBoundary";
import { PaneHeader, type PluginChoice } from "./PaneHeader";
import { PlaceholderPane } from "./PlaceholderPane";
import { PlaybackLoopBar } from "./PlaybackLoopBar";
import { SettingsDrawer } from "./SettingsDrawer";
import { useVisualizationPane } from "./useVisualizationPane";

export interface VisualizationPaneViewProps {
  readonly pane: WorkspacePaneModel;
  readonly clientId: string;
  readonly api: VisualizationApi;
  readonly instanceManager: PaneInstanceManager;
  readonly playbackManager: PlaybackManager;
  readonly markerChannel: MarkerOverlayChannel | null;
  readonly inventory: VisualizationSourcesInventory | null;
  readonly pluginChoices: readonly PluginChoice[];
  readonly visible: boolean;
  readonly onUpdatePane: (
    paneId: string,
    patch: Partial<WorkspacePaneModel>,
  ) => void;
  readonly onDuplicate: (paneId: string) => void;
  readonly onClose: (paneId: string) => void;
  readonly onInventoryDirty: () => void;
}

function PaneStageBody({
  pane,
  snapshot,
  hostRef,
  onRebindLive,
  onSwitchToRaw,
  onActivate,
  onReload,
}: Readonly<{
  pane: WorkspacePaneModel;
  snapshot: PaneStateSnapshot | null;
  hostRef: { current: HTMLDivElement | null };
  onRebindLive: () => void;
  onSwitchToRaw: () => void;
  onActivate: () => void;
  onReload: () => void;
}>) {
  if (pane.missingCaptureId) {
    return (
      <PlaceholderPane
        paneId={pane.paneId}
        reason="missing_capture"
        missingId={pane.missingCaptureId}
        onRebindLive={onRebindLive}
        onSwitchToRaw={onSwitchToRaw}
      />
    );
  }
  if (pane.missingPluginId) {
    return (
      <PlaceholderPane
        paneId={pane.paneId}
        reason="missing_plugin"
        missingId={pane.missingPluginId}
        onRebindLive={onRebindLive}
        onSwitchToRaw={onSwitchToRaw}
      />
    );
  }
  return (
    <div className="viz-pane-stage">
      {snapshot?.state === "evicted_budget" && (
        <div
          className="viz-pane-overlay"
          data-testid={`pane-evicted-${pane.paneId}`}
        >
          <p className="viz-caveat">
            Paused (GPU WebGL context budget reached).
          </p>
          <button
            type="button"
            data-testid={`pane-activate-${pane.paneId}`}
            onClick={onActivate}
          >
            Activate Pane
          </button>
        </div>
      )}
      {snapshot?.state === "error_isolated" && (
        <div
          className="viz-pane-overlay"
          role="alert"
          data-testid={`pane-isolated-${pane.paneId}`}
        >
          <p className="viz-error-banner">
            Renderer error isolated: {snapshot.errorMessage ?? "Unknown error"}
          </p>
          <div className="viz-inline-actions">
            <button type="button" onClick={onReload}>
              Reload Pane
            </button>
            <button type="button" onClick={onSwitchToRaw}>
              Switch to None (Raw)
            </button>
          </div>
        </div>
      )}
      {snapshot?.state === "context_lost" && (
        <p role="status" className="viz-caveat">
          WebGL context lost — awaiting browser restoration...
        </p>
      )}
      <div ref={hostRef} className="viz-renderer-host" />
    </div>
  );
}

function buildPluginSwitchPatch(
  nextId: string,
  currentChannelMode: string,
  pluginChoices: readonly PluginChoice[],
): Partial<WorkspacePaneModel> {
  const label =
    pluginChoices.find((p) => p.pluginId === nextId)?.displayName ?? nextId;
  const keepChannel =
    currentChannelMode === "spectral_power_mean" &&
    nextId !== "scientific-spectrogram" &&
    nextId !== "scientific-psd-bands"
      ? "ALL"
      : currentChannelMode;
  return {
    pluginId: nextId,
    title: label,
    pluginConfig: {},
    channelModeId: keepChannel,
    missingPluginId: null,
  };
}

/** Spectral-power-mean is only offered when the plugin accepts PSD input. */
function deriveChannelPolicy(
  descriptor: VisualizationPluginDescriptor | null,
  channelModeId: string,
) {
  const allowPowerMean =
    descriptor?.deliverySlots.some((s) =>
      s.acceptedKinds.includes("psd_spectrum"),
    ) ?? false;
  const effectiveChannelMode =
    !allowPowerMean && channelModeId === "spectral_power_mean"
      ? "ALL"
      : channelModeId;
  return { allowPowerMean, effectiveChannelMode };
}

/**
 * Child inside PaneErrorBoundary that listens for targeted fault-injection
 * test events (`museboard:inject-pane-fault`) so E2E can verify per-pane
 * fault isolation without polluting ExperimentSpec or sibling panes (C2-H).
 */
function PaneFaultProbe({ paneId }: Readonly<{ paneId: string }>) {
  const [faultMessage, setFaultMessage] = useState<string | null>(null);

  useEffect(() => {
    const handler = (ev: Event) => {
      const detail = (
        ev as CustomEvent<{
          readonly paneId?: string;
          readonly message?: string;
        } | null>
      ).detail;
      if (detail?.paneId === paneId) {
        setFaultMessage(detail.message ?? "Injected pane fault");
      }
    };
    window.addEventListener("museboard:inject-pane-fault", handler);
    return () => {
      window.removeEventListener("museboard:inject-pane-fault", handler);
    };
  }, [paneId]);

  if (faultMessage !== null) {
    throw new Error(faultMessage);
  }
  return null;
}

function buildSecondaryControls(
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

function buildSwapSlotsPatch(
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

function buildSecondarySlotPatch(
  pane: WorkspacePaneModel,
  secondaryControls: readonly SecondarySlotControl[],
  slotId: string,
  patch: Partial<{
    readonly sourceValue: string;
    readonly channelModeId: string;
  }>,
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
        sourceValue: nextSource,
        channelModeId:
          patch.channelModeId ?? current?.channelModeId ?? effectiveChannelMode,
      },
    },
  };
}

function resolveCaptureDuration(
  sourceValue: string,
  inventory: VisualizationSourcesInventory | null,
): number {
  if (!sourceValue.startsWith("capture:")) return 10;
  const capId = sourceValue.slice("capture:".length);
  return (
    inventory?.captures.find((c) => c.capture_id === capId)?.elapsed_seconds ??
    10
  );
}

function resolvePaneStatusLabel(
  pane: WorkspacePaneModel,
  snapshot: PaneStateSnapshot | null,
): string {
  if (pane.missingCaptureId || pane.missingPluginId) return "placeholder";
  return snapshot?.state ?? "mounting";
}

export function VisualizationPaneView(
  props: Readonly<VisualizationPaneViewProps>,
) {
  const { pane, instanceManager, inventory, pluginChoices, onUpdatePane } =
    props;
  const [settingsOpen, setSettingsOpen] = useState(false);

  const {
    hostRef,
    descriptor,
    snapshot,
    incompatibleError,
    setIncompatibleError,
    mappingEntries,
    positionSec,
    setPositionSec,
    controlReplay,
    reloadPane,
  } = useVisualizationPane(props);

  const isCaptureSource = pane.sourceValue.startsWith("capture:");
  const captureDuration = useMemo(
    () => resolveCaptureDuration(pane.sourceValue, inventory),
    [inventory, pane.sourceValue],
  );
  const { allowPowerMean, effectiveChannelMode } = deriveChannelPolicy(
    descriptor,
    pane.channelModeId,
  );
  const availableGroups = (inventory?.playback_groups ?? []).map(
    (g) => g.group_id,
  );
  const statusLabel = resolvePaneStatusLabel(pane, snapshot);
  const secondaryControls = buildSecondaryControls(
    descriptor,
    pane,
    effectiveChannelMode,
  );
  const handleSecondarySlotChange = (
    slotId: string,
    patch: Partial<PaneSlotSelection>,
  ) => {
    onUpdatePane(
      pane.paneId,
      buildSecondarySlotPatch(
        pane,
        secondaryControls,
        slotId,
        patch,
        effectiveChannelMode,
      ),
    );
  };

  const handleSwapSlots = () => {
    const second = secondaryControls.at(0);
    if (!second) return;
    const patch = buildSwapSlotsPatch(pane, second, effectiveChannelMode);
    onUpdatePane(pane.paneId, patch);
  };
  const switchToPlugin = (nextId: string) => {
    const patch = buildPluginSwitchPatch(
      nextId,
      pane.channelModeId,
      pluginChoices,
    );
    onUpdatePane(pane.paneId, { ...patch, secondarySlots: undefined });
  };

  return (
    <PaneErrorBoundary
      paneId={pane.paneId}
      onSwitchToRaw={() => {
        switchToPlugin("raw-stream");
      }}
    >
      <PaneFaultProbe paneId={pane.paneId} />
      <div className="viz-pane" data-testid={`viz-pane-${pane.paneId}`}>
        <PaneHeader
          paneId={pane.paneId}
          pluginId={pane.pluginId}
          plugins={pluginChoices}
          mappingEntries={mappingEntries}
          settingsOpen={settingsOpen}
          statusLabel={statusLabel}
          isStaleInput={snapshot?.isStaleInput ?? false}
          onPluginChange={switchToPlugin}
          onToggleSettings={() => {
            setSettingsOpen((prev) => !prev);
          }}
          onDuplicate={() => {
            props.onDuplicate(pane.paneId);
          }}
          onClose={() => {
            props.onClose(pane.paneId);
          }}
        />

        <InputControls
          paneId={pane.paneId}
          inventory={inventory}
          sourceValue={pane.sourceValue}
          channelModeId={effectiveChannelMode}
          allowSpectralPowerMean={allowPowerMean}
          incompatibleError={incompatibleError}
          primarySlotLabel={
            secondaryControls.length > 0
              ? descriptor?.userInputSlots.at(0)?.label
              : undefined
          }
          secondarySlots={
            secondaryControls.length > 0 ? secondaryControls : undefined
          }
          onSourceChange={(val) => {
            setIncompatibleError(null);
            onUpdatePane(pane.paneId, {
              sourceValue: val,
              primaryLogicalSourceId: null,
              startSeconds: undefined,
              endSeconds: undefined,
              memberOffsetSec: undefined,
              logicalTransformGraph: null,
              missingCaptureId: null,
            });
          }}
          onChannelModeChange={(modeId) => {
            onUpdatePane(pane.paneId, { channelModeId: modeId });
          }}
          onSecondarySlotChange={handleSecondarySlotChange}
          onSwapSlots={
            secondaryControls.length > 0 ? handleSwapSlots : undefined
          }
        />

        <PlaybackLoopBar
          paneId={pane.paneId}
          isCaptureSource={isCaptureSource}
          paused={snapshot?.paused ?? false}
          loop={pane.loop}
          speed={pane.speed}
          groupId={pane.groupId}
          positionSeconds={positionSec}
          durationSeconds={captureDuration}
          availableGroups={availableGroups}
          onTogglePause={() => {
            const nextPaused = !(snapshot?.paused ?? false);
            instanceManager.setPaused(pane.paneId, nextPaused);
            controlReplay(nextPaused ? "pause" : "play");
          }}
          onRestart={() => {
            controlReplay("restart");
            setPositionSec(0);
          }}
          onSeek={(atSeconds) => {
            setPositionSec(atSeconds);
            controlReplay("seek", { at_seconds: atSeconds });
          }}
          onToggleLoop={(loop) => {
            onUpdatePane(pane.paneId, { loop });
            controlReplay(snapshot?.paused ? "pause" : "play", { loop });
          }}
          onSpeedChange={(speed) => {
            onUpdatePane(pane.paneId, { speed });
            controlReplay(snapshot?.paused ? "pause" : "play", { speed });
          }}
          onGroupChange={(groupId) => {
            onUpdatePane(pane.paneId, { groupId });
          }}
        />

        {settingsOpen && descriptor && (
          <SettingsDrawer
            paneId={pane.paneId}
            configFields={descriptor.configFields}
            config={{ ...descriptor.defaultConfig(), ...pane.pluginConfig }}
            capabilities={descriptor.capabilities}
            onChange={(nextCfg) => {
              onUpdatePane(pane.paneId, { pluginConfig: nextCfg });
            }}
          />
        )}

        <PaneStageBody
          pane={pane}
          snapshot={snapshot}
          hostRef={hostRef}
          onRebindLive={() => {
            onUpdatePane(pane.paneId, {
              sourceValue: "live",
              missingCaptureId: null,
            });
          }}
          onSwitchToRaw={() => {
            switchToPlugin("raw-stream");
          }}
          onActivate={() => {
            void instanceManager.reactivateEvictedPane(pane.paneId);
          }}
          onReload={reloadPane}
        />
      </div>
    </PaneErrorBoundary>
  );
}
