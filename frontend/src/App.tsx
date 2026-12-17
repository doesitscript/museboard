/**
 * First-party composition: acquisition events, runtime readiness and activity capture.
 * Related backend/frontend files and origins: docs/CAPABILITY-MAP.md.
 */
import { useEffect, useState } from "react";
import type { AcquisitionApi, Device, Run, RuntimeView } from "./api";
import DevicePanel from "./DevicePanel";
import SessionStatus from "./SessionStatus";
import type { RecordingStatus } from "./session-status";
import CapturePanel from "./CapturePanel";
import EegPanel from "./EegPanel";
import RuntimeStatus from "./RuntimeStatus";
import { useAcquisitionView } from "./acquisition/useAcquisitionView";
import SessionRecovery from "./recovery/SessionRecovery";
import { VisualizationWorkspace } from "./visualization/components/VisualizationWorkspace";

export default function App({ client }: Readonly<{ client: AcquisitionApi }>) {
  const [runtime, setRuntime] = useState<RuntimeView | null>(null);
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
  const [vizEnabled, setVizEnabled] = useState(false);
  const [activeView, setActiveView] = useState<"acquisition" | "visualization">(
    "acquisition",
  );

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
    void Promise.allSettled([
      client.runtime(),
      client.runs(),
      client.currentSession?.() ?? Promise.resolve(null),
    ])
      .then(([status, history, current]) => {
        if (!alive) return;
        // Independent startup reads: unavailable history must not disable Scan.
        if (status.status === "fulfilled") setRuntime(status.value);
        if (history.status === "fulfilled") setRuns(history.value);
        if (current.status === "fulfilled" && current.value) {
          adoptRun(current.value);
        }
        const failures = [status, history, current].filter(
          (result) => result.status === "rejected",
        );
        if (failures.length) {
          setError(failures.map((result) => message(result.reason)).join("; "));
        }
      })
      .catch((reason: unknown) => {
        if (alive) setError(message(reason));
      });
    if (client.visualization) {
      void client.visualization
        .status()
        .then((vizStatus) => {
          if (alive) setVizEnabled(vizStatus.enabled);
        })
        .catch(() => {
          if (alive) setVizEnabled(false);
        });
    }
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
      setNotice("");
      setError(message(reason));
    } finally {
      setBusy(false);
    }
  }

  function scan() {
    void action(async () => {
      setNotice("Scanning for nearby headbands…");
      const found = await client.scan();
      setDevices(found);
      setDevice(found[0]?.id ?? "");
      setNotice(
        found.length
          ? `Found ${String(found.length)} device(s)`
          : "No headbands found. Power on the unplugged headband, keep it nearby, and scan again. Check Bluetooth permission if it is still missing.",
      );
    });
  }

  function connect() {
    void action(async () => {
      const started = await client.start(device);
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
    adoptRun(restored);
  }

  function refreshChecks() {
    void action(async () => {
      setRuntime(await client.runtime());
    });
  }

  return (
    <main className={activeView === "visualization" ? "viz-wide" : undefined}>
      <PageHeader state={state} />
      {vizEnabled && client.visualization && (
        <WorkspaceViewTabs activeView={activeView} onChange={setActiveView} />
      )}
      {activeView === "visualization" && vizEnabled && client.visualization ? (
        <VisualizationWorkspace
          client={client.visualization}
          captureApi={client.capture}
        />
      ) : (
        <>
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
            runtime={runtime}
            devices={devices}
            device={device}
            busy={busy || recoveryBusy}
            active={run !== null}
            onDevice={setDevice}
            onScan={scan}
            onConnect={connect}
            onDisconnect={disconnect}
          />
          <SessionRecovery
            client={client}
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
          <RuntimeStatus
            runtime={runtime}
            runs={runs}
            refreshing={busy}
            onRefresh={refreshChecks}
          />
          <ConnectionLogs owner={streamOwner} logs={logs} />
        </>
      )}
    </main>
  );
}

function WorkspaceViewTabs({
  activeView,
  onChange,
}: Readonly<{
  activeView: "acquisition" | "visualization";
  onChange: (view: "acquisition" | "visualization") => void;
}>) {
  return (
    <nav className="viz-mode-tabs" aria-label="Workspace views">
      <button
        type="button"
        aria-pressed={activeView === "acquisition"}
        data-testid="tab-acquisition"
        onClick={() => {
          onChange("acquisition");
        }}
      >
        Acquisition &amp; Capture
      </button>
      <button
        type="button"
        aria-pressed={activeView === "visualization"}
        data-testid="tab-visualization"
        onClick={() => {
          onChange("visualization");
        }}
      >
        Visualization Workspace
      </button>
    </nav>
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

function ownerSource(owner: Run | null): string | null {
  if (!owner) return null;
  if (!owner.transport) return owner.sdk_version;
  return owner.transport_version
    ? `${owner.transport} ${owner.transport_version}`
    : owner.transport;
}

function ConnectionLogs({
  owner,
  logs,
}: Readonly<{ owner: Run | null; logs: string[] }>) {
  const source = ownerSource(owner);
  return (
    <section className="panel" aria-label="Connection logs">
      <h2>Connection logs</h2>
      {owner && source && (
        <p className="muted">
          {source} · Run {owner.id}
        </p>
      )}
      <pre>{logs.length ? logs.join("\n") : "No connection messages yet."}</pre>
    </section>
  );
}

function message(reason: unknown): string {
  return reason instanceof Error
    ? reason.message
    : "The operation could not finish";
}
