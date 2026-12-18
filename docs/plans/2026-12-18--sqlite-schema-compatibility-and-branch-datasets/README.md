# SQLite Schema Compatibility & Branch-Specific Datasets Plan

**Created:** 2026-12-18  
**Status:** Proposed (documentation/planning slice; zero runtime code changes)  
**Trigger:** Opening a `DOE-89`-written `museboard.sqlite` from a `main`-based worktree (`doe_104`) failed uvicorn startup with Pydantic `extra_forbidden` errors on `Capture` (`telemetry_stream_counts`, `raw_debug_enabled`, `streams_incomplete`).

## Core Decision

1. **`main` owns the canonical SQLite schema.** Experimental or unmerged branches that add or change persisted fields (such as `DOE-89`, whose merge status is undecided) must **not** be treated as stable canonical database owners.
2. **Schema-changing branches use branch-specific datasets.** Instead of mutating the canonical `main` database or running a risky in-place "downgrade" script when switching branches, each experimental branch keeps its own isolated dataset (`MUSEBOARD_DB` + `MUSEBOARD_RECORDINGS_ROOT`) and external timestamped backups.
3. **Long-term code guard on `main`:** Add explicit SQLite `schema_version` (`PRAGMA user_version`) + clear startup mismatch diagnostics (and optional forward-compatible read policy for persisted JSON rows) while keeping `extra="forbid"` on HTTP API inputs.

## Contents

- [PLAN.md](PLAN.md) — Full operational policy, external backup + compatibility manifest convention, and phased technical plan (Phases 1–3).
