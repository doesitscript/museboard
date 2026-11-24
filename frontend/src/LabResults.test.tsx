import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import LabResults from "./LabResults";
import * as decode from "./api-decode";

afterEach(cleanup);

function show(timing: Record<string, unknown> = {}) {
  const run = decode.run({
    id: "synthetic-run",
    case_id: "macos-8.0.5",
    sdk_version: "8.0.5",
    kind: "session",
    status: "failed",
    packet_count: 12,
    message: "Bluetooth connection lost. The cause is not confirmed.",
    artifact_path: null,
    transport: "openmuse",
    transport_version: "0.1.8",
    ...timing,
  });
  render(<LabResults cases={[]} runs={[run]} selected="" />);
}

it("grounds the saved failure and sample count with a concise legend", () => {
  show({
    started_at: "2026-11-24T10:00:00Z",
    ended_at: "2026-11-24T10:00:12.5Z",
  });
  expect(screen.getByLabelText("Run results explained").textContent).toContain(
    "not radio packets",
  );
  expect(screen.getByText(/12 EEG samples/)).toBeTruthy();
  expect(screen.getByText(/Duration: 12.5 s/)).toBeTruthy();
  expect(screen.getByText(/openmuse 0.1.8/)).toBeTruthy();
  expect(
    screen.getByText("Bluetooth connection lost. The cause is not confirmed."),
  ).toBeTruthy();
});

it("keeps missing historical duration unknown instead of inventing zero", () => {
  show();
  expect(screen.getByText("Duration unavailable")).toBeTruthy();
  expect(screen.queryByText(/Duration: 0/)).toBeNull();
});

it("rejects invalid timestamps at the API boundary", () => {
  expect(() => {
    show({ started_at: "not-a-time" });
  }).toThrow("Invalid backend response");
});

it("reports only the configured runtime and selected context without build controls", () => {
  const cases = ["7.1.1", "7.2.2", "8.0.0", "8.0.5", "8.0.9"].map(
    (version) => ({
      id: `macos-${version}`,
      sdk_version: version,
      minimum_macos: "12.3",
      preflight: { status: "blocked" as const, reasons: ["Select full Xcode"] },
      acquisition: {
        status: "ready" as const,
        reasons: [],
        transport: "openmuse",
        transport_version: "0.1.8",
      },
    }),
  );
  render(<LabResults cases={cases} selected="macos-8.0.5" runs={[]} />);
  expect(screen.getAllByRole("row")).toHaveLength(2);
  expect(screen.getByRole("cell", { name: "0.1.8" })).toBeTruthy();
  expect(screen.getByRole("rowheader", { name: "openmuse" })).toBeTruthy();
  expect(
    screen.getByRole("columnheader", { name: "Connection software check" }),
  ).toBeTruthy();
  expect(
    screen.getByRole("columnheader", { name: "Vendor example build check" }),
  ).toBeTruthy();
  expect(screen.getByText("Select full Xcode")).toBeTruthy();
  expect(screen.getByText(/does not block OpenMuse recording/)).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Build selected" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Prepare selected" })).toBeNull();
  expect(screen.queryByRole("heading", { name: "Native examples" })).toBeNull();
});
