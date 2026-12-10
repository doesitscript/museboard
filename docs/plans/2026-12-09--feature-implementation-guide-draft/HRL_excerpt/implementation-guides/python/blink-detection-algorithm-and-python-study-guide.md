---
title: "Blink Detection Algorithm & Python 3.12 Study Guide (MuseBoard)"
technology: python-eeg-signal-analysis
document_type: implementation-guide
status: reviewed
authority: internal
source_type: mixed
retrieved_at: "2026-12-09"
last_reviewed_at: "2026-12-09"
applies_to:
  - python
  - numpy
  - scipy
  - pydantic
  - museboard
related:
  - vendor/python-eeg-signal-analysis/SOURCE.md
  - generated/context7/python-eeg-signal-analysis/blink-peak-detection-and-filtering/result.md
  - generated/context7/python-eeg-signal-analysis/python312-and-pydantic-v2-patterns/result.md
  - implementation-guides/python/lab-style-guide.md
  - implementation-guides/python/enhanced-interactive-repl.md
tags:
  - python
  - numpy
  - scipy
  - pydantic
  - eeg
  - blink-detection
  - study-guide
  - museboard
---

# Blink Detection Algorithm & Python 3.12 Study Guide (MuseBoard)

Grouped study guide for reviewing MuseBoard's blink-identification pipeline (`backend/visualization/sync_anchors.py`), the user-owned stored-session spike-detector entry point (`backend/analysis/spike_candidates.py`), and the Python 3.12 / Pydantic v2 patterns that tie them together.

## Library topic check — Blink detection algorithm & Python 3.12/Pydantic v2 patterns

Exists:
- `vendor/python-eeg-signal-analysis/SOURCE.md` — provenance for NumPy, SciPy, MNE-Python, CPython 3.12, and Pydantic v2
- `generated/context7/python-eeg-signal-analysis/blink-peak-detection-and-filtering/` — Context7 + pinned SciPy 1.18.1 / NumPy 2.5.5 / MNE 1.13.2 pack
- `generated/context7/python-eeg-signal-analysis/python312-and-pydantic-v2-patterns/` — Context7 CPython 3.12 / Pydantic v2.14 pack
- `implementation-guides/python/lab-style-guide.md` & `enhanced-interactive-repl.md` — lab Python & REPL conventions

Missing:
- None for offline study; MNE-Python is intentionally NOT installed in MuseBoard (documented as conceptual reference only).

Research Needed (precise):
- none blocking study/review (physical MS-03 validation gates `N13`, `N14`, `N17` remain separate hardware tasks in MuseBoard).

Context7: ran Docker `ctx7` CLI resolve+docs (`node:22-alpine`) + verified local pinned `.venv` docstrings (`python 3.12.12`, `numpy==2.5.5`, `scipy==1.18.1`, `pydantic==2.14.4`).

## Source Decisions

| Need | Preferred | Selected | Why |
| --- | --- | --- | --- |
| Peak finding, filtering & MAD docs | Context7 `/scipy/scipy/v1.18.1` + local docstrings | Mixed (Docker `ctx7` + `pydoc`) | Context7 `docs` surfaced release/tutorial snippets; `ctx7 code` + local `scipy==1.18.1` supplied exact parameter tables |
| NumPy array & masking docs | Context7 `/websites/numpy_doc` | Context7 + `pydoc` | Exact signatures and doctests for `asarray`, `isfinite`, `median` |
| Python 3.12 & Pydantic v2 idioms | Context7 `/python/cpython/v3.12.16` & `/pydantic/pydantic/v2.14.1` | Context7 + `pydoc` | Exact match to MuseBoard's `3.12.12` and `2.14.4` runtime |
| EOG blink-detection reference | Context7 `/mne-tools/mne-python/v1.13.2` | Context7 (reference only) | Shows bandpass + `peak_finder` workflow without adding MNE as a MuseBoard dependency |

---

## 1. How MuseBoard's Files Fit Together

| MuseBoard File | Role | What to Review Inside |
| --- | --- | --- |
| `backend/visualization/sync_anchors.py` | **Implemented** off-loop `AF7`+`AF8` blink-sync detector | `_extract_frontal_series`, `_find_peaks`, `_group_triple_blinks`, `compute_sync_offset_us` |
| `backend/analysis/spike_candidates.py` | **User-owned placeholder** (`implementation_pending`) | `@register_algorithm`, `BlinkSpikeCandidates.run(self, source: AnalysisSource)` |
| `backend/analysis/algorithms.py` | Offline algorithm registry & dispatch | `StoredSessionAlgorithm` `Protocol`, `register_algorithm`, `run_algorithm` |
| `backend/analysis/source.py` | Read-only bounded capture loader | `@dataclass(frozen=True) AnalysisSource`, `samples() -> Iterator[SampleRow]`, SHA-256 `verify_unchanged()` |
| `backend/analysis/algorithm_reports.py` | Content-addressed immutable report store | `publish_run` (canonical SHA-256 ID, atomic `0o600` JSON write) |
| `backend/tests/visualization/test_delta_and_sync.py` | Synthetic blink-sync tests | `_make_blink_rows`, `test_blink_sync_candidate_detection_offset_and_api_409` |
| `backend/tests/analysis/test_algorithm_api.py` | Registry & pending-report tests | `test_algorithm_registry_and_pending_result` |

For the full Mermaid system diagram of both paths, see MuseBoard's `docs/BLINK-IDENTIFICATION-DESIGN.md`.

---

## 2. Algorithm Study Group (Signal Processing & Blink Detection)

Detailed reference & Context7 snippets live in [`blink-peak-detection-and-filtering/result.md`](../../generated/context7/python-eeg-signal-analysis/blink-peak-detection-and-filtering/result.md).

### Step A — Clean frontal series & robust baseline (NumPy)

In `sync_anchors.py`, `_extract_frontal_series` averages finite `AF7` and `AF8` values per sample, then `_find_peaks` removes baseline drift with the **median** rather than the mean:

```python
import numpy as np

frontal = [2.1, 1.9, 185.0, 2.3, -170.0, 2.0]
arr = np.asarray(frontal, dtype=np.float64)
baseline = float(np.median(arr))  # ~2.05; blinks do not pull baseline up
mag = np.abs(arr - baseline)      # turns both + and - deflections positive
```

- **Why `np.isfinite` matters:** A single `NaN` or `inf` makes `np.median` return `NaN` and breaks comparisons.
- **Why `idx` matters in `_find_peaks`:** `idx` is the 0-based sample index inside the *extracted* frontal series so the loop can inspect neighbors (`mag[idx - 1]`, `mag[idx + 1]`), look up `elapsed[idx]`, and record `sample_index=idx`.

### Step B — Manual peak loop vs. `scipy.signal.find_peaks`

`sync_anchors.py` implements its own loop so refractory distance is checked against actual `elapsed[idx]` timestamps (handling irregular BLE arrival or gaps):

1. Amplitude gate: `amp >= threshold_uv` (default `75.0` µV)
2. Local maximum: `amp >= mag[idx - 1]` and `amp > mag[idx + 1]`
3. Refractory suppression (`0.25 s`): if within `min_distance_sec`, replace the previous peak only if the new peak is strictly taller.

When analyzing a continuous uniform-rate segment (e.g., `fs = 256.0` Hz) in `BlinkSpikeCandidates.run`, `scipy.signal.find_peaks` lets you combine `height`, `distance`, `prominence`, and `width`:

```python
import numpy as np
from scipy.signal import find_peaks

fs = 256.0
t = np.arange(int(5.0 * fs), dtype=np.float64) / fs
# Synthetic 180 uV blink pulses at 1.0 s, 1.5 s, 2.0 s (like test_delta_and_sync.py)
frontal = sum(180.0 * np.exp(-0.5 * ((t - bt) / 0.03) ** 2) for bt in (1.0, 1.5, 2.0))
mag = np.abs(frontal - np.median(frontal))

peaks, props = find_peaks(
    mag,
    height=75.0,             # minimum amplitude (uV)
    distance=int(0.25 * fs), # >= 64 samples apart (0.25 s @ 256 Hz)
    prominence=40.0,         # must stand out above surrounding drift
    width=4,                 # reject 1-sample electrical spikes
)
print("Sample indices:", peaks, "Seconds:", peaks / fs)
```

### Step C — Optional zero-phase bandpass + robust MAD threshold (SciPy)

Raw EEG has slow baseline wander (< 0.5 Hz) and high-frequency EMG/line noise. In MNE-Python's `find_eog_events` reference pattern, the frontal signal is bandpass-filtered before peak finding. In SciPy (`1.18.1`), use **SOS + zero-phase `sosfiltfilt`** and **MAD (`median_abs_deviation`)**:

```python
import numpy as np
from scipy.signal import butter, find_peaks, sosfiltfilt
from scipy.stats import median_abs_deviation

fs = 256.0
sos = butter(4, [1.0, 10.0], btype="bandpass", output="sos", fs=fs)
# Important: only call sosfiltfilt on a continuous segment longer than padlen!
# filtered = sosfiltfilt(sos, segment)
# robust_sd = median_abs_deviation(filtered, scale="normal")
# adaptive_thresh = max(75.0, 4.0 * robust_sd)
```

### Step D — Mandatory MuseBoard design limits to keep in mind

- **Discontinuities:** MuseBoard recordings can have gaps (`> 1 s`), channel changes, or clock-source changes (see `backend/analysis/spectral.py`). Do not interpolate across gaps or blindly filter across discontinuous blocks.
- **No shared clock:** Confirmed blink anchors only give `linked_playback_offset`, never `shared_clock`.
- **No clinical/activity claims:** Candidate peaks are exploratory signal events; physical gates `N13`, `N14`, and `N17` remain open.

---

## 3. Python 3.12 & Pydantic v2 Study Group

Detailed Context7 snippets live in [`python312-and-pydantic-v2-patterns/result.md`](../../generated/context7/python-eeg-signal-analysis/python312-and-pydantic-v2-patterns/result.md).

| Construct | Where MuseBoard Uses It | What It Means |
| --- | --- | --- |
| `Class.method` dot notation | `BlinkSpikeCandidates.run` (`spike_candidates.py`) | `run` is a method inside class `BlinkSpikeCandidates`, **not** a `.run` file. Calling `BlinkSpikeCandidates().run(source)` binds `self`. |
| Decorator `@register_algorithm` | `spike_candidates.py` + `algorithms.py` | Runs at import time to register `BlinkSpikeCandidates` in `_registry` without editing dispatch routes. |
| `typing.Protocol` | `StoredSessionAlgorithm` (`algorithms.py`) | Structural duck-typing: any class with `.descriptor` and `.run(source)` qualifies without subclassing. |
| `@dataclass(frozen=True)` | `AnalysisSource` (`source.py`) | Lightweight immutable container (`FrozenInstanceError` on write). |
| Generator `yield` / `Iterator` | `AnalysisSource.samples()` (`source.py`) | Streams `samples.ndjson` lazily row-by-row instead of loading all samples into RAM at once. |
| Pydantic `ConfigDict(frozen=True, extra="forbid")` | `StrictFrozenModel`, `AlgorithmDescriptor`, `SpikeCandidate` | Rejects unknown keys (`extra_forbidden`) and prevents mutation (`frozen_instance`). |
| `FiniteFloat` & `Literal` | `BlinkCandidate`, `SpikeCandidate`, `SpikeAnalysisPayload` | `FiniteFloat` rejects `NaN`/`±inf` before JSON serialization; `Literal` locks exact allowed status/flag values. |

---

## 4. Study Commands: Command-Line + Official Online Docs

Run all `uv run ...` commands from `/Users/joshc/develop/museboard-doe-83`.

### Inspect MuseBoard's own code from the terminal

```bash
cd /Users/joshc/develop/museboard-doe-83

# Read module docstrings, classes, and signatures directly via pydoc
uv run python -m pydoc backend.visualization.sync_anchors
uv run python -m pydoc backend.analysis.spike_candidates
uv run python -m pydoc backend.analysis.algorithms
uv run python -m pydoc backend.analysis.source

# Run the existing blink-sync and stored-session algorithm unit tests
# (--no-cov skips the repo-wide 80% coverage gate when running a filtered subset)
uv run pytest --no-cov backend/tests/visualization/test_delta_and_sync.py -k blink
uv run pytest --no-cov backend/tests/analysis/test_algorithm_api.py

# Open a searchable local HTML doc server in your browser for ALL installed packages + MuseBoard
uv run python -m pydoc -b
```

### Side-by-side CLI commands & online documentation URLs

| Study Topic | Command-Line Inspection (`museboard-doe-83`) | Official Online Documentation |
| --- | --- | --- |
| `scipy.signal.find_peaks` | `uv run python -m pydoc scipy.signal.find_peaks` | https://docs.scipy.org/doc/scipy/reference/generated/scipy.signal.find_peaks.html |
| `scipy.signal.butter` | `uv run python -m pydoc scipy.signal.butter` | https://docs.scipy.org/doc/scipy/reference/generated/scipy.signal.butter.html |
| `scipy.signal.sosfiltfilt` | `uv run python -m pydoc scipy.signal.sosfiltfilt` | https://docs.scipy.org/doc/scipy/reference/generated/scipy.signal.sosfiltfilt.html |
| `scipy.stats.median_abs_deviation` | `uv run python -m pydoc scipy.stats.median_abs_deviation` | https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.median_abs_deviation.html |
| `numpy.asarray` / `median` / `isfinite` | `uv run python -m pydoc numpy.median` | https://numpy.org/doc/stable/reference/generated/numpy.median.html |
| `numpy.isfinite` | `uv run python -m pydoc numpy.isfinite` | https://numpy.org/doc/stable/reference/generated/numpy.isfinite.html |
| MNE `find_eog_events` (ref only) | `docker run --rm -e HOME=/tmp/context7-cli node:22-alpine sh -lc 'npm i -g --silent ctx7 >/dev/null 2>&1 && ctx7 docs /mne-tools/mne-python/v1.13.2 "find_eog_events peak_finder"'` | https://mne.tools/stable/generated/mne.preprocessing.find_eog_events.html |
| Python classes & methods | `uv run python -m pydoc CLASSES` | https://docs.python.org/3.12/tutorial/classes.html |
| `typing.Protocol` | `uv run python -m pydoc typing.Protocol` | https://docs.python.org/3.12/library/typing.html#typing.Protocol |
| `dataclasses.dataclass` | `uv run python -m pydoc dataclasses.dataclass` | https://docs.python.org/3.12/library/dataclasses.html |
| Generators & `Iterator` | `uv run python -m pydoc collections.abc.Iterator` | https://docs.python.org/3.12/howto/functional.html#generators |
| `pydoc` CLI options | `uv run python -m pydoc pydoc` | https://docs.python.org/3.12/library/pydoc.html |
| Pydantic `BaseModel` & `ConfigDict` | `uv run python -m pydoc pydantic.ConfigDict` | https://docs.pydantic.dev/latest/api/config/ |
| Pydantic `Field` & `FiniteFloat` | `uv run python -m pydoc pydantic.FiniteFloat` | https://docs.pydantic.dev/latest/api/types/#pydantic.types.FiniteFloat |
| Pydantic JSON dump/validate | `uv run python -m pydoc pydantic.BaseModel.model_dump_json` | https://docs.pydantic.dev/latest/concepts/json/ |

### Interactive one-liner to test `find_peaks` on synthetic blinks in your terminal

```bash
uv run python -c '
import numpy as np
from scipy.signal import find_peaks
fs = 256.0
t = np.arange(int(5.0 * fs)) / fs
sig = sum(180.0 * np.exp(-0.5 * ((t - bt) / 0.03) ** 2) for bt in (1.0, 1.5, 2.0))
mag = np.abs(sig - np.median(sig))
peaks, props = find_peaks(mag, height=75.0, distance=int(0.25 * fs), prominence=40.0)
print("peaks_idx:", peaks.tolist(), "times_sec:", (peaks / fs).round(3).tolist(), "heights_uV:", props["peak_heights"].round(1).tolist())
'
```
