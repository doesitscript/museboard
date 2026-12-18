# Copyable Implementer Prompt — Cycle 002 → Slice 2 (`DOE-108`, `DOE-116`, `DOE-117`, `DOE-120`)

Paste the fenced block below into your **Implementer** chat:

```text
Continue MuseBoard EEG Exploration Lab (Slice 2: DOE-108, DOE-116, DOE-117, DOE-120) in /Users/joshc/develop/museboard-eeg-lab (branch DOE-119/implement_isolated_eeg_exploration_lab); feature packet: /Users/joshc/develop/museboard-eeg-lab/docs/plans/2026-12-17--eeg-exploration-lab/guidance/.
You are the implementer; this coordinator chat is the independent reviewer.
The user carries prompts between us. Read /Users/joshc/develop/museboard-eeg-lab/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md, repo AGENTS.md, /Users/joshc/develop/museboard-eeg-lab/docs/plans/2026-12-17--eeg-exploration-lab/guidance/README.md, /Users/joshc/develop/museboard-eeg-lab/docs/plans/2026-12-17--eeg-exploration-lab/guidance/slice_02_with_ai/README.md, reviewer Cycle 002 at `## 2026-12-18T12:50:00-06:00 — Cycle 002 — Slice 1 Independent Review (DOE-113, DOE-119) & Slice 2 Kickoff` in REVIEW-FEEDBACK.md, and your prior response in IMPLEMENTER-RESPONSES.md.

Current authority: Isolated branch `DOE-119/implement_isolated_eeg_exploration_lab` implementation in worktree `/Users/joshc/develop/museboard-eeg-lab` (`UD-01`–`UD-04`). Do not touch `main`, `/Users/joshc/develop/museboard`, or `/Users/joshc/develop/museboard-doe-83`.
Reviewer dispositions: Slice 1 (`DOE-113`, `DOE-119`) is ACCEPTED. Move to Slice 2 (`DOE-108`, `DOE-116`, `DOE-117`, `DOE-120`). Note: Slice 3 (`DOE-118`, `slice_03_hand_on/`) is reserved as Josh's guided hands-on Python/MNE-Python work after Slice 2 passes review — do not implement Slice 3 or `03_mne_epoching_and_artifacts.py`.

Do:
1. Audit and reconcile spectral windowing, frequency resolution, and canonical EEG band-edge definitions across `backend/analysis/spectral.py`, `backend/visualization/transforms/welch_psd.py`, and `experiments/eeg-lab/loader.py` (and inspect whether any frontend spectral/feature path on this branch has the 64-sample `4 Hz` bin issue from `DOE-108`; note `features.ts` lives on `doe_104`, so document cleanly what exists on this branch vs. `doe_104` without touching `museboard-doe-83`).
2. Align to Slice 1's empirically validated baseline (`window_sec = 2.0 s` -> `0.5 Hz` bins, Hann/Welch, explicit canonical band edges, and explicit missing-gap vs. constant/low-amplitude vs. noisy-input semantics per `DOE-117` / `VC-02` — never fabricating zeros across gaps).
3. Add deterministic synthetic unit & parity tests (`DOE-120`) proving:
   - `>90%` band separation on synthetic `6 / 10 / 20 Hz` tones.
   - Cross-mode parity (within explicit documented numerical tolerance) across batch offline review (`backend/analysis/spectral.py`), streaming/replay transform (`backend/visualization/transforms/welch_psd.py`), and `experiments/eeg-lab/loader.py`.
   - Gap-honest behavior: missing intervals produce no fabricated zeros or phantom power; constant valid input stays bounded near zero without NaN/crash; noisy input is preserved as measured variance.
4. Preserve all existing MuseBoard backend/frontend tests and gates (`npm run check:all` or scoped `pytest` + `ruff` + `pyright` + `experiments/eeg-lab` checks). Keep experimental lab dependencies isolated to `experiments/eeg-lab/pyproject.toml` — do not add lab packages to root `pyproject.toml`/`uv.lock`.

Preserve: Strict read-only SQLite `?mode=ro` in `experiments/eeg-lab/`, zero raw personal EEG in Git/logs, untouched sibling worktrees (`museboard`, `museboard-doe-83`), untouched `guidance/approach_idea.md`, `guidance/slice_02_with_ai/`, `guidance/slice_03_hand_on/`, `guidance/discussion/`, and existing DOE-96 inactivity/binding behavior.
Excluded from this handoff: MNE epoching/autoreject (`DOE-118` / Slice 3 — reserved for Josh hands-on), Butterchurn replacement / WebGL2 sandbox (Slice 4 ADR gate), physical headband runs (`DOE-103`), commits or pushes.

Append a timestamped response to Cycle 002 in `/Users/joshc/develop/museboard-eeg-lab/docs/plans/2026-12-17--eeg-exploration-lab/guidance/IMPLEMENTER-RESPONSES.md` with per-ID statuses (`DOE-108`, `DOE-116`, `DOE-117`, `DOE-120`), changed files, exact verification commands/outputs, skipped work, and remaining gaps. Do not edit `REVIEW-FEEDBACK.md` or declare reviewer acceptance.

End your chat response with one fenced, ready-to-copy prompt for the reviewer naming your exact response section, IDs, changes, evidence, unresolved items and decisions; ask for independent inspection and scoped verification, an appended Cycle 003 review, and confirmation that the working tree is clean for Josh's hands-on Slice 3 (`slice_03_hand_on/`).
```
