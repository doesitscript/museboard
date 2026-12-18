# EEG Exploration Lab — Teaching Overview & Entry-Point Guide

**Worktree:** `/Users/joshc/develop/museboard-eeg-lab`  
**Branch:** `DOE-119/implement_isolated_eeg_exploration_lab` (isolated from `main`, `DOE-89`, and `doe_104`)  
**Primary Linear Issues:** `DOE-119` (Lab), `DOE-113` (Empirical Data Questions), `DOE-108`/`DOE-116`/`DOE-117`/`DOE-120` (Spectral Parity), `DOE-118` (Hands-On MNE-Python)

---

## What this branch is really about

Instead of trying to discover EEG features inside a heavy full-stack WebGL/Butterchurn pipeline, this branch separates the work into two clean ideas:

1. **Offline R&D Workbench (`experiments/eeg-lab/`):** Read saved Muse S Athena recordings strictly **read-only** (`?mode=ro`), inspect real signals/gaps/artifacts in **Marimo** reactive Python notebooks, and use battle-tested **MNE-Python** tools before porting any formula into `backend/` or `frontend/`.
2. **Two-Track Execution (AI handles plumbing, You practice Python + MNE-Python):**
   - **Slice 1 (Done ✅):** The AI already built the isolated `uv` environment, read-only SQLite/NDJSON `loader.py` (with `to_mne_raw()` and BLE packet timing fix), `01_eeg_explorer.py`, and `02_channel_comparison.py`.
   - **Slice 2 — `with_ai` (Run First):** The AI pair reconciles backend spectral resolution, canonical band edges, and cross-mode parity tests so you don't get bogged down in cross-file plumbing.
   - **Slice 3 — `hand_on` (Your Guided Practice Next):** You build `03_mne_epoching_and_artifacts.py` step-by-step using MNE-Python filtering, PSDs, spectrograms, marker epoching, and artifact checks — a real, tracked work item (`DOE-118`) on this branch.

---

## Where to go next (Entry Points)

| Folder / File | Purpose | Who drives it |
| --- | --- | --- |
| **[slice_02_with_ai/](slice_02_with_ai/README.md)** | Overview + copyable prompt ([IMPLEMENTER-PROMPT.md](slice_02_with_ai/IMPLEMENTER-PROMPT.md)) to finish backend spectral/parity plumbing (`DOE-108`, `DOE-116`, `DOE-117`, `DOE-120`). | **AI pair** (you relay prompts) |
| **[slice_03_hand_on/](slice_03_hand_on/README.md)** | 4 bite-sized, 15–25 min guided Python + MNE-Python tasks to build `03_mne_epoching_and_artifacts.py` (`DOE-118`). | **You hands-on** (AI coaches step-by-step) |
| **[discussion/notebooks-vs-jupyter.md](discussion/notebooks-vs-jupyter.md)** | Concise side-by-side: *"How notebooks help — and where classic Jupyter hurts"* (why Marimo vs. `.ipynb`). | Reference reading |
| **[verification_cmd_notes.md](verification_cmd_notes.md)** | Copy-pasteable lab, backend, frontend, and isolation verification commands. | Quick reference |
| **[README.md](README.md)** | Full 5-slice roadmap, guardrails, and quick-start commands for this branch. | Master plan reference |
| **[REVIEW-FEEDBACK.md](REVIEW-FEEDBACK.md)** & **[IMPLEMENTER-RESPONSES.md](IMPLEMENTER-RESPONSES.md)** | Paired reviewer/implementer logs (`human-relayed-feature-review-alpha`). | Active review loop |

---

## How the two tracks fit together

1. **Step 1 (Now):** Open [slice_02_with_ai/IMPLEMENTER-PROMPT.md](slice_02_with_ai/IMPLEMENTER-PROMPT.md) and paste the prompt into your Implementer AI chat. When it finishes, paste its return prompt back to your Reviewer chat for Cycle 003 verification.
2. **Step 2 (Right after Cycle 003 passes):** Open [slice_03_hand_on/README.md](slice_03_hand_on/README.md), launch Marimo on `01_eeg_explorer.py` for a 5-minute warm-up, and then work through **Tasks 3A → 3B → 3C → 3D** one cell at a time with your AI coach.
3. **Later (Slice 4 ADR Gate — `DOE-111`, `DOE-121`):** Once your notebook lab has validated 4–6 clean, repeatable EEG feature curves, evaluate a small uniform-driven WebGL2/GLSL or Canvas2D sandbox (`u_rms`, `u_alpha_rel`, `u_lr_asymmetry`, `u_gap`) side-by-side against Butterchurn `Route A`.
