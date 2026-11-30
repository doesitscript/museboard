# Signal Compatibility Adapter — Master Property Inventory & SDK Specification (Draft v0.1)

> **Status:** Foundational SDK design specification (pre-implementation, awaiting review).  
> **Core Principle:** *"First, inventory every signal property the engine exposes to its visualization presets. Then determine which properties have direct EEG equivalents, which require mechanical adaptation, and which have no meaningful equivalent. The deliverable is a **signal compatibility adapter**, not a collection of custom EEG visualizations."*  
> **Intended Future Home:** Basis for MuseBoard's first-party Signal Compatibility SDK (`backend/visualization/contracts.py`, `frontend/src/visualization/contracts.ts`, `frontend/src/visualization/compatibility/`, and every plugin's live `ⓘ` `describeMapping()` inspector).  
> **Per-Visualization Specs (First Pass):** See [`first_pass_visualizations/README.md`](first_pass_visualizations/README.md) for individual property/calculation specs for all 6 first-pass visualizations and their property-to-property cross-mapping table.  
> **Naming Contract:** Strictly domain-neutral SDK identifiers across all types, routes, UI labels, and modules.

---

## 1. Classification Taxonomy

Every property exposed by a visualization engine to its presets is assigned to exactly one of four classes:

| Class | Meaning | SDK Adapter Rule | Default State |
| :--- | :--- | :--- | :--- |
| **`DIRECT`** | Direct 1:1 mathematical equivalent exists in Muse EEG (or deterministically in 256 Hz EEG DSP) with no semantic distortion. | Pass through directly in the **Mapping Layer** with explicit units (`µV`, `Hz`, `µV²/Hz`). | **Enabled** |
| **`MECHANICAL`** | Equivalent exists mathematically, but units, amplitude scale, sample rate, channel count, or frequency range differ between audio and EEG. | Apply explicit, documented, reversible **Mapping Layer** math (e.g., fixed `V_ref`, explicit channel routing, true 0.5–100 Hz bin mapping). Expose live parameter controls per pane. | **Enabled (with explicit documented parameters)** |
| **`NO_DIRECT_EQUIVALENT`** | Music-specific perceptual heuristic or dynamic distortion (e.g., running AGC `longAvg`, drum beat detection, psychoacoustic dB clamping) with no native EEG equivalent. | Isolate in the **Interpretation / Policy Layer**. Bypass or feed a documented neutral value by default; allow explicit per-pane user opt-in toggle with visible active badge. | **Disabled / Bypassed by default** |
| **`ENGINE_INTERNAL`** | Rendering, geometry, feedback-buffer, or preset-memory variable (not an audio/biosignal input). | Owned by the visualization host/renderer. Time/frame/seed properties bind to the **sample clock + saved PRNG seed** during deterministic replay. | **Host-managed** |

---

## 2. Primary Preset Engine Inventory (`Butterchurn` / MilkDrop2 Preset Specification)

Because **`Butterchurn`** is MuseBoard's primary browser-native preset engine (hundreds of switchable presets running in WebGL2), this section exhaustively inventories **every signal-related property, buffer, uniform, and audio-processor parameter** exposed to presets.

### 2.1 Time-Domain Waveform Properties

| SDK Property ID | Engine Symbol / Buffer | Type & Expected Range | Class | Muse EEG Equivalent | Default Adapter Behavior (Mapping Layer) | User Control / Toggle | Reversibility |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `waveform.mono` | `timeByteArray` (`AudioProcessor`, `numSamps = 512`) | `Uint8Array[512]`, `[0..255]` (center `128` → `[-1..1]`) | **`MECHANICAL`** | Selected single EEG electrode (`TP9`, `AF7`, `AF8`, `TP10`) or explicit mix @ `256 Hz` | `byte = clamp(round(128 + ((uV - dc) / V_ref) * 127), 0, 255)` with fixed `V_ref` (default `100 µV`) & clipping counter. Buffer holds latest 512 samples (`2.0 s` @ `256 Hz`). | Single-input cycle (`↻`), `V_ref` slider, DC detrend toggle | Reversible up to 8-bit quantization & clip limit |
| `waveform.left` | `timeByteArrayL` (`numSamps = 512`) | `Uint8Array[512]`, `[0..255]` | **`MECHANICAL`** | Multi-input `Slot A` (e.g., `AF7`, `TP9`, `(TP9+AF7)/2`, or `Run A`) | Same fixed linear scale `V_ref` on user-selected `Slot A` channel/source. | Multi-input `Input A` selector | Reversible (unclipped) |
| `waveform.right` | `timeByteArrayR` (`numSamps = 512`) | `Uint8Array[512]`, `[0..255]` | **`MECHANICAL`** | Multi-input `Slot B` (e.g., `AF8`, `TP10`, `(AF8+TP10)/2`, or `Run B`) | Same fixed linear scale `V_ref` on user-selected `Slot B` channel/source. | Multi-input `Input B` selector + swap (`⇄`) | Reversible (unclipped) |
| `waveform.vertex_l` / `waveform.vertex_r` | Custom wave `value1`, `value2` (per point `sample ∈ [0..1]`) | `float` `[-1.0, 1.0]` | **`MECHANICAL`** | Indexed sample from `waveform.left` & `waveform.right` (or spectrum when `bSpectrum = 1`) | Fed automatically once `timeByteArrayL/R` & `freqByteArray` are supplied by the adapter. | Driven by `Slot A` / `Slot B` & `V_ref` | Reversible (unclipped) |
| `waveform.sample_rate_hz` | Web Audio `AudioContext.sampleRate` (assumes `44100` / `48000 Hz`) | `number` (Hz) | **`MECHANICAL`** | Muse EEG `256 Hz` (`64 Hz` Optics, `52 Hz` IMU) | **Bypass Web Audio `AnalyserNode`!** Never upsample 256 Hz EEG into 48 kHz audio FFT; feed true `256 Hz` sample buffer and backend-computed EEG FFT directly. | Read-only provenance in `ⓘ` popover | Exact true Hz preserved |

### 2.2 Frequency-Domain & Sub-Band Energy Properties

| SDK Property ID | Engine Symbol / Uniform | Type & Expected Range | Class | Muse EEG Equivalent | Default Adapter Behavior (Mapping Layer) | User Control / Toggle | Reversibility |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `spectrum.bins` | `freqByteArray` (`AudioProcessor`) | `Uint8Array[N]` (`N = 256` or `512`), `[0..255]` | **`MECHANICAL`** | Backend Hann-windowed Welch/FFT PSD across **`0.5–100 Hz`** (`µV²/Hz`) | Compute sliding 256–512 sample Hann FFT at `256 Hz` (reusing `backend/analysis/spectral.py` math) and map `0.5–100 Hz` cleanly across all `N` bins using a **fixed reference power `P_ref`** (no Web Audio dB auto-clamping). | Frequency scale (`Linear` / `Log`), `P_ref` gain | Lossy projection of waveform; reversible to `µV²/Hz` within 8-bit range |
| `band.low` | `bass` (per-frame, per-vertex, GLSL uniform) | `float` (preset baseline ≈ `1.0`; quiet `< 0.7`, peak `> 1.3`) | **`MECHANICAL`** *(band integral)* + **`NO_DIRECT_EQUIVALENT`** *(stock `longAvg` division)* | Explicit low EEG band power: **Delta + Theta (`0.5–8 Hz`)** (configurable) | `band.low = PSD_integral(0.5..8 Hz) / P_ref_low` using a **fixed reference constant** (bypassing stock `longAvg` dynamic normalization by default!). | Band-preset selector, `P_ref`, **Dynamic Norm toggle (`OFF` default)** | Preserves true relative amplitude across runs when Dynamic Norm is `OFF` |
| `band.mid` | `mid` (per-frame, per-vertex, GLSL uniform) | `float` (baseline ≈ `1.0`) | **`MECHANICAL`** *(band integral)* + **`NO_DIRECT_EQUIVALENT`** *(stock `longAvg`)* | Explicit mid EEG band power: **Alpha + Low-Beta (`8–20 Hz`)** (configurable) | `band.mid = PSD_integral(8..20 Hz) / P_ref_mid` (fixed reference by default). | Band-preset selector, `P_ref`, Dynamic Norm toggle | Preserves true amplitude ratios when Dynamic Norm is `OFF` |
| `band.high` | `treb` (per-frame, per-vertex, GLSL uniform) | `float` (baseline ≈ `1.0`) | **`MECHANICAL`** *(band integral)* + **`NO_DIRECT_EQUIVALENT`** *(stock `longAvg`)* | Explicit high EEG band power: **High-Beta + Gamma (`20–100 Hz`)** (configurable) | `band.high = PSD_integral(20..100 Hz) / P_ref_high` (fixed reference by default). | Band-preset selector, `P_ref`, Dynamic Norm toggle | Preserves true amplitude ratios when Dynamic Norm is `OFF` |
| `band.low_att` / `mid_att` / `high_att` | `bass_att`, `mid_att`, `treb_att` (and `*_smooth`) | `float` (time-damped band energy ≈ `1.0`) | **`NO_DIRECT_EQUIVALENT`** *(smoothing/attenuation policy)* | Time-averaged EEG sub-band energy over explicit window `τ` | **Default:** pass unsmoothed `band.low`/`mid`/`high` (zero hidden lag) OR explicit documented short fixed-window average when preset requires `*_att`; exact `τ` shown in `ⓘ`. | **Smoothing toggle & `τ` slider** | Documented deterministic filter when enabled |
| `energy.broadband` | `vol`, `vol_att` (internal / `libprojectM`) | `float` (weighted sum of low/mid/high) | **`MECHANICAL`** | Total EEG broadband power (`0.5–100 Hz`) or windowed RMS (µV) ÷ fixed `V_ref` | Deterministic broadband power or RMS with fixed scale. | Fixed scale `V_ref` / Dynamic Norm toggle | Deterministic |
| `analyzer.db_clamp` & `analyzer.smoothing` | Web Audio `AnalyserNode` (`minDecibels`, `maxDecibels`, `smoothingTimeConstant = 0.8`) | Node config floats | **`NO_DIRECT_EQUIVALENT`** | None (browser audio playback convenience) | **Bypassed entirely** by feeding custom `AudioProcessor` directly from MuseBoard `SignalFrame`. | N/A (replaced by explicit SDK controls) | Eliminates hidden browser DSP |

### 2.3 Dynamic Normalization & Event / Beat Properties

| SDK Property ID | Engine Symbol | Type & Expected Range | Class | Muse EEG Equivalent | Default Adapter Behavior | User Control / Toggle | Reversibility |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| `policy.dynamic_normalization` | `AudioLevels` `longAvg` / `imm / longAvg` (Butterchurn & `libprojectM`) | Internal running divisor | **`NO_DIRECT_EQUIVALENT`** | **None** — conceals true µV amplitude differences (e.g., 10 µV vs. 40 µV look identical) | **Disabled / bypassed by default** (replaced by fixed `P_ref` / `V_ref`). | **Explicit per-pane toggle (`OFF` default, `ON` opt-in)** with visible status pill | Non-reversible when `ON`; fully reversible when `OFF` |
| `event.onset_trigger` | `beatSensitivity` / hard-cut trigger (`projectM`), `b` (`AVS`), `PeakDetect` (`p5.js`), `kickDetection` (`TouchDesigner`) | `boolean` / `0\|1` | **`NO_DIRECT_EQUIVALENT`** | **No audio drum beat.** Future opt-in: (a) observable EEG burst/threshold crossing, (b) blink sync pulse (`AF7`+`AF8`), or (c) cardiac PPG R-peak once 64 Hz `OPTICS` is wired | **Disabled (`false` / `0`) by default.** | **Opt-in Event Trigger toggle** + threshold / source selector | Separate explicit event stream; never mutates raw signal |

### 2.4 Timing, Replay & Engine-Internal Properties

| SDK Property ID | Engine Symbol / Uniform | Type & Range | Class | Muse EEG / Replay Binding | Adapter / Host Rule |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `clock.elapsed_sec` | `time` | `float` (seconds) | **`MECHANICAL`** | Live elapsed seconds OR **recording sample clock** (`timestamp_us / 1e6`) during replay | During saved-run playback & looping, advance `time` deterministically from `sample_index / 256.0` rather than wall-clock jitter. |
| `clock.frame_index` | `frame` | `int` (monotonic counter) | **`ENGINE_INTERNAL`** | Deterministic render frame count (resets on replay restart) | Persisted / resettable for bit-exact replay. |
| `clock.fps` | `fps` | `float` | **`ENGINE_INTERNAL`** | Host render frame rate | Passed by host render loop (or fixed virtual FPS during deterministic offline export). |
| `preset.progress` | `progress` | `float` `[0.0, 1.0]` | **`ENGINE_INTERNAL`** | Preset blend/cycle progress | Host-controlled; locked (`0` or static) when auto-cycling is off. |
| `replay.prng_seed` | Preset/noise random seed | `uint32` | **`ENGINE_INTERNAL`** | Saved reproducibility manifest seed | Seed PRNG explicitly on replay start & loop restart. |
| `preset.registers` | `q1`–`q32`, `t1`–`t8`, `reg00`–`reg99` | `float` | **`ENGINE_INTERNAL`** | None (preset-internal scratch variables) | Untouched by adapter; reset cleanly on preset load / deterministic restart. |
| `gpu.feedback_textures` | `sampler_main`, `sampler_fc_main`, `sampler_blur1..3`, `sampler_noise_lq`, `sampler_noisevol_hq` | WebGL2 `sampler2D` / `sampler3D` | **`ENGINE_INTERNAL`** | None (GPU frame feedback & static noise LUTs) | Managed by engine; clear framebuffers cleanly on source switch / loop restart if requested. |

---

## 3. Cross-Engine Canonical SDK Property Matrix (Superset)

To guarantee that MuseBoard's Signal Compatibility SDK is **not coupled to Butterchurn**, the table below maps every canonical SDK property across all in-app engines and future external engines/workbenches:

| Canonical SDK Property | Class | Muse Source | `None (Raw)` | `Butterchurn` | `Scientific WebGL` | `p5.js` (Future) | `Webvs` (Future) | `TouchDesigner` / `VisPy` (External) |
| :--- | :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `raw.channels_uv` (all 4+ ch in exact µV) | **`DIRECT`** | Captured EEG | **Primary** | — | **Primary** | Optional | — | **Primary** |
| `waveform.mono` / `left` / `right` | **`MECHANICAL`** | Routed EEG ch(s) ÷ `V_ref` | — | **Used** (`timeByteArray*`) | Optional | **Used** (`waveform()`) | **Used** (`getosc`) | **Used** (CHOP / Line) |
| `spectrum.bins_hz` (`0.5–100 Hz` Welch PSD) | **`DIRECT`** *(true Hz)* / **`MECHANICAL`** *(byte bin map)* | Backend Welch FFT | Optional | **Used** (`freqByteArray`) | **Primary** (PSD + Spectrogram) | **Used** (`analyze()`) | **Used** (`getspec`) | **Used** (`Audio Spectrum` / `Texture2D`) |
| `bands.canonical_5` (`Delta/Theta/Alpha/Beta/Gamma`) | **`DIRECT`** | Welch PSD band integrals | — | Mapped → 3-band | **Used** (Band bars/traces) | **Used** (5-band `getEnergy`) | Custom `q` | **Used** |
| `bands.legacy_3` (`low / mid / high`) | **`MECHANICAL`** | Configurable 3-group EEG bands ÷ `P_ref` | — | **Primary** (`bass/mid/treb`) | — | Optional | Optional | Optional (`audioAnalysis`) |
| `energy.rms` & `energy.envelope` | **`DIRECT`** *(µV)* / **`MECHANICAL`** *(norm)* | Windowed RMS / Hilbert | — | `vol` | Optional | **Used** (`Amplitude`) | Optional | **Used** (`Analyze` / `Envelope`) |
| `spectral.centroid_hz` | **`DIRECT`** | Weighted mean Hz (`0.5–100 Hz`) | — | — | Optional | **Used** (`getCentroid()`) | — | **Used** (`spectralCentroid`) |
| `spectral.entropy` | **`DIRECT`** | Shannon entropy of PSD | — | — | Optional | **Used** (Particle sketch) | — | **Used** |
| `spatial.correlation` / `coherence` / `phase_diff` | **`DIRECT`** | Multi-input electrode pairs | — | Stereo L/R proxy | **Used** (Coherence/Phase) | **Used** (Sync sketch) | Stereo L/R | **Used** |
| `differential.residual` & `spectral_delta` | **`DIRECT`** | `Run B − Run A` (or Live − Baseline) | **Used** (Raw diff) | **Used** (as `source_id`) | **Primary** (Overlay/Delta) | **Used** (Deviation sketch) | **Used** | **Used** |
| `markers.user` & `markers.sync_blink` | **`DIRECT`** | SQLite markers + `AF7`/`AF8` blink anchor | **Used** (Timeline) | Optional overlay | **Primary** (Timeline) | Optional | — | **Used** |
| `policy.dynamic_norm` (AGC) | **`NO_DIRECT_EQUIVALENT`** | Default **OFF** toggle | Never | **Toggleable (`OFF` default)** | Never (exact µV) | **Toggleable (`OFF` default)** | **Toggleable (`OFF` default)** | Opt-in CHOP |
| `policy.smoothing_tau` (`*_att`) | **`NO_DIRECT_EQUIVALENT`** | Default **OFF** toggle | Never | **Toggleable** | Never | **Toggleable** | **Toggleable** | Opt-in `Lag CHOP` |
| `event.onset_trigger` | **`NO_DIRECT_EQUIVALENT`** | Default **OFF** (opt-in EEG burst or future PPG) | — | **Toggleable (`OFF` default)** | Event markers only | **Toggleable** (`PeakDetect`) | **Toggleable** (`b`) | Opt-in trigger |
| `future.imu_accgyro` (`52 Hz`, 6 ch) | **`DIRECT`** *(capture gap)* | `OpenMuse.decode` `ACCGYRO` | Telemetry | Artifact badge | Artifact overlay | Motion axis | — | Native CHOP |
| `future.optics_ppg_fnirs` (`64 Hz`, 16 ch) | **`DIRECT`** *(capture gap)* | `OpenMuse.decode` `OPTICS` | Telemetry | Real cardiac beat trigger | PPG/fNIRS trace | Slow color drift | Real beat `b` | Native CHOP |

---

## 4. Draft SDK Type Contract (Basis for `contracts.ts` & `contracts.py`)

This strict TypeScript contract (mirrored by Pydantic v2 models in `backend/visualization/contracts.py`) turns the inventory above directly into code — zero `any`, explicit Mapping vs. Policy Layer separation, arity-aware input controls, and self-documenting mapping metadata for the `ⓘ` popover:

```typescript
export type PropertyCompatibilityClass =
  | "DIRECT"
  | "MECHANICAL"
  | "NO_DIRECT_EQUIVALENT"
  | "ENGINE_INTERNAL";

export type SignalLayer = "mapping" | "interpretation" | "disabled";

export type SensorChannelId =
  | "TP9"
  | "AF7"
  | "AF8"
  | "TP10"
  | "MIX_ALL"
  // Reserved for future OpenMuse sensor wiring:
  | "AUX_1" | "AUX_2" | "AUX_3" | "AUX_4"
  | "ACC_MAG" | "GYRO_MAG" | "OPTICS_PULSE";

/** Raw + backend-derived frame emitted by Live, Looping Replay, or Delta sources. */
export interface SignalFrame {
  readonly schemaVersion: 1;
  readonly sourceId: string; // e.g., "live-eeg", "capture:<id>", "delta:<aId>:<bId>"
  readonly sequence: number;
  readonly timestampUs: number;
  readonly timestampSource: "sample-relative" | "sdk-source";
  readonly sampleRateHz: number; // 256 for Muse EEG
  readonly units: "uV";
  readonly channels: readonly string[];
  readonly valuesUv: readonly number[];
  readonly discontinuityGap: boolean;
  readonly spectrum?: {
    readonly frequenciesHz: readonly number[]; // true 0.5..100 Hz bins
    readonly psdUv2PerHz: readonly number[];
    readonly bands: {
      readonly delta: number; // 0.5-4 Hz
      readonly theta: number; // 4-8 Hz
      readonly alpha: number; // 8-13 Hz
      readonly beta: number;  // 13-30 Hz
      readonly gamma: number; // 30-100 Hz
    };
    readonly centroidHz: number;
    readonly spectralEntropy: number;
  };
}

/** Per-pane adjustable Mapping Layer & Interpretation Policy settings. */
export interface CompatibilityPolicy {
  /** Mapping Layer (default active, reversible) */
  readonly vRefUv: number; // Fixed linear reference scale, e.g., 100 uV
  readonly pRefPower: number; // Fixed reference spectral power
  readonly detrendConstant: boolean; // Default: true
  readonly bandGrouping: "canonical_5" | "legacy_3_eeg";
  readonly freqScale: "linear" | "log";
  /** Interpretation / Policy Layer (default OFF, user-toggleable per pane) */
  readonly dynamicNormalization: boolean; // Default: false
  readonly smoothingTauSec: number; // Default: 0 (OFF)
  readonly onsetTriggerEnabled: boolean; // Default: false
  readonly onsetThresholdUv?: number;
}

/** Normalized signal bundle output by the Signal Compatibility Adapter. */
export interface AdaptedSignalFrame {
  readonly raw: SignalFrame;
  readonly policy: CompatibilityPolicy;
  readonly clippedSampleCount: number;
  readonly waveformMono: Uint8Array;
  readonly waveformLeft: Uint8Array;
  readonly waveformRight: Uint8Array;
  readonly spectrumBins: Uint8Array;
  readonly bands3: { readonly low: number; readonly mid: number; readonly high: number };
  readonly bands3Att: { readonly low: number; readonly mid: number; readonly high: number };
  readonly rmsNormalized: number;
  readonly onsetTriggered: boolean;
  readonly clockSec: number;
}

/** Declares whether a visualization uses single-input cycling (↻) or multi-input slot pickers. */
export type InputAritySpec =
  | { readonly kind: "single"; readonly defaultChannel: SensorChannelId }
  | {
      readonly kind: "multi";
      readonly slots: readonly {
        readonly slotId: string; // e.g., "left", "right" or "sourceA", "sourceB"
        readonly label: string;
        readonly defaultChannel: SensorChannelId;
      }[];
    };

/** Declarative one-line row rendered inside each pane's hover/clickable (ⓘ) Mapping Info inspector. */
export interface DriverMappingEntry {
  readonly id: string;
  /** Strictly concise single-line text shown in the (ⓘ) popover (one line per mapping or caveat). */
  readonly line: string;
  /** "caveat" renders in RED inside the (ⓘ) popover for engine/signal critical caveats. */
  readonly severity: "normal" | "caveat";
  readonly driverName: string; // e.g., "Low Band (bass)"
  readonly musicAnalogy: string; // e.g., "Low-end audio energy (20-140 Hz)"
  readonly museBinding: string; // e.g., "AF7 Delta+Theta (0.5-8 Hz) / fixed P_ref"
  readonly compatibilityClass: PropertyCompatibilityClass;
  readonly activeLayer: SignalLayer;
}

/** Uniform contract implemented by None (Raw Stream), Butterchurn, Scientific WebGL, and future plugins. */
export interface VisualizationPlugin {
  readonly id: string;
  readonly name: string;
  readonly mode: "raw" | "exploratory" | "scientific";
  readonly inputSpec: InputAritySpec;
  describeMapping(
    policy: CompatibilityPolicy,
    boundInputs: Readonly<Record<string, string>>,
  ): readonly DriverMappingEntry[];
  initialize(container: HTMLElement, policy: CompatibilityPolicy): Promise<void>;
  update(frame: AdaptedSignalFrame): void;
  resize(width: number, height: number): void;
  dispose(): void;
}
```

---

## 5. Pragmatic Upstream Decision Rule & Pre-Code Audit Gate (Phase 0)

> **No-Major-Rewrite Policy:** Do **not** fork or rewrite upstream visualization library internals for v1 unless the tweak is minor and cleanly isolated. If an engine has an un-disableable internal caveat (such as stock `longAvg` dynamic normalization or audio-rate FFT assumptions), keep the stock upstream package, proceed cleanly with implementation, and surface each active caveat as a concise **one-line RED entry** (`severity: "caveat"`) inside that pane's `ⓘ` Mapping Info popover.

Before writing `frontend/src/visualization/plugins/butterchurn/` or freezing SDK v1.0:

- [ ] **Quick Butterchurn input check (time-boxed):** Check whether `butterchurn` accepts a clean minor adapter/override for `AudioProcessor` / `AudioLevels` without forking its internals. If **yes (minor adapter)** → use fixed scaling with toggleable dynamic normalization; if **no (would require major rewrite)** → feed fixed-scaled EEG via a lightweight silent Web Audio `AudioWorkletNode` bridge using stock `butterchurn` and emit concise **RED caveat lines** in `describeMapping()`.
- [ ] **Verify `butterchurn` preset response:** Test 10–15 representative presets from `butterchurn-presets` on synthetic 10 µV vs. 40 µV EEG fixtures and confirm visible motion plus accurate red caveat disclosure if stock `longAvg` is active.
- [ ] **Verify `webgl-plot` + WebGL2 spectrogram** against MuseBoard's strict TypeScript config (`tsconfig.json`, no `any`) and Vite production build (`npm run build`).
- [ ] **Register the SDK boundary in [`docs/CAPABILITY-MAP.md`](../CAPABILITY-MAP.md)** as soon as Phase P1 lands so provenance, pinned upstream versions, and removal boundaries stay documented from day one.
