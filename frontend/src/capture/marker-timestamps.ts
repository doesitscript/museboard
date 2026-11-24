/** Marker offsets are positions, never expected durations. Related useCaptureController. */
import type { Capture, MarkerKind } from "../capture-types";
export function markerOffset({
  kind,
  recording,
  autoStart,
  time,
}: Readonly<{
  kind: MarkerKind;
  recording: Capture;
  autoStart: boolean;
  time: string;
}>): number | undefined {
  if (autoStart) return 0;
  if (time.trim()) return Number(time);
  if (kind === "range_end" && recording.status !== "recording")
    return recording.elapsed_seconds;
  return undefined;
}
