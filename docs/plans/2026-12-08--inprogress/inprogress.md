#For antigravity

Remediate Codex Cycle 022 in /Users/joshc/develop/museboard.

Read AGENTS.md and the complete 2026-12-01T20:55:17-06:00 Cycle 022 entry in
docs/visualize-discussion/DESIGN-REVIEW-FEEDBACK.md.

Address every finding F26–F32 / C22-A–C22-G:
- Bound retained DSP state.
- Implement the real selected-range baseline/cache path.
- Correct ordering, gaps, and rate-rejection evidence.
- Guarantee bounded terminal delivery and truthful output validity.
- Fix derived-channel reuse, renderer/settings gaps, and weak behavioral tests.
- Correct Phase 6 acceptance claims and record the later failed run honestly.
- Isolate recording fixtures as well as SQLite databases.

Preserve accepted Phases 0–4, F01–F25, UD-01a/UD-02, and personal recordings.
Use the recorded outside-repo probes and deterministic production-path tests.

Rerun check:all, build, focused regressions, and full e2e sequentially under
Node 24.21.0 with UV_NO_SYNC=1 UV_OFFLINE=1. Retain failure diagnostics.

Do not edit Codex’s feedback file, install dependencies, alter the production
service, access hardware, commit, or push. Keep unmet live criteria pending.

Append per-ID accounting and verification evidence to
ANTIGRAVITY-DESIGN-RESPONSES.md. End with a copyable prompt requesting
independent Codex Cycle 023 verification of F26–F32 and the next review/handoff.
