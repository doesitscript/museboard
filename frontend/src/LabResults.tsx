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
  busy,
  prepare,
  build,
}: Readonly<{
  cases: LabCaseView[];
  runs: Run[];
  selected: string;
  busy: boolean;
  prepare: () => void;
  build: () => void;
}>) {
  return (
    <section className="panel" aria-label="Lab results">
      <div className="section-title">
        <h2>Native examples</h2>
        <div className="row">
          <button disabled={busy || !selected} onClick={prepare}>
            Prepare selected
          </button>
          <button disabled={busy || !selected} onClick={build}>
            Build selected
          </button>
        </div>
      </div>
      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th scope="col">SDK</th>
              <th scope="col">Minimum macOS</th>
              <th scope="col">Build preflight</th>
              <th scope="col">Last build</th>
            </tr>
          </thead>
          <tbody>
            {cases.map((item) => {
              const build = runs.find(
                (run) => run.kind === "build" && run.case_id === item.id,
              );
              return (
                <tr key={item.id}>
                  <th scope="row">{item.sdk_version}</th>
                  <td>{item.minimum_macos}</td>
                  <td>
                    {item.preflight.status === "ready" ? "Ready" : "Blocked"}
                  </td>
                  <td>{build ? statuses[build.status] : "Pending"}</td>
                </tr>
              );
            })}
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
