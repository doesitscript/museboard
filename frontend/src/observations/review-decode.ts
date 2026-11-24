/** First-party HTTP response validation for the bounded backend/analysis report. */
import { array } from "../api-decode";
import { marker } from "../capture-decode";
import type {
  ChannelReview,
  Review,
  ReviewIndex,
  TimePoint,
} from "./review-types";

export function invalidReview(): never {
  throw new Error("Invalid observation review response");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function record(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : invalidReview();
}

function text(value: unknown): string {
  return typeof value === "string" && value.length > 0
    ? value
    : invalidReview();
}

function date(value: unknown): string {
  const result = text(value);
  return result.includes("T") && Number.isFinite(Date.parse(result))
    ? result
    : invalidReview();
}

function numeric(value: unknown, min = -Infinity, max = Infinity): number {
  return typeof value === "number" &&
    Number.isFinite(value) &&
    value >= min &&
    value <= max
    ? value
    : invalidReview();
}

function count(value: unknown, max = Number.MAX_SAFE_INTEGER): number {
  const number = numeric(value, 0, max);
  return Number.isSafeInteger(number) ? number : invalidReview();
}

function boundedArray<T>(
  value: unknown,
  limit: number,
  decode: (item: unknown) => T,
): T[] {
  if (!Array.isArray(value) || value.length > limit) return invalidReview();
  return array(value, decode);
}

function strings(value: unknown): string[] {
  if (!Array.isArray(value)) return invalidReview();
  return array(value, text);
}

function pair(value: unknown, low: number, high: number): boolean {
  const band = boundedArray(value, 2, numeric);
  return band[0] === low && band[1] === high;
}

function timePoint(value: unknown, min?: number, max?: number): TimePoint {
  const item = record(value);
  return {
    seconds: numeric(item.seconds, 0),
    value: numeric(item.value, min, max),
  };
}

function channel(value: unknown): ChannelReview {
  const item = record(value);
  const status = item.status;
  if (status !== "valid" && status !== "insufficient_data" && status !== "flat")
    return invalidReview();
  const alpha =
    item.alpha_relative === null ? null : numeric(item.alpha_relative, 0, 1);
  const peak = item.peak_hz === null ? null : numeric(item.peak_hz, 1, 40);
  const validWindows = count(item.valid_windows, 2000);
  if (
    status === "valid"
      ? alpha === null || peak === null || validWindows === 0
      : alpha !== null || peak !== null || validWindows !== 0
  )
    return invalidReview();
  return {
    name: text(item.name),
    status,
    valid_windows: validWindows,
    excluded_windows: count(item.excluded_windows),
    alpha_relative: alpha,
    peak_hz: peak,
    waveform: boundedArray(item.waveform, 1024, (point) => timePoint(point)),
    spectrum: boundedArray(item.spectrum, 200, (point) => {
      const bin = record(point);
      return {
        frequency_hz: numeric(bin.frequency_hz, 0, 40),
        power: numeric(bin.power, 0),
      };
    }),
    alpha_windows: boundedArray(item.alpha_windows, 2000, (point) =>
      timePoint(point, 0, 1),
    ),
  };
}

export function reviewIndex(value: unknown): ReviewIndex {
  const item = record(value);
  if (item.algorithm_version !== "activity_summary_v1") return invalidReview();
  return {
    id: text(item.id),
    capture_id: text(item.capture_id),
    range_id: item.range_id === null ? null : text(item.range_id),
    created_at: date(item.created_at),
    labels: strings(item.labels),
    sample_count: count(item.sample_count, 1_000_000),
    algorithm_version: item.algorithm_version,
  };
}

export function review(value: unknown): Review {
  const item = record(value);
  const source_sha256 = text(item.source_sha256);
  if (!/^[a-f0-9]{64}$/.test(source_sha256)) return invalidReview();
  if (
    item.schema_version !== 1 ||
    (item.capture_status !== "stopped" &&
      item.capture_status !== "failed" &&
      item.capture_status !== "interrupted") ||
    item.sample_rate_hz !== 256 ||
    item.window_samples !== 1024 ||
    item.step_samples !== 512 ||
    !pair(item.alpha_band_hz, 8, 13) ||
    !pair(item.normalization_band_hz, 1, 40)
  )
    return invalidReview();
  const index = reviewIndex(item);
  const markers = array(item.markers, marker);
  const channels = boundedArray(item.channels, 4, channel);
  if (
    markers.some((entry) => entry.capture_id !== index.capture_id) ||
    new Set(channels.map((entry) => entry.name)).size !== channels.length
  )
    return invalidReview();
  return {
    ...index,
    schema_version: item.schema_version,
    capture_status: item.capture_status,
    source_sha256,
    sample_rate_hz: item.sample_rate_hz,
    window_samples: item.window_samples,
    step_samples: item.step_samples,
    alpha_band_hz: [8, 13],
    normalization_band_hz: [1, 40],
    markers,
    warnings: strings(item.warnings),
    channels,
  };
}
