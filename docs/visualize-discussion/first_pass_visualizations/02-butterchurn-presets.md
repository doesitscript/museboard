# First-Pass Visualization 02 — `Butterchurn Preset Engine` (Exploratory Presets)

> **Plugin ID:** `butterchurn`  
> **Mode:** `exploratory` (hundreds of switchable presets via `butterchurn-presets`, MIT)  
> **Input Arity:** `multi` (`Slot A / Left` + `Slot B / Right` with swap `⇄`; supports binding both slots to one sensor for single-channel exploration)  
> **Sources Supported:** Live Muse EEG, Looping Saved Recording, Labeled Marker Range, or Delta Stream  
> **SDK Reference:** [`SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md`](../SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md) · [`02-butterchurn.md`](../research_comparison/02-butterchurn.md)

---

## 1. Purpose & Uniqueness

Provides **hundreds of switchable GPU-accelerated visual presets** inside MuseBoard's React UI from a single plugin contract. All presets share the exact same underlying MilkDrop2 input interface, so one compatibility adapter unlocks the entire preset library without authoring custom shaders per visual.

- **Why it has unique properties:** It is the only first-pass engine that consumes **8-bit normalized stereo waveform/FFT buffers (`0..255`), 3-band sub-band scalars (`bass`, `mid`, `treb`), optional time-attenuated scalars (`*_att`), GPU frame-feedback textures, and an opt-in dynamic-normalization / onset-trigger policy layer**.

---

## 2. Core Calculations

| Step | Formula / Operation | Where Executed | Default State |
| :--- | :--- | :--- | :--- |
| **Fixed linear waveform scaling** | $b[n] = \text{clamp}(\text{round}(128 + \frac{x[n] - \bar{x}}{V_{\text{ref}}} \cdot 127),\ 0,\ 255)$ across 512 samples (`2.0 s` @ `256 Hz`) | Frontend `compatibility/adapter.ts` | **ON** (`V_ref = 100 µV`, detrend `ON`) |
| **True-Hz EEG FFT → bin mapping** | Backend computes sliding Hann Welch/FFT (`0.5–100 Hz`, µV²/Hz); adapter maps bins linearly or log-scaled into `freqByteArray[256]` ÷ fixed `P_ref` (bypasses Web Audio 44.1 kHz `AnalyserNode`!) | Backend `spectral_stream.py` + Frontend `adapter.ts` | **ON** (fixed `P_ref`, true EEG Hz) |
| **3-band energy grouping** | `low` = $\int_{0.5}^{8} \text{PSD}\,df / P_{\text{ref,low}}$ (`Delta+Theta`), `mid` = $\int_{8}^{20} / P_{\text{ref,mid}}$ (`Alpha+LowBeta`), `high` = $\int_{20}^{100} / P_{\text{ref,high}}$ (`HighBeta+Gamma`) | Frontend `adapter.ts` (from backend PSD) | **ON** (fixed reference — preserves 4× amplitude differences) |
| **Dynamic normalization (`longAvg`)** | Divides `low/mid/high` by sliding long-term running mean (`imm / longAvg`) | Frontend `compatibility/policy.ts` (overrides stock `AudioLevels`) | **`OFF` by default** (user-toggleable `ON` per pane) |
| **Attenuated bands (`*_att`)** | First-order exponential decay $a_t = (1-\alpha)a_{t-1} + \alpha e_t$ with user-visible time constant `τ` | Frontend `compatibility/policy.ts` | **`OFF` (`τ = 0`, mirrors instantaneous)**; slider-adjustable |
| **Onset trigger** | Threshold crossing on RMS or sub-band jump | Frontend `compatibility/policy.ts` | **`OFF` by default** |
| **GPU warp & composite shaders** | Preset EEL per-frame/per-vertex equations + WebGL2 warp/comp shaders | Frontend WebGL2 (`butterchurn`) | Driven by selected preset + deterministic PRNG seed |

---

## 3. Property Inventory Table

| SDK Property ID | Butterchurn / Preset Symbol | Type & Range | Class | Layer | User-Adjustable Control |
| :--- | :--- | :--- | :---: | :---: | :--- |
| `waveform.mono` | `timeByteArray` (`512`) | `Uint8Array[512]` `[0..255]` | **`MECHANICAL`** | Mapping | `V_ref` slider, Detrend toggle, Clipping counter |
| `waveform.left` | `timeByteArrayL` (`512`) | `Uint8Array[512]` `[0..255]` | **`MECHANICAL`** | Mapping | Multi-input `Slot A (Left)` selector (`TP9`/`AF7`/`AF8`/`TP10`/`Run A`) |
| `waveform.right` | `timeByteArrayR` (`512`) | `Uint8Array[512]` `[0..255]` | **`MECHANICAL`** | Mapping | Multi-input `Slot B (Right)` selector + Swap (`⇄`) |
| `spectrum.bins` | `freqByteArray` (`256`) | `Uint8Array[256]` `[0..255]` | **`MECHANICAL`** | Mapping | `P_ref` slider, `Linear / Log` frequency map |
| `band.low` | `bass` | `float` (≈ `1.0` nominal) | **`MECHANICAL`** | Mapping | Band grouping preset (`Delta+Theta` default) + `P_ref` |
| `band.mid` | `mid` | `float` (≈ `1.0` nominal) | **`MECHANICAL`** | Mapping | Band grouping preset (`Alpha+LowBeta` default) |
| `band.high` | `treb` | `float` (≈ `1.0` nominal) | **`MECHANICAL`** | Mapping | Band grouping preset (`HighBeta+Gamma` default) |
| `band.low_att` / `mid_att` / `high_att` | `bass_att`, `mid_att`, `treb_att` | `float` | **`NO_DIRECT_EQUIVALENT`** | Interpretation / Policy | **Smoothing `τ` slider** (default `0` = unsmoothed) |
| `policy.dynamic_normalization` | `AudioLevels.longAvg` override | `boolean` | **`NO_DIRECT_EQUIVALENT`** | Interpretation / Policy | **Dynamic Normalization toggle** (`OFF` default, badge when `ON`) |
| `event.onset_trigger` | Hard-cut / beat trigger | `boolean` | **`NO_DIRECT_EQUIVALENT`** | Interpretation / Policy | **Onset Trigger toggle** (`OFF` default) |
| `clock.elapsed_sec` / `replay.prng_seed` | `time`, `frame`, `fps`, `progress`, seed | `float` / `int` | **`MECHANICAL` / `ENGINE_INTERNAL`** | Mapping / Host | Bound to sample clock + restart seed during Loop playback |

---

## 4. Pragmatic Upstream Decision (No Major Rewrite) & Hover / Clickable `ⓘ` Mapping Info

- **v1 Decision:** Keep stock `butterchurn` + `butterchurn-presets` unmodified (do **not** fork or rewrite Butterchurn's internal `AudioLevels` / shader runtime). If a clean minor adapter can bypass `longAvg` without touching upstream internals, use it; otherwise feed our fixed-scaled EEG stream via a thin silent `AudioWorkletNode` bridge and disclose every active engine caveat in **RED** inside the `ⓘ` popover.
- **Strictly one line per item** inside the `ⓘ` hover/click popover (standard rows for mappings, **RED** rows for active critical caveats):

| Severity | Single-Line Popover Item |
| :---: | :--- |
| Normal | `Left / Right PCM → AF7 & AF8 (µV ÷ 100 µV fixed, Detrend ON)` |
| Normal | `Spectrum (FFT) → 256 Hz EEG mapped across visualizer bins` |
| Normal | `Low / Mid / High (bass, mid, treb) → Delta+Theta / Alpha+LowBeta / HighBeta+Gamma` |
| Normal | `Preset Clock → Sample-relative clock (Loop ON, seeded PRNG)` |
| **RED (`caveat`)** | `Engine dynamic normalization (longAvg) active — conceals absolute µV amplitude ratios` |
| **RED (`caveat`)** | `8-bit quantized PCM/FFT input (0..255) — use Scientific panes for exact µV / Hz` |
| **RED (`caveat`)** | `Audio-rate FFT mapping — verify true Hz peaks in Welch PSD or Spectrogram pane` |
| **RED (`caveat`)** | `Contact quality unverified (N14) · Sample-relative clock (N13)` |

---

## 5. Cross-Mapping to Other First-Pass Visualizations

- **Waveform L/R** comes from the exact same `SignalFrame.valuesUv` displayed unscaled in [`01-none-raw-stream.md`](01-none-raw-stream.md) and calibrated in [`03-scientific-waveform.md`](03-scientific-waveform.md).
- **Spectrum & 3-band (`bass`/`mid`/`treb`)** are direct reductions of the exact same `0.5–100 Hz` Welch PSD shown in full detail in [`05-scientific-psd-and-bands.md`](05-scientific-psd-and-bands.md) and across time in [`04-scientific-spectrogram.md`](04-scientific-spectrogram.md).
- Can also consume the **residual/delta `sourceId`** emitted by [`06-dual-source-comparison-delta.md`](06-dual-source-comparison-delta.md) to visualize differences between two runs using any preset!

## 6. Deprecation / Removal Boundary
- Isolated under `frontend/src/visualization/plugins/butterchurn/`; remove that folder, its `registry.ts` registration, and `butterchurn` / `butterchurn-presets` from `package.json` to remove cleanly with zero effect on other visualizations or captures.
