# First-Pass Visualization 01 — `None (Raw Stream)`

> **Plugin ID:** `raw-stream`  
> **Mode:** `raw` (zero visualization layer applied)  
> **Input Arity:** `single` (quick-cycle `↻`: `TP9` → `AF7` → `AF8` → `TP10` → `All 4 Channels`)  
> **Sources Supported:** Live Muse EEG, Looping Saved Recording, Labeled Marker Range, or Delta Stream  
> **SDK Reference:** [`SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md`](../SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md)

---

## 1. Purpose & Uniqueness

This is the **no-visualization pass-through option** in every pane's dropdown. It applies **no spectral transform, no preset shader, no smoothing, and no dynamic normalization** — exposing the exact incoming `SignalFrame` stream directly (calibrated numeric µV readouts + minimal unstyled raw strip + sample/gap/clipping telemetry).

- **Why it has unique properties:** It is the only option whose core calculation is the **identity function** ($y(t) = x(t)$ in exact µV), serving as ground truth whenever you want to verify what the raw stream is doing underneath any creative or frequency-domain pane.

---

## 2. Core Calculations

| Step | Formula / Operation | Where Executed | Reversibility |
| :--- | :--- | :--- | :--- |
| **Pass-through** | $y_c[n] = x_c[n]\ (\mu\text{V})$ directly from `SignalFrame.valuesUv` | Frontend (zero DSP) | **Exact identity (100% lossless)** |
| **Window stats (display readout only)** | `min_uv`, `max_uv`, `latest_uv`, `sample_rate_hz`, `gap_flag` over visible buffer | Frontend | Read-only telemetry; never modifies samples |
| **Optional DC display center** | Display-only offset subtraction if toggled (mirrors existing `frontend/src/eeg-display.ts` contract) | Frontend display only | Raw numeric readout stays unmodified |

---

## 3. Property Inventory Table

| SDK Property ID | Local Visual Property | Type & Units | Class | Layer | User-Adjustable Control |
| :--- | :--- | :--- | :---: | :---: | :--- |
| `raw.channels_uv` | `samplesUv` | `Float32Array` (µV) | **`DIRECT`** | Mapping (identity) | Input cycle `↻` (`TP9` / `AF7` / `AF8` / `TP10` / `All`) |
| `clock.elapsed_sec` | `timestampUs` / `clockSec` | `number` (µs / s) | **`DIRECT`** | Mapping | Playback/Loop transport (`Play`, `Pause`, `Loop`, `Speed`) |
| `raw.timestamp_source` | `timestampSource` badge | `"sample-relative" \| "sdk-source"` | **`DIRECT`** | Telemetry | Read-only provenance badge |
| `raw.discontinuity_gap` | Gap highlight banner | `boolean` | **`DIRECT`** | Telemetry | Read-only gap indicator (never interpolated) |
| `markers.user` | Vertical marker ticks | Timestamp + label/tags | **`DIRECT`** | Telemetry | Show/hide markers toggle |
| `policy.dynamic_norm` | *Not applicable* | Always `false` | **`NO_DIRECT_EQUIVALENT`** | Disabled | Permanently OFF in raw mode |

---

## 4. Hover / Clickable `ⓘ` Mapping Info Example

| Visualizer Driver | Signal Analogy | Active Muse Binding | Layer |
| :--- | :--- | :--- | :--- |
| Raw Trace (`samplesUv`) | Direct unmodified PCM stream | `AF7` raw voltage (µV @ 256 Hz), no scaling/FFT | `Mapping (Identity)` |
| Stream Clock | Playback / capture timeline | `timestamp_us` (`sample-relative`), Loop: `ON` | `Mapping` |
| Dynamic Normalization | Auto-leveling / AGC | Disabled (not permitted in Raw Stream mode) | `Disabled` |

---

## 5. Cross-Mapping to Other First-Pass Visualizations

- Supplies the **unmodified µV ground truth** behind [`03-scientific-waveform.md`](03-scientific-waveform.md) (which adds calibrated GPU VBO plotting, multi-trace overlays, and clipping bounds) and behind the FFT inputs of [`04-scientific-spectrogram.md`](04-scientific-spectrogram.md), [`05-scientific-psd-and-bands.md`](05-scientific-psd-and-bands.md), and [`02-butterchurn-presets.md`](02-butterchurn-presets.md).

## 6. Deprecation / Removal Boundary
- Self-contained module `frontend/src/visualization/plugins/raw-stream/`; built-in fallback plugin so removing any third-party visualization package never leaves the workspace empty.
