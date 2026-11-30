# First-Pass Visualization 03 — `Calibrated Multichannel Waveform` (`Scientific WebGL`)

> **Plugin ID:** `scientific-waveform` (`pluginVersion: "1.0.0"`, `contractVersion: 1`, `configSchemaVersion: 1`)
> **Mode:** `scientific` (calibrated GPU oscilloscope via stock `webgl-plot@1.1.2`, MIT)
> **Input Slots:** 1 slot (`input`) — `acceptedKinds: ["time_series"]`, `acceptedUnits: ["uV"]`, `channelArity: "any"`, `quickCycleEligible: true` (`↻`: `TP9` → `AF7` → `AF8` → `TP10` → `All 4 Stacked`)
> **Sources Supported:** Live Muse EEG, independent or linked Capture Replay, or `waveform_residual` (`time_series`) from Dual Delta
> **SDK Reference:** [`SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md`](../SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md) · [`06-vispy-and-scientific-webgl.md`](../research_comparison/06-vispy-and-scientific-webgl.md)

---

## 1. Purpose & Uniqueness

A **60 FPS GPU-accelerated oscilloscope** rendering exact calibrated `Float32` µV time-series waveforms with calibrated vertical (`±µV`) and horizontal (seconds) axes, SQLite point/range markers, blink-sync anchor ticks, and explicit visual breaks for both hardware/source gaps and visualization queue drops.

- **Why it has unique properties:** Unlike [`01-none-raw-stream.md`](01-none-raw-stream.md), it provides GPU-rendered scrolling time windows (`2 s`–`30 s`), calibrated `±µV` divisions, optional constant detrend, clipping telemetry, and marker overlays — with zero 8-bit quantization, zero frequency transform, and zero dynamic normalization.

---

## 2. Core Calculations & Edge-Case Rules

| Step | Formula / Operation | Where Executed | Fidelity & Edge Cases |
| :--- | :--- | :--- | :--- |
| **Windowed float ring buffer** | Retains latest $W \cdot f_s$ samples ($W \in [2, 30]\text{ s}$) per selected channel in `Float32Array` | Frontend (`WaveformRendererInstance`) | Exact unquantized floats; flushed cleanly on `onInputsChange` / `ResetEvent` (seek, loop wrap) |
| **Optional constant detrend** | $y[n] = x[n] - \bar{x}_W$ (display-only DC shift; displays $\bar{x}_W$) | Frontend (`math/scaling.ts`) | Exact reversible linear shift; never modifies source data |
| **Calibrated viewport scale** | Linear map `[-scaleUv, +scaleUv] → [-1, +1]` WebGL NDC; preserves exact `4×` unclipped visual height ratio (`rtol = 1e-6`); counts clipped samples | Frontend (`webgl-plot` VBO) | Fixed `scaleUv` (never auto-AGC); out-of-range samples clamped with visible clip counter |
| **Gap & transport-drop breaking** | Splits line strip on `sourceDiscontinuityReason !== "none"` **or** `vizTransportDropCount > 0` with distinct visual shading | Frontend | Never draws deceptive straight lines across missing samples or dropped viz frames |

---

## 3. Property Inventory Table & Capabilities

Declared `capabilities`: `gpuContextKind: "webgl2"`, `supportsFixedScaling: true`, `supportsDetrend: true`, `supportsDynamicNormalizationToggle: false`, `supportsSmoothingToggle: false`, `supportsPresetCatalog: false`, `supportsSeed: false`, `engineInternalEffects: []`.

| Typed SDK Property | Local Visual Property | Type & Range | Class | Layer | User-Adjustable Control |
| :--- | :--- | :--- | :---: | :---: | :--- |
| `time_series.samples` (`raw_signal` or `waveform_residual`) | `WebglLine` vertex Y array | `Float32Array` (µV) | **`DIRECT`** | Mapping | Input cycle `↻` (`TP9` / `AF7` / `AF8` / `TP10` / `All 4 Stacked`) |
| `timing` (`captureElapsedSec` / `replayClock`) | Horizontal time axis (`s`) | `float` (seconds) | **`DIRECT`** | Mapping | Window selector (`2 s`, `5 s`, `10 s`, `30 s`) + Independent/Linked Playback |
| Config `scaleUv` | Vertical axis range (`±µV`) | `number` (`25`–`500 µV`) | **`MECHANICAL`** | Mapping | Fixed `±µV` scale slider (never auto-AGC) |
| Config `detrendConstant` | DC offset centering | `boolean` (default `true`) | **`MECHANICAL`** | Mapping | Detrend `ON / OFF` toggle |
| Local `clippedCount` | Clipping warning badge | `int` | **`DIRECT`** | Telemetry | Read-only clip counter per channel |
| `timing.sourceDiscontinuityReason` & `vizTransportDropCount` | Broken trace + shaded gap / drop band | Enum + `int` | **`DIRECT`** | Telemetry | Distinct styling for hardware gap vs. viz queue drop |
| `markers.user` & `markers.sync_blink` | Vertical annotated lines & range spans | Timestamp + label | **`DIRECT`** | Telemetry | Toggle markers / sync anchors overlay |

---

## 4. Hover / Clickable `ⓘ` Mapping Info (Strictly One Line per Item)

| Severity | Single-Line Popover Item |
| :---: | :--- |
| Normal | `Y-Axis Trace → AF7 calibrated voltage (±100 µV fixed, Detrend ON, 0 clips)` |
| Normal | `X-Axis Timeline → 256 Hz sample clock (10 s window, Loop ON)` |
| Normal | `Markers → SQLite point/range markers & confirmed blink-sync ticks` |
| Normal | `Dynamic Normalization → None (exact linear µV ratios preserved)` |
| **RED (`caveat`)** | `Contact quality unverified (N14) · Sample-relative clock uncalibrated (N13)` |
| **RED (`caveat`)** | *(Shown dynamically if `clippedCount > 0`)* `Clipping active on AF7 — raise ±µV scale` |

---

## 5. Cross-Mapping, Lifecycle & Deprecation

- Displays the **unquantized calibrated µV waveform** corresponding to [`01-none-raw-stream.md`](01-none-raw-stream.md), [`02-butterchurn-presets.md`](02-butterchurn-presets.md)'s 8-bit `timeByteArray`, and [`06-dual-source-comparison-delta.md`](06-dual-source-comparison-delta.md)'s `waveform_residual` (`B − A`).
- Participates in `maxActiveWebGLContexts` budgeting, `suspended_hidden`, `webglcontextlost`/`restored` recovery, and idempotent `dispose()`.
- Isolated under `frontend/src/visualization/plugins/scientific/waveform.ts`; removes cleanly via `registry.ts`.
