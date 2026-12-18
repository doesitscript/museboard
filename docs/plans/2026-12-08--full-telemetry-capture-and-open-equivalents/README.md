# Full MS-03 telemetry capture & open-source LibMuse equivalents — draft plan

Requested December 8, 2026. **High-priority draft / planning only:** this packet
organizes every available Muse S Athena (`MS-03`) data stream, identifies exact
gaps and blockers (including what is permanently unavailable vs. what can be
delivered via open-source equivalents over `OpenMuse/Bleak`), and lays out an
AI-executable phased implementation plan. Requires design review before code
changes.

Delivery tracking: [DOE-88](https://linear.app/doesitscript/issue/DOE-88) groups
[DOE-89](https://linear.app/doesitscript/issue/DOE-89) (phases 1–4),
[DOE-90](https://linear.app/doesitscript/issue/DOE-90) (shared hub), and
[DOE-91](https://linear.app/doesitscript/issue/DOE-91) (selected Track 3
NiceGUI + Lichtblick and Phase 5 integration), in that dependency order.
The user selected Track 3 on December 9, 2026; implementation remains pending.

- Origin: [UPCOMING_FIXES.md](../../../UPCOMING_FIXES.md#L41-L42) (*Proposed features and UX spikes* — full live telemetry capture & open-source LibMuse equivalents).
- Full signal, acronym, and blocker reference: [MUSE-TELEMETRY-AND-CAPTURE-AUDIT.md](../../MUSE-TELEMETRY-AND-CAPTURE-AUDIT.md).
- Item-by-item gap/blocker matrix, phased roadmap, and AI execution contract: [PLAN.md](PLAN.md).

## Running `DOE-89` with its branch-specific database

Because `DOE-89` (`DOE-89/implement_full_telemetry_capture_and_open_derived_analytics`) persists additional experimental `Capture` fields (`telemetry_stream_counts`, `raw_debug_enabled`, `streams_incomplete`), its SQLite database is a **branch-specific dataset** and is not compatible with `main`-based worktrees.

Run the app from the `DOE-89` worktree, explicitly specifying both `MUSEBOARD_DB` (SQLite metadata file) and `MUSEBOARD_RECORDINGS_ROOT` (matching recordings directory) in the command environment (`backend/acquisition/service.py` reads these before falling back to `./data/museboard.sqlite` and `./recordings/`):

```bash
# Default DOE-89 worktree dataset:
cd /Users/joshc/develop/museboard
MUSEBOARD_DB="/Users/joshc/develop/museboard/data/museboard.sqlite" \
MUSEBOARD_RECORDINGS_ROOT="/Users/joshc/develop/museboard/recordings" \
npm run dev

# Or against an external DOE-89 backup snapshot:
cd /Users/joshc/develop/museboard
MUSEBOARD_DB="$HOME/museboard-backups/museboard-2026-12-18--doe-89.sqlite" \
MUSEBOARD_RECORDINGS_ROOT="/Users/joshc/develop/museboard/recordings" \
npm run dev
```

See [SQLite Schema Compatibility & Branch-Specific Datasets](../2026-12-18--sqlite-schema-compatibility-and-branch-datasets/PLAN.md) for the full dataset policy and backup conventions.
