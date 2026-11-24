/**
 * Readiness report: first-party runtime/build summary and saved run history.
 * Related: DevicePanel, RunLegend, App refresh and backend/labs/service.py catalog.
 * Origins/run/replacement map: docs/CAPABILITY-MAP.md#readiness-report.
 */
import type { LabCaseView, Run } from "./api";
import RunLegend from "./RunLegend";

const statuses: Record<Run["status"], string> = {
  queued: "Queued",
  running: "Running",
  passed: "Passed",
  failed: "Failed",
  blocked: "Blocked",
  cancelled: "Cancelled",
};

export default function LabResults({
  cases,
  runs,
  selected,
  onRefresh,
  refreshing = false,
}: Readonly<{
  cases: LabCaseView[];
  runs: Run[];
  selected: string;
  onRefresh?: () => void;
  refreshing?: boolean;
}>) {
  const current = cases.find((item) => item.id === selected);
  const build = runs.find(
    (run) => run.kind === "build" && run.case_id === selected,
  );
  return (
    <section className="panel" aria-label="Lab results">
      <h2>Runtime version</h2>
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
              <th scope="col">Vendor example build check</th>
              <th scope="col">Last vendor example build</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">
                {current?.acquisition.transport ?? "Unidentified"}
              </th>
              <td>{current?.acquisition.transport_version ?? "Unverified"}</td>
              <td>
                {current?.acquisition.status === "ready"
                  ? "Available"
                  : "Unavailable"}
              </td>
              <td>
                {current?.preflight.status === "ready" ? "Ready" : "Blocked"}
              </td>
              <td>{build ? statuses[build.status] : "Not run"}</td>
            </tr>
          </tbody>
        </table>
      </div>
      {/* First-party readiness explanation; implementation and commands: docs/NATIVE-EXAMPLES.md. */}
      <p className="muted">
        Available means software prerequisites were found, not that a headband
        is connected. Use Scan, then Connect to test live acquisition.
      </p>
      <VendorBuildSummary current={current} />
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
                    ? "Build · SDK"
                    : `Session · ${transportName(run)} · vendor target`}{" "}
                  {run.sdk_version} · {statuses[run.status]}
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

function VendorBuildSummary({
  current,
}: Readonly<{ current: LabCaseView | undefined }>) {
  return (
    <>
      <p className="muted">
        Vendor example SDK {current?.sdk_version ?? "unavailable"}: the build
        check inspects macOS, Xcode and example inputs without compiling them. A
        blocked example build does not block OpenMuse recording. Developers run
        the separate sample build from the terminal when comparing vendor
        behavior; Not run means no saved build attempt for this selection.
      </p>
      {current && current.preflight.reasons.length > 0 && (
        <aside aria-label="Vendor example build blockers" className="muted">
          <strong>Vendor example build blockers</strong>
          <ul>
            {current.preflight.reasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </aside>
      )}
    </>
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
