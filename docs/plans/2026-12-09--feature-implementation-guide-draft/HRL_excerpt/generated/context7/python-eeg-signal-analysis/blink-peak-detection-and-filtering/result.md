---
title: "Blink & Spike Detection Algorithm Foundations (NumPy, SciPy, MNE-Python)"
technology: python-eeg-signal-analysis
document_type: generated-context7
status: reviewed
authority: generated
source_type: context7
context7_library_id: "/scipy/scipy/v1.18.1"
source_version: "scipy 1.18.1 / numpy 2.5.5 / mne 1.13.2"
retrieved_at: "2026-12-09"
last_reviewed_at: "2026-12-09"
topic: "NumPy vector primitives, SciPy find_peaks/butter/sosfiltfilt/MAD, and MNE-Python EOG blink detection reference"
tags:
  - numpy
  - scipy
  - mne-python
  - blink-detection
  - peak-finding
  - signal-processing
  - context7
---

# Retrieval Objective

Gather verified API references, parameter semantics, and runnable examples for the signal-processing primitives used in MuseBoard's blink-sync detector (`backend/visualization/sync_anchors.py`) and relevant to implementing `BlinkSpikeCandidates.run` (`backend/analysis/spike_candidates.py`).

# Selected Libraries

- `/scipy/scipy/v1.18.1` (exact match to MuseBoard `scipy==1.18.1`, commit `e4e854eaa8f1`)
- `/numpy/numpy/v2.5.4` & `/websites/numpy_doc` (MuseBoard pins `numpy==2.5.5`)
- `/mne-tools/mne-python/v1.13.2` (commit `bf67729b8058`; **research reference only — MNE is NOT installed in MuseBoard**)

# Retrieved Documentation

## 1. NumPy Array, Finiteness, and Robust Baseline Primitives

From `/websites/numpy_doc` (`numpy.asarray`, `numpy.isfinite`, `numpy.median`) and `/numpy/numpy/v2.5.4`:

- **`np.asarray(a, dtype=None, order=None, *, device=None, copy=None, like=None)`**
  - Converts sequences/array-likes to an `ndarray`. Does **not** copy if `a` is already an `ndarray` with matching `dtype` and memory layout (`copy=None`).
  - Used in `sync_anchors.py`: `arr = np.asarray(frontal, dtype=np.float64)`.
- **`np.isfinite(x)`**
  - Element-wise IEEE 754 check returning `True` where `x` is finite (not `NaN`, `+inf`, or `-inf`).
  - Essential before DSP math because one `NaN` poisons `np.median`, `sosfiltfilt`, and peak comparisons.
- **Boolean masking (`x[~np.isnan(x)]`, `a[a >= 5]`)**
  - A boolean array of matching shape selects elements into a 1D filtered array without explicit Python loops.
- **`np.median(a, axis=None, out=None, overwrite_input=False, keepdims=False)`**
  - Computes the median along `axis` (or flattened array when `axis=None`). Returns `np.float64` for integer or smaller-float inputs.
  - Why blink detectors prefer `np.median` over `np.mean`: large blink deflections pull the mean upward, whereas the median tracks the resting EEG baseline cleanly.
- **`np.abs(x)`**
  - Element-wise magnitude, turning both positive and negative blink deflections (`arr - baseline`) into positive amplitudes.

```python
import numpy as np

raw = np.asarray([2.0, -3.0, np.nan, 180.0, -175.0, 1.0], dtype=np.float64)
clean = raw[np.isfinite(raw)]
baseline = float(np.median(clean))
mag = np.abs(clean - baseline)
```

## 2. SciPy Peak Detection (`scipy.signal.find_peaks`)

From `/scipy/scipy/v1.18.1` (`doc/source/release/1.1.0-notes.rst`, `1.2.0-notes.rst`, `scipy/signal/_peak_finding.py`) and verified against MuseBoard's installed `scipy==1.18.1` docstring:

```python
scipy.signal.find_peaks(
    x,
    height=None,
    threshold=None,
    distance=None,
    prominence=None,
    width=None,
    wlen=None,
    rel_height=0.5,
    plateau_size=None,
)
```

Key parameters for EEG blink/spike work:

- `height`: minimum (or `(min, max)`) absolute peak amplitude — e.g. `height=75.0` (µV).
- `distance`: minimum horizontal spacing **in samples** (`>= 1`). Smaller peaks are removed first until all remaining peaks are separated by at least `distance` samples (e.g., `int(0.25 * 256)` = `64` samples for a `0.25 s` refractory period at `256 Hz`).
- `prominence`: minimum vertical drop from the peak to the surrounding baseline/valleys — filters out tiny ripples riding on top of slow drift.
- `width`: minimum/maximum peak width in samples at `rel_height` (useful for rejecting single-sample electrical glitches vs. ~100–400 ms physiological blinks).
- `threshold`: minimum vertical step between a peak and its immediate neighbors (`x[i] - x[i-1]` and `x[i] - x[i+1]`).
- `plateau_size`: handles flat-topped saturated peaks (added in SciPy 1.2.0; unexpected property values emit `PeakPropertyWarning` instead of raising).

**How this compares to `sync_anchors.py` (`_find_peaks`):**
- `sync_anchors.py` implements an explicit, zero-hidden-magic loop over `mag = np.abs(arr - np.median(arr))`:
  1. `amp >= threshold_uv` (default `75.0`)
  2. `amp >= mag[idx - 1]` and `amp > mag[idx + 1]`
  3. Refractory check in seconds (`t_sec - last_time < min_distance_sec`, default `0.25 s`), replacing the prior candidate if strictly taller.
- Note: `scipy.signal.find_peaks(..., distance=...)` assumes uniform sample spacing (samples), whereas `sync_anchors.py` checks `elapsed[idx]` timestamps directly so irregular/gapped captures still respect `min_distance_sec`.

```python
import numpy as np
from scipy.signal import find_peaks

fs = 256.0
t = np.arange(int(5.0 * fs), dtype=np.float64) / fs
signal = 180.0 * np.exp(-0.5 * ((t - 1.5) / 0.03) ** 2)
mag = np.abs(signal - np.median(signal))

peak_indices, props = find_peaks(
    mag,
    height=75.0,
    distance=int(0.25 * fs),
    prominence=40.0,
)
# peak_indices -> array([384]), props["peak_heights"], props["prominences"]
```

## 3. SciPy Zero-Phase Filtering & Robust Scale (`butter`, `sosfiltfilt`, `median_abs_deviation`)

From `/scipy/scipy/v1.18.1` (`release/0.16.0-notes.rst`, `release/0.18.0-notes.rst`, `release/1.5.0-notes.rst`, `release/1.17.0-notes.rst`, `tutorial/signal.rst`) and verified against installed `scipy==1.18.1` docstrings:

- **`scipy.signal.butter(N, Wn, btype='low', analog=False, output='ba', fs=None)`**
  - Designs an `N`-th order Butterworth filter. For `'bandpass'`, `Wn` is a length-2 sequence `[low_hz, high_hz]` in Hz when `fs` is passed, and the resulting SOS matrix order is `2 * N`.
  - **Prefer `output='sos'`** (second-order sections) over `'ba'` for numerical stability on low-frequency EEG passbands (e.g., `1–10 Hz` at `fs=256 Hz`).
- **`scipy.signal.sosfiltfilt(sos, x, axis=-1, padtype='odd', padlen=None)`**
  - Applies forward-backward zero-phase filtering so blink peak timestamps do **not** shift in time (unlike single-pass causal `sosfilt`).
  - Edge constraint: `padlen` must be `< x.shape[axis] - 1` (short captures or short continuous segments must be long enough or skip filtering).
- **`scipy.stats.median_abs_deviation(x, axis=0, center=None, scale=1.0, nan_policy='propagate', *, keepdims=False)`**
  - Robust measure of spread (`median(|x - median(x)|)`). Replaces deprecated `median_absolute_deviation` (deprecated in SciPy 1.5.0; `keepdims` added in 1.17.0).
  - Pass `scale='normal'` (divides by ~`0.67449`) to estimate standard deviation robustly without being skewed by the blinks themselves — useful for adaptive thresholds (`k * mad`).

```python
from scipy.signal import butter, sosfiltfilt
from scipy.stats import median_abs_deviation
import numpy as np

fs = 256.0
sos = butter(4, [1.0, 10.0], btype="bandpass", output="sos", fs=fs)
# On a continuous segment x with len(x) > padlen:
# filtered = sosfiltfilt(sos, x)
# robust_sigma = median_abs_deviation(filtered, scale="normal")
```

## 4. MNE-Python EOG / Blink Detection Reference (Not Installed in MuseBoard)

From `/mne-tools/mne-python/v1.13.2` (`mne/preprocessing/eog.py`, `mne/preprocessing/_peak_finder.py`, `doc/changes/v0.18.rst`, `doc/changes/v1.13.rst`):

- **`mne.preprocessing.eog.find_eog_events` & `mne.preprocessing.peak_finder`**:
  - MNE's EEG blink detector (`_find_eog_events` in `mne/preprocessing/eog.py`) bandpass-filters frontal EEG/EOG data and calls `peak_finder(filteog[n_samples_start:], thresh, extrema=1)` (or `extrema=-1` depending on polarity).
  - `peak_finder(x0, thresh=None, extrema=1, verbose=None)` was promoted to `from mne.preprocessing import peak_finder` in MNE v0.18.
- **Disambiguation (`eyetracking.find_blinks`):**
  - MNE v1.13 added `mne.preprocessing.eyetracking.find_blinks`, which detects **pupil dropouts in eye-tracking channels**, not EEG blink potentials.

## 5. CLI & Online Documentation Lookup Table

Run CLI commands from `/Users/joshc/develop/museboard-doe-83`:

| Topic | CLI Command | Official Online Documentation |
| --- | --- | --- |
| `np.asarray` | `uv run python -m pydoc numpy.asarray` | https://numpy.org/doc/stable/reference/generated/numpy.asarray.html |
| `np.median` | `uv run python -m pydoc numpy.median` | https://numpy.org/doc/stable/reference/generated/numpy.median.html |
| `np.isfinite` | `uv run python -m pydoc numpy.isfinite` | https://numpy.org/doc/stable/reference/generated/numpy.isfinite.html |
| `scipy.signal.find_peaks` | `uv run python -m pydoc scipy.signal.find_peaks` | https://docs.scipy.org/doc/scipy/reference/generated/scipy.signal.find_peaks.html |
| `scipy.signal.butter` | `uv run python -m pydoc scipy.signal.butter` | https://docs.scipy.org/doc/scipy/reference/generated/scipy.signal.butter.html |
| `scipy.signal.sosfiltfilt` | `uv run python -m pydoc scipy.signal.sosfiltfilt` | https://docs.scipy.org/doc/scipy/reference/generated/scipy.signal.sosfiltfilt.html |
| `scipy.stats.median_abs_deviation` | `uv run python -m pydoc scipy.stats.median_abs_deviation` | https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.median_abs_deviation.html |
| MNE `find_eog_events` / `peak_finder` | `docker run --rm -e HOME=/tmp/context7-cli node:22-alpine sh -lc 'npm i -g --silent ctx7 >/dev/null 2>&1 && ctx7 docs /mne-tools/mne-python/v1.13.2 "find_eog_events peak_finder"'` | https://mne.tools/stable/generated/mne.preprocessing.find_eog_events.html |
