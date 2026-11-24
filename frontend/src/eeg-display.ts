/** First-party live preview geometry, not scientific preprocessing.
 * Related: EegPanel.tsx and docs/dashboard/DESIGN-REVIEW.md. No upstream code copied.
 * Center/gain affect SVG coordinates only; acquisition, capture and analysis stay separate.
 */
import type { NativeEvent } from "./api";

export type EegFrame = Extract<NativeEvent, { type: "eeg" }>;
export type DisplayMode = "centered" | "original";
interface Point {
  x: number;
  y: number;
}

export function displayTrace(
  samples: readonly EegFrame[],
  channel: string,
  mode: DisplayMode,
  halfRange: number,
) {
  const readings = samples.map((sample) => {
    const index = sample.channels.indexOf(channel);
    const value = index < 0 ? undefined : sample.values[index];
    return typeof value === "number" && Number.isFinite(value) ? value : null;
  });
  const finite = readings.filter((value) => value !== null);
  // Halving before addition avoids overflow at opposite finite numeric extremes.
  const center =
    mode === "centered" && finite.length
      ? Math.min(...finite) / 2 + Math.max(...finite) / 2
      : 0;
  const segments: Point[][] = [];
  let current: Point[] = [];
  let clipped = 0;
  let missing = 0;
  for (const [position, value] of readings.entries()) {
    if (value === null) {
      missing += 1;
      current = [];
      continue;
    }
    const displacement = value - center;
    if (Math.abs(displacement) > halfRange) clipped += 1;
    if (!current.length) segments.push(current);
    current.push({
      x: position * 4,
      y: 70 - Math.max(-1, Math.min(1, displacement / halfRange)) * 60,
    });
  }
  return {
    center,
    clipped,
    missing,
    segments,
    latest: readings.at(-1) ?? null,
  };
}
