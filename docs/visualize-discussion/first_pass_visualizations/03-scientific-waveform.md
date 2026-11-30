# First-Pass Visualization 03 — `Calibrated Multichannel Waveform` (`Scientific WebGL`)

> **Plugin ID:** `scientific-waveform`  
> **Mode:** `scientific` (calibrated GPU line plotter via `webgl-plot`, MIT)  
> **Input Arity:** `single` (quick-cycle `↻`: `TP9` → `AF7` → `AF8` → `TP10` → `All 4 Stacked`)  
> **Sources Supported:** Live Muse EEG, Looping Saved Recording, Labeled Marker Range, or Delta Stream  
> **SDK Reference:** [`SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md`](../SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md) · [`06-vispy-and-scientific-webgl.md`](../research_comparison/06-vispy-and-scientific-webgl.md)

---

## 1. Purpose & Uniqueness

A **60 FPS GPU-accelerated oscilloscope** rendering exact µV time-series waveforms with calibrated vertical (µV) and horizontal (seconds) grid axes, SQLite point/range markers, blink-sync anchor ticks, and discontinuity gap breaks.

- **Why it has unique properties:** Unlike [`01-none-raw-stream.md`](01-none-raw-stream.md) (plain pass-through inspection), it provides **GPU-rendered scrolling time windows (`2s`–`30s`), explicit µV/division scaling, optional constant detrend, clipping indicators, and synchronized marker/event overlays** — with zero frequency-domain transform and zero dynamic normalization.

---

## 2. Core Calculations

| Step | Formula / Operation | Where Executed | Reversibility |
| :--- | :--- | :--- | :--- |
| **Windowed ring buffer** | Retains last $W \cdot 256$ samples ($W \in [2, 30]\text{ s}$) per active channel | Frontend (`Float32Array` ring) | Exact raw samples |
| **Optional constant detrend** | $y[n] = x[n] - \bar{x}_W$ (removes DC baseline drift for display only) | Frontend | Exact linear shift (mean $\bar{x}_W$ displayed) |
| **Calibrated viewport scale** | Maps `[-scaleUv, +scaleUv]` to `[-1, +1]` WebGL NDC; counts out-of-range clips | Frontend (`webgl-plot` VBO) | Exact linear scaling (`scaleUv` shown on Y-axis) |
| **Discontinuity breaking** | Splits line strip on `discontinuityGap === true` (never draws straight line across BLE drops) | Frontend | Preserves missing-data honesty |

---

## 3. Property Inventory Table

| SDK Property ID | Local Visual Property | Type & Range | Class | Layer | User-Adjustable Control |
| :--- | :--- | :--- | :---: | :---: | :--- |
| `raw.channels_uv` | `WebglLine` vertex Y array | `Float32Array` (µV) | **`DIRECT`** | Mapping | Input cycle `↻` (`TP9` / `AF7` / `AF8` / `TP10` / `All 4 Stacked`) |
| `clock.elapsed_sec` | Horizontal time axis (`s`) | `float` (seconds) | **`DIRECT`** | Mapping | Time window selector (`2 s`, `5 s`, `10 s`, `30 s`) + Loop transport |
| `policy.v_ref_uv` | Vertical axis range (`±µV`) | `number` (`25`–`500 µV`) | **`MECHANICAL`** | Mapping | Fixed `±µV` scale slider (never auto-AGC) |
| `policy.detrend_constant` | DC offset centering | `boolean` (default `true`) | **`MECHANICAL`** | Mapping | Detrend `ON / OFF` toggle |
| `raw.clipped_count` | Clipping warning badge | `int` | **`DIRECT`** | Telemetry | Read-only clip counter per channel |
| `raw.discontinuity_gap` | Broken trace + shaded gap band | `boolean` | **`DIRECT`** | Telemetry | Read-only gap highlight |
| `markers.user` & `markers.sync_blink` | Vertical annotated lines & range spans | Timestamp + label | **`DIRECT`** | Telemetry | Toggle markers / sync anchors overlay |

---

## 4. Hover / Clickable `ⓘ` Mapping Info (One Line per Item)

| Severity | Single-Line Popover Item |
| :---: | :--- |
| Normal | `Y-Axis Trace → AF7 calibrated voltage (±100 µV fixed, Detrend ON)` |
| Normal | `X-Axis Timeline → 256 Hz sample clock (10 s window)` |
| Normal | `Markers → SQLite point/range markers & confirmed blink-sync ticks` |
| Normal | `Dynamic Normalization → OFF (exact µV preserved)` |
| **RED (`caveat`)** | `Contact quality unverified (N14) · Sample-relative clock (N13)` |
| **RED (`caveat`)** | *(Shown dynamically if clipping > 0 or gap detected)* `Clipping active on AF7 — raise ±µV scale` |

---

## 5. Cross-Mapping to Other First-Pass Visualizations

- Displays the **exact calibrated µV waveform** whose byte-quantized version feeds `timeByteArray` in [`02-butterchurn-presets.md`](02-butterchurn-presets.md), whose sliding STFT produces [`04-scientific-spectrogram.md`](04-scientific-spectrogram.md), and whose subtraction across two inputs produces the waveform residual in [`06-dual-source-comparison-delta.md`](06-dual-source-comparison-delta.md).

## 6. Deprecation / Removal Boundary
- Isolated under `frontend/src/visualization/plugins/scientific/waveform.ts`; conforms to `VisualizationPlugin` and removes cleanly via `registry.ts`.
