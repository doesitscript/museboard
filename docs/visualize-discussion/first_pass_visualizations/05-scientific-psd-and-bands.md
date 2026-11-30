# First-Pass Visualization 05 — `Live Welch PSD & Canonical 5-Band Spectrum`

> **Plugin ID:** `scientific-psd-bands`  
> **Mode:** `scientific` (calibrated 1D frequency distribution + 5-band bars + spectral shape metrics)  
> **Input Arity:** `single` (quick-cycle `↻`: `TP9` → `AF7` → `AF8` → `TP10` → `All 4 Overlaid`)  
> **Sources Supported:** Live Muse EEG, Looping Saved Recording, Labeled Marker Range, or Delta Stream  
> **SDK Reference:** [`SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md`](../SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md) · [`backend/analysis/spectral.py`](../../../backend/analysis/spectral.py)

---

## 1. Purpose & Uniqueness

Directly extends MuseBoard's existing offline Welch spectral analyzer (`backend/analysis/spectral.py`) into a **live / loop-replayable 1D frequency inspector**: plots the calibrated **Welch PSD curve (`0.5–100 Hz`)**, **canonical 5-band power bars** (`Delta`, `Theta`, `Alpha`, `Beta`, `Gamma`), and two pure mathematical spectral-shape scalars (**Spectral Centroid** in Hz and **Spectral Entropy**).

- **Why it has unique properties:** Unlike [`04-scientific-spectrogram.md`](04-scientific-spectrogram.md) (which trades vertical curve precision for time history) and [`02-butterchurn-presets.md`](02-butterchurn-presets.md) (which collapses the spectrum into 3 audio bands), this visualization exposes **exact 5-band canonical EEG integrals, peak/dominant frequency, spectral centroid, spectral entropy, and optional relative-band percentages side-by-side with absolute µV² power**.

---

## 2. Core Calculations

| Metric | Exact Mathematical Formula | Units | Where Executed |
| :--- | :--- | :--- | :--- |
| **Welch PSD curve** | `scipy.signal.welch(x, fs=256, window="hann_periodic", nperseg=256..512, detrend="constant", scaling="density")` | `µV²/Hz` vs. `Hz` | Backend `spectral_stream.py` |
| **Canonical 5-band integrals** | Trapezoidal integral (`np.trapezoid`) over **Delta (`0.5–4 Hz`)**, **Theta (`4–8 Hz`)**, **Alpha (`8–13 Hz`)**, **Beta (`13–30 Hz`)**, **Gamma (`30–100 Hz`)** | `µV²` (absolute) & `[0..1]` (optional relative ratio) | Backend `spectral_stream.py` |
| **Spectral Centroid** | $f_c = \frac{\sum f_k P(f_k)}{\sum P(f_k)}$ across `0.5–100 Hz` | `Hz` | Backend `spectral_stream.py` |
| **Spectral Entropy** | $H = -\frac{\sum \hat{P}_k \ln \hat{P}_k}{\ln K}$ where $\hat{P}_k = P_k / \sum P_j$ | Normalized `[0..1]` | Backend `spectral_stream.py` |
| **Dominant Peak Frequency** | $\arg\max_{f \in [0.5, 100]} P(f)$ | `Hz` | Backend `spectral_stream.py` |
| **Optional Running-Mean Trace** | Cumulative or sliding window mean PSD overlaid behind instantaneous curve | `µV²/Hz` | Frontend (toggleable) |

---

## 3. Property Inventory Table

| SDK Property ID | Local Visual Property | Type & Range | Class | Layer | User-Adjustable Control |
| :--- | :--- | :--- | :---: | :---: | :--- |
| `spectrum.bins_hz` | Instantaneous PSD line curve | `Float32Array` (`0.5–100 Hz`, `µV²/Hz`) | **`DIRECT`** | Mapping | Input cycle `↻` (`TP9` / `AF7` / `AF8` / `TP10` / `All 4 Overlaid`), `Linear / Log` axes |
| `bands.canonical_5` | 5 grouped bar heights (`Delta`, `Theta`, `Alpha`, `Beta`, `Gamma`) | `5 × float` (`µV²` or `%`) | **`DIRECT`** | Mapping | `Absolute µV²` (default) vs. `Relative %` display toggle |
| `spectral.centroid_hz` | Vertical centroid marker + numeric readout | `float` (`0.5–100 Hz`) | **`DIRECT`** | Mapping | Show/hide centroid indicator |
| `spectral.entropy` | Spectral complexity numeric readout & meter | `float` `[0..1]` | **`DIRECT`** | Mapping | Show/hide entropy readout |
| `spectral.dominant_hz` | Peak-frequency marker | `float` (`Hz`) | **`DIRECT`** | Mapping | Show/hide peak tag |
| `policy.p_ref_power` | Fixed Y-axis ceiling (`µV²/Hz`) | `number` | **`MECHANICAL`** | Mapping | Fixed Y-axis range slider (prevents auto-rescaling jumps) |
| `policy.smoothing_tau` | Optional exponential smoothing on PSD bars | `number` (`0` = off) | **`NO_DIRECT_EQUIVALENT`** | Interpretation / Policy | Smoothing `τ` slider (`0` default) |

---

## 4. Hover / Clickable `ⓘ` Mapping Info Example

| Visualizer Driver | Signal Analogy | Active Muse Binding | Layer |
| :--- | :--- | :--- | :--- |
| Spectrum Curve | Audio frequency analyzer / EQ | `AF7` Hann-windowed Welch PSD (`0.5–100 Hz`, `µV²/Hz`) | `Mapping` |
| 5 Band Bars | Multi-band graphic EQ (`bass`..`treble`) | Canonical EEG bands: Delta / Theta / Alpha / Beta / Gamma (Absolute `µV²`) | `Mapping` |
| Spectral Centroid | Audio "brightness" (`getCentroid`) | Center-of-mass frequency (`Hz`) over `0.5–100 Hz` | `Mapping` |
| Spectral Entropy | Noise vs. tonal complexity | Normalized Shannon entropy `[0..1]` of PSD | `Mapping` |
| Dynamic Normalization | Auto-scale Y-axis | `OFF` (fixed `µV²/Hz` Y-axis keeps runs directly comparable) | `Disabled` |

---

## 5. Cross-Mapping to Other First-Pass Visualizations

- **Direct numerical breakdown** of the exact same backend `SignalFrame.spectrum` rendered as a scrolling heatmap in [`04-scientific-spectrogram.md`](04-scientific-spectrogram.md) and grouped into 3 sub-bands (`bass`/`mid`/`treb`) inside [`02-butterchurn-presets.md`](02-butterchurn-presets.md).
- Comparing two channels or two runs in [`06-dual-source-comparison-delta.md`](06-dual-source-comparison-delta.md) directly subtracts these 5-band integrals and PSD curves (`PSD_B − PSD_A`).

## 6. Deprecation / Removal Boundary
- Isolated under `frontend/src/visualization/plugins/scientific/psd-bands.ts`; reuses backend `spectral_stream.py` and removes cleanly via `registry.ts`.
