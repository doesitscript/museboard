/** First-party SVG views of saved waveform and spectral data from backend/analysis. */
import type { ChannelReview } from "./review-types";

const channelStatus = {
  valid: "Valid windows available",
  insufficient_data: "Insufficient data",
  flat: "Flat channel",
};

export default function ReviewCharts({
  channel,
}: Readonly<{ channel: ChannelReview }>) {
  const {
    name,
    status,
    alpha_relative,
    peak_hz,
    valid_windows,
    excluded_windows,
  } = channel;
  return (
    <section aria-label={name}>
      <h4>{name}</h4>
      <p>{channelStatus[status]}</p>
      <dl>
        <dt>Relative alpha power (8–13 Hz / 1–40 Hz)</dt>
        <dd>
          {alpha_relative === null
            ? "Unavailable"
            : `${(alpha_relative * 100).toFixed(1)}%`}
        </dd>
        <dt>Peak frequency</dt>
        <dd>{peak_hz === null ? "Unavailable" : `${String(peak_hz)} Hz`}</dd>
        <dt>Valid / excluded windows</dt>
        <dd>
          {valid_windows} / {excluded_windows}
        </dd>
      </dl>
      <Plot
        label={`${name} raw waveform`}
        xUnit="s"
        yUnit="Recorded amplitude"
        points={channel.waveform.map(({ seconds, value }) => ({
          x: seconds,
          y: value,
        }))}
      />
      <Plot
        label={`${name} power spectral density`}
        xUnit="Hz"
        yUnit="Recorded amplitude squared / Hz"
        points={channel.spectrum.map(({ frequency_hz, power }) => ({
          x: frequency_hz,
          y: power,
        }))}
      />
      <Plot
        label={`${name} alpha over time`}
        xUnit="s"
        yUnit="Relative alpha (%)"
        yLimits={[0, 100]}
        points={channel.alpha_windows.map(({ seconds, value }) => ({
          x: seconds,
          y: value * 100,
        }))}
      />
    </section>
  );
}

function Plot({
  label,
  xUnit,
  yUnit,
  points,
  yLimits,
}: Readonly<{
  label: string;
  xUnit: string;
  yUnit: string;
  points: { x: number; y: number }[];
  yLimits?: [number, number];
}>) {
  if (!points.length) return null;
  const x = points.map((point) => point.x);
  const y = points.map((point) => point.y);
  const xMin = Math.min(...x);
  const xMax = Math.max(...x);
  const [yMin, yMax] = yLimits ?? [Math.min(...y), Math.max(...y)];
  // Scale amplitude first so the span stays finite, even for values at opposite numeric extremes.
  const yScale = Math.max(Math.abs(yMin), Math.abs(yMax)) || 1;
  const ySpan = yMax / yScale - yMin / yScale;
  const coordinates = points.map((point) => ({
    x: xMin === xMax ? 320 : 12 + ((point.x - xMin) / (xMax - xMin)) * 616,
    y:
      ySpan === 0
        ? 70
        : 128 - ((point.y / yScale - yMin / yScale) / ySpan) * 116,
  }));
  const first = coordinates[0];
  return (
    <figure style={{ marginInline: 0 }}>
      <figcaption>
        {label} · {xMin.toFixed(2)}–{xMax.toFixed(2)} {xUnit} · {yUnit}{" "}
        {yMin.toPrecision(3)}–{yMax.toPrecision(3)}
      </figcaption>
      <div className="channel">
        <svg viewBox="0 0 640 140" role="img" aria-label={label}>
          {coordinates.length === 1 ? (
            <circle cx={first.x} cy={first.y} r="3" fill="currentColor" />
          ) : (
            <polyline
              points={coordinates
                .map(({ x, y }) => `${String(x)},${String(y)}`)
                .join(" ")}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            />
          )}
        </svg>
      </div>
    </figure>
  );
}
