# 02 — Butterchurn (WebGL MilkDrop 2)

> **Category:** Browser-native WebGL MilkDrop 2 visualizer
> **Pinned upstream release (inspected `2026-11-30`, read-only HTTP):** [`butterchurn@2.6.7`](https://registry.npmjs.org/butterchurn/2.6.7) (`gitHead: d90f271be02969d8f16a3ed6b6960c971da6eff9`, tarball `butterchurn-2.6.7.tgz`, `sha512-BJiRA8L0L2+84uoG2SSfkp0kclBuN+vQKf217pK7pMlwEO2ZEg3MtO2/o+l8Qpr8Nbejg8tmL1ZHD1jmhiaaqg==`) + [`butterchurn-presets@2.4.7`](https://github.com/jberg/butterchurn-presets) (MIT)
> **Runtime:** JavaScript / TypeScript + WebGL2 directly inside the browser (React/Vite/Node)

---

## 1. Overview & MuseBoard Fit

**Butterchurn** is a MIT-licensed WebGL2 implementation of MilkDrop 2 written in JavaScript. It compiles MilkDrop presets (JSON-transpiled `.milk` files) into WebGL2 warp/composite shaders and runs inside an HTML `<canvas>`.

- **Best exploratory preset fit for MuseBoard's frontend:** MuseBoard already has a React + TypeScript + Vite frontend (`frontend/`). Butterchurn mounts inside a `<canvas>`, supports **multiple simultaneous independent instances** (governed by `GpuContextLeasePool`), and exposes a compact API (`createVisualizer`, `loadPreset`, `setRendererSize`, `render`).
- **Source-verified caveats (`2026-11-30` @ `d90f271b`):** Even when bypassing Web Audio `connectAudio(node)` via `render({ audioLevels, elapsedTime })`, stock Butterchurn still executes its own internal FFT over **1,024-byte** waveform inputs, runs `AudioLevels.updateAudioLevels()` (`longAvg` dynamic normalization + `*_att` smoothing), treats `elapsedTime: 0` as a **wall-clock fallback**, advances preset time via an FPS estimate, and uses unseeded global **`Math.random()`** (`supportsSeed: false`).

---

## 2. Source-Audited Input & Engine Behavior (`butterchurn@2.6.7` @ `d90f271b`)

Distinguishing the **unused default Web Audio path** (`connectAudio(audioNode)`) from MuseBoard's **selected Option A path** (`render({ audioLevels: { timeByteArray, timeByteArrayL, timeByteArrayR }, elapsedTime })`):

| Engine Surface / Symbol (`2.6.7` @ `d90f271b`) | Used in MuseBoard Option A? | Exact Format / Source Behavior | Internal Dynamic / Non-Deterministic Behavior |
| :--- | :---: | :--- | :--- |
| **`connectAudio(audioNode)`** ([`visualizer.js`](https://github.com/jberg/butterchurn/blob/d90f271be02969d8f16a3ed6b6960c971da6eff9/src/visualizer.js)) | **No** *(bypassed; `null` context statically accommodated)* | Default Web Audio `AnalyserNode` hook (`fftSize = 1024`). Not used in Option A. | Web Audio hardware rate + `AnalyserNode` polling avoided when feeding `render({ audioLevels })`. |
| **`audioLevels.timeByteArray`, `timeByteArrayL`, `timeByteArrayR`** ([`audioProcessor.js`](https://github.com/jberg/butterchurn/blob/d90f271be02969d8f16a3ed6b6960c971da6eff9/src/audio/audioProcessor.js)) | **Yes (Primary input)** | **`Uint8Array[1024]`** each (`[0..255]`, `128` = `0 µV`); internally derives 512 stereo display samples. Passing only 512 bytes leaves upper half stale — MuseBoard supplies full 1,024 bytes (`128`-padded during warmup/reset). | 8-bit quantization (`±0.5 LSB`); no Web Audio dB clamp on supplied bytes. |
| **Internal FFT (`fft.timeToFrequencyDomain`)** | **Engine-internal (not injectable)** | Computed internally from supplied 1,024-byte `timeByteArray`. Backend Welch PSD (`freqByteArray`) is **NOT** injectable through stock public API. | Splits bins into fixed audio-oriented low/mid/high buckets (not calibrated EEG Hz). |
| **Sub-bands `bass`, `mid`, `treb`, `*_att`, `vol`** ([`audioLevels.js`](https://github.com/jberg/butterchurn/blob/d90f271be02969d8f16a3ed6b6960c971da6eff9/src/audio/audioLevels.js)) | **Engine-internal (not injectable)** | Floats centered around `≈ 1.0` computed by `AudioLevels.updateAudioLevels()`. | **Always active in stock build:** running `longAvg` dynamic normalization + exponential `*_att` smoothing conceal absolute µV amplitude ratios. |
| **`render({ audioLevels, elapsedTime })`** ([`renderer.js`](https://github.com/jberg/butterchurn/blob/d90f271be02969d8f16a3ed6b6960c971da6eff9/src/rendering/renderer.js)) | **Yes (Active only)** | Tests `if (elapsedTime)` — **`0` falls back to wall-clock time**! Advances internal time via FPS estimate rather than assigning signal timestamp. | **Pause fix:** MuseBoard **stops calling `render()` completely while paused** and passes strictly positive `elapsedTime > 0` while active. |
| **Noise & preset equations** ([`noise.js`](https://github.com/jberg/butterchurn/blob/d90f271be02969d8f16a3ed6b6960c971da6eff9/src/noise/noise.js), [`presetEquationRunner.js`](https://github.com/jberg/butterchurn/blob/d90f271be02969d8f16a3ed6b6960c971da6eff9/src/equations/presetEquationRunner.js)) | **Engine-internal** | Calls global `Math.random()`; public factory/render API exposes **no seed parameter**. | **Unseeded (`supportsSeed: false`):** exploratory visuals are not seed-reproducible; do NOT monkey-patch global `Math.random`. |

---

## 3. Stock Integration Decision Under No-Major-Rewrite Policy (`F06`, `C2-F`, `UD-01a`)

1. **Selected Option A (`render({ audioLevels, elapsedTime })`):** Feed fixed-scaled, full **1,024-byte** EEG waveforms (`128`-padded during warmup/after `reset(ResetEvent)`) directly inside plugin-local `frontend/src/visualization/plugins/butterchurn/adapter.ts`.
2. **AudioContext vs. AudioWorklet nuance:** `visualizer.js` statically accommodates `null` `audioContext`. If Phase 0 browser smoke encounters a runtime issue with `null`, creating a silent unattached `AudioContext` is distinct from building an `AudioWorkletNode`; Option C (`AudioWorkletNode` → `connectAudio()`) is only a last-resort fallback if `render({ audioLevels })` itself fails runtime smoke.
3. **Truthful Capability UI (`UD-01a` accepted):** Stock Butterchurn is kept unmodified under the No-Major-Rewrite Policy. MuseBoard **never** shows a fake `Dynamic Normalization: OFF` toggle or fake Restart Seed control on Butterchurn; `SettingsDrawer` displays read-only stock-engine disclosures and `ⓘ` renders concise **RED** caveats.

---

## 4. Muse EEG Integration Path (Engine-Independent Plugin Contract)

Fits cleanly into MuseBoard's engine-independent `VisualizationPluginDescriptor` / `VisualizationRendererInstance` contract (`SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md` v0.4):

- **Data transport:** Backend streams engine-independent contiguous `TimeSeriesFrame` batches (`≤ 64` samples, `uV` @ `256 Hz`) inside `StreamEnvelope` over a lease-bound WebSocket (`frontend/src/api.ts` + `StreamManager`).
- **Plugin-local adapter (`plugins/butterchurn/adapter.ts`):** Converts bound `left` / `right` `TimeSeriesFrame` slots via fixed `vRefUv` + detrend + clip counter into `Uint8Array[1024]` arrays (`128` warmup padding). Core MuseBoard contracts never carry Butterchurn byte arrays.
- **Multi-instance lifecycle & resident GPU leases:** Each pane calls synchronous `createInstance()`, acquires `gpuContextsRequired: 1` from `GpuContextLeasePool` before cancellable `mount(container, signal)`, supports `suspended_hidden` vs `evicted_budget` (`dispose()` + `WEBGL_lose_context`), handles `webglcontextlost`/`restored`, and stops `render()` on pause.

---

## 5. Verdict for MuseBoard

| Dimension | Assessment |
| :--- | :--- |
| **Preset ecosystem** | Excellent (hundreds of MilkDrop2 presets via `butterchurn-presets@2.4.7`, MIT) |
| **MuseBoard React/TS integration** | **Best overall exploratory fit** — runs natively in-browser via `render({ audioLevels, elapsedTime })` (**planned Phase 0 runtime smoke** for Vite `8.3.1` / React `19.3.0` bundling and WebGL2 context stability) |
| **Multi-window / parallel instances** | Strong (works inside `dockview-react@8.9.0` with resident `GpuContextLeasePool`, `suspended_hidden`, and `evicted_budget`) |
| **Policy & reproducibility honesty** | Stock `2.6.7` has unavoidable internal FFT, `longAvg` AGC, FPS-estimated clock, and unseeded `Math.random()` (`supportsSeed: false`) — accepted under No-Major-Rewrite with read-only UI disclosures + RED `ⓘ` caveats; calibrated repeatable math is provided by Plugins `01`, `03`, `04`, `05`, and `06` |
| **Best role in MuseBoard** | **#1 Exploratory Preset Plugin** (paired with calibrated Scientific WebGL panes for exact µV, true EEG Hz, and `Tier 1` repeatability) |
