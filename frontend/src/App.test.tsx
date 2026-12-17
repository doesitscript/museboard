import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import type { AcquisitionApi, NativeEvent, Run, RuntimeView } from "./api";

afterEach(cleanup);

// TODO N18: repeat live dashboard reattachment/recording with MS-03; keep this fixture synthetic.
function fixture(blocked = false, runtimeOverrides?: Partial<RuntimeView>) {
  let receive: ((event: NativeEvent) => void) | undefined;
  let close: (() => void) | undefined;
  const unsubscribe = vi.fn();
  const run: Run = {
    id: "run-1",
    sdk_version: "0.1.8",
    kind: "session",
    status: "running",
    packet_count: 0,
    message: null,
    artifact_path: null,
    transport: "openmuse",
    transport_version: "0.1.8",
  };
  const runtimeState: RuntimeView = {
    status: blocked ? "blocked" : "ready",
    reasons: blocked ? ["Acquisition dependency unavailable"] : [],
    transport: "openmuse",
    transport_version: "0.1.8",
    notes: [],
    ...runtimeOverrides,
  };
  const client: AcquisitionApi = {
    runtime: () => Promise.resolve(runtimeState),
    scan: () => Promise.resolve([{ id: "ms-03", name: "Muse MS-03" }]),
    start: () => Promise.resolve(run),
    stop: () => Promise.resolve({ ...run, status: "passed", packet_count: 1 }),
    runs: () => Promise.resolve([]),
    subscribe: (_id, onEvent, _onError, onEnd) => {
      receive = onEvent;
      close = onEnd;
      return unsubscribe;
    },
  };
  return {
    client,
    run,
    unsubscribe,
    subscribed: () => receive !== undefined,
    event: (event: NativeEvent) => {
      receive?.(event);
    },
    end: () => {
      close?.();
    },
  };
}

async function waitReady() {
  await waitFor(() => {
    expect(
      screen.getByRole<HTMLButtonElement>("button", { name: "Scan" }).disabled,
    ).toBe(false);
  });
}

async function scan() {
  await waitReady();
  fireEvent.click(screen.getByRole("button", { name: "Scan" }));
  await screen.findByRole("option", { name: "Muse MS-03" });
}

async function connect(subscribed: () => boolean) {
  fireEvent.click(screen.getByRole("button", { name: "Connect" }));
  await waitFor(() => {
    expect(
      screen.getByRole<HTMLButtonElement>("button", { name: "Disconnect" })
        .disabled,
    ).toBe(false);
  });
  await waitFor(() => {
    expect(subscribed()).toBe(true);
  });
}

function eeg(sequence: number): NativeEvent {
  return {
    type: "eeg",
    sequence,
    sdk_version: "0.1.8",
    timestamp_us: sequence,
    channels: ["TP9"],
    values: [sequence],
  };
}

describe("Acquisition workflow", () => {
  it("reports LibMuse mode cleanly without a multi-SDK matrix selector", async () => {
    const f = fixture(false, {
      transport: "libmuse",
      transport_version: "8.0.5",
    });
    render(<App client={f.client} />);
    expect(
      await screen.findByText("Acquisition: vendor LibMuse SDK"),
    ).toBeTruthy();
    expect(screen.getByRole("cell", { name: "8.0.5" })).toBeTruthy();
    expect(screen.queryByLabelText("Vendor SDK comparison target")).toBeNull();
  });

  it("refreshes software checks without scanning or interrupting an active session", async () => {
    const f = fixture();
    const runtimeSpy = vi.spyOn(f.client, "runtime");
    const scanCall = vi.spyOn(f.client, "scan");
    const stopCall = vi.spyOn(f.client, "stop");
    render(<App client={f.client} />);
    await scan();
    await connect(f.subscribed);
    runtimeSpy.mockResolvedValue({
      status: "ready",
      reasons: [],
      transport: "openmuse",
      transport_version: "0.1.8",
      notes: ["Refreshed runtime note"],
    });
    const before = runtimeSpy.mock.calls.length;
    fireEvent.click(
      screen.getByRole("button", { name: "Refresh readiness checks" }),
    );
    await screen.findByText("Refreshed runtime note");
    expect(runtimeSpy.mock.calls).toHaveLength(before + 1);
    expect(scanCall).toHaveBeenCalledTimes(1);
    expect(stopCall).not.toHaveBeenCalled();
    expect(f.unsubscribe).not.toHaveBeenCalled();
    expect(
      screen.getByRole<HTMLButtonElement>("button", { name: "Disconnect" })
        .disabled,
    ).toBe(false);
  });

  it("identifies OpenMuse acquisition and reports known limitations early", async () => {
    const { client } = fixture(false, {
      transport: "openmuse",
      notes: ["Contact quality and clock synchronization are not validated."],
    });
    render(<App client={client} />);
    expect(
      await screen.findByText("Acquisition: OpenMuse / Bleak — MS-03"),
    ).toBeTruthy();
    expect(
      screen.getByText(
        "Contact quality and clock synchronization are not validated.",
      ),
    ).toBeTruthy();
    expect(screen.queryByLabelText("Vendor SDK comparison target")).toBeNull();
  });

  it("displays actual prerequisites when acquisition is blocked", async () => {
    const { client } = fixture(true);
    render(<App client={client} />);
    expect(
      await screen.findByText("Acquisition dependency unavailable"),
    ).toBeTruthy();
    expect(
      screen.getByRole<HTMLButtonElement>("button", { name: "Scan" }).disabled,
    ).toBe(true);
  });

  it("discovers a device, displays EEG, and disconnects", async () => {
    const f = fixture();
    render(<App client={f.client} />);
    await scan();
    await connect(f.subscribed);
    act(() => {
      f.event({
        type: "eeg",
        sequence: 1,
        sdk_version: "0.1.8",
        timestamp_us: 123456,
        channels: ["EEG1", "EEG2"],
        values: [11, 22],
      });
    });
    await waitFor(() => {
      expect(screen.getByTestId("eeg-sample-count").textContent).toBe("1");
    });
    expect(screen.getByText("EEG1: 11.00")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Disconnect" }));
    await waitFor(() => {
      expect(screen.getByTestId("connection-state").textContent).toBe(
        "Disconnected",
      );
    });
  });

  it("shows a denied Bluetooth permission during scans", async () => {
    const f = fixture();
    f.client.scan = () =>
      Promise.reject(new Error("Bluetooth permission denied"));
    render(<App client={f.client} />);
    await waitReady();
    fireEvent.click(screen.getByRole("button", { name: "Scan" }));
    expect(await screen.findByRole("alert")).toHaveProperty(
      "textContent",
      "Bluetooth permission denied",
    );
  });

  it("keeps acquisition ready when run history fails to load", async () => {
    const f = fixture();
    f.client.runs = () => Promise.reject(new Error("Run history unavailable"));
    render(<App client={f.client} />);
    await waitReady();
    expect(await screen.findByRole("alert")).toHaveProperty(
      "textContent",
      "Run history unavailable",
    );
  });

  it("shows an empty scan and keeps Connect unavailable", async () => {
    const f = fixture();
    f.client.scan = () => Promise.resolve([]);
    render(<App client={f.client} />);
    await waitReady();
    fireEvent.click(screen.getByRole("button", { name: "Scan" }));
    expect(
      await screen.findByRole("status", { name: "Operation status" }),
    ).toHaveProperty(
      "textContent",
      "No headbands found. Power on the unplugged headband, keep it nearby, and scan again. Check Bluetooth permission if it is still missing.",
    );
    expect(screen.getByRole("button", { name: "Connect" })).toHaveProperty(
      "disabled",
      true,
    );
  });
});

it("renders the last 160 EEG points in arrival order", async () => {
  const f = fixture();
  render(<App client={f.client} />);
  await scan();
  await connect(f.subscribed);
  fireEvent.change(
    screen.getByRole("combobox", { name: "Display centering" }),
    {
      target: { value: "original" },
    },
  );
  fireEvent.change(
    screen.getByRole("combobox", { name: "Display half-range" }),
    {
      target: { value: "1200" },
    },
  );
  act(() => {
    for (let sequence = 1; sequence <= 162; sequence += 1) {
      f.event(eeg(sequence));
    }
    f.event(eeg(161));
  });
  const chart = screen.getByRole("img", { name: "TP9 waveform" });
  const points = chart
    .querySelector("polyline")
    ?.getAttribute("points")
    ?.split(" ");
  expect(points).toHaveLength(160);
  expect(points?.at(0)).toBe("0,69.85");
  expect(points?.at(-1)).toBe("636,61.9");
  expect(screen.getByTestId("eeg-sample-count").textContent).toBe("162");
});

it("selects a headband, cleans up the closed stream and can reconnect", async () => {
  const f = fixture();
  f.client.scan = () =>
    Promise.resolve([
      { id: "ms-03", name: "Muse MS-03" },
      { id: "other", name: "Second headband" },
    ]);
  const start = vi.fn<AcquisitionApi["start"]>().mockResolvedValue(f.run);
  f.client.start = start;
  const { unmount } = render(<App client={f.client} />);
  await scan();
  fireEvent.change(screen.getByLabelText("Headband"), {
    target: { value: "other" },
  });
  await connect(f.subscribed);
  expect(start).toHaveBeenCalledWith("other");
  act(() => {
    f.event(eeg(9));
  });
  act(() => {
    f.end();
  });
  await waitFor(() => {
    expect(f.unsubscribe).toHaveBeenCalledOnce();
  });
  expect(screen.getByTestId("connection-state").textContent).toBe(
    "Disconnected",
  );
  await scan();
  await connect(f.subscribed);
  expect(screen.getByTestId("eeg-sample-count").textContent).toBe("0");
  act(() => {
    f.event(eeg(1));
  });
  expect(screen.getByTestId("eeg-sample-count").textContent).toBe("1");
  unmount();
  expect(f.unsubscribe).toHaveBeenCalledTimes(2);
});

it("renders historical legacy build rows cleanly without offering build controls", async () => {
  const f = fixture();
  f.client.runs = () =>
    Promise.resolve([
      {
        ...f.run,
        sdk_version: "8.0.5",
        kind: "build",
        status: "blocked",
        message: "Full Xcode is required",
        artifact_path: "/private/sample-build.log",
      },
    ]);
  render(<App client={f.client} />);
  expect(
    await screen.findByText(/Legacy build · SDK 8\.0\.5 · Blocked/),
  ).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Build selected" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Prepare selected" })).toBeNull();
});

it("displays connection logs and rejects reordered events", async () => {
  const f = fixture();
  render(<App client={f.client} />);
  await scan();
  fireEvent.change(screen.getByLabelText("Headband"), {
    target: { value: "ms-03" },
  });
  await connect(f.subscribed);
  act(() => {
    f.event({
      type: "connection",
      sequence: 1,
      sdk_version: "0.1.8",
      state: "connected",
    });
    f.event({
      type: "log",
      sequence: 2,
      sdk_version: "0.1.8",
      message: "Device connected",
    });
    f.event({
      type: "error",
      sequence: 3,
      sdk_version: "0.1.8",
      message: "Device lost",
    });
  });
  expect(screen.getByTestId("connection-state").textContent).toBe("Connected");
  expect(screen.getByRole("alert").textContent).toBe("Device lost");
  expect(screen.getByLabelText("Connection logs").textContent).toContain(
    "Device connected",
  );
  expect(screen.getByLabelText("Connection logs").textContent).toContain(
    "openmuse 0.1.8 · Run run-1",
  );
  act(() => {
    f.event({
      type: "log",
      sequence: 2,
      sdk_version: "0.1.8",
      message: "old event",
    });
  });
  expect(screen.getByRole("alert").textContent).toContain("event ordering");
  expect(screen.getByLabelText("Connection logs").textContent).not.toContain(
    "old event",
  );
});

it("restores an existing live session after reload without opening another connection", async () => {
  const f = fixture();
  f.client.currentSession = () => Promise.resolve(f.run);
  const start = vi.fn<AcquisitionApi["start"]>().mockResolvedValue(f.run);
  f.client.start = start;
  render(<App client={f.client} />);
  await waitFor(() => {
    expect(f.subscribed()).toBe(true);
  });
  act(() => {
    f.event(eeg(1));
  });
  expect(screen.getByTestId("connection-state")).toHaveProperty(
    "textContent",
    "Connected",
  );
  expect(start).not.toHaveBeenCalled();
});
