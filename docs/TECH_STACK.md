# Technology foundation

| Area | Implementation |
| --- | --- |
| Backend | Python 3.12, uv, FastAPI/Uvicorn; typed lab service and CLI |
| Transport | Local HTTP and versioned WebSocket events; bounded decoder |
| Persistence | Durable SQLite metadata/markers/indexes; opt-in append-only NDJSON signal files and streaming CSV export |
| Frontend | React, Vite, strict TypeScript; bounded live EEG chart and lab results |
| Python quality | Ruff, Pyright, pytest with 80% coverage gate |
| Frontend quality | ESLint, Prettier, tsc, Vitest/Testing Library with 80% gate |
| Browser checks | Playwright 1.61.0, isolated FastAPI/SQLite/scripted hardware |
| Hardware | Pinned OpenMuse 0.1.8 + Bleak 3.1.0 default; explicit LibMuse Swift worker for SDK investigations |

Use Node 24.21.0 (`.nvmrc`) and Python 3.12.12 (`.python-version`). Root manifests
and lockfiles own dependencies. Uvicorn uses websockets-sansio; websockets is an
explicit runtime dependency. HTTPX2 is test tooling for the installed Starlette
TestClient, avoiding its deprecated legacy HTTPX fallback.

A static Objective-C framework cannot be loaded directly by FastAPI. The intended
native boundary is a per-SDK Swift worker, with callbacks/run loop on the native
side and validated JSON lines on the Python side. Production creation verifies
SDK inputs and builds/reuses a fingerprinted worker bundle. Acquisition readiness
is separate from the full-Xcode gate for original sample builds. See [native work](../native/macos/README.md)
and [Linux changes](LINUX-PORT.md). OpenMuse was selected for independent MS-03 acquisition; it does not link the
selected vendor sample SDK. See [transport architecture and limits](bluetooth/recommendation.md).

First-pass observation review uses directly declared NumPy 2.5.5/SciPy 1.18.1 for
bounded Welch spectra and relative-alpha summaries. Analysis is separate from
acquisition, with private content-identified JSON per capture and a grouped React
review UI. [Workflow and contracts](observations/README.md).
