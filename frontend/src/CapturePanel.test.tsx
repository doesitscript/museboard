// eslint-disable-next-line sonarjs/todo-tag -- User explicitly deferred N18 hardware validation.
// TODO N18 (live): validate dashboard recording, marker corrections and exports
// with the powered MS-03; this automated scenario intentionally uses synthetic data.
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import CapturePanel from "./CapturePanel";
import type { Capture, CaptureApi, Marker } from "./capture-types";

afterEach(cleanup);
const initial: Capture = {
  id: "capture",
  run_id: "run",
  sdk_version: "8.0.5",
  transport: "openmuse",
  transport_version: "0.1.8",
  source_hash: "synthetic",
  schema_version: 1,
  started_at: "2026-11-24T12:00:00Z",
  ended_at: null,
  status: "recording",
  elapsed_seconds: 3,
  sample_count: 12,
  message: null,
};
const point: Marker = {
  id: "mark",
  capture_id: "capture",
  kind: "point",
  label: "Interesting",
  at_seconds: 1,
  original_at_seconds: 1,
  clicked_at: null,
  received_at: "2026-11-24T12:00:01Z",
  range_id: null,
  revision: 0,
  history: [],
};
function fixture(saved = false) {
  let current: Capture = saved ? { ...initial, status: "stopped" } : initial;
  let markers: Marker[] = saved ? [point] : [];
  const api: CaptureApi = {
    list: () => Promise.resolve(saved ? [current] : []),
    get: () => Promise.resolve(current),
    start: vi.fn<CaptureApi["start"]>((_runId, mode = "continuous") => {
      current = { ...current, mode };
      return Promise.resolve(current);
    }),
    stop: () => {
      current = { ...current, status: "stopped" };
      return Promise.resolve(current);
    },
    markers: () => Promise.resolve(markers),
    addMarker: vi.fn<CaptureApi["addMarker"]>((_id, body) => {
      const marker: Marker = {
        ...point,
        id: `mark-${String(markers.length)}`,
        label: body.label,
        kind: body.kind,
        at_seconds: body.at_seconds ?? 1,
        range_id: body.kind === "point" ? null : "range",
      };
      markers = [...markers, marker];
      if (body.kind === "range_end" && current.mode === "range")
        current = { ...current, status: "stopped" };
      return Promise.resolve(marker);
    }),
    editMarker: vi.fn<CaptureApi["editMarker"]>((_id, _markerId, body) => {
      const marker = { ...point, ...body, revision: 1 };
      markers = [marker];
      return Promise.resolve(marker);
    }),
    rangeExport: () => "/range.csv",
    exports: () => ({
      samples: "/samples.csv",
      markers: "/markers.csv",
      manifest: "/manifest",
    }),
  };
  return api;
}

it("records opt-in, stamps point/range clicks and stops recording independently", async () => {
  const api = fixture();
  render(<CapturePanel client={api} runId="run" connected />);
  fireEvent.click(
    await screen.findByRole("button", { name: "Start recording" }),
  );
  await screen.findByText(/12 stored samples/);
  fireEvent.change(screen.getByLabelText("Marker label"), {
    target: { value: "blink" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Mark point" }));
  await waitFor(() => {
    expect(api.addMarker).toHaveBeenCalledWith(
      "capture",
      expect.objectContaining({
        kind: "point",
        label: "blink",
      }),
    );
  });
  await screen.findByLabelText("Label for marker mark-0");
  fireEvent.click(screen.getByRole("button", { name: "Start range" }));
  await waitFor(() => {
    expect(api.addMarker).toHaveBeenCalledWith(
      "capture",
      expect.objectContaining({ kind: "range_start" }),
    );
  });
  await waitFor(() => {
    expect(screen.getByRole("button", { name: "End range" })).toHaveProperty(
      "disabled",
      false,
    );
  });
  fireEvent.click(screen.getByRole("button", { name: "End range" }));
  await waitFor(() => {
    expect(api.addMarker).toHaveBeenCalledWith(
      "capture",
      expect.objectContaining({ kind: "range_end" }),
    );
  });
  await waitFor(() => {
    expect(
      screen.getByRole("button", { name: "Stop recording" }),
    ).toHaveProperty("disabled", false);
  });
  fireEvent.click(screen.getByRole("button", { name: "Stop recording" }));
  await screen.findByRole("link", { name: "Download EEG CSV" });
});

it("reopens a stopped recording, corrects marker time and adds a retrospective point", async () => {
  const api = fixture(true);
  render(<CapturePanel client={api} runId={null} connected={false} />);
  await screen.findByLabelText("Time for marker mark");
  fireEvent.change(screen.getByLabelText("Time for marker mark"), {
    target: { value: "0.5" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Save marker" }));
  await waitFor(() => {
    expect(api.editMarker).toHaveBeenCalledWith("capture", "mark", {
      label: "Interesting",
      at_seconds: 0.5,
    });
  });
  await screen.findByText(/original 1.000 s/);
  fireEvent.change(screen.getByLabelText("Marker time in seconds (optional)"), {
    target: { value: "0.75" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Mark point" }));
  await waitFor(() => {
    expect(api.addMarker).toHaveBeenCalledWith(
      "capture",
      expect.objectContaining({ kind: "point", at_seconds: 0.75 }),
    );
  });
});

it("surfaces recording failures and does not enable recording without a connection", async () => {
  const api = fixture();
  api.list = () =>
    Promise.resolve([
      { ...initial, status: "failed", message: "Recording file write failed." },
    ]);
  api.get = () =>
    Promise.resolve({
      ...initial,
      status: "failed",
      message: "Recording file write failed.",
    });
  render(<CapturePanel client={api} runId={null} connected={false} />);
  expect(
    await screen.findByRole("button", { name: "Start recording" }),
  ).toHaveProperty("disabled", true);
  expect(await screen.findByText("Recording file write failed.")).toBeTruthy();
});

it("starts and ends a range recording with the two dashboard buttons", async () => {
  const api = fixture();
  render(<CapturePanel client={api} runId="run" connected />);
  fireEvent.click(await screen.findByRole("button", { name: "Start range" }));
  await waitFor(() => {
    expect(api.start).toHaveBeenCalledWith("run", "range");
  });
  await waitFor(() => {
    expect(screen.getByRole("button", { name: "End range" })).toHaveProperty(
      "disabled",
      false,
    );
  });
  fireEvent.click(screen.getByRole("button", { name: "End range" }));
  expect(
    await screen.findByRole("link", { name: "Download range CSV" }),
  ).toBeTruthy();
});

it("shows an API failure without pretending recording started", async () => {
  const api = fixture();
  api.start = () =>
    Promise.reject(new Error("Recording storage could not be opened."));
  render(<CapturePanel client={api} runId="run" connected />);
  fireEvent.click(
    await screen.findByRole("button", { name: "Start recording" }),
  );
  expect(await screen.findByRole("alert")).toHaveProperty(
    "textContent",
    "Recording storage could not be opened.",
  );
});
