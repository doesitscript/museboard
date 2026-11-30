# 07 — EEG & Signal Exploration Workbenches (Earlier Discussion Tools)

> **Category:** Ready-made scientific / engineering exploration workbenches & streaming frameworks  
> **Tools covered:** **PlotJuggler 4**, **Bonsai-rx**, **Brainstorm**, **HoloViz Panel**, **Timeflux**, **OpenViBE**, **MNE-Python** (+ **Lab Streaming Layer / LSL** as shared bus)  
> **Context:** Evaluated in Turns 1–4 of the discussion before pivoting to Winamp-style music visualizers inside MuseBoard.

---

## 1. Overview & Role Relative to Music Visualizers

These tools do **not** use music-visualization assumptions (no 44.1 kHz audio bias, no hidden beat detectors or AGC). Instead, they provide ready-made GUIs or Python pipelines for **exploratory signal inspection, baseline-vs-experiment deltas, and LSL streaming**. None of them replaces an in-app Winamp-style preset cycler inside MuseBoard, but several are strong **companion tools** (especially when MuseBoard exports CSV/XDF or publishes over LSL).

---

## 2. Signal Capabilities & Comparison Matrix

| Tool | Primary Role | Native Input / Streaming Capabilities | Signal Features & Analysis Built In | Coding Overhead | Live vs. Recorded | MuseBoard Integration Path |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **[PlotJuggler 4](https://plotjuggler.com/)** | Interactive time-series scratchpad (closest to Prometheus idea) | CSV/JSON, WebSockets, MQTT, ROS, **LSL plugin** | Drag-and-drop overlays, timeline alignment, FFT, filtering, custom Python/Lua derived signals, saveable layouts | Low–medium | Both (excellent live OpenGL) | Companion desktop app via MuseBoard CSV export or LSL/WebSocket bridge |
| **[Bonsai-rx](https://bonsai-rx.org/)** | Visual reactive dataflow pipelines | **Native `Bonsai.LSL`**, cameras, audio, hardware triggers | Branching live pipelines, rolling windows, filters, FFT, custom real-time plots & closed-loop triggers | Low–medium (.NET/C# visual graph) | Live-first (excellent) | Companion desktop app via LSL (primarily Windows/.NET; macOS support is more limited) |
| **[Brainstorm](https://neuroimage.usc.edu/brainstorm/)** | Scientific EEG/MEG workbench (no MATLAB license needed) | Raw/EDF/CSV/XDF recordings + LSL acquisition tab | **Files A vs. Files B** condition deltas, time-frequency (Morlet wavelets/STFT), statistics, topography, reusable pipelines | Low (GUI-first) | Recorded-first (strongest offline) | Companion desktop app on exported MuseBoard recordings (macOS supported) |
| **[Timeflux](https://timeflux.io/)** | Python streaming biosignal DAG framework | **Native LSL** inputs/outputs, HDF5/XDF replay | YAML graphs of Python/SciPy/MNE/Scikit-learn nodes, parallel branches, basic browser monitor | Medium (YAML + Python) | Live + replay (excellent) | Backend Python ecosystem / LSL companion |
| **[HoloViz Panel](https://panel.holoviz.org/)** | Custom Python scientific web dashboards | Python/NumPy/Pandas/Xarray/streaming buffers | Linked Bokeh/HoloViews/Datashader plots, interactive parameter sliders | High (Python code) | Both | Separate Python web server (redundant with MuseBoard's existing React frontend) |
| **[OpenViBE](https://openvibe.inria.fr/)** | Visual BCI signal-processing designer | Acquisition server, LSL, GDF/CSV | Visual boxes for filtering, FFT, band power, spatial filters, classifiers, real-time oscilloscopes/topomaps | Low–medium | Live + replay | Standalone desktop BCI environment (heavier legacy C++ setup on macOS) |
| **[MNE-Python](https://mne.tools/)** (+ `mne-lsl`) | Gold-standard scientific EEG library (**already in MuseBoard `.venv`!**) | NumPy arrays, FIF/EDF/XDF, **LSL via `mne-lsl`** | Filtering, ICA, Welch/Morlet time-frequency, coherence, statistical cluster tests, replay | High (Python library) | Offline + live via `mne-lsl` | **Already installed in MuseBoard `.venv`** (`mne`, `mne-lsl`) — ideal backend transformation library |

---

## 3. Why These Complement — Rather Than Replace — Winamp-Style Visualizers

1. **No preset-cycling discovery UX:** None of these tools gives you hundreds of plug-and-play visual metaphors to cycle through rapidly while testing an activity (the core Winamp / Butterchurn appeal).
2. **Zero music-driver translation overhead:** Because they operate natively in true Hz and µV, they are ideal for **validating** an interesting visual pattern spotted in Butterchurn or p5.js (closing the loop from *Human observation → Hypothesis formation → Targeted neurological research*).
3. **Already partially present in MuseBoard:** Notice that `.venv` in MuseBoard already includes `mne`, `mne-lsl`, `numpy`, and `scipy` (`backend/analysis/spectral.py` already uses `scipy.signal.welch`), and MuseBoard already records local sessions with exact-range CSV export (`backend/capture/`).

---

## 4. Verdict for MuseBoard

- **Do not duplicate MuseBoard's React UI in HoloViz Panel or OpenViBE.**
- **Leverage `MNE-Python` / `SciPy` directly inside MuseBoard's Python backend** as the transformation plugin library (FFT, wavelets, band power, coherence, baseline delta, residual alignment).
- **Keep PlotJuggler 4 and Brainstorm** as zero-code external sanity-check workbenches on MuseBoard's exported recordings (or future LSL outlet) whenever you want to verify a discovery outside the browser.
