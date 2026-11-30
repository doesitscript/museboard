# First-Pass Visualization 06 — `Dual-Input Comparison & Residual Delta` (A vs. B / Cross-Channel)

> **Plugin ID:** `scientific-dual-delta`  
> **Mode:** `scientific` (relational / differential mathematical comparison between two inputs)  
> **Input Arity:** `multi` — **`Slot A` (Reference / Baseline / Channel 1)** + **`Slot B` (Target / Experiment / Channel 2)** with independent selectors, quick swap (`⇄`), and optional **Blink-Sync Offset**  
> **Sources Supported:** Any 2 electrodes from the same stream (e.g., `AF7` vs. `AF8`, `TP9` vs. `TP10`) OR any 2 recordings / Live vs. Saved Baseline  
> **SDK Reference:** [`SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md`](../SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md) · [`IMPLEMENTATION-PLAN.md`](../IMPLEMENTATION-PLAN.md) (Sections 4 & 5)

---

## 1. Purpose & Uniqueness

Directly implements the core research motivation from all three conversations: **treating a "delta" as a family of explicit mathematical comparisons between two signals** (time-domain residual, spectral difference, 5-band ratio, inter-channel correlation, and coherence/phase difference) — without locking into one narrow definition of difference!

- **Why it has unique properties:** Every other scientific visualization operates on a single signal's self-properties; this visualization is the **only first-pass plugin whose core calculations are binary/relational functions $f(A, B)$** — and it also exposes its computed `Residual` and `Spectral Delta` streams as a reusable `sourceId` (`delta:<A>:<B>`) that any other pane (including [`02-butterchurn-presets.md`](02-butterchurn-presets.md) or [`04-scientific-spectrogram.md`](04-scientific-spectrogram.md)) can visualize!

---

## 2. Core Calculations

| Comparison Family | Exact Mathematical Formula | Units / Range | Where Executed |
| :--- | :--- | :--- | :--- |
| **Time-domain residual** | $r[n] = x_B[n + \Delta_{\text{sync}}] - x_A[n]$ (using explicit confirmed `sync_offset_us`, zero hidden warping) | `µV` | Backend `sources.py` (`DeltaSource`) |
| **Spectral delta** | $\Delta P(f_k) = P_B(f_k) - P_A(f_k)$ across `0.5–100 Hz` | `±µV²/Hz` | Backend `DeltaSource` |
| **Canonical 5-band delta & ratio** | $\Delta B_i = B_{B,i} - B_{A,i}$ and $\log_2(B_{B,i} / B_{A,i})$ for Delta, Theta, Alpha, Beta, Gamma | `±µV²` / `log₂ ratio` | Backend `DeltaSource` |
| **Sliding Pearson correlation** | $\rho_{AB}(t) = \frac{\text{cov}(x_A, x_B)}{\sigma_A \sigma_B}$ over sliding window (`1–4 s`) | `[-1.0, +1.0]` | Backend `DeltaSource` |
| **Spectral coherence (`scipy.signal.coherence`)** | $C_{AB}(f) = \frac{|P_{AB}(f)|^2}{P_{AA}(f) P_{BB}(f)}$ (for two simultaneously sampled channels, e.g., `AF7` ↔ `AF8`) | `[0.0, 1.0]` vs. `Hz` | Backend `DeltaSource` |
| **Instantaneous phase difference (Hilbert)** | $\Delta\phi(t) = \text{angle}(z_B(t) \cdot z_A^*(t))$ via analytic signal (`scipy.signal.hilbert`) | `[-π, +π]` rad (`-180°..+180°`) | Backend `DeltaSource` |
| **Explicit manual alignment offset (optional)** | User-confirmed blink-sync `offset_us` (or manual time-shift slider, clearly logged; never auto-warped) | `µs` / `s` | Backend `sync_anchors.py` + Frontend |

---

## 3. Property Inventory Table

| SDK Property ID | Local Visual Property | Type & Range | Class | Layer | User-Adjustable Control |
| :--- | :--- | :--- | :---: | :---: | :--- |
| `input.slot_a` | Reference trace (`A`) & baseline PSD | `SignalFrame` (`µV` + `PSD`) | **`DIRECT`** | Mapping | **`Input A` selector** (any electrode or saved run) |
| `input.slot_b` | Target trace (`B`) & experiment PSD | `SignalFrame` (`µV` + `PSD`) | **`DIRECT`** | Mapping | **`Input B` selector** (any electrode, saved run, or Live EEG) + Swap (`⇄`) |
| `differential.residual` | Overlaid `A`, `B`, and `Residual (B − A)` traces | `Float32Array` (`µV`) | **`DIRECT`** | Mapping | Toggle overlay traces (`A`, `B`, `Residual`), fixed `±µV` scale |
| `differential.spectral_delta` | Diverging spectral difference curve (`B − A`) & 5-band delta bars | `Float32Array` (`±µV²/Hz`) | **`DIRECT`** | Mapping | `Difference (±µV²)` vs. `Log₂ Ratio` toggle |
| `spatial.correlation` | Sliding correlation meter & time-series | `float` `[-1, +1]` | **`DIRECT`** | Mapping | Window length selector (`1 s`, `2 s`, `4 s`) |
| `spatial.coherence` | Frequency-resolved coherence curve (`0.5–100 Hz`) | `Float32Array` `[0, 1]` | **`DIRECT`** | Mapping | Active when `A` and `B` share a synchronized clock (e.g., two electrodes on same capture) |
| `spatial.phase_diff` | Phase-difference indicator (`°`) | `float` `[-180°, +180°]` | **`DIRECT`** | Mapping | Show/hide phase readout |
| `markers.sync_blink` | Confirmed sync-anchor alignment offset (`offset_us`) | `int` (µs) | **`MECHANICAL`** | Mapping | Apply/clear blink-sync offset or manual time shift (explicitly displayed) |

---

## 4. Hover / Clickable `ⓘ` Mapping Info Example

| Visualizer Driver | Signal Analogy | Active Muse Binding | Layer |
| :--- | :--- | :--- | :--- |
| Slot A / Slot B | Dual-track / stereo A-B comparison | `Slot A`: `Baseline Capture #4 (AF7)` · `Slot B`: `Live EEG (AF7)` | `Mapping` |
| Residual Trace (`B − A`) | Phase/waveform cancellation difference | Point-by-point µV difference (Sync offset: `+0.42 s` via blink anchor) | `Mapping` |
| Spectral Delta (`PSD_B − PSD_A`) | Differential EQ curve | Exact `µV²/Hz` difference across `0.5–100 Hz` & 5 canonical EEG bands | `Mapping` |
| Coherence & Correlation | Stereo phase-correlation meter | `AF7 ↔ AF8` sliding correlation `[-1..+1]` & spectral coherence `[0..1]` | `Mapping` |
| Dynamic Normalization | Auto-leveling (AGC) | Permanently `OFF` (Scientific Mode preserves exact amplitude deltas) | `Disabled` |

---

## 5. Cross-Mapping to Other First-Pass Visualizations

- **Overlay view** directly extends [`03-scientific-waveform.md`](03-scientific-waveform.md) from 1 stream to paired `A`, `B`, and `B − A`.
- **Spectral delta** directly extends [`05-scientific-psd-and-bands.md`](05-scientific-psd-and-bands.md) from 1 PSD to `PSD_B − PSD_A`.
- **Output fan-out:** Its computed `delta:<A>:<B>` stream can be chosen as the input source in [`02-butterchurn-presets.md`](02-butterchurn-presets.md) (visualize the delta across hundreds of presets!) or [`04-scientific-spectrogram.md`](04-scientific-spectrogram.md) (scrolling time-frequency difference heatmap!).

## 6. Deprecation / Removal Boundary
- Isolated under `backend/visualization/sources.py` (`DeltaSource`) and `frontend/src/visualization/plugins/scientific/dual-delta.ts`; removes cleanly via `registry.ts` with zero impact on single-source plugins or saved recordings.
