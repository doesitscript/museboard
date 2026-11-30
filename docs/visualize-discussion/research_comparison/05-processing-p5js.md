# 05 — Processing (Minim / Sound) & p5.js (`p5.sound`)

> **Category:** Open-source creative coding ecosystems (desktop Java/Python via Processing; browser JS/TS via p5.js)  
> **Primary upstreams:** [processing.org](https://processing.org/) (GPL/LGPL) + [Minim](https://code.compartmental.net/minim/), [p5js.org](https://p5js.org/) (LGPL-2.1) + `p5.sound`  
> **Runtime:** Processing = JVM desktop sketch; **p5.js** = HTML5 Canvas 2D / WebGL directly inside the browser (embeddable in React)

---

## 1. Overview & MuseBoard Fit

**Processing** and its web sibling **p5.js** have one of the largest collections of open-source creative-coding audio visualizers (radial rings, particle fields, Lissajous/phase-space attractors, 3D terrains, generative shaders).

- **How they differ from Butterchurn / projectM:** Instead of a fixed `.milk` preset VM with hidden `long_avg` normalization, Processing/p5.js visualizers are **readable, editable sketches** (20–150 lines of Java or JS/TS). You can swap out `p5.FFT` with a direct `SignalFrame` object coming from MuseBoard's WebSocket in minutes — keeping 100% control over units, scaling, and frequency bands!
- **Tradeoff:** You do **not** get 500 plug-and-play presets with one `loadPreset()` call. Each sketch must be adapted into MuseBoard's `VisualizationPlugin` interface (though once adapted, a small curated library of 10–20 parameterized p5.js / WebGL sketches is trivial to maintain and 100% deterministic).

---

## 2. Music / Audio Capabilities Used by Processing (Minim) & p5.js (`p5.sound`)

| Capability / Music Feature | Processing (`Minim` / `Sound`) API | p5.js (`p5.sound`) API | Domain | Expected Range / Format | Internal Dynamic Processing? |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Raw PCM waveform** | `AudioBuffer` (`player.mix.get(i)`, `.left`, `.right`) | `fft.waveform(bins, precision)` | Time domain | Float `[-1.0, 1.0]` per sample | None (raw buffer values) |
| **Full FFT spectrum** | `FFT.forward(buf)` → `fft.getBand(i)`, `fft.specSize()` | `fft.analyze(bins)` | Frequency domain | Minim: linear float magnitude; `p5.FFT`: `0..255` byte array (or float dB) | `p5.FFT(smoothing, bins)` applies exponential smoothing (`default 0.8`, **configurable to `0.0`**) + Web Audio dB clamping |
| **Named / Hz sub-band energy** | `fft.calcAvg(minFreq, maxFreq)` / `fft.logAverages()` | `fft.getEnergy(freq1, freq2)` or `"bass"`, `"lowMid"`, `"mid"`, `"highMid"`, `"treble"` | Sub-band energy | Minim: linear float avg; `p5.FFT`: `0..255` | `p5.FFT` named presets assume audio Hz (`bass` 20–140 Hz, `mid` 400–2600 Hz, `treble` 5200–14000 Hz) |
| **Spectral centroid ("brightness")** | Manual weighted mean over `fft.getBand(i)` | `fft.getCentroid()` | Spectral shape | Frequency in Hz | Deterministic weighted average of FFT bins |
| **Overall amplitude / RMS level** | `player.mix.level()` (RMS) | `p5.Amplitude.getLevel()`, `.smooth(val)` | Broadband amplitude | Float `[0.0, 1.0]` | Optional smoothing (`smooth(0)` disables); `toggleNormalize(false)` disables normalization |
| **Beat / onset / peak detection** | `BeatDetect` (`SOUND_ENERGY` or `FREQ_ENERGY`: `isOnset()`, `isKick()`, `isSnare()`, `isHat()`) | `p5.PeakDetect(freq1, freq2, threshold, framesPerPeak)` → `isDetected` | Transient / event | Boolean trigger per frame | **Yes — energy history ring buffer + threshold comparison** (explicitly instantiated; easy to omit or replace) |
| **Stereo / channel separation** | `.left`, `.right`, `.mix` | Stereo Web Audio `ChannelSplitterNode` | Multi-channel | 2 channels | Direct access |
| **Deterministic PRNG & frame clock** | `randomSeed(seed)`, `frameCount`, `millis()` | `randomSeed(seed)`, `noiseSeed(seed)`, `frameCount` | Reproducibility | Integer seed & frame index | **Fully deterministic** when seeded and driven by sample index rather than wall-clock |

---

## 3. Internal Normalization, Smoothing & Preset Assumptions

- **Completely transparent and controllable:** Unlike Butterchurn/projectM where dynamic normalization is baked into the compiled runtime, in **p5.js** (or raw Canvas/WebGL sketches inspired by Processing) you don't even have to instantiate `p5.sound` at all!
- Any community p5.js audio visualizer typically reads just 3–4 values: `waveform[]`, `spectrum[]`, `level`, and `getEnergy(low, high)`. By injecting a tiny `MuseSignalAdapter` that provides those exact methods backed by **MuseBoard's true 256 Hz EEG waveform, Welch PSD, and fixed-scaled µV values**, you get:
  - **Zero hidden AGC / dynamic normalization**
  - **True EEG Hz ranges** (0.5–100 Hz) with zero 44.1 kHz audio distortion
  - **Bit-exact deterministic replay** via `randomSeed()` + sample-indexed frame stepping

---

## 4. Muse EEG Integration Path

- **Processing (desktop):** Connects to MuseBoard over OSC (`oscP5`) or WebSocket — useful for standalone creative prototyping, not embedded in React.
- **p5.js (browser — much better fit for MuseBoard):** Runs natively inside MuseBoard's React frontend (using `p5` instance mode inside a `VisualizationPlugin` container `<div/>`), consuming `SignalFrame` straight from the frontend `StreamManager` without touching Web Audio at all.
- **Role alongside Butterchurn:** Ideal for building **custom transparent exploratory sketches** (e.g., the 4 illustrative concepts from the `Branch · Branch` conversation: *Frequency persistence visualizer*, *Channel synchronization visualizer*, *Signal complexity particle visualizer*, *Baseline deviation visualizer*).

---

## 5. Verdict for MuseBoard

| Dimension | Assessment |
| :--- | :--- |
| **Preset ecosystem** | Large community of open-source sketches (requires light per-sketch adaptation, not 1-click `.milk` loading) |
| **Signal fidelity & policy compliance** | **Excellent** — zero mandatory AGC, exact µV and true EEG Hz, full deterministic replay (`randomSeed`) |
| **MuseBoard React/TS integration** | **Strong via p5.js** (instance mode in React); Processing JVM is desktop-only |
| **Best role in MuseBoard** | **#1 candidate for transparent, custom exploratory visualizers** (phase space, radial persistence, electrode-coherence graphs, entropy particles) alongside Butterchurn |
