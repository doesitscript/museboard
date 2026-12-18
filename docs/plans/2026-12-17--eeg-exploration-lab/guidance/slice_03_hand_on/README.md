# Slice 3 (`hand_on`) — Hands-On Python + MNE-Python & Marimo Lab (`DOE-118`)

**Linear Issue:** `DOE-118` (real, tracked work item on branch `DOE-119/implement_isolated_eeg_exploration_lab`)  
**Owner:** You (Josh), with step-by-step coaching from your AI guide  
**Deliverable you build:** `experiments/eeg-lab/notebooks/03_mne_epoching_and_artifacts.py` + your observations for `DOE-118`  
**When to start:** Ready now — Slice 1 (`DOE-113`, `DOE-119`) and Slice 2 (`DOE-108`, `DOE-116`, `DOE-117`, `DOE-120`) are both accepted and checkpointed on this branch.

---

## How to Start or Resume This Walkthrough (If You Forget)

In any fresh chat, just say:
> *"Read `/Users/joshc/develop/museboard-eeg-lab/docs/plans/2026-12-17--eeg-exploration-lab/guidance/slice_03_hand_on/README.md` and walk me through the 5-minute Marimo warm-up and Task 3A (`Load, inspect, and filter an MNE RawArray`) one cell at a time so I can type and run the Python myself."*

For all test/lint commands, see [../verification_cmd_notes.md](../verification_cmd_notes.md).

---

## Why this is your hands-on practice slice

You already have a working read-only capture loader (`experiments/eeg-lab/loader.py`) with `to_mne_raw()` built in Slice 1 — so you don't waste time on SQLite or BLE packet boilerplate. Instead, you get to practice **real Python, NumPy, MNE-Python, and Marimo** on the exact capabilities you wanted to learn:

- Battle-tested EEG filtering (`raw.copy().filter(...)`)
- MNE PSDs & time-frequency spectrograms (`raw.compute_psd(...)`)
- Marker-based epoching (`mne.events_from_annotations(...)` + `mne.Epochs(...)`) with automatic `BAD_gap` exclusion
- Artifact checks (peak-to-peak amplitude thresholds & `autoreject` on 4-channel Muse data)

---

## Before you write code — 5-minute warm-up

Launch the existing starter notebook to see Marimo's reactive sliders in action on both synthetic data and your saved local captures (read-only):

```bash
cd /Users/joshc/develop/museboard-eeg-lab
MUSEBOARD_DATA_ROOT=/Users/joshc/develop/museboard \
  uv run --directory experiments/eeg-lab marimo edit notebooks/01_eeg_explorer.py
```

Try toggling `Bandpass filter (1–45 Hz)`, dragging `Welch window (sec)` from `0.25 s` to `2.0 s`, and switching from `Synthetic Ground-Truth` to a saved capture.

---

## Your 4 Bite-Sized Hands-On Tasks (~15–25 min each)

Work through these one at a time in your new notebook `experiments/eeg-lab/notebooks/03_mne_epoching_and_artifacts.py`. Ask your AI coach to walk you through each cell, explain the Python idioms, and review your code before moving to the next step.

### Task 3A — Load, inspect, and filter an MNE `RawArray`
- **What you write:** Call `raw = loader.to_mne_raw(capture)` on the synthetic capture (default) and inspect `raw.info`, `raw.ch_names`, `raw.annotations`, and `raw.copy().filter(1.0, 45.0)`.
- **Python / MNE skills practiced:** Object attributes, `.copy()` immutability (why you don't mutate `raw` in place in a reactive notebook), units (`µV` vs. MNE's SI `Volts`), and seeing how `BAD_gap` annotations protect gaps.

### Task 3B — Battle-tested MNE PSD & Spectrogram
- **What you write:** Compute `psd = raw_filt.compute_psd(method="welch", fmin=1.0, fmax=45.0)` and extract `(data, freqs) = psd.get_data(return_freqs=True)` to plot in Plotly, plus a time-frequency spectrogram.
- **Python / MNE skills practiced:** Tuple unpacking, NumPy array shapes `(n_channels, n_freqs)`, unit conversion back to `µV²/Hz` (`* 1e12`), and comparing 3 lines of MNE against hand-rolled SciPy.

### Task 3C — Epoching around your own markers (with `BAD_gap` omission)
- **What you write:** Turn annotations into fixed-length chunks using `events, event_id = mne.events_from_annotations(raw_filt, chunk_duration=2.0)` and build `epochs = mne.Epochs(raw_filt, events, event_id, tmin=0.0, tmax=2.0, baseline=None, reject_by_annotation=True, preload=True)`.
- **Python / MNE skills practiced:** Python dicts (`event_id`), inspecting `epochs.drop_log` to verify that any epoch touching `BAD_gap` was dropped automatically, and comparing `alpha_burst` vs. baseline (synthetic) or `baseline_fit` vs. `deliberate_blinks_and_jaw` (real capture).

### Task 3D — Artifact checks (amplitude threshold & `autoreject`)
- **What you write:** Add a Marimo slider for a peak-to-peak rejection threshold (e.g., `100–400 µV`, passed as `reject={"eeg": thresh_uv * 1e-6}`), plot how many epochs survive vs. get rejected on real blink/jaw segments, and test `autoreject.get_rejection_threshold(epochs)` (noting the 4-channel Muse caveat: global threshold is much safer than per-channel interpolation with only 4 electrodes).
- **Python / MNE skills practiced:** Interactive Marimo UI controls (`mo.ui.slider`), boolean masks / summary DataFrames, and translating visual observations into concrete threshold numbers for `DOE-118`.

---

## Guardrails & Verification Checklist

- **Always read-only:** Never write to `data/museboard.sqlite` or `recordings/`. Default notebook source stays `Synthetic Ground-Truth`.
- **No raw personal EEG in Git:** Commit only code, synthetic fixtures, and non-personal aggregate observations (e.g., "% epochs rejected at 150 µV").
- **Check your notebook when done:**
  ```bash
  uv run --directory experiments/eeg-lab ruff check .
  uv run --directory experiments/eeg-lab marimo check notebooks/03_mne_epoching_and_artifacts.py
  uv run --directory experiments/eeg-lab pytest
  ```
