/**
 * First-party composition: acquisition events, readiness and activity capture.
 * Related backend/frontend files and origins: docs/CAPABILITY-MAP.md.
 */
import { useEffect, useRef, useState } from "react";
import type { Device, LabApi, LabCaseView, NativeEvent, Run } from "./api";
import DevicePanel from "./DevicePanel";
import SessionStatus from "./SessionStatus";
import type { RecordingStatus } from "./session-status";
import CapturePanel from "./CapturePanel";
import EegPanel, { DISPLAY_SAMPLE_LIMIT } from "./EegPanel";
import LabResults from "./LabResults";

type Sample = Extract<NativeEvent, { type: "eeg" }>;
const MAX_LOGS = 200;

// First-party readiness refresh reuses catalog checks; no BLE or session reset.
// Run/meaning: docs/NATIVE-EXAMPLES.md. Acquisition and selection are preserved.
export default function App({ client }: Readonly<{ client: LabApi }>) {
  const [cases, setCases] = useState<LabCaseView[]>([]);
  const [selected, setSelected] = useState("");
  const [devices, setDevices] = useState<Device[]>([]);
  const [device, setDevice] = useState("");
  const [run, setRun] = useState<Run | null>(null);
  const [streamOwner, setStreamOwner] = useState<Run | null>(null);
  const [runs, setRuns] = useState<Run[]>([]);
  const [state, setState] = useState("Disconnected");
  const [samples, setSamples] = useState<Sample[]>([]);
  const [count, setCount] = useState(0);
  const [logs, setLogs] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const lastSequence = useRef(-1);
  const [liveReady, setLiveReady] = useState(false);
  const [lastEegAt, setLastEegAt] = useState<number | null>(null);
  const [recordingStatus, setRecordingStatus] =
    useState<RecordingStatus | null>(null);

  useEffect(() => {
    let alive = true;
    void Promise.all([
      client.catalog(),
      client.runs(),
      client.currentSession?.() ?? Promise.resolve(null),
    ])
      .then(([items, history, current]) => {
        if (!alive) return;
        setCases(items);
        setSelected(
          items.find((item) => item.id === "macos-8.0.5")?.id ??
            items.at(0)?.id ??
            "",
        );
        setRuns(history);
        if (current) {
          lastSequence.current = -1;
          setRun(current);
          setStreamOwner(current);
          setState("Restoring view");
        }
      })
      .catch((reason: unknown) => {
        if (alive) setError(message(reason));
      });
    return () => {
      alive = false;
    };
  }, [client]);

  useEffect(() => {
    if (!run) return;
    return client.subscribe(
      run.id,
      (event) => {
        if (
          event.sdk_version !== run.sdk_version ||
          event.sequence <= lastSequence.current
        ) {
          setError("Unexpected SDK version or event ordering");
          return;
        }
        lastSequence.current = event.sequence;
        if (event.type === "eeg") {
          setLastEegAt(Date.now());
          setState("Connected");
          setSamples((previous) => [
            ...previous.slice(1 - DISPLAY_SAMPLE_LIMIT),
            event,
          ]);
          setCount((previous) => previous + 1);
        } else if (event.type === "connection") {
          setState(event.state.charAt(0).toUpperCase() + event.state.slice(1));
        } else if (event.type === "log" || event.type === "error") {
          setLogs((previous) => [...previous, event.message].slice(-MAX_LOGS));
          if (event.type === "error") setError(event.message);
        }
      },
      setError,
      () => {
        setRun(null);
        setState("Disconnected");
        void client
          .runs()
          .then(setRuns)
          .catch((reason: unknown) => {
            setError(message(reason));
          });
      },
    );
  }, [client, run]);

  async function action(work: () => Promise<void>) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await work();
    } catch (reason: unknown) {
      setError(message(reason));
    } finally {
      setBusy(false);
    }
  }

  function scan() {
    void action(async () => {
      const found = await client.scan(selected);
      setDevices(found);
      setDevice(found[0]?.id ?? "");
      setNotice(
        found.length
          ? `Found ${String(found.length)} device(s)`
          : "No headbands found",
      );
    });
  }

  function connect() {
    void action(async () => {
      const started = await client.start(selected, device);
      lastSequence.current = -1;
      setLastEegAt(null);
      setSamples([]);
      setCount(0);
      setLogs([]);
      setState("Connecting");
      setRun(started);
      setStreamOwner(started);
    });
  }

  function disconnect() {
    if (!run) return;
    void action(async () => {
      await client.stop(run.id);
      setRun(null);
      setState("Disconnected");
      setRuns(await client.runs());
    });
  }

  function refreshChecks() {
    void action(async () => {
      setCases(await client.catalog());
    });
  }

  return (
    <main>
      <PageHeader state={state} />
      <SessionStatus
        active={run !== null}
        connected={state === "Connected"}
        lastEegAt={lastEegAt}
        recording={recordingStatus}
        onLiveReadyChange={setLiveReady}
      />
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" aria-label="Operation status">
          {notice}
        </p>
      )}
      <DevicePanel
        cases={cases}
        selected={selected}
        devices={devices}
        device={device}
        busy={busy}
        active={run !== null}
        onCase={(id) => {
          setSelected(id);
          setDevices([]);
          setDevice("");
        }}
        onDevice={setDevice}
        onScan={scan}
        onConnect={connect}
        onDisconnect={disconnect}
      />
      <EegPanel samples={samples} count={count} />
      {client.capture && (
        <CapturePanel
          client={client.capture}
          runId={run?.id ?? null}
          connected={state === "Connected" && liveReady}
          onRecordingStatus={setRecordingStatus}
        />
      )}
      <LabResults
        cases={cases}
        runs={runs}
        selected={selected}
        refreshing={busy}
        onRefresh={refreshChecks}
      />
      <SdkLogs owner={streamOwner} logs={logs} />
    </main>
  );
}

function PageHeader({ state }: Readonly<{ state: string }>) {
  return (
    <header className="page-header">
      <div>
        <h1>MuseBoard</h1>
        <p>Live EEG acquisition and session diagnostics</p>
      </div>
      <span
        className="status"
        data-state={state}
        data-testid="connection-state"
        role="status"
      >
        {state}
      </span>
    </header>
  );
}

function SdkLogs({
  owner,
  logs,
}: Readonly<{ owner: Run | null; logs: string[] }>) {
  return (
    <section className="panel" aria-label="SDK logs">
      <h2>SDK logs</h2>
      {owner && (
        <p className="muted">
          SDK {owner.sdk_version} · Run {owner.id}
        </p>
      )}
      <pre>{logs.length ? logs.join("\n") : "No SDK messages yet."}</pre>
    </section>
  );
}

function message(reason: unknown): string {
  return reason instanceof Error
    ? reason.message
    : "The operation could not finish";
}
