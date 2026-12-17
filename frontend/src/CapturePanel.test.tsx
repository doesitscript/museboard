// eslint-disable-next-line sonarjs/todo-tag -- User explicitly deferred N18 hardware validation.
// TODO N18 (live): validate dashboard recording, marker corrections and exports
// with the powered MS-03; this automated scenario intentionally uses synthetic data.
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import CapturePanel from "./CapturePanel";
import type { Capture, CaptureApi, Marker } from "./capture-types";
import type { RecordingStatus } from "./session-status";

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
        tags: body.tags,
        kind: body.kind,
        at_seconds: body.at_seconds ?? 1,
        range_id: body.kind === "point" ? null : "range",
      };
      markers = [...markers, marker];
      if (body.kind === "range_end" && current.mode === "range")
        current = { ...current, status: "stopped" };
      return Promise.resolve(marker);
    }),
    editMarker: vi.fn<CaptureApi["editMarker"]>((_id, markerId, body) => {
      const previous = markers.find((item) => item.id === markerId) ?? point;
      const marker = { ...previous, ...body, revision: previous.revision + 1 };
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

it("prepopulates invisible-light activity and sends multiple incantation observation labels", async () => {
  const api = fixture();
  render(<CapturePanel client={api} runId="run" connected />);
  const primary = await screen.findByRole<HTMLInputElement>("combobox", {
    name: "Marker label",
  });
  expect(primary.value).toBe("Interesting");
  fireEvent.change(screen.getByLabelText("Activity preset"), {
    target: { value: "invisible_light_manipulation" },
  });
  fireEvent.change(screen.getByLabelText("Additional observation labels"), {
    target: { value: "incantation_observation, self_reported_exhaustion" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Start range" }));
  await waitFor(() => {
    expect(api.addMarker).toHaveBeenCalledWith(
      "capture",
      expect.objectContaining({
        label: "invisible_light_manipulation",
        tags: ["incantation_observation", "self_reported_exhaustion"],
        kind: "range_start",
      }),
    );
  });
});

it("saves additional observation labels when correcting an existing marker", async () => {
  const api = fixture(true);
  render(<CapturePanel client={api} runId={null} connected={false} />);
  const tags = await screen.findByLabelText(
    "Additional labels for marker mark",
  );
  fireEvent.change(tags, { target: { value: "incantation_observation" } });
  fireEvent.click(screen.getByRole("button", { name: "Save marker" }));
  await waitFor(() => {
    expect(api.editMarker).toHaveBeenCalledWith("capture", "mark", {
      label: "Interesting",
      at_seconds: 1,
      tags: ["incantation_observation"],
    });
  });
});

it("does not start a private recording when observation labels are invalid", async () => {
  const api = fixture();
  render(<CapturePanel client={api} runId="run" connected />);
  fireEvent.change(screen.getByLabelText("Additional observation labels"), {
    target: {
      value: Array.from({ length: 13 }, (_, i) => String(i)).join(","),
    },
  });
  fireEvent.click(screen.getByRole("button", { name: "Start range" }));
  await screen.findByRole("alert");
  expect(api.start).not.toHaveBeenCalled();
});

it("stops an automatically started recording if its opening marker cannot be saved", async () => {
  const api = fixture();
  const stop = vi.spyOn(api, "stop");
  api.addMarker = vi
    .fn()
    .mockRejectedValue(new Error("Marker could not be saved"));
  render(<CapturePanel client={api} runId="run" connected />);
  fireEvent.click(screen.getByRole("button", { name: "Start range" }));
  await screen.findByRole("alert");
  expect(stop).toHaveBeenCalledWith("capture");
});

it("ends a range even when unrelated draft observation labels are invalid", async () => {
  const api = fixture();
  render(<CapturePanel client={api} runId="run" connected />);
  fireEvent.click(screen.getByRole("button", { name: "Start range" }));
  await waitFor(() => {
    expect(
      screen.getByRole<HTMLButtonElement>("button", { name: "End range" })
        .disabled,
    ).toBe(false);
  });
  fireEvent.change(screen.getByLabelText("Additional observation labels"), {
    target: { value: "x".repeat(201) },
  });
  fireEvent.click(screen.getByRole("button", { name: "End range" }));
  await waitFor(() => {
    expect(api.addMarker).toHaveBeenCalledTimes(2);
    const last = vi.mocked(api.addMarker).mock.calls.at(-1);
    expect(last?.[1].kind).toBe("range_end");
    expect(last?.[1].tags).toBeUndefined();
  });
});

it("offers named observation presets with descriptions and one-click additional labels", async () => {
  const api = fixture();
  render(<CapturePanel client={api} runId="run" connected />);
  fireEvent.click(
    screen.getByRole("checkbox", { name: "Add label incantation_observation" }),
  );
  fireEvent.click(screen.getByRole("button", { name: "Start range" }));
  await waitFor(() => {
    expect(api.addMarker).toHaveBeenCalledWith(
      "capture",
      expect.objectContaining({ tags: ["incantation_observation"] }),
    );
  });
  expect(screen.getByText(/brief soothing effect/)).toBeTruthy();
});

it("shows invalid marker edit feedback instead of throwing or sending it", async () => {
  const api = fixture(true);
  render(<CapturePanel client={api} runId={null} connected={false} />);
  const tags = await screen.findByLabelText(
    "Additional labels for marker mark",
  );
  fireEvent.change(tags, { target: { value: '"unfinished' } });
  fireEvent.click(screen.getByRole("button", { name: "Save marker" }));
  expect(await screen.findByRole("alert")).toHaveProperty(
    "textContent",
    expect.stringContaining("quote"),
  );
  expect(api.editMarker).not.toHaveBeenCalled();
});

it("keeps the actionable private recording warning if marker, stop and refresh all fail", async () => {
  const api = fixture();
  api.addMarker = vi.fn().mockRejectedValue(new Error("Marker unavailable"));
  api.stop = vi.fn().mockRejectedValue(new Error("Stop unavailable"));
  api.get = vi.fn().mockRejectedValue(new Error("Refresh unavailable"));
  render(<CapturePanel client={api} runId="run" connected />);
  fireEvent.click(screen.getByRole("button", { name: "Start range" }));
  await waitFor(() => {
    expect(screen.getByRole("alert")).toHaveProperty(
      "textContent",
      expect.stringContaining("recording could not be stopped"),
    );
  });
  // Background refresh failures must preserve the actionable privacy warning.
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 1100));
  });
  expect(screen.getByRole("alert")).toHaveProperty(
    "textContent",
    expect.stringContaining("recording could not be stopped"),
  );
});

it("reports recording state and stored-count progress to the persistent status strip", async () => {
  const api = fixture();
  const onRecordingStatus = vi.fn<(status: RecordingStatus) => void>();
  const get = vi.spyOn(api, "get");
  render(
    <CapturePanel
      client={api}
      runId="run"
      connected
      onRecordingStatus={onRecordingStatus}
    />,
  );
  await waitFor(() => {
    expect(onRecordingStatus).toHaveBeenLastCalledWith(
      expect.objectContaining({ ready: true, status: null }),
    );
  });
  fireEvent.click(screen.getByRole("button", { name: "Start recording" }));
  await waitFor(() => {
    expect(onRecordingStatus).toHaveBeenLastCalledWith(
      expect.objectContaining({
        status: "recording",
        sampleCount: 12,
        lastStoredAt: null,
      }),
    );
  });
  get.mockResolvedValue({ ...initial, sample_count: 24 });
  await waitFor(
    () => {
      expect(onRecordingStatus).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: "recording", sampleCount: 24 }),
      );
    },
    { timeout: 2000 },
  );
  expect(onRecordingStatus.mock.lastCall?.[0].lastStoredAt).toBeTypeOf(
    "number",
  );
  fireEvent.click(screen.getByRole("button", { name: "Stop recording" }));
  get.mockResolvedValue({ ...initial, status: "stopped", sample_count: 24 });
  await waitFor(() => {
    expect(onRecordingStatus).toHaveBeenLastCalledWith(
      expect.objectContaining({ status: "stopped" }),
    );
  });
});

it("allows bookmarks during stale input while preserving stop and range closure", async () => {
  const api = fixture();
  const { rerender } = render(
    <CapturePanel client={api} runId="run" connected />,
  );
  fireEvent.click(
    await screen.findByRole("button", { name: "Start recording" }),
  );
  await screen.findByText(/12 stored samples/);
  fireEvent.click(screen.getByRole("button", { name: "Start range" }));
  await screen.findByText(/Open range:/);
  rerender(<CapturePanel client={api} runId="run" connected={false} />);
  expect(screen.getByRole("button", { name: "Mark point" })).toHaveProperty(
    "disabled",
    false,
  );
  expect(
    screen.getByRole("button", { name: "Start recording" }),
  ).toHaveProperty("disabled", true);
  expect(screen.getByRole("button", { name: "Stop recording" })).toHaveProperty(
    "disabled",
    false,
  );
  expect(screen.getByRole("button", { name: "End range" })).toHaveProperty(
    "disabled",
    false,
  );
  fireEvent.change(screen.getByLabelText("Marker time in seconds (optional)"), {
    target: { value: "1" },
  });
  expect(screen.getByRole("button", { name: "Mark point" })).toHaveProperty(
    "disabled",
    false,
  );
  fireEvent.change(screen.getByLabelText("Marker time in seconds (optional)"), {
    target: { value: "" },
  });
  rerender(<CapturePanel client={api} runId="run" connected />);
  expect(screen.getByRole("button", { name: "Mark point" })).toHaveProperty(
    "disabled",
    false,
  );
});

it("keeps point bookmarking available during a signal gap and resets manual time after save", async () => {
  const api = fixture();
  const { rerender } = render(
    <CapturePanel client={api} runId="run" connected />,
  );
  fireEvent.click(
    await screen.findByRole("button", { name: "Start recording" }),
  );
  await screen.findByText(/12 stored samples/);
  rerender(<CapturePanel client={api} runId="run" connected={false} />);
  expect(screen.getByRole("button", { name: "Mark point" })).toHaveProperty(
    "disabled",
    false,
  );
  fireEvent.change(screen.getByLabelText("Marker time in seconds (optional)"), {
    target: { value: "0.003" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Mark point" }));
  await waitFor(() => {
    expect(
      screen.getByLabelText("Marker time in seconds (optional)"),
    ).toHaveProperty("value", "");
  });
  expect(
    screen.getByRole("status", { name: "Bookmark save status" }).textContent,
  ).toContain("Saved");
});

it("applies checked labels to an existing open range and clearly shows its saved labels", async () => {
  const api = fixture();
  render(<CapturePanel client={api} runId="run" connected />);
  fireEvent.click(await screen.findByRole("button", { name: "Start range" }));
  await screen.findByText(/Open range: Interesting/);
  fireEvent.click(
    screen.getByRole("checkbox", { name: "Add label incantation_observation" }),
  );
  expect(screen.getByText(/Open range:/).textContent).not.toContain(
    "incantation_observation",
  );
  fireEvent.click(
    screen.getByRole("button", { name: "Apply selected labels to open range" }),
  );
  await waitFor(() => {
    expect(screen.getByText(/Open range:/).textContent).toContain(
      "incantation_observation",
    );
  });
  expect(
    screen.getByRole("status", { name: "Bookmark save status" }).textContent,
  ).toContain("Saved labels");
});

it("identifies saved history without needing a live headband", async () => {
  render(
    <CapturePanel client={fixture(true)} runId={null} connected={false} />,
  );
  expect(
    await screen.findByText(
      "1 saved recording available. Select it below to review without connecting a headband.",
    ),
  ).toBeTruthy();
  await screen.findByText(/12 stored samples/);
  expect(screen.getByRole("link", { name: "Download EEG CSV" })).toBeTruthy();
});
