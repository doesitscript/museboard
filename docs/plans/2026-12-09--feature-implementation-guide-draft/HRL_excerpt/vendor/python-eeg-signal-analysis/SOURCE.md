---
title: Python EEG Signal Analysis — Source Provenance
technology: python-eeg-signal-analysis
document_type: source-provenance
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
  - mne-python
  - museboard
related:
  - vendor/python-eeg-signal-analysis/README.md
  - generated/context7/python-eeg-signal-analysis/blink-peak-detection-and-filtering/result.md
  - generated/context7/python-eeg-signal-analysis/python312-and-pydantic-v2-patterns/result.md
  - implementation-guides/python/blink-detection-algorithm-and-python-study-guide.md
tags:
  - python
  - numpy
  - scipy
  - pydantic
  - eeg
  - blink-detection
  - museboard
  - context7
---

# Python EEG Signal Analysis — Source Provenance

Registered to group the signal-processing, peak-detection, and Python 3.12 / Pydantic v2 language patterns needed to study and review MuseBoard's blink-identification and stored-session spike-analysis workflows (`doesitscript/museboard`).

Retrieval used the Docker-wrapped `ctx7` CLI (`node:22-alpine`) via `conversation-research-to-library-docker-context7-cli`, supplemented by local pinned `.venv` docstring and signature inspection in MuseBoard (`python 3.12.12`, `numpy==2.5.5`, `scipy==1.18.1`, `pydantic==2.14.4`).

| Source | ID / URL | Pinned / Notes |
| --- | --- | --- |
| Context7 — SciPy | `/scipy/scipy/v1.18.1` | Exact match to MuseBoard `scipy==1.18.1` (commit `e4e854eaa8f1`) |
| Context7 — NumPy (repo) | `/numpy/numpy/v2.5.4` | Closest Context7 version to MuseBoard `numpy==2.5.5` |
| Context7 — NumPy (docs) | `/websites/numpy_doc` | NumPy reference examples (`np.asarray`, `np.median`, `np.isfinite`, `np.abs`) |
| Context7 — MNE-Python | `/mne-tools/mne-python/v1.13.2` | Commit `bf67729b8058`; **research reference only, NOT installed in MuseBoard** |
| Context7 — CPython | `/python/cpython/v3.12.16` | Python 3.12 language & standard library (`classes`, `Protocol`, `dataclasses`, `generators`, `pydoc`) |
| Context7 — Pydantic | `/pydantic/pydantic/v2.14.1` | Closest Context7 version to MuseBoard `pydantic==2.14.4` |
| Online docs — SciPy | https://docs.scipy.org/doc/scipy/reference/signal.html | Official `scipy.signal` & `scipy.stats` reference |
| Online docs — NumPy | https://numpy.org/doc/stable/reference/ | Official NumPy API reference |
| Online docs — MNE-Python | https://mne.tools/stable/api/preprocessing.html | Official MNE preprocessing reference (conceptual comparison only) |
| Online docs — Python 3.12 | https://docs.python.org/3.12/ | Official Python 3.12 tutorial & library reference |
| Online docs — Pydantic v2 | https://docs.pydantic.dev/latest/ | Official Pydantic v2 models, fields, and JSON validation docs |

## Context7 packs and study guide

| Topic | Path |
| --- | --- |
| Blink/spike detection & filtering (NumPy, SciPy, MNE-Python) | `generated/context7/python-eeg-signal-analysis/blink-peak-detection-and-filtering/` |
| Python 3.12 & Pydantic v2 patterns in MuseBoard | `generated/context7/python-eeg-signal-analysis/python312-and-pydantic-v2-patterns/` |
| Unified learner study & CLI/online command guide | `implementation-guides/python/blink-detection-algorithm-and-python-study-guide.md` |

## Refresh guidance

Re-query using the Docker `ctx7` CLI wrapper (`node:22-alpine`) when MuseBoard bumps `numpy`, `scipy`, `pydantic`, or Python:

```bash
docker run --rm -e HOME=/tmp/context7-cli node:22-alpine \
  sh -lc 'npm install -g --silent ctx7 >/dev/null 2>&1 && ctx7 "$@"' \
  sh docs "/scipy/scipy/v1.18.1" "scipy.signal.find_peaks parameters height distance prominence width examples"
```
