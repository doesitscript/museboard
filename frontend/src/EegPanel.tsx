/**
 * Athena acquisition: first-party bounded display consuming api.ts NativeEvent samples.
 * Related: App subscription and backend/labs/protocol.py; separate from contact validation.
 * Source/runtime/limits: docs/CAPABILITY-MAP.md#athena-acquisition.
 */
import type { NativeEvent } from "./api";

type Sample = Extract<NativeEvent, { type: "eeg" }>;
export const DISPLAY_SAMPLE_LIMIT = 160;

export default function EegPanel({
  samples,
  count,
}: Readonly<{
  samples: Sample[];
  count: number;
}>) {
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
      <p className="muted">
        Live preview uses a fixed vertical scale; small variations can look
        flat. This display does not verify electrode contact.
      </p>
      {!latest && (
        <p className="muted">
          Connect a compatible headband to display incoming EEG.
        </p>
      )}
      {latest?.channels.map((channel, index) => {
        // eslint-disable-next-line sonarjs/todo-tag -- User-approved deferred missing-data work.
        // TODO: Define and test missing values/channel changes in waveform and label.
        // Consider waveform gaps and an unavailable label instead of substituting zero.
        const points = samples
          .map((sample, position) =>
            [
              position * 4,
              70 -
                Math.max(-60, Math.min(60, (sample.values[index] ?? 0) / 20)),
            ].join(","),
          )
          .join(" ");
        return (
          <div key={channel} className="channel">
            <span>
              {channel}: {(latest.values[index] ?? 0).toFixed(2)}
            </span>
            <svg
              viewBox="0 0 640 140"
              role="img"
              aria-label={`${channel} waveform`}
            >
              <polyline
                points={points}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              />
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
