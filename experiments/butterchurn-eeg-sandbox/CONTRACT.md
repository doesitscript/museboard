# DOE-104 / DOE-102 Pre-Evaluation Contract (`_Mig_085` Sandbox Proof)

This document defines the audited visual controls, removed decorative influences, mapping formula, clock/gap rules, bounds, and separate tolerances **before** running acceptance comparisons for W01–W04.

## 1. Audited Candidate: `_Mig_085` (`butterchurn-presets@2.4.7`)

- **Engine:** `butterchurn@2.6.7` (`gitHead: d90f271be02969d8f16a3ed6b6960c971da6eff9`).
- **Exploratory Interpretation (`mig085_r02_rms_r01_mean_v1`):**
  - Emphasizes **R02 AC RMS** (`ac_rms_uV`) and **R01 signed window mean** (`mean_uV`) on a single selected synthetic channel (`AF7`, units `µV`).
  - **No biological claim:** This mapping describes signal magnitude and DC polarity in synthetic windows; it does not diagnose contact quality or brain state.

### Retained Visual Machinery vs. Muted/Replaced Paths

| Component | Classification | Treatment in Sandbox |
| --- | --- | --- |
| `waves[0].point_eqs_str`, `waves[1].point_eqs_str` | Data-derived | Retained verbatim; consumes `q1` (3D ribbon phase/rotation) and `t1..t6` (RGB endpoints). |
| `warp` shader | Deterministic presentation | Retained verbatim (5-tap radial trail decay `* 0.92`). Verified zero `sampler_noise_*`, `rand_*`, or `time`. |
| `comp` shader | Deterministic presentation | Retained verbatim (`blur1` edge glow). Verified zero `sampler_noise_*`, `rand_*`, or `time`. |
| `baseVals` (`gammaadj=1.7`, `echo_zoom=1.16936`, `decay=0.98`, `ob_size=0.0065`, `ib_size=0.26`) | Deterministic presentation | Retained verbatim. |
| Stock `frame_eqs_str` (`movement` accumulator) | Audio-bucket & FPS coupled | Replaced with source-time-stepped JS closure updating `q1` and `zoom`. |
| Stock `waves[0..1].frame_eqs_str` (`t1..t6` sine of `time`) | Uncontrolled `time` cycle | Replaced with JS closure reading deterministic `t1..t6` from `rms_norm` & `mean_norm`. |
| `baseVals.warp = 0.01` | Uncontrolled `time` warp | Set to `0` so `Renderer.runPixelEquations` does not apply `this.time` sinusoidal warp. |
| `baseVals.wave_a = 0.001` | Stock byte-array wave | Set to `0` to mute basic waveform reading stock `timeByteArray`. |
| `loadPreset(..., blendTime)` | Uncontrolled `Math.random()` | Fixed at `blendTime = 0` (`BlendPattern` bypassed). |
| Host `render()` calls | Cadence coupled | Invoked strictly on source-time/config steps (`elapsedTime = 1/30`, neutral `128` audio arrays). Extra repaint ticks never call `visualizer.render()`. |

## 2. State-Update Clock, Gap Detection, Chronology & Reset Rules

- **Source-time window:** Non-overlapping contiguous windows of `W = 64` samples (`0.25 s` at nominal `fs = 256 Hz`, `dt = 1/256 s`), hop `H = 64`.
- **Transactional validation & monotonic chronology:**
  - `pushSamples` validates `Array`/`TypedArray` input, `sampleRateHz === 256`, finite `startSourceTimeSec >= 0`, finite `hostTimeMs >= 0`, finite sample values, and strictly monotonic non-overlapping source chronology (`startSourceTimeSec > prevSampleTimestampSec + 0.5 * dt`) **before** mutating `pendingSamples` or engine state. Rejected duplicate, overlapping, backward, or `NaN` batches leave the engine usable for subsequent valid input.
  - Configuration bounds are enforced before mutation: `phaseGain` must be finite in `[0.0, 10.0]`, and `colorPaletteMode` must be `"default"` or `"inverted"`.
- **Gap detection & delay:**
  - **Explicit `gap_start` / `gap_end` events:** `0 ms` detection delay at the event boundary.
  - **Implicit timestamp jump:** `sampleTimestampSec - prevSampleTimestampSec > 1.5 * dt` splits immediately and discards any incomplete pre-gap buffer (never zero-pads).
  - **Silent arrival timeout:** `gapTimeoutMs` (default `500 ms` in synthetic matrix; `5000 ms` matches dashboard policy). Transitions presentation status to `missing_input`, emits `0` signal steps, and performs `0` WebGL `render()` calls.
- **Resume after gap:** Discards partial buffers, retains last rendered visual frame with zero decay/feedback steps, and requires `W = 64` contiguous post-gap samples before advancing. Missing time adds `0` to `q1`.
- **Reset / Restart & ordered replay history:** `applyEvent({ kind: "reset", config })` validates `config`, updates both `state` and `trace.initialState.config` to the actual reset configuration, records `payload.config` in the `reset` event, and restarts `trace.operations` (ordered sample batches + explicit events) so fresh replay reconstructs any supported gap/resume/config/reset run directly from `initialState` and `operations`.

## 3. Feature Calculation, Effective Resolution & Mapping Equations

Operating directly on `Float64` µV values (bypassing legacy 8-bit `quantizeToUint8` and Butterchurn `AudioLevels` AGC):

- `mean_uV = (1/W) * sum(x_i)`
- `ac_rms_uV = sqrt((1/W) * sum((x_i - mean_uV)^2))`
- **Intentional deadband:** `deadband_uV = 0.25 µV`; fixed scale `V_ref = 50.0 µV`.
- `effective_rms_uV = max(0, ac_rms_uV - 0.25)` → `rms_norm = clamp(effective_rms_uV / 50.0, 0, 1)` (`rmsSaturated = effective_rms_uV > 50.0`).
- `effective_mean_uV = sign(mean_uV) * max(0, abs(mean_uV) - 0.25)` → `mean_norm = clamp(effective_mean_uV / 50.0, -1, 1)` (`meanSaturated = abs(effective_mean_uV) > 50.0`).

Target `_Mig_085` properties per source step `k`:

- `q1[k] = 0.90 * q1[k - 1] + 0.60 * rms_norm[k] * config.phaseGain`
  - Infinite-horizon bound: `|q1| <= 6.0 * max(rms_norm) * phaseGain`.
- `zoom[k] = 0.992 - 0.020 * rms_norm[k]` (strictly `< 1.0`, avoiding `normalize(uv - uv_orig)` zero-vector singularity at `1.0`).
- `baseLight = 0.18 + 0.72 * rms_norm[k]`, `warmShift = 0.30 * mean_norm[k]`:
  - `default` palette: `t1 = clamp(baseLight + warmShift, 0.08, 1)`, `t2 = clamp(baseLight * 0.85, 0.08, 1)`, `t3 = clamp(baseLight - warmShift, 0.08, 1)`, `t4 = clamp(baseLight * 0.75 + 0.5 * warmShift, 0.08, 1)`, `t5 = clamp(baseLight * 0.90, 0.08, 1)`, `t6 = clamp(baseLight * 0.95 - 0.5 * warmShift, 0.08, 1)`.
  - `inverted` palette: swaps `(t1, t3)` and `(t4, t6)`.

## 4. Observation Horizon, Immediate/Cumulative Bounds & Tolerances

- **Horizon:** `10.0 s` (`2560` samples at `256 Hz` = `40` steps); warmup: `1` step (`0.25 s`); checkpoints: steps `[1, 4, 10, 20, 40]`.
- **State/Property Bounds:**
  - Constant (`15.0 µV`) & below-resolution (`±0.10 µV`, AC RMS `0.0707 µV <= 0.25 µV`): `|Δq1| == 0.0`, cumulative `q1 == 0.0`.
  - Above-resolution small (`±2.0 µV`, AC RMS `1.414 µV`): per-step `|Δq1| <= 0.02 rad`, cumulative at step 40 `q1 <= 0.20 rad`.
  - Positive control (`±40.0 µV`, AC RMS `28.28 µV`): cumulative at step 20 and step 40 `q1 >= 2.0 rad`.
- **Separate Numerical vs. Rendering Tolerances (`320x180`, HeadlessChrome WebGL2):**
  - Numerical feature/state/property diff: `<= 1e-12`.
  - Fresh-run reconstruction, batch-partition, cadence invariance, and multi-pane isolation image comparison: `MAPE <= 0.50` (0–255 RGBA), `maxChannelDiff <= 2`, `fractionPixelsDiffGt2 <= 0.001`.
  - Extra render ticks & missing-interval gap invariance: `MAPE === 0.0` (`0` differing pixels).
  - Positive control visual difference (large vs. constant at step 20): `MAPE >= 5.0` AND luminance centroid shift `>= 2.0 px`.
  - Small-variation visual bound (`±2 µV` vs. constant at step 20): `MAPE < 0.5 * positiveControlMAPE`.
