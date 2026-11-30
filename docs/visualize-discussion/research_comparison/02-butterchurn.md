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

## 3. Internal Normalization, Smoothing & Bypass Investigation

In the `Branch · Branch` discussion, the key open engineering question was: *"Does Butterchurn expose a clean way to feed EEG data without Web Audio's 44.1 kHz assumptions and without hidden dynamic normalization?"*

Here is what Butterchurn's architecture means in practice:

1. **Web Audio `AudioContext` coupling:**
   - Standard `connectAudio()` expects a Web Audio node running at the browser's audio hardware rate (44.1 kHz or 48 kHz).
   - **Workaround 1 (AudioWorklet bridge):** Create a silent `AudioWorkletNode` (connected to Butterchurn's `AnalyserNode`, *not* to `audioContext.destination` so no sound plays) that writes Muse EEG samples into the audio buffer. However, at 48 kHz audio rate, a 256 Hz EEG stream must either be upsampled (putting 0.5–100 Hz into the bottom 2–3 FFT bins — terrible resolution!) or time-compressed/reinterpreted as a 512-sample frame buffer.
   - **Workaround 2 (Recommended — Custom `AudioProcessor` / `AudioLevels` adapter or small local fork):** Because Butterchurn is MIT-licensed pure JS/TS (~15–20 small source modules), the cleanest MuseBoard integration is a **thin EEG `AudioProcessor` shim** that bypasses Web Audio `AnalyserNode` completely and injects:
     - `timeByteArray`, `timeByteArrayL`, `timeByteArrayR` directly from fixed-scaled EEG channels (e.g., `(TP9+AF7)/2` and `(AF8+TP10)/2`, or any selected channel pair/residual),
     - `freqByteArray` directly from MuseBoard's own 256 Hz Welch/FFT spectrum (mapped linearly or logarithmically across bins using true EEG Hz!),
     - Fixed-reference (non-AGC) `bass` / `mid` / `treb` values (e.g., Delta+Theta, Alpha, Beta+Gamma power divided by a **fixed, documented reference constant** rather than a sliding `longAvg`!).
2. **Honoring the "No Dynamic Normalization Initially" Policy:**
   - Stock Butterchurn **does** apply dynamic normalization (`longAvg` in `AudioLevels` + `minDecibels`/`maxDecibels` in `AnalyserNode`).
   - Replacing or subclassing `AudioLevels` (or passing precomputed `audioLevels` into a thin forked wrapper) lets MuseBoard offer an explicit toggle: **Fixed Scale (default — preserves 4× amplitude differences)** vs. **Dynamic Normalization (opt-in exploratory mode)**.

---

## 4. Muse EEG Integration Path (MuseBoard Plugin Contract)

Fits directly into the `VisualizationPlugin` TypeScript interface discussed in `Winamp Comp`:

- **Data transport:** Backend FastAPI streams 256 Hz EEG frames (and optionally backend-computed FFT/band-power packets) over WebSocket to the frontend `StreamManager`.
- **Adapter:** `ButterchurnEegAdapter` converts a `SignalFrame` (4 channels in µV + optional spectrum) using fixed amplitude gain (`µV → [-1, 1]`) and explicit channel routing (`L`, `R`, `Mix`) into Butterchurn's PCM/FFT arrays.
- **Preset cycling:** `butterchurn-presets` provides hundreds of MilkDrop presets immediately switchable with `loadPreset(preset, blendTime)` — zero custom shader authoring needed for initial exploration.
- **Multi-instance support:** Each panel creates its own `<canvas>` + Butterchurn instance (watch WebGL context limits in browsers: typically 8–16 simultaneous WebGL contexts max, so 2–6 simultaneous Butterchurn panels is safe).

---

## 5. Verdict for MuseBoard

| Dimension | Assessment |
| :--- | :--- |
| **Preset ecosystem** | Excellent (hundreds of MilkDrop2 presets via `butterchurn-presets`, MIT) |
| **MuseBoard React/TS integration** | **Best overall fit** — runs natively in the existing browser app |
| **Multi-window / parallel instances** | Strong (works inside Dockview / tabbed / split panels; respect browser WebGL context cap) |
| **Initial dynamic-normalization policy compliance** | Requires bypassing `AnalyserNode` / overriding `AudioLevels` `longAvg` (moderate, clean JS/TS adapter work) |
| **Best role in MuseBoard** | **#1 candidate for the first "Winamp-style" exploratory visualization plugin** |
