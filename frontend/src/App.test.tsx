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
import type { LabApi, NativeEvent, Run } from "./api";

afterEach(cleanup);

// TODO N18: repeat live dashboard reattachment/recording with MS-03; keep this fixture synthetic.
function fixture(blocked = false) {
  let receive: ((event: NativeEvent) => void) | undefined;
  let close: (() => void) | undefined;
  const unsubscribe = vi.fn();
  const run: Run = {
    id: "run-1",
    case_id: "macos-8.0.5",
    sdk_version: "8.0.5",
    kind: "session",
    status: "running",
    packet_count: 0,
    message: null,
    artifact_path: null,
  };
  const client: LabApi = {
    catalog: () =>
      Promise.resolve(
        ["7.1.1", "7.2.2", "8.0.0", "8.0.5", "8.0.9"].map((version) => ({
          id: `macos-${version}`,
          sdk_version: version,
          minimum_macos: "12.3",
          preflight: {
            status: blocked ? "blocked" : "ready",
            reasons: blocked ? ["Select full Xcode"] : [],
          },
          acquisition: {
            status: blocked ? "blocked" : "ready",
            reasons: blocked ? ["Acquisition dependency unavailable"] : [],
          },
        })),
      ),
    scan: () => Promise.resolve([{ id: "ms-03", name: "Muse MS-03" }]),
    start: () => Promise.resolve(run),
    stop: () => Promise.resolve({ ...run, status: "passed", packet_count: 1 }),
    runs: () => Promise.resolve([]),
    prepare: () => Promise.resolve("Prepared verified inputs"),
    build: () => Promise.resolve({ ...run, kind: "build", status: "passed" }),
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

async function scan() {
  await screen.findByRole("option", { name: "SDK 8.0.5" });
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
    sdk_version: "8.0.5",
    timestamp_us: sequence,
    channels: ["TP9"],
    values: [sequence],
  };
}

describe("Mac lab workflow", () => {
  it("identifies OpenMuse acquisition separately from the sample SDK and reports gaps early", async () => {
    const { client } = fixture();
    const cases = await client.catalog();
    client.catalog = () =>
      Promise.resolve(
        cases.map((item) => ({
          ...item,
          acquisition: {
            ...item.acquisition,
            transport: "openmuse",
            notes: [
              "Contact quality and clock synchronization are not validated.",
            ],
          },
        })),
      );
    render(<App client={client} />);
    expect(
      await screen.findByText("Acquisition: OpenMuse / Bleak — MS-03"),
    ).toBeTruthy();
    expect(
      screen.getByText(
        "Contact quality and clock synchronization are not validated.",
      ),
    ).toBeTruthy();
    expect(screen.getByLabelText("Sample SDK release")).toBeTruthy();
  });
  it("retains all five cases and displays actual prerequisites", async () => {
    const { client } = fixture(true);
    render(<App client={client} />);
    expect(
      await screen.findByText("Acquisition dependency unavailable"),
    ).toBeTruthy();
    expect(screen.getAllByRole("option", { name: /^SDK / })).toHaveLength(5);
    expect(
      screen.getByRole<HTMLButtonElement>("button", { name: "Scan" }).disabled,
    ).toBe(true);
  });

  it("discovers a device, displays EEG, and disconnects", async () => {
    const f = fixture();
    render(<App client={f.client} />);
    await screen.findByRole("option", { name: "SDK 8.0.5" });
    fireEvent.click(screen.getByRole("button", { name: "Scan" }));
    await screen.findByRole("option", { name: "Muse MS-03" });
    fireEvent.click(screen.getByRole("button", { name: "Connect" }));
    await waitFor(() => {
      expect(
        screen.getByRole<HTMLButtonElement>("button", { name: "Disconnect" })
          .disabled,
      ).toBe(false);
    });
    // A browser stream can emit only after subscribe has attached its listener.
    // Disconnect being enabled alone does not establish that effect's readiness.
    await waitFor(() => {
      expect(f.subscribed()).toBe(true);
    });
    act(() => {
      f.event({
        type: "eeg",
        sequence: 1,
        sdk_version: "8.0.5",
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
    await screen.findByRole("option", { name: "SDK 8.0.5" });
    fireEvent.click(screen.getByRole("button", { name: "Scan" }));
    expect(await screen.findByRole("alert")).toHaveProperty(
      "textContent",
      "Bluetooth permission denied",
    );
  });

  it("shows an empty scan and keeps Connect unavailable", async () => {
    const f = fixture();
    f.client.scan = () => Promise.resolve([]);
    render(<App client={f.client} />);
    await screen.findByRole("option", { name: "SDK 8.0.5" });
    fireEvent.click(screen.getByRole("button", { name: "Scan" }));
    expect(
      await screen.findByRole("status", { name: "Operation status" }),
    ).toHaveProperty("textContent", "No headbands found");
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
  const start = vi.fn<LabApi["start"]>().mockResolvedValue(f.run);
  f.client.start = start;
  const { unmount } = render(<App client={f.client} />);
  await scan();
  fireEvent.change(screen.getByLabelText("Headband"), {
    target: { value: "other" },
  });
  await connect(f.subscribed);
  expect(start).toHaveBeenCalledWith("macos-8.0.5", "other");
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

it("shows saved developer build results without offering build controls", async () => {
  const f = fixture();
  f.client.runs = () =>
    Promise.resolve([
      {
        ...f.run,
        kind: "build",
        status: "blocked",
        message: "Full Xcode is required",
        artifact_path: "/private/sample-build.log",
      },
    ]);
  render(<App client={f.client} />);
  expect(await screen.findByText(/Build · SDK 8\.0\.5 · Blocked/)).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Build selected" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Prepare selected" })).toBeNull();
});

it("displays SDK logs and rejects reordered events", async () => {
  const f = fixture();
  render(<App client={f.client} />);
  await screen.findByRole("option", { name: "SDK 8.0.5" });
  fireEvent.click(screen.getByRole("button", { name: "Scan" }));
  await screen.findByRole("option", { name: "Muse MS-03" });
  fireEvent.change(screen.getByLabelText("Headband"), {
    target: { value: "ms-03" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Connect" }));
  await waitFor(() => {
    expect(
      screen.getByRole<HTMLButtonElement>("button", { name: "Disconnect" })
        .disabled,
    ).toBe(false);
  });
  await waitFor(() => {
    expect(f.subscribed()).toBe(true);
  });
  act(() => {
    f.event({
      type: "connection",
      sequence: 1,
      sdk_version: "8.0.5",
      state: "connected",
    });
    f.event({
      type: "log",
      sequence: 2,
      sdk_version: "8.0.5",
      message: "Device connected",
    });
    f.event({
      type: "error",
      sequence: 3,
      sdk_version: "8.0.5",
      message: "Device lost",
    });
  });
  expect(screen.getByTestId("connection-state").textContent).toBe("Connected");
  expect(screen.getByRole("alert").textContent).toBe("Device lost");
  expect(screen.getByLabelText("SDK logs").textContent).toContain(
    "Device connected",
  );
  expect(screen.getByLabelText("SDK logs").textContent).toContain(
    "SDK 8.0.5 · Run run-1",
  );
  act(() => {
    f.event({
      type: "log",
      sequence: 2,
      sdk_version: "8.0.5",
      message: "old event",
    });
  });
  expect(screen.getByRole("alert").textContent).toContain("event ordering");
  expect(screen.getByLabelText("SDK logs").textContent).not.toContain(
    "old event",
  );
});

it("allows acquisition with a compiler even when full-Xcode sample builds are blocked", async () => {
  const f = fixture();
  const original = f.client.catalog.bind(f.client);
  f.client.catalog = async () =>
    (await original()).map((item) => ({
      ...item,
      preflight: { status: "blocked", reasons: ["Full Xcode is missing"] },
    }));
  render(<App client={f.client} />);
  await screen.findByRole("option", { name: "SDK 8.0.5" });
  expect(screen.getByRole("button", { name: "Scan" })).toHaveProperty(
    "disabled",
    false,
  );
  expect(screen.queryByText("Full Xcode is missing")).toBeNull();
});

it("restores an existing live session after reload without opening another connection", async () => {
  const f = fixture();
  f.client.currentSession = () => Promise.resolve(f.run);
  const start = vi.fn<LabApi["start"]>().mockResolvedValue(f.run);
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
