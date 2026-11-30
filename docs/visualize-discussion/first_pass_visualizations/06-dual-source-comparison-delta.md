# First-Pass Visualization 06 — `Dual-Input Comparison & Residual Delta` (A vs. B / Cross-Channel)

> **Plugin ID:** `scientific-dual-delta` (`pluginVersion: "1.0.0"`, `contractVersion: 1`, `configSchemaVersion: 1`)
> **Mode:** `scientific` (binary relational & differential comparison between two explicit inputs)
> **Input Slots:** 2 slots (`slotA` Reference/Baseline + `slotB` Target/Experiment, with swap `⇄`, alignment selector, and optional confirmed Blink-Sync offset) — `acceptedKinds: ["time_series"]`, `acceptedUnits: ["uV"]`, `channelArity: "single"` per slot
> **Reusable Transform Outputs (`dual_delta@1.0.0`):** Emits **three distinct selectable outputs** keyed by collision-safe `SharingKey`: `waveform_residual` (`time_series`), `signed_spectral_delta` (`signed_spectral_delta`), and `relational_metrics` (`relational_metrics`)
> **SDK Reference:** [`SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md`](../SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md) · [`IMPLEMENTATION-PLAN.md`](../IMPLEMENTATION-PLAN.md)

---

## 1. Purpose & Uniqueness

Implements the core comparative workflow across all three discussions: treating a "delta" as a **family of explicit, properly typed mathematical comparisons between two signals** — while strictly distinguishing **`PSD(B − A)`** (phase-sensitive power spectrum of the waveform residual) from **`PSD(B) − PSD(A)`** (phase-invariant signed spectral difference) and **hard-gating phase/coherence** to shared-clock inputs only (`F02`, `F08`).

- **Why it has unique properties:** The only first-pass plugin whose core math is binary/relational $f(A, B)$ AND whose backend transform (`dual_delta@1.0.0`) publishes reusable, collision-safe derived outputs (`waveform_residual` and `signed_spectral_delta`) that any compatible pane (`01 Raw`, `02 Butterchurn`, `03 Waveform`, `04 Spectrogram`, `05 PSD & 5-Band`) can consume directly!

---

## 2. Core Calculations, Difference Semantics & Alignment Rules (`F02`, `F03`, `F08`)

### Explicit Distinction: `PSD(B − A)` vs. `PSD(B) − PSD(A)`

In general, $\operatorname{PSD}(B - A) \neq \operatorname{PSD}(B) - \operatorname{PSD}(A)$ because $\operatorname{PSD}(B - A) = \operatorname{PSD}(A) + \operatorname{PSD}(B) - 2\,\operatorname{Re}(S_{AB}(f))$ is always **nonnegative** and sensitive to sample-level phase alignment, whereas $\operatorname{PSD}(B) - \operatorname{PSD}(A)$ is **signed** (`±µV²/Hz`) and measures net spectral power increase/decrease independent of phase. MuseBoard gives them **separate output IDs, separate `kind` types, and separate provenance**:

| Output ID & Payload Kind | Exact Mathematical Formula | Units / Range | Alignment, Edge-Case & Clock-Gate Rules |
| :--- | :--- | :--- | :--- |
| **`waveform_residual`** (`kind: "time_series"`, `domain: "waveform_residual"`) | $r[n] = x_B[n + \Delta_{\text{sync}}] - x_A[n]$ (using confirmed `sync_offset_us`, zero silent warping) | `µV` | Requires matching `sampleRateHz` (mismatched rates rejected with `422` / `IncompatibleInputError`); active under `shared_clock` or `linked_playback_offset`; emits `"insufficient_data"` when one non-looping input ends; masks gapped/dropped windows. Feeding `waveform_residual` into `welch_psd` explicitly produces `PSD(B − A)` (`inputDomain: "waveform_residual"`). |
| **`signed_spectral_delta`** (`kind: "signed_spectral_delta"`) | $\Delta P(f_k) = P_B(f_k) - P_A(f_k)$, $\Delta B_i = B_{B,i} - B_{A,i}$, $\log_2(B_{B,i} / B_{A,i})$, $\Delta f_c$, $\Delta H$ | `±µV²/Hz` / `±µV²` / `log₂` | Valid under `shared_clock`, `linked_playback_offset`, **and** `independent_streams` (e.g. Live vs Saved Baseline)! Requires matching `frequenciesHz` grids. `log₂` returns `null` + `"zero_denominator"` if `B_{A,i} <= 1e-12` or `B_{B,i} <= 1e-12`. Zero `NaN`/`Infinity`. |
| **`relational_metrics`: Pearson `ρ`** (`kind: "relational_metrics"`) | $\rho_{AB}(t) = \frac{\operatorname{cov}(x_A, x_B)}{\sigma_A \sigma_B}$ over sliding window (`1–4 s`) | `[-1.0, +1.0]` or `null` | Returns `null` + `"flat"` if $\sigma_A \le 10^{-12}$ or $\sigma_B \le 10^{-12}$, or `"insufficient_data"`/`"gapped"` if window incomplete. |
| **`relational_metrics`: Coherence `C(f)` & Hilbert Phase `Δφ`** (`kind: "relational_metrics"`) | $C_{AB}(f) = \frac{|P_{AB}(f)|^2}{P_{AA}(f) P_{BB}(f)}$ (`scipy.signal.coherence`); $\Delta\phi(t) = \arg(z_B(t) z_A^*(t))$ (`scipy.signal.hilbert`) | `[0, 1]` / `[-π, +π]` or `null` | **HARD CLOCK GATE (`F08`):** Computed **ONLY** when `alignmentMode === "shared_clock"` (two channels from the exact same live run or capture). For separate recordings — **even with confirmed blink-sync alignment** — strictly returns `null` + `status: "blocked_independent_clocks"` and disables the coherence/phase display! Also returns `null` + `"flat"`/`"gapped"` when invalid. |
| **Collision-safe Transform Identity (`F03`, `F04`)** | `SharingKey = sha256(canonical_json({slotA, slotB, alignmentMode, syncOffsetUs, windowSamples, hopSamples, detrend, version}))` | Deterministic key | Two panes comparing the same two captures with different `sync_offset_us` or different channels get distinct keys and never collide. |

---

## 3. Property Inventory Table & Capabilities

Declared `capabilities`: `gpuContextKind: "canvas2d"` *(or `"webgl2"` for trace sub-canvas)*, `supportsFixedScaling: true`, `supportsDetrend: true`, `supportsDynamicNormalizationToggle: false`, `supportsSmoothingToggle: false`, `supportsPresetCatalog: false`, `supportsSeed: false`, `engineInternalEffects: []`.

| Typed SDK Property | Local Visual Property | Type & Range | Class | Layer | User-Adjustable Control |
| :--- | :--- | :--- | :---: | :---: | :--- |
| `slotA` (`SlotBinding`) | Reference trace (`A`) & PSD `A` | `TimeSeriesFrame` + `PsdSpectrumFrame` | **`DIRECT`** | Mapping | `Slot A` source/channel/playback picker |
| `slotB` (`SlotBinding`) | Target trace (`B`) & PSD `B` | `TimeSeriesFrame` + `PsdSpectrumFrame` | **`DIRECT`** | Mapping | `Slot B` source/channel/playback picker + Swap (`⇄`) |
| `waveform_residual` | Overlaid `A`, `B`, and `B − A` traces | `Float32Array` (`µV`) | **`DIRECT`** | Mapping | Toggle overlays (`A`, `B`, `Residual`), fixed `±µV` scale |
| `signed_spectral_delta` | Zero-centered `PSD_B − PSD_A` curve & 5-band bars | `±µV²/Hz` / `±µV²` / `log₂` | **`DIRECT`** | Mapping | `Difference (±µV²)` vs. `Log₂ Ratio` toggle, fixed scale |
| `relational_metrics.pearsonR` | Sliding correlation meter & time-series | `float \| null` `[-1, +1]` | **`DIRECT`** | Mapping | Window selector (`1 s`, `2 s`, `4 s`) |
| `relational_metrics.coherence` & `phaseDiffRad` | Coherence curve & phase indicator | `Float32Array \| null`, `float \| null` | **`DIRECT`** | Mapping | Active ONLY under `shared_clock`; locked/disabled with RED explanation otherwise |
| `markers.sync_blink` (`sync_anchor:blink_pulse`) | Confirmed alignment offset (`offset_us`) + marker revision | `int` (µs) + revision | **`MECHANICAL`** | Mapping | Apply/clear confirmed blink-sync offset or manual shift (logged in ExperimentSpec) |

---

## 4. Hover / Clickable `ⓘ` Mapping Info (Strictly One Line per Item)

| Severity | Single-Line Popover Item |
| :---: | :--- |
| Normal | `Inputs → Slot A: Capture #4 (AF7) · Slot B: Live EEG (AF7) [linked_playback_offset]` |
| Normal | `Residual Trace → Point-by-point B − A (µV, Blink-Sync +0.42 s, marker rev 2)` |
| Normal | `Spectral Delta → Signed PSD_B − PSD_A (0.5–100 Hz, distinct from PSD(B − A))` |
| Normal | `Dynamic Normalization → None (exact signed differences & ratios preserved)` |
| **RED (`caveat`)** | `Separate recordings — coherence & Hilbert phase BLOCKED (require shared hardware clock)` |
| **RED (`caveat`)** | `Contact quality unverified (N14) · Sample-relative clock uncalibrated (N13)` |

---

## 5. Cross-Mapping, Output Reuse & Deprecation

- **Reusable outputs (`F04`):** Any other pane can bind directly to this transform's collision-safe outputs:
  - Bind `waveform_residual` (`time_series`) into `01 Raw`, `02 Butterchurn`, or `03 Waveform` (or into `welch_psd` to inspect phase-sensitive `PSD(B − A)`).
  - Bind `signed_spectral_delta` (`signed_spectral_delta`) into `04 Spectrogram` (diverging `Linear Signed`/`Symlog` heatmap!) or `05 PSD & 5-Band`.
- **Ref-counted cleanup (`F03`):** Closing this pane does NOT destroy the `dual_delta` backend transform if another pane is still subscribed to its `waveform_residual` or `signed_spectral_delta` output; teardown happens when the last subscriber detaches (`refCount == 0`).
- **Deprecation / removal:** Isolated under `backend/visualization/transforms/delta.py` and `frontend/src/visualization/plugins/scientific/dual-delta.ts`; removes cleanly via `TransformRegistry` and `registry.ts`.
