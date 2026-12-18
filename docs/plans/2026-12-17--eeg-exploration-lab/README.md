# EEG Exploration Lab (Marimo + MNE-Python)

**Date:** 2026-12-17  
**Linear Issue:** [DOE-119](https://linear.app/doesitscript/issue/DOE-119/implement-isolated-eeg-exploration-lab-experimentseeg-lab-read-only)  
**Branch / Worktree:** `DOE-119/implement_isolated_eeg_exploration_lab` (`/Users/joshc/develop/museboard-eeg-lab`, branched from `03eba52`)  
**Status:** Implemented isolated offline lab (`experiments/eeg-lab/`); zero production app edits.

## Goal

Decouple offline EEG signal discovery and feature prototyping from MuseBoard's
full-stack web/WebGL delivery loop so we can inspect real saved recordings,
markers, gaps, Welch PSDs, and candidate bounded visual drivers in seconds
before committing formulas to `backend/` or `frontend/`.

## Chosen Path (Implemented)

- **Notebook runtime:** Marimo (`marimo`), stored as plain `.py` files with
  reactive, topologically ordered execution (no out-of-order hidden cell state).
- **Data source (read-only):** MuseBoard's existing local capture store
  (`data/museboard.sqlite` opened in `?mode=ro` URI mode +
  `recordings/<capture_id>/samples.ndjson`), plus a deterministic synthetic
  ground-truth capture as the safe default.
- **Primary analysis (starter):**
  - Raw and 1–45 Hz bandpass waveform inspection with explicit gap shading and
    marker overlays.
  - Welch PSD (µV²/Hz, Hann taper) with interactive window length showing actual
    frequency bin spacing (`Δf = 1 / window_sec`).
  - Gap-honest sliding-window RMS and canonical EEG band-power features
    (`delta`, `theta`, `alpha`, `beta`, `gamma`) plus bounded `[0, 1]` candidate
    visual drivers (`v_ref_uv`, `deadband_uv`).
  - One-step conversion to `mne.io.RawArray` (Volts) with `mne.Annotations` for
    deeper MNE-Python work.

See [alternative_options.md](alternative_options.md) for all alternatives
intentionally deferred for later evaluation.

## Apply / Verify / Undo

- **Apply:** `uv sync --directory experiments/eeg-lab` then
  `uv run --directory experiments/eeg-lab marimo edit notebooks/01_eeg_explorer.py`
- **Verify:**
  - `uv run --directory experiments/eeg-lab pytest`
  - `uv run --directory experiments/eeg-lab ruff check .`
  - `uv run --directory experiments/eeg-lab marimo check notebooks/01_eeg_explorer.py`
- **Undo / Rollback:** Delete `experiments/eeg-lab/` and this plan folder, or
  remove the `museboard-eeg-lab` git worktree. Root `pyproject.toml`, `uv.lock`,
  `backend/`, `frontend/`, and canonical recordings are untouched.
- **Change class:** Isolated experimental tooling (no production runtime or data mutation).

## Cross-Tool Traceability (Obsidian · Notion · Linear)

- **Obsidian (`doesitscript_vault`):** `MuseBoard/MuseBoard MOC.md`, `MuseBoard/MuseBoard Research Index.base`, `MuseBoard/AI Workflow & Vault Rules.md`, `Templates/*.md` (wired in `.obsidian/templates.json`)
- **Notion (`josh_aI_space`):**
  - [MuseBoard Hub](https://app.notion.com/p/4399b96a188581c58577ec62fc712e07?pvs=204)
  - [Technical Assessment & Remediation Register (F-01 to F-10)](https://app.notion.com/p/4399b96a18858149a1c6ddcc4d466f52?pvs=204)
  - [EEG Processing Architecture, Spectral Methodology & Data Integrity](https://app.notion.com/p/4399b96a188581ee8829d9ebff263852?pvs=204)
  - [Visualization Architecture, Butterchurn Assessment & ADRs](https://app.notion.com/p/4399b96a1885815da0fdda374af5655b?pvs=204)
  - [Technology Evaluation Register, Future Discovery & Governance Intake](https://app.notion.com/p/4399b96a18858121b82bf3bb69ee9ce2?pvs=204)
  - [AI Workflow, Templates & Tool Defaults](https://app.notion.com/p/4399b96a188581a59f5ad19dcf0b6858?pvs=204)
- **Linear (`Doesitscript` / `Museboard` `P-DOE-9`):**
  - High-priority corrective issues: `DOE-108` through `DOE-117` (canonical IDs; any `F-#` numbers are document-local to their source assessment)
  - Research spikes, implementation & deferred work: `DOE-118` through `DOE-123` (linked to existing `DOE-83`, `DOE-85`, `DOE-96`, `DOE-97`, `DOE-102`, `DOE-103`, `DOE-104`, `DOE-107`)
