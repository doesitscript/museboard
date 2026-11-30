# Plan: MuseBoard Visualization Workspace & Signal Compatibility Layer

**Status:** Proposed design & implementation plan — **do not start until the user approves this plan** (per [`AGENTS.md`](../../AGENTS.md) and [`docs/PROCESS.md`](../PROCESS.md)).  
**Date:** 2026-11-30 · **Target:** `/Users/joshc/develop/museboard`.

> **For the implementing agent:** Build phase by phase, test first (write failing behavioral tests, demonstrate the failure, implement the minimum clean code, rerun tests). Follow [`docs/CODE_STANDARDS.md`](../CODE_STANDARDS.md), [`docs/PROCESS.md`](../PROCESS.md), and [`docs/BRAND.md`](../BRAND.md) at every step. Do **not** commit or push unless the user asks. Do **not** lower coverage thresholds, disable lint rules, or substitute simulated hardware for live MS-03 acceptance. After each phase, run a **fresh-subagent strict code review** against [`docs/CODE_STANDARDS.md`](../CODE_STANDARDS.md) before checking off its criteria.

**Goal:** Add a modular, multi-pane Visualization Workspace and typed Signal Compatibility Adapter inside MuseBoard's existing React/FastAPI/SQLite architecture so the user can explore live Muse EEG and looping saved captures across raw pass-through, hundreds of switchable exploratory presets, calibrated scientific views, and dual-input A-vs-B / blink-synchronized comparisons — while remaining cleanly expandable and cleanly deprecatable.

**Foundational Specs (Read Before Building):**
- **SDK Property Inventory & Type Contract:** [`SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md`](SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md)
- **First-Pass Visualization Specs (6 Unique Plugins) & Cross-Mapping Table:** [`first_pass_visualizations/README.md`](first_pass_visualizations/README.md)
- **Captured-Data Readiness Scorecard:** [`research_comparison/captured-muse-mapping-scorecard.md`](research_comparison/captured-muse-mapping-scorecard.md)
- **Deferred External Workbenches & Future Roadmap:** [`DEFERRED-EXPLORATION-PLAN.md`](DEFERRED-EXPLORATION-PLAN.md)

---

## Design

### Hard Naming & Upstream Rules

1. **Zero `Winamp` naming inside the application:** Never name any module, type, route, UI label, CSS class, comment, or product doc `Winamp`. Use neutral domain terms: **Visualization Workspace**, **Visualization Engine / Plugin**, **Preset**, **Pane / Instance**, **Compatibility Mapping Layer**, and **Signal Source**.
2. **No major rewrites/forks of upstream visualizers:** Use stock `butterchurn` + `butterchurn-presets` and `webgl-plot` unmodified. If bypassing an upstream internal caveat (e.g., Butterchurn `longAvg` dynamic normalization) is a clean minor adapter, use it; if it would require rewriting upstream internals, keep the stock package, proceed cleanly, and surface each active critical caveat in **RED** (`severity: "caveat"`) inside that pane's `ⓘ` Mapping Info popover.
3. **Tool anchoring:** External **Bonsai** (mouse-arena video + multi-sensor sync, [`gallery-bonsai-1.png`](discussion/media/gallery-bonsai-1.png)) and **Brainstorm** (`Files A` vs. `Files B`, [`eeg-09-brainstorm-workflow.png`](discussion/media/eeg-09-brainstorm-workflow.png)) live in [`DEFERRED-EXPLORATION-PLAN.md`](DEFERRED-EXPLORATION-PLAN.md); their practical workflows are implemented natively here via **Physiological Sync Anchors** (blink pulses on `AF7`/`AF8`) and **Dual-Input A-vs-B Comparison Panes**.

### Playback, Source & Sync States

| Area | State | Meaning | Label on Screen |
| :--- | :--- | :--- | :--- |
| **Source** | `idle` | No source bound to pane | `No source` |
| **Source** | `live` | Subscribed to active MuseBoard acquisition stream | `Live EEG` |
| **Playback** | `playing` | Streaming a saved capture (or labeled marker range) forward | `Playing` |
| **Playback** | `paused` | Saved capture paused at current sample index | `Paused` |
| **Playback** | `looping` | Saved capture/range continuously wrapping back to start | `Looping` |
| **Playback** | `ended` | Non-looping replay reached final sample | `Ended` |
| **Signal** | `gap_detected` | Host arrival gap (`> 1.0 s`) or clock jump observed | `Signal gap` |
| **Sync** | `candidates_ready` | Blink-pulse candidates detected on `AF7`+`AF8`, awaiting confirmation | `Confirm sync` |
| **Sync** | `confirmed` | User confirmed anchor(s); explicit `offset_us` applied | `Synced` |

### Module Ownership & Strict Dependency Boundaries

Every module has **one job**. No cross-module private imports, no parallel HTTP/WS clients, and no hard-coded URLs outside `frontend/src/api.ts`:

```text
backend/visualization/
├── __init__.py           # Feature flag (MUSEBOARD_ENABLE_VISUALIZATION) & package provenance
├── contracts.py          # Frozen Pydantic v2 models: SignalFrame, SpectrumFrame, BandPowers,
│                         # PlaybackConfig, SyncAnchor, DeltaRequest
├── event_bus.py          # Bounded in-process pub/sub (drops oldest viz frames on backpressure;
│                         # NEVER blocks backend/acquisition/service.py or capture writer)
├── spectral_stream.py    # Sliding Hann-windowed Welch PSD (0.5–100 Hz), 5-band integrals,
│                         # centroid & entropy; reuses backend/analysis/spectral.py conventions
├── sources.py            # SignalSourceAdapter: LiveSource, CaptureReplaySource (O(1) sparse-index
│                         # seek + continuous loop + range bounds), DeltaSource (B − A, coherence)
├── sync_anchors.py       # Assisted AF7+AF8 blink-pulse candidate detector + offset/drift calculator
├── workbench_bridge.py   # ExternalWorkbenchBridge protocol (clean seam for future LSL/WS/export tools)
└── api.py                # FastAPI router mounted only when enabled; stable operation_id + docstrings

frontend/src/
├── api.ts                # SINGLE source of truth for ALL /api/visualization/* HTTP & WS URLs
└── visualization/
    ├── contracts.ts      # Strict TS (zero `any`): SignalFrame, CompatibilityPolicy,
    │                     # InputAritySpec, DriverMappingEntry (with `line` & `severity`),
    │                     # VisualizationPlugin
    ├── decode.ts         # Runtime payload validation for all visualization API/WS responses
    ├── stream-manager.ts # Shared frontend WS subscription & playback transport hub
    ├── registry.ts       # Lazy-loaded plugin & preset registry (swappable/removable engines)
    ├── instance-manager.ts # Multi-pane workspace state, per-pane settings & input bindings
    ├── compatibility/
    │   ├── adapter.ts    # Mapping Layer: fixed V_ref/P_ref scaling, detrend, channel routing,
    │   │                 # clipping counter, true 0.5–100 Hz bin mapping
    │   └── policy.ts     # Interpretation Layer (all OFF by default): dynamic norm, smoothing τ, onset
    ├── components/
    │   ├── VisualizationWorkspace.tsx  # Dockview multi-pane workspace host + Add Pane
    │   ├── PaneHeader.tsx              # Engine/Preset dropdown (incl. None Raw), ⓘ info, input controls
    │   ├── MappingInfoPopover.tsx      # Hover + click ⓘ: strictly 1 line per item; RED for `caveat`
    │   ├── InputControls.tsx           # Single-input `↻` cycle button OR Multi-input Slot A/B + `⇄`
    │   ├── PlaybackLoopBar.tsx         # Live/Previous-Run picker, Play/Pause, Loop, Speed, Scrub
    │   └── SettingsDrawer.tsx          # Per-pane live toggles (V_ref, Detrend, Dynamic Norm, τ, Onset)
    └── plugins/
        ├── raw-stream/                 # 01: None (Raw Stream) pass-through
        ├── butterchurn/                # 02: Butterchurn exploratory engine (100s of presets)
        └── scientific/                 # 03 Waveform, 04 Spectrogram, 05 PSD/5-Band, 06 Dual Delta
```

**Dependency invariants:**
- `backend/acquisition/service.py` accepts **one optional callback** to push decoded `EegEvent` frames into `event_bus` when enabled; `backend/acquisition/` never imports `backend/visualization/`.
- `backend/visualization/sources.py` reads saved runs strictly through `backend/capture/samples.py` and `backend/capture/store.py` public functions; it never mutates SQLite capture rows or NDJSON files.
- `frontend/src/visualization/*` **never** calls `fetch()` or `new WebSocket()` directly — every call goes through `frontend/src/api.ts`.

### Persistence & Storage Rules

- **Zero changes to raw capture file format:** Saved NDJSON recordings and existing SQLite `captures` / `markers` tables remain 100% backward-compatible.
- **Sync anchors:** Stored via MuseBoard's existing SQLite marker system using explicit tag `sync_anchor:blink_pulse` (retaining original timestamps and revision history).
- **Workspace presets & reproducibility manifests:** Optional local SQLite table `visualization_workspaces` (or local JSON under `data/`, excluded from Git) storing `(workspace_id, name, layout_json, pane_configs_json, updated_at)` — never storing raw EEG samples.

### Backend API Operations

Every endpoint defines a stable `operation_id`, a concise docstring, and Pydantic request/response models (validated by an automated OpenAPI contract test):

| `operation_id` | Route | What It Does |
| :--- | :--- | :--- |
| `get_visualization_status` | `GET /api/visualization/status` | Reports enabled flag, available live run, saved capture count, and supported features |
| `list_visualization_sources` | `GET /api/visualization/sources` | Lists Live EEG (if active) plus all saved captures with their labeled marker ranges |
| `create_replay_session` | `POST /api/visualization/replay` | Body `{capture_id, start_seconds, end_seconds, loop, speed, seed}` → creates bounded replay session |
| `update_replay_session` | `PATCH /api/visualization/replay/{replay_id}` | Body `{action: "play"\|"pause"\|"seek"\|"restart", at_seconds, loop, speed}` → controls playback |
| `delete_replay_session` | `DELETE /api/visualization/replay/{replay_id}` | Closes and frees a replay session |
| `create_delta_source` | `POST /api/visualization/deltas` | Body `{source_a, channel_a, source_b, channel_b, sync_offset_us}` → creates live/replay differential source |
| `detect_blink_sync_candidates` | `POST /api/visualization/captures/{capture_id}/sync-candidates` | Body `{threshold_uv, min_width_ms, max_width_ms}` → returns candidate `AF7`+`AF8` blink timestamps for human confirmation |
| `stream_visualization_source` | `WS /api/visualization/ws/{source_id}` | Streams validated `SignalFrame` JSON packets (raw µV + shared Welch PSD/5-band/centroid/entropy) |

**Rules the backend enforces:**
- When `MUSEBOARD_ENABLE_VISUALIZATION=0`, visualization routes are not registered (`404`).
- Unknown `capture_id`, `replay_id`, or `source_id` returns `404`.
- Invalid `speed <= 0` or `speed > 4.0`, `end_seconds <= start_seconds`, `threshold_uv <= 0`, unknown channel names, or negative `at_seconds` return `422`.
- Seeking beyond capture duration returns `422`.
- `detect_blink_sync_candidates` on a capture with 0 samples returns `409` with a clear message.
- Closing a WebSocket immediately unsubscribes from `event_bus` and cleans up bounded queues.

### Dashboard Visual & UX Design

- Follows [`docs/BRAND.md`](../BRAND.md): readable typography, accessible contrast, consistent chart colors, plain labels, explicit units (`µV`, `Hz`, `µV²/Hz`, `s`).
- **6 First-Pass Visualizations** (exact property & calculation contracts in [`first_pass_visualizations/README.md`](first_pass_visualizations/README.md)):
  1. `None (Raw Stream)` (`single` input `↻`)
  2. `Butterchurn Preset Engine` (`multi` Left/Right + hundreds of switchable presets + Next/Prev/search)
  3. `Calibrated Multichannel Waveform` (`single` input `↻` or 4-ch stacked, `webgl-plot`)
  4. `Scrolling Time-Frequency Spectrogram` (`single` input `↻`, WebGL2 texture)
  5. `Live Welch PSD & Canonical 5-Band Spectrum` (`single` input `↻` or 4-ch overlaid, + Centroid & Entropy)
  6. `Dual-Input Comparison & Residual Delta` (`multi` `Slot A` + `Slot B` + `⇄` + optional blink-sync offset)
- **Hover / Click `ⓘ` Mapping Info Popover:** Strictly **one concise line per item** — normal rows for active driver mappings and **RED** rows (`severity: "caveat"`) for active critical caveats (engine AGC, 8-bit quantization, clipping, cross-recording phase limits, pending `N13`/`N14`).
- **Arity-aware input controls:** Single-input panes show a one-click **`↻` Cycle Input** icon (`TP9` → `AF7` → `AF8` → `TP10` → `Mix` → future sensors); multi-input panes show explicit **`Slot A` / `Slot B` dropdowns + `⇄` swap**.
- **Adjustable per-pane settings:** Fixed `V_ref` / `P_ref`, Detrend `ON/OFF`, **Dynamic Normalization toggle (`OFF` default)**, Smoothing `τ`, Frequency scale (`Linear/Log`), and Onset Trigger (`OFF` default).

### How the Criteria Are Checked

- **Automated portable checks:** `npm run check:all && npm run build && npm run e2e`.
- **Database isolation:** `uv run pytest` and Playwright `e2e/` use disposable temporary databases and synthetic NDJSON fixtures — never touching real personal `data/museboard.sqlite` or `recordings/`.
- **Hardware honesty:** Automated tests use synthetic signals (known 10 Hz / 20 Hz sine waves, 10 µV vs. 40 µV amplitude steps, deliberate arrival gaps, synthetic frontal `AF7`+`AF8` blink pulses). Live MS-03 headband acceptance is explicitly separate (`Live — authorized hardware only`).

---

## Phase 1: Backend Signal Contract, Non-Blocking Event Bus & Loopable Replay

Build `backend/visualization/` (`__init__.py`, `contracts.py`, `event_bus.py`, `spectral_stream.py`, `sources.py`, `api.py`) and the single optional hook in `backend/acquisition/service.py`. Add OpenAPI schema compliance tests.

- [ ] `uv run pytest backend/tests/visualization/test_contracts_and_bus.py` passes: validates `SignalFrame` Pydantic bounds, proves `event_bus` drops oldest visualization frames under slow consumer backpressure without blocking acquisition, and cleans up subscribers on disconnect
- [ ] `uv run pytest backend/tests/visualization/test_spectral_stream.py` passes: given synthetic 256 Hz 10 Hz Alpha + 20 Hz Beta sine waves, `spectral_stream.py` recovers peaks within ±0.5 Hz, matches `backend/analysis/spectral.py` Welch density conventions, skips gapped windows (`> 1.0 s`), and computes exact centroid & entropy
- [ ] `uv run pytest backend/tests/visualization/test_replay_and_api.py` passes: covers `status`, `sources`, `replay` (create, play, pause, seek via sparse 256-sample index, continuous `loop=true` wrap-around, labeled marker-range bounds, deterministic restart), and every `404` / `422` error rule
- [ ] OpenAPI test passes: every `/api/visualization/*` route has a unique `operation_id` and non-empty one-line docstring
- [ ] Feature-flag check: starting the test app with `MUSEBOARD_ENABLE_VISUALIZATION=0` returns `404` on `/api/visualization/status` and leaves all existing acquisition/capture routes passing
- [ ] Database isolation check: `data/museboard.sqlite` mtime is unchanged before and after `uv run pytest`
- [ ] Fresh-subagent code review against [`docs/CODE_STANDARDS.md`](../CODE_STANDARDS.md) completed and findings resolved
- [ ] `npm run check:all` passes (≥ 80% Python coverage maintained)

---

## Phase 2: Frontend API Client, Stream Hub & Compatibility Mapping Layer

Centralize visualization HTTP/WS calls in `frontend/src/api.ts`, add strict TypeScript contracts (`contracts.ts`, `decode.ts`), `stream-manager.ts`, and the `compatibility/` Mapping & Policy Layer (`adapter.ts`, `policy.ts`).

- [ ] `vitest` covers `decode.ts` (valid frames, malformed payloads rejected cleanly without `any`) and `stream-manager.ts` (single shared WS per `sourceId`, clean unsubscribe on pane close)
- [ ] `vitest` covers `compatibility/adapter.ts`: fixed linear scaling (`V_ref = 100 µV`) preserves an exact 4× amplitude ratio between synthetic 10 µV and 40 µV inputs when `dynamicNormalization = false`, counts out-of-range clips accurately, and maps `0.5–100 Hz` bins without 44.1 kHz distortion
- [ ] `vitest` covers `compatibility/policy.ts`: toggling `dynamicNormalization = true`, `smoothingTauSec > 0`, and `onsetTriggerEnabled = true` works deterministically and defaults to `false` / `0`
- [ ] Boundary grep checks pass:
  - `grep -rnE "fetch\(|new WebSocket\(" frontend/src/visualization` returns **0 matches** (all calls centralized in `frontend/src/api.ts`)
  - `grep -rn "\bany\b" frontend/src/visualization` returns **0 matches** (strict TypeScript)
  - `grep -rni "winamp" backend/ frontend/src/` returns **0 matches**
- [ ] Fresh-subagent code review against [`docs/CODE_STANDARDS.md`](../CODE_STANDARDS.md) completed and findings resolved
- [ ] `npm run check:all && npm run build` passes (≥ 80% frontend coverage maintained)

---

## Phase 3: Multi-Pane Workspace Host, `None (Raw)`, Scientific Plugins (03–05) & Pane UX

Add Dockview multi-pane workspace, plugin registry/lazy-loader, `PaneHeader`, `MappingInfoPopover` (`ⓘ`), `InputControls` (`↻` single-cycle & multi-slot pickers), `PlaybackLoopBar`, `SettingsDrawer`, plus Plugins `01` (`None (Raw Stream)`), `03` (`Calibrated Waveform`), `04` (`Scrolling Spectrogram`), and `05` (`Live Welch PSD & 5-Band`).

- [ ] `vitest` covers `MappingInfoPopover`: renders strictly one concise line per mapping item and renders every `severity: "caveat"` row in RED styling; updates reactively when settings or inputs change
- [ ] `vitest` covers `InputControls`: clicking `↻` on a single-input pane cycles `TP9` → `AF7` → `AF8` → `TP10` → `All` cleanly; multi-input panes render `Slot A` + `Slot B` dropdowns + `⇄` swap
- [ ] `vitest` covers `PlaybackLoopBar`: switches between Live EEG and a saved previous run, toggles `Loop`, changes speed, and scrubs timeline
- [ ] `vitest` covers Plugins `01`, `03`, `04`, and `05` lifecycle (`initialize` → `update` → `resize` → `dispose`) and verifies `None (Raw Stream)` shows exact unmodified µV values
- [ ] Playwright `e2e/visualization.spec.ts` passes against isolated backend + synthetic capture: opens multiple panes simultaneously (`None (Raw)` + `Waveform` + `Spectrogram` + `PSD & 5-Band`), selects a previous saved run with `Loop ON`, cycles sensor inputs with `↻`, opens `ⓘ` popover and verifies one-line mappings + RED caveat lines, with **0 console errors**
- [ ] Fresh-subagent code review against [`docs/CODE_STANDARDS.md`](../CODE_STANDARDS.md) completed and findings resolved
- [ ] `npm run check:all && npm run build && npm run e2e` passes

---

## Phase 4: `Butterchurn` Exploratory Engine & Preset Cycling (Plugin 02)

Integrate stock `butterchurn` + `butterchurn-presets` under `frontend/src/visualization/plugins/butterchurn/` following the **No-Major-Rewrite Policy**, enforce a safe simultaneous WebGL instance cap, and wire Prev/Next/Search preset controls.

- [ ] Pre-code check recorded: confirm whether stock `butterchurn` supports a clean minor non-invasive `AudioLevels` adapter; if not, wire the lightweight silent `AudioWorkletNode` bridge without forking upstream internals
- [ ] `vitest` covers `ButterchurnPlugin` contract (`initialize`, `update`, `resize`, `dispose`), preset switching (Prev/Next/search), WebGL context-cap guard, and `describeMapping()` returning concise one-line mappings + **RED caveat rows** for any active engine caveats (`longAvg`, 8-bit quantization, audio-rate bin mapping)
- [ ] `vitest` covers per-pane live toggles (fixed `V_ref` scaling, Dynamic Normalization toggle, Smoothing `τ`, Onset Trigger) updating `describeMapping()` immediately
- [ ] Playwright `e2e/visualization.spec.ts` verifies running `Butterchurn` + `Scientific Spectrogram` + `None (Raw Stream)` side-by-side simultaneously on a looping saved capture, switching presets, changing `Slot A` / `Slot B` inputs, and inspecting the RED caveats in `ⓘ` — **0 console errors**, and closing the Butterchurn pane leaves other panes and acquisition unaffected
- [ ] Fresh-subagent code review against [`docs/CODE_STANDARDS.md`](../CODE_STANDARDS.md) completed and findings resolved
- [ ] `npm run check:all && npm run build && npm run e2e` passes

---

## Phase 5: Dual-Input Comparison Delta (Plugin 06), Blink Sync Anchors & Workbench Bridge Seam

Implement `DeltaSource` (`sources.py`), `sync_anchors.py`, `workbench_bridge.py`, and Plugin `06` (`Dual-Input Comparison & Residual Delta`), plus update [`docs/CAPABILITY-MAP.md`](../CAPABILITY-MAP.md) and [`docs/STATUS.md`](../STATUS.md).

- [ ] `uv run pytest backend/tests/visualization/test_delta_and_sync.py` passes:
  - Synthetic two-channel test verifies exact residual (`B − A`), spectral delta (`PSD_B − PSD_A`), 5-band ratio, correlation (`ρ ≈ 1.0` for identical, `-1.0` for inverted), coherence, and Hilbert phase difference (`≈ 180°` for inverted waves)
  - Synthetic frontal blink-pulse test (3 correlated `AF7`+`AF8` spikes shifted by `+0.50 s` in Capture B) proposes exact candidate timestamps and computes `offset_us ≈ 500_000` without mutating either raw capture; empty capture returns `409`
- [ ] `vitest` covers Plugin `06` (`Slot A` / `Slot B` pickers, `⇄` swap, applying/clearing confirmed blink-sync offset, RED caveat when `Slot A` and `Slot B` are separate recordings regarding phase/coherence)
- [ ] Cross-pane delta fan-out test (Playwright E2E): select `delta:<A>:<B>` emitted by `DeltaSource` as the input source inside a `Butterchurn` or `Spectrogram` pane and verify live rendering with **0 console errors**
- [ ] [`docs/CAPABILITY-MAP.md`](../CAPABILITY-MAP.md) and [`docs/STATUS.md`](../STATUS.md) updated with exact module tree, upstream URLs + pinned npm/Python versions, `ExternalWorkbenchBridge` extension instructions, and removal steps
- [ ] Whole-branch fresh-subagent strict code review completed and findings resolved
- [ ] `npm run check:all && npm run build && npm run e2e` passes

---

## Phase 6: Optional Authorized Live MS-03 Hardware Acceptance *(Separate from Portable Gate)*

- [ ] **Live (authorized hardware only):** With powered-on MS-03 headband, connect via default OpenMuse/Bleak transport, open `None (Raw)` + `Butterchurn` + `Spectrogram` + `PSD & 5-Band` simultaneously, perform a scripted triple-blink sync gesture during a short labeled capture, stop recording, replay the saved capture in `Loop ON` mode, and confirm BLE acquisition never drops due to visualization switching/closing.

---

## Clean Deprecation & Removal Contract

1. **Instant disable (zero edits):** Export `MUSEBOARD_ENABLE_VISUALIZATION=0` — backend skips registering `backend/visualization/api.py` and `event_bus` hooks; frontend hides the Visualization Workspace tab.
2. **Deprecate one visualization engine:** Delete `frontend/src/visualization/plugins/<engine>/`, remove its single entry in `registry.ts`, and remove its npm package if unused. All other plugins, looping replay, and recordings continue working.
3. **Full capability removal:** Delete `backend/visualization/`, `backend/tests/visualization/`, `frontend/src/visualization/`, `e2e/visualization.spec.ts`, the single optional hook in `backend/acquisition/service.py`, the FastAPI router mount, the `App.tsx` tab mount, and the `docs/CAPABILITY-MAP.md` entry. Existing SQLite captures, markers, NDJSON recordings, and Activity Observation Reviews remain 100% intact.

---

## Not in This Plan

All items below are intentionally excluded from this first pass and tracked in [`DEFERRED-EXPLORATION-PLAN.md`](DEFERRED-EXPLORATION-PLAN.md):

- External desktop workbenches and LSL networking (`Bonsai-rx`, `Brainstorm`, `PlotJuggler 4`, `Lab Streaming Layer` / `LabRecorder` / `XDF`, `TouchDesigner`, `projectM`, `VisPy`, `Timeflux`, `HoloViz Panel`, `OpenViBE`).
- Additional creative plugins (`p5.js` custom sketches, `Webvs`) — cleanly addable later via `VisualizationPlugin`.
- Wiring additional Muse S Athena sensors (`ACCGYRO` 52 Hz, `OPTICS`/PPG/fNIRS 64 Hz, `AUX_1–4`, `BATTERY`) and Prometheus/Grafana operational telemetry.
- Repeated interleaved multi-trial protocol automation, opt-in DTW signal warping, Level-3 runtime third-party plugin downloads, EEG foundation-model embeddings, or psychological/clinical state inference.
