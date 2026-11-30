/**
 * Athena acquisition: first-party bounded display consuming api.ts NativeEvent samples.
 * Related: App subscription and backend/acquisition/protocol.py; separate from contact validation.
 * Source/runtime/limits: docs/CAPABILITY-MAP.md#athena-acquisition.
 */
import type { NativeEvent } from "./api";
import { useState } from "react";
import { displayTrace, type DisplayMode } from "./eeg-display";

type Sample = Extract<NativeEvent, { type: "eeg" }>;
export const DISPLAY_SAMPLE_LIMIT = 160;

export default function EegPanel({
  samples,
  count,
}: Readonly<{
  samples: Sample[];
  count: number;
}>) {
  const [centering, setCentering] = useState<DisplayMode>("centered");
  const [halfRange, setHalfRange] = useState(50);
  const latest = samples.at(-1);
  return (
    <section className="panel" aria-label="EEG display">
      <div className="section-title">
        <h2>EEG channels</h2>
        <span>
          Samples received:{" "}
          <strong data-testid="eeg-sample-count">{count}</strong>
        </span>
      </div>
      <div className="row">
        <label>
          Display centering
          <select
            value={centering}
            onChange={(event) => {
              setCentering(
                event.target.value === "original" ? "original" : "centered",
              );
            }}
          >
            <option value="centered">Center each channel in its window</option>
            <option value="original">Original zero baseline</option>
          </select>
        </label>
        <label>
          Display half-range
          <select
            value={halfRange}
            onChange={(event) => {
              setHalfRange(Number(event.target.value));
            }}
          >
            {[10, 50, 200, 1200].map((value) => (
              <option key={value} value={value}>
                ±{value} recorded units
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="muted">
        Latest {samples.length} of up to {DISPLAY_SAMPLE_LIMIT} sample frames.
        Centering subtracts each window's amplitude midpoint for display only; a
        smaller half-range magnifies changes. Saved readings and analysis are
        unchanged. Amplitude units and electrode contact remain unvalidated.
      </p>
      {!latest && (
        <p className="muted">
          Connect a compatible headband to display incoming EEG.
        </p>
      )}
      {latest?.channels.map((channel) => {
        const trace = displayTrace(samples, channel, centering, halfRange);
        return (
          <div key={channel} className="channel">
            <span>
              {channel}:{" "}
              {trace.latest === null ? "Unavailable" : trace.latest.toFixed(2)}
            </span>
            <small className="muted">
              Display center {trace.center.toPrecision(4)} · ±{halfRange}{" "}
              recorded units · {trace.clipped} clipped · {trace.missing}{" "}
              missing. Missing readings leave gaps; connecting lines do not
              validate physical timing.
            </small>
            <svg
              viewBox="0 0 640 140"
              role="img"
              aria-label={`${channel} waveform`}
            >
              {trace.segments.map((segment) =>
                segment.length === 1 ? (
                  <circle
                    key={segment[0].x}
                    cx={segment[0].x}
                    cy={segment[0].y}
                    r="2"
                    fill="currentColor"
                  />
                ) : (
                  <polyline
                    key={segment[0].x}
                    points={segment
                      .map(({ x, y }) => `${String(x)},${String(y)}`)
                      .join(" ")}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  />
                ),
              )}
            </svg>
          </div>
        );
      })}
      {latest && (
        <p className="muted">
          {latest.timestamp_source === "sample-relative"
            ? "Sample-relative time"
            : "SDK timestamp"}
          : {latest.timestamp_us} µs · {latest.sdk_version}
        </p>
      )}
    </section>
  );
}
