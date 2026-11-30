# First-Pass Visualization 02 — `Butterchurn Preset Engine` (Exploratory Presets)

> **Plugin ID:** `butterchurn` (`pluginVersion: "1.0.0"`, `contractVersion: 1`, `configSchemaVersion: 1`)
> **Mode:** `exploratory` (hundreds of switchable MilkDrop2 presets via stock `butterchurn@2.6.7` + `butterchurn-presets@2.4.7`, MIT — exact revision pinned in Phase 0)
> **Input Slots:** 2 slots (`left`, `right`) — `acceptedKinds: ["time_series"]`, `acceptedUnits: ["uV"]`, `channelArity: "single"` (with swap `⇄`; both slots may bind to the same sensor/source for single-channel exploration)
> **Sources Supported:** Live Muse EEG, independent or linked Capture Replay, or `waveform_residual` (`time_series`) from Dual Delta *(rejects `psd_spectrum` / `signed_spectral_delta` cleanly with `IncompatibleInputError`)*
> **SDK Reference:** [`SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md`](../SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md) · [`02-butterchurn.md`](../research_comparison/02-butterchurn.md)

---

## 1. Purpose & Uniqueness

Provides **hundreds of switchable GPU-accelerated visual presets** inside MuseBoard's React UI from a single stock plugin (`No-Major-Rewrite Policy`). All presets share Butterchurn's single MilkDrop2 WebGL2 runtime, so one plugin-local adapter (`plugins/butterchurn/adapter.ts`) unlocks the entire preset catalog without writing custom shaders per visual or polluting MuseBoard's engine-independent core contracts (`F01`).

- **Why it has unique properties:** It is the only first-pass engine that consumes **adapter-local 8-bit quantized waveform arrays (`timeByteArray`, `timeByteArrayL`, `timeByteArrayR`), executes stock Butterchurn's internal FFT and `AudioLevels` (`bass`/`mid`/`treb`/`*_att`), and renders MilkDrop2 GPU warp/composite feedback shaders**.

---

## 2. Verified Integration Path (`F06`) & Core Calculations

**Primary Integration (Option A — verified in Phase 0 before adapter freeze):** Feed fixed-scaled EEG byte waveforms directly via stock `visualizer.render({ audioLevels: { timeByteArray, timeByteArrayL, timeByteArrayR }, elapsedTime })` inside `frontend/src/visualization/plugins/butterchurn/adapter.ts`.
- **Why Option A:** Avoids Web Audio `AudioContext`/`AudioWorkletNode` and browser 48 kHz resampling, steps preset `elapsedTime` deterministically from `RenderClockState.renderStepSec`, and requires **zero fork/rewrite** of Butterchurn internals.
- **Fallback (Option C — ONLY if Phase 0 finds pinned `2.6.7` lacks working `render({ audioLevels })`):** Lightweight silent `AudioWorkletNode` → `connectAudio()`, with the same internal caveats plus Web Audio rate/dB caveats.
- **Important Correction (`F06`):** Stock Butterchurn does **NOT** expose a public API to inject calibrated backend Welch PSD (`freqByteArray`) or disable internal `AudioLevels.longAvg`. Do **not** claim calibrated backend spectral injection on stock Butterchurn!

| Step | Formula / Operation | Where Executed | Effective Runtime Status |
| :--- | :--- | :--- | :--- |
| **Fixed linear waveform scaling (Adapter-Local)** | $b[n] = \text{clamp}(\text{round}(128 + \frac{x[n] - \bar{x}}{V_{\text{ref}}} \cdot 127),\ 0,\ 255)$ across latest `512` *(or `1024` — confirmed in Phase 0)* samples per slot; counts clipped samples (`\|x - \bar{x}\| > V_{\text{ref}}`). Quantization error `≤ ±0.5 LSB` (`±V_{\text{ref}}/254`). | Plugin-local `plugins/butterchurn/adapter.ts` | **User-adjustable** (`V_ref` default `100 µV`, Detrend `ON` default) |
| **Mono mix derivation** | `timeByteArray[n] = round((timeByteArrayL[n] + timeByteArrayR[n]) / 2)` (or exact mirror if both slots share one sensor) | Plugin-local `adapter.ts` | Automatic from `Slot A` & `Slot B` |
| **Internal FFT & 3-band levels (Stock Engine)** | Stock Butterchurn runs internal `fft.timeToFrequencyDomain` on the supplied `timeByteArray` and `AudioLevels.updateAudioLevels()` (`bass`/`mid`/`treb`, `*_att`, and running `longAvg` dynamic normalization) | Stock `butterchurn` internals (unmodified) | **Engine-internal — ALWAYS ACTIVE in stock build** (read-only UI disclosure + RED caveats in `ⓘ`; **NO fake OFF toggle!**) |
| **Deterministic clock stepping** | Passes `elapsedTime = renderClock.renderStepSec` (`0` when paused); resets internal ring/preset state on `onInputsChange` / `ResetEvent` | `ButterchurnRendererInstance` | Equivalent visual trajectory on same browser/GPU stack; NOT cross-GPU bit-exact pixels (`F08`) |
| **GPU warp & composite shaders** | Preset EEL equations + WebGL2 warp/comp shaders + feedback textures | Stock `butterchurn` WebGL2 | Governed by `maxActiveWebGLContexts` budget, `suspended_hidden`, and `webglcontextlost` recovery (`F05`) |

---

## 3. Property Inventory Table & Capabilities (`F01`, `F06`, `F09`)

Declared `capabilities`: `gpuContextKind: "webgl2"`, `supportsFixedScaling: true`, `supportsDetrend: true`, **`supportsDynamicNormalizationToggle: false`**, `supportsSmoothingToggle: false`, `supportsPresetCatalog: true`, `supportsSeed: true`, `engineInternalEffects: ["stock_internal_fft_audio_buckets", "stock_audio_levels_long_avg_agc", "stock_audio_levels_att_smoothing"]`.

| Adapter / SDK Property | Engine Symbol | Type & Range | Class | Effective Control in Settings Drawer |
| :--- | :--- | :--- | :---: | :--- |
| `slot.left` (`time_series`, µV) | `audioLevels.timeByteArrayL` | `Uint8Array[512\|1024]` `[0..255]` | **`MECHANICAL`** | `Slot A (Left)` source/channel picker + `V_ref` slider + Detrend toggle + clip counter |
| `slot.right` (`time_series`, µV) | `audioLevels.timeByteArrayR` | `Uint8Array[512\|1024]` `[0..255]` | **`MECHANICAL`** | `Slot B (Right)` source/channel picker + Swap (`⇄`) |
| `bc.spectrum.internal_fft` | Internal `fft.timeToFrequencyDomain` | Internal FFT bins | **`MECHANICAL`** *(engine-internal)* | Read-only disclosure (use Scientific PSD/Spectrogram for true calibrated Hz) |
| `bc.bands.internal_levels` | Internal `bass`, `mid`, `treb`, `*_att`, `longAvg` | Internal floats | **`NO_DIRECT_EQUIVALENT`** *(engine-internal)* | **Read-only status badge: `Engine-internal AGC & smoothing active (stock build)`** — never a fake `OFF` toggle |
| `renderClock.renderStepSec` & `seed` | `render({ elapsedTime })`, preset PRNG | `float` / `uint32` | **`MECHANICAL` / `ENGINE_INTERNAL`** | Playback/Loop transport + Restart Seed (persisted in Saved Experiments) |

---

## 4. Hover / Clickable `ⓘ` Mapping Info (Strictly One Line per Item)

Standard rows show active mappings; **RED (`severity: "caveat"`)** rows honestly disclose every active stock-engine limitation:

| Severity | Single-Line Popover Item |
| :---: | :--- |
| Normal | `Left / Right Input → AF7 & AF8 (µV ÷ 100 µV fixed, Detrend ON, 0 clips)` |
| Normal | `Preset Clock → Playback step (Loop ON, seed #42, 60 fps cap)` |
| **RED (`caveat`)** | `Stock engine AGC (longAvg) & smoothing always active — conceals µV amplitude ratios` |
| **RED (`caveat`)** | `Stock internal FFT uses audio-bucket splits — verify true Hz in PSD or Spectrogram` |
| **RED (`caveat`)** | `8-bit waveform quantization (0..255, ±0.5 LSB) — use Scientific panes for exact µV` |
| **RED (`caveat`)** | `Contact quality unverified (N14) · Sample-relative clock uncalibrated (N13)` |

---

## 5. Multi-Instance Lifecycle, Cross-Mapping & Deprecation

- **Independent instances (`F01`, `F03`, `F05`):** Opening two `Butterchurn` panes invokes `createInstance()` twice, creating isolated WebGL2 canvases, independent preset selections, independent `V_ref`/slot configs, and independent replay cursors (or an opt-in linked `PlaybackGroup`). Hidden tabs suspend via `onVisibilityChange(false)`; exceeding `maxActiveWebGLContexts` enters `paused_budget` cleanly; `webglcontextlost` pauses and recovers cleanly; `dispose()` releases the WebGL context idempotently.
- **Cross-mapping:** Consumes the exact same `TimeSeriesFrame` shown unmodified in [`01-none-raw-stream.md`](01-none-raw-stream.md) and calibrated in [`03-scientific-waveform.md`](03-scientific-waveform.md), and can also visualize the `waveform_residual` (`B − A`) output of [`06-dual-source-comparison-delta.md`](06-dual-source-comparison-delta.md).
- **Deprecation / removal:** Isolated strictly under `frontend/src/visualization/plugins/butterchurn/` (including its private `adapter.ts`). Deleting that folder, its single `registry.ts` entry, and `butterchurn`/`butterchurn-presets` leaves all other plugins, contracts, and captures untouched (saved experiments referencing `butterchurn` fall back to `PlaceholderPane`).
