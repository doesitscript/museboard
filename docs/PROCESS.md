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

## What the installation output means

`npm ci --include=dev` installs the locked Node packages, including development
packages. It does not start development servers or run this project's checks,
tests or build. There is no root install hook for those operations. The `added`
and `audited` summary followed by your shell prompt is expected.

| Command | Purpose |
| --- | --- |
| `uv sync --locked --group dev` | Install Python runtime and development dependencies |
| `npm ci --include=dev` | Install Node runtime and development dependencies |
| `npm run check:all` | Format/lint/type checks plus Python and frontend unit tests |
| `npm run build` | Compile the production frontend bundle |
| `npm run e2e` | Run isolated browser/API tests; requires installed Chromium |
| `npm run dev` | Start frontend and backend with automatic reload |

After installation, run these explicitly when you want verification:

```bash
npm run check:all && npm run build && npm run e2e
```

The audit summary reports known dependency vulnerabilities; it did not prevent
this install or suppress any project test output. Keep audits enabled for normal
use and teaching. For a single install with quieter output, use:

```bash
npm ci --include=dev --no-audit --no-fund
```

These flags affect that command only. You can still run `npm audit` separately.
A standalone audit returns nonzero when it finds vulnerabilities; that differs
from the successful install summary. No dependency upgrades or forced audit fixes
are needed just to proceed with the development workflow. Dependency remediation
is a separate change requiring review and verification.

Sources: [npm ci](https://docs.npmjs.com/cli/v11/commands/npm-ci/),
[npm audit](https://docs.npmjs.com/cli/v11/commands/npm-audit/).

## Continue into development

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
code when using real hardware.

Open http://127.0.0.1:5173; FastAPI binds 127.0.0.1:8000. The Vite proxy forwards
API/WebSocket requests. Export configuration in the launching shell; there is
no automatic .env loader. See [LABS](LABS.md) for overrides and individual commands.

`npm ci` does not install Git hooks or download browsers. `npm run hooks:install`
is explicit. If Chromium is absent, install it with `npm run browsers:install`.

## Sharing a branch

When two people work on the same branch, pull before editing and again after
committing, before pushing:

```bash
git pull --no-rebase
# Edit files, review git diff, then stage and commit your work.
git pull --no-rebase
git push
```

Merge-based pulls preserve both people's published commits. If a pull reports
conflicts, resolve the named files, stage them and complete the merge with
`git commit` before pushing. If a push is rejected because the remote advanced,
repeat the pull, resolve any conflicts and push again. Keep private recordings
and credentials ignored. Each collaborator can make merging the default for
their current branch with:

```bash
git config --local "branch.$(git branch --show-current).rebase" false
```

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

## Individual test names and results on every run

Project test runners default to individual test output, including successful
tests. No extra verbosity flag is needed:

| Command | Output |
| --- | --- |
| `npm run test:python` or `uv run pytest` | pytest verbose output: each test identifier and `PASSED`/`FAILED` result |
| `npm run test:frontend` | Vitest verbose reporter: each readable test description and result |
| `npm run e2e` | Playwright list reporter: each browser test description and result |
| `npm run check:all` | Quality checks, followed by individual Python and frontend test results |

The defaults live in `pyproject.toml` (`-v`), `frontend/vite.config.ts`
(`reporters: ["verbose"]`) and `playwright.config.ts` (`reporter: "list"`).
These apply to direct runner use as well as npm scripts. Prefer these defaults
for teaching and everyday development; do not use `-q` or a summary-only reporter
when individual results are wanted. Coverage tables and aggregate totals still
appear after the individual results.

Run all portable verification with:

```bash
npm run check:all && npm run build && npm run e2e
```

`npm ci` still installs dependencies only. `npm run dev` starts the servers;
it does not implicitly run tests. The full native gate remains separate in
`npm run verify:macos` and still reports missing native/hardware obligations.

Reporter references: [pytest verbosity](https://docs.pytest.org/en/stable/how-to/output.html),
[Vitest verbose reporter](https://vitest.dev/guide/reporters),
[Playwright list reporter](https://playwright.dev/docs/test-reporters#list-reporter).

## Acquisition choice and longer scenarios

OpenMuse/Bleak is the default MS-03 acquisition path. `uv sync --locked --group dev`
installs it from the pinned Git revision; diagnostic checkouts are not required.
Only original sample preparation/build and explicit `MUSEBOARD_TRANSPORT=libmuse`
need SDK archives. Restart the backend after changing transport. See
[recommendation and annotated tree](bluetooth/recommendation.md).

Optional [N10 scenarios](testing/scenarios/N10-long-running.md) exercise a real
local service with synthetic or live hardware input. Run `--seconds 10` for a
smoke test or `--seconds 600` for ten minutes after the first EEG event. Hardware
requires `--allow-hardware`; synthetic mode refuses the hardware server before
scanning. These are not implicit install/dev hooks. The [registry](testing/scenarios/README.md)
records additional fixtures and precise validations still needing work.

## Pending validation contracts

`backend/tests/labs/test_openmuse_pending.py` contains four explicitly skipped
TODO tests for contact quality, reference timing, packet loss/order and
power-off/keepalive behavior. Default verbose pytest output shows their names
and `SKIPPED`; `-rs` also prints the reasons. Skips are not passes and do not
satisfy hardware/native acceptance. [Validation TODO](bluetooth/VALIDATION-TODO.md)
lists affected areas, pseudocode and the work needed before enabling each test.

## Optional upstream reconnect experiment

The product still uses the locked worker. `MUSEBOARD_OPENMUSE_VARIANT` selects
only the separate [experimental CLI](../lab/experiments/openmuse-reconnect/README.md);
use its baseline/reconnect help commands to inspect options. It is not a new
production SDK setting, and it must not run alongside an active dashboard session.
Activity-labeled recording is implemented: see [capture usage](ACTIVITY-CAPTURE.md).


## Durable recordings and markers

The existing `npm run dev` command serves the new dashboard controls. Start range /
End range collects one labeled snippet; Start recording supports longer capture
with point/range markers. [ACTIVITY-CAPTURE](ACTIVITY-CAPTURE.md) explains timestamp
corrections, exact-range CSV and metadata downloads.

Default metadata is now `data/museboard.sqlite`, with a non-destructive backup
migration from `.work/museboard.sqlite` when needed; explicit `MUSEBOARD_DB` wins.
Signal files default to ignored `recordings/`; `MUSEBOARD_RECORDINGS_ROOT` overrides
that location. Keep private storage outside public source mirrors and back up the
metadata database plus signal files together while the application is stopped.

[Individual capability runs and fast experimental switching](../lab/experiments/README.md)
records source identity, activation, rollback and limits for each option.

## Activity observation workflow

[Observation recording/review](observations/README.md) uses the same `npm run dev`.
Choose an Activity preset, add observation labels, Start range / End range, then
Generate review. [Label definitions and private note naming](observations/labels/README.md)
include `invisible_light_manipulation` and `incantation_observation`.
`backend/tests/analysis/` and `e2e/observations.spec.ts` verify source/read/reopen
boundaries with synthetic data; physical signal interpretation remains separately
unvalidated. No model installation is needed.


## Bookmark continuity and recovery verification

```bash
uv run pytest backend/tests/labs/test_bookmark_continuity.py --no-cov
npx vitest run --root frontend src/CapturePanel.test.tsx src/recovery/useSessionRecovery.test.tsx
npx playwright test e2e/bookmark-recovery.spec.ts
```

These are synthetic checks. The full suite still enforces coverage; the focused
Python command disables coverage reporting only for that narrow diagnostic run.
[Operator steps and limits](observations/BOOKMARKS-AND-RANGES.md).
