# Discussion and decisions

## December 16, 2026 — initial request

Josh observed visualizers continuing after a Muse disconnect. He wants to resolve
misleading EEG-driven behavior, determine whether saved-session sources have the
same issue, and show text below any visualizer intentionally designed to animate
without EEG. Disconnection is an observed circumstance, not a proved root cause.

Codex found existing DOE-96 describing the same symptom and refined it instead
of creating a duplicate. It remains assigned to Josh and In Progress.

## December 16, 2026 — branch correction

The original `codex/doe_96_fix_visualizer_eeg_source_binding_and_no_data_behavior`
branch was mistakenly created at the DOE-83 tip, `320ccdbc9db4c5883aa346c56861192295259dfd`.
It included unrelated DOE-83 commits. The requested branch is
`doe_96/fix_visualizer_eeg_source_binding_and_no_data_behavior`.

Correction: fetched `origin/main` and created the requested branch directly at
`bc354947ecd180a38accee1c5334f146885d422a`. `HEAD`, local `main`, and fetched
`origin/main` matched before adding this documentation. The DOE-83 branch and its
commits remain intact. Future implementation must inspect this main-based code,
not assume earlier DOE-83 test receipts establish its behavior.

## December 16, 2026 — what the suspected gap means

The phrase “no-first-input gap” referred to this inspected code path: until a
pane receives its first signal frame, the shared host reports zero stale duration.
The host therefore need not suppress render ticks, even if no EEG ever arrives.
An engine that animates on render ticks may keep moving in that state.

The same condition exists on the corrected main base in
`frontend/src/visualization/instance-types.ts`, `computeStaleDurationSec()` and
`preparePaneTick()`. This is a code-reading finding and a reproduction target;
it does not establish the cause of Josh's observed disconnect symptom.

## December 16, 2026 — why tests ran without changes

Existing tests can be run without changing code to establish what is already
covered and what currently passes. Codex ran three existing test files on the
DOE-83-based starting point: 14 synthetic tests passed with pinned Node 24.21.0.
The shell's Node 20 first failed at worker startup. The tests exercise adapters,
renderer lifecycle, scientific displays, and a Live-to-Capture selection flow.

Those tests were limited baseline evidence. They did not iterate every visualizer,
interrupt delivery of actual recorded EEG, or validate real WebGL output. The
existing test whose name mentions stale behavior does not by itself establish a
complete disconnect scenario. Passing existing tests neither resolves DOE-96 nor
replaces the direct investigation Josh requested. No further tests ran in this
planning follow-up.

## December 16, 2026 — requested recorded-data investigation

Josh proposed feeding past recorded EEG into each visualizer instead of live
Muse EEG, stopping delivery, and checking whether the display stops as expected.

Terminology: the recordings contain real historical EEG. Delivering them through
a simulated live stream makes the delivery simulated; it does not make the EEG
synthetic. Generated synthetic signals remain useful later for repeatable
automated regressions without committing personal recordings.

Proposed procedure: test both the existing capture replay path and a controlled
substitute for live delivery. Test explicit pause/end separately from silent
cessation of frames. A pause command may freeze the renderer through a control
path that a real interrupted stream never triggers.

Read-only inventory verified this checkout has zero capture metadata rows and no
recordings directory; the sibling `/Users/joshc/develop/museboard` checkout has 23
capture rows and 23 `samples.ndjson` files. Only counts and file presence were
inspected. No samples, labels, personal activity descriptions, or capture IDs
were printed or copied into this packet. No servers were started or stopped.

## Current decisions and review boundary

1. Use the main-based branch with the exact requested name.
2. Keep this folder as the discussion and plan record, with the issue as the
   tracking entry. An issue marked In Progress is not implementation approval.
3. Prioritize real recorded EEG for the manual investigation; distinguish it from
   synthetic regression data and from a physical live connection.
4. Cover all six existing pane types and both replay and interrupted-delivery
   behavior. Do not assume one successful source-switch test covers them all.
5. Verify any intentional independent animation and put explanatory text below
   that visualizer; do not silently classify every animation as intentional.
6. Finish discussion and present the complete plan for Josh's review before any
   application, harness, or test code changes. This turn prepares documentation
   and inspects Git/source/metadata only; runtime diagnostics remain pending.

Recommendations still awaiting discussion: freeze and label retained displays
rather than erase useful history; handle explicit end/disconnect promptly; keep
the existing five-second threshold as a measurement point for silent loss; test
Butterchurn first, then scientific and multi-input panes. These are proposals,
not additional approved implementation decisions.

## 2026-12-16T07:36:03-06:00 — start human-relayed two-agent review

Josh requested using the skill for two agents and prompts he will copy between
this chat and the other one. Applied the project's
`human-relayed-feature-review-alpha` skill. Codex is reviewer/coordinator; the
other agent is implementer/plan author. No automatic workers or messaging are
started. The earlier user review gate remains in force.

Created REVIEW-FEEDBACK.md with standing instructions, decisions UD-01–UD-05,
and Cycle 001 findings F01–F03; initialized IMPLEMENTER-RESPONSES.md without
inventing a submission; saved the exact first prompt in HANDOFFS.md. The first
task is source inspection and plan refinement, then a return prompt for Codex
Cycle 002 review. No code or runtime diagnostics are authorized by that handoff.


## 2026-12-16T07:47:36-06:00 — Cycle 001 plan refinement (source inspection & F01–F03 recommendations)

Read-only inspection of `main`-based source (`bc354947ecd180a38accee1c5334f146885d422a`) established the concrete code seams and hypotheses now captured in [plan.md](plan.md) for reviewer Cycle 002 and Josh's review. No application, test, or harness code was modified; no runtime trials, servers, or private EEG sample reads were run.

### Verified `main` source/delivery/lifecycle findings (code-reading only)

1. **Shared host freshness (`frontend/src/visualization/instance-types.ts`, `frontend/src/visualization/instance-manager.ts`, `frontend/src/visualization/components/pane-binding-helpers.ts`):**
   - `computeStaleDurationSec()` returns `0` whenever `!pane.hasReceivedData || pane.lastDataArrivalMs === null`, so `preparePaneTick()` never marks a pane stale before its first frame and continues invoking `inst.render(tick)`.
   - `recordFrameArrival()` tracks one pane-wide `lastDataArrivalMs` across all delivery slots (candidate cause of multi-input slot masking to verify in `C9`).
   - `createPaneStreamBridge()` calls `instanceManager.setPaused(paneId, true)` only on `slotState === "paused"`, not on `"ended"`, `"gapped"`, or `"error"`. `setBindings()` and `reset()` do not reset `hasReceivedData` / `lastDataArrivalMs` / `isStaleInput`.
   - `buildSlotTraceEntries()` in `frontend/src/visualization/pane-traceability.ts` reads `slotTelemetry` by `userInputSlots` IDs (`signal`, `slotA`, `slotB`, `left`, `right`) while `pane-binding-helpers.ts` keys `slotTelemetry` by `deliverySlotId` (`primary`, `spectrum`, `traceA`, `traceB`, `left`, `right`), and `formatSlotTimestampPart()` ignores `slotTelemetry` for `kind === "live"`.
2. **Backend live vs. replay seams (`backend/app.py`, `backend/acquisition/service.py`, `backend/visualization/api.py`, `backend/visualization/sources.py`, `backend/visualization/event_bus.py`):**
   - `create_app(root, database, adapter_factory)` already injects a custom `AdapterFactory` into `AcquisitionService`. `AcquisitionService._consume()` enforces `event_timeout = 15` seconds, giving a genuine 15-second silent-stall window (`0s`, `~5.5s`, `>=10s`) before `TimeoutError` closes the live session (`end_live_session()` → `flush_live()` + `EndEnvelope`).
   - `CaptureReplayInstance` (`PATCH /api/visualization/replay/{id}`) supports only `play | pause | seek | restart | unlink`. Because `pause` emits `StatusEnvelope(slotState="paused")` and UI Pause calls `instanceManager.setPaused(paneId, true)`, native replay controls cannot exercise silent frame cessation.
3. **Transform EOF propagation & per-plugin rendering (`backend/visualization/worker_pool.py`, `backend/visualization/transforms/welch_psd.py`, `backend/visualization/transforms/delta.py`, `frontend/src/visualization/plugins/`):**
   - `BoundedProcessorRunner` buffers up to `MAX_PENDING_PER_PROCESSOR = 4` batches + 1 in-flight job and checks `mark_slot_ended()` on EOF. `DualDeltaProcessor` implements `mark_slot_ended()`, whereas `WelchPsdProcessor` (used by Spectrogram and PSD Bands) does not (hypothesis to test in `C5`/`C7`: `EndEnvelope` never propagates to `tx:...` subscribers).
   - Among the six plugins, only `butterchurn` calls its engine (`visualizer.render`) unconditionally on every active RAF tick; `EndEnvelope` (`slotState: "ended", frame: null`) resets the slot ring to neutral `128` without pausing rendering. Plugins `01`, `03`, `04`, `05`, `06` are `dirty`-gated; `PsdBandsRenderer.paintPsd()` omits `slotState` from `metricsEl` once any PSD frame exists.
4. **Storage isolation traps (`backend/capture/manager.py`, `backend/acquisition/service.py`):**
   - `CaptureManager.__init__()` automatically recovers any `status == "recording"` row to `"interrupted"` on startup.
   - `AcquisitionService.from_environment()` derives `recording_root = database.parent / "recordings"` whenever `database` is explicitly passed to `create_app(database=...)`, ignoring `MUSEBOARD_RECORDINGS_ROOT`.

### Evidence-backed recommendations awaiting Codex review and Josh's decision

1. **Two-gate approval split:** Approve **Gate 1** (building only the isolated opt-in harness under `experiments/visualizer-eeg-diagnostic/`, snapshot in `.artifacts/doe-96-diag/`, dedicated ports `8002`/`5175`, and running Phase 2/3) separately from **Gate 2** (Phase 4 production fixes and synthetic regressions).
2. **Retain & label on no-data:** Retain the last valid image/plot with clear header and inline status labels rather than blanking useful history, while keeping Dual Delta's clearing of invalidated derived outputs (`residual`, `spectralDelta`, `relational`).
3. **Explicit terminal vs. silent-loss timing:** Act immediately (`0s`) on explicit terminal states (`ended`, `disconnected`, `error`, `capture_eof`), including propagating EOF through `welch_psd@1.0.0` if Phase 2 confirms it drops; keep `STALE_INPUT_THRESHOLD_SEC = 5.0` as the silent-loss measurement baseline during Phase 2.
4. **Butterchurn & pre-first-input policy:** Freeze Butterchurn on terminal/stale loss; after measuring contrasting presets in `C1`/`C2`, decide between gating pre-first-input render vs. keeping idle animation with the mandatory plain-text disclosure directly below the visualizer stage showing live EEG input availability.
5. **Per-slot freshness:** Track arrival freshness per required delivery slot so one active input cannot mask a stopped/stalled sibling input in multi-input panes.

These recommendations remain proposals awaiting independent Cycle 002 review and Josh's decision before any diagnostic harness or code changes begin.

## 2026-12-16T08:00:32-06:00 — UD-06: EEG-driven behavior, obvious inactivity, and repeatability

Josh clarified that the expected premise is EEG-reactive visualization. This
issue must both demonstrate that input affects the visualizer and ensure that
missing input produces very obvious inertness/inactivity. He expects the same
session input to reproduce the same visualization pattern on restart, subject
to documented random effects and seed support where available. He requested
individual notes and hashtag TODOs for making this clear in the app and testing.

Recorded the requirement and six sets of application/test #TODOs in
[VISUALIZER-NOTES.md](VISUALIZER-NOTES.md). Same-input comparisons must hold
sample windows, transformations, configuration, initial state and timing fixed;
seed only where actually supported. Butterchurn's current declared unseeded
random/time behavior is a specific limitation to investigate and disclose,
not a finding that it is disconnected from EEG. Deterministic scientific output
and random visual effects require different test expectations.

This clarification supersedes any reading of earlier proposals that a note
alone makes apparently active output acceptable without EEG, or that unexplained
motion proves absent data wiring. It adds no implementation or runtime approval.
F01/F02 remain open for correction and F03 remains reviewer-resolved for planning.

## 2026-12-16T08:07:55-06:00 — UD-07: separate unresolved visualization research

Josh requested updating Linear to make unresolved visualization considerations
explicitly require capture in another issue. Repeatability, randomness/time
effects, seed support, detailed per-visualizer interpretation, and broader
application/testing explanation design remain research and cannot be assumed
resolved by DOE-96. This narrows the earlier UD-06 integration direction.

Updated DOE-96 with a dedicated out-of-scope research section and an unchecked
create/link-follow-up action. No separate issue was created; that capture action
is still open. Preserved the per-visualizer #TODOs as unresolved research notes.
DOE-96 retains obvious inactivity on input loss and basic binding verification.
Neither the scope correction nor fixing DOE-96 establishes repeatable visual
patterns, seed capabilities, or detailed engine behavior. Code/runtime approval
boundaries and reviewer dispositions are unchanged.

## 2026-12-16T08:17:57-06:00 — UD-08: execute the narrowed plan

Josh clarified that he intended execution of the plan through the two-agent
prompts and requested an updated prompt for the other agent. Recorded coding,
isolated recorded-data diagnostics, in-scope fixes/tests and verification
authorization in EXECUTION-WORK-ORDER.md. This supersedes the earlier plan-only
and pending Gate 1/Gate 2 boundary for the narrowed DOE-96 work. UD-07 research
deferral remains binding. Codex reviews; the other agent now executes. No further
documentation-only exchange is required before beginning authorized code work.


## 2026-12-16T08:09:44-06:00 — Cycle 002 plan corrections (F01/F02) and UD-06 integration

Updated [plan.md](plan.md) to address Codex Cycle 002 findings (`F01`, `F02`, and the Node path fix) and integrate Josh's `UD-06` clarification alongside [VISUALIZER-NOTES.md](VISUALIZER-NOTES.md), while preserving `F03` (accepted for planning scope) and all prior discussion history. No code, tests, or runtime trials were executed.

### Summary of corrections and integrations

1. **F01 — Deterministic topic-gate ordering & suppression contract:**
   - Replaced the underspecified `/api/_diag/topic/...` actions with an instance-local `StreamTopic.publish()` wrapper (installed only inside `experiments/visualizer-eeg-diagnostic/diag_server.py`) supporting `open`, `held_silent` (drops `DataEnvelope`s without buffering so `slot_state` never returns to `"ready"`, passes genuine resets/natural EOFs, injects zero pause/terminal events in `C6`), and `latched_terminal` (atomically latches `latched_epoch = topic.stream_epoch` before publishing a single terminal envelope, then drops subsequent producer data with `streamEpoch <= latched_epoch` until explicit `/reset` or higher-epoch `ResetEnvelope`).
   - Separated `C5` (natural `capture_eof` traversing real `welch_psd`/`dual_delta` transforms), `C7a` (upstream raw-source termination), and `C7b` (direct derived-topic latch, isolated in its own row and never counted as upstream EOF proof).
2. **F02 — Multi-stage queue accounting & monotonic clocks (removed `<= 5` output-frame rule):**
   - Removed every `<= 5` emitted-frame assertion; `MAX_PENDING_PER_PROCESSOR = 4` + `1` in-flight job is a per-processor input-job capacity, whereas `BoundedProcessorRunner._on_complete()` publishes one `DataEnvelope` per entry in `outputs` (`dual_delta@1.0.0` emits up to 3 outputs per job), alongside `VisualizationEventBus._live_queue` (`1024`) and `IsolatedSubscriber.queue` (`64`).
   - Added per-stage, per-output/slot counters (`adapter_yielded_samples`, raw topic attempted/forwarded/dropped, transform `output_id` forwarded, browser `deliverySlotId` received), distinct monotonic timestamps anchored to `t_source_stop_ms` (`t_last_upstream_publish_ms`, `t_last_slot_arrival_ms`, `t_host_last_arrival_ms`, `t_quiescent_ms`, `t_terminal_arrival_ms`, `t_acq_timeout_ms`), a `500 ms` quiescence rule within a `2.0 s` drain budget (`unquiesced_inconclusive`), and `inconclusive_timeout_overlap` guards so post-timeout terminal state never counts as a `>= 10 s` silent-loss check.
   - Corrected the pinned Node path example to `/Users/joshc/.nvm/versions/node/v24.21.0/bin`.
3. **UD-06 & `VISUALIZER-NOTES.md` integration:**
   - Updated goals, Phase 2 matrices, result schema, Phase 3/4 steps, acceptance criteria, and open-decision recommendations to enforce **measurable EEG influence while receiving data** (`C10a` clean same-session reopen/restart repeatability + `C10b` controlled changed-input contrast) and **very obvious inertness/inactivity after EEG stops** (explicitly noting that a text disclaimer alone does not satisfy inactivity).
   - Documented per-visualizer deterministic vs. random/time-driven components, seed capability/support (`supportsSeed: false` on deterministic scientific panes vs. Butterchurn's verified `supportsSeed: false`, unseeded `Math.random()`, FPS-estimated clock, and no-seed `runtime.ts` interface without inferring randomness for scientific renderers or approving an engine fork), separate numerical vs. visual tolerances, and preserved all 12 `#TODO DOE96-*-APP/TEST` items unchecked.

Documentation-only authority remains unchanged; Gate 1 (investigation/harness) and Gate 2 (implementation/fixes) remain pending Codex Cycle 003 review and Josh's approval.


## 2026-12-16T09:38:22-06:00 — Cycle 004 execution, recorded-EEG verification, and UD-07 Linear capture (`DOE-102`)

Executed the reconciled `UD-07`/`UD-08` plan under [EXECUTION-WORK-ORDER.md](EXECUTION-WORK-ORDER.md):

1. Built the isolated opt-in diagnostic harness in `experiments/visualizer-eeg-diagnostic/` (`TopicGateManager`, `RecordedLiveAdapter`, `prepare_isolated_snapshot.py`, `diag_server.py`, `run_browser_matrix.mjs`) with private copied recordings staged only under gitignored `.artifacts/doe-96-diag/` (ports `8002`/`5175`, zero mutations to sibling checkouts or production storage).
2. Captured `36` pre-fix recorded-EEG trials (`pre_fix_matrix.json`), confirming Butterchurn pre-EEG animation (`13.738%` `C1`, `1.271%` `C2`), `welch_psd` EOF swallow (`C5`), missing inline `State:` on retained PSD Bands (`C6`/`C7a`), bright retained Dual Delta summaries (`C5`), active header pill during Pause (`C4`), and `C9` multi-slot freshness masking (`17.665%` Butterchurn motion and unflagged Dual Delta when `cap_A` stopped while `cap_B` continued).
3. Added failing synthetic regressions (`test_doe96_eof_propagation.py`, `doe96-inactivity-and-binding.test.tsx`, `doe96-pane-ui.test.tsx`, `e2e/visualization-inactivity.spec.ts`), implemented narrow fixes across `welch_psd.py`, `delta.py`, `instance-{types,freshness,manager}.ts`, `pane-inactivity-labels.ts`, `PaneHeader.tsx`, `PaneStageBody.tsx`, `VisualizationPaneView.tsx`, `butterchurn/renderer.ts`, `psd-bands.ts`, `dual-delta.ts`, and `spectrogram.ts`, and verified `npm run check`, `npm run test:python` (`224` passed, `4` hardware tests skipped), `npm run test:frontend` (`50` files / `225` passed), `npm run build`, `npm run e2e` (`11` passed), and `36` post-fix recorded-EEG rows (`post_fix_matrix.json`).
4. Created separate `UD-07` follow-up research issue [DOE-102](https://linear.app/doesitscript/issue/DOE-102/research-visualizer-repeatability-randomtime-effects-seed-support-and) in Linear (Team `Doesitscript`, Project `Museboard`, `Backlog`, related to `DOE-96`), keeping repeatability, random/time shader studies, seed support, and deferred `#TODO DOE96-*-APP/TEST` research explicitly open. Physical MS-03 hardware checks (`N13`/`N14`/`N17`/`N18`) remain separate and unrun.


## 2026-12-16T12:01:19-06:00 — Corrective implementation takeover and verification

Codex continued Antigravity’s authorized UD-08 implementation. F05–F08 are submitted as addressed author claims, with final portable checks and 42 passing recorded-EEG rows / zero unexpected errors. Failed attempts remain preserved; measurement and physical limits remain explicit. See the matching IMPLEMENTER-RESPONSES entry and CYCLE-005-REVIEW-PROMPT.md. Next actor: independent reviewer for Cycle 005. DOE-102 research remains open.
