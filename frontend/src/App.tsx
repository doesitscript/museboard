/**
 * First-party composition: acquisition events, readiness and activity capture.
 * Related backend/frontend files and origins: docs/CAPABILITY-MAP.md.
 */
import { useEffect, useState } from "react";
import type { Device, LabApi, LabCaseView, Run } from "./api";
import DevicePanel from "./DevicePanel";
import SessionStatus from "./SessionStatus";
import type { RecordingStatus } from "./session-status";
import CapturePanel from "./CapturePanel";
import EegPanel from "./EegPanel";
import LabResults from "./LabResults";
import { useAcquisitionView } from "./acquisition/useAcquisitionView";
import SessionRecovery from "./recovery/SessionRecovery";

// First-party readiness refresh reuses catalog checks; no BLE or session reset.
// Run/meaning: docs/NATIVE-EXAMPLES.md. Acquisition and selection are preserved.
export default function App({ client }: Readonly<{ client: LabApi }>) {
  const [cases, setCases] = useState<LabCaseView[]>([]);
  const [selected, setSelected] = useState("");
  const [devices, setDevices] = useState<Device[]>([]);
  const [device, setDeviceState] = useState(
    () => window.sessionStorage.getItem("museboard.lastDevice") ?? "",
  );
  function setDevice(id: string) {
    setDeviceState(id);
    if (id) window.sessionStorage.setItem("museboard.lastDevice", id);
    else window.sessionStorage.removeItem("museboard.lastDevice");
  }
  const [recoveryBusy, setRecoveryBusy] = useState(false);
  const [runs, setRuns] = useState<Run[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [liveReady, setLiveReady] = useState(false);
  const [recordingStatus, setRecordingStatus] =
    useState<RecordingStatus | null>(null);

  const {
    run,
    streamOwner,
    state,
    samples,
    count,
    logs,
    lastEegAt,
    adoptRun,
    clearRun,
    viewRevision,
  } = useAcquisitionView(client, setError, setRuns);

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
          current?.case_id ??
            items.find((item) => item.id === "macos-8.0.5")?.id ??
            items.at(0)?.id ??
            "",
        );
        setRuns(history);
        if (current) {
          adoptRun(current);
        }
      })
      .catch((reason: unknown) => {
        if (alive) setError(message(reason));
      });
    return () => {
      alive = false;
    };
  }, [client, adoptRun]);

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
      adoptRun(started);
    });
  }

  function disconnect() {
    if (!run) return;
    void action(async () => {
      await client.stop(run.id);
      clearRun();
      setRuns(await client.runs());
    });
  }

  function restoreRun(restored: Run) {
    setSelected(restored.case_id);
    adoptRun(restored);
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
        busy={busy || recoveryBusy}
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
      <SessionRecovery
        client={client}
        caseId={selected}
        deviceId={device}
        disabled={busy}
        onRestore={restoreRun}
        onBusyChange={setRecoveryBusy}
      />
      <EegPanel samples={samples} count={count} />
      {client.capture && (
        <CapturePanel
          client={client.capture}
          runId={run?.id ?? null}
          connected={state === "Connected" && liveReady}
          refreshKey={viewRevision}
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
