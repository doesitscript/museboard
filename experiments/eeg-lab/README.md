# MuseBoard EEG Exploration Lab (Marimo + MNE-Python)

Isolated offline workbench for exploring MuseBoard EEG captures, markers, gaps,
Welch spectral features, and bounded visual-mapping drivers **before** committing
feature formulas to MuseBoard's backend/frontend or WebGL visualizers.

## Why this lives in its own environment

Per [experiments/README.md](../README.md), exploratory dependencies (`marimo`,
`mne`, `plotly`, `pandas`) live in `experiments/eeg-lab/pyproject.toml` and
`experiments/eeg-lab/.venv` rather than modifying the root `pyproject.toml` or
`uv.lock`.

- **Read-only data guarantee:** `data/museboard.sqlite` is opened in SQLite URI
  read-only mode (`?mode=ro`), and `recordings/<id>/samples.ndjson` is only ever
  read. Canonical recordings and running MuseBoard worktrees are never mutated.
- **No personal EEG in Git:** The default notebook selection is a deterministic
  synthetic 4-channel capture (`Synthetic Ground-Truth`).

## Quick start

From the worktree root (`/Users/joshc/develop/museboard-eeg-lab`):

```bash
# 1. Sync isolated lab environment (first time only)
uv sync --directory experiments/eeg-lab

# 2. Launch the interactive Marimo notebooks in your browser
uv run --directory experiments/eeg-lab marimo edit notebooks/01_eeg_explorer.py
uv run --directory experiments/eeg-lab marimo edit notebooks/02_channel_comparison.py

# Optional: point explicitly at a sibling worktree's recordings (read-only)
MUSEBOARD_DATA_ROOT=/Users/joshc/develop/museboard \
  uv run --directory experiments/eeg-lab marimo edit notebooks/01_eeg_explorer.py
```

## Verification (synthetic fixtures only)

```bash
uv run --directory experiments/eeg-lab pytest
uv run --directory experiments/eeg-lab ruff check .
uv run --directory experiments/eeg-lab marimo check notebooks/01_eeg_explorer.py notebooks/02_channel_comparison.py
```

## Rollback / Removal

This experiment does not alter `backend/`, `frontend/`, root `pyproject.toml`,
or `uv.lock`. Remove it completely by deleting `experiments/eeg-lab/` (or
removing this git worktree).

See [docs/plans/2026-12-17--eeg-exploration-lab/alternative_options.md](../../docs/plans/2026-12-17--eeg-exploration-lab/alternative_options.md)
for deferred alternatives (classic Jupyter, XDF/LSL/BrainFlow/Mind Monitor,
ERP/artifact cleaning, and custom GLSL/Canvas2D visual sandboxes).
