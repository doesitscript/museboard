/**
 * Runtime status: configured acquisition transport check and saved session history.
 * Related: DevicePanel, RunLegend, App refresh and backend/acquisition/service.py.
 */
import type { Run, RuntimeView } from "./api";
import RunLegend from "./RunLegend";

const statuses: Record<Run["status"], string> = {
  queued: "Queued",
  running: "Running",
  passed: "Passed",
  failed: "Failed",
  blocked: "Blocked",
  cancelled: "Cancelled",
};

export default function RuntimeStatus({
  runtime,
  runs,
  onRefresh,
  refreshing = false,
}: Readonly<{
  runtime: RuntimeView | null;
  runs: Run[];
  onRefresh?: () => void;
  refreshing?: boolean;
}>) {
  return (
    <section className="panel" aria-label="Runtime status">
      <h2>Runtime status</h2>
      <p className="muted">
        Connection software receives and decodes headband data for live EEG,
        activity markers and saved recordings. These checks run when this page
        opens; refreshing them does not scan or connect Bluetooth.
      </p>
      {onRefresh && (
        <button disabled={refreshing} onClick={onRefresh}>
          Refresh readiness checks
        </button>
      )}
      <div className="table-container">
        <table aria-label="Configured runtime">
          <thead>
            <tr>
              <th scope="col">Runtime</th>
              <th scope="col">Version</th>
              <th scope="col">Connection software check</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">{runtime?.transport ?? "Unidentified"}</th>
              <td>{runtime?.transport_version ?? "Unverified"}</td>
              <td>
                {runtime?.status === "ready" ? "Available" : "Unavailable"}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="muted">
        Available means software prerequisites were found, not that a headband
        is connected. Use Scan, then Connect to test live acquisition.
      </p>
      <section className="run-history" aria-labelledby="recent-runs">
        <h3 id="recent-runs">Recent runs</h3>
        <RunLegend />
        {runs.length === 0 ? (
          <p className="muted">No recorded runs yet.</p>
        ) : (
          <ul>
            {runs.map((run) => (
              <li key={run.id}>
                <strong>
                  {run.kind === "build"
                    ? `Legacy build · SDK ${run.sdk_version}`
                    : `Session · ${transportName(run)}`}{" "}
                  · {statuses[run.status]}
                </strong>
                {run.kind === "session" &&
                  ` · ${String(run.packet_count)} EEG samples`}
                {run.kind === "session" && <p>{durationLabel(run)}</p>}
                {run.message && <p>{run.message}</p>}
                {run.artifact_path && <code>{run.artifact_path}</code>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}

function transportName(run: Run): string {
  const name = run.transport ?? "unrecorded transport";
  return run.transport_version ? `${name} ${run.transport_version}` : name;
}

function durationLabel(run: Run): string {
  if (!run.started_at || !run.ended_at) return "Duration unavailable";
  const seconds =
    (Date.parse(run.ended_at) - Date.parse(run.started_at)) / 1000;
  return Number.isFinite(seconds) && seconds >= 0
    ? `Duration: ${seconds.toFixed(1)} s (including connect and cleanup)`
    : "Duration unavailable";
}
