// eslint-disable-next-line sonarjs/todo-tag -- User explicitly deferred N18 hardware validation.
// TODO N18 (live): validate dashboard recording, marker corrections and exports
// with the powered MS-03; this automated scenario intentionally uses synthetic data.
import { expect, it, vi } from "vitest";
import { createHTTPApi } from "./api";
import * as decode from "./capture-decode";

const recording = {
  schema_version: 1,
  mode: "range",
  id: "capture",
  run_id: "run",
  sdk_version: "8.0.5",
  transport: "openmuse",
  transport_version: "0.1.8",
  source_hash: "synthetic",
  started_at: "2026-11-24T12:00:00Z",
  ended_at: null,
  status: "recording",
  elapsed_seconds: 2,
  sample_count: 4,
  message: null,
};
const marker = {
  id: "mark",
  capture_id: "capture",
  kind: "point",
  label: "blink",
  at_seconds: 1,
  original_at_seconds: 1,
  clicked_at: null,
  received_at: "2026-11-24T12:00:01Z",
  range_id: null,
  revision: 0,
  history: [],
};
function response(value: unknown) {
  return new Response(JSON.stringify(value), {
    headers: { "Content-Type": "application/json" },
  });
}

it("uses the shared HTTP client for recording, marker corrections and exports", async () => {
  const fetcher = vi.fn<typeof fetch>();
  const api = createHTTPApi(fetcher).capture;
  if (!api) throw new Error("Recording API missing");
  fetcher.mockResolvedValueOnce(response([recording]));
  expect((await api.list())[0]?.mode).toBe("range");
  fetcher.mockResolvedValueOnce(response(recording));
  expect((await api.start("run", "range")).id).toBe("capture");
  expect(fetcher.mock.calls[1]?.[1]?.body).toBe(
    JSON.stringify({ run_id: "run", mode: "range" }),
  );
  fetcher.mockResolvedValueOnce(response(recording));
  expect((await api.get("capture")).sample_count).toBe(4);
  fetcher.mockResolvedValueOnce(response([marker]));
  expect((await api.markers("capture"))[0]?.label).toBe("blink");
  fetcher.mockResolvedValueOnce(response(marker));
  await api.addMarker("capture", {
    kind: "point",
    label: "blink",
    clicked_at: "2026-11-24T12:00:01Z",
  });
  fetcher.mockResolvedValueOnce(
    response({
      ...marker,
      revision: 1,
      history: [
        { label: "blink", at_seconds: 1, changed_at: "2026-11-24T12:00:02Z" },
      ],
    }),
  );
  expect(
    (
      await api.editMarker("capture", "mark", {
        label: "corrected",
        at_seconds: 0.5,
      })
    ).revision,
  ).toBe(1);
  expect(fetcher.mock.calls[5]?.[1]?.method).toBe("PATCH");
  fetcher.mockResolvedValueOnce(
    response({
      ...recording,
      status: "stopped",
      ended_at: "2026-11-24T12:00:02Z",
      message: "Stopped",
    }),
  );
  expect((await api.stop("capture")).status).toBe("stopped");
  expect(api.exports("a/b")).toEqual({
    samples: "/api/captures/a%2Fb/samples.csv",
    markers: "/api/captures/a%2Fb/markers.csv",
    manifest: "/api/captures/a%2Fb/manifest",
  });
  expect(api.rangeExport?.("capture", "a/b")).toBe(
    "/api/captures/capture/ranges/a%2Fb.csv",
  );
});

it("rejects malformed or future recording metadata rather than inventing it", () => {
  for (const value of [
    null,
    [],
    {},
    { ...recording, schema_version: 2 },
    { ...recording, mode: "future" },
    { ...recording, status: "unknown" },
    { ...recording, elapsed_seconds: Number.NaN },
    { ...recording, sample_count: -1 },
    { ...recording, started_at: "invalid" },
    { ...recording, transport_version: 12 },
  ]) {
    expect(() => decode.capture(value)).toThrow("Invalid recording response");
  }
  for (const value of [
    { ...marker, kind: "future" },
    { ...marker, at_seconds: -1 },
    { ...marker, history: [{}] },
  ]) {
    expect(() => decode.marker(value)).toThrow();
  }
  expect(
    decode.marker({
      ...marker,
      clicked_at: "2026-11-24T12:00:01Z",
      range_id: "range",
    }).range_id,
  ).toBe("range");
});
