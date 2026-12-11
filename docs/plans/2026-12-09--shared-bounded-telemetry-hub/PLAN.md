# DOE-90 Phase A plan and readiness gates

**Current scope/closeout — 2026-12-10:** Cycle 006 accepts functional software
after the user's **UD-03** decision to move unfinished qualification to Backlog.
See [CLOSEOUT.md](CLOSEOUT.md) for the acceptance ledger and source identity.
The full F06 numerical targets below remain unchanged and unmet where noted;
their completion moves to **DOE-93**. Browser readiness moves to existing
**DOE-87**, physical/firmware work remains **DOE-92**. This explicit user decision
supersedes the older all-F06-before-close gate; it does not relabel any check as
passed. DOE-91 may start [design/research](DOE-91-KICKOFF.md); its own acceptance
and reviewed-design-before-coding requirements remain. Earlier status is historical.

**Current implementation status (2026-12-10):** Cycle 005 requests F05/F06
corrections. Existing Phase A approval at 2026-12-09T23:48:51-06:00 remains in
force. Source projection and benchmark corrections are submitted for independent
Cycle 006; Flood service rate qualification remains open. F01–F04 reviewed cases
are preserved. See the latest [implementer response](IMPLEMENTER-RESPONSES.md)
and [run/disable guide](../../TELEMETRY-HUB.md).

Status: **changes_requested; author corrections pending independent Cycle 006.**
No software acceptance, closeout, commit/push or DOE-91 kickoff is claimed.
Scope and numerical thresholds below remain binding; measurements are distinct
from synthetic unit-test success. Historical design-stage approval statements
are superseded by the recorded implementation approval.

## Scope and accepted prerequisite

Build `backend/telemetry_admin/` (`__init__.py`, `contracts.py`, `ring.py`, `lifecycle.py`, `hub.py`) against the DOE-89 `TelemetryProducerObserver` seam in `telemetry_hooks.py`, with small `backend/app.py` lifespan assembly and synthetic `TODO N18` proving suites under `backend/tests/telemetry_admin/`.
These paths are implemented; verification evidence is in IMPLEMENTER-RESPONSES.md.

Historical design baseline (the subsequent approved checkpoint is b62a3e5):
`DOE-89/implement_full_telemetry_capture_and_open_derived_analytics`,
HEAD **ac86c0e50b38e341ef36b0efa403db8815c93bbe**; ancestor software closeout
**f36ad75df0ab3238ea72a934dd14d06388ad3b08**. No application changes between
closeout and HEAD; tree clean before this packet. Do not checkout/reset that
branch or create application files during the design-only handoff.

Producer: `PRODUCER_CONTRACT_VERSION=1.0.0`, wire schema 1, 15 NativeEvent
variants, `backend/acquisition/telemetry_hooks.py`.
Producer document SHA-256:
`5e1ee634307a5afc5a0038a33227f7f89f7b5c83b66fd4f88d2e4b4785c72da4`.

DOE-89 Cycle 008 accepted software Phases 1–2, Stage 3A, Phase 4:
277 Python passed / four physical skips / 89.33% coverage, 218 frontend tests,
build and 10 browser tests passed. **Historical independent evidence**, not a new
suite run for this design review. Later closeout checks are author evidence in
DOE-89's comment. The user explicitly moved unachieved obligations to DOE-92;
do not preserve the superseded “DOE-89 must remain open” gate as current policy.

Included: bounded typed raw/derived retention, state/freshness/gates, high-rate
discontinuities, raw-debug isolation, independent subscription cursors, lifecycle,
measurable load/isolation and a downstream consumer contract.
Excluded: UI/bridge packages or mounting, rendering, MCAP/file persistence,
new signal processing/HR/HRV/pose, producer counter-stride recalibration,
capture-drain repairs, hardware, Linear mutation, commits/pushes, DOE-91 work.
Optional Prometheus/Grafana and Marimo remain deferred; DOE-85 LSL research is
related context, not a prerequisite or an installation task.

## Refined design & obligation-to-proving-case matrix

[HUB-CONTRACT.md](HUB-CONTRACT.md) preserves resolved Cycle 002/003 design decisions (`F01`, `F03`, `F04`, `F05`, and `F06` verification methodology) and incorporates Cycle 003 `F02` corrections: exact **20**-field `HubPacketTimingMeta` + callback-supplied `ConnectionEvent` clock + per-variant sample fallbacks (`F05`); reconciled **75**-scalar `6`-struct counter reservation (`15,204,352 B <= 16 MiB`), strict loop-thread-only interface, and pre-traversal finite `topics`/name bounds (`F01`); **frozen-origin** fair round-robin (`CANONICAL_RING_TOPICS` ordering, deterministic subset rotation, fitting-sibling progress, all-blocked/empty exits, idempotent `peek`, `60 s`/`300 s` pause-lease rules) plus **actual retained bounds & `(hub_generation, raw_epoch)` pull reconciliation** across raw purges/rearms (`F02`); callback-driven per-stream freshness + `ErrorEvent`-without-`disconnected` state + honest EOF/timeout limits (`F03`); conservative `ErrorEvent` raw purge + terminal rearm latch + allowlisted `HubSafeErrorSummary` (`F04`); and `TODO N18` proving methodology (`F06`, unmeasured pre-implementation gates). **Cycle 004 design readiness and explicit user coding approval are recorded; independent implementation verification remains required.**

| DOE-90 obligation | Refined contract section | Planned `TODO N18` proving suite (`backend/tests/telemetry_admin/`) | Gate |
| --- | --- | :--- | --- |
| Exact accepted producer identity, 15 variants + 20 `PacketTimingMeta` fields + `ConnectionEvent` callback clock + sample fallbacks, immutable DTOs, `visualization`/bridge separation | `HUB-CONTRACT.md` §0, §1.1–1.4 | `test_hub_budget_and_admission.py` (`PacketTimingMeta` 20 fields, `EegEvent` `packet_meta=None` / `libmuse` fallback, `ConnectionEvent` clock, immutability, zero `visualization`/`nicegui` imports, legacy 4-ch preservation) | F05 |
| Fixed count & byte bounds (`<= 16 MiB`), `75`-counter 6-struct reservation (`4 KiB`), loop-only thread check, pre-traversal finite `topics`/name bounds, `O(1)` `FixedSlotRing`, `10k/s` flood | `HUB-CONTRACT.md` §1.1, §2.1–2.3 | `test_hub_budget_and_admission.py` (`15,204,352 B` arithmetic, oversize name/`topics`/generator rejection, `HubThreadAffinityError`, `100,000 B` oversize event reject, `2×` wrap & `10k/s` flood isolation) | F01 |
| Bounded pull API, 1-based reset/wrap & `(hub_generation, raw_epoch)` cursors, frozen-origin fairness (`1..7` topics), subset rotation, fitting-sibling progress, idempotent `peek`, 3-case pause/idle expiry | `HUB-CONTRACT.md` §3.1–3.3 | `test_hub_subscriptions.py` (empty/first/50/1030 wrap; frozen-origin RR across `1..7` topics, starts, `max_records=1/2/3/7/128`, mid-pass & repeated polls; `raw=4096 B` + `eeg=512 B` under `1024 B`; disarm/rearm & capture `#1->#2` for caught-up & stalled handles, `peek`, empty-after-purge, new-epoch wrap `135->128`, terminal latch; `60 s`/`300 s` pause expiry; 9th client reject) | F02 |
| Callback-driven freshness, `ErrorEvent`-without-`disconnected` slow-finalization handling, EOF/timeout limits, late attach, `#1->#2` attribution honesty, `A->B` reset | `HUB-CONTRACT.md` §4.1–4.2 | `test_hub_lifecycle_and_freshness.py` (EEG-only callback freshness + `2s`/`15s` decay + `control` age, `ErrorEvent` without `disconnected` during slow `stop_run`, EOF limit, `#1->#2`, `A->B`, real `0.0` vs unavailable & `n14_validated=False`) | F03 |
| Default-off flags, viz-off assembly, 6-gate raw debug, conservative `ErrorEvent` raw purge + terminal rearm latch, allowlisted `HubSafeErrorSummary` | `HUB-CONTRACT.md` §5.1–5.3 | `test_hub_privacy_and_integration.py` (`VISUALIZATION=0` + `HUB=1` lifespan, flag truth table, `ErrorEvent` raw purge + stale rearm latch, sentinel inside `ErrorEvent.message` never leaks) | F04 |
| Synthetic Nominal + Flood benchmarks, disabled-vs-enabled parity, `time.perf_counter_ns()`, `tracemalloc`, RSS trials (`F06` methodology resolved) | `HUB-CONTRACT.md` §6.1–6.3 | `test_hub_service_load.py` (`HUB=0` vs `HUB=1` `AcquisitionService` + `CaptureManager` parity, `p99 <= 250 µs`, `p99.9 <= 1 ms`, added service `p99 <= 1 ms`, heap `<= 64 MiB`, RSS `<= 128 MiB`, `close <= 1 s`) | F06 |
| Capability map and run/disable guide; later verified `DOE-91` closeout kickoff | `HUB-CONTRACT.md` §6.4 | Pending-review implementation documentation is current; verified closeout/kickoff still requires independent implementation acceptance and authorized closeout | F06 |

## Gate sequence

1. **Cycles 001–003 refinements (now):** Codex resolved `F06` (`Cycle 002`, `2026-12-09T22:28:28-06:00`) and `F01`, `F03`, `F04`, `F05` (`Cycle 003`, `2026-12-09T23:01:49-06:00`), requesting `F02` corrections only (`scan_start` freeze + `raw_epoch` cursor reconciliation); Antigravity updated `HUB-CONTRACT.md`, `PLAN.md`, `README.md` and logged responses in `IMPLEMENTER-RESPONSES.md`.
2. **Cycle 004:** Codex independently reviews Cycle 003 `F02` corrections and preserved slices; if complete, sets `ready_for_user_implementation_approval`. No coding permission inferred from `DOE-89` Done, `DOE-90` unblocked, a relayed design prompt, or AI acceptance.
3. **Only after explicit user approval of the bounded slice:** meaningful
   failing tests, additive implementation, focused proving checks, isolated
   service/load checks and `npm run check:all`, `npm run build`, `npm run e2e`
   with Node 24.21.0 and disposable DB **and** recordings root.
4. **Independent implementation acceptance:** record exact revision/results,
   missing checks and limitations. DOE-92 duties remain visibly unvalidated.
5. **Authorized closeout:** update relevant documentation/Linear only within
   user authority, then produce DOE-91 kickoff with verified producer + hub
   versions, measurements, flags, subscription/command boundaries and rollback.
   Do not start DOE-91 automatically; DOE-91 delivers both selected surfaces.

## Apply / verify / undo / change class

Apply after approval: attach one passive observer at the app assembly seam;
retain existing producer and visualization ownership.
Verify: §6 and unchanged capture/marker/CSV/v1-review behavior with synthetic
fixtures. Physical evidence remains separate in DOE-92.
Undo: documented configuration restart disables hub and unregisters its observer;
remove only owned wiring/modules. Never delete recordings or source data.
Change class: reversible local backend consumer; no database migration or services.

## Decisions and remaining work

UD-01: Track 3 NiceGUI AND Lichtblick is settled.
UD-02: user-authorized move of live/physical/concession obligations to DOE-92
supersedes earlier DOE-89 completion blockers; validation flags remain false.
No additional implementation approval is needed for this Phase A slice. Hardware
still needs separate authorization. DOE-91 remains gated by acceptance and
authorized closeout.


## Cycle 005 correction status (author evidence, pending Cycle 006)

F01–F04 verified behavior is preserved. F05 now copies all derived producer
fields, including source schema/contract versions, baseline 20/240 limits and
mapping keys; source freshness/age survives clock-only decay and session end.
Hub-effective freshness/age is separate. F05 closure belongs to the reviewer.

F06 fixtures now validate each exercised branch against producer schemas; optics
0x34/0x35/0x36 has matching channels, values and packet metadata. Receipts pin
production, baseline, fixtures and harness; deterministic finite schedules expose
scheduled, emitted, admitted, processed and persisted work. Late work drains
without becoming an on-time rate pass. Historical failed receipts remain intact.

The corrected hub-disabled Flood capacity probe isolates a real limitation:
factory-only generation exceeds the required rate, but per-event future/shield
scheduling plus the synthetic adapter is below it, and the unchanged real service
is slower again, even without capture. This is a harness/baseline capacity blocker,
not evidence of hub-caused loss. No producer/capture repair or threshold waiver is
included. Fresh direct trials also expose small exact-deadline tail shortfalls
(despite complete drains); traced trials explicitly retain unfinished counts.
These are not rate passes. Full Flood service qualification remains open; diagnostic short runs
cannot substitute for three full-duration disabled/enabled pairs. Current receipts
and exact commands/results are in the latest implementer response.

The original full browser suite passes this author run. Preserved reviewer failures
show a readiness/frame mismatch; an isolated renderer reset reproduces ready/valid
with zero frames, but the exact reset causing those failed runs is unproven.
Paused visualization source and original assertions remain unchanged. DOE-90 is
not accepted; independent verification and authorized closeout precede DOE-91.
