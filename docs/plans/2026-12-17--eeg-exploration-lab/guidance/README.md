# Junior Developer Guidance — MuseBoard EEG Exploration Lab & Feature Stabilization

**Worktree:** `/Users/joshc/develop/museboard-eeg-lab` (branch `DOE-119/implement_isolated_eeg_exploration_lab`)  
**Master Key (Notion + Linear + Obsidian):** See [../key.md](../key.md)  
**Review Workflow Skill:** [human-relayed-feature-review-alpha](../../2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md)

---

## 1. The Exit-Point Goal (What This Effort Solves)

> **Target:** Produce **clean, repeatable EEG feature curves in the read-only Marimo notebook** (reading `backend/capture/`'s exact SQLite/NDJSON format) so plugging features into a visual sandbox — whether a trimmed Butterchurn adapter or a clean GLSL/Canvas2D sandbox — becomes straightforward plumbing instead of guesswork.

---

## 2. What Is Already Built vs. What You Own

### Already Built & Verified (Do Not Rebuild)
- Isolated Python 3.12 lab environment: `experiments/eeg-lab/pyproject.toml` (`marimo`, `mne`, `plotly`, `pandas`, `scipy`, `numpy`, `pytest`, `ruff`)
- Read-only MuseBoard capture & marker loader: `experiments/eeg-lab/loader.py` (opens `data/museboard.sqlite` strictly `?mode=ro`, reads `recordings/<id>/samples.ndjson`, detects gaps, computes gap-honest Welch features, converts `µV -> V` into `mne.io.RawArray` + `mne.Annotations`)
- Starter interactive Marimo notebook: `experiments/eeg-lab/notebooks/01_eeg_explorer.py`
- Synthetic unit tests: `experiments/eeg-lab/tests/test_loader.py` (`3 passed`, `ruff` clean, `marimo check` clean)

### Your Ordered Work Slices (Follow Dependency Order)

| Slice | Linear Issues | What You Deliver | Done Looks Like |
| --- | --- | --- | --- |
| **Slice 1 (Start Here)** | `DOE-113`, `DOE-119` | Run the 1-session empirical exploration in `01_eeg_explorer.py` on local recordings (read-only) to answer the 3 concrete data questions + add `notebooks/02_channel_comparison.py` (L/R `AF7`/`AF8` asymmetry & marker-grouped PSDs). | See [SLICE-01-EXPLORATION-WORKBOOK.md](SLICE-01-EXPLORATION-WORKBOOK.md). Non-personal aggregate stats & chosen `window_sec`/`hop_sec`/`vRefUv`/`deadbandUv` recorded; synthetic tests pass. |
| **Slice 2** | `DOE-108`, `DOE-116`, `DOE-117`, `DOE-120` | Reconcile spectral resolution (`4 Hz` 64-pt DFT in `features.ts` -> validated 1–4 s Hann/Welch window) and canonical EEG band edges across `backend/analysis/spectral.py`, `backend/visualization/transforms/welch_psd.py`, and `experiments/eeg-lab/loader.py`; add synthetic + playback parity & gap tests. | >90% band separation on synthetic 6/10/20 Hz tones; parity tests pass across batch/playback/live-shaped transforms; gaps never fabricated as zeros. |
| **Slice 3** | `DOE-118` | Prototype `mne.events_from_annotations(raw, chunk_duration=...)` + `BAD_gap` annotation-aware omission + `autoreject.get_rejection_threshold(epochs)` (global threshold first — mind the 4-channel Muse caveat!). | Verified on synthetic range markers in `experiments/eeg-lab/`; findings logged in Notion Technology Evaluation Register. |
| **Slice 4 (Spike Only — ADR Gate)** | `DOE-111`, `DOE-121` | Prototype a minimal uniform-driven WebGL2/GLSL & Canvas2D sandbox consuming the validated features from Slices 1–2 (`u_rms`, `u_alpha_rel`, `u_beta_rel`, `u_lr_asymmetry`, `u_gap`) and compare against Butterchurn `Route A` under `VC-01`–`VC-04`. | Side-by-side comparison ready for user ADR approval. **Do not replace Butterchurn in production without user approval.** |
| **Slice 5** | `DOE-122` | Formalize and test the research-to-production promotion checklist (`experiments/eeg-lab/` -> `backend/` & `frontend/`). | Checklist documented and verified without regressing `npm run verify`. |

*Deferred (do not pull into current slices):* `DOE-123` (JAX benchmarking & EEG embeddings), `DOE-103` (physical headband hardware checks), and options in [../alternative_options.md](../alternative_options.md).

---

## 3. Non-Negotiable Guardrails

1. **Never mutate canonical recordings or SQLite:** Always keep `?mode=ro` URI mode in `loader.py`. Never write to `data/museboard.sqlite` or `recordings/`.
2. **Never commit personal EEG data:** Default notebook view and all `pytest` fixtures must stay 100% synthetic. Only non-personal aggregate stats (e.g., percentile ranges) may go into docs/Notion.
3. **Keep lab dependencies isolated:** Add experimental packages only to `experiments/eeg-lab/pyproject.toml` — never modify root `pyproject.toml` or `uv.lock` for lab work.
4. **Stay in this worktree:** Do all work in `/Users/joshc/develop/museboard-eeg-lab` (`DOE-119/implement_isolated_eeg_exploration_lab`) so you never clash with `/Users/joshc/develop/museboard` (`DOE-89`) or `/Users/joshc/develop/museboard-doe-83` (`DOE-104`).
5. **Follow the paired review loop:** Log every completed slice in [IMPLEMENTER-RESPONSES.md](IMPLEMENTER-RESPONSES.md) and pass the copyable prompt to the reviewer, who updates [REVIEW-FEEDBACK.md](REVIEW-FEEDBACK.md).

---

## 4. Quick-Start & Verification Commands

```bash
cd /Users/joshc/develop/museboard-eeg-lab

# Launch Marimo notebook (auto-discovers sibling ../museboard captures read-only)
uv run --directory experiments/eeg-lab marimo edit notebooks/01_eeg_explorer.py

# Verification suite (must stay green before every review handoff)
uv run --directory experiments/eeg-lab pytest
uv run --directory experiments/eeg-lab ruff check .
uv run --directory experiments/eeg-lab marimo check notebooks/01_eeg_explorer.py
```
