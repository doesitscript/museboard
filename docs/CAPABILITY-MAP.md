# Capability map: related code, origins and replacement boundaries

Use this page when tracing, testing or replacing a feature. Module comments point
here so we can retain existing APIs/file names while making cross-folder work
recognizable. This is an implementation map, not another runtime/config layer.

## Origins at a glance

[Brain-model investigation](brain-model-research/README.md) is research-only provenance:
BrainIAC/BrainLM/LaBraM source was inspected, but no checkpoint or application
implementation was imported. There is no runtime component to activate/remove.

| Capability / source | How it is used here | Where its provenance belongs |
| --- | --- | --- |
| Athena acquisition / [OpenMuse](https://github.com/DominiqueMakowski/OpenMuse) | Runtime dependency: calls the upstream command encoder/parser. Our process, lifecycle and protocol wrappers are first-party; handshake/characteristic behavior was adapted from upstream. | OpenMuse 0.1.8, `a9be252188321e269537eabf609bc207be293f8c`; authoritative install pin in `pyproject.toml`/`uv.lock`; `openmuse_worker.py` and related module headers. Bleak 3.1.0 provides BLE APIs. |
| Activity capture / user-requested design | First-party implementation: recording, editable point/range markers, persistence and exports. | [Approved design](ACTIVITY-CAPTURE-DESIGN.md), [run/storage guide](ACTIVITY-CAPTURE.md). Krigolson informed later methodology review; its code was not imported into capture. |
| Readiness report / MuseBoard | First-party reuse of existing catalog checks, not an upstream dashboard import. | [Check contracts and commands](NATIVE-EXAMPLES.md); module references below. |
| Optional reconnect / [OpenMuse PR25](https://github.com/DominiqueMakowski/OpenMuse/pull/25) | Separate upstream checkout plus our small correction and first-party guarded launcher; not the production worker. | Head `411271d397ff9f3637ed1ad43dfee18773a172e2`; tracked patch and source hashes under `experiments/openmuse-reconnect/`. |
| Vendor SDK / original Drive distribution | Third-party binaries/APIs archived on the homelab public share (`\\HOM-LAB-HVH-01\public\apps\muse-sdk\downloads`); optional native Swift helper in `native/macos/` links 8.0.5 or 8.0.9 on demand when `MUSEBOARD_TRANSPORT=libmuse`. | Original URLs, release/archive/member hashes: [resource index](../RESOURCE-INDEX.md), download/documentation manifests. No multi-SDK copy is stored in this repository. |
| UnderCover foundation and test ideas | Adapted generic standards/process and behavioral test ideas; no insurance/course application runtime was imported. | Inspected fork `70ced494539293f41793b6e22b06d61252a6a581`; [foundation report](FOUNDATION-IMPORT.md), [cleanup](FOUNDATION-CLEANUP.md) and [test-source review](testing/UPSTREAM-INTEGRATION-REVIEW.md). |
| muse-lsl / muse-js | Reviewed test/lifecycle/visualization patterns, not production acquisition dependencies. | Exact revisions and accepted/rejected adaptations: [test-source review](testing/UPSTREAM-INTEGRATION-REVIEW.md), [fitting review](bluetooth/contact-display-research.md). |
| Visualization workspace (Phases 0–5) / user-requested design | First-party: `backend/visualization/` (contracts, registries, leases, bounded DSP pool, replay groups, `welch_psd@1.0.0`, `dual_delta@1.0.0`, `sync_anchors.py`, `workbench_bridge.py`, experiment store; flag `MUSEBOARD_ENABLE_VISUALIZATION`, default on, `0` removes routes) and `frontend/src/visualization/` (Dockview workspace, TransformBinder, all 6 plugins 01–06). Calls pinned `dockview-react@8.9.0`, `webgl-plot@1.1.2`, lazy-split `butterchurn@2.6.7`, and `butterchurn-presets@2.4.7`. | [Plan](visualize-discussion/IMPLEMENTATION-PLAN.md), [master spec](visualize-discussion/SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md), [responses log](visualize-discussion/ANTIGRAVITY-DESIGN-RESPONSES.md). Removal: export `MUSEBOARD_ENABLE_VISUALIZATION=0` or delete both folders, `backend/app.py` router mount, `App.tsx` view toggle, and optional observers in `acquisition/service.py`; capture/acquisition contracts are unchanged. |
| MNE-LSL / Krigolson / processing proposals | Research references and sibling source checkout; no replay/analysis product implementation imported. | [Resource roles](RESOURCE-ROLES.md), [Krigolson review](KRIGOLSON-REVIEW.md), [proposals](../proposal.markdown). The MNE-LSL checkout is `/Users/joshc/develop/mne-lsl`. |

“Calls upstream” means our code invokes an installed library. “Adapted” means
behavior/patterns were deliberately translated into our implementation. A
“reference” supplied research only. Do not mark all three as copied code or
assume the original project's guarantees transfer to MuseBoard.

## Athena acquisition

```text
backend/acquisition/runtime.py                  selects/verifies transport and constructs adapter
backend/acquisition/platforms/macos_native.py   owns child worker, bounded events and cleanup
backend/acquisition/platforms/hardware_lease.py excludes competing device owners
backend/acquisition/openmuse_worker.py          private child protocol and upstream handshake provenance
backend/acquisition/openmuse_client.py          actual Bleak calls and OpenMuse encoder/parser calls
backend/acquisition/openmuse_session.py         notification/start/stop and lost-connection lifecycle
backend/acquisition/openmuse_packets.py         decoded primary channels and relative sample timing
backend/acquisition/protocol.py                 shared typed event contract
backend/acquisition/service.py                  session owner, viewers and optional recording hook
frontend/src/api.ts → App.tsx → EegPanel.tsx    events to bounded visual display
frontend/src/SessionStatus.tsx                  persistent fresh-EEG/recording-progress indicators
frontend/src/session-status.ts                  status contract, five-second warning threshold
frontend/src/eeg-display.ts                     display-only centering/gain, named-channel gaps and clipping counts
```

**Use:** `npm run dev`, then Scan/Connect when hardware testing is authorized.
[Headband/recording status](dashboard/SESSION-STATUS.md) combines App event receipt
times with existing capture-controller stored-count polling and disables new live
recording/range starts during stale input or stalled recording; point bookmarks
remain available within an open recording. Stop/end-range and
explicit-time annotations remain available. It adds no backend
route or recording pipeline. Remove the component and callback to undo it.
No synthetic fallback is silently substituted in the normal dashboard.

The live preview's center/gain controls change SVG coordinates only. Recording
still consumes original acquisition events and analysis reads saved samples.
[Display contract and feature/tool table](dashboard/DESIGN-REVIEW.md).

**Offline verification:**

```bash
uv run pytest backend/tests/acquisition/test_openmuse_*.py
```

These fixtures test software boundaries; pending physical checks remain skipped
and are not hardware passes. Preserve notification cleanup, protocol ordering,
units/channel mapping and timestamp provenance when replacing an implementation.
Keep the public event contract stable or update its decoder, consumers and tests
as one change. Do not make the default runtime depend on `.work/` checkouts.

## Activity capture

The package entry point `backend/capture/__init__.py` carries the legacy-source
caution. [Replacement review](KRIGOLSON-REPLACEMENTS.md) compares maintained
analysis/replay/recording sources and proposes a removable offline boundary;
none replaces this first-party capture implementation today.

```text
frontend/src/CapturePanel.tsx        record/stop/point/range controls
frontend/src/useCaptureController.ts shared control state and capture API calls
frontend/src/CaptureMarkers.tsx → MarkerEditor.tsx   marker review/correction/export
frontend/src/capture-types.ts        frontend contract
frontend/src/capture-decode.ts       validates backend responses
frontend/src/api.ts                  capture HTTP requests/download URLs
backend/capture/api.py               endpoint/streaming-download boundary
backend/capture/models.py            versioned capture/marker metadata contract
backend/capture/manager.py           recording/range/marker orchestration
backend/capture/store.py             SQLite metadata/revision persistence
backend/capture/writer.py            bounded sample-file writer and sparse index
backend/capture/samples.py           validated reads, index recovery and range CSV
backend/acquisition/service.py       offers real EEG and closes captures on session end
backend/acquisition/database.py      default durable database and legacy-copy behavior
```

**Use:** `npm run dev`, connect, then Start recording or Start range. Mark point
adds an interesting moment; End range closes the snippet; marker edits and CSV
exports support later inspection. [Exact workflow and backups](ACTIVITY-CAPTURE.md).

**Offline verification:**

```bash
uv run pytest backend/tests/acquisition/test_capture*.py backend/tests/acquisition/test_recording_storage.py
npm run test:frontend
npm run e2e
```

**Replacement boundary:** `service.py` offers samples to `CaptureManager`; capture
routes are mounted by `acquisition/api.py`; frontend `api.ts` exposes the client.
Removing controls alone does not disable backend recording. Detaching capture
requires reviewing all three hooks and session-stop cleanup. Preserve existing
metadata, sample/index read compatibility, marker revisions and export semantics;
do not delete user data as part of feature removal. Signals stay in ignored local
`recordings/`; SQLite metadata stays in `data/`. Keep both out of source mirrors.

## Readiness report

`runtime.py` checks configured acquisition software; `service.py` exposes
`runtime_status()` and `api.py` serves `/api/runtime`. In the UI, `App.tsx`
refreshes status, `DevicePanel.tsx` displays transport readiness, `RuntimeStatus.tsx`
displays checks/history and `RunLegend.tsx` explains saved outcomes.

**Use:** dashboard Refresh readiness checks, or
`uv run python -m backend.acquisition status` without Bluetooth access.
**Verify:** frontend tests and `npm run e2e`; refreshing must preserve the live
session.
**Replacement boundary:** preserve the `/api/runtime` response contract or update
`api.ts`/`api-decode.ts` and tests together.

## Optional reconnect experiment

`backend/validation/experiments.py` and `experiments/openmuse-reconnect/`
form one optional capability. Its shared lease also serves the production
adapter, so removing the experiment does not justify deleting the lease.
[Individual baseline/reconnect commands and limitations](../experiments/README.md).
Select `--variant baseline|reconnect`; verify with `--describe`, help and
`backend/tests/acquisition/test_experiments.py`. Hardware trials need explicit opt-in.

**Replacement boundary:** the experiment is not imported by the dashboard.
Stop using it to roll back; production package pins remain unchanged. Review
source/hash manifests before updating a checkout. Deadline, disconnect and clock
segment gaps remain open; a successful synthetic wrapper test is not promotion.

## Validation scenarios

`backend/tests/acquisition/test_session_integration.py`,
`test_openmuse_wire_integration.py` and `e2e/` connect real first-party boundaries
using synthetic hardware. Their upstream inspiration and rejected shortcuts are
recorded in the [test-source review](testing/UPSTREAM-INTEGRATION-REVIEW.md).
`backend/validation/n10.py` is our service-soak runner; it is separate from PR25's
upstream CLI. [N10 commands](testing/scenarios/N10-long-running.md) distinguish
synthetic and explicit hardware modes. N13/N14/N17/N18 remain
[validation obligations](VALIDATION-GATES.md), not hidden implementations.

## Keep the map useful during refactors

Add one short `Capability` comment/docstring at each module boundary and the
few integration hooks where a feature crosses families. Point to related files,
this map and the upstream URL/revision for external work; avoid annotating every
line. Update the corresponding section when moving/removing a capability. Reuse
existing naming families before moving stable imports/routes for cosmetics.

Quick navigation: `rg -n -i 'capability|activity capture|athena acquisition|readiness report' backend frontend/src`.
For changes limited to comments/docs, check the diff, formatting/types and links;
for implementation changes run the named behavioral tests plus relevant product
checks. Never remove a test just because its upstream source is being replaced.

## Activity observation review

First-party implementation authorized by the user's named first-pass activities;
[implementation contract](brain-model-research/FIRST-PASS-IMPLEMENTATION.md) and
[operator/label guide](observations/README.md) define usage. SciPy 1.18.1 Welch
is called as a dependency; no upstream model code was copied. NumPy/SciPy are now
explicit direct dependencies at the already installed versions.

`config/observation-activities.json` owns preset IDs/descriptions; frontend
`observations/ActivityLabels.tsx`, `tag-input.ts` and the existing marker controller
share metadata with `capture/models.py`. `capture/store.py` saves paired updates
atomically, retaining legacy defaults and revision histories.

`backend/analysis/{models,spectral,review,api}.py` owns stopped-capture analysis,
checksums and immutable report files. Frontend `observations/review-types.ts`,
`review-decode.ts`, `review-api.ts`, `ObservationReview.tsx` and `ReviewCharts.tsx`
share that bounded contract. `CapturePanel.tsx` mounts the optional review client
composed by `api.ts`; `labs/api.py` mounts review routes. Tests live in
`backend/tests/analysis/`, label-contract tests and `e2e/observations.spec.ts`.

Remove/disable these review routes and UI composition to detach analysis; do not
delete labels, canonical recordings, DB metadata or reports. Existing recording
and CSV remain independent. Reports snapshot source hash and marker revisions;
regeneration after edits creates a distinct content ID. Unknown contact/units/
physical timing and nominal-clock assumptions remain explicit.

## Stored-session algorithm scaffold

The [signal_generator.py TDD teaching packet](plans/2026-12-08--mvp-stored-session-analysis_Teaching/README.md)
owns the walkthrough and future teaching notes beside the implementation plan.
Its runnable starter tests in `backend/tests/analysis/test_signal_generator.py`
call `backend/tests/support/signal_generator.py` (formerly root `Generator.py`), using an in-memory `fake_file` dictionary
and controlled baseline/random choices. Tests use function/scenario/result names grouped in `TestEvalSpikeFn`,
`TestEvalDataFn` and `TestAddSpikes`, with module-local expected-data,
zero-baseline and random-setup fixtures. They cover triangle values, negative
duration and entire-pulse padding. The teaching guide includes recovery steps
for `create_file()`'s unfinished path without adding file I/O to these tests. The prior `synthetic.py` bridge is retained
for later integration but is unused by the starter tests. No detector or
generator fix is implemented.
Run `uv run --no-sync pytest backend/tests/analysis/test_signal_generator.py --no-cov`:
the current contract has one pass and two intended generator behavior failures.
The generator and its tests now live under normal `backend/tests` discovery;
the two intended failures are visible to default pytest runs. Gates/settings
are unchanged. Remove the named test/support files, teaching packet, deferred
experiment directory and catalog/map links to detach the exercise. Starter tests use no file, database, recording reader or
hardware. Preserve canonical samples, markers and application result contracts.

First-party, user-directed scaffold; no external detector or analysis algorithm
was imported. [Plan and user-owned algorithm boundary](plans/2026-12-08--mvp-stored-session-analysis/PLAN.md).
The [Windows PlotJuggler handoff](plans/2026-12-08--mvp-stored-session-analysis/tool_implementation/README.md)
references pinned upstream PlotJuggler/CSV/MCP documentation. Its removable
first-party offline adapter (`experiments/plotjuggler/export.py`) reads the
canonical stopped-capture source through the bounded validator and emits
channel-separated, discontinuity-aware CSV plus private provenance/marker
sidecars. It adds no runtime dependency, loader, transport, MCP configuration or
detector; Windows GUI loading and private-capture acceptance remain unverified.
The selected session is the stopped blink-test recording carrying both
`single-blink` and `triple-blink` marker labels; no capture ID is hard-coded.

```text
backend/analysis/algorithms.py               typed registry and dispatch contract
backend/analysis/source.py                   bounded validated source + marker snapshot
backend/analysis/algorithm_reports.py        immutable private report store/list/reopen
backend/analysis/spike_candidates.py         placeholder; user implements detector
backend/analysis/api.py                      algorithm listing and run routes
backend/acquisition/api.py                   mounts the analysis registry routes
frontend/src/analysis/analysis-types.ts       shared frontend contract
frontend/src/analysis/analysis-api.ts         centralized API adapter
frontend/src/analysis/SpikeAnalysisPanel.tsx  front-page selection/result/reopen view
backend/tests/analysis/test_algorithm_api.py  registry/pending/API tests
frontend/src/analysis/SpikeAnalysisPanel.test.tsx selection/pending-state tests
experiments/plotjuggler/export.py             optional private CSV/sidecar export
backend/tests/analysis/test_plotjuggler_export.py synthetic adapter checks
```

**Run/verify:** `uv run pytest backend/tests/analysis/test_algorithm_api.py`;
`npx vitest run --root frontend src/analysis/SpikeAnalysisPanel.test.tsx`.
For the optional PlotJuggler adapter run
`uv run pytest backend/tests/analysis/test_plotjuggler_export.py --no-cov`;
the CLI requires an explicit capture ID, source revision and destination and
refuses to replace existing exports. The exporter is offline and separate from
the detector.
The placeholder explicitly says `implementation_pending` and returns no finding;
this is not evidence that the recording has no spikes. `source.py` validates
stopped metadata, sample rows/count and bounded file identity before providing
the algorithm a fresh sample iterator and source/marker digests. No
signal-processing or hardware-validation claim is made.

**Removal boundary:** detach the algorithm router mount, its registry import,
`frontend/src/App.tsx` panel mount and `frontend/src/analysis/`. Existing
observation-review routes, stored captures, markers, canonical samples and CSV
exports remain independent. The report store persists immutable pending or
completed results beneath each private capture's `analysis/algorithms/` folder;
list routes return metadata only, while reopen routes validate the content ID.


## Bookmark continuity and explicit recovery

First-party user-requested work; no upstream reconnect branch promoted and no new
runtime library. [Operator guide](observations/BOOKMARKS-AND-RANGES.md),
[approved design/corrections](dashboard/BOOKMARK-CONTINUITY-DESIGN.md).

```text
frontend/src/acquisition/useAcquisitionView.ts  subscription, freshness, reattachment
frontend/src/recovery/SessionRecovery.tsx      explicit recovery control
frontend/src/recovery/useSessionRecovery.ts    current-session query before scan/start
frontend/src/capture/useCaptureData.ts         one capture poll/restore path
frontend/src/capture/marker-timestamps.ts      explicit offsets versus click time
frontend/src/capture/marker-display.ts         shared context/save wording
frontend/src/CapturePanel.tsx                 saved range labels and apply/mark controls
backend/capture/marker_context.py             indexed nearby-frame evidence at save
backend/capture/models.py                     additive marker/revision context defaults
backend/tests/labs/test_bookmark_continuity.py synthetic gap/edit/export/reopen contract
e2e/bookmark-recovery.spec.ts                  synthetic restore/new-connect separation
```

Keep timestamps, original revisions, context-at-save and raw samples readable
when removing/replacing UI features. Reconnection does not resume/merge captures;
backend live ownership is authoritative over historical running rows. Physical
radio loss/sleep/reconnect and all-day recording still need separate validation.


## Automatic observation status

First-party rendering of existing saved metadata, not manually supplied activity
names. `CapturePanel → RecordingStatus → capture/SavedObservationStatus` shares
its existing marker polling; `capture/marker-summary.ts` shares open-range logic
with controls. [Behavior/undo](dashboard/SESSION-STATUS.md#automatic-saved-observation-summary).
Component and browser tests verify that saved range labels and point counts update.
No backend or recording lifecycle change is involved.


## Visualization workspace

First-party multi-pane visualization workspace and engine-independent typed signal/transform contract ([plan](visualize-discussion/IMPLEMENTATION-PLAN.md), [master spec](visualize-discussion/SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md), [first-pass plugins](visualize-discussion/first_pass_visualizations/README.md), [blink identification & workflow design](BLINK-IDENTIFICATION-DESIGN.md)).

- **Pinned upstream runtime dependencies (SHA-512 verified in `package-lock.json`):**
  - `butterchurn@2.6.7` (`gitHead: d90f271be02969d8f16a3ed6b6960c971da6eff9`, `sha512-BJiRA8L0L2+84uoG2SSfkp0kclBuN+vQKf217pK7pMlwEO2ZEg3MtO2/o+l8Qpr8Nbejg8tmL1ZHD1jmhiaaqg==`) — lazy dynamic `import()` chunk (`plugins/butterchurn/`).
  - `butterchurn-presets@2.4.7` (`sha512-4MdM8ripz/VfH1BCldrIKdAc/1ryJFBDvqlyow6Ivo1frwj0H3duzvSMFC7/wIjAjxb1QpwVHVqGqS9uAFKhpg==`) — lazy dynamic `import()` chunk.
  - `dockview-react@8.9.0` (`sha512-dyzV3u6PX5kLsxYQBd5hL1DManxVepGqnYZvqobDgJ8cDwZmad+VnChRUcaCY7OgQ0b1gUL55YYn9w/eymqcLg==`).
  - `webgl-plot@1.1.2` (`sha512-W6PF7vBZAG5ACVAmV7cuBE22JXU17lC9kybLIoBDVY1YRIhOnJyOpvLNBYdso/ZJ3+6guahNrPckXgO0F3RY6A==`).
- **Module tree:**
  - `backend/visualization/`: `contracts.py`, `registry.py`, `leases.py`, `event_bus.py`, `worker_pool.py`, `sources.py`, `transforms/welch_psd.py`, `transforms/delta_baseline.py`, `transforms/delta.py` (`dual_delta@1.0.0`), `sync_anchors.py` (`POST /api/visualization/captures/{id}/sync-candidates`), `experiment_store.py`, `workbench_bridge.py` (`ExternalWorkbenchBridge` protocol seam), `api.py`.
  - `frontend/src/visualization/`: `contracts.ts`, `decode.ts`, `math/scaling.ts`, `transform-binder.ts`, `stream-manager.ts`, `playback-manager.ts`, `marker-channel.ts`, `gpu-budget.ts`, `pane-clock-policy.ts`, `pane-traceability.ts`, `registry.ts`, `instance-manager.ts`, `components/` (`VisualizationWorkspace.tsx`, `pane-sync.ts`, `pane-replay-ownership.ts`, etc.), and `plugins/` (`raw-stream/`, `butterchurn/`, `scientific/{waveform,spectrogram,psd-bands,dual-delta}.ts`).
- **External workbench seam:** `backend/visualization/workbench_bridge.py` (`ExternalWorkbenchBridge` + `WorkbenchBridgeRegistry`) provides a zero-dependency boundary for future LSL/WS/export bridges without coupling into core orchestration.
- **Offline verification:** `npm run check:all && npm run build && npm run e2e` (isolated temp SQLite DBs; `data/museboard.sqlite` untouched).
- **Disable / removal order:**
  1. Instant disable (zero edits): `MUSEBOARD_ENABLE_VISUALIZATION=0` (skips mounting `/api/visualization/*` and hides the Visualization tab).
  2. Single-plugin removal: delete `frontend/src/visualization/plugins/<plugin>/` and its `builtin.ts` registration (saved experiments fall back to `PlaceholderPane`).
  3. Full removal: delete `backend/visualization/`, `backend/tests/visualization/`, `frontend/src/visualization/`, `e2e/visualization*.spec.ts`, the `backend/app.py` router mount, the `App.tsx` view toggle, and the optional `set_visualization_observers` hook in `backend/acquisition/service.py`. Existing captures, markers, recordings, and Activity Observation Reviews remain intact.

## Feature implementation guide — draft skill

First-party documentation guidance extracted from the user's implementation
walkthrough and 2026-12-09 refinement requests. The
[draft packet](plans/2026-12-09--feature-implementation-guide-draft/README.md)
groups its plan, portable `feature-implementation-guide-draft` skill, UI metadata,
worked example, a grouped copy of the companion global skill
`feature-hrl-study-pack` (canonical source in `global-skills`), and the
project-local `HRL_excerpt/` copy of the MuseBoard `python-eeg-signal-analysis`
HRL study pack. It maps implementation, tests/test-data builders, project symbols,
workflow, clickable reading examples + CLI lookup commands, onboarding, and
important contracts. External API documentation is referenced; no detector or
upstream code is imported.

**Use/verify/remove:** invoke `feature-implementation-guide-draft` by the skill
file path in the packet README (or invoke `$feature-hrl-study-pack` globally for
persisting grouped HRL study packs); validation and pending trials are recorded in
its PLAN. `feature-implementation-guide-draft` is not installed or synced and adds
no application runtime hook. Stop invoking it, or remove this packet and entry,
to disable the project-local draft and `HRL_excerpt/`; capture data and application
contracts are
independent.
