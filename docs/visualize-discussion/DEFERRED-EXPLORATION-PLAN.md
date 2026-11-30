# Deferred Exploratory Tools & Future Research Plan

> **Purpose:** Captures the earlier-conversation exploratory tools, standalone desktop workbenches, multi-sensor expansions, and longer-term research directions discussed in [`discussion/`](discussion/) so they can be explored later down the line without bloating the primary [`IMPLEMENTATION-PLAN.md`](IMPLEMENTATION-PLAN.md).  
> **Organization:** Grouped progressively from the earliest conversation turns forward into longer-term platform evolution.

---

## Section 1 — Companion Desktop Workbenches & LSL Middleware *(Early Conversation Turns 1–4)*

These tools are **ready-made external applications** that complement MuseBoard without duplicating its codebase. Any of them can be integrated later through the patterned **`ExternalWorkbenchBridge`** seam defined in [`IMPLEMENTATION-PLAN.md`](IMPLEMENTATION-PLAN.md) (`backend/visualization/workbench_bridge.py` + `docs/CAPABILITY-MAP.md`) using MuseBoard's existing CSV exports, a local WebSocket sink, or an opt-in Lab Streaming Layer (LSL) outlet.

### 1.1 Lab Streaming Layer (LSL) Bridge (Optional Multi-App Bus)
- **What it unlocks:** Publishing MuseBoard's decoded 256 Hz EEG stream (and later Optics/IMU + markers) once via `pylsl` / `mne-lsl` (note: `mne-lsl` is already installed in `.venv`), allowing any external desktop workbench below to subscribe simultaneously without competing for the Bluetooth headband lease.
- **Companion recording format:** **LabRecorder + XDF** if multi-device synchronized capture (e.g., Muse + external webcam/sensors) is ever needed outside MuseBoard's SQLite/NDJSON capture format.
- **Boundary rule:** Must remain an optional, opt-in outlet (`MUSEBOARD_ENABLE_LSL=1`) so MuseBoard's default runtime never blocks on LSL network sockets.

### 1.2 Bonsai-rx *(The Tool with the Mouse Picture — Time-Synchronized Multi-Sensor Pipelines)*
- **Anchored reference:** [`gallery-bonsai-1.png`](discussion/media/gallery-bonsai-1.png) (mouse arena video synchronized with electrophysiology ProbeViewer & timestamps), [`07-eeg-exploration-workbenches.md`](research_comparison/07-eeg-exploration-workbenches.md).
- **Why explore later:** Visual reactive node-graph programming for synchronizing live video cameras, audio, hardware triggers, and biosignals (`Bonsai.LSL`) in real-time closed-loop experiments.
- **Tradeoff / Deferral reason:** Primarily `.NET`/C# and Windows-centric (limited native support on Intel macOS 12.7.6); MuseBoard's primary plan implements the immediate **blink-based sync anchor** and **parallel visualization** use cases natively in Python/React first.

### 1.3 Brainstorm *(Files A vs. Files B Scientific EEG Workbench)*
- **Anchored reference:** [`eeg-09-brainstorm-workflow.png`](discussion/media/eeg-09-brainstorm-workflow.png), [`07-eeg-exploration-workbenches.md`](research_comparison/07-eeg-exploration-workbenches.md).
- **Why explore later:** Zero-code GUI for comparing two independent sets of saved recordings (**Files A** baseline vs. **Files B** experimental condition), Morlet time-frequency maps, statistical testing, and reusable exported pipelines — runs standalone on macOS without a MATLAB license.
- **How to try later:** Import MuseBoard's exact-range CSV exports directly into Brainstorm for deep offline statistical verification of patterns first spotted in MuseBoard's visualizers.

### 1.4 PlotJuggler 4 *(Prometheus-Style Interactive Signal Scratchpad)*
- **Anchored reference:** [`tool-plotjuggler-4.png`](discussion/media/tool-plotjuggler-4.png), [`07-eeg-exploration-workbenches.md`](research_comparison/07-eeg-exploration-workbenches.md).
- **Why explore later:** Ultra-fast OpenGL drag-and-drop time-series overlay, timeline alignment, FFT/filtering, custom Python/Lua derived curves, and LSL plugin — closest standalone desktop match to the original "Prometheus scratchpad" intuition.
- **How to try later:** Load two exported MuseBoard CSV recordings directly into PlotJuggler 4 (or connect via WebSocket/LSL) to test ad-hoc mathematical overlays before coding new MuseBoard transformation plugins.

### 1.5 Other Early-Turn Frameworks (Reference Only)
- **Timeflux:** Python YAML-graph streaming biosignal framework (useful design reference for MuseBoard's `backend/visualization/registry.py` transform pattern; a full visual/YAML node-graph pipeline editor remains deferred).
- **HoloViz Panel & OpenViBE:** Redundant with MuseBoard's existing React frontend and heavier on macOS; keep as reference only.

---

## Section 2 — Alternative Creative & GPU Visualization Engines *(Mid-Conversation Turns 6–10)*

If MuseBoard's initial **6 first-pass plugins (`None Raw` + `Butterchurn` + `Scientific WebGL`)** prove valuable and you want additional visual vocabularies later, these engines plug into the exact same engine-independent `VisualizationPluginDescriptor` / `VisualizationRendererInstance` contract (2-file extension: 1 plugin folder + 1 line in `registry.ts`) or external WebSocket/LSL stream:

1. **[`p5.js` / Processing](research_comparison/05-processing-p5js.md)** *(Best #3 In-App Plugin Candidate)*:
   - Ideal for authoring **transparent, zero-AGC mathematical sketches** directly inspired by the `Branch · Branch` concepts ([`eeg-20-illustrative-visualization-concepts.png`](discussion/media/eeg-20-illustrative-visualization-concepts.png)):
     - *Frequency persistence visualizer* (circle expands as a frequency stays dominant)
     - *Channel synchronization visualizer* (electrode links brighten with correlation/coherence)
     - *Signal complexity visualizer* (particle dispersion driven by spectral entropy)
     - *Baseline deviation visualizer* (visual event on baseline z-score deviation)
2. **[`Winamp AVS / Webvs`](research_comparison/03-winamp-avs.md)**:
   - Optional secondary browser WebGL plugin implementing Webvs's `AnalyserAdapter` on top of MuseBoard's `TypedSignalFrame` (`time_series` / `psd_spectrum`) for converted `.avs` SuperScope presets.
3. **[`TouchDesigner`](research_comparison/04-touchdesigner.md)** *(External Desktop Sandbox)*:
   - Proprietary visual graphics environment with native `LSL In CHOP`, `WebSocket DAT`, and zero hidden AGC in core CHOPs. Verify macOS 12.7.6 x86_64 build compatibility before installing.
4. **[`projectM / MilkDrop`](research_comparison/01-projectm-milkdrop.md)** & **[`VisPy`](research_comparison/06-vispy-and-scientific-webgl.md)**:
   - Native desktop C++/OpenGL (`libprojectM`) and Python/Qt OpenGL (`VisPy`) options if local offline Python research scripts or standalone full-screen desktop rendering are ever wanted outside the browser.

---

## Section 3 — Expanded Muse S Athena Multi-Modal Sensors & Telemetry

Pinned `OpenMuse.decode` in `.venv` already defines decoders for additional Muse S Athena streams not yet wired into `backend/acquisition/openmuse_packets.py` (see [`muse-signal-inventory.md`](research_comparison/muse-signal-inventory.md)):

- **Accelerometer & Gyroscope (`ACCGYRO`, 6 ch @ 52 Hz, 16-bit):**
  - Highest-value next sensor addition: tag head movement artifacts automatically (so movement spikes aren't mistaken for neural shifts) and enable head-nod / tap physiological sync anchors alongside blinks.
- **fNIRS / PPG Optics (`OPTICS`, up to 16 ch @ 64 Hz, 20-bit):**
  - Unlocks pulse waveform, heart-rate / HRV, and slow prefrontal hemodynamic changes — also supplies a **real biological beat trigger** (cardiac pulse) for audio-visualizer presets that expect rhythmic triggers!
- **Auxiliary EEG (`AUX_1`–`AUX_4` @ 256 Hz) & Battery (`0.2–1.0 Hz`):**
  - Optional 8-channel expansion and live battery indicator.
- **Operational Telemetry Separation (Prometheus + Grafana):**
  - Keep scientific EEG/Optics/IMU data strictly in MuseBoard's local files (or XDF/HDF5); if long-running pipeline monitoring is ever needed, export only operational metrics (samples/sec, dropped packets, BLE RSSI/reconnects, processing latency) to Prometheus/Grafana.

---

## Section 4 — Advanced Experimental Methodology, Event Detection & Foundation Models *(Later Evolution)*

1. **Repeated Interleaved Experimental Protocol (`A1 B1 A2 B2 B3 A3 B4 A4`):**
   - Extend MuseBoard's capture/review workflow to compute **Baseline vs. Baseline** (natural variability), **Experiment vs. Experiment** (reproducibility), and **Baseline vs. Experiment** (specificity) rankings across multi-trial sessions.
2. **Full 4-Component Backend Plugin Ecosystem:**
   - Expand beyond `Transformation` + `Visualization` to add pluggable **Feature Extraction Plugins** (spectral entropy, phase-locking value, cross-frequency coupling, autocorrelation, phase space, blind source separation / ICA) and **Event Detection Plugins** (sustained temporal persistence like the Muse 5-second bird concept, threshold crossings, anomaly bursts — driving visual events, optional audio feedback, or automatic event tagging).
3. **Opt-In Exploratory Signal Manipulations (see also `UD-01` in [`SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md`](SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md#2-progressive-user-scope-reconciliation-f09)):**
   - Explicitly opt-in transforms deferred from v1 under the recommended `UD-01a` default: custom adapter-side dynamic normalization / AGC (for future zero-AGC renderers like `p5.js`), custom extra smoothing `τ`, custom onset/burst triggers, Dynamic Time Warping (DTW) / cross-correlation alignment branches, and interactive warping sliders (like [`eeg-02-comparison-sandbox.png`](discussion/media/eeg-02-comparison-sandbox.png)).
4. **Level-3 Downloadable External Plugins & EEG Foundation Models:**
   - Runtime UI import of third-party visualization plugins (with versioning and security isolation).
   - Plugging pretrained EEG foundation-model embeddings (connected to [`docs/brain-model-research/`](../brain-model-research/README.md)) into the exact same source-agnostic visualization ecosystem as another data source.
