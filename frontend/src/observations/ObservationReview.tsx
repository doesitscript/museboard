/** First-party finished-capture review from docs/brain-model-research/FIRST-PASS-IMPLEMENTATION.md. */
import { useEffect, useRef, useState } from "react";
import type { Capture, Marker } from "../capture-types";
import { ReviewRequestError } from "./review-api";
import ReviewCharts from "./ReviewCharts";
import type { Review, ReviewApi, ReviewIndex } from "./review-types";

type Props = Readonly<{
  capture: Capture;
  markers: Marker[];
  client: ReviewApi;
}>;

export default function ObservationReview(props: Props) {
  if (props.capture.status === "recording") return null;
  // A different recording starts a fresh view, even before its requests finish.
  return <StoppedReview key={props.capture.id} {...props} />;
}

function completedRanges(markers: Marker[], captureId: string) {
  const ends = new Map(
    markers
      .filter(
        (marker) =>
          marker.capture_id === captureId && marker.kind === "range_end",
      )
      .map((marker) => [marker.range_id, marker]),
  );
  return markers.flatMap((start) => {
    const end = ends.get(start.range_id);
    if (
      start.capture_id !== captureId ||
      start.kind !== "range_start" ||
      !start.range_id ||
      !end ||
      end.at_seconds < start.at_seconds
    )
      return [];
    return [{ id: start.range_id, start, end }];
  });
}

function StoppedReview({ capture, markers, client }: Props) {
  const [range, setRange] = useState("");
  const [saved, setSaved] = useState<ReviewIndex[]>([]);
  const [selected, setSelected] = useState("");
  const [report, setReport] = useState<Review | null>(null);
  const [error, setError] = useState("");
  const [listError, setListError] = useState("");
  const [listAttempt, setListAttempt] = useState(0);
  const [pending, setPending] = useState(false);
  const request = useRef(0);
  const { id } = capture;
  const ranges = completedRanges(markers, id);
  const activeRange = ranges.some((item) => item.id === range) ? range : "";

  useEffect(() => {
    let active = true;
    void client
      .list(id)
      .then((entries) => {
        if (active) setSaved((current) => mergeSaved(current, entries));
      })
      .catch(() => {
        if (active) setListError("Could not load saved reviews.");
      });
    return () => {
      active = false;
    };
  }, [client, id, listAttempt]);

  function reset() {
    request.current += 1;
    setSelected("");
    setReport(null);
    setError("");
    setPending(false);
  }

  function load(kind: "generate" | "reopen", reportId = "") {
    reset();
    setSelected(reportId);
    setPending(true);
    const sequence = request.current;
    const result =
      kind === "generate"
        ? client.create(id, activeRange || null)
        : client.get(id, reportId);
    void result
      .then((entry) => {
        // Creating a report persists it even when the visible interval changes.
        // Keep its index discoverable without replacing the newer visible view.
        if (kind === "generate")
          setSaved((current) => mergeSaved([entry], current));
        if (sequence !== request.current) return;
        setSaved((current) => mergeSaved([entry], current));
        setSelected(entry.id);
        setReport(entry);
      })
      .catch((reason: unknown) => {
        if (sequence !== request.current) return;
        const details =
          reason instanceof ReviewRequestError ? reason.message : "Try again.";
        setError(`Could not ${kind} the review. ${details}`);
        setSelected("");
      })
      .finally(() => {
        if (sequence === request.current) setPending(false);
      });
  }

  return (
    <section aria-label="Observation review">
      <h3>Observation review</h3>
      <div className="row">
        <label>
          Review interval
          <select
            value={activeRange}
            onChange={(event) => {
              reset();
              setRange(event.target.value);
            }}
          >
            <option value="">Whole recording</option>
            {ranges.map(({ id: rangeId, start, end }) => (
              <option key={rangeId} value={rangeId}>
                {start.label} · {start.at_seconds.toFixed(3)}–
                {end.at_seconds.toFixed(3)} s
              </option>
            ))}
          </select>
        </label>
        <button
          disabled={pending}
          onClick={() => {
            load("generate");
          }}
        >
          Generate review
        </button>
        <label>
          Saved review
          <select
            value={selected}
            onChange={(event) => {
              const entry = saved.find(
                (item) => item.id === event.target.value,
              );
              if (entry) {
                setRange(entry.range_id ?? "");
                load("reopen", entry.id);
              } else reset();
            }}
          >
            <option value="">Select a saved review</option>
            {saved.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {new Date(entry.created_at).toLocaleString()} ·{" "}
                {entry.range_id === null ? "Whole recording" : "Range"} ·{" "}
                {entry.labels.join(", ") || "Unlabeled"} · {entry.sample_count}{" "}
                samples · {entry.id.slice(0, 8)}
              </option>
            ))}
          </select>
        </label>
      </div>
      {pending && <p role="status">Loading observation review…</p>}
      {listError && (
        <div>
          <p role="alert">{listError}</p>
          <button
            onClick={() => {
              setListError("");
              setListAttempt((attempt) => attempt + 1);
            }}
          >
            Retry saved reviews
          </button>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      {report && <ReportSnapshot report={report} />}
    </section>
  );
}

function mergeSaved(
  first: ReviewIndex[],
  second: ReviewIndex[],
): ReviewIndex[] {
  return Array.from(
    new Map([...second, ...first].map((entry) => [entry.id, entry])).values(),
  ).sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
}

function ReportSnapshot({ report }: Readonly<{ report: Review }>) {
  return (
    <div>
      <p>
        {report.range_id === null ? "Whole recording" : "Completed range"} ·{" "}
        {report.sample_count} samples · nominal {report.sample_rate_hz} Hz ·
        recording {report.capture_status}
      </p>
      <p>Saved labels: {report.labels.join(", ") || "None"}</p>
      <p className="muted">
        Waveforms show bounded min/max previews over observed elapsed time.
        Connecting lines can span excluded or unobserved intervals. Download EEG
        CSV for the original recorded samples.
      </p>
      <p className="muted">
        Labels describe user observations. Relative alpha is a fraction of
        frequency-band power. Contact quality is unknown. Physical timing,
        packet loss and amplitude units remain unvalidated. These results cannot
        establish mental state or causes.
      </p>
      {report.warnings.length > 0 && (
        <ul aria-label="Review warnings">
          {report.warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      )}
      {report.channels.length === 0 && (
        <p>No channel samples in this interval.</p>
      )}
      {report.channels.map((channel) => (
        <ReviewCharts key={channel.name} channel={channel} />
      ))}
      <details>
        <summary>Saved review source and marker revisions</summary>
        <p>
          {new Date(report.created_at).toLocaleString()} ·{" "}
          {report.algorithm_version}
        </p>
        <p>
          Source SHA-256{" "}
          <code style={{ overflowWrap: "anywhere" }}>
            {report.source_sha256}
          </code>
        </p>
      </details>
      <p>
        Saved marker values and revisions reflect the time this review was
        generated. Generate a review again to use the current markers.
      </p>
      {report.markers.length > 0 && (
        <ul aria-label="Saved marker snapshot">
          {report.markers.map((marker) => (
            <li key={marker.id}>
              {marker.at_seconds.toFixed(3)} s ·{" "}
              {marker.kind.replaceAll("_", " ")} · {marker.label}
              {marker.tags?.length ? ` · ${marker.tags.join(", ")}` : ""} ·
              revision {marker.revision}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
