# Plan: SQLite Schema Compatibility & Branch-Specific Datasets

## 1. Problem Statement

On 2026-12-18, pointing a `main`-based worktree (`museboard-doe-83`, branch `doe_104/...`) at the SQLite database written by `/Users/joshc/develop/museboard` (branch `DOE-89/implement_full_telemetry_capture_and_open_derived_analytics`) crashed backend startup in `CaptureStore.list()`:

- `Capture` in `backend/capture/models.py` uses Pydantic `extra="forbid"`.
- `DOE-89` persisted three additive fields (`telemetry_stream_counts`, `raw_debug_enabled`, `streams_incomplete`) into `captures.payload_json`.
- Because `DOE-89` is experimental and may never merge into `main` in its current form, treating its database as the shared canonical database breaks `main`-based branches.

## 2. Core Policy (User-Adjusted Decision)

1. **No in-place DB downgrade/fixer scripts.** Never strip or rewrite fields inside a real recording database to make an older branch boot; doing so risks silent metadata loss or corruption.
2. **`main` defines the canonical dataset schema.** Only schemas merged into `main` are considered stable for canonical local storage.
3. **Experimental schema-changing branches own branch-specific datasets.** Any unmerged branch that modifies persisted tables or JSON models (including `DOE-89`) must treat its SQLite DB + recordings folder as a **branch-specific dataset**, isolated from `main` and other worktrees.
4. **External backups + plain-text compatibility tracking.** Keep timestamped backups outside all repo worktrees with the branch/schema in the filename plus a simple compatibility manifest.
5. **Read-only offline consumers stay decoupled.** Analytical workbenches like `DOE-119` (`experiments/eeg-lab/`) open any target dataset strictly read-only (`?mode=ro`) and extract only the columns/fields they need.

---

## 3. Phased Plan

### Phase 1 — Immediate Operational Workflow (Zero Code Changes)

1. **Worktree dataset isolation:**
   - Keep `data/museboard.sqlite` and `recordings/` gitignored and per-worktree.
   - `main`-compatible worktrees use canonical `main`-schema datasets (or seeded synthetic demo captures for UI/preset testing).
   - Experimental schema-changing worktrees (e.g., `DOE-89`) keep their own branch-specific dataset inside that worktree or in an explicit external directory via:
     ```bash
     MUSEBOARD_DB=/path/to/branch-dataset/museboard.sqlite \
     MUSEBOARD_RECORDINGS_ROOT=/path/to/branch-dataset/recordings \
     npm run dev
     ```
2. **External backup folder & naming convention (outside all Git worktrees):**
   - Store backups in a user-owned local folder outside the repos (`~/museboard-backups/`):
     - `museboard-YYYY-MM-DD--main-v1.sqlite`
     - `museboard-YYYY-MM-DD--doe-89.sqlite` (initial snapshot taken 2026-12-18: `~/museboard-backups/museboard-2026-12-18--doe-89.sqlite`, tracked in `~/museboard-backups/COMPATIBILITY.md`)
   - Maintain a short plain-text `COMPATIBILITY.md` alongside the backups recording:
     - Filename & backup date
     - Source branch & commit hash
     - Schema compatibility (`main` v1 vs branch-specific `DOE-89` experimental)
     - Matching `recordings/` path (if applicable)
   - Always take SQLite backups using `sqlite3 <src> ".backup '<dst>'"` (safe even if a process has the DB open in WAL mode) rather than raw `cp` while running.
   - Example `DOE-89` launch command specifying its branch-specific database and recordings root:
     ```bash
     cd /Users/joshc/develop/museboard
     MUSEBOARD_DB="$HOME/museboard-backups/museboard-2026-12-18--doe-89.sqlite" \
     MUSEBOARD_RECORDINGS_ROOT="/Users/joshc/develop/museboard/recordings" \
     npm run dev
     ```

### Phase 2 — Optional Safe Snapshot/Backup Helper (Future Small Slice)

*Requires explicit authorization before implementation.*

- Add a tiny read-only/copy-only CLI helper (e.g., `scripts/backup_dataset.py` or a subcommand) that:
  - Uses Python `sqlite3.Connection.backup()` to create an atomic external backup without modifying the source DB.
  - Stamps date, current Git branch, commit SHA, and SQLite `PRAGMA user_version` into the output filename and appends an entry to `COMPATIBILITY.md`.
  - Never copies personal EEG recordings into Git or `.artifacts/`.

### Phase 3 — Long-Term Schema Versioning & Startup Guard on `main` (Future Slice)

*Requires explicit authorization before implementation.*

1. **Explicit SQLite schema version (`PRAGMA user_version`):**
   - Record an integer schema version in `backend/acquisition/store.py` / `backend/capture/store.py` (`v1` for current `main`).
2. **Fail-fast startup guard on `main` (do not silently drop unknown fields on write):**
   - Keep `ConfigDict(extra="forbid")` on **HTTP API request models** (strict input boundary) and on writable `main` storage models.
   - **Why silent read-ignore is unsafe for read/write paths:** if `main` silently ignored unknown fields on read (e.g., `DOE-89`'s `telemetry_stream_counts`, `raw_debug_enabled`, `streams_incomplete`) and later called `store.save(capture)`, re-serializing the model would silently wipe those fields from `captures.payload_json`.
   - Instead, check `PRAGMA user_version` (and schema compatibility) at startup in `CaptureStore`. If the DB was written by a newer/experimental schema that the running branch does not support, **fail fast** with an actionable error naming the DB path, detected schema/extra fields, supported version, and how to select a compatible dataset via `MUSEBOARD_DB` — instead of crashing with an opaque Pydantic traceback.
   - Read-only offline consumers (`DOE-119` / `experiments/eeg-lab/`) remain free to open any snapshot with `?mode=ro` and project only the fields they need.

---

## 4. Non-Goals & Boundaries

- **Do not** build a branch-switch hook that mutates or strips columns/fields from `data/museboard.sqlite`.
- **Do not** assume `DOE-89` will merge into `main`; keep its dataset explicitly labeled as branch-specific unless/until a reviewed schema migration lands on `main`.
- **Do not** commit real personal recordings, SQLite files, or backup manifests containing personal biosignal metadata into Git.
