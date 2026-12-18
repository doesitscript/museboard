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
- **Current authority and provenance:** Isolated lab exploration & notebook implementation inside `/Users/joshc/develop/museboard-eeg-lab/experiments/eeg-lab/` on branch `DOE-119/implement_isolated_eeg_exploration_lab` authorized by Josh (`UD-01`–`UD-03`, 2026-12-17; explicitly reaffirmed to begin branch/plan implementation under `human-relayed-feature-review-alpha` in `UD-04`, 2026-12-18). Production runtime changes (Slices 2, 4, 5) remain gated by slice review and explicit user ADR approval where noted.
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
- **UD-04 (2026-12-18):** Josh gave explicit permission to begin implementing branch `DOE-119/implement_isolated_eeg_exploration_lab` (renamed from `exp/eeg-exploration-lab`) and its plan using `human-relayed-feature-review-alpha`, with the strict guarantee that work stays isolated to `/Users/joshc/develop/museboard-eeg-lab` and does not affect sibling worktrees or other branches (`main`, `DOE-89`, `doe_104`).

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

## 2026-12-18T12:50:00-06:00 — Cycle 002 — Slice 1 Independent Review (`DOE-113`, `DOE-119`) & Slice 2 Kickoff

**Verdict / next actor / current authority:** `accepted` for **Slice 1 (`DOE-113`, `DOE-119`)** · Next actor: **Implementer (Antigravity)** for **Slice 2 (`DOE-108`, `DOE-116`, `DOE-117`, `DOE-120`)** · Authority: Branch `DOE-119/implement_isolated_eeg_exploration_lab` and plan implementation inside isolated worktree `/Users/joshc/develop/museboard-eeg-lab` (`UD-01`–`UD-04`, zero impact on `main` or sibling worktrees).  
**Reviewed inputs:** Implementer response `## 2026-12-18T07:50:00-06:00 — Response to Cycle 001 — DOE-113, DOE-119` in `IMPLEMENTER-RESPONSES.md`; `git diff experiments/eeg-lab/loader.py`; `experiments/eeg-lab/notebooks/02_channel_comparison.py`; `experiments/eeg-lab/tests/test_comparison.py`; `experiments/eeg-lab/README.md`.

| ID | Severity / blocking? | Disposition | Evidence / notes |
| --- | --- | --- | --- |
| `DOE-113` | High / Slice 1 | `resolved` (for Slice 1 empirical exploration) | Independently verified non-personal aggregate answers to all 3 data questions (resting `1–45 Hz` amplitude/DC offset, blink/jaw peaks, top 6 separating features, `2.0 s` / `0.5 Hz` window + `0.25 s` hop + `v_ref_uv=40 µV` / `deadband_uv=1.0 µV`). Real-data BLE packet-burst timing bug (`elapsed_seconds` jitter vs. monotonic `timestamp_us`, `min_gap_sec=0.25`) fixed in `loader.py` and covered by synthetic regression test `test_load_capture_handles_ble_bursty_elapsed_seconds_using_timestamp_us`. Non-personal Notion sync remains a minor follow-up. |
| `DOE-119` | Medium / Slice 1 | `resolved` (for Slice 1 lab deliverables) | Independently inspected `02_channel_comparison.py` and `loader.py` helpers (`_contiguous_slices`, `_prepare_channel_signal`, `compute_lr_asymmetry`, `extract_marker_intervals`, `list_marker_group_labels`, `compute_marker_grouped_psd`). Bandpass filters per contiguous gap-free slice (no filter ringing across gaps); gap-spanning windows omitted; `BASELINE_LABEL` excludes paired ranges; defaults to `Synthetic Ground-Truth`. Minor non-blocking polish: Plotly `lines+markers` on `asym_fig` visually connects across omitted gap windows (optional `NaN` break). |
| `DOE-108` / `DOE-116` / `DOE-117` / `DOE-120` | High / Slice 2 | `open` (active next slice) | Carry forward Slice 1's empirically validated baseline (`2.0 s` Hann/Welch window -> `0.5 Hz` bins, `1–45 Hz` bandpass, canonical EEG band edges, explicit gap omission without zero-fabrication) to reconcile `backend/analysis/spectral.py`, `backend/visualization/transforms/welch_psd.py`, and `experiments/eeg-lab/loader.py` with synthetic + playback parity & gap tests. |

**Independent reviewer verification (2026-12-18):**
- `uv run --directory experiments/eeg-lab pytest` -> **PASS (`6 passed in 3.07s`)** (synthetic fixtures only).
- `uv run --directory experiments/eeg-lab ruff check .` -> **PASS (`All checks passed!`)**.
- `uv run --directory experiments/eeg-lab marimo check notebooks/01_eeg_explorer.py notebooks/02_channel_comparison.py` -> **PASS (exit `0`; sandbox config-path warning only)**.
- `git status -sb` -> **PASS**: zero changes to `backend/`, `frontend/`, root `pyproject.toml`, `uv.lock`, or sibling worktrees; `?mode=ro` preserved; zero raw personal EEG in Git/logs.
- **Residual limitations preserved:** No live interactive browser click-through of `marimo edit` yet; Notion aggregate-stats sync not yet written.

**Decisions needed:** None to start Slice 2 on isolated branch `DOE-119/implement_isolated_eeg_exploration_lab`. (Butterchurn replacement in Slice 4 remains gated by a separate ADR approval; physical headband runs in `DOE-103` remain excluded.)

### Copyable implementer handoff — Cycle 002 (Slice 2: `DOE-108`, `DOE-116`, `DOE-117`, `DOE-120`)

```text
Continue MuseBoard EEG Exploration Lab (Slice 2: DOE-108, DOE-116, DOE-117, DOE-120) in /Users/joshc/develop/museboard-eeg-lab (branch DOE-119/implement_isolated_eeg_exploration_lab); feature packet: /Users/joshc/develop/museboard-eeg-lab/docs/plans/2026-12-17--eeg-exploration-lab/guidance/.
You are the implementer; this coordinator chat is the independent reviewer.
The user carries prompts between us. Read /Users/joshc/develop/museboard-eeg-lab/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md, repo AGENTS.md, /Users/joshc/develop/museboard-eeg-lab/docs/plans/2026-12-17--eeg-exploration-lab/guidance/README.md, reviewer Cycle 002 at `## 2026-12-18T12:50:00-06:00 — Cycle 002 — Slice 1 Independent Review (DOE-113, DOE-119) & Slice 2 Kickoff` in REVIEW-FEEDBACK.md, and your prior response in IMPLEMENTER-RESPONSES.md.

Current authority: Isolated branch `DOE-119/implement_isolated_eeg_exploration_lab` implementation in worktree `/Users/joshc/develop/museboard-eeg-lab` (`UD-01`–`UD-04`). Do not touch `main`, `/Users/joshc/develop/museboard`, or `/Users/joshc/develop/museboard-doe-83`.
Reviewer dispositions: Slice 1 (`DOE-113`, `DOE-119`) is ACCEPTED. Move to Slice 2 (`DOE-108`, `DOE-116`, `DOE-117`, `DOE-120`).

Do:
1. Audit and reconcile spectral windowing, frequency resolution, and canonical EEG band-edge definitions across `backend/analysis/spectral.py`, `backend/visualization/transforms/welch_psd.py`, and `experiments/eeg-lab/loader.py` (and inspect whether any frontend spectral/feature path on this branch has the 64-sample `4 Hz` bin issue from `DOE-108`; note `features.ts` lives on `doe_104`, so document cleanly what exists on this branch vs. `doe_104` without touching `museboard-doe-83`).
2. Align to Slice 1's empirically validated baseline (`window_sec = 2.0 s` -> `0.5 Hz` bins, Hann/Welch, explicit canonical band edges, and explicit missing-gap vs. constant/low-amplitude vs. noisy-input semantics per `DOE-117` / `VC-02` — never fabricating zeros across gaps).
3. Add deterministic synthetic unit & parity tests (`DOE-120`) proving:
   - `>90%` band separation on synthetic `6 / 10 / 20 Hz` tones.
   - Cross-mode parity (within explicit documented numerical tolerance) across batch offline review (`backend/analysis/spectral.py`), streaming/replay transform (`backend/visualization/transforms/welch_psd.py`), and `experiments/eeg-lab/loader.py`.
   - Gap-honest behavior: missing intervals produce no fabricated zeros or phantom power; constant valid input stays bounded near zero without NaN/crash; noisy input is preserved as measured variance.
4. Preserve all existing MuseBoard backend/frontend tests and gates (`npm run check:all` or scoped `pytest` + `ruff` + `pyright` + `experiments/eeg-lab` checks). Keep experimental lab dependencies isolated to `experiments/eeg-lab/pyproject.toml` — do not add lab packages to root `pyproject.toml`/`uv.lock`.

Preserve: Strict read-only SQLite `?mode=ro` in `experiments/eeg-lab/`, zero raw personal EEG in Git/logs, untouched sibling worktrees (`museboard`, `museboard-doe-83`), and existing DOE-96 inactivity/binding behavior.
Excluded from this handoff: MNE epoching/autoreject (Slice 3), Butterchurn replacement / WebGL2 sandbox (Slice 4 ADR gate), physical headband runs (`DOE-103`), commits or pushes.

Append a timestamped response to Cycle 002 in `/Users/joshc/develop/museboard-eeg-lab/docs/plans/2026-12-17--eeg-exploration-lab/guidance/IMPLEMENTER-RESPONSES.md` with per-ID statuses (`DOE-108`, `DOE-116`, `DOE-117`, `DOE-120`), changed files, exact verification commands/outputs, skipped work, and remaining gaps. Do not edit `REVIEW-FEEDBACK.md` or declare reviewer acceptance.

End your chat response with one fenced, ready-to-copy prompt for the reviewer naming your exact response section, IDs, changes, evidence, unresolved items and decisions; ask for independent inspection and scoped verification, an appended Cycle 003 review, and the Slice 3 handoff.
```

## 2026-12-18T13:37:00-06:00 — Cycle 003 — Slice 2 Independent Review (`DOE-108`, `DOE-116`, `DOE-117`, `DOE-120`) & Handoff to Josh (`slice_03_hand_on/`)

**Verdict / next actor / current authority:** `accepted` for **Slice 2 (`DOE-108` on this branch, `DOE-116`, `DOE-117`, `DOE-120`)** · Next actor: **User (Josh)** for hands-on **Slice 3 (`DOE-118`, `guidance/slice_03_hand_on/`)** (no AI implementer prompt needed; implementer pauses while Josh works hands-on).  
**Reviewed inputs:** Implementer response `## 2026-12-18T13:12:00-06:00 — Response to Cycle 002 — DOE-108, DOE-116, DOE-117, DOE-120` in `IMPLEMENTER-RESPONSES.md`; `git diff` across `backend/analysis/models.py`, `backend/visualization/transforms/welch_psd.py`, `frontend/src/visualization/plugins/scientific/{psd-bands.ts,spectrogram-config.ts}`, `experiments/eeg-lab/loader.py`; new parity test suites `backend/tests/visualization/test_spectral_parity_and_gaps.py` and `experiments/eeg-lab/tests/test_parity.py`.

| ID | Severity / blocking? | Disposition | Evidence / notes |
| --- | --- | --- | --- |
| `DOE-108` | High / Slice 2 | `resolved` (on branch `DOE-119/implement_isolated_eeg_exploration_lab`; `doe_104` `features.ts` remains separate per `UD-04`) | Independently confirmed no local 64-sample `4 Hz` DFT exists on this branch. Upgraded `WelchParams`, `psd-bands.ts`, and `spectrogram-config.ts` defaults to Slice 1's empirically validated `512 / 64` (`2.0 s` / `0.5 Hz` bins, `0.25 s` hop) while preserving shared Welch subscription equality (`Phase3Plugins.test.ts`) and `activity_summary_v1`'s `1024`-sample offline review contract. |
| `DOE-116` | High / Slice 2 | `resolved` | Verified `CANONICAL_EEG_BANDS_HZ` (`1–45 Hz`: delta `1–4`, theta `4–8`, alpha `8–13`, beta `13–30`, gamma `30–45`) is now the single source of truth across `backend/analysis/models.py`, `backend/visualization/transforms/welch_psd.py`, `experiments/eeg-lab/loader.py` (AST-verified in backend tests), and `frontend/src/visualization/plugins/scientific/psd-bands.ts`, with aligned `hann_periodic` density Welch scaling. |
| `DOE-117` | High / Slice 2 | `resolved` | Independently verified explicit `VC-02` gap / constant / noisy semantics across `spectral.py`, `welch_psd.py`, and `loader.py` (no fabricated zeros across gaps, bounded zero power on constant input without `NaN`, measured variance preserved on noisy input). |
| `DOE-120` | Medium / Slice 2 | `resolved` | Independently ran both new 6-test synthetic parity suites (`test_spectral_parity_and_gaps.py` and `experiments/eeg-lab/tests/test_parity.py`): `>90%` separation on `6 / 10 / 20 Hz` tones and cross-mode numerical parity verified. |
| `DOE-118` | Medium / Slice 3 | `open` (hands-on user track) | Reserved for Josh's guided hands-on Python + MNE-Python session under `guidance/slice_03_hand_on/README.md` (`experiments/eeg-lab/notebooks/03_mne_epoching_and_artifacts.py`). |

**Independent reviewer verification (2026-12-18):**
- `uv run --directory experiments/eeg-lab pytest` -> **PASS (`12 passed in 2.84s`)**.
- `uv run --directory experiments/eeg-lab ruff check .` -> **PASS (`All checks passed!`)**.
- `uv run --directory experiments/eeg-lab marimo check notebooks/01_eeg_explorer.py notebooks/02_channel_comparison.py` -> **PASS (exit `0`)**.
- `uv run pytest --no-cov backend/tests/analysis/ backend/tests/visualization/test_spectral_parity_and_gaps.py backend/tests/visualization/test_welch_channel_mix.py backend/tests/visualization/test_c24_phase5_remediations.py` -> **PASS (`34 passed in 4.74s`)**.
- `npm run check:python` (`ruff format --check`, `ruff check`, `pyright`) -> **PASS (`113 files already formatted`, `All checks passed!`, `0 errors, 0 warnings, 0 informations`)**.
- `npm run check:frontend` (`prettier --check`, `eslint`, `tsc`) under Node `24.21.0` (`.nvmrc`) -> **PASS**.
- `vitest run --root frontend src/visualization/components/Phase3Plugins.test.ts src/visualization/plugins/scientific/spectrogram-gl.test.ts` under Node `24.21.0` -> **PASS (`2 passed (2)` files, `10 passed (10)` tests)**.
- **Preservation:** Root `pyproject.toml`, `uv.lock`, `?mode=ro`, `guidance/slice_03_hand_on/`, `guidance/approach_idea.md`, `guidance/discussion/`, and sibling worktrees (`museboard`, `museboard-doe-83`) untouched; zero raw personal EEG in Git/logs.
- **Residual limitations preserved:** Playwright E2E (`npm run e2e`) not run in Slice 2; `doe_104` `features.ts` remains on sibling branch `doe_104` per `UD-04` isolation; Slice 4 Butterchurn/WebGL2 ADR gate and `DOE-103` physical headband validation remain open/excluded.

**Closeout / next action:** Slice 1 (`DOE-113`, `DOE-119`) and Slice 2 (`DOE-108` on this branch, `DOE-116`, `DOE-117`, `DOE-120`) are both **accepted**. The working tree on `DOE-119/implement_isolated_eeg_exploration_lab` is verified and ready for Josh to commit (optional checkpoint) and begin **Slice 3 (`guidance/slice_03_hand_on/README.md`)** hands-on. No AI implementer prompt is needed until Josh finishes Slice 3 or requests Slice 4.
