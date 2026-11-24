// TODO N18 (live): Repeat against the MS-03. The 10/20 Hz values here are a synthetic report fixture.
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Capture, Marker } from "../capture-types";
import ObservationReview from "./ObservationReview";
import { createReviewApi } from "./review-api";
import type { Review } from "./review-types";

const date = "2026-11-24T18:00:00Z";
const capture: Capture = {
  id: "capture-one",
  schema_version: 1,
  run_id: "run-one",
  sdk_version: "8.0.9",
  transport: null,
  transport_version: null,
  source_hash: "fixture",
  started_at: date,
  ended_at: date,
  status: "stopped",
  elapsed_seconds: 8,
  sample_count: 2048,
  message: null,
};
const markers: Marker[] = [
  {
    id: "start",
    capture_id: capture.id,
    kind: "range_start",
    label: "invisible_light_manipulation",
    tags: ["incantation_observation"],
    at_seconds: 1,
    original_at_seconds: 1,
    clicked_at: null,
    received_at: date,
    range_id: "range-one",
    revision: 1,
    history: [],
  },
  {
    id: "end",
    capture_id: capture.id,
    kind: "range_end",
    label: "invisible_light_manipulation",
    tags: ["incantation_observation"],
    at_seconds: 7,
    original_at_seconds: 7,
    clicked_at: null,
    received_at: date,
    range_id: "range-one",
    revision: 1,
    history: [],
  },
  {
    id: "open",
    capture_id: capture.id,
    kind: "range_start",
    label: "Open range fixture",
    at_seconds: 7,
    original_at_seconds: 7,
    clicked_at: null,
    received_at: date,
    range_id: "open-range",
    revision: 0,
    history: [],
  },
];
const review: Review = {
  schema_version: 1,
  id: "report-one",
  capture_id: capture.id,
  range_id: "range-one",
  created_at: date,
  capture_status: "stopped",
  source_sha256: "9".repeat(64),
  algorithm_version: "activity_summary_v1",
  sample_rate_hz: 256,
  window_samples: 1024,
  step_samples: 512,
  alpha_band_hz: [8, 13],
  normalization_band_hz: [1, 40],
  sample_count: 1536,
  labels: ["invisible_light_manipulation", "incantation_observation"],
  markers: markers.slice(0, 2),
  warnings: ["Some windows were excluded."],
  channels: [
    {
      name: "TP9",
      status: "valid",
      valid_windows: 2,
      excluded_windows: 0,
      alpha_relative: 0.94,
      peak_hz: 10,
      waveform: [
        { seconds: 1, value: -5 },
        { seconds: 2, value: 5 },
      ],
      spectrum: [{ frequency_hz: 10, power: 1 }],
      alpha_windows: [{ seconds: 3, value: 0.94 }],
    },
    {
      name: "AF7",
      status: "valid",
      valid_windows: 1,
      excluded_windows: 1,
      alpha_relative: 0.02,
      peak_hz: 20,
      waveform: [{ seconds: 1, value: 3 }],
      spectrum: [{ frequency_hz: 20, power: 1 }],
      alpha_windows: [{ seconds: 3, value: 0.02 }],
    },
    {
      name: "AF8",
      status: "insufficient_data",
      valid_windows: 0,
      excluded_windows: 1,
      alpha_relative: null,
      peak_hz: null,
      waveform: [],
      spectrum: [],
      alpha_windows: [],
    },
  ],
};

function renderReview() {
  const list = vi.fn().mockResolvedValue([]);
  const create = vi.fn().mockResolvedValue(review);
  const get = vi.fn().mockResolvedValue(review);
  const client = { list, create, get };
  return {
    ...render(
      <ObservationReview capture={capture} markers={markers} client={client} />,
    ),
    client,
  };
}

afterEach(cleanup);

describe("stopped recording observations", () => {
  it("generates a complete-range snapshot and renders the stored visualizations and labels", async () => {
    const { client } = renderReview();
    const range = screen.getByLabelText("Review interval");
    expect(
      within(range).getByRole("option", { name: "Whole recording" }),
    ).toBeDefined();
    expect(
      within(range).queryByRole("option", { name: /Open range fixture/ }),
    ).toBeNull();
    fireEvent.change(range, { target: { value: "range-one" } });
    fireEvent.click(screen.getByRole("button", { name: "Generate review" }));
    expect(client.create).toHaveBeenCalledWith(capture.id, "range-one");
    const tp9 = await screen.findByRole("region", { name: "TP9" });
    expect(within(tp9).getByText("94.0%")).toBeDefined();
    expect(within(tp9).getByText("10 Hz")).toBeDefined();
    expect(
      within(tp9).getByRole("img", { name: "TP9 raw waveform" }),
    ).toBeDefined();
    expect(
      within(tp9).getByRole("img", { name: "TP9 power spectral density" }),
    ).toBeDefined();
    expect(
      within(tp9).getByRole("img", { name: "TP9 alpha over time" }),
    ).toBeDefined();
    const af7 = screen.getByRole("region", { name: "AF7" });
    expect(within(af7).getByText("2.0%")).toBeDefined();
    expect(within(af7).getByText("20 Hz")).toBeDefined();
    const af8 = screen.getByRole("region", { name: "AF8" });
    expect(within(af8).getByText("Insufficient data")).toBeDefined();
    expect(
      within(af8).queryByRole("img", { name: "AF8 alpha over time" }),
    ).toBeNull();
    expect(
      screen.getByRole("list", { name: "Saved marker snapshot" }).textContent,
    ).toContain("incantation_observation");
    expect(screen.getByText("Some windows were excluded.")).toBeDefined();
    expect(screen.getByText(/Contact quality is unknown/)).toBeDefined();
  });

  it("reopens persisted reports in a fresh view and uses their saved marker revisions", async () => {
    const client = {
      list: vi.fn().mockResolvedValue([review]),
      get: vi.fn().mockResolvedValue(review),
      create: vi.fn(),
    };
    const edited = markers.map((marker) => ({
      ...marker,
      label: "Corrected after review",
      revision: 2,
    }));
    render(
      <ObservationReview capture={capture} markers={edited} client={client} />,
    );
    await screen.findByRole("option", {
      name: /invisible_light_manipulation.*incantation_observation/,
    });
    fireEvent.change(screen.getByLabelText("Saved review"), {
      target: { value: review.id },
    });
    expect(client.get).toHaveBeenCalledWith(capture.id, review.id);
    expect(await screen.findByText(review.source_sha256)).toBeDefined();
    expect(
      screen.getByRole("list", { name: "Saved marker snapshot" }).textContent,
    ).toContain("invisible_light_manipulation");
    expect(
      screen.getByRole("list", { name: "Saved marker snapshot" }).textContent,
    ).not.toContain("Corrected after review");
  });

  it("discards a late report when switching recording and lets errors be retried", async () => {
    let resolve: ((value: Review) => void) | undefined;
    const response = new Promise<Review>((settle) => {
      resolve = settle;
    });
    const { rerender, client } = renderReview();
    client.create
      .mockReturnValueOnce(response)
      .mockRejectedValueOnce(new Error("Private details"));
    fireEvent.click(screen.getByRole("button", { name: "Generate review" }));
    rerender(
      <ObservationReview
        capture={{ ...capture, id: "capture-two" }}
        markers={[]}
        client={client}
      />,
    );
    await act(async () => {
      if (!resolve) throw new Error("Synthetic request has not started");
      resolve(review);
      await response;
    });
    expect(screen.queryByRole("region", { name: "TP9" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Generate review" }));
    expect(await screen.findByRole("alert")).toHaveProperty(
      "textContent",
      "Could not generate the review. Try again.",
    );
    expect(
      screen.getByRole("button", { name: "Generate review" }),
    ).toHaveProperty("disabled", false);
  });

  it("lets a newer saved selection replace an earlier in-flight request", async () => {
    let resolve: ((value: Review) => void) | undefined;
    const response = new Promise<Review>((settle) => {
      resolve = settle;
    });
    const latest = { ...review, id: "report-two", labels: ["Latest snapshot"] };
    const client = {
      list: vi.fn().mockResolvedValue([review, latest]),
      get: vi.fn().mockReturnValueOnce(response).mockResolvedValueOnce(latest),
      create: vi.fn(),
    };
    render(
      <ObservationReview capture={capture} markers={markers} client={client} />,
    );
    await screen.findByRole("option", { name: /Latest snapshot/ });
    const saved = screen.getByLabelText("Saved review");
    fireEvent.change(saved, { target: { value: review.id } });
    fireEvent.change(saved, { target: { value: latest.id } });
    expect(
      await screen.findByText("Saved labels: Latest snapshot"),
    ).toBeDefined();
    await act(async () => {
      if (!resolve) throw new Error("Synthetic request has not started");
      resolve(review);
      await response;
    });
    expect(saved).toHaveProperty("value", latest.id);
    expect(screen.getByText("Saved labels: Latest snapshot")).toBeDefined();
  });
});

describe("observation review HTTP", () => {
  it("validates a saved index, range request, response data and safely encodes identifiers", async () => {
    const fixture = {
      ...review,
      capture_id: "fixture/id",
      id: "report/id",
      markers: [],
    };
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json([fixture]))
      .mockResolvedValueOnce(Response.json(fixture))
      .mockResolvedValueOnce(Response.json(fixture));
    const client = createReviewApi(fetcher);
    expect((await client.list("fixture/id"))[0]?.id).toBe("report/id");
    expect(await client.create("fixture/id", "range-one")).toEqual(fixture);
    expect(fetcher).toHaveBeenNthCalledWith(
      2,
      "/api/captures/fixture%2Fid/reviews",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: '{"range_id":"range-one"}',
      },
    );
    expect(await client.get("fixture/id", "report/id")).toEqual(fixture);
    expect(fetcher).toHaveBeenNthCalledWith(
      3,
      "/api/captures/fixture%2Fid/reviews/report%2Fid",
    );
  });

  it.each([
    { schema_version: 2 },
    { capture_status: "recording" },
    { sample_count: 1.5 },
    { range_id: {} },
    { created_at: "2026" },
    { alpha_band_hz: [7, 13] },
    { source_sha256: "weak" },
    { channels: Array.from({ length: 5 }, () => review.channels[0]) },
    { channels: [{ ...review.channels[0], status: "estimated" }] },
    { channels: [{ ...review.channels[0], alpha_relative: 1.01 }] },
    {
      channels: [
        { ...review.channels[0], waveform: [{ seconds: 1, value: "NaN" }] },
      ],
    },
    {
      channels: [
        {
          ...review.channels[0],
          waveform: Array.from({ length: 1025 }, () => ({
            seconds: 1,
            value: 5,
          })),
        },
      ],
    },
    {
      channels: [
        {
          ...review.channels[0],
          spectrum: Array.from({ length: 201 }, () => ({
            frequency_hz: 10,
            power: 5,
          })),
        },
      ],
    },
    {
      channels: [
        {
          ...review.channels[0],
          alpha_windows: Array.from({ length: 2001 }, () => ({
            seconds: 1,
            value: 0.4,
          })),
        },
      ],
    },
  ])("rejects invalid review fields %#", async (invalid) => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValue(Response.json({ ...review, ...invalid }));
    await expect(
      createReviewApi(fetcher).get(capture.id, review.id),
    ).rejects.toThrow("Invalid observation review response");
  });

  it("never reflects arbitrary HTTP response details", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        Response.json({ detail: "private details" }, { status: 500 }),
      );
    await expect(createReviewApi(fetcher).list(capture.id)).rejects.toThrow(
      "Observation review service returned HTTP 500.",
    );
  });
});

it("retains a generated report in the saved list when the interval changes during generation", async () => {
  let settle: ((value: Review) => void) | undefined;
  const response = new Promise<Review>((resolve) => {
    settle = resolve;
  });
  const { client } = renderReview();
  client.create.mockReturnValueOnce(response);
  fireEvent.click(screen.getByRole("button", { name: "Generate review" }));
  fireEvent.change(screen.getByLabelText("Review interval"), {
    target: { value: "range-one" },
  });
  await act(async () => {
    if (!settle) throw new Error("Synthetic request not started");
    settle(review);
    await response;
  });
  await waitFor(() => {
    expect(
      screen.getByLabelText("Saved review").querySelectorAll("option"),
    ).toHaveLength(2);
  });
  expect(screen.queryByRole("img", { name: "TP9 raw waveform" })).toBeNull();
});
