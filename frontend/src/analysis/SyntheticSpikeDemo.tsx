/** First-party teaching demo: generator → shared detector → waveform/peak list.
 * No capture writes or acquisition. See docs/CAPABILITY-MAP.md for removal.
 */
import { useState } from "react";
import type { AnalysisApi, SpikeDemo } from "./analysis-types";

export default function SyntheticSpikeDemo({
  api,
}: Readonly<{ api: Pick<AnalysisApi, "demo"> }>) {
  const [result, setResult] = useState<SpikeDemo | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function generate() {
    setBusy(true);
    setError("");
    setResult(null);
    try {
      setResult(await api.demo());
    } catch (reason: unknown) {
      setError(
        reason instanceof Error ? reason.message : "Could not generate demo.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label="Synthetic spike teaching demo">
      <h3>Try the spike detector with synthetic data</h3>
      <p className="muted">
        Three invented pulses on a three-second baseline. Synthetic amplitude
        units, 1000 samples/second; no headband or recording required. This does
        not identify real blinks.
      </p>
      <button
        disabled={busy}
        onClick={() => {
          void generate();
        }}
      >
        {busy ? "Generating synthetic demo…" : "Generate synthetic demo"}
      </button>
      {error && <p role="alert">{error}</p>}
      {result && <DemoResult result={result} />}
    </section>
  );
}

function DemoResult({ result }: Readonly<{ result: SpikeDemo }>) {
  const width = 900;
  const height = 240;
  const scale =
    100 / Math.max(result.threshold, ...result.samples.map(Math.abs));
  const x = (index: number) => (index / (result.samples.length - 1)) * width;
  const y = (value: number) => height / 2 - value * scale;
  const points = result.samples
    .map((value, index) => `${String(x(index))},${String(y(value))}`)
    .join(" ");
  return (
    <div>
      <p role="status">
        {result.injected_spikes} injected pulses · {result.candidates.length}{" "}
        detected candidates. Absolute threshold: {result.threshold} synthetic
        units. Dashed lines show ±threshold.
      </p>
      <svg
        role="img"
        aria-label="Synthetic signal and detected peaks"
        viewBox={`0 0 ${String(width)} ${String(height)}`}
        style={{ width: "100%", maxHeight: 260 }}
      >
        <line
          x1="0"
          y1={y(0)}
          x2={width}
          y2={y(0)}
          stroke="currentColor"
          opacity="0.25"
        />
        {[result.threshold, -result.threshold].map((value) => (
          <line
            key={value}
            x1="0"
            y1={y(value)}
            x2={width}
            y2={y(value)}
            stroke="currentColor"
            strokeDasharray="6 6"
            opacity="0.5"
          />
        ))}
        <polyline
          points={points}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        {result.candidates.map((peak) => (
          <circle
            key={peak.elapsed_seconds}
            cx={x(peak.elapsed_seconds * result.sample_rate_hz)}
            cy={y(peak.amplitude)}
            r="5"
            fill="currentColor"
          />
        ))}
      </svg>
      <p className="muted">
        Time: 0–3 seconds. Amplitude: arbitrary synthetic units.
      </p>
      <ul aria-label="Synthetic spike candidates">
        {result.candidates.map((peak) => (
          <li key={peak.elapsed_seconds}>
            <span>{peak.elapsed_seconds.toFixed(3)} s</span> · amplitude{" "}
            {peak.amplitude.toFixed(1)}
          </li>
        ))}
      </ul>
    </div>
  );
}
