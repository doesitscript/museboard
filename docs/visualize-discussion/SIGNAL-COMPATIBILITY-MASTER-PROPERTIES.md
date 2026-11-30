# Signal Compatibility Adapter — Master Property Inventory & SDK Specification (Draft v0.2)

> **Status:** Foundational SDK design specification (pre-implementation, revised for Codex Cycle 001 findings `F01–F10`).
> **Core Principle:** *"First, inventory every signal property the engine exposes to its visualization presets. Then determine which properties have direct EEG equivalents, which require mechanical adaptation, and which have no meaningful equivalent. The deliverable is a **signal compatibility adapter**, not a collection of custom EEG visualizations."*
> **Architecture Boundary (`F01`):** Core signal contracts (`TypedSignalFrame`, `SlotBinding`, `VisualizationPluginDescriptor`, `VisualizationRendererInstance`) are **strictly engine-independent**. Engine-specific quantization, stereo packing, and preset-driver shaping live inside each renderer's own adapter (e.g., `frontend/src/visualization/plugins/butterchurn/adapter.ts`), never forced onto raw or scientific renderers.
> **Per-Visualization Specs (First Pass):** See [`first_pass_visualizations/README.md`](first_pass_visualizations/README.md) for individual property/calculation specs for all 6 first-pass visualizations and their cross-property mapping table.
> **Naming Contract:** Strictly domain-neutral identifiers across all application code, types, routes, UI labels, and modules (zero `Winamp` naming in application surfaces).

---

## 1. Classification Taxonomy

Every signal property consumed by a visualization engine or transform is assigned to one of four classes:

| Class | Meaning | SDK Contract Rule | Default State |
| :--- | :--- | :--- | :--- |
| **`DIRECT`** | Direct 1:1 mathematical equivalent exists in Muse EEG (or deterministically in 256 Hz EEG DSP) with no semantic distortion. | Carried directly in typed calibrated frames (`µV`, `Hz`, `µV²/Hz`, `rad`, `s`) with explicit units, channel IDs, and validity status. | **Enabled** |
| **`MECHANICAL`** | Mathematical equivalent exists, but units, amplitude scale, sample rate, channel layout, or frequency range differ between audio and EEG. | Applied with explicit, documented, inspectable parameters (fixed `V_ref` / `P_ref`, DC detrend, explicit channel/slot routing, true `0.5–100 Hz` Welch bin grids). Engine-specific byte quantization lives inside that engine's adapter. | **Enabled (explicit documented parameters)** |
| **`NO_DIRECT_EQUIVALENT`** | Music-specific perceptual heuristic or dynamic distortion (e.g., running AGC `longAvg`, audio beat detection, extra smoothing `*_att`). | Never silently hidden. **If engine-internal and unavoidable in a stock build**, declare in `capabilities.engineInternalEffects`, render as **read-only** in UI controls (never an ineffective `OFF` toggle), and emit a concise **RED** caveat in `ⓘ`. **If custom adapter/transform-side**, keep isolated and subject to the reconciled scope in Section 2. | **Engine-internal: disclosed read-only · Adapter-side: OFF / deferred (`UD-01`)** |
| **`ENGINE_INTERNAL`** | Rendering, geometry, feedback-buffer, or preset-memory variable (not a biosignal input). | Owned by each renderer instance. Deterministic replay steps `renderStepSec` from the playback clock and passes a saved PRNG seed where the engine supports seeding. | **Instance-managed** |

---

## 2. Progressive User Scope Reconciliation (`F09`)

Tracing the progressive user clarifications chronologically (later user clarifications take precedence over earlier AI suggestions):

| Source & Timestamp | User Clarification | Concrete Design Impact |
| :--- | :--- | :--- |
| **`Branch · Branch` export (`2026-11-30 05:34–05:44:46`)** | Prioritize *minimum necessary mathematical adaptation* (fixed scaling, unit conversion, channel routing) to reuse existing visualizers for visual pattern discovery and hypothesis formation — not neurological claims. | Fixed `V_ref` / `P_ref`, constant detrend, explicit channel/slot bindings, and calibrated scientific panes form the core v1 Mapping Layer. |
| **`Branch · Branch` export (`2026-11-30 05:47:31`)** | Stated dynamic normalization ("when trying to map between sound and EEG worlds") should be initially out of scope / avoided until familiar with EEG; ChatGPT summarized deferring dynamic normalization, AGC, extra smoothing, and beat triggers. | Scientific panes and raw stream NEVER apply dynamic normalization; fixed scaling is the default everywhere. |
| **Antigravity Session Request #5 (after `09:44`)** | Requested ability to toggle/adjust settings per pane ("such as enabling dynamic normalization or, if there's scaling being done"), loop saved runs, select `None (Raw Stream)`, select previous runs, and inspect concise mapping info via hover/click `ⓘ`. | Per-pane Settings Drawer exposes live adjustable Mapping Layer controls (`V_ref`, `P_ref`, detrend, frequency scale, loop/speed/range) plus reactive `ⓘ` mapping info. |
| **Antigravity Session Request #8** | Established the **No-Major-Rewrite Policy**: do not fork or rewrite upstream visualizer internals unless a tweak is minor; keep stock engines even when they have critical caveats, and surface active caveats prominently in RED inside `ⓘ`. | Stock `butterchurn` is used unmodified; its unavoidable internal `AudioLevels` AGC (`longAvg`) and internal FFT are **disclosed honestly** rather than rewritten. |

### Truthful Capability-Driven UI Rule (Eliminating Misleading Toggles)

1. **Approved First-Pass Controls (Active in v1):** Fixed amplitude/power scaling (`V_ref`, `P_ref`), constant detrend (`ON`/`OFF`), frequency axis (`Linear`/`Log`), power scale (`Linear`/`dB` for nonnegative PSD; `Linear Signed`/`Symlog` for signed spectral deltas), channel/slot routing, and playback/loop/speed/range controls.
2. **Unavoidable Stock-Engine Internal Processing (Read-Only Disclosure, Never a Fake Toggle):** When a renderer's `capabilities.supportsDynamicNormalizationToggle === false` and `capabilities.engineInternalEffects` includes `"stock_audio_levels_long_avg_agc"` (as in stock `butterchurn`), the UI **MUST NOT** render an interactive `Dynamic Normalization: OFF` toggle. Instead, it renders a read-only indicator (`Engine-internal AGC: Active (stock build)`) and emits a concise **RED** caveat row in `ⓘ`.
3. **Explicit Open User Decision (`UD-01` — Adapter-Side Dynamic Normalization, Extra Smoothing `τ`, and Onset Triggers):**
   - **Tension:** The `05:47:31` conversation deferred custom dynamic normalization, extra smoothing, and onset triggers; Session Request #5 later asked for toggleable dynamic normalization/settings. Meanwhile, raw/scientific panes intentionally forbid AGC and stock Butterchurn already performs internal AGC.
   - **Recommended Default (`UD-01a`, smallest honest v1 scope):** Keep v1 controls strictly to **Mapping Layer** parameters (`V_ref`, `P_ref`, detrend, frequency/color scale, playback/loop) + read-only disclosure of stock-engine internal AGC; **defer custom adapter-side dynamic normalization, extra smoothing (`τ`), and onset triggers** to a post-v1 opt-in transform (where a future renderer with `supportsDynamicNormalizationToggle: true`, such as a `p5.js` sketch, can honor it truthfully).
   - **Alternative (`UD-01b`):** Include an opt-in (`OFF` default) adapter-side `Dynamic Normalization` / `Smoothing τ` control **strictly** on plugins whose `capabilities` declare honest support (e.g., optional display bar smoothing on `05 PSD & 5-Band`, never on raw/waveform/stock-Butterchurn).
   - *Awaiting explicit user confirmation before implementation; all contracts below model capabilities cleanly for either choice without inventing authorization.*

---

## 3. Upstream Input Audit: `Butterchurn` & Supporting Packages (`F06`)

### 3.1 Observed Package Releases vs. Unverified Details (Inspected `2026-11-30`)

| Package | Observed Release(s) | Observed Behavior (Source / Docs) | Unverified Details (Gated in Phase 0 Before Adapter Freeze) |
| :--- | :--- | :--- | :--- |
| **`butterchurn`** ([jberg/butterchurn](https://github.com/jberg/butterchurn), MIT) | `2.6.7` (npm `latest`); `3.0.0-beta.5` (prerelease lineage on GitHub) | Exposes `createVisualizer`, `loadPreset`, `setRendererSize`, `connectAudio(node)`, and `render({ audioLevels, elapsedTime })`. Passing external `{ timeByteArray, timeByteArrayL, timeByteArrayR }` skips live Web Audio `AnalyserNode` polling, **but stock Butterchurn still executes its internal FFT (`fft.timeToFrequencyDomain`) and `AudioLevels.updateAudioLevels()`** (audio-band splits + `longAvg` running AGC + `*_att` smoothing). Upstream `AudioProcessor` (`master` inspected in Cycle 001) allocates `1,024` input samples (`fftSize = 1024`) and downsamples stereo waveforms to `512` (`numSamps = 512`). **It is NOT a public injection point for backend Welch PSD (`freqByteArray`) or fixed non-AGC `bass`/`mid`/`treb`.** | Exact immutable commit SHA corresponding to npm `2.6.7` vs `3.0.0-beta.5`; whether `createVisualizer(null, canvas, opts)` succeeds without an `AudioContext` in `2.6.7`; exact byte-array length (`512` vs `1024`) accepted by `render({ audioLevels })` in the pinned tarball; ESM/CJS bundling under Vite `8.3.1` + React `19.3.0`. |
| **`butterchurn-presets`** (MIT) | `2.4.7` (npm `latest`) | Exposes `getPresets()` returning hundreds of JSON-compiled MilkDrop2 presets consumed directly by `loadPreset(preset, blendTime)`. | Bundle size / lazy chunking behavior under Vite `8.3.1`. |
| **`dockview-react`** (MIT) | `8.9.0` (npm `latest`) | Officially declares peer compatibility with React `16.8–19` (compatible with MuseBoard's React `^19.3.0`). Supports panel rendering modes (`onlyWhenVisible` vs `always`) and visibility events (`onDidVisibilityChange`). | Runtime WebGL canvas preservation vs. disposal interaction with `onlyWhenVisible` on Intel macOS `12.7.6`. |
| **`webgl-plot`** (MIT) | `1.1.2` (npm `latest`) | Zero-dependency TypeScript WebGL line plotter (`WebglPlot`, `WebglLine`, `ColorRGBA`) using native `<canvas>` contexts. | Strict TypeScript `6.0.3` compilation (`tsc`, zero `any`) and explicit WebGL context-loss handling. |

### 3.2 Butterchurn Integration Options Under the No-Major-Rewrite Policy

| Option | Mechanism | Fork / Rewrite Required? | Honest Assessment & Decision |
| :--- | :--- | :---: | :--- |
| **Option A *(Recommended Primary v1)*** | Feed fixed-scaled EEG byte waveforms directly via stock `visualizer.render({ audioLevels: { timeByteArray, timeByteArrayL, timeByteArrayR }, elapsedTime })` inside `plugins/butterchurn/adapter.ts`. | **No** (stock npm package) | **Best v1 fit.** Avoids Web Audio `AudioContext` / `AudioWorkletNode` and browser audio-rate (`48 kHz`) resampling, steps `elapsedTime` deterministically from the playback/sample clock, and preserves No-Major-Rewrite. **Disclosed limits (RED in `ⓘ`):** internal FFT treats the 512/1024-sample EEG frame through Butterchurn's built-in bin splits (not calibrated EEG Hz), and internal `AudioLevels.longAvg` dynamic normalization + `*_att` smoothing remain active. |
| **Option B *(Conditional Phase 0 Check Only)*** | Use an official, tiny non-invasive public option/hook if the pinned release tarball exposes one for bypassing `longAvg` or injecting precomputed bands. | Must be **No** (reject if patching internals is required) | Checked once during Phase 0 tarball inspection. **Assumed absent** based on current source evidence; if absent, **do not fork** — stay on Option A. |
| **Option C *(Fallback Only)*** | Feed fixed-scaled EEG through a silent `AudioWorkletNode` → `connectAudio()` (not connected to `audioContext.destination`). | **No** (stock npm package) | **Fallback only** if Phase 0 discovers pinned `2.6.7` lacks `render({ audioLevels })` or crashes without `AudioContext`. Inferior to Option A because `AudioContext` imposes hardware audio sample-rate (`44.1/48 kHz`) and `AnalyserNode` dB-clamping constraints. |

### 3.3 Stock Butterchurn Input Property Inventory (Adapter-Local to Plugin `02`)

Because core MuseBoard contracts are engine-independent (`F01`), the properties below are **owned exclusively by `frontend/src/visualization/plugins/butterchurn/adapter.ts`** and NEVER leaked into core `TypedSignalFrame`:

| Adapter Property ID | Stock Butterchurn Symbol | Type & Expected Range | Class | Muse EEG Mapping (Option A) | Effective Runtime Behavior & Disclosure |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `bc.waveform.mono` | `audioLevels.timeByteArray` | `Uint8Array[512]` *(or `1024` — verify Phase 0)*, `[0..255]` (`128` = `0 µV`) | **`MECHANICAL`** | Selected mono channel or `(Slot A + Slot B)/2` @ `256 Hz` | `byte = clamp(round(128 + ((uV - dc) / V_ref) * 127), 0, 255)` with fixed `V_ref` (default `100 µV`) + clip counter. Quantization error up to `±0.5 LSB` (`±V_ref / 254`). |
| `bc.waveform.left` | `audioLevels.timeByteArrayL` | `Uint8Array[512]` *(verify Phase 0)*, `[0..255]` | **`MECHANICAL`** | `Slot A (Left)` bound `time_series` channel/source | Same fixed linear `V_ref` scaling + detrend + clip counter. |
| `bc.waveform.right` | `audioLevels.timeByteArrayR` | `Uint8Array[512]` *(verify Phase 0)*, `[0..255]` | **`MECHANICAL`** | `Slot B (Right)` bound `time_series` channel/source | Same fixed linear `V_ref` scaling + detrend + clip counter. |
| `bc.spectrum.internal_fft` | Internal `fft.timeToFrequencyDomain` (not injectable in stock API) | Internal FFT over supplied `timeByteArray` | **`MECHANICAL`** *(engine-internal)* | Driven indirectly by the 256 Hz EEG waveform supplied in `timeByteArray` | **Honest disclosure (RED caveat):** Stock Butterchurn runs its own internal FFT over the supplied buffer rather than consuming MuseBoard's calibrated backend Welch PSD; inspect true Hz peaks in Scientific PSD / Spectrogram panes. |
| `bc.bands.internal_levels` | Internal `bass`, `mid`, `treb`, `bass_att`, `mid_att`, `treb_att`, `vol` (`AudioLevels`) | Internal floats centered around `≈ 1.0` | **`NO_DIRECT_EQUIVALENT`** *(stock `longAvg` + `*_att`)* | Derived internally by stock Butterchurn from its internal FFT buckets | **Honest disclosure (RED caveat + read-only UI):** Stock `AudioLevels` applies running `longAvg` dynamic normalization and `*_att` smoothing internally; conceals absolute µV amplitude ratios across runs. Never shown as an interactive `OFF` toggle. |
| `bc.clock.elapsed_time` | `render({ elapsedTime })` → preset `time` | `float` (seconds) | **`MECHANICAL`** | Driven by `RenderClockState.renderStepSec` (sample-clock delta × speed; `0` when paused) | Decouples preset animation stepping from wall-clock jitter during replay. |
| `bc.engine.internal_state` | `frame`, `fps`, `progress`, `q1..q32`, `reg00..reg99`, `sampler_*` GPU feedback | WebGL2 / preset state | **`ENGINE_INTERNAL`** | Host-managed per instance; cleared on source switch / loop reset when configured | Equivalent visual playback on the same browser/GPU stack; NOT cross-GPU bit-for-bit pixel identity (`F08`). |

---

## 4. Engine-Independent Typed Signal Contract (`F01`, `F02`, `F03`, `F04`, `F05`, `F08`)

This strict TypeScript contract (mirrored 1:1 by strict Pydantic v2 models with `FiniteFloat` and `extra="forbid"` in `backend/visualization/contracts.py`) is **neutral across all renderers** — zero Butterchurn byte arrays, zero `any`, zero `NaN`/`Infinity`.

### 4.1 Explicit Clock Domains, Provenance & Transport-Drop Separation (`F05`, `F08`)

```typescript
export type TimestampSource = "sample-relative" | "sdk-source";

export type SourceDiscontinuityReason =
  | "none"
  | "channel_layout_change"
  | "sample_clock_discontinuity"
  | "host_arrival_gap";

export type NumericValidityStatus =
  | "valid"
  | "warming_up"
  | "flat"
  | "insufficient_data"
  | "gapped"
  | "viz_queue_drop"
  | "zero_denominator"
  | "blocked_independent_clocks";

export type AlignmentMode =
  | "shared_clock"            // Same live run or same playback instance (simultaneous ADC clock)
  | "linked_playback_offset"  // Two independent captures in a linked PlaybackGroup + explicit offset
  | "independent_streams";    // Unlinked streams (e.g., Live EEG vs Saved Baseline)

/** Four distinct timing domains preserved explicitly on every frame (never conflated). */
export interface FrameTiming {
  /** Monotonic event sequence from acquisition or capture file. */
  readonly sourceSequence: number;
  /** Nominal sample-clock timestamp in microseconds (N13 caveat applies when sample-relative). */
  readonly sampleTimestampUs: number;
  readonly timestampSource: TimestampSource;
  /** Host-observed capture-relative elapsed seconds (SampleRow.elapsed_seconds; preserves real gaps). */
  readonly captureElapsedSec: number;
  /** Non-null for replay sources; null for live acquisition streams. */
  readonly replayClock: {
    readonly playbackInstanceId: string;
    readonly playbackGroupId: string | null;
    readonly playbackPositionSec: number;
    readonly loopEpoch: number; // Increments on every loop wrap; triggers window reset
    readonly speed: number;
    readonly renderStepSec: number; // 0 when paused
  } | null;
  /** Hardware/capture discontinuity (matches backend/analysis/spectral.py reasons). */
  readonly sourceDiscontinuityReason: SourceDiscontinuityReason;
  /** Duration of observed host arrival gap in seconds (0 when none). */
  readonly sourceGapDurationSec: number;
  /** Count of frames dropped by viz event_bus/WS backpressure since prior delivered frame (0 normally). */
  readonly vizTransportDropCount: number;
}

export interface DerivationProvenance {
  readonly streamOutputKey: string; // Collision-safe content-addressed key (F03/F04)
  readonly producerId: string;      // e.g., "source:live", "source:replay", "transform:welch_psd"
  readonly producerVersion: string; // Semver, e.g., "1.0.0"
  readonly sourceRunId?: string;
  readonly captureId?: string;
  readonly inputOutputKeys: readonly string[];
  readonly paramsHash: string;
}
```

### 4.2 Typed Discriminated Signal Payloads (`F02`)

Every payload carries explicit `kind`, units, channel identities, frequency/window coordinates, validity status, and provenance. **`PSD(B − A)` and `PSD(B) − PSD(A)` are distinct output types with distinct IDs** so they can never be silently conflated:

```typescript
export interface ChannelMeta {
  readonly channelId: string; // e.g., "TP9", "AF7", "AF8", "TP10", "residual:AF8-AF7"
  readonly label: string;
  readonly units: "uV" | "G" | "dps" | "au"; // Initial v1 uses "uV"; future sensors extend cleanly
}

export interface CanonicalBands {
  readonly delta: number; // 0.5-4 Hz (uV^2)
  readonly theta: number; // 4-8 Hz (uV^2)
  readonly alpha: number; // 8-13 Hz (uV^2)
  readonly beta: number;  // 13-30 Hz (uV^2)
  readonly gamma: number; // 30-100 Hz (uV^2)
}

/** 1. Calibrated time-domain samples (raw EEG or explicit time-domain waveform residual B - A). */
export interface TimeSeriesFrame {
  readonly schemaVersion: 1;
  readonly kind: "time_series";
  readonly domain: "raw_signal" | "waveform_residual";
  readonly timing: FrameTiming;
  readonly provenance: DerivationProvenance;
  readonly sampleRateHz: number; // e.g., 256
  readonly channels: readonly ChannelMeta[];
  /** Batched samples: samples[sampleIdx][channelIdx], all finite numbers (never NaN/Infinity). */
  readonly samples: readonly (readonly number[])[];
  readonly alignmentMode?: AlignmentMode;
  readonly syncOffsetUs?: number;
}

/** Per-channel nonnegative Welch PSD entry (supports multi-channel spectra cleanly). */
export interface ChannelSpectrum {
  readonly channelId: string;
  readonly status: NumericValidityStatus;
  readonly psdUv2PerHz: readonly number[] | null; // Strictly >= 0 when status === "valid"
  readonly bandsUv2: CanonicalBands | null;
  readonly bandsRelative: CanonicalBands | null;  // Sums to <= 1.0 over 0.5-100 Hz; null if total <= eps
  readonly centroidHz: number | null;             // null when flat / total <= eps
  readonly spectralEntropy: number | null;        // [0..1]; null when flat / <2 bins
  readonly dominantHz: number | null;
}

/** 2. Nonnegative per-channel Welch PSD (of raw channels OR explicitly tagged PSD(B - A)). */
export interface PsdSpectrumFrame {
  readonly schemaVersion: 1;
  readonly kind: "psd_spectrum";
  readonly inputDomain: "raw_signal" | "waveform_residual"; // Explicitly distinguishes PSD(x) vs PSD(B - A)
  readonly timing: FrameTiming;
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

/** 3. Signed spectral difference PSD_B(f) - PSD_A(f) (distinct from PSD(B - A)!). */
export interface SignedSpectralDeltaFrame {
  readonly schemaVersion: 1;
  readonly kind: "signed_spectral_delta";
  readonly timing: FrameTiming;
  readonly provenance: DerivationProvenance;
  readonly labelA: string;
  readonly labelB: string;
  readonly alignmentMode: AlignmentMode;
  readonly syncOffsetUs: number | null;
  readonly status: NumericValidityStatus;
  readonly units: "signed_uV^2/Hz";
  readonly frequenciesHz: readonly number[];
  /** Signed difference PSD_B(f) - PSD_A(f); can be negative, zero, or positive! */
  readonly psdDeltaUv2PerHz: readonly number[] | null;
  readonly bandDeltaUv2: Readonly<Record<keyof CanonicalBands, number | null>> | null;
  /** log2(B / A); null with zero_denominator status when either band power <= 1e-12 uV^2. */
  readonly bandLog2Ratio: Readonly<Record<keyof CanonicalBands, number | null>> | null;
  readonly bandLog2Status: Readonly<Record<keyof CanonicalBands, NumericValidityStatus>>;
  readonly deltaCentroidHz: number | null;
  readonly deltaEntropy: number | null;
}

/** 4. Binary relational metrics f(A, B) with explicit shared-clock gate for phase/coherence. */
export interface RelationalMetricsFrame {
  readonly schemaVersion: 1;
  readonly kind: "relational_metrics";
  readonly timing: FrameTiming;
  readonly provenance: DerivationProvenance;
  readonly labelA: string;
  readonly labelB: string;
  readonly alignmentMode: AlignmentMode;
  readonly syncOffsetUs: number | null;
  readonly windowSamples: number;
  readonly pearsonR: number | null; // [-1, +1] or null
  readonly pearsonStatus: NumericValidityStatus;
  /** Coherence & Hilbert phase diff are GATED to null ("blocked_independent_clocks") unless shared_clock! */
  readonly coherenceFrequenciesHz: readonly number[] | null;
  readonly coherence: readonly number[] | null; // [0, 1] per bin or null
  readonly coherenceStatus: NumericValidityStatus;
  readonly phaseDiffRad: number | null; // [-pi, +pi] or null
  readonly phaseStatus: NumericValidityStatus;
}

export type TypedSignalFrame =
  | TimeSeriesFrame
  | PsdSpectrumFrame
  | SignedSpectralDeltaFrame
  | RelationalMetricsFrame;

export type SignalPayloadKind = TypedSignalFrame["kind"];
```

### 4.3 Edge-Case, Signed-Scaling & Tolerance Rules (`F02`, `F08`)

1. **Zero `NaN` / `Infinity` Serialization:** Backend Pydantic models enforce `FiniteFloat` and frontend `decode.ts` rejects any non-finite number (`!Number.isFinite(v)`). Undefined calculations serialize as `null` paired with an explicit `NumericValidityStatus`:
   - `bandLog2Ratio`: `null` + `"zero_denominator"` if `P_A <= 1e-12` or `P_B <= 1e-12`.
   - `spectralEntropy` & `centroidHz`: `null` + `"flat"` if `sum(P) <= 1e-12` or `< 2` bins (defining `0 * ln(0) := 0` for individual zero bins when total `> 1e-12`).
   - `pearsonR`: `null` + `"flat"` if `std(A) <= 1e-12` or `std(B) <= 1e-12`, or `"insufficient_data"` if `< windowSamples` un-gapped pairs.
   - `coherence` & `phaseDiffRad`: **hard-gated** to `null` + `"blocked_independent_clocks"` whenever `alignmentMode !== "shared_clock"` (two separate recordings, even with confirmed blink-sync anchors, do NOT have shared-clock physiological phase validity!). Also `null` + `"flat"` if `P_AA <= 1e-12` or `P_BB <= 1e-12`, and `null` + `"gapped"` / `"viz_queue_drop"` if any discontinuity occurs inside the window.
2. **Signed vs. Nonnegative Heatmap Scaling (`04 Spectrogram`):**
   - For nonnegative `psd_spectrum`: linear `clamp(P / P_max, 0, 1)` OR calibrated dB `10 * log10(max(P, 1e-12) / P_ref)` mapped over fixed `[minDb, maxDb]`.
   - For `signed_spectral_delta`: **never apply `log10(ΔP)`!** Use a diverging blue–neutral–red colormap centered at `0` with either **fixed linear signed scale** `clamp(ΔP / ΔP_max, -1, +1)` OR **symmetric log (`symlog`) scale**:
     $$y = \operatorname{sign}(\Delta P) \cdot \frac{\log_{10}\!\left(1 + |\Delta P| / s_0\right)}{\log_{10}\!\left(1 + \Delta P_{\max} / s_0\right)} \in [-1, +1]$$
     with explicit configurable linear threshold `s_0 > 0` (default `0.1 µV²/Hz`) and ceiling `ΔP_max > 0`.
3. **Scaling, Power & Quantization Tolerances (`F08`):**
   - Unclipped continuous linear scaling (`y = (x - dc) / V_ref`): multiplying an unclipped waveform by `4×` yields exact `4×` scaled float amplitude (within `float32`/`float64` tolerance `rtol = 1e-6` / `1e-12`) and **`16×` PSD power** ($P \propto A^2$).
   - **8-bit integer quantization** (`Uint8Array [0..255]`, step size `V_ref / 127`): introduces up to `±0.5 LSB` (`±V_ref / 254`) rounding error per sample; tests assert `|actualByte - round(expectedByte)| <= 1` rather than impossible exact floating ratios for arbitrary inputs.
4. **Three-Tier Reproducibility Guarantee (`F08`):**
   - **Tier 1 — Repeatable Numerical DSP (Guaranteed):** Identical capture, transform version, params, and `loopEpoch` produce matching backend DSP numbers within `rtol = 1e-12, atol = 1e-12` on the same Python/SciPy environment.
   - **Tier 2 — Equivalent Visual Playback (Supported):** Identical saved experiment manifest (capture, offsets, transform params, preset, seed, `renderStepSec`) reproduces equivalent visual trajectories on the same browser/GPU stack.
   - **Tier 3 — Cross-GPU / Cross-Browser Bit-Exact Pixels (Explicitly NOT Guaranteed):** WebGL2 driver math and rasterization vary across GPUs/OS versions; never promise bit-for-bit cross-GPU pixel identity.

### 4.4 Engine-Independent Multi-Slot Plugin & Descriptor Contract (`F01`, `F03`, `F05`)

```typescript
export interface InputSlotSpec {
  readonly slotId: string; // e.g., "input", "left", "right", "slotA", "slotB"
  readonly label: string;
  readonly required: boolean;
  readonly acceptedKinds: readonly SignalPayloadKind[];
  readonly acceptedUnits: readonly string[]; // e.g., ["uV"] or ["uV^2/Hz", "signed_uV^2/Hz"]
  readonly channelArity: "single" | "multi" | "any";
  readonly quickCycleEligible: boolean; // true -> shows one-click ↻ cycle button
}

export interface SlotBinding {
  readonly slotId: string;
  /** Points to live stream, a specific PlaybackInstanceId, or a TransformInstanceKey. */
  readonly streamOutputKey: string;
  readonly outputId: string; // e.g., "raw", "psd", "waveform_residual", "signed_spectral_delta"
  readonly channelSelection: readonly string[] | "ALL" | "MEAN_ALL";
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
  | "ended"
  | "incompatible"
  | "error";

export interface SlotFrameBundle {
  readonly frames: Readonly<Record<string, TypedSignalFrame | null>>;
  readonly states: Readonly<Record<string, SlotReadinessState>>;
  readonly errors: Readonly<Record<string, IncompatibleInputError | string | null>>;
}

export interface RendererCapabilities {
  readonly gpuContextKind: "none" | "canvas2d" | "webgl" | "webgl2";
  readonly supportsFixedScaling: boolean;
  readonly supportsDetrend: boolean;
  readonly supportsDynamicNormalizationToggle: boolean; // FALSE for stock Butterchurn!
  readonly supportsSmoothingToggle: boolean;
  readonly supportsPresetCatalog: boolean;
  readonly supportsSeed: boolean;
  /** Disclosed unavoidable stock-engine behaviors (rendered read-only + RED in ⓘ). */
  readonly engineInternalEffects: readonly string[];
}

export interface DriverMappingEntry {
  readonly id: string;
  /** Strictly concise single-line text shown in the (ⓘ) popover (one line per mapping or caveat). */
  readonly line: string;
  /** "caveat" renders in RED inside the (ⓘ) popover. */
  readonly severity: "normal" | "caveat";
  readonly compatibilityClass: PropertyCompatibilityClass;
  readonly activeLayer: "mapping" | "engine_internal" | "policy_opt_in" | "telemetry";
}

export interface RenderClockState {
  readonly renderStepSec: number; // Sample-aligned delta * speed (0 when paused)
  readonly hostTimestampMs: number;
  readonly paused: boolean;
  readonly loopEpoch: number;
}

export interface VisualizationRendererInstance<TConfig> {
  mount(container: HTMLElement, signal: AbortSignal): Promise<void>;
  onFrame(bundle: SlotFrameBundle, clock: RenderClockState): void;
  onConfigChange(nextConfig: TConfig): void;
  /** Called whenever bound sources/channels change; MUST flush internal ring/GPU buffers. */
  onInputsChange(bindings: Readonly<Record<string, SlotBinding | null>>): void;
  onVisibilityChange(visible: boolean): void;
  resize(width: number, height: number, dpr: number): void;
  describeMapping(): readonly DriverMappingEntry[];
  /** Strictly idempotent cleanup (safe to invoke multiple times). */
  dispose(): void;
}

export interface VisualizationPluginDescriptor<TConfig> {
  readonly pluginId: string;
  readonly pluginVersion: string; // Semver
  readonly contractVersion: 1;
  readonly configSchemaVersion: 1;
  readonly displayName: string;
  readonly mode: "raw" | "exploratory" | "scientific";
  readonly inputSlots: readonly InputSlotSpec[];
  readonly capabilities: RendererCapabilities;
  defaultConfig(): TConfig;
  validateConfig(raw: unknown): TConfig; // Throws structured ConfigValidationError
  migrateConfig?(fromVersion: number, raw: unknown): TConfig;
  /** Factory guaranteeing every pane owns an isolated runtime instance. */
  createInstance(init: {
    readonly paneId: string;
    readonly initialConfig: TConfig;
    readonly initialBindings: Readonly<Record<string, SlotBinding | null>>;
    readonly onContextLost?: () => void;
    readonly onContextRestored?: () => void;
    readonly onFatalError?: (err: Error) => void;
  }): Promise<VisualizationRendererInstance<TConfig>>;
}
```

---

## 5. Cross-Engine Canonical SDK Property Matrix (Superset)

This matrix shows how engine-independent typed payloads serve all 6 first-pass plugins and future plugins/workbenches without coupling core contracts to any one renderer:

| Typed Payload / Property | Class | `01 None (Raw)` | `02 Butterchurn` (Stock Option A) | `03 Waveform` | `04 Spectrogram` | `05 PSD & 5-Band` | `06 Dual Delta` | Future `p5.js` / `VisPy` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `time_series` (`raw_signal`, µV) | **`DIRECT`** | **Primary** | Adapter-local `Uint8Array` L/R via `render({ audioLevels })` | **Primary** | Upstream input | Upstream input | **Slot A & Slot B** | **Primary** |
| `time_series` (`waveform_residual`, µV) | **`DIRECT`** | Selectable | Selectable as Slot A/B input | Selectable | Upstream → `PSD(B−A)` | Upstream → `PSD(B−A)` | **Primary output** | Selectable |
| `psd_spectrum` (per-ch `0.5–100 Hz`, `µV²/Hz`) | **`DIRECT`** | — | *(Not injected in stock Option A; internal FFT used instead)* | — | **Primary** (`Linear`/`dB`) | **Primary** | Upstream input | **Primary** |
| `signed_spectral_delta` (`PSD_B − PSD_A`, `±µV²/Hz`) | **`DIRECT`** | — | *(Rejected: incompatible with time-domain waveform slot)* | *(Rejected)* | **Primary diverging** (`Linear Signed`/`Symlog`) | **Selectable delta view** | **Primary output** | **Primary** |
| `relational_metrics` (`ρ`, gated `C(f)`, gated `Δφ`) | **`DIRECT`** | — | — | — | — | — | **Primary output** | **Primary** |
| `bandsUv2` / `centroidHz` / `spectralEntropy` | **`DIRECT`** | — | *(Internal audio bands only)* | — | Visible implicitly | **Primary** | Delta centroid & entropy | **Primary** |
| `timing` (4 clock domains + gap + drop counts) | **`DIRECT`** | Readout | `renderStepSec` → `elapsedTime` | X-axis + gap break | X-axis + gap column | Window skip | Alignment + clock gate | Full timing |
| `markers.user` & `markers.sync_blink` | **`DIRECT`** | Overlay | Optional badge | Vertical lines | Top ticks | Range summary | Confirmed `offset_us` | Overlay |
| Fixed `V_ref` / `P_ref` & constant detrend | **`MECHANICAL`** | Display center only | Adapter `V_ref` & detrend | Fixed `±µV` + detrend | Fixed `P_max`/`dB`/`symlog` | Fixed Y-axis | Fixed `±µV`/`±µV²/Hz` | Configurable |
| Dynamic normalization (AGC) | **`NO_DIRECT_EQUIVALENT`** | Never | **Stock engine-internal (read-only, RED caveat)** | Never | Never | Never | Never | Opt-in if supported (`UD-01`) |

---

## 6. Minimal Extension Example: Adding Another Renderer (`F01`)

To prove the common contract is engine-independent, adding a brand-new renderer (for example, `p5-phase-space` or a minimal synthetic test renderer `test-rms-meter`) requires touching **only 2 locations**:

1. **Create `frontend/src/visualization/plugins/<new-plugin>/index.ts`** exporting a `VisualizationPluginDescriptor<MyConfig>`:
   - Declare `pluginId`, `pluginVersion`, `contractVersion: 1`, `configSchemaVersion: 1`, `inputSlots` (e.g., 1 slot accepting `kind: "time_series"`, `units: ["uV"]`), `capabilities`, `defaultConfig()`, `validateConfig()`, and `createInstance()` returning an isolated `VisualizationRendererInstance<MyConfig>`.
2. **Add 1 lazy-import entry in `frontend/src/visualization/registry.ts`**:
   ```typescript
   registerPlugin("test-rms-meter", () => import("./plugins/test-rms-meter"));
   ```

**Files that require ZERO edits:** `contracts.ts`, `decode.ts`, `stream-manager.ts`, `instance-manager.ts`, `VisualizationWorkspace.tsx`, `PaneHeader.tsx`, `MappingInfoPopover.tsx`, `InputControls.tsx`, `backend/visualization/*`.

---

## 7. Phase 0 Upstream Pin & Verification Gate *(Before Freezing Butterchurn Adapter)*

> **No-Major-Rewrite Policy:** Do **not** fork or rewrite upstream visualization libraries for v1. Keep stock npm packages and disclose unavoidable engine caveats honestly as read-only capabilities + concise **RED** lines in `ⓘ`.
> **Authorization Gate:** Installing packages or running a spike script is **not** part of this documentation-only review loop; Phase 0 executes only after explicit user authorization to begin implementation (or separate authorization for a bounded spike).

- [ ] **Pin exact releases & inspect Butterchurn tarball (`F06`):** Inspect `butterchurn@2.6.7` (and compare `3.0.0-beta.5` if needed) at an immutable commit SHA / npm integrity hash; verify `createVisualizer(null | ctx, canvas, opts)`, exact `render({ audioLevels: { timeByteArray, timeByteArrayL, timeByteArrayR }, elapsedTime })` array lengths (`512` vs `1024`), and confirm whether Option A works cleanly without `AudioContext` (falling back to Option C only if broken).
- [ ] **Verify React 19 + Vite 8 + TypeScript 6 compatibility:** Confirm `butterchurn@2.6.7`, `butterchurn-presets@2.4.7`, `dockview-react@8.9.0`, and `webgl-plot@1.1.2` bundle cleanly under `npm run check:frontend && npm run build` with zero `any` and zero unmet peer-dependency errors.
- [ ] **Measure WebGL context budget on target host (`macOS 12.7.6, Intel x86_64`):** Measure stable simultaneous WebGL2 pane capacity (e.g., 2 Butterchurn + 2 Scientific panes) and record the measured default `maxActiveWebGLContexts` cap rather than assuming an unverified hardware limit.
- [ ] **Register capability provenance in [`docs/CAPABILITY-MAP.md`](../CAPABILITY-MAP.md)** once Phase 1 lands (pinned versions, upstream URLs, integration hooks, and removal order).
