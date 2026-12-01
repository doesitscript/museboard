// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { createHTTPApi, type EventSocket } from "../api";

describe("createHTTPApi visualization client", () => {
  it("routes all visualization REST and WebSocket operations through api.ts", async () => {
    const requests: { url: string; method: string }[] = [];
    const fakeFetch: typeof fetch = vi.fn(
      (input: RequestInfo | URL, init?: RequestInit) => {
        let url: string;
        if (typeof input === "string") {
          url = input;
        } else if (input instanceof URL) {
          url = input.toString();
        } else {
          url = input.url;
        }
        const method = init?.method ?? "GET";
        requests.push({ url, method });
        if (url.endsWith("/status")) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                enabled: true,
                live_run_id: null,
                capture_count: 1,
                active_leases: 0,
                active_replays: 0,
                active_transforms: 0,
              }),
              { status: 200 },
            ),
          );
        }
        if (url.endsWith("/experiments") && method === "GET") {
          return Promise.resolve(
            new Response(JSON.stringify([]), { status: 200 }),
          );
        }
        if (url.includes("/leases/") && method === "DELETE") {
          return Promise.resolve(new Response(null, { status: 204 }));
        }
        return Promise.resolve(
          new Response(
            JSON.stringify({
              id: "exp-1",
              createdAt: "2026-11-30T12:00:00Z",
              updatedAt: "2026-11-30T12:00:00Z",
              spec: null,
              missingCaptureIds: [],
              markerDriftWarnings: [],
              unsupportedSchemaVersion: false,
            }),
            { status: 200 },
          ),
        );
      },
    );

    let lastSocketUrl = "";
    const fakeSocket: EventSocket = {
      onmessage: null,
      onerror: null,
      onclose: null,
      close: vi.fn(),
    };
    const api = createHTTPApi(fakeFetch, (url) => {
      lastSocketUrl = url;
      return fakeSocket;
    });
    const viz = api.visualization;
    expect(viz).toBeDefined();
    if (!viz) return;

    const status = await viz.status();
    expect(status.enabled).toBe(true);
    expect(await viz.listExperiments()).toEqual([]);
    await viz.releaseLease("lease-1");
    expect(viz.exportExperimentUrl("exp-1")).toBe(
      "/api/visualization/experiments/exp-1/export",
    );

    const onEnvelope = vi.fn();
    const onError = vi.fn();
    const onClose = vi.fn();
    const unsub = viz.subscribeStream("live:run-1", "lease-1", ["raw"], {
      onEnvelope,
      onError,
      onClose,
    });
    expect(lastSocketUrl).toContain("/api/visualization/ws/live%3Arun-1");
    expect(lastSocketUrl).toContain("lease_id=lease-1");
    expect(lastSocketUrl).toContain("outputs=raw");

    fakeSocket.onmessage?.(
      new MessageEvent("message", {
        data: JSON.stringify({
          envelopeType: "end",
          streamOutputKey: "live:run-1",
          streamEpoch: 0,
          reason: "live_session_ended",
          finalSequence: 10,
        }),
      }),
    );
    expect(onEnvelope).toHaveBeenCalledTimes(1);

    fakeSocket.onmessage?.(new MessageEvent("message", { data: "not-json" }));
    expect(onError).toHaveBeenCalledTimes(1);

    unsub();
    expect(fakeSocket.close).toHaveBeenCalledTimes(1);
    expect(requests.length).toBeGreaterThanOrEqual(3);
  });
});
