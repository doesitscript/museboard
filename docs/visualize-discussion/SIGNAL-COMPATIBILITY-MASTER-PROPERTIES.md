# Signal Compatibility Adapter — Master Property Inventory & SDK Specification (Draft v0.4)

> **Status:** Foundational SDK design specification (v0.4; design `F01–F10` resolved; Phase 0 accepted in Cycle 008 with `F11–F13` resolved; Phases 1–3 accepted in Cycle 012 with `F14–F22` resolved; Phase 4 `Butterchurn` Plugin 02 portable software scope accepted in Cycle 021 with `F23–F25` resolved under binding `UD-01a`/`UD-02`; Phase 5 has `F26–F32` and `C26-B` resolved in Cycles 023–028 with `F33` (`partially_resolved` / `C28-C`) and `F34` (`open` / `C28-A`/`C28-B`) remediated awaiting independent Codex Cycle 029 verification; Phase 6 remains `partially_verified` / pending original `01 + 02 + 04 + 05` live acceptance; hardware validation gates `N13`/`N14`/`N17` remain open).
> **Core Principle:** *"First, inventory every signal property the engine exposes to its visualization presets. Then determine which properties have direct EEG equivalents, which require mechanical adaptation, and which have no meaningful equivalent. The deliverable is a **signal compatibility adapter**, not a collection of custom EEG visualizations."*
> **Architecture Boundary (`F01`, Resolved):** Core signal contracts (`TypedSignalFrame`, `StreamEnvelope`, `VisualizationPluginDescriptor`, `VisualizationRendererInstance`) are **strictly engine-independent**. Engine-specific quantization, stereo packing, and preset-driver shaping live inside each renderer's own adapter (e.g., `frontend/src/visualization/plugins/butterchurn/adapter.ts`), never leaked into core contracts.
> **Per-Visualization Specs (First Pass):** See [`first_pass_visualizations/README.md`](first_pass_visualizations/README.md) for all 6 first-pass visualization specs and their cross-property mapping table.
> **Naming Contract:** Strictly domain-neutral identifiers across all application code, types, routes, UI labels, and modules (zero `Winamp` naming in application surfaces).

---

## 1. Classification Taxonomy

Every signal property consumed by a visualization engine or transform is assigned to one of four classes:

| Class | Meaning | SDK Contract Rule | Default State |
| :--- | :--- | :--- | :--- |
| **`DIRECT`** | Direct 1:1 mathematical equivalent exists in Muse EEG (or deterministically in 256 Hz EEG DSP) with no semantic distortion. | Carried directly in typed calibrated frames (`µV`, `Hz`, `µV²/Hz`, `rad`, `s`) with explicit units, channel IDs, and validity status. | **Enabled** |
| **`MECHANICAL`** | Mathematical equivalent exists, but units, amplitude scale, sample rate, channel layout, or frequency range differ between audio and EEG. | Applied with explicit, documented, inspectable parameters (fixed `V_ref` / `P_ref`, constant detrend, explicit channel/slot routing, true `0.5–100 Hz` Welch bin grids). Engine-specific byte quantization lives inside that engine's adapter. | **Enabled (explicit documented parameters)** |
| **`NO_DIRECT_EQUIVALENT`** | Music-specific perceptual heuristic or dynamic distortion (e.g., running AGC `longAvg`, audio beat detection, extra smoothing `*_att`). | Never silently hidden. **Custom adapter-side controls are deferred from v1 per accepted `UD-01a`.** **Unavoidable stock-engine internal behavior** is declared in `capabilities.engineInternalEffects`, rendered as **read-only** in UI controls (never an ineffective `OFF` toggle), and disclosed as a concise **RED** caveat in `ⓘ`. | **Adapter-side: Deferred from v1 (`UD-01a`) · Stock-engine internal: Disclosed read-only** |
| **`ENGINE_INTERNAL`** | Rendering, geometry, feedback-buffer, or preset-memory variable (not a biosignal input). | Owned by each renderer instance. Seeded replay is supported **only** when a renderer exposes an instance-isolated seed API (`capabilities.supportsSeed === true`). | **Instance-managed** |

---

## 2. Binding First-Pass Scope (`F09`, Resolved via Accepted `UD-01a`)

Tracing user clarifications chronologically through Codex Cycle 002 (`2026-11-30`):

1. **`Branch · Branch` (`2026-11-30 05:34–05:47:31`):** Established *minimum necessary mathematical adaptation* (fixed scaling, unit conversion, channel routing) and initially excluded custom dynamic normalization, AGC, extra smoothing, and beat triggers.
2. **Antigravity Session Requests #5 & #8:** Requested per-pane adjustable settings, looping replay, `None (Raw Stream)`, previous-run selection, concise `ⓘ` mapping info, and the **No-Major-Rewrite Policy** (keep stock upstream libraries; disclose unavoidable engine caveats in RED).
3. **Explicit User Decision Accepted in Cycle 002 (`2026-11-30`, `UD-01a` — Binding):** The user explicitly accepted **`UD-01a` ("Defer custom processing controls")**:
   - **Included in v1 (Mapping Layer):** Fixed amplitude/power scaling (`V_ref`, `P_ref`, `±µV`, `±µV²/Hz`, `[minDb, maxDb]`, `symlog s₀`), constant detrend (`ON`/`OFF`), frequency axis (`Linear`/`Log`), explicit channel/slot routing, pre-FFT waveform mixing (`waveform_mix_mean`) vs. post-FFT spectral averaging (`spectral_power_mean`), and playback/loop/speed/range controls.
   - **Deferred from v1 (`UD-01a`):** Custom adapter-side dynamic normalization, custom extra smoothing `τ`, and custom onset/beat trigger controls are **excluded from v1** (tracked in [`DEFERRED-EXPLORATION-PLAN.md`](DEFERRED-EXPLORATION-PLAN.md)).
   - **Truthful Disclosure of Stock-Engine Internals:** On stock `butterchurn@2.6.7`, internal FFT bin bucketing, `AudioLevels.longAvg` dynamic normalization, and `*_att` smoothing are unavoidable in the unmodified package. The UI **NEVER** displays an interactive `Dynamic Normalization: OFF` toggle on Butterchurn; driven by `capabilities`, `SettingsDrawer` renders a read-only disclosure (`Engine-internal AGC & smoothing: Active (stock build)`) and `ⓘ` renders concise **RED** caveats.
4. **Explicit User Decision Accepted in Cycle 015 (`2026-12-01`, `UD-02` — Binding):** Multi-source selection, capture-time synchronization, and per-input traceability across any number of declared slots (`N >= 1`):
   - **Independent Selection & Cross-Recording Exploration:** Each pane independently selects/swaps sources, channels, and windows (including different recordings/sessions within one pane); baseline-vs-event and synchronized same-run exploration are equally valid starting configurations.
   - **Same-Capture Synchronization & Overlap Validity (`pane-clock-policy.ts`):** Within a pane, all inputs originating from the **same capture** (regardless of logical source IDs or transform wrappers) share one capture-time cursor over their common overlapping window (`[10,30]` & `[20,40]` → valid within `[20,30]`). Disjoint same-capture windows (`[0,2]` & `[10,12]`) or conflicting same-capture offsets are rejected as incompatible (`incompatible_same_capture_windows` / `incompatible_same_capture_offset`) while preserving user selections for correction — never silently shifted, padded, frozen, or independently looped.
   - **Different-Capture Independent Origins & Uniform Rate:** Different captures retain independent starting origins (`A10/B35 → A15/B40` after `+5 s` at `1.0x`), advance at one uniform playback rate across all inputs (default `1.0x`, conflicting legacy per-slot rates rejected as `incompatible_playback_rate`, non-original uniform rates disclosed in `ⓘ`, render `maxFps` kept separate), and propagate pause/seek/restart/loop/speed uniformly. Cross-recording mixing is disclosed as exploratory (`not shared_clock`; coherence/phase restrictions remain in force).
   - **Per-Input Traceability (`pane-traceability.ts`):** From `ⓘ`, each declared slot exposes its session/recording, channel/projection, selected window, original/current capture timestamps, derived upstream lineage (transform params & originating capture), and attached persisted capture markers/tags via existing metadata APIs (zero fabricated labels or detectors).

---

## 3. Upstream Source Audit: `butterchurn@2.6.7` & Supporting Packages (`F06`, `C2-F`)

### 3.1 Verified Source, Package Integrity & Phase 0 Status (`2026-11-30`, Mixed Status)

| Package | Pinned Release & Immutable Evidence | Verified Source & Observed Phase 0 API Behavior | Phase 0 Verification Status (Mixed) |
| :--- | :--- | :--- | :--- |
| **`butterchurn`** ([jberg/butterchurn](https://github.com/jberg/butterchurn), MIT) | npm **`2.6.7`** ([registry](https://registry.npmjs.org/butterchurn/2.6.7)) · `gitHead`: `d90f271be02969d8f16a3ed6b6960c971da6eff9` · tarball: [`butterchurn-2.6.7.tgz`](https://registry.npmjs.org/butterchurn/-/butterchurn-2.6.7.tgz) · integrity: `sha512-BJiRA8L0L2+84uoG2SSfkp0kclBuN+vQKf217pK7pMlwEO2ZEg3MtO2/o+l8Qpr8Nbejg8tmL1ZHD1jmhiaaqg==` | Verified in [published JS](https://unpkg.com/butterchurn@2.6.7/lib/butterchurn.js) & commit `d90f271b`: **(1) 1,024-byte input arrays:** [`audioProcessor.js`](https://github.com/jberg/butterchurn/blob/d90f271be02969d8f16a3ed6b6960c971da6eff9/src/audio/audioProcessor.js) allocates **1,024 bytes** each for `timeByteArray`, `timeByteArrayL`, `timeByteArrayR` and derives 512 stereo display samples internally (passing 512 bytes leaves the upper 512 bytes stale!). **(2) Null context:** [`visualizer.js`](https://github.com/jberg/butterchurn/blob/d90f271be02969d8f16a3ed6b6960c971da6eff9/src/visualizer.js) accommodates `null` (confirmed at runtime in Chromium: `butterchurnNullContextOk: true`, zero `AudioContext`/`AudioWorkletNode`). **(3) Internal FFT & AGC unavoidable:** `render({ audioLevels, elapsedTime })` still executes internal FFT (`fft.timeToFrequencyDomain`) and `AudioLevels.updateAudioLevels()` (`longAvg` AGC + `*_att` smoothing + audio-frequency buckets); NOT a public injection point for backend Welch PSD or fixed `bass`/`mid`/`treb`. **(4) `elapsedTime: 0` wall-clock fallback (source-verified):** [`renderer.js`](https://github.com/jberg/butterchurn/blob/d90f271be02969d8f16a3ed6b6960c971da6eff9/src/rendering/renderer.js) tests `if (elapsedTime)`, so **`0` falls back to wall-clock advancing**, and internal time advances via an FPS estimate rather than assigning the signal timestamp directly. **(5) No isolated PRNG seed:** [`noise.js`](https://github.com/jberg/butterchurn/blob/d90f271be02969d8f16a3ed6b6960c971da6eff9/src/noise/noise.js) and [`presetEquationRunner.js`](https://github.com/jberg/butterchurn/blob/d90f271be02969d8f16a3ed6b6960c971da6eff9/src/equations/presetEquationRunner.js) call global `Math.random()` with no public seed parameter. **(6) Post-restore black canvas (runtime-verified):** Direct `visualizer.render()` after `webglcontextrestored` silently renders `0` non-zero pixels; fresh canvas + `createVisualizer` + `loadPreset` recovers cleanly (`19,200` non-zero pixels). | **Done:** SHA-512 pin, isolated strict TS `6.0.3` / Vite `8.3.1` eager bundling, Chromium Option A smoke (`F11`), headed Intel Iris Pro hardware-GPU calibration (`F12-A`), and Phase 4 lazy dynamic `import()` splitting (accepted in Cycle 021). |
| **`butterchurn-presets`** (MIT) | npm **`2.4.7`** · integrity: `sha512-4MdM8ripz/VfH1BCldrIKdAc/1ryJFBDvqlyow6Ivo1frwj0H3duzvSMFC7/wIjAjxb1QpwVHVqGqS9uAFKhpg==` | `getPresets()` provides `100` JSON-transpiled MilkDrop2 presets for `loadPreset(preset, blendTime)`. Brings transitive `babel-runtime@6.26.0` / `core-js@2.6.12` (zero new `npm audit` findings). | **Done:** SHA-512 pin + `100` presets verified in isolated eager bundle (`1,533.58 kB` / `346.89 kB` gzip combined) and Phase 4 lazy dynamic `import()` code-splitting (accepted in Cycle 021). |
| **`dockview-react`** (MIT) | npm **`8.9.0`** · integrity: `sha512-dyzV3u6PX5kLsxYQBd5hL1DManxVepGqnYZvqobDgJ8cDwZmad+VnChRUcaCY7OgQ0b1gUL55YYn9w/eymqcLg==` | Officially declares peer compatibility with React `16.8–19`; supports `onlyWhenVisible` / `always` and `onDidVisibilityChange`. | **Done:** SHA-512 pin, React `19.3.0` / TS `6.0.3` bundling, mount, visibility events `[false, true]`, and headed Intel Iris Pro residency/eviction calibration (`F12-A`: `6` resident / `2` active @ `60.1 FPS`, `10` manual eviction cycles with `0` unexpected losses). |
| **`webgl-plot`** (MIT) | npm **`1.1.2`** · integrity: `sha512-W6PF7vBZAG5ACVAmV7cuBE22JXU17lC9kybLIoBDVY1YRIhOnJyOpvLNBYdso/ZJ3+6guahNrPckXgO0F3RY6A==` | Zero-dependency TypeScript WebGL line plotter. **Selected v1.1 API (`F13`):** `new WebglPlot(canvas, { backgroundColor })` → `wglp.newThinLinePlotter(maxLines)` returning `WebglLinePlot` with `initLines([{ points: Float32Array, color: [r, g, b, a] }])`, `updateLineY(lineId, newY)`, `draw()`, and `cleanup()` (legacy `0.x` `WebglLine`/`ColorRGBA` exports are NOT the selected MuseBoard path). | **Done:** SHA-512 pin, TypeScript `6.0.3` strict compilation, and Chromium rendering (`672` non-zero pixels) verified. |

### 3.2 Butterchurn Integration Decision Under No-Major-Rewrite Policy (`F06`, `C2-F`, `F11`, `F13`)

- **Selected Primary Path (Option A):** Feed full **1,024-byte** fixed-scaled EEG waveforms directly via `visualizer.render({ audioLevels: { timeByteArray, timeByteArrayL, timeByteArrayR }, elapsedTime })` inside plugin-local `frontend/src/visualization/plugins/butterchurn/adapter.ts`.
  - **1,024-sample rolling buffer & warmup padding:** Maintain a 1,024-sample (`4.0 s` @ `256 Hz`) rolling buffer per slot. Before 1,024 contiguous samples are available (initial startup or after a `ResetEvent`), explicitly center-pad the unfilled prefix with byte **`128`** (`0 µV` neutral silence) so no stale tail bytes ever feed the internal FFT, and display `"warming_up"` until full.
  - **Pause, stale-input & ingest/render rule (`C2-F`, `C3-D`, `F11`):** `ingest(event)` appends each arriving unique batch into the 1,024-byte ring buffer **exactly once** (never on every RAF tick!). `render(tick)` draws at `maxFps` ONLY when active (`visible && !tick.paused && !tick.isStaleInput`), passing `elapsedTime = Math.max(1e-4, tick.hostDeltaSec)` (never multiplying by playback `speed` again, and never calling `visualizer.render(...)` with `elapsedTime: 0` when paused or stale — `if (elapsedTime)` wall-clock fallback is source-verified per `C2-F`). Disclose honestly that stock Butterchurn advances preset time via its internal FPS estimate rather than exact sample-timestamp assignment.
  - **Pause-Resize Frozen-Snapshot Policy (`F13`):** Stock `butterchurn@2.6.7` uses a default non-preserved WebGL2 backing store (`preserveDrawingBuffer: false`), so resizing the WebGL canvas via `setRendererSize(w, h)` while paused would clear the presented frame unless another `visualizer.render()` were called — and MuseBoard strictly forbids hidden `visualizer.render()` calls while paused (`0` render calls). Therefore, on transition into `paused` or `isStaleInput`, `ButterchurnRendererInstance` captures a lightweight 2D snapshot canvas synchronously after the final active frame (while the drawing buffer is still populated) and displays it as a paused overlay; any `resize(w, h, dpr)` while paused CSS-scales the frozen 2D snapshot cleanly and records `(pendingWidth, pendingHeight)` without calling `setRendererSize` or `visualizer.render()`. On resume, it applies the deferred `setRendererSize(pendingWidth, pendingHeight)`, hides the snapshot overlay, and resumes `visualizer.render(...)`.
  - **Context-Loss & Restoration Recreation Policy (`F11`):** Phase 0 Chromium verification proved that calling `visualizer.render()` on the existing `butterchurn@2.6.7` instance after `webglcontextrestored` silently renders `0` non-zero pixels (all black, no thrown error) because Butterchurn's compiled shader programs, FBOs, and textures are invalidated by context loss and are not recompiled internally. Therefore, on `webglcontextrestored` (or reactivation from `evicted_budget`), `ButterchurnRendererInstance` MUST replace the `<canvas>`, call `butterchurn.createVisualizer(null, freshCanvas, opts)` + `setRendererSize(...)` + `loadPreset(activePreset, 0)`, reset the 1,024-byte adapter ring to center byte `128`, and resume rendering on the fresh instance (`recreateAfterRestoreOk: true`, `19,200` non-zero pixels verified).
  - **Seed rule:** Set `capabilities.supportsSeed: false` on `butterchurn`. Never globally patch `Math.random` (which would couple independent panes) and never fork upstream to manufacture seed support.
  - **AudioContext verification:** Phase 0 Chromium WebGL2 smoke confirmed `createVisualizer(null, canvas, opts)` renders cleanly with zero `AudioContext` or `AudioWorkletNode` (`butterchurnNullContextOk: true`). If any target browser later requires a non-null context, pass a silent unattached `AudioContext` while staying on Option A `render({ audioLevels })` (reserving Option C `AudioWorkletNode` strictly as last-resort fallback).

### 3.3 Stock Butterchurn Adapter-Local Property Inventory (Plugin `02` Only)

These properties exist **only inside `frontend/src/visualization/plugins/butterchurn/adapter.ts`** and NEVER appear in core `TypedSignalFrame`:

| Adapter Property | Stock Butterchurn Symbol (`2.6.7` @ `d90f271b`) | Type & Exact Size | Class | Muse EEG Mapping (Option A) | Effective Runtime Behavior & Disclosure |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `bc.waveform.mono` | `audioLevels.timeByteArray` | **`Uint8Array[1024]`**, `[0..255]` (`128` = `0 µV`) | **`MECHANICAL`** | `round((L + R) / 2)` (or mirrored mono) @ `256 Hz`, `4.0 s` window; center-padded `128` during warmup | `byte = clamp(round(128 + ((uV - dc) / V_ref) * 127), 0, 255)` + clip count; quantization error `≤ ±0.5 LSB` (`±V_ref / 254`). |
| `bc.waveform.left` | `audioLevels.timeByteArrayL` | **`Uint8Array[1024]`**, `[0..255]` | **`MECHANICAL`** | `Slot A (Left)` `time_series` channel/source | Same fixed linear `V_ref` scaling + detrend + `128` warmup padding. |
| `bc.waveform.right` | `audioLevels.timeByteArrayR` | **`Uint8Array[1024]`**, `[0..255]` | **`MECHANICAL`** | `Slot B (Right)` `time_series` channel/source | Same fixed linear `V_ref` scaling + detrend + `128` warmup padding. |
| `bc.spectrum.internal_fft` | Internal `fft.timeToFrequencyDomain` | Internal FFT over 1,024-byte waveform | **`MECHANICAL`** *(engine-internal)* | Driven indirectly by supplied EEG waveform (backend Welch PSD is NOT injected) | **RED caveat in `ⓘ`:** Internal FFT uses audio-bucket splits; verify true Hz in Scientific PSD / Spectrogram panes. |
| `bc.bands.internal_levels` | Internal `bass`, `mid`, `treb`, `*_att`, `vol` (`AudioLevels`) | Internal floats (`≈ 1.0` nominal) | **`NO_DIRECT_EQUIVALENT`** *(engine-internal)* | Computed internally by `AudioLevels.updateAudioLevels()` | **Read-only UI + RED caveat in `ⓘ`:** Running `longAvg` AGC & `*_att` smoothing always active in stock build; conceals absolute µV amplitude ratios. |
| `bc.clock.step` | `render({ elapsedTime })` (only when unpaused, non-stale & `> 0`) | `float > 0` | **`MECHANICAL`** *(approximate)* | Stopped when paused or stale (0 `render()` calls); positive `tick.hostDeltaSec` when running (no extra replay-speed factor) | **RED caveat in `ⓘ`:** Stock engine estimates FPS internally rather than binding preset `time` strictly to sample timestamps. |
| `bc.engine.random` | Global `Math.random()` (`noise.js`, `presetEquationRunner.js`) | Non-seeded PRNG | **`ENGINE_INTERNAL`** | `capabilities.supportsSeed: false` | **RED caveat in `ⓘ`:** Stock Butterchurn uses unseeded `Math.random()` — exploratory visuals are NOT seed-reproducible. |

---

## 4. Complete Engine-Independent Typed Signal & Plugin Contract (`F01–F05`, `F08`, `C2-A`–`C2-H`)

All core TypeScript types below are self-contained (zero dangling type references, zero `any`, zero Butterchurn symbols) and mirrored 1:1 by strict Pydantic v2 models (`FiniteFloat`, `extra="forbid"`) in `backend/visualization/contracts.py`.

### 4.1 Core Enums, Coordinates, Discontinuities & Wire Envelopes (`C2-B`, `C2-E`)

```typescript
export type PropertyCompatibilityClass =
  | "DIRECT"
  | "MECHANICAL"
  | "NO_DIRECT_EQUIVALENT"
  | "ENGINE_INTERNAL";

export type TimestampSource = "sample-relative" | "sdk-source";

export type ElapsedOrigin = "capture_start" | "live_session_start";

export type SourceDiscontinuityReason =
  | "none"
  | "channel_layout_change"
  | "sample_clock_discontinuity"
  | "host_arrival_gap";

export type ResetReason =
  | "seek"
  | "loop_wrap"
  | "source_switch"
  | "config_change"
  | "source_discontinuity"
  | "viz_queue_drop";

export type NumericValidityStatus =
  | "valid"
  | "warming_up"
  | "flat"
  | "insufficient_data"
  | "gapped"
  | "viz_queue_drop"
  | "zero_denominator"
  | "blocked_independent_clocks"
  | "blocked_independent_streams";

export type AlignmentMode =
  | "shared_clock"            // Same live run_id or same capture_id (verified simultaneous ADC clock)
  | "linked_playback_offset"  // Distinct captures coordinated by a PlaybackGroup + explicit sync_offset_us
  | "independent_streams";    // Unlinked streams (e.g., Live EEG vs Saved Baseline)

export type ChannelAggregationKind =
  | "single_channel"
  | "multi_channel_independent"
  | "pre_fft_waveform_mean"   // waveform_mix_mean -> PSD(mean(channels))
  | "post_fft_power_mean";    // spectral_power_mean -> mean(PSD(channels))

export interface DerivationProvenance {
  readonly streamOutputKey: string;
  readonly producerId: string;       // e.g., "source:live", "source:replay", "transform:welch_psd"
  readonly producerVersion: string;  // Semver
  readonly sourceRunId?: string;
  readonly captureId?: string;
  readonly inputOutputKeys: readonly string[];
  readonly paramsHash: string;
}

export interface ReplayPositionMeta {
  readonly playbackInstanceId: string;
  readonly playbackGroupId: string | null;
  readonly playbackPositionSec: number;
  readonly loopEpoch: number;
  readonly speed: number;
  readonly paused: boolean;
}

/** Window coordinate metadata for spectral and relational outputs (unambiguous across differing clocks). */
export interface WindowCoordinate {
  readonly startSequence: number;
  readonly endSequence: number;
  readonly startSampleTimestampUs: number;
  readonly endSampleTimestampUs: number;
  readonly timestampSource: TimestampSource;
  readonly centerElapsedSec: number;
  readonly elapsedOrigin: ElapsedOrigin;
  readonly windowSampleCount: number;
  readonly replay: ReplayPositionMeta | null;
}

export type ResetScope =
  | { readonly kind: "stream"; readonly deliverySlotId: string; readonly streamOutputKey: string; readonly streamEpoch: number }
  | { readonly kind: "pane_binding"; readonly paneBindingRevision: number; readonly deliverySlotId?: string }
  | { readonly kind: "subscriber_ws"; readonly deliverySlotId: string; readonly subscriberDropCount: number };

export interface ResetEvent {
  readonly scope: ResetScope;
  readonly reason: ResetReason;
  readonly loopEpoch: number | null;
  readonly playbackPositionSec: number | null;
}
```

### 4.2 Contiguous-Batch `TimeSeriesFrame` & Typed Derived Payloads (`F02`, `C2-B`)

**Contiguous-Batch Invariant (`C2-B`):** Every `TimeSeriesFrame` contains `1 <= N <= 64` strictly contiguous samples (`MAX_BATCH_SAMPLES = 64`). Any discontinuity (`channel_layout_change`, `sample_clock_discontinuity`, `host_arrival_gap > 1.0 s`, seek, loop wrap, or `vizTransportDropCount > 0`) **MUST** end the prior batch immediately before the break and begin a fresh batch whose index `0` is the first post-break sample with `discontinuityBeforeFirstSample` populated. Original per-sample coordinates (`sampleSequences`, `sampleTimestampsUs`, `elapsedSecs`) are preserved for every sample in the batch so batching NEVER alters numerical or marker timing. For live streams without an active capture recording, `elapsedSecs` uses `monotonic() - live_session_start` (`elapsedOrigin: "live_session_start"`).

```typescript
export interface ChannelMeta {
  readonly channelId: string; // e.g., "TP9", "AF7", "mix:mean(TP9,AF7,AF8,TP10)", "residual:B-A"
  readonly label: string;
  readonly units: "uV" | "G" | "dps" | "au";
  readonly aggregationKind: ChannelAggregationKind;
}

export interface CanonicalBands {
  readonly delta: number; // 0.5-4 Hz (uV^2)
  readonly theta: number; // 4-8 Hz (uV^2)
  readonly alpha: number; // 8-13 Hz (uV^2)
  readonly beta: number;  // 13-30 Hz (uV^2)
  readonly gamma: number; // 30-100 Hz (uV^2)
}

/** 1. Contiguous calibrated time-series batch (raw EEG, pre-FFT waveform mix, or waveform residual B - A). */
export interface TimeSeriesFrame {
  readonly schemaVersion: 1;
  readonly kind: "time_series";
  readonly domain: "raw_signal" | "waveform_residual";
  /** Scoped strictly to this stream/transform (source streamEpoch or transform processorEpoch; C3-C). */
  readonly streamEpoch: number;
  readonly provenance: DerivationProvenance;
  readonly sampleRateHz: number;
  readonly timestampSource: TimestampSource;
  readonly elapsedOrigin: ElapsedOrigin;
  readonly replay: ReplayPositionMeta | null;
  readonly discontinuityBeforeFirstSample: SourceDiscontinuityReason;
  readonly gapDurationBeforeFirstSampleSec: number;
  readonly vizTransportDropCountBeforeBatch: number;
  readonly channels: readonly ChannelMeta[];
  /** Per-sample original coordinates (all length N, 1 <= N <= 64; strictly contiguous). */
  readonly sampleSequences: readonly number[];
  readonly sampleTimestampsUs: readonly number[];
  readonly elapsedSecs: readonly number[];
  /** Batched finite values: samples[sampleIdx][channelIdx] (length N x C; never NaN/Infinity). */
  readonly samples: readonly (readonly number[])[];
  /** Populated when domain === "waveform_residual". */
  readonly residualMeta?: {
    readonly alignmentMode: "shared_clock" | "linked_playback_offset";
    readonly syncOffsetUs: number;
    readonly appliedSampleLag: number;
    readonly subSampleResidualUs: number;
  };
}

/** Per-channel nonnegative Welch PSD entry. */
export interface ChannelSpectrum {
  readonly channelId: string;
  readonly aggregationKind: ChannelAggregationKind; // Distinguishes PSD(mean(ch)) vs mean(PSD(ch))
  readonly status: NumericValidityStatus;
  readonly psdUv2PerHz: readonly number[] | null; // Strictly >= 0 when status === "valid"
  readonly bandsUv2: CanonicalBands | null;
  readonly bandsRelative: CanonicalBands | null;  // null if total 0.5-100 Hz power <= 1e-12 uV^2
  readonly centroidHz: number | null;             // null when flat / total <= 1e-12
  readonly spectralEntropy: number | null;        // [0..1]; null when flat / < 2 bins
  readonly dominantHz: number | null;
}

/** 2. Nonnegative per-channel Welch PSD (raw channels, pre-FFT mix, post-FFT mean, or PSD(B - A)). */
export interface PsdSpectrumFrame {
  readonly schemaVersion: 1;
  readonly kind: "psd_spectrum";
  readonly inputDomain: "raw_signal" | "waveform_residual"; // Explicitly distinguishes PSD(x) vs PSD(B - A)
  /** Scoped strictly to this transform instance's processorEpoch (C3-C). */
  readonly streamEpoch: number;
  readonly window: WindowCoordinate;
  readonly provenance: DerivationProvenance;
  readonly sampleRateHz: number;
  readonly windowSamples: number;
  readonly hopSamples: number;
  readonly windowFn: "hann_periodic";
  readonly detrend: "constant" | "none";
  readonly scaling: "density";
  readonly units: "uV^2/Hz";
  readonly frequenciesHz: readonly number[]; // Exact bin centers in 0.5..100 Hz
  readonly channels: readonly ChannelSpectrum[];
}

/** 3. Signed spectral difference PSD_B(f) - PSD_A(f) (strictly distinct from PSD(B - A)!). */
export interface SignedSpectralDeltaFrame {
  readonly schemaVersion: 1;
  readonly kind: "signed_spectral_delta";
  /** Scoped strictly to this delta transform's processorEpoch (C3-C). */
  readonly streamEpoch: number;
  readonly inputWindowA: WindowCoordinate; // Unambiguous coordinate for A (or fixed baseline range)
  readonly inputWindowB: WindowCoordinate; // Unambiguous coordinate for B
  readonly baselinePolicy?: "fixed_range_mean" | "live_window_vs_replay_window" | "paired_window";
  readonly provenance: DerivationProvenance;
  readonly labelA: string;
  readonly labelB: string;
  readonly alignmentMode: AlignmentMode;
  readonly syncOffsetUs: number | null;
  readonly status: NumericValidityStatus;
  readonly units: "signed_uV^2/Hz";
  readonly frequenciesHz: readonly number[];
  readonly psdDeltaUv2PerHz: readonly number[] | null; // Signed: negative, zero, or positive
  readonly bandDeltaUv2: Readonly<Record<keyof CanonicalBands, number | null>> | null;
  readonly bandLog2Ratio: Readonly<Record<keyof CanonicalBands, number | null>> | null;
  readonly bandLog2Status: Readonly<Record<keyof CanonicalBands, NumericValidityStatus>>;
  readonly deltaCentroidHz: number | null;
  readonly deltaEntropy: number | null;
}

/** 4. Binary relational metrics f(A, B) with hard shared-clock gate for coherence & Hilbert phase. */
export interface RelationalMetricsFrame {
  readonly schemaVersion: 1;
  readonly kind: "relational_metrics";
  /** Scoped strictly to this delta transform's processorEpoch (C3-C). */
  readonly streamEpoch: number;
  readonly inputWindowA: WindowCoordinate;
  readonly inputWindowB: WindowCoordinate;
  readonly provenance: DerivationProvenance;
  readonly labelA: string;
  readonly labelB: string;
  readonly alignmentMode: AlignmentMode;
  readonly syncOffsetUs: number | null;
  readonly appliedSampleLag: number | null;
  readonly subSampleResidualUs: number | null;
  readonly windowSamples: number;
  readonly pearsonR: number | null;
  readonly pearsonStatus: NumericValidityStatus;
  /** Strictly null + "blocked_independent_clocks" unless alignmentMode === "shared_clock"! */
  readonly coherenceFrequenciesHz: readonly number[] | null;
  readonly coherence: readonly number[] | null;
  readonly coherenceStatus: NumericValidityStatus;
  readonly phaseDiffRad: number | null;
  readonly phaseStatus: NumericValidityStatus;
}

export type TypedSignalFrame =
  | TimeSeriesFrame
  | PsdSpectrumFrame
  | SignedSpectralDeltaFrame
  | RelationalMetricsFrame;

export type SignalPayloadKind = TypedSignalFrame["kind"];

/**
 * Explicit wire-level WebSocket transport envelope (WS /api/visualization/ws/{stream_output_key}).
 * Common top-level `streamOutputKey` and `streamEpoch` appear on EVERY variant so decoding is uniform (C3-C).
 * Subscriber-local WS backpressure drops use `scope: "subscriber_ws"` and NEVER bump upstream `streamEpoch`.
 */
export interface StreamEnvelopeHeader {
  readonly streamOutputKey: string;
  readonly streamEpoch: number;
}

export type StreamEnvelope =
  | (StreamEnvelopeHeader & {
      readonly envelopeType: "data";
      readonly outputId: string;
      readonly payload: TypedSignalFrame;
    })
  | (StreamEnvelopeHeader & {
      readonly envelopeType: "status";
      readonly outputId: string;
      readonly scope: "upstream_stream" | "subscriber_ws";
      readonly slotState: "warming_up" | "gapped" | "ended" | "paused" | "error";
      readonly reason: NumericValidityStatus | string;
      readonly processorDropCount: number;  // Upstream source/processor drops (shared scope)
      readonly subscriberDropCount: number; // This WS connection's local drops only (isolated scope)
      readonly detail?: string;
    })
  | (StreamEnvelopeHeader & {
      readonly envelopeType: "reset";
      readonly scope: "upstream_stream" | "subscriber_ws";
      readonly reason: ResetReason;
      readonly loopEpoch: number | null;
      readonly playbackPositionSec: number | null;
      readonly subscriberDropCount: number;
    })
  | (StreamEnvelopeHeader & {
      readonly envelopeType: "end";
      readonly reason: "capture_eof" | "live_session_ended" | "transform_closed";
      readonly finalSequence: number | null;
    });
```

### 4.3 Edge-Case, Signed-Symlog, Channel-Mix & Reproducibility Rules (`F02`, `F08`, `C2-B`, `C2-F`)

1. **Zero `NaN` / `Infinity` Serialization:** Backend Pydantic models enforce `FiniteFloat` and frontend `decode.ts` rejects any non-finite value. Undefined values serialize as `null` + `NumericValidityStatus` (`"flat"`, `"warming_up"`, `"insufficient_data"`, `"gapped"`, `"viz_queue_drop"`, `"zero_denominator"`, `"blocked_independent_clocks"`, `"blocked_independent_streams"`). Never invent samples to fill unavailable data.
2. **Pre-FFT Waveform Mix vs. Post-FFT Spectral Power Mean (`C2-B`):**
   - `waveform_mix_mean` averages selected time-series channels **before** `welch_psd`, yielding **`PSD(mean(channels))`** (`aggregationKind: "pre_fft_waveform_mean"`, where opposite-phase signals cancel!).
   - `spectral_power_mean` averages per-channel Welch PSD curves **after** `welch_psd`, yielding **`mean(PSD(channels))`** (`aggregationKind: "post_fft_power_mean"`, where opposite-phase signals preserve power!).
   - Never use an ambiguous `MEAN_ALL` selector!
3. **Signed vs. Nonnegative Spectrogram Scaling & Symlog Clipping (`C2-B`):**
   - Nonnegative `psd_spectrum`: linear `clamp(P / P_max, 0, 1)` OR calibrated dB `10 * log10(max(P, 1e-12) / P_ref)` over fixed `[minDb, maxDb]`.
   - Signed `signed_spectral_delta`: **never apply `log10(ΔP)`!** Diverging blue–neutral–red colormap centered at `0` using fixed **Linear Signed** `clamp(ΔP / ΔP_max, -1, +1)` OR **clamped Symmetric Log (`symlog`)**:
     $$y = \operatorname{clamp}\!\left(\operatorname{sign}(\Delta P) \cdot \frac{\log_{10}(1 + |\Delta P| / s_0)}{\log_{10}(1 + \Delta P_{\max} / s_0)},\ -1,\ +1\right)$$
     with `s_0 > 0` (default `0.1 µV²/Hz`), `ΔP_max > 0`, and explicit `clippedBinCount` tracking when `|ΔP| > ΔP_max`.
4. **Scaling & Quantization Tolerances (`F08`):**
   - Unclipped continuous floats: `4×` waveform amplitude yields exact `4×` linear amplitude (`rtol = 1e-6` float32 / `1e-12` float64) and **`16×` PSD power** ($P \propto A^2$).
   - 8-bit quantization inside `plugins/butterchurn/adapter.ts`: rounding error up to `±0.5 LSB` (`±V_ref / 254`); tests assert `|actualByte - round(expectedByte)| <= 1`.
5. **Corrected Three-Tier Reproducibility Guarantee (`F08`, `C2-F`):**
   - **Tier 1 (Guaranteed):** Repeatable numerical backend DSP (`welch_psd`, `dual_delta`, `sync_anchors`) within `rtol = 1e-12, atol = 1e-12` on same host/SciPy, plus deterministic calibrated plots (`01 Raw`, `03 Waveform`, `04 Spectrogram`, `05 PSD & 5-Band`, `06 Dual Delta`) from a saved `ExperimentSpec` + recordings.
   - **Tier 2 (Supported ONLY where `capabilities.supportsSeed === true`):** Seeded creative replay applies only to renderers exposing an instance-isolated seed API (e.g., future `p5.js` instance-mode `p.randomSeed()`). **Stock `butterchurn@2.6.7` declares `supportsSeed: false`** because `noise.js` / `presetEquationRunner.js` call unseeded `Math.random()`.
   - **Tier 3 (Explicitly NOT guaranteed):** Cross-GPU / cross-browser bit-for-bit pixel identity.

### 4.4 Declarative Transform Wiring, Channel Projection, Scoped Epochs & Separated Ingest/Render Lifecycle (`C2-A`, `C2-E`, `C2-H`, `C3-A`–`C3-D`)

```typescript
/** Declarative plugin-specific editable setting schema rendered generically by SettingsDrawer (C2-A). */
export type ConfigFieldSpec =
  | { readonly key: string; readonly label: string; readonly type: "number"; readonly min: number; readonly max: number; readonly step: number; readonly unit?: string }
  | { readonly key: string; readonly label: string; readonly type: "boolean" }
  | { readonly key: string; readonly label: string; readonly type: "enum"; readonly options: readonly { readonly value: string; readonly label: string }[] };

/** Typed channel & aggregation selection preserved end-to-end across direct, transform & saved refs (C3-A). */
export interface ChannelProjectionSpec {
  readonly channels: readonly string[] | "ALL"; // Explicit channel IDs in order (never guessed by index!)
  readonly aggregationKind: ChannelAggregationKind;
}

/** User-facing source picker slot (shown in InputControls). */
export interface UserInputSlotSpec {
  readonly slotId: string; // e.g., "signal", "left", "right", "slotA", "slotB"
  readonly label: string;
  readonly required: boolean;
  readonly acceptedKinds: readonly SignalPayloadKind[];
  readonly acceptedUnits: readonly string[];
  readonly channelArity: "single" | "multi" | "any";
  readonly quickCycleEligible: boolean;
}

/** Concrete typed stream slot delivered into VisualizationRendererInstance.ingest(event). */
export interface DeliverySlotSpec {
  readonly deliverySlotId: string;
  readonly acceptedKinds: readonly SignalPayloadKind[];
}

export interface UserSlotBinding {
  readonly slotId: string;
  readonly streamOutputKey: string;
  readonly outputId: string;
  readonly payloadKind: SignalPayloadKind;
  readonly units: string;
  readonly projection: ChannelProjectionSpec; // Preserved verbatim into StreamSubscriptionRequest (C3-A)
}

/**
 * Pure declarative subscription request resolved by TransformBinder (C2-A, C3-A, C3-B, C4-A).
 * `subscriptionKey` is a stable logical label within the pane (e.g., "slot:left", "tx:dual_delta").
 * Plugin authors NEVER manage HTTP retries or acquisition tokens: host `TransformBinder` mints a fresh
 * `acquisition_token` per effective backend change so retries reuse it and replacements never collide (C4-A).
 */
export type StreamSubscriptionRequest =
  | {
      readonly subscriptionKey: string; // Stable logical subscription label inside pane (C4-A)
      readonly deliverySlotId: string;
      readonly mode: "direct";
      readonly streamOutputKey: string;
      readonly outputId: string;
      /** Validated server-side on POST /leases; projected client-side by StreamManager before ingest() (C3-A). */
      readonly projection: ChannelProjectionSpec;
    }
  | {
      readonly subscriptionKey: string; // Stable logical subscription label inside pane (C4-A)
      readonly deliverySlotId: string;
      readonly mode: "transform";
      readonly transformId: string;
      readonly transformVersion: string;
      readonly inputBindings: Readonly<
        Record<
          string,
          {
            readonly streamOutputKey: string;
            readonly outputId: string;
            readonly projection: ChannelProjectionSpec; // Preserved into backend SharingKey! (C3-A)
          }
        >
      >;
      readonly params: Readonly<Record<string, unknown>>;
      readonly outputId: string;
      readonly outputProjection?: ChannelProjectionSpec;
    };

/** Resolved slot metadata delivered via onBindingsChange() so describeMapping() never guesses channels (C3-A). */
export interface ResolvedSlotMeta {
  readonly deliverySlotId: string;
  readonly sourceLabel: string;
  readonly streamOutputKey: string;
  readonly outputId: string;
  readonly projection: ChannelProjectionSpec;
  readonly streamEpoch: number;
}

/** Marker overlay item mapped from existing GET /api/captures/{id}/markers (zero raw EEG values; C2-H). */
export interface MarkerOverlayItem {
  readonly id: string;
  readonly captureId: string;
  readonly kind: "point" | "range_start" | "range_end";
  readonly label: string;
  readonly tags: readonly string[];
  readonly displayAtSeconds: number; // Mapped through range bounds & confirmed sync_offset_us
  readonly originalAtSeconds: number;
  readonly rangeId: string | null;
  readonly revision: number;
  readonly isSyncAnchor: boolean; // true when tags include "sync_anchor:blink_pulse"
}

export interface IncompatibleInputError {
  readonly code: "incompatible_payload_kind" | "incompatible_units" | "incompatible_rate" | "missing_channel";
  readonly slotId: string;
  readonly expected: string;
  readonly actual: string;
  readonly message: string;
}

export type SlotReadinessState =
  | "unbound"
  | "warming_up"
  | "ready"
  | "gapped"
  | "paused"
  | "ended"
  | "incompatible"
  | "error";

/**
 * Delivered EXACTLY ONCE per arriving validated data/status envelope (never repeated per RAF tick; C3-D).
 * Direct subscriptions deliver already-projected frames matching `projection.channels` (C3-A).
 * Independent streams retain distinct per-slot `streamEpoch` values coexisting under `paneBindingRevision` (C3-C).
 */
export interface DataIngestEvent {
  readonly paneBindingRevision: number;
  readonly deliverySlotId: string;
  readonly streamOutputKey: string;
  readonly streamEpoch: number; // Scoped strictly to this deliverySlotId's stream/transform
  readonly slotState: SlotReadinessState;
  readonly frame: TypedSignalFrame | null; // Non-null on "data"; null on "status"/"end"/"incompatible"
  readonly error: IncompatibleInputError | string | null;
  readonly processorDropCount: number;
  readonly subscriberDropCount: number;
}

/**
 * Host-managed RAF draw tick throttled to pane `maxFps`; invoked ONLY when active (visible & resident)
 * and `!paused` (C3-D). Never carries duplicate sample batches.
 */
export interface RenderTickState {
  readonly paneBindingRevision: number;
  readonly clockOwnerSlotId: string;
  readonly hostTimestampMs: number;
  readonly hostDeltaSec: number;
  /** Elapsed recording delta since previous render tick (already incorporates backend replay speed; C2-E). */
  readonly recordingDeltaSinceLastRenderSec: number;
  readonly hasNewDataSinceLastRender: boolean;
  /** True when live input has produced no new samples past MuseBoard's 5 s stale-input threshold (C3-D). */
  readonly isStaleInput: boolean;
  readonly staleDurationSec: number;
  readonly paused: boolean;
  readonly slotEpochs: Readonly<Record<string, number>>; // Independent current epoch per deliverySlotId (C3-C)
}

export interface RendererCapabilities {
  readonly gpuContextKind: "none" | "canvas2d" | "webgl" | "webgl2";
  /** Number of resident WebGL contexts required before mount() (0 for raw/Canvas2D; C2-D). */
  readonly gpuContextsRequired: number;
  readonly supportsFixedScaling: boolean;
  readonly supportsDetrend: boolean;
  readonly supportsDynamicNormalizationToggle: false; // Deferred in v1 per UD-01a
  readonly supportsSmoothingToggle: false;            // Deferred in v1 per UD-01a
  readonly supportsPresetCatalog: boolean;
  readonly supportsSeed: boolean; // FALSE for stock butterchurn@2.6.7 (C2-F)
  readonly engineInternalEffects: readonly string[];
}

export interface DriverMappingEntry {
  readonly id: string;
  /** Strictly concise single-line text shown in the (ⓘ) popover (one line per mapping or caveat). */
  readonly line: string;
  /** "caveat" renders in RED inside the (ⓘ) popover. */
  readonly severity: "normal" | "caveat";
  readonly compatibilityClass: PropertyCompatibilityClass;
  readonly activeLayer: "mapping" | "engine_internal" | "telemetry";
}

export interface VisualizationRendererInstance<TConfig> {
  /** Cancellable async mount; called ONLY after GpuContextLeasePool grants gpuContextsRequired (C2-D/E). */
  mount(container: HTMLElement, signal: AbortSignal): Promise<void>;
  /**
   * Ingests ONE unique arriving data/status envelope into bounded buffers (zero GPU draw calls here; C3-D).
   * Continues running while `suspended_hidden` so hidden resident panes stay current without duplicating samples.
   */
  ingest(event: DataIngestEvent): void;
  /**
   * Host-throttled RAF draw callback (maxFps); NOT called while `paused` or `suspended_hidden` (C3-D).
   * Scientific renderers skip redundant redraws when `!tick.hasNewDataSinceLastRender && !dirty`.
   */
  render(tick: RenderTickState): void;
  /** Scoped reset handler (flushes only affected deliverySlotId or full pane; C3-C). */
  reset(event: ResetEvent): void;
  /** Delivers updated slot/channel metadata whenever bindings or projections change (C3-A). */
  onBindingsChange(meta: Readonly<Record<string, ResolvedSlotMeta | null>>, paneBindingRevision: number): void;
  onConfigChange(nextConfig: TConfig): void;
  onMarkersChange?(markers: readonly MarkerOverlayItem[]): void;
  onVisibilityChange(visible: boolean): void;
  resize(width: number, height: number, dpr: number): void;
  describeMapping(): readonly DriverMappingEntry[];
  /** Strictly idempotent; MUST release WebGL context / WEBGL_lose_context if owned (C2-D). */
  dispose(): void;
}

export interface VisualizationPluginDescriptor<TConfig> {
  readonly pluginId: string;
  readonly pluginVersion: string;
  readonly contractVersion: 1;
  readonly configSchemaVersion: 1;
  readonly displayName: string;
  readonly mode: "raw" | "exploratory" | "scientific";
  readonly userInputSlots: readonly UserInputSlotSpec[];
  readonly deliverySlots: readonly DeliverySlotSpec[];
  readonly configFields: readonly ConfigFieldSpec[]; // Rendered generically by SettingsDrawer (C2-A)
  readonly capabilities: RendererCapabilities;
  defaultConfig(): TConfig;
  validateConfig(raw: unknown): TConfig;
  migrateConfig?(fromVersion: number, raw: unknown): TConfig;
  /** Pure declarative resolver preserving ChannelProjectionSpec into backend/direct subscriptions (C2-A, C3-A). */
  resolveSubscriptions(
    userBindings: Readonly<Record<string, UserSlotBinding | null>>,
    config: TConfig,
  ): readonly StreamSubscriptionRequest[];
  /** Synchronous, resource-free factory; async/GPU setup occurs strictly inside mount(container, signal) (C2-E). */
  createInstance(init: {
    readonly paneId: string;
    readonly initialConfig: TConfig;
    readonly onContextLost?: () => void;
    readonly onContextRestored?: () => void;
    readonly onFatalError?: (err: Error) => void;
  }): VisualizationRendererInstance<TConfig>;
}
```

---

## 5. Cross-Engine Canonical Property Matrix (Superset)

| Typed Payload / Property | Class | `01 None (Raw)` | `02 Butterchurn` (`2.6.7` Option A) | `03 Waveform` | `04 Spectrogram` | `05 PSD & 5-Band` | `06 Dual Delta` | Future `p5.js` / `VisPy` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `time_series` (`raw_signal`, µV, contiguous batch `≤ 64`) | **`DIRECT`** | **Primary** | Adapter-local `Uint8Array[1024]` L/R (`128` warmup pad) | **Primary** | Via `resolveSubscriptions` → `welch_psd` | Via `resolveSubscriptions` → `welch_psd` | **Slot A & Slot B** | **Primary** |
| `time_series` (`waveform_residual`, µV) | **`DIRECT`** | Selectable | Selectable as Left/Right | Selectable | Via `welch_psd` → **`PSD(B−A)`** | Via `welch_psd` → **`PSD(B−A)`** | **Output `waveform_residual`** | Selectable |
| `psd_spectrum` (per-ch `0.5–100 Hz`, `µV²/Hz`; pre-FFT mix vs post-FFT mean) | **`DIRECT`** | *(Rejected)* | *(Not injected; stock internal FFT runs on 1,024-byte waveform)* | *(Rejected)* | **Primary** (`Linear`/`dB`) | **Primary** | Shared upstream for `PSD_B − PSD_A` | **Primary** |
| `signed_spectral_delta` (`PSD_B − PSD_A`, `±µV²/Hz`) | **`DIRECT`** | *(Rejected)* | *(Rejected)* | *(Rejected)* | **Primary diverging** (`Linear Signed`/`Clamped Symlog`) | **Selectable delta view** | **Output `signed_spectral_delta`** | **Primary** |
| `relational_metrics` (`ρ`, shared-clock-gated `C(f)` & `Δφ`) | **`DIRECT`** | — | — | — | — | — | **Output `relational_metrics`** | **Primary** |
| `StreamEnvelope` (`data`/`status`/`reset`/`end`) + scoped `streamEpoch` + `ingest()`/`render()` | **`DIRECT`** | Full handling | Drops stale slot epoch; ingests once/batch; stops `render()` on pause/stale | Breaks trace + `reset()` | Gap/drop columns + `reset()` | Status pill + `reset()` | Per-slot epochs + `reset()` | Full handling |
| `MarkerOverlayItem[]` (from `GET /api/captures/{id}/markers`) | **`DIRECT`** | Overlay | Optional badge | Vertical lines & spans | Top ticks | Range summary scope | Confirmed `offset_us` | Overlay |
| Fixed `V_ref`/`P_ref` & constant detrend (`UD-01a`) | **`MECHANICAL`** | Display center | Adapter `V_ref` & detrend | Fixed `±µV` + detrend | Fixed `P_max`/`dB`/`symlog s₀` | Fixed Y-axis | Fixed `±µV`/`±µV²/Hz` | Configurable |
| Dynamic normalization / extra smoothing / onset triggers | **`NO_DIRECT_EQUIVALENT`** | Never | **Stock engine-internal (read-only + RED caveat)** | Never | Never | Never (`UD-01a` deferred) | Never | Deferred (`UD-01a`) |
| Seeded creative replay (`supportsSeed`) | **`ENGINE_INTERNAL`** | N/A | **`false` (unseeded `Math.random()`, RED caveat)** | Deterministic (`Tier 1`) | Deterministic (`Tier 1`) | Deterministic (`Tier 1`) | Deterministic (`Tier 1`) | `true` where supported |

---

## 6. Minimal Extension Example: Adding Another Renderer With Custom Settings (`F01`, `C2-A`, `C3-A`, `C3-D`)

Adding a brand-new renderer with a custom editable setting (e.g., `fixture-rms-meter` with `windowMs: number`) requires touching **only 2 locations**:

1. **Create `frontend/src/visualization/plugins/fixture-rms-meter/index.ts`** exporting a `VisualizationPluginDescriptor<{ readonly windowMs: number }>`:
   - Declare `userInputSlots`, `deliverySlots`, `configFields: [{ key: "windowMs", label: "Window", type: "number", min: 50, max: 2000, step: 50, unit: "ms" }]`, `capabilities`, `resolveSubscriptions(...)` (preserving `userBindings[slot].projection` and a stable logical `subscriptionKey` — host `TransformBinder` owns `acquisition_token` minting and retries), and synchronous `createInstance(...)` returning a `VisualizationRendererInstance` implementing:
     - `mount(container, signal)` (cancellable),
     - **`ingest(event: DataIngestEvent)`** (appends each arriving unique sample batch once into its bounded ring buffer — zero drawing here!),
     - **`render(tick: RenderTickState)`** (draws from the ring buffer only when active and `!tick.paused`, skipping redundant redraws when `!tick.hasNewDataSinceLastRender`),
     - `reset(event: ResetEvent)` (flushes only affected `deliverySlotId` or pane),
     - `onBindingsChange(meta, paneBindingRevision)` (updates channel labels for `describeMapping()` without guessing indices),
     - `onConfigChange`, and idempotent `dispose()`.
2. **Add 1 lazy-import entry in `frontend/src/visualization/registry.ts`**:
   ```typescript
   registerPlugin("fixture-rms-meter", () => import("./plugins/fixture-rms-meter"));
   ```

**Files requiring ZERO edits:** `contracts.ts`, `decode.ts`, `transform-binder.ts`, `stream-manager.ts`, `instance-manager.ts`, `VisualizationWorkspace.tsx`, `SettingsDrawer.tsx`, `PaneHeader.tsx`, `MappingInfoPopover.tsx`, `InputControls.tsx`, `backend/visualization/*`.

---

## 7. Phase 0 Opening Execution Gate *(Executed `2026-11-30` Under Explicit Phase 0 + `F12-A` Authorization — Accepted in Codex Cycle 008)*

Source pinning (`butterchurn@2.6.7` @ `d90f271be02969d8f16a3ed6b6960c971da6eff9`), 1,024-byte buffer size, `if (elapsedTime)` wall-clock fallback, and `Math.random()` seed absence remain source-verified (`C2-F`). All three Phase 0 verification gates are executed (`CAPABILITY-MAP.md` registration remains a Phase 1 item):

- [x] **Tarball integrity & isolated eager bundling smoke:** Installed pinned `butterchurn@2.6.7` (exact SHA-512 match), `butterchurn-presets@2.4.7`, `dockview-react@8.9.0`, and `webgl-plot@1.1.2`; passed `npm run check:all && npm run build` plus isolated strict TypeScript `6.0.3` + Vite `8.3.1` (`--configLoader native`, `421 ms`, zero config-loader warnings) eager bundling of all 4 packages (zero `any`; lazy dynamic `import()` code-splitting is NOT yet tested in Phase 0 and remains a Phase 4 gate).
- [x] **Browser runtime smoke for Butterchurn Option A (`F11`):** Verified in Chromium `149.0.7827.55` (Playwright `1.61.0`, SwiftShader) with strict nonzero-exit assertions and a passing failing-negative-control check (`--fail-control` exit `1`): `createVisualizer(null, canvas, opts)` + 1,024-byte buffers rendered `19,200` non-zero pixels (`0` console/page errors); real `#bc-main` composited Butterchurn pause ran `0` `render()` calls across `250 ms` with byte-identical nonblank screenshots and evolved cleanly after 10 resumed frames; context-loss restoration proved fresh-canvas recreation (`recreateAfterRestoreOk: true`, `19,200` pixels; direct `render()` on the old instance drew `0` pixels); `dockview-react@8.9.0` emitted visibility events `[false, true]`; and `webgl-plot@1.1.2` (`newThinLinePlotter`) rendered `672` non-zero pixels.
- [x] **Calibrated (`F12-A`) — Target hardware-GPU resident WebGL2 context budget (`macOS 12.7.6` Build `21H1320`, Intel `x86_64`):** Bounded headed Chromium `149.0.7827.55` (`headless: false`) ran on real hardware GPU **`ANGLE (Intel Inc., Intel Iris Pro OpenGL Engine, OpenGL 4.1)`** (`isSoftwareRenderer: false`, `1280×800`, `DPR 1`, `320×240` canvases, `$$$ Royal - Mashup (220)`, `15` warmup + `60` sampled frames, `0` console/page errors): measured hard ceiling = **`16`** contexts (first unexpected eviction at `17`), `10` manual `WEBGL_lose_context` cycles at `cap = 6` with `0` unexpected losses; `6` resident / `2` active (`4` `suspended_hidden`) sustained **`60.1 FPS`** rAF scheduling cadence (`11.46 / 12.8 ms` mean/p95 `gl.finish()` completed work), while `6` simultaneously active Butterchurn panes sustained **`35.3 FPS`** (`28.43 / 29.0 ms` mean/p95 completed work — within `30 FPS`, below `60 FPS`) and `8` simultaneously active dropped to `26.3 FPS` (`40.0 ms` p95). Calibrates configurable default **`maxResidentWebGLContexts = 6`** (detailed breakdown in [`IMPLEMENTATION-PLAN.md`](IMPLEMENTATION-PLAN.md#phase-0-opening-runtime-smoke-bundling--target-gpu-budget-gate)).
- [ ] **Register provenance in [`docs/CAPABILITY-MAP.md`](../CAPABILITY-MAP.md)** once Phase 1 lands.
