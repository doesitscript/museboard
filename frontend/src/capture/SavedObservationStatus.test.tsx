// eslint-disable-next-line sonarjs/todo-tag -- N18 hardware evidence is separate from these synthetic tests.
// TODO N18: repeat with real markers; these status fixtures contain synthetic metadata only.
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import SavedObservationStatus from "./SavedObservationStatus";
import type { RecordingStatus } from "../session-status";
import type { Marker } from "../capture-types";

afterEach(cleanup);
const opening: Marker = {
  id: "range-start",
  capture_id: "synthetic",
  kind: "range_start",
  label: "incantation_observation",
  tags: ["self_reported_exhaustion"],
  at_seconds: 12,
  original_at_seconds: 12,
  clicked_at: null,
  received_at: "2026-11-24T12:00:12Z",
  range_id: "range",
  revision: 0,
  history: [],
};
const status: RecordingStatus = {
  ready: true,
  error: "",
  status: "recording",
  sampleCount: 100,
  elapsedSeconds: 30,
  lastStoredAt: 1,
  markers: [opening],
};

it("shows saved active range labels and counts points independently of draft choices", () => {
  const { rerender } = render(<SavedObservationStatus recording={status} />);
  expect(
    screen.getByRole("status", { name: "Saved observation status" })
      .textContent,
  ).toContain(
    "Active saved range: incantation_observation · self_reported_exhaustion",
  );
  expect(screen.getByText(/Saved point markers:/).textContent).toContain("0");
  const point: Marker = {
    ...opening,
    id: "point",
    kind: "point",
    range_id: null,
    label: "interesting moment",
    tags: [],
    at_seconds: 24,
  };
  rerender(
    <SavedObservationStatus
      recording={{ ...status, markers: [opening, point] }}
    />,
  );
  expect(screen.getByText(/Saved point markers:/).textContent).toContain("1");
  expect(screen.getByText(/Saved point markers:/).textContent).toContain(
    "interesting moment at 24.000 s",
  );
});
it("clears a completed range and identifies stopped or unconfirmed metadata", () => {
  const { rerender } = render(
    <SavedObservationStatus recording={{ ...status, status: "stopped" }} />,
  );
  expect(
    screen.getByRole("status", { name: "Saved observation status" })
      .textContent,
  ).toContain("Unfinished range in stopped recording");
  rerender(
    <SavedObservationStatus
      recording={{ ...status, error: "API unavailable" }}
    />,
  );
  expect(
    screen.getByRole("status", { name: "Saved observation status" })
      .textContent,
  ).toContain("Last confirmed range");
  rerender(
    <SavedObservationStatus
      recording={{
        ...status,
        markers: [
          opening,
          { ...opening, id: "end", kind: "range_end", at_seconds: 30 },
        ],
      }}
    />,
  );
  expect(
    screen.getByRole("status", { name: "Saved observation status" })
      .textContent,
  ).toContain("No open activity range");
  rerender(<SavedObservationStatus recording={null} />);
  expect(
    screen.queryByRole("status", { name: "Saved observation status" }),
  ).toBeNull();
});
