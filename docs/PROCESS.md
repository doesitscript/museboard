# Development process

## Install and run

```bash
cd /Users/joshc/develop/museboard
nvm use
uv sync --locked --group dev
npm ci --include=dev
export MUSEBOARD_SDK_ROOT="/Users/joshc/HomelabSMB/hvh-01-public/apps/muse-sdk/downloads"
npm run dev
```

`uv sync --locked --group dev` installs the Python development tools;
`npm ci --include=dev` installs the frontend/server development tools. Both
sets are already defined in the manifests and lockfiles.

After initial setup, start a new development session with:

```bash
cd /Users/joshc/develop/museboard
nvm use
export MUSEBOARD_SDK_ROOT="/Users/joshc/HomelabSMB/hvh-01-public/apps/muse-sdk/downloads"
npm run dev
```

`npm run dev` is the development command; a separate `--dev` flag is not used.
Vite hot-reloads frontend edits; Uvicorn watches `backend/` and restarts the API
when its Python files change. Stop both with Ctrl+C. The API can restart an
in-progress session during editing, so finish/disconnect before changing backend
code when real native hardware is eventually enabled.

Open http://127.0.0.1:5173; FastAPI binds 127.0.0.1:8000. The Vite proxy forwards
API/WebSocket requests. Export configuration in the launching shell; there is
no automatic .env loader. See [LABS](LABS.md) for overrides and individual commands.

`npm ci` does not install Git hooks or download browsers. `npm run hooks:install`
is explicit. If Chromium is absent, install it with `npm run browsers:install`.

## Approved implementation and checks

[PLAN](PLAN.md) was approved for implementation; [verification](PLAN-VERIFICATION.md)
separates portable tests from real SDK evidence. Future product features need a
reviewed design. Write meaningful failing behavior tests before implementation,
keep vendor examples pristine and preserve unrelated changes. Commit/push only
when asked.

- `npm run check`: Ruff formatting/lint, Pyright, frontend formatting/lint/types.
- `npm run test:python`: pytest with the 80% first-party coverage gate.
- `npm run test:frontend`: Vitest with the 80% coverage gates.
- `npm run check:all`: checks plus both unit suites.
- `npm run build`: production frontend bundle.
- `npm run e2e`: isolated browser/FastAPI/database suite using scripted hardware.
- `npm run verify:macos`: first-party checks, browser suite, then strict native
  acceptance. Currently exits nonzero because required native tests cannot run.

Automated portable tests use disposable databases and explicit adapters. The
normal application never substitutes simulated hardware for a missing native
helper. Do not weaken checks, silently skip native rows, or count fixtures as
hardware evidence. Document blocked dependencies with nearby FIXME instructions.
