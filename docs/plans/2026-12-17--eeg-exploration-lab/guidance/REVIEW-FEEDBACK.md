# EEG Exploration Lab & Feature Stabilization — reviewer feedback log

## Standing instructions

- **Repository / feature packet:** `/Users/joshc/develop/museboard-eeg-lab` · `/Users/joshc/develop/museboard-eeg-lab/docs/plans/2026-12-17--eeg-exploration-lab/guidance/`
- **Goal, non-goals, plan/specification sources:**
  - **Goal:** Produce clean, repeatable EEG feature curves in the isolated read-only Marimo lab (`experiments/eeg-lab/`), validate real Muse S Athena feature distributions (`DOE-113`), reconcile spectral resolution and cross-mode parity (`DOE-108`, `DOE-116`, `DOE-117`, `DOE-120`), and prepare an evidence-backed comparison of Butterchurn `Route A` vs. a purpose-built WebGL2/GLSL & Canvas2D `Route C` sandbox (`DOE-111`, `DOE-121`).
  - **Non-goals (excluded without new user approval):** Replacing Butterchurn in production, modifying root `pyproject.toml`/`uv.lock` for lab deps, mutating canonical SQLite/recordings, committing personal EEG data, or running physical hardware checks (`DOE-103`).
  - **Plan & specs:** [guidance/README.md](README.md), [SLICE-01-EXPLORATION-WORKBOOK.md](SLICE-01-EXPLORATION-WORKBOOK.md), [../README.md](../README.md), [../alternative_options.md](../alternative_options.md), [../key.md](../key.md)
- **Reviewer / implementer:** Coordinator/Reviewer (Codex or senior engineer) · Implementer (Junior developer or Antigravity)
- **Reviewer log / implementer log / skill reference:**
  - Reviewer log: `/Users/joshc/develop/museboard-eeg-lab/docs/plans/2026-12-17--eeg-exploration-lab/guidance/REVIEW-FEEDBACK.md`
  - Implementer log: `/Users/joshc/develop/museboard-eeg-lab/docs/plans/2026-12-17--eeg-exploration-lab/guidance/IMPLEMENTER-RESPONSES.md`
  - Skill reference: `/Users/joshc/develop/museboard-eeg-lab/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md`
- **Current authority and provenance:** Isolated lab exploration & notebook implementation inside `/Users/joshc/develop/museboard-eeg-lab/experiments/eeg-lab/` authorized by Josh (`UD-01`, `UD-02`, 2026-12-17). Production runtime changes (Slices 2, 4, 5) require slice review and explicit user ADR approval where noted.
- **Protected resources / verification environment / timezone:**
  - Protected: `/Users/joshc/develop/museboard` (`DOE-89`), `/Users/joshc/develop/museboard-doe-83` (`DOE-104`), `data/museboard.sqlite`, `recordings/`, root `pyproject.toml` & `uv.lock`.
  - Verification env: `uv run --directory experiments/eeg-lab pytest`, `ruff check .`, `marimo check ...` (synthetic fixtures only).
  - Timezone: `America/Chicago` (`-06:00`).
- **Transport:** Human-relayed copy-and-paste prompts; no automatic orchestration.

The reviewer owns this log; the implementer owns `IMPLEMENTER-RESPONSES.md` and authorized plan/code changes. Both append timestamped entries and preserve history. Neither AI grants user authorization.

## User decisions and authorization history

- **UD-01 (2026-12-17):** Create isolated git worktree `/Users/joshc/develop/museboard-eeg-lab` (branch `exp/eeg-exploration-lab`, from `03eba52`) using **Marimo** reactive `.py` notebooks + MNE-Python, recording deferred options in `alternative_options.md`.
- **UD-02 (2026-12-17):** Establish cross-platform traceability across Obsidian (`doesitscript_vault`), Notion (`josh_aI_space`), Linear (`DOE-108`–`DOE-123`), and Git. `DOE-#` is the canonical, globally unique ID across tools; `F-#` is document-local only (qualified by source when citing provenance).
- **UD-03 (2026-12-17):** Define the clear exit-point target on `DOE-119` and `DOE-113` (clean, repeatable feature curves + 1-session empirical answers to the 3 concrete data questions) and package junior-developer guidance under `guidance/` using `human-relayed-feature-review-alpha`.

## 2026-12-17T03:02:00-06:00 — Cycle 001 — Slice 1 Kickoff (Empirical Exploration & Channel Comparison)

**Verdict / next actor / current authority:** `ready_for_slice_1_execution` · Next actor: **Implementer (Junior Developer / AI)** · Authority: Isolated `experiments/eeg-lab/` work in worktree `museboard-eeg-lab` (`UD-01`, `UD-03`).  
**Reviewed inputs:** Starter `experiments/eeg-lab/` (`loader.py`, `notebooks/01_eeg_explorer.py`, `tests/test_loader.py` — 3 passed, `ruff` & `marimo check` clean) and `guidance/SLICE-01-EXPLORATION-WORKBOOK.md`.

| ID | Severity / blocking? | Disposition | Evidence / correction |
| --- | --- | --- | --- |
| DOE-113 | High / blocking Slice 4–5 | open | Answer the 3 concrete Muse S Athena data questions (amplitude/drift/artifacts/gaps; reliable marker-aligned features; smooth `window_sec`/`hop_sec`/`vRefUv`/`deadbandUv`) using interactive plots in `01_eeg_explorer.py`; record non-personal aggregate stats only. |
| DOE-119 | Medium / active slice | partially_resolved | Starter lab & `01_eeg_explorer.py` verified on synthetic fixtures; add `notebooks/02_channel_comparison.py` (L/R `AF7`/`AF8` asymmetry + marker-grouped PSD overlay) and synthetic unit tests for any new `loader.py` helpers. |
| DOE-108 / DOE-116 | High / next slice | open | Deferred to Slice 2 after Slice 1 establishes empirical window/band-edge behavior; do not edit `backend/` or `frontend/` in Slice 1. |

**Verification baseline:** `pytest` (`3 passed`), `ruff check .` (`All checks passed!`), `marimo check notebooks/01_eeg_explorer.py` (exit `0`).  
**Preservation:** `data/museboard.sqlite` opened strictly `?mode=ro`; root `pyproject.toml`, `uv.lock`, `backend/`, `frontend/`, and sibling worktrees untouched.  
**Decisions needed:** None for Slice 1.

### Copyable implementer handoff

```text
Work on MuseBoard EEG Exploration Lab (Slice 1: DOE-113 & DOE-119) in /Users/joshc/develop/museboard-eeg-lab; feature packet: /Users/joshc/develop/museboard-eeg-lab/docs/plans/2026-12-17--eeg-exploration-lab/guidance/.
You are the implementer; Codex (or senior reviewer) is the independent reviewer.
The user carries prompts between us. Read /Users/joshc/develop/museboard-eeg-lab/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md, its handoff reference, repo AGENTS.md, /Users/joshc/develop/museboard-eeg-lab/docs/plans/2026-12-17--eeg-exploration-lab/guidance/README.md, /Users/joshc/develop/museboard-eeg-lab/docs/plans/2026-12-17--eeg-exploration-lab/guidance/SLICE-01-EXPLORATION-WORKBOOK.md, standing instructions in REVIEW-FEEDBACK.md, and reviewer Cycle 001 at `## 2026-12-17T03:02:00-06:00 — Cycle 001 — Slice 1 Kickoff (Empirical Exploration & Channel Comparison)`.

Current authority: Isolated `experiments/eeg-lab/` implementation and read-only exploration in worktree `/Users/joshc/develop/museboard-eeg-lab` (UD-01, UD-03).
Binding user decisions: UD-01 (Marimo + MNE-Python isolated worktree), UD-02 (canonical Linear `DOE-#` IDs), UD-03 (exit-point target: clean, repeatable feature curves answering the 3 concrete data questions).
Do:
1. Follow SLICE-01-EXPLORATION-WORKBOOK.md to inspect synthetic and local read-only captures in `experiments/eeg-lab/notebooks/01_eeg_explorer.py` and document non-personal aggregate answers to the 3 data questions (DOE-113).
2. Add `experiments/eeg-lab/notebooks/02_channel_comparison.py` (L/R `AF7`/`AF8` asymmetry + marker-grouped Welch PSD overlay) and synthetic unit tests for any new helper functions in `experiments/eeg-lab/loader.py` (DOE-119).
Preserve: Strict read-only SQLite `?mode=ro` access, zero personal EEG in Git/logs, untouched root `pyproject.toml`/`uv.lock`/`backend/`/`frontend/`, and untouched sibling worktrees (`museboard`, `museboard-doe-83`).
Verify: `uv run --directory experiments/eeg-lab pytest`, `uv run --directory experiments/eeg-lab ruff check .`, `uv run --directory experiments/eeg-lab marimo check notebooks/01_eeg_explorer.py notebooks/02_channel_comparison.py`, and `git status -sb`.
Excluded from this handoff: Production `backend/` or `frontend/` edits (Slice 2), Butterchurn replacement (Slice 4 ADR gate), physical headband runs (DOE-103), commits or pushes.

Append a timestamped response to Cycle 001 in /Users/joshc/develop/museboard-eeg-lab/docs/plans/2026-12-17--eeg-exploration-lab/guidance/IMPLEMENTER-RESPONSES.md.
For each ID (DOE-113, DOE-119) report addressed/partially_addressed/disputed_with_evidence/blocked, actual changed files, checks/results, skipped work and remaining gaps. Do not edit REVIEW-FEEDBACK.md or declare reviewer acceptance.

End your chat response with one fenced, ready-to-copy prompt for the reviewer naming your exact response section, IDs, changes, evidence, unresolved items and decisions; ask for independent inspection and scoped verification, an appended Cycle 002 review, and the Slice 2 handoff.
```
