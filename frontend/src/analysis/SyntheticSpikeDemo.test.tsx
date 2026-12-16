import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import SyntheticSpikeDemo from "./SyntheticSpikeDemo";

afterEach(cleanup);

it("generates a visibly synthetic waveform and shows detected peak times", async () => {
  const demo = vi.fn().mockResolvedValue({
    source: "synthetic",
    sample_rate_hz: 1000,
    injected_spikes: 1,
    threshold: 150,
    samples: [0, 200, 0],
    candidates: [
      { channel: "synthetic", elapsed_seconds: 0.001, amplitude: 200 },
    ],
  });
  render(<SyntheticSpikeDemo api={{ demo }} />);
  fireEvent.click(
    screen.getByRole("button", { name: "Generate synthetic demo" }),
  );
  expect(
    await screen.findByText(/1 injected pulse.*1 detected candidate/),
  ).toBeTruthy();
  expect(
    screen.getByRole("img", { name: "Synthetic signal and detected peaks" }),
  ).toBeTruthy();
  expect(screen.getByText("0.001 s")).toBeTruthy();
  expect(demo).toHaveBeenCalledTimes(1);
});

it("shows API failures and permits retry without producing a result", async () => {
  const demo = vi.fn().mockRejectedValue(new Error("Demo unavailable"));
  render(<SyntheticSpikeDemo api={{ demo }} />);
  fireEvent.click(
    screen.getByRole("button", { name: "Generate synthetic demo" }),
  );
  expect(await screen.findByRole("alert")).toHaveProperty(
    "textContent",
    "Demo unavailable",
  );
  expect(screen.queryByRole("img")).toBeNull();
  expect(screen.getByRole("button")).toHaveProperty("disabled", false);
});
