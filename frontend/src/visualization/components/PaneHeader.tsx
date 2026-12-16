/**
 * Per-pane header bar: renderer picker, ⓘ info popover, settings toggle, duplicate, close.
 */

import type { DriverMappingEntry } from "../contracts";
import type { InputTraceDetail } from "../pane-traceability";
import { MappingInfoPopover } from "./MappingInfoPopover";

export interface PluginChoice {
  readonly pluginId: string;
  readonly displayName: string;
}

interface PaneHeaderProps {
  readonly paneId: string;
  readonly pluginId: string;
  readonly plugins: readonly PluginChoice[];
  readonly mappingEntries: readonly DriverMappingEntry[];
  readonly traceDetails?: readonly InputTraceDetail[];
  readonly settingsOpen: boolean;
  readonly statusLabel: string;
  readonly isStaleInput: boolean;
  readonly onPluginChange: (pluginId: string) => void;
  readonly onToggleSettings: () => void;
  readonly onDuplicate: () => void;
  readonly onClose: () => void;
}

export function PaneHeader({
  paneId,
  pluginId,
  plugins,
  mappingEntries,
  traceDetails,
  settingsOpen,
  statusLabel,
  isStaleInput,
  onPluginChange,
  onToggleSettings,
  onDuplicate,
  onClose,
}: Readonly<PaneHeaderProps>) {
  return (
    <div className="viz-pane-header">
      <select
        aria-label="Pane renderer"
        data-testid={`pane-renderer-${paneId}`}
        value={pluginId}
        onChange={(ev) => {
          onPluginChange(ev.target.value);
        }}
      >
        {plugins.map((p) => (
          <option key={p.pluginId} value={p.pluginId}>
            {p.displayName}
          </option>
        ))}
      </select>

      <span className="viz-state-pill" data-testid={`pane-state-${paneId}`}>
        {statusLabel}
      </span>

      {isStaleInput && (
        <span
          className="viz-stale-pill"
          data-testid={`pane-stale-pill-${paneId}`}
          role="status"
          title="No new samples received for over 5 seconds; this does not indicate headband power state."
        >
          Stale input (&gt;5s)
        </span>
      )}

      <div className="viz-pane-header-actions">
        <MappingInfoPopover
          paneId={paneId}
          entries={mappingEntries}
          details={traceDetails}
        />
        <button
          type="button"
          aria-pressed={settingsOpen}
          data-testid={`pane-settings-btn-${paneId}`}
          onClick={onToggleSettings}
        >
          Settings
        </button>
        <button
          type="button"
          data-testid={`pane-duplicate-btn-${paneId}`}
          onClick={onDuplicate}
        >
          Duplicate
        </button>
        <button
          type="button"
          aria-label="Close pane"
          data-testid={`pane-close-btn-${paneId}`}
          onClick={onClose}
        >
          ×
        </button>
      </div>
    </div>
  );
}
