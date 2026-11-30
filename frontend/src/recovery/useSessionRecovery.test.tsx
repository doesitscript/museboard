// TODO N18: verify this synthetic API/session recovery flow with the physical MS-03.
import { act, renderHook, waitFor, cleanup } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { AcquisitionApi, Run } from "../api";
import { useSessionRecovery } from "./useSessionRecovery";

afterEach(cleanup);
const run: Run = {
  id: "existing",
  sdk_version: "0.1.8",
  kind: "session",
  status: "running",
  packet_count: 1,
  message: null,
  artifact_path: null,
  transport: "openmuse",
  transport_version: "0.1.8",
};
function fixture(current: Run | null = null) {
  const scan = vi
    .fn<AcquisitionApi["scan"]>()
    .mockResolvedValue([{ id: "known", name: "Muse" }]);
  const start = vi.fn<AcquisitionApi["start"]>().mockResolvedValue(run);
  const client: AcquisitionApi = {
    runtime: () =>
      Promise.resolve({
        status: "ready",
        reasons: [],
        transport: "openmuse",
        transport_version: "0.1.8",
      }),
    runs: () => Promise.resolve([]),
    scan,
    start,
    stop: () => Promise.resolve(run),
    subscribe: () => () => undefined,
    currentSession: vi
      .fn<NonNullable<AcquisitionApi["currentSession"]>>()
      .mockResolvedValue(current),
  };
  const onRestore = vi.fn<(session: Run) => void>();
  return { client, onRestore, scan, start };
}

it("reattaches an existing backend session without scanning, restarting or recording", async () => {
  const f = fixture(run);
  const { result } = renderHook(() =>
    useSessionRecovery({ ...f, deviceId: "known" }),
  );
  await act(async () => {
    await result.current.recover();
  });
  expect(f.onRestore).toHaveBeenCalledWith(run);
  expect(f.scan).not.toHaveBeenCalled();
  expect(f.start).not.toHaveBeenCalled();
});
it("rediscovers the selected identity before making a fresh connection", async () => {
  const f = fixture();
  const { result } = renderHook(() =>
    useSessionRecovery({ ...f, deviceId: "known" }),
  );
  await act(async () => {
    await result.current.recover();
  });
  expect(f.start).toHaveBeenCalledWith("known");
  expect(result.current.notice).toContain("Recording has not been restarted");
});
it("does not guess a device, or start a session when the backend cannot be queried", async () => {
  const f = fixture();
  const current = vi
    .spyOn(f.client, "currentSession")
    .mockRejectedValue(new Error("Backend unavailable"));
  const { result } = renderHook(() =>
    useSessionRecovery({ ...f, deviceId: "known" }),
  );
  await act(async () => {
    await result.current.recover();
  });
  expect(result.current.error).toContain("Backend unavailable");
  expect(f.scan).not.toHaveBeenCalled();
  current.mockResolvedValue(null);
  vi.spyOn(f.client, "scan").mockResolvedValue([{ id: "other", name: "Muse" }]);
  await act(async () => {
    await result.current.recover();
  });
  expect(result.current.error).toContain("selected headband");
  expect(f.start).not.toHaveBeenCalled();
});
it("requires explicit selection with no known identity and coalesces concurrent clicks", async () => {
  const f = fixture();
  const { result, rerender } = renderHook(
    ({ deviceId }) => useSessionRecovery({ ...f, deviceId }),
    { initialProps: { deviceId: "" } },
  );
  await act(async () => {
    await result.current.recover();
  });
  expect(result.current.error).toContain("select");
  expect(f.start).not.toHaveBeenCalled();
  rerender({ deviceId: "known" });
  let resolve: ((value: Run | null) => void) | undefined;
  vi.spyOn(f.client, "currentSession").mockImplementation(
    () =>
      new Promise<Run | null>((done) => {
        resolve = done;
      }),
  );
  act(() => {
    void result.current.recover();
    void result.current.recover();
  });
  await waitFor(() => {
    expect(result.current.busy).toBe(true);
  });
  await act(async () => {
    resolve?.(run);
    await Promise.resolve();
  });
  expect(f.onRestore).toHaveBeenCalledTimes(1);
});
