# 02 — Butterchurn (WebGL MilkDrop 2)

> **Category:** Browser-native WebGL MilkDrop 2 visualizer  
> **Primary upstream:** [jberg/butterchurn](https://github.com/jberg/butterchurn) + [jberg/butterchurn-presets](https://github.com/jberg/butterchurn-presets) (MIT)  
> **Runtime:** JavaScript / TypeScript + WebGL2 directly inside the browser (React/Vite/Node)

---

## 1. Overview & MuseBoard Fit

**Butterchurn** is a MIT-licensed WebGL2 implementation of MilkDrop 2 written in JavaScript. It compiles MilkDrop presets (JSON-transpiled `.milk` files) into WebGL2 warp/composite shaders and runs at 60 FPS inside an HTML `<canvas>`.

- **Best direct architectural fit for MuseBoard's frontend:** MuseBoard already has a React + TypeScript + Vite frontend (`frontend/`). Butterchurn installs via `npm`, mounts inside a standard `<canvas>`, supports **multiple simultaneous independent instances** (e.g., 4 panels in a Dockview workspace — one for Live EEG, one for Baseline, one for Delta, etc.), and exposes a tiny API (`createVisualizer`, `loadPreset`, `setRendererSize`, `render`).
- **Key technical caveat to inspect before adopting:** By default, Butterchurn expects a Web Audio `AudioContext` + `AudioNode` via `connectAudio(node)`, and internally computes `bass`/`mid`/`treb` + `_att` levels inside `AudioLevels` / `AudioProcessor` using running averages (dynamic normalization).

---

## 2. Music / Audio Capabilities Used by Butterchurn

Butterchurn implements the MilkDrop 2 audio analysis contract on top of Web Audio `AnalyserNode` (in `src/audio/audioProcessor.js` and `src/audio/audioLevels.js`):

| Capability / Music Feature | Exact Engine API / Internal Symbol | Domain | Expected Range / Format | Internal Dynamic Processing? |
| :--- | :--- | :--- | :--- | :--- |
| **Audio source hook** | `visualizer.connectAudio(audioNode)` → Web Audio `AnalyserNode` (`fftSize` typically 1024/2048) | Plumbing | Web Audio `AudioNode` (mono or stereo split via `ChannelSplitterNode`) | Runs Web Audio FFT (`getByteTimeDomainData`, `getByteFrequencyData`) |
| **Time-domain waveform (mono, L, R)** | `timeByteArray`, `timeByteArrayL`, `timeByteArrayR` (`Uint8Array`, `numSamps = 512`) | Time domain | Unsigned bytes `[0..255]` centered at `128` (mapped to `[-1..1]` in shaders/waves) | Direct byte-quantized PCM from `AnalyserNode` |
| **Frequency-domain spectrum** | `freqByteArray` / FFT magnitude texture | Frequency domain | Unsigned bytes `[0..255]` across FFT bins | Web Audio `AnalyserNode` applies `smoothingTimeConstant` (default `0.8` unless set to `0`) and dB clamping (`minDecibels`/`maxDecibels`) |
| **Instantaneous sub-bands** | `bass`, `mid`, `treb` (in `AudioLevels.updateAudioLevels(fps, frame)`) | Sub-band energy | Float centered around `1.0` | **Yes — divided by running long-term average (`longAvg`)** |
| **Attenuated (smoothed) sub-bands** | `bass_att`, `mid_att`, `treb_att` | Smoothed sub-band | Time-damped float centered around `1.0` | **Yes — exponential moving average + dynamic normalization** |
| **Smooth / fast variants** | `bass_smooth`, `mid_smooth`, `treb_smooth` (preset/shader uniforms) | Smoothed sub-band | Float | **Yes — smoothed** |
| **GPU audio texture (`sampler_main` / noise / audio tex)** | WebGL 2D texture packing PCM & FFT rows | GPU shader input | Normalized float `[0..1]` sampled by warp & composite GLSL shaders | Quantized to 8-bit unless custom float override is patched |
| **Render loop & blending** | `visualizer.render(opts)`, `loadPreset(preset, blendTime)`, `setRendererSize(w, h)` | Timing / lifecycle | Frame delta, elapsed time, smooth preset crossfades | Deterministic if elapsed time & random seed are controlled |

---

## 3. Internal Normalization, Smoothing & Stock Integration Audit (`F06`)

In the `Branch · Branch` discussion, the key open engineering question was: *"Does Butterchurn expose a clean way to feed EEG data without Web Audio's 44.1 kHz assumptions and without hidden dynamic normalization?"*

**Observed Upstream Reality (Inspected `2026-11-30`; latest stable npm `butterchurn@2.6.7`, prerelease lineage `3.0.0-beta.5`, `butterchurn-presets@2.4.7`):**

1. **Direct Waveform Injection (`render({ audioLevels, elapsedTime })`) — Recommended Primary Path (Option A):**
   - Stock Butterchurn exposes `visualizer.render({ audioLevels: { timeByteArray, timeByteArrayL, timeByteArrayR }, elapsedTime })`, allowing MuseBoard to inject fixed-scaled 8-bit EEG waveforms and deterministic sample-stepped `elapsedTime` directly **without** connecting a live Web Audio `AudioNode` or running a 48 kHz `AudioWorkletNode`.
   - Upstream `AudioProcessor` allocates `1,024` input samples (`fftSize = 1024`) and downsamples stereo waveforms to `512` (`numSamps = 512`). Exact array-length acceptance and `createVisualizer(null | ctx, canvas)` behavior on the pinned tarball are verified in **Phase 0** before freezing the plugin adapter.
2. **Unavoidable Internal FFT & Dynamic Normalization Under the No-Major-Rewrite Policy:**
   - **Important correction:** Even when calling `render({ audioLevels: { timeByteArray* }, elapsedTime })`, stock Butterchurn **still runs its own internal FFT (`fft.timeToFrequencyDomain`) and `AudioLevels.updateAudioLevels()`** (audio-frequency bucket splits, running `longAvg` dynamic normalization, and `*_att` attenuation). It is **NOT** a public injection point for calibrated backend Welch PSD (`freqByteArray`) or fixed non-AGC `bass`/`mid`/`treb` scalars.
   - Because MuseBoard's user-established **No-Major-Rewrite Policy** prohibits forking or rewriting upstream internals for v1, MuseBoard keeps stock `butterchurn` unmodified, **does NOT render a misleading `Dynamic Normalization: OFF` toggle on Butterchurn panes**, and instead renders a read-only indicator (`Engine-internal AGC: Active (stock build)`) plus concise **RED** caveat lines inside `ⓘ`.
3. **Fallback Path (Option C — Only if Phase 0 finds pinned `2.6.7` lacks working Option A):**
   - A silent `AudioWorkletNode` → `connectAudio()` bridge (not connected to `audioContext.destination`), which adds Web Audio hardware-rate and `AnalyserNode` constraints and is used only if Option A fails Phase 0 verification.

---

## 4. Muse EEG Integration Path (Engine-Independent Plugin Contract)

Fits cleanly into MuseBoard's engine-independent `VisualizationPluginDescriptor` / `VisualizationRendererInstance` contract (`SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md` v0.2):

- **Data transport:** Backend FastAPI streams engine-independent `TimeSeriesFrame` packets (`uV` @ `256 Hz`) over WebSocket through `frontend/src/api.ts` and `StreamManager`.
- **Plugin-local adapter (`plugins/butterchurn/adapter.ts`):** Converts bound `Slot A (Left)` and `Slot B (Right)` `TimeSeriesFrame` channels using fixed linear gain (`V_ref`, default `100 µV`, DC detrend, clip counter, `±0.5 LSB` 8-bit quantization) into `timeByteArrayL`/`R`/`mono` and passes `renderClock.renderStepSec` as `elapsedTime`. Core MuseBoard contracts never carry Butterchurn byte arrays.
- **Preset cycling:** `butterchurn-presets@2.4.7` provides hundreds of MilkDrop presets switchable via `loadPreset(preset, blendTime)`.
- **Multi-instance lifecycle & WebGL budget:** Each pane calls `createInstance()` to own an isolated `<canvas>` + WebGL2 context governed by MuseBoard's configurable `maxActiveWebGLContexts` budget (measured on Intel macOS `12.7.6` in Phase 0), visibility-based suspension (`suspended_hidden`), `webglcontextlost`/`restored` handling, and idempotent `dispose()`.

---

## 5. Verdict for MuseBoard

| Dimension | Assessment |
| :--- | :--- |
| **Preset ecosystem** | Excellent (hundreds of MilkDrop2 presets via `butterchurn-presets@2.4.7`, MIT) |
| **MuseBoard React/TS integration** | **Best overall exploratory fit** — runs natively inside the browser via `render({ audioLevels, elapsedTime })` (Phase 0 verified) |
| **Multi-window / parallel instances** | Strong (works inside `dockview-react@8.9.0` panels with visibility suspension and configurable GPU budget) |
| **Initial dynamic-normalization policy compliance** | **Unavoidable engine-internal `longAvg` AGC & internal FFT in stock build** — accepted under No-Major-Rewrite Policy with truthful read-only UI disclosure + RED `ⓘ` caveats; scientific calibration is served by Plugins `01`, `03`, `04`, `05`, and `06` |
| **Best role in MuseBoard** | **#1 Exploratory Preset Plugin** (paired with calibrated Scientific WebGL panes for exact µV and true EEG Hz) |
