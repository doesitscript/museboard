import { describe, expect, it, vi } from "vitest";
import { createHTTPApi, type EventSocket } from "./api";

function response(value: unknown, status = 200) {
  return new Response(JSON.stringify(value), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
const run = {
  id: "r1",
  sdk_version: "0.1.8",
  kind: "session",
  status: "passed",
  packet_count: 2,
  message: null,
  artifact_path: null,
  transport: "openmuse",
  transport_version: "0.1.8",
};

describe("backend transport", () => {
  it("decodes runtime readiness without inventing availability", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      response({
        status: "blocked",
        reasons: ["OpenMuse dependency missing"],
        transport: "openmuse",
        transport_version: null,
        notes: [],
      }),
    );
    const status = await createHTTPApi(fetcher).runtime();
    expect(status.status).toBe("blocked");
    expect(status.reasons).toEqual(["OpenMuse dependency missing"]);
  });
  it("reports structured backend errors", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        response({ detail: "Native helper unavailable" }, 409),
      );
    await expect(createHTTPApi(fetcher).scan()).rejects.toThrow(
      "Native helper unavailable",
    );
  });
  it("preserves the HTTP status for non-JSON error responses", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        new Response("Internal Server Error", { status: 500 }),
      );
    await expect(createHTTPApi(fetcher).runtime()).rejects.toThrow(
      "Backend returned HTTP 500",
    );
  });
  it("sends explicit device selection and decodes session results", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockImplementation(() => Promise.resolve(response(run)));
    const api = createHTTPApi(fetcher);
    expect((await api.start("ms-03")).id).toBe("r1");
    expect(fetcher.mock.calls[0]?.[1]?.body).toBe(
      JSON.stringify({ device_id: "ms-03" }),
    );
    expect((await api.stop("r1")).status).toBe("passed");
  });
  it("decodes devices and stored history including legacy case_id rows", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(response([{ id: "ms-03", name: "Muse" }]))
      .mockResolvedValueOnce(
        response([{ ...run, case_id: "macos-8.0.5", sdk_version: "8.0.5" }]),
      );
    const api = createHTTPApi(fetcher);
    expect(await api.scan()).toEqual([{ id: "ms-03", name: "Muse" }]);
    const history = await api.runs();
    expect(history[0]?.packet_count).toBe(2);
    expect(history[0]?.case_id).toBe("macos-8.0.5");
  });
  it("rejects malformed data at the HTTP boundary", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValue(response({ wrong: "shape" }));
    await expect(createHTTPApi(fetcher).runtime()).rejects.toThrow("Invalid");
  });
});

describe("native WebSocket transport", () => {
  it("decodes native frames, reports invalid frames and removes handlers on cleanup", () => {
    const socket: EventSocket = {
      onmessage: null,
      onerror: null,
      onclose: null,
      close: vi.fn(),
    };
    const factory = vi.fn(() => socket);
    const api = createHTTPApi(vi.fn<typeof fetch>(), factory);
    const receive = vi.fn();
    const error = vi.fn();
    const end = vi.fn();
    const cleanup = api.subscribe("run/1", receive, error, end);
    expect(factory.mock.calls).toEqual([
      [expect.stringMatching(/^ws:\/\/.*\/api\/sessions\/run%2F1\/events$/)],
    ]);

    const base = { schema_version: 1, sequence: 0, sdk_version: "0.1.8" };
    const eeg = {
      type: "eeg",
      timestamp_us: 7,
      channels: ["TP9"],
      values: [23.5],
    };
    function frame(payload: unknown) {
      socket.onmessage?.(
        new MessageEvent("message", { data: JSON.stringify(payload) }),
      );
    }
    frame({ ...base, ...eeg });
    frame({ ...base, type: "connection", state: "connected" });
    frame({ ...base, type: "devices", devices: [{ id: "a", name: "A" }] });
    frame({ ...base, type: "log", message: "Connected" });
    frame({ ...base, ...eeg, channels: ["TP9", "TP9"], values: [23, 24] });
    frame({ ...base, ...eeg, sequence: -1 });
    frame({ ...base, ...eeg, schema_version: 2 });
    expect(receive).toHaveBeenCalledTimes(4);
    expect(receive).toHaveBeenNthCalledWith(1, {
      ...eeg,
      timestamp_source: "sdk-source",
      sequence: 0,
      sdk_version: "0.1.8",
    });
    expect(error).toHaveBeenCalledTimes(3);
    expect(error).toHaveBeenLastCalledWith("Invalid backend response");
    socket.onmessage?.(new MessageEvent("message", { data: new Uint8Array() }));
    expect(error).toHaveBeenLastCalledWith("Invalid native stream frame");
    socket.onerror?.(new Event("error"));
    expect(error).toHaveBeenLastCalledWith(
      "The native event connection failed",
    );
    socket.onclose?.(new CloseEvent("close", { code: 1000 }));
    expect(end).toHaveBeenCalledOnce();

    cleanup();
    expect(socket).toMatchObject({
      onmessage: null,
      onerror: null,
      onclose: null,
    });
    expect(socket.close).toHaveBeenCalledOnce();
  });
});
