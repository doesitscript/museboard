# First-Pass Visualizations — Comparison & Cross-Property Mapping

> **Purpose:** Defines the **6 distinct visualizations targeted for MuseBoard's first implementation pass** — one individual specification file for each visualization that has unique exposed properties and core mathematical calculations — plus the master **Property-to-Property Cross-Mapping Table** showing how every property maps across all 6 visualizations and the shared [`SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md`](../SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md) SDK.
>
> **Why 6 files (and not 100+ files)?** Hundreds of switchable presets inside the **Butterchurn** engine share **one** identical set of input properties and shader uniforms (`02-butterchurn-presets.md`), whereas each of the other 5 visualizations introduces genuinely distinct mathematical properties and calculations (identity pass-through, calibrated time-domain VBOs, 2D time-frequency scrolling heatmap, 1D Welch PSD + 5-band + centroid/entropy, and binary two-input relational/delta math).

---

## 1. First-Pass Implementation Roster

| # | Visualization | Spec File | Mode | Input Arity & UI Control | Unique Core Calculation |
| :-: | :--- | :--- | :---: | :--- | :--- |
| **01** | **`None (Raw Stream)`** | [01-none-raw-stream.md](01-none-raw-stream.md) | `raw` | **Single** (`↻` cycle: `TP9` → `AF7` → `AF8` → `TP10` → `All`) | Identity pass-through ($y = x$ in exact µV, zero transforms) |
| **02** | **`Butterchurn Preset Engine`** *(100s of presets)* | [02-butterchurn-presets.md](02-butterchurn-presets.md) | `exploratory` | **Multi** (`Slot A / Left` + `Slot B / Right` + `⇄` swap; can mirror 1 sensor) | 8-bit fixed-scaled PCM/FFT + 3-band (`bass`/`mid`/`treb`) + GPU warp/composite shaders + opt-in policy toggles |
| **03** | **`Calibrated Multichannel Waveform`** (`webgl-plot`) | [03-scientific-waveform.md](03-scientific-waveform.md) | `scientific` | **Single** (`↻` cycle: `TP9` → `AF7` → `AF8` → `TP10` → `All 4 Stacked`) | 60 FPS GPU VBO oscilloscope in calibrated `±µV` vs. seconds + gap breaks & marker lines |
| **04** | **`Scrolling Time-Frequency Spectrogram`** (WebGL2) | [04-scientific-spectrogram.md](04-scientific-spectrogram.md) | `scientific` | **Single** (`↻` cycle: `TP9` → `AF7` → `AF8` → `TP10` → `Mix`) | Sliding Hann STFT / Welch (`0.5–100 Hz`) uploaded into a 2D scrolling WebGL2 heatmap texture |
| **05** | **`Live Welch PSD & Canonical 5-Band Spectrum`** | [05-scientific-psd-and-bands.md](05-scientific-psd-and-bands.md) | `scientific` | **Single** (`↻` cycle: `TP9` → `AF7` → `AF8` → `TP10` → `All 4 Overlaid`) | 1D Welch PSD curve + canonical 5-band integrals (`Delta`–`Gamma`) + **Spectral Centroid** + **Spectral Entropy** + Peak Hz |
| **06** | **`Dual-Input Comparison & Residual Delta`** (A vs. B) | [06-dual-source-comparison-delta.md](06-dual-source-comparison-delta.md) | `scientific` | **Multi** (`Slot A` + `Slot B` + `⇄` swap + optional blink-sync offset) | Binary relational math $f(A, B)$: waveform residual (`B − A`), spectral delta (`PSD_B − PSD_A`), 5-band ratio, Pearson correlation, spectral coherence & Hilbert phase diff |

---

## 2. Master Property-to-Property Cross-Mapping Table

This table shows **how every signal property maps across all 6 first-pass visualizations** — so you can trace any visual phenomenon in one pane directly to its exact mathematical counterpart in every other pane:

| Canonical SDK Property (`SignalFrame` / `AdaptedSignalFrame`) | Class | 01 — `None (Raw Stream)` | 02 — `Butterchurn Presets` | 03 — `Scientific Waveform` | 04 — `Scientific Spectrogram` | 05 — `Welch PSD & 5-Band` | 06 — `Dual-Input Delta (A vs. B)` |
| :--- | :---: | :--- | :--- | :--- | :--- | :--- | :--- |
| **`raw.channels_uv`** (`TP9`, `AF7`, `AF8`, `TP10` @ `256 Hz`, µV) | `DIRECT` | **Direct readout** (`samplesUv`, unmodified) | → Quantized & scaled into `timeByteArray` / `L` / `R` (`[0..255]`) | **Primary Y-axis** (`WebglLine`, calibrated `±µV`) | → Windowed into backend Hann STFT | → Windowed into backend Welch PSD | → Bound to `Slot A` & `Slot B` → computes `B − A` residual |
| **`waveform.left` / `waveform.right`** (2-channel time pair) | `MECHANICAL` | *(N/A — single/all)* | **Direct shader input** (`timeByteArrayL/R`, `value1/2`) | Stacked channels when `All 4` selected | *(Single channel per heatmap)* | Overlaid curves when `All 4` selected | **Primary `Slot A` & `Slot B` traces** (any 2 electrodes or 2 runs) |
| **`spectrum.bins_hz`** (`0.5–100 Hz` Hann Welch PSD, `µV²/Hz`) | `DIRECT` / `MECHANICAL` | *(Not computed/shown)* | → Scaled ÷ `P_ref` into `freqByteArray[256]` (`[0..255]`) | *(Not shown)* | **Primary vertical texture column** (2D color intensity vs. time) | **Primary 1D PSD curve** (`µV²/Hz` vs. Hz) | → Subtracted (`PSD_B − PSD_A`) for **Spectral Delta** curve |
| **`bands.canonical_5`** (`Delta`, `Theta`, `Alpha`, `Beta`, `Gamma`) | `DIRECT` | *(Not shown)* | → Regrouped into 3 bands (`Delta+Theta` → `bass`, `Alpha+LowBeta` → `mid`, `HighBeta+Gamma` → `treb`) | *(Not shown)* | Visible as horizontal frequency regions along Y-axis | **Primary 5-band bars** (Absolute `µV²` or Relative `%`) | **5-band delta (`±µV²`) & `log₂` power ratio** (`B / A`) |
| **`bands.legacy_3`** (`low`, `mid`, `high` ÷ `P_ref`) | `MECHANICAL` | *(Not shown)* | **Primary preset globals** (`bass`, `mid`, `treb` ≈ `1.0`) | *(Not shown)* | *(Subsumed by continuous Hz axis)* | *(Subsumed by 5 canonical bands)* | *(Subsumed by 5-band delta)* |
| **`energy.rms`** (windowed broadband amplitude) | `DIRECT` / `MECHANICAL` | Min/Max/Latest readout only | Feeds `vol` / overall preset energy | Visible directly in trace envelope | Visible as total column brightness | Visible as total area under PSD curve | Compares RMS of `A`, `B`, and `Residual` |
| **`spectral.centroid_hz`** (center-of-mass Hz) | `DIRECT` | *(Not shown)* | *(Implicit in `treb / bass` balance)* | *(Not shown)* | Visible as vertical bright-band center | **Explicit vertical marker & Hz readout** | Delta centroid ($\Delta f_c = f_{c,B} - f_{c,A}$) |
| **`spectral.entropy`** (`[0..1]` spectral flatness/complexity) | `DIRECT` | *(Not shown)* | *(Implicit in flat vs. peaked `freqByteArray`)* | *(Not shown)* | Visible as diffuse vs. narrow horizontal band | **Explicit complexity meter & readout** | Delta entropy ($\Delta H = H_B - H_A$) |
| **`spectral.dominant_hz`** (peak frequency Hz) | `DIRECT` | *(Not shown)* | *(Implicit in dominant bin)* | *(Not shown)* | Brightest horizontal ridge | **Explicit peak-Hz tag** | Peak frequency shift (`B` vs. `A`) |
| **`differential.residual`** (`x_B − x_A` in µV) | `DIRECT` | Can select `delta:<A>:<B>` as raw source! | **Can select `delta:<A>:<B>` as preset source!** | Can select `delta:<A>:<B>` as waveform source! | Can select `delta:<A>:<B>` as diff spectrogram! | Can select `delta:<A>:<B>` as PSD source! | **Primary producer & overlaid trace** |
| **`spatial.correlation` / `coherence` / `phase_diff`** | `DIRECT` | *(Not shown)* | *(Implicit only in stereo L/R wave separation)* | *(Visual inspection only)* | *(Not shown)* | *(Not shown)* | **Primary relational metrics** (`ρ ∈ [-1,1]`, `C(f) ∈ [0,1]`, `Δφ ∈ [-180°,180°]`) |
| **`clock.elapsed_sec` & Loop Playback** | `DIRECT` / `MECHANICAL` | Exact `timestamp_us` + Loop bar | Drives preset `time` from sample clock + deterministic PRNG seed on loop | Scrolling X-axis (`2s`–`30s`) + Loop bar | Scrolling X-axis (`10s`–`60s`) + Loop bar | Live/looping window update | Dual-synchronized timeline + optional **Blink-Sync Offset** |
| **`raw.discontinuity_gap`** (BLE drop / gap `> 1s`) | `DIRECT` | Gap banner | Freezes/flags cleanly (never invents audio) | Breaks line strip + shaded gap | Inserts blank vertical column | Skips broken Welch window (matches `spectral.py`) | Masks gapped intervals from residual & correlation |
| **`markers.user` & `markers.sync_blink`** | `DIRECT` | Vertical tick overlay | Optional marker flash/badge | Vertical annotated lines & range spans | Vertical ticks along top axis | Range-mean summary scope | **Primary alignment anchor** (`offset_us` & drift between `A` and `B`) |
| **`policy.v_ref_uv` / `p_ref_power`** (fixed reference scaling) | `MECHANICAL` | *(Unscaled µV)* | **Fixed scale sliders** (`V_ref`, `P_ref`) + clip count | **Fixed `±µV` Y-axis scale** + clip count | **Fixed color ceiling** (`P_max` / `[minDb, maxDb]`) | **Fixed Y-axis ceiling** (`µV²/Hz`) | **Fixed `±µV` & `±µV²/Hz` scales** |
| **`policy.dynamic_normalization` (AGC)** | `NO_DIRECT_EQUIVALENT` | Permanently `OFF` | **User toggle (`OFF` default)** — overrides `AudioLevels.longAvg` | Permanently `OFF` | Permanently `OFF` | Permanently `OFF` | Permanently `OFF` |
| **`policy.smoothing_tau` (`*_att`)** | `NO_DIRECT_EQUIVALENT` | Permanently `OFF` | **User toggle/slider (`τ = 0` default)** → `*_att` | Permanently `OFF` | *(Hop/window overlap explicit)* | **Optional bar smoothing slider (`0` default)** | Permanently `OFF` |
| **`event.onset_trigger`** | `NO_DIRECT_EQUIVALENT` | *(Not used)* | **User toggle (`OFF` default)** | *(Not used)* | *(Not used)* | *(Not used)* | Blink-sync candidate markers (human-confirmed) |

---

## 3. Shared Pipeline Fan-Out (Zero Duplicated Math)

All 6 first-pass visualizations consume from **one shared backend stream** so opening 4–6 panes simultaneously does not multiply CPU/FFT cost:

```text
Live Muse EEG (256 Hz) ─┐
Saved Capture (Looping) ┼─► backend/visualization/sources.py ──► SignalFrame (raw µV + Welch 0.5-100 Hz + 5 bands + centroid/entropy)
Delta Source (B − A)   ─┘                 │
                                          ▼  (Single WebSocket via frontend/src/api.ts)
                                 frontend StreamManager
                    ┌───────────┬─────────┼──────────┬───────────┬────────────┐
                    ▼           ▼         ▼          ▼           ▼            ▼
               [01 Raw]  [02 Butterchurn] [03 Wave] [04 Spec] [05 PSD/5B] [06 Dual Delta]
               Identity   Adapter+Policy   ±µV VBO   2D Tex   Curve+Bars   f(A, B) + Sync
```

---

## 4. Per-Pane User Controls Comparison Matrix

| Interactive UI Control | 01 `None (Raw)` | 02 `Butterchurn` | 03 `Waveform` | 04 `Spectrogram` | 05 `PSD & 5-Band` | 06 `Dual Delta` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Pane Visualization Dropdown** (switch to any engine/preset or `None`) | Yes | Yes (+ Preset search / Prev / Next) | Yes | Yes | Yes | Yes |
| **Hover / Click `ⓘ` Mapping Info Popover** *(1 line per mapping; critical caveats in **RED**)* | Yes | Yes *(+ RED engine caveats)* | Yes | Yes | Yes | Yes |
| **Single-Input Quick Cycle (`↻`)** | **Yes** | *(Mirror 1 sensor or use A/B)* | **Yes** | **Yes** | **Yes** | *(Uses Multi-Input)* |
| **Multi-Input Slot Selectors (`Slot A` / `Slot B` + `⇄`)** | — | **Yes** (Left / Right) | — | — | — | **Yes** (Ref A / Target B) |
| **Select Live Data OR Previous Saved Run** | Yes | Yes | Yes | Yes | Yes | Yes (can mix Saved A + Live B!) |
| **Play / Pause / Loop / Speed / Range Scrub** | Yes | Yes (+ Seed restart) | Yes | Yes | Yes | Yes (+ Sync offset) |
| **Fixed Scale (`V_ref` / `P_ref`) & Detrend Controls** | Display center only | Yes | Yes | Yes (`Linear / dB`) | Yes (`Abs / Rel`) | Yes (`Diff / Log₂`) |
| **Dynamic Normalization (AGC) Toggle** | Locked `OFF` | **Toggleable (`OFF` default)** | Locked `OFF` | Locked `OFF` | Locked `OFF` | Locked `OFF` |
| **Smoothing (`τ`) / Onset Trigger Toggles** | Locked `OFF` | **Toggleable (`OFF` default)** | Locked `OFF` | Locked `OFF` | Smoothing only (`0` default) | Locked `OFF` |
