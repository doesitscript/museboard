import * as decode from "./api-decode";

const API_ROOT = "/api";
const SESSIONS = "/sessions";

/** Typed boundary shared with the local backend. */
export interface LabCaseView {
  id: string;
  sdk_version: string;
  minimum_macos: string;
  preflight: { status: "ready" | "blocked"; reasons: string[] };
  acquisition: {
    status: "ready" | "blocked";
    reasons: string[];
    transport?: string;
    transport_version?: string | null;
    notes?: string[];
  };
}
export interface Device {
  id: string;
  name: string;
}
export interface Run {
  id: string;
  case_id: string;
  sdk_version: string;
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
export interface LabApi {
  catalog(): Promise<LabCaseView[]>;
  scan(caseId: string): Promise<Device[]>;
  start(caseId: string, deviceId: string): Promise<Run>;
  stop(runId: string): Promise<Run>;
  runs(): Promise<Run[]>;
  prepare(caseId: string): Promise<string>;
  build(caseId: string): Promise<Run>;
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

export function createHTTPApi(
  fetcher: typeof fetch = fetch,
  socketFactory: (url: string) => EventSocket = (url) => new WebSocket(url),
): LabApi {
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
    if (!response.ok)
      throw new Error(
        decode.backendError(value) ??
          `Backend returned HTTP ${String(response.status)}`,
      );
    return value;
  }
  const casePath = (id: string) => `/labs/${encodeURIComponent(id)}`;
  const sessionPath = (id: string) => `${SESSIONS}/${encodeURIComponent(id)}`;
  return {
    catalog: async () => decode.array(await request("/labs"), decode.lab),
    scan: async (id) =>
      decode.array(
        await request(`${casePath(id)}/scan`, "POST"),
        decode.device,
      ),
    start: async (caseId, deviceId) =>
      decode.run(
        await request(SESSIONS, "POST", {
          case_id: caseId,
          device_id: deviceId,
        }),
      ),
    stop: async (id) =>
      decode.run(await request(`${sessionPath(id)}/stop`, "POST")),
    runs: async () => decode.array(await request("/runs"), decode.run),
    prepare: async (id) =>
      decode.prepared(await request(`${casePath(id)}/prepare`, "POST")),
    build: async (id) =>
      decode.run(await request(`${casePath(id)}/build`, "POST")),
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
