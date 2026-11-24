# Dependencies

- Python runtime: FastAPI, Uvicorn, HTTPX, python-dotenv and websockets.
  Websockets is explicit for the local live-event transport.
- Python development: pytest, pytest-cov, Ruff and HTTPX2 for the installed
  Starlette TestClient; Pyright is provided through npm.
- Frontend/tooling: React, Vite, strict TypeScript, lint/format/type tools,
  Vitest, Playwright and Lefthook. Exact versions are in the root manifests/locks.
- SQLite uses Python's standard library; the local service persists run metadata.
- Native Muse SDK archives/frameworks are referenced in
  [the resource index](../RESOURCE-INDEX.md).

The unused source-course Python dependency group has been removed. Add new
packages only for an approved MuseBoard requirement. The current root manifest/layout serves the approved lab implementation.
Remaining native/Linux work is in [UPCOMING_FIXES](../UPCOMING_FIXES.md).
