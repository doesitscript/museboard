# N18 — recording, markers and snippet extraction

Portable evidence: `backend/tests/labs/test_capture.py`, `test_capture_api.py`,
`test_recording_storage.py`, frontend capture/controller tests and
`e2e/capture.spec.ts`. They use only synthetic signals and isolated files/SQLite.

Covered: opt-in capture; point/range click times; retrospective corrections and
originals; range ordering; exact indexed extraction; export/reopen; writer overflow,
file/manifest failure; interrupted-prefix recovery; non-destructive metadata
migration; and browser reload reattaching to the same live owner.

Physical-device acceptance is explicitly deferred by the user: the latest scan found zero Muse
candidates. With a powered unplugged MS-03, collect a short range and point tag,
stop, export/reopen, compare CSV bounds to markers, then disconnect cleanly.
Retain recordings locally; report only counts/status, never raw personal values.

Before unattended capture: extended resource/disk/index checks, real backup and
restore, abrupt process/power failure, and sustained hardware acquisition. N13/N14
still gate timing/contact/interpretation claims; no automatic classifier or
point-surrounding window is implemented. [Usage](../../ACTIVITY-CAPTURE.md).

The user confirmed the headband is off and unavailable for now. TODO N18 comments
identify synthetic fixtures and the production capture hook awaiting live evidence;
no further scans or personal recordings are part of this validation turn.
