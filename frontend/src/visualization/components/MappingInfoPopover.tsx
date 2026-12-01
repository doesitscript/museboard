/**
 * Hover + click ⓘ driver mapping popover (UD-01a).
 *
 * Strictly 1 concise line per item; RED styling for severity === "caveat".
 */

import { useState } from "react";
import type { DriverMappingEntry } from "../contracts";

interface MappingInfoPopoverProps {
  readonly paneId: string;
  readonly entries: readonly DriverMappingEntry[];
}

export function MappingInfoPopover({
  paneId,
  entries,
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
        </div>
      )}
    </div>
  );
}
