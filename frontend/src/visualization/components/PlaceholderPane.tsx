/**
 * Recoverable placeholder when a saved experiment references a missing capture
 * or removed plugin (C2-G).
 */

interface PlaceholderPaneProps {
  readonly paneId: string;
  readonly reason: "missing_capture" | "missing_plugin";
  readonly missingId: string;
  readonly onRebindLive: () => void;
  readonly onSwitchToRaw: () => void;
}

export function PlaceholderPane({
  paneId,
  reason,
  missingId,
  onRebindLive,
  onSwitchToRaw,
}: Readonly<PlaceholderPaneProps>) {
  const headline =
    reason === "missing_capture"
      ? `Saved capture "${missingId}" is no longer available locally.`
      : `Saved renderer plugin "${missingId}" is not installed.`;

  return (
    <div
      className="viz-pane-fallback"
      role="status"
      data-testid={`pane-placeholder-${paneId}`}
    >
      <p className="viz-caveat">{headline}</p>
      <div className="viz-inline-actions">
        {reason === "missing_capture" ? (
          <button type="button" onClick={onRebindLive}>
            Rebind to Live EEG
          </button>
        ) : (
          <button type="button" onClick={onSwitchToRaw}>
            Switch Renderer to None (Raw)
          </button>
        )}
      </div>
    </div>
  );
}
