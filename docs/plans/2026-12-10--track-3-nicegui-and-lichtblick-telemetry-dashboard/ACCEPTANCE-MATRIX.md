# DOE-91 obligation-to-evidence matrix

**Scope planning update (UD-12, 2026-12-18):** read the
[scope split](SCOPE-SPLIT-AND-BRANCH-CLOSEOUT.md) before implementation.
Original obligations and open gates remain intact; proposed allocation is not
a pass, waiver or implementation instruction.

Latest user priority is native Windows Hermes deployment/readiness before new
MuseBoard runtime. Its designed handoff capability is verified and selected;
operational proof is tracked separately in [WINDOWS-READINESS-CHECKLIST](WINDOWS-READINESS-CHECKLIST.md).
No harness selection, installation or pilot closes any full application gate here.

**Full implementation/runtime gates remain open and unchecked.** F01–F04 are
resolved for design; F05–F07 retain independently verified focused scope.
Independent Cycle006 at17:31:58-06:00 accepted F08/F09 for the offline correction;
the17:52:05-06:00 addendum preserves that closure and supersedes repeat-review
instructions in the supplementary17:49 recheck. No further corrective run is
requested. Frozen paired/pending-root pass; asymmetric timeout remains a failed
candidate with a passing negative meta-test. No integrated usable page delivered.
This does not pass full A02/A09/A15 or any full transport/export/live gate.
Prior failures and existing isolated-spike approval persist. Current authority
has advanced to the user-directed reviewed C01–C06 continuation; this roadmap
intake itself executes no runtime. New person attribution and platform/automation/
database extensions require their concrete reviewed scope. All numbers and
DOE-93 thresholds remain.
UD-04/DOE-94: KNOWN SLOW LAB HOST, NOT REPRESENTATIVE OF TYPICAL CPU CAPACITY;
all timing/resource receipts carry that caveat. Verification advanced; integrated
NiceGUI/Lichtblick delivery and every full acceptance gate remain ahead.
All original A01–A18 and numerical obligations below remain unchanged.

The [next synthetic compatibility milestone](PLAN.md#proposed-next-milestone--both-surfaces-show-known-synthetic-telemetry)
is an unexecuted reviewed six-case milestone now directed to continue, not new
acceptance evidence or a gate waiver.
It targets real chart values and actual client layout/protocol use on both surfaces;
even a later passing subset cannot close the full gates listed below. Remaining
work/next actors must be reported at the end of both AIs' substantive handoffs and
carried forward with the same instruction to the following AI.

## Proposed numerical consumer budgets

| Measurement | Proposed gate / method |
| --- | --- |
| Client quota | <=2 NiceGUI + <=2 bridge clients, <=4 DOE-91 hub handles total; no client means no handle. Existing eight-handle hub cap is unchanged. |
| Poll / draw / snapshot | <=1 poll per client / 50 ms, <=128 records / 65,536 charged B per poll; no has_more drain loop; NiceGUI data <=10 Hz, snapshot/derived/status <=4 Hz. |
| Logical new consumer retention | Complete contract §1.2 ledger: 15,400,960 B allocatable <=16,777,216 B; 1,376,256 B is unallocatable margin. Charged copies/borrowed leases/preflight/arenas are enumerated; framework/parser/OS allocations are separate, not a CPython RSS claim. |
| Per-client network | <=64 queued messages /1 MiB FIFO, one <=64 KiB priority slot, one <=256 KiB send in flight; <=2 MiB/s with 1 MiB burst; <=16 KiB accepted inbound controls **after ASGI assembly** /10 messages per second /32 subscriptions. Public shared Uvicorn message maximum remains16 MiB; §1.3 does not pretend these are the same bound. |
| NiceGUI transport | One pending draw-ack data update, replay history off, 250 ms timeout. Actual framework transport queues and max payload must be inspected/proven; bounded first-party FIFO alone is insufficient. |
| Fault / shutdown cleanup | Stalled send/draw deadline250 ms; contract §1.1 owner seals synchronously then awaits all first-party task/raw-reference cleanup before unregister and V/H/A exit. <=1 s data/view cleanup target; already-issued IDs-only service commands have a separate proposed <=5 s root-settlement gate using existing ACK/cancellation/disarm reconciliation, all before H/A exit. Timeout is cleanup_incomplete, not success or permission to abandon a task. |
| Acquisition cost | Three trials, 5 s warmup +30 s measurement, fixed deterministic identical input. Added real AcquisitionService observer p99 <=1 ms versus baseline, no additional capture/analytics errors/drops and exact persisted count/digest parity. Full schedule must be emitted/processed on time for a qualifying comparison. |
| Consumer loop work | Poll/project/queue work p99 <=3 ms per client tick, yields between clients, scheduled tick lateness p99 <=50 ms. Record full distributions/max and number of missed draws. These are proposed unmeasured consumer budgets. |
| Memory | After import/startup warmup, added retained traced heap active-vs-idle <=32 MiB; total process RSS delta both surfaces attached vs both disabled <=192 MiB (report cold dependency/startup and steady-state separately). Saturated final-10-second heap growth <=1 MiB. Record OS/CPU/Python/Node/client/browser/hash configuration; no trace/timing conflation. |
| Churn | 100 client open/close cycles; compare equivalent post-close/GC states after warmup. Final owned retained growth <=1 MiB, no monotonic growth across final 10 equivalent checkpoints, zero residual clients/handles/timers. |
| Offline export | Eleven iterators (8 NDJSON +2 marker snapshots +1 window stream); report/manifest each <=16 MiB encoded AND16 MiB decoded logical charge; each marker snapshot <=10,000 /256 KiB per marker; windows<=15,618. Head/merge4 MiB +encoding2 MiB +metadata-sort8 MiB arenas per §7.2–7.3. Input<=2 GiB, output<=512 MiB, chunk target1 MiB +one bounded record; worker peak RSS<=256 MiB. One worker /zero job queue; failure never publishes complete output. |

Live-app resource gates measure **new consumers**, not a relaxation of the accepted
hub's 15,204,352 B charge or DOE-93's retained original 64 MiB/128 MiB measurements.
Memory trials saturate the configured view/queue models before the tail interval;
report saturation independently from achieved source rate. A low-rate source
cannot qualify the acquisition-cost gate. Missing configuration/rates are
inconclusive, never a passed zero-impact claim. No median-only selected trial.

The approved isolated compatibility spike is constrained by contract §1.3;
focused lifecycle/evidence corrections are accepted only within their recorded
scope. Broader qualification remains open; this closeout executes none. A separate
**768 MiB incremental peak RSS stop ceiling**
applies to the four-admitted-plus-one-rejected adversarial profile: five128 MiB
parser/transport targets +16 MiB HTTP +two8 MiB framework +16 MiB first-party =
688 MiB, with80 MiB nonallocatable margin. These are acceptance targets, not proven
preassembly bounds. Normal client RSS/heap/tail and all DOE-93 budgets are
unchanged. A breach/unknown growth/private patch/main-client regression stops the
candidate and returns to review; no shared listener knob is silently lowered.

## Required proving cases

Every synthetic test/fixture below carries TODO N18. Application coding starts
only after design review and explicit scope approval, with meaningful failing
behavior tests first. Names describe planned cases, not existing test files.

| ID | Requirement / meaningful test | Acceptance evidence required |
| --- | --- | --- |
| A01 | Accepted producer/hub identity and preservation | Compare CLOSEOUT five-module hashes and source contract; keep uncommitted corrections, clocks, units, complete derived keys/source/effective values, old capture/CSV/marker/v1-review bytes and existing flags. Default app imports no new optional package. |
| A02 | Dependency and real web compatibility | Temporary resolver/lock diff and native-wheel inventory, exact packages/licenses/assets; real macOS12/Python3.12 mount/startup/shutdown in isolation. Pin local Lichtblick web release asset/hash and actual browser version. No desktop DMG-on-mac12 claim. Stop/review if compatibility fails. |
| A03 | All flag combinations | Eight hub/NiceGUI/bridge combinations, each with visualization on/off; missing optional NiceGUI/MCAP modules when disabled. Both off unchanged; requested surface + hub off returns component 503/disabled_by_default without hardware/resources or breaking the main app; each surface alone and both on work independently. Tests use explicit factories and both disposable storage variables. |
| A04 | Lossless explicit projection and honest source | Field/value comparisons for all DTO families and 20 timing fields; source map aliases, 20/240 baseline, unknown legacy units/rate, real zero vs null, out-of-range JSON integer roundtrip via decimal strings, both derived scopes and unvalidated flags. Invalid model/native event passed to StreamEnvelope ingress rejected. Producer-schema-valid 4/8/16 optics, six IMU and Stage 3A no-values DRL cases. |
| A05 | Real NiceGUI browser renders data and state | Load actual mounted page/assets/socket.io; controlled synthetic frames visibly advance ECharts data/sequence, all channels selectable and sourced correctly. Freeze source as negative control so a readiness label alone cannot pass. Clock-only stale/ended/unknown, 0% vs absent battery, CONTROL age, producer vs view errors, capture-finalizing vs stopped, gates and permanent unavailable states. Do not reuse/repair paused workspace readiness code. |
| A06 | Safe acknowledged controls | Exercise actual existing service methods/HTTP routes through UI: successful raw ACK, reject, 2-second command timeout, CONTROL 429/unsupported transport, conflicting clicks, late ACK after run/capture change, disarm, capture stop. Assert persisted current state and UI pending/applied/error agree. Page load/refresh/reconnect sends no acquisition/capture/control mutation. |
| A07 | Raw privacy including queued data | Truth table of six hub gates + separate client consent; no raw on ordinary subscriptions or shared layout. Sentinel synthetic payload excluded from logs/errors/status/preferences/exports. Stall sender, revoke epoch/run/capture/permission before next send, inspect queue/model purge and next-epoch rearm; no old-epoch leakage. Already delivered/in-flight limit documented. Explicit consent API works with bridge-only flag; scoped grant never starts raw capture or grants another client. Structural 0x88 two-byte SOC/undecoded-tail boundaries and malformed/truncated negative fixtures preserve unknown meaning. |
| A08 | Actual Lichtblick protocol/client | Run pinned local **web client**, not a generic test socket. Confirm standard subprotocol selection, serverInfo/time/catalog/JSON schema parsing, typed Plot paths with known values, Raw Messages with all source fields, Gauge and State Transitions. Test all layouts/source-tag changes, unknown values, filters/unsubscribe, invalid ID/malformed/oversize/client publishing rejection. Save console/network/synthetic screenshots and versions; mocks cannot certify this gate. |
| A09 | Reconnect and layout persistence | Two real client contexts; reconnect to existing service only, changed sessionId clears run/raw history, late old-generation data rejected; pause/resume has honest view gaps. Import/export/reopen shipped Lichtblick layout, synthetic custom layout and NiceGUI 32 KiB preferences. Unsupported layout/schema versions fail visibly, permission/data/path fields rejected, restore defaults changes no recording. |
| A10 | Canonical recording and old exports | Exercise real existing synthetic capture/marker path, stop/finalize; old four-channel CSV/range/marker revisions/manifest/v1 reviews still match. Seven decoded stream CSVs link to existing endpoints and missing streams remain unavailable. New saved-v2 bands CSV roundtrips values/status/keys/algorithms/scope/baseline/windows and excludes future samples. No recomputation on GET or capture writes from views. |
| A11 | Actual MCAP recording-to-replay interoperability | Same disposable synthetic capture plus explicit saved v2 report → converter → independent MCAP reader → **real pinned Lichtblick**. Compare sample/channel counts, known values, units, source/host times, tie ordering, gap positions, marker original/edited offsets/revisions and derived scope; seek both ways, pause, reopen layout and file. No raw debug channel/value in output. A writer/reader-only roundtrip does not pass the real-client gate. |
| A12 | Export bounds/private output/failure | Maximum declared real synthetic file sizes, malformed/oversize/partial rows, source changes, symlink/path traversal/tracked destination, active/finalizing capture refusal, output cap, collision and converter interruption. Source/report bytes unchanged; no overwrite or false complete footer/receipt, no orphan except owned temp cleaned. Measure worker RSS with actual max fixture; mocks alone cannot certify it. No exporter hub/BLE/worker session. |
| A13 | Service isolation, both surfaces | Same-input baseline/surfaces-on pairs at Nominal rates: EEG/AUX256, optics64, IMU52, DRL32, battery0.2, CONTROL1, discontinuity128 Hz and opt-in raw256 Hz with bounded 2 KiB synthetic payload. Three complete 5+30s pairs, two NiceGUI +two Lichtblick clients, then stalled/failing clients. Exact emitted/processed/persisted counts and primary digests, added p99/RSS/heap/tail budgets, zero extra capture/analytics errors. An under-capacity disabled baseline is inconclusive; DOE-93 does not waive this own gate. |
| A14 | Flood isolation / overload behavior | Consumer-side 10,000/s diagnostic flood and raw burst injected through the accepted hub with provenance/counts; whole-client byte caps, bounded timer work, diagnostic aggregation, independent client gaps, no starvation of sibling topics, no producer-await/network path. Rate achieved/unfinished input reported separately. This bounded-retention/fault test does not certify worst-case sustained capture or replace DOE-93's 27-row matrix. |
| A15 | Churn, default-off and rollback | Repeated app startup/shutdown in same process (NiceGUI globals), 100 clients/cycles, one-close registry ownership, paused/expired handles, failed client initialization, page socket loss and server cancellation. Zero residual tasks/handles/raw references; both surface flags independently remove routes/resources at idle restart and preserve main app, hub and data. No restart during an active personal recording. |
| A16 | Existing quality and browser suite | Read scripts/side effects first; Node24.21.0; sequential `npm run check:all`, `npm run build`, original `npm run e2e`, focused source/privacy/protocol/client/export cases. Retain exits/skips/coverage/failures. Existing DOE-87 failure is reported separately with unchanged-source evidence and reviewer disposition; do not skip/repair/weaken it or relabel it as a passing DOE-91 gate. All new surface/client cases must pass. |
| A17 | Separately authorized live MS-03 acceptance | Available headband and explicit hardware window; one owner, both surfaces show same live source, acknowledged opt-in controls and correct disconnect/finalization/view states. Capture/reopen/export behavior and rollback tested within authorization. Keep N13/N14/N17/counter/Stage 3B flags false and DOE-92 concessions open. Required missing DOE-91 live evidence keeps this issue open; software fixtures never satisfy it. |
| A18 | Documentation and independent closeout | Capability map, source accounting, exact version/hash/client/config/evidence receipt, operator connect/save-layout/export/replay/disable steps and remaining gaps. Independent review of implemented slices. Linear updates/commit/push/parent closeout only when later authorized; never close DOE-88 merely because this design was reviewed. |

## Completion and deferral discipline

- Design Cycle 001 evaluates this packet, not implementation acceptance. It may
  produce corrections or `ready_for_user_implementation_approval` for a named
  slice; neither AI grants installation, code or hardware authority.
- DOE-90 functional acceptance is retained. DOE-93/87/92 remain open with the
  original thresholds/evidence; no new blocking Linear relations are invented.
- All DOE-91 implementation/client/isolation/export and required live gaps stay
  visible until actual evidence or a new explicit scope decision. Do not carry
  DOE-90's UD-03 as a blanket waiver of later product acceptance.
- Unknown compatibility, third-party queue bounds or actual-client failure calls
  for a bounded design correction. It is not permission to install an archived
  package, reopen the selected track, edit producer/capture internals, or claim
  generic server mocks establish the requested user outcome.

## Cycle 001 required case additions (F01–F04; none executed)

All original A01–A18 rows above remain. These additions make their pass conditions
specific; a literal walkthrough is not an implemented test or dependency spike.

| Existing gate | Additional required case / observable outcome |
| --- | --- |
| A01 | Source/hub/producer hashes unchanged. Separate app composition from paused visualization code: only proposed optional assembly wraps existing lifetimes, no second owner or StreamEnvelope/source mutation. |
| A02 | Trace pinned run_with N ->A ->H ->V? ->C entry and C ->V? ->H ->A ->N exit. Record actual resolved Socket.IO/Engine.IO versions/public knobs, sansio16 MiB assembly/read-pausing/coalescing and distinct post-ASGI16 KiB acceptance. Fragmented, compressed/coalesced and one-byte-over-bound inputs must be measured before enabled implementation. No install/spike today. |
| A03 | Every flag/viz combination: early-return-off branch still attaches C, missing NiceGUI/hub gives existing503 without a consumer. Framework startup cannot allocate a first-party hub timer before ready. Exception in A/H/V creates no C task. |
| A04 | Oversize projection/Unicode escaping/large scalar rejects **before** excess graph/encoded copy; audit reservation high-water across all §1.2 categories, one active encoder and conservative simultaneous copies. Source coordinate/alias precision retained. |
| A05 | Pending draw covers status and chart callbacks; repeated updates while suspended browser do not grow outbox/Engine.IO copies. Initial element/property count is bounded, no per-tick new elements. Measured frame progress remains independent of ready label. |
| A06 | Close/run-switch during command or late ACK: no old-client raw/view references survive; bounded owner command cancellation/reconciliation completes before H/A exit (data/view1 s, IDs-only command settlement5 s, unchanged backend2 s ACK/reconcile windows); no replay or hidden ACK success. |
| A07 | Revoke during queued/in-flight send and before registry unregister. Test raw framework copies, not just FIFO length; server/ASGI Origin guard precedes permissive internal NiceGUI server. Reject burst/coalesced consent/control traffic without parsing all accumulated frames. |
| A08 | Existing main dashboard/Visualization/NiceGUI/bridge share unchanged listener settings. Legitimate large main-app messages still work; no claim ws_max_queue limits sansio. Rejection peaks, fragment reconstruction and binary/publish rejection are recorded independently of schema success. |
| A09 | Old app epoch reconnect cannot target a new owner/hub; public client delete/disconnect paths remove first-party timers/buffers before framework's later shutdown. No private global reset assumed. |
| A10 | R saved range_start10 / center1 stays capture11 after current marker start12. Export report/current marker snapshots separately, original/revision histories unchanged. Check capture_causal center11 gets no extra shift; absent report gives no derived data. Source bytes changed **before start** reject selected report even if stable afterward. |
| A11 | Typed validation for every primary/secondary/flattened-discontinuity row, equal timestamps and repeated sequence values. Total key (ns, fixed source rank, physical/stable source ordinal, projection rank) is reproducible across runs. Real client shows source/current markers distinctly and canonical derived center while retaining original start/end/origin. |
| A12 | Primary **and secondary** elapsed regressions, including changes that round to same ns; NaN/Infinity/nested invalid values, missing/bool/string elapsed, malformed/cross-topic models, unknown versions. Reject after temp writes without any published complete artifact. Report/capture/ID/digest or optional presence mismatch, true partial tails, incomplete capture, missing/duplicate saved range pair and invalid scope/origin reject; current-marker edits alone do not rewrite R. UTC aware offset/microseconds, preepoch/overflow/naive input, changed-during-read identity/digest, max report/manifest/marker sort/graph/head caps and stream-worker cancellation all tested. |
| A13 | Retain original Nominal qualifying isolation, same-input digest/rate/error gate and unchanged ordinary RSS/heap thresholds. Add resource samples for borrow/projection/encoding copies, parser peak and simultaneous clients. Do not mix adverse rejection peak ceiling with ordinary-client memory or use DOE-93 deferral as waiver. |
| A14 | Ten-controls/s endpoint rejection does not prove parser queue length: exercise burst before dispatch, fragments, compressed expansion, suspended draw/pings and queued revocation. Per-layer/peak limits or unknown growth fail the bounded compatibility candidate. No unrestricted catch-up drain or unbounded task/middleware body list. |
| A15 | Normal and partial startup after one client/task, failed registration, viz on/off, repeated app instances and registry close while sender awaits. Assert seal/unsubscribe ->task/command drain ->raw/element/reference zero ->unregister ->V/H/A close; empty registry alone fails. Inject cancelled outer lifetime; owner remains the single awaiter. An uncooperative task yields cleanup_incomplete and no successful receipt. |
| A16 | Runtime suites remain future checks, not executed static evidence. Preserve original source/failed browser assertions and explicit regression classification; a bounded spike must return for review before further implementation. |
| A17 | Original separately authorized live gate and DOE-92 flags/concessions unchanged; no synthetic origin/counter walkthrough certifies physical alignment, field meaning or contact. |
| A18 | Per-ID response and source evidence for F01–F04, complete arithmetic/walkthrough receipt, unchanged reviewer/history prefixes and scoped documentation-only diff before Cycle002. No code/installation approval inferred. |
