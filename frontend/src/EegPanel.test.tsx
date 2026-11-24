import { cleanup, render, screen } from "@testing-library/react";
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
