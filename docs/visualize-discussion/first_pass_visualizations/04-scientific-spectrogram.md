# First-Pass Visualization 04 — `Scrolling Time-Frequency Spectrogram` (WebGL2)

> **Plugin ID:** `scientific-spectrogram` (`pluginVersion: "1.0.0"`, `contractVersion: 1`, `configSchemaVersion: 1`)
> **Mode:** `scientific` (calibrated 2D WebGL2 scrolling texture heatmap)
> **User Input Slots → Delivery Slots (`C2-A`, `C3-A`):** 1 user slot (`signal`, `acceptedKinds: ["time_series", "psd_spectrum", "signed_spectral_delta"]`, `quickCycleEligible: true` `↻`: `TP9` → `AF7` → `AF8` → `TP10` → **`waveform_mix_mean`** → **`spectral_power_mean`**) → 1 delivery slot (`spectrum`): if user binds `time_series`, `resolveSubscriptions()` declaratively requests `welch_psd@1.0.0` (`outputId: "psd"`) preserving `ChannelProjectionSpec` inside `SharingKey`; if user binds `psd_spectrum` or `signed_spectral_delta`, it acquires a direct consumer lease via `POST /api/visualization/leases` (`mode: "direct"`) preserving `projection`
> **Resident GPU Budget:** `gpuContextsRequired: 1` (`gpuContextKind: "webgl2"`)
> **SDK Reference:** [`SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md`](../SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md) · [`06-vispy-and-scientific-webgl.md`](../research_comparison/06-vispy-and-scientific-webgl.md)

---

## 1. Purpose & Uniqueness

Renders a **continuous 2D time × frequency × power (or signed power difference) surface** (`0.5–100 Hz` vertical axis, scrolling seconds horizontal axis, fixed calibrated colormap) using a WebGL2 ring-buffer texture (`texSubImage2D`).

- **Why it has unique properties:** Preserves **both frequency and temporal locality simultaneously** while cleanly distinguishing **nonnegative power heatmaps** (`psd_spectrum`), **signed diverging difference heatmaps** (`signed_spectral_delta`), and **pre-FFT waveform mixing (`PSD(mean(channels))`)** vs **post-FFT power averaging (`mean(PSD(channels))`)**.

---

## 2. Core Calculations, Channel-Mix Semantics & Clamped Signed Symlog (`C2-B`, `F02`)

| Mode / Step | Exact Formula / Operation | Where Executed | Fidelity & Edge Cases |
| :--- | :--- | :--- | :--- |
| **Upstream sliding Hann Welch slice** | `welch_psd@1.0.0`: `scipy.signal.welch(x, fs=256, window="hann_periodic", nperseg=256..512, detrend="constant", scaling="density")` | Backend `worker_pool.py` (bounded admission mailbox, `SharingKey` dedup) | Flushes on `ResetEvent` (seek, `loop_wrap`, source gap, or `viz_queue_drop`) |
| **Explicit Multi-Channel Aggregation (`C2-B`)** | **`waveform_mix_mean` (`pre_fft_waveform_mean`):** averages selected channels *before* Welch → **`PSD(mean(channels))`** (opposite-phase channels cancel!). **`spectral_power_mean` (`post_fft_power_mean`):** averages per-channel Welch PSDs *after* Welch → **`mean(PSD(channels))`** (preserves power!). | Backend `welch_psd@1.0.0` | Ambiguous `MEAN_ALL` banned; exact `aggregationKind` displayed in `ⓘ` |
| **Nonnegative PSD color map** *(when `kind === "psd_spectrum"`)* | **Linear:** `clamp(P / P_max, 0, 1)` OR **Calibrated dB:** `10 * log10(max(P, 1e-12) / P_ref)` mapped onto fixed `[minDb, maxDb]` | Frontend WebGL2 fragment shader (sequential LUT) | Strictly valid ONLY for `P >= 0`; floor `1e-12` prevents `log10(0) = -Infinity` |
| **Signed Spectral Delta color map** *(when `kind === "signed_spectral_delta"`)* | **NEVER calls `log10(ΔP)`!** Diverging blue–neutral–red LUT centered at `0`: **Linear Signed** `clamp(ΔP / ΔP_max, -1, +1)` OR **Clamped Symlog** `clamp(sign(ΔP) * log10(1 + |ΔP| / s_0) / log10(1 + ΔP_max / s_0), -1, +1)` (`s_0 > 0`, default `0.1 µV²/Hz`) | Frontend WebGL2 fragment shader (diverging LUT) | Clamps values with `|ΔP| > ΔP_max` cleanly to `±1` and tracks `clippedBinCount`; distinguishes **`PSD_B − PSD_A`** vs **`PSD(B − A)`** |
| **Invalid / gap / drop column rendering** | Renders explicit blank/hatched vertical columns for `status ∈ {"warming_up", "gapped", "viz_queue_drop", "flat", "insufficient_data"}` | Frontend | Never smears spectrum across missing or dropped intervals; flushes texture on `reset(ResetEvent)` |

---

## 3. Property Inventory Table & Capabilities

Declared `capabilities`: `gpuContextKind: "webgl2"`, `gpuContextsRequired: 1`, `supportsFixedScaling: true`, `supportsDetrend: false` *(configured on upstream `welch_psd`)*, `supportsDynamicNormalizationToggle: false`, `supportsSmoothingToggle: false`, `supportsPresetCatalog: false`, `supportsSeed: false`, `engineInternalEffects: []`.
Declared `configFields`: `freqScale` (`enum`: `linear` | `log`), `freqMaxHz` (`enum`: `45` | `100`, `Hz`), `historySeconds` (`enum`: `10` | `30` | `60`, `s`), `nonnegScale` (`enum`: `linear` | `db`), `minDb` (`number`), `maxDb` (`number`), `pMax` (`number`), `signedScale` (`enum`: `linear_signed` | `symlog`), `deltaPMax` (`number`), `symlogS0` (`number`), `windowSamples` (`enum`: `256` | `512`), `hopSamples` (`enum`: `32` | `64`), `showMarkers` (`boolean`).

| Typed SDK Property | Local Visual Property | Type & Range | Class | Layer | User-Adjustable Control |
| :--- | :--- | :--- | :---: | :---: | :--- |
| `psd_spectrum.channels[c].psdUv2PerHz` | Vertical sequential heatmap column | `Float32Array` (`>= 0`, `µV²/Hz`) | **`DIRECT`** | Mapping | Input cycle `↻` (incl. explicit `waveform_mix_mean` & `spectral_power_mean`), `Linear`/`dB` |
| `signed_spectral_delta.psdDeltaUv2PerHz` | Vertical diverging heatmap column | `Float32Array` (`±µV²/Hz`) | **`DIRECT`** | Mapping | Auto-selected diverging mode: `Linear Signed` / `Clamped Symlog (s₀)` + `±ΔP_max` + `clippedBinCount` |
| `window.centerElapsedSec` / `inputWindowB` | Horizontal scrolling column index (`s`) | `float` (seconds) | **`DIRECT`** | Mapping | `historySeconds` (`10`–`60 s`) + Independent/Linked Playback |
| `StreamEnvelope` (`status` / `reset`) | Blank/hatched column & buffer clear | Enum | **`DIRECT`** | Telemetry | Distinct legend for source gap vs. viz queue drop |
| `MarkerOverlayItem[]` (`GET /api/captures/{id}/markers`) | Vertical marker ticks along top axis | Timestamp + label | **`DIRECT`** | Telemetry | `showMarkers` toggle |

---

## 4. Hover / Clickable `ⓘ` Mapping Info (Strictly One Line per Item)

| Severity | Single-Line Popover Item |
| :---: | :--- |
| Normal | `Color Intensity → AF7 Hann Welch PSD (µV²/Hz, fixed [-20..+30 dB], floor 1e-12)` *(or `PSD_B − PSD_A diverging Clamped Symlog ±50 µV²/Hz, 0 clipped bins`)* |
| Normal | `Channel Mode → Single channel AF7` *(or `waveform_mix_mean: PSD(mean(ch))` / `spectral_power_mean: mean(PSD(ch))`)* |
| Normal | `Y-Axis Frequency → True EEG 0.5–45 Hz (Log scale, 512-sample Hann / 64-sample hop)` |
| Normal | `Dynamic Normalization → None (deferred in v1 per UD-01a; fixed colormap)` |
| **RED (`caveat`)** | `Contact quality unverified (N14) · Sample-relative clock uncalibrated (N13)` |

---

## 5. Cross-Mapping, Lifecycle & Deprecation

- Shares the exact backend `welch_psd@1.0.0` `SharingKey` with [`05-scientific-psd-and-bands.md`](05-scientific-psd-and-bands.md); clearly distinguishes **`signed_spectral_delta` (`PSD_B − PSD_A`)** from `welch_psd(waveform_residual)` (**`PSD(B − A)`**, nonnegative).
- Acquires a resident GPU lease from `GpuContextLeasePool` before `mount(container, signal)`, supports `suspended_hidden` vs `evicted_budget`, handles `webglcontextlost`/`restored`, and flushes on `reset(ResetEvent)`.
- Isolated under `frontend/src/visualization/plugins/scientific/spectrogram.ts`; removes cleanly via `registry.ts`.
