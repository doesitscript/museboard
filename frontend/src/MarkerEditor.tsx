/**
 * Activity capture: retrospective marker corrections and range exports; first-party UI.
 * Related: CaptureMarkers, capture-types.ts and backend/capture/api.py.
 * Contract/history preservation: docs/CAPABILITY-MAP.md#activity-capture.
 */
import { signalContextText } from "./capture/marker-display";
import { useState } from "react";
import type { Marker, MarkerUpdate } from "./capture-types";
import {
  observationTags,
  formatObservationTags,
} from "./observations/activities";

export default function MarkerEditor({
  marker,
  busy,
  save,
  rangeUrl,
}: Readonly<{
  marker: Marker;
  busy: boolean;
  save: (body: MarkerUpdate) => void;
  rangeUrl?: string;
}>) {
  const [label, setLabel] = useState(marker.label);
  const [tags, setTags] = useState(formatObservationTags(marker.tags ?? []));
  const [tagError, setTagError] = useState("");
  const [time, setTime] = useState(String(marker.at_seconds));
  return (
    <tr>
      <th scope="row">
        {marker.kind.replace("_", " ")}
        {marker.range_id && <small>range {marker.range_id.slice(0, 8)}</small>}
      </th>
      <td>
        <small>{signalContextText(marker.signal_context)}</small>
        <input
          aria-label={`Label for marker ${marker.id}`}
          value={label}
          maxLength={200}
          onChange={(event) => {
            setLabel(event.target.value);
          }}
        />
        <label>
          Additional labels for marker
          <input
            aria-label={`Additional labels for marker ${marker.id}`}
            value={tags}
            maxLength={2400}
            onChange={(event) => {
              setTags(event.target.value);
              setTagError("");
            }}
          />
        </label>
        {tagError && <p role="alert">{tagError}</p>}
      </td>
      <td>
        <input
          aria-label={`Time for marker ${marker.id}`}
          type="number"
          min="0"
          step="0.001"
          value={time}
          onChange={(event) => {
            setTime(event.target.value);
          }}
        />
      </td>
      <td>
        <button
          disabled={
            busy ||
            !label.trim() ||
            !time.trim() ||
            !Number.isFinite(Number(time)) ||
            Number(time) < 0
          }
          onClick={() => {
            try {
              const parsed = observationTags(tags);
              setTagError("");
              save({
                label,
                at_seconds: Number(time),
                ...(tags === formatObservationTags(marker.tags ?? [])
                  ? {}
                  : { tags: parsed }),
              });
            } catch (error) {
              setTagError(
                error instanceof Error
                  ? error.message
                  : "Invalid observation labels",
              );
            }
          }}
        >
          Save marker
        </button>
        <small>
          original {marker.original_at_seconds.toFixed(3)} s ·{" "}
          {String(marker.revision)} edits
        </small>
        {rangeUrl && (
          <a href={rangeUrl} download>
            Download range CSV
          </a>
        )}
      </td>
    </tr>
  );
}
