/**
 * Activity capture: validate the HTTP response contract before UI use; first-party code.
 * Related: capture-types.ts, api.ts and backend/capture/models.py.
 * Origins/run/replacement map: docs/CAPABILITY-MAP.md#activity-capture.
 */
/** Validate recording metadata before it reaches dashboard controls. */
import { array } from "./api-decode";
import type {
  Capture,
  Marker,
  MarkerRevision,
  SignalContext,
} from "./capture-types";

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function record(value: unknown): Record<string, unknown> {
  if (!object(value)) throw new Error("Invalid recording response");
  return value;
}
function text(value: unknown): string {
  if (typeof value !== "string") throw new Error("Invalid recording response");
  return value;
}
function nullable(value: unknown): string | null {
  return value === null ? null : text(value);
}
function number(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0)
    throw new Error("Invalid recording response");
  return value;
}
function date(value: unknown): string {
  const result = text(value);
  if (!Number.isFinite(Date.parse(result)))
    throw new Error("Invalid recording response");
  return result;
}
function context(value: unknown): SignalContext {
  if (value === undefined || value === "unverified") return "unverified";
  if (value === "nearby_saved_eeg" || value === "no_nearby_saved_eeg")
    return value;
  throw new Error("Invalid marker signal context");
}
export function capture(value: unknown): Capture {
  const v = record(value);
  const status = v.status;
  const mode = v.mode ?? "continuous";
  if (mode !== "continuous" && mode !== "range")
    throw new Error("Invalid recording response");
  if (
    v.schema_version !== 1 ||
    (status !== "recording" &&
      status !== "stopped" &&
      status !== "failed" &&
      status !== "interrupted")
  )
    throw new Error("Invalid recording response");
  return {
    schema_version: 1,
    mode,
    id: text(v.id),
    run_id: text(v.run_id),
    sdk_version: text(v.sdk_version),
    transport: nullable(v.transport),
    transport_version: nullable(v.transport_version),
    source_hash: text(v.source_hash),
    started_at: date(v.started_at),
    ended_at: v.ended_at === null ? null : date(v.ended_at),
    status,
    elapsed_seconds: number(v.elapsed_seconds),
    sample_count: number(v.sample_count),
    message: nullable(v.message),
  };
}
function revision(value: unknown): MarkerRevision {
  const v = record(value);
  return {
    signal_context: context(v.signal_context),
    label: text(v.label),
    ...(v.tags === undefined ? {} : { tags: array(v.tags, text) }),
    at_seconds: number(v.at_seconds),
    changed_at: date(v.changed_at),
  };
}
export function marker(value: unknown): Marker {
  const v = record(value);
  if (v.kind !== "point" && v.kind !== "range_start" && v.kind !== "range_end")
    throw new Error("Invalid recording response");
  return {
    id: text(v.id),
    capture_id: text(v.capture_id),
    kind: v.kind,
    signal_context: context(v.signal_context),
    label: text(v.label),
    ...(v.tags === undefined ? {} : { tags: array(v.tags, text) }),
    at_seconds: number(v.at_seconds),
    original_at_seconds: number(v.original_at_seconds),
    clicked_at: v.clicked_at === null ? null : date(v.clicked_at),
    received_at: date(v.received_at),
    range_id: nullable(v.range_id),
    revision: number(v.revision),
    history: array(v.history, revision),
  };
}
