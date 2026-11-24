# Plan execution verification

Status: **portable application delivered; full native plan incomplete**.
User approved `docs/PLAN.md` on 2026-11-23. Branch: `feat/macos-lab-implementation`.
Confirmed target: Intel x86_64, macOS 12.7.6, MS-03; OpenMuse reported firmware 3.1.29.

## OpenMuse investigation and Bluetooth documentation

User authorized a live attempt with OpenMuse. Checked out
`DominiqueMakowski/OpenMuse` at `a9be252188321e269537eabf609bc207be293f8c`
and installed package 0.1.8 in an isolated diagnostic environment. Its source
discovery, connection/initialization and decoder were exercised on MS-03:
one Muse found, GATT connected, 29 notifications, 150 decoded EEG samples,
then halt/unsubscribe/disconnect. No raw signal values were saved. The eight-
channel preset includes auxiliary inputs; no electrode-contact or timestamp-
accuracy claim is made. Four upstream encoding tests also passed.
Evidence: `.artifacts/labs/live-openmuse.json` and
`.artifacts/labs/openmuse-protocol-tests.log`.

Method reports, the plain-language status table, potential blockers, next checks,
source resources and Xcode explanation now live in [docs/bluetooth](bluetooth/README.md).
Historical root doc filenames are link-preserving pointers. OpenMuse success
does not count as passing the LibMuse release matrix or production integration.

## Post-reboot physical results — 2026-11-24

Independent Bleak saw 26 BLE advertisers, found one Muse, connected to its GATT
interface, confirmed the Athena data characteristic and disconnected. The
Athena-specific muse-lsl driver then streamed real EEG; the final repeated check
received 166 samples, halted acquisition and disconnected. No raw EEG values
were retained. This is a working independent transport, not a LibMuse SDK pass.
Evidence: `.artifacts/labs/live-muselsl-reboot.json` and the repeatable command in
[third-party diagnostics](THIRD-PARTY-DIAGNOSTICS.md).

Native LibMuse 8.0.5 reaches connected but reports an internal StartStreaming
exception and BadStateError before EEG. Model-aware preset and timing trials,
and an acknowledged developer halt command, did not resolve it; those native
trial changes were removed. muse-js physically selected Muse but failed on a
legacy characteristic absent on Athena. Its result is in
`.artifacts/labs/thirdparty-js.json`; native API failure metadata is in
`.artifacts/labs/live-api-reboot.json`. All original SDK acceptance rows remain.

Fresh `npm run check:all` returned exit 0: 105 Python tests, 19 frontend tests,
and unchanged coverage gates. A frontend fixture race was fixed by awaiting
subscription readiness before emitting the mock EEG event. Evidence:
`.artifacts/check-after-reboot.log`. The native 8.0.5 fixture runner also returned
exit 0 for 11 checks in `.artifacts/labs/native-helper/post-reboot-linked.log`.

The reboot interrupted Xcode extraction. The managed role now stages and hashes
a local installer before expansion, using standard fetch over the inventory
server connection on this controller. Preview/lint passed; live apply resumed.
Logs: `/tmp/xcode-local-cache-{lint,preview,apply}.log`. Installation and native
sample tests remain pending; no full-plan completion is claimed.

## Obligation accounting

| ID | Scope | State and evidence |
| --- | --- | --- |
| T01 | Catalog and matching-version preparation | Portable tests pass. All five actual share archives prepared twice; every extracted file inventory verified. |
| T02 | Host/Xcode/framework preflight | Blocker detection passes tests and live host probe. All five frameworks contain x86_64/arm64. Full Xcode absent; 8.0.9 app needs 13.5. Native readiness blocked. |
| T03–T07 | Discovery, connection, EEG, cleanup, logging | Real Swift worker and Python process ownership are present, with core and vendor-object fixture tests. Live headband acceptance remains pending. |
| T08 | All five original native sample UI flows | Blocked/unimplemented; no actual Xcode build, native test, launch or BLE session performed. |
| T09 | Local app orchestration | Normal local app smoke shows all five SDKs and actual prerequisites. Isolated browser suite exercises HTTP/WebSocket/SQLite workflow. Live native end-to-end path pending. |
| T10 | SQLite results | Portable persistence tests pass; stores metadata without EEG values. Terminal records protected from stale running writes. |
| T11 | Portable boundary and Linux blocker | Tested explicit Linux rejection, shared typed service/protocol/store; Linux acquisition remains planned. |
| Q01 | Format, lint, types and coverage | See fresh command evidence below; 80% gates retained. |
| Q02 | Browser suite | Two actual Chromium/FastAPI/WebSocket tests with isolated scripted hardware; no physical device claim. |
| Q03 | Full native/hardware acceptance matrix | Not passed. Fifty-five required obligations retained across all five cases. Missing native tests are not_run; no fake passing rows. |

## Preparation evidence

## 2026-11-24 continuation evidence

`npm run check:all` returned exit 0: 105 Python tests and 19 frontend tests.
Python and frontend quality/type checks passed with their existing coverage
gates. `npm run build` and `npm run e2e` returned exit 0; two browser tests
passed against the isolated scripted hardware server. Current command logs:
`/tmp/museboard-native-full-check.log`, `/tmp/museboard-native-production-build.log`
and `/tmp/museboard-native-e2e.log`. These are portable application evidence,
not physical acquisition evidence.

The MS-03 compatibility regression first failed for both 7.x cases (`ready`
instead of `blocked`), then all four version cases passed after adding the
vendor-release-note guard. The actual API now reports the two 7.x cases blocked
for MS-03, 8.0.0/8.0.5 ready for acquisition, and 8.0.9 blocked by macOS 13.5.
Red/green logs: `/tmp/museboard-athena-readiness-{red,green}.log`.

The actual API scan completed HTTP 200 with zero devices on the prior attempt.
No MS-03 EEG session is claimed. The fresh scan again returned zero devices.
The Xcode archive's server-local SHA-256 matched its pin. The Mac's SMB EOF
read stalled, so host automation now uses the standard server-local verification
module. Archive retention and verified Downloads duplicate removal completed.
Extraction stopped before mutation: 23,173,246,976 free bytes were below the
26,054,155,437-byte requirement. Xcode first launch, original sample builds and
XCTest remain pending space. Live log: `/tmp/xcode-full-apply.log`.

### Earlier SDK preparation evidence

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

## OpenMuse integration and operational scenarios — 2026-11-24

Default acquisition is pinned OpenMuse 0.1.8
(`a9be252188321e269537eabf609bc207be293f8c`) over Bleak 3.1.0. Readiness and
worker startup verify installed version and Git source identity. LibMuse remains
explicitly selectable; independent OpenMuse acquisition does not pass any
original vendor SDK acceptance row. The UI identifies transport, contact-unknown
status, known reliability gap and sample-relative time before/during acquisition.

| Command / obligation | Fresh result |
| --- | --- |
| `npm run check:all` | Exit 0: format/lint/types, 151 Python tests passed, four explicit pending-validation placeholders skipped, 21 frontend tests passed; 80% coverage gates retained |
| `npm run build` | Exit 0; production Vite bundle emitted |
| `npm run e2e` | Exit 0; two scripted browser/API tests, including reconnect and transport-attributed persisted results |
| N10 synthetic / 600 seconds | Exit 0; 52,711 four-channel events observed/persisted; real HTTP/WS and temporary SQLite |
| N10 live MS-03 / 60 seconds | Exit 0; 15,252 four-channel events; successful cleanup |
| N10 live MS-03 / requested 600 seconds | **Exit 1**; early Bluetooth connection loss after 129,546 backend samples; underlying cause unconfirmed |
| N10 live MS-03 / requested 120 seconds after reconnect | **Exit 1**; Bluetooth connection lost after 16,748 observed samples; cause unconfirmed |
| Actual dashboard reconnect | Exit 0; EEG displayed, sample-relative clock and contact-unknown labels verified, clean disconnect |
| `uv run python -m backend.labs.acceptance` | **Exit 1**; `passed: false`, `native_tests_executed: false`, 55 original SDK obligations still unproved/nonpassing |

Quality/build/browser/strict-native output is retained in
`.artifacts/labs/implementation-evidence/openmuse/`. Exact coverage percentages
are in `quality.log`. N10 metadata-only receipts and outcomes are listed in
[the scenario guide](testing/scenarios/N10-long-running.md).

Tests first exposed packet/lifecycle errors, invalid pre-start controls,
clock/source attribution and a finished-WebSocket reader race before fixes.
The installed Starlette 1.8 uses distinct `WebSocketDisconnected` and
`WebSocketDisconnect` exceptions; Context7 `/kludex/starlette` and installed
source confirmed the closed-state race. Its regression test failed before the
specific closed-state fix. No gate or coverage threshold was lowered.

Known remaining validation: [scenario registry](testing/scenarios/README.md),
including the observed sustained Bluetooth failure, hours/overnight operation,
measured CPU/RAM, packet loss/reference-clock accuracy, Linux/BlueZ, sleep/wake
and radio recovery. Contact quality is unknown until
[N14](bluetooth/electrode-contact.md) has labeled physical trials. Eight preset
channels or finite EEG are not fit scores. The dashboard reports known gaps early.

The Xcode installer continues copying to its owned local cache under the
Ansible apply; installation and original sample XCTest/XCUITest remain pending.
Full native/project acceptance is **not passed**. No commits/pushes in this slice.

[Recommended order and annotated file tree](bluetooth/recommendation.md).
Undo: select `MUSEBOARD_TRANSPORT=libmuse` and restart for the retained vendor
worker; restore the focused Git changes to remove this adapter. Preserve vendor
resources and private data. Documentation/source publication is a reversible
artifact copy to the existing public share; original PDFs remain share-only.

The four discoverable pending contracts are in `backend/tests/labs/test_openmuse_pending.py`;
[VALIDATION-TODO](bluetooth/VALIDATION-TODO.md) identifies affected tools,
pseudocode, prerequisites and implementation/verification work. Pytest `-rs`
prints skip reasons. These skips are open obligations, not validation passes.

## Beta checkpoint — 2026-11-24

Requested tag: `v0.1.0-beta`, using the existing 0.1.0 application
base version. This is a development checkpoint, not certification of sustained
Bluetooth reliability or completion of original SDK acceptance.

Fresh closeout: `npm run check:all` exited 0 (151 Python tests passed, four
explicit TODO skips, 87.00% Python coverage; 21 frontend tests passed).
`npm run build` and `npm run e2e` exited 0 (two browser tests). SDK-linked
synthetic fixtures passed for 7.1.1/11.3, 7.2.2/12.3, 8.0.0/12.3 and 8.0.5/12.3
via `native/macos/Tests/LinkedFixtures/run.sh`; these do not use a live headband.

`swift test --package-path native/macos --scratch-path .work/native-core-beta`
returned `error: XCTest not available`. Full Xcode remains an unmet native-test
prerequisite; its verified installer is now cached locally and Apple's extractor
is running. The 8.0.9 original app still needs a newer OS. No failed/blocked
native or hardware obligation is relabeled passed.

The first quality attempt found missing Node executable links (`pyright: command
not found`). `npm ci --include=dev --bin-links=true` restored the locked install;
subsequent checks above passed. Its audit still reports 20 existing dependency
vulnerabilities; no forced dependency updates were applied.

Logs: `.artifacts/labs/beta-closeout/`. The Native examples table's purpose,
current buttons/statuses and the product-direction correction are explained in
[NATIVE-EXAMPLES.md](NATIVE-EXAMPLES.md); the expandable-row proposal is withdrawn.

## Product correction, validation priorities and Xcode blocker — 2026-11-24

The user explicitly rejected extending the historical SDK table/build controls
or adding expandable SDK rows. [PRODUCT-DIRECTION](PRODUCT-DIRECTION.md)
records the corrected product scope and showcase ideas as write-up only;
[VALIDATION-GATES](VALIDATION-GATES.md) prioritizes checks by the capabilities
or claims they block. Root `brief_deferral.MD` contains concise runnable follow-ups,
not implementation gaps disguised as deferred commands.

Fresh local evidence: XIP extraction completed and the versioned Xcode app was
published, but the owning Ansible apply exited with `failed=1` at codesign.
The exact error is `invalid resource directory (directory or signature have been modified)`;
`Contents/_CodeSignature/CodeResources` is missing. No signature bypass,
privileged first launch or developer-selection change was performed. This is an
active blocker and supersedes earlier copying/extracting progress statements.

User explicitly requested removing `-stability` from the published tag. The
replacement `v0.1.0-beta` preserves the original checkpoint commit; the old tag
is removed after the replacement is published and verified. Existing commits
and alpha/pre-baseline tags are preserved. These edits change documentation
and release naming, not acquisition behavior or the current dashboard layout.

## Upstream integration and research verification — November 24, 2026

Current-turn `npm run check:all` exited 0: 163 Python tests passed, four explicit
pending-validation skips; 24 frontend tests passed. Ruff, Pyright, Prettier,
ESLint and TypeScript checks passed. Logs: `/tmp/muse-final-research-check.log`.
New tests cover synthetic Athena wire decoding/commands, concurrent starts,
failure/recovery and persisted history, readable run results, and partial-toolchain
readiness. No real EEG is used in these fixtures.

The latest hardware N10 did not enter acquisition: it required exactly one
Muse discovery candidate and did not receive that selection. Artifact:
`.artifacts/scenarios/N10-community-research.json`. It is failed, not a soak pass.
The [research report](bluetooth/sustained-connection-research.md) distinguishes
this from earlier in-stream disconnects and records the unanswered power question.

Xcode update supersedes the missing-file state above: original CodeResources
and resolver were restored from the verified installer. Manifest lint passed;
unbounded deep verification returned `No such file or directory` while the app
exists. A fresh bounded inventory timed out that full-bundle check after 30s;
all four individually checked components verified, scoped lookup returned 69
(unaccepted license), selection stayed CLT. Neither a timeout nor usable signed
components establishes full IDE readiness. Report:
`.artifacts/xcode-readiness-research.json`; [remaining repair work](REPAIRABLE-GAPS.md).

Production build and `npm run e2e` also exited 0: four real-browser integration
tests passed against simulated acquisition, including persisted disconnect
reason/retry and independent socket observers. Logs:
`/tmp/muse-research-build.log`, `/tmp/muse-research-e2e.log`. These prove the
application paths under test, not live Bluetooth reliability.

## Product runtime report and isolated reconnect review — November 24, 2026

Before these changes, all previous work was committed and pushed through
`0db531c`. The new dashboard reports one configured acquisition runtime/version
and removes Prepare/Build actions, preserving the developer CLI and saved build
history. An actual local API probe reported OpenMuse 0.1.8 / ready; that is runtime
readiness, not a new headband capture.

Tests were written first: the one-row/no-buttons assertion failed against the
old table; the configured-version assertion failed before the metadata existed.
`npm run check:all` then exited 0 with 164 Python tests passed, four explicit
pending skips, and 24 frontend tests passed. Production build and four browser
integration tests exited 0. Logs: `/tmp/muse-single-row-red.log`,
`/tmp/muse-runtime-version-red.log`, `/tmp/muse-product-final-check3.log`,
`/tmp/muse-product-build.log`, `/tmp/muse-product-e2e.log`.

The PR25 checkout is isolated from the root dependency pin. Its retry wrapper
failed the normal-completion check, then passed all five synthetic control-flow
checks after a minimal return correction; baseline and alternate CLI help both
ran successfully. No physical streaming, charging, keepalive or automatic
reconnect success is claimed. See the [experiment](../lab/experiments/openmuse-reconnect/README.md)
for unresolved integration behavior and the explicit environment flag.
Activity-labeled recording is a [proposed design](ACTIVITY-CAPTURE-DESIGN.md), not
an implemented feature or a promise of scientific-quality timing/contact data.


## Dashboard capture and editable markers — November 24, 2026

User approved implementation of point markers plus start/end ranges, editable
retrospective timestamps, meaningful local signal collection and snippet export.
The clarification supersedes the earlier design-review response. The user then
explicitly deferred physical validation because the MS-03 is off/unavailable;
TODO N18 comments identify synthetic fixtures and the live capture integration hook.

| Obligation | Current evidence |
| --- | --- |
| Start/end range collects a snippet; longer recording supports point/range tags | API/file integration plus `e2e/capture.spec.ts` exercises actual routes/SQLite/files with synthetic acquisition. |
| Clock overrides, original times, correction history and range ordering | Manager and frontend tests validate edits, retrospective tags and rejected invalid boundaries. |
| Exact snippet extraction, bounded writer/export memory, stable capture/range IDs | A 700-frame fixture compares indexed export to exact interval filtering; CSV chunk ordering/bounds and overflow/file/manifest failures are tested. |
| Durable metadata and safe legacy upgrade | `test_recording_storage.py` verifies consistent copy, preserved legacy file and no overwrite of a newer destination. Local probes confirm both database files exist. |
| Restart/reload | Interrupted valid-prefix recovery and index reconstruction are tested; browser reload reattaches to the same live session without another connection. |
| Private storage and synthetic test isolation | `data/` and `recordings/` are ignored, including SQLite journals. A test verifies a production recording-directory override cannot redirect test recordings. |
| Live capture / sustained data quality | Explicitly user-deferred, not passed. Zero candidates in the last scan; no personal recording was collected by this validation. N13/N14/N17 and N18 physical/extended-storage checks remain separate. |

Evidence this turn (all exit 0):

- `npm run check:all`: Ruff/Pyright/Prettier/ESLint/TypeScript checks, **178 Python
  passed, four existing pending-validation skips, 32 frontend passed**. Python
  coverage 89%; frontend statement coverage 90.32%; thresholds remain unchanged.
- `npm run build`: production frontend compiled.
- `npm run e2e`: **five passed**, including recording, point correction, exact
  range CSV, persistence and active-session browser reattachment.
- Local frontend and recording-list API: HTTP 200. No new hardware claim follows
  from those responses or synthetic fixtures.

Logs and selected failing-before-implementation evidence:
`.artifacts/capture-validation/`. Original capture-module and durable-path tests
failed before implementation; the normal-stop manifest failure and session
reattachment tests exposed concrete defects before their corrections. Existing
stream tests retain their assertions; unnecessary no-op recording cleanup was
removed from sessions without a recording to preserve the prior lifecycle.

[Capture guide](ACTIVITY-CAPTURE.md), [approved design](ACTIVITY-CAPTURE-DESIGN.md),
[N18](testing/scenarios/N18-capture-markers.md) and [remaining gates](VALIDATION-GATES.md).
Sources checked: existing `backend/labs/{service,api,store,protocol}.py`,
frontend API/event flow, synthetic/API/browser fixtures, and official FastAPI
[StreamingResponse documentation](https://fastapi.tiangolo.com/advanced/custom-response/)
through Context7. The original full native acceptance milestone is still incomplete.

## Recognizable capabilities and isolated upstream trials — November 24, 2026

Apply: group capability documentation, source/revision comments and individual
commands; add a guarded baseline/reconnect CLI selector and extract the existing
hardware lease for shared use. Change class: reversible project configuration/code.
Undo: stop using the experiment; normal dashboard acquisition remains pinned.

| Obligation | Evidence / remaining work |
| --- | --- |
| Recognizable additions and source attribution | AGENTS.md and CODE_STANDARDS.md require grouping, provenance and run instructions; `lab/experiments/README.md` indexes current implementations versus proposals. Launcher, lease, capture module and tests identify their related capability/origin. |
| Fast isolated experiment selection | Both `--describe` profiles report expected pinned commits; reconnect `stream --help` exposes retry flags. Tests reject unknown profiles, source additions/edits and hardware operations without explicit opt-in. |
| One device owner | Existing NativeAdapter and experimental exec now use the same lease implementation; an occupied lease prevents experimental execution in the synthetic test. |
| Upstream assessment | `KRIGOLSON-REVIEW.md` records exact reviewed revisions, older-device/rate limits, proposed LSL marker mapping and recommended labeled-activity workflow. No analysis/feedback feature or hardware compatibility is claimed. |
| Physical recovery, contact/timing and long recording | User-deferred; pending existing N13/N14/N17/N18 checks. PR25's normal disconnect/deadline/clock issues remain potential blockers before promotion. |

Commands this turn, all exit 0: `npm run check:all` (**181 Python passed,
four existing skips; 32 frontend passed**), `npm run build`, `npm run e2e`
(**five passed**), both profile `--describe` commands, reconnect `stream --help`,
and `check_retry.py` (**five synthetic control-flow cases passed**).
Logs: `.artifacts/experiment-validation/`. The original native acceptance and
physical recovery obligations remain incomplete. Synthetic tests did not open BLE.

## Readiness explanations and visual-fitting research — November 24, 2026

Apply: clarify the single runtime row, expose a read-only refresh of existing
catalog checks, show vendor-build blockers separately, and explain actual
transport/version versus vendor comparison context. Change class: reversible
project UI/documentation. Undo: revert the readiness UI change; acquisition,
recording files and vendor originals are unaffected.

- First failing tests required the refresh control and clearer check headings.
  New tests then exercised refresh during an active synthetic session: one extra
  catalog call, no extra scan, no stop/unsubscribe. A vendor-selection test checks
  that changing library context clears device selection without auto-connecting.
- Existing acquisition assertions still require Scan to be usable when only the
  sample build is blocked. Build blocker text is now scoped to its own region;
  browser assertions distinguish that region from actual acquisition blockers.
- Fresh read-only `backend.labs list` (disposable metadata DB) reported OpenMuse
  0.1.8 ready and sample 8.0.5 blocked because Command Line Tools are selected.
  No hardware scan or sample build ran.
- Python quality/unit checks: **181 passed, four existing pending-validation
  skips**. Final frontend format/lint/types and **34 component tests passed**;
  production build and **five browser tests passed**, all exit 0 at their final
  verification stage. Full native/hardware acceptance remains incomplete.
- `bluetooth/contact-display-research.md` records exact reviewed community source
  revisions and the vendor quality callback. No contact metric/placement UI was
  implemented or claimed validated. N13/N14 physical/reference tests remain open;
  the user-deferred hardware condition remains in force.

Logs/red assertions/catalog evidence: `.artifacts/readiness-validation/`.
[Check meanings and individual commands](NATIVE-EXAMPLES.md) and
[visual-fitting research](bluetooth/contact-display-research.md).

## Capability/source traceability — November 24, 2026

Documentation-only stewardship: module/boundary comments now connect acquisition,
recording/markers, readiness and validation families. `CAPABILITY-MAP.md` records
first-party versus dependency/adapted/reference origins, exact upstream revisions,
individual run/test examples, integration hooks and preservation/removal boundaries.
Original vendor sources, package pins, APIs and persisted data were not changed.

Verification: `npm run check` exited 0 (format/lint/types); local documentation
links resolved. Executable Python ASTs compare equal after excluding module
strings; TypeScript emits identical JavaScript with comments removed. Evidence:
`.artifacts/capability-map/`. Behavioral suites and hardware tests were not rerun:
this pass changes comments/docstrings/documentation only, with executable equality
checked directly. Existing physical/native gaps remain open.

## Legacy-methodology caution and replacement review — November 24, 2026

Added a prominent multiline comment at `backend/capture/__init__.py`, retaining
its explicit first-party origin. Rechecked the old driver HTTP 404 and the MATLAB
tools' archived redirect via GitHub API; inspected maintained MNE-Python,
MNE-LSL, LabRecorder and pyxdf source/contracts at recorded revisions.
`KRIGOLSON-REPLACEMENTS.md` documents an optional offline boundary and the units,
clock/gap, marker revision and file-format mappings needed before integration.

No replacement adapter, dependency, database change or hardware operation was
introduced. Targeted Ruff checks and documentation links passed; the capture
entry-point AST is unchanged. Existing behavioral/hardware suites were not rerun
for this comment/research-only change; native and physical acceptance remain open.
Source/maintenance snapshots remain ignored under
`.work/diagnostics/krigolson-replacements/`.

## MRI/fMRI model discovery and EEG applicability — November 24, 2026

Context7-first identification and exact-name attempts returned no matching
BrainIAC/BrainLM entry; primary papers/model card and pinned GitHub source were
used as fallback. `BRAIN-MODEL-RESEARCH.md` retains two plausible identities,
explicit uncertainty, code input contracts, license observations and an EEG-specific
LaBraM lead. This is a research deliverable, not an adopted model or new feature.
Only selected source/documentation text was downloaded into ignored diagnostics;
no checkpoints, participant data, inference, training or hardware operations ran.
Documentation links/whitespace are checked for this docs-only pass; application
behavioral suites were not rerun. All existing native/physical gaps remain open.

## Purpose-specific brain-model documentation — November 24, 2026

Reorganized the previous report into `brain-model-research/`: an index, rejected
for-direct-use models, LaBraM candidate/bridge guide, daily activity summaries and
source ledger. Retained the old report path as a compatibility pointer and updated
current entry links. Rejection denotes an input/usage mismatch, not failed tests.

The candidate guide maps code/contracts to explicit preprocessing, channel and
marker adapters; daily examples distinguish existing record/label/export controls
from proposed analysis/forecast/model features. Source revisions, licensing and
all known validation gaps remain documented. No model, checkpoint, dependency,
application behavior or participant data changed. Documentation link/whitespace
checks cover this pass; behavioral/hardware suites were not rerun for docs-only
organization and examples. Existing native/physical acceptance remains incomplete.


## Activity Observation Review and Bedroom BCI study — November 24, 2026

Scope: approved [first-pass plan](brain-model-research/FIRST-PASS-IMPLEMENTATION.md).
This is software verification of the new capability, not completion of historical
native acceptance or a claim that the user's named activity has been recorded.

| Obligation | Current evidence / result |
| --- | --- |
| Additive labels and compatibility | Primary presets plus up to 12 tags, legacy defaults, paired corrections, preserved histories and tag exports. Six dedicated observation-label tests included in the Python suite. |
| Analysis and private provenance | Bounded streaming windows, synthetic 10/20 Hz/scaling assertions, flat/short/gap handling, immutable checksum/marker snapshots, symlink/tamper/path and reopen tests. |
| Dashboard review | Preset selector/checkboxes, invalid-edit feedback, stale-request guards, saved report reopen; failed-stop warning survives background polling outage. Independent final review approved that last correction. |
| Full portable checks | `npm run check:all`: exit 0, **205 passed, 4 skipped** Python; **65 passed** frontend. Python coverage gate unchanged; frontend statements 92.35%, branches 86.51%, functions 94.69%, lines 94.38%. |
| Build and browser | `npm run build`: exit 0. `npm run e2e`: exit 0, **6 passed**. Final frontend formatting/lint/types repeated after browser-test edits. |
| Browser-test corrections | Select the neutral preset explicitly via its combobox role; wait for opening-marker acknowledgement before testing reload. Reload during an unresolved save is a separate pending interruption case, not certified by that test. |
| Technical hardware evidence | Earlier private check `.artifacts/observations/live-check.json`: 3,048 real EEG frames, four channels, generated/reopened review. No activity/causality/contact/timing accuracy claim. This historical hardware result was not rerun during the article study. |
| User's named activity | Later read-only database/API inspection found no matching primary label or tag. One earlier technical capture was present. Checkbox selection is draft state; a successful explicit marker request is required. |
| Study | Five original articles, two later articles and pinned source reviewed; original links/metadata retained without redistributing full articles/images. Separate mistakes/naming guides and workflow diagrams. No classifier copied or executed. |
| Concurrent clients | HTTP marker endpoint already exists; concurrent-load latency, retry idempotency and edit conflicts remain proposed tests in the new draft plan. No database-lock error was observed in the availability incident. |

Private verification logs: `.artifacts/observations/final-check-all.log`,
`final-frontend-check.log`, `final-frontend-tests.log`, `final-build.log`,
`final-e2e.log`. The four skipped physical contracts and original native SDK
acceptance remain open. No real recordings, SQLite files or raw values enter
Git/public mirrors. Source/docs mirror and Git closeout are reported separately.

Source/docs mirror verified 77 files by bytes/SHA-256 at
`F:\shares\public\apps\muse-sdk`. Implementation commit: `33d50ca`, pushed
to `origin/feat/macos-lab-implementation`. Study/receipt and final plan accounting
are grouped separately; private biosignals and SQLite are excluded.

## Live-preview refinement and design review — November 24, 2026

Frontend-only improvement under the user's dashboard request: selectable window
centering/half-range, clipping/missing counts, named-channel gap handling and
unavailable latest labels. The former missing-value TODO is covered by synthetic
geometry/UI tests; physical missing-packet/contact/timing validation remains open.
Tests were written first and failed against the old display; focused tests then
passed. The existing arrival-order test now explicitly selects the original scale.

Fresh frontend quality checks, 72 frontend tests, production build and six browser
scenarios returned exit 0. Coverage gates unchanged (statements 92.67%). The
browser scenario changes gain and still produces/reopens the synthetic 10/20 Hz
review. Backend tests/hardware acceptance were not rerun for this frontend-only
change; they are not claimed as newly passed. Private logs are under
`.artifacts/dashboard/`. [Scope, tool/workflow table and sources](dashboard/DESIGN-REVIEW.md).
