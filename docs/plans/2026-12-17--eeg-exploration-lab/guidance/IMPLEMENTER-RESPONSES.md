# EEG Exploration Lab & Feature Stabilization — implementer response log

## Standing instructions

- **Reviewer feedback:** `/Users/joshc/develop/museboard-eeg-lab/docs/plans/2026-12-17--eeg-exploration-lab/guidance/REVIEW-FEEDBACK.md`
- **Plan/specs:** [guidance/README.md](README.md), [SLICE-01-EXPLORATION-WORKBOOK.md](SLICE-01-EXPLORATION-WORKBOOK.md), [../README.md](../README.md)
- **Skill reference:** `/Users/joshc/develop/museboard-eeg-lab/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md`
- **Implementer:** Junior developer / Antigravity

Read the exact reviewer entry and current user authorization before work. Append one timestamped response per revision pass; preserve earlier responses. Do not edit `REVIEW-FEEDBACK.md`, close reviewer findings, or expand scope from an AI sign-off. Keep all raw personal EEG out of this log — record only non-personal aggregate observations and synthetic test outputs.

---

<!-- Append `## <ISO timestamp with offset> — Response to Cycle 001 — DOE-113, DOE-119` below when Slice 1 is ready for review. -->

## 2026-12-18T07:50:00-06:00 — Response to Cycle 001 — DOE-113, DOE-119

**Responds to:** `## 2026-12-17T03:02:00-06:00 — Cycle 001 — Slice 1 Kickoff (Empirical Exploration & Channel Comparison)`  
**Authority used:** Isolated `experiments/eeg-lab/` implementation and read-only exploration on branch `DOE-119/implement_isolated_eeg_exploration_lab` in `/Users/joshc/develop/museboard-eeg-lab` (`UD-01`–`UD-04`).  
**Note:** Per-ID statuses below are implementer author claims, not reviewer closure.

### Per-ID Status

| ID | Author status | Summary of work & evidence |
| --- | --- | --- |
| `DOE-113` | `addressed` | Verified synthetic ground-truth capture and ran strictly read-only (`?mode=ro`) empirical exploration across local Muse S Athena captures under `/Users/joshc/develop/museboard` (23 usable captures found; deep aggregate inspection on 5 captures including marked resting/artifact and activity ranges). Recorded non-personal aggregate answers to all 3 concrete data questions below. Also uncovered and fixed a real-data BLE packetization bug in `loader.py` (`elapsed_seconds` burst jitter caused 6× sample-rate misestimation and false-positive gaps). |
| `DOE-119` | `addressed` | Added `experiments/eeg-lab/notebooks/02_channel_comparison.py` (rolling L/R `AF7`/`AF8` alpha & beta asymmetry with strict gap omission + marker-grouped mean Welch PSD overlay), added reusable gap-honest helpers in `experiments/eeg-lab/loader.py`, added 3 synthetic unit tests in `experiments/eeg-lab/tests/test_comparison.py`, and updated `experiments/eeg-lab/README.md` run/check commands. |

---

### Empirical Answers to the 3 Concrete Data Questions (`DOE-113`, Non-Personal Aggregates Only)

> **Data provenance:** Read-only (`?mode=ro`) inspection of `/Users/joshc/develop/museboard/data/museboard.sqlite` and `recordings/*/samples.ndjson` (23 usable captures; aggregate stats summarized across 5 captures: `c5a34859`, `bc03a730`, `d6da74f0`, `9a507a1c`, `3d4f6fef`) plus the deterministic `Synthetic Ground-Truth` capture. Zero raw EEG samples exported or committed.

#### 1. What do actual Muse S Athena signals look like?

- **Synthetic Ground-Truth sanity check:** Confirmed 4,736 samples @ `256.0 Hz`, 1 gap (`1.5 s` at `12–13.5 s`), 3 markers, Welch PSD sharp peaks at `10.0 Hz` (`169.62 µV²/Hz`), `20.0 Hz` (`40.16 µV²/Hz`), and `6.0 Hz` (`24.41 µV²/Hz`), and `0` feature windows inside the `12–13.5 s` gap.
- **DC offset & drift (bandpass off vs. on):**
  - All 4 channels sit on a **~+722 to +726 µV DC mid-rail offset** (`raw p50 ≈ 721–738 µV`, raw peak-to-peak `932–1450 µV`).
  - Without `1–45 Hz` bandpass filtering, raw `std` is `18.5–194.4 µV` due to DC drift and slow movement; applying `1–45 Hz` bandpass centers `p50 ≈ 0.0–1.2 µV` and reduces clean resting `std` to `10.2–27.9 µV`.
- **Typical resting µV amplitude (`1–45 Hz` bandpassed, `p5 / p50 / p95`):**
  - Clean resting baseline (`c5a34859` `baseline_fit` range, `129.9 s`, and clean session `d6da74f0`):
    - `AF7`: `p5 = -10.2 to -12.7 µV`, `p50 ≈ 0.0 µV`, `p95 = +9.9 to +13.2 µV` (RMS `~6.0–8.3 µV`)
    - `AF8`: `p5 = -12.5 to -25.2 µV`, `p50 ≈ 0.0 µV`, `p95 = +12.3 to +25.2 µV` (RMS `~7.7–15.5 µV`)
    - `TP9`: `p5 = -18.8 to -30.5 µV`, `p50 ≈ 0.0–1.2 µV`, `p95 = +18.6 to +29.8 µV` (RMS `~10–23 µV`)
    - `TP10`: `p5 = -19.0 to -34.1 µV`, `p50 ≈ 0.0–1.3 µV`, `p95 = +19.5 to +31.9 µV` (RMS `~12–25 µV`)
- **Eye blinks (`AF7`/`AF8`) & jaw clenches (`TP9`/`TP10`):**
  - In `c5a34859`'s marked `deliberate_blinks_and_jaw` range (`17.3 s`):
    - Frontal (`AF7`/`AF8`) eye blinks: `|p99|` rises from `30–57 µV` at rest to **`397–582 µV`**, peak `|max| ≈ 508–703 µV` (frontal RMS jumps ~4×–10× from `6.1 µV` to `25–166 µV`).
    - Temporal (`TP9`/`TP10`) jaw clenches: `|p99|` rises from `58–65 µV` at rest to **`235–369 µV`**, peak `|max| ≈ 445–483 µV` (temporal RMS jumps ~10× from `9.6 µV` to `101.5 µV`).
  - Across longer sessions, transient movement/contact artifacts peak at `~600–1290 µV`.
- **Detected sample gaps & critical BLE timing finding:**
  - Host `elapsed_seconds` reflects BLE packet bursts (`0.0–0.8 ms` intra-packet, `~14–55 ms` inter-packet, up to `~143 ms` jitter), while device/SDK `timestamp_us` is monotonic at **`256.02 Hz`** (`3.906–3.907 ms` spacing).
  - The starter `loader.py` estimated sample rate from `np.median(np.diff(elapsed_seconds))` and flagged gaps at `4 / fs`, which misestimated `fs` as `104–1514 Hz` and created `5,166–144,767` false-positive gaps (yielding `0` valid feature windows on `bc03a730` and `d6da74f0`).
  - After fixing `load_capture()` to estimate `fs` from `timestamp_us` and use a `0.25 s` minimum gap floor (`min_gap_sec=0.25`): `bc03a730` (44.5 min), `d6da74f0` (28 min), `9a507a1c`, and `3d4f6fef` have **`0` gaps**; `c5a34859` (32.3 min) has **`36` real stalls** (`min = 0.25+ s`, `median = 0.323 s`, `max = 1.067 s`, `total = 14.83 s` / `0.77%` of session, coinciding with `sequence` jumps).

#### 2. Which features actually move reliably between marked states?

Compared `2.0 s` Hann/Welch window medians (`1–45 Hz` bandpassed) across marked ranges in `c5a34859` (`baseline_fit` vs. `deliberate_blinks_and_jaw` vs. unmarked), `bc03a730` (`high_visualization` vs. `llm_like_speech` vs. unmarked), and `d6da74f0` (`Interesting` vs. unmarked):

- **Top 5–6 features showing clear, repeatable separation:**
  1. **Temporal & Frontal RMS (`temporal_rms`, `frontal_rms`)** — strongest artifact/effort discriminator (`baseline_fit` `6.1 / 9.6 µV` vs. `deliberate_blinks_and_jaw` `25.4 / 101.5 µV`; also separates `Interesting` `5.0 / 7.9 µV` vs. unmarked `9.8 / 23.5 µV` in `d6da74f0`).
  2. **Spectral Centroid (`centroid_hz`, `1–45 Hz`)** — shifts cleanly across cognitive/speech/artifact states (`11.6 Hz` during blink/jaw delta surge vs. `16.7 Hz` baseline; `15.4 Hz` during `high_visualization` vs. `19.4 Hz` during `llm_like_speech`; `17.1 Hz` during `Interesting` vs. `6.6 Hz` unmarked in `d6da74f0`).
  3. **Relative Delta (`delta_rel`)** — tracks eye-blink / slow-drift dominance (`0.331` during blinks vs. `0.195` baseline; `0.126` during `Interesting` vs. `0.522` unmarked).
  4. **Relative Beta (`beta_rel`) & Relative Gamma (`gamma_rel`)** — move consistently with active/speech states (`gamma_rel` `0.184` in `high_visualization` vs. `0.301` in `llm_like_speech`; `beta_rel` `0.379` in `Interesting` vs. `0.109` unmarked).
  5. **Beta/Alpha Ratio (`beta_alpha_ratio`)** — amplifies state contrast (`5.43` in `high_visualization` vs. `8.83` in `llm_like_speech`; `5.76` in `Interesting` vs. `1.97` unmarked).
  6. **L/R Frontal Asymmetry (`lr_alpha_asym`, `lr_beta_asym`)** — tracks directional shifts between `AF7` and `AF8` (e.g., `-0.034` in `high_visualization` vs. `-0.157` in `llm_like_speech` vs. `-0.382` unmarked in `bc03a730`), though sensitive to single-channel contact impedance asymmetry (seen on `AF7` in `bc03a730` first 120 s).
- **Caveat on relative alpha (`alpha_rel`):** On these awake/active real captures, resting `alpha_rel` sits lower (`~0.04–0.06`) than in synthetic eyes-closed alpha bursts (`0.95`), so visual mappings should not rely on raw `alpha_rel` alone without per-band scaling or ratios.

#### 3. What window size, hop, and scaling give smooth, bounded, non-jumpy curves?

- **Frequency resolution vs. window length (synthetic 6 / 10 / 20 Hz tones):**
  - `0.25 s` (`Δf = 4.00 Hz`, matching current 64-pt DFT in `features.ts`): **fails** band separation — `baseline_theta_rel = 0.666` with **`29.1%` alpha leakage**, and `alpha_burst_alpha_rel = 0.686`.
  - `1.00 s` (`Δf = 1.00 Hz`): `baseline_theta_rel = 0.920` (`0.6%` leak), `alpha_burst_alpha_rel = 0.953`.
  - `2.00 s` (`Δf = 0.50 Hz`): `baseline_theta_rel = 0.925` (`0.7%` leak), `alpha_burst_alpha_rel = 0.954`; cuts step-to-step jitter roughly in half vs. `1.0 s` (`med|Δrms_drv|` `0.0069 -> 0.0036`, `med|Δalpha_rel|` `0.0197 -> 0.0096` at `hop = 0.25 s`).
  - `4.00 s` (`Δf = 0.25 Hz`): smoothest (`med|Δalpha_rel| = 0.0041`), best as an optional slow-state mode.
- **Recommended Slice 2 baseline parameters (with `1–45 Hz` bandpass):**
  - `window_sec = 2.0 s` (`Δf = 0.5 Hz`, >92% theta / >95% alpha separation, balanced latency vs. smoothness)
  - `hop_sec = 0.25 s` (`4 Hz` update cadence)
  - `v_ref_uv = 40.0 µV` (or `50.0 µV` if un-bandpassed) and `deadband_uv = 1.0 µV`: places clean low-to-moderate resting frontal RMS (`4–35 µV`) comfortably inside **`[0.07 .. 0.85]`** without pegging at `0.0`, while genuine blinks/jaw clenches (`> 41 µV` RMS) approach/hit `1.0` (artifact rejection/compression deferred to Slice 3 `DOE-118`).

---

### Actual Changed Files

- `experiments/eeg-lab/loader.py`:
  - Fixed `load_capture()` to estimate sample rate from `timestamp_us` (with `elapsed_seconds` fallback) and pass `min_gap_sec=0.25` to `detect_gaps()` so BLE packet bursts do not corrupt sample rate or trigger thousands of false gaps.
  - Added gap-honest helpers: `BASELINE_LABEL`, `compute_lr_asymmetry()`, `extract_marker_intervals()` (clamping/filtering to loaded sample bounds), `list_marker_group_labels()`, and `compute_marker_grouped_psd()`.
- `experiments/eeg-lab/notebooks/02_channel_comparison.py` (new):
  - Read-only Marimo notebook defaulting to `Synthetic Ground-Truth`, plotting rolling `AF7` vs. `AF8` alpha/beta asymmetry (`ln(AF8) - ln(AF7)` or normalized difference) with gap omission, plus marker-grouped mean Welch PSD overlay with EEG band shading and inspection tables.
- `experiments/eeg-lab/tests/test_comparison.py` (new):
  - 3 synthetic unit tests covering L/R asymmetry polarity & gap omission, marker interval extraction & grouped PSD separation (`alpha_burst` vs. `baseline (unmarked)`), and BLE bursty `elapsed_seconds` handling via `timestamp_us`.
- `experiments/eeg-lab/README.md`:
  - Added `notebooks/02_channel_comparison.py` to Quick start and Verification commands.
- `docs/plans/2026-12-17--eeg-exploration-lab/guidance/IMPLEMENTER-RESPONSES.md`:
  - Appended this Cycle 001 response.

*Preserved untouched:* `REVIEW-FEEDBACK.md`, `guidance/README.md` (pre-existing reviewer working-tree edits preserved), `backend/`, `frontend/`, root `pyproject.toml`, `uv.lock`, `data/museboard.sqlite`, `recordings/`, and sibling worktrees (`/Users/joshc/develop/museboard`, `/Users/joshc/develop/museboard-doe-83`).

---

### Verification Commands & Actual Results

1. **First run (captured lint failures before fixing):**
   - `uv run --directory experiments/eeg-lab pytest` -> `6 passed in 2.72s`
   - `uv run --directory experiments/eeg-lab ruff check .` -> **FAILED (exit 1)**: 7 errors (`6 × E501` line length > 100 in `loader.py` & `tests/test_comparison.py`, `1 × SIM300` Yoda condition in `notebooks/02_channel_comparison.py`).
2. **Additional edge case caught during real-data read-only smoke check:**
   - Running `compute_marker_grouped_psd()` on a truncated `max_samples=40000` load of `c5a34859` showed markers beyond `t_max` still appeared in `list_marker_group_labels()` with `0` segments. Fixed `extract_marker_intervals()` to keep only intervals overlapping `[t_min, t_max]`.
3. **Final verification run (all green after fixes):**
   - `uv run --directory experiments/eeg-lab pytest` -> **PASS (`6 passed in 2.47s`)**
   - `uv run --directory experiments/eeg-lab ruff check .` -> **PASS (`All checks passed!`)**
   - `uv run --directory experiments/eeg-lab marimo check notebooks/01_eeg_explorer.py notebooks/02_channel_comparison.py` -> **PASS (exit `0`)**
   - `git status -sb` -> **PASS**: only `experiments/eeg-lab/*` + `IMPLEMENTER-RESPONSES.md` (plus pre-existing reviewer edits to `guidance/README.md` and `guidance/REVIEW-FEEDBACK.md`); zero changes to `backend/`, `frontend/`, root `pyproject.toml`, or `uv.lock`.

---

### Skipped Work, Limitations & Remaining Gaps

- **Interactive browser rendering of Marimo UI:** Executed `marimo check` and ran all underlying `loader.py` functions programmatically on both synthetic and read-only local captures, but did not launch a live browser session for manual visual click-through of `01_eeg_explorer.py` / `02_channel_comparison.py`.
- **Notion Technology Evaluation / Research Log sync:** `SLICE-01-EXPLORATION-WORKBOOK.md` mentions recording non-personal aggregate stats in `IMPLEMENTER-RESPONSES.md` and Notion; Notion was not edited in this pass so the reviewer can inspect/verify the numbers first.
- **Excluded per handoff:** Production `backend/` and `frontend/` edits (`DOE-108`, `DOE-116`, `DOE-117`, `DOE-120` — Slice 2), MNE epoching/autoreject (Slice 3), Butterchurn replacement (Slice 4 ADR gate), physical headband runs (`DOE-103`), and Git commits/pushes.

### User Decisions Needed

- None for Slice 1. Ready for independent reviewer inspection, Cycle 002 review, and (if Slice 1 is accepted) the Slice 2 handoff.

---

## 2026-12-18T13:12:00-06:00 — Response to Cycle 002 — DOE-108, DOE-116, DOE-117, DOE-120

**Responds to:** `## 2026-12-18T12:50:00-06:00 — Cycle 002 — Slice 1 Independent Review (DOE-113, DOE-119) & Slice 2 Kickoff`  
**Authority used:** Isolated branch `DOE-119/implement_isolated_eeg_exploration_lab` implementation in `/Users/joshc/develop/museboard-eeg-lab` (`UD-01`–`UD-04`).  
**Note:** Per-ID statuses below are implementer author claims, not reviewer closure.

### Per-ID Status

| ID | Author status | Summary of work & evidence |
| --- | --- | --- |
| `DOE-108` | `addressed` (on this branch; `doe_104` `features.ts` excluded by isolation) | Audited `backend/` and `frontend/src/` on `DOE-119/implement_isolated_eeg_exploration_lab`: confirmed **zero** local 64-sample `4 Hz` DFT (`features.ts`) exists on this branch — all frontend spectral plugins (`psd-bands.ts`, `spectrogram.ts`, `dual-delta.ts`) consume backend `welch_psd`. Upgraded default `WelchParams` (`backend/visualization/transforms/welch_psd.py`) and both frontend spectral plugin defaults (`psd-bands.ts`, `spectrogram-config.ts`) from `256/32` (`1.0 s`) to Slice 1's empirically validated `512/64` (`2.0 s` / `0.5 Hz` bins, `0.25 s` hop) while preserving shared-subscription equality and `activity_summary_v1`'s `1024`-sample (`4.0 s` / `0.25 Hz` bins) offline review contract. |
| `DOE-116` | `addressed` | Defined `CANONICAL_EEG_BANDS_HZ` (`delta: 1–4`, `theta: 4–8`, `alpha: 8–13`, `beta: 13–30`, `gamma: 30–45 Hz`) as the single backend source of truth in `backend/analysis/models.py`, aliased `BAND_EDGES_HZ = CANONICAL_EEG_BANDS_HZ` in `backend/visualization/transforms/welch_psd.py`, updated `experiments/eeg-lab/loader.py` (`alpha: (8.0, 12.0) -> (8.0, 13.0)` closing the 12–13 Hz hole, and `window="hann_periodic", scaling="density"` matching backend SciPy Welch), and synced `BAND_LABELS` in `frontend/src/visualization/plugins/scientific/psd-bands.ts`. |
| `DOE-117` | `addressed` | Verified and tested explicit `VC-02` validity semantics across all three spectral paths (`backend/analysis/spectral.py`, `backend/visualization/transforms/welch_psd.py`, `experiments/eeg-lab/loader.py`): missing gaps emit `status="gapped"` / exclude gap-spanning windows with zero fabricated zeros or phantom power; constant valid input (`42.0 µV`) emits `status="flat"` / bounded zero power with zero `NaN`/crash; noisy valid input preserves measured variance. Added explicit constant-window and non-finite guards in `loader.compute_window_features()`. |
| `DOE-120` | `addressed` | Added deterministic synthetic unit & parity test suites in `backend/tests/visualization/test_spectral_parity_and_gaps.py` (6 tests) and `experiments/eeg-lab/tests/test_parity.py` (6 tests) proving `>90%` band separation on `6 / 10 / 20 Hz` tones, cross-mode parity (`<= 1e-4` at matched `4.0 s` window, `<= 0.02` comparing `4.0 s` batch vs. `2.0 s` streaming, `<= 1e-6` between `loader.py` and backend `hann_periodic` Welch), AST-verified band-edge parity across `backend/` and `experiments/eeg-lab/loader.py`, and gap/constant/noisy semantics. |

---

### Spectral Path Audit: This Branch vs. `doe_104` (`DOE-108`)

- **On `DOE-119/implement_isolated_eeg_exploration_lab` (this branch):**
  - `backend/analysis/spectral.py` + `models.py` (`activity_summary_v1`): `1024`-sample (`4.0 s`, `Δf = 0.25 Hz`) Hann-periodic Welch, `512`-sample (`2.0 s`) hop, `ALPHA_BAND_HZ = (8, 13)`, `NORMALIZATION_BAND_HZ = (1, 40)` (versioned `Review` schema preserved intact).
  - `backend/visualization/transforms/welch_psd.py` (`welch_psd@1.0.0`): now defaults to `512`-sample (`2.0 s`, `Δf = 0.5 Hz`) Hann-periodic Welch, `64`-sample (`0.25 s`) hop, importing `CANONICAL_EEG_BANDS_HZ` (`1–45 Hz`).
  - `experiments/eeg-lab/loader.py`: defaults to `window_sec = 2.0` (`Δf = 0.5 Hz`), `hop_sec = 0.25`, `v_ref_uv = 40.0`, `deadband_uv = 1.0`, `window="hann_periodic"`, `scaling="density"`, and identical `EEG_BANDS_HZ` (`1–45 Hz`).
  - `frontend/src/visualization/plugins/scientific/`: **no local 64-sample DFT (`features.ts`) exists on this branch**; `psd-bands.ts`, `spectrogram.ts`, and `dual-delta.ts` consume backend `welch_psd` frames. Both `psd-bands.ts` and `spectrogram-config.ts` now share the `512 / 64` default so opening both panes reuses one Welch subscription.
- **On `doe_104` (`/Users/joshc/develop/museboard-doe-83`, intentionally untouched per `UD-04`):**
  - The 64-sample (`0.25 s`, `4 Hz` bin) local DFT in `features.ts` lives solely on `doe_104`. Slice 1 proved `0.25 s` (`4 Hz` bins) leaks `29.1%` of `6 Hz` theta into alpha; when `doe_104` is later reconciled/merged, its `features.ts` should be replaced by or aligned to the `2.0 s` (`512`-sample, `0.5 Hz` bin) Hann-periodic Welch path validated here.

---

### Actual Changed Files (Slice 2)

- `backend/analysis/models.py`: Added `CANONICAL_EEG_BANDS_HZ` (`1–45 Hz` canonical 5-band dictionary) while preserving `activity_summary_v1` schema literals.
- `backend/visualization/transforms/welch_psd.py`: Imported `CANONICAL_EEG_BANDS_HZ` as `BAND_EDGES_HZ` and updated `WelchParams` defaults to `window_samples=512`, `hop_samples=64`.
- `backend/tests/visualization/test_c24_phase5_remediations.py`: Passed explicit `WelchParams(window_samples=256, hop_samples=32)` in the 256-sample baseline comparison helper (line 116) so that test's explicit 256-sample loop stays decoupled from the new `512`-sample default.
- `backend/tests/visualization/test_spectral_parity_and_gaps.py` (new): 6 synthetic tests covering canonical band-edge parity across `backend/` and `loader.py`, `>90%` `6 / 10 / 20 Hz` tone separation, batch-vs-streaming cross-mode parity, and gap/constant/noisy semantics.
- `experiments/eeg-lab/loader.py`: Reconciled `EEG_BANDS_HZ["alpha"]` to `(8.0, 13.0)`, aligned `welch(..., window="hann_periodic", scaling="density")`, updated `compute_window_features()` defaults to `v_ref_uv=40.0, deadband_uv=1.0`, and added explicit constant/non-finite window guards.
- `experiments/eeg-lab/tests/test_parity.py` (new): 6 synthetic tests verifying canonical `1–45 Hz` band edges, `>90%` `6 / 10 / 20 Hz` separation, exact `hann_periodic` Welch parity with backend (`<= 1e-6`), and gap/constant/noisy semantics in `loader.py`.
- `frontend/src/visualization/plugins/scientific/psd-bands.ts`: Updated `BAND_LABELS` (`Delta (1–4 Hz)`, `Gamma (30–45 Hz)`) and `DEFAULT_PSD_CONFIG` (`windowSamples: "512"`, `hopSamples: "64"`).
- `frontend/src/visualization/plugins/scientific/spectrogram-config.ts`: Updated `DEFAULT_SPEC_CONFIG` (`windowSamples: "512"`, `hopSamples: "64"`) to preserve shared default Welch subscriptions with `psd-bands.ts`.
- `frontend/src/visualization/components/Phase3Plugins.test.ts` & `frontend/src/visualization/plugins/scientific/spectrogram-gl.test.ts`: Updated expected band labels (`Delta (1–4 Hz)`, `Gamma (30–45 Hz)`) and default `windowSamples` (`"512"`).
- `docs/plans/2026-12-17--eeg-exploration-lab/guidance/IMPLEMENTER-RESPONSES.md`: Appended this Cycle 002 response.

*Preserved untouched:* `REVIEW-FEEDBACK.md`, `guidance/README.md`, `guidance/approach_idea.md`, `guidance/discussion/`, `guidance/slice_02_with_ai/`, `guidance/slice_03_hand_on/`, root `pyproject.toml`, `uv.lock`, `?mode=ro` SQLite handling, DOE-96 inactivity/binding tests, and sibling worktrees (`/Users/joshc/develop/museboard`, `/Users/joshc/develop/museboard-doe-83`).

---

### Verification Commands & Actual Results

1. **Intermediate failures caught and fixed during Slice 2 (retained for traceability):**
   - Initial `uv run --directory experiments/eeg-lab ruff check .`: 2 `E501` line-length errors in `loader.py` (wrapped and fixed).
   - Initial `uv run ruff check` on backend files: 15 line-length (`>88`) errors in `models.py`, `welch_psd.py`, and `test_spectral_parity_and_gaps.py` (wrapped and fixed).
   - Initial `test_spectral_parity_and_gaps.py` run: Pydantic validation errors in new test fixture helpers (`list` vs `tuple` for `EegEvent`, missing `label` on `ChannelMeta` and `provenance` on `TimeSeriesFrame`; fixed).
   - Initial `npm run check:all`:
     - `uv run ruff format --check` flagged 1 formatting diff in `experiments/eeg-lab/loader.py` (formatted via `uv run ruff format experiments/eeg-lab/loader.py`).
     - `vitest` passed 229/230 tests and caught `Phase3Plugins.test.ts:279` (`spectrogramPlugin.defaultConfig()` vs `psdBandsPlugin.defaultConfig()` shared Welch subscription mismatch when only `psd-bands.ts` was updated to `512/64`; resolved by aligning `spectrogram-config.ts` to `512/64` too).
2. **Final green verification runs:**
   - `npm run check:python` (`uv run ruff format --check && uv run ruff check && pyright`) -> **PASS (`113 files already formatted`, `All checks passed!`, `0 errors, 0 warnings, 0 informations`)**.
   - `npm run test:python` (`uv run pytest`, full backend suite + coverage gate >=80%) -> **PASS** (within `npm run check:all` before the frontend-only `spectrogram-config.ts` fix; zero backend files changed after that pass).
   - `npm run check:frontend` (`prettier --check && eslint && tsc`) -> **PASS**.
   - `npm run test:frontend` (`vitest run --root frontend --coverage`) -> **PASS (`51 passed (51)` files, `230 passed (230)` tests)**.
   - `uv run --directory experiments/eeg-lab pytest` -> **PASS (`12 passed in 2.61s`)**.
   - `uv run --directory experiments/eeg-lab ruff check .` -> **PASS (`All checks passed!`)**.
   - `uv run --directory experiments/eeg-lab marimo check notebooks/01_eeg_explorer.py notebooks/02_channel_comparison.py` -> **PASS (exit `0`)**.
   - `git status -sb` -> **PASS**: only authorized Slice 1/Slice 2 files plus reviewer-owned `guidance/` files; root `pyproject.toml`, `uv.lock`, and sibling worktrees untouched.

---

### Skipped Work, Limitations & Remaining Gaps

- **Playwright E2E (`npm run e2e`):** Not run in this Slice 2 pass (unit/integration `check:all` + lab checks covered all modified DSP and frontend config/label paths).
- **Sibling branch `doe_104` (`features.ts`):** Intentionally untouched per `UD-04` worktree isolation; documented above for later branch reconciliation.
- **Excluded per handoff:** Slice 3 (`DOE-118`, `slice_03_hand_on/`, `03_mne_epoching_and_artifacts.py` — reserved for Josh's hands-on session), Slice 4 Butterchurn/WebGL2 ADR gate, physical headband runs (`DOE-103`), and Git commits/pushes.

### User Decisions Needed

- None for Slice 2. Ready for independent reviewer Cycle 003 verification and confirmation that the working tree is clean for Josh's hands-on Slice 3 (`slice_03_hand_on/`).
