# First-Pass Visualization 04 — `Scrolling Time-Frequency Spectrogram` (WebGL2)

> **Plugin ID:** `scientific-spectrogram` (`pluginVersion: "1.0.0"`, `contractVersion: 1`, `configSchemaVersion: 1`)
> **Mode:** `scientific` (calibrated 2D WebGL2 scrolling texture heatmap)
> **Input Slots:** 1 slot (`input`) — `acceptedKinds: ["psd_spectrum", "signed_spectral_delta"]`, `acceptedUnits: ["uV^2/Hz", "signed_uV^2/Hz"]`, `channelArity: "single"`, `quickCycleEligible: true` (`↻`: `TP9` → `AF7` → `AF8` → `TP10` → `MEAN_ALL` when bound to multi-channel `psd_spectrum`)
> **Sources Supported:** Output of `welch_psd` (from Live EEG, independent/linked Replay, or `waveform_residual` → **`PSD(B − A)`**) **OR** `signed_spectral_delta` (**`PSD_B − PSD_A`**) from `dual_delta`
> **SDK Reference:** [`SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md`](../SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md) · [`06-vispy-and-scientific-webgl.md`](../research_comparison/06-vispy-and-scientific-webgl.md)

---

## 1. Purpose & Uniqueness

Renders a **continuous 2D time × frequency × power (or signed power difference) surface** (`0.5–100 Hz` vertical axis, scrolling seconds horizontal axis, fixed calibrated colormap) using a WebGL2 ring-buffer texture (`texSubImage2D`).

- **Why it has unique properties:** Preserves **both frequency and temporal locality simultaneously** — surfacing short-lived bursts, transient frequency shifts, and rhythmic onsets that disappear in a 1D PSD snapshot — while cleanly distinguishing **nonnegative power heatmaps** (`psd_spectrum`) from **signed diverging difference heatmaps** (`signed_spectral_delta`).

---

## 2. Core Calculations & Signed Heatmap Policy (`F02`)

| Mode / Step | Exact Formula / Operation | Where Executed | Fidelity & Edge Cases |
| :--- | :--- | :--- | :--- |
| **Upstream sliding Hann Welch slice** | `welch_psd@1.0.0`: `scipy.signal.welch(x, fs=256, window="hann_periodic", nperseg=256..512, detrend="constant", scaling="density")` per channel | Backend `worker_pool.py` (`SharingKey` deduplicated, off asyncio loop) | Reuses `backend/analysis/spectral.py` math; flushes on seek, `loopEpoch` wrap, source gap, or `vizTransportDropCount > 0` |
| **Nonnegative PSD color map** *(when `kind === "psd_spectrum"`)* | **Linear:** `clamp(P / P_max, 0, 1)` OR **Calibrated dB:** `10 * log10(max(P, 1e-12) / P_ref)` mapped onto fixed `[minDb, maxDb]` | Frontend WebGL2 fragment shader (sequential perceptually uniform LUT) | Strictly valid ONLY for `P >= 0`; floor `1e-12` prevents `log10(0) = -Infinity`; fixed legend stays comparable across runs |
| **Signed Spectral Delta color map** *(when `kind === "signed_spectral_delta"`)* | **NEVER calls `log10(ΔP)`!** Automatically switches to a **diverging blue–neutral–red LUT centered at `0`**: **Linear Signed** `clamp(ΔP / ΔP_max, -1, +1)` OR **Symmetric Log (`symlog`)** `sign(ΔP) * log10(1 + |ΔP| / s_0) / log10(1 + ΔP_max / s_0)` (`s_0 > 0`, default `0.1 µV²/Hz`) | Frontend WebGL2 fragment shader (diverging LUT) | Handles negative, zero, and positive differences cleanly with zero `NaN`/`Infinity`; clearly displays provenance **`PSD_B − PSD_A`** vs **`PSD(B − A)`** |
| **Invalid / gap / drop column rendering** | Renders explicit blank/hatched vertical columns for `status ∈ {"warming_up", "gapped", "viz_queue_drop", "flat", "insufficient_data"}` with distinct visual legends | Frontend | Never smears or interpolates spectral power across missing or dropped intervals |

---

## 3. Property Inventory Table & Capabilities

Declared `capabilities`: `gpuContextKind: "webgl2"`, `supportsFixedScaling: true`, `supportsDetrend: false` *(configured on upstream `welch_psd`)*, `supportsDynamicNormalizationToggle: false`, `supportsSmoothingToggle: false`, `supportsPresetCatalog: false`, `supportsSeed: false`, `engineInternalEffects: []`.

| Typed SDK Property | Local Visual Property | Type & Range | Class | Layer | User-Adjustable Control |
| :--- | :--- | :--- | :---: | :---: | :--- |
| `psd_spectrum.channels[c].psdUv2PerHz` | Vertical sequential heatmap column | `Float32Array` (`>= 0`, `µV²/Hz`) | **`DIRECT`** | Mapping | Input cycle `↻`, Hz range (`0.5–45 Hz` / `0.5–100 Hz`), `Linear` / `dB` |
| `signed_spectral_delta.psdDeltaUv2PerHz` | Vertical diverging heatmap column | `Float32Array` (`±µV²/Hz`) | **`DIRECT`** | Mapping | Auto-selected diverging mode: `Linear Signed` / `Symlog (s₀)` + `±ΔP_max` |
| `timing` (`captureElapsedSec` / `replayClock`) | Horizontal scrolling column index (`s`) | `float` (seconds) | **`DIRECT`** | Mapping | History duration (`10 s`, `30 s`, `60 s`) + Independent/Linked Playback |
| Config `freqScale` | Vertical frequency axis spacing | `"linear" \| "log"` | **`MECHANICAL`** | Mapping | `Linear Hz` / `Log Hz` toggle |
| Config `pMax` / `[minDb, maxDb]` / `symlogS0` | Fixed color-scale bounds | `number` | **`MECHANICAL`** | Mapping | Fixed sliders (never per-frame auto-AGC) |
| `channel.status` / `sourceDiscontinuityReason` / `vizTransportDropCount` | Distinct blank/hatched gap or drop column | Enum | **`DIRECT`** | Telemetry | Read-only status legend |
| `markers.user` & `markers.sync_blink` | Vertical marker ticks along top axis | Timestamp + label | **`DIRECT`** | Telemetry | Toggle markers overlay |

---

## 4. Hover / Clickable `ⓘ` Mapping Info (Strictly One Line per Item)

| Severity | Single-Line Popover Item |
| :---: | :--- |
| Normal | `Color Intensity → AF7 Hann Welch PSD (µV²/Hz, fixed [-20..+30 dB], floor 1e-12)` *(or `PSD_B − PSD_A diverging Symlog ±50 µV²/Hz`)* |
| Normal | `Y-Axis Frequency → True EEG 0.5–45 Hz (Log scale, 512-sample Hann / 64-sample hop)` |
| Normal | `X-Axis History → 30 s scrolling window (sample clock, independent replay)` |
| Normal | `Dynamic Normalization → None (fixed color ceiling preserves amplitude/power ratios)` |
| **RED (`caveat`)** | `Contact quality unverified (N14) · Sample-relative clock uncalibrated (N13)` |

---

## 5. Cross-Mapping, Lifecycle & Deprecation

- Each vertical column in nonnegative mode is the exact per-channel spectrum plotted in [`05-scientific-psd-and-bands.md`](05-scientific-psd-and-bands.md) (computed once via shared `SharingKey`).
- Clearly distinguishes binding **`signed_spectral_delta` (`PSD_B − PSD_A`)** (diverging signed colormap) from binding `welch_psd(waveform_residual)` (**`PSD(B − A)`**, nonnegative sequential colormap, phase-sensitive).
- Participates in `maxActiveWebGLContexts` budgeting, `suspended_hidden`, `webglcontextlost`/`restored`, `onInputsChange` texture reset, and idempotent `dispose()`.
- Isolated under `frontend/src/visualization/plugins/scientific/spectrogram.ts`; removes cleanly via `registry.ts`.
