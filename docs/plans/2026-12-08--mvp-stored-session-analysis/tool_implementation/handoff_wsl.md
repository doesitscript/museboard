# PlotJuggler Windows setup handoff

Date: 2026-12-09

## Windows work completed

- Confirmed Windows 11 x64. `winget` had no package in its community source;
  the Microsoft Store source required an agreement, which was not accepted.
- Downloaded the official PlotJuggler 4.2.1 Windows x64 portable ZIP and verified
  SHA-256 `d558d888ce501352b175c96a5f5cdda392c6f1842dd9c0631263f4c87ebd43c3`
  against the GitHub release metadata.
- Extracted the intact portable package under
  `%LOCALAPPDATA%\MuseBoard\PlotJuggler\app-4.2.1`. File metadata reports 4.2.1;
  `--version` and `--help` both exited with code 0.
- Opened a synthetic CSV with a nonzero elapsed-time origin in the GUI. The CSV
  Loader preview showed `elapsed_seconds`, `sample_seconds`, and four channel
  columns. No private recording was opened.
- The loader defaults to `Number of Rows`. Correct use still requires selecting
  `Selected Column` and `elapsed_seconds`, completing the import, checking the
  displayed offset, and saving/reopening a layout. GUI automation was not reliable,
  so the test window was closed without accepting the import. The synthetic CSV
  remains under the same local app-data directory for a manual smoke test.
- `127.0.0.1:8000` accepts a TCP connection from Windows. This proves only that a
  listener is present; no capture was selected, read, exported, or verified.
- No additional Marketplace plugin or MCP bridge was configured. The optional
  bridge was not part of this Windows setup pass.

## Work for the normal Python/Bash/WSL environment

1. Run `backend/tests/analysis/test_plotjuggler_export.py`,
   `backend/tests/analysis/test_observation_review.py`, and
   `backend/tests/analysis/test_algorithm_api.py` with the repository's normal
   Linux/WSL Python environment. The focused exporter tests pass on Windows
   (13 tests), but the Windows host has coverage-database locking and existing
   `fcntl`, filesystem timestamp, symlink, and hard-link limitations that prevent
   treating it as the project's regression environment.
2. Run the repository's Ruff and Pyright checks in that environment for
   `backend/analysis/source.py`, `backend/analysis/spectral.py`,
   `experiments/plotjuggler`, and the focused test. Ruff passes on Windows;
   Pyright passed before the final empty-revision guard.
3. Do not export a real recording until the colleague confirms its explicit
   capture ID and canonical SHA-256 and confirms it is stopped. Check
   `/api/sessions/current` first; use the local manifest API and the existing
   canonical file. Do not choose a newest capture, open live SQLite across the
   Windows/WSL boundary, or copy a database. Keep any resulting export private.

## Remaining Windows acceptance

On the Windows desktop, reopen the synthetic CSV and set the time axis to
`Selected Column` / `elapsed_seconds` (not `Number of Rows`). Confirm the
nonzero elapsed origin is preserved, plot the numeric channel columns, then
save and reopen an unbound layout. Only after that smoke test should the same
workflow be attempted with the colleague's explicitly confirmed private capture.
Keep real signal values, screenshots, and exports out of Git and prompts.
