# First-Pass Visualizations — Comparison & Cross-Property Mapping

> **Purpose:** Defines the **6 distinct visualization outcomes targeted for MuseBoard's first implementation pass** — one individual specification file for each visualization that has unique exposed properties and core mathematical calculations — plus the master **Property-to-Property Cross-Mapping Table** aligned with the engine-independent [`SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md`](../SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md) (Draft v0.2) and [`IMPLEMENTATION-PLAN.md`](../IMPLEMENTATION-PLAN.md).
>
> **Architectural Note (`F01`):** These 6 plugins are the **first delivery roster**, not an architectural limit. Every plugin implements the engine-independent `VisualizationPluginDescriptor<TConfig>` factory + `VisualizationRendererInstance<TConfig>` lifecycle contract and declares explicit typed `inputSlots` and `capabilities`.
>
> **Why 6 files (and not 100+ files)?** Hundreds of switchable presets inside the **Butterchurn** engine share **one** identical adapter input contract (`02-butterchurn-presets.md`), whereas each of the other 5 visualizations introduces genuinely distinct typed inputs and core mathematical calculations.

---

## 1. First-Pass Implementation Roster

| # | Visualization | Spec File | Mode | Input Slots & Accepted Payload Kinds | Unique Core Calculation |
| :-: | :--- | :--- | :---: | :--- | :--- |
| **01** | **`None (Raw Stream)`** | [01-none-raw-stream.md](01-none-raw-stream.md) | `raw` | **1 slot** (`↻` quick-cycle) · `time_series` (`uV`) | Identity pass-through ($y = x$ in exact µV, zero DSP transforms) |
| **02** | **`Butterchurn Preset Engine`** *(100s of presets)* | [02-butterchurn-presets.md](02-butterchurn-presets.md) | `exploratory` | **2 slots** (`Left` / `Right` + `⇄` swap; can mirror 1 sensor) · `time_series` (`uV`) | Plugin-local 8-bit fixed-scaled PCM (`render({ audioLevels, elapsedTime })`) + stock Butterchurn internal FFT, `AudioLevels.longAvg`, and GPU warp/composite shaders |
| **03** | **`Calibrated Multichannel Waveform`** (`webgl-plot`) | [03-scientific-waveform.md](03-scientific-waveform.md) | `scientific` | **1 slot** (`↻` quick-cycle or All 4 Stacked) · `time_series` (`uV`) | 60 FPS GPU VBO oscilloscope in calibrated `±µV` vs. seconds + gap/drop breaks & marker lines |
| **04** | **`Scrolling Time-Frequency Spectrogram`** (WebGL2) | [04-scientific-spectrogram.md](04-scientific-spectrogram.md) | `scientific` | **1 slot** (`↻` quick-cycle) · `psd_spectrum` (`uV^2/Hz`) **OR** `signed_spectral_delta` (`signed_uV^2/Hz`) | 2D scrolling WebGL2 texture (`Linear`/`dB` for nonnegative PSD; diverging `Linear Signed`/`Symlog` centered at `0` for signed spectral delta) |
| **05** | **`Live Welch PSD & Canonical 5-Band Spectrum`** | [05-scientific-psd-and-bands.md](05-scientific-psd-and-bands.md) | `scientific` | **1 slot** (`↻` quick-cycle or All 4 Overlaid) · `psd_spectrum` (`uV^2/Hz`) **OR** `signed_spectral_delta` (`signed_uV^2/Hz`) | Per-channel 1D Welch PSD curve (`0.5–100 Hz`) + canonical 5-band integrals + **Spectral Centroid** + **Spectral Entropy** + Peak Hz (with `null`+status on flat/gapped windows) |
| **06** | **`Dual-Input Comparison & Residual Delta`** (A vs. B) | [06-dual-source-comparison-delta.md](06-dual-source-comparison-delta.md) | `scientific` | **2 slots** (`Slot A` + `Slot B` + `⇄` + optional blink-sync offset) · `time_series` (`uV`) + upstream `psd_spectrum` | Binary relational math $f(A, B)$ emitting **three distinct reusable outputs**: `waveform_residual` (`B − A`), `signed_spectral_delta` (`PSD_B − PSD_A`), and `relational_metrics` (`ρ`, plus shared-clock-gated `C(f)` & `Δφ`) |

---

## 2. Master Property-to-Property Cross-Mapping Table

This table maps every typed `TypedSignalFrame` property across all 6 first-pass visualizations — explicitly separating `PSD(B − A)` from `PSD(B) − PSD(A)` and engine-internal Butterchurn behavior from scientific calibrated math:

| Typed SDK Payload / Property (`TypedSignalFrame`) | Class | 01 — `None (Raw Stream)` | 02 — `Butterchurn Presets` (Stock Option A) | 03 — `Scientific Waveform` | 04 — `Scientific Spectrogram` | 05 — `Welch PSD & 5-Band` | 06 — `Dual-Input Delta (A vs. B)` |
| :--- | :---: | :--- | :--- | :--- | :--- | :--- | :--- |
| **`time_series` (`raw_signal`, µV @ 256 Hz)** | `DIRECT` | **Direct readout** (unmodified µV) | → Adapter-local fixed-scaled `Uint8Array` (`timeByteArray*`, `±0.5 LSB`) | **Primary Y-axis** (`WebglLine`, calibrated `±µV`) | Upstream input to `welch_psd` | Upstream input to `welch_psd` | **Slot A & Slot B** raw traces |
| **`time_series` (`waveform_residual`, `B − A`, µV)** | `DIRECT` | Selectable directly | Selectable as `Left`/`Right` slot input | Selectable directly | Upstream → **`PSD(B − A)`** (nonnegative, phase-sensitive) | Upstream → **`PSD(B − A)`** | **Primary `waveform_residual` output** |
| **`psd_spectrum` (per-ch `0.5–100 Hz`, `µV²/Hz`)** | `DIRECT` | *(Rejected: incompatible)* | *(Not injected in stock Option A; Butterchurn runs internal FFT on waveform)* | *(Rejected: incompatible)* | **Primary nonnegative column** (`Linear` or `10*log10(max(P, 1e-12)/P_ref)`) | **Primary 1D PSD curve** (`µV²/Hz` vs. Hz) | Upstream input for `PSD_B − PSD_A` |
| **`signed_spectral_delta` (`PSD_B − PSD_A`, `±µV²/Hz`)** | `DIRECT` | *(Rejected)* | *(Rejected: waveform slot only)* | *(Rejected)* | **Primary diverging heatmap** (`Linear Signed` or `Symlog`, centered at `0`) | **Selectable delta curve & 5-band delta** | **Primary `signed_spectral_delta` output** |
| **`bandsUv2` / `bandsRelative`** (`Delta`–`Gamma`) | `DIRECT` | *(Not shown)* | *(Internal stock 3-band `bass`/`mid`/`treb` only — RED caveat)* | *(Not shown)* | Visible as horizontal Hz bands | **Primary 5-band bars** (`µV²` or `%`; `null` if flat) | **5-band delta (`±µV²`) & `log₂(B/A)`** (`null` if zero denom) |
| **`centroidHz` / `spectralEntropy` / `dominantHz`** | `DIRECT` | *(Not shown)* | *(Not exposed)* | *(Not shown)* | Visible visually as ridge/spread | **Explicit markers & readouts** (`null` when flat) | **Delta centroid & delta entropy** |
| **`relational_metrics`** (`ρ`, `C(f)`, `Δφ`) | `DIRECT` | *(Not shown)* | *(Stereo L/R separation only)* | *(Visual only)* | *(Not shown)* | *(Not shown)* | **Primary output** (`C(f)` & `Δφ` **hard-gated** to `shared_clock` only!) |
| **`timing`** (4 clock domains + `loopEpoch` + `renderStepSec`) | `DIRECT` / `MECHANICAL` | Full readout + Loop bar | `renderStepSec` → `render({ elapsedTime })` + seed restart | Scrolling X-axis + Loop bar | Scrolling X-axis + Loop bar | Window update + Loop bar | Independent vs. Linked `PlaybackGroup` + Blink-Sync offset |
| **`sourceDiscontinuityReason` & `vizTransportDropCount`** | `DIRECT` | Explicit distinct badges | Freezes/flags cleanly; flushes on reset | Breaks line strip + shaded gap/drop band | Blank/hatched column (distinct style for source gap vs. drop) | Flushes window (`warming_up`/`gapped`/`viz_queue_drop`) | Masks gapped/dropped windows (never bridged) |
| **`markers.user` & `markers.sync_blink`** | `DIRECT` | Vertical ticks | Optional marker badge | Annotated vertical lines & ranges | Top-axis ticks | Range summary scope | Confirmed alignment offset `offset_us` (revision tracked) |
| **Fixed scaling (`V_ref`, `P_ref`) & constant detrend** | `MECHANICAL` | Display center only | Adapter `V_ref` slider + detrend + clip counter | Fixed `±µV` Y-axis + detrend + clip counter | Fixed `P_max`/`[minDb,maxDb]`/`symlog s₀` | Fixed Y-axis ceiling | Fixed `±µV` & `±µV²/Hz` scales |
| **Dynamic normalization (AGC)** | `NO_DIRECT_EQUIVALENT` | Never | **Stock engine-internal (always active, read-only disclosure + RED caveat)** | Never | Never | Never | Never |

---

## 3. Shared Pipeline Fan-Out & Sharing Boundaries (`F04`)

Subscribers with identical `(input_stream_keys, transform_id, transform_version, normalized_params)` share ONE off-loop worker processor via `SharingKey`; distinct playback cursors, distinct parameters, or renderer-local states remain isolated:

```text
Live EEG (AcquisitionService non-blocking enqueue) ─┐
CaptureReplayProvider (PlaybackInstance / Group)   ─┼─► TransformRegistry (SharingKey dedup + refCount, ThreadPoolExecutor)
FixtureSourceProvider (tests / extensibility)      ─┘        │
                                                             ├──► time_series (raw_signal | waveform_residual)
                                                             ├──► psd_spectrum (per-channel 0.5-100 Hz)
                                                             ├──► signed_spectral_delta (PSD_B - PSD_A)
                                                             └──► relational_metrics (ρ, clock-gated C(f) & Δφ)
                                                                       │ (frontend/src/api.ts + decode.ts)
                                                                       ▼
                                                        Frontend StreamManager & InstanceManager
                                          ┌──────────┬──────────┬──────────┬──────────┬──────────┐
                                          ▼          ▼          ▼          ▼          ▼          ▼
                                      [01 Raw] [02 Butterchurn] [03 Wave] [04 Spec] [05 PSD] [06 Delta]
                                      Identity  Local adapter.ts ±µV VBO   2D Tex   Curve+5B  f(A, B)
```

---

## 4. Per-Pane User Controls Comparison Matrix (Truthful Capability-Driven UI — `F09`)

| Interactive UI Control | 01 `None (Raw)` | 02 `Butterchurn` (Stock Option A) | 03 `Waveform` | 04 `Spectrogram` | 05 `PSD & 5-Band` | 06 `Dual Delta` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Pane Renderer Dropdown + Saved Experiments / Duplicate Pane** | Yes | Yes (+ Preset search / Prev / Next) | Yes | Yes | Yes | Yes |
| **Hover / Click `ⓘ` Mapping Info Popover** *(1 line/item; RED caveats)* | Yes | Yes *(+ RED stock-engine caveats)* | Yes | Yes | Yes | Yes |
| **Single-Input Quick Cycle (`↻`)** | **Yes** | *(Can bind both slots to 1 sensor)* | **Yes** | **Yes** | **Yes** | *(Multi-input)* |
| **Multi-Input Slot Selectors (`Slot A` / `Slot B` + `⇄`)** | — | **Yes** (`Left` / `Right`) | — | — | — | **Yes** (`Slot A` / `Slot B`) |
| **Live / Previous Run / Derived Output Picker** | Yes | Yes (`time_series` only) | Yes (`time_series` only) | Yes (`psd_spectrum` & `signed_spectral_delta`) | Yes (`psd_spectrum` & `signed_spectral_delta`) | Yes (mix Saved A + Live B) |
| **Independent Replay OR Linked `PlaybackGroup` + Loop/Speed/Scrub** | Yes | Yes (+ Seed restart) | Yes | Yes | Yes | Yes (+ Blink-Sync offset) |
| **Fixed Scale (`V_ref`/`P_ref`) & Detrend Controls** | Display center only | Yes (`V_ref`, Detrend, Clip count) | Yes (`±µV`, Detrend, Clip count) | Yes (`Linear`/`dB` or `Linear Signed`/`Symlog`) | Yes (`Abs µV²`/`Rel %`) | Yes (`Diff`/`Log₂`) |
| **Dynamic Normalization (AGC) Status** | Never | **Read-only badge: `Engine-internal (stock)`** *(NO fake OFF toggle!)* | Never | Never | Never | Never |
| **Extra Smoothing (`τ`) / Onset Triggers** | Never | **Read-only (`*_att` internal)** | Never | Never | **Pending `UD-01`** *(deferred by default)* | Never |
