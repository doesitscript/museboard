# Dependencies

- Python runtime: FastAPI, Uvicorn, HTTPX and python-dotenv.
- Python development: pytest, pytest-cov and Ruff; Pyright is provided through npm.
- Frontend/tooling: React, Vite, strict TypeScript, lint/format/type tools,
  Vitest, Playwright and Lefthook. Exact versions are in the root manifests/locks.
- SQLite is available through Python's standard library; no database exists yet.
- Native Muse SDK archives/frameworks are referenced in
  [the resource index](../RESOURCE-INDEX.md).

The unused source-course Python dependency group has been removed. Add new
packages only for an approved MuseBoard requirement. A full review of frontend
package choices and project layout remains in [UPCOMING_FIXES](../UPCOMING_FIXES.md).
