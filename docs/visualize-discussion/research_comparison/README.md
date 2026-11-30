# EEG Visualization Research Comparison

> **Purpose:** Side-by-side evaluation of every visualization engine and exploration workbench discussed in [`../discussion/`](../discussion/), inventorying **every music/audio input capability** they use, **everything available from the Muse S Athena**, and how to map them cleanly across MuseBoard's **Mapping Layer** vs. **Interpretation Layer**.
>
> **Provenance note:** Context7 and Firecrawl MCP servers were not connected in the active session; this research was grounded using live official/upstream web search citations alongside direct inspection of MuseBoard's pinned `OpenMuse` decoder, `backend/acquisition/`, `backend/analysis/spectral.py`, and `docs/bluetooth/VALIDATION-TODO.md`.

---

## 1. Document Index

### Core Inventories & Mapping
- [**Signal Compatibility Master Properties & SDK Spec (Draft v0.4)**](../SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md) — Engine-independent typed signal contract (`TypedSignalFrame`, `StreamEnvelope`, `ChannelProjectionSpec`, `VisualizationPluginDescriptor`, separated `ingest()`/`render()`), source-verified `butterchurn@2.6.7` (`d90f271b`) audit (`F06` resolved), accepted `UD-01a` scope (`F09` resolved), and minimal 2-file renderer extension guide (`F01` resolved).
- [**Captured Muse Data → Visualization Mapping Scorecard**](captured-muse-mapping-scorecard.md) — Evaluates how well MuseBoard's **currently captured NDJSON + SQLite recordings** (`backend/capture/`) map to all 16 visualization-layer needs (`11/16` ready today, `2` deferred custom policy controls per accepted `UD-01a` + disclosed stock-engine internals, `3` future multi-sensor/hardware extensions).
- [**Muse Signal & Capability Inventory**](muse-signal-inventory.md) — Everything available from Muse S Athena (MS-03): what MuseBoard decodes live today (`TP9`, `AF7`, `AF8`, `TP10` @ 256 Hz), what pinned `OpenMuse.decode` already supports (`AUX_1–4`, 16-ch `OPTICS`/fNIRS/PPG @ 64 Hz, 6-ch `ACCGYRO` @ 52 Hz, `BATTERY`, 256 kHz device clock), LibMuse SDK packets, and backend derived features.
- [**Music-to-EEG Mapping Matrix & Implementation Checklist**](music-to-eeg-mapping-and-checklist.md) — Master tables mapping every music-visualizer driver (`PCM`, `FFT`, `bass/mid/treb`, `*_att`, `RMS`, `AGC`, `BeatDetect`, `centroid`, `phase`, `coherence`) to Muse equivalents, explicitly separating the **Mapping Layer** from the **Interpretation / Policy Layer**, plus a synchronized summary pointing to [`IMPLEMENTATION-PLAN.md`](../IMPLEMENTATION-PLAN.md).

### Individual Visualization Option Comparisons
1. [**01 — projectM / MilkDrop (`libprojectM`)**](01-projectm-milkdrop.md) — Native C++/OpenGL MilkDrop engine (`projectm_pcm_add_float`, `bass/mid/treb`, internal `long_avg` AGC caveat).
2. [**02 — Butterchurn (WebGL MilkDrop 2)**](02-butterchurn.md) — Browser-native WebGL2 MilkDrop engine (`butterchurn@2.6.7` @ `d90f271b` audit: `render({ audioLevels, elapsedTime })` 1,024-byte waveform input, pause/seed findings, and unavoidable stock internal FFT + `longAvg` caveats).
3. [**03 — Winamp AVS & Webvs**](03-winamp-avs.md) — Classic `winampVisModule` (`waveformData[2][576]`, `spectrumData[2][576]`), AVS SuperScope (`getosc`, `getspec`, `b`), and the browser WebGL `Webvs` port.
4. [**04 — TouchDesigner**](04-touchdesigner.md) — Standalone visual programming environment (`audioAnalysis.tox`, `Audio Spectrum CHOP`, native `LSL In CHOP`, `OSC`, `WebSocket DAT`, zero hidden AGC).
5. [**05 — Processing (Minim) & p5.js (`p5.sound`)**](05-processing-p5js.md) — Open-source creative coding ecosystems (`FFT`, `getEnergy`, `getCentroid`, `BeatDetect`/`PeakDetect`, deterministic `randomSeed`, browser React fit via `p5.js`).
6. [**06 — VisPy & Scientific WebGL Counterparts**](06-vispy-and-scientific-webgl.md) — Calibrated **Scientific Mode** engines: Python OpenGL `VisPy` vs. browser-native `webgl-plot` + WebGL2 spectrogram shaders + `uPlot`.
7. [**07 — EEG & Signal Exploration Workbenches**](07-eeg-exploration-workbenches.md) — Earlier discussion workbenches (**PlotJuggler 4**, **Bonsai-rx**, **Brainstorm**, **HoloViz Panel**, **Timeflux**, **OpenViBE**, **MNE-Python** + **LSL**).

---

## 2. Executive Comparison Matrix (Audio / Creative Visualizers)

| Option | Runtime / License | Browser Embed in MuseBoard React? | Ready-Made Preset Library | Primary Music Inputs Consumed | Internal Dynamic Normalization (AGC)? | Fit for Initial "Minimum Adaptation" Policy | Recommended Role in MuseBoard |
| :--- | :--- | :---: | :---: | :--- | :---: | :---: | :--- |
| [**Butterchurn**](02-butterchurn.md) | JS/TS + WebGL2 (MIT, `2.6.7` @ `d90f271b`) | **Yes (Native)** | **Hundreds** (`butterchurn-presets@2.4.7`) | External **1,024-byte** waveform arrays (`render({ audioLevels, elapsedTime })`) → stock internal FFT & `bass`/`mid`/`treb` + `*_att` | **Yes — unavoidable in stock build** (`AudioLevels.longAvg`, internal FFT, unseeded `Math.random()`) | **Exploratory with RED caveats** (stock package under No-Major-Rewrite; read-only disclosures) | **#1 Exploratory Preset Plugin** (paired with calibrated Scientific WebGL panes) |
| [**Scientific WebGL** (`webgl-plot` + WebGL2)](06-vispy-and-scientific-webgl.md) | TypeScript + WebGL2 (MIT) | **Yes (Native)** | Custom views (build once) | Exact multichannel waveforms, true-Hz Welch PSD, scrolling spectrogram, residual delta | **None** | **Exact match** | **#1 Scientific Mode Plugin** (validates plugin contract alongside Butterchurn) |
| [**p5.js** (Processing web)](05-processing-p5js.md) | JS/TS + Canvas/WebGL (LGPL-2.1) | **Yes (Instance mode)** | Large community sketches (light adaptation) | Waveform, FFT, 5-band energy, centroid, RMS, optional `PeakDetect` | **None** (if bypassing `p5.sound`) | **Exact match** | **#2 Exploratory Plugin** (transparent mathematical sketches: phase space, coherence, entropy) |
| [**Winamp AVS / Webvs**](03-winamp-avs.md) | Legacy Win32 / JS WebGL (MIT/BSD) | Partial (**Webvs** only) | Moderate (converted `.avs` via `webvsc`) | `waveformData[2][576]`, `spectrumData[2][576]`, `getosc`, `getspec`, beat flag `b` | **No forced AGC** on `getosc`/`getspec`; beat flag `b` is heuristic | **Good reference** | **Architectural Blueprint** (`winampVisModule` ABI) + optional secondary plugin |
| [**projectM / MilkDrop**](01-projectm-milkdrop.md) | C++ / OpenGL (LGPL-2.1) | **No** (Desktop native) | **Thousands** (`.milk`) | `projectm_pcm_add_float` → FFT, `bass`/`mid`/`treb`, `*_att`, `BeatDetect` | **Yes** (`long_avg` in `BeatDetect.cpp`, no config toggle) | Low out-of-the-box | Standalone desktop PoC only; superseded in-browser by Butterchurn |
| [**TouchDesigner**](04-touchdesigner.md) | Desktop macOS/Win (Proprietary, free non-commercial) | **No** (External desktop app) | Community `.tox` patches | Arbitrary multichannel CHOPs (LSL/OSC/WS), FFT, filters, `audioAnalysis.tox` | **None in core CHOPs** (opt-in inside `audioAnalysis.tox`) | **High** (external) | Optional external prototyping sandbox via WebSocket/LSL (verify Intel macOS 12.7.6 floor) |
| [**VisPy**](06-vispy-and-scientific-webgl.md) | Python + OpenGL/Qt (BSD-3) | **No** (Desktop Qt window) | Custom views | Exact NumPy/SciPy arrays, 2D GPU spectrogram textures, 3D meshes | **None** | **Exact match** (Python desktop) | Optional Python notebook/desktop research plotting |

---

## 3. Recommended MuseBoard Strategy (Summary)

1. **Keep everything inside MuseBoard's existing architecture** (FastAPI/Python/uv backend + React/TypeScript/Vite frontend + SQLite) as a **modular plugin capability**, with acquisition completely isolated from visualization lifecycle.
2. **Build an engine-independent typed signal contract first (`F01`/`F02`):** Implement `TypedSignalFrame` (`time_series`, per-channel `psd_spectrum`, `signed_spectral_delta`, `relational_metrics`) with explicit units, clock domains, and fixed scaling — keeping engine-specific byte packing strictly inside each renderer's adapter.
3. **Validate with contrasting browser plugins in parallel** inside a `dockview-react` multi-pane workspace (with logical Saved Experiments):
   - **Exploratory Preset Mode:** Stock [**Butterchurn**](02-butterchurn.md) (`2.6.7` @ `d90f271b`) via `render({ audioLevels, elapsedTime })` (1,024-byte input, pause stops `render()`, `supportsSeed: false`, planned Phase 0 runtime smoke) with truthful read-only stock-engine disclosures + RED `ⓘ` caveats (plus optional future [**p5.js**](05-processing-p5js.md) sketches).
   - **Scientific & Raw Mode:** `None (Raw Stream)` + [**Scientific WebGL**](06-vispy-and-scientific-webgl.md) (`webgl-plot` waveform, WebGL2 sequential/diverging spectrogram, live Welch PSD & 5-band, and Dual-Input Delta with clock-gated phase/coherence).
4. **Use existing workbenches as zero-code companions:** Keep [**PlotJuggler 4** and **Brainstorm**](07-eeg-exploration-workbenches.md) available for external verification of exported recordings, and leverage **`MNE-Python` / `SciPy`** (already installed in `.venv`) for backend transformation plugins.
5. **High-value Muse sensor follow-up:** Wire pinned `OpenMuse.decode`'s already-available **`ACCGYRO` (52 Hz)** for movement-artifact tagging and **`OPTICS` (64 Hz)** for heart-rate/hemodynamic exploration once core EEG visualization is working.

---

## 4. Source Discussions

- [ChatGPT_Branch-·-Branch-·-EEG-Exploration-Tools_20261130-0944.md](../discussion/ChatGPT_Branch-%C2%B7-Branch-%C2%B7-EEG-Exploration-Tools_20261130-0944.md) (complete 22-message thread including Winamp Comp + Mapping branches)
- [ChatGPT_Winamp-Comp---Branch-·-EEG-Exploration-Tools_20261130-0943.md](../discussion/ChatGPT_Winamp-Comp---Branch-%C2%B7-EEG-Exploration-Tools_20261130-0943.md) (12-message Winamp Comp branch)
- [ChatGPT_EEG-Exploration-Tools_20261130-0853.md](../discussion/ChatGPT_EEG-Exploration-Tools_20261130-0853.md) (initial 2-turn exploration thread)
