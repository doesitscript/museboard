# Plan: MuseBoard Visualization Workspace & Engine-Independent Signal Contract

> **Paused by user, 2026-12-09:** Read [PAUSE-RESUME.md](PAUSE-RESUME.md) before
> continuing. It records the conversation checkpoint and pending independent
> Codex Cycle 029 verification; this pause does not change acceptance criteria.

**Status:** Design approved (`F01–F10` resolved), Phases 0–4 accepted (`F11–F25` resolved in Cycles 008, 012 & 021), Phase 5 has `F26–F32` and `C26-B` resolved (Cycles 023–028) with `F33` (`C28-C`) and `F34` (`C28-A`/`C28-B`) remediated and awaiting independent Codex Cycle 029 verification (Phase 5 not yet accepted), and **Phase 6 remains `partially_verified` / pending** its original `01 + 02 [active WebGL2] + 04 + 05` live acceptance gate (`N13`/`N14`/`N17` remain open).
**Date:** 2026-12-09 (Updated for Cycle 028 `C28-A`/`C28-B`/`C28-C` remediation; preserving accepted Phases 0–4, resolved `F01–F32` & `C26-B`, binding `UD-01a`/`UD-02`, and unchecked Phase 6 live gate) · **Target:** `/Users/joshc/develop/museboard`.

> **For the implementing agent:** Build phase by phase, test first (write failing behavioral tests, demonstrate failure, implement minimum clean code, rerun tests). Follow [`docs/CODE_STANDARDS.md`](../CODE_STANDARDS.md), [`docs/PROCESS.md`](../PROCESS.md), and [`docs/BRAND.md`](../BRAND.md) at every step. Do **not** commit or push unless the user asks. Do **not** lower coverage thresholds, disable lint rules, or substitute synthetic fixtures for live MS-03 acceptance. Run a **fresh-subagent strict code review** after each phase before checking off its criteria. Phases 0–4 are accepted (`F01–F25` resolved in Cycles 008, 012 & 021); Phase 5 has `F26–F32` and `C26-B` resolved with `F33` (`C28-C`) and `F34` (`C28-A`/`C28-B`) remediated awaiting independent Codex Cycle 029 verification; Phase 6 live acceptance remains pending `[ ]`.

**Goal:** Add a modular, multi-pane Visualization Workspace, an engine-independent typed Signal & Transform architecture, and versioned Saved Experiments inside MuseBoard's existing React/FastAPI/SQLite application — delivering all 6 first-pass visualization outcomes (`None (Raw)`, `Butterchurn Presets`, `Calibrated Waveform`, `Scrolling Spectrogram`, `Live Welch PSD & 5-Band`, `Dual-Input Comparison & Residual Delta`) while supporting replaceable sources, reusable transformations, independent or linked multi-instance playback, bounded resident GPU and DSP resources, fault-isolated rendering, and clean deprecation/removal.

**Foundational Specs (Read Before Building):**
- **Engine-Independent SDK Contract & Verified Upstream Audit (v0.4):** [`SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md`](SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md)
- **First-Pass Visualization Specs (6 Unique Plugins) & Cross-Property Mapping Table:** [`first_pass_visualizations/README.md`](first_pass_visualizations/README.md)
- **Captured-Data Readiness Scorecard:** [`research_comparison/captured-muse-mapping-scorecard.md`](research_comparison/captured-muse-mapping-scorecard.md)
- **Deferred External Workbenches & Future Roadmap:** [`DEFERRED-EXPLORATION-PLAN.md`](DEFERRED-EXPLORATION-PLAN.md)

---

## Apply / Verify / Undo & Key Assumptions

- **Apply (only after explicit user implementation approval):** Execute Phase 0 (opening runtime smoke & bundling gate) → Phases 1–5 (backend contracts/registries/leases/bounded worker/experiments, frontend hub & `TransformBinder`, workspace + scientific plugins `01`/`03`/`04`/`05`, Butterchurn plugin `02`, dual-input delta plugin `06` + blink sync) → optional Phase 6 (authorized live MS-03 hardware trial).
- **Verify:** Portable gate `npm run check:all && npm run build && npm run e2e` against isolated temporary SQLite databases and synthetic fixtures (`data/museboard.sqlite` mtime unchanged; zero hardware claims from synthetic runs); hardware gate runs separately under authorized Phase 6.
- **Undo / Disable:** Instant runtime disable via `MUSEBOARD_ENABLE_VISUALIZATION=0` (zero edits); single-plugin removal by deleting one folder + one `registry.ts` entry; full removal per [Clean Deprecation & Removal Contract](#clean-deprecation--removal-contract) leaving existing captures, markers, NDJSON recordings, and Activity Observation Reviews 100% intact.
- **Binding Decisions & Explicit Assumptions:**
  1. **Accepted Scope Decision (`UD-01a`, `2026-11-30` Cycle 002 — Binding):** Custom adapter-side dynamic normalization, extra smoothing `τ`, and custom onset/beat trigger controls are **deferred from v1**; v1 provides Mapping Layer controls (fixed scaling, constant detrend, axis/channel/slot routing, playback/loop) plus truthful read-only disclosure of unavoidable stock `butterchurn@2.6.7` internal processing.
  2. **Source-Verified Pin & Runtime Verification Status (`C2-F`, `F11–F25`, `UD-02`):** `butterchurn@2.6.7` (`gitHead: d90f271be02969d8f16a3ed6b6960c971da6eff9`, `sha512-BJiRA8L0L2+84uoG2SSfkp0kclBuN+vQKf217pK7pMlwEO2ZEg3MtO2/o+l8Qpr8Nbejg8tmL1ZHD1jmhiaaqg==`) static behavior (1,024-byte arrays, internal FFT/AGC, `if (elapsedTime)` zero-fallback, unseeded `Math.random()`) is source-verified. Under explicit Phase 0 + `F12-A` authorization (`2026-11-30`), npm SHA-512 integrity, isolated Vite `8.3.1` / React `19.3.0` / TypeScript `6.0.3` bundling, Chromium Option A smoke, and **bounded headed hardware-GPU calibration on `ANGLE (Intel Inc., Intel Iris Pro OpenGL Engine, OpenGL 4.1)`** were accepted in Cycle 008 (`maxResidentWebGLContexts = 6`). Phases 1–3 (`F14–F22`) were accepted in Cycle 012. Under explicit Phase 4 authorization, lazy dynamic `import()` code splitting for `butterchurn` + `butterchurn-presets`, `F23` (HUD preset persistence), and `F25` (old WebGL context release across restoration) were verified in Cycle 014, and `F24` (`UD-02` / `C15-A`–`C20-A`: per-pane clock/selection/lease separation, same-capture overlap synchronization & disjoint incompatibility, cross-recording independent origins, uniform playback rate, derived lineage, per-input `ⓘ` traceability, and early replay ownership claim across overlapping sync passes) was accepted in Codex Cycle 021. Under explicit Phase 5–6 authorization, `F26–F32` and `C26-B` were resolved across Cycles 023–028; `F33` (`partially_resolved` / `C28-C`) and `F34` (`open` / `C28-A`/`C28-B`) are remediated awaiting independent Codex Cycle 029 verification, and the original Phase 6 live acceptance item remains unchecked (`[ ]`).
  3. **Accepted Multi-Source Timing & Traceability Decision (`UD-02`, `2026-12-01` Cycle 015 — Binding):** Each pane independently selects/swaps sources, channels, and windows across any number of declared slots (`N >= 1`), including cross-recording combinations (baseline-vs-event and same-run exploration are equally valid). Within a pane, inputs originating from the **same capture** (raw or derived) share one capture-time cursor over their common overlapping window (`[10,30]` & `[20,40]` → `[20,30]`; disjoint `[0,2]` & `[10,12]` or conflicting same-capture offsets are rejected as incompatible while preserving user selections). **Different captures** keep independent starting origins (`A10/B35 → A15/B40` after `+5 s` at `1.0x`), advance at one uniform playback rate across all inputs (default `1.0x`, non-original rates disclosed in `ⓘ`, render `maxFps` separate), and propagate pause/seek/restart/loop/speed uniformly. Cross-recording mixing is exploratory and explicitly disclosed as `not shared_clock` (coherence/phase restrictions remain unchanged). Each input's recording/session, channel/projection, selected window, original/current timestamps, derived lineage, and attached persisted markers/tags are inspectable from `ⓘ`.
  4. **Open Hardware Validation Gates (`docs/VALIDATION-GATES.md`):** `N13` (reference clock/packet loss/scaling), `N14` (electrode contact quality), and `N17` (sustained connection/keepalive) remain open and disclosed in every pane's `ⓘ`.

---

## Design

### 1. Hard Naming, Upstream & Capability-Honesty Rules

1. **Zero `Winamp` naming inside the application:** Never name any module, type, route, UI label, CSS class, comment, or product doc `Winamp`. Use neutral domain terms: **Visualization Workspace**, **Visualization Plugin / Renderer**, **Preset**, **Pane / Instance**, **Signal Contract**, **Transform**, **Experiment**, and **Signal Source**.
2. **No major rewrites/forks of upstream libraries (`F06`, `C2-F`):** Keep stock `butterchurn@2.6.7`, `butterchurn-presets@2.4.7`, `webgl-plot@1.1.2`, and `dockview-react@8.9.0` unmodified. Never globally patch `Math.random` and never fork Butterchurn internals. Stock Butterchurn's internal FFT, `AudioLevels.longAvg` AGC, FPS-estimated time, and unseeded `Math.random()` are disclosed honestly as **read-only capabilities + concise RED caveats in `ⓘ`** (`supportsDynamicNormalizationToggle: false`, `supportsSeed: false`).
3. **Engine-independent core (`F01`, Resolved):** Core contracts (`TypedSignalFrame`, `StreamEnvelope`, `VisualizationPluginDescriptor`, `VisualizationRendererInstance`) contain **zero Butterchurn byte buffers or 3-band audio fields**. Butterchurn's 1,024-byte waveform packing (`128` warmup padding) lives strictly inside `frontend/src/visualization/plugins/butterchurn/adapter.ts`.
4. **Tool anchoring:** External **Bonsai-rx** ([`gallery-bonsai-1.png`](discussion/media/gallery-bonsai-1.png)) and **Brainstorm** ([`eeg-09-brainstorm-workflow.png`](discussion/media/eeg-09-brainstorm-workflow.png)) live in [`DEFERRED-EXPLORATION-PLAN.md`](DEFERRED-EXPLORATION-PLAN.md); their core native workflows are implemented here via **Blink Sync Anchors** (`AF7`+`AF8`) and **Dual-Input Comparison & Residual Delta**.

---

### 2. Architecture & Data-Flow Diagram (`F01`–`F07`, `C2-A`–`C2-D`)

```mermaid
flowchart LR
  Acq["AcquisitionService._observe()"] -->|"try/except O(1) put_nowait only"| Bus["Bounded VisualizationEventBus"]
  Cap["CaptureStore & samples.py (read-only)"] --> Replay["PlaybackGroup Clock + Member PlaybackInstances"]
  Fix["FixtureSourceProvider (tests/extensibility)"] --> SrcReg["SourceRegistry"]
  Bus --> SrcReg
  Replay --> SrcReg

  Leases["ResourceLeaseManager (POST /leases + idempotent DELETE)"] <-->|"client_id+pane_id+subscription_key+acquisition_token"| API["FastAPI REST & WS (/api/visualization/*)"]
  SrcReg -->|"Contiguous TimeSeriesFrame (<=64 samples)"| TxMgr["TransformRegistry + Bounded Admission Mailboxes (1 in-flight/proc)"]
  TxMgr -->|"off asyncio loop"| Pool["ThreadPoolExecutor (SciPy/NumPy, dep-epoch checked)"]
  Pool -->|"StreamEnvelope (common streamOutputKey+streamEpoch)"| API
  ExpDB["SQLite visualization_experiments (logical graph + projections, zero raw EEG)"] <--> API
  Markers["Existing GET /api/captures/{id}/markers"] -->|"MarkerOverlayChannel"| IM

  API -->|"frontend/src/api.ts + decode.ts"| Binder["TransformBinder + StreamManager (client-side channel projection)"]
  Binder -->|"ingest(DataIngestEvent) once/envelope + ResetEvent + render(RenderTickState)"| IM["InstanceManager + GpuContextLeasePool"]
  IM --> P1["Pane: 01 Raw / 03 Wave / 04 Spec / 05 PSD"]
  IM --> P2["Pane: 02 Butterchurn (local 1024B adapter.ts)"]
  IM --> P3["Pane: 06 Dual Delta (all 5 deliverySlots declared)"]
```

### 3. Pane Lifecycle, Resident GPU Leases & Fault Isolation (`F05`, `C2-D`, `C2-E`)

```mermaid
stateDiagram-v2
  [*] --> unmounted
  unmounted --> acquiring_gpu: createInstance() [sync, resource-free] + requestGpuLease()
  acquiring_gpu --> evicted_budget: Resident GPU budget full (no evictable hidden pane)
  acquiring_gpu --> mounting: GPU lease granted -> mount(container, AbortSignal)
  mounting --> disposed: AbortSignal fired (closed/switched mid-mount; releases GPU lease)
  mounting --> error_isolated: mount() throws (releases GPU lease)
  mounting --> active: Mount succeeded (resident GPU count includes this pane)

  active --> suspended_hidden: Tab hidden (render() stopped; ingest() keeps bounded ring current; WebGL resident)
  suspended_hidden --> active: Visible again (instant resume)
  suspended_hidden --> evicted_budget: Evicted LRU to free GPU lease (dispose + loseContext)
  evicted_budget --> acquiring_gpu: User clicks Activate (remount + warmup)

  active --> context_lost: webglcontextlost
  context_lost --> active: webglcontextrestored (recreate canvas/visualizer + reload preset)
  context_lost --> error_isolated: Recovery failed (releases GPU lease)

  active --> error_isolated: Runtime throw (PaneErrorBoundary / try-catch; releases GPU lease)
  error_isolated --> acquiring_gpu: User clicks Reload / Switch to Raw

  active --> disposed: Pane closed (idempotent dispose + release GPU & server leases)
  suspended_hidden --> disposed: Pane closed (idempotent dispose + release GPU & server leases)
  evicted_budget --> disposed: Pane closed (release server leases)
  context_lost --> disposed: Pane closed (idempotent dispose + release GPU & server leases)
  error_isolated --> disposed: Pane closed (release server leases)
  disposed --> [*]
```

---

### 4. Core Architectural Contracts

#### 4.1 End-to-End Transform Wiring, Channel Projection & Restored Extension Contracts (`C2-A`, `C3-A`, `F04`)

- **Chosen Composition Mechanism:** Declarative **`resolveSubscriptions(userBindings, config)`** on each `VisualizationPluginDescriptor` executed by the host-owned **`TransformBinder`** (`frontend/src/visualization/transform-binder.ts`). Renderers NEVER call HTTP/WS clients or privately recompute shared DSP; `SettingsDrawer` renders generically from `descriptor.configFields` + read-only `capabilities.engineInternalEffects`.
- **Preserved Channel & Aggregation Projection (`C3-A`):**
  - Every `UserSlotBinding`, `StreamSubscriptionRequest` (both `direct` and `transform` input bindings), and saved logical `LogicalRef` carries an explicit **`ChannelProjectionSpec`** (`{ channels: string[] | "ALL", aggregationKind }`). Plugins NEVER guess channels by index or parse stream keys.
  - **Direct subscriptions (`mode: "direct"`):** Server validates `projection` on `POST /api/visualization/leases` and streams the shared full-channel frame once per `streamOutputKey`; `StreamManager` projects `frame.channels` deterministically (`projectFrame(frame, projection)`) before calling `renderer.ingest(DataIngestEvent)` and passes `ResolvedSlotMeta` via `renderer.onBindingsChange(meta, paneBindingRevision)` so `describeMapping()` always reflects the exact selected channels. Switching only `left` from `AF7` to `TP9` on a stereo pane diffs `(streamOutputKey, outputId, projection)` per slot, bumps `paneBindingRevision`, and sends a slot-scoped `ResetEvent` for `left` ONLY — leaving `right` (`AF8`) completely untouched!
  - **Transform subscriptions (`mode: "transform"`):** `inputBindings[slot].projection` is sent to `POST /api/visualization/transforms/instances`, validated server-side, and hashed into `SharingKey` so two Welch requests differing only in channels/aggregation NEVER share the wrong processor!
- **Restored Backend Extension Protocols & Canonical Identity Formulas (`backend/visualization/registry.py`, `C3-A`):**
  - **`SourceProvider` Protocol:** Declares `source_kind: str`, `version: str` (semver), strict Pydantic `params_model` (`extra="forbid"`), `describe() -> SourceProviderDescriptor`, and `open_stream(params, cancel_event: asyncio.Event) -> AsyncIterator[StreamEnvelope]` (guaranteed `close()` cleanup on cancel/exit). Built-ins (`live`, `capture_replay`) and test fixtures (`synthetic_fixture`) register identically with zero central `if/elif` branching.
  - **`TransformDefinition` Protocol:** Declares `transform_id: str`, `version: str` (semver), `input_slots: dict[str, TransformInputSlotSpec]` (accepted kinds, units, rate compatibility, projection validation), `output_schemas: dict[str, TransformOutputSchema]`, strict Pydantic `params_model`, and `create_processor(params, input_projections) -> TransformProcessor` exposing `process(slot_inputs) -> dict[output_id, TypedSignalFrame]`, `reset(scope, reason) -> None`, and `close() -> None`.
  - **Canonical `SharingKey` (Computation Sharing Identity):**
    `SharingKey = sha256(canonical_json({ transform_id, transform_version, inputs: { slot: { stream_output_key, output_id, channels, aggregation_kind } }, normalized_params: { window_samples, hop_samples, window_fn, detrend, freq_range_hz, alignment_mode, sync_offset_us, baseline_policy, ... } }))`
  - **Canonical `fixed_range_mean` Baseline Cache Key:**
    `BaselineCacheKey = sha256(canonical_json({ capture_id, range_start_sec, range_end_sec, marker_revision_snapshot, channels, aggregation_kind, welch_transform_version, window_samples, hop_samples, window_fn, detrend, freq_range_hz }))`
  - **Where Sharing Stops:** (a) Different `PlaybackInstanceId`s (`stream_output_key`s), even of the same `capture_id`; (b) any difference in `channels`, `aggregation_kind`, `window_samples`, `hop_samples`, `detrend`, `freq_range_hz`, `alignment_mode`, `sync_offset_us`, `baseline_policy`, or `transform_version`; (c) **presentation-only settings** (`scaleUv`, `vRefUv`, `minDb`/`maxDb`, `deltaPMax`, `symlogS0`, `freqScale`, `showMarkers`, `blendSeconds`, `maxFps`, `presetId`) are **strictly excluded** from `SharingKey` and NEVER duplicate backend DSP.
- **Three Concrete End-to-End Flows (starting from zero active transforms):**
  1. **Live EEG → `04 Spectrogram`:** User binds `signal = live-eeg` with `projection: { channels: ["AF7"], aggregationKind: "single_channel" }`. `04 Spectrogram`'s `resolveSubscriptions()` detects `time_series` and returns a `mode: "transform"` request (`subscriptionKey: "tx:welch_psd"`) for `welch_psd@1.0.0` preserving `projection`. `TransformBinder` mints a host `acquisition_token`, calls `POST /api/visualization/transforms/instances` with `(client_id, pane_id, subscription_key, acquisition_token)`, acquires/shares by `SharingKey`, and delivers `PsdSpectrumFrame` to `ingest(DataIngestEvent)` under `deliverySlotId: "spectrum"`.
  2. **Two Sources → `06 Dual Delta`:** User binds `slotA` and `slotB` (each with explicit `projection`). `06 Dual Delta` declares all 5 `deliverySlots` (`traceA`, `traceB`, `residual`, `spectralDelta`, `relational`, plus optional shared `psdA`/`psdB`). `TransformBinder` mints independent `acquisition_token`s for direct `subscriptionKey`s (`"slot:traceA"`, `"slot:traceB"`) via `POST /api/visualization/leases` and one shared transform `subscriptionKey` (`"tx:dual_delta"`) via `POST /api/visualization/transforms/instances`, multiplexing its 3 outputs over one WS (`?lease_id=...&outputs=waveform_residual,signed_spectral_delta,relational_metrics`).
  3. **Derived `waveform_residual` → Another Renderer:** Active `dual_delta@1.0.0` outputs appear in `GET /api/visualization/sources`. Pane 2 attaches directly via `POST /api/visualization/leases` (independent consumer `lease_id_2`), so `dual_delta` survives even if Pane 1 closes (`C3-B`); `04 Spectrogram` wraps `waveform_residual` via `welch_psd@1.0.0` (`PSD(B − A)`), whereas selecting `signed_spectral_delta` binds directly (`PSD_B − PSD_A`).

#### 4.2 Contiguous Batching, Normalized Envelopes, Channel Mixes & Scoped Epochs (`C2-B`, `C3-C`, `F02`, `F08`)

- **Contiguous-batch `TimeSeriesFrame` (`1 <= N <= 64`):** Batches NEVER span a discontinuity (`channel_layout_change`, `sample_clock_discontinuity`, `host_arrival_gap > 1.0 s`, seek, loop wrap, or upstream processor drop) — producers split immediately before the break and set `discontinuityBeforeFirstSample` on the new batch. Original per-sample `sampleSequences[]`, `sampleTimestampsUs[]`, and `elapsedSecs[]` are preserved (`elapsedOrigin: "capture_start" | "live_session_start"`).
- **Normalized Wire `StreamEnvelope` (`C3-C`):** Every variant (`data`, `status`, `reset`, `end`) carries common top-level `streamOutputKey: string` and `streamEpoch: number` (fixing prior `envelope.generation` vs `event.generation` inconsistency!). `decode.ts` validates finite numbers (`FiniteFloat`) uniformly on every variant.
- **Four-Scope Epoch Model (`C3-C` — Unequal Valid Epochs Coexist Cleanly):**
  1. **`streamEpoch` (per source stream / `PlaybackGroup` / `PlaybackInstance`):** Starts at `0`; increments on seek, `loop_wrap`, or source restart. Live EEG at `streamEpoch = 0` and Replay A at `streamEpoch = 3` are simultaneously valid!
  2. **`processorEpoch` (per `TransformInstance`, emitted as that transform's `streamEpoch`):** Starts at `0`; increments on upstream dependency reset, config change, or processor admission overload. Each `TransformInstance` tracks `dependencyEpochs: dict[input_slot, int]` and discards any delayed worker result whose `(processorEpoch, dependencyEpochs)` is obsolete!
  3. **`paneBindingRevision` (per frontend pane):** Starts at `1`; increments when the user changes a pane's bindings or `ChannelProjectionSpec`, dropping callbacks from prior bindings.
  4. **`subscriberDropCount` (per individual WS connection — strictly isolated!):** If ONE slow browser WS overflows its outbound buffer, the server increments ONLY that connection's `subscriberDropCount` and sends `scope: "subscriber_ws"` status/reset ONLY on that slow WS — **never bumping upstream `streamEpoch`/`processorEpoch` and never affecting healthy sibling subscribers!**
  - **Handshake & Reset-Before-Data Ordering:** Lease `POST` returns initial `(streamEpoch, initialSlotState)`. On WS connect/reconnect, the server sends an initial `status`/`reset` envelope at current `streamEpoch` before any `data` envelopes. `StreamManager` tracks `expectedEpochBySlot[deliverySlotId]` independently per slot (`< expected` → drop silently; `> expected` → accept via `reset` updating ONLY the affected `deliverySlotId` while leaving unrelated slots intact). When Replay B seeks `2 → 3` while Live A stays at `0`, `dual_delta` updates `dependencyEpochs["slotB"] = 3`, flushes its pairing buffer, bumps its own `processorEpoch`, and emits a `reset` on `dual_delta` outputs without touching direct subscribers of Live A.
- **Explicit Channel Aggregation & Clamped Symlog (`C2-B`):** Ambiguous `MEAN_ALL` is eliminated; users select **`waveform_mix_mean`** (`PSD(mean(channels))`) or **`spectral_power_mean`** (`mean(PSD(channels))`). Nonnegative `psd_spectrum` uses `Linear` or `10*log10(max(P, 1e-12)/P_ref)`; signed `signed_spectral_delta` uses diverging `Linear Signed` or clamped `symlog` `clamp(..., -1, +1)` with `clippedBinCount` tracking (never `log10(ΔP)`).

#### 4.3 Pair Coordinator, Playback Groups, Direct-Output Lease Acquisition & Retry Idempotency (`C2-C`, `C3-B`, `F03`, `F08`)

- **Playback Group Clock vs. Member Readers:**
  - A **`PlaybackGroup`** (`group:<uuid>`) owns ONLY a shared virtual timeline clock (`groupPositionSec`, `state`, `loop`, `speed`, `streamEpoch`, `loopEpoch`). Each member is an independent **`PlaybackInstance`** owning its own `capture_id`, `[rangeStartSec, rangeEndSec]`, `memberOffsetSec`, and file reader (`samples.py`), allowing two distinct captures to seek/play/loop together without sharing a file reader.
  - Default for two panes inspecting one capture: independent `PlaybackInstance`s; explicit **"Link to Group..."** / **"Unlink"** switches modes. Grouping captures NEVER manufactures `shared_clock`! Server sets `shared_clock` ONLY when both inputs share the exact same `sourceRunId` or `captureId` (zero offset); `linked_playback_offset` when distinct captures share a `PlaybackGroup`; `independent_streams` otherwise (including Live vs. Saved Baseline).
- **Coordinate-Based Pairing (Never Arrival-Order Coincidence):**
  - Integer `sync_offset_us` defines $t_B^{\text{aligned}} = t_A + \Delta_{\text{sync}}$, integer lag $L = \operatorname{round}(\Delta_{\text{sync}} \cdot f_s / 10^6)$, recorded `subSampleResidualUs` (no silent resampling; mismatched `sampleRateHz` → `422`).
  - `shared_clock` / `linked_playback_offset`: pair strictly by `sampleSequence` or aligned index $k_B = k_A + L$ within matching `(dependencyEpochs, loopEpoch)` bounded by `maxSkewSamples = 64` (past skew → `"gapped"`; past non-looping range edge → `"insufficient_data"`, never zero-padded!).
  - `independent_streams` (Live EEG vs. Saved Baseline): time-domain `waveform_residual` is blocked (`"blocked_independent_streams"`). Only `signed_spectral_delta` (`PSD_B − PSD_A`) runs under `fixed_range_mean` (cached by `BaselineCacheKey`) or `live_window_vs_replay_window` (recording both `inputWindowA` & `inputWindowB`).
  - **Hard clock gate on coherence & Hilbert phase:** Strictly `null` + `"blocked_independent_clocks"` unless `alignmentMode === "shared_clock"`.
- **Single Lease Owner, Direct-Output Acquisition & Retry vs. Replacement Contract (`backend/visualization/leases.py`, `C2-C`, `C3-B`, `C4-A`):**
  - **Generic Direct-Output Acquisition (`POST /api/visualization/leases`):** Acquires an independent consumer `lease_id` on ANY existing output — **Live EEG (`live:<run_id>`)**, an existing **Replay output**, or an already-existing **Derived Transform output** — validating `stream_output_key`, `output_id`, and `projection`, retaining upstream dependencies via internal leases (never creating a second hardware owner!), and returning `{ lease_id, stream_output_key, output_id, stream_epoch, initial_slot_state }`. Opening `01 Raw` on Live EEG calls ONLY `POST /api/visualization/leases` (zero replay/Welch transform created!).
  - **Separating Logical `subscription_key` From Per-Acquisition `acquisition_token` (`C4-A`):**
    - Plugin descriptors declare only a stable logical **`subscription_key`** (e.g., `"slot:traceA"`, `"tx:welch_psd"`). Host **`TransformBinder`** owns minting a fresh **`acquisition_token`** (`<paneBindingRevision>:<uuid4>`) per effective backend change and submits the **4-tuple `(client_id, pane_id, subscription_key, acquisition_token)`** on every `POST /leases`, `POST /replay`, and `POST /transforms/instances`:
      1. **Presentation-only change** (`scaleUv`, `vRefUv`, `minDb`/`maxDb`, `deltaPMax`, `symlogS0`, `freqScale`, `showMarkers`, `blendSeconds`, `maxFps`, `presetId`): **zero new `acquisition_token`, zero backend call** — existing lease & shared DSP stay untouched.
      2. **Direct client-side channel projection change on the SAME `(stream_output_key, output_id)`** where the selected channel(s) already exist in the subscribed full-channel stream (e.g., `live.AF7 → live.TP9`): `TransformBinder` updates client-side projection locally, bumps `paneBindingRevision`, emits `onBindingsChange` + slot-scoped `ResetEvent` for that slot ONLY, and **reuses the existing backend `lease_id`** (leaving sibling slots untouched).
      3. **Effective backend change** (different `stream_output_key`/`output_id`, different capture/range/group, or changed backend transform `SharingKey` such as Welch `256 → 512` or transform channel/mix change): `TransformBinder` mints a **new `acquisition_token`** for that `subscription_key` ONLY (never touching unchanged sibling `subscription_key`s!).
  - **Server Retry, Conflict & Tombstone Rules (`ResourceLeaseManager`, `C4-A`):**
    - **Identical 4-tuple + identical canonical payload hash (True Retry):** Returns the **exact same active `lease_id`** (`200`/`201`) with zero duplicate leases.
    - **Identical 4-tuple + different canonical payload hash:** Rejects with **`409 Conflict`** (`code: "acquisition_token_payload_mismatch"`) — NEVER returns an unrelated lease!
    - **Released 4-tuple (after `DELETE /api/visualization/leases/{lease_id}`):** Recorded in a bounded tombstone cache (`TOMBSTONE_TTL_SEC = 60 s`) so a late/replayed retry of a released token returns **`409 Conflict`** (`code: "acquisition_token_released"`) rather than resurrecting a closed resource.
  - **Make-Before-Break Replacement & Stale-Response Cleanup (`C4-A`):**
    - On an effective backend change, `TransformBinder` increments `paneBindingRevision`, records `expectedToken[subscriptionKey] = T_new`, and sends `POST` with `T_new`.
    - When `T_new` succeeds and `T_new === expectedToken[subscriptionKey]`: attach WS to `L_new`, emit slot-scoped `ResetEvent`, and release prior `L_old` via idempotent `DELETE /api/visualization/leases/{L_old}` (`204`; external consumers of `L_old`'s shared transform retain their independent leases!).
    - When ANY out-of-order / late `POST` resolves (`token !== expectedToken[subscriptionKey]`, or pane closed mid-flight): **never attach `L_stale` and never touch `L_current`** — immediately issue idempotent `DELETE /api/visualization/leases/{L_stale}` (`204`; orphaned unattached leases also expire after `LEASE_GRACE_SEC = 15 s`).
    - When `T_new` fails (`4xx`/`5xx`/network) while still `expectedToken`: surface slot error (`slotState: "error"`) and release `L_old` so stale data from the prior source cannot masquerade as the failed selection.
    - **Concrete trace (`Live A → Replay B → Live A` + Welch `256 → 512`):** `POST(P, slot:traceA, T1, LiveA) → L1` (true retry returns `L1`); switch to Replay B starts `POST(..., T2, ReplayB)` (slow); immediate switch back to Live A starts `POST(..., T3, LiveA)` (`expected = T3`); `T3` completes first → attaches `L3`, releases `DELETE /leases/L1`; late `T2` completes with `L2` → `T2 !== T3` → discarded and immediately released via `DELETE /leases/L2` while `L3` and `slot:traceB` stay uninterrupted; replaying `T3` with Replay B payload returns `409`; Welch `256 → 512` mints `T_512` → acquires `L_512` (new `SharingKey`), releases `L_256` while Pane Q's independent lease `L_Q` keeps Welch `256` alive.
  - **Multi-Output Transform Lease & WS Multiplexing:** One pane consuming multiple outputs of one shared transform (e.g., `06 Dual Delta` consuming `waveform_residual`, `signed_spectral_delta`, `relational_metrics`) holds **one resource lease** (`subscription_key: "tx:dual_delta"`, current `acquisition_token`) and multiplexes all requested outputs over **one WS** (`?lease_id={id}&outputs=waveform_residual,signed_spectral_delta,relational_metrics`). A second WS opening with the same `lease_id` (reconnect race) supersedes/closes the older WS without double-counting the lease. When external + dependent internal leases on a resource drop to `0`, the resource tears down recursively while live `AcquisitionService` continues untouched.

#### 4.4 Resident GPU Leases, Bounded DSP Admission & Separated Ingest/Render Lifecycle (`C2-D`, `C2-E`, `C3-D`, `F05`, `F08`)

- **Frontend Resident GPU Lease Pool (`frontend/src/visualization/gpu-budget.ts`):** Acquires `gpuContextsRequired` **before** `mount()` creates any `<canvas>` WebGL context; failed/aborted mounts release in `finally`. `suspended_hidden` stops `render()` ticks while keeping the WebGL context resident (and counted); `evicted_budget` calls `dispose()` + `WEBGL_lose_context?.loseContext()` and releases the GPU lease while keeping pane config for remount + warmup on **Activate**.
- **Backend Bounded DSP Admission (`backend/visualization/worker_pool.py`):** Each `TransformInstance` owns a bounded admission mailbox (`max_pending = 4` batches) + `1 in-flight` FIFO lock + global cap (`max_global_pending = 32`) + `(processorEpoch, dependencyEpochs)`. Overflow drops oldest queued batch, increments `processorDropCount`, bumps `processorEpoch`, and queues a `"viz_queue_drop"` reset. Obsolete worker completions are discarded on the event loop without pretending to kill running C/SciPy threads.
- **Separated Unique-Sample Ingestion vs. Render Ticks (`C3-D` — Zero Sample Duplication!):**
  - **`ingest(event: DataIngestEvent)`** runs **EXACTLY ONCE per arriving validated `data`/`status` envelope** (never per RAF tick!). Delivering 256 samples as four 64-sample batches over 60 RAF ticks invokes `ingest()` **4 times** (appending exactly 256 unique samples to the ring buffer — zero duplication!) while `render()` may run up to **60 times**.
  - **`render(tick: RenderTickState)`** runs on `InstanceManager`'s single host RAF loop throttled to `maxFps` ONLY when `active && !tick.paused`:
    - *Between batches (`!hasNewDataSinceLastRender`, `!isStaleInput`):* Scientific renderers (`01`, `03`–`06`) skip redundant GPU redraws unless dirty; `02 Butterchurn` draws smoothly at `maxFps` using the current 1,024-byte ring buffer and `elapsedTime = Math.max(1e-4, tick.hostDeltaSec)` (single speed-conversion rule: backend already paces replay delivery, so frontend NEVER multiplies by `speed` again!).
    - *Stale live input (`isStaleInput === true`, `> 5.0 s` without new EEG):* Displays stale-input badge, invents zero samples, and stops advancing `02 Butterchurn` `visualizer.render()`.
    - *Paused (`tick.paused === true`):* Backend stops replay batches (`0` `ingest()` calls) and host stops `render()` ticks (`0` Butterchurn `visualizer.render()` calls — avoiding `if (elapsedTime)` wall-clock fallback!).
    - *Hidden resident pane (`suspended_hidden`):* Host stops `render()` ticks (`0` GPU draws), **while `ingest()` continues appending unique arriving batches into bounded ring buffers** so returning to the tab shows up-to-date continuous data with zero duplicated samples and zero re-warmup delay (`evicted_budget` stops both `ingest()` and `render()` and warms up fresh upon re-activation).
  - Synchronous resource-free `createInstance(init)` + cancellable `mount(container, signal)` + `onBindingsChange(meta, paneBindingRevision)` + scoped `reset(ResetEvent)`.

#### 4.5 Logical Saved Experiments, Validation, Reconstruction & Duplication (`C2-G`, `F07`)

- **Chosen storage owner:** Local SQLite table `visualization_experiments` in `MUSEBOARD_DB` (`backend/visualization/experiment_store.py`, matching `CaptureStore` atomic transactions, auto-isolated in temp test DBs, **zero raw EEG samples**).
- **Logical Graph Schema (`ExperimentSpec`, `experimentSchemaVersion: 1`) — Zero Persisted Runtime Handles:**
  - Persists ONLY stable experiment-scoped `logicalId`s: `logicalSources` (`live` | `capture` + `captureId`, range bounds, `markerRangeId`, `markerRevisionSnapshot`), `logicalPlaybackGroups` (`logicalGroupId`, `loop`, `speed`, `members[]` with `memberOffsetSec` and optional `syncAnchorMarkerId`/`Revision`), `logicalTransforms` (`logicalTransformId`, `transformId`, `transformVersion`, `params`, `inputRefs` with `projection: ChannelProjectionSpec`), `panes` (`paneId`, `pluginId`, `pluginVersion`, `configSchemaVersion`, `pluginConfig`, `presetId?`, `userSlotRefs` with `projection: ChannelProjectionSpec`, `localPlayback`), and `layout` (Dockview layout).
- **Load Reconstruction & Validation:**
  - Before allocating any runtime lease on load: check `experimentSchemaVersion` (newer unknown version → read-only banner + JSON export, `409` on overwrite), validate DAG acyclicity & ref integrity, and resolve captures/plugins.
  - Missing `captureId` or removed `pluginId` → render `PlaceholderPane` for that pane only (skipping invalid backend allocations; offering **"Rebind Source..."** or **"Switch Renderer"**) while reconstructing fresh runtime `PlaybackGroup`s, `PlaybackInstance`s, `TransformInstance`s, and `lease_id`s for all valid panes!
- **Duplicate & Vary Semantics:**
  - **Duplicate Experiment (`POST /api/visualization/experiments/{id}/duplicate`):** Remaps all internal `logicalId`s/`paneId`s consistently while preserving internal group/transform sharing topology and `captureId` links — completely isolated from the original experiment.
  - **Duplicate Single Pane:** Creates new `paneId` + cloned config/preset; defaults to an independent `PlaybackInstance` at current cursor (with opt-in **"Keep linked in PlaybackGroup"** if source pane is grouped).

#### 4.6 Honest Capture Seek & Marker Overlay Side-Channel (`C2-H`)

- **Honest Capture Seek (`backend/capture/store.py` & `writer.py`):**
  - Existing `sample_blocks` (`INDEX_BLOCK_SIZE = 256` rows) is keyed on host-relative `elapsed_seconds` (`monotonic() - origin`) with `PRIMARY KEY(capture_id, byte_offset)` and secondary index `blocks_time ON sample_blocks(capture_id, end_seconds)`. Existing `block_before()` filters on `start_seconds <= ? ORDER BY byte_offset DESC LIMIT 1`, which does not get an `O(log B)` index seek from `blocks_time`, and active/interrupted captures may have an unindexed tail.
  - **Plan:** Use `block_before()` as host-elapsed-time sparse block assistance with safe unindexed-tail scanning, AND add a non-breaking additive index `CREATE INDEX IF NOT EXISTS blocks_start ON sample_blocks(capture_id, start_seconds, byte_offset)` (tested via `EXPLAIN QUERY PLAN` + unindexed-tail fixture in Phase 1) rather than overclaiming current complexity.
- **Marker Overlay Side-Channel (`frontend/src/visualization/marker-channel.ts`):**
  - Reuses existing `GET /api/captures/{capture_id}/markers` (`list_capture_markers`), `POST /api/captures/{capture_id}/markers` (`add_capture_marker`), and `PATCH /api/captures/{capture_id}/markers/{marker_id}` (`edit_capture_marker`) in `backend/capture/api.py` (never duplicating marker routes or embedding raw EEG in manifests).
  - Maps marker `at_seconds` (host-relative) through active `[rangeStartSec, rangeEndSec]` and confirmed `sync_offset_us`, tracks `revision` drift against saved `ExperimentSpec` snapshots, and pushes `MarkerOverlayItem[]` into `instance.onMarkersChange?(markers)`.

---

### 5. Module Ownership & Strict Dependency Boundaries

```text
backend/visualization/
├── __init__.py             # Feature flag (MUSEBOARD_ENABLE_VISUALIZATION) & package provenance
├── contracts.py            # Frozen Pydantic v2 models (FiniteFloat, extra="forbid"): TimeSeriesFrame,
│                           # PsdSpectrumFrame, SignedSpectralDeltaFrame, RelationalMetricsFrame,
│                           # StreamEnvelope, ResetEvent, ExperimentSpec (logical graph)
├── registry.py             # SourceRegistry & TransformRegistry (versioned, zero central branching)
├── leases.py               # ResourceLeaseManager: single lease_id owner across REST + WS + grace window
├── event_bus.py            # Bounded non-blocking ring pub/sub; tracks vizTransportDropCount distinctly
├── worker_pool.py          # Bounded per-processor admission mailboxes (max_pending=4, 1 in-flight) +
│                           # global cap (32) + ThreadPoolExecutor + obsolete-epoch discard
├── sources.py              # LiveSourceProvider, PlaybackGroup clock + member CaptureReplayInstances
├── transforms/
│   ├── welch_psd.py        # Per-channel Welch PSD (0.5-100 Hz) + explicit waveform_mix_mean vs spectral_power_mean
│   ├── delta_baseline.py   # Off-loop selected-range Welch-mean baseline loader + canonical BaselineCacheKey LRU cache
│   └── delta.py            # DualDeltaTransform: waveform_residual, signed_spectral_delta (incl. baseline policy),
│                           # relational_metrics (shared-clock gate, coordinate pairing, maxSkewSamples=64)
├── sync_anchors.py         # Off-loop AF7+AF8 blink-pulse detector + offset/drift calculator
├── experiment_store.py     # SQLite visualization_experiments (logical graph) + DAG validator + JSON export/import
├── workbench_bridge.py     # ExternalWorkbenchBridge protocol (clean seam for future LSL/WS/export)
└── api.py                  # FastAPI router (mounted only when enabled); stable operation_ids

frontend/src/
├── api.ts                  # SINGLE source of truth for ALL /api/visualization/* & /api/captures/*/markers calls
└── visualization/
    ├── contracts.ts        # Strict self-contained engine-independent TS contracts (zero `any`)
    ├── decode.ts           # Runtime validator for StreamEnvelope, TypedSignalFrame & ExperimentSpec
    ├── math/scaling.ts     # Pure math helpers (fixed linear scale, clamped symlog, clip counters)
    ├── transform-binder.ts # Executes descriptor.resolveSubscriptions() -> leases, SharingKey reuse & teardown
    ├── stream-manager.ts   # Lease-bound WS client, scoped streamEpoch filtering, client-side projection, ResetEvent dispatch
    ├── playback-manager.ts # Independent PlaybackInstance & PlaybackGroup coordinator
    ├── marker-channel.ts   # MarkerOverlayChannel reusing GET /api/captures/{id}/markers
    ├── gpu-budget.ts       # GpuContextLeasePool (resident WebGL cap, suspended_hidden vs evicted_budget)
    ├── registry.ts         # Lazy-loaded VisualizationPluginDescriptor registry
    ├── instance-manager.ts # Multi-pane lifecycle FSM, AbortSignal, single-speed RenderClock, pause gating
    ├── components/
    │   ├── VisualizationWorkspace.tsx # Dockview workspace host, Add/Duplicate Pane, ExperimentBar
    │   ├── PaneHeader.tsx             # Renderer/Preset picker (incl. None Raw), ⓘ, Duplicate, Close
    │   ├── MappingInfoPopover.tsx     # Hover + click ⓘ: strictly 1 line per item; RED caveats
    │   ├── InputControls.tsx          # Quick-cycle ↻ / Multi-slot pickers + ⇄ + waveform_mix vs power_mean
    │   ├── PlaybackLoopBar.tsx        # Live/Capture picker, Independent vs PlaybackGroup, Play/Pause/Loop/Scrub
    │   ├── SettingsDrawer.tsx         # Pure generic schema renderer over descriptor.configFields + read-only capabilities
    │   ├── ExperimentBar.tsx          # Save / Load / Duplicate & Vary / Export JSON / Import JSON
    │   ├── PaneErrorBoundary.tsx      # Per-pane fault isolation + Reload / Switch to Raw recovery
    │   └── PlaceholderPane.tsx        # Recoverable placeholder for missing recording or removed plugin
    └── plugins/
        ├── raw-stream/                # 01: None (Raw Stream) (`gpuContextsRequired: 0`)
        ├── butterchurn/               # 02: Stock butterchurn@2.6.7 + local 1024-byte adapter.ts (`supportsSeed: false`)
        └── scientific/                # 03 Waveform, 04 Spectrogram, 05 PSD & 5-Band, 06 Dual Delta
```

**Dependency invariants:**
- `backend/acquisition/service.py` accepts **one optional callback** wrapped in `try/except Exception` performing only non-blocking `put_nowait`; `backend/acquisition/` never imports `backend/visualization/`.
- `backend/visualization/sources.py` reads captures strictly via `backend/capture/samples.py` and `backend/capture/store.py` public functions; never mutates capture/marker rows or NDJSON files.
- `frontend/src/visualization/*` **never** calls `fetch()` or `new WebSocket()` directly — every call goes through `frontend/src/api.ts`.

---

### 6. Backend API Operations & Error Rules

| `operation_id` | Route | What It Does |
| :--- | :--- | :--- |
| `get_visualization_status` | `GET /api/visualization/status` | Enabled flag, live run availability, saved capture count, registered source/transform versions |
| `list_visualization_sources` | `GET /api/visualization/sources` | Lists Live EEG (if active), saved captures + marker ranges, active playback groups, and active reusable transform outputs |
| `list_visualization_transforms` | `GET /api/visualization/transforms` | Lists registered `TransformDefinition` schemas, versions, and output kinds |
| `acquire_stream_lease` | `POST /api/visualization/leases` | Acquires an independent consumer `lease_id` on any existing output (Live EEG, Replay, or Derived Transform) (`{client_id, pane_id, subscription_key, acquisition_token, stream_output_key, output_id, projection}`) → validates selection & returns `{lease_id, stream_output_key, output_id, stream_epoch, initial_slot_state}` (`C3-B`, `C4-A`) |
| `create_replay_session` | `POST /api/visualization/replay` | Creates an independent `PlaybackInstance` or joins/creates a `PlaybackGroup` (`{client_id, pane_id, subscription_key, acquisition_token, capture_id, group_id?, member_offset_sec?, start_seconds, end_seconds, loop, speed}`) → returns `{playback_id, group_id?, stream_output_key, stream_epoch, lease_id}` |
| `update_replay_session` | `PATCH /api/visualization/replay/{playback_or_group_id}` | Controls `{action: "play"\|"pause"\|"seek"\|"restart"\|"unlink", at_seconds, loop, speed}` → bumps `stream_epoch` on seek/restart |
| `create_transform_instance` | `POST /api/visualization/transforms/instances` | Acquires/shares a registered transform (`welch_psd`, `dual_delta`, etc.) by canonical `SharingKey` (`{client_id, pane_id, subscription_key, acquisition_token, transform_id, transform_version, input_bindings_with_projections, params}`) → returns `{instance_key, stream_output_key, output_ids, stream_epoch, lease_id}` |
| `release_visualization_lease` | `DELETE /api/visualization/leases/{lease_id}` | **Idempotent (`204`)** single-owner lease release across direct outputs, replay instances, groups, and transforms; tears down resources when active leases drop to `0` |
| `detect_blink_sync_candidates` | `POST /api/visualization/captures/{capture_id}/sync-candidates` | Runs off-loop `AF7`+`AF8` blink detector returning candidate timestamps for human confirmation |
| `list_visualization_experiments` | `GET /api/visualization/experiments` | Lists saved versioned experiments (metadata only; zero raw EEG) |
| `create_visualization_experiment` | `POST /api/visualization/experiments` | Validates logical graph (schema version, DAG acyclicity, projections, finite params) and saves `ExperimentSpec` (`experimentSchemaVersion: 1`) |
| `get_visualization_experiment` | `GET /api/visualization/experiments/{experiment_id}` | Loads saved logical `ExperimentSpec` + flags missing captures, missing plugins, or marker-revision drift |
| `update_visualization_experiment` | `PUT /api/visualization/experiments/{experiment_id}` | Updates an existing experiment (rejects overwriting unknown newer `experimentSchemaVersion` with `409`) |
| `duplicate_visualization_experiment` | `POST /api/visualization/experiments/{experiment_id}/duplicate` | Clones logical experiment with consistently remapped `logicalId`s/`paneId`s (preserving internal sharing topology) |
| `export_visualization_experiment` | `GET /api/visualization/experiments/{experiment_id}/export` | Downloads portable versioned JSON manifest (zero raw EEG values, zero runtime handles) |
| `import_visualization_experiment` | `POST /api/visualization/experiments/import` | Validates imported JSON manifest (schema version, DAG, finite params, zero EEG payloads) and creates a new experiment |
| `delete_visualization_experiment` | `DELETE /api/visualization/experiments/{experiment_id}` | Deletes a saved experiment manifest without touching recordings |
| `stream_visualization_output` | `WS /api/visualization/ws/{stream_output_key}?lease_id=<id>&outputs=<csv>` | Binds to & refreshes existing `lease_id` (superseding prior WS on reconnect without double-counting); multiplexes requested `outputs`; sends initial `status`/`reset` at `stream_epoch` before `data`; isolates slow-WS `subscriberDropCount` (`C3-B`, `C3-C`) |

*(Existing capture marker endpoints `GET/POST /api/captures/{capture_id}/markers` and `PATCH /api/captures/{capture_id}/markers/{marker_id}` are reused unchanged for marker overlays and blink-sync anchor persistence.)*

**Enforced Backend Error Rules:**
- `MUSEBOARD_ENABLE_VISUALIZATION=0` → visualization routes not mounted (`404`).
- Unknown `capture_id`, `playback_or_group_id`, `experiment_id`, or `stream_output_key` → `404`; `DELETE /api/visualization/leases/{lease_id}` is always idempotent (`204`).
- Invalid parameters (`speed <= 0` or `> 4.0`, `end_seconds <= start_seconds`, seeking beyond duration, `threshold_uv <= 0`, unknown channel/transform ID, incompatible slot kinds/rates, cyclic transform graph, non-finite floats, invalid `lease_id` on WS) → `422` (or WS close `4404`/`4422`).
- `detect_blink_sync_candidates` on 0-sample capture → `409`; overwriting unsupported newer `experimentSchemaVersion` → `409`; reusing an `acquisition_token` with a different canonical payload (`acquisition_token_payload_mismatch`) or after release (`acquisition_token_released`) → `409` (`C4-A`).

---

## Phased Implementation Plan & Behavioral Acceptance Gates (`F10–F13`, `C2-A`–`C2-H`)

> **Status scope:** Phases 0–4 are accepted (Cycles 008, 012 & 021; `F01–F25` resolved); Phase 5 has `F26–F32` and `C26-B` resolved (Cycles 023–028), with `F33` (`partially_resolved` / `C28-C`) and `F34` (`open` / `C28-A`/`C28-B`) remediated and awaiting independent Codex Cycle 029 verification (Phase 5 not yet accepted); Phase 6 remains **pending** (`partially_verified` in Cycles 022–028 — original live 4-pane acceptance criterion unmet `[ ]`; `N13`/`N14`/`N17` remain open).

### Phase 0: Opening Runtime Smoke, Bundling & Target-GPU Budget Gate

*Executed `2026-11-30` under explicit Phase 0 + `F12-A` user authorization (`F11`, `F12-A`, `F13` completed and accepted in Codex Cycle 008).* Source pinning (`butterchurn@2.6.7` @ `d90f271be02969d8f16a3ed6b6960c971da6eff9`), 1,024-byte buffers, `if (elapsedTime)` wall-clock fallback, and unseeded `Math.random()` remain source-verified (`C2-F`):

- [x] Install pinned `butterchurn@2.6.7` (verified `sha512-BJiRA8L0L2+84uoG2SSfkp0kclBuN+vQKf217pK7pMlwEO2ZEg3MtO2/o+l8Qpr8Nbejg8tmL1ZHD1jmhiaaqg==`), `butterchurn-presets@2.4.7`, `dockview-react@8.9.0`, and `webgl-plot@1.1.2`; pass `npm run check:all && npm run build` under Vite `8.3.1` + React `19.3.0` + TypeScript `6.0.3` *(isolated outside-repo smoke app importing all 4 packages passed strict `tsc` with zero `any` + `vite build --configLoader native` in `421 ms` with zero config-loader warnings; combined **eager** bundle `1,533.58 kB` / `346.89 kB` gzip — lazy dynamic `import()` splitting for Butterchurn is NOT yet tested in Phase 0 and remains a Phase 4 gate; `webgl-plot@1.1.2` uses v1.1 `newThinLinePlotter` / `WebglLinePlot` API; transitive `babel-runtime@6.26.0` / `core-js@2.6.12` enters via `butterchurn-presets@2.4.7` with zero new `npm audit` findings)*
- [x] Run Chromium WebGL2 smoke for `butterchurn@2.6.7` Option A (`F11`; `Chromium 149.0.7827.55`, Playwright `1.61.0`, SwiftShader, strict nonzero-exit runner with proven failing negative control `--fail-control` exiting `1` on `pauseRenderCalls_zero` & `pauseScreenshotIdentical`): `createVisualizer(null, canvas, opts)` + `1,024`-byte mono/L/R buffers (`128` warmup padding, zero `AudioContext`/`AudioWorkletNode`, `19,200` non-zero pixels); real `#bc-main` Butterchurn composited pause (`0` `render()` calls across `250 ms`, byte-identical nonblank screenshots) & 10-frame resume (`19,200` non-zero pixels, changed screenshot); context-loss recovery proving fresh-canvas recreation (`recreateAfterRestoreOk: true`, `19,200` pixels, `124,192`-byte screenshot; direct `visualizer.render()` on the old restored instance silently rendered `0` pixels); `dockview-react@8.9.0` visibility events `[false, true]`; and `webgl-plot@1.1.2` (`newThinLinePlotter`) `672` non-zero pixels with `0` console/page errors *(`if (elapsedTime)` wall-clock fallback remains source-verified per `C2-F`)*
- [x] **Calibrated (`F12-A`) — Measure & calibrate resident WebGL2 context budget on the target hardware GPU (`macOS 12.7.6` Build `21H1320`, Intel `x86_64`):**
  - *Headed hardware-GPU evidence (Playwright `1.61.0` / Chromium `149.0.7827.55` `headless: false`, real hardware renderer `UNMASKED_RENDERER_WEBGL = "ANGLE (Intel Inc., Intel Iris Pro OpenGL Engine, OpenGL 4.1)"`, `isSoftwareRenderer: false`, viewport `1280×800`, `devicePixelRatio: 1`, canvas `320×240`, preset `$$$ Royal - Mashup (220)`, `15` warmup + `60` sampled frames, `0` console/page errors, all active panes verified `19,200` non-zero pixels):*
    - **Hard resident ceiling & manual eviction:** Chromium hard per-page cap = **`16`** resident WebGL2 contexts (`firstUnexpectedEvictionAt: 17`, `activeCountAtEnd: 16`); **`10` hide/evict/reactivate cycles at `cap = 6`** using `WEBGL_lose_context` achieved `manualEvictionCycleOk: true` (`0` unexpected evictions, all reactivated panes rendered non-zero pixels).
    - **Resident vs. actively drawing separation (`rAF` deltas reported as scheduling/cadence evidence, NOT literal display scanout timestamps; `gl.finish()` fences measure completed work):**
      - `2` resident / `2` active: completed work `11.26 / 13.3 / 13.5 ms` (mean/p95/p99), rAF scheduling cadence `16.66 / 17.5 / 17.7 ms` (**`60.0 FPS`**) — **meets `60 FPS` (`≤ 16.67 ms` p95)**.
      - `6` resident / `2` active (`4` `suspended_hidden`): completed work **`11.46 / 12.8 / 13.3 ms`**, rAF cadence **`16.65 / 17.4 / 17.7 ms` (`60.1 FPS`)** — `suspended_hidden` resident contexts add negligible frame-time overhead!
      - `8` resident / `2` active (`6` `suspended_hidden`): completed work **`11.31 / 13.1 / 13.3 ms`**, rAF cadence **`16.68 / 17.6 / 17.7 ms` (`60.0 FPS`)**.
      - `4` resident / `4` active: completed work `19.17 / 19.6 / 21.3 ms`, rAF cadence `19.16 / 33.6 / 33.9 ms` (`52.2 FPS`).
      - `6` resident / `6` active: completed work `28.43 / 29.0 / 31.8 ms`, rAF cadence `28.33 / 34.0 / 34.3 ms` (**`35.3 FPS`**) — **meets `30 FPS` (`≤ 33.33 ms` completed-work p95), does NOT sustain `60 FPS`**.
      - `8` resident / `8` active: completed work `38.19 / 40.0 / 43.8 ms`, rAF cadence `38.07 / 50.3 / 50.9 ms` (`26.3 FPS`, below `30 FPS`).
    - **Calibrated policy:** Set configurable default **`maxResidentWebGLContexts = 6`** (10-context safety margin under the 16-context ceiling, `0` unexpected evictions, full `60 FPS` cadence with `2` active Butterchurn panes + `4` `suspended_hidden`, and `> 30 FPS` even if all `6` heavy Butterchurn panes draw simultaneously at `320×240` `DPR 1`; recommend per-pane `maxFps: 30` when running `4–6` simultaneous active Butterchurn panes; note larger Retina `DPR 2` panes or heavier presets scale GPU cost upward). *(Headless SwiftShader comparison preserved in `ANTIGRAVITY-DESIGN-RESPONSES.md`: same `16`-context cap / first eviction at `17`, slower `gl.finish()` timings `9.33–45.92 ms` mean.)*

### Phase 1: Backend Contracts, Registries, Leases, Bounded Worker Pool, Replay & Experiment Store

Build `backend/visualization/` (`contracts.py`, `registry.py`, `leases.py`, `event_bus.py`, `worker_pool.py`, `sources.py`, `transforms/welch_psd.py`, `experiment_store.py`, `api.py`), additive `blocks_start` seek index in `backend/capture/store.py`, and the single non-blocking `try/except` hook in `backend/acquisition/service.py`.

- [x] `uv run pytest backend/tests/visualization/test_contracts_batching_and_isolation.py` passes (`C2-B`, `C2-D`, `C2-E`):
  - Validates strict `FiniteFloat` rejection of `NaN`/`Infinity` and `StreamEnvelope` (`data`/`status`/`reset`/`end`) decoding
  - Proves batch boundaries (`≤ 64` samples) never alter numerical/marker timing and a discontinuity inside an input stream splits the batch immediately before the break, preserving exact original per-sample coordinates (`C2-B`)
  - Proves `AcquisitionService._observe` catches visualization exceptions without blocking acquisition, and a saturated DSP worker cannot accumulate unbounded pending jobs (`max_pending = 4` / `max_global_pending = 32`), cannot reorder a stateful processor (`1 in-flight`), and discards obsolete results after seek/close epoch bumps (`C2-D`, `C2-E`)
- [x] `uv run pytest backend/tests/visualization/test_registries_leases_and_groups.py` passes (`C2-A`, `C2-C`, `C3-A`, `C3-B`, `C3-C`, `C4-A`):
  - Registers a fixture `SourceProvider` and custom `TransformDefinition` using the documented protocols with zero edits to orchestration/API (`C3-A`)
  - Proves `POST /api/visualization/leases` acquires a live Raw consumer lease without constructing a Welch transform, and allows a second pane to attach directly to an existing derived delta output so it survives its creator pane closing and tears down cleanly when the last lease releases while acquisition continues (`C3-B`)
  - Proves 4-tuple `(client_id, pane_id, subscription_key, acquisition_token)` retry/conflict/tombstone rules (`C4-A`): identical-payload retry returns the same `lease_id`, changed-payload reuse of the same `acquisition_token` returns `409` (`acquisition_token_payload_mismatch`), retrying a released `acquisition_token` returns `409` (`acquisition_token_released`), and Welch `256 → 512` replacement acquires a new `SharingKey` lease while a second pane retaining Welch `256` stays valid; closing all consumers drives leases/dependencies to `0` while acquisition continues
  - Proves unequal valid epochs coexist (Live `0`, Replay `3`, Processor `1`), reset-before-data handshake holds on reconnect, and ONE slow WS subscriber receives isolated `scope: "subscriber_ws"` drop notices without bumping upstream `streamEpoch` or affecting healthy sibling WS subscribers (`C3-C`)
  - Proves two **different** captures share a `PlaybackGroup` clock without sharing a file reader, seek affects only intended group members, and `CaptureStore` seek handles both `blocks_start` index and unindexed recording tails (`C2-C`, `C2-H`)
- [x] `uv run pytest backend/tests/visualization/test_welch_channel_mix.py` passes (`C2-B`, `C3-A`, `F02`, `F08`):
  - Synthetic `10 Hz + 20 Hz` 256 Hz EEG recovers peaks within `±0.5 Hz`; `4×` unclipped float amplitude yields `16×` PSD power (`rtol = 1e-12`); flat/warming-up/gapped windows emit `null` + status without `NaN`
  - Proves canonical `SharingKey` and `BaselineCacheKey`: two Welch requests differing ONLY in `channels`/`aggregationKind` or spectral parameters (`window_samples`/`hop_samples`/`detrend`/`version`) do NOT share; identical requests DO share; presentation-only changes do NOT duplicate processors (`C3-A`)
  - Two opposite-phase channels explicitly prove `waveform_mix_mean` (`PSD(mean(channels)) ≈ 0`) differs from `spectral_power_mean` (`mean(PSD(channels)) > 0`) with distinct provenance (`C2-B`)
- [x] `uv run pytest backend/tests/visualization/test_experiment_store.py` passes (`C2-G`):
  - CRUD, Duplicate Experiment (consistent logical ID remapping preserving internal sharing), JSON Export (`GET .../export`) & Import (`POST .../import`), cyclic-DAG rejection (`422`), newer-schema overwrite rejection (`409`), zero raw EEG stored, and `data/museboard.sqlite` mtime unchanged
- [x] OpenAPI schema test + `MUSEBOARD_ENABLE_VISUALIZATION=0` (`404` on viz routes, existing acquisition/capture tests unaffected) pass
- [x] Fresh-subagent code review completed; `npm run check:all` passes (`≥ 80%` Python coverage)

### Phase 2: Frontend API Client, Decoder, `TransformBinder`, Lease Hub, Marker Channel & Resident GPU Pool

Centralize HTTP/WS calls in `frontend/src/api.ts`; add `contracts.ts`, `decode.ts`, `math/scaling.ts`, `transform-binder.ts`, `stream-manager.ts`, `playback-manager.ts`, `marker-channel.ts`, `gpu-budget.ts`, `registry.ts`, and `instance-manager.ts`.

- [x] `vitest` covers `decode.ts` & `math/scaling.ts`: all 4 `TypedSignalFrame` kinds + `StreamEnvelope` (`data`/`status`/`reset`/`end`), rejection of `NaN`/`Infinity`, exact `4×` unclipped float linear scale, `±1 LSB` 8-bit quantization bound, and clamped `symlog` clipping above `ΔP_max` (`C2-B`)
- [x] `vitest` covers `transform-binder.ts`, `stream-manager.ts`, `playback-manager.ts`, and `marker-channel.ts` (`C2-A`, `C2-E`, `C2-H`, `C3-A`, `C3-B`, `C3-C`, `C4-A`):
  - Declarative `resolveSubscriptions` starting from zero active transforms for Live → Raw (`POST /leases`, zero Welch), Live → Spectrogram, two sources → Dual Delta (all 5 `deliverySlots`), and derived residual → another renderer
  - **Rapid source-switch & Welch replacement race test (`C4-A`):** in one open pane, switch `slot:traceA` `Live A → Replay B → Live A` and change Welch `256 → 512` with interleaved true retries and out-of-order `POST` completions; assert final binding/processor matches latest choice, each true retry has one lease, stale out-of-order responses release their own leases without attaching or deleting the active lease, unchanged `slot:traceB` is uninterrupted, a second pane retaining the old derived output stays valid, presentation-only edits trigger zero backend calls, and closing last consumers drives visualization leases to `0` while acquisition continues
  - **Stereo channel-projection test (`C3-A`, `C4-A`):** bind `left = live.AF7` and `right = live.AF8` on the same live stream, switch ONLY `left` to `TP9`, and verify client-side projection delivers `TP9` while reusing the existing backend direct lease, `onBindingsChange` updates `describeMapping()`, slot-scoped `ResetEvent` flushes only `left`, and `right` (`AF8`) continues uninterrupted
  - **Unequal-epoch & drop-isolation test (`C3-C`):** independent slots at unequal valid `streamEpoch` values (`0` and `3`), common top-level `envelope.streamEpoch` decoding across `data`/`status`/`reset`/`end`, and subscriber-local drop isolation
  - Single speed-conversion rule (no double multiplication) and `MarkerOverlayChannel` mapping existing `GET /api/captures/{id}/markers` through range bounds and `sync_offset_us`
- [x] `vitest` covers `gpu-budget.ts` & `instance-manager.ts` (`C2-D`, `C2-E`, `C3-D`):
  - Resident-context lease acquired before `mount()`, `suspended_hidden` (resident, `render()` stopped, `ingest()` continues updating bounded rings) vs `evicted_budget` (`dispose()` + `WEBGL_lose_context`), repeatedly opening/hiding/activating more panes than `maxResidentWebGLContexts` never exceeds resident limit, close during `mount(AbortSignal)`, seek `A → B → A` via scoped `reset(ResetEvent)`, idempotent `dispose()`, and `webglcontextlost`/`restored`
  - **Unique-sample ingest vs. render-tick test (`C3-D`):** deliver `256` samples as four `64`-sample batches across `60` RAF render ticks; assert the ingest ring contains **exactly `256` unique samples** (zero duplication), render cadence remains smooth, pause adds neither samples nor engine steps, stale live input (`> 5 s`) adds no samples and stops Butterchurn stepping, and hide/show (`suspended_hidden`) causes zero duplicated samples
- [x] Boundary checks pass: `0` direct `fetch(` / `new WebSocket(` calls in non-test `frontend/src/visualization/`, `0` TypeScript `AnyKeyword` AST nodes in non-test `frontend/src/visualization/` *(note: a literal `\bany\b` text grep matches harmless comments and valid domain strings such as `channelArity: "any"`; do not rename valid domain strings)*, `0` matches for `winamp` (case-insensitive) in `backend/` and `frontend/src/`
- [x] Fresh-subagent code review completed; `npm run check:all && npm run build` passes (`≥ 80%` frontend coverage)

### Phase 3: Multi-Pane Workspace, Generic `SettingsDrawer`, Logical Saved Experiments & Plugins 01, 03, 04, 05

Build Dockview host, `PaneHeader`, `MappingInfoPopover` (`ⓘ`), `InputControls`, `PlaybackLoopBar`, schema-driven `SettingsDrawer`, `ExperimentBar`, `PaneErrorBoundary`, `PlaceholderPane`, plus Plugins `01` (`raw-stream`), `03` (`scientific-waveform`), `04` (`scientific-spectrogram`), and `05` (`scientific-psd-bands`).

- [x] `vitest` covers **extensibility & generic settings (`C2-A`)**: registers a fixture plugin with one custom editable setting (`windowMs`) via `registry.ts` only — editable and validated in `SettingsDrawer` with zero workspace/drawer edits
- [x] `vitest` & `pytest` cover **logical experiment save/stop/reopen/duplicate (`C2-G`, `F16` / `C10-A` / `C11-A`–`C11-C` — accepted in Codex Cycle 012)**: save experiment (preserving replay source bounds, distinct same-capture identities, ungrouped derived-source `loop`/`speed`, logical playback groups, member offsets, and exact transform DAG/params), tear down all runtime handles/leases/backend state, reopen reconstructing fresh runtime leases/groups/keys on both raw-only and derived loads (isolating repeated loads/duplicates from existing groups), reconcile changed `startSeconds`/`endSeconds`/`memberOffsetSec` when `paneId` and `captureId` stay the same, verify backend coordinates + numerical PSD + sibling isolation + zero-lease cleanup, offline resave, plus unsupported-version banner and `PlaceholderPane` recovery for missing capture or removed plugin
- [x] `vitest` covers **accepted `UD-01a` truthful UI & `ⓘ` popover**: zero custom dynamic-norm/smoothing/onset toggles in v1, strictly 1 concise line per item, RED caveats, `waveform_mix_mean` vs `spectral_power_mean` disclosure, and `IncompatibleInputError` banner
- [x] Playwright `e2e/visualization.spec.ts` passes against isolated backend + synthetic capture: opens `01 None (Raw)` + `03 Waveform` + `04 Spectrogram` + `05 PSD & 5-Band` simultaneously, runs independent cursors and linked `PlaybackGroup`, switches a pane across live/replay/derived outputs, tests hidden tab vs GPU budget eviction/reactivation, saves/reloads/duplicates an experiment — **0 unexpected console/page errors**
- [x] Fresh-subagent code review completed; `npm run check:all && npm run build && npm run e2e` passes

### Phase 4: `Butterchurn` Exploratory Engine & Preset Cycling (Plugin 02)

Integrate stock `butterchurn@2.6.7` + `butterchurn-presets@2.4.7` using plugin-local `plugins/butterchurn/adapter.ts` (`1,024`-byte buffers, `128` warmup padding, pause stops `render()`, `supportsSeed: false`, read-only engine-internal AGC/FFT/unseeded disclosures).

- [x] `vitest` covers `ButterchurnPlugin` (`C2-D`, `C2-E`, `C2-F`, `F11`, `F13`, `F23–F25`, `UD-02` / `C16-A`–`C20-A` — accepted in Codex Cycle 021): 2 isolated instances with independent presets/configs/replay cursors, host-owned preset persistence across settings edits/save/reopen/duplicate/eviction (`F23`), independently selectable/swappable left/right slots with per-input UI window controls, same-capture overlap synchronization & disjoint rejection, pane-owned derived sync & multi-branch validation, authoritative primary transport coordinate (`A15/B40 → A16/B41`), reachable full `ⓘ` marker/tag/lineage details, pass-scoped early replay ownership claim across overlapping sync passes (`C19-A`/`C20-A`), direct-lease reuse and all-slot experiment persistence (`F24`/`UD-02`), full `1,024`-byte mono/L/R buffer population (`128`-padded during warmup/reset/ended/gapped), **paused/stale renderer invokes `visualizer.render()` zero times — including across pane resizes via the frozen 2D snapshot overlay with deferred `setRendererSize` on resume**, mid-import `AbortSignal` mount cancel, `evicted_budget` disposal + remount, **`webglcontextlost`/`restored` recovery explicitly releasing the old restored WebGL context before fresh-canvas + `createVisualizer` + `loadPreset` recreation (`F25`)**, `SettingsDrawer` showing read-only stock-engine disclosures (zero fake AGC/seed controls), concise RED `ⓘ` caveats, and verified lazy dynamic `import()` code-splitting keeping the main bundle free of the `~1.5 MB` preset payload
- [x] Playwright `e2e/visualization.spec.ts` runs 2 independent `Butterchurn` instances alongside `04 Spectrogram` and `01 None (Raw)` (verifying nonblank Butterchurn pixels, `F23` preset persistence, `F24` left/right channel selection & swap, and `F25` real-browser `webglcontextlost`/`restored` fresh-canvas recovery with post-restoration snapshot pixel verification within the WebGL context cap), plus a dedicated **fault-isolation scenario** that injects a deliberate plugin exception in one pane and asserts (a) the specific expected boundary error is caught and rendered in `PaneErrorBoundary`, (b) sibling panes and acquisition continue cleanly, and (c) **0 unexpected console/page errors** occur outside the asserted fault-injection boundary (`C2-H` — accepted in Codex Cycle 021)
- [x] Fresh-subagent code review completed (all 7 review findings remediated); `npm run check:all && npm run build && npm run e2e` passes

### Phase 5: Dual-Input Delta Transform & Plugin 06, Blink Sync Anchors & Workbench Bridge Seam

Implement `transforms/delta.py`, `sync_anchors.py`, `workbench_bridge.py`, and Plugin `06` (`scientific-dual-delta`), plus update [`docs/CAPABILITY-MAP.md`](../CAPABILITY-MAP.md) and [`docs/STATUS.md`](../STATUS.md).

> **User Clarification for Phase 5 Blink Detection (`2026-11-30`):** Start with an inspectable peak-based candidate detector (per MNE's bad-data/EOG peak-detection starting point) and user-confirmed markers, retaining manual anchor selection; an obvious spike stays a candidate until explicitly confirmed. When implementing Phase 5, plan a short guided, labeled capture with the user (quiet baseline periods, deliberate single blinks, a distinctive triple-blink sequence, and eye/head movement distractors to tune false positives); hardware capture requires separate authorization. Confirmed blink cues provide relative event alignment (`linked_playback_offset`), **not** a shared acquisition clock (`shared_clock`). No trained model or blink dataset is a prerequisite for Phases 1–3.

- [x] `uv run pytest backend/tests/visualization/test_delta_and_sync.py` passes (`C2-B`, `C2-C`, `F02`, `F08`):
  - Explicitly verifies **`PSD(B − A)` ≠ `PSD(B) − PSD(A)`** (distinct output IDs, kinds, units, and values on out-of-phase sines)
  - Verifies coordinate-based pairing under delayed/reordered arrival (no mispairing; skew beyond `maxSkewSamples = 64` emits `"gapped"`), exact offset sign + `appliedSampleLag` + `subSampleResidualUs`, mismatched rates → `422`, non-looping unequal lengths → `"insufficient_data"`
  - Verifies **Live-vs-Saved policy (`C2-C`)**: `waveform_residual` blocked (`"blocked_independent_streams"`), `signed_spectral_delta` works under both `fixed_range_mean` and `live_window_vs_replay_window` with distinct `inputWindowA`/`inputWindowB` coordinates
  - Verifies **hard shared-clock gate**: `coherence` & `phaseDiffRad` valid under `shared_clock` only; strictly `null` + `"blocked_independent_clocks"` on separate recordings even with confirmed blink-sync offset; `null` + `"zero_denominator"` / `"flat"` with zero `NaN`/`Infinity`; synthetic 3-blink `AF7`+`AF8` detection (`offset_us ≈ 500_000`, `409` on empty capture)
- [x] `vitest` & Playwright E2E verify Plugin `06` receives all declared `deliverySlots` (`traceA`, `traceB`, `residual`, `spectralDelta`, `relational`) through `TransformBinder`, AND verify cross-pane reuse: `signed_spectral_delta` → `04 Spectrogram` (diverging `Linear Signed`/`Clamped Symlog`, zero `NaN` on negative values) and `waveform_residual` → `02 Butterchurn` / `03 Waveform` — **0 unexpected console/page errors**
- [x] [`docs/CAPABILITY-MAP.md`](../CAPABILITY-MAP.md) and [`docs/STATUS.md`](../STATUS.md) updated with module tree, pinned upstream SHAs/integrity hashes, `ExternalWorkbenchBridge` seam, and removal order
- [x] Whole-branch fresh-subagent strict code review completed; `npm run check:all && npm run build && npm run e2e` passes

### Phase 6: Optional Authorized Live MS-03 Hardware Acceptance *(Separate from Portable Gate)*

- [ ] **Live (authorized hardware only — pending full 4-pane acceptance):** Run live MS-03 acquisition via default OpenMuse/Bleak transport with all four original panes (**`01 None Raw`**, **`02 Butterchurn`** on active WebGL2, **`04 Spectrogram`**, and **`05 PSD & 5-Band`**; `03 Waveform` optional/additional) streaming simultaneously with **visible `N13`/`N14` caveats**, zero unexpected console/page errors, and continuous acquisition/rendering while **switching, evicting, and closing** panes; record a short labeled triple-blink capture, save/reopen an experiment in `Loop ON` mode, and confirm clean session completion without unexplained BLE failure.
  - *Partial live trial evidence (`2026-12-01`, `partially_verified` in Cycles 022–023):* Under authorized MS-03 run `8fe691b769ca4a0c954d0241911a2daa` (`openmuse 0.1.8`), labeled capture `9a507a1cc7834a7cb080d9f995a3d538` (`49.80 s`, `12,680` samples, `single-blink` @ `3.82 s`, `triple-blink` @ `10.77 s`) was recorded and saved/reopened in `Loop ON` mode (`phase 6 live trial`, `e2cf2f6319334ebe9a8baa9d1a3564e4`) with `N13`/`N14`/`N17` caveats visible; off-loop `POST /api/visualization/captures/{id}/sync-candidates` kept returned candidates `confirmed: false` and no candidates were returned in `15–49.8 s`.
  - *Unmet live criteria & later run outcome:* WebGL2 was unavailable in the user's browser tab during the trial, so `02 Butterchurn` isolated via `PaneErrorBoundary` (`Cannot read properties of null (reading 'createFramebuffer')`) and simultaneous live `01 + 02 + 04 + 05` WebGL2 rendering + switching/eviction/closing continuity were **not** completed (`04 Spectrogram` used Canvas2D fallback, subsequently fixed to scale to the full pane canvas). Production run `8fe691b769ca4a0c954d0241911a2daa` was still active at `819,602` packets during the live snapshot, but later ended with `status: "failed"` at `1,005,400` packets (`ended_at: 2026-12-02T02:45:59.646902Z`); the cause is undetermined and `N13`/`N14`/`N17` remain open hardware validation gates.

---

## Clean Deprecation & Removal Contract

1. **Instant disable (zero edits):** Export `MUSEBOARD_ENABLE_VISUALIZATION=0` — backend skips mounting `backend/visualization/api.py`, `event_bus` hook, `leases`, and `worker_pool`; frontend hides the Visualization Workspace tab. Any existing `visualization_experiments` SQLite table remains inert and untouched.
2. **Deprecate one visualization plugin:** Delete `frontend/src/visualization/plugins/<plugin>/`, remove its single `registry.ts` entry, and remove its npm package if unused. Saved experiments referencing the removed plugin render via `PlaceholderPane` with a "Switch Renderer" recovery action.
3. **Full capability removal:** Delete `backend/visualization/`, `backend/tests/visualization/`, `frontend/src/visualization/`, `e2e/visualization.spec.ts`, the single optional `try/except` hook in `backend/acquisition/service.py`, the FastAPI router mount, the `App.tsx` tab mount, and the `docs/CAPABILITY-MAP.md` entry (optionally `DROP TABLE IF EXISTS visualization_experiments`; additive `blocks_start` SQLite index is harmless or droppable). Existing SQLite `captures`, `markers`, `runs`, NDJSON recordings, and Activity Observation Reviews remain 100% intact.

---

## Not in This Plan

All items below remain deferred and tracked in [`DEFERRED-EXPLORATION-PLAN.md`](DEFERRED-EXPLORATION-PLAN.md):

- Custom adapter-side dynamic normalization, custom extra smoothing `τ`, and custom onset/beat trigger controls (**accepted `UD-01a` deferral**).
- External desktop workbenches and LSL networking (`Bonsai-rx`, `Brainstorm`, `PlotJuggler 4`, `LSL` / `LabRecorder` / `XDF`, `TouchDesigner`, `projectM`, `VisPy`, `Timeflux`, `HoloViz Panel`, `OpenViBE`).
- Additional creative plugins (`p5.js` sketches, `Webvs`) — cleanly addable later via `VisualizationPluginDescriptor` + 1 line in `registry.ts`.
- Full visual node-graph pipeline editor or distributed streaming infrastructure.
- Wiring additional Muse S Athena sensors (`ACCGYRO` 52 Hz, `OPTICS`/PPG/fNIRS 64 Hz, `AUX_1–4`, `BATTERY`) and Prometheus/Grafana operational telemetry.
- Interleaved multi-trial protocol automation, opt-in DTW signal warping, Level-3 downloadable runtime third-party plugins, EEG foundation-model embeddings, or psychological/clinical inference.
