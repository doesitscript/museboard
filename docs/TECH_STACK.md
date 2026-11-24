# Technology foundation

Adapted from UnderCover; this is a development baseline, not a running app.

| Area | Foundation | State |
| --- | --- | --- |
| Backend | Python 3.12, uv, FastAPI, Uvicorn, HTTPX, python-dotenv | Dependencies configured; no service/API implemented |
| Persistence | SQLite through Python's standard library | Candidate initial baseline; no database/schema created |
| Frontend | React, Vite, strict TypeScript | Tooling configured in `frontend/`; no screen or entry point |
| Python quality | Ruff, Pyright, pytest, pytest-cov | Lint/type tools usable; tests wait for behavior |
| Frontend quality | ESLint, Prettier, tsc, Vitest, Testing Library, coverage-v8 | Configured; no UI tests yet |
| Browser checks | Playwright 1.61.0 | Runner installed; no browsers downloaded or app tests yet |
| Git checks | Lefthook | Config provided; hook installation is explicit after Git initialization |
| Hardware | Vendor LibMuse macOS package | Stored on public share; native integration not implemented |

Use Node 24.21.0 from `.nvmrc` and Python 3.12.12 from `.python-version`, matching
the inspected source. Root package manifests/locks manage the whole repo.
UnderCover's `dashboard/` maps to MuseBoard's `frontend/`.

Core Python dependencies cover the future service. Every other source-project
Python dependency is retained in the optional `undercover-reference` group in
`pyproject.toml`; it is not installed by default. This includes model SDKs,
notebooks, AWS and PostgreSQL tooling, none of which is a product decision.
The complete original manifests and locks are in `reference/undercover/`.
See [dependency mapping](DEPENDENCIES.md).

A browser frontend will need a Mac-side native SDK bridge; FastAPI alone does
not load the Objective-C framework. Bridge language/IPC and exact macOS support
remain design decisions. No Python Muse wrapper has been selected.
