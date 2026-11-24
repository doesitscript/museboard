/** First-party status for saved observations, not the next-marker draft preset.
 * Source: user-requested dashboard visibility; docs/dashboard/SESSION-STATUS.md.
 * Consumes existing capture polling; adds no recording or backend lifecycle action.
 */
import type { RecordingStatus } from "../session-status";
import { openActivityRange, savedLabels } from "./marker-summary";

export default function SavedObservationStatus({
  recording,
}: Readonly<{ recording: RecordingStatus | null }>) {
  if (!recording?.ready || !recording.markers) return null;
  const opened = openActivityRange(recording.markers);
  const points = recording.markers.filter((m) => m.kind === "point");
  const latest = points.at(-1);
  let prefix = "Active saved range";
  if (recording.status !== "recording")
    prefix = "Unfinished range in stopped recording";
  if (recording.error) prefix = "Last confirmed range";
  return (
    <div role="status" aria-label="Saved observation status">
      <p>
        {opened
          ? `${prefix}: ${savedLabels(opened)} · started at ${opened.at_seconds.toFixed(3)} s`
          : "No open activity range. Preset selections are prepared for your next marker."}
      </p>
      <p>
        Saved point markers: {points.length}
        {latest &&
          ` · Latest saved: ${savedLabels(latest)} at ${latest.at_seconds.toFixed(3)} s`}
      </p>
    </div>
  );
}
