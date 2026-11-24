# Plan execution verification

Status: **portable application delivered; full native plan incomplete**.
User approved `docs/PLAN.md` on 2026-11-23. Branch: `feat/macos-lab-implementation`.
Confirmed target: Intel x86_64, macOS 12.7.6, MS-03; firmware unknown.

## Obligation accounting

| ID | Scope | State and evidence |
| --- | --- | --- |
| T01 | Catalog and matching-version preparation | Portable tests pass. All five actual share archives prepared twice; every extracted file inventory verified. |
| T02 | Host/Xcode/framework preflight | Blocker detection passes tests and live host probe. All five frameworks contain x86_64/arm64. Full Xcode absent; 8.0.9 app needs 13.5. Native readiness blocked. |
| T03–T07 | Discovery, connection, EEG, cleanup, logging | Protocol/lifecycle/API/UI fixture tests pass, including cancellation, disconnect failure and cleanup regressions. Real Swift/device path unimplemented. |
| T08 | All five original native sample UI flows | Blocked/unimplemented; no actual Xcode build, native test, launch or BLE session performed. |
| T09 | Local app orchestration | Normal local app smoke shows all five SDKs and actual prerequisites. Isolated browser suite exercises HTTP/WebSocket/SQLite workflow. Live native end-to-end path pending. |
| T10 | SQLite results | Portable persistence tests pass; stores metadata without EEG values. Terminal records protected from stale running writes. |
| T11 | Portable boundary and Linux blocker | Tested explicit Linux rejection, shared typed service/protocol/store; Linux acquisition remains planned. |
| Q01 | Format, lint, types and coverage | See fresh command evidence below; 80% gates retained. |
| Q02 | Browser suite | Two actual Chromium/FastAPI/WebSocket tests with isolated scripted hardware; no physical device claim. |
| Q03 | Full native/hardware acceptance matrix | Not passed. Fifty-five required obligations retained across all five cases. Missing native tests are not_run; no fake passing rows. |

## Preparation evidence

`MUSEBOARD_SDK_ROOT` was set to the existing public `downloads/` directory.
The real `prepare(case, roots)` function succeeded for all five cases on two
consecutive cycles. A separate check rehashed every selected extracted file:
71 files for each 7.x package and 74 for each 8.x package; all matched.
Evidence: `.artifacts/labs/preparation-verification.json`.
No source overlays applied; `input_hash` identifies the original archive and
`.inputs.json` holds the selected file inventory. No vendor source diff exists.
SDK/PDF originals were preserved. Builds were not attempted through an
incompatible toolchain, so repeat native build/runtime acceptance remains open.

## Test-first and review history

Behavioral red/green logs cover catalog/preflight, protocol, preparation, build
commands, service/store/API/CLI, React/browser flows and strict aggregation.
Expected red assertions were observed before implementing behavior. Review added
regressions for graceful disconnect, awaited generator cleanup, acceptance
obligation/version integrity, tamper resistance, SQLite terminal writes and
isolated logs/DerivedData. Import/name errors were corrected before counting
behavioral red evidence. Evidence logs are retained locally under
`.artifacts/labs/implementation-evidence/` (not Git or public share).

## Remaining native dependencies

User authorized continuing implementation with nearby FIXME instructions when
real Muse dependencies prevent progress. The actual helper, original sample
native/UI tests and MS-03 firmware validation remain unimplemented under that
instruction. See [native implementation instructions](../native/macos/README.md),
[requirements](MACOS-REQUIREMENTS.md) and the pending
[adapter/Linux plan](plans/macos-linux-sdk-adapter-non-implemented.md).

`native_adapter` raises an explicit unavailable error. A strict full-matrix
acceptance command emits a unique report and returns nonzero until every
required real obligation has evidence. No automatic OS/Xcode change or native
compatibility claim was made. `pre-baseline` and `alpha` tags are preserved.
No commits or pushes were performed during implementation.

## Fresh command evidence

2026-11-23, after the last code changes, Node 24.21.0 / Python 3.12.12:

| Command / probe | Exit / result |
| --- | --- |
| `npm run verify:macos` | **1**, intentionally nonpassing at native acceptance; earlier stages below passed |
| Included `npm run check` | Exit 0: Ruff format/lint, Pyright (0 errors/warnings), Prettier/ESLint/tsc |
| Included `npm run test:python` | 80 passed; 91.63% coverage, 80% gate retained |
| Included `npm run test:frontend` | 18 passed; 93.03% statements, 80% statement gate retained |
| Included `npm run e2e` | 2 passed; actual accepted WebSockets and graceful isolated server shutdown |
| Native acceptance | `passed: false`, `native_tests_executed: false`, 55 required obligations, five blocked preflights |
| `npm run build` | Exit 0; Vite production bundle emitted |
| Normal app HTTP/Chromium smoke | Five real catalog rows and actual Xcode blocker visible, zero invented EEG samples |
| Independent cleanup reproducer | Timeout finalized failed, transport reaped exactly once within bounded wait |
| `git diff --check` | Exit 0 |

Full final command output: `.artifacts/labs/implementation-evidence/final-verify-macos.log`.
Native report: `.artifacts/labs/mac-acceptance/3548c64dd731461c841d435914fc1d57/report.json`.
Normal application screenshot: `.artifacts/labs/default-ui.png`.

Environment messages: the shell prints `cannot change locale (C.UTF-8)`;
Playwright reports `'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set`.
Neither changes the recorded test results. Stopping the normal smoke server
with SIGINT produced Uvicorn `KeyboardInterrupt` / `asyncio.exceptions.CancelledError`
and child exit 130; all four development/test ports were checked closed afterward.
The isolated browser server shutdown completed normally. These are not native
acceptance evidence.

## Distribution and sources checked

Changed first-party source/configuration and lightweight documentation are
mirrored to the existing public share, with byte hashes checked. Local databases,
working copies, environments, raw signals and verification artifacts are excluded.
Original PDFs remain share-only. Public downloads/vendor source were not changed.

Sources checked: approved `docs/PLAN.md`, project AGENTS/standards/process, exact
five vendor Mac project/header/archive inputs, `config/labs.json`, original
`docs/download-manifest.json`, and current local host/toolchain outputs.
Apple toolchain recommendations and source links remain in `MACOS-REQUIREMENTS.md`.


## Alpha closeout and development reload

User authorized committing/pushing all implementation work and an alpha tag.
The earlier `alpha`/`pre-baseline` tags stay on their original baseline; this
implementation uses a new annotated `v0.1.0-alpha` tag without a version bump.

Fresh closeout checks passed again: 80 Python tests (91.63% coverage), 18
frontend tests (93.03% statements), two browser tests, lint/types and production
frontend build. Development smoke returned HTTP 200 on frontend/API, observed
automatic backend restart after a Python file timestamp change, and verified API
HTTP 200 after that restart. Log: `.artifacts/labs/dev-reload-smoke.log`.
Development dependencies were already configured; Uvicorn automatic reload is
now enabled alongside Vite hot reload. Explicit setup/run commands live in
[PROCESS](PROCESS.md). Native/hardware obligations above remain incomplete.
