# 06 — VisPy (Python GPU) & Scientific Browser WebGL Counterparts

> **Category:** Mathematically faithful scientific GPU visualization (Scientific Mode)  
> **Primary upstreams:** [VisPy](https://vispy.org/) (BSD-3-Clause, Python + OpenGL), plus browser counterparts for MuseBoard's React UI: [webgl-plot](https://github.com/danchitnis/webgl-plot) (MIT, WebGL2 line streams), custom WebGL2 Spectrogram shaders, and [uPlot](https://github.com/leeoniya/uPlot) (MIT, 2D Canvas)  
> **Runtime:** VisPy = Desktop Python/Qt/GLFW + OpenGL; Browser counterparts = Native TypeScript + WebGL2/Canvas inside MuseBoard's React frontend

---

## 1. Overview & MuseBoard Fit

In the `Winamp Comp` and `Branch · Branch` discussions, ChatGPT drew a critical boundary between two complementary modes:
1. **Exploratory Mode** (Butterchurn / projectM / creative sketches): maximize visual variety and pattern surfacing.
2. **Scientific Mode** (VisPy / scientific WebGL): calibrated Hz axes, exact µV amplitude scales, zero artistic distortion, zero hidden normalization, traceable and reproducible evidence.

**VisPy** was specifically recommended for mathematically faithful GPU-accelerated Python visualization (and is used by MNE-Python's high-performance Qt browser). Because MuseBoard's UI is **React + TypeScript in the browser**, comparing VisPy alongside its **browser-native WebGL equivalents** (`webgl-plot` + custom WebGL2 spectrogram texture + `uPlot`) clarifies where each belongs.

---

## 2. Signal Capabilities Used (Music vs. Scientific Signal Pipeline)

Unlike music visualizers, VisPy and scientific WebGL renderers have **no music-specific audio assumptions** — they consume exact numeric arrays directly:

| Capability / Signal Feature | VisPy API (`vispy.scene`) | Browser Scientific Equivalent (`webgl-plot` / WebGL2 / `uPlot`) | Domain | Units / Fidelity | Internal Dynamic Processing? |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Raw multichannel EEG waveforms** | `scene.visuals.Line` / `ScrollingLines` (GPU VBOs, millions of vertices) | `webgl-plot@1.1.2` (`WebglPlot.newThinLinePlotter()` / `WebglLinePlot`, 60 FPS GPU VBOs) or `uPlot` (2D Canvas for zoomed inspection) | Time domain | Exact µV vs. sample-relative / device time | **None** — exact values plotted |
| **Real-time scrolling spectrogram** | `scene.visuals.Image` + `Texture2D` (STFT / Welch matrix uploaded straight to GPU) | Custom WebGL2 `texSubImage2D` scrolling heatmap shader | Time-frequency | True Hz (0.5–100 Hz) × time × µV²/Hz (or explicit dB) | **None** unless user toggles log/dB display |
| **Power Spectral Density (PSD) / FFT** | `scene.visuals.Line` / `Histogram` | `webgl-plot` or `uPlot` (already matches `backend/analysis/spectral.py` Welch PSD!) | Frequency domain | True Hz bins × µV²/Hz | **None** — exact Welch density |
| **Residual / delta overlay** | Dual `Line` visuals + subtraction buffer | Overlaid `WebglLinePlot` traces (Baseline vs. Experiment vs. Residual) | Differential | Exact µV difference (or spectral delta) | **None** |
| **Inter-channel coherence / phase-space / 3D** | `Line` (2D/3D Lissajous/attractor), `Markers`, `Mesh`, `Graph` | WebGL2 / Three.js / Canvas2D custom plugin | Multichannel / dynamical | Exact electrode pairs (`TP9`, `AF7`, `AF8`, `TP10`) | **None** |
| **Event markers & threshold bands** | `InfiniteLine`, `Polygon` overlays | Synchronized vertical markers (directly compatible with MuseBoard's SQLite markers!) | Event / annotation | Exact sample timestamp | **None** |
| **Custom GLSL shaders** | `gloo.Program` (full vertex/fragment GLSL) | Native WebGL2 `ShaderProgram` | Arbitrary | Any uniform/texture from Muse signals | 100% author-defined |

---

## 3. Internal Normalization, Smoothing & Preset Assumptions

- **Zero hidden normalization or smoothing:** Every transformation (detrending, windowing, log scaling, fixed gain multiplier) is explicitly performed in MuseBoard's backend transformation pipeline (such as `backend/analysis/spectral.py`'s Hann-windowed Welch PSD) and recorded in metadata.
- **Full compliance with the `Branch · Branch` compatibility policy:** Exact fourfold amplitude differences (10 µV vs. 40 µV) remain visibly fourfold unless the user explicitly enables a comparison/normalization transform.

---

## 4. Muse EEG Integration Path

- **VisPy (Python desktop):** Zero-copy from NumPy/SciPy arrays in MuseBoard's Python backend, **but** opens a separate native Qt/GLFW desktop window outside MuseBoard's React dashboard (adds PyQt/PySide/OpenGL desktop dependencies on macOS 12.7.6 x86_64).
- **Browser Scientific Plugin (`webgl-plot` + WebGL2 Spectrogram — recommended for MuseBoard):** Implements the exact same `VisualizationPlugin` TypeScript interface as Butterchurn! This directly fulfills Step 4 of the incremental rollout in `Winamp Comp`:
  > *"Integrate a second, scientifically oriented engine — validate that the plugin contract isn't accidentally designed exclusively around Butterchurn."*
- **Avoid `uPlot` for live scrolling spectrograms:** `uPlot` excels at interactive post-hoc zooming/panning on recorded traces (like MuseBoard's Activity Observation Review), but is Canvas 2D and unsuitable for continuous 60 FPS raster spectrograms.

---

## 5. Verdict for MuseBoard

| Dimension | VisPy (Python) | Browser Scientific WebGL (`webgl-plot` + WebGL2) |
| :--- | :--- | :--- |
| **Scientific fidelity & calibration** | **Gold standard** | **Gold standard** |
| **Zero hidden AGC / smoothing** | **Yes** | **Yes** |
| **MuseBoard React/TS integration** | Poor (separate Python/Qt desktop window) | **Native** — shares the same `VisualizationPlugin` host & Dockview workspace as Butterchurn |
| **Preset variety** | None out-of-the-box (must build each view) | None out-of-the-box (must build each view) |
| **Best role in MuseBoard** | Optional local Python research scripts / notebooks | **#1 candidate for MuseBoard's second plugin ("Scientific Mode")** right alongside Butterchurn |
