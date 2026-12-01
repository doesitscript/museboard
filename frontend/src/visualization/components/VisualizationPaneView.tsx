/**
 * Self-contained single visualization pane view (Phase 3: M1, M4, L4).
 */

import { useMemo, useState } from "react";
import type {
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
import { InputControls } from "./InputControls";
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

export function VisualizationPaneView(
  props: Readonly<VisualizationPaneViewProps>,
) {
  const {
    pane,
    instanceManager,
    inventory,
    pluginChoices,
    onUpdatePane,
    onDuplicate,
    onClose,
  } = props;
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
  const captureDuration = useMemo(() => {
    if (!isCaptureSource) return 10;
    const capId = pane.sourceValue.slice("capture:".length);
    return (
      inventory?.captures.find((c) => c.capture_id === capId)
        ?.elapsed_seconds ?? 10
    );
  }, [inventory, isCaptureSource, pane.sourceValue]);

  const { allowPowerMean, effectiveChannelMode } = deriveChannelPolicy(
    descriptor,
    pane.channelModeId,
  );
  const availableGroups = (inventory?.playback_groups ?? []).map(
    (g) => g.group_id,
  );
  const isPlaceholder = Boolean(pane.missingCaptureId ?? pane.missingPluginId);
  const statusLabel = isPlaceholder
    ? "placeholder"
    : (snapshot?.state ?? "mounting");

  function switchToPlugin(nextId: string) {
    onUpdatePane(
      pane.paneId,
      buildPluginSwitchPatch(nextId, pane.channelModeId, pluginChoices),
    );
  }

  return (
    <PaneErrorBoundary
      paneId={pane.paneId}
      onSwitchToRaw={() => {
        switchToPlugin("raw-stream");
      }}
    >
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
            onDuplicate(pane.paneId);
          }}
          onClose={() => {
            onClose(pane.paneId);
          }}
        />

        <InputControls
          paneId={pane.paneId}
          inventory={inventory}
          sourceValue={pane.sourceValue}
          channelModeId={effectiveChannelMode}
          allowSpectralPowerMean={allowPowerMean}
          incompatibleError={incompatibleError}
          onSourceChange={(val) => {
            setIncompatibleError(null);
            onUpdatePane(pane.paneId, {
              sourceValue: val,
              missingCaptureId: null,
            });
          }}
          onChannelModeChange={(modeId) => {
            onUpdatePane(pane.paneId, { channelModeId: modeId });
          }}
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
