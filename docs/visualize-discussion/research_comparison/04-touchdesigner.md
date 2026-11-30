# 04 — TouchDesigner

> **Category:** Node-based real-time visual programming & GPU graphics environment  
> **Primary upstream:** [Derivative — TouchDesigner](https://derivative.ca/) (Proprietary; free Non-Commercial license capped at 1280×1280 video output)  
> **Runtime:** Standalone desktop application (macOS & Windows) with embedded Python 3, GLSL, OpenGL/Vulkan/Metal

---

## 1. Overview & MuseBoard Fit

**TouchDesigner** is an industry-standard node-based environment for real-time audio-reactive and sensor-driven graphics. Everything is wired via typed operator families: **CHOPs** (Channel Operators for time-series signals), **TOPs** (Texture Operators / GPU shaders), **SOPs** (3D geometry), and **DATs** (Tables / WebSockets / Python scripts).

- **Why it is uniquely powerful for Muse:** Unlike music-only visualizers, TouchDesigner treats **arbitrary multichannel numerical time-series** as first-class citizens via CHOPs — and has built-in **LSL In CHOP**, **OSC In CHOP**, **WebSocket DAT**, and **Python Script CHOP**! It does not force EEG to pretend to be 44.1 kHz stereo audio.
- **Friction for MuseBoard:** Proprietary standalone desktop application — **cannot be embedded inside MuseBoard's browser UI** as a React plugin. It would run as a companion desktop application subscribing to MuseBoard over WebSocket, OSC, or LSL.

---

## 2. Music / Audio Capabilities Used by TouchDesigner

In music visualization workflows, TouchDesigner exposes granular signal analysis through standard CHOPs and its built-in **`audioAnalysis`** Palette component (`audioAnalysis.tox`):

| Capability / Music Feature | Exact TouchDesigner Operator / Channel | Domain | Expected Range / Format | Internal Dynamic Processing? |
| :--- | :--- | :--- | :--- | :--- |
| **Raw multichannel audio/signal waveform** | `Audio Device In CHOP`, `Audio File In CHOP`, `LSL In CHOP`, `OSC In CHOP`, `WebSocket DAT` | Time domain | 32-bit float time-sliced channels (arbitrary channel count & sample rate!) | None — exact float values preserved |
| **Full FFT spectrum** | `Audio Spectrum CHOP` (configurable FFT size, e.g., 256–4096, window type, output scaling) | Frequency domain | Float array across frequency bins; supports linear or log frequency scaling | Optional dB/log scaling & smoothing — **fully configurable & disableable** |
| **Parametric band-pass filtering** | `Audio Filter CHOP` (Low Pass, High Pass, Band Pass, Notch with explicit Hz cutoffs) | Frequency domain | Filtered time-domain float waveform | Explicit deterministic DSP (no hidden AGC) |
| **Low / Mid / High band energy** | `audioAnalysis.tox` outputs: `low`, `mid`, `high` | Sub-band energy | Float `[0..1+]` | **Yes inside `audioAnalysis.tox`** (includes configurable threshold, gain, lag/smoothing) — fully inspectable & editable node network |
| **Percussive / onset triggers** | `audioAnalysis.tox` outputs: `kickDetection`, `snareDetection`, `rhythm` | Transient / event | Impulse trigger `0` or `1` | **Yes** (configurable threshold & hold time inside `audioAnalysis.tox`) |
| **Spectral centroid ("brightness")** | `audioAnalysis.tox` output: `spectralCentroid` | Spectral shape | Float frequency center-of-mass | Computed deterministically from spectrum |
| **RMS / envelope / peak / stats** | `Analyze CHOP` (`RMS Power`, `Average`, `Maximum`, `Minimum`, `Sum`, `Index of Peak`), `Envelope CHOP` | Amplitude / stats | Float per channel | Explicit, user-controlled windowing |
| **Smoothing / lag / normalization** | `Lag CHOP`, `Filter CHOP`, `Math CHOP`, `Limit CHOP`, `Slope CHOP` | Signal conditioning | Explicit transform nodes | **100% opt-in** — zero hidden normalization unless you drop a normalization node in the graph |
| **Cross-channel math & matrices** | `Math CHOP` (combine channels: subtract, multiply, correlate), `CHOP to TOP` (2D GPU textures) | Multi-channel / GPU | Arbitrary $N$-channel tensors uploaded straight to GLSL shaders | Zero hidden distortion |

---

## 3. Internal Normalization, Smoothing & Preset Assumptions

TouchDesigner is the **polar opposite** of MilkDrop/Butterchurn on transparency:
- **Zero hidden dynamic normalization** when using core CHOPs (`LSL In` / `WebSocket` → `Audio Spectrum` / `Audio Filter` / `Math` → `TOP`/`GLSL`). Every single gain multiplier, filter cutoff, smoothing constant, and threshold is a visible node parameter you can inspect, log, or lock.
- Inside the pre-built `audioAnalysis.tox` music component, music-tuned frequency cutoffs (e.g., kick 40–120 Hz, snare 150–400 Hz) and adaptive thresholds **are** present — so for EEG you would either adjust those frequency cutoffs directly to EEG Hz (e.g., 0.5–4, 4–8, 8–13, 13–30, 30–100 Hz) or bypass `audioAnalysis.tox` and wire CHOPs directly.

---

## 4. Muse EEG Integration Path

- **Path 1 (WebSocket from MuseBoard backend):** MuseBoard's FastAPI streams JSON/binary frames (`TP9`, `AF7`, `AF8`, `TP10`, plus optional Optics/IMU once decoded) to TouchDesigner's `WebSocket DAT` → `Script CHOP` (0 extra protocols needed).
- **Path 2 (LSL):** Publish Muse streams via `pylsl` and consume natively in TouchDesigner with `LSL In CHOP` (supports multi-rate streams: 256 Hz EEG + 64 Hz Optics + 52 Hz IMU simultaneously!).
- **macOS caveat:** Verify macOS 12.7.6 (Intel x86_64) TouchDesigner version compatibility — newer TouchDesigner builds target macOS 13+ / Apple Silicon, so older 2022/2023 Intel macOS builds would need to be checked before committing on the current Mac.

---

## 5. Verdict for MuseBoard

| Dimension | Assessment |
| :--- | :--- |
| **Signal fidelity & control** | **Outstanding** — arbitrary sample rates, arbitrary channels, zero forced AGC |
| **Preset ecosystem** | Moderate (community `.tox` patches, not a single unified 1-click preset pack like MilkDrop) |
| **MuseBoard integration** | External companion desktop app only (proprietary; cannot embed in React frontend) |
| **macOS 12.7.6 x86_64 check** | Needs version floor check for legacy Intel macOS |
| **Best role in MuseBoard** | Optional high-power external creative/prototyping sandbox connected via WebSocket or LSL — **not** an in-app MuseBoard plugin |
