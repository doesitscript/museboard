import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Capture, Marker } from "../capture-types";
import type { CaptureApi } from "../capture-types";
import SpikeAnalysisPanel from "./SpikeAnalysisPanel";
import type { AnalysisApi } from "./analysis-types";

afterEach(cleanup);

function capture(id: string): Capture {
  return {
    schema_version: 1,
    id,
    run_id: "run",
    sdk_version: "0.1.8",
    transport: "openmuse",
    transport_version: "0.1.8",
    source_hash: "source",
    started_at: "2026-12-01T00:00:00Z",
    ended_at: "2026-12-01T00:01:00Z",
    status: "stopped",
    elapsed_seconds: 60,
    sample_count: 12000,
    message: null,
  };
}

function marker(id: string, captureId: string, label: string): Marker {
  return {
    id,
    capture_id: captureId,
    kind: "point",
    label,
    tags: [],
    at_seconds: 1,
    original_at_seconds: 1,
    clicked_at: null,
    received_at: "2026-12-01T00:00:01Z",
    range_id: null,
    revision: 0,
    history: [],
  };
}

function setup(labels: string[], additionalLabels: string[][] = []) {
  const blinkCaptures = [
    capture("blink-capture"),
    ...additionalLabels.map((_, index) =>
      capture(`other-capture-${String(index)}`),
    ),
  ];
  const sessionLabels = new Map(
    blinkCaptures.map((entry, index) => [
      entry.id,
      index === 0 ? labels : (additionalLabels[index - 1] ?? []),
    ]),
  );
  const captureApi: CaptureApi = {
    list: () => Promise.resolve(blinkCaptures),
    markers: (id) =>
      Promise.resolve(
        (sessionLabels.get(id) ?? []).map((label, index) =>
          marker(`${id}-${String(index)}`, id, label),
        ),
      ),
    get: () => Promise.resolve(blinkCaptures[0]),
    start: () => Promise.resolve(blinkCaptures[0]),
    stop: () => Promise.resolve(blinkCaptures[0]),
    addMarker: () => Promise.resolve(marker("new", "blink-capture", "label")),
    editMarker: () => Promise.resolve(marker("edit", "blink-capture", "label")),
    exports: () => ({ samples: "", markers: "", manifest: "" }),
  };
  const analysisApi: AnalysisApi = {
    demo: vi.fn(),
    algorithms: () =>
      Promise.resolve([
        {
          id: "blink_spike_candidates",
          version: "1.0.0",
          name: "Blink-test spike candidates",
          result_schema: "blink_spike_candidates_v1",
          status: "implementation_pending",
          description: "Pending user implementation.",
        },
      ]),
    run: vi.fn().mockResolvedValue({
      id: "c".repeat(64),
      created_at: "2026-12-01T00:02:00Z",
      capture_id: "blink-capture",
      capture_status: "stopped",
      sample_count: 12000,
      algorithm_id: "blink_spike_candidates",
      algorithm_version: "1.0.0",
      result_schema: "blink_spike_candidates_v1",
      source_sha256: "a".repeat(64),
      marker_snapshot_sha256: "b".repeat(64),
      marker_snapshot: [],
      warnings: [],
      result: {
        status: "implementation_pending",
        message:
          "Spike detection has not been implemented; no findings were produced.",
        candidates: [],
      },
    }),
    list: () => Promise.resolve([]),
    get: () =>
      Promise.reject(new Error("No saved algorithm result was selected.")),
  };
  return { captureApi, analysisApi };
}

describe("stored-session spike analysis", () => {
  it("recognizes only captures with both blink-test labels", async () => {
    const { captureApi, analysisApi } = setup(["single-blink"]);
    render(
      <SpikeAnalysisPanel captureApi={captureApi} analysisApi={analysisApi} />,
    );
    expect(
      await screen.findByText(/No stopped recording has both/),
    ).toBeTruthy();
    expect(screen.queryByRole("option", { name: /2026/ })).toBeNull();
  });

  it("shows a pending result rather than treating an empty list as no spikes", async () => {
    const { captureApi, analysisApi } = setup(["single-blink", "triple-blink"]);
    render(
      <SpikeAnalysisPanel captureApi={captureApi} analysisApi={analysisApi} />,
    );
    fireEvent.click(
      await screen.findByRole("button", { name: "Apply algorithm" }),
    );
    expect(
      await screen.findByText(/Spike detection has not been implemented/),
    ).toBeTruthy();
    expect(analysisApi.run).toHaveBeenCalledWith(
      "blink-capture",
      "blink_spike_candidates",
    );
    expect(await screen.findByText(/Saved algorithm result/)).toBeTruthy();
    await waitFor(() => {
      expect(
        screen.queryByText("No spike candidates were returned."),
      ).toBeNull();
    });
  });

  it("requires a choice when multiple blink-test sessions match", async () => {
    const labels = ["single-blink", "triple-blink"];
    const { captureApi, analysisApi } = setup(labels, [labels]);
    render(
      <SpikeAnalysisPanel captureApi={captureApi} analysisApi={analysisApi} />,
    );
    const button = await screen.findByRole("button", {
      name: "Apply algorithm",
    });
    expect(button).toHaveProperty("disabled", true);
    expect(
      screen.getByRole("combobox", { name: "Blink-test recording" }),
    ).toHaveProperty("value", "");
  });
});

it("renders completed candidates and reopens their saved report", async () => {
  const { captureApi, analysisApi } = setup(["single-blink", "triple-blink"]);
  const report = await analysisApi.run(
    "blink-capture",
    "blink_spike_candidates",
  );
  report.algorithm_version = "1.1.0";
  report.result = {
    status: "complete",
    message: "Found 1 threshold spike candidate.",
    candidates: [{ channel: "AF7", elapsed_seconds: 1.25, amplitude: 220 }],
  };
  analysisApi.run = vi.fn().mockResolvedValue(report);
  analysisApi.get = vi.fn().mockResolvedValue(report);
  render(
    <SpikeAnalysisPanel captureApi={captureApi} analysisApi={analysisApi} />,
  );
  fireEvent.click(
    await screen.findByRole("button", { name: "Apply algorithm" }),
  );
  expect(await screen.findByText(/1.250 s · AF7 · amplitude 220/)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Open saved result" }));
  await waitFor(() => {
    expect(analysisApi.get).toHaveBeenCalledWith(
      "blink-capture",
      "blink_spike_candidates",
      report.id,
    );
  });
});
