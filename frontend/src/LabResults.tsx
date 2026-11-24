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
}: Readonly<{
  cases: LabCaseView[];
  runs: Run[];
  selected: string;
}>) {
  const current = cases.find((item) => item.id === selected);
  const build = runs.find(
    (run) => run.kind === "build" && run.case_id === selected,
  );
  return (
    <section className="panel" aria-label="Lab results">
      <h2>Runtime version</h2>
      <p className="muted">
        Configured acquisition runtime; readiness does not prove a live
        connection. Vendor sample SDK {current?.sdk_version ?? "unavailable"} is
        developer context.
      </p>
      <div className="table-container">
        <table aria-label="Configured runtime">
          <thead>
            <tr>
              <th scope="col">Runtime</th>
              <th scope="col">Version</th>
              <th scope="col">Acquisition readiness</th>
              <th scope="col">Sample build preflight</th>
              <th scope="col">Last sample build</th>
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
                  ? "Ready"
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
                    : `Session · ${transportName(run)} · sample SDK`}{" "}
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
