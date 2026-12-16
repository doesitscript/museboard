import { array } from "../api-decode";
import { marker } from "../capture-decode";
import type {
  AnalysisAlgorithm,
  AnalysisPayload,
  AnalysisReportIndex,
  AnalysisResultSchema,
  AnalysisRunResult,
  SpikeAnalysisPayload,
  SpikeCandidate,
  SpikeDemo,
} from "./analysis-types";

function invalid(): never {
  throw new Error("Invalid stored-session analysis response");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function record(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : invalid();
}

function text(value: unknown): string {
  return typeof value === "string" && value.length > 0 ? value : invalid();
}

function date(value: unknown): string {
  const parsed = text(value);
  return Number.isFinite(Date.parse(parsed)) ? parsed : invalid();
}

function numeric(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value)
    ? value
    : invalid();
}

export function algorithm(value: unknown): AnalysisAlgorithm {
  const item = record(value);
  if (item.status !== "ready" && item.status !== "implementation_pending")
    return invalid();
  return {
    id: text(item.id),
    version: text(item.version),
    name: text(item.name),
    result_schema: text(item.result_schema),
    status: item.status,
    description: text(item.description),
  };
}

export function reportIndex(value: unknown): AnalysisReportIndex {
  const item = record(value);
  const sampleCount = item.sample_count;
  if (
    typeof sampleCount !== "number" ||
    !Number.isSafeInteger(sampleCount) ||
    sampleCount < 0
  )
    return invalid();
  return {
    id: text(item.id),
    capture_id: text(item.capture_id),
    algorithm_id: text(item.algorithm_id),
    algorithm_version: text(item.algorithm_version),
    created_at: date(item.created_at),
    sample_count: sampleCount,
  };
}

function candidate(value: unknown): SpikeCandidate {
  const item = record(value);
  return {
    channel: text(item.channel),
    elapsed_seconds: numeric(item.elapsed_seconds),
    amplitude: numeric(item.amplitude),
  };
}

function spikePayload(value: unknown): SpikeAnalysisPayload {
  const item = record(value);
  const status = item.status;
  if (status !== "implementation_pending" && status !== "complete")
    return invalid();
  return {
    status,
    message: text(item.message),
    candidates: array(item.candidates, candidate),
  };
}

const payloadDecoders: Record<
  AnalysisResultSchema,
  (value: unknown) => AnalysisPayload
> = {
  blink_spike_candidates_v1: spikePayload,
};

export function supportsResultSchema(
  value: string,
): value is AnalysisResultSchema {
  return value === "blink_spike_candidates_v1";
}

export function result(value: unknown): AnalysisRunResult {
  const item = record(value);
  const captureStatus = item.capture_status;
  const sampleCount = item.sample_count;
  const resultSchema = item.result_schema;
  const sourceHash = text(item.source_sha256);
  const markerHash = text(item.marker_snapshot_sha256);
  if (
    (captureStatus !== "stopped" &&
      captureStatus !== "failed" &&
      captureStatus !== "interrupted") ||
    typeof sampleCount !== "number" ||
    !Number.isSafeInteger(sampleCount) ||
    sampleCount < 0 ||
    typeof resultSchema !== "string" ||
    !supportsResultSchema(resultSchema) ||
    !/^[a-f0-9]{64}$/.test(sourceHash) ||
    !/^[a-f0-9]{64}$/.test(markerHash)
  )
    return invalid();
  const captureId = text(item.capture_id);
  const markerSnapshot = array(item.marker_snapshot, marker);
  if (markerSnapshot.some((entry) => entry.capture_id !== captureId))
    return invalid();
  return {
    id: text(item.id),
    created_at: date(item.created_at),
    capture_id: captureId,
    capture_status: captureStatus,
    sample_count: sampleCount,
    algorithm_id: text(item.algorithm_id),
    algorithm_version: text(item.algorithm_version),
    result_schema: resultSchema,
    source_sha256: sourceHash,
    marker_snapshot_sha256: markerHash,
    marker_snapshot: markerSnapshot,
    warnings: array(item.warnings, text),
    result: decodePayload(resultSchema, item.result),
  };
}

function decodePayload(
  schema: AnalysisResultSchema,
  value: unknown,
): AnalysisPayload {
  return payloadDecoders[schema](value);
}

/** Explicit, bounded synthetic contract; never decoded as a stored capture. */
export function spikeDemo(value: unknown): SpikeDemo {
  const item = record(value);
  const samples = array(item.samples, numeric);
  const candidates = array(item.candidates, candidate);
  if (
    item.source !== "synthetic" ||
    item.sample_rate_hz !== 1000 ||
    item.injected_spikes !== 3 ||
    item.threshold !== 150 ||
    samples.length !== 3000 ||
    candidates.length > 1000 ||
    candidates.some(
      (peak) =>
        peak.channel !== "synthetic" ||
        peak.elapsed_seconds < 0 ||
        peak.elapsed_seconds >= 3,
    )
  ) {
    return invalid();
  }
  return {
    source: "synthetic",
    sample_rate_hz: 1000,
    injected_spikes: 3,
    threshold: 150,
    samples,
    candidates,
  };
}
