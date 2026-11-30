# First-Pass Visualization 01 — `None (Raw Stream)`

> **Plugin ID:** `raw-stream` (`pluginVersion: "1.0.0"`, `contractVersion: 1`, `configSchemaVersion: 1`)
> **Mode:** `raw` (zero visualization transform applied)
> **Input Slots:** 1 slot (`input`) — `acceptedKinds: ["time_series"]`, `acceptedUnits: ["uV"]`, `channelArity: "any"`, `quickCycleEligible: true` (`↻`: `TP9` → `AF7` → `AF8` → `TP10` → `All 4 Channels`)
> **Sources Supported:** Live Muse EEG, independent or linked Capture Replay (full capture or labeled marker range), or `waveform_residual` (`time_series`) from Dual Delta
> **SDK Reference:** [`SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md`](../SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md)

---

## 1. Purpose & Uniqueness

The **no-visualization pass-through option** selectable in every pane's renderer dropdown (and the safe fallback renderer when an experiment references a removed third-party plugin via `PlaceholderPane`). Applies **no spectral transform, no preset shader, no smoothing, and no dynamic normalization** — exposing exact incoming `TimeSeriesFrame` values directly (numeric µV readouts, minimal unstyled raw strip, and explicit timing/gap/drop telemetry).

- **Why it has unique properties:** It is the only plugin whose core calculation is the **identity function** ($y(t) = x(t)$ in exact µV), serving as ground truth alongside exploratory or frequency-domain panes.

---

## 2. Core Calculations & Edge-Case Behavior

| Step | Formula / Operation | Where Executed | Reversibility & Edge Cases |
| :--- | :--- | :--- | :--- |
| **Pass-through** | $y_c[n] = x_c[n]\ (\mu\text{V})$ directly from `TimeSeriesFrame.samples` | Frontend (zero DSP) | **Exact identity (100% lossless)**; non-finite values rejected by `decode.ts` |
| **Window stats (readout only)** | `min_uv`, `max_uv`, `latest_uv`, `sample_rate_hz`, `sourceDiscontinuityReason`, `vizTransportDropCount` over visible buffer | Frontend | Read-only telemetry; never mutates samples; shows `"warming_up"`/`"ended"` when buffer empty |
| **Optional DC display center** | Display-only offset subtraction if toggled (mirrors `frontend/src/eeg-display.ts`) | Frontend display only | Raw numeric readout stays unmodified |
| **Incompatible input handling** | Binding `psd_spectrum`, `signed_spectral_delta`, or `relational_metrics` | Frontend (`SlotBinding` validator) | Rejected cleanly with `IncompatibleInputError` banner explaining `raw-stream` requires `time_series` |

---

## 3. Property Inventory Table

| Typed SDK Property | Local Visual Property | Type & Units | Class | Layer | User-Adjustable Control |
| :--- | :--- | :--- | :---: | :---: | :--- |
| `time_series.samples` (`raw_signal` or `waveform_residual`) | `samplesUv` | `Float32Array` (µV) | **`DIRECT`** | Mapping (identity) | Input cycle `↻` (`TP9` / `AF7` / `AF8` / `TP10` / `All`) |
| `timing` (`sourceSequence`, `sampleTimestampUs`, `captureElapsedSec`, `replayClock`) | Clock & loop telemetry | µs / s / `loopEpoch` | **`DIRECT`** | Mapping | Independent or Linked `PlaybackGroup` (`Play`, `Pause`, `Loop`, `Speed`, `Scrub`) |
| `timing.sourceDiscontinuityReason` & `sourceGapDurationSec` | Source gap highlight banner | Enum + seconds | **`DIRECT`** | Telemetry | Read-only (never interpolated) |
| `timing.vizTransportDropCount` | Visualization drop badge | `int` | **`DIRECT`** | Telemetry | Read-only — visually distinct from hardware/source gaps |
| `markers.user` & `markers.sync_blink` | Vertical marker ticks | Timestamp + label/tags | **`DIRECT`** | Telemetry | Show/hide markers toggle |
| `capabilities.supportsDynamicNormalizationToggle` | `false` (`engineInternalEffects: []`) | `boolean` | **`NO_DIRECT_EQUIVALENT`** | Disabled | Never shown in Raw Stream mode |

---

## 4. Hover / Clickable `ⓘ` Mapping Info (Strictly One Line per Item)

| Severity | Single-Line Popover Item |
| :---: | :--- |
| Normal | `Raw Trace → AF7 unmodified voltage (µV @ 256 Hz, zero transforms)` |
| Normal | `Clock → Sample-relative + host elapsed (Playback independent, Loop ON)` |
| Normal | `Dynamic Normalization → None (exact µV pass-through)` |
| **RED (`caveat`)** | `Contact quality unverified (N14) · Sample-relative clock uncalibrated (N13)` |
| **RED (`caveat`)** | *(Shown dynamically if `vizTransportDropCount > 0`)* `Visualization queue dropped N frames — raw recording unaffected` |

---

## 5. Cross-Mapping to Other First-Pass Visualizations

- Supplies the **unmodified µV ground truth** behind [`03-scientific-waveform.md`](03-scientific-waveform.md) (GPU calibrated plotting) and behind the upstream time-series inputs of [`02-butterchurn-presets.md`](02-butterchurn-presets.md), [`04-scientific-spectrogram.md`](04-scientific-spectrogram.md), [`05-scientific-psd-and-bands.md`](05-scientific-psd-and-bands.md), and [`06-dual-source-comparison-delta.md`](06-dual-source-comparison-delta.md).

## 6. Lifecycle & Deprecation Boundary

- `gpuContextKind: "none"` (or lightweight `canvas2d` strip — does **not** consume a WebGL context budget slot!).
- Isolated under `frontend/src/visualization/plugins/raw-stream/`; built-in fallback plugin so removing any third-party visualization package never leaves saved experiments unopenable.
