/**
 * Hover + click ⓘ driver mapping popover (UD-01a).
 *
 * Strictly 1 concise line per item; RED styling for severity === "caveat".
 */

import { useState } from "react";
import type { DriverMappingEntry } from "../contracts";
import type { InputTraceDetail } from "../pane-traceability";

interface MappingInfoPopoverProps {
  readonly paneId: string;
  readonly entries: readonly DriverMappingEntry[];
  readonly details?: readonly InputTraceDetail[];
}

export function MappingInfoPopover({
  paneId,
  entries,
  details,
}: Readonly<MappingInfoPopoverProps>) {
  const [pinned, setPinned] = useState(false);
  const [hovered, setHovered] = useState(false);
  const open = pinned || hovered;

  return (
    <div
      className="viz-info-wrap"
      onMouseEnter={() => {
        setHovered(true);
      }}
      onMouseLeave={() => {
        setHovered(false);
      }}
    >
      <button
        type="button"
        className="viz-icon-btn"
        aria-label="Signal mapping info"
        aria-expanded={open}
        data-testid={`pane-info-btn-${paneId}`}
        onClick={() => {
          setPinned((prev) => !prev);
        }}
      >
        ⓘ
      </button>
      {open && (
        <div
          className="viz-info-popover"
          role="dialog"
          aria-label="Signal mapping details"
          data-testid={`pane-info-popover-${paneId}`}
        >
          <ul className="viz-info-list">
            {entries.map((entry) => {
              const cleanLine = entry.line.replaceAll(/\s+/g, " ").trim();
              return (
                <li
                  key={entry.id}
                  title={cleanLine}
                  className={
                    entry.severity === "caveat"
                      ? "viz-info-line viz-caveat"
                      : "viz-info-line"
                  }
                  data-severity={entry.severity}
                >
                  {cleanLine}
                </li>
              );
            })}
          </ul>
          {details && details.length > 0 && (
            <details
              className="viz-info-details"
              data-testid={`pane-info-details-${paneId}`}
            >
              <summary>Full input details</summary>
              {details.map((section) => (
                <div key={section.id} className="viz-info-detail-group">
                  <strong>{section.heading}</strong>
                  <ul>
                    {section.lines.map((line, idx) => (
                      <li key={`${section.id}-${String(idx)}`}>{line}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </details>
          )}
        </div>
      )}
    </div>
  );
}
