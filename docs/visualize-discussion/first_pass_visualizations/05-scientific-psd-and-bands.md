# First-Pass Visualization 05 — `Live Welch PSD & Canonical 5-Band Spectrum`

> **Plugin ID:** `scientific-psd-bands` (`pluginVersion: "1.0.0"`, `contractVersion: 1`, `configSchemaVersion: 1`)
> **Mode:** `scientific` (calibrated 1D per-channel frequency distribution + 5-band bars + spectral shape metrics)
> **Input Slots:** 1 slot (`input`) — `acceptedKinds: ["psd_spectrum", "signed_spectral_delta"]`, `acceptedUnits: ["uV^2/Hz", "signed_uV^2/Hz"]`, `channelArity: "any"`, `quickCycleEligible: true` (`↻`: `TP9` → `AF7` → `AF8` → `TP10` → `All 4 Overlaid`)
> **Sources Supported:** Output of `welch_psd` (Live EEG, Replay, or `PSD(B − A)`) **OR** `signed_spectral_delta` (`PSD_B − PSD_A`) from `dual_delta`
> **SDK Reference:** [`SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md`](../SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md) · [`backend/analysis/spectral.py`](../../../backend/analysis/spectral.py)

---

## 1. Purpose & Uniqueness

Directly extends MuseBoard's existing offline Welch analyzer (`backend/analysis/spectral.py`) into a **live / loop-replayable per-channel 1D frequency inspector**: plots calibrated **Welch PSD curves (`0.5–100 Hz`)**, **canonical 5-band power bars** (`Delta`, `Theta`, `Alpha`, `Beta`, `Gamma`), and pure mathematical spectral-shape scalars (**Spectral Centroid**, **Spectral Entropy**, **Dominant Peak Hz**).

- **Why it has unique properties:** Exposes **per-channel calibrated 5-band EEG integrals, peak frequency, spectral centroid, spectral entropy, and explicit absolute (`µV²`) vs. relative (`%`) band views** — plus explicit `null` + status indicators whenever a window is flat, warming up, or gapped.

---

## 2. Core Calculations & Edge-Case Rules (`F02`, `F08`)

| Metric | Exact Mathematical Formula | Units | Zero / Flat / Gap Behavior (Zero `NaN`/`Infinity`) |
| :--- | :--- | :--- | :--- |
| **Per-channel Welch PSD** | `scipy.signal.welch(x_c, fs=256, window="hann_periodic", nperseg=256..512, detrend="constant", scaling="density")` — scaling input by `4×` yields exact `16×` PSD power (`rtol = 1e-12`) | `µV²/Hz` vs. `Hz` | Emits `psdUv2PerHz: null` with `status: "flat"` / `"warming_up"` / `"gapped"` / `"viz_queue_drop"` |
| **Canonical 5-band integrals** | `np.trapezoid` over **Delta (`0.5–4`)**, **Theta (`4–8`)**, **Alpha (`8–13`)**, **Beta (`13–30`)**, **Gamma (`30–100 Hz`)** | `µV²` (absolute) & `[0..1]` (relative) | `bandsRelative: null` when total `0.5–100 Hz` power `<= 1e-12 µV²` (never divides by zero) |
| **Spectral Centroid** | $f_c = \frac{\sum f_k P(f_k)}{\sum P(f_k)}$ over `0.5–100 Hz` | `Hz` | `null` + `"flat"` when $\sum P(f_k) \le 10^{-12}$ |
| **Spectral Entropy** | $H = -\frac{\sum \hat{P}_k \ln \hat{P}_k}{\ln K}$ where $\hat{P}_k = P_k / \sum P_j$ (`0 * ln(0) := 0`) | Normalized `[0..1]` | `null` + `"flat"` when $\sum P \le 10^{-12}$ or $K < 2$ |
| **Dominant Peak Frequency** | $\arg\max_{f \in [0.5, 100]} P(f)$ | `Hz` | `null` + `"flat"` when flat/invalid |
| **Signed Spectral Delta Mode** *(when bound to `signed_spectral_delta`)* | Renders zero-centered `±µV²/Hz` difference curve + diverging 5-band delta bars (`±µV²`) or `log₂(B/A)` | `±µV²/Hz` / `±µV²` / `log₂` | `log₂` cells render `"N/A (zero power)"` when `bandLog2Status === "zero_denominator"` |

---

## 3. Property Inventory Table & Capabilities

Declared `capabilities`: `gpuContextKind: "canvas2d"` *(or `"webgl2"` — lightweight Canvas 2D avoids consuming a scarce WebGL context slot!)*, `supportsFixedScaling: true`, `supportsDetrend: false` *(configured on upstream `welch_psd`)*, `supportsDynamicNormalizationToggle: false`, `supportsSmoothingToggle: false` *(pending `UD-01`: optional display bar smoothing deferred by default per [`SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md`](../SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md#2-progressive-user-scope-reconciliation-f09))*, `supportsPresetCatalog: false`, `supportsSeed: false`, `engineInternalEffects: []`.

| Typed SDK Property | Local Visual Property | Type & Range | Class | Layer | User-Adjustable Control |
| :--- | :--- | :--- | :---: | :---: | :--- |
| `psd_spectrum.channels[].psdUv2PerHz` | Instantaneous 1D PSD curve(s) | `Float32Array` (`µV²/Hz`) | **`DIRECT`** | Mapping | Input cycle `↻` (`TP9`/`AF7`/`AF8`/`TP10`/`All 4 Overlaid`), `Linear / Log` axes |
| `psd_spectrum.channels[].bandsUv2` / `bandsRelative` | 5 grouped bar heights | `5 × float` (`µV²` or `%`) | **`DIRECT`** | Mapping | `Absolute µV²` (default) vs. `Relative %` display toggle |
| `channels[].centroidHz` / `spectralEntropy` / `dominantHz` | Explicit markers & numeric readouts | `float \| null` | **`DIRECT`** | Mapping | Show/hide indicator toggles; displays status label when `null` |
| `signed_spectral_delta.*` | Zero-centered delta curve & 5-band delta | `±µV²/Hz` / `±µV²` / `log₂` | **`DIRECT`** | Mapping | Auto-activates when bound to `signed_spectral_delta` |
| Config `yMaxUv2PerHz` | Fixed Y-axis ceiling (`µV²/Hz`) | `number` | **`MECHANICAL`** | Mapping | Fixed Y-axis range slider (prevents auto-rescaling jumps) |
| `channel.status` | Explicit validity pill (`valid`, `warming_up`, `flat`, `gapped`, `viz_queue_drop`) | Enum | **`DIRECT`** | Telemetry | Read-only status pill |

---

## 4. Hover / Clickable `ⓘ` Mapping Info (Strictly One Line per Item)

| Severity | Single-Line Popover Item |
| :---: | :--- |
| Normal | `Spectrum Curve → AF7 Hann Welch PSD (0.5–100 Hz, fixed 0–50 µV²/Hz axis)` |
| Normal | `5 Band Bars → Delta / Theta / Alpha / Beta / Gamma (Absolute µV², 4× amp = 16× power)` |
| Normal | `Spectral Shape → Centroid (Hz), Peak (Hz), Normalized Shannon Entropy [0..1]` |
| Normal | `Dynamic Normalization → None (fixed Y-axis preserves cross-run comparisons)` |
| **RED (`caveat`)** | `Contact quality unverified (N14) · Sample-relative clock uncalibrated (N13)` |
| **RED (`caveat`)** | `EMG/movement artifacts not separated until IMU (ACCGYRO) is wired` |

---

## 5. Cross-Mapping, Lifecycle & Deprecation

- Shares the exact same `welch_psd` backend worker output (via `SharingKey`) rendered as a scrolling 2D surface in [`04-scientific-spectrogram.md`](04-scientific-spectrogram.md) and provides the calibrated ground truth for checking frequency peaks against [`02-butterchurn-presets.md`](02-butterchurn-presets.md)'s stock internal FFT.
- Isolated under `frontend/src/visualization/plugins/scientific/psd-bands.ts`; removes cleanly via `registry.ts`.
