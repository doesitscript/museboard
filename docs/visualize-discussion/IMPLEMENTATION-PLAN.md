# MuseBoard Visualization Workspace & Mapping Layer — Implementation Plan

> **Status:** Proposed design & implementation plan — **awaiting approval before implementation** (per [`AGENTS.md`](../../AGENTS.md) and [`docs/PROCESS.md`](../PROCESS.md)).  
> **SDK Contract Foundation (Start Here):** [`SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md`](SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md) — exhaustive engine signal property inventory (`DIRECT`, `MECHANICAL`, `NO_DIRECT_EQUIVALENT`, `ENGINE_INTERNAL`) and draft TypeScript/Python SDK contract that serves as the basis for all visualization code below.  
> **First-Pass Visualization Specs & Property Cross-Mapping:** [`first_pass_visualizations/README.md`](first_pass_visualizations/README.md) — individual spec files for each of the 6 unique first-pass visualizations (`01` through `06`) plus the property-to-property cross-mapping table.  
> **Scope:** Implements the narrowed-down, scalable visualization workspace, compatibility mapping layer, looping replay, interactive mapping controls, and physiological sync anchors derived from the recent conversations ([`Branch · Branch`](discussion/ChatGPT_Branch-%C2%B7-Branch-%C2%B7-EEG-Exploration-Tools_20261130-0944.md)), grounded in [`research_comparison/`](research_comparison/README.md) and [`captured-muse-mapping-scorecard.md`](research_comparison/captured-muse-mapping-scorecard.md).  
> **Deferred items:** External desktop workbenches, LSL middleware, secondary creative engines, and future multi-sensor/ML extensions live in [`DEFERRED-EXPLORATION-PLAN.md`](DEFERRED-EXPLORATION-PLAN.md).

---

## 0. Hard Naming Rule & Tool Anchoring

### Strict Naming Convention (Application Code, APIs & UI)
- **Do NOT name anything `Winamp` or reference `Winamp` anywhere inside the application** (no `winamp*` identifiers, routes, component names, UI labels, comments, or product docs). That analogy belongs strictly in the historical discussion transcripts.
- Use clean, domain-neutral terminology throughout MuseBoard: **Visualization Workspace**, **Visualization Engine**, **Visualization Plugin**, **Preset**, **Visualization Pane / Instance**, **Compatibility Mapping Layer**, and **Signal Source**.

### Tool Anchoring & Captured-Data Readiness
- **Mouse-picture tool (video + time synchronization):** **[`Bonsai`](research_comparison/07-eeg-exploration-workbenches.md)** ([`gallery-bonsai-1.png`](discussion/media/gallery-bonsai-1.png)). External Bonsai exploration lives in [`DEFERRED-EXPLORATION-PLAN.md`](DEFERRED-EXPLORATION-PLAN.md); its time-synchronization concept is implemented natively here via **Physiological Sync Anchors** (Section 5, blink-pulse alignment).
- **Two-recording comparison tool (`Files A` vs. `Files B`):** **[`Brainstorm`](research_comparison/07-eeg-exploration-workbenches.md)** ([`eeg-09-brainstorm-workflow.png`](discussion/media/eeg-09-brainstorm-workflow.png)). External Brainstorm evaluation lives in [`DEFERRED-EXPLORATION-PLAN.md`](DEFERRED-EXPLORATION-PLAN.md); side-by-side multi-run comparison is implemented natively via **Multi-Input & Parallel Visualization Panes** (Section 4).
- **Captured-data readiness:** Per [`captured-muse-mapping-scorecard.md`](research_comparison/captured-muse-mapping-scorecard.md), **11 of 16** visualization capabilities map directly to MuseBoard's existing 4-channel 256 Hz NDJSON captures (`TP9`, `AF7`, `AF8`, `TP10`) and sparse-indexed SQLite recordings today; **2** (dynamic normalization / onset triggers) are user-toggleable policy controls; and **3** (`ACCGYRO`, `OPTICS`, verified `N14` contact quality) have clean extension seams for later wiring.

---

## 1. Architecture: Expandable, Patterned, Easily Deprecatable & Standards-Compliant

Built **inside MuseBoard's existing modular monolith** (`backend/` FastAPI/Python 3.12/`uv` + `frontend/` React/Vite/strict TypeScript + SQLite), strictly following [`docs/CODE_STANDARDS.md`](../CODE_STANDARDS.md), [`docs/PROCESS.md`](../PROCESS.md), and [`docs/CAPABILITY-MAP.md`](../CAPABILITY-MAP.md):

1. **Acquisition & capture isolation:** Visualization instances subscribe to a non-blocking stream and **never** interrupt BLE acquisition (`backend/acquisition/`) or mutate saved recordings/markers (`backend/capture/`).
2. **Three repeatable extension contracts** (maintained in both code interfaces and `docs/CAPABILITY-MAP.md` so any future engine, sensor, or external workbench can be plugged in or swapped out without rewriting core code):
   - **`VisualizationPlugin` (Frontend Engine Contract):** Uniform interface for any rendering engine (`None / Raw Stream`, `Butterchurn`, `Scientific WebGL`, and future engines like `p5.js` or `Webvs`), declaring its input arity (`single` vs. `multi`), available presets, adjustable settings, and live mapping documentation (`describeMapping()`).
   - **`SignalSourceAdapter` (Backend Stream Source Contract):** Uniform provider for **Live EEG**, **Previous Captured Runs (with Loop & Range Playback)**, **Baseline/Experiment Delta Streams**, and future multi-modal sensors (`ACCGYRO`, `OPTICS`).
   - **`ExternalWorkbenchBridge` (Backend Export / Stream Seam):** Documented adapter interface for future external workbenches (PlotJuggler, Bonsai, Brainstorm, TouchDesigner, optional LSL outlet) — cleanly separable from in-app rendering.
3. **MuseBoard quality gates:**
   - Strict TypeScript (**no `any`**), all HTTP/WS calls centralized in [`frontend/src/api.ts`](../../frontend/src/api.ts), runtime payload validation (`decode.ts`).
   - FastAPI routes with Pydantic validation, stable `operation_id`, and concise docstrings.
   - TDD (failing behavioral tests before implementation), **80% Python & 80% TypeScript coverage gates**, Ruff/Pyright/ESLint/Prettier/`tsc`, `npm run build`, and Playwright `e2e/` with scripted hardware.
   - First-class runtime toggle (`MUSEBOARD_ENABLE_VISUALIZATION`) and documented deprecation/removal boundary (Section 7).

---

## 2. Section 1 — Signal Contract, Previous-Run Selection & Continuous Loop Playback

**Goal:** Allow any visualization pane to consume either **live Muse EEG** or **any previously captured run** (full recording or a labeled marker range) with continuous **Play / Pause / Loop / Scrub / Speed** controls.

### Planned Module Family
```text
backend/visualization/
├── __init__.py          # Feature-flag boundary & provenance
├── contracts.py         # Pydantic: SignalFrame, SpectrumFrame, BandPowers, PlaybackState, SyncAnchor
├── event_bus.py         # Bounded non-blocking in-process pub/sub fan-out
├── sources.py           # SignalSourceAdapter: LiveSource, CaptureReplaySource, DeltaSource
├── spectral_stream.py   # Sliding Hann/Welch FFT (reuses backend/analysis/spectral.py math)
├── sync_anchors.py      # Blink-pulse sync detection & explicit offset alignment
├── workbench_bridge.py  # ExternalWorkbenchBridge protocol (seam for future LSL/WS/export tools)
└── api.py               # FastAPI routes & WS streams (operation_id + docstrings)

frontend/src/visualization/
├── contracts.ts         # Strict TS: SignalFrame, VisualizationPlugin, InputSpec, DriverMappingEntry
├── decode.ts            # Validated payload decoders (no `any`)
├── stream-manager.ts    # Shared frontend subscription & playback controller (via frontend/src/api.ts)
├── registry.ts          # Engine & preset registry (lazy-loaded)
├── instance-manager.ts  # Multi-pane workspace state, per-pane settings & input bindings
├── compatibility/       # Mapping Layer transforms + user-toggleable policy knobs
│   ├── adapter.ts       # Fixed scaling, detrend, channel routing, true-Hz bin mapping
│   └── policy.ts        # Toggleable dynamic normalization, smoothing, onset gate
├── components/          # Workspace UI: PaneHeader, MappingInfoPopover, InputCycleButton,
│                        # MultiInputSelector, PlaybackLoopBar, SettingsDrawer
└── plugins/
    ├── raw-stream/      # "None (Raw Stream)" pass-through plugin (unmodified signal view)
    ├── butterchurn/     # Exploratory WebGL2 plugin (hundreds of presets + fixed-scale shim)
    └── scientific/      # Calibrated Scientific WebGL plugin (waveforms + scrolling spectrogram + PSD)
```

### Playback & Continuous Looping Controls (`sources.py` + `PlaybackLoopBar`)
- **Select any previous run or live stream:** Every pane (or linked workspace group) can pick **Live EEG** or any saved capture from MuseBoard's SQLite `Capture` table — and optionally narrow playback to a specific saved **labeled marker range** (e.g., an activity snippet).
- **O(1) seek & seamless looping:** Reuses MuseBoard's existing 256-sample sparse byte-offset index (`backend/capture/writer.py`, `INDEX_BLOCK_SIZE = 256`) so seeking to any timestamp and **looping continuously** back to the start of the recording (or start of a selected range) is fast and bounded in memory.
- **Transport controls:**
  - **Play / Pause**
  - **Loop toggle (ON/OFF)** — continuously replays the selected run or range until stopped
  - **Playback speed** (`0.25×`, `0.5×`, `1×`, `2×`)
  - **Timeline scrub bar** with saved point/range markers displayed along the track
  - **Deterministic restart** — resets sample position and plugin PRNG seed so each loop/replay is reproducible
- **Explicit gap honesty:** If a captured run contains a host arrival gap (`> 1.0 s`) or clock discontinuity, replay flags it explicitly rather than fabricating fake samples.

---

## 3. Section 2 — Compatibility Mapping Layer & Adjustable Per-Pane Controls

**Goal:** Implement the clean **Mapping Layer** vs. **Interpretation / Policy Layer** split from [`music-to-eeg-mapping-and-checklist.md`](research_comparison/music-to-eeg-mapping-and-checklist.md) while giving the user **direct, interactive controls** to adjust or toggle settings per pane at any time.

### Live-Adjustable Per-Pane Settings (`compatibility/policy.ts` + `SettingsDrawer`)
Every setting has a clear, scientifically honest default **and** can be toggled or tuned live per pane (with visible status pills on the pane whenever non-default processing is active):

| Setting | Default | Interactive Control | Layer | Why It Matters |
| :--- | :---: | :--- | :--- | :--- |
| **Fixed amplitude scale (`V_ref`)** | `100 µV` | Slider / numeric input (`10`–`500 µV`) + live clipping badge | Mapping Layer | Scales raw µV linearly without distorting relative ratios; shows if peaks clip. |
| **DC offset / constant detrend** | `ON` (mean removal per window) | Toggle `ON / OFF` | Mapping Layer | Centers raw EEG around `0` without hiding AC amplitude differences. |
| **Dynamic normalization (AGC)** | **`OFF`** | **Toggle `ON / OFF`** | Interpretation / Policy Layer | Default `OFF` preserves 4× amplitude differences; toggle `ON` anytime for auto-leveled exploration on reactive presets. |
| **Band smoothing / attenuation** | `OFF` (or engine default clearly labeled) | Toggle + time-constant slider (`0`–`1.0`) | Interpretation / Policy Layer | Lets you smooth jittery frames on demand while keeping smoothing visible and documented. |
| **Frequency range & band mapping** | `0.5–100 Hz` canonical EEG bands | Preset selector (`Canonical 5-Band`, `3-Band Low/Mid/High`, custom Hz bounds) | Mapping Layer | Keeps true EEG Hz instead of 44.1 kHz audio distortion. |
| **Onset / threshold trigger** | **`OFF`** | Toggle `ON / OFF` + µV / z-score threshold | Interpretation / Policy Layer | Opt-in observable signal trigger for presets that react to discrete events. |

---

## 4. Section 3 — Multi-Pane Visualization Workspace, Input Controls & Mapping Info UX

**Goal:** Let the user open multiple independent visualization panes side-by-side, cycle across hundreds of visualizations (or choose **no visualization** for raw stream inspection), inspect exact driver mappings on every pane, and switch or pair inputs effortlessly.

### 4.1 Per-Pane Visualization Selector + `None (Raw Stream)` Option
- Each pane header has an independent **Visualization Dropdown** offering:
  1. **`None (Raw Stream)`** — built-in zero-effect pass-through plugin displaying the unmodified raw EEG stream (calibrated µV values + clean raw trace + timestamp/gap telemetry, zero creative transforms).
  2. **Exploratory Presets (`Butterchurn`)** — hundreds of switchable presets (`butterchurn-presets`) with **Previous / Next preset buttons**, search/filter dropdown, favorites, and blend-time control.
  3. **Scientific Views (`Scientific WebGL`)** — calibrated multichannel scrolling waveforms (`webgl-plot`), scrolling WebGL2 time-frequency spectrogram, Welch PSD curve, and A-vs-B residual overlay.
  4. **Future Registered Plugins** — automatically appear in the exact same dropdown whenever a new `VisualizationPlugin` is registered (e.g., `p5.js` transparent sketches or `Webvs`).
- Multi-pane layout managed via **Dockview** (dockable, split, tabbed, resizable panels; save/restore workspace layout configs).

### 4.2 Per-Visualization Hover / Clickable Mapping Info (`ⓘ`)
- Every `VisualizationPlugin` implements a required declarative method:
  ```typescript
  describeMapping(config: VisualizationConfig): readonly DriverMappingEntry[];
  ```
- Each pane header shows an **`ⓘ` Info icon** (accessible via hover tooltip for a quick glance and click popover for full inspection) displaying a live table for **that specific visualization and its current settings**:
  - **Visualizer Driver** (e.g., `Low Band`, `Mid Band`, `High Band`, `Waveform L`, `Waveform R`, `Spectrum`, `Trigger`)
  - **Audio / Music Analogy** (e.g., *"Low-frequency energy (20–140 Hz)"*, *"Stereo Left PCM"*)
  - **Active Muse Mapping** (e.g., *"`AF7` Delta+Theta (0.5–8 Hz) ÷ fixed `P_ref`"*, *"`TP9` µV ÷ `100 µV` (Detrend ON, Dynamic Norm OFF)"*)
  - **Layer Badge** (`Mapping Layer` vs. `Interpretation Layer` vs. `Disabled`)
- Updates reactively whenever the user cycles inputs, swaps presets, or toggles dynamic normalization / scaling!

### 4.3 Per-Pane Input Switching by Plugin Arity (`Single` vs. `Multi`)
Every `VisualizationPlugin` explicitly declares its input arity in `inputSpec`:

- **Single-Input Visualizations (`inputSpec: { kind: "single" }`):**
  - Displays a prominent **Cycle Input icon (`↻`)** next to the active sensor badge in the pane header (e.g., `[AF7] ↻`).
  - **Each click cycles cleanly to the next available input source/sensor:**  
    `TP9` → `AF7` → `AF8` → `TP10` → `All Channels (Mix)` → *(automatically includes `AUX_1–4`, `OPTICS`, `ACC`, `GYRO` as those sensors are wired later)*.
  - Clicking the badge itself also opens a direct picker so you can jump straight to any sensor without clicking multiple times.
- **Multi-Input Visualizations (`inputSpec: { kind: "multi", slots: [...] }`):**
  - Used for plugins that combine **two or more inputs** (e.g., stereo L/R shaders, cross-channel coherence/correlation visualizers, phase-difference plots, or A-vs-B / Baseline-vs-Experiment delta comparisons).
  - Instead of a single cycle button, displays explicit **per-slot input selectors** (e.g., `Input A: [AF7 ▾]` · `Input B: [AF8 ▾]`, or `Source A: [Baseline Run #3 ▾]` · `Source B: [Live EEG ▾]`) plus a quick swap (`⇄`) button so you can recombine any two sensors or runs freely.

---

## 5. Section 4 — Physiological Sync Anchors (Blink-Correlation Time Alignment)

**Goal:** Support occasional time synchronization using high-SNR physiological events that Muse picks up cleanly — specifically **deliberate blinks** on frontal `AF7` and `AF8` — so two EEG runs or Muse EEG + external video can be aligned accurately without custom hardware cables.

- **Non-destructive sync markers:** Reuses MuseBoard's existing SQLite `Marker` store with a dedicated sync tag (`sync_anchor:blink_pulse`), leaving raw samples untouched.
- **Assisted blink-pulse detector (`backend/visualization/sync_anchors.py`):**
  - Scans frontal `AF7` + `AF8` for correlated high-amplitude deflections matching a configurable µV threshold and pulse width (e.g., a scripted triple-blink at session start/end).
  - Surfaces candidate anchor timestamps for **human confirmation** (never silently shifts recordings).
- **Explicit offset & drift calculation:** Computes `offset_us` (and optional linear clock-drift correction when both start and end anchors are marked, addressing [`N13`](../bluetooth/VALIDATION-TODO.md) nominal-clock drift) so dual-pane replay or external video comparison stays synchronized.
- **Expandable seam:** When `ACCGYRO` (52 Hz) is wired later, head-nod/tap pulses plug into the exact same `SyncAnchor` contract.

---

## 6. Section 5 — Phased TDD Implementation & Verification Gates

Every phase starts with failing behavioral tests and must pass `npm run check:all && npm run build && npm run e2e` (80% Python + 80% TypeScript coverage gates, strict TS with zero `any`, simulated hardware only for automated tests):

| Phase | Deliverables | Key Tests & Acceptance |
| :---: | :--- | :--- |
| **P1 — Backend Signal Bus & Loopable Replay** | `backend/visualization/` (`contracts.py`, `event_bus.py`, `sources.py`, `spectral_stream.py`, `api.py`), sparse-index seek & continuous loop playback, `MUSEBOARD_ENABLE_VISUALIZATION` flag | Unit tests for backpressure non-blocking, loop wrap-around, range replay, gap preservation, Welch FFT parity with `backend/analysis/spectral.py` |
| **P2 — Frontend Mapping Layer & Stream Hub** | Centralized routes in `frontend/src/api.ts`, `decode.ts`, `stream-manager.ts`, `compatibility/` (fixed scaling, toggleable dynamic norm/smoothing, clipping counts) | Vitest tests verifying 4× amplitude preservation when dynamic norm is OFF, toggle behavior when ON, zero `any` |
| **P3 — Multi-Pane Host, `None (Raw Stream)` & `Scientific WebGL`** | Dockview multi-pane workspace, `VisualizationPlugin` registry/factory/lazy-loader, `None (Raw Stream)` plugin, `Scientific WebGL` plugin (`webgl-plot` + WebGL2 spectrogram), `ⓘ` Mapping Info popover, `↻` single-input cycler & multi-input slot pickers, `PlaybackLoopBar` | Vitest UI tests (pane dropdown, `None` raw mode, `↻` sensor cycling, multi-input slot switching, `ⓘ` popover accuracy, loop playback) + Playwright E2E |
| **P4 — `Butterchurn` Exploratory Engine & Preset Cycling** | Inspect & build fixed-scale `AudioProcessor`/`AudioLevels` shim (bypassing Web Audio `AnalyserNode` and default-OFF `longAvg`), `butterchurn-presets` integration (hundreds of presets + Next/Prev/search), WebGL context-cap guard | Vitest + Playwright E2E testing simultaneous `Butterchurn` + `Scientific WebGL` + `None (Raw Stream)` panes with both live mock stream and looping saved capture |
| **P5 — Physiological Sync Anchors & Workbench Bridge Seam** | `sync_anchors.py` blink-pulse candidate detector + confirmation UI + A-vs-B aligned replay; `workbench_bridge.py` protocol documented in `docs/CAPABILITY-MAP.md` | Unit + E2E tests on synthetic blink-pulse fixtures verifying offset/drift alignment without mutating raw captures |
| **P6 — Optional Authorized Live MS-03 Check** | Separate manual live hardware verification (never conflated with synthetic test passes) | Explicit user authorization with powered-on MS-03 headband |

---

## 7. Section 6 — Clean Deprecation & Removal Contract

1. **Instant disable (zero edits):** Set `MUSEBOARD_ENABLE_VISUALIZATION=0` in the launching shell — backend skips visualization routes/event-bus hooks, frontend hides the Visualization Workspace tab.
2. **Swap or remove any single visualization engine:** Delete `frontend/src/visualization/plugins/<engine>/` and its one line in `registry.ts` (and uninstall its npm package if unused). All other plugins, `None (Raw Stream)`, playback looping, and saved recordings keep working untouched.
3. **Full deprecation & removal:** Remove `backend/visualization/`, `backend/tests/visualization/`, `frontend/src/visualization/`, `e2e/visualization.spec.ts`, the single optional hook in `backend/acquisition/service.py`, the route mount in FastAPI, the tab mount in `App.tsx`, and the `docs/CAPABILITY-MAP.md` entry. All SQLite captures, markers, NDJSON recordings, and Activity Observation Reviews remain 100% intact.
