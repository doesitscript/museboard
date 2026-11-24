import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import EegPanel from "./EegPanel";
import * as decode from "./api-decode";

afterEach(cleanup);

it("identifies reconstructed OpenMuse time instead of claiming an SDK clock", () => {
  const sample = decode.event({
    schema_version: 1,
    sdk_version: "8.0.5",
    sequence: 1,
    transport: "openmuse",
    type: "eeg",
    timestamp_us: 3906,
    timestamp_source: "sample-relative",
    channels: ["TP9"],
    values: [1],
  });
  if (sample.type !== "eeg") throw new Error("Expected EEG fixture");
  render(<EegPanel samples={[sample]} count={1} />);
  expect(screen.getByText(/Sample-relative time: 3906 µs/)).toBeTruthy();
  expect(screen.queryByText(/SDK timestamp/)).toBeNull();
});

it("lets the operator magnify a centered preview while keeping the latest reading unchanged", () => {
  const samples = [699, 700, 701].map((value, index) => ({
    type: "eeg" as const,
    sequence: index,
    sdk_version: "8.0.5",
    timestamp_us: index * 3906,
    channels: ["TP9"],
    values: [value],
  }));
  render(<EegPanel samples={samples} count={3} />);
  expect(screen.getByText("TP9: 701.00")).toBeTruthy();
  const waveform = screen.getByRole("img", { name: "TP9 waveform" });
  expect(waveform.querySelector("polyline")?.getAttribute("points")).toBe(
    "0,71.2 4,70 8,68.8",
  );
  fireEvent.change(
    screen.getByRole("combobox", { name: "Display half-range" }),
    { target: { value: "10" } },
  );
  expect(waveform.querySelector("polyline")?.getAttribute("points")).toBe(
    "0,76 4,70 8,64",
  );
  fireEvent.change(
    screen.getByRole("combobox", { name: "Display centering" }),
    { target: { value: "original" } },
  );
  expect(screen.getByText(/3 clipped/)).toBeTruthy();
  expect(screen.getByText("TP9: 701.00")).toBeTruthy();
});

it("shows an unavailable latest reading and a gap rather than a fabricated zero", () => {
  const samples = [
    {
      type: "eeg" as const,
      sequence: 1,
      sdk_version: "8.0.5",
      timestamp_us: 3906,
      channels: ["TP9"],
      values: [700],
    },
    {
      type: "eeg" as const,
      sequence: 2,
      sdk_version: "8.0.5",
      timestamp_us: 7812,
      channels: ["TP9"],
      values: [],
    },
  ];
  render(<EegPanel samples={samples} count={2} />);
  expect(screen.getByText("TP9: Unavailable")).toBeTruthy();
  expect(screen.getByText(/1 missing/)).toBeTruthy();
  const waveform = screen.getByRole("img", { name: "TP9 waveform" });
  expect(waveform.querySelectorAll("circle")).toHaveLength(1);
  expect(waveform.querySelectorAll("polyline")).toHaveLength(0);
});
