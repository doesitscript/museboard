# First-Pass Visualizations — Comparison & Cross-Property Mapping

> **Purpose:** Defines the **6 distinct visualization outcomes targeted for MuseBoard's first implementation pass** — one individual specification file for each visualization that has unique exposed properties and core mathematical calculations — plus the master **Property-to-Property Cross-Mapping Table** aligned with [`SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md`](../SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md) (Draft v0.4) and [`IMPLEMENTATION-PLAN.md`](../IMPLEMENTATION-PLAN.md).
>
> **Architectural Note (`F01`, Resolved):** These 6 plugins are the **first delivery roster**, not an architectural limit. Every plugin implements `VisualizationPluginDescriptor<TConfig>` (declaring `userInputSlots`, `deliverySlots`, `configFields`, `capabilities`, and `resolveSubscriptions` preserving `ChannelProjectionSpec`) + synchronous `createInstance()` + cancellable `mount(container, signal)` + separated `ingest(DataIngestEvent)` / `render(RenderTickState)` + `onBindingsChange()` + scoped `reset(ResetEvent)`.
> **Binding Scope (`F09`, Resolved — Accepted `UD-01a`):** Custom adapter-side dynamic normalization, extra smoothing `τ`, and custom onset/beat triggers are **deferred from v1**; v1 provides fixed scaling/detrend controls plus truthful read-only disclosures of unavoidable stock `butterchurn@2.6.7` internal processing.

---

## 1. First-Pass Implementation Roster

| # | Visualization | Spec File | Mode | `gpuContextsRequired` | User Slots → Declared `deliverySlots` (`TransformBinder`) | Unique Core Calculation |
| :-: | :--- | :--- | :---: | :---: | :--- | :--- |
| **01** | **`None (Raw Stream)`** | [01-none-raw-stream.md](01-none-raw-stream.md) | `raw` | `0` | 1 user slot (`↻`) `time_series` → `raw` | Identity pass-through ($y = x$ in exact µV, zero DSP transforms) |
| **02** | **`Butterchurn Preset Engine`** *(100s of presets)* | [02-butterchurn-presets.md](02-butterchurn-presets.md) | `exploratory` | `1` (WebGL2) | 2 user slots (`left`, `right` + `⇄`) `time_series` → `left`, `right` | Plugin-local **1,024-byte** fixed-scaled PCM (`128` warmup pad) → stock `butterchurn@2.6.7` internal FFT, `AudioLevels.longAvg`, unseeded `Math.random()`, GPU shaders (pause stops `render()`) |
| **03** | **`Calibrated Multichannel Waveform`** (`webgl-plot`) | [03-scientific-waveform.md](03-scientific-waveform.md) | `scientific` | `1` (WebGL2) | 1 user slot (`↻` or All 4 Stacked) `time_series` → `waveform` | 60 FPS GPU VBO oscilloscope in calibrated `±µV` vs. seconds + gap/drop breaks & marker overlays |
| **04** | **`Scrolling Time-Frequency Spectrogram`** (WebGL2) | [04-scientific-spectrogram.md](04-scientific-spectrogram.md) | `scientific` | `1` (WebGL2) | 1 user slot (`time_series` \| `psd_spectrum` \| `signed_spectral_delta`) → `spectrum` *(wraps `time_series` via `welch_psd@1.0.0`)* | 2D scrolling WebGL2 texture (`Linear`/`dB` for nonnegative PSD; diverging `Linear Signed`/`Clamped Symlog` centered at `0` for signed delta; explicit `waveform_mix_mean` vs `spectral_power_mean`) |
| **05** | **`Live Welch PSD & Canonical 5-Band Spectrum`** | [05-scientific-psd-and-bands.md](05-scientific-psd-and-bands.md) | `scientific` | `0` (Canvas2D) | 1 user slot (`time_series` \| `psd_spectrum` \| `signed_spectral_delta`) → `spectrum` *(wraps `time_series` via `welch_psd@1.0.0`)* | Per-channel 1D Welch PSD (`0.5–100 Hz`) + canonical 5-band integrals + **Spectral Centroid** + **Spectral Entropy** + Peak Hz (`null`+status on flat/gapped windows) |
| **06** | **`Dual-Input Comparison & Residual Delta`** (A vs. B) | [06-dual-source-comparison-delta.md](06-dual-source-comparison-delta.md) | `scientific` | `0` (Canvas2D) | 2 user slots (`slotA`, `slotB` + `⇄`) `time_series` → **all 5 declared delivery slots**: `traceA`, `traceB`, `residual`, `spectralDelta`, `relational` *(+ optional shared `psdA`/`psdB`)* | Coordinate-paired binary math $f(A, B)$ emitting 3 reusable outputs (`waveform_residual`, `signed_spectral_delta` incl. Live-vs-Saved baseline policy, `relational_metrics` w/ hard `shared_clock` gate) |

---

## 2. Master Property-to-Property Cross-Mapping Table

| Typed SDK Payload / Property (`TypedSignalFrame` / `StreamEnvelope`) | Class | 01 — `None (Raw Stream)` | 02 — `Butterchurn Presets` (`2.6.7` Option A) | 03 — `Scientific Waveform` | 04 — `Scientific Spectrogram` | 05 — `Welch PSD & 5-Band` | 06 — `Dual-Input Delta (A vs. B)` |
| :--- | :---: | :--- | :--- | :--- | :--- | :--- | :--- |
| **`time_series` (`raw_signal`, µV, contiguous batch `≤ 64`)** | `DIRECT` | **Direct readout** (unmodified µV, per-sample coords) | → Adapter-local **`Uint8Array[1024]`** L/R (`128` warmup pad, `±0.5 LSB`) | **Primary Y-axis** (`webgl-plot@1.1.2` `WebglLinePlot`, calibrated `±µV`) | Wrapped via `TransformBinder` → `welch_psd` | Wrapped via `TransformBinder` → `welch_psd` | **Slot A & Slot B** (`traceA`, `traceB`) |
| **`time_series` (`waveform_residual`, `B − A`, µV)** | `DIRECT` | Selectable directly | Selectable as `left`/`right` | Selectable directly | Wrapped via `welch_psd` → **`PSD(B − A)`** (nonnegative) | Wrapped via `welch_psd` → **`PSD(B − A)`** | **Output `waveform_residual`** (`shared_clock`/`linked_playback_offset` only) |
| **`psd_spectrum` (per-ch `0.5–100 Hz`, `µV²/Hz`; `waveform_mix_mean` vs `spectral_power_mean`)** | `DIRECT` | *(Rejected)* | *(Not injected; stock internal FFT runs on 1,024-byte waveform)* | *(Rejected)* | **Primary nonnegative column** (`Linear` / `10*log10(max(P,1e-12)/P_ref)`) | **Primary 1D PSD curve** (`µV²/Hz` vs. Hz) | Shared upstream for `PSD_B − PSD_A` |
| **`signed_spectral_delta` (`PSD_B − PSD_A`, `±µV²/Hz`)** | `DIRECT` | *(Rejected)* | *(Rejected)* | *(Rejected)* | **Primary diverging heatmap** (`Linear Signed` / **Clamped Symlog**) | **Selectable delta curve & 5-band delta** | **Output `signed_spectral_delta`** (incl. Live-vs-Saved `fixed_range_mean` policy) |
| **`bandsUv2` / `bandsRelative` / `centroidHz` / `spectralEntropy` / `dominantHz`** | `DIRECT` | *(Not shown)* | *(Internal stock audio buckets only — RED caveat)* | *(Not shown)* | Implicit in Hz axis | **Primary 5-band bars & markers** (`null` when flat) | **5-band delta, `log₂(B/A)` (`null` on zero denom), Δcentroid, Δentropy** |
| **`relational_metrics`** (`ρ`, `C(f)`, `Δφ`) | `DIRECT` | *(Not shown)* | *(Stereo L/R separation only)* | *(Visual only)* | *(Not shown)* | *(Not shown)* | **Output `relational_metrics`** (`C(f)` & `Δφ` **hard-gated** to `shared_clock`!) |
| **`StreamEnvelope` (`data`/`status`/`reset`/`end`) + scoped `streamEpoch` + `ingest()`/`render()`** | `DIRECT` / `MECHANICAL` | Full readout + `reset()` | Drops stale slot epoch; ingests once/batch; stops `render()` on pause/stale; FPS-estimated clock (RED caveat) | Breaks trace + `reset()` | Gap/drop columns + `reset()` | Status pill + `reset()` | Per-slot epochs + coordinate pairing (`maxSkewSamples = 64`) + `reset()` |
| **`MarkerOverlayItem[]`** (`GET /api/captures/{id}/markers`) | `DIRECT` | Vertical ticks | Optional marker badge | Annotated vertical lines & spans | Top-axis ticks | Range summary scope | Confirmed alignment `offset_us` (revision-tracked) |
| **Fixed scaling (`V_ref`, `P_ref`) & constant detrend (`UD-01a`)** | `MECHANICAL` | Display center | Adapter `V_ref` + detrend + clip counter | Fixed `±µV` + detrend + clip counter | Fixed `P_max`/`[minDb,maxDb]`/`symlog s₀` + clip count | Fixed Y-axis ceiling | Fixed `±µV` & `±µV²/Hz` scales |
| **Dynamic norm / extra smoothing / onset triggers (`UD-01a`)** | `NO_DIRECT_EQUIVALENT` | Never | **Stock engine-internal (read-only + RED caveat)** | Never | Never | Never (`UD-01a` deferred) | Never |
| **Seeded creative replay (`supportsSeed`)** | `ENGINE_INTERNAL` | N/A | **`false` (unseeded `Math.random()`, RED caveat)** | Deterministic (`Tier 1`) | Deterministic (`Tier 1`) | Deterministic (`Tier 1`) | Deterministic (`Tier 1`) |

---

## 3. Shared Pipeline Fan-Out & Single-Owner Lease Path (`C2-A`, `C2-C`, `C2-D`)

```text
Live EEG (non-blocking put_nowait) ──────────────┐
PlaybackGroup Clock + Member Capture Readers ────┼─► TransformRegistry + Bounded Admission Mailboxes
FixtureSourceProvider (tests / extensibility) ───┘   (1 in-flight/proc, SharingKey dedup, ResourceLeaseManager)
                                                               │ (StreamEnvelope: common streamOutputKey+streamEpoch, POST /leases)
                                                               ▼
                                      Frontend TransformBinder + StreamManager (channel projection) + MarkerOverlayChannel
                                                               │ (ingest() once/envelope + render() RAF tick + scoped ResetEvent)
                                                               ▼
                                          InstanceManager + GpuContextLeasePool (resident cap)
                                 ┌──────────┬──────────┬──────────┬──────────┬──────────┐
                                 ▼          ▼          ▼          ▼          ▼          ▼
                             [01 Raw] [02 Butterchurn] [03 Wave] [04 Spec] [05 PSD] [06 Delta]
                              (0 GPU)   (1 GPU, 1024B)  (1 GPU)   (1 GPU)   (0 GPU)   (0 GPU)
```

---

## 4. Per-Pane User Controls Comparison Matrix (Accepted `UD-01a` & Truthful Capabilities)

| Interactive UI Control | 01 `None (Raw)` | 02 `Butterchurn` (`2.6.7`) | 03 `Waveform` | 04 `Spectrogram` | 05 `PSD & 5-Band` | 06 `Dual Delta` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Renderer Dropdown + Saved Experiments / Duplicate Pane** | Yes | Yes (+ Preset search / Prev / Next) | Yes | Yes | Yes | Yes |
| **Hover / Click `ⓘ` Mapping Info** *(1 line/item; RED caveats)* | Yes | Yes *(+ RED stock-engine caveats)* | Yes | Yes | Yes | Yes |
| **Generic `SettingsDrawer` (`descriptor.configFields`)** | Yes | Yes (`V_ref`, Detrend, Preset blend) | Yes (`±µV`, Window, Detrend) | Yes (`Linear`/`dB` or `Signed`/`Symlog`, `s₀`, Hz range, Mix vs Power Mean) | Yes (`Abs µV²`/`Rel %`, Y-max, Mix vs Power Mean) | Yes (`Diff`/`Log₂`, Baseline policy, Window) |
| **Single-Input Quick Cycle (`↻`)** | **Yes** | *(Can mirror 1 sensor)* | **Yes** | **Yes** | **Yes** | *(Multi-input)* |
| **Multi-Input Slot Selectors (`Slot A` / `Slot B` + `⇄`)** | — | **Yes** (`Left` / `Right`) | — | — | — | **Yes** (`Slot A` / `Slot B`) |
| **Independent Replay OR Linked `PlaybackGroup` + Loop/Speed/Scrub** | Yes | Yes *(pause stops `render()`; NO fake seed control)* | Yes | Yes | Yes | Yes (+ Blink-Sync offset) |
| **Dynamic Normalization / Extra Smoothing / Onset (`UD-01a`)** | Deferred (`UD-01a`) | **Read-only badge: `Engine-internal AGC & smoothing active (stock 2.6.7)`** | Deferred (`UD-01a`) | Deferred (`UD-01a`) | Deferred (`UD-01a`) | Deferred (`UD-01a`) |
