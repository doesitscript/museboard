# Verification Command Notes (`DOE-119` — EEG Exploration Lab)

Quick-reference commands for verifying your isolated lab (`experiments/eeg-lab/`), backend spectral/parity checks, and frontend scientific plugins in `/Users/joshc/develop/museboard-eeg-lab`.

> **Node version note:** Frontend checks require Node `24.21.0` (from `.nvmrc`). Run `nvm use` first in a fresh shell (or prepend `/Users/joshc/.nvm/versions/node/v24.21.0/bin` to `PATH`).

---

## 1. Isolated Lab (`experiments/eeg-lab/`) — Run After Any Notebook or `loader.py` Edit

```bash
cd /Users/joshc/develop/museboard-eeg-lab

# Synthetic unit tests (loader, L/R asymmetry, marker-grouped PSD, parity)
uv run --directory experiments/eeg-lab pytest

# Lint check
uv run --directory experiments/eeg-lab ruff check .

# Marimo reactive DAG & syntax check (add 03_mne_epoching_and_artifacts.py once created)
uv run --directory experiments/eeg-lab marimo check \
  notebooks/01_eeg_explorer.py \
  notebooks/02_channel_comparison.py
```

---

## 2. Backend Spectral & Parity Checks (`backend/`)

```bash
cd /Users/joshc/develop/museboard-eeg-lab

# Scoped spectral, analysis, parity & gap tests (fast, no coverage overhead)
uv run pytest --no-cov \
  backend/tests/analysis/ \
  backend/tests/visualization/test_spectral_parity_and_gaps.py \
  backend/tests/visualization/test_welch_channel_mix.py \
  backend/tests/visualization/test_c24_phase5_remediations.py

# Full Python format + lint + type check (ruff format, ruff check, pyright)
npm run check:python

# Full backend test suite + >=80% coverage gate
npm run test:python
```

---

## 3. Frontend Scientific Plugin Checks (`frontend/`)

```bash
cd /Users/joshc/develop/museboard-eeg-lab
nvm use   # selects Node 24.21.0 from .nvmrc

# Format + lint + TypeScript type check (prettier, eslint, tsc)
npm run check:frontend

# Scoped Vitest for PSD 5-Band & Spectrogram plugins
npx vitest run --root frontend \
  src/visualization/components/Phase3Plugins.test.ts \
  src/visualization/plugins/scientific/spectrogram-gl.test.ts

# Full frontend test suite + coverage
npm run test:frontend
```

---

## 4. Isolation & Boundary Check (Before Any Commit or Handoff)

```bash
cd /Users/joshc/develop/museboard-eeg-lab
git status -sb
```

Confirm:
- You are on `DOE-119/implement_isolated_eeg_exploration_lab`.
- Zero raw personal EEG files or `data/museboard.sqlite` changes appear.
- Root `pyproject.toml` and `uv.lock` are untouched by lab dependencies.
- Sibling worktrees (`/Users/joshc/develop/museboard`, `/Users/joshc/develop/museboard-doe-83`) are untouched.
