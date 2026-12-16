# DOE-96 — investigate and correct visualizer EEG input behavior

Status: **accepted by independent Cycle 005 review for the narrowed software inactivity/binding fix; F05–F08 resolved. Documentation closeout complete; next actor: Josh.**

> **Note:** Unimplemented precision instrumentation remains open in [VALIDATION-GATES.md](../../VALIDATION-GATES.md). Real MS-03 hardware checks (`N13`/`N14`/`N17`/`N18`) and deeper repeatability/randomness/seed research (`DOE-102`, tracked per `UD-07`) remain explicitly open and out of completion scope.
Governing work order: [EXECUTION-WORK-ORDER.md](EXECUTION-WORK-ORDER.md).
Date: December 16, 2026 (reconciled for UD-07/UD-08 execution).
Issue: [DOE-96](https://linear.app/doesitscript/issue/DOE-96/fix-visualizer-eeg-source-binding-and-no-data-behavior).
See [DISCUSSION.md](DISCUSSION.md) for decisions, [ISSUE.md](ISSUE.md) for the
description snapshot, [REVIEW-FEEDBACK.md](REVIEW-FEEDBACK.md) for reviewer
findings (`F01`–`F08`, resolved within their reviewed scopes), [IMPLEMENTER-RESPONSES.md](IMPLEMENTER-RESPONSES.md) for
author responses, and [VISUALIZER-NOTES.md](VISUALIZER-NOTES.md) for the UD-07
scope split and preserved follow-up research `#TODO` notes. The latest explicit
user decisions (`UD-01`–`UD-08`) govern.

**Observed `main` code paths below are separated from runtime trial evidence and
implemented fixes; neither physical MS-03 checks nor deferred UD-07 research are
claimed complete.**

## Goal and expected outcome

Determine which of the six existing visualizers respond to their selected EEG
source (basic source binding and changed-input contrast while receiving data),
and verify what each does when samples stop. Use past recorded EEG in place of
live device data for the diagnostic investigation (real historical EEG with
simulated delivery, distinct from generated synthetic EEG). Separately determine
whether ordinary recorded-session selection and replay exhibit the reported
symptom. Implement narrow fixes for confirmed defects so missing EEG produces
**very obvious inertness/inactivity**.

Expected outcome (incorporating UD-01, UD-06 inactivity/binding, UD-07, UD-08):

- Visualizers react to their selected EEG while data is arriving (verified via
  effective source binding and a basic changed-input contrast); moving pixels
  alone do not prove EEG response and an unchanged image alone does not prove
  failure.
- Losing EEG input (before first input, during silent stall, or at explicit
  disconnect/EOF/error) produces **very obvious inertness/inactivity** rather
  than active-looking EEG output. Retained historical plots may remain visible
  **only** with an unmistakable inactive presentation.
- **A text disclaimer alone does not satisfy the inactivity requirement** for
  EEG-driven output. Any verified intentional idle-animation exception must
  remain visually distinct, keep explanatory text directly below the
  visualizer showing current input state, and never serve as a blanket exception
  for apparently live output without EEG.
- A saved recording may play without a connected headband.
- **Out of scope (UD-07):** comprehensive same-input visual/numerical
  repeatability campaigns, randomness/time-effect characterization, seed support
  or engine changes, and detailed per-visualizer interpretation/app-test
  research remain unresolved follow-up work captured in a separate research
  issue (do not claim repeatability, seed support, or detailed engine mappings
  solved by DOE-96).

## Authority and execution sequence (UD-07 / UD-08)

Authorized under **UD-08** ([EXECUTION-WORK-ORDER.md](EXECUTION-WORK-ORDER.md)):

1. Reconcile this plan with **UD-07** (research exclusion) and **UD-08**
   (execution authorization), removing stale planning-only / pending Gate 1 /
   Gate 2 wording (`F04`).
2. Build the smallest opt-in diagnostic harness under
   `experiments/visualizer-eeg-diagnostic/` using the accepted `F01`/`F02`
   topic-gate, EOF-isolation, per-output measurement, and monotonic clock
   contracts (without modifying production contracts).
3. Run all six visualizers against isolated private recorded-EEG copies under
   `.artifacts/doe-96-diag/` (`127.0.0.1:8002` / `127.0.0.1:5175`), recording
   pre-fix behavior across native replay, live-substitute, `C1`–`C9`, and basic
   changed-input binding contrast.
4. Add failing synthetic regressions, implement narrow fixes for confirmed
   in-scope defects (obvious inactivity, EOF propagation, multi-slot loss,
   below-visualizer disclosure if applicable), run checks/build/browser E2E, and
   repeat the recorded-EEG trials to verify post-fix behavior.
5. Update capability docs, create/link the separate UD-07 research issue in
   Linear, and return actual implementation/test/recorded-data evidence for
   Codex's Cycle 005 independent review. Physical MS-03 hardware checks remain a
   separate deferred verification; commits/pushes are excluded unless requested.

## Starting point, evidence limits, and code-verified seams on `main`

- Branch: `doe_96/fix_visualizer_eeg_source_binding_and_no_data_behavior`.
- Base: freshly fetched `origin/main`,
  `bc354947ecd180a38accee1c5334f146885d422a`; local `main` matched.
- Earlier 14-test baseline belongs to DOE-83 revision `320ccdbc...`, not this
  base. It proves neither the reported physical symptom nor recorded-data
  interruption.
- This checkout has no local recorded captures. Read-only inventory found 23
  capture metadata rows and 23 `samples.ndjson` files in the sibling
  `/Users/joshc/develop/museboard` checkout. Availability is verified; usability,
  completeness, units, and timing are not.

### Code-verified `main` source/delivery/lifecycle seams (inspected read-only)

1. **Shared host freshness and lifecycle (`frontend/src/visualization/instance-types.ts`, `frontend/src/visualization/instance-manager.ts`, `frontend/src/visualization/components/pane-binding-helpers.ts`, `frontend/src/visualization/components/VisualizationPaneView.tsx`):**
   - `computeStaleDurationSec()` (`instance-types.ts:159-165`) returns `0` when
     `!pane.hasReceivedData || pane.lastDataArrivalMs === null`, so
     `preparePaneTick()` (`instance-types.ts:167-212`) never marks a pane stale
     before its first frame and keeps calling `inst.render(tick)` indefinitely.
   - `STALE_INPUT_THRESHOLD_SEC = 5.0` (`instance-types.ts:14`).
     `recordFrameArrival()` (`instance-manager.ts:356-378`) updates a single
     pane-wide `lastDataArrivalMs` across all delivery slots (hypothesis to
     verify in `C9`: in multi-input panes, one continuing slot masks a
     lost/stalled sibling slot).
   - `createPaneStreamBridge()` (`pane-binding-helpers.ts:325-360`) calls
     `instanceManager.setPaused(paneId, true)` ONLY when
     `event.slotState === "paused"`, not on `"ended"`, `"gapped"`, or
     `"error"`. `PaneInstanceManager.ingest()` does not stop RAF ticks on
     `EndEnvelope` (`slotState: "ended"`, `frame: null`), so tick-driven
     renderers continue receiving RAF ticks until `> 5.0 s` elapses after the
     last `DataEnvelope` (or indefinitely if zero frames arrived).
   - `PaneInstanceManager.setBindings()` (`instance-manager.ts:159-177`) and
     `reset()` (`instance-manager.ts:145-157`) do not clear
     `hasReceivedData`, `lastDataArrivalMs`, or `isStaleInput` (hypothesis to
     verify in `C8`: switching sources can inherit prior arrival timing).
   - `useWorkspaceCatalog` (`frontend/src/visualization/components/useWorkspaceCatalog.ts`)
     fetches `GET /api/visualization/sources` on mount, on `onSlotActivated`, or
     when the user clicks Refresh Sources — not on push from `AcquisitionService`
     disconnect.
   - `buildSlotTraceEntries()` (`frontend/src/visualization/pane-traceability.ts:144-178`)
     reads `getTelemetry(slot.slotId, args)` using `userInputSlots` IDs
     (`signal`, `slotA`, `slotB`, `left`, `right`), whereas `pane-binding-helpers.ts:339`
     emits `slotTelemetry` keyed by `deliverySlotId` (`primary`, `spectrum`,
     `traceA`, `traceB`, `left`, `right`); additionally
     `formatSlotTimestampPart()` (`pane-traceability.ts:113-132`) ignores
     `slotTelemetry` when `kind === "live"`. Phase 2 must verify selected vs.
     effective telemetry visibility per pane.

2. **Backend live acquisition & replay delivery seams (`backend/app.py`, `backend/acquisition/api.py`, `backend/acquisition/service.py`, `backend/visualization/api.py`, `backend/visualization/sources.py`, `backend/visualization/event_bus.py`):**
   - `create_app(root, database, adapter_factory)` (`backend/app.py:27-61`,
     `backend/acquisition/api.py:38-71`) accepts an injected `AdapterFactory`
     without modifying production code. `AcquisitionService._observe()`
     (`service.py:546-579`) forwards `EegEvent`s to
     `VisualizationEventBus.offer_live_eeg()` (`event_bus.py:462-481`), which
     enqueues `_LiveIngestItem` onto `_live_queue`
     (`DEFAULT_LIVE_INGEST_MAXSIZE = 1024`, `event_bus.py:44`) for the owned
     `_run_live_consumer()` task (`event_bus.py:501-548`) to batch up to
     `DEFAULT_LIVE_BATCH_SIZE = 16` contiguous samples
     (`elapsed_origin="live_session_start"`) and publish `DataEnvelope`s to
     topic `live:<run_id>`. A final adapter yield is therefore **not** proof of
     immediate browser receipt.
   - `AcquisitionService._consume()` (`service.py:492-514`) enforces
     `event_timeout = 15` seconds (`service.py:124`). A live `Adapter` that
     silently stops yielding `EegEvent`s produces a bounded 15-second
     silent-stall window before `TimeoutError` triggers `end_live_session()` →
     `flush_live()` + `EndEnvelope(reason="live_session_ended")`. Explicit
     `ConnectionEvent(state="disconnected")` or `ErrorEvent` ends immediately.
   - `CaptureReplayInstance` (`sources.py:197-605`) reads `samples.ndjson` in
     32-sample batches (`DEFAULT_REPLAY_BATCH_SAMPLES = 32`,
     `DEFAULT_REPLAY_SAMPLE_RATE = 256.0`, `elapsed_origin="capture_start"`),
     paced by `_pace_frame()` (`max(elapsed_delta, signal_delta_sec) / effective_speed`).
     `PATCH /api/visualization/replay/{playback_or_group_id}` (`backend/visualization/api.py:463-475`)
     supports ONLY `play | pause | seek | restart | unlink`. `pause` emits
     `StatusEnvelope(slotState="paused")` (and UI Pause also calls
     `instanceManager.setPaused(paneId, true)` in
     `VisualizationPaneView.tsx:419`). Natural end (`loop=False`) emits
     `EndEnvelope(reason="capture_eof")`. Neither simulates silent frame loss.
   - `StreamTopic.publish()` (`event_bus.py:325-337`) sets
     `self.slot_state = "ready"` on every `DataEnvelope`, updates
     `self.slot_state` on `StatusEnvelope`/`EndEnvelope`, and fans out to
     `IsolatedSubscriber` queues (`DEFAULT_SUBSCRIBER_QUEUE_SIZE = 64`,
     `event_bus.py:42`) plus transform internal callbacks. Therefore, a one-off
     terminal envelope injected without suppressing subsequent producer
     `DataEnvelope`s will immediately be overwritten back to `"ready"` on the
     next published data batch.

3. **Backend DSP transform queue & EOF propagation (`backend/visualization/worker_pool.py`, `backend/visualization/transforms/welch_psd.py`, `backend/visualization/transforms/delta.py`, `frontend/src/visualization/pane-clock-policy.ts`):**
   - `BoundedProcessorRunner` (`worker_pool.py:53-430`) enforces a
     **per-processor input-job capacity** of `MAX_PENDING_PER_PROCESSOR = 4`
     queued batches plus `1` in-flight worker job (`worker_pool.py:38, 80`) on
     `DspWorkerPool` (`DEFAULT_WORKER_THREADS = 2`,
     `MAX_GLOBAL_PENDING = 32`). On job completion, `_on_complete()`
     (`worker_pool.py:409-418`) publishes **one `DataEnvelope` per entry in the
     returned `outputs` dict** — so output-frame count can exceed input-job
     count (e.g., `dual_delta@1.0.0` emits up to 3 outputs per job:
     `waveform_residual`, `signed_spectral_delta`, `relational_metrics`,
     `delta.py:907-910, 1170-1294`).
   - `WelchPsdProcessor` (`welch_psd.py:209-490`, backing Spectrogram & PSD
     Bands) has no `mark_slot_ended()` method and no `terminal_status_reason`.
     Hypothesis to verify in `C5`/`C7a`: when an upstream live/replay stream
     ends (`EndEnvelope`), `BoundedProcessorRunner._run_sync()` returns `{}` and
     never emits `EndEnvelope` or `StatusEnvelope(slotState="ended")` to
     `tx:...` WebSocket subscribers.
   - `DualDeltaProcessor` (`delta.py:430-515`) implements `mark_slot_ended()`
     and `terminal_status_reason`, emitting `insufficient_data` / `ended` on
     derived outputs. Because `intersectSameCaptureSlots()`
     (`pane-clock-policy.ts:243-301`) binds same-capture slots to one shared
     capture cursor, testing asymmetric loss requires two distinct captures or
     live + capture.

4. **Per-plugin inspected render mechanics (`frontend/src/visualization/plugins/`):**
   - `raw-stream` (`frontend/src/visualization/plugins/raw-stream/index.ts`):
     dirty-flag gated (`if (!this.dirty) return;`); renders DOM table with
     `State: ${this.slotState} · Samples: ${this.totalSamples}`; retains last
     stats across `ended`/`gapped`.
   - `butterchurn` (`frontend/src/visualization/plugins/butterchurn/renderer.ts`,
     `frontend/src/visualization/plugins/butterchurn/adapter.ts`,
     `frontend/src/visualization/plugins/butterchurn/config.ts`,
     `frontend/src/visualization/plugins/butterchurn/runtime.ts`): NOT
     dirty-flag gated; calls `visualizer.render({ audioLevels, elapsedTime })` on
     every active RAF tick unless `tick.paused || tick.isStaleInput` triggers
     `onPauseStateChange(true)` (`butterchurn-frozen-snapshot`). On
     `slotState === "ended" || "gapped"` with `frame === null` (`renderer.ts:145-155`),
     `ingest()` resets `"left"` or `"right"` slot ring to neutral `128` without
     pausing `visualizer.render()`, so animation can continue until `> 5s`
     stale (or indefinitely if 0 frames ever arrived, or if one slot keeps
     arriving). Note also `renderer.ts:157` routes any non-`"right"`
     `deliverySlotId` to `"left"`. `config.ts:65-78, 168-173` declares
     `supportsSeed: false`, unseeded `Math.random()`, and an FPS-estimated clock;
     `runtime.ts:16-38` exposes `createVisualizer(null, canvas, opts)` and
     `loadPreset(preset, blendTime)` with no seed parameter.
   - `scientific-waveform` (`frontend/src/visualization/plugins/scientific/waveform.ts`):
     dirty-flag gated; retains `buffers` and `elapsedSecs`, updates HUD
     `State: ${this.slotState}` on `ingest()`, redraws retained segments only
     when `dirty` (ingest/resize/config/markers).
   - `scientific-spectrogram` (`frontend/src/visualization/plugins/scientific/spectrogram.ts`):
     dirty-flag gated; pushes `rawColumns` (blank gap column on
     `gapped`/`warming_up`, ignores `ended` when `frame === null`); HUD shows
     `State: ${this.slotState}/${this.lastStatus} · Columns: ... · Frames: ...`.
   - `scientific-psd-bands` (`frontend/src/visualization/plugins/scientific/psd-bands.ts`):
     dirty-flag gated; retains `lastPsd`/`lastDelta`; `paintPsd()`
     (`psd-bands.ts:271-292`) omits `this.slotState` from `metricsEl` once any
     `PsdSpectrumFrame` has been received.
   - `scientific-dual-delta` (`frontend/src/visualization/plugins/scientific/dual-delta.ts`):
     dirty-flag gated; `ingest()` (`dual-delta.ts:116-129`) clears derived
     outputs (`residual`, `lastSpectral`, `lastRelational`) on `ended`,
     `gapped`, or `error` (`frame === null`), while retaining `traceA` and
     `traceB` arrays without inline per-trace availability labels.

## Phase 1 — Prepare a private, isolated, bounded replay investigation

### Existing supported controls vs. proposed isolated harness

| Capability needed for DOE-96 | Existing `main` control / endpoint | Limitation on `main` | Covered by proposed isolated harness? |
| --- | --- | --- | --- |
| Select stopped recording, play/pause/seek/loop/speed/window, natural EOF (`loop=False`), clean reopen/restart (`C10`) | Native `CaptureReplayInstance` via `POST /api/visualization/replay`, `PATCH /api/visualization/replay/{id}` | Cannot silently stall frames while keeping host running; cannot feed `live:<run_id>` | Use existing native replay directly |
| Feed real historical `samples.ndjson` through `AcquisitionService` → `VisualizationEventBus` (`live:<run_id>`) | Production `native_adapter` (real BLE) or `backend/tests/acquisition/e2e_server.py` (synthetic sine) | Production requires hardware; `e2e_server.py` uses generated math waveforms only | **Yes** — proposed `recorded_live_adapter.py` |
| Silently withhold frames (`0s`, `~5.5s`, `>=10s`) on live stream or on `replay:<id>` streams (including single-slot asymmetric stalls) without sending `paused` or terminal envelopes | `PATCH /api/visualization/replay/{id}` supports `pause` (`StatusEnvelope(paused)`) only | Replay `pause` triggers `instanceManager.setPaused(paneId, true)` and masks silent-loss / `EndEnvelope` bugs | **Yes** — proposed `/api/_diag/live/hold` & instance-local topic gate `held_silent` |
| Inject explicit `ConnectionEvent("disconnected")`, `ErrorEvent`, or latched terminal envelope without subsequent data overwriting `"ready"` | Stop session or `loop=False` EOF | Continuing replay `DataEnvelope`s overwrite `StreamTopic.slot_state` back to `"ready"` on the next batch | **Yes** — proposed `/api/_diag/live/{disconnect,error}` & topic gate `latched_terminal` |
| Isolated SQLite snapshot + private recordings copy without mutating originals | `create_app(database=...)` (`backend/app.py:27`) | `e2e_server.py` creates empty temp DB with zero real captures | **Yes** — proposed `prepare_isolated_snapshot.py` |

### Proposed isolated diagnostic harness (authorized under UD-08)

All proposed harness files are **new, opt-in, standalone artifacts** with **zero
edits to `backend/` or `frontend/` application files**:

- Proposed files (under `experiments/visualizer-eeg-diagnostic/`):
  - `experiments/visualizer-eeg-diagnostic/README.md` — commands, flags, privacy
    rules, rollback, and `status: proposed` (updated upon Gate 1 implementation).
  - `experiments/visualizer-eeg-diagnostic/prepare_isolated_snapshot.py` — opens
    source SQLite in read-only URI mode (`file:...?mode=ro`), uses Python
    `sqlite3` Online Backup (`source.backup(target)`) to write
    `.artifacts/doe-96-diag/diag.sqlite`, filters/verifies `status == "stopped"`
    captures, copies selected `samples.ndjson` files to
    `.artifacts/doe-96-diag/recordings/<capture_id>/samples.ndjson` with SHA-256
    comparison, and prints non-personal counts/durations/channels only.
  - `experiments/visualizer-eeg-diagnostic/recorded_live_adapter.py` — implements
    `AcquisitionService`'s `Adapter` protocol (`backend/acquisition/service.py:44-56`),
    reading selected private `samples.ndjson` via `backend.capture.samples.read_samples`,
    emitting `ConnectionEvent("connected")` (`sequence=0`) followed by paced
    real historical `EegEvent`s, with async controls for `start_held` (0 frames
    after `connected`), `hold` (silent pause on a 16-sample batch boundary),
    `resume`, `disconnect`, and `error`.
  - `experiments/visualizer-eeg-diagnostic/diag_server.py` — standalone
    loopback-only Uvicorn server (`127.0.0.1:8002`), mirroring
    `backend/tests/acquisition/e2e_server.py`: calls
    `create_app(database=diag_db, adapter_factory=...)`, patches
    `probe_host` and `runtime_readiness` (zero BLE/hardware/lease calls),
    wraps `app.state.visualization_service.bus` (`StreamTopic.publish`) on this
    diagnostic server instance only with the deterministic gate below, and
    mounts loopback-only `/api/_diag/*` routes:
    - `GET /api/_diag/state` (returns non-personal per-topic and per-output
      counters, `streamEpoch`, gate modes, `latched_epoch`, monotonic
      timestamps, and `adapter_yielded_samples`).
    - `POST /api/_diag/live/{hold,resume,disconnect,error}` (controls
      `RecordedLiveAdapter`).
    - `POST /api/_diag/topic/{stream_output_key}/hold` (switches topic gate to
      `held_silent`), `/resume` (returns to `open`), `/terminate` (atomically
      latches `latched_terminal` and publishes one terminal envelope), and
      `/reset` (resets gate mode and per-trial counters).
  - Registry entries upon Gate 1 implementation: one row in `experiments/README.md`
    and one entry in `docs/CAPABILITY-MAP.md`.

### Diagnostic Topic Gate Ordering & Suppression Contract (F01)

The diagnostic topic gate intercepts `StreamTopic.publish(envelope)` **only**
inside the standalone `diag_server.py` instance (`app.state.visualization_service.bus`).
Host RAF ticks and frontend renderers remain completely untouched. Each
monitored `stream_output_key` maintains `{ mode, latched_epoch, counters }` on
the single asyncio event loop:

1. **`open` (default):** Forwards every envelope (`DataEnvelope`, `StatusEnvelope`,
   `ResetEnvelope`, `EndEnvelope`) to the underlying `StreamTopic.publish()`,
   incrementing per-`stream_output_key` and per-`outputId` `attempted` and
   `forwarded` counters with monotonic publish timestamps.
2. **`held_silent` (for `C6` on `replay:<id>` and single-slot `C9`):**
   - **Drops** every incoming `DataEnvelope` (incrementing `dropped_data`
     without buffering, so `StreamTopic.publish()` never updates
     `slot_state = "ready"`, never notifies WebSocket subscribers or downstream
     transforms, and never causes catch-up bursts on resume).
   - **Passes through** genuine `ResetEnvelope`s (e.g., `seek` / `loop_wrap` in
     `C8`) and natural `EndEnvelope`s (`capture_eof` in `C5` if reached), while
     recording them in counters. Recording selections (`cap_A`, `cap_B`) **must**
     be longer than the `C6` silent window (`>= 20 s` after start offset) so
     natural `capture_eof` does not occur prematurely during `C6`.
   - **Zero injected pause/terminal events:** `held_silent` never emits
     `StatusEnvelope` or `EndEnvelope` during `C6`; on `live:<run_id>`, silence
     is produced by `/api/_diag/live/hold` (stopping `RecordedLiveAdapter` yields)
     rather than the topic gate so `AcquisitionService`'s 15-second
     `event_timeout` fires naturally and is recorded separately.
3. **`latched_terminal` (for `C7` explicit terminal cutoff):**
   - `POST /api/_diag/topic/{stream_output_key}/terminate` with
     `{ kind: "end" | "status", reason, slot_state?, output_id? }` atomically
     sets `mode = "latched_terminal"` and `latched_epoch = topic.stream_epoch`
     **before** calling underlying `StreamTopic.publish()` once with the
     single terminal envelope (`EndEnvelope` or `StatusEnvelope`).
   - While `latched_terminal` is active, any subsequent producer `DataEnvelope`
     (or non-terminal `StatusEnvelope`) with
     `envelope.streamEpoch <= latched_epoch` is **dropped** (incrementing
     `dropped_data`). Continuing `CaptureReplayInstance` batches can therefore
     never overwrite `topic.slot_state` back to `"ready"` or undo the terminal
     state.
4. **Trial reset and epoch semantics:**
   - `latched_terminal` clears ONLY on an explicit `POST /api/_diag/topic/{stream_output_key}/reset`
     between trials OR on a genuine higher-epoch `ResetEnvelope` where
     `envelope.streamEpoch > latched_epoch` (e.g., replay `seek` / `restart` /
     `loop_wrap` during `C8`).
   - Every trial begins either with a fresh replay/session or an explicit
     `/reset` resetting gate mode to `open` and clearing per-trial diagnostic
     counters.
5. **Propagation isolation (`C5` vs. `C7a` vs. `C7b`):**
   - **`C5` (`natural_end`):** Gate remains `open`; `EndEnvelope("capture_eof")`
     must traverse the real `CaptureReplayInstance` → `BoundedProcessorRunner`
     → `WelchPsdProcessor`/`DualDeltaProcessor` → `tx:...` path unaltered.
   - **`C7a` (upstream terminal cutoff):** Latches or terminates the raw source
     (`live:<run_id>` via `/api/_diag/live/{disconnect,error}`, or `replay:<id>`
     via `/api/_diag/topic/{key}/terminate`), testing real upstream-to-transform
     propagation.
   - **`C7b` (direct derived-topic fault injection):** Latches a `tx:...`
     topic directly **only** to isolate frontend renderer behavior from backend
     transform bugs; recorded in a separate row and **never** counted as proof
     of upstream-to-transform EOF propagation.

### Data, clock, and privacy contract for the proposed harness

- **Real EEG, simulated delivery:** `EegEvent.values` and `channels` come
  verbatim from the local private `samples.ndjson` copy; zero synthetic signal
  generation is used.
- **Protocol & timestamps:** `sdk_version = "0.1.8"` (`OPENMUSE_VERSION` in
  `backend/acquisition/runtime.py:40`), `transport = "openmuse"`, `sequence`
  starts at `0` (`ConnectionEvent`) and increments by `1` per `EegEvent`.
  `timestamp_us` is re-based to `0` at window start while preserving exact
  inter-sample `timestamp_us` deltas and `timestamp_source`; old recording
  wall-clock times are never passed as fresh live timestamps.
- **Pacing & clean hold boundaries:** Samples are paced using
  `max(recorded_elapsed_delta, 1.0 / 256.0)` seconds (matching
  `CaptureReplayInstance._pace_frame` anti-burst logic). `hold` pauses on a
  16-sample (`DEFAULT_LIVE_BATCH_SIZE`) boundary so the last batch flushes
  immediately as a `DataEnvelope` and `t_source_stop_ms` is exact. Resuming
  after `> 1.0 s` naturally exercises `ARRIVAL_GAP_SECONDS = 1.0`
  (`host_arrival_gap`) in `VisualizationEventBus`.
- **No-leak telemetry:** `/api/_diag/*` exposes counts, stream keys, epochs,
  gate states, and monotonic timestamps only — zero EEG sample arrays, zero
  personal marker text, and zero committed screenshots of personal data.
- **Disable / remove path:** Stop the standalone `diag_server.py` and Vite
  processes; delete `experiments/visualizer-eeg-diagnostic/` and
  `.artifacts/doe-96-diag/` (already ignored via `.gitignore`), and remove the
  single registry entry in `experiments/README.md` / `docs/CAPABILITY-MAP.md`.
  Normal `npm run dev` never imports or starts anything under `experiments/`.

### Storage, environment, ports, and prerequisites

- **Storage safety (observed code constraints):**
  1. `CaptureManager.__init__()` (`backend/capture/manager.py:48-51`) automatically
     mutates any `status == "recording"` row in SQLite to `"interrupted"` on
     startup. **Never** run any diagnostic server against the sibling
     `/Users/joshc/develop/museboard` database.
  2. `AcquisitionService.from_environment()` (`backend/acquisition/service.py:170-179`)
     derives `recording_root = database.parent / "recordings"` whenever
     `database` is passed to `create_app(database=...)`, ignoring
     `MUSEBOARD_RECORDINGS_ROOT`. Therefore `.artifacts/doe-96-diag/diag.sqlite`
     and `.artifacts/doe-96-diag/recordings/` **must** be siblings in
     `.artifacts/doe-96-diag/`.
- **Dedicated isolated ports:**
  - Normal dev uses `8000` / `5173`; Playwright E2E uses `8001` / `5174` (`playwright.config.ts:3-4`).
  - Diagnostic investigation uses **`127.0.0.1:8002`** (backend) and
    **`127.0.0.1:5175`** (frontend via
    `MUSEBOARD_API=http://127.0.0.1:8002 npm run dev:frontend -- --port 5175 --strictPort`,
    proxied by `frontend/vite.config.ts:6-13`).
- **Pinned runtime prerequisites:**
  - Node `24.21.0` (`.nvmrc`, `PATH=/Users/joshc/.nvm/versions/node/v24.21.0/bin:$PATH` or active `nvm use` from `.nvmrc`)
  - Python `3.12.12` (`.python-version`, `uv run`)
  - Playwright `1.61.0` (`package.json`) for automated browser canvas/DOM/WS
    measurement (screenshots/artifacts kept in ignored `.artifacts/doe-96-diag/`
    only)
  - `MUSEBOARD_ENABLE_VISUALIZATION=1` (default)
- **Recording selection criteria (for Gate 1 runtime prep):**
  - Pick two complete `status == "stopped"` captures from the isolated snapshot,
    each `>= 30 s` (`>= 7,680` samples at 256 Hz so pre-stop warmup, `>= 11 s`
    silent-hold margin, and `C10` same-window restarts fit cleanly without
    premature EOF) with 4 EEG channels (`TP9`, `AF7`, `AF8`, `TP10` or
    equivalent): `cap_A` (primary single-input and live-substitute source) and
    `cap_B` (distinct secondary capture for `C10b` contrast, cross-capture, and
    `C9` asymmetric loss trials). Refer to them only as `cap_A` / `cap_B` in
    tracked docs.

### Bounded Phase 1 execution checklist (UD-08)

- [ ] Confirm `git status`, active sessions/ports (`8000`, `8001`, `8002`, `5173`, `5174`, `5175`), and pinned Node `24.21.0` (`v24.21.0`) / Python `3.12.12` before any runtime action.
- [ ] Implement ONLY the isolated diagnostic harness under `experiments/visualizer-eeg-diagnostic/` (no edits to `backend/` or `frontend/`).
- [ ] Run `prepare_isolated_snapshot.py` against the sibling checkout in read-only URI mode to populate `.artifacts/doe-96-diag/diag.sqlite` and `.artifacts/doe-96-diag/recordings/`, selecting `cap_A` and `cap_B` by non-personal duration/status/channel criteria only.
- [ ] Start `diag_server.py` on `127.0.0.1:8002` and Vite frontend on `127.0.0.1:5175`; verify `GET /api/visualization/status`, `GET /api/visualization/sources`, and `GET /api/_diag/state` show `cap_A` and `cap_B` with zero hardware owner.

## Phase 2 — Measurable six-visualizer investigation matrix

### Measurement definitions (distinguishing real signal progress from retained or independent motion)

1. **New EEG-driven output:** Upstream/pane WS `DataEnvelope` count and payload
   coordinates (`sampleSequences` / `WindowCoordinate`) advance, AND rendered
   DOM values or canvas output change measurably in response to signal input
   (verified in `C3` via basic changed-input binding contrast — never by visual
   motion alone).
2. **Retained plot / frozen snapshot (obvious vs. unlabeled inactivity):** WS
   `DataEnvelope` count is static AND two idle captures taken `1.0 s` apart with
   no user interaction show `0%` canvas pixel delta (or
   `butterchurn-frozen-snapshot` visible with `0` `visualizer.render()`
   advances). Separately classify whether inactivity is **obviously presented**
   (`retained_obvious_inactive` — unmistakably frozen/dimmed/badged/cleared as
   no-data) versus **unlabeled or ambiguous** (`retained_ambiguous` — static
   chart looks live or omits state, e.g., header `active` without inline
   inactive indicator). Per UD-06, **a text disclaimer alone does not qualify
   as obvious inactivity**.
3. **Non-signal canvas repaint:** WS `DataEnvelope` count is static, idle RAF
   ticks produce `0%` pixel delta, and a redraw occurs **only** when triggered
   by explicit user UI events (`resize` or `onConfigChange`, e.g., recoloring
   retained spectrogram columns) without advancing sample/window bounds.
4. **Autonomous tick-driven animation:** WS `DataEnvelope` count is static
   (`0` new frames, or `0` total frames ever), host RAF ticks continue, AND two
   idle canvas captures taken `1.0 s` apart show `> 0%` pixel delta.

### Multi-stage queues, per-output counters, and monotonic timing checkpoints (F02)

Do **not** assume a fixed emitted-frame count after stop:

- `MAX_PENDING_PER_PROCESSOR = 4` queued input batches + `1` in-flight job
  (`worker_pool.py:38, 80`) is a **per-processor input-job capacity**, not an
  output-frame cap. `BoundedProcessorRunner._on_complete()`
  (`worker_pool.py:409-418`) emits **one `DataEnvelope` per entry in the
  returned `outputs` dict** (`welch_psd@1.0.0` emits up to 1 output `psd`;
  `dual_delta@1.0.0` emits up to 3 outputs: `waveform_residual`,
  `signed_spectral_delta`, `relational_metrics`).
- Queues also exist outside the DSP mailbox: `VisualizationEventBus._live_queue`
  (`DEFAULT_LIVE_INGEST_MAXSIZE = 1024`, `event_bus.py:44`),
  `IsolatedSubscriber.queue` (`DEFAULT_SUBSCRIBER_QUEUE_SIZE = 64`,
  `event_bus.py:42`), and shared/chained transforms.
- A final `RecordedLiveAdapter` yield is **not** proof of browser receipt.
  Record **per-stage, per-output/slot counts** before and after `t_source_stop_ms`:
  1. **Producer / raw topic (`/api/_diag/state`):** `adapter_yielded_samples`,
     `topic_attempted_data`, `topic_forwarded_data`, `topic_dropped_data` per
     raw `stream_output_key`.
  2. **Transform topic (`/api/_diag/state`):** per `tx:...` `output_id`
     forwarded `data`, `status`, and `end` counts before and after
     `t_source_stop_ms`.
  3. **Browser WS subscriber:** per `deliverySlotId` received `data`, `status`,
     `reset`, and `end` counts before and after `t_source_stop_ms`.
- In **`C9` (partial multi-input loss)**, continuing sibling outputs (`traceB`
  or `right`) are active sibling traffic, **not** a draining backlog; evaluate
  quiescence only on the stopped slot(s) and their affected derived outputs.

#### Monotonic clock coordinates & bounded quiescence rules

Record all timestamps on one monotonic trial clock (`ms` since trial start):

- `t_source_stop_ms`: timestamp when adapter hold/terminal or topic gate
  activates (**schedule anchor for silent-loss checks**).
- `t_last_upstream_publish_ms`: last `DataEnvelope` published by raw source.
- `t_last_slot_arrival_ms[slotId]`: last `DataEnvelope` received in browser per
  `deliverySlotId`.
- `t_host_last_arrival_ms`: shared `PaneInstanceManager` `lastDataArrivalMs`.
- `t_quiescent_ms`: earliest timestamp after `t_source_stop_ms` when all stopped
  delivery slots have observed `0` new `DataEnvelope`s for `500 ms`, evaluated
  within a **`2000 ms` drain budget** (`<= t_source_stop_ms + 2000 ms`). If a
  stopped slot is still emitting beyond `t_source_stop_ms + 2000 ms`, mark
  `quiescence_status = unquiesced_inconclusive`.
- `t_terminal_arrival_ms[slotId]`: browser arrival of `EndEnvelope` or terminal
  `StatusEnvelope` (`ended`/`gapped`/`error`), or `null`.
- `t_acq_timeout_ms`: on live `C6`, actual monotonic timestamp when
  `AcquisitionService._consume()` `event_timeout = 15 s` fires (`null` for
  replay).

Checkpoints are anchored to `t_source_stop_ms` (never re-zeroed past timeout):

- **Post-quiescence (`~0.5–2.0 s`):** `max(t_source_stop_ms + 500 ms, t_quiescent_ms)` (when quiescent within `2.0 s`).
- **`~5.5s` silent check:** `t_source_stop_ms + 5500 ms` (if drain exceeded
  `500 ms` so `t - t_last_slot_arrival_ms < 5000 ms`, also sample at
  `t_last_slot_arrival_ms + 5500 ms`, strictly `< t_acq_timeout_ms`).
- **`>=10s` silent check:** `t_source_stop_ms + 11000 ms`, valid **only** if
  `t - t_last_slot_arrival_ms >= 10000 ms`, `t_terminal_arrival_ms == null`, and
  strictly `< t_acq_timeout_ms`. If queue drain pushes the `>=10s` silent
  check past `t_acq_timeout_ms` or an unexpected terminal event fires early,
  classify that checkpoint as **`inconclusive_timeout_overlap`** — never pass
  post-timeout terminal state as a silent-loss check.
- **Post-timeout (`>15s` live `C6` only):** separate observation after
  `t_acq_timeout_ms` verifying `end_live_session()` → `EndEnvelope` behavior.

### Per-visualizer measurement specification (`C1`–`C9` cutoff & binding behavior)

| Visualizer (`pluginId`) | Declared slots & effective binding path | Genuine signal delivery & input-response proof | Queued / multi-output drain surface | What to observe after stop (post-quiescence / `~5.5s` / `>=10s` / `>15s`) | Code hypotheses to verify |
| --- | --- | --- | --- | --- | --- |
| **None (Raw Stream)** (`raw-stream`) | `signal` → `primary` (`direct` `time_series`) | `Samples` counter advances; `Latest/Mean/Min/Max (µV)` match `cap_A` replay values and change cleanly in `C10b` (`cap_B` / `AF7`↔`AF8`) | `VisualizationEventBus` live queue (`1024`) + WS queue (`64`); `0` DSP transforms | `State:` string in `.viz-raw-meta`, `Samples` frozen, header pill (`active` vs `Stale input (>5s)`), DOM unchanged when idle, obviousness of inactive presentation | `EndEnvelope` leaves `slotState = ended` with retained table; silent stall waits `5.0 s` for header pill while table stays normal-looking |
| **Butterchurn Presets** (`butterchurn`) | `left` (required), `right` (optional, defaults to `left`) → `left` / `right` (`direct` `time_series`, `single_channel` `AF7`/`AF8`) | Test **>= 2 named contrasting presets** (record exact preset strings): one time-reactive/ambient preset and one waveform-reactive preset. Verify `ButterchurnWaveformAdapter` `timeByteArray`/`L`/`R` match input and change between active EEG, neutral `128`, and `C10b` (`cap_B` / channel swap) | Live/WS queues + internal 1,024-sample `SlotWaveformRing` + stock Butterchurn AGC/smoothing | Measure `1.0 s` idle pixel delta at post-quiescence, `~5.5s`, `>=10s`, and `>15s`; `[data-testid="butterchurn-frozen-snapshot"]` visibility; header `Stale input (>5s)` pill; `C9` `left`-only vs `right`-only loss | Before 1st frame: `staleDurationSec == 0` allows indefinite animation (`C1`/`C2`); `EndEnvelope` resets slot ring to `128` without pausing render for up to `5.0 s`; `C9` single-slot loss masked by pane-wide `lastDataArrivalMs` |
| **Calibrated Multichannel Waveform** (`scientific-waveform`) | `signal` → `primary` (`direct` `time_series`) | Trace coordinates and `Clipped` / channel labels update from `cap_A` and diverge cleanly in `C10b` (`cap_B` / channel mode); markers render at capture coordinates | Live/WS queues; `0` DSP transforms | Idle canvas pixel delta (`1.0 s`) = `0%`; HUD `State:` text; header `Stale input (>5s)` pill; `onConfigChange` (`scaleUv`) repaints retained buffer only; obviousness of inactive state | Dirty-gated retained plot; `EndEnvelope` sets `State: ended` without halting host RAF until `5.0 s`; silent stall gives no inline inactive state before `5.0 s` header pill |
| **Scrolling Spectrogram** (`scientific-spectrogram`) | `signal` → `spectrum` (`transform: welch_psd@1.0.0` for `time_series`, or `direct` `psd_spectrum` / `signed_spectral_delta`) | `Frames:` and `Columns:` counters advance in HUD; spectral matrix values & color profile diverge in `C10b` (`cap_A` vs `cap_B`, `pre_fft_waveform_mean` vs `post_fft_power_mean`) | Live/WS queues + `welch_psd` (`4` queued + `1` in-flight input jobs; `1` `psd` output/job) | Record per-stage drain counts & `t_quiescent_ms`; post-quiescence `Columns`/`Frames` static; idle pixel delta `0%`; HUD `State:` (`ready/valid` vs `ended` vs `gapped`); `onConfigChange` recolors retained columns only | **F01/F02 key check:** `WelchPsdProcessor` lacks `mark_slot_ended()`, so `C5`/`C7a` upstream `EndEnvelope` may never reach `spectrum` slot, leaving HUD `State: ready/valid`! |
| **Live Welch PSD & 5-Band** (`scientific-psd-bands`) | `signal` → `spectrum` (`transform: welch_psd@1.0.0` or `direct` spectrum) | Band percentages (`Delta`..`Gamma`), `Centroid`, and `Peak` Hz update per hop and diverge cleanly in `C10b` (`cap_A` vs `cap_B` / channel change) | Live/WS queues + `welch_psd` (`4` queued + `1` in-flight input jobs; `1` `psd` output/job; shared if `SharingKey` matches) | Record per-stage drain counts & `t_quiescent_ms`; post-quiescence bars/metrics frozen vs `metricsEl` state display; idle pixel delta `0%`; header `Stale input (>5s)` pill | `PsdBandsRenderer.paintPsd()` omits `slotState` once `lastPsd` exists, AND `WelchPsdProcessor` lacks `mark_slot_ended()`, leaving retained bars indistinguishable from live data |
| **Dual-Input Comparison & Residual Delta** (`scientific-dual-delta`) | `slotA` (required), `slotB` (required) → `traceA`, `traceB` (`direct`), `residual`, `spectralDelta`, `relational` (`transform: dual_delta@1.0.0`) | `traceA`/`traceB` update independently; `C10b` changing `slotA` alone vs `slotB` alone shifts residual/spectral delta; `shared_clock` populates coherence/phase while `independent_streams` keeps them blocked | Live/WS queues + `dual_delta` (`4` queued + `1` in-flight input jobs; up to `3` outputs/job: `waveform_residual`, `signed_spectral_delta`, `relational_metrics`) | Record per-output drain counts & `t_quiescent_ms` for stopped slot(s) while separating continuing `C9` sibling traffic; observe `traceA`/`traceB` canvas vs derived summaries at all checkpoints | `DualDeltaProcessor.mark_slot_ended()` clears derived outputs on explicit EOF, but silent stall of `slotA` while `slotB` continues keeps pane-wide `lastDataArrivalMs` fresh (`isStaleInput == false` forever) and leaves `traceA` looking active |

### Visualizer runtime behavior, basic input checks, and cutoff matrix (UD-07 scope)

> **Scope update (`UD-07`):** Deep determinism/repeatability (`C10a`), seed capability/engine research, and comprehensive per-visualizer documentation/test TODOs are deferred to the separate follow-up Linear research issue created under `#TODO DOE96-RESEARCH-ISSUE`. In `DOE-96`, we keep basic source-binding / changed-input verification (`C3`) and unmistakable post-cutoff / no-data inactivity across all six visualizers.

### Distinct scenario matrix (`C1`–`C9` + basic `C3` contrast across supported modes)

| Case ID | Scenario | Delivery / control action (host RAF & pane kept alive) | Primary question answered |
| --- | --- | --- | --- |
| `C1` | `no_first_input_unbound` | Open pane on `live` with no active live session (`0` frames) | Does renderer animate or look active before any input exists? |
| `C2` | `no_first_input_connected` | Connect live-substitute session via `/api/_diag/live` in `start_held` (`ConnectionEvent("connected")`, `0` `EegEvent`s) | Does `computeStaleDurationSec() == 0` allow indefinite animation when connected without EEG? |
| `C3` | `normal_delivery_and_input_contrast` | Run **(a)** native capture replay (`cap_A`, hardware disconnected), **(b)** live-substitute (`cap_A` via `RecordedLiveAdapter`), and **(c)** basic changed-input contrast (`cap_A` vs `cap_B` or channel change while keeping config fixed) | Proves real historical EEG reaches the selected pane, produces measurable output updates that respond to input changes, and separates binding defects from no-data defects |
| `C4` | `explicit_pause` | Click UI Pause on native capture replay while pane remains mounted | Verifies `StatusEnvelope(paused)` + `setPaused(true)` freezes output (`0%` delta) and shows obvious paused state |
| `C5` | `natural_end` | Turn replay `Loop` off (`loop=False`) and let `cap_A` reach `capture_eof` with topic gate `open` | Verifies real upstream-to-transform `EndEnvelope` propagation (`welch_psd`, `dual_delta`) and obvious inactivity at post-quiescence, `~5.5s`, `>=10s` |
| `C6` | `silent_interruption` | Silently withhold frames (`0` pause/end/error envelopes) via **(a)** `/api/_diag/live/hold` on live-substitute (anchored at `t_source_stop_ms`, checked at post-quiescence, `~5.5s`, `>=10s` strictly `< t_acq_timeout_ms`, plus separate `>15s` post-timeout check) and **(b)** `/api/_diag/topic/{key}/hold` (`held_silent`) on `replay:<id>` | Reproduces silent sample loss independently of pause controls; measures drain, quiescence, retained-vs-autonomous motion, obvious inactivity, and `5.0 s` stale transition |
| `C7a` | `explicit_terminal_upstream` | Trigger **(a)** `/api/_diag/live/disconnect` and `/api/_diag/live/error` on live-substitute, and **(b)** `/api/_diag/topic/{raw_key}/terminate` (`latched_terminal`) on `replay:<id>` | Verifies prompt (`0s`) response and upstream-to-transform propagation on known termination without continuing replay overwriting `"ready"` |
| `C7b` | `direct_derived_fault_isolation` | Trigger `/api/_diag/topic/{tx_key}/terminate` (`latched_terminal`) directly on a derived `tx:...` topic (separate row from `C7a`) | Isolates frontend renderer terminal response independently of backend transform EOF propagation (never counted as `C5`/`C7a` proof) |
| `C8` | `resume_seek_loop_switch` | Resume after silent hold (`> 1.5 s` gap → `host_arrival_gap`), replay seek/loop-wrap (verifying `latched_terminal` clears at higher epoch), and switch sources (`live ↔ cap_A`, `cap_A ↔ cap_B`) | Checks recovery, clearing of `isStaleInput` / stale arrival timestamps, and zero old-buffer or prior-epoch leakage |
| `C9` | `partial_multi_input_loss` | On **Butterchurn** (`left`/`right`) and **Dual Delta** (`slotA`/`slotB` on `cap_A` + `cap_B`, or `live` + `cap_B`): `held_silent` A while B runs, `held_silent` B while A runs, `latched_terminal`/EOF A while B runs, and stop both | Detects pane-wide `lastDataArrivalMs` masking a dead required slot; measures quiescence on stopped slot(s) separately from active sibling traffic |

### Non-personal result table schema

Record one row per `(plugin_id, delivery_mode, case_id, preset_or_config)` in
an ignored local diagnostic log (`.artifacts/doe-96-diag/`) and summarize
non-personal pre-fix and post-fix findings below:

| Field | Allowed non-personal value / unit |
| --- | --- |
| `plugin_id` | `raw-stream` \| `butterchurn` \| `scientific-waveform` \| `scientific-spectrogram` \| `scientific-psd-bands` \| `scientific-dual-delta` |
| `delivery_mode` | `capture_replay` \| `live_substitute` \| `dual_mixed` \| `unbound` |
| `case_id` | `C1`..`C6` \| `C7a` \| `C7b` \| `C8` \| `C9` |
| `preset_or_config` | Exact Butterchurn preset string or non-default config summary (`n/a` otherwise) |
| `selected_source` | `unbound` \| `live_sub:cap_A` \| `replay:cap_A` \| `dual:cap_A+cap_B` (zero personal titles/tags) |
| `effective_binding` | Resolved delivery slot(s) → `streamOutputKey` / `transformId@version` / `channelModeId` (or error code) |
| `input_change_contrast` | `verified_change` \| `no_change_defect` \| `inconclusive` \| `n/a` (`C3` output delta under known `cap_A` vs `cap_B` or channel change) |
| `stage_counts_before_after_stop` | `{ adapter_samples, raw_topic_attempted/forwarded/dropped, tx_outputs_forwarded, browser_slot_received }` before and after `t_source_stop_ms` per `output_id` / `deliverySlotId` |
| `monotonic_timestamps_ms` | `{ t_source_stop_ms, t_last_upstream_publish_ms, t_last_slot_arrival_ms, t_host_last_arrival_ms, t_quiescent_ms, t_terminal_arrival_ms, t_acq_timeout_ms }` |
| `quiescence_and_checkpoint_validity` | `quiescent` \| `unquiesced_inconclusive` \| `inconclusive_timeout_overlap` + per-slot age at `~5.5s` and `>=10s` checks |
| `idle_pixel_delta_post_quiesce_5s_10s_post_timeout` | `1.0 s`-window canvas/DOM `%` diff at post-quiescence, `~5.5s`, `>=10s`, and (live `C6`) `>15s` post-timeout |
| `header_and_inline_state` | Header `statusLabel`, `Stale input (>5s)` pill, inactive banner, and inline renderer `State:` text at each checkpoint |
| `post_cutoff_inactivity_obviousness` | `obvious_inactive` \| `disclaimer_only_insufficient` \| `ambiguous_looks_live` \| `active_motion` \| `n/a` |
| `app_explanation_status` | `present_below_stage` \| `in_popover_only` \| `missing` \| `n/a` |
| `classification` | `verified_signal_response` \| `retained_obvious_inactive` \| `retained_ambiguous` \| `non_signal_repaint` \| `autonomous_animation` \| `binding_defect` \| `slot_masking_defect` \| `inconclusive` |
| `notes` | Concise non-personal technical observation |

### Historical author-reported matrix summary (superseded by Cycle 004 corrective verification)

The table below preserves the initial 36-row receipts. Cycle 004 found incomplete
coverage and invalid topic selection; these rows are not blanket acceptance.
The latest corrective response in IMPLEMENTER-RESPONSES.md owns current results.

Executed with `experiments/visualizer-eeg-diagnostic/` (`diag_server.py` on `127.0.0.1:8002`, Vite on `127.0.0.1:5175`) against private EEG copies with generic metadata `cap_A` (`diag-cap-a`, `63.343s`, `14540` samples) and `cap_B` (`diag-cap-b`, `56.867s`, `14466` samples) in `.artifacts/doe-96-diag/{pre,post}_fix_matrix.json` (`36` rows each):

| Scope / Cases | Pre-fix behavior (`pre_fix_matrix.json`) | Post-fix behavior (`post_fix_matrix.json`) |
| --- | --- | --- |
| `C1` unbound (`live`, 0 EEG, all 6 plugins) | `headerState: "active"`, `inactiveBanner: null`; Butterchurn animated **`13.738%`**/1s (`raw-stream` `0.931%`, `waveform` `5.841%`, `spectrogram` `5.546%`, `dual-delta` `3.153%` initial paint). | All 6 show `headerState: "unbound"`, `inactiveBanner: true`, `hasInactiveStageClass: true` (dimmed/desaturated stage), Butterchurn frozen **`0%`** + live below-stage note. |
| `C2` start_held live substitute (`0` EEG frames) | `butterchurn`: `headerState: "active"`, animated **`1.271%`**/1s, `belowNote: null`. `raw-stream`: `headerState: "active"`. | `butterchurn`: `headerState: "waiting (no EEG)"`, `inactiveBanner: true`, `hasInactiveStageClass: true`, frozen **`0%`**, live below-stage note present. `raw-stream`: `waiting (no EEG)` + inactive banner. |
| `C3` active contrast (`cap_A` → `cap_B`) | `butterchurn` (`13.048%` → `21.492%`), `raw-stream` (`0.486%` → `0.807%`, DOM changed), `waveform` (`1.843%` → `5.182%`), `spectrogram` (`5.932%` → `7.878%`), `psd-bands` (no baseline change before fix), `dual-delta` (`3.759%` → `7.113%`). | All 6 exhibit non-zero contrast (`raw-stream` `0.751%`, `butterchurn` `27.206%`, `waveform` `0.757%`, `spectrogram` `3.268%`, `psd-bands` `16.989%`, `dual-delta` `9.074%`), DOM updated on all 5 non-Butterchurn panes. |
| `C4` replay Pause (all 6 plugins) | `headerState: "active"`, `inactiveBanner: null`, `hasInactiveStageClass: false`. | All 6 show `headerState: "paused"`, `inactiveBanner: true`, `hasInactiveStageClass: true`, frozen `0%`. |
| `C5` natural `capture_eof` (`loop=false`, `2x`, `0..3s`) | All 6 stayed `headerState: "active"`, `inactiveBanner: null`; `spectrogram` (`State: ready/valid`), `psd-bands` (bright bars, no `State:`), `dual-delta` (no `ended` pill/banner). | All 6 transition to `headerState: "ended"`, `inactiveBanner: true`, `hasInactiveStageClass: true`, `0%` motion; `spectrogram` HUD `State: ended/valid`, `psd-bands` `State: ended`, `dual-delta` `A:ended · B:ended`. |
| `C6` silent >5s/10s hold (`raw-stream`, `butterchurn` x2 presets, `psd-bands`) | `headerState: "active"`, `inactiveBanner: null`; `butterchurn` froze at 5s without inactive banner/note; `psd-bands` kept bright bars with no inline `State:`. | All transition to `headerState: "stale"`, `stalePill: "Stale input (>5s)"`, `inactiveBanner: true`, `hasInactiveStageClass: true`, **`0%`** motion (Butterchurn preset 2: `2.993%` active → `0%` at 5s stale). |
| `C7a+C8` live resume → terminal stop (`raw-stream`, `psd-bands`) | `psd-bands` resumed `11.439%` then stayed `headerState: "active"` after terminal stop; `raw-stream` did not surface `ended` header/banner. | Resume (`C8`): active **`0.399%`** (`raw-stream`) and **`11.93%`** (`psd-bands`), `headerState: "active"`. Terminal (`C7a`): **`0%`**, `headerState: "ended"`, `inactiveBanner: true`, inline `State: ended`. |
| `C7b` `tx:direct_terminate` (`psd-bands`) | `headerState: "active"`, `inactiveBanner: null`. | `headerState: "gapped"`, `inactiveBanner: true`, `hasInactiveStageClass: true`, inline `State: gapped`, `0%`. |
| `C9` partial input loss (`cap_A` stopped while `cap_B` active) | **Masked by pane-wide `lastDataArrivalMs`:** `butterchurn` continued animating **`17.665%`**/1s (`stalePill: null`, `headerState: "active"`); `dual-delta` showed `stalePill: null`, `headerState: "active"`. | **Caught per required slot:** both show **`0%`**/1s motion, `headerState: "partial loss"`, `stalePill: "Stale input (>5s)"`, `inactiveBanner: "Inactive (partial EEG loss >5s (<slot>))..."` (`left` / `traceA`), then `"stale"` when both stop. |

> **Historical Row 32 is invalid for acceptance:** the original runner selected an
> earlier global replay topic rather than the pane's effective upstream. Other
> EOF tests do not replace that missing browser case. Current corrections resolve
> pane leases/transform upstreams and recheck actual delivery before injecting EOF;
> use the latest implementer response and named receipts for its outcome.

## Phase 3 — Interpret results and specify narrow fixes

- [x] Classify every pre-fix row using the definitions above: basic EEG response (`C3`), EOF propagation defect (`welch_psd` vs `dual_delta`), obvious vs. ambiguous retained history, non-signal repaint, autonomous animation before/after input, or multi-slot freshness masking.
- [x] Separate source/transport, backend transform propagation (`welch_psd` vs `dual_delta`), shared host freshness (`PaneInstanceManager`), per-slot state, and renderer behavior.
- [x] Specify exact minimal defect fixes so that EEG response is verified while receiving data and missing/ended/stale/unbound input produces **very obvious inertness/inactivity** (not merely retained charts looking live, and never relying on a text disclaimer alone).
- [x] Keep any Butterchurn below-visualizer explanation strictly tied to current live EEG availability while leaving deeper randomness/seed/repeatability research in the deferred Linear research issue (`DOE-102` per `UD-07`).
- [x] Keep detailed per-input lineage inside `MappingInfoPopover.tsx` / `pane-traceability.ts` (`DOE-86`), and cross-reference `DOE-87` without expanding either issue's scope.

## Phase 4 — Implement narrow fixes, regressions, and verification (`UD-08` authorized)

- [x] Add typed synthetic regressions for F05–F07, transform EOF and diagnostic gates. Reviewer red probes are preserved, and the inherited product corrections pass their typed tests. New gate recreation/counter regressions were reproduced failing before correction. Synthetic evidence does not certify physical operation.
- [x] Implement narrow approved fixes inside existing module families:
  `backend/visualization/transforms/{welch_psd,delta}.py`,
  `frontend/src/visualization/{contracts.ts,instance-types.ts,instance-freshness.ts,instance-manager.ts,pane-inactivity-labels.ts,visualization.css}`,
  `frontend/src/visualization/components/{PaneHeader.tsx,PaneStageBody.tsx,VisualizationPaneView.tsx}`, and affected renderers (`butterchurn/renderer.ts`, `scientific/{psd-bands,dual-delta,spectrogram}.ts`).
  Preserved replay leases, `PlaybackGroup` clocks, and capture/marker history.
- [x] Run applicable quality checks (`npm run check` exit `0`), full frontend tests (`51` files, `230` passed), Python tests (`230` passed, `4` existing hardware skips, `89.32%` coverage), Playwright (`11` passed), and production build (exit `0`). These portable checks do not constitute recorded-EEG or physical acceptance. Latest commands and receipts are in IMPLEMENTER-RESPONSES.md.
- [x] Complete corrected Phase 2 recorded-data verification: full `post_fix_matrix_v7.json`, 42 passing rows and zero unexpected errors. Original/failed receipts remain preserved. Cycle 005 inspected the receipt and evaluation logic (42 rows / 206 assertions), without rerunning real EEG, and accepted the narrowed functional evidence scope. Unavailable measurements remain explicitly unimplemented.
- [ ] Keep actual MS-03 headband disconnect verification as a separate physical check; recorded delivery and synthetic tests do not certify BLE, contact quality (`N14`), reference timing/units (`N13`), or keepalive stability (`N17`).
- [x] Update `experiments/README.md`, `docs/CAPABILITY-MAP.md`, and `DOE-96` findings as applicable. Did not commit or push.

## Out-of-scope follow-up research (`UD-07` / `VISUALIZER-NOTES.md`)

- [x] `#TODO DOE96-RESEARCH-ISSUE`: Created and linked Linear research issue [DOE-102](https://linear.app/doesitscript/issue/DOE-102/research-visualizer-repeatability-randomtime-effects-seed-support-and) (`Backlog`, related to `DOE-96`) capturing same-input repeatability, randomness vs. determinism, seed support or engine alternatives, and deeper visualizer behavior research across all six visualizers (carrying forward deferred `#TODO DOE96-*-APP` / `#TODO DOE96-*-TEST` research items from [VISUALIZER-NOTES.md](VISUALIZER-NOTES.md)).
- [x] `#TODO DOE96-RESEARCH-CLOSEOUT`: Documented the `UD-07` research-deferral boundary in [plan.md](plan.md), [IMPLEMENTER-RESPONSES.md](IMPLEMENTER-RESPONSES.md), and [DOE-102](https://linear.app/doesitscript/issue/DOE-102/research-visualizer-repeatability-randomtime-effects-seed-support-and): `DOE-96` implementation accepted in Cycle 005 targets pre-EEG/no-data inactivity, EOF/terminal propagation, per-slot freshness, basic `C3` contrast, and Butterchurn's frozen idle state + live below-stage note; repeatability (`C10a`), random/time shader studies, seed capabilities, and `#TODO DOE96-*-APP` / `#TODO DOE96-*-TEST` items remain **unresolved and open** in `DOE-102`.

## Acceptance and reporting

Independent Cycle 005 (`2026-12-16T13:04:08-06:00`) accepted the narrowed software inactivity/binding fix; F05–F08 are resolved. F01–F04 remain resolved for prior planning/scope. No additional corrective coding or numbered review cycle is requested. Author checks and reviewer proving checks remain separate; the reviewer inspected, but did not rerun, the real-EEG matrix.

The broad criteria below remain unchecked where they extend beyond the documented case combinations. Acceptance is not a Cartesian matrix claim or certification of causal/numerical EEG sensitivity, physical hardware, or precise timing/queue-drain bounds. Physical N13/N14/N17/N18 gates, unimplemented precision instrumentation and DOE-102 research remain open. See [VALIDATION-GATES.md](../../VALIDATION-GATES.md) for unimplemented checks. Next actor: Josh; wait for the next instruction.

- [ ] All six visualizers accounted for across supported live, capture replay, and derived/multi-input sources.
- [ ] Basic measurable EEG input influence and changed-input contrast (`C3`) verified while receiving data.
- [ ] Truthful no-data, stale, paused, gapped, ended, and error states with **very obvious inertness/inactivity** before first EEG, after silent interruption, and on explicit terminal events (never relying on a text disclaimer alone).
- [ ] Replay pause, seek, loop, natural end, and source switches operate without hardware and without stale buffer leakage.
- [ ] Multi-input/derived panes reflect each required input slot's availability; one continuing input cannot mask a stopped required input.
- [x] Plain-text explanation placed directly below Butterchurn stage updates with live EEG availability while keeping EEG inactivity unmistakable.
- [x] Deferred deep repeatability, randomness/time-effect, seed-support, and `#TODO DOE96-*-APP` / `#TODO DOE96-*-TEST` research logged in [DOE-102](https://linear.app/doesitscript/issue/DOE-102/research-visualizer-repeatability-randomtime-effects-seed-support-and) (`UD-07`), rather than blocking `DOE-96` completion.
- [x] Non-personal results only in tracked docs; raw recordings and personal pixel captures remain in ignored local storage (`.artifacts/doe-96-diag/`). Synthetic tests, recorded EEG trials, and pending physical MS-03 checks remain reported separately.

## Applied execution defaults (`UD-08`)

1. **No-data display & obvious inactivity:** Retain last valid history only alongside unmistakable visual inactive cues (dimmed/desaturated stage styling, prominent inline inactive banner, and explicit inactive state) plus Dual Delta's clearing of invalidated derived outputs. Do not rely on text disclaimers alone.
2. **Pre-first-input & Butterchurn behavior:** Freeze/halt continuous live-animation impression before first EEG (`C1`/`C2`) and on terminal or stale loss (`C5`/`C6`/`C7a`/`C9`), surface the frozen/inactive stage cues clearly, and show plain-text explanation directly below the Butterchurn stage updating with EEG input availability without claiming the engine ignores EEG.
3. **Silent-loss grace period vs. explicit terminal response:** Act immediately (`0s`) on explicit terminal states (`EndEnvelope`, `disconnected`, `error`)—including propagating upstream `EndEnvelope` through `welch_psd@1.0.0` and `dual_delta@1.0.0`—and keep `STALE_INPUT_THRESHOLD_SEC = 5.0` for silent interruption.
4. **Multi-input partial loss freshness:** Track freshness per required delivery slot inside `PaneInstanceManager` rather than one pane-wide `lastDataArrivalMs`, so an active sibling slot cannot mask a stopped required slot (`C9`).
5. **Isolated diagnostic execution:** Run `experiments/visualizer-eeg-diagnostic/` on ports `8002`/`5175` with `.artifacts/doe-96-diag/`, then verify synthetic regressions, full checks, and post-fix recorded-EEG comparison cleanly before handoff.
