/**
 * Stage container, inactive cues, lifecycle overlays, and Butterchurn below-stage note.
 */

import type { WorkspacePaneModel } from "../experiment-serializer";
import type { PaneStateSnapshot } from "../instance-manager";
import {
  formatButterchurnBelowNote,
  formatInactiveBannerText,
} from "../pane-inactivity-labels";
import { PlaceholderPane } from "./PlaceholderPane";

function InactiveBanner({
  paneId,
  snapshot,
}: Readonly<{ paneId: string; snapshot: PaneStateSnapshot | null }>) {
  if (snapshot?.isInactive !== true || snapshot.state !== "active") {
    return null;
  }
  return (
    <div
      className="viz-inactive-banner"
      role="status"
      data-testid={`pane-inactive-banner-${paneId}`}
    >
      {formatInactiveBannerText(snapshot)}
    </div>
  );
}

function PaneStageOverlays({
  paneId,
  snapshot,
  onActivate,
  onReload,
  onSwitchToRaw,
}: Readonly<{
  paneId: string;
  snapshot: PaneStateSnapshot | null;
  onActivate: () => void;
  onReload: () => void;
  onSwitchToRaw: () => void;
}>) {
  return (
    <>
      <InactiveBanner paneId={paneId} snapshot={snapshot} />
      {snapshot?.state === "evicted_budget" && (
        <div
          className="viz-pane-overlay"
          data-testid={`pane-evicted-${paneId}`}
        >
          <p className="viz-caveat">
            Paused (GPU WebGL context budget reached).
          </p>
          <button
            type="button"
            data-testid={`pane-activate-${paneId}`}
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
          data-testid={`pane-isolated-${paneId}`}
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
    </>
  );
}

export function PaneStageBody({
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
  const inactiveStage =
    snapshot?.isInactive === true && snapshot.state === "active";
  return (
    <div
      className={
        inactiveStage
          ? "viz-pane-stage viz-pane-stage--inactive"
          : "viz-pane-stage"
      }
      data-testid={`pane-stage-${pane.paneId}`}
    >
      <PaneStageOverlays
        paneId={pane.paneId}
        snapshot={snapshot}
        onActivate={onActivate}
        onReload={onReload}
        onSwitchToRaw={onSwitchToRaw}
      />
      <div ref={hostRef} className="viz-renderer-host" />
    </div>
  );
}

export function PaneBelowStageNote({
  pluginId,
  paneId,
  snapshot,
}: Readonly<{
  pluginId: string;
  paneId: string;
  snapshot: PaneStateSnapshot | null;
}>) {
  if (pluginId !== "butterchurn") return null;
  return (
    <p
      className="viz-below-stage-note"
      data-testid={`pane-below-stage-note-${paneId}`}
    >
      {formatButterchurnBelowNote(snapshot)}
    </p>
  );
}
