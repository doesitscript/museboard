# All-Telemetry Admin Dashboard Research: Python-Native & External Products

> **Target Use Case:** Build an **all-metrics Admin / Full-Telemetry page** (or
> companion telemetry cockpit) capable of displaying **every single collectible
> stream, derived metric, protocol packet, hardware clock/counter, debug hex
> payload, and validation/availability state** defined in
> [MUSE-TELEMETRY-AND-CAPTURE-AUDIT.md](../../MUSE-TELEMETRY-AND-CAPTURE-AUDIT.md).
>
> **MuseBoard Baseline Constraints (from [TECH_STACK.md](../../TECH_STACK.md) & [AGENTS.md](../../../AGENTS.md)):**
> - Backend: **Python 3.12**, `uv`, **FastAPI / Uvicorn**, WebSockets, SQLite + append-only NDJSON, `numpy`, `scipy`, `mne`, `mne-lsl`.
> - Frontend: **React 19 + Vite + strict TypeScript + `dockview-react` + `webgl-plot`**.
> - Hardware / Host: **Muse S Athena (`MS-03`, fw `3.1.29`)** via default `OpenMuse/Bleak` (`p1041`), running on **Intel macOS 12.7.6 (`x86_64`)** without full Xcode.
> - Architectural invariants: Single Bluetooth hardware owner (`AcquisitionService`), non-blocking observer callbacks (`put_nowait`), personal biosignals strictly in local ignored storage, explicit honesty around open gates (`N13`, `N14`, `N17`, `N18`) and permanently unavailable vendor fields.

---

## 1. Existing Dashboard & Visualization Research Found in MuseBoard

Before evaluating new options, here is what MuseBoard has **already researched and built**:

| Existing Folder / Document | What It Covers | What Already Exists / Was Decided | Gap Relative to an "All-Telemetry Admin Page" |
| :--- | :--- | :--- | :--- |
| [docs/dashboard/](../../dashboard/) (`DESIGN-REVIEW.md`, `SESSION-STATUS.md`, `BOOKMARK-CONTINUITY-DESIGN.md`) | Main React live EEG preview, sticky session-status strip, bookmark/range continuity, and initial capability table | Live centered 4-ch EEG chart, stale-input status strip, SQLite/NDJSON capture & markers, Welch PSD/relative-alpha offline review | Focused on primary 4-ch EEG capture UX; explicitly omits battery, contact, Optics, IMU, DRL/REF, control JSON, packet drops, and raw BLE inspection |
| [docs/visualize-discussion/research_comparison/](../../visualize-discussion/research_comparison/) (`README.md`, `01`–`07`, `muse-signal-inventory.md`) | Audio/creative visualizers (`projectM`, `Butterchurn`, `AVS/Webvs`, `TouchDesigner`, `p5.js`), GPU scientific plotting (`VisPy` vs `webgl-plot`/`uPlot`), and EEG workbenches (`PlotJuggler 4`, `Bonsai-rx`, `Brainstorm`, `HoloViz Panel`, `Timeflux`, `OpenViBE`, `MNE-Python` + `LSL`) | Chose **React + `dockview-react` + `webgl-plot` + WebGL2 + Butterchurn** inside MuseBoard; noted **PlotJuggler 4** & **Brainstorm** as offline/LSL companions; rejected duplicating the main React UI in `HoloViz Panel` or `OpenViBE` | Evaluated tools for **exploratory EEG visualization & baseline-vs-experiment deltas**, *not* for a dense, heterogeneous **all-telemetry admin & hardware diagnostics page** (30+ multi-rate channels + JSON/hex/clock/battery/gate tables) |
| [docs/visualize-discussion/DEFERRED-EXPLORATION-PLAN.md](../../visualize-discussion/DEFERRED-EXPLORATION-PLAN.md) & [discussion/ChatGPT_EEG-Exploration-Tools_20261130-0853.md](../../visualize-discussion/discussion/ChatGPT_EEG-Exploration-Tools_20261130-0853.md) | `ExternalWorkbenchBridge` seam (`backend/visualization/workbench_bridge.py`), optional `LSL` outlet, and **Prometheus + Grafana** split | Recommended separating raw scientific signals (local files/XDF) from operational telemetry (samples/sec, drops, RSSI/reconnects, latency) in Prometheus + Grafana | Only briefly sketched Prometheus + Grafana; did not evaluate modern Python-native FastAPI admin UIs (`NiceGUI`, `Solara`, `Reflex`, `Marimo`) or multimodal robotics/spacecraft telemetry consoles (`Lichtblick`/`Foxglove`, `Rerun`, `NASA OpenMCT`, `Grafana Live + QuestDB`) |
| [docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents/PLAN.md](../2026-12-08--full-telemetry-capture-and-open-equivalents/PLAN.md) | 5-phase backend/capture/DSP plan to stop discarding `p1041` streams and compute open Python LibMuse equivalents | Defines `OpticsEvent`, `ImuEvent`, `BatteryEvent`, `ControlEvent`, `DrlRefEvent`, `RawDebugEvent`, 5-band Abs/Rel/Score, artifact flags, drop counters, and `N14`-gated contact | Phase 5 assumes wiring indicators into `frontend/src/` without yet evaluating Python-native admin frameworks or purpose-built external telemetry products |

---

## 2. Target Workload Profile (Derived from `MUSE-TELEMETRY-AND-CAPTURE-AUDIT.md`)

An admin page that displays **everything collectible from `MS-03` (`p1041`) plus derived analytics and diagnostics** is **not** a standard BI dashboard. It must simultaneously render **four radically different data classes**:

| Data Class | Exact Streams / Fields (from Telemetry Audit) | Rate & Volume | Visualization Primitives Needed |
| :--- | :--- | :--- | :--- |
| **1. High-Rate Continuous Multi-Rate Waveforms** | Primary EEG (`TP9, AF7, AF8, TP10`, 256 Hz) + Aux EEG (`AUX_1–4`, 256 Hz) + fNIRS/PPG Optics (16 ch: `LO/RO/LI/RI` × `NIR/IR/RED/AMB`, 64 Hz) + 6-Axis IMU (`ACC_X/Y/Z`, `GYRO_X/Y/Z`, 52 Hz) + DRL/REF (`0x53`, ~32 Hz) | **~3,400+ numeric values/sec** across **30+ channels** at 4 distinct sample rates | GPU/WebGL or Canvas scrolling strip charts, ring buffers, per-group collapse/expand, decoupled ingest vs. 10–30 FPS UI redraw |
| **2. Derived Spectral, Physiological & Event Analytics** | 5 EEG bands (`Delta, Theta, Alpha, Beta, Gamma`) × 3 metrics (`Absolute µV²/log10`, `Relative [0..1]`, `Session Score [0..1]`) × 4–8 channels (**60–120 live scalars**); live Welch PSD curves; artifact flags (`blink`, `jaw_clench`, `head_motion`); derived Optics (pulse, HR, HRV, hemodynamic trend); candidate electrode-contact metrics (`N14`-gated) | **1–10 Hz** windowed updates + event bursts | Grouped bar/heatmap/sparkline grids, spectrum curves, state-transition event timelines, color+text status badges |
| **3. Low-Rate Hardware, Clock & Protocol Telemetry** | Battery % (`0x88`/`0x98`, ~0.2–1.0 Hz) + trailing ~186–228 B of `0x88`; `CONTROL` GATT JSON (`v6`, `s`, `fw`, `bp`, active preset `p1041`/`p1035`/`p1045`); 256 kHz hardware clock (`pkt_time`, `pkt_time_raw`), sequence counters (`pkt_index`, `subpkt_index`), packet-drop / out-of-order / inversion counters (`N13`); host UTC `message_time`; BLE GATT UUIDs; stale-input age; SQLite/NDJSON write counters | **0.2–2 Hz** + event-driven | KPI stat cards, sortable tables, collapsible JSON tree viewer, monotonic counter sparklines, transport/recording health strip |
| **4. Debug Payload Inspector & Honesty/Capability Matrix** | Opt-in raw BLE hex frames (`273e0013`, `273e0014`, `273e0001`), 3 `subpkt_unknown` header bytes, trailing `0x88` hex dump, debug-capture toggle; explicit status panel for open gates (`N13`, `N14`, `N17`, `N18`), `libmuse`-only items (`HSI_PRECISION`, `ARTIFACTS`, vendor `_SCORE`), unverified fields (`TEMPERATURE`), and permanently unavailable items (`PRESSURE`, consumer Calmness score) | Opt-in burst (raw BLE notifications) + static/config state | Bounded ring-buffered hex/byte table, toggle controls, read-only capability/gate disclosure cards |

> **Key architectural takeaway:** Because this page mixes **3,400+ samples/sec continuous waveforms** with **JSON trees, hex dumps, KPI gauges, and admin toggles**, any framework that triggers full-page reruns on update (e.g., Streamlit) or forces raw 256 Hz waveforms into pull-scrape metrics (e.g., Prometheus) will break down immediately. Smooth operation requires **decoupling 256 Hz backend ingestion from a 10–20 FPS throttled browser flush (or native GPU/WebGPU renderer)**.

---

## 3. Category A — Python-Native Dashboard Options

### Executive Comparison Matrix (Python-Native)

| Framework / Tool | Runtime & FastAPI Fit | 30-Ch Multi-Rate Live Streaming (`256/64/52/32 Hz`) | Admin UI Widgets (Tables, JSON, Hex, Toggles) | Effort to Show *All* Audit Telemetry | Best Role for MuseBoard |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **[NiceGUI](https://nicegui.io/)** | **Native FastAPI/Uvicorn** via `ui.run_with(app, mount_path=...)` (Vue 3 / Quasar + WebSockets) | **Strong** (with server-side ring buffer + 10–20 FPS flush to `ui.echart` / `ui.plotly` / custom `uPlot` or `webgl-plot` component) | **Excellent** (Quasar cards, tabs, AG Grid, `ui.json_editor`, code/hex blocks, switches, dark mode) | **Low–Medium** (100% Python, zero JS build needed; shares FastAPI process & memory) | **#1 Python-Native Web Admin Page** |
| **[HoloViz Panel](https://panel.holoviz.org/)** | **ASGI / FastAPI co-hostable** (Bokeh server + Tornado/FastAPI integration) | **Excellent** (`ColumnDataSource.stream`, Bokeh WebGL, **Datashader** server-side rasterization for multi-hour recordings) | **Good** (`Tabulator`, JSON pane, indicators, Material/Fast templates; heavier than Quasar) | **Medium–High** (steeper learning curve across Panel + HoloViews + Bokeh + Param) | **#2 Python-Native Web** (Best if multi-hour million-point Datashader drill-down beats admin polish) |
| **[Plotly Dash](https://dash.plotly.com/)** | Flask/WSGI core (can mount under FastAPI via `WSGIMiddleware`, awkward with async FastAPI streams) | **Moderate** (`dcc.Graph` `Scattergl` WebGL + `dash-extensions` WebSocket or `dcc.Interval`; callback/JSON overhead at high rate) | **Very Good** (Dash AG Grid, Mantine/Bootstrap components, structured callbacks) | **Medium–High** (verbose callback plumbing for 30+ streams + mixed JSON/hex state) | Viable enterprise Python dashboard, but weaker FastAPI/WebSocket synergy than NiceGUI |
| **[Solara](https://solara.dev/)** | **Native FastAPI/Starlette sub-app** (`solara.server.fastapi.app`, Reacton + ipywidgets) | **Good** (widget diffs over WS; needs careful `use_memo` isolation & throttling) | **Good** (ipyvuetify Material widgets, data tables, Plotly/Bokeh/Altair) | **Medium** (clean React-in-Python hooks, heavier widget/Vuetify overhead) | Good alternative if you prefer React-style hooks in pure Python |
| **[Reflex](https://reflex.dev/)** | Full-stack Python → compiles to React/Next.js + FastAPI | **Moderate** (state-diff WS throttles if raw samples live in Reflex state; requires raw WS escape hatch) | **Excellent** (Tailwind + Radix/React components) | **High** (adds a full second React/Next.js build toolchain alongside MuseBoard's Vite React app) | **Not recommended** for MuseBoard (duplicates existing React/FastAPI stack with high complexity) |
| **[Shiny for Python](https://shiny.posit.co/py/)** | ASGI/Starlette (opinionated lifecycle; less fluid inside an existing custom FastAPI app) | **Good** (fine-grained reactivity avoids redundant redraws, but custom raw WS plumbing is rigid) | **Good** (Bootstrap cards, data grids, Plotly/PyShiny widgets) | **Medium–High** | Better for standalone statistical apps than embedding inside FastAPI hardware telemetry |
| **[Marimo](https://marimo.io/)** | Reactive Python notebook-as-app (pure `.py` files, Git-friendly, FastAPI export) | **Moderate** (reactive cell graph; great for replay/offline inspection, not a heavy multi-client live ops server) | **Good** (interactive sliders, tables, Plotly/Altair/HoloViews, JSON/hex inspection cells) | **Low** for offline/RE debugging | **#1 Python Companion for Offline Telemetry & RE Debugging** (`0x53`, `0x88` trailing bytes, `N13`/`N14`) |
| **[Streamlit](https://streamlit.io/)** | Separate Python server (top-to-bottom script rerun model) | **Poor** (even with `@st.fragment(run_every=...)`, high-frequency streaming causes CPU spikes, flicker, and memory churn) | **Good** (fast prototyping for static/low-rate dashboards) | Low for static summary; **painful** for live 256 Hz waveforms | **Not recommended** for live all-telemetry streaming |
| **[PyQtGraph](https://www.pyqtgraph.org/)** *(Desktop Python)* | Native desktop Qt (`PySide6`/`PyQt6`), separate process or local client | **Excellent** (60+ FPS zero-serialization NumPy ring buffers; industry standard for Python EEG GUIs) | **Very Good** (native Qt dockable panels, tables, hex/tree views, buttons) | **Medium** (separate desktop window; adds Qt dependency on Intel macOS 12.7.6) | **#1 Python-Native Desktop** option if you ever want a standalone local lab oscilloscope outside the browser |
| **Dear PyGui / VisPy** *(Desktop Python)* | Native desktop GPU (`ImGui/Metal` or `OpenGL`) | **Extreme** (GPU-native 60–120 FPS) | **Moderate** (`Dear PyGui` immediate-mode) / **Poor** (`VisPy` needs Qt wrapper) | **High** (boilerplate for stacked EEG + admin tables) | Overkill unless rendering 3D cortical meshes / >128-ch arrays |
| *Baseline Control:* **MuseBoard Existing React + `webgl-plot` + `dockview-react`** | **Already built & running** in `frontend/` + FastAPI `backend/` | **Excellent** (proven 60 FPS GPU VBOs on this Intel Mac's Iris Pro OpenGL 4.1) | **Excellent** (full React/TS control, shares existing auth/API/types/Playwright tests) | **Medium** (requires TypeScript/React edits rather than pure Python) | **Strongest long-term canonical UI** inside MuseBoard once telemetry contracts stabilize |

### Deep Dive on the Top Python-Native Picks

#### 1. NiceGUI — #1 Python-Native Web Admin Dashboard
- **Why it wins for MuseBoard:** NiceGUI is built directly on **FastAPI + Uvicorn + Vue 3 / Quasar**. With `ui.run_with(fastapi_app, mount_path="/admin/telemetry")`, it mounts straight onto MuseBoard's existing FastAPI backend **in the same process**, reading directly from MuseBoard's non-blocking in-memory telemetry ring buffers without inventing a second server or duplicating the Bluetooth connection!
- **All-audit coverage:**
  - **High-rate waveforms (EEG 8-ch, Optics 16-ch, IMU 6-ch, DRL/REF):** Use a bounded `collections.deque` ring buffer fed at native rates (`256/64/52/32 Hz`), and flush decimated/windowed snapshots at **10–20 FPS** via `ui.timer(0.05–0.1, ...)` to `ui.echart` (Apache ECharts canvas/large mode) or a lightweight custom `uPlot`/`webgl-plot` Vue wrapper.
  - **Derived 5-band × 3 metrics (60–120 scalars) & artifact flags:** Native Quasar stat grids, `ui.echart` grouped bars/radar/PSD curves, color+icon+text badges.
  - **Protocol/clock/CONTROL/hex/gates:** Native `ui.aggrid` (packet-drop / channel health table), `ui.json_editor` (read-only live `CONTROL` JSON tree), bounded monospace hex viewer for opt-in `debug_raw_ble` & `0x88` trailing bytes, and `ui.switch` toggles for debug capture.
- **Watch-outs:** Never call `.update()` per incoming BLE packet at 256 Hz; always buffer in Python and flush on a throttled `asyncio` timer (10–20 FPS). Keep NiceGUI behind an opt-in feature flag (`MUSEBOARD_ENABLE_NICEGUI_ADMIN=1`) so MuseBoard's core FastAPI/React suite remains unaffected if removed.

#### 2. HoloViz Panel — #2 Python-Native Web (Scientific Big-Data Alternative)
- **Why consider it:** If your primary goal is **scrubbing multi-hour high-rate recordings (millions of EEG + Optics + IMU samples) alongside live streams** in Python, Panel + Bokeh (`ColumnDataSource.stream`) + **Datashader** (server-side rasterization) is unmatched in the Python ecosystem and coexists cleanly with FastAPI/ASGI.
- **Why it's #2 behind NiceGUI for an *Admin Page*:** Higher cognitive/maintenance overhead across Panel + HoloViews + Bokeh + Param; less ergonomic for operational admin widgets (JSON trees, hex inspectors, debug toggles, dense status strips) compared to NiceGUI's Quasar + AG Grid component set. (Also echoes `07-eeg-exploration-workbenches.md`'s earlier caution against rebuilding the core app in Panel.)

#### 3. Marimo — Best Python-Native Companion for Offline Audit & Reverse-Engineering
- **Why it belongs in the toolkit:** While not a live ops admin page, **Marimo** (reactive `.py` notebooks that run as web apps) is ideal for **Phase 3 (`0x53` DRL/REF decoding, inspecting trailing ~186–228 bytes of `0x88`, checking `TEMPERATURE` presence)** and **`N13`/`N14` physical validation analysis** against saved `recordings/<id>/*.ndjson` files — using `numpy`/`scipy`/`mne` already in MuseBoard's `.venv`, with zero Jupyter hidden-state bugs.

#### 4. Why NOT Streamlit (for this use case)
- Streamlit is great for static summary views, but its top-to-bottom script rerun model fights continuously arriving 256 Hz × 30-channel streams. Even with `@st.fragment(run_every=...)`, streaming 30+ channels + live hex/clock counters produces high CPU usage, chart flicker, and brittle thread-to-session wiring compared to NiceGUI's persistent async WebSocket architecture.

---

## 4. Category B — Non-Python / Purpose-Built External Telemetry & Observability Products

### Executive Comparison Matrix (External Products)

| Product | Category & License | Intel macOS (`x86_64`, 12.7.6) Readiness | High-Rate Multi-Rate Waveforms (`256/64/52/32 Hz`) | Rich Admin Inspection (JSON, Hex, 3D IMU, State Flags, Gauges) | MuseBoard Integration Effort | Best Role for MuseBoard |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| **[Lichtblick](https://github.com/lichtblick-suite/lichtblick)** *(Open-Source Foxglove Fork)* | Multimodal robotics/sensor telemetry studio (**MPL-2.0**, 100% open source, local/self-hosted) | **High** (Browser web app + Electron desktop; pure-Python `foxglove-websocket` server works on Intel macOS) | **Excellent** (Hardware-accelerated Plot panels, multi-rate synced timeline, `.mcap` recording/replay) | **Excellent** (Raw Messages JSON/byte tree, **3D IMU orientation**, State Transitions for blink/motion/gaps, Indicators, Gauges, Diagnostics, saveable JSON layouts) | **Low** (~100–150 LOC opt-in Python `foxglove-websocket` bridge behind `workbench_bridge.py`) | **#1 External All-Telemetry Cockpit** (Zero frontend code to maintain!) |
| **[Foxglove Studio](https://foxglove.dev/)** *(Commercial)* | Commercial robotics data platform (Proprietary post-v1.87; free single-user desktop, cloud-oriented) | **High** (same WebSocket/MCAP protocol as Lichtblick) | **Excellent** | **Excellent** | **Low** (identical `foxglove-websocket` bridge) | Drop-in commercial counterpart to Lichtblick; prefer **Lichtblick** to keep local biosignals 100% open-source and cloud-free |
| **[Grafana](https://grafana.com/) + [QuestDB](https://questdb.io/) / [TimescaleDB](https://www.timescale.com/) + Grafana Live** *(+ Prometheus for low-rate ops)* | Industry observability & time-series dashboarding (AGPLv3 / Apache 2.0) | **High** (Local macOS / Docker / homelab server; browser UI) | **Good with QuestDB + Grafana Live WS**; **Poor with Prometheus alone** (scrape model fails at 256 Hz) | **Good for operational KPIs, gauges, alerting, cross-session history**; **Weak for raw BLE hex / 3D IMU / EEG spectrograms** | **Medium–High** (Requires running Grafana + TSDB/Prometheus + push/ILP/WS exporter) | **#1 Long-Term Operational & Soak-Test (`N10`/`N17`) Observability Stack** (battery curves, drops, RSSI, multi-day band trends) |
| **[NASA OpenMCT](https://nasa.github.io/openmct/)** | Spacecraft mission-control web telemetry framework (**Apache 2.0**, pure JS/browser) | **High** (Runs in any browser; static JS bundle + FastAPI WS/REST adapter) | **Very Good** (Real-time WS plots + Time Conductor seamless live-to-historical scrubbing) | **Very Good** (Telemetry dictionary tree, limit/alarm tables, state indicators, event/command logs, stacked/overlay plots) | **Medium** (Write JS dictionary + WS/REST telemetry provider plugin targeting MuseBoard FastAPI) | **#2 External Browser-Embeddable Mission-Control Admin Console** |
| **[Rerun (`rerun.io`)](https://rerun.io/)** | Multimodal Rust/WebGPU sensor & spatial viewer (**MIT / Apache 2.0**, Python `rerun-sdk` + embeddable Web Viewer) | **BLOCKED on native Intel macOS wheels** (No official PyPI `x86_64` macOS wheels for `rerun-sdk`; requires building from Rust source or running SDK on Linux/Docker/Apple Silicon + viewing in browser) | **Outstanding** (Native multi-rate timelines, WebGPU 60+ FPS, `.rrd` file replay) | **Outstanding** (Waveforms, spectrograms/tensors, 3D IMU pose, text/JSON logs, raw blobs, custom Blueprints) | **Very Low** in Python (`rr.log(...)`) *once off Intel macOS*; **High friction** on Intel macOS 12.7.6 today | **Top Future Multimodal Viewer** (Revisit immediately upon moving off Intel macOS or via a Linux/Docker stream relay) |
| **[PlotJuggler 4](https://plotjuggler.com/)** *(already in `07-eeg-exploration-workbenches.md`)* | OpenGL time-series scratchpad (MPL-2.0; CSV/JSON/WS/LSL + Lua/Python transforms) | **Moderate** (v4 releases emphasize Linux & Apple Silicon; Intel macOS may need source build) | **Outstanding** (Fastest drag-and-drop waveform & FFT overlay) | **Limited** (Great for numeric curves/FFT; not built for JSON trees, hex dumps, capability-gate cards, or admin toggles) | **Low** (CSV export or WS/LSL bridge) | Keep as **offline/live waveform math scratchpad**, not an all-telemetry admin page |
| **EEG Workbenches** (`Brainstorm`, `Bonsai-rx`, `OpenViBE`, `Timeflux`) | Scientific EEG / BCI environments *(already audited in [07-eeg-exploration-workbenches.md](../../visualize-discussion/research_comparison/07-eeg-exploration-workbenches.md))* | Mixed (`Brainstorm` yes; `Bonsai-rx` Windows/.NET-centric; `OpenViBE` heavy C++ on macOS) | Specialized for EEG | **Poor for hardware/BLE protocol admin** (no BLE hex, `0x88` trailing bytes, `CONTROL` JSON, or `N13`/`N14` gate panels) | Varies (CSV/LSL) | Keep **Brainstorm** for offline Files A vs. B scientific verification; do not use as telemetry admin UI |
| **BI & Host Monitors** (`Apache Superset`, `Metabase`, `Netdata`) | SQL BI dashboards / host OS monitoring | High | **Unsuitable** (BI tools query SQL in seconds, not 256 Hz streams; Netdata targets OS/kernel metrics, not custom 30-ch BLE + hex payloads) | Unsuitable for hardware BLE protocol debugging | High mismatch | **Ruled out** for this use case |

### Deep Dive on the Top External Products

#### 1. Lichtblick (Open-Source Foxglove Fork) + `foxglove-websocket` — #1 External Purpose-Built Telemetry Cockpit
- **Why it is a near-exact match for `MUSE-TELEMETRY-AND-CAPTURE-AUDIT.md`:**
  - Built specifically for **multi-rate hardware sensor debugging** (autonomous vehicles/robotics) where engineers must view high-rate waveforms, 3D IMU pose, raw binary/JSON control packets, diagnostic key-value tables, and discrete state transitions **on a single synchronized screen**!
  - **100% Open Source & Local (MPL-2.0):** Unlike commercial Foxglove Studio (closed-source after v1.87 and cloud-focused), Lichtblick (maintained by BMW and community) runs completely locally on macOS (desktop app or self-hosted web app) with zero cloud telemetry or privacy risk for personal biosignals.
  - **Trivial Python integration:** The pure-Python `foxglove-websocket` package lets MuseBoard expose clean typed topics over one local WebSocket (e.g., `/muse/eeg`, `/muse/aux`, `/muse/optics`, `/muse/imu`, `/muse/drl_ref`, `/muse/bands`, `/muse/artifacts`, `/muse/battery`, `/muse/control`, `/muse/clock_health`, `/muse/debug_raw_ble`).
  - **Zero UI code to build or maintain:** Every stream immediately appears in drag-and-drop **Plot**, **Raw Messages (JSON/hex)**, **3D (IMU orientation)**, **State Transitions (blink/jaw/motion/stale)**, **Gauge (battery)**, **Indicator (contact/gates)**, and **Table** panels — and layouts export/import as version-controlled JSON files!
  - **Offline replay bonus:** Writing/converting captures to `.mcap` lets you scrub entire past sessions with full synchronization across all 30+ channels and protocol logs.

#### 2. Grafana + QuestDB / TimescaleDB + Prometheus — #1 Long-Term Observability & Soak-Test Stack
- **Right way vs. wrong way to use Grafana for MuseBoard:**
  - **Wrong way:** Pushing 256 Hz raw EEG (`2,048 samples/sec`) into **Prometheus**. Prometheus is pull-scraped (5–15 s intervals) and will choke on raw waveform cardinality.
  - **Right way (Two-Tier Split):**
    1. **Prometheus + Grafana** for **0.2–1 Hz operational & summary telemetry**: Battery % drain curves, BLE connection uptime, disconnects (`N10`/`N17` soak tests), packet drop counts (`pkt_index`/`subpkt_index`), sample rate stability, host CPU/memory, and 1 Hz 5-band power summaries across days/weeks.
    2. **QuestDB (via InfluxDB Line Protocol) + Grafana Live (WebSockets)** *only if* you specifically want Grafana itself to query and animate raw 256 Hz / 64 Hz / 52 Hz sensor streams historically and live.
- **Where Grafana falls short vs. Lichtblick/NiceGUI:** Grafana is heavier to operate locally (multiple services/containers), awkward for raw BLE hex dumps (`0x88` trailing bytes, `subpkt_unknown`), lacks native 3D IMU orientation or interactive control toggles (like "Toggle Raw BLE Debug Capture"), and is better as a **secondary long-term ops monitor** than your primary live headband debug admin page.

#### 3. NASA OpenMCT — Best Browser-Native Mission-Control Alternative
- OpenMCT (Apache 2.0) was literally designed by NASA JPL for live + historical spacecraft telemetry admin pages: left-hand telemetry hierarchy tree, **Time Conductor** (seamless toggle between live streaming and historical scrub), limit/alarm status tables, stacked/overlay plots, and event logs.
- It integrates cleanly with FastAPI via a single multiplexed WebSocket (live) + REST `/history` endpoint (NDJSON/SQLite replay). It requires writing a JS/TS plugin adapter (~200–400 LOC), making it slightly more integration work than Lichtblick (`foxglove-websocket`) but natively embeddable in a browser tab alongside MuseBoard.

#### 4. Rerun (`rerun.io`) — Keep on the Radar (Hardware-Gated Today)
- Technically the sleekest modern Python-SDK multimodal sensor debugger (`rr.log("eeg/TP9", rr.Scalars(...))`, `rr.log("imu/pose", rr.Transform3D(...))`, `rr.log("control/json", rr.TextDocument(...))`, plus an embeddable WebGPU web viewer and `.rrd` recordings).
- **Critical Blocker on Current Machine:** `rerun-sdk` publishes **no official prebuilt PyPI wheels for Intel macOS (`x86_64`)** (only Linux, Windows, and Apple Silicon `arm64`). Building the Rust workspace from source on macOS 12.7.6 without full Xcode is high-risk friction. Re-evaluate immediately if MuseBoard moves to Apple Silicon or Linux (or if a Linux container/homelab host runs the Rerun gRPC server while Intel Mac opens the web viewer).

---

## 5. Full Telemetry-Audit Coverage Matrix (`MUSE-TELEMETRY-AND-CAPTURE-AUDIT.md`)

Every item from Tables 1–5 of `MUSE-TELEMETRY-AND-CAPTURE-AUDIT.md` mapped against the top 5 contenders:

| Audit Telemetry Item | NiceGUI *(Python Native)* | HoloViz Panel *(Python Native)* | Lichtblick *(External Cockpit)* | Grafana + QuestDB/Prom *(External Ops)* | Existing MuseBoard React + WebGL |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Primary EEG (4-ch @ 256 Hz)** | Good (throttled ECharts/uPlot) | Excellent (Bokeh/Datashader) | Excellent (native Plot) | Good (QuestDB + Live WS) | **Excellent** (proven `webgl-plot`) |
| **Aux EEG (`AUX_1–4` @ 256 Hz)** | Good (same throttled ring) | Excellent | Excellent | Good (QuestDB + Live WS) | **Excellent** (extend `webgl-plot`) |
| **fNIRS / PPG Optics (16-ch @ 64 Hz)** | Good (grouped 4×4 ECharts) | Excellent | Excellent (multi-pane Plot) | Good (QuestDB) | **Excellent** |
| **6-Axis IMU (`ACC`/`GYRO` @ 52 Hz)** | Good (curves; 3D needs JS widget) | Good (curves) | **Outstanding** (curves + **3D pose**) | Good (curves only) | Good (curves; 3D optional) |
| **DRL / REF (`0x53` @ ~32 Hz)** | Excellent (plot + µV readout) | Excellent | Excellent | Good | Excellent |
| **Battery % (`0x88`/`0x98`) + `0x88` Trailing Bytes** | **Excellent** (gauge + hex/byte table) | Good (indicator + HTML table) | **Excellent** (Gauge + Raw Messages) | **Excellent** (% curve) / Poor (raw bytes) | **Excellent** (ties into battery plan) |
| **`CONTROL` JSON (`v6`, `s`, `fw`, `bp`)** | **Excellent** (`ui.json_editor`) | Good (JSON pane) | **Excellent** (Raw Messages tree) | Poor (log text only) | Excellent |
| **256 kHz Clock & `pkt_index`/`subpkt_index` Drops (`N13`)** | **Excellent** (KPI cards + gap table) | Good | **Excellent** (Plot + Diagnostics) | **Excellent** (Prom/Grafana counters) | Excellent |
| **Opt-In Raw BLE Hex + `subpkt_unknown` + Debug Toggle** | **Excellent** (native hex viewer + toggle switch back to FastAPI!) | Moderate (custom HTML + toggle) | Good (read-only hex stream; toggles require service call) | Poor (not designed for raw hex/toggles) | **Excellent** (native toggle + inspector) |
| **5 EEG Bands × 3 Metrics (Abs/Rel/Score) + Welch PSD** | **Excellent** (ECharts bars/heatmaps/PSD) | **Excellent** (Bokeh/HoloViews) | Good (time-series plots; weaker custom PSD bar grids) | Good (1 Hz band timelines) | **Excellent** (already computes live Welch) |
| **Artifact Flags (`blink`, `jaw_clench`, `head_motion`)** | **Excellent** (live badges + event log) | Good | **Excellent** (State Transitions panel) | Good (annotations/counters) | Excellent |
| **Contact Quality (`N14`-Gated) & Unavailable-Field Honesty** | **Excellent** (explicit gate badges + matrix table) | Good | Good (Indicator + Diagnostics) | Moderate (status panels) | **Excellent** (already enforces `N14`/`N18` UI copy) |
| **Bi-Directional Admin Controls** *(start/stop debug capture, preset query `v6`/`s`, clear counters)* | **Excellent** (in-process FastAPI Python callbacks) | Good | Limited (visualization-first; requires custom service calls) | Poor (read-only observability) | **Excellent** (native API controls) |
| **Zero Frontend Build / Pure Python Authoring** | **Yes (100% Python)** | **Yes (100% Python)** | **Yes (Zero UI code; JSON layouts)** | **Yes (JSON dashboards)** | No (React/TS) |

---

## 6. Ranked Recommendations for MuseBoard

### Recommendation 1 — Best **Python-Native** Admin Page: **NiceGUI** (Mounted on FastAPI) + **Marimo** (Offline RE)
- **Primary pick: `NiceGUI`** mounted directly on MuseBoard's existing FastAPI server via `ui.run_with(app, mount_path="/telemetry-admin")` behind an opt-in environment flag (`MUSEBOARD_ENABLE_TELEMETRY_ADMIN=1`).
  - **Why:** It is the **only** Python-native web framework that combines first-class native FastAPI mounting, rich operational admin widgets (`ui.aggrid`, `ui.json_editor`, dark-mode cards, switches, hex viewers), async WebSocket streaming, and smooth 10–20 FPS throttled multi-channel charting (`ui.echart` / `ui.plotly`) with **zero JavaScript build step** and **zero second Bluetooth process**.
  - **Companion for offline debugging:** Add **Marimo** (dev-only) for interactive offline notebooks inspecting `debug_raw_ble.ndjson`, decoding `0x53` DRL/REF, inspecting `0x88` trailing bytes, and running `N13`/`N14` validation math.
  - **When to pick `HoloViz Panel` instead:** Only if your #1 requirement is interactive zoom/pan over *millions of raw samples* from multi-hour recordings in Python via Datashader (at the cost of higher UI complexity).
  - **When to pick `PyQtGraph` instead:** Only if you explicitly want a standalone native desktop lab oscilloscope window outside the browser.

### Recommendation 2 — Best **Non-Python / Purpose-Built External Product**: **Lichtblick** (Open-Source Foxglove Fork) via `foxglove-websocket`
- **Primary pick: `Lichtblick`** fed by a ~120-line opt-in Python **`foxglove-websocket` bridge** registered through MuseBoard's existing `ExternalWorkbenchBridge` seam (`MUSEBOARD_ENABLE_FOXGLOVE_BRIDGE=1`).
  - **Why:** Purpose-built for multi-rate hardware sensor debugging; 100% open-source (MPL-2.0) and local-only; runs cleanly on **Intel macOS 12.7.6** today (unlike `rerun-sdk` wheels); handles **all** audit data classes out of the box (30+ waveforms, 3D IMU orientation, `CONTROL` JSON, raw BLE hex, battery gauges, artifact state transitions, and `.mcap` recording replay) with **zero UI code to write or maintain**.
- **Secondary external pick (Long-Term Operational Observability Only): `Grafana + Prometheus` (plus optional `QuestDB`)**
  - Use **only** for long-running soak tests (`N10`, `N17`), multi-day battery/disconnect/packet-drop trending, and 1 Hz derived band history — keeping 256 Hz raw EEG waveforms out of Prometheus.
- **Future watch-list:** **`Rerun`** once MuseBoard runs on Apple Silicon or Linux (or via a container/homelab host + web viewer), and **`NASA OpenMCT`** if you ever want a browser-embedded mission-control console directly inside MuseBoard.

### Recommendation 3 — Pragmatic MuseBoard Architecture (Recommended Path Forward)
Because MuseBoard **already has** a tested FastAPI + React + `dockview-react` + `webgl-plot` application *and* a pending 5-phase full-telemetry backend plan (`2026-12-08--full-telemetry-capture-and-open-equivalents/PLAN.md`), the highest-leverage strategy is a **clean two-option / hybrid sequence** rather than rewriting the product:

1. **Prerequisite (Unlocks *every* option):** Implement **Phases 1–4** of [2026-12-08--full-telemetry-capture-and-open-equivalents/PLAN.md](../2026-12-08--full-telemetry-capture-and-open-equivalents/PLAN.md) so `AcquisitionService` emits typed `OpticsEvent`, `ImuEvent`, `BatteryEvent`, `ControlEvent`, `DrlRefEvent`, `RawDebugEvent`, hardware clock/sequence counters, and derived 5-band/artifact/contact snapshots into a single bounded, non-blocking **Telemetry Snapshot & Ring-Buffer Bus**.
2. **Choose your primary All-Telemetry Admin Surface (mutually compatible — you can run either or both!):**
   - **Path A (Pure-Python In-App Admin Page):** Mount **NiceGUI** at `/telemetry-admin` (`MUSEBOARD_ENABLE_TELEMETRY_ADMIN=1`) for fast, 100% Python iteration with full bi-directional controls (debug-capture toggle, `v6`/`s` inspection, hex viewer, all 30+ throttled waveforms, 60–120 band scalars, and `N13`/`N14`/`N17` gate cards).
   - **Path B (Zero-UI-Code External Telemetry Cockpit):** Expose an opt-in **`foxglove-websocket` bridge** (`MUSEBOARD_ENABLE_FOXGLOVE_BRIDGE=1`) and open **Lichtblick** locally for an instant, aerospace/robotics-grade multi-rate cockpit (including 3D IMU + saveable JSON layouts + `.mcap` export) with zero frontend maintenance.
   - **Path C (Unified First-Party Product Route):** Once telemetry contracts stabilize, graduate the essential admin diagnostics into a dedicated `/admin` route in MuseBoard's existing **React + `webgl-plot`** frontend so everything lives under one test/lint/Playwright roof—keeping Lichtblick (and optionally Prometheus/Grafana for soak tests) as zero-maintenance power-user companions.
