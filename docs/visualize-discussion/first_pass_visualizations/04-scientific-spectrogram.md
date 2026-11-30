# First-Pass Visualization 04 — `Scrolling Time-Frequency Spectrogram` (WebGL2)

> **Plugin ID:** `scientific-spectrogram`  
> **Mode:** `scientific` (calibrated 2D WebGL2 scrolling texture heatmap)  
> **Input Arity:** `single` (quick-cycle `↻`: `TP9` → `AF7` → `AF8` → `TP10` → `All Channels Mean`)  
> **Sources Supported:** Live Muse EEG, Looping Saved Recording, Labeled Marker Range, or Delta Stream  
> **SDK Reference:** [`SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md`](../SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md) · [`06-vispy-and-scientific-webgl.md`](../research_comparison/06-vispy-and-scientific-webgl.md)

---

## 1. Purpose & Uniqueness

Renders a **continuous 2D time × frequency × power surface** (`0.5–100 Hz` vertical axis, scrolling seconds horizontal axis, calibrated color scale for spectral power density) using a WebGL2 ring-buffer texture (`texSubImage2D`).

- **Why it has unique properties:** It is the only first-pass visualization that preserves **both frequency and temporal locality simultaneously** — surfacing short-lived bursts, transient frequency shifts, and rhythmic onsets that disappear completely when averaged over time in a 1D PSD curve.

---

## 2. Core Calculations

| Step | Formula / Operation | Where Executed | Reversibility / Fidelity |
| :--- | :--- | :--- | :--- |
| **Sliding Hann-windowed STFT / Welch slice** | $P(t, f_k) = \text{Welch}(x[t-N..t],\ f_s=256,\ \text{window}=\text{hann},\ \text{detrend}=\text{constant})$ (`N = 256` or `512` samples, hop `32`–`64` samples) | Backend `spectral_stream.py` (computed once, shared with all panes!) | Exact documented spectral density (`µV²/Hz`) |
| **Fixed color-scale mapping** | Linear `P / P_max` OR explicit calibrated log-dB `10 * log10(P / P_ref)` clamped to `[minDb, maxDb]` (no auto-stretching per frame!) | Frontend WebGL2 fragment shader (colormap LUT) | Fixed color legend stays comparable across runs |
| **Gap column insertion** | Inserts an explicit blank/hatched vertical column whenever `discontinuityGap === true` | Frontend | Never smears spectrum across missing BLE intervals |

---

## 3. Property Inventory Table

| SDK Property ID | Local Visual Property | Type & Range | Class | Layer | User-Adjustable Control |
| :--- | :--- | :--- | :---: | :---: | :--- |
| `spectrum.bins_hz` | Vertical texture column (`psdUv2PerHz[]`) | `Float32Array` (`0.5–100 Hz`, `µV²/Hz`) | **`DIRECT`** | Mapping | Input cycle `↻` (`TP9` / `AF7` / `AF8` / `TP10` / `Mix`), Hz range zoom (`0.5–45 Hz` or `0.5–100 Hz`) |
| `clock.elapsed_sec` | Horizontal scrolling column index (`s`) | `float` (seconds) | **`DIRECT`** | Mapping | History duration (`10 s`, `30 s`, `60 s`) + Loop transport |
| `policy.freq_scale` | Vertical frequency axis spacing | `"linear" \| "log"` | **`MECHANICAL`** | Mapping | `Linear Hz` / `Log Hz` toggle (Log gives extra space to Delta/Theta/Alpha) |
| `policy.p_ref_power` | Fixed color-scale ceiling (`P_max` or `[minDb, maxDb]`) | `number` (`µV²/Hz` or dB) | **`MECHANICAL`** | Mapping | Fixed color-range sliders + `Linear` / `dB` power toggle (no frame-by-frame auto-AGC) |
| `raw.discontinuity_gap` | Blank/hatched vertical stripe | `boolean` | **`DIRECT`** | Telemetry | Read-only gap indicator |
| `markers.user` & `markers.sync_blink` | Vertical marker ticks along top axis | Timestamp + label | **`DIRECT`** | Telemetry | Toggle markers overlay |

---

## 4. Hover / Clickable `ⓘ` Mapping Info Example

| Visualizer Driver | Signal Analogy | Active Muse Binding | Layer |
| :--- | :--- | :--- | :--- |
| Column Intensity (Color) | Audio spectrogram magnitude | `AF7` Hann-windowed PSD (`µV²/Hz`, fixed scale `[-20..+30 dB]`, `256 Hz`) | `Mapping` |
| Frequency Axis (Y-axis) | Pitch / frequency axis | True EEG Hz (`0.5–45 Hz`, `Log` spacing) | `Mapping` |
| Time Axis (X-axis) | Scrolling audio timeline | Sample-relative clock (`30 s` window, hop `0.25 s`) | `Mapping` |
| Dynamic Normalization | Auto-contrast / AGC | `OFF` (fixed colormap preserves 4× amplitude differences across runs) | `Disabled` |

---

## 5. Cross-Mapping to Other First-Pass Visualizations

- Each vertical column in this spectrogram is the **instantaneous 1D spectrum** plotted as a curve in [`05-scientific-psd-and-bands.md`](05-scientific-psd-and-bands.md) and mapped into `freqByteArray` / `bass`/`mid`/`treb` inside [`02-butterchurn-presets.md`](02-butterchurn-presets.md).
- Feeding a **spectral delta stream** (`PSD_B − PSD_A`) from [`06-dual-source-comparison-delta.md`](06-dual-source-comparison-delta.md) turns this exact same renderer into a **time-frequency difference heatmap** (diverging blue/red colormap)!

## 6. Deprecation / Removal Boundary
- Isolated under `frontend/src/visualization/plugins/scientific/spectrogram.ts`; consumes backend `SignalFrame.spectrum` and removes cleanly via `registry.ts`.
