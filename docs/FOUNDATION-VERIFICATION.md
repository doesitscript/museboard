# Historical initial-import receipt

Source snapshots and optional source dependencies described below have since
been removed. Current state: [cleanup report](FOUNDATION-CLEANUP.md).

# Foundation verification — 2026-11-23

- `uv sync`: exit 0; resolved 177 packages including optional references,
  installed 26 baseline packages. An upstream package metadata warning corrected
  `>=2.7,!=3.0*,!=3.1*,!=3.2*` to dotted wildcard specifiers during resolution.
- `uv sync --locked`: exit 0; checked the existing 26-package environment.
- Node 24.21.0: `npm install --ignore-scripts --no-audit --no-fund`: exit 0;
  added 288 packages from the source-derived lock.
- `npm run check`: exit 0; Ruff formatting/lint, Pyright (0 errors/warnings),
  Prettier, ESLint and TypeScript compiler passed for the scaffold/config.
- Adapted skill validator: exit 0, `Skill is valid!`.
- Source snapshot hashes, complete source dependency accounting, active document
  links, empty app areas and public-share mirror checked by
  `evidence/foundation-bootstrap/verify-museboard-foundation.py` in the lab
  one-off record. See adjacent JSON verification summary.

Unit tests, coverage measurement, end-to-end tests, browser downloads, Git hooks,
SDK loading, hardware connections, database behavior and deployment were not run:
there is no application behavior to exercise yet. The 80% application coverage
thresholds remain configured. Optional Python packages were resolved, not installed
or runtime-tested. Native SDK support on the intended Mac remains unverified.

This receipt covers the foundation only. Original SDK staging receipts remain
historical; they do not enumerate these newly added foundation files.
