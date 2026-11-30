# First-Pass Visualization 06 — `Dual-Input Comparison & Residual Delta` (A vs. B / Cross-Channel)

> **Plugin ID:** `scientific-dual-delta` (`pluginVersion: "1.0.0"`, `contractVersion: 1`, `configSchemaVersion: 1`)
> **Mode:** `scientific` (coordinate-paired binary relational & differential comparison between two explicit inputs)
> **User Input Slots → Declared `deliverySlots` (`C2-A`):**
> - **User Input Slots (2):** `slotA` (Reference/Baseline) and `slotB` (Target/Experiment), each `acceptedKinds: ["time_series"]`, `acceptedUnits: ["uV"]`, `channelArity: "single"` (+ Swap `⇄` + optional confirmed Blink-Sync offset).
> - **Declared `deliverySlots` Resolved via `TransformBinder` (`resolveSubscriptions`, `C3-A`, `C3-B`, `C4-A`):**
>   1. `traceA` (`mode: "direct"`, `POST /api/visualization/leases` with stable `subscriptionKey: "slot:traceA"`, host-minted `acquisition_token`, & `slotA.projection`, `time_series`)
>   2. `traceB` (`mode: "direct"`, `POST /api/visualization/leases` with stable `subscriptionKey: "slot:traceB"`, host-minted `acquisition_token`, & `slotB.projection`, `time_series`)
>   3. `residual` (`mode: "transform"`, shared `dual_delta@1.0.0` lease `subscriptionKey: "tx:dual_delta"` + host `acquisition_token` → `outputId: "waveform_residual"`, `time_series`)
>   4. `spectralDelta` (`mode: "transform"`, same multiplexed `dual_delta@1.0.0` lease → `outputId: "signed_spectral_delta"`, `signed_spectral_delta`)
>   5. `relational` (`mode: "transform"`, same multiplexed `dual_delta@1.0.0` lease → `outputId: "relational_metrics"`, `relational_metrics`)
>   *(Each `deliverySlotId` tracks its own independent `streamEpoch`; optional `psdA` / `psdB` share the exact `welch_psd@1.0.0` `SharingKey` used internally by `dual_delta@1.0.0`.)*
> **Resident GPU Budget:** `gpuContextsRequired: 0` (`gpuContextKind: "canvas2d"` — zero scarce WebGL slots consumed)
> **SDK Reference:** [`SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md`](../SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md) · [`IMPLEMENTATION-PLAN.md`](../IMPLEMENTATION-PLAN.md)

---

## 1. Purpose & Uniqueness

Implements the core comparative research workflow across all three discussions: treating a "delta" as a **family of explicit, properly typed mathematical comparisons between two signals** — strictly distinguishing **`PSD(B − A)`** from **`PSD(B) − PSD(A)`**, pairing strictly by source coordinates (never arrival-order coincidence), defining a clear **Live-vs-Saved baseline policy**, and **hard-gating coherence & Hilbert phase to `shared_clock` pairs only** (`C2-A`, `C2-C`, `F02`, `F08`).

- **Why it has unique properties:** The only first-pass plugin whose core math is binary/relational $f(A, B)$ AND whose backend transform (`dual_delta@1.0.0`) publishes reusable, collision-safe derived outputs (`waveform_residual` and `signed_spectral_delta`) selectable by any compatible pane (`01 Raw`, `02 Butterchurn`, `03 Waveform`, `04 Spectrogram`, `05 PSD & 5-Band`).

---

## 2. Core Calculations, Coordinate Pairing & Alignment Policy (`C2-C`, `F02`, `F08`)

### Explicit Distinction: `PSD(B − A)` vs. `PSD(B) − PSD(A)`

In general, $\operatorname{PSD}(B - A) \neq \operatorname{PSD}(B) - \operatorname{PSD}(A)$ because $\operatorname{PSD}(B - A) = \operatorname{PSD}(A) + \operatorname{PSD}(B) - 2\,\operatorname{Re}(S_{AB}(f))$ is always **nonnegative** and phase-sensitive, whereas $\operatorname{PSD}(B) - \operatorname{PSD}(A)$ is **signed** (`±µV²/Hz`) and phase-invariant. Both carry separate output IDs, separate `kind` tags, and separate provenance.

### Server-Validated `alignmentMode` & Pairing Rules (`C2-C`)

- **Offset sign & sub-sample policy:** Integer `sync_offset_us` defines $t_B^{\text{aligned}} = t_A + \Delta_{\text{sync}}$, converted to integer sample lag $L = \operatorname{round}(\Delta_{\text{sync}} \cdot f_s / 10^6)$ with recorded `subSampleResidualUs` (no silent resampling; mismatched `sampleRateHz` → `422`).
- **Grouping two captures in a `PlaybackGroup` NEVER manufactures `shared_clock`!** Server enforces:
  1. **`shared_clock`** (same `sourceRunId` or same `captureId`, zero offset): pairs strictly by equal `sampleSequence` within `maxSkewSamples = 64`. All 3 outputs (`waveform_residual`, `signed_spectral_delta`, `relational_metrics` including `coherence` & `phaseDiffRad`) are active.
  2. **`linked_playback_offset`** (two distinct captures coordinated by a `PlaybackGroup` clock, each with its own member `PlaybackInstance` reader + explicit `sync_offset_us`): pairs strictly by aligned sample index $k_B = k_A + L$ within the same group `streamEpoch` (tracked in `dependencyEpochs`) & `loopEpoch` (`maxSkewSamples = 64`; out-of-range indices emit `"insufficient_data"`, never zero-padded!). `waveform_residual`, `signed_spectral_delta`, and Pearson `ρ` are active; **`coherence` & `phaseDiffRad` are HARD-BLOCKED (`null` + `"blocked_independent_clocks"`)**.
  3. **`independent_streams`** (unlinked streams, including **Live EEG vs. Saved Baseline**): **time-domain `waveform_residual` is HARD-BLOCKED (`status: "blocked_independent_streams"`)** and **`coherence` / `phaseDiffRad` are HARD-BLOCKED (`"blocked_independent_clocks"`)**! Only **`signed_spectral_delta` (`PSD_B − PSD_A`)** runs under an explicit user-selected `baselinePolicy`:
     - **`fixed_range_mean`** *(default for Live vs. Saved Baseline)*: computes the deterministic Welch mean PSD over the selected saved capture / labeled range once (cached by canonical `BaselineCacheKey` including `captureId`, range, `markerRevisionSnapshot`, `channels`, `aggregationKind`, `welch_transform_version`, `window_samples`, `hop_samples`, `window_fn`, `detrend`, and `freq_range_hz`) and subtracts it from each live Welch PSD window, recording both `inputWindowA` (baseline range) and `inputWindowB` (live window).
     - **`live_window_vs_replay_window`**: subtracts the latest valid replay Welch window from the latest valid live Welch window, recording both `inputWindowA` and `inputWindowB` coordinates explicitly.

| Output ID & Payload Kind | Exact Mathematical Formula | Units / Range | Edge-Case Rules (Zero `NaN`/`Infinity`) |
| :--- | :--- | :--- | :--- |
| **`waveform_residual`** (`time_series`, `domain: "waveform_residual"`) | $r[k] = x_B[k + L] - x_A[k]$ | `µV` | Blocked on `independent_streams`; `"insufficient_data"` past range edge; `"gapped"` if skew `> 64` or discontinuity. Feeding into `welch_psd` explicitly yields `PSD(B − A)`. |
| **`signed_spectral_delta`** (`signed_spectral_delta`) | $\Delta P(f_k) = P_B(f_k) - P_A(f_k)$, $\Delta B_i$, $\log_2(B_{B,i} / B_{A,i})$, $\Delta f_c$, $\Delta H$ | `±µV²/Hz` / `±µV²` / `log₂` | Active under all 3 alignment modes (via `baselinePolicy` for `independent_streams`); requires matching `frequenciesHz`; `log₂` emits `null` + `"zero_denominator"` if `B_{A,i} <= 1e-12` or `B_{B,i} <= 1e-12`. |
| **`relational_metrics`: Pearson `ρ`** (`relational_metrics`) | $\rho_{AB}(t) = \frac{\operatorname{cov}(x_A, x_B)}{\sigma_A \sigma_B}$ (`1–4 s` window) | `[-1.0, +1.0]` or `null` | `null` + `"flat"` if $\sigma_A \le 10^{-12}$ or $\sigma_B \le 10^{-12}$; `"blocked_independent_streams"` when unlinked. |
| **`relational_metrics`: Coherence `C(f)` & Hilbert Phase `Δφ`** | $C_{AB}(f) = \frac{|P_{AB}(f)|^2}{P_{AA}(f) P_{BB}(f)}$; $\Delta\phi(t) = \arg(z_B(t) z_A^*(t))$ | `[0, 1]` / `[-π, +π]` or `null` | **HARD CLOCK GATE:** strictly `null` + `"blocked_independent_clocks"` unless `alignmentMode === "shared_clock"` (even with confirmed blink-sync!). |

---

## 3. Property Inventory Table & Capabilities

Declared `capabilities`: `gpuContextKind: "canvas2d"`, `gpuContextsRequired: 0`, `supportsFixedScaling: true`, `supportsDetrend: true`, `supportsDynamicNormalizationToggle: false`, `supportsSmoothingToggle: false`, `supportsPresetCatalog: false`, `supportsSeed: false`, `engineInternalEffects: []`.
Declared `configFields`: `scaleUv` (`number`, `25–500`, `µV`), `deltaPMax` (`number`, `1–500`, `µV²/Hz`), `spectralView` (`enum`: `diff_uv2` | `log2_ratio`), `baselinePolicy` (`enum`: `fixed_range_mean` | `live_window_vs_replay_window`), `correlationWindowSec` (`enum`: `1` | `2` | `4`, `s`), `showTraceA` (`boolean`), `showTraceB` (`boolean`), `showResidual` (`boolean`), `syncOffsetUs` (`number`, `µs`).

| Delivery Slot / Property | Local Visual Property | Type & Range | Class | User-Adjustable Control |
| :--- | :--- | :--- | :---: | :--- |
| `traceA` & `traceB` (`time_series`) | Reference (`A`) & Target (`B`) traces | `TimeSeriesFrame` (`µV`) | **`DIRECT`** | `Slot A` & `Slot B` pickers + Swap (`⇄`) + overlay toggles |
| `residual` (`waveform_residual`) | Residual trace (`B − A`) | `TimeSeriesFrame` (`µV`) | **`DIRECT`** | Fixed `±µV` scale (`scaleUv`); disabled banner under `independent_streams` |
| `spectralDelta` (`signed_spectral_delta`) | Zero-centered `PSD_B − PSD_A` curve & 5-band bars | `±µV²/Hz` / `±µV²` / `log₂` | **`DIRECT`** | `diff_uv2` vs `log2_ratio` + `baselinePolicy` (for Live vs Saved) |
| `relational` (`relational_metrics`) | Pearson `ρ`, coherence `C(f)`, phase `Δφ` | `float \| null` | **`DIRECT`** | `correlationWindowSec`; coherence & phase locked with RED explanation unless `shared_clock` |
| `MarkerOverlayItem[]` (`GET /api/captures/{id}/markers`) | Confirmed blink-sync `offset_us` & revision | `int` (µs) + revision | **`MECHANICAL`** | Apply/clear confirmed blink-sync anchor (tracks marker revision drift in `ExperimentSpec`) |

---

## 4. Hover / Clickable `ⓘ` Mapping Info (Strictly One Line per Item)

| Severity | Single-Line Popover Item |
| :---: | :--- |
| Normal | `Inputs → Slot A: Capture #4 (AF7) · Slot B: Live EEG (AF7) [independent_streams]` |
| Normal | `Spectral Delta → Signed PSD_B − PSD_A (fixed_range_mean baseline, distinct from PSD(B − A))` |
| Normal | `Dynamic Normalization → None (deferred in v1 per UD-01a; exact signed differences)` |
| **RED (`caveat`)** | `Independent streams (Live vs Saved) — time-domain residual, coherence & phase BLOCKED` |
| **RED (`caveat`)** | `Contact quality unverified (N14) · Sample-relative clock uncalibrated (N13)` |

---

## 5. Cross-Mapping, Lease Cleanup & Deprecation

- **Reusable outputs (`C2-A`, `F04`):** Any compatible pane can bind directly to `dual_delta@1.0.0`'s collision-safe outputs: `waveform_residual` → `01 Raw`, `02 Butterchurn`, `03 Waveform` (or via `welch_psd` → `PSD(B − A)`); `signed_spectral_delta` → `04 Spectrogram` (diverging `Linear Signed`/`Clamped Symlog`) or `05 PSD & 5-Band`.
- **Single-owner direct lease & multi-pane survival (`C2-C`, `C3-B`, `C4-A`):** A second pane attaching directly to `waveform_residual` or `signed_spectral_delta` acquires its own independent `lease_id` via `POST /api/visualization/leases` (`client_id`, `pane_id`, `subscription_key`, `acquisition_token`). Closing this producing pane releases only its own `lease_id` via idempotent `DELETE /api/visualization/leases/{lease_id}`, so `dual_delta@1.0.0` stays alive until its last external lease releases.
- **Deprecation / removal:** Isolated under `backend/visualization/transforms/delta.py` and `frontend/src/visualization/plugins/scientific/dual-delta.ts`; removes cleanly via `TransformRegistry` and `registry.ts`.
