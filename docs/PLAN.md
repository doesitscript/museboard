# MuseBoard macOS lab implementation plan

**2026-12-18 — current branch planning priority:** document a smaller MuseBoard
closeout and separate Lichtblick visualization/replay delivery. Resume with
[preservation and scope review](plans/2026-12-10--track-3-nicegui-and-lichtblick-telemetry-dashboard/SCOPE-SPLIT-AND-BRANCH-CLOSEOUT.md)
before older Hermes-first/application milestones. Documentation only;
implementation and any merge to `main` are future work. Accepted branch work and
open validation obligations remain preserved.

**Product-direction correction, 2026-11-24:** the user now explicitly prioritizes
product workflows over a historical-SDK build dashboard. The five-release matrix
below records earlier developer-validation scope; it does not justify five
product entries or extending Prepare/Build. Do not implement expandable rows.
Follow [PRODUCT-DIRECTION](PRODUCT-DIRECTION.md) and the prioritized
[validation gates](VALIDATION-GATES.md) for current work. Preserve historical
reports; do not silently label their incomplete native checks passed.

**Status: portable implementation delivered; full native acceptance incomplete. User approved implementation on 2026-11-23.**

Execution evidence and remaining dependencies: [PLAN-VERIFICATION](PLAN-VERIFICATION.md).
User authorized explicit native dependency FIXME comments while implementation
continues on macOS 12.7.6/MS-03. The native helper and core/linked tests are present;
original-sample native/UI and live headband acceptance remain pending;
portable checks do not satisfy the all-tests-pass end condition.
**Date:** 2026-11-23. **Target:** `/Users/joshc/develop/museboard`.

> For the implementing agent: work task by task, test first. Write the behavior
> tests, demonstrate the intended failure, implement the minimum behavior, then
> rerun the tests. Do not start until the user approves this plan. No automatic
> commits, pushes, toolchain installation or operating-system upgrades.

**Goal:** Build the minimum MuseBoard frontend/backend/native integration needed
for the macOS lab examples' behavior, and make every required test pass.

**Architecture:** A small React interface talks to a local FastAPI backend.
A selectable worker owns acquisition: pinned OpenMuse/Bleak for the default
MS-03 path, or a Swift helper for explicit LibMuse investigation. Both use the
versioned JSON process protocol. The backend also prepares/builds the original native
Mac examples and stores local run/session summaries in SQLite.

**Technology:** Existing Python 3.12/uv/FastAPI, React/Vite/strict TypeScript and
SQLite; native Swift/Xcode with the matching vendor Muse.framework. Preserve
current quality gates, pytest/Vitest/Playwright and native XCTest/XCUITest.
Choose the actual Xcode/macOS combination using the prerequisite gate below.

## User decisions and scope

### Operational scenarios and contact validation — authorized 2026-11-24

Add discoverable, explicitly skipped TODO test contracts for contact, timing,
loss and keepalive, linked to a concise validation TODO with affected areas and
pseudocode. Skips do not satisfy acceptance. After pauses/empty scans, ask for
the MS-03 to be powered on when hardware validation needs it.

Create a dedicated scenario registry and runnable optional N10 soak against real
local services with synthetic or explicitly enabled live hardware. Document the
precise fixtures/infrastructure and assertions still missing, including contact
quality, timing/loss, sleep/wake, Linux and radio recovery. Keep an annotated
file tree with those gaps. The user confirmed idle auto-off and suggested
meditation mode as a possible keepalive; research its developer equivalent
before adding commands. Active streaming and idle behavior need separate trials.
Do not mark unimplemented scenarios or the native SDK matrix passed.

### OpenMuse acquisition integration — authorized 2026-11-24

The user requested a ranked recommendation and implementation of the most
functional connection path. Implement OpenMuse at pinned commit
`a9be252188321e269537eabf609bc207be293f8c` over Bleak as the default MS-03
acquisition transport. Keep LibMuse explicitly selectable for SDK research and
retain every original sample/acceptance row. A third-party session must record
its actual transport and must not masquerade as a vendor SDK pass.

Tests first: valid/invalid packet mapping, four primary EEG channels, bounded
output, handshake/cleanup failures, cancellation, source identity, default
transport selection, persisted transport provenance, UI labeling and a live
connect/EEG/disconnect/reconnect check. Use a process boundary with the existing
hardware lease and cleanup supervisor. Add pinned application dependencies;
production must not depend on ignored diagnostic environments.

Show known gaps early: timestamp accuracy and signal/contact quality are not
validated; optical/auxiliary acquisition is outside the initial four-channel
display. Document sample-relative timestamps rather than implying wall-clock
precision. Maintain portable Python boundaries for later Linux validation.

Recommendation order: OpenMuse/Bleak, muse-lsl/Bleak as independent comparison,
LibMuse for original SDK verification, muse-js for future Athena protocol work.
This is a best-fit assessment, not proof that OpenMuse is newer or more mature.

- The user requested a written plan before implementation and will review it.
- Tests come before implementation; the end condition is **all required tests pass**.
- macOS is the initial target. Linux is a later target in the next few weeks.
- Make inexpensive portability choices now; document larger Linux changes and
  their locations. Do not build Linux support prematurely.
- Scope functionality and test breadth to the examples, not a general biosignal
  platform or the UnderCover course application.

Here, `lab/` means the downloaded Muse SDK vendor examples. The initial delivery
implements the shared native Mac workflow in MuseBoard and prepares/runs the
original five native macOS sample projects. It does not rewrite all mobile,
Windows and Unity samples as React screens. Their platform-specific builds are
outside the initial macOS acceptance profile following the user's OS clarification.
They remain available as references and future targets, not reported as tested.

**Included behavior:** discover/select a headband, connect, show connection state,
receive/display EEG channels, show SDK logs, disconnect and scan/reconnect again.
Preserve the Mac sample's preset and listener lifecycle for each SDK version.
The UI also lists the five Mac examples and their preparation/build/test results.
SQLite stores run/session metadata and result/log locations, not a new raw EEG
archive. Use bounded in-memory display buffers.

**Not needed for this delivery:** user accounts, cloud hosting, model/agent calls,
medical interpretation, advanced analytics, cross-device synchronization,
PostgreSQL, full recording management, OSC forwarding or Windows ReaderWriter
parity. Those are not exercised by the native Mac sample. A `.muse` round-trip
may be used only as a narrow native SDK test fixture if needed; it does not
imply a recording product feature. No new lab hosts, routes or NetBox objects.

## What inspection established

There are **33 SDK packages** across Android, iOS, Catalyst, macOS, Unity and
Windows. They are native examples with different toolchains, not a common
Python/TypeScript application or a comprehensive shared test suite.

The checked-in source scan found one test file:
`libmuse_ios_7.0.13/examples/MuseStatsIos/MuseStatsIosTests/MuseStatsIosTests.m`.
It contains `XCTAssert(YES, @"Pass")` and an empty performance block. No comparable
functional test sources were found in the other copied examples, including the
native Mac projects. A Unity test-framework dependency is not an existing suite;
`TestLibMuseAndroid` is an app name, not evidence that Android tests exist.

Therefore, “the same tests” means preserve/run usable vendor tests where present
and write behavior-equivalent tests derived from the actual macOS sample code.
The iOS template is neither a Mac requirement nor proof that the SDK works.
Do not claim an inherited test suite exists, or substitute UnderCover tests.

### Native macOS acceptance matrix

Base directory: `lab/Muse SDK _ RDK/Muse SDK/`.
Every row must pass; versions are not silently dropped after one succeeds.

| Case ID | Package beneath its `Muse SDK <version>/` directory | Native example | Observed app deployment target | Required checks |
| --- | --- | --- | --- | --- |
| macos-7.1.1 | `libmuse_macos_7.1.1` | `examples/MuseStatsMac/MuseStatsMac.xcodeproj` | 11.3 | preparation, original sample build/UI flow, bridge build/behavior, live EEG flow |
| macos-7.2.2 | `libmuse_macos_7.2.2` | same relative project path | 12.3 | same checks, separately recorded |
| macos-8.0.0 | `libmuse_macos_8.0.0` | same relative project path | 12.3 | same checks, separately recorded |
| macos-8.0.5 | `libmuse_macos_8.0.5` | same relative project path | 12.3 | same checks, separately recorded |
| macos-8.0.9 | `libmuse_macos_8.0.9` | same relative project path | 13.5 at app target; other settings include 12.3 | same checks on a compatible target |

All five copied framework binaries contain x86_64 and arm64 static-library
slices. This establishes packaged architectures, not successful runtime support.
No native Mac package exists in the 7.0.13 download set.

Catalyst archives contain an iOS project with `SDKROOT = iphoneos` and
`SUPPORTS_MACCATALYST = NO`. Do not classify them as working native Mac examples
from their archive name alone. Unity READMEs list iOS, Android and Windows plugin
placements; no native macOS Unity bridge was supplied. Both stay outside this
initial native-Mac profile rather than being silently claimed as working.

### Current environment and decisions needed

Read-only probes on this controller found Intel/x86_64 macOS **12.7.6**,
`xcode-select -p` = `/Library/Developer/CommandLineTools`, and no
`/Applications/Xcode.app`. The presence of `/usr/bin/xcodebuild` is not full Xcode.
No sample or SDK test has been run.

The current host cannot run the 8.0.9 sample's macOS 13.5 application target as
supplied. Do not solve this by lowering deployment targets or upgrading the OS
without approval. In task 1, record a compatible Mac and Xcode selection for
8.0.9, or obtain an explicit user revision to the release matrix. Until then,
that row is a visible blocker to final completion, not a skipped passing test.

Detailed [Mac requirements and toolchain candidates](MACOS-REQUIREMENTS.md)
and [adapter/Linux work plan — non-implemented](plans/macos-linux-sdk-adapter-non-implemented.md).
The Mac adapter remains required by tasks 1 and 3 below; only the Linux
implementation is a future extension.

## On Deck — user decisions to integrate

| Decision | State / effect |
| --- | --- |
| macOS first, Linux later | Integrated: macOS acceptance now; portable interfaces plus Linux change map below. |
| Headband model and firmware available for testing | User supplied MS-03; firmware and real per-version compatibility remain unverified. User authorized continuing with adjacent FIXME instructions for live dependencies. |
| Mac/macOS/Xcode target for 8.0.9 | User confirmed macOS 12.7.6. Keep 8.0.9 native execution blocked on its 13.5 app floor; continue portable implementation with FIXME instructions. No OS/toolchain upgrade authorized. |
| Product shape | Approved with this plan: one small Mac EEG/control screen plus an example/results view; vendor apps remain runnable independently. |

These are explicit prerequisites, not implicit exclusions. Resolve the hardware
and target selections before approving the affected live/native execution; the
reviewed matrix must remain visible throughout implementation. Missing hardware
never changes the definition of done.

2026-11-24 hardware evidence: the supplied vendor 8.0.0 release note says it
adds Muse S Athena (MS-03) support. Keep all five rows, but the two 7.x live
rows require a supported older headband. Their native compile/test work remains
in scope. Xcode 14.2 installation is separately authorized and pending space.

## Apply / Verify / Undo / Change class

**Apply after approval:** create tests first, implement the local Mac app and
native helper, restore matching SDK inputs into private working copies, build
and run the five native sample versions, and record test evidence. Any machine
runtime/toolchain installation must follow its existing managed ownership path;
select the exact target before mutation. Do not modify lab infrastructure here.

**Verify:** all tests in the frozen Mac matrix, actual native framework linkage,
original sample UI behavior and real headband EEG flow; plus lint, formatting,
types, existing coverage thresholds and browser tests. Commands below are
**planned**, not evidence that anything has passed.

**Undo:** stop the app/helper, restore changed first-party files from Git, remove
only generated files listed by the future lab manifest, and restore a backed-up
local SQLite database if a schema change requires it. Never remove original
SDK archives/docs or user recordings. Environment/toolchain removal requires
its owning process; no shared runtime teardown is implicit.

**Change class:** bootstrap/semi-manual application setup and implementation.
The local app/SQLite data are not an infrastructure deployment.

## Capability Packet Boundary

| Field | Planned value |
| --- | --- |
| Capability | MuseBoard Mac lab behavior and example verification |
| Owner manifest | `config/labs.json`, created test-first in task 1; records the five SDK IDs, source archive/member/hash, example path, supported host and required test IDs |
| Owned files | `backend/labs/`, associated `backend/tests/labs/`, `native/macos/`, `frontend/src/`, `e2e/labs.spec.ts`, `config/labs.json`, `docs/LABS.md`, `docs/LINUX-PORT.md` |
| Integration anchors | root manifests/locks/check scripts, frontend Vite config, root/SDK resource links, project scope/status/guidance docs |
| Generated files | ignored `.work/labs/<case-id>/`, `.artifacts/labs/<run-id>/`, local database configured by `MUSEBOARD_DB` |
| Update behavior | Re-prepare only a selected SDK's working copy when its source/patch hash changes; each version keeps its own framework and build outputs |
| Removal behavior | Remove only manifest-owned generated paths and reverse documented integrations; preserve vendor `lab/`, original share packages and private data |

## Architecture / structure diagram

Mermaid is used intentionally for a compact, reviewable plan diagram.

```mermaid
flowchart TD
  share["Public share: matching SDK archives and hashes"] --> prep["backend/labs/prepare.py: verified working copies"]
  lab["lab/: preserved vendor source"] --> prep
  config["config/labs.json: five Mac cases and test obligations"] --> prep
  prep --> sample[".work/labs/case-id: original MuseStatsMac project"]
  prep --> native["native/macos/: Swift helper linked to selected Muse.framework"]
  ui["frontend/src/: devices, EEG, examples, results"] --> api["backend/labs/api.py: local FastAPI operations"]
  api --> service["backend/labs/service.py: session and run lifecycle"]
  service --> adapter["backend/labs/platforms/macos.py: native commands"]
  adapter --> native
  adapter --> sample
  native <--> headband["Muse headband over Bluetooth"]
  native -->|"versioned JSON events over stdio"| service
  service -->|"bounded EEG event stream"| ui
  service --> db["backend/labs/store.py: local SQLite run summaries"]
  adapter --> evidence[".artifacts/labs/run-id: logs and native test results"]
  env["Environment: MUSEBOARD_SDK_ROOT, MUSEBOARD_WORK_ROOT, MUSEBOARD_DB"] --> prep
  env --> db
```

The native helper owns Bluetooth/run-loop/listener behavior. Python owns process
lifecycle, API and persistence; React owns display. Do not load the static Muse
framework through a guessed Python wrapper. The original vendor apps retain
their native UI; the shared MuseBoard screen uses the same observable behavior.

### Planned files and responsibilities

| Path | Responsibility |
| --- | --- |
| `config/labs.json` | Exact case/source/test matrix, not arbitrary executable commands |
| `backend/labs/models.py` | Typed catalog entries, preflight results, run states and versioned device/EEG/log events |
| `backend/labs/catalog.py` | Load and validate the five cases from the manifest |
| `backend/labs/prepare.py` | Hash-check archive inputs, restore vendor-relative dependencies and create separate work copies |
| `backend/labs/platforms/base.py` | Small adapter protocol: preflight, build, launch, stop; common results |
| `backend/labs/platforms/macos.py` | Xcode scheme discovery, selected-SDK builds, native helper/sample execution and results |
| `backend/labs/protocol.py` | Decode native newline-delimited JSON, reject invalid events and preserve packet ordering |
| `backend/labs/service.py` | One active hardware session; cancel/timeout/disconnect cleanup and run state |
| `backend/labs/store.py` | SQLite run summaries and artifact paths; test database isolated from local data |
| `backend/labs/api.py`, `backend/main.py` | Local API and typed errors; no shell strings accepted from clients |
| `backend/labs/__main__.py` | Same service through `list`, `preflight`, `prepare`, `build`, `verify` commands |
| `native/macos/MuseBridge.xcodeproj`, `native/macos/MuseBridge/` | Swift helper and matching native unit/UI test targets; SDK binaries referenced outside Git |
| `frontend/src/api.ts` | The single typed backend transport, including the EEG event connection |
| `frontend/src/App.tsx`, `DevicePanel.tsx`, `EegPanel.tsx`, `LabResults.tsx` | Minimal controls, bounded channel display and per-case evidence/status |
| `e2e/labs.spec.ts`, `backend/tests/labs/`, frontend adjacent tests | Workflow contracts with deterministic adapters plus separate real/native acceptance tests |

A run stores ID, case/SDK version, source/patch hashes, start/end time, status,
packet count and artifact path. It does not persist raw EEG into SQLite. Stable
run statuses are `queued`, `running`, `passed`, `failed`, `blocked`, `cancelled`.
Only `passed` satisfies an acceptance obligation.

## Test scope and contracts

The test ledger maps each assertion to a sample function or workflow. Reuse
parameterized tests across the five versions; do not treat testing one version
as testing the others. Keep the suite focused on these rows:

| ID | Source behavior / requirement | Test and passing result |
| --- | --- | --- |
| T01 | Matching version/framework inputs | Five catalog rows; verified archive/member hashes; isolated outputs; repeat preparation leaves the same inputs |
| T02 | Host/toolchain compatibility | Correct selected developer directory, Xcode/scheme/SDK/architecture checks; clear non-passing blocker for unsupported host or missing inputs |
| T03 | `onScanClick`, `museListChanged` | Device list appears after scan; empty scan is a valid empty result; denied Bluetooth permission produces a useful error |
| T04 | `onConnectClick`, connection callback | Selected device/preset/listeners used; connecting → connected is visible; failed connection does not leave a stuck session |
| T05 | EEG callback and `EEGGraphView.addPoint` | Correct per-version channels/values/timestamps reach the screen in order; bounded display; no invented physical sampling-rate assertion |
| T06 | `onDisconnectClick` and disconnect callback | Device disconnects, listeners/worker are cleaned up, rescanning/reconnection works, app stays responsive |
| T07 | SDK logging | Logs appear with SDK version/run context; errors and native nonzero exit fail the run; private raw EEG is not committed/logged by default |
| T08 | Original native example usability | Each original app builds, opens and passes scan/select/connect/EEG/disconnect native UI assertions on its compatible Mac/headband |
| T09 | Local app orchestration | Unknown IDs rejected; no arbitrary shell commands; timeout/cancel and conflicting-session requests leave a correct result |
| T10 | Database/results | Run results survive app restart; versions/log paths stay attributable; tests use temporary SQLite databases |
| T11 | Linux boundary | Generic code uses portable paths/protocols; unsupported native Linux operation reports a blocker now; no macOS import in generic catalog/store/protocol code |

Native behaviors T03–T08 require more than mocks. Test the actual SDK bridge and
original app on hardware, using XCTest/XCUITest in dedicated working-copy test
targets. Any minimal accessibility/log instrumentation needed by UI tests must
be an explicit, versioned overlay patch; do not overwrite vendor `lab/` sources
or change the tested behavior to make it pass.

Use synthetic deterministic adapter events for first-party service/UI tests.
They must not be reported as a Bluetooth/SDK pass. Do not add unrelated platform
features or test every undocumented SDK method. Retain the existing 80% coverage
thresholds for first-party Python/frontend code; do not weaken them or increase
them as a substitute for behavioral evidence.

## Implementation tasks — tests first

Each task uses the same loop: write the named behavior tests; run the focused
command and capture the intended failure; implement only what those tests need;
rerun to green; review against CODE_STANDARDS and update the evidence ledger.
An import/collection error is not the desired behavioral red result: establish
minimal importable declarations, then show the missing behavior with assertions.
No task is complete merely because its mocks pass.

### Task 1 — Freeze the runnable Mac catalog and prerequisite contract

**Create:** `config/labs.json`, `backend/labs/models.py`, `catalog.py`,
`platforms/base.py`, initial `platforms/macos.py` preflight and
`backend/tests/labs/test_catalog.py`, `test_preflight.py`.

**Interface:** `load_catalog(root: Path) -> list[LabCase]` and
`preflight(case: LabCase) -> PreflightResult`; each result carries `ready` or
`blocked`, reasons and observed host/toolchain facts.

- [x] First write tests that require all five IDs, source-to-framework agreement,
  isolated work paths, missing framework/Xcode rejection and 8.0.9 rejection on
  macOS 12.7.6. A PATH stub is insufficient evidence of Xcode availability.
- [x] Run `uv run pytest backend/tests/labs/test_catalog.py backend/tests/labs/test_preflight.py --no-cov -q`.
  Red means catalog/compatibility assertions fail; preserve that output.
- [x] Implement the minimal catalog and preflight, then rerun the same tests.
- [ ] Read actual `xcodebuild -list -project ...` output on the selected full-Xcode
  target before fixing scheme/destination strings. Record actual SDK minimums,
  framework slices, signing/permission needs and headband compatibility by version.
- [ ] Resolve the headband and 8.0.9 target decisions in the reviewed ledger;
  unresolved decisions remain blockers. Do not lower vendor deployment targets.

Example test contract (planned code only):

```python
def test_catalog_keeps_every_native_mac_release(repo_root):
    cases = load_catalog(repo_root)
    assert {case.id for case in cases} == {
        "macos-7.1.1", "macos-7.2.2", "macos-8.0.0",
        "macos-8.0.5", "macos-8.0.9",
    }
```

### Task 2 — Prepare reproducible vendor working copies

**Create:** `backend/labs/prepare.py`, `backend/tests/labs/test_prepare.py`.
**Interface:** `prepare(case: LabCase, roots: LabRoots) -> PreparedLab` returns
verified project/framework paths and input hashes, never alters the source copy.

- [x] Write tests first for a matching fixture archive; missing/mismatched SDK;
  unsafe archive paths; version isolation; repeat preparation; source unchanged.
- [x] Run `uv run pytest backend/tests/labs/test_prepare.py --no-cov -q`; capture
  failures before extraction/restoration logic exists.
- [x] Implement verified preparation using existing manifests and safe extraction;
  binaries come from the public share or a configured local SDK root.
- [x] Rerun tests and prepare each real Mac case. Check headers, static framework,
  bridging header and vendor-relative paths before calling a build.
- [x] Record any required overlay patch by version/hash. Preserve pristine originals.

Example assertion:

```python
def test_preparing_a_case_does_not_modify_vendor_source(case, roots):
    before = source_digest(case.source_root)
    first = prepare(case, roots)
    second = prepare(case, roots)
    assert source_digest(case.source_root) == before
    assert first.input_hash == second.input_hash
```

The preparation tests own their fixture/source assertions. `PreparedLab.input_hash`
is the SHA-256 of the exact original archive, covering its source and binary.
`.inputs.json` additionally checks every extracted file. No overlay patches exist;
future patches must have a separate recorded hash before native acceptance.

Task 2 evidence: all five real archives prepared twice; no overlays applied.

### Task 3 — Native SDK bridge and original sample acceptance

**Create:** native Swift helper project and its XCTest/XCUITest targets;
`backend/labs/protocol.py`, complete `platforms/macos.py`;
`backend/tests/labs/test_protocol.py`, `test_macos_commands.py`;
`native/macos/patches/` only for documented working-copy test instrumentation.

**Protocol:** commands `scan`, `connect(device_id)`, `disconnect`, `stop`;
events `devices`, `connection`, `eeg`, `log`, `error`, each with schema version,
SDK version and ordered event sequence. EEG includes source timestamp, named
channels and numeric values. Swift owns SDK callbacks/run loop.

- [ ] Write native behavior tests and Python decoder/command tests first. Cover
  wrong schema, malformed packets, channel mapping, selected SDK paths and
  command argument boundaries; no shell interpolation.
- [ ] Run focused Python tests with `--no-cov`; run the native tests on the
  resolved destination and capture their intended failing assertions.
- [ ] Implement the Swift protocol and real framework linkage with the sample's
  scan/preset/listener/connect/disconnect behavior. Build separately per SDK case.
- [ ] Use `xcodebuild -project <resolved-project> -scheme <discovered-scheme>
  -destination <resolved-destination> -resultBundlePath <unique-path> test`.
  Concrete arguments come from task 1, not guessed schemes in this document.
- [ ] Launch/test each original sample from its working copy, using native UI
  assertions for the same live workflow. Capture `.xcresult`, launch/build logs,
  observed packet evidence and version context for T03–T08.

A test passes only when the callback path is observable at the app boundary.
A successful compile or a no-op vendor template does not satisfy this task.

Task 3 partial delivery: Python decoder, native build orchestration and the Swift
helper are present, including synthetic core and actual vendor-object fixture
tests. The four earlier SDKs link on Monterey. Original sample UI runs and live
EEG acceptance remain incomplete. See [native instructions](../native/macos/README.md).

### Task 4 — Backend session lifecycle and local result database

**Create:** `backend/labs/service.py`, `store.py`, `api.py`, `__main__.py`,
`backend/main.py`; tests `test_service.py`, `test_store.py`, `test_api.py`.

**Service interface:** `start_session(case_id: str, device_id: str) -> Run`,
`stop_session(run_id: str) -> Run`, `get_run(run_id: str) -> Run`.
Expose catalog/preflight/prepare/build/results and session operations through
stable FastAPI operation IDs. Live events use one WebSocket endpoint. The CLI
calls the same service; it does not reimplement API business rules.

- [x] First write tests with a scripted adapter: connect then EEG then disconnect;
  connection refusal; malformed event; worker death; timeout; cancellation;
  second simultaneous hardware session; result survives store reopen.
- [x] Run `uv run pytest backend/tests/labs/test_service.py backend/tests/labs/test_store.py backend/tests/labs/test_api.py --no-cov -q` and capture red.
- [x] Implement one active session, bounded event handling and SQLite metadata.
  Launch local child processes with argument lists; bind the web app to loopback.
- [ ] Rerun focused tests, then native integration with the real Swift helper.
- [x] Add CLI commands `list`, `preflight`, `prepare`, `build`, `verify` and verify
  a failed/blocked native case produces a nonzero acceptance result.

Example acceptance assertion using a deterministic adapter fixture:

```python
def test_disconnect_closes_the_native_session(service, scripted_adapter):
    run = service.start_session("macos-8.0.9", "fixture-muse")
    stopped = service.stop_session(run.id)
    assert stopped.status == "passed"
    assert scripted_adapter.open_connections == 0
```

This fixture verifies lifecycle code only. Real headband tests remain separate.

### Task 5 — Minimal lab-focused frontend and browser workflow

**Create:** the frontend files listed above, their adjacent Vitest tests,
`frontend/index.html`, `frontend/src/main.tsx` and `e2e/labs.spec.ts`.
**Modify:** frontend build configuration and an isolated Playwright server setup.

- [x] Write React tests first for five-case selection, prerequisite blockers,
  device discovery/selection, connection controls, ordered EEG display, bounded
  buffer, log/error display and disconnect/reconnect state.
- [x] Write Playwright flows first for catalog → preflight → session → displayed
  EEG → disconnect and failed native build → visible non-passing result.
  Use a separate test backend/database with scripted hardware for repeatability.
- [x] Run `npm run test:frontend` and `npm run e2e`; record meaningful red assertions.
- [x] Implement only these screens, one transport in `api.ts`, readable styles
  and responsive controls. Do not add account/navigation/dashboard features
  without a lab requirement.
- [ ] Rerun component/browser tests; then validate the same UI against the actual
  native helper/headband, not only the scripted server.

Example UI assertion:

```typescript
await expect(page.getByRole("button", { name: "Disconnect" })).toBeEnabled();
await expect(page.getByTestId("eeg-sample-count")).not.toHaveText("0");
await page.getByRole("button", { name: "Disconnect" }).click();
await expect(page.getByTestId("connection-state")).toHaveText("Disconnected");
```

Task 5 partial delivery: component and real browser/API/WebSocket fixture suites
pass; actual native helper/headband UI validation remains pending.

### Task 6 — Full Mac verification, documentation and Linux handoff

**Modify:** root package scripts/manifests as needed, first-party check globs,
SPEC/TECH_STACK/STATUS/UPCOMING_FIXES and resource/setup links.
**Create:** `docs/LABS.md`, `docs/LINUX-PORT.md` and per-run verification artifacts.

- [x] First test the verification aggregator: a single failed, blocked, missing,
  skipped or cancelled required obligation makes the aggregate fail. Unknown
  or absent version rows must not disappear from the result count.
- [ ] Implement `npm run verify:macos`: first-party lint/types/unit/coverage,
  browser suite, native bridge tests, original sample build/UI tests and live
  hardware tests across all five cases. Forward exact test counts/exit codes.
- [ ] Run `npm run check:all`, `npm run e2e` and `npm run verify:macos` on the
  approved test environment(s). Use fresh logs for the final handoff.
- [ ] Verify a second prepare/build cycle preserves source hashes and still runs
  each case correctly. It must not overwrite archives or another SDK's outputs.
- [x] Document exact runnable commands and selected toolchain/device versions,
  Linux change locations, failure recovery and how to reproduce each test.
- [x] Mirror lightweight documentation to the public share, preserving share-only
  PDFs/binaries. Keep generated/private run artifacts out of Git.
- [x] Update the plan criteria only from actual evidence. Commit/push only if asked.

Task 6 partial delivery: `verify:macos` runs portable checks and browser tests,
then writes a strict full-matrix failure for missing native obligations. The
remaining native runners must be connected before this checklist item is complete.

Focused `--no-cov` commands above are for red/green iteration, not final acceptance.
The full Python/frontend suites retain their coverage gates. Expand the current
format/lint globs to include all new first-party code before claiming full checks.

## Definition of done — all tests pass

The final gate is intentionally strict:

- [ ] Every required T01–T11 obligation has a test/result, linked to its lab source.
- [ ] First-party checks and unit/browser/native suites pass with existing coverage gates.
- [ ] All five original Mac examples build and pass their applicable native UI workflow.
- [ ] All five versioned bridge/live-session cases pass against a documented supported
  headband/Mac combination; no version is represented only by another version's result.
- [ ] Every required hardware case demonstrates real EEG reaching the display,
  correct connection transitions and successful disconnect/reconnect.
- [ ] Required tests have zero failures, errors, skips, expected failures or missing
  results. `blocked` is useful diagnosis but is not completion.
- [ ] Expected platform/capability rejection is tested as an assertion, not counted
  as a skipped requirement. Only user-approved scope changes can remove obligations.
- [ ] Logs identify code/source hashes, SDK version, Mac/macOS/CPU, Xcode, headband
  model/firmware, commands, test counts, exit codes and timestamps.
- [ ] SDK originals and pre-existing project resources are preserved; no application
  implementation is claimed from mock-only, documentation or syntax checks.

If a required old SDK cannot support the available headband or toolchain, report
that exact incompatibility. The project remains incomplete until a compatible
setup is available or the user explicitly changes the acceptance matrix.
Linux is not a required native pass in this Mac delivery; it is the next target.

## Linux extension: low-cost design now, larger work documented

Apply the design-to-known-future principle without a plugin framework or a
placeholder Linux implementation:

| Area | Cheap choice now | Linux work later / exact location |
| --- | --- | --- |
| Paths and configuration | `pathlib`, configured SDK/work/database roots; no hard-coded SMB mount in generic code | Supply Linux paths/env in setup docs; same catalog/store code |
| Device/packet contract | Versioned JSON with neutral IDs/channels/timestamps; no AppKit objects in API | Implement Linux native/BLE producer against `backend/labs/protocol.py` |
| Process/build boundary | Small typed protocol in `platforms/base.py`; macOS commands only in `platforms/macos.py` | Add `platforms/linux.py` after SDK/transport research |
| Native SDK | Swift/Xcode code kept in `native/macos/` | Add `native/linux/` or a Linux transport service only after a verified Linux acquisition path exists |
| Frontend/database | Web UI, loopback API and SQLite use platform-neutral records | Reuse unchanged unless a device capability differs |
| Tests | Scripted-adapter service/protocol/store/UI tests do not require AppKit | Run portable tests on Linux; add native/build/hardware tests for the chosen Linux implementation |
| Comments/docs | Explain each OS boundary near the adapter, native project README and setup entry point | `docs/LINUX-PORT.md` names the current gaps and migration steps |

Muse's official page lists iOS, Android, Windows and macOS; no official Linux
SDK package was supplied. A Linux port is not just replacing Xcode commands.
Research a supported native/BLE route or another justified acquisition approach,
headband/firmware support, licensing and packet equivalence before selecting it.
Context7 returned third-party Muse LSL/muse-js entries, not official LibMuse docs;
none is selected as a replacement in this plan.

Generic code should return an explicit unsupported-platform preflight result for
native Linux execution today, while still allowing its pure tests to run. Add
native Linux support later by implementing the existing boundary, not by
rebuilding the frontend or database. Do not add broad conditionals throughout
application logic or install alternative SDKs during the Mac phase.

## Capability routing diagram

```mermaid
flowchart TD
  case["Selected Mac case from config/labs.json"] --> check["Validate source, OS, Xcode, SDK and device prerequisites"]
  check -->|"missing or incompatible"| blocked["Record blocker; aggregate cannot pass"]
  check -->|"ready"| prepare["Prepare isolated working copy and matched framework"]
  prepare --> tests["Tests first: focused red then green"]
  tests --> builds["Native bridge and original sample builds"]
  builds --> live["UI and real-headband acceptance"]
  live --> all["Aggregate every required case/result"]
  all -->|"any required fail, skip or missing result"| incomplete["Not complete: diagnose and fix"]
  all -->|"all required tests pass"| done["Mac delivery passes; document Linux extension work"]
```

## Naming / modeling diagram

```mermaid
flowchart LR
  catalog["SDK release"] --> case["Case ID: macos-version"]
  case --> source["Original archive/member/hash"]
  case --> run["Run ID: unique per execution"]
  run --> work[".work/labs/case-id"]
  run --> artifacts[".artifacts/labs/run-id"]
  run --> result["SQLite summary and test results"]
```

These are application artifact identifiers, not new infrastructure/NetBox names.

## Sources checked and limits

Local primary sources: `lab/README.md`; all 33 package project/test-source
inventories; native Mac `project.pbxproj`, `ViewController.swift`,
`EEGGraphView.swift` and framework binary headers; the older iOS test template;
Android Gradle/app usage instructions; Windows ReaderWriter source and project
files; Unity READMEs/ProjectVersion/manifest; existing MuseBoard standards/configs.
Some API symbols were inspected through source searches rather than full manuals.
No sample was compiled, launched or connected to hardware during planning.

Official references consulted:

- [Muse developer platforms and SDK scope](https://choosemuse.com/pages/developers).
- [Apple command-line build/test operations](https://developer.apple.com/library/archive/technotes/tn2339/_index.html).
- [Android command-line test tasks](https://developer.android.com/studio/test/command-line).
- [Unity editor command-line arguments](https://docs.unity3d.com/Manual/EditorCommandLineArguments.html).
- [Microsoft MSBuild reference](https://learn.microsoft.com/en-us/visualstudio/msbuild/msbuild-command-line-reference?view=vs-2022).

Android/Unity/Windows references informed the platform boundary; their builds
are not part of the initial Mac gate. The Unity test-framework URL did not
produce usable test-runner details, so no exact Unity test command is prescribed.
Native command parameters and current toolchain compatibility must be resolved
against the selected installed Xcode/device during task 1.

## Approval stop

The user approved implementation on 2026-11-23. Begin with the tests in task 1.
Native execution still requires the recorded compatible Mac/full Xcode and
headband inputs. No automatic operating-system upgrades, toolchain installation,
commits or pushes are authorized by this plan alone. The user separately
authorized installation of the supplied Xcode 14.2 archive; no OS upgrade is
authorized. Track actual evidence in
[PLAN-VERIFICATION.md](PLAN-VERIFICATION.md).

## Diagram Inventory

- Architecture/Structure — Mermaid fence: project boundaries, SDK source, native
  helper, API/UI/database, configuration and artifacts.
- Capability Routing — Mermaid fence: prerequisite blockers, test-first work,
  native/live checks and strict aggregate gate.
- Naming/Modeling — Mermaid fence: SDK case, source hashes, run IDs and artifacts.
- Optional later: connection-state sequence and Linux acquisition/deployment
  sequence, after those implementation details are selected.
