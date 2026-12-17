# Slice 1 Workbook — Empirical EEG Exploration & Channel Comparison (`DOE-113`, `DOE-119`)

**Goal of Slice 1:** Spend one focused, interactive session in Marimo answering three concrete data questions on real Muse S Athena recordings (read-only), then add a clean second notebook (`02_channel_comparison.py`) for L/R asymmetry and marker-grouped PSDs.

---

## Step 1 — Launch the Lab Against Local Recordings (Read-Only)

```bash
cd /Users/joshc/develop/museboard-eeg-lab
MUSEBOARD_DATA_ROOT=/Users/joshc/develop/museboard \
  uv run --directory experiments/eeg-lab marimo edit notebooks/01_eeg_explorer.py
```

1. Confirm the default **Synthetic Ground-Truth** capture renders cleanly:
   - Waveform shows the 10 Hz alpha burst (`6–12 s`), red shaded gap (`12–13.5 s`), and markers.
   - Welch PSD peaks sharply at `10 Hz` (alpha) and `20 Hz` (beta).
   - Candidate visual drivers omit windows spanning the `12–13.5 s` gap.
2. Switch the dropdown to 2–3 real saved captures (never export or commit raw EEG rows).

---

## Step 2 — Answer the 3 Concrete Data Questions

Record **non-personal aggregate answers** (numbers, percentiles, observations — zero raw EEG samples) in your `IMPLEMENTER-RESPONSES.md` entry and Notion:

1. **What do actual Muse S Athena signals look like?**
   - Typical resting µV amplitude range (p5 / p50 / p95) on `AF7`, `AF8`, `TP9`, `TP10`.
   - Magnitude of DC drift (toggle bandpass `1–45 Hz` off vs. on).
   - Typical peak µV of eye blinks (`AF7`/`AF8`) and jaw clenches (`TP9`/`TP10`).
   - Frequency and duration of detected sample gaps (`Detected Gaps` table).
2. **Which features actually move reliably between marked states?**
   - Compare marked intervals (e.g., eyes-closed vs. eyes-open or labeled activity ranges).
   - Inspect **RMS**, **absolute/relative band power** (`delta`/`theta`/`alpha`/`beta`/`gamma`), **alpha/theta & beta/alpha ratios**, **L/R delta (`AF7` vs. `AF8`)**, and **spectral centroid**.
   - Identify the top 4–6 features that show clear, repeatable separation rather than noise.
3. **What window size, hop, and scaling give smooth, bounded, non-jumpy curves?**
   - Test `window_sec` = `1.0 s` (`1.0 Hz` bins), `2.0 s` (`0.5 Hz` bins), and `4.0 s` (`0.25 Hz` bins) — compare responsiveness vs. frequency resolution (note how `0.25 s` / `4 Hz` bins smears theta/alpha!).
   - Tune `hop_sec`, `v_ref_uv`, and `deadband_uv` so normal resting activity sits comfortably in `[0.05..0.85]` without pegging at `0.0` or saturating at `1.0`.

---

## Step 3 — Build `experiments/eeg-lab/notebooks/02_channel_comparison.py`

Add a small, clean second Marimo notebook reusing `loader.py` that plots:
1. **Left vs. Right frontal comparison (`AF7` vs. `AF8`)** — rolling alpha/beta asymmetry (`log(AF8) - log(AF7)` or normalized difference) with gap omission.
2. **Marker-grouped Welch PSD overlay** — overlay mean PSD curves for two selected marker labels (e.g., `alpha_burst` vs. baseline on the synthetic default capture, and any two range labels on real captures).
3. **Synthetic unit tests** in `experiments/eeg-lab/tests/test_loader.py` (or `test_comparison.py`) verifying any new helper functions in `loader.py`.

---

## Step 4 — Verify & Hand Off

Run all three checks and attach exact outputs to [IMPLEMENTER-RESPONSES.md](IMPLEMENTER-RESPONSES.md):

```bash
uv run --directory experiments/eeg-lab pytest
uv run --directory experiments/eeg-lab ruff check .
uv run --directory experiments/eeg-lab marimo check notebooks/01_eeg_explorer.py notebooks/02_channel_comparison.py
```

Confirm `git status -sb` shows **zero** changes to `backend/`, `frontend/`, root `pyproject.toml`, `uv.lock`, or any personal EEG files.
