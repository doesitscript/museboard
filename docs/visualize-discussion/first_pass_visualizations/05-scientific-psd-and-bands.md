# First-Pass Visualization 05 — `Live Welch PSD & Canonical 5-Band Spectrum`

> **Plugin ID:** `scientific-psd-bands` (`pluginVersion: "1.0.0"`, `contractVersion: 1`, `configSchemaVersion: 1`)
> **Mode:** `scientific` (calibrated 1D per-channel frequency distribution + 5-band bars + spectral shape metrics)
> **User Input Slots → Delivery Slots (`C2-A`, `C3-A`):** 1 user slot (`signal`, `acceptedKinds: ["time_series", "psd_spectrum", "signed_spectral_delta"]`, `quickCycleEligible: true` `↻`: `TP9` → `AF7` → `AF8` → `TP10` → `All 4 Overlaid` → `waveform_mix_mean` → `spectral_power_mean`) → 1 delivery slot (`spectrum`; wraps `time_series` via `welch_psd@1.0.0` preserving `ChannelProjectionSpec` in `SharingKey`, or acquires a direct consumer lease via `POST /api/visualization/leases` for `psd_spectrum` / `signed_spectral_delta`)
> **Resident GPU Budget:** `gpuContextsRequired: 0` (`gpuContextKind: "canvas2d"` — never consumes a scarce resident WebGL slot!)
> **SDK Reference:** [`SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md`](../SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md) · [`backend/analysis/spectral.py`](../../../backend/analysis/spectral.py)

---

## 1. Purpose & Uniqueness

Directly extends MuseBoard's existing offline Welch analyzer (`backend/analysis/spectral.py`) into a **live / loop-replayable per-channel 1D frequency inspector**: plots calibrated **Welch PSD curves (`0.5–100 Hz`)**, **canonical 5-band power bars** (`Delta`, `Theta`, `Alpha`, `Beta`, `Gamma`), and pure mathematical spectral-shape scalars (**Spectral Centroid**, **Spectral Entropy**, **Dominant Peak Hz**).

- **Why it has unique properties:** Exposes **per-channel calibrated 5-band EEG integrals, peak frequency, spectral centroid, spectral entropy, and explicit absolute (`µV²`) vs. relative (`%`) band views** — plus explicit `null` + status indicators whenever a window is flat, warming up, or gapped.

---

## 2. Core Calculations & Edge-Case Rules (`F02`, `F08`, `C2-B`)

| Metric | Exact Mathematical Formula | Units | Zero / Flat / Gap Behavior (Zero `NaN`/`Infinity`) |
| :--- | :--- | :--- | :--- |
| **Per-channel Welch PSD** | `scipy.signal.welch(x_c, fs=256, window="hann_periodic", nperseg=256..512, detrend="constant", scaling="density")` — `4×` unclipped float amplitude yields exact `16×` PSD power (`rtol = 1e-12`) | `µV²/Hz` vs. `Hz` | Emits `psdUv2PerHz: null` with `status: "flat"` / `"warming_up"` / `"gapped"` / `"viz_queue_drop"` |
| **Explicit Channel Aggregation (`C2-B`)** | **`waveform_mix_mean`** (`PSD(mean(channels))`) vs **`spectral_power_mean`** (`mean(PSD(channels))`) vs `All 4 Overlaid` (independent curves) | `µV²/Hz` | Distinct `aggregationKind` provenance; never conflated |
| **Canonical 5-band integrals** | `np.trapezoid` over **Delta (`0.5–4`)**, **Theta (`4–8`)**, **Alpha (`8–13`)**, **Beta (`13–30`)**, **Gamma (`30–100 Hz`)** | `µV²` (absolute) & `[0..1]` (relative) | `bandsRelative: null` when total `0.5–100 Hz` power `<= 1e-12 µV²` (never divides by zero) |
| **Spectral Centroid** | $f_c = \frac{\sum f_k P(f_k)}{\sum P(f_k)}$ over `0.5–100 Hz` | `Hz` | `null` + `"flat"` when $\sum P(f_k) \le 10^{-12}$ |
| **Spectral Entropy** | $H = -\frac{\sum \hat{P}_k \ln \hat{P}_k}{\ln K}$ where $\hat{P}_k = P_k / \sum P_j$ (`0 * ln(0) := 0`) | Normalized `[0..1]` | `null` + `"flat"` when $\sum P \le 10^{-12}$ or $K < 2$ |
| **Dominant Peak Frequency** | $\arg\max_{f \in [0.5, 100]} P(f)$ | `Hz` | `null` + `"flat"` when flat/invalid |
| **Signed Spectral Delta Mode** *(when bound to `signed_spectral_delta`)* | Zero-centered `±µV²/Hz` difference curve + diverging 5-band delta bars (`±µV²`) or `log₂(B/A)` | `±µV²/Hz` / `±µV²` / `log₂` | `log₂` cells display `"N/A (zero power)"` when `bandLog2Status === "zero_denominator"` |

---

## 3. Property Inventory Table & Capabilities (Accepted `UD-01a`)

Declared `capabilities`: `gpuContextKind: "canvas2d"`, `gpuContextsRequired: 0`, `supportsFixedScaling: true`, `supportsDetrend: false`, `supportsDynamicNormalizationToggle: false`, **`supportsSmoothingToggle: false`** *(extra smoothing deferred from v1 per accepted `UD-01a`)*, `supportsPresetCatalog: false`, `supportsSeed: false`, `engineInternalEffects: []`.
Declared `configFields`: `yMaxUv2PerHz` (`number`, `1–500`, `µV²/Hz`), `bandMode` (`enum`: `absolute_uv2` | `relative_pct`), `freqScale` (`enum`: `linear` | `log`), `windowSamples` (`enum`: `256` | `512`), `hopSamples` (`enum`: `32` | `64`), `showCentroid` (`boolean`), `showEntropy` (`boolean`), `showPeak` (`boolean`).

| Typed SDK Property | Local Visual Property | Type & Range | Class | Layer | User-Adjustable Control |
| :--- | :--- | :--- | :---: | :---: | :--- |
| `psd_spectrum.channels[].psdUv2PerHz` | Instantaneous 1D PSD curve(s) | `Float32Array` (`µV²/Hz`) | **`DIRECT`** | Mapping | Input cycle `↻` (`TP9`/`AF7`/`AF8`/`TP10`/`All 4`/`waveform_mix_mean`/`spectral_power_mean`), `Linear`/`Log` |
| `psd_spectrum.channels[].bandsUv2` / `bandsRelative` | 5 grouped bar heights | `5 × float` (`µV²` or `%`) | **`DIRECT`** | Mapping | `Absolute µV²` (default) vs. `Relative %` |
| `channels[].centroidHz` / `spectralEntropy` / `dominantHz` | Explicit markers & numeric readouts | `float \| null` | **`DIRECT`** | Mapping | Show/hide indicator toggles; displays status label when `null` |
| `signed_spectral_delta.*` | Zero-centered delta curve & 5-band delta | `±µV²/Hz` / `±µV²` / `log₂` | **`DIRECT`** | Mapping | Auto-activates when bound to `signed_spectral_delta` |
| `StreamEnvelope` (`status` / `reset`) | Explicit validity pill & buffer clear | Enum | **`DIRECT`** | Telemetry | Read-only status pill |
| `MarkerOverlayItem[]` (`GET /api/captures/{id}/markers`) | Active labeled range summary badge | Range metadata | **`DIRECT`** | Telemetry | Read-only marker range indicator |

---

## 4. Hover / Clickable `ⓘ` Mapping Info (Strictly One Line per Item)

| Severity | Single-Line Popover Item |
| :---: | :--- |
| Normal | `Spectrum Curve → AF7 Hann Welch PSD (0.5–100 Hz, fixed 0–50 µV²/Hz axis)` |
| Normal | `5 Band Bars → Delta / Theta / Alpha / Beta / Gamma (Absolute µV², 4× amp = 16× power)` |
| Normal | `Spectral Shape → Centroid (Hz), Peak (Hz), Normalized Shannon Entropy [0..1]` |
| Normal | `Dynamic Normalization & Extra Smoothing → None (deferred in v1 per UD-01a)` |
| **RED (`caveat`)** | `Contact quality unverified (N14) · Sample-relative clock uncalibrated (N13)` |
| **RED (`caveat`)** | `EMG/movement artifacts not separated until IMU (ACCGYRO) is wired` |

---

## 5. Cross-Mapping, Lifecycle & Deprecation

- Shares the exact `welch_psd@1.0.0` backend worker output (`SharingKey`) with [`04-scientific-spectrogram.md`](04-scientific-spectrogram.md) and serves as calibrated true-Hz ground truth alongside [`02-butterchurn-presets.md`](02-butterchurn-presets.md).
- Uses Canvas2D (`gpuContextsRequired: 0`), flushes cleanly on `reset(ResetEvent)`, and removes cleanly via `registry.ts`.
