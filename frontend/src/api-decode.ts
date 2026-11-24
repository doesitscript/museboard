/** Runtime validation: network data is unknown until its contract is checked. */
import type { Device, LabCaseView, NativeEvent, Run } from "./api";

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function strings(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every((item: unknown) => typeof item === "string")
  );
}
function numbers(value: unknown): value is number[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item: unknown) => typeof item === "number" && Number.isFinite(item),
    )
  );
}
function invalid(): never {
  throw new Error("Invalid backend response");
}
function nonNegativeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}
function nullableString(value: unknown): value is string | null {
  return value === null || typeof value === "string";
}
export function array<T>(value: unknown, decode: (item: unknown) => T): T[] {
  if (!Array.isArray(value)) return invalid();
  return value.map((item: unknown) => decode(item));
}
export function lab(value: unknown): LabCaseView {
  if (
    !object(value) ||
    typeof value.id !== "string" ||
    typeof value.sdk_version !== "string" ||
    typeof value.minimum_macos !== "string" ||
    !object(value.preflight) ||
    !object(value.acquisition)
  )
    return invalid();
  const p = readiness(value.preflight);
  const a = readiness(value.acquisition);
  return {
    id: value.id,
    sdk_version: value.sdk_version,
    minimum_macos: value.minimum_macos,
    preflight: p,
    acquisition: { ...a, ...acquisitionMetadata(value.acquisition) },
  };
}
function readiness(value: Record<string, unknown>): LabCaseView["preflight"] {
  if (
    (value.status !== "ready" && value.status !== "blocked") ||
    !strings(value.reasons)
  )
    return invalid();
  return { status: value.status, reasons: value.reasons };
}
function acquisitionMetadata(value: Record<string, unknown>) {
  const transport = optionalString(value.transport);
  const transport_version = optionalNullableString(value.transport_version);
  if (value.notes !== undefined && !strings(value.notes)) return invalid();
  return {
    ...(transport === undefined ? {} : { transport }),
    ...(transport_version === undefined ? {} : { transport_version }),
    ...(strings(value.notes) ? { notes: value.notes } : {}),
  };
}
function optionalString(value: unknown): string | undefined {
  if (value === undefined || typeof value === "string") return value;
  return invalid();
}
function optionalNullableString(value: unknown): string | null | undefined {
  return value === null ? null : optionalString(value);
}

export function device(value: unknown): Device {
  if (
    !object(value) ||
    typeof value.id !== "string" ||
    typeof value.name !== "string"
  )
    return invalid();
  return { id: value.id, name: value.name };
}
export function run(value: unknown): Run {
  if (
    !object(value) ||
    typeof value.id !== "string" ||
    typeof value.case_id !== "string" ||
    typeof value.sdk_version !== "string" ||
    (value.kind !== "session" && value.kind !== "build") ||
    !nonNegativeInteger(value.packet_count) ||
    !nullableString(value.message) ||
    !nullableString(value.artifact_path)
  )
    return invalid();
  const transport = optionalNullableString(value.transport);
  const transport_version = optionalNullableString(value.transport_version);
  return {
    id: value.id,
    case_id: value.case_id,
    sdk_version: value.sdk_version,
    kind: value.kind,
    status: runStatus(value.status),
    packet_count: value.packet_count,
    message: value.message,
    artifact_path: value.artifact_path,
    ...runTiming(value),
    ...(transport === undefined ? {} : { transport }),
    ...(transport_version === undefined ? {} : { transport_version }),
  };
}
function runTiming(
  value: Record<string, unknown>,
): Pick<Run, "started_at" | "ended_at"> {
  const started_at = optionalDate(value.started_at);
  const ended_at = optionalDate(value.ended_at);
  if (started_at === null) return invalid();
  return {
    ...(started_at === undefined ? {} : { started_at }),
    ...(ended_at === undefined ? {} : { ended_at }),
  };
}
function optionalDate(value: unknown): string | null | undefined {
  if (value === undefined || value === null) return value;
  if (
    typeof value === "string" &&
    value.includes("T") &&
    Number.isFinite(Date.parse(value))
  )
    return value;
  return invalid();
}
function runStatus(status: unknown): Run["status"] {
  switch (status) {
    case "queued":
    case "running":
    case "passed":
    case "failed":
    case "blocked":
    case "cancelled":
      return status;
    default:
      return invalid();
  }
}
export function backendError(value: unknown): string | null {
  return object(value) && typeof value.detail === "string"
    ? value.detail
    : null;
}
export function prepared(value: unknown): string {
  if (!object(value) || typeof value.root !== "string") return invalid();
  return "Prepared verified SDK inputs";
}
export function event(value: unknown): NativeEvent {
  if (
    !object(value) ||
    value.schema_version !== 1 ||
    typeof value.sdk_version !== "string" ||
    !nonNegativeInteger(value.sequence)
  )
    return invalid();
  const base = { sdk_version: value.sdk_version, sequence: value.sequence };
  if (
    value.type === "connection" &&
    (value.state === "scanning" ||
      value.state === "connecting" ||
      value.state === "connected" ||
      value.state === "disconnected")
  )
    return { ...base, type: "connection", state: value.state };
  if (
    (value.type === "log" || value.type === "error") &&
    typeof value.message === "string"
  )
    return { ...base, type: value.type, message: value.message };
  if (value.type === "devices")
    return { ...base, type: "devices", devices: array(value.devices, device) };
  if (value.type === "eeg") return { ...base, type: "eeg", ...eeg(value) };
  return invalid();
}

function eeg(value: Record<string, unknown>) {
  const { timestamp_us, channels, values } = value;
  if (
    !nonNegativeInteger(timestamp_us) ||
    !strings(channels) ||
    !numbers(values) ||
    channels.length === 0 ||
    channels.length !== values.length ||
    new Set(channels).size !== channels.length
  )
    return invalid();
  return {
    timestamp_us,
    channels,
    values,
    timestamp_source: clockSource(value.timestamp_source),
  };
}

function clockSource(value: unknown): "sdk-source" | "sample-relative" {
  if (value === undefined || value === "sdk-source") return "sdk-source";
  if (value === "sample-relative") return value;
  return invalid();
}
