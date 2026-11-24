/** First-party saved-marker summary shared by controls and sticky status.
 * Related: SavedObservationStatus, useCaptureController and capture marker polling.
 * Uses persisted metadata only; changing draft presets does not change this summary.
 */
import type { Marker } from "../capture-types";
export function openActivityRange(
  markers: readonly Marker[],
): Marker | undefined {
  const ended = new Set(
    markers.filter((m) => m.kind === "range_end").map((m) => m.range_id),
  );
  return markers.find(
    (m) => m.kind === "range_start" && !ended.has(m.range_id),
  );
}
export function savedLabels(marker: Marker): string {
  return [...new Set([marker.label, ...(marker.tags ?? [])])].join(" · ");
}
