# First-Pass Visualization 03 — `Calibrated Multichannel Waveform` (`Scientific WebGL`)

> **Plugin ID:** `scientific-waveform` (`pluginVersion: "1.0.0"`, `contractVersion: 1`, `configSchemaVersion: 1`)
> **Mode:** `scientific` (calibrated GPU oscilloscope via stock `webgl-plot@1.1.2`, MIT)
> **User Input Slots → Delivery Slots:** 1 user slot (`input`, `acceptedKinds: ["time_series"]`, `acceptedUnits: ["uV"]`, `channelArity: "any"`, `quickCycleEligible: true` `↻`: `TP9` → `AF7` → `AF8` → `TP10` → `All 4 Stacked`) → 1 direct delivery slot (`waveform`, `mode: "direct"`)
> **Resident GPU Budget:** `gpuContextsRequired: 1` (`gpuContextKind: "webgl2"`)
> **SDK Reference:** [`SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md`](../SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md) · [`06-vispy-and-scientific-webgl.md`](../research_comparison/06-vispy-and-scientific-webgl.md)

---

## 1. Purpose & Uniqueness

A **60 FPS GPU-accelerated oscilloscope** rendering exact calibrated `Float32` µV time-series waveforms with calibrated vertical (`±µV`) and horizontal (seconds) axes, marker overlays from existing `GET /api/captures/{id}/markers`, and explicit visual breaks for both hardware/source gaps and visualization queue drops.

- **Why it has unique properties:** Unlike [`01-none-raw-stream.md`](01-none-raw-stream.md), it provides GPU-rendered scrolling windows (`2 s`–`30 s`), calibrated `±µV` divisions, optional constant detrend, clipping telemetry, and marker overlays — with zero 8-bit quantization, zero frequency transform, and zero dynamic normalization (`Tier 1` numerical/calibrated fidelity).

---

## 2. Core Calculations & Edge-Case Rules (`C2-B`, `C2-E`)

| Step | Formula / Operation | Where Executed | Fidelity & Edge Cases |
| :--- | :--- | :--- | :--- |
| **Windowed float ring buffer (`ingest` / `render`)** | `ingest(DataIngestEvent)` appends each unique projected batch once into latest $W \cdot f_s$ `Float32Array` ring ($W \in [2, 30]\text{ s}$) with exact `elapsedSecs[]`; `render(RenderTickState)` draws only when `hasNewDataSinceLastRender` or dirty (`suspended_hidden` keeps ingesting into ring with 0 GPU draws) | Frontend (`WaveformRendererInstance`) | Unquantized floats, zero sample duplication across RAF ticks; flushed cleanly on scoped `reset(ResetEvent)` |
| **Optional constant detrend** | $y[n] = x[n] - \bar{x}_W$ (display-only DC shift; displays $\bar{x}_W$) | Frontend (`math/scaling.ts`) | Exact reversible linear shift; never mutates source data |
| **Calibrated viewport scale** | Linear map `[-scaleUv, +scaleUv] → [-1, +1]` WebGL NDC; preserves exact `4×` unclipped visual height ratio (`rtol = 1e-6`); counts clipped samples | Frontend (`webgl-plot@1.1.2` `WebglPlot.newThinLinePlotter()` / `WebglLinePlot`) | Fixed `scaleUv` (never auto-AGC); clamps out-of-range samples with visible clip counter |
| **Gap & transport-drop breaking** | Splits line strip on `discontinuityBeforeFirstSample !== "none"` **or** `vizTransportDropCountBeforeBatch > 0` with distinct visual shading | Frontend | Never draws deceptive straight lines across missing samples or dropped viz frames |

---

## 3. Property Inventory Table & Capabilities

Declared `capabilities`: `gpuContextKind: "webgl2"`, `gpuContextsRequired: 1`, `supportsFixedScaling: true`, `supportsDetrend: true`, `supportsDynamicNormalizationToggle: false`, `supportsSmoothingToggle: false`, `supportsPresetCatalog: false`, `supportsSeed: false`, `engineInternalEffects: []`.
Declared `configFields`: `scaleUv` (`number`, `25–500`, `µV`), `windowSeconds` (`enum`: `2` | `5` | `10` | `30`, `s`), `detrendConstant` (`boolean`), `showMarkers` (`boolean`).

| Typed SDK Property | Local Visual Property | Type & Range | Class | Layer | User-Adjustable Control |
| :--- | :--- | :--- | :---: | :---: | :--- |
| `time_series.samples` (`raw_signal` or `waveform_residual`) | `WebglLinePlot` (`WebglPlot.newThinLinePlotter(maxLines)` → `initLines([{ points, color }])`, `updateLineY(lineId, newY)`, `draw()`, `cleanup()`) | `Float32Array` (µV → NDC Y) | **`DIRECT`** | Mapping | Input cycle `↻` (`TP9` / `AF7` / `AF8` / `TP10` / `All 4 Stacked`) |
| `elapsedSecs[]` / `sampleTimestampsUs[]` / `replay` | Horizontal time axis (`s`) | `float` (seconds) | **`DIRECT`** | Mapping | `windowSeconds` (`2`–`30 s`) + Independent/Linked Playback |
| Config `scaleUv` | Vertical axis range (`±µV`) | `number` (`25`–`500 µV`) | **`MECHANICAL`** | Mapping | Fixed `±µV` scale slider (`configFields.scaleUv`) |
| Config `detrendConstant` | DC offset centering | `boolean` (default `true`) | **`MECHANICAL`** | Mapping | Detrend `ON / OFF` toggle |
| Local `clippedCount` | Clipping warning badge | `int` | **`DIRECT`** | Telemetry | Read-only clip counter per channel |
| `discontinuityBeforeFirstSample` & `vizTransportDropCountBeforeBatch` | Broken trace + shaded gap / drop band | Enum + `int` | **`DIRECT`** | Telemetry | Distinct styling for hardware gap vs. viz queue drop |
| `MarkerOverlayItem[]` (from `GET /api/captures/{id}/markers`) | Vertical annotated lines & range spans | Timestamp + label | **`DIRECT`** | Telemetry | `showMarkers` toggle |

---

## 4. Hover / Clickable `ⓘ` Mapping Info (Strictly One Line per Item)

| Severity | Single-Line Popover Item |
| :---: | :--- |
| Normal | `Y-Axis Trace → AF7 calibrated voltage (±100 µV fixed, Detrend ON, 0 clips)` |
| Normal | `X-Axis Timeline → Per-sample coordinates (10 s window, Loop ON)` |
| Normal | `Markers → Existing capture markers & confirmed blink-sync ticks` |
| Normal | `Dynamic Normalization → None (deferred in v1 per UD-01a; exact 4× linear ratios)` |
| **RED (`caveat`)** | `Contact quality unverified (N14) · Sample-relative clock uncalibrated (N13)` |
| **RED (`caveat`)** | *(Shown dynamically if `clippedCount > 0`)* `Clipping active on AF7 — raise ±µV scale` |

---

## 5. Cross-Mapping, Lifecycle & Deprecation

- Displays the unquantized calibrated µV waveform corresponding to [`01-none-raw-stream.md`](01-none-raw-stream.md), [`02-butterchurn-presets.md`](02-butterchurn-presets.md)'s 1,024-byte `timeByteArray`, and [`06-dual-source-comparison-delta.md`](06-dual-source-comparison-delta.md)'s `waveform_residual` (`B − A`).
- Acquires its resident WebGL lease from `GpuContextLeasePool` before cancellable `mount(container, signal)`, distinguishes `suspended_hidden` from `evicted_budget` (`dispose()` + `WEBGL_lose_context`), handles `webglcontextlost`/`restored`, and flushes cleanly on `reset(ResetEvent)`.
- Isolated under `frontend/src/visualization/plugins/scientific/waveform.ts`; removes cleanly via `registry.ts`.
