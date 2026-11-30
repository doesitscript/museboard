# Plan: MuseBoard Visualization Workspace & Engine-Independent Signal Contract

**Status:** Proposed design & implementation plan — **do not start implementation until the user explicitly approves this plan** (per [`AGENTS.md`](../../AGENTS.md) and [`docs/PROCESS.md`](../PROCESS.md)).
**Date:** 2026-11-30 (Revised for Codex Cycle 001 findings `F01–F10`) · **Target:** `/Users/joshc/develop/museboard`.

> **For the implementing agent:** Build phase by phase, test first (write failing behavioral tests, demonstrate failure, implement minimum clean code, rerun tests). Follow [`docs/CODE_STANDARDS.md`](../CODE_STANDARDS.md), [`docs/PROCESS.md`](../PROCESS.md), and [`docs/BRAND.md`](../BRAND.md) at every step. Do **not** commit or push unless the user asks. Do **not** lower coverage thresholds, disable lint rules, or substitute synthetic fixtures for live MS-03 acceptance. Run a **fresh-subagent strict code review** after each phase before checking off its criteria. All checkboxes below are **planned future implementation checks** and remain unchecked during design refinement.

**Goal:** Add a modular, multi-pane Visualization Workspace, an engine-independent typed Signal & Transform architecture, and versioned Saved Experiments inside MuseBoard's existing React/FastAPI/SQLite application — delivering all 6 first-pass visualization outcomes (`None (Raw)`, `Butterchurn Presets`, `Calibrated Waveform`, `Scrolling Spectrogram`, `Live Welch PSD & 5-Band`, `Dual-Input Comparison & Residual Delta`) while supporting replaceable sources, reusable transformations, independent or linked multi-instance playback, fault-isolated rendering, and clean deprecation/removal.

**Foundational Specs (Read Before Building):**
- **Engine-Independent SDK Contract, Upstream Audit & Scope Reconciliation:** [`SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md`](SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md)
- **First-Pass Visualization Specs (6 Unique Plugins) & Cross-Property Mapping Table:** [`first_pass_visualizations/README.md`](first_pass_visualizations/README.md)
- **Captured-Data Readiness Scorecard:** [`research_comparison/captured-muse-mapping-scorecard.md`](research_comparison/captured-muse-mapping-scorecard.md)
- **Deferred External Workbenches & Future Roadmap:** [`DEFERRED-EXPLORATION-PLAN.md`](DEFERRED-EXPLORATION-PLAN.md)

---

## Apply / Verify / Undo & Key Assumptions

- **Apply (only after explicit user authorization):** Execute Phase 0 (upstream pin/spike gate) → Phases 1–5 (backend contracts/registries/experiments, frontend hub, workspace + scientific plugins, Butterchurn plugin, dual-input delta + blink sync) → optional Phase 6 (authorized live MS-03 hardware trial).
- **Verify:** Portable gate `npm run check:all && npm run build && npm run e2e` against isolated temporary SQLite databases and synthetic fixtures (`data/museboard.sqlite` mtime unchanged; zero hardware claims from synthetic runs); hardware gate runs separately under authorized Phase 6.
- **Undo / Disable:** Instant runtime disable via `MUSEBOARD_ENABLE_VISUALIZATION=0` (zero edits); single-plugin removal by deleting one folder + one `registry.ts` entry; full removal per [Clean Deprecation & Removal Contract](#clean-deprecation--removal-contract) with zero impact on existing captures, markers, NDJSON recordings, or Activity Observation Reviews.
- **Explicit Assumptions & Remaining Open Decision:**
  1. **Upstream npm releases observed `2026-11-30`** (`butterchurn@2.6.7`, `butterchurn-presets@2.4.7`, `dockview-react@8.9.0`, `webgl-plot@1.1.2`) have not yet been installed or executed against MuseBoard's Vite `8.3.1` / React `19.3.0` / TypeScript `6.0.3` toolchain; **Phase 0** verifies exact tarball behavior before freezing Plugin `02`'s adapter.
  2. **Hardware validation gates (`docs/VALIDATION-GATES.md`):** `N13` (reference clock/packet loss/scaling), `N14` (electrode contact quality), and `N17` (sustained connection/keepalive) remain open; every visualization pane discloses `N13`/`N14` honestly.
  3. **Open User Decision (`UD-01` — see [`SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md`](SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md#2-progressive-user-scope-reconciliation-f09)):** Confirm whether adapter-side dynamic normalization, extra smoothing `τ`, and onset triggers should be **deferred from v1** (`UD-01a`, recommended smallest consistent scope — fixed `V_ref`/`P_ref` + detrend in v1; stock Butterchurn's internal AGC disclosed read-only in RED) or exposed as opt-in (`OFF` default) controls strictly on renderers that declare truthful support (`UD-01b`).

---

## Design

### 1. Hard Naming, Upstream & Capability-Honesty Rules

1. **Zero `Winamp` naming inside the application:** Never name any module, type, route, UI label, CSS class, comment, or product doc `Winamp`. Use neutral domain terms: **Visualization Workspace**, **Visualization Plugin / Renderer**, **Preset**, **Pane / Instance**, **Signal Contract**, **Transform**, **Experiment**, and **Signal Source**.
2. **No major rewrites/forks of upstream libraries (`F06`):** Keep stock `butterchurn`, `butterchurn-presets`, `webgl-plot`, and `dockview-react` unmodified. Stock `butterchurn` runs its own internal FFT and `AudioLevels.longAvg` dynamic normalization even when fed via `render({ audioLevels, elapsedTime })`; disclose those behaviors honestly as **read-only capabilities + concise RED caveats in `ⓘ`**, NEVER as an ineffective `Dynamic Normalization: OFF` toggle (`F09`).
3. **Engine-independent core (`F01`):** Core contracts (`TypedSignalFrame`, `SlotBinding`, `VisualizationPluginDescriptor`, `VisualizationRendererInstance`) contain **zero Butterchurn byte buffers or 3-band audio fields**. Engine-specific byte quantization lives strictly inside `frontend/src/visualization/plugins/butterchurn/adapter.ts`.
4. **Tool anchoring:** External **Bonsai-rx** (time-synced multi-sensor pipelines, [`gallery-bonsai-1.png`](discussion/media/gallery-bonsai-1.png)) and **Brainstorm** (`Files A` vs. `Files B`, [`eeg-09-brainstorm-workflow.png`](discussion/media/eeg-09-brainstorm-workflow.png)) live in [`DEFERRED-EXPLORATION-PLAN.md`](DEFERRED-EXPLORATION-PLAN.md); their core native workflows are implemented here via **Blink Sync Anchors** (`AF7`+`AF8`) and **Dual-Input Comparison & Residual Delta**.

---

### 2. Architecture & Data-Flow Diagram (`F01`–`F07`)

```mermaid
flowchart LR
  Acq["AcquisitionService._observe()"] -->|"try/except O(1) put_nowait only"| Bus["Bounded VisualizationEventBus"]
  Cap["CaptureStore & samples.py (read-only)"] --> Replay["CaptureReplayProvider (PlaybackInstance / Group)"]
  Fix["FixtureSourceProvider (tests/extensibility)"] --> SrcReg["SourceRegistry"]
  Bus --> SrcReg
  Replay --> SrcReg

  SrcReg -->|"TypedSignalFrame (time_series)"| TxReg["TransformRegistry (SharingKey dedup + refCount)"]
  TxReg -->|"off asyncio loop"| Pool["Bounded ThreadPoolExecutor (SciPy/NumPy)"]
  Pool -->|"psd_spectrum / waveform_residual / signed_spectral_delta / relational_metrics"| WS["FastAPI WS & REST (/api/visualization/*)"]
  ExpDB["SQLite visualization_experiments (zero raw EEG)"] <--> WS

  WS -->|"frontend/src/api.ts + decode.ts"| Hub["Frontend StreamManager & PlaybackManager"]
  Hub -->|"SlotFrameBundle + RenderClockState"| IM["InstanceManager (Resource Budget + Fault Isolation)"]
  IM --> P1["Pane: Raw / Waveform / Spectrogram / PSD"]
  IM --> P2["Pane: Butterchurn (local adapter.ts)"]
  IM --> P3["Pane: Dual-Input Delta (Slot A + Slot B)"]
```

### 3. Pane Lifecycle, Resource Budget & Ref-Count Ownership (`F03`, `F05`)

```mermaid
stateDiagram-v2
  [*] --> unmounted
  unmounted --> initializing: createInstance(AbortSignal)
  initializing --> disposed: Abort / pane closed mid-init
  initializing --> error_isolated: Init throws
  initializing --> active: Mount succeeded (within GPU budget)
  initializing --> paused_budget: GPU context budget reached

  active --> suspended_hidden: Tab/panel hidden (onDidVisibilityChange)
  suspended_hidden --> active: Visible & budget available
  suspended_hidden --> paused_budget: Visible but GPU budget full
  paused_budget --> active: User clicks Activate (may pause LRU GPU pane)

  active --> context_lost: webglcontextlost
  context_lost --> active: webglcontextrestored
  context_lost --> error_isolated: Recovery failed

  active --> error_isolated: Plugin exception (ErrorBoundary / try-catch)
  error_isolated --> initializing: User clicks Reload / Switch to Raw

  active --> disposed: Pane closed (idempotent dispose)
  suspended_hidden --> disposed: Pane closed
  paused_budget --> disposed: Pane closed
  context_lost --> disposed: Pane closed
  error_isolated --> disposed: Pane closed
  disposed --> [*]
```

---

### 4. Core Architectural Contracts

#### 4.1 Four Distinct Identities, Playback Ownership & Ref-Counted Teardown (`F03`)

1. **`RecordingId` (`capture:<id>` / `live:<run_id>`):** Immutable stored recording on disk/SQLite or the single active live hardware run owned by `AcquisitionService`.
2. **`PlaybackInstanceId` (`playback:<uuid>`) & `PlaybackGroupId` (`group:<uuid>`):**
   - Selecting a saved capture in two panes creates **two independent `PlaybackInstanceId`s by default**, so Play/Pause/Seek/Loop/Close in Pane 1 never disturbs Pane 2.
   - Users may explicitly join panes into an intentional **Linked Playback Group** (`PlaybackGroupId`); transport controls then act on the shared playback instance, and unlinking or closing one pane detaches only that pane while keeping the group alive until its **last subscriber detaches** (`refCount == 0`).
3. **`TransformInstanceKey` / `StreamOutputKey` (`F03`, `F04`):**
   - Parameterized derived streams use a collision-safe deterministic key:
     `SharingKey = sha256(canonical_json({ input_stream_keys, transform_id, transform_version, normalized_params }))`
     where `normalized_params` explicitly includes `channel_selection_or_mix`, `window_samples`, `hop_samples`, `window_fn`, `detrend`, `freq_range_hz`, `alignment_mode`, and `sync_offset_us`.
   - Two delta panes comparing the same captures with different `sync_offset_us` or different channels get **distinct keys** and never collide.
4. **`SlotBinding`:** Binds each declared renderer slot (`slotId`) to `{ streamOutputKey, outputId, channelSelection }` with validation against the slot's `acceptedKinds`, `acceptedUnits`, and `channelArity`. Incompatible bindings produce an explicit `IncompatibleInputError` rendered in the pane (never silently coerced).
5. **Reference-Counted Cleanup & Acquisition Protection:**
   - Every `PlaybackInstance` and `TransformInstance` tracks active `subscriberIds`. Closing a pane unsubscribes it; when a transform's `refCount` reaches `0`, its worker task is cancelled, buffers freed, and upstream subscriptions decremented recursively.
   - Dropping all visualization subscribers to `0` **never** stops or disturbs live `AcquisitionService` streaming or recording.

#### 4.2 Extensible Source & Transformation Registries and Sharing Boundaries (`F04`)

- **`SourceProvider` Protocol (`backend/visualization/registry.py`):** Declares `source_kind`, `version`, `describe()`, and `open_stream(params, cancel_event) -> AsyncIterator[TypedSignalFrame]`. Built-in providers: `live`, `capture_replay`, plus test/fixture `synthetic_fixture` registered identically with zero central `if/elif` branching.
- **`TransformDefinition` Protocol (`backend/visualization/registry.py`):** Declares `transform_id`, `version` (semver), `input_slots` (accepted `kind`s, units, sample-rate compatibility), `output_schemas: dict[output_id, OutputSchema]`, strict Pydantic `params_model`, and `create_processor(params) -> TransformProcessor` (`process(slot_frames)`, `reset(reason)`, `close()`).
  - Built-in `welch_psd@1.0.0` emits `output_id="psd"` (`kind: "psd_spectrum"`, per-channel `0.5–100 Hz`, matching `backend/analysis/spectral.py` Hann-periodic constant-detrend density conventions).
  - Built-in `dual_delta@1.0.0` emits **three distinct selectable outputs**:
    1. `waveform_residual` (`kind: "time_series"`, `domain: "waveform_residual"`, `r[n] = x_B[n + offset] − x_A[n]`, `"uV"`) — if fed downstream into `welch_psd`, that yields **`PSD(B − A)`** with `inputDomain: "waveform_residual"`.
    2. `signed_spectral_delta` (`kind: "signed_spectral_delta"`, `ΔP(f) = PSD_B(f) − PSD_A(f)`, `"signed_uV^2/Hz"`, plus 5-band deltas/log₂ ratios and centroid/entropy deltas).
    3. `relational_metrics` (`kind: "relational_metrics"`, sliding Pearson `ρ`, plus shared-clock-gated `coherence` and Hilbert `phaseDiffRad`).
- **Computation Sharing & Where Sharing Stops:**
  - **Shared:** Subscribers requesting the exact same `SharingKey` (same upstream input instances, transform ID/version, channel selection/mix, window, hop, detrend, offset) share ONE running processor and receive immutable `TypedSignalFrame` snapshots.
  - **Where sharing stops:** (a) Different `PlaybackInstanceId`s (even of the same `capture_id`) do not share streaming processors; (b) any difference in transform parameters or version creates an isolated processor; (c) renderer-local state (GPU feedback buffers, `V_ref` gain, colormap bounds, preset state, PRNG seed) is strictly per-pane.

#### 4.3 Multi-Input Alignment, Clock Domains, Gaps, Transport Drops & Reproducibility (`F02`, `F03`, `F05`, `F08`)

- **Four distinct clock domains** carried in `FrameTiming`: `sourceSequence`, `sampleTimestampUs` (+ `timestampSource`), `captureElapsedSec`, and `replayClock` (`playbackPositionSec`, `loopEpoch`, `speed`, `renderStepSec`).
- **Capture seek complexity (honest):** Uses SQLite `sample_blocks` (`INDEX_BLOCK_SIZE = 256` samples) via `backend/capture/store.py::block_before()` for an **indexed block seek (`O(log B)` SQLite B-tree lookup + bounded linear scan of at most `256` NDJSON rows)** — never claimed as universal `O(1)`.
- **Reset & warmup semantics:** Seeking, loop wrap (`loopEpoch += 1`), switching inputs, source discontinuities (`channel_layout_change`, `sample_clock_discontinuity`, `host_arrival_gap > 1.0 s`), or **visualization queue drops (`vizTransportDropCount > 0`)** emit a `ResetEvent` that flushes sliding DSP windows and sets `status: "warming_up"` until `windowSamples` contiguous un-gapped samples arrive. Dropped visualization frames are **NEVER** silently joined across DSP windows!
- **Two-input alignment & edge cases:**
  - Mismatched `sampleRateHz` on `waveform_residual` → rejected cleanly with `IncompatibleInputError` (no silent resampling in v1).
  - Mismatched `frequenciesHz` grids on `signed_spectral_delta` → rejected cleanly.
  - Unequal capture lengths (non-looping): when one slot reaches `ended`, binary outputs emit `status: "insufficient_data"` (never zero-padded or frozen as live).
  - **Hard clock gate on coherence & Hilbert phase:** `coherence` and `phaseDiffRad` are computed ONLY under `alignmentMode === "shared_clock"`. For independent recordings (even with confirmed blink-sync offset), they serialize as `null` with `status: "blocked_independent_clocks"` and a locked/disabled UI indicator + RED explanation.
- **Zero `NaN`/`Infinity` & signed heatmap policy:** Every undefined calculation (zero denominator, flat channel, insufficient samples, gapped window, blocked clocks) serializes as `null` + `NumericValidityStatus`. `04 Spectrogram` uses `Linear` or `dB` (`10*log10(max(P, 1e-12) / P_ref)`) ONLY for nonnegative `psd_spectrum`, and switches automatically to diverging **`Linear Signed`** or **`Symlog`** centered at `0` for `signed_spectral_delta`.
- **Three-tier reproducibility & tolerances:**
  - *Tier 1 (Guaranteed):* Repeatable numerical backend DSP (`rtol = 1e-12, atol = 1e-12` on same host/SciPy). Unclipped float `4×` amplitude yields exact `4×` linear amplitude and `16×` PSD power; 8-bit `Uint8Array` quantization inside Butterchurn's adapter carries explicit `±0.5 LSB` (`±1 LSB` test bound).
  - *Tier 2 (Supported):* Equivalent visual playback trajectory on same browser/GPU stack via saved experiment manifest + `renderStepSec` + seed.
  - *Tier 3 (Explicitly NOT guaranteed):* Cross-GPU / cross-browser bit-for-bit pixel identity.

#### 4.4 Many Panes, Resource Budgets & Fault Isolation (`F05`)

- **Unlimited catalog & saved panes vs. hardware-limited active GPUs:** Any number of plugins, presets, and saved panes may exist; active WebGL/WebGL2 renderers obey a configurable `maxActiveWebGLContexts` budget (default conservative `6`, tuned from Phase 0 target-host measurement). Overflow panes enter explicit `paused_budget` state with one-click **Activate** (never stealing contexts or crashing).
- **Visibility suspension & render cadence:** Dockview `onDidVisibilityChange` + `document.visibilitychange` suspend `requestAnimationFrame` loops on hidden panes (`suspended_hidden`); per-pane render cadence (`60 / 30 / 15 fps`) is decoupled from `256 Hz` sample arrival.
- **Async race safety & fault boundaries:** Every `createInstance`/`mount` receives an `AbortSignal` + monotonic generation counter so closing/switching mid-init aborts and disposes cleanly; `dispose()` is strictly idempotent; WebGL `webglcontextlost`/`restored` is handled explicitly; every pane sits inside `PaneErrorBoundary` + `try/catch` so throwing plugins transition only that pane to `error_isolated`.
- **Backend acquisition & event-loop isolation:** `AcquisitionService._observe()` calls one optional callback wrapped in `try/except Exception` performing **only O(1) non-blocking `put_nowait`** into a bounded ring queue (dropping oldest viz frames and incrementing `vizTransportDropCount`). All SciPy/NumPy DSP (`welch`, `coherence`, `hilbert`, blink detection) executes off the asyncio event loop in a bounded `ThreadPoolExecutor(max_workers=2)`.

#### 4.5 Saved Experiments & Recovery as a First-Pass Feature (`F07`)

- **Chosen storage boundary:** Dedicated local SQLite table `visualization_experiments` inside `MUSEBOARD_DB` owned exclusively by `backend/visualization/experiment_store.py` (matching `backend/capture/store.py`'s `CREATE TABLE IF NOT EXISTS` atomic transaction pattern, auto-isolated in temporary test DBs, and containing **zero raw EEG sample values**) + portable JSON export/import endpoints.
- **Versioned `ExperimentSpec` (`experimentSchemaVersion: 1`):** Persists `experimentId`, `name`, `description`, `createdAt`, `updatedAt`, `layout` (Dockview layout JSON + version), `playbackGroups` (capture ID, range bounds, loop, speed, seed, marker revision snapshot), `transforms` (`transformId`, `transformVersion`, `params`, `inputRefs`), and `panes` (`paneId`, `title`, `pluginId`, `pluginVersion`, `configSchemaVersion`, `pluginConfig`, `presetId`, `seed`, `slotBindings`, `playbackGroupId` or `localPlayback`).
- **First-class workflows & recovery:**
  - **Duplicate & Vary:** One-click duplicate of a single pane or entire experiment with fresh IDs to vary one setting side-by-side.
  - **Unsupported schema version:** Opens read-only warning banner (`unsupported_schema_version`) with JSON download — never crashes or overwrites.
  - **Missing/deleted recording:** Renders `PlaceholderPane` preserving all plugin/preset/transform config with **"Rebind Source..."** action.
  - **Removed/unregistered plugin:** Renders `PlaceholderPane` preserving saved raw config JSON with **"Switch Renderer (e.g. Raw Stream)"** action.
  - **Sync-anchor marker revision drift:** Displays amber badge (`Marker rev X → Y`) letting user keep saved offset or adopt updated marker offset.

---

### 5. Module Ownership & Strict Dependency Boundaries

```text
backend/visualization/
├── __init__.py             # Feature flag (MUSEBOARD_ENABLE_VISUALIZATION) & package provenance
├── contracts.py            # Frozen Pydantic v2 models (FiniteFloat, extra="forbid"): FrameTiming,
│                           # TypedSignalFrame union, SlotBinding, PlaybackConfig, ExperimentSpec
├── registry.py             # SourceRegistry & TransformRegistry (versioned, zero central branching)
├── event_bus.py            # Bounded non-blocking ring pub/sub; tracks vizTransportDropCount distinctly
├── worker_pool.py          # Bounded ThreadPoolExecutor + ref-counted shared TransformManager
├── sources.py              # Built-in LiveSourceProvider, CaptureReplayProvider (PlaybackGroup/Instance)
├── transforms/
│   ├── welch_psd.py        # Per-channel Hann Welch PSD (0.5-100 Hz), 5-band, centroid, entropy
│   └── delta.py            # Multi-output DualDeltaTransform (waveform_residual, signed_spectral_delta,
│                           # relational_metrics w/ shared-clock gate)
├── sync_anchors.py         # Assisted AF7+AF8 blink-pulse detector + offset/drift calculator (off loop)
├── experiment_store.py     # SQLite visualization_experiments table + versioned JSON export/import
├── workbench_bridge.py     # ExternalWorkbenchBridge protocol (clean seam for future LSL/WS/export)
└── api.py                  # FastAPI router (mounted only when enabled); stable operation_ids

frontend/src/
├── api.ts                  # SINGLE source of truth for ALL /api/visualization/* HTTP & WS URLs
└── visualization/
    ├── contracts.ts        # Strict engine-independent TS contracts (zero `any`, zero Butterchurn types)
    ├── decode.ts           # Runtime payload validator (rejects NaN/Infinity and malformed shapes)
    ├── math/scaling.ts     # Pure reusable math helpers (fixed linear scale, symlog, clip counter)
    ├── stream-manager.ts   # Ref-counted WS subscription manager + ResetEvent propagation
    ├── playback-manager.ts # Independent PlaybackInstance & intentional PlaybackGroup controller
    ├── registry.ts         # Lazy-loaded VisualizationPluginDescriptor registry
    ├── instance-manager.ts # Multi-pane lifecycle FSM, AbortSignal, WebGL budget, visibility pause
    ├── components/
    │   ├── VisualizationWorkspace.tsx # Dockview workspace host, Add/Duplicate Pane, ExperimentBar
    │   ├── PaneHeader.tsx             # Renderer/Preset picker (incl. None Raw), ⓘ, Duplicate, Close
    │   ├── MappingInfoPopover.tsx     # Hover + click ⓘ: 1 line per item; RED for severity="caveat"
    │   ├── InputControls.tsx          # Quick-cycle ↻ OR Multi-slot pickers + ⇄ + incompatibility banner
    │   ├── PlaybackLoopBar.tsx        # Live/Capture picker, Independent vs Link Group, Play/Pause/Loop/Scrub
    │   ├── SettingsDrawer.tsx         # Capability-driven controls (read-only badge for stock-engine AGC)
    │   ├── ExperimentBar.tsx          # Save / Load / Duplicate & Vary / Export / Import experiments
    │   ├── PaneErrorBoundary.tsx      # Per-pane fault isolation + Reload / Switch to Raw recovery
    │   └── PlaceholderPane.tsx        # Recoverable placeholder for missing recording or removed plugin
    └── plugins/
        ├── raw-stream/                # 01: None (Raw Stream) identity pass-through
        ├── butterchurn/               # 02: Stock Butterchurn + local adapter.ts (Option A)
        └── scientific/                # 03 Waveform, 04 Spectrogram (linear/dB + diverging signed/symlog),
                                       # 05 PSD & 5-Band, 06 Dual-Input Comparison & Residual Delta
```

**Dependency invariants:**
- `backend/acquisition/service.py` accepts **one optional callback** wrapped in `try/except Exception` calling only non-blocking `put_nowait`; `backend/acquisition/` never imports `backend/visualization/`.
- `backend/visualization/sources.py` reads saved captures strictly via `backend/capture/samples.py` and `backend/capture/store.py` public functions; never mutates capture/marker rows or NDJSON files.
- `frontend/src/visualization/*` **never** calls `fetch()` or `new WebSocket()` directly — all calls go through `frontend/src/api.ts`.

---

### 6. Backend API Operations & Error Rules

| `operation_id` | Route | What It Does |
| :--- | :--- | :--- |
| `get_visualization_status` | `GET /api/visualization/status` | Enabled flag, live run availability, saved capture count, registered source/transform versions |
| `list_visualization_sources` | `GET /api/visualization/sources` | Lists Live EEG (if active), saved captures + marker ranges, active playback groups, and active derived outputs |
| `list_visualization_transforms` | `GET /api/visualization/transforms` | Lists registered `TransformDefinition` schemas, versions, and output kinds |
| `create_replay_session` | `POST /api/visualization/replay` | Creates an independent `PlaybackInstance` or named `PlaybackGroup` (`{capture_id, group_id?, start_seconds, end_seconds, loop, speed, seed}`) |
| `update_replay_session` | `PATCH /api/visualization/replay/{playback_id}` | Controls `{action: "play"\|"pause"\|"seek"\|"restart", at_seconds, loop, speed}` |
| `delete_replay_session` | `DELETE /api/visualization/replay/{playback_id}` | Detaches/closes a playback instance (or subscriber from group); frees resources at `refCount == 0` |
| `create_transform_instance` | `POST /api/visualization/transforms/instances` | Creates or attaches to a shared derived transform (`welch_psd`, `dual_delta`, or any registered transform) returning its collision-safe `stream_output_key` & available `output_ids` |
| `delete_transform_instance` | `DELETE /api/visualization/transforms/instances/{instance_key}` | Detaches a subscriber; cancels worker & decrements upstream refs when `refCount == 0` |
| `detect_blink_sync_candidates` | `POST /api/visualization/captures/{capture_id}/sync-candidates` | Runs off-loop `AF7`+`AF8` blink detector returning candidate timestamps for human confirmation |
| `list_visualization_experiments` | `GET /api/visualization/experiments` | Lists saved versioned experiments (metadata only; zero raw EEG) |
| `create_visualization_experiment` | `POST /api/visualization/experiments` | Saves a new versioned `ExperimentSpec` (`experimentSchemaVersion: 1`) |
| `get_visualization_experiment` | `GET /api/visualization/experiments/{experiment_id}` | Loads saved `ExperimentSpec` + flags missing captures or marker-revision drift |
| `update_visualization_experiment` | `PUT /api/visualization/experiments/{experiment_id}` | Updates an existing experiment (rejects downgrading/overwriting unknown newer schema versions with `409`) |
| `duplicate_visualization_experiment` | `POST /api/visualization/experiments/{experiment_id}/duplicate` | Clones an experiment with fresh IDs for **Duplicate & Vary** |
| `delete_visualization_experiment` | `DELETE /api/visualization/experiments/{experiment_id}` | Deletes a saved experiment manifest without touching recordings |
| `stream_visualization_output` | `WS /api/visualization/ws/{stream_output_key}` | Streams validated `TypedSignalFrame` packets (with `output_id` filter) + explicit drop/reset events |

**Enforced Backend Error Rules:**
- `MUSEBOARD_ENABLE_VISUALIZATION=0` → visualization routes not mounted (`404`).
- Unknown `capture_id`, `playback_id`, `instance_key`, `experiment_id`, or `stream_output_key` → `404`.
- Invalid parameters (`speed <= 0` or `> 4.0`, `end_seconds <= start_seconds`, seeking beyond capture duration, `threshold_uv <= 0`, unknown channel/transform ID, incompatible slot input types/rates, non-finite floats) → `422` with structured error detail.
- `detect_blink_sync_candidates` on 0-sample capture → `409`; attempting `PUT` overwrite of an unsupported newer `experimentSchemaVersion` → `409`.
- Closing a WebSocket immediately decrements subscriber `refCount` and cleans up queues/transforms at `0`.

---

## Phased Implementation Plan & Future Behavioral Acceptance Gates (`F10`)

> **All checkboxes below are future implementation criteria** — none are run or claimed passed during this design loop.

### Phase 0: Upstream Release Pin & Integration Verification Gate *(Before Freezing Butterchurn Adapter)*

Authorized only when implementation begins (or via separate bounded spike authorization). Resolves remaining `F06` and target-host WebGL uncertainties before writing Plugin `02`:

- [ ] Inspect pinned npm tarball / immutable revision of `butterchurn@2.6.7` (and compare `3.0.0-beta.5` if needed), `butterchurn-presets@2.4.7`, `dockview-react@8.9.0`, and `webgl-plot@1.1.2`; record exact SHAs & licenses
- [ ] Verify `butterchurn` Option A (`createVisualizer` + `render({ audioLevels: { timeByteArray, timeByteArrayL, timeByteArrayR }, elapsedTime })` array length `512` vs `1024`, with/without `AudioContext`) under Vite `8.3.1` + React `19.3.0` + TypeScript `6.0.3`; fall back to Option C only if Option A fails
- [ ] Measure stable simultaneous WebGL2 pane budget on target Intel macOS `12.7.6` and record the calibrated default `maxActiveWebGLContexts`
- [ ] Confirm user decision `UD-01` (adapter-side dynamic normalization/smoothing scope) before freezing `SettingsDrawer` controls

### Phase 1: Backend Engine-Independent Contracts, Registries, Worker Isolation, Replay & Experiment Store

Build `backend/visualization/` (`contracts.py`, `registry.py`, `event_bus.py`, `worker_pool.py`, `sources.py`, `transforms/welch_psd.py`, `experiment_store.py`, `api.py`) and the single non-blocking `try/except` hook in `backend/acquisition/service.py`.

- [ ] `uv run pytest backend/tests/visualization/test_contracts_and_isolation.py` passes: validates strict Pydantic v2 `FiniteFloat` rejection of `NaN`/`Infinity`, proves `AcquisitionService._observe` hook catches any visualization exception and never blocks acquisition under slow consumers, and verifies `vizTransportDropCount` is recorded distinctly from `sourceDiscontinuityReason` and forces DSP window flush (never silently joining across dropped frames)
- [ ] `uv run pytest backend/tests/visualization/test_registries_and_sharing.py` passes: registers a synthetic fixture `SourceProvider` and custom test `TransformDefinition` via registries without editing orchestration/API code; proves identical `SharingKey` shares one worker processor, distinct params/playback instances isolate, and closing one subscriber preserves shared resources while closing the last subscriber tears down cleanly
- [ ] `uv run pytest backend/tests/visualization/test_welch_and_replay.py` passes: synthetic `10 Hz + 20 Hz` 256 Hz EEG recovers peaks within `±0.5 Hz`, matches `backend/analysis/spectral.py` conventions, enforces `4×` amplitude → `16×` PSD power on unclipped floats, returns `null` + `"flat"`/`"warming_up"`/`"gapped"` without `NaN`, verifies indexed block seek + independent vs linked `PlaybackGroup` + `loopEpoch` reset + `404`/`422` rules
- [ ] `uv run pytest backend/tests/visualization/test_experiment_store.py` passes: CRUD + Duplicate & Vary + JSON export/import on `visualization_experiments`, rejects overwriting newer unknown `experimentSchemaVersion` (`409`), confirms zero raw EEG values stored, and verifies `data/museboard.sqlite` mtime is unchanged
- [ ] OpenAPI schema test + `MUSEBOARD_ENABLE_VISUALIZATION=0` (`404` on viz routes, existing acquisition/capture tests unaffected) pass
- [ ] Fresh-subagent code review against [`docs/CODE_STANDARDS.md`](../CODE_STANDARDS.md) completed; `npm run check:all` passes (`≥ 80%` Python coverage)

### Phase 2: Frontend API Client, Strict Decoder, Ref-Counted Stream/Playback Hub & Neutral Math Helpers

Centralize visualization HTTP/WS calls in `frontend/src/api.ts`; add engine-independent `contracts.ts`, `decode.ts`, `math/scaling.ts`, `stream-manager.ts`, `playback-manager.ts`, `registry.ts`, and `instance-manager.ts`.

- [ ] `vitest` covers `decode.ts` (validates all 4 `TypedSignalFrame` kinds, rejects `NaN`/`Infinity`/malformed frames with zero `any`) and `math/scaling.ts` (exact `4×` unclipped float linear ratio, explicit `±1 LSB` quantization tolerance for 8-bit helpers, `symlog` signed scaling with zero `NaN` for negative/zero inputs, accurate clip counts)
- [ ] `vitest` covers `stream-manager.ts` & `playback-manager.ts`: ref-counted shared WS subscriptions, independent replay instances vs linked `PlaybackGroup`, incompatible-input structured rejection, and clean buffer reset on `ResetEvent`
- [ ] `vitest` covers `instance-manager.ts` lifecycle FSM: `AbortSignal` mid-init cancellation, idempotent `dispose()`, `suspended_hidden` visibility pause, `paused_budget` GPU cap enforcement, `webglcontextlost`/`restored` handling, and throwing-plugin isolation
- [ ] Boundary grep checks pass: `0` matches for `fetch(|new WebSocket(` in `frontend/src/visualization/`, `0` matches for `\bany\b` in `frontend/src/visualization/`, `0` matches for `winamp` (case-insensitive) in `backend/` and `frontend/src/`
- [ ] Fresh-subagent code review completed; `npm run check:all && npm run build` passes (`≥ 80%` frontend coverage)

### Phase 3: Multi-Pane Workspace, Saved Experiments UX & Plugins 01, 03, 04, 05

Build Dockview workspace host, `PaneHeader`, `MappingInfoPopover` (`ⓘ`), `InputControls`, `PlaybackLoopBar`, `SettingsDrawer` (capability-driven), `ExperimentBar`, `PaneErrorBoundary`, `PlaceholderPane`, plus Plugins `01` (`raw-stream`), `03` (`scientific-waveform`), `04` (`scientific-spectrogram` with `Linear`/`dB` for nonnegative PSD + diverging `Linear Signed`/`Symlog` for signed spectral deltas), and `05` (`scientific-psd-bands`).

- [ ] `vitest` covers **extension scenario**: registers a minimal test `VisualizationPluginDescriptor` via `registry.ts` only (zero workspace/contract edits) and renders frames inside a pane cleanly
- [ ] `vitest` covers **experiment persistence & recovery**: duplicate-and-vary pane/experiment, save/reopen, unsupported `experimentSchemaVersion` read-only banner, missing recording `PlaceholderPane` + rebind, and removed plugin `PlaceholderPane` + switch to `raw-stream`
- [ ] `vitest` covers **capability-driven UI & `ⓘ` popover**: strictly 1 line per mapping/caveat, RED styling for `severity: "caveat"`, reactive updates on input/config changes, and incompatibility banner on wrong payload kind
- [ ] Playwright `e2e/visualization.spec.ts` passes against isolated backend + synthetic capture: opens `01 None (Raw)` + `03 Waveform` + `04 Spectrogram` + `05 PSD & 5-Band` simultaneously, runs two independent replay cursors on the same capture AND links two panes via a `PlaybackGroup`, switches a pane across live/replay/derived outputs, hides/restores a tab (`suspended_hidden`), saves & reopens an experiment, with **0 console errors**
- [ ] Fresh-subagent code review completed; `npm run check:all && npm run build && npm run e2e` passes

### Phase 4: `Butterchurn` Exploratory Engine & Preset Cycling (Plugin 02)

Integrate stock `butterchurn` + `butterchurn-presets` using the Phase 0 verified integration path (primary Option A: `render({ audioLevels, elapsedTime })` inside plugin-local `plugins/butterchurn/adapter.ts`), preset Prev/Next/Search, and truthful read-only engine-internal AGC disclosure + RED caveats.

- [ ] `vitest` covers `ButterchurnPlugin` (`createInstance` isolation for 2 simultaneous instances with independent presets/settings/replay cursors, `renderStepSec` stepping, `AbortSignal` cancel, `webglcontextlost` recovery, `paused_budget` enforcement, and `describeMapping()` returning concise 1-line mappings + **RED caveats** for stock `longAvg` AGC, 8-bit quantization, and internal audio-bucket FFT)
- [ ] `vitest` verifies `SettingsDrawer` NEVER renders a fake clickable `Dynamic Normalization: OFF` toggle on stock Butterchurn (`capabilities.supportsDynamicNormalizationToggle === false`) and instead renders the read-only engine-internal disclosure
- [ ] Playwright `e2e/visualization.spec.ts` runs 2 independent `Butterchurn` instances (different presets + independent replay of the same capture) alongside `04 Spectrogram` and `01 None (Raw)`, triggers a simulated plugin throw in one pane and verifies sibling panes and acquisition stay healthy — **0 console errors**
- [ ] Fresh-subagent code review completed; `npm run check:all && npm run build && npm run e2e` passes

### Phase 5: Dual-Input Delta Transform & Plugin 06, Blink Sync Anchors & Workbench Bridge Seam

Implement `transforms/delta.py`, `sync_anchors.py`, `workbench_bridge.py`, and Plugin `06` (`scientific-dual-delta`), plus update [`docs/CAPABILITY-MAP.md`](../CAPABILITY-MAP.md) and [`docs/STATUS.md`](../STATUS.md).

- [ ] `uv run pytest backend/tests/visualization/test_delta_and_sync.py` passes:
  - Explicitly verifies **`PSD(B − A)` ≠ `PSD(B) − PSD(A)`** (different output IDs, payload kinds, units, and numeric values on out-of-phase synthetic sine waves!)
  - Verifies `waveform_residual`, `signed_spectral_delta`, 5-band delta & `log2` ratio (`null` + `"zero_denominator"` on zero power), Pearson `ρ` (`null` + `"flat"` on flat input), and **hard clock gate** (`coherence` & `phaseDiffRad` valid under `shared_clock`, strictly `null` + `"blocked_independent_clocks"` for independent recordings even with blink-sync offset!)
  - Verifies mismatched rates → `422`, unequal non-looping lengths → `"insufficient_data"`, gap masking, collision-safe keys for distinct `sync_offset_us`, and synthetic 3-blink `AF7`+`AF8` detection (`offset_us ≈ 500_000`, `409` on empty capture)
- [ ] `vitest` & Playwright E2E cover Plugin `06` (`Slot A`/`Slot B` + `⇄` + blink-sync offset + locked/blocked phase readout on separate captures) AND **cross-pane reuse**: feeding `signed_spectral_delta` into `04 Spectrogram` (verifying diverging `Linear Signed`/`Symlog` mode, zero `NaN` on negative values!) and feeding `waveform_residual` into `02 Butterchurn` / `03 Waveform` — **0 console errors**
- [ ] [`docs/CAPABILITY-MAP.md`](../CAPABILITY-MAP.md) and [`docs/STATUS.md`](../STATUS.md) updated with module tree, pinned upstream SHAs/versions, `ExternalWorkbenchBridge` seam, and removal order
- [ ] Whole-branch fresh-subagent strict code review completed; `npm run check:all && npm run build && npm run e2e` passes

### Phase 6: Optional Authorized Live MS-03 Hardware Acceptance *(Separate from Portable Gate)*

- [ ] **Live (authorized hardware only):** With powered-on MS-03 headband via default OpenMuse/Bleak transport, run `01 None (Raw)` + `02 Butterchurn` + `04 Spectrogram` + `05 PSD & 5-Band` simultaneously, record a short labeled capture with a scripted triple-blink sync gesture, save the workspace as an Experiment, replay in `Loop ON` mode, verify `N13`/`N14` caveats remain visible, and confirm BLE acquisition/recording never drops or stalls during visualization switching, pausing, or closing.

---

## Clean Deprecation & Removal Contract

1. **Instant disable (zero edits):** Export `MUSEBOARD_ENABLE_VISUALIZATION=0` — backend skips mounting `backend/visualization/api.py`, `event_bus` hook, and `worker_pool`; frontend hides the Visualization Workspace tab. Any existing `visualization_experiments` SQLite table remains inert and untouched.
2. **Deprecate one visualization plugin:** Delete `frontend/src/visualization/plugins/<plugin>/`, remove its single registration entry in `registry.ts`, and remove its npm package if unused. Saved experiments referencing the removed plugin render cleanly via `PlaceholderPane` with a "Switch Renderer" recovery action.
3. **Full capability removal:** Delete `backend/visualization/`, `backend/tests/visualization/`, `frontend/src/visualization/`, `e2e/visualization.spec.ts`, the single optional `try/except` hook in `backend/acquisition/service.py`, the FastAPI router mount, the `App.tsx` tab mount, and the `docs/CAPABILITY-MAP.md` entry (optionally `DROP TABLE IF EXISTS visualization_experiments`). Existing SQLite `captures`, `markers`, `runs`, NDJSON recordings, and Activity Observation Reviews remain 100% intact.

---

## Not in This Plan

All items below remain deferred and tracked in [`DEFERRED-EXPLORATION-PLAN.md`](DEFERRED-EXPLORATION-PLAN.md):

- External desktop workbenches and LSL networking (`Bonsai-rx`, `Brainstorm`, `PlotJuggler 4`, `LSL` / `LabRecorder` / `XDF`, `TouchDesigner`, `projectM`, `VisPy`, `Timeflux`, `HoloViz Panel`, `OpenViBE`).
- Additional creative plugins (`p5.js` sketches, `Webvs`) — cleanly addable later via `VisualizationPluginDescriptor` + 1 line in `registry.ts`.
- Full visual node-graph pipeline editor or distributed streaming infrastructure.
- Wiring additional Muse S Athena sensors (`ACCGYRO` 52 Hz, `OPTICS`/PPG/fNIRS 64 Hz, `AUX_1–4`, `BATTERY`) and Prometheus/Grafana operational telemetry.
- Interleaved multi-trial protocol automation, opt-in DTW signal warping, Level-3 downloadable runtime third-party plugins, EEG foundation-model embeddings, or psychological/clinical inference.
