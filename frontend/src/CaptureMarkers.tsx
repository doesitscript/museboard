/**
 * Activity capture: marker list/editor composition; first-party UI.
 * Related: CapturePanel, MarkerEditor and backend/capture/models.py.
 * Origins/run/replacement map: docs/CAPABILITY-MAP.md#activity-capture.
 */
import MarkerEditor from "./MarkerEditor";
import type { Capture, Marker, MarkerUpdate } from "./capture-types";

export default function CaptureMarkers({
  capture,
  markers,
  busy,
  save,
  rangeExport,
}: Readonly<{
  capture: Capture | null;
  markers: Marker[];
  busy: boolean;
  save: (id: string, update: MarkerUpdate) => void;
  rangeExport: ((id: string, rangeId: string) => string) | undefined;
}>) {
  if (!markers.length) return null;
  return (
    <div className="table-container">
      <table aria-label="Recording markers">
        <thead>
          <tr>
            <th scope="col">Kind</th>
            <th scope="col">Label</th>
            <th scope="col">Time (s)</th>
            <th scope="col">Correction / export</th>
          </tr>
        </thead>
        <tbody>
          {[...markers]
            .sort((a, b) => a.at_seconds - b.at_seconds)
            .map((marker) => (
              <MarkerEditor
                key={`${marker.id}-${String(marker.revision)}`}
                marker={marker}
                busy={busy}
                rangeUrl={
                  capture &&
                  capture.status !== "recording" &&
                  marker.kind === "range_end" &&
                  marker.range_id
                    ? rangeExport?.(capture.id, marker.range_id)
                    : undefined
                }
                save={(body) => {
                  save(marker.id, body);
                }}
              />
            ))}
        </tbody>
      </table>
    </div>
  );
}
