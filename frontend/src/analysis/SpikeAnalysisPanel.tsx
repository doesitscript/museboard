/**
 * Stored-session analysis plus an explicitly separate in-memory teaching demo.
 * Related backend/analysis modules and source boundaries: docs/CAPABILITY-MAP.md.
 */
import SyntheticSpikeDemo from "./SyntheticSpikeDemo";
import { useEffect, useState } from "react";
import type { Capture, CaptureApi, Marker } from "../capture-types";
import type {
  AnalysisApi,
  AnalysisAlgorithm,
  AnalysisReportIndex,
  AnalysisRunResult,
} from "./analysis-types";
import { supportsResultSchema } from "./analysis-decode";

const REQUIRED_BLINK_LABELS = ["single-blink", "triple-blink"];

type BlinkSession = Readonly<{ capture: Capture; markers: Marker[] }>;
type Props = Readonly<{ captureApi: CaptureApi; analysisApi: AnalysisApi }>;

export default function SpikeAnalysisPanel({ captureApi, analysisApi }: Props) {
  const [sessions, setSessions] = useState<BlinkSession[]>([]);
  const [algorithms, setAlgorithms] = useState<AnalysisAlgorithm[]>([]);
  const [selectedCapture, setSelectedCapture] = useState("");
  const [selectedAlgorithm, setSelectedAlgorithm] = useState("");
  const [saved, setSaved] = useState<AnalysisReportIndex[]>([]);
  const [selectedReport, setSelectedReport] = useState("");
  const [result, setResult] = useState<AnalysisRunResult | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(true);

  useEffect(() => {
    let active = true;
    void Promise.all([
      loadBlinkSessions(captureApi),
      analysisApi
        .algorithms()
        .then((items) =>
          items.filter((algorithm) =>
            supportsResultSchema(algorithm.result_schema),
          ),
        ),
    ])
      .then(([blinkSessions, loadedAlgorithms]) => {
        if (!active) return;
        setSessions(blinkSessions);
        setAlgorithms(loadedAlgorithms);
        setSelectedCapture(
          blinkSessions.length === 1 ? blinkSessions[0].capture.id : "",
        );
        setSelectedAlgorithm(
          loadedAlgorithms.length === 1 ? loadedAlgorithms[0].id : "",
        );
      })
      .catch((reason: unknown) => {
        if (active) {
          setError(
            reason instanceof Error
              ? reason.message
              : "Could not load stored-session analysis.",
          );
        }
      })
      .finally(() => {
        if (active) setPending(false);
      });
    return () => {
      active = false;
    };
  }, [analysisApi, captureApi]);

  useEffect(() => {
    if (!selectedCapture || !selectedAlgorithm) return;
    let active = true;
    void analysisApi
      .list(selectedCapture, selectedAlgorithm)
      .then((entries) => {
        if (active) setSaved((current) => mergeSaved(entries, current));
      })
      .catch((reason: unknown) => {
        if (active) {
          setError(
            reason instanceof Error
              ? reason.message
              : "Could not load saved algorithm results.",
          );
        }
      });
    return () => {
      active = false;
    };
  }, [analysisApi, selectedAlgorithm, selectedCapture]);

  async function run() {
    setPending(true);
    setError("");
    setResult(null);
    try {
      const next = await analysisApi.run(selectedCapture, selectedAlgorithm);
      setResult(next);
      setSelectedReport(next.id);
      setSaved((current) => mergeSaved([reportIndex(next)], current));
    } catch (reason: unknown) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Stored-session analysis could not finish.",
      );
    } finally {
      setPending(false);
    }
  }

  async function reopen() {
    setPending(true);
    setError("");
    try {
      setResult(
        await analysisApi.get(
          selectedCapture,
          selectedAlgorithm,
          selectedReport,
        ),
      );
    } catch (reason: unknown) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Saved algorithm result could not be opened.",
      );
    } finally {
      setPending(false);
    }
  }

  const selected = sessions.find(
    (session) => session.capture.id === selectedCapture,
  );
  const selectedAlgorithmInfo = algorithms.find(
    (algorithm) => algorithm.id === selectedAlgorithm,
  );
  return (
    <section className="panel" aria-label="Stored-session spike analysis">
      <h2>Stored-session spike analysis</h2>
      <SyntheticSpikeDemo api={analysisApi} />
      <p className="muted">
        Select the saved blink-test recording marked with both{" "}
        <code>single-blink</code> and <code>triple-blink</code>. This analysis
        reads a stopped local capture only; it does not start acquisition.
      </p>
      {pending && !result && <p role="status">Loading or running analysis…</p>}
      {error && <p role="alert">{error}</p>}
      <SessionSelector
        sessions={sessions}
        algorithms={algorithms}
        selectedCapture={selectedCapture}
        selectedAlgorithm={selectedAlgorithm}
        pending={pending}
        loading={pending}
        onCapture={(id) => {
          setSelectedCapture(id);
          setResult(null);
          setSaved([]);
          setSelectedReport("");
        }}
        onAlgorithm={(id) => {
          setSelectedAlgorithm(id);
          setResult(null);
          setSaved([]);
          setSelectedReport("");
        }}
        onRun={() => {
          void run();
        }}
      />
      {selected && selectedAlgorithm && (
        <SavedResults
          entries={saved}
          selected={selectedReport}
          pending={pending}
          onSelect={setSelectedReport}
          onOpen={() => {
            void reopen();
          }}
        />
      )}
      {selected && (
        <p>
          Selected recording: {selected.capture.status} ·{" "}
          {selected.capture.sample_count} samples ·{" "}
          {REQUIRED_BLINK_LABELS.join(" + ")}
        </p>
      )}
      <AlgorithmStatus algorithm={selectedAlgorithmInfo} />
      <AnalysisOutput result={result} />
    </section>
  );
}

async function loadBlinkSessions(
  captureApi: CaptureApi,
): Promise<BlinkSession[]> {
  const captures = await captureApi.list();
  const stopped = captures.filter((capture) => capture.status !== "recording");
  const sessions = await Promise.all(
    stopped.map(async (capture) => ({
      capture,
      markers: await captureApi.markers(capture.id),
    })),
  );
  return sessions.filter(isBlinkTestSession);
}

function isBlinkTestSession(session: BlinkSession): boolean {
  const labels = new Set(
    session.markers.flatMap((marker) =>
      [marker.label, ...(marker.tags ?? [])].map((label) =>
        label.trim().toLowerCase(),
      ),
    ),
  );
  return REQUIRED_BLINK_LABELS.every((label) => labels.has(label));
}

function SessionSelector({
  sessions,
  algorithms,
  selectedCapture,
  selectedAlgorithm,
  pending,
  onCapture,
  onAlgorithm,
  loading,
  onRun,
}: Readonly<{
  sessions: BlinkSession[];
  algorithms: AnalysisAlgorithm[];
  selectedCapture: string;
  selectedAlgorithm: string;
  pending: boolean;
  loading: boolean;
  onCapture: (id: string) => void;
  onAlgorithm: (id: string) => void;
  onRun: () => void;
}>) {
  if (sessions.length === 0 && !loading) {
    return (
      <p role="status">
        No stopped recording has both required blink-test labels.
      </p>
    );
  }
  if (sessions.length === 0) return null;
  return (
    <>
      <div className="row">
        <label>
          Blink-test recording
          <select
            value={selectedCapture}
            onChange={(event) => {
              onCapture(event.target.value);
            }}
          >
            <option value="">Select the blink-test recording</option>
            {sessions.map(({ capture }) => (
              <option key={capture.id} value={capture.id}>
                {new Date(capture.started_at).toLocaleString()} ·{" "}
                {capture.sample_count} samples
              </option>
            ))}
          </select>
        </label>
        <label>
          Algorithm
          <select
            value={selectedAlgorithm}
            onChange={(event) => {
              onAlgorithm(event.target.value);
            }}
          >
            <option value="">Select an algorithm</option>
            {algorithms.map((algorithm) => (
              <option key={algorithm.id} value={algorithm.id}>
                {algorithm.name} · {algorithm.version}
              </option>
            ))}
          </select>
        </label>
        <button
          disabled={pending || !selectedCapture || !selectedAlgorithm}
          onClick={onRun}
        >
          Apply algorithm
        </button>
      </div>
      {!pending && algorithms.length === 0 && (
        <p role="status">
          No algorithm with a supported result view is registered.
        </p>
      )}
    </>
  );
}

function SavedResults({
  entries,
  selected,
  pending,
  onSelect,
  onOpen,
}: Readonly<{
  entries: AnalysisReportIndex[];
  selected: string;
  pending: boolean;
  onSelect: (id: string) => void;
  onOpen: () => void;
}>) {
  if (entries.length === 0) return null;
  return (
    <div className="row">
      <label>
        Saved algorithm result
        <select
          value={selected}
          onChange={(event) => {
            onSelect(event.target.value);
          }}
        >
          <option value="">Select a saved result</option>
          {entries.map((entry) => (
            <option key={entry.id} value={entry.id}>
              {new Date(entry.created_at).toLocaleString()} ·{" "}
              {entry.sample_count} samples · {entry.id.slice(0, 8)}
            </option>
          ))}
        </select>
      </label>
      <button disabled={pending || !selected} onClick={onOpen}>
        Open saved result
      </button>
    </div>
  );
}

function AlgorithmStatus({
  algorithm,
}: Readonly<{ algorithm: AnalysisAlgorithm | undefined }>) {
  if (algorithm?.status !== "implementation_pending") return null;
  return (
    <p className="blocker">
      This algorithm is scaffolded but not implemented yet. Apply is available
      to show its explicit pending result; no “no spikes” finding will be
      inferred.
    </p>
  );
}

function reportIndex(result: AnalysisRunResult): AnalysisReportIndex {
  return {
    id: result.id,
    capture_id: result.capture_id,
    algorithm_id: result.algorithm_id,
    algorithm_version: result.algorithm_version,
    created_at: result.created_at,
    sample_count: result.sample_count,
  };
}

function mergeSaved(
  first: AnalysisReportIndex[],
  second: AnalysisReportIndex[],
): AnalysisReportIndex[] {
  return Array.from(
    new Map([...second, ...first].map((entry) => [entry.id, entry])).values(),
  ).sort(
    (left, right) => Date.parse(right.created_at) - Date.parse(left.created_at),
  );
}

function AnalysisOutput({
  result,
}: Readonly<{ result: AnalysisRunResult | null }>) {
  if (!result) return null;
  if (result.result.status === "implementation_pending") {
    return (
      <div>
        <p role="status">{result.result.message}</p>
        <AnalysisProvenance result={result} />
      </div>
    );
  }
  return (
    <div>
      <p role="status">{result.result.message}</p>
      {result.result.candidates.length === 0 ? (
        <p>No spike candidates were returned.</p>
      ) : (
        <ul aria-label="Spike candidates">
          {result.result.candidates.map((candidate, index) => (
            <li
              key={`${candidate.channel}-${String(candidate.elapsed_seconds)}-${String(index)}`}
            >
              {candidate.elapsed_seconds.toFixed(3)} s · {candidate.channel} ·
              amplitude {candidate.amplitude}
            </li>
          ))}
        </ul>
      )}
      <AnalysisProvenance result={result} />
    </div>
  );
}

function AnalysisProvenance({
  result,
}: Readonly<{ result: AnalysisRunResult }>) {
  return (
    <details>
      <summary>Analysis source and limitations</summary>
      <p>
        Capture {result.capture_id} · {result.capture_status} ·{" "}
        {result.sample_count} samples · {result.algorithm_id}{" "}
        {result.algorithm_version}
      </p>
      <p>
        Source SHA-256 <code>{result.source_sha256}</code>
      </p>
      <p>
        Marker snapshot SHA-256 <code>{result.marker_snapshot_sha256}</code>
      </p>
      {result.warnings.map((warning) => (
        <p key={warning} className="muted">
          {warning}
        </p>
      ))}
    </details>
  );
}
