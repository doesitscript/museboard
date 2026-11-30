# 03 — Winamp AVS (Advanced Visualization Studio) & Webvs

> **Category:** Modular node-based audio visualization engine & classic Winamp plugin contract  
> **Primary upstreams:** Classic Winamp SDK (`vis.h` / `winampVisModule`), [visbot/webvs](https://github.com/visbot/webvs) (MIT/BSD web WebGL port), [grandchild/AVS-File-Decoder](https://github.com/grandchild/AVS-File-Decoder) (`webvsc`)  
> **Runtime:** Native AVS is legacy Windows 32-bit x86 (`vis_avs.dll`); **Webvs** is JavaScript/TypeScript + WebGL in the browser

---

## 1. Overview & MuseBoard Fit

In the conversation, **Winamp** was cited as the architectural gold standard for how a visualization plugin ecosystem works — specifically **MilkDrop** and **Advanced Visualization Studio (AVS)**.

Understanding Winamp AVS matters for two separate reasons:
1. **Architectural contract (`winampVisModule`):** Winamp's classic visualization plugin ABI is remarkably simple and clean: the host hands the plugin **two fixed-size stereo arrays** — a 576-sample waveform and a 576-bin spectrum — plus sample rate and channel count. That exact contract is a great blueprint for MuseBoard's EEG compatibility adapter.
2. **Modular preset engine (AVS / Webvs):** Unlike MilkDrop (fixed warp+composite shader pipeline), AVS lets users stack modular visual effects (**Render** → **Trans** → **Misc**), including **SuperScope** (programmable math curves reading `getosc()` and `getspec()`). **Webvs** brings a subset of AVS presets to browser WebGL, though with a smaller active ecosystem than Butterchurn.

---

## 2. Music / Audio Capabilities Used by Winamp (`vis.h`) & AVS / Webvs

| Capability / Music Feature | Exact Engine API / Variable | Domain | Expected Range / Format | Internal Dynamic Processing? |
| :--- | :--- | :--- | :--- | :--- |
| **Stereo PCM waveform buffer** | `winampVisModule.waveformData[2][576]` (C) / Webvs `WebAudioAnalyser` time array | Time domain | 2 channels × 576 signed bytes (`-128..127` in `vis.h`, normalized `[-1..1]` in AVS `v` / `getosc`) | Raw PCM slice passed by host; no mandatory AGC in `vis.h` |
| **Stereo FFT spectrum buffer** | `winampVisModule.spectrumData[2][576]` (C) / Webvs `WebAudioAnalyser` freq array | Frequency domain | 2 channels × 576 unsigned bytes (`0..255`, normalized `[0..1]` in AVS `getspec`) | Computed by host (Winamp or `WebAudioAnalyser`) |
| **Sample rate & channel metadata** | `sRate`, `nCh`, `latencyMs`, `delayMs` (`winampVisModule`) | Stream metadata | Integer Hz (e.g., `44100`), `1` or `2` channels, ms latency | Informational metadata passed to plugin |
| **SuperScope current point sample** | `v` (waveform/spectrum value at current vertex `i` of `n` points) | Time or Freq | Float `[-1.0, 1.0]` (oscilloscope) or `[0.0, 1.0]` (spectrum) | Direct sample lookup, no forced AGC |
| **Parametric waveform lookup** | `getosc(band, width, channel)` | Time domain | `band ∈ [0..1]`, `width ∈ [0..1]`, `channel ∈ {0: center, 1: L, 2: R}` → `[-1..1]` | Windowed average across `width` of waveform buffer |
| **Parametric spectrum lookup** | `getspec(band, width, channel)` | Frequency domain | `band ∈ [0..1]`, `width ∈ [0..1]`, `channel ∈ {0: center, 1: L, 2: R}` → `[0..1]` | Windowed average across `width` of spectrum buffer |
| **Beat trigger flag** | `b` (`1` on beat frame, `0` otherwise) + `On Beat` code blocks | Transient / event | Binary `0` or `1` per frame | **Yes — AVS runs an internal beat detector** (or APE beat detector) comparing energy spikes against recent history |
| **SuperScope / Effect variables** | `n` (num points), `i` (`0..1`), `x`, `y`, `red`, `green`, `blue`, `skip`, `w`, `h` | Geometry / shader | Normalized screen coordinates `[-1..1]` | Author-defined math expressions (EEL) |

---

## 3. Internal Normalization, Smoothing & Preset Assumptions

1. **Cleaner raw signal access than MilkDrop:** In AVS `SuperScope`, `getosc()` and `getspec()` read directly from the host-provided waveform and spectrum buffers **without** MilkDrop's mandatory `bass / long_avg` division! If the host feeds fixed-scaled EEG waveform and EEG spectrum arrays, `getosc()` and `getspec()` faithfully preserve absolute amplitude ratios.
2. **Beat flag `b` is still an opinionated event detector:** Many classic `.avs` presets rely heavily on `On Beat` code blocks (flashing colors, switching modes, pulsing shapes on `b == 1`). If EEG does not have 120 BPM drum transients, beat-heavy presets may sit static unless `b` is either left `0` (honoring the no-opinionated-detector policy) or later explicitly driven by an observable EEG event detector (e.g., threshold crossing or burst onset).
3. **Platform / maintenance limitations:**
   - Native Winamp `vis_avs.dll` is Windows-only 32-bit x86 (not viable on macOS Intel/Apple Silicon MuseBoard).
   - **Webvs** runs in browser WebGL and uses a pluggable `AnalyserAdapter` interface — making it technically very easy to plug in a custom `EegAnalyserAdapter` returning `[waveform, spectrum]` arrays! However, Webvs has far fewer maintained presets and slower maintenance activity than Butterchurn, and binary `.avs` presets must be converted via `webvsc`.

---

## 4. Muse EEG Integration Path

- **As an architectural reference (High value):** Adopt Winamp's `winampVisModule` separation of concerns in MuseBoard's TypeScript `SignalFrame` contract: the host owns acquisition + FFT and hands each visualizer instance a read-only `(waveform[ch][N], spectrum[ch][M], sampleRateHz, timestampUs)` snapshot.
- **If embedding Webvs as a second plugin:** Implement Webvs's `AnalyserAdapter` subclass (`MuseWebvsAnalyser`) returning fixed-scaled EEG time-domain samples for `getWaveform()` and MuseBoard's 256 Hz FFT magnitudes for `getSpectrum()`, with `isBeat()` returning `false` initially (or wired to an explicit opt-in EEG event detector later).

---

## 5. Verdict for MuseBoard

| Dimension | Assessment |
| :--- | :--- |
| **Preset ecosystem** | Large historically (`.avs`), smaller converted web catalog (`webvsc` → Webvs) |
| **Direct raw-signal fidelity** | **Better than MilkDrop** (`getosc`/`getspec` don't force `long_avg` AGC if host supplies raw buffers) |
| **MuseBoard React/TS integration** | Moderate via **Webvs** (MIT/WebGL); native AVS is Windows-only legacy |
| **Architectural value** | **Essential reference** for clean host-to-plugin signal buffer contracts (`winampVisModule`) |
| **Best role in MuseBoard** | Architectural blueprint + optional secondary browser plugin (`Webvs`) after Butterchurn |
