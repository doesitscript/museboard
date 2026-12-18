# DOE-104 / DOE-102 Pre-Evaluation Contract — W05 (Multi-Mapping + Second Preset)

This contract extends [CONTRACT.md](CONTRACT.md) for **W05** before measuring acceptance across:
1. `_Mig_085` **Mapping A** (`mig085_r02_rms_r01_mean_v1`, accepted in W01–W04 — preserved unchanged).
2. `_Mig_085` **Mapping B** (`mig085_r05_centroid_r03_band_v1`, genuinely distinct frequency-emphasis mapping inside `_Mig_085`).
3. **`Zylot - Star Ornament`** (`star_ornament_r02_orbit_r01_shift_v1`, structurally distinct 4-shape + `pixel_eqs` second preset).

## 1. Shared Additive Feature Processing (`64`-sample Hann DFT at `256 Hz`, `df = 4 Hz/bin`)

All three mappings share the exact same `computeWindowFeatures(samples)` windowing (`W = 64`, `H = 64` at `256 Hz`, zero-padding none, `deadband_uV = 0.25 µV`, `V_ref = 50.0 µV`). In addition to `meanUv`, `acRmsUv`, `rmsNorm`, and `meanNorm`, `computeWindowFeatures` computes a real Hann-tapered 64-point DFT on mean-centered samples `x_i - meanUv` (mean-normalized power `P_k = 2 * |X_k|^2 / (sum(w_n))^2` for `k = 1..16`, covering `4..64 Hz` so Parseval scaling is in `µV²` and zero-offset DC bin `0` is excluded):

- `alphaBandPowerUv2`: sum of bins `k ∈ {2, 3}` (`8 Hz`, `12 Hz`), in `µV²`.
- `betaBandPowerUv2`: sum of bins `k ∈ {4..8}` (`16..32 Hz`), in `µV²`.
- `spectralTotalPowerUv2`: sum of bins `k ∈ {1..16}` (`4..64 Hz`), in `µV²`.
- **Validity floor (`spectralPowerFloorUv2 = 1.0 µV²`):** `spectralValid = spectralTotalPowerUv2 >= 1.0`.
- `spectralCentroidHz`: if `spectralValid`, `sum(f_k * P_k) / spectralTotalPowerUv2` (`f_k = 4 * k` Hz); otherwise `null`.
- `centroidNorm`: if `spectralValid`, `clamp((spectralCentroidHz - 8.0) / 24.0, 0, 1)`; otherwise `0`.
- `alphaBandNorm = clamp(max(0, alphaBandPowerUv2 - 1.0) / 500.0, 0, 1)`.
- `betaBandNorm = clamp(max(0, betaBandPowerUv2 - 1.0) / 500.0, 0, 1)`.

**Explicit mean vs. AC deadband note:** As disclosed in Cycle 003/004, `deadband_uV = 0.25 µV` applies separately to `ac_rms_uV` and `|mean_uV|`. An `8.0 Hz` sub-deadband (`±0.10 µV`) sinusoid executes `2` integer cycles per `64`-sample window (`0.25 s`) to isolate the AC deadband (`0.0707 µV <= 0.25 µV`) with constant window mean; this does not claim that arbitrary non-integer-cycle waveforms above/around a non-zero DC offset leave `mean_uV` unchanged.

## 2. Alternate Mapping in `_Mig_085` (`mig085_r05_centroid_r03_band_v1`)

- **Exploratory emphasis:** Shifts `_Mig_085` from time-domain AC magnitude (`R02`) to **spectral frequency balance**: spectral centroid (`R05`, bins `4–64 Hz`) drives ribbon twist (`q1`) and ribbon alpha direction (`q8`), while `8–12 Hz` band power (`R03`) drives radial `zoom` and base brightness.
- **Formulas (`phaseGain ∈ [0, 10]`, `colorPaletteMode ∈ {"default", "inverted"}`):**
  - `energyGate = clamp(max(0, spectralTotalPowerUv2 - 1.0) / 100.0, 0, 1)` (bounds small near-floor fluctuations so a `±2 µV` high-frequency ripple stays bounded small instead of triggering full-strength centroid twist).
  - `q1[k] = 0.85 * q1[k - 1] + 0.80 * centroidNorm[k] * energyGate * config.phaseGain` (leaky infinite-horizon bound `|q1| <= (0.80 / 0.15) * phaseGain ≈ 5.333 * phaseGain`).
  - `zoom[k] = 0.994 - 0.030 * alphaBandNorm[k]` (strictly `< 1.0`, avoiding `normalize(0)` in `_Mig_085`'s `warp` shader).
  - `q8[k] = (spectralValid && energyGate >= 0.25 && centroidNorm[k] >= 0.5) ? 1 : 0` (drives `_Mig_085`'s native `equal(a.q8, 1)` alpha inversion in `waves[0..1].point_eqs_str`).
  - `baseLight = 0.16 + 0.74 * alphaBandNorm[k]`, `tilt = 0.34 * (centroidNorm[k] * energyGate - 0.5)` (`0` when `!spectralValid`):
    - `default`: `t1 = clamp(baseLight + tilt, 0.08, 1)`, `t2 = clamp(baseLight * 0.80, 0.08, 1)`, `t3 = clamp(baseLight - tilt, 0.08, 1)`, `t4 = clamp(baseLight * 0.70 + 0.5 * tilt, 0.08, 1)`, `t5 = clamp(baseLight * 0.85, 0.08, 1)`, `t6 = clamp(baseLight * 0.95 - 0.5 * tilt, 0.08, 1)`.
    - `inverted`: swaps `(t1, t3)` and `(t4, t6)`.
- **Replayable `mapping_change` event:** Switching between `mig085_r02_rms_r01_mean_v1` and `mig085_r05_centroid_r03_band_v1` is recorded as a `mapping_change` event/operation in `trace.events` and `trace.operations`. On `mapping_change`, mapping-specific accumulators reset to the target contract baseline (`q1 -> 0`, `q8 -> 0`, `zoom -> newContract.zoomBase`) and recompute immediately if `lastFeatures` exists, while preserving `stepIndex` and the source timeline.

## 3. Second Preset: `Zylot - Star Ornament` (`star_ornament_r02_orbit_r01_shift_v1`)

- **Audited targets ([audit-zylot-star-ornament.json](audit-zylot-star-ornament.json)):** 4 custom shapes (`shapes[0]` central 3-sided star with explicit `a=1.0, a2=1.0`, `shapes[1..3]` 3 textured satellites), per-vertex `pixel_eqs` (`zoom`, `rot`), deterministic `decay=0.97` echo-zoom trails; `baseVals.warp=0`, `baseVals.wave_a=0`, `blendTime=0`.
- **Formulas:**
  - `orbitAngle[k] = 0.90 * orbitAngle[k - 1] + 0.55 * rmsNorm[k] * config.phaseGain` (leaky ceiling `<= 5.5 * phaseGain`).
  - `shapeRad[k] = 0.14 + 0.62 * rmsNorm[k]` (`0.14..0.76`).
  - `orbitRadius[k] = 0.08 + 0.26 * rmsNorm[k]` (`0.08..0.34`).
  - `satRad[k] = 0.05 + 0.20 * rmsNorm[k]` (`0.05..0.25`).
  - `centerShiftX[k] = 0.22 * meanNorm[k]` (`-0.22..0.22`).
  - `centerShiftY[k] = 0.18 * centroidNorm[k]` (`0..0.18`).
  - `vertexRot[k] = 0.16 * rmsNorm[k] * (colorPaletteMode === "inverted" ? -1 : 1)`.
  - `vertexZoomDelta[k] = 0.06 * rmsNorm[k]`.
  - `borderAlpha[k] = rmsNorm[k] >= 0.35 ? 0.90 : 0.0`.
  - `r1, g1, b1, r2, g2, b2`: sequential lightness `0.22 + 0.72 * rmsNorm[k]` + diverging `meanNorm[k]` tint (`inverted` swaps `r1↔b1` and `r2↔b2`).

## 4. Pre-Declared Bounds & Separate Tolerances (`320x180`, HeadlessChrome WebGL2)

- **Numerical tolerance (features, state, properties, sourceTime):** `<= 1e-12` (fail-closed `strictMaxObjDiff` across every property of the active `mappingId`).
- **Image tolerances:**
  - Replay, batching, cadence, and cross-mapping / cross-preset isolation: `MAPE <= 0.50`, `maxChannelDiff <= 2`, `fractionPixelsDiffGt2 <= 0.001`.
  - Extra render ticks & missing-interval gap invariance: `MAPE === 0.0` (`0` changed pixels).
  - Positive control (`±40 µV` vs constant, and `24 Hz` vs `8 Hz` at equal `±40 µV` amplitude in `_Mig_085` Mapping B): `MAPE >= 5.0` and target state/property divergence (`q1 >= 2.0` or `orbitAngle >= 2.0`).
  - Above-resolution small variation (`±2 µV`): `maxDelta <= 0.025`, `MAPE < 0.5 * positiveControlMAPE`.
