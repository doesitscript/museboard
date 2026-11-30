# First-Pass Visualization 01 — `None (Raw Stream)`

> **Plugin ID:** `raw-stream` (`pluginVersion: "1.0.0"`, `contractVersion: 1`, `configSchemaVersion: 1`)
> **Mode:** `raw` (zero visualization transform applied)
> **User Input Slots → Delivery Slots:** 1 user slot (`input`, `acceptedKinds: ["time_series"]`, `acceptedUnits: ["uV"]`, `channelArity: "any"`, `quickCycleEligible: true` `↻`) → 1 direct delivery slot (`raw`, `mode: "direct"`, preserving `ChannelProjectionSpec`; acquires direct lease via `POST /api/visualization/leases` with zero unnecessary Welch/replay resources constructed)
> **Resident GPU Budget:** `gpuContextsRequired: 0` (`gpuContextKind: "none"`; never consumes a resident WebGL slot)
> **SDK Reference:** [`SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md`](../SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md)

---

## 1. Purpose & Uniqueness

The **no-visualization pass-through option** selectable in every pane's renderer dropdown and the safe fallback renderer when an experiment references a removed plugin via `PlaceholderPane`. Applies **no spectral transform, no preset shader, no smoothing, and no dynamic normalization** — exposing exact incoming contiguous `TimeSeriesFrame` values directly alongside original per-sample coordinates, discontinuity/drop telemetry, and marker overlays.

- **Why it has unique properties:** The only plugin whose core calculation is the **identity function** ($y(t) = x(t)$ in exact µV), serving as ground truth alongside exploratory or frequency-domain panes.

---

## 2. Core Calculations & Edge-Case Rules (`C2-B`, `C2-E`)

| Step | Formula / Operation | Where Executed | Fidelity & Edge Cases |
| :--- | :--- | :--- | :--- |
| **Pass-through (`ingest` / `render`)** | `ingest(DataIngestEvent)` records each arriving projected batch (`1 <= N <= 64`) once with exact `sampleSequences[]`, `sampleTimestampsUs[]`, `elapsedSecs[]`; `render(RenderTickState)` redraws only when `hasNewDataSinceLastRender` or dirty (`onBindingsChange` updates channel labels) | Frontend (zero DSP) | **Exact identity (100% lossless, zero batch duplication)**; non-finite values rejected by `decode.ts` |
| **Window stats (readout only)** | `min_uv`, `max_uv`, `latest_uv`, `sample_rate_hz`, `discontinuityBeforeFirstSample`, `vizTransportDropCountBeforeBatch` | Frontend | Read-only telemetry; never mutates samples; clears cleanly on `reset(ResetEvent)` |
| **Optional DC display center** | Display-only offset subtraction if toggled (`configFields.displayCenter`) | Frontend display only | Raw numeric readout stays unmodified |
| **Incompatible input handling** | Binding `psd_spectrum`, `signed_spectral_delta`, or `relational_metrics` | Frontend (`UserSlotBinding` validator) | Rejected cleanly with `IncompatibleInputError` banner explaining `raw-stream` requires `time_series` |

---

## 3. Property Inventory Table & Capabilities

Declared `capabilities`: `gpuContextKind: "none"`, `gpuContextsRequired: 0`, `supportsFixedScaling: false`, `supportsDetrend: false`, `supportsDynamicNormalizationToggle: false`, `supportsSmoothingToggle: false`, `supportsPresetCatalog: false`, `supportsSeed: false`, `engineInternalEffects: []`.
Declared `configFields`: `displayCenter` (`boolean`), `showMarkers` (`boolean`).

| Typed SDK Property | Local Visual Property | Type & Units | Class | Layer | User-Adjustable Control |
| :--- | :--- | :--- | :---: | :---: | :--- |
| `time_series.samples` (`raw_signal` or `waveform_residual`) | `samplesUv` | `Float32Array` (µV) | **`DIRECT`** | Mapping (identity) | Input cycle `↻` (`TP9` / `AF7` / `AF8` / `TP10` / `All`) |
| `sampleSequences[]`, `sampleTimestampsUs[]`, `elapsedSecs[]`, `replay` | Exact per-sample clock & loop telemetry | µs / s / `loopEpoch` | **`DIRECT`** | Mapping | Independent or Linked `PlaybackGroup` (`Play`, `Pause`, `Loop`, `Speed`, `Scrub`) |
| `discontinuityBeforeFirstSample` & `gapDurationBeforeFirstSampleSec` | Source gap highlight banner | Enum + seconds | **`DIRECT`** | Telemetry | Read-only (never interpolated) |
| `vizTransportDropCountBeforeBatch` | Visualization drop badge | `int` | **`DIRECT`** | Telemetry | Read-only — visually distinct from hardware/source gaps |
| `MarkerOverlayItem[]` (from `GET /api/captures/{id}/markers`) | Vertical marker ticks | Timestamp + label/tags | **`DIRECT`** | Telemetry | `showMarkers` toggle in `SettingsDrawer` |

---

## 4. Hover / Clickable `ⓘ` Mapping Info (Strictly One Line per Item)

| Severity | Single-Line Popover Item |
| :---: | :--- |
| Normal | `Raw Trace → AF7 unmodified voltage (µV @ 256 Hz, zero transforms)` |
| Normal | `Clock → Sample-relative + host elapsed (independent playback, Loop ON)` |
| Normal | `Dynamic Normalization → None (deferred in v1 per UD-01a; exact µV pass-through)` |
| **RED (`caveat`)** | `Contact quality unverified (N14) · Sample-relative clock uncalibrated (N13)` |
| **RED (`caveat`)** | *(Shown dynamically if `vizTransportDropCount > 0`)* `Visualization queue dropped N frames — raw recording unaffected` |

---

## 5. Cross-Mapping & Deprecation Boundary

- Supplies the **unmodified µV ground truth** behind [`03-scientific-waveform.md`](03-scientific-waveform.md) and the upstream time-series inputs of [`02-butterchurn-presets.md`](02-butterchurn-presets.md), [`04-scientific-spectrogram.md`](04-scientific-spectrogram.md), [`05-scientific-psd-and-bands.md`](05-scientific-psd-and-bands.md), and [`06-dual-source-comparison-delta.md`](06-dual-source-comparison-delta.md).
- Isolated under `frontend/src/visualization/plugins/raw-stream/`; built-in fallback plugin so removing any third-party package never leaves saved experiments unopenable.
