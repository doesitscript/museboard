import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import RuntimeStatus from "./RuntimeStatus";
import type { Run, RuntimeView } from "./api";

afterEach(cleanup);

it("distinguishes recorded acquisition transport, duration and failure reason", () => {
  const run: Run = {
    id: "run-1",
    sdk_version: "0.1.8",
    kind: "session",
    status: "failed",
    packet_count: 129546,
    message: "Bluetooth connection lost. The cause is not confirmed.",
    artifact_path: null,
    transport: "openmuse",
    transport_version: "0.1.8",
    started_at: "2026-11-24T00:00:00Z",
    ended_at: "2026-11-24T00:02:00Z",
  };
  render(<RuntimeStatus runtime={null} runs={[run]} />);
  expect(screen.getByText("Session · openmuse 0.1.8 · Failed")).toBeTruthy();
  expect(screen.getByText(/129546 EEG samples/)).toBeTruthy();
  expect(screen.getByText(/Duration: 120\.0 s/)).toBeTruthy();
  expect(screen.getByText(/Bluetooth connection lost/)).toBeTruthy();
});

it("does not invent transport provenance for older rows", () => {
  const run: Run = {
    id: "legacy",
    case_id: "macos-8.0.5",
    sdk_version: "8.0.5",
    kind: "session",
    status: "passed",
    packet_count: 10,
    message: null,
    artifact_path: null,
    transport: null,
    transport_version: null,
  };
  render(<RuntimeStatus runtime={null} runs={[run]} />);
  expect(
    screen.getByText("Session · unrecorded transport · Passed"),
  ).toBeTruthy();
  expect(screen.getByText("Duration unavailable")).toBeTruthy();
});

it("shows one configured runtime row with no vendor build columns", () => {
  const runtime: RuntimeView = {
    status: "ready",
    reasons: [],
    transport: "openmuse",
    transport_version: "0.1.8",
  };
  render(<RuntimeStatus runtime={runtime} runs={[]} />);
  const table = screen.getByRole("table", { name: "Configured runtime" });
  expect(within(table).getAllByRole("row")).toHaveLength(2);
  expect(
    within(table).getByRole("rowheader", { name: "openmuse" }),
  ).toBeTruthy();
  expect(within(table).getByRole("cell", { name: "0.1.8" })).toBeTruthy();
  expect(within(table).getByRole("cell", { name: "Available" })).toBeTruthy();
  expect(
    within(table).queryByRole("columnheader", {
      name: "Vendor example build check",
    }),
  ).toBeNull();
});
