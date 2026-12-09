/**
 * Shared first-party HTTP/WebSocket boundary: acquisition, runtime status and activity capture.
 * Capture methods use capture-types/capture-decode and backend/capture/api.py.
 * Related modules, origins and replacement boundaries: docs/CAPABILITY-MAP.md.
 */
import * as decode from "./api-decode";
import * as captureDecode from "./capture-decode";
import type { CaptureApi } from "./capture-types";
import { createReviewApi } from "./observations/review-api";
import { createAnalysisApi } from "./analysis/analysis-api";
import type { AnalysisApi } from "./analysis/analysis-types";
import type { VisualizationApi } from "./visualization/contracts";
import {
  decodeExperimentRecord,
  decodeExperimentSummary,
  decodeStreamEnvelope,
} from "./visualization/decode";
import {
  decodeAcquireLeaseReply,
  decodeCreateReplayReply,
  decodeCreateTransformReply,
  decodeTransformDescriptors,
  decodeUpdateReplayReply,
  decodeVisualizationSources,
  decodeVisualizationStatus,
} from "./visualization/decode-api";

const API_ROOT = "/api";
const SESSIONS = "/sessions";

/** Typed boundary shared with the local backend. */
export interface RuntimeView {
  status: "ready" | "blocked";
  reasons: string[];
  transport: string;
  transport_version?: string | null;
  notes?: string[];
}
export interface Device {
  id: string;
  name: string;
}
export interface Run {
  id: string;
  sdk_version: string;
  case_id?: string | null;
  kind: "session" | "build";
  status: "queued" | "running" | "passed" | "failed" | "blocked" | "cancelled";
  packet_count: number;
  message: string | null;
  artifact_path: string | null;
  transport?: string | null;
  transport_version?: string | null;
  started_at?: string;
  ended_at?: string | null;
}
export type NativeEvent =
  | { type: "connection"; state: string; sequence: number; sdk_version: string }
  | {
      type: "eeg";
      sequence: number;
      sdk_version: string;
      timestamp_us: number;
      timestamp_source?: "sdk-source" | "sample-relative";
      channels: string[];
      values: number[];
    }
  | {
      type: "log" | "error";
      sequence: number;
      sdk_version: string;
      message: string;
    }
  | {
      type: "devices";
      sequence: number;
      sdk_version: string;
      devices: Device[];
    };
export interface AcquisitionApi {
  capture?: CaptureApi;
  analysis?: AnalysisApi;
  visualization?: VisualizationApi;
  currentSession?: () => Promise<Run | null>;
  runtime(): Promise<RuntimeView>;
  scan(): Promise<Device[]>;
  start(deviceId: string): Promise<Run>;
  stop(runId: string): Promise<Run>;
  runs(): Promise<Run[]>;
  subscribe(
    runId: string,
    onEvent: (event: NativeEvent) => void,
    onError: (message: string) => void,
    onEnd: () => void,
  ): () => void;
}

export interface EventSocket {
  onmessage: ((event: MessageEvent<unknown>) => void) | null;
  onerror: ((event: Event) => void) | null;
  onclose: ((event: CloseEvent) => void) | null;
  close: () => void;
}

export class ApiHttpError extends Error {
  readonly status: number;
  readonly code: string | null;

  constructor(message: string, status: number, code: string | null = null) {
    super(message);
    this.name = "ApiHttpError";
    this.status = status;
    this.code = code;
  }
}

function extractApiErrorInfo(
  value: unknown,
  status: number,
): { readonly message: string; readonly code: string | null } {
  const fromDecode = decode.backendError(value);
  let code: string | null = null;
  let detailMsg = fromDecode;
  if (typeof value === "object" && value !== null) {
    const record = value as Record<string, unknown>;
    if (typeof record.code === "string" && record.code.length > 0) {
      code = record.code;
    }
    if (!detailMsg && Array.isArray(record.detail)) {
      const msgs = record.detail
        .map((item) =>
          typeof item === "object" &&
          item !== null &&
          typeof (item as Record<string, unknown>).msg === "string"
            ? String((item as Record<string, unknown>).msg)
            : null,
        )
        .filter((s): s is string => s !== null);
      if (msgs.length > 0) detailMsg = msgs.join("; ");
    }
  }
  return {
    message: detailMsg ?? `Backend returned HTTP ${String(status)}`,
    code,
  };
}

type RequestFn = (
  path: string,
  method?: string,
  body?: object,
) => Promise<unknown>;

function createVisualizationHttpApi(
  request: RequestFn,
  socketFactory: (url: string) => EventSocket,
): VisualizationApi {
  const vizRoot = "/visualization";
  const vizExpPath = (id: string) =>
    `${vizRoot}/experiments/${encodeURIComponent(id)}`;
  return {
    status: async () =>
      decodeVisualizationStatus(await request(`${vizRoot}/status`)),
    sources: async () =>
      decodeVisualizationSources(await request(`${vizRoot}/sources`)),
    listTransforms: async () =>
      decodeTransformDescriptors(await request(`${vizRoot}/transforms`)),
    acquireLease: async (body) =>
      decodeAcquireLeaseReply(await request(`${vizRoot}/leases`, "POST", body)),
    createReplay: async (body) =>
      decodeCreateReplayReply(await request(`${vizRoot}/replay`, "POST", body)),
    updateReplay: async (id, body) =>
      decodeUpdateReplayReply(
        await request(
          `${vizRoot}/replay/${encodeURIComponent(id)}`,
          "PATCH",
          body,
        ),
      ),
    createTransformInstance: async (body) =>
      decodeCreateTransformReply(
        await request(`${vizRoot}/transforms/instances`, "POST", body),
      ),
    releaseLease: async (leaseId) => {
      await request(
        `${vizRoot}/leases/${encodeURIComponent(leaseId)}`,
        "DELETE",
      );
    },
    listExperiments: async () =>
      decode.array(
        await request(`${vizRoot}/experiments`),
        decodeExperimentSummary,
      ),
    createExperiment: async (spec) =>
      decodeExperimentRecord(
        await request(`${vizRoot}/experiments`, "POST", spec),
      ),
    getExperiment: async (id) =>
      decodeExperimentRecord(await request(vizExpPath(id))),
    updateExperiment: async (id, spec) =>
      decodeExperimentRecord(await request(vizExpPath(id), "PUT", spec)),
    duplicateExperiment: async (id, name) =>
      decodeExperimentRecord(
        await request(
          `${vizExpPath(id)}/duplicate`,
          "POST",
          name ? { name } : undefined,
        ),
      ),
    exportExperimentUrl: (id) => `${API_ROOT}${vizExpPath(id)}/export`,
    importExperiment: async (spec) =>
      decodeExperimentRecord(
        await request(`${vizRoot}/experiments/import`, "POST", spec),
      ),
    deleteExperiment: async (id) => {
      await request(vizExpPath(id), "DELETE");
    },
    subscribeStream: (streamOutputKey, leaseId, outputs, callbacks) => {
      const url = new URL(
        `${API_ROOT}${vizRoot}/ws/${encodeURIComponent(streamOutputKey)}`,
        window.location.origin,
      );
      url.protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      url.searchParams.set("lease_id", leaseId);
      if (outputs.length > 0) {
        url.searchParams.set("outputs", outputs.join(","));
      }
      const socket = socketFactory(url.toString());
      socket.onmessage = (message) => {
        try {
          if (typeof message.data !== "string") {
            throw new Error("Invalid visualization stream frame");
          }
          const parsed: unknown = JSON.parse(message.data);
          callbacks.onEnvelope(decodeStreamEnvelope(parsed));
        } catch (reason: unknown) {
          callbacks.onError(
            reason instanceof Error
              ? reason.message
              : "Invalid visualization stream frame",
          );
        }
      };
      socket.onerror = () => {
        callbacks.onError("Visualization stream connection failed");
      };
      socket.onclose = (event) => {
        callbacks.onClose({ code: event.code, reason: event.reason });
      };
      return () => {
        socket.onmessage = null;
        socket.onclose = null;
        socket.onerror = null;
        socket.close();
      };
    },
  };
}

export function createHTTPApi(
  fetcher: typeof fetch = fetch,
  socketFactory: (url: string) => EventSocket = (url) => new WebSocket(url),
): AcquisitionApi {
  async function request(
    path: string,
    method = "GET",
    body?: object,
  ): Promise<unknown> {
    const response = await fetcher(`${API_ROOT}${path}`, {
      method,
      ...(body
        ? {
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          }
        : {}),
    });
    const value: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const info = extractApiErrorInfo(value, response.status);
      throw new ApiHttpError(info.message, response.status, info.code);
    }
    return value;
  }
  const sessionPath = (id: string) => `${SESSIONS}/${encodeURIComponent(id)}`;
  const capturePath = (id: string) => `/captures/${encodeURIComponent(id)}`;
  const visualization = createVisualizationHttpApi(request, socketFactory);
  return {
    visualization,
    analysis: createAnalysisApi(request),
    currentSession: async () => {
      const current = await request(`${SESSIONS}/current`);
      return current === null ? null : decode.run(current);
    },
    capture: {
      reviews: createReviewApi(fetcher),
      list: async () =>
        decode.array(await request("/captures"), captureDecode.capture),
      get: async (id) => captureDecode.capture(await request(capturePath(id))),
      start: async (runId, mode = "continuous") =>
        captureDecode.capture(
          await request("/captures", "POST", { run_id: runId, mode }),
        ),
      stop: async (id) =>
        captureDecode.capture(await request(`${capturePath(id)}/stop`, "POST")),
      markers: async (id) =>
        decode.array(
          await request(`${capturePath(id)}/markers`),
          captureDecode.marker,
        ),
      addMarker: async (id, body) =>
        captureDecode.marker(
          await request(`${capturePath(id)}/markers`, "POST", body),
        ),
      editMarker: async (id, markerId, body) =>
        captureDecode.marker(
          await request(
            `${capturePath(id)}/markers/${encodeURIComponent(markerId)}`,
            "PATCH",
            body,
          ),
        ),
      exports: (id) => ({
        samples: `${API_ROOT}${capturePath(id)}/samples.csv`,
        markers: `${API_ROOT}${capturePath(id)}/markers.csv`,
        manifest: `${API_ROOT}${capturePath(id)}/manifest`,
      }),
      rangeExport: (id, rangeId) =>
        `${API_ROOT}${capturePath(id)}/ranges/${encodeURIComponent(rangeId)}.csv`,
    },
    runtime: async () => decode.runtime(await request("/runtime")),
    scan: async () =>
      decode.array(await request("/devices/scan", "POST"), decode.device),
    start: async (deviceId) =>
      decode.run(
        await request(SESSIONS, "POST", {
          device_id: deviceId,
        }),
      ),
    stop: async (id) =>
      decode.run(await request(`${sessionPath(id)}/stop`, "POST")),
    runs: async () => decode.array(await request("/runs"), decode.run),
    subscribe: (id, onEvent, onError, onEnd) => {
      const url = new URL(
        `${API_ROOT}${sessionPath(id)}/events`,
        window.location.origin,
      );
      url.protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const socket = socketFactory(url.toString());
      socket.onmessage = (message) => {
        try {
          if (typeof message.data !== "string")
            throw new Error("Invalid native stream frame");
          const value: unknown = JSON.parse(message.data);
          onEvent(decode.event(value));
        } catch (reason: unknown) {
          onError(
            reason instanceof Error ? reason.message : "Invalid native stream",
          );
        }
      };
      socket.onerror = () => {
        onError("The native event connection failed");
      };
      socket.onclose = onEnd;
      return () => {
        socket.onmessage = null;
        socket.onclose = null;
        socket.onerror = null;
        socket.close();
      };
    },
  };
}
