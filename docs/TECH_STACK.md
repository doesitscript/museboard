# Technology foundation

| Area | Implementation |
| --- | --- |
| Backend | Python 3.12, uv, FastAPI/Uvicorn; typed lab service and CLI |
| Transport | Local HTTP and versioned WebSocket events; bounded decoder |
| Persistence | SQLite through the standard library, metadata only |
| Frontend | React, Vite, strict TypeScript; bounded live EEG chart and lab results |
| Python quality | Ruff, Pyright, pytest with 80% coverage gate |
| Frontend quality | ESLint, Prettier, tsc, Vitest/Testing Library with 80% gate |
| Browser checks | Playwright 1.61.0, isolated FastAPI/SQLite/scripted hardware |
| Hardware | Matching static LibMuse framework per release; Swift helper pending |

Use Node 24.21.0 (`.nvmrc`) and Python 3.12.12 (`.python-version`). Root manifests
and lockfiles own dependencies. Uvicorn uses websockets-sansio; websockets is an
explicit runtime dependency. HTTPX2 is test tooling for the installed Starlette
TestClient, avoiding its deprecated legacy HTTPX fallback.

A static Objective-C framework cannot be loaded directly by FastAPI. The intended
native boundary is a per-SDK Swift worker, with callbacks/run loop on the native
side and validated JSON lines on the Python side. Production native creation
currently raises an explicit unavailable error. See [native work](../native/macos/README.md)
and [Linux changes](LINUX-PORT.md). No Python Muse wrapper was selected.
