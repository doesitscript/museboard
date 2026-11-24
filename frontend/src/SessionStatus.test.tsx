// Synthetic status clocks/counters; these checks do not validate physical MS-03 power/contact.
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import SessionStatus from "./SessionStatus";
import type { RecordingStatus } from "./session-status";

const fresh = 100_000;
const recording: RecordingStatus = {
  ready: true,
  error: "",
  status: "recording",
  sampleCount: 100,
  elapsedSeconds: 12,
  lastStoredAt: fresh,
};
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
function clock() {
  vi.useFakeTimers();
  vi.setSystemTime(fresh);
}
it("distinguishes wearing/connecting from receiving EEG and saving data", () => {
  clock();
  const { rerender } = render(
    <SessionStatus
      connected={false}
      active={false}
      lastEegAt={null}
      recording={null}
    />,
  );
  expect(screen.getByLabelText("Headband status").textContent).toContain(
    "Disconnected",
  );
  expect(screen.getByLabelText("Recording status").textContent).toContain(
    "Checking",
  );
  rerender(
    <SessionStatus
      connected
      active
      lastEegAt={null}
      recording={{ ...recording, status: null }}
    />,
  );
  expect(screen.getByLabelText("Headband status").textContent).toContain(
    "Waiting for EEG",
  );
  expect(screen.getByLabelText("Recording status").textContent).toContain(
    "Not recording",
  );
  rerender(
    <SessionStatus connected active lastEegAt={fresh} recording={recording} />,
  );
  expect(screen.getByLabelText("Headband status").textContent).toContain(
    "Receiving EEG",
  );
  expect(screen.getByLabelText("Recording status").textContent).toContain(
    "Recording · 100 stored samples",
  );
  act(() => {
    vi.advanceTimersByTime(5000);
  });
  expect(screen.getByLabelText("Headband status").textContent).toContain(
    "No recent EEG",
  );
  expect(screen.getByLabelText("Headband status").textContent).toContain(
    "5 s ago",
  );
  expect(screen.getByLabelText("Recording status").textContent).toContain(
    "Recording needs attention",
  );
  rerender(
    <SessionStatus
      connected
      active
      lastEegAt={105_000}
      recording={{ ...recording, lastStoredAt: 105_000 }}
    />,
  );
  expect(screen.getByLabelText("Headband status").textContent).toContain(
    "Receiving EEG",
  );
  expect(screen.getByLabelText("Recording status").textContent).toContain(
    "Recording ·",
  );
  rerender(
    <SessionStatus
      connected={false}
      active={false}
      lastEegAt={105_000}
      recording={recording}
    />,
  );
  expect(screen.getByLabelText("Headband status").textContent).toContain(
    "Disconnected",
  );
  expect(screen.getByLabelText("Recording status").textContent).toContain(
    "Recording needs attention",
  );
});
it("warns about stalled saving even while EEG arrives and clears on stored progress", () => {
  clock();
  const { rerender } = render(
    <SessionStatus connected active lastEegAt={fresh} recording={recording} />,
  );
  act(() => {
    vi.advanceTimersByTime(6000);
  });
  rerender(
    <SessionStatus
      connected
      active
      lastEegAt={106_000}
      recording={recording}
    />,
  );
  expect(screen.getByLabelText("Recording status").textContent).toContain(
    "Stored count has not advanced",
  );
  rerender(
    <SessionStatus
      connected
      active
      lastEegAt={106_000}
      recording={{ ...recording, sampleCount: 200, lastStoredAt: 106_000 }}
    />,
  );
  expect(screen.getByLabelText("Recording status").textContent).toContain(
    "Recording · 200 stored samples",
  );
});
it("does not claim recording on failure, an outage or a stopped historical capture", () => {
  clock();
  const { rerender } = render(
    <SessionStatus
      connected
      active
      lastEegAt={fresh}
      recording={{ ...recording, error: "Status unavailable" }}
    />,
  );
  expect(screen.getByLabelText("Recording status").textContent).toContain(
    "Recording needs attention",
  );
  rerender(
    <SessionStatus
      connected
      active
      lastEegAt={fresh}
      recording={{ ...recording, status: "failed" }}
    />,
  );
  expect(screen.getByLabelText("Recording status").textContent).toContain(
    "failed",
  );
  rerender(
    <SessionStatus
      connected
      active
      lastEegAt={fresh}
      recording={{ ...recording, status: "stopped" }}
    />,
  );
  expect(screen.getByLabelText("Recording status").textContent).toContain(
    "Not recording",
  );
  rerender(
    <SessionStatus
      connected
      active
      lastEegAt={fresh}
      recording={{ ...recording, ready: false }}
    />,
  );
  expect(screen.getByLabelText("Recording status").textContent).toContain(
    "Checking",
  );
});

it("withdraws live-control readiness on stale EEG or stalled saving and restores it after recovery", () => {
  clock();
  const onLiveReadyChange = vi.fn<(ready: boolean) => void>();
  const { rerender } = render(
    <SessionStatus
      connected
      active
      lastEegAt={fresh}
      recording={recording}
      onLiveReadyChange={onLiveReadyChange}
    />,
  );
  expect(onLiveReadyChange).toHaveBeenLastCalledWith(true);
  act(() => {
    vi.advanceTimersByTime(5000);
  });
  expect(onLiveReadyChange).toHaveBeenLastCalledWith(false);
  rerender(
    <SessionStatus
      connected
      active
      lastEegAt={105_000}
      recording={recording}
      onLiveReadyChange={onLiveReadyChange}
    />,
  );
  expect(onLiveReadyChange).toHaveBeenLastCalledWith(false);
  rerender(
    <SessionStatus
      connected
      active
      lastEegAt={105_000}
      recording={{ ...recording, lastStoredAt: 105_000 }}
      onLiveReadyChange={onLiveReadyChange}
    />,
  );
  expect(onLiveReadyChange).toHaveBeenLastCalledWith(true);
});
