# W06 Integration Design — Data-Driven Butterchurn Sandbox in MuseBoard

**Status:** W06 design artifact awaiting Cycle 006 independent technical review before W07 production edits (`DOE-104` / `DOE-102`, under `UD-03`).  
**Prior accepted slices:** W01–W04 (`Cycle 004`) and W05 (`Cycle 005`: `_Mig_085` Mapping A + B, `Zylot - Star Ornament`, simultaneous WebGL2 isolation, fail-closed replay, Route A engine recommendation).

---

## 1. Engine Decision, Pinning & Removal Path (Route A)

### 1.1 Selected Engine Route: Route A (Adapt Installed `butterchurn@2.6.7`)

MuseBoard will **retain and adapt** the already-pinned npm dependencies in `package.json` / `package-lock.json` via public API JS closure injection:

- `butterchurn@2.6.7` (`gitHead: d90f271be02969d8f16a3ed6b6960c971da6eff9`)
- `butterchurn-presets@2.4.7` (`100` stock presets, SHA-512 pinned in `package-lock.json`, lazy dynamic `import()` in `frontend/src/visualization/plugins/butterchurn/runtime.ts`)

**Why Route A for W07–W11:**
1. **Verified across two structurally distinct presets in W05:** JS closures (`init_eqs`, `frame_eqs`, `pixel_eqs`, `waves[i].init_eqs`/`frame_eqs`/`point_eqs`, `shapes[i].init_eqs`/`frame_eqs`) cleanly drive both wave+shader presets (`_Mig_085`) and shape+vertex presets (`Zylot - Star Ornament`) without modifying `node_modules/` or adding dependencies.
2. **Exact multi-pane isolation & repeatability:** Closing over per-pane host engine state (`() => sandboxEngine.getState().properties`) with `blendTime = 0`, `baseVals.warp = 0`, `baseVals.wave_a = 0`, and neutral `Uint8Array(1024).fill(128)` audio arrays produced `stateDiff = 0` and `MAPE = 0` across simultaneous panes and fresh-process replays.
3. **Preserves MuseBoard chunking & GPU budget:** Keeps `plugins/builtin.ts` lazy loading (~1.5 MB preset bundle stays out of initial chunk) and preserves `gpuContextsRequired: 1` under `PaneInstanceManager` / `GpuContextLeasePool`.

### 1.2 Deferred Alternatives & Trigger Conditions (Route B / Route C)

| Alternative | Status | Why Deferred Now | Explicit Trigger to Re-Evaluate in W09+ |
| --- | --- | --- | --- |
| **Route B — Pinned upgrade** (`butterchurn` WASM v3, e.g. `fbac2f6...`) | Deferred | Adds WASM EEL compilation (`milkdrop-eel-to-wasm`), breaks direct JS closure property binding unless rewritten via `reg*`/`q*` memory bridges, and seeding internal RNG alone does not make shader noise EEG-derived (`VC-01`). | Only reconsider if upstream exposes typed host-driven shader/equation uniforms without audio-bucket hacks AND W09 encounters blocking WebGL2/equation compilation bugs in `butterchurn@2.6.7`. |
| **Route C — Engine replacement** (custom WebGL2 shader/geometry renderer) | Deferred | Rebuilding Milkdrop warp/comp/echo-feedback/composite pipeline from scratch adds substantial code and loses stock Butterchurn preset fidelity. | Trigger if W09 catalog audit shows that `47` noise/time-free presets plus bounded `shader_adapted_with_provenance` presets cannot cover user-required preset archetypes, or if `butterchurn@2.6.7` cannot safely execute an unacceptable share of audited presets cleanly. |

*Static scan baseline (`butterchurn-presets@2.4.7`, `100` stock presets):* `14` default/empty shaders + `33` clean custom shaders (`47` noise-and-time-free presets); `8` custom shaders using `time` only; `45` custom shaders using `sampler_noise_*`, `rand_frame`, or `rand_preset`. Route A can cleanly cover compliant presets and explicitly audited shader adaptations without touching `node_modules/`.

### 1.3 Feature Flags, Opt-Out & Clean Rollback Path

- **App-wide visualization opt-out (unchanged):** Exporting `MUSEBOARD_ENABLE_VISUALIZATION=0` disables `/api/visualization/*` (`404`) and hides the Visualization workspace without affecting acquisition, capture, markers, SQLite captures, or observation reviews.
- **Plugin-level rollback:** All W07–W09 EEG-driven Butterchurn sandbox logic lives inside `frontend/src/visualization/plugins/butterchurn/sandbox/` and `plugins/butterchurn/{index,config,renderer,runtime}.ts`. Reverting `plugins/butterchurn/` or removing the `"butterchurn"` entry in `frontend/src/visualization/plugins/builtin.ts` removes the capability completely (`PlaceholderPane` renders for saved experiments containing `"butterchurn"`, while all scientific panes `waveform`, `spectrogram`, `psd-bands`, `dual-delta`, `raw-stream`, and backend transforms remain untouched).

---

## 2. Exact Module & Contract Boundaries

### 2.1 Backend Boundaries (`backend/visualization/`)

**Zero backend API, transform, or SQLite schema edits are required for W07–W08:**
- `backend/visualization/contracts.py` (`TimeSeriesFrame`) already provides:
  - `sampleRateHz`, `timestampSource`, `elapsedOrigin`, `sampleSequences`, `sampleTimestampsUs`, `elapsedSecs`, `samples`
  - `discontinuityBeforeFirstSample` (`"none" | "channel_layout_change" | "sample_clock_discontinuity" | "host_arrival_gap"`), `gapDurationBeforeFirstSampleSec`, `vizTransportDropCountBeforeBatch`
  - `replay` (`playbackInstanceId`, `playbackGroupId`, `playbackPositionSec`, `loopEpoch`, `speed`, `paused`) — note `speed` is already applied once at the backend emitter (`CaptureReplaySourceProvider`), so `elapsedSecs` reflects recording/source coordinates.
- `backend/visualization/experiment_store.py` already persists `ExperimentPaneSpec.pluginConfig` (opaque JSON object) and `configSchemaVersion` while enforcing `FORBIDDEN_MANIFEST_KEYS` (`samples`, `sampleSequences`, `sampleTimestampsUs`, `elapsedSecs`, `raw_eeg`, `eeg_values`, `lease_id`, `streamOutputKey`, `playbackId`). W07–W08 `ButterchurnConfig` will strictly avoid all forbidden keys so zero raw EEG enters `MUSEBOARD_DB`.

### 2.2 Frontend Contract & Module Tree (`frontend/src/visualization/`)

- **Minimal shared contract change (`frontend/src/visualization/contracts.ts`):**
  - Widen `VisualizationPluginDescriptor.configSchemaVersion` from literal `1` to `number` (matching `ExperimentPaneSpec.configSchemaVersion: number`), preserving `contractVersion: 1`. Every existing plugin retains `configSchemaVersion: 1`; `butterchurnPlugin` advances to `configSchemaVersion: 2` and implements `migrateConfig(fromVersion, raw)`.
- **New `frontend/src/visualization/plugins/butterchurn/sandbox/` directory:**
  1. `types.ts` — Pure TypeScript types for `PresetComplianceDisposition`, `PresetAuditRecord`, `SandboxMappingContract`, `SandboxFeatureVector`, `SandboxEngineConfig`, `SandboxTraceEvent`, `SandboxOperation`, `SandboxEngineState`, `SandboxLineageSnapshot`.
  2. `audit-gate.ts` — Static + runtime shader/preset compliance validator enforcing `PresetComplianceDisposition` (see Section 3).
  3. `features.ts` — Deterministic Float64 feature extractor (`W = 64`, `H = 64` non-overlapping window at `sampleRateHz` defaulting to `256 Hz`, explicit `deadbandUv`, `vRefUv`, Hann-tapered 64-point DFT over mean-centered samples `x_i - meanUv` with `spectralPowerFloorUv2 = 1.0 µV²`, `bandPowerRefUv2 = 500.0 µV²`). Direct typed port of verified `mapping_core.mjs` feature math.
  4. `engine.ts` — `ButterchurnSandboxEngine` owning per-instance `SandboxEngineState`, window accumulator (`pendingSamples`, `pendingStartSec`, `lastEndSec`), transactional `pushSamples()` / `applyEvent()` / `onRenderTick()`, and bounded in-memory lineage ring (`maxSteps = 256`, `maxEvents = 500`, zero per-pixel logging).
  5. `adapters/mig085.ts` — Pure JS closure builder for `_Mig_085` (Mapping A `mig085_r02_rms_r01_mean_v1` + Mapping B `mig085_r05_centroid_r03_band_v1`), preserving custom shaders and waves `0..1`, muting `baseVals.warp = 0` & `baseVals.wave_a = 0`, wiring `a.q1..q8`, `a.zoom`, and `waves[0..1]` color/alpha targets to host engine properties.
  6. `adapters/star-ornament.ts` — Pure JS closure builder for `Zylot - Star Ornament` (`star_ornament_r02_orbit_r01_shift_v1`), wiring `shapes[0..3]` geometry/opacity (`a=1, a2=1`, `rad`, `ang`, `x`, `y`, `border_a`, RGB) and per-vertex `pixel_eqs` (`zoom`, `rot`), muting `baseVals.warp = 0` & `baseVals.wave_a = 0`.
  7. `registry.ts` — Typed catalog registry pairing audited stock presets (plus W09 future audited presets) with their `PresetAuditRecord`, `SandboxMappingContract[]`, and closure adapter builder. No preset outside this audited registry can run as an EEG-driven sandbox.
- **Updated `frontend/src/visualization/plugins/butterchurn/` files:**
  - `config.ts`:
    - `ButterchurnConfig` (`configSchemaVersion: 2`):
      ```ts
      export interface ButterchurnConfig extends Record<string, unknown> {
        readonly presetName: string;
        readonly mappingId: string;
        readonly vRefUv: number;          // range 10..500, default 50
        readonly deadbandUv: number;      // range 0..5, default 0.25
        readonly phaseGain: number;       // range 0..10, default 1.0
        readonly colorPaletteMode: "default" | "inverted";
      }
      ```
    - `BUTTERCHURN_CONFIG_FIELDS`: declarative `ConfigFieldSpec[]` for `vRefUv`, `deadbandUv`, `phaseGain`, and `colorPaletteMode` (consumed unchanged by generic `SettingsDrawer.tsx`).
    - `migrateConfig(fromVersion: number, raw: unknown)` & `validateButterchurnConfig(raw)`: upgrades v1 persisted configs (`detrendConstant`, `blendSeconds`, `maxFps`, legacy `presetName`) cleanly by normalizing to audited defaults (`_Mig_085` + `mig085_r02_rms_r01_mean_v1` if legacy `presetName` is excluded/empty, recording an explicit migration note in `describeMapping()`).
    - `BUTTERCHURN_CAPABILITIES`: retains `gpuContextKind: "webgl2"`, `gpuContextsRequired: 1`, `supportsFixedScaling: true`, `supportsDetrend: true`, `supportsDynamicNormalizationToggle: false`, `supportsSmoothingToggle: false`, `supportsPresetCatalog: true`, `supportsSeed: false` (since outputs are deterministic from source data without PRNG seeding), and updated `engineInternalEffects` disclosing fixed closure control, neutral audio buffer bypass of stock `AudioLevels.longAvg`/FFT buckets, and per-pane audit constraints.
  - `renderer.ts`:
    - Replaces legacy `ButterchurnWaveformAdapter` `AudioLevels` feeding on the active sandbox path (mark `adapter.ts` deprecated for removal in W09/W10 or remove after legacy unit tests migrate cleanly).
    - Preserves every DOE-96 / F11 / F13 / F25 safeguard:
      - Single canvas + hidden/reusable 2D `snapshotCanvas` (`preserveDrawingBuffer` not altered; synchronous capture right after source-stepped `visualizer.render()`).
      - **Pause / Stale / Awaiting / Terminal freeze (`0` `visualizer.render()` calls):** When `tick.paused`, `tick.isStaleInput`, `!tick.hasReceivedAnyData`, `tick.inactiveReason`, or `hasTerminalBoundSlot()`, `ButterchurnRenderer` calls `engine.onRenderTick(tick.hostTimestampMs)`, shows `snapshotCanvas`, and executes **zero** `visualizer.render()` calls.
      - **Extra RAF tick invariance:** On active `render(tick)`, `ButterchurnRenderer` **never** calls `visualizer.render({ audioLevels, elapsedTime })` unless `ingest()` drained at least one complete 64-sample window or an explicit state-changing event (`config_change`, `mapping_change`) occurred since the last render. Calling `visualizer.render({ audioLevels: NEUTRAL_AUDIO_LEVELS, elapsedTime: 1 / 30 })` strictly once per emitted step guarantees exact FPS/cadence invariance inside Butterchurn.
      - **`ingest(event: DataIngestEvent)`:**
        1. Reads `left` slot `TimeSeriesFrame` (and tracks `right` slot state cleanly if bound).
        2. Checks `discontinuityBeforeFirstSample !== "none"` or `vizTransportDropCountBeforeBatch > 0` or `slotState === "gapped"`/`"ended"`: records explicit `gap_start` at source time and resets incomplete pending sub-window without inventing samples, keeping `snapshotCanvas` frozen until valid samples resume (`gap_end`).
        3. Pushes `[frame.samples[i][leftChannelIndex], ...]` with `frame.elapsedSecs[0]` and `frame.sampleRateHz` to `engine.pushSamples(...)`; for each emitted 64-sample step, calls `visualizer.render({ audioLevels: NEUTRAL_AUDIO_LEVELS, elapsedTime: 1 / 30 })` and updates `snapshotCanvas`.
      - **`reset(event: ResetEvent)`:** Calls `engine.applyEvent({ kind: "reset", reason: event.reason, sourceTimeSec })`, recreates the fresh `ButterchurnVisualizer` instance on reset (`createFreshCanvasAndVisualizer(0)` cleanly clears feedback textures), resets `snapshotCanvas`, and waits cleanly for the next source window (`waiting_for_first_input`).
      - **`onMarkersChange(markers)`:** Records recent marker crossings (`kind: "marker"`) into the bounded lineage log without mutating visual properties.
      - **Context loss / restoration:** Keeps `webglcontextlost`/`webglcontextrestored` handling and single WebGL context disposal (`releaseCanvasWebglContext`).
  - `index.ts`:
    - Keeps `left` (required `single_channel`, `uV`) and `right` (optional `single_channel`, `uV`) slots compatible with saved `ExperimentSpec` graphs; discloses clearly in `describeMapping()` when a single-channel preset mapping uses `left` only.

### 2.3 Data Flow Summary (Live & Replay Paths)

```text
Backend (LiveSourceProvider | CaptureReplaySourceProvider)
  └─▶ WS StreamEnvelope (TimeSeriesFrame: sampleRateHz, elapsedSecs, discontinuityBeforeFirstSample, replay)
        └─▶ TransformBinder & PlaybackManager & PaneInstanceManager (DOE-96 inactivity/stale/pause clock)
              └─▶ ButterchurnRenderer.ingest(event) / reset(event) / render(tick)
                    ├─▶ ButterchurnSandboxEngine (Float64 64-sample Hann DFT + bounded property accumulator + lineage ring)
                    └─▶ Audited Preset Adapter (loadPreset(adapted, 0) + neutral 128 Uint8Array)
                          └─▶ ButterchurnVisualizer.render() [strictly once per emitted step] ─▶ WebGL2 canvas + snapshotCanvas
```

---

## 3. Preset Compliance & Shader-Noise Gate (W07 & W09)

Un-audited or noisy stock presets **must never** silently run as EEG-driven sandboxes. Every preset passes both static inspection (`audit-gate.ts`) and runtime enforcement (`registry.ts` + `renderer.ts`):

### 3.1 Static & Runtime Audit Checks

1. **Shader token scan (`warp` + `comp` GLSL text):**
   - Reject unadapted occurrences matching `\bsampler_noise_\w+\b`, `\brand_frame\b`, `\brand_preset\b`, or `\btime\b`.
2. **Preset base & equation overrides:**
   - Runtime adapter must enforce `baseVals.warp = 0`, `baseVals.wave_a = 0`, `blendTime = 0`, and neutral audio levels (`Uint8Array(1024).fill(128)`).
   - Every retained equation closure (`init_eqs`, `frame_eqs`, `pixel_eqs`, `waves[i]`, `shapes[i]`) must read only deterministic state from the pane's `SandboxEngineState.properties` (`Math.random()` / wall-clock `time` / un-mapped `AudioLevels` forbidden).
3. **Host-pane isolation:**
   - Closures bind strictly to the enclosing pane's `ButterchurnSandboxEngine` getter; zero module-level mutable state.

### 3.2 Compliance Disposition Taxonomy

| Disposition | Meaning | Allowed in Sandbox UI? | Examples |
| --- | --- | --- | --- |
| `compliant_closure_adapted` | Stock `warp`/`comp` shaders pass static scan with zero noise/rand/time tokens; all equations/waves/shapes/pixel_eqs are explicitly mapped via pure JS closures. | **Yes** | `_Mig_085`, `Zylot - Star Ornament` |
| `shader_adapted_with_provenance` | Custom shader had explicit noise/rand/time tokens that were deterministically replaced/removed in a documented adapter module with provenance + visual verification receipts (for W09 expansion). | **Yes** (with disclosure badge) | *None yet; reserved for W09 audited shader adaptations* |
| `unsupported_excluded` | Contains unadapted shader noise/rand/time or unverified equation paths (or unknown preset name). | **No** (excluded from preset dropdown; rejected fail-closed by `audit-gate.ts`; surfaced explicitly if migrated from legacy v1 `ExperimentSpec`) | Remaining unaudited presets until W09 catalog audit completes |

---

## 4. Authorable Mapping Config, Events, Storage/Privacy & UI Controls (W07 & W08)

### 4.1 Versioned Mapping, Config & Event Schema

- **Contract version:** `mappingSchemaVersion: "1.0.0"`, `configSchemaVersion: 2`.
- **Supported replayable operations / events (`SandboxTraceEvent`):**
  - `mapping_change`: intra-preset switch between authored `SandboxMappingContract` IDs (e.g., `mig085_r02_rms_r01_mean_v1` ↔ `mig085_r05_centroid_r03_band_v1`). Resets mapping-specific dynamic accumulators (`q1 -> 0`, `q8 -> 0`, `zoom -> nextContract.zoomBase`, or `orbitAngle -> 0`), recomputes static targets if `lastFeatures` exists, preserves `stepIndex` and source timeline. Cross-preset `mapping_change` throws transactionally without mutating state.
  - `config_change`: validated atomic update to `vRefUv` (`10..500 µV`), `deadbandUv` (`0..5 µV`), `phaseGain` (`0..10`), `colorPaletteMode` (`"default" | "inverted"`). Non-finite/out-of-range fields throw before mutating state; static properties recompute cleanly without corrupting accumulators.
  - `gap_start` / `gap_end`: marks missing/discontinuous source intervals (`host_arrival_gap`, `sample_clock_discontinuity`, `channel_layout_change`, `viz_queue_drop`), discards incomplete sub-window, freezes output (`0` new `render()` calls), and resumes cleanly on valid samples without interpolating fake EEG.
  - `reset`: triggered by `seek`, `loop_wrap`, `source_switch`, `source_discontinuity`, or `viz_queue_drop`. Re-initializes accumulators and recreates the `ButterchurnVisualizer` instance (`blendTime = 0`) so stale trails never bleed across seeks or loops.
  - `marker`: records Capture/Replay point & range marker annotations aligned by `elapsedSecs` in the lineage buffer for W08 inspection without altering visual output.
- **Initial / reset & source-time semantics:**
  - `status` starts as `"waiting_for_first_input"` (`stepIndex = 0`, `signalRenderCount = 0`).
  - Chronology guard rejects backward/overlapping `elapsedSecs` timestamps on the same `streamEpoch` transactionally (`pendingSamples` intact).
  - Non-finite sample values throw rather than substituting zeros; missing `frame` during pause/gap produces zero fabricated visual steps.

### 4.2 Bounded Storage & Privacy Rules

- **Saved experiments (`MUSEBOARD_DB`):** Stores only `ExperimentPaneSpec` (`pluginVersion`, `configSchemaVersion: 2`, `presetName`, `mappingId`, `vRefUv`, `deadbandUv`, `phaseGain`, `colorPaletteMode`) — zero raw EEG arrays, timestamps, or pixel data (`FORBIDDEN_MANIFEST_KEYS` enforced).
- **In-memory lineage buffer (`SandboxLineageSnapshot`):** Strict bounded FIFO ring buffers (`maxSteps = 256` recent windows = `64 s` @ `4 Hz` step cadence; `maxEvents = 500` events). **Zero per-pixel or RGBA buffer logging during normal operation** (pixel snapshots exist only inside ephemeral DOM canvas / test verification).
- **Optional W08 trace export:** Exports synthetic/session feature & config metadata JSON only when explicitly triggered by the user, staying out of Git (`recordings/` / `.artifacts/` / user download).

### 4.3 UI Controls & Lineage Inspection (W07 & W08 Scope)

- **Pane HUD (W07):** Audited **Preset** selector (showing only `compliant_closure_adapted` / `shader_adapted_with_provenance` presets), **Mapping** selector (lists authored mappings for the active preset, e.g., `R02 AC RMS + R01 Mean` vs `R05 Centroid + R03 Alpha Band` on `_Mig_085`), and **Reset View** trigger (or relies cleanly on replay/loop controls + `config_change`). Discloses explicitly if a legacy v1 preset was migrated to an audited fallback.
- **`SettingsDrawer` (W07, existing generic component):** Automatically renders `vRefUv (µV)`, `deadbandUv (µV)`, `phaseGain`, and `colorPaletteMode` from `BUTTERCHURN_CONFIG_FIELDS`, plus read-only `engineInternalEffects`.
- **`MappingInfoPopover` ⓘ & `Full input details` (W08, existing `describeMapping()` + `pane-traceability.ts`):**
  - Single-line summaries naming active preset, active `mappingId`, window spec (`64 samples / 0.25 s @ 256 Hz`), `V_ref`, `deadband`, current `status` (`waiting_for_first_input` / `active` / `missing_input` / `ended`), and compliance disposition.
  - `Full input details` section showing exact feature-to-property equations, recent replayable event log (`mapping_change`, `config_change`, `gap_start`, `gap_end`, `reset`, `marker` timestamps), and explicit caveats (`N13` uncalibrated sample-relative clock, `N14` unverified contact quality, exploratory/non-clinical status).
  - *Explicit non-goals:* No freeform node-graph shader editor, no trained classifier/ML model, and no biological or clinical claims.

---

## 5. Compatibility & Acceptance Test Plan (W07–W10)

All production work in W07–W10 must satisfy the following checks without weakening gates or confusing synthetic/browser verification with physical `DOE-103` acceptance:

1. **Unit & Negative-Verifier Regressions (`frontend` Vitest):**
   - Ported W01–W05 boundary & fail-closed checks against production TypeScript modules (`sandbox/features.ts`, `sandbox/engine.ts`, `sandbox/audit-gate.ts`, `plugins/butterchurn/config.ts`):
     - No-first-input freeze, constant input, integer-cycle `8.0 Hz` below-deadband quiescence (with explicit signed-mean caveat), above-resolution `±2 µV` bounds (`energyGate`), `±40 µV` positive control, leaky horizon stability, `mapping_change` / `config_change` transactional validation, gap/resume invariance, batch/tick invariance, and backward-timestamp / non-finite / cross-preset rejection.
     - `audit-gate.ts` negative tests rejecting presets with unadapted `sampler_noise_*`, `rand_frame`, `rand_preset`, `time`, `baseVals.warp != 0`, `baseVals.wave_a != 0`, or unknown preset IDs.
     - `migrateConfig(1, raw)` tests verifying clean upgrade of legacy v1 `ExperimentSpec` configs and explicit disclosure when legacy `presetName` is unsupported.
2. **Existing Visualization & DOE-96 Preservation (`Vitest` & `Pytest`):**
   - `npm run test:frontend` (including existing `doe96-inactivity-and-binding.test.tsx`, `doe96-corrective-f05-f07.test.tsx`, `doe96-pane-ui.test.tsx`, `plugins/butterchurn/*.test.*`, `transform-binder-and-streams.test.ts`, `f16-experiment-graph.test.ts`)
   - `npm run test:python` (including `backend/tests/visualization/` & `backend/tests/acquisition/test_capture*.py` verifying `FORBIDDEN_MANIFEST_KEYS` and capture invariants)
   - `npm run check` and `npm run build` (`vite` dynamic import chunking verified cleanly)
3. **Real Browser WebGL2 E2E (`Playwright`):**
   - Add `e2e/visualization-butterchurn-sandbox.spec.ts` using live-shaped and recorded-shaped synthetic streams through MuseBoard's real backend/frontend stack:
     - Simultaneous panes (`_Mig_085` Mapping A vs `_Mig_085` Mapping B; `_Mig_085` vs `Zylot - Star Ornament`) showing distinct WebGL2 pixels, independent switching, and zero cross-pane interference.
     - Pause/stale/gap freeze (`0` new `render()` calls on `snapshotCanvas`) + resume without fabricated signal motion + `reset` / `loop_wrap` clean reset + `ExperimentStore` save/reload restoring exact `presetName`/`mappingId`/config.
     - Preserve all existing `e2e/visualization*.spec.ts`, `e2e/observations.spec.ts`, and `e2e/bookmark-recovery.spec.ts` passes.
4. **Standalone Sandbox Oracle (`experiments/butterchurn-eeg-sandbox/`):**
   - Keep `experiments/butterchurn-eeg-sandbox/` unit tests (`27/27`), `run_proof_matrix.mjs`, `run_w05_matrix.mjs`, and `replay_trace.mjs` intact as the independent reference oracle during W07–W10.
5. **Physical Boundary (unchanged):**
   - Synthetic and browser E2E passes establish software integration, isolation, determinism, and traceability only; **physical Muse headband acquisition, contact quality (`N14`), sample-clock calibration (`N13`), and biological/activity validity remain separate open gates under `DOE-103` and `DOE-102`**.

**Unresolved Product Decisions:** None — all architectural choices above execute already-approved `UD-03`, `VC-01`–`VC-04`, and Cycle 005 Route A acceptance. No new user approval is required to begin W07 after Cycle 006 review.
