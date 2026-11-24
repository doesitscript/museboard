/** Synthetic display-only fixtures; these do not validate electrode contact or clocks. */
import { expect, it } from "vitest";
import { displayTrace, type EegFrame } from "./eeg-display";

function frame(value: number, channels = ["TP9"]): EegFrame {
  return {
    type: "eeg",
    sequence: 1,
    sdk_version: "8.0.5",
    timestamp_us: 3906,
    channels,
    values: [value],
  };
}

it("centers small changes above a large offset without changing source samples", () => {
  const samples = [frame(699), frame(700), frame(701)];
  const original = structuredClone(samples);
  const trace = displayTrace(samples, "TP9", "centered", 50);
  expect(trace.center).toBe(700);
  expect(trace.segments[0].map((point) => point.y)).toEqual([71.2, 70, 68.8]);
  expect(samples).toEqual(original);
});

it("keeps a constant signal flat and makes magnification explicit", () => {
  const samples = [frame(700), frame(700)];
  expect(displayTrace(samples, "TP9", "centered", 50).segments[0]).toEqual([
    { x: 0, y: 70 },
    { x: 4, y: 70 },
  ]);
  expect(
    displayTrace([frame(10)], "TP9", "original", 1200).segments[0][0].y,
  ).toBe(69.5);
});

it("counts clipped samples and leaves missing values as gaps instead of zero", () => {
  const samples = [frame(100), frame(0, ["AF7"]), frame(-100)];
  const trace = displayTrace(samples, "TP9", "original", 50);
  expect(trace.clipped).toBe(2);
  expect(trace.missing).toBe(1);
  expect(trace.segments).toEqual([[{ x: 0, y: 10 }], [{ x: 8, y: 130 }]]);
});

it("matches channel names across layout changes and rejects non-finite readings", () => {
  const samples = [
    frame(10),
    { ...frame(0), channels: ["AF7", "TP9"], values: [900, 20] },
    frame(Number.NaN),
  ];
  const trace = displayTrace(samples, "TP9", "centered", 50);
  expect(trace.center).toBe(15);
  expect(trace.missing).toBe(1);
  expect(trace.latest).toBeNull();
  expect(trace.segments[0].map((point) => point.y)).toEqual([76, 64]);
});

it("handles an empty channel and finite numeric extremes without invalid SVG coordinates", () => {
  expect(displayTrace([], "TP9", "centered", 50).segments).toEqual([]);
  const trace = displayTrace(
    [frame(-Number.MAX_VALUE), frame(Number.MAX_VALUE)],
    "TP9",
    "centered",
    50,
  );
  expect(trace.segments[0].every((point) => Number.isFinite(point.y))).toBe(
    true,
  );
  expect(trace.clipped).toBe(2);
});
