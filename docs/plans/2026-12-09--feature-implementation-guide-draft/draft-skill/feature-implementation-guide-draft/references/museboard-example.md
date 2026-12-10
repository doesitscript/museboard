# Worked example: stored-session spike analysis

Calibration snapshot from 2026-12-09. Recheck the symbols and dependency versions
before using this as a current answer. Relative source links resolve from this
plan packet; refresh them if the draft is moved. Only synthetic input design is
described here. The wording below illustrates the response, not new runtime work.

---

Your implementation belongs in
[`BlinkSpikeCandidates.run()`](../../../../../../backend/analysis/spike_candidates.py).
It currently returns `implementation_pending`.

**Implementation example.** The closest match for your toy example is
[`sync_anchors.py`](../../../../../../backend/visualization/sync_anchors.py):
`_extract_frontal_series()` averages AF7/AF8; `_find_peaks()` finds large local
peaks in the median-centered magnitude; `_group_triple_blinks()` groups triples.
This is existing visualization code that needs adaptation for the new algorithm.

**Tests and test data.** In
[`test_delta_and_sync.py`](../../../../../../backend/tests/visualization/test_delta_and_sync.py),
`_make_blink_rows()` builds synthetic Gaussian-shaped pulses at specified times
with AF7/AF8 values and elapsed seconds. The test
`test_blink_sync_candidate_detection_offset_and_api_409()` passes those rows to
`detect_blink_candidates_from_rows()`, checks three unconfirmed candidates and
their alignment, and exercises API errors. These assertions explain the older
detector; the new scaffold's
[`test_algorithm_api.py`](../../../../../../backend/tests/analysis/test_algorithm_api.py)
checks registry/pending results, source rejection, persistence, and reopening.
It does not test an implemented spike algorithm.

**Key project functions and types.**

| Read first | Purpose |
| --- | --- |
| [`AnalysisSource.samples()`](../../../../../../backend/analysis/source.py) | Fresh iterator over validated rows from the selected stopped recording. |
| [`SampleRow`](../../../../../../backend/capture/samples.py) | `elapsed_seconds` plus an EEG event containing channel names, values, and source-clock metadata. |
| [`SpikeCandidate`, `SpikeAnalysisPayload`](../../../../../../backend/analysis/algorithms.py) | Return channel/time/amplitude candidates inside a status/message payload. |
| [`run_algorithm()`](../../../../../../backend/analysis/algorithms.py) | Calls your method, verifies unchanged source bytes, and attaches provenance. |

**Core workflow.**

```text
AnalysisSource.samples() → per-channel arrays → your detector
    → SpikeCandidate objects → SpikeAnalysisPayload → existing report publisher
```

**Reading path.** NumPy, SciPy, and Pydantic v2 are already installed in MuseBoard
(Python 3.12). Study the required signal-array operations and the seam's Python
and Pydantic contracts first, then review optional filtering or reference-only
tools.

| Study item (required / optional) | What to learn | Online docs & worked examples | CLI lookup (`museboard`) |
| --- | --- | --- | --- |
| **Required:** NumPy `asarray()`, `median()`, `isfinite()`, `abs()` | Vector conversion, non-finite sample masking, and median baseline removal | [`asarray`](https://numpy.org/doc/stable/reference/generated/numpy.asarray.html) · [`median`](https://numpy.org/doc/stable/reference/generated/numpy.median.html) · [`isfinite`](https://numpy.org/doc/stable/reference/generated/numpy.isfinite.html) · [`abs`](https://numpy.org/doc/stable/reference/generated/numpy.absolute.html) | `uv run python -m pydoc numpy.median` |
| **Required:** SciPy `signal.find_peaks()` | Alternative to manual peak loop: `height`, `distance`, `prominence`, `width` | [`find_peaks` + worked examples](https://docs.scipy.org/doc/scipy/reference/generated/scipy.signal.find_peaks.html#examples) | `uv run python -m pydoc scipy.signal.find_peaks` |
| **Required:** Python 3.12 classes, `Protocol`, `dataclass(frozen=True)`, generators | Why `BlinkSpikeCandidates.run` is a class method, `@register_algorithm`, structural protocols, immutable `AnalysisSource`, and lazy `Iterator` streaming | [Classes](https://docs.python.org/3.12/tutorial/classes.html) · [`Protocol`](https://docs.python.org/3.12/library/typing.html#typing.Protocol) · [`dataclass`](https://docs.python.org/3.12/library/dataclasses.html) · [Generators](https://docs.python.org/3.12/howto/functional.html#generators) | `uv run python -m pydoc backend.analysis.spike_candidates` · `uv run python -m pydoc typing.Protocol` |
| **Required:** Pydantic v2 `BaseModel`, `ConfigDict`, `FiniteFloat` | Strict frozen result contracts (`extra="forbid"`), rejecting `NaN`/`inf` via `FiniteFloat` | [`ConfigDict`](https://docs.pydantic.dev/latest/api/config/) · [`FiniteFloat`](https://docs.pydantic.dev/latest/api/types/#pydantic.types.FiniteFloat) | `uv run python -m pydoc pydantic.FiniteFloat` |
| **Optional:** SciPy `butter()` + `sosfiltfilt()`, `median_abs_deviation()` | Zero-phase bandpass filtering on continuous segments and robust noise-floor scaling (`scale="normal"`) | [`butter`](https://docs.scipy.org/doc/scipy/reference/generated/scipy.signal.butter.html) · [`sosfiltfilt`](https://docs.scipy.org/doc/scipy/reference/generated/scipy.signal.sosfiltfilt.html) · [`median_abs_deviation`](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.median_abs_deviation.html) | `uv run python -m pydoc scipy.signal.sosfiltfilt` |
| **Optional (reference only, not installed):** MNE `find_eog_events()` | Conceptual comparison for bandpass + `peak_finder` EOG detection | [`find_eog_events`](https://mne.tools/stable/generated/mne.preprocessing.find_eog_events.html) | `ctx7 docs /mne-tools/mne-python/v1.13.2 "find_eog_events"` (via Docker `ctx7`) |

**Quick study commands** (run in the repository root):

```bash
# Inspect MuseBoard modules & classes from the terminal
uv run python -m pydoc backend.visualization.sync_anchors
uv run python -m pydoc backend.analysis.spike_candidates
uv run python -m pydoc backend.analysis.algorithms
uv run python -m pydoc backend.analysis.source

# Inspect SciPy / NumPy / Pydantic / Python docs from the terminal
uv run python -m pydoc scipy.signal.find_peaks
uv run python -m pydoc scipy.signal.butter
uv run python -m pydoc scipy.signal.sosfiltfilt
uv run python -m pydoc scipy.stats.median_abs_deviation
uv run python -m pydoc typing.Protocol
uv run python -m pydoc pydantic.FiniteFloat

# Open a local browser documentation server for all installed libraries + MuseBoard
uv run python -m pydoc -b

# Run the existing blink & algorithm tests (--no-cov avoids the repo-wide 80% gate on subsets)
uv run pytest --no-cov backend/tests/visualization/test_delta_and_sync.py -k blink
uv run pytest --no-cov backend/tests/analysis/test_algorithm_api.py
```

**Want to keep a durable study pack in HRL?** Follow up with:

```text
Use $feature-hrl-study-pack to persist the grouped study guide, Context7
packs, provenance, CLI commands, and official online doc links for this feature
into homelab-reference-library (and optionally copy an HRL_excerpt/ snapshot).
```

**Helpful onboarding.** In `find_peaks()`, `height` is peak amplitude;
`threshold` is the vertical difference from neighboring samples. `distance`
uses samples, so 0.25 seconds corresponds to 64 samples at nominal 256 Hz.
Map returned indices to the corresponding timestamps in each continuous segment.
[Parameter reference](https://docs.scipy.org/doc/scipy/reference/generated/scipy.signal.find_peaks.html).

**Pay attention to.** The older detector combines AF7/AF8, while the new output
requires a channel per candidate: decide that mapping and amplitude meaning.
Preserve gaps and clock boundaries when making arrays; see the existing
[`_window_breaks()` checks](../../../../../../backend/analysis/spectral.py).
Keep timing/units/contact uncertainty visible; synthetic peaks do not prove
real blinks or validated hardware measurements.
