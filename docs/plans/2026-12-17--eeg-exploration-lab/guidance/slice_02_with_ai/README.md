# Slice 2 (`with_ai`) — Spectral Resolution, Cross-Mode Parity & Gap Semantics

**Linear Issues:** `DOE-108`, `DOE-116`, `DOE-117`, `DOE-120`  
**Owner:** Implementer AI + Reviewer/Coordinator AI (human-relayed via `human-relayed-feature-review-alpha`)  
**Branch / Worktree:** `DOE-119/implement_isolated_eeg_exploration_lab` (`/Users/joshc/develop/museboard-eeg-lab`)

## Why this slice is delegated to the AI pair
Slice 2 is cross-file backend and test plumbing — aligning spectral windowing, canonical EEG band edges, and gap-honest semantics across:
- `backend/analysis/spectral.py` (offline capture review)
- `backend/visualization/transforms/welch_psd.py` (streaming/replay transform)
- `experiments/eeg-lab/loader.py` (offline Marimo lab)

Letting the AI pair reconcile those files and write the parity test suite keeps the repo consistent while freeing you to focus your hands-on Python practice on **Slice 3 (`slice_03_hand_on/`)** with MNE-Python and Marimo.

## What Slice 2 must deliver
1. **Windowing & band-edge reconciliation (`DOE-108`, `DOE-116`):** Align to Slice 1's empirically validated baseline (`window_sec = 2.0 s` → `0.5 Hz` frequency bins, Hann/Welch, consistent canonical band edges). Document cleanly what exists on this branch vs. `features.ts` on `doe_104` without touching `museboard-doe-83`.
2. **Explicit data-validity semantics (`DOE-117` / `VC-02`):** Missing gaps never fabricate zeros or phantom power; constant valid input stays bounded near zero without `NaN`/crash; noisy delivered input is preserved as measured variance.
3. **Synthetic & cross-mode parity tests (`DOE-120`):**
   - `>90%` band separation on synthetic `6 / 10 / 20 Hz` tones.
   - Cross-mode parity within an explicit documented tolerance across `spectral.py`, `welch_psd.py`, and `loader.py`.
4. **Isolation preserved:** Zero edits to `main`, `/Users/joshc/develop/museboard`, or `/Users/joshc/develop/museboard-doe-83`; lab dependencies stay isolated in `experiments/eeg-lab/pyproject.toml`.

## How to run this slice
1. Copy the prompt in [IMPLEMENTER-PROMPT.md](IMPLEMENTER-PROMPT.md) and paste it into your **Implementer** AI chat.
2. When the implementer finishes, copy its return prompt back into your **Reviewer** AI chat for Cycle 003 independent verification.
3. Once Cycle 003 accepts Slice 2, move straight to [../slice_03_hand_on/README.md](../slice_03_hand_on/README.md) for your hands-on Python + MNE-Python session.
