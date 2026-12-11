# DOE-90 — Shared bounded telemetry hub — reviewer feedback log

## Standing instructions

- Repository / feature packet: `/Users/joshc/develop/museboard` / `/Users/joshc/develop/museboard/docs/plans/2026-12-09--shared-bounded-telemetry-hub`.
- Goal: independently review and later verify DOE-90 Phase A, one bounded passive consumer of DOE-89 producers for both DOE-91 surfaces.
- Non-goals: DOE-91 UI/bridge/export packages; DSP/hardware/recording ownership; DOE-92 counter-stride, disconnect-finalize, firmware/physical or concession remediation.
- Plan/spec sources: this packet [PLAN.md](PLAN.md) and [HUB-CONTRACT.md](HUB-CONTRACT.md); predecessor and dashboard packets linked in [README.md](README.md); repo AGENTS and required docs; actual current producer/visualization code; Linear DOE-88/89/90/91/92 comments and relations.
- Reviewer / implementer: Codex independent Reviewer/Coordinator / Antigravity Implementer. Finding IDs here are **scoped to DOE-90**, distinct from DOE-89's historical IDs.
- Reviewer log / implementer log: `/Users/joshc/develop/museboard/docs/plans/2026-12-09--shared-bounded-telemetry-hub/REVIEW-FEEDBACK.md` / `/Users/joshc/develop/museboard/docs/plans/2026-12-09--shared-bounded-telemetry-hub/IMPLEMENTER-RESPONSES.md`.
- Skill: `/Users/joshc/develop/museboard/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md`, its `references/handoffs.md`; logs initialized from its two assets.
- Current authority: current user's DOE-90 design/readiness kickoff authorizes review, design contract proposals and packet docs. **No DOE-90 application implementation approval is recorded.** Antigravity's next handoff is packet-only design refinement. Neither AI authorizes implementation.
- Protected resources: all existing tracked/untracked work, DOE-89 acceptance/history/contracts, four-channel samples/CSV/markers/v1 review hashes, private DB/recordings, active sessions, default transport/single BLE owner, visualization work and source manifests/locks.
- Verification environment: read-only Git/Linear/source inspection; static docs/AST/hash checks only now. No application imports/constructors, API/service probes, test/build/e2e/load runs, personal storage, hardware, installs, model calls, commits/pushes or Linear writes. Later runtime checks need inspected side effects plus isolated DB AND recordings root.
- Timezone: America/Chicago; timestamps include offset. Human-relayed copy-and-paste; no watchers, agent spawning or automatic orchestration.
- Gate sequence: design refinement → Codex design readiness → explicit user DOE-90 implementation approval → implementation/proving checks → independent acceptance → authorized docs/Linear closeout and copyable DOE-91 kickoff. Do not start DOE-91 automatically; carry DOE-92 gates forward.
- Ownership: reviewer appends feedback only; implementer appends responses and edits authorized plan/contract files. Carry open IDs; only Codex closes them. Proposals and author claims are not measured evidence or approval.
- Latest cycle: 001; `changes_requested`; next actor Antigravity for design docs.

## User decisions and authorization history

- **UD-01 — 2026-12-09, carried forward:** user selected Track 3: **NiceGUI AND Lichtblick** for DOE-91. Product choice is settled; DOE-90 stays UI-independent.
- **UD-02 — user decision dated 2026-12-09, recorded here 2026-12-09T21:00:13-06:00:** user explicitly moved remaining MS-03 live checks and physical/bench/RF/keepalive concessions from DOE-89 into **DOE-92**, allowing DOE-89 Done and DOE-90 to proceed. Source: current kickoff, current DOE-89 closeout comment (2026-12-10T02:20:04Z) and DOE-92 description. Exact original approval time is not supplied. This supersedes earlier DOE-89 “keep open until hardware” restrictions for that moved scope. It does not validate hardware, authorize current hardware access, remove validation flags or approve DOE-90 coding.
- **Authorization 2026-12-09T21:00:13-06:00:** current kickoff authorizes this design review/packet and Antigravity design refinement. No additional product decision is needed before refining. Numeric reviewer defaults are proposals, not user-binding UD entries.

## 2026-12-09T21:00:13-06:00 — Cycle 001 — DOE-90 Phase A design readiness review

**Verdict: `changes_requested` for design refinement. Next actor: Antigravity; packet docs only.**
Predecessor producer boundary is ready to design against. Current Phase A architecture
is not sufficiently specified for coding. This review supplies a concrete proposed
[HUB-CONTRACT.md](HUB-CONTRACT.md), not an implementation approval or a declaration
that an implementer's design has passed review.

### Actual state and source evidence

- Initial `git status --short` is empty. Local HEAD and **live `git ls-remote origin`** both equal **ac86c0e50b38e341ef36b0efa403db8815c93bbe** on `DOE-89/implement_full_telemetry_capture_and_open_derived_analytics`. Closeout **f36ad75df0ab3238ea72a934dd14d06388ad3b08** is an ancestor; `git diff f36ad75 HEAD -- backend frontend e2e package.json pyproject.toml uv.lock` is empty.
- DOE-89 independent Cycle 008 (__2026-12-09T17:59:22-06:00__) accepted the reviewed software. Subsequent user-moved obligations in UD-02 govern current readiness, not the historical no-handoff wording in that entry/acknowledgment.
- Static AST confirms **15** NativeEvent variants including DiscontinuityEvent; producer contract document SHA-256 remains **5e1ee634307a5afc5a0038a33227f7f89f7b5c83b66fd4f88d2e4b4785c72da4**, contract 1.0.0 / wire schema 1. No `backend/telemetry_admin/` implementation or DOE-90 execution packet existed before this review.
- Read skill/handoffs/assets, AGENTS/required docs and prior accepted contracts in this continuing review, refreshed changed closeout/packet docs and current dashboard PLAN/README/RESEARCH/APPENDIX/PRAGMATIC-NEXT-STEP, and inspected current producer service/hooks, protocol and visualization seams. Unchanged root instructions/plans were compared to the earlier reviewed HEAD; updated PROCESS/validation/capability/audit entries were inspected. Historical research claims are not current implementation or dependency evidence.
- Linear refreshed read-only: DOE-88 Backlog; DOE-89 **Done**; DOE-90 Backlog with a retained blockedBy relation to completed DOE-89 (prerequisite satisfied); DOE-91 Backlog blocked by unfinished DOE-90; DOE-92 Backlog with related-to edges, no blocking edge. DOE-89 has one closeout comment, DOE-92 one live-report comment, others none; all listings complete (`hasNextPage=false`). Parent/issue body handoffs still contain historical “blocked/ready” and pre-closeout wording; current status, comments and UD-02 clarify those stale sentences. No relation/status edits.
- DOE-92 comment **2026-12-10T02:47:54Z** reports ~67 MB discontinuity storage, 49,581 inferred_subpacket_skip and 419 ambiguous entries in the first 50,000 sampled rows, plus large multi-stream capture output and a reported disconnect/finalize lag. These are **author/operator aggregate observations**, not an independently inspected capture, exact whole-run rate, validated packet-loss count, or confirmed lag cause. No personal capture/DB/files were accessed. Both new investigations remain DOE-92 work; DOE-90 must survive generated equivalents without backpressure or false certainty.
- `AcquisitionService.register_telemetry_observer` and event/state/derived dispatch are synchronous loop-thread callbacks. Exception suppression protects against raises, **not slow observer execution**. Native EventBase/vector lists are mutable; derived/session frozen models contain mutable dicts. Ownership and bounded DTOs need explicit design.
- `StreamTopic.publish` loops over subscribers/internal callbacks; `VisualizationEventBus._drop_oldest_sample_locked` scans its deque. Existing capacities are event counts, not a whole multi-stream byte bound. `ExternalWorkbenchBridge.offer_envelope` consumes StreamEnvelope; its signal payload/units contract does not represent every telemetry/control/diagnostic/raw family. Existing concepts are useful; direct reuse is not proof of the required O(1)/byte/semantic guarantees.

### Findings, impact and required outcomes

| ID | Severity / blocking? | Disposition | Evidence / required outcome |
| --- | --- | --- | --- |
| F01 | High / blocks design readiness | open | Phase A says bounded ring buffers but supplies no count/byte/global/latest/key caps or admission algorithm, including the now-known high-rate diagnostic family. Define exact owned representations, full budget arithmetic, fixed O(1) admission/eviction, oversize/drop rules and saturation proof; no scans/fanout or unbounded deferred work. |
| F02 | High / blocks design readiness | open | No typed subscription/read API, cursor acknowledgment, independent lag/drop counts, max clients, fairness, thread boundary or snapshot ownership. Define bounded immutable reads and bad/closed/overrun behavior; two healthy/stalled/failing consumers must be independently attributable and bounded. |
| F03 | High / blocks design readiness | open | No exact late-attach/run/capture/end/shutdown state machine or silence freshness policy. Define stale/never-observed/unsupported/ended states and capture identity limits; queued old-run work cannot overwrite a new session. Disconnected must remain distinguishable from a still-finalizing/unknown capture without repairing DOE-92. |
| F04 | High / blocks design readiness | open | Existing raw opt-in authority does not automatically authorize every hub reader; there is no hub startup/flag/raw privilege/revocation contract. Specify disabled allocation/registration, viz-independent app lifecycle, startup flag truth table and run/capture/generation-gated raw access/purge. No passive read may arm debug or write/log signals. |
| F05 | High / blocks design readiness | open | Current research implies generic StreamEnvelope/bridge compatibility and includes stale dependency, physical-unit/pose and “instant rollback” claims. Publish the complete producer→hub mapping and downstream contract with versions, source clocks/units/validation flags and explicit justified reuse/separation. Preserve 4-channel/legacy/visualization contracts; DOE-91 owns actual bridge/UI mapping and interoperability. |
| F06 | High / blocks design readiness | open | “Zero impact” has no measurement method or pass/fail budget. Specify pre-implementation numerical latency/memory/throughput targets, baseline vs enabled service-level harness, flood/slow-client/cleanup fixtures, exact invariance assertions, run/disable guide and acceptance/DOE-91 closeout matrix. Proposed numbers are not passing results. |

The concrete proposal supplies starting numbers to reduce avoidable ambiguity.
Antigravity must establish a coherent final design and demonstrate its budget/
algorithm reasoning before independent Cycle 002 review; simply copying this
proposal does not close IDs. No genuine new user feature choice is needed now.

### Verification and preservation

- Read-only Git branch/status, closeout ancestry, live remote ref, source diff and producer SHA/AST checks: **exit 0**.
- Captured SHA-256 baseline for **658 existing tracked files** before adding this new packet; no existing file may change in this review.
- New packet Markdown local links/fences/trailing whitespace and `git diff --check`: run as the final scoped checks, with results recorded in the review receipt below.
- No app/unit/build/e2e/load/hardware tests executed: this is a prose-only design review. Cycle 008/closeout runtime counts are historical evidence, not fresh DOE-90 results. No API/current-session probe or imports/constructors; no reload-sensitive files edited, so any active recording remains protected.
- Portable proving cases and numerical thresholds in HUB-CONTRACT §6 are future requirements, not tests run here. No performance, real-client, physical contact/timing or Stage 3B acceptance is claimed.
- Temporary verification receipt: `/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-doe90-cycle001-blz81ym_`; durable source identity and findings are above. No personal data copied there.

### Copyable implementer handoff

```text
FOR ANTIGRAVITY — IMPLEMENTER

Work in /Users/joshc/develop/museboard on DOE-90 (shared bounded telemetry hub), under DOE-88. Codex is independent Reviewer/Coordinator; the human relays prompts.
Feature packet: /Users/joshc/develop/museboard/docs/plans/2026-12-09--shared-bounded-telemetry-hub.

Read /Users/joshc/develop/museboard/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md, references/handoffs.md beside it, repository AGENTS.md and required docs, and the packet README.md, PLAN.md, HUB-CONTRACT.md, standing instructions, and REVIEW-FEEDBACK.md section "2026-12-09T21:00:13-06:00 — Cycle 001 — DOE-90 Phase A design readiness review".
Read Linear DOE-88/89/90/91/92 descriptions/comments/relations read-only, the predecessor full-telemetry packet (including Cycle 008 acceptance), reconciled source docs, and the dashboard research packet identified in PLAN.md.

Authority: DESIGN REFINEMENT ONLY. This prompt is not DOE-90 implementation approval. DOE-89 approval/Done and DOE-90's satisfied dependency do not approve hub coding. Do not create or edit application/test files, install packages, mutate Linear, access hardware/private recordings, restart services, commit/push, or start DOE-91.

Verified baseline: current branch DOE-89/implement_full_telemetry_capture_and_open_derived_analytics; local HEAD and live origin both ac86c0e50b38e341ef36b0efa403db8815c93bbe; DOE-89 closeout f36ad75df0ab3238ea72a934dd14d06388ad3b08. Do not reset/checkout or disturb that branch. Producer contract 1.0.0, worker schema 1, 15 NativeEvent variants; PRODUCER-CONTRACT.md SHA-256 5e1ee634307a5afc5a0038a33227f7f89f7b5c83b66fd4f88d2e4b4785c72da4. Inspect telemetry_hooks.py and service registration/dispatch/state/raw-debug paths, plus visualization event_bus.py/contracts.py/workbench_bridge.py read-only.

Binding UD-01: DOE-91 delivers BOTH NiceGUI and Lichtblick; do not re-ask selection. UD-02: the user explicitly moved unachieved live/physical/concession checks to DOE-92 and closed DOE-89. Keep n14_validated=False, counter_semantics_validated=False, Stage 3B disabled and the physical gates visible. DOE-92's aggregate live report identifies a high-rate inferred_subpacket_skip flood and disconnect/capture-finalize lag; use generated stress inputs, never read/copy the personal capture, and do not repair those producer/capture defects under DOE-90.

Disposition changes_requested for design. Resolve F01–F06 in packet docs only:
- F01: fixed count AND byte bounds for every ring/queue/cache/latest/key set, including discontinuities and raw debug; bounded owned immutable DTOs; true O(1) admission independent of history/subscriber count; explicit oversize/drop policies and accounting.
- F02: exact typed bounded snapshot/poll/subscription APIs, independent cursors, fairness, byte limits, overload notices, maximum clients/idle cleanup, bad arguments and reader/thread/exception isolation.
- F03: exact late-attach/run/capture/reset/end/close behavior, pending old-run work, capture attribution limits and source-monotonic freshness during silence and capture-finalize lag.
- F04: startup/disabled/viz-independent lifecycle and flag truth table; raw privilege + producer armed/capture/generation gates, revocation/purge, no command/file/log side effects.
- F05: all producer variant/derived/state mapping, clocks/units/source identities and unvalidated flags; justify existing-seam reuse without assuming NativeEvent equals StreamEnvelope or copying the current bus's scanning/fanout path.
- F06: obligation-to-test matrix, deterministic multi-rate/flood fixtures, exact latency/heap/RSS/count/hash comparison method, rollback and DOE-91 handoff/acceptance gates.

HUB-CONTRACT.md contains concrete reviewer defaults, not approved requirements or measured results: 16 MiB total charged retention, eight subscribers, discontinuity 512 entries/2 MiB, raw 128 entries/1 MiB, default poll ceiling 128 records/256 KiB, ingest p99 <=250 microseconds and p99.9 <=1 ms, added service p99 <=1 ms, retained heap <=64 MiB / RSS increase <=128 MiB, close <=1 s. Refine/adopt them with bounded algorithms, full budget arithmetic and rationale before any implementation benchmark; propose a coherent alternative when justified. Do not weaken accepted producer/privacy contracts or present proposed numbers as achieved.

Preserve all existing files and prior review logs. Append a timestamped per-ID response TO DOE-90 Cycle 001 in /Users/joshc/develop/museboard/docs/plans/2026-12-09--shared-bounded-telemetry-hub/IMPLEMENTER-RESPONSES.md with actual doc changes, static checks, unresolved gaps and any genuine decision needed. Do not close reviewer findings or edit reviewer history. Routine engineering choices need no repeated user question.

Verify Markdown links/fences/whitespace, git diff --check and protected-source/history SHA-256 preservation. Do not run app/build/e2e/load suites or service/hardware probes for this prose-only pass.

End with ONE fenced ready-to-copy prompt for Codex naming your exact response timestamp/section, changed files, F01–F06 dispositions/evidence and scope. Request independent Cycle 002 design verification, append to this packet's REVIEW-FEEDBACK.md, and next handoff. If design is ready, Codex will report ready_for_user_implementation_approval and wait for explicit user approval before coding. DOE-90 closeout must ultimately hand off to DOE-91; no automatic downstream implementation.
```

### Final static verification receipt — 2026-12-09T21:01:06-06:00

All five new packet Markdown documents pass local-link, fence, trailing-whitespace
and filled-field checks (**exit 0**). Proposed ring arithmetic checks: **13.5 MiB**
ring charge + **1 MiB** latest reservation = **14.5 MiB**, below the proposed
**16 MiB** whole-hub charged limit. These are specification arithmetic checks,
not runtime memory measurements. All **658** pre-existing tracked-file SHA-256
hashes remain unchanged, HEAD is unchanged, and the only new paths are the five
files in this packet. `git diff --exit-code HEAD` and `git diff --check` exit 0;
the former covers tracked files, while the new docs were separately inspected.
No application, tests, existing docs/logs, private storage, active session,
Linear state or hardware was modified. Receipt: `static-verification.json` in
the temporary evidence folder above.

## 2026-12-09T22:28:28-06:00 — Cycle 002 — DOE-90 Phase A design-refinement verification

**Disposition: `changes_requested` — design refinement only. Next actor: Antigravity.**
This entry supersedes the standing latest-cycle pointer: latest cycle is **002**.
No DOE-90 implementation approval exists. The refinement makes substantial progress,
but several rules contradict the producer behavior or each other. No new user
feature decision is needed to correct them. UD-01 and UD-02 remain binding.

Reviewed submission: **2026-12-09T22:18:56-06:00 — Response to Cycle 001 — DOE-90
Phase A design refinement (F01–F06)** in [IMPLEMENTER-RESPONSES.md](IMPLEMENTER-RESPONSES.md),
and the actual current README, PLAN and HUB-CONTRACT. Author `addressed` claims
are independently assessed below; proposed code and test paths remain absent.

### Per-ID dispositions

| ID | Severity / blocking? | Reviewer disposition | Accepted progress / remaining outcome |
| --- | --- | --- | --- |
| F01 | High / blocks design readiness | partially_addressed | Fixed rings, separated latest slots, no occurrence-ID history, deterministic charging and the displayed 14.5 MiB arithmetic are useful. Bound helper scheduling and API metadata/work, and reconcile the complete counter reservation; details below. |
| F02 | High / blocks design readiness | partially_addressed | Typed bounded pull APIs, independent cursors and round-robin intent are established. Correct the reset origin and specify finite, fair progress when topics are empty or byte-blocked; clarify peek and paused leases. |
| F03 | High / blocks design readiness | partially_addressed | Capture attribution honesty, generation separation and silence thresholds are accepted directions. Freshness must advance from actual event callbacks, and failure visibility must account for the actual ErrorEvent termination path rather than assuming every loss sends disconnected. |
| F04 | High / blocks design readiness | partially_addressed | Default-off allocation/registration, visualization-independent startup, separate raw privilege and capture/generation/epoch gates are accepted design slices. Raw revocation must cover observed terminal failure before delayed final state; define a safe error projection. |
| F05 | Medium / blocks exact contract readiness | partially_addressed | All 15 variants plus derived/state are explicitly considered; immutable owned projections and separation from StreamEnvelope are justified. Correct the packet-metadata field count and document actual sources/fallbacks for fields absent from individual variants. No architecture rewrite requested. |
| F06 | High originally / no remaining independent blocker for this design-method slice | resolved | §6 supplies numerical targets, baseline/enabled parity, synthetic load profiles, measurement/failure discipline, removal and downstream closeout gates. This accepts the proposed verification methodology, not benchmark results or implementation. Extend its proving matrix with the correction cases below. |

### Concrete remaining corrections and proving cases

**F01 — Account for every owned bound, including deferred helper work.**

- HUB-CONTRACT §2.1, line 128 reserves **at most 32 fixed operational/discontinuity
  keys total**. §3.3, line 218 requires five per-family admission/ring counters:
  seven ring families already require **35 scalar counters**, before the nine
  discontinuity kinds, six ignored variants and global security/lifecycle counters.
  A nested representation could fit within the reserve, but its complete fixed
  dimensions and charge must be specified; the current 32-key table does not
  demonstrate that. Reconcile table, taxonomy and safety-margin use without
  losing independent producer/consumer/drop counts. The headline addition is
  correct; this is an incomplete reservation proof, not a measured memory overrun.
- §3.1, line 174 offers `poll_threadsafe`, `snapshot_threadsafe` and generic
  `call_on_loop` using thread-safe loop scheduling with **no pending-request cap**.
  Eight handles do not bound how many callbacks/futures one thread can enqueue
  before they execute. Set finite admission/in-flight limits **before scheduling**,
  with rejection, cancellation and close cleanup, charged metadata and bounded
  retained results; alternatively omit off-thread helpers and state a loop-only
  interface with an explicit downstream adapter boundary. Returned DTO ownership
  does not exempt still-pending hub helper work from the hub's isolation promise.
- Bound subscriber-name bytes and topic-input validation. `Iterable[...]` can
  contain arbitrarily many duplicates or never terminate; the current signature
  and validation text do not bound traversal or the name retained in a 4 KiB
  subscriber slot. Specify a finite input form or bounded validation/rejection
  policy. Make UTF-8/pre-copy checking explicitly bounded before copying input.
- Add static budget reconciliation and future synthetic cases for oversized names,
  duplicate/overlong topic input, scheduling floods, cancellation and close. These
  are refinements of F01's existing no-unbounded-deferred-work requirement.

**F02 — Fix cursor arithmetic and make every poll terminate with fair progress.**

- §1.3, line 84 makes `hub_seq` **1-based**, and §3.2 cursors denote the next
  unread sequence. But line 191 resets them to **0**. With a fresh generation's
  first retained sequence **1**, lines 192–196 calculate `missed = 1 - 0 = 1`
  despite no eviction. Define empty/first/next/oldest/reset sequence semantics
  consistently. Prove empty reset, first admission, several retained admissions
  before the next poll and genuine wrap; no fabricated or double-counted gap.
- Lines 198–199 say the first record larger than `max_bytes` means no record
  fits, then stop immediately. Counterexample: requested raw and EEG, first
  raw record charge **4,096 B**, EEG charge **512 B**, budget **1,024 B**. EEG
  fits. The early-return path does not specify round-robin advancement, so it
  does not establish the promised anti-starvation behavior. Define a bounded
  scan of eligible topic heads, retain byte-blocked records and allow fitting
  siblings to progress; define notices when all remaining heads are blocked.
- Also terminate when every requested topic is empty or no topic can advance:
  neither `max_records` nor `max_bytes` necessarily fills. State a finite
  no-progress bound and what happens when the next record exceeds the remaining
  budget rather than the original budget. Preserve strict order within each topic.
- Clarify whether `peek` may commit reset/overrun reconciliation and scheduler
  movement while leaving delivered-record positions unchanged; currently
  "leaves cursors unchanged for idempotent retry" conflicts with unconditional
  pre-read reconciliation. Define idle expiry for `paused=True` with
  `pause_exempt=False`, and which successful API calls renew each lease.
- Future proofs: empty poll; mixed empty/nonempty topics; small-budget fitting
  sibling; all heads blocked; repeated peek after overrun; reset without loss;
  ordinary and exempt pause expiry. These require design walkthroughs now,
  executable tests only after user coding approval.

**F03 — Derive freshness and failure state from notifications that exist.**

- §4.2, line 255 uses producer `stream_last_observed_monotonic_sec` from cached
  session state. Actual `AcquisitionService._observe` updates private stream
  state then dispatches each event (`service.py:1063–1068`);
  `_update_stream_state` (`1141–1154`) **does not broadcast a new session state**.
  An initial state with `last_observed=None` followed by uninterrupted EEG and
  no capture/control/lifecycle transition can therefore remain never-observed
  under the written rule. A later cached timestamp can likewise become stale
  while fresh events continue. Specify hub-owned per-stream availability and
  last-observed updates from callbacks, their reconciliation with later state
  snapshots and rejection policy, using source monotonic values and preserving
  real `0.0`, pending-spec, absent and unsupported distinctions.
- §4.1, line 249 incorrectly implies Bluetooth loss always dispatches a
  `ConnectionEvent(disconnected)` before capture drain. In
  `openmuse_session.py:409–422`, unexpected link loss raises ProtocolError;
  the trailing disconnected offer is bypassed on that exception.
  `openmuse_worker.py:117–120` instead emits **ErrorEvent**. The service dispatches
  that event and raises (`service.py:1068–1073`), then may await transport cleanup,
  `captures.stop_run` and store save before broadcasting terminal state
  (`service.py:928–952`). Handle the observable error as an immediate failure /
  pending-end signal with honest transport certainty and unknown finalization;
  do not label every generic error a proven BLE disconnect. A bare EOF/timeout
  need not provide an early event: document that observation limit rather than
  inventing a callback or claiming instant knowledge. Do not repair DOE-92 here.
- Future proofs must use real callback ordering: initial state → EEG-only
  callbacks → fresh → silence >2 s → stale → next EEG fresh, battery >15 s,
  no periodic control threshold; ErrorEvent **without disconnected** followed by
  deliberately delayed terminal state; ordinary disconnected and late attach.
  Retain the distinction between observed failure, unavailable evidence and
  completed capture finalization throughout the delay.

**F04 — Close the corresponding raw-privacy gap.**

- §5.3 revokes on disconnected/disarm/end, but the ErrorEvent path above can
  leave cached `latest_state` reporting armed recording while the service has
  internally switched raw debug off and is still draining capture. Existing raw
  ring contents could be polled against that obsolete authorization. On the
  observed terminal error, conservatively revoke/purge raw immediately and
  prevent later stale state from rearming that terminal run. Describe honest
  limits for producer termination that has not yet been signaled to this observer.
  Do not issue stop/disarm commands or add recording ownership to the hub.
- Row 13 calls error text "sanitized" but defines only a 256-byte truncation.
  Specify an allowlisted code/safe projection or omit upstream free text; mere
  truncation cannot establish the promised no-raw/no-private-text error boundary.
  Keep the accepted startup truth table and all existing raw gates intact.
- Future proof: arm and retain synthetic raw → ErrorEvent with no disconnected
  → delay final producer state → raw poll returns none, slots are cleared and
  safe failure state is visible; synthetic error text containing a sentinel must
  not leak that text into a default snapshot/log/error projection.

**F05 — Correct the exact mapping without changing its architecture.**

- §1.3, line 73 says **18** PacketTimingMeta fields; current AST has **20**,
  including `physical_discontinuity_before` and `discontinuity_occurrence_id`.
  Enumerate or unambiguously mirror the actual full field set. Ensure the
  independent `HubPacketTimingMeta` projection and charge description agree.
- Row 11 lists `observed_monotonic_sec` as a ConnectionEvent field, but
  `protocol.py:158–163` defines only `type`, `state`, `device_id` in addition to
  EventBase fields. Its observation clock comes from the **callback argument**.
  Likewise HubSamplePayload's uniform `source_tag`, units and nominal rate
  are not uniformly present on EegEvent (`189–203`). Document per-variant source,
  known constant or explicit absent/unknown fallback rather than implying every
  projection field can be read directly from every producer object. Preserve
  units, source clocks and unvalidated flags; no invented physical calibration.
- Future mapping proofs should include primary EEG without packet metadata,
  ConnectionEvent without an event timestamp and all 20 metadata fields, as well
  as existing 17-input mapping/immutability assertions. No new bridge/UI work.

### Independent checks, preservation and limits

- Re-read invoked skill/handoffs, AGENTS, Cycle 001 and the exact implementer
  response, current packet and relevant producer/protocol/app/visualization code.
  Required repo context from this continuing review was checked against unchanged
  tracked sources; relevant process, scope and validation instructions refreshed.
- `git diff --exit-code HEAD` and `git diff --check`: **exit 0**. The packet is
  untracked, so an empty tracked diff alone does not verify its prose. All five
  packet documents were separately checked: **24 local links valid**, balanced
  fences, no trailing whitespace. No remote links were fetched in this cycle.
- Python 3 static arithmetic/AST/design walkthrough script: **exit 0**.
  Ring reserve **14,155,776 B** + latest reserve **1,048,576 B** =
  **15,204,352 B <= 16,777,216 B**. AST confirms 20 metadata fields, no
  ConnectionEvent observation-time field and no state broadcast inside
  `_update_stream_state`. Literal cursor/budget/counter calculations reproduce
  the counterexamples above. These are specification/source checks, **not
  execution of the absent hub or proof of performance**. The initial `python`
  interpreter lookup failed (127); rerun with installed `python3` succeeded.
- Before append, reviewer history SHA-256 matched the supplied
  **7b85e30116c5b60ad3b3f87abd0b64f5f3f86d71adb3537c7d090e02f0f77cc3**;
  producer contract SHA-256 matched
  **5e1ee634307a5afc5a0038a33227f7f89f7b5c83b66fd4f88d2e4b4785c72da4**.
  All **658** pre-existing tracked hashes from Cycle 001 and all **663** files
  in this cycle's baseline matched before append; HEAD remains
  **ac86c0e50b38e341ef36b0efa403db8815c93bbe**. Final checks below verify the
  original **18,699-byte** feedback prefix and every other file unchanged.
- Temporary evidence: `/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-doe90-cycle002-f97ips5t/`.
  `static-verification-before-append.json` records arithmetic, AST and hashes;
  `static-verification-final.json` records final preservation checks.
- No app/test edits, app imports, app/unit/build/e2e/load/benchmark runs, service
  probes/reloads, private data access, Linear reads/writes, hardware, installs,
  commits/pushes or DOE-91 work in this cycle. DOE-92 physical/live/firmware/
  counter/finalization obligations remain open; none block this docs-only
  refinement or become passed by it. No implementation authorization is granted.

### Next handoff — design corrections, then Cycle 003

```text
FOR ANTIGRAVITY — IMPLEMENTER

Continue DOE-90 Phase A in /Users/joshc/develop/museboard; packet /Users/joshc/develop/museboard/docs/plans/2026-12-09--shared-bounded-telemetry-hub. Codex is the independent Reviewer/Coordinator; the human relays prompts.

Read /Users/joshc/develop/museboard/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md and references/handoffs.md beside it, repo AGENTS.md and required docs, packet README.md / PLAN.md / HUB-CONTRACT.md and standing instructions. Read REVIEW-FEEDBACK.md section "2026-12-09T22:28:28-06:00 — Cycle 002 — DOE-90 Phase A design-refinement verification" and your IMPLEMENTER-RESPONSES.md section "2026-12-09T22:18:56-06:00 — Response to Cycle 001 — DOE-90 Phase A design refinement (F01–F06)".

Disposition: changes_requested. Existing authority: DESIGN REFINEMENT ONLY; no DOE-90 coding approval exists. F01–F05 are partially_addressed; F06 is resolved for the design verification methodology, with all performance gates still unmeasured. Preserve accepted slices and extend their proving matrix with the new cases.

Correct packet docs only:
- F01: reconcile all fixed counter dimensions/charges with the 32-key reservation; bound subscriber names/topic-input traversal; bound off-thread pending work before scheduling (including cancellation/close), or explicitly choose a loop-only API. Retain full byte/count/heap distinctions and O(1) producer isolation.
- F02: align 1-based records and reset cursors so reset invents no loss; specify finite no-progress termination and fair delivery of fitting sibling topics when another head exceeds byte budget; clarify peek reconciliation and all paused/idle lease cases.
- F03: advance hub freshness from actual sensor callbacks and reconcile state snapshots; current service does not broadcast state per sample. Model ErrorEvent-without-disconnected before slow finalization, and honestly state EOF/timeout observation limits. Do not repair DOE-92 or invent unavailable producer notifications.
- F04: conservatively revoke/purge raw on observed terminal failure before final state, prevent stale rearming, and define a safe allowlisted error projection instead of relying on truncation. Preserve default-off/viz-independent startup and capture/generation/privilege gates.
- F05: correct all 20 PacketTimingMeta fields, ConnectionEvent's callback-supplied clock, and per-variant sources/constants/unknown fallbacks for normalized sample fields. Preserve the accepted immutable DTO and separate bridge architecture.

Verify the exact counterexamples/proving cases in Cycle 002 with bounded static/literal walkthroughs, Markdown links/fences/whitespace, arithmetic/AST as relevant, git diff --check and source/history SHA-256 preservation. No application/test edits or imports, suites/build/e2e/benchmarks, service changes/probes, private recordings, hardware, installs, Linear mutations, commits/pushes or DOE-91 work. Preserve unrelated work, active sessions and legacy four-channel capture/CSV/markers/v1 reviews.

Baseline: HEAD ac86c0e50b38e341ef36b0efa403db8815c93bbe; producer 1.0.0 / wire schema 1 / 15 NativeEvent variants. UD-01: DOE-91 delivers BOTH NiceGUI and Lichtblick. UD-02: remaining physical/live MS-03, fw 3.1.29 CONTROL/0x88/0x53, Stage 3B, N13/N14/N17 and reported counter/finalization investigations remain DOE-92, with unvalidated flags intact. Do not re-ask settled choices or reblock DOE-90 on the moved hardware scope.

Append a timestamped per-ID response TO Cycle 002 in this packet's IMPLEMENTER-RESPONSES.md, with addressed/partially_addressed/disputed_with_evidence/blocked, actual changed paths, checks/exits and limitations. Do not edit reviewer history or declare reviewer closure. Reconcile README/PLAN readiness claims with the actual outstanding findings. No new user decision is required for these design corrections; explicit user implementation approval follows independent readiness.

End with ONE fenced copyable Codex prompt naming your exact response section, changed files, F01–F05 corrections, preserved F06 and evidence; request independent Cycle 003 verification, append to REVIEW-FEEDBACK.md and next handoff. If ready, Codex reports ready_for_user_implementation_approval and waits for explicit user approval; neither AI starts coding. DOE-90 implementation acceptance and authorized closeout must precede a DOE-91 kickoff.
```

## 2026-12-09T23:01:49-06:00 — Cycle 003 — DOE-90 Cycle 002 design-correction verification

**Disposition: `changes_requested`. Next actor: Antigravity, design docs only.**
Latest cycle is **003**, superseding earlier latest-cycle pointers. F01, F03,
F04 and F05 are now **resolved for design**, and F06 remains resolved for design
verification methodology. **F02 remains partially addressed / blocking**: the
written round-robin algorithm can starve a ready topic, and raw-ring purge/rearm
needs explicit sequence/cursor reconciliation. No user feature decision is needed.
No DOE-90 implementation approval exists; neither AI grants it.

Reviewed author submission: [IMPLEMENTER-RESPONSES.md](IMPLEMENTER-RESPONSES.md)
section **2026-12-09T22:49:58-06:00 — Response to Cycle 002 — DOE-90 Phase A
design corrections (F01–F05; F06 preserved)**, actual updated README, PLAN and
HUB-CONTRACT, prior Cycle 002, and the unchanged producer/application seams.
All proposed hub classes/tests and numerical gates remain unimplemented/unmeasured.

### Per-ID reviewer dispositions

| ID | Severity / blocking? | Disposition | Independently verified design outcome |
| --- | --- | --- | --- |
| F01 | High originally / no remaining design blocker in this slice | resolved | §1.1 removes hub-owned off-thread scheduling; §2 enumerates fixed counter dimensions, metadata reserve, finite topic/name validation and bounded UTF-8 checks. Arithmetic reconciles to 75 scalar counters and 15,204,352 B total nominal charge. This is charged accounting, not measured CPython heap/RSS. |
| F02 | High / blocks design readiness | partially_addressed | 1-based reset/wrap, byte-blocked sibling progress, finite empty/all-blocked termination, peek non-commit and three lease cases are corrected. The exact mutable round-robin scan still violates fairness; raw purge/rearm cursor semantics remain incomplete. Required corrections below. |
| F03 | High originally / no remaining design blocker in this slice | resolved | §4 now updates hub freshness from admitted callbacks, reconciles producer timestamps, distinguishes ErrorEvent failure from confirmed disconnected and final capture state, and discloses silent EOF/timeout observation limits. Source ordering supports that distinction. These are design rules awaiting implementation proof. |
| F04 | High originally / no remaining privacy-design blocker in this slice | resolved | ErrorEvent/disconnected/end purge and terminal raw latch prevent stale producer state from rearming that run; error projections retain fixed codes/time/sequence and zero upstream message text. Default-off/viz-independent assembly and the six gates remain. Raw cursor recovery is carried under F02; this closure does not assert that functionality has been implemented. |
| F05 | Medium previously / no remaining mapping-design blocker | resolved | Enumerated metadata fields match all 20 current AST fields exactly; ConnectionEvent uses the callback clock; the variant table explicitly distinguishes event fields, constants and unknown/absent legacy fallbacks. Immutable ownership and bridge separation are preserved. |
| F06 | No remaining design-methodology blocker | resolved, preserved | Synthetic Nominal/Flood profiles, baseline/enabled count/hash/completeness parity, latency/heap/RSS/close targets, failure/inconclusive discipline and authorized downstream closeout remain specified. No performance, service parity or hardware pass is claimed. |

### F02 — Finish the scheduler and purge/cursor rules

**1. Freeze the scan origin; the specified loop currently skips a ready topic.**

HUB-CONTRACT §3.3, lines **227–234**, defines `idx = (rr + offset) % M` inside
the inner scan and then changes `rr = (idx + 1) % M` after every delivered record.
The next `offset` therefore uses a different origin during the same pass.

Literal counterexample, with three topics continuously ready, every record
charged **512 B**, initial `rr=0`, no raw gating and enough byte budget:

| Inner offset | `rr` before calculation | Calculated topic index | `rr` after delivery |
| --- | ---: | ---: | ---: |
| 0 | 0 | 0 | 1 |
| 1 | 1 | 2 | 0 |
| 2 | 0 | 2 | 0 |

- With `max_records=3`, the poll returns **[0, 2, 2]**, never topic 1, and persists
  `rr=0`. The next poll repeats this, even though topic 1 remains ready.
- With the default **128 records / 262,144 B**, the first indices are
  **[0, 2, 2, 0, 2, 2, ...]**, delivering **[43, 0, 85]** records by topic and
  again persisting `rr=0`. Four consecutive literal polls reproduced exactly
  that distribution. Initial bounded backlog can cover each poll; generated
  admissions between polls keep the three heads ready. No unbounded source
  buffer or actual hardware is needed to demonstrate the scheduling defect.
- This contradicts the existing anti-starvation / one-record-per-topic-per-pass
  requirement. It is continuation of F02, not a new product requirement.

**Required outcome:** Freeze a local `scan_start` for the whole inner pass and
track a distinct `next_rr` for the next pass/poll, or give an equivalently precise
bounded scheduler. Advancing the next start must not change which remaining
topics are visited in the current pass. Define deterministic topic ordering for
the accepted container forms and how a saved rotation applies to topic subsets.
Retain byte-blocked-head skipping, finite no-progress exits, per-topic ordering,
independent cursor/drop accounting and peek's no-commit behavior.

**Proving cases:** Reproduce the three-topic failure before the correction and
show every ready topic progresses after it. Include all-ready topic counts
**1..7**, different starting rotations and `max_records=1,2,3,7,128`, especially
polls that stop mid-pass; repeated polls under flood; empty topics, fitting and
byte-blocked siblings, and all-blocked termination. In equal-size, continuously
ready cases with ample bytes, a correct round robin distributes a batch with
per-topic counts differing by at most one. A static reference walkthrough with
an immutable per-pass origin passed those all-ready combinations; it is not hub
code or a runtime benchmark. Add the cases to the future proving matrix.

**2. Specify sequence/epoch reconciliation after a raw privacy purge.**

§3.2, lines **201–209**, defines oldest/newest/next from the number `k` of
accepted records and resets cursors only on **hub generation** changes. §5.3,
line **327**, clears raw slots/count and changes **raw_epoch**, including on
disarm or capture change while the same run/generation continues. It does not
define the resulting raw sequence boundary or subscriber epoch reconciliation.
The no-purge `oldest=max(1,k-N+1)` formula cannot by itself describe this state.

Concrete same-run example: admit raw **1..3**, a caught-up reader has cursor
**4**, disarm/purge, then rearm and admit one new raw frame. If admission numbering
restarts at 1 without resetting that reader's epoch/cursor, `cursor=4 >= next=2`
skips the new frame. If numbering continues at 4 but the unqualified `k` formula
still advertises oldest 1, slots 1..3 are already purged and cannot be read.
These are consequences of the two incomplete interpretations, not claims that
either absent implementation already behaves that way.

**Required outcome:** Explicitly choose the sequence domain across raw epochs,
define empty/oldest/newest/next from actual retained entries after purge, and
reconcile each reader's raw epoch/cursor on pull without producer-side subscriber
fanout. A privacy purge must yield a raw-revoked/reset notice, never expose old
bytes, and never fabricate ring overrun / physical-loss counts for intentional
revocation. Preserve peek semantics. Prove disarm/rearm and capture #1→#2 within
one run for both caught-up and stalled handles, a peek before auto-advance,
an empty poll between purge and rearm, then wrap/real eviction in the new epoch.
The terminal raw latch must still prevent rearm after error/disconnect/end.

No other architecture or producer/capture redesign is requested. Preserve the
newly resolved F01/F03/F04/F05 and previously resolved F06 design slices.

### Independent verification and preservation

- Read invoked skill/handoffs, AGENTS, exact Cycle 002/author-response sections,
  all three current design documents, protocol/hooks and relevant service/app/
  visualization seams read-only. Required repo context from this continuing
  review was checked against the unchanged tracked baseline; no stale memory
  completion restriction supersedes current UD-02.
- Compared current files against Cycle 002's baseline plus its final feedback
  hash. **Exactly four submission files changed:** HUB-CONTRACT.md, PLAN.md,
  README.md and IMPLEMENTER-RESPONSES.md. All **658** pre-existing tracked files
  remain byte-identical to Cycle 001. HEAD remains
  **ac86c0e50b38e341ef36b0efa403db8815c93bbe**. No hub application/test files exist.
- Before reviewer append, all **663** files in this cycle's baseline were
  unchanged. Reviewer history matched supplied SHA-256
  **4d36bec76be0314e0c96aaf29fcf7cc5aa350c829d0ffb06766090802495db22**;
  producer document matched
  **5e1ee634307a5afc5a0038a33227f7f89f7b5c83b66fd4f88d2e4b4785c72da4**.
  Final checks verify the original **37,792-byte** feedback prefix and all other
  **662** baseline files unchanged, with no new repository files.
- Static Markdown checks before append: **five documents, 24 valid local links,
  balanced fences, no trailing whitespace; exit 0**. `git diff --check` and
  `git diff --exit-code HEAD`: **exit 0**. The packet remains untracked and was
  checked separately; empty tracked diffs do not establish packet correctness.
- `uv run --no-sync python` stdlib-only arithmetic/AST/literal verification:
  corrected run **exit 0**. Rings **14,155,776 B** + accounted non-ring
  **333,056 B** + reserve headroom **715,520 B** = **15,204,352 B <= 16 MiB**.
  Counter dimensions sum **75**; nominal six-header/scalar charge **984 B** fits
  the **4,096 B** reservation. These are the specified charge model, not actual
  object heap measurements. AST confirms all **20** metadata names in order,
  **15** NativeEvent variants and no ConnectionEvent timestamp attribute.
  Reset/wrap, threshold/lease boundary and fitting-sibling literal cases pass;
  the literal proposed scheduler reproduces the F02 defect above.
- An initial reviewer validator attempt exited **1** because its field-name
  regex excluded digits and therefore missed `raw_pkt_unknown1_hex`; it also
  emitted a warning from an extraneous assertion. The corrected validator
  includes digits and removes that assertion. No contract edit was made to
  obtain the successful rerun. This was a reviewer-check defect, not an author
  metadata defect or a passing scheduler test.
- Evidence directory:
  `/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-doe90-cycle003-r3axlkr6/`.
  `baseline.json` and `static-verification-before-append.json` contain hashes,
  arithmetic, AST results and counterexample traces;
  `static-verification-final.json` records final append/preservation checks.
- No application imports/constructors, application/test edits, suites/build/e2e,
  benchmarks, services/probes/reloads, private recordings/DB, Linear requests or
  mutations, hardware, installations, commits/pushes or DOE-91 work. Portable
  runtime and physical evidence are unclaimed. UD-01 remains BOTH NiceGUI and
  Lichtblick; UD-02 retains the DOE-92 live/firmware/physical/concession gates and
  false validation flags. No user selection needs repeating.

### Next copyable handoff

```text
FOR ANTIGRAVITY — IMPLEMENTER

Continue DOE-90 Phase A in /Users/joshc/develop/museboard, packet /Users/joshc/develop/museboard/docs/plans/2026-12-09--shared-bounded-telemetry-hub. Codex is the independent Reviewer/Coordinator; the human relays prompts.

Read /Users/joshc/develop/museboard/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md and references/handoffs.md beside it, repo AGENTS.md and required docs, packet README.md / PLAN.md / HUB-CONTRACT.md and standing instructions. Read REVIEW-FEEDBACK.md section "2026-12-09T23:01:49-06:00 — Cycle 003 — DOE-90 Cycle 002 design-correction verification" and your IMPLEMENTER-RESPONSES.md section "2026-12-09T22:49:58-06:00 — Response to Cycle 002 — DOE-90 Phase A design corrections (F01–F05; F06 preserved)".

Disposition: changes_requested. Authority: DESIGN REFINEMENT ONLY; no DOE-90 implementation approval exists. F01/F03/F04/F05 are resolved for design, F06 remains resolved for verification methodology, and F02 is partially_addressed / blocking. Preserve those resolved slices and all unmeasured performance gates.

Correct F02 in packet docs only:
1. HUB-CONTRACT §3.3 changes rr during the same (rr+offset)%M scan. Three ready topics produce [0,2,2] for max_records=3; default 128-record polls deliver [43,0,85] and keep rr=0 repeatedly. Freeze each pass's scan origin and track next_rr separately, or specify an equivalent bounded fair algorithm. Define topic ordering/subset rotation. Retain finite no-progress exits, fitting-sibling byte-budget progress, per-topic order, independent accounting and peek non-commit.
2. Define raw purge/rearm sequence/epoch/cursor semantics within an unchanged run/hub generation. With old raw seq1..3 and cursor4, naive restart skips new seq1; naive continued k-based oldest advertises purged slots. Specify actual retained bounds, reader epoch reconciliation on pull, revocation notices and peek behavior, separating intentional purge from overrun/physical loss. Preserve terminal raw revocation and zero old-byte delivery.

Run static literal walkthroughs for 1..7 ready topics, different starts, max_records 1/2/3/7/128, mid-pass truncation and repeated polls; empty/byte-blocked siblings; disarm/rearm and capture #1->#2 with caught-up/stalled readers, peek, empty-after-purge and later true wrap. Extend the future test matrix, reconcile README/PLAN status and verify links/fences/whitespace, arithmetic, git diff --check and SHA-256 preservation. Do not write application/test code or run suites/benchmarks for this design pass.

Preserve HEAD ac86c0e50b38e341ef36b0efa403db8815c93bbe, producer 1.0.0 / wire schema1 / 15 variants, all source contracts, unrelated work, legacy capture/CSV/markers/v1 reviews, private storage and active sessions. UD-01: DOE-91 delivers BOTH NiceGUI and Lichtblick. UD-02: DOE-92 retains live fw3.1.29 CONTROL/0x88/0x53, Stage3B, N13/N14/N17 and counter/finalization investigations, with unvalidated flags intact. No application imports, service probes/reloads, hardware/private data, installs, Linear mutations, commits/pushes or DOE-91 work.

Append a timestamped per-ID response TO Cycle 003 in IMPLEMENTER-RESPONSES.md with F02 addressed/partially_addressed/disputed_with_evidence/blocked, actual changed paths, checks/results, limitations and preserved resolved findings. Do not edit reviewer history or declare reviewer acceptance. No new user feature decision is needed.

End with ONE fenced copyable Codex prompt naming your exact response section, changed files, F02 corrections and preserved F01/F03–F06. Request independent Cycle 004 design verification, reviewer-log append and next handoff. Only after design readiness may Codex report ready_for_user_implementation_approval and wait for explicit user approval; neither AI starts coding. DOE-90 implementation acceptance and authorized closeout precede the DOE-91 kickoff.
```

## 2026-12-09T23:29:48-06:00 — Cycle 004 — DOE-90 F02 correction verification and design readiness gate

**Disposition: `ready_for_user_implementation_approval`. Next actor: user.**
Latest cycle is **004**, superseding earlier latest-cycle pointers. **F01–F06
are resolved for the reviewed Phase A design.** No blocking design correction
remains from these findings. **DOE-90 implementation has not been approved,
started or verified by this review.** Neither AI grants that authority.

Reviewed submission: [IMPLEMENTER-RESPONSES.md](IMPLEMENTER-RESPONSES.md)
section **2026-12-09T23:24:08-06:00 — Response to Cycle 003 — DOE-90 Phase A
F02 design corrections (F01, F03–F06 preserved)**, actual current README, PLAN
and HUB-CONTRACT, prior Cycle 003 and preserved producer/application sources.
The current contract is sufficiently specified to request user approval for
the bounded DOE-90 software implementation. This is not software acceptance,
a performance result, hardware validation, Linear closeout or a DOE-91 kickoff.

### Per-ID dispositions and design evidence

| ID | Severity / blocking status | Disposition | Independent verification |
| --- | --- | --- | --- |
| F01 | High originally / no remaining design blocker | resolved, preserved | Fixed ring/count/byte limits, 75 fixed scalar counters, complete 1 MiB non-ring reservation, bounded input checks and strict loop-only APIs remain. Nominal charged total remains 15,204,352 B <= 16 MiB; no unbounded hub-owned off-thread helper queue was reintroduced. |
| F02 | High previously / no remaining design blocker | resolved | §3.3 freezes each pass's scan origin and commits the next canonical rotation separately; §3.2 scopes raw sequences by generation/epoch, derives bounds from retained entries and reconciles reader epochs lazily on raw pull. Independent literal scheduler/raw walkthroughs below pass the prior counterexamples and boundary cases. |
| F03 | High originally / no remaining design blocker | resolved, preserved | Callback-driven freshness, source-monotonic thresholds, availability distinctions, honest capture attribution, run isolation, failed/disconnected pending-finalization states and silent EOF/timeout observation limits remain. No producer finalization repair or invented callback is required. |
| F04 | High originally / no remaining design blocker | resolved, preserved | Default-off/viz-independent assembly, explicit raw privilege and active capture/generation gates, terminal revocation latch and safe error projection remain. Epoch reset addresses cursor recovery without weakening immediate purge or allowing stale terminal rearm. |
| F05 | Medium originally / no remaining design blocker | resolved, preserved | All 15 NativeEvent variants plus derived/session state remain mapped; exact 20 metadata fields match source AST. Immutable owned DTOs, per-variant clocks/units/fallbacks and explicit DOE-91 translation boundary remain. Raw envelopes now explicitly identify their epoch; non-raw envelopes use raw_epoch=None. |
| F06 | No remaining design-methodology blocker | resolved, preserved | Synthetic proving matrix includes corrected scheduler/epoch cases. Nominal/Flood profiles, disabled/enabled parity, numerical gates, failure/inconclusive discipline, rollback and authorized closeout sequence remain. All runtime metrics are explicitly unmeasured. |

### F02 independent literal walkthroughs

- **Fairness:** §3.3 canonical normalization removes set/caller-order variance.
  The saved canonical index maps to the first requested canonical topic at or
  after it, wrapping when needed. Within a pass, `scan_start` remains immutable;
  `next_start` updates only after the pass. Stopping mid-pass preserves the
  successor of the last delivery for the next poll. No recurrence of the old
  `[0,2,2]` scan was found.
- **Three-topic case:** successive 128-record polls produce **[43,43,42]**,
  **[43,42,43]**, **[42,43,43]**, totaling **[128,128,128]**. The model passes
  **140 combinations** of 1..7 ready topics, each starting rotation and record
  limits 1/2/3/7/128, over **560 polls**; both batch and cumulative equal-charge
  distributions differ by at most one. An additional **889** checks cover every
  nonempty subset of seven canonical topics at every saved canonical start.
- **Finite budget/empty behavior:** all-empty and all-blocked polls terminate;
  empty siblings do not prevent a ready topic from progressing; a blocked
  4,096 B raw head does not prevent a fitting 512 B EEG head under a 1,024 B
  budget. Remaining-byte-budget exhaustion retains blocked heads. Walkthroughs
  bound inspections by `M * (max_records + 1)`, with `M <= 7`; no producer-side
  consumer callback or fanout is introduced.
- **Raw purge/rearm:** §3.2 now defines a separate `(hub_generation, raw_epoch)`
  sequence domain, empty state with `next_seq=1` and no advertised oldest/newest,
  append bounds based on retained count, and reader `last_seen_raw_epoch`.
  Caught-up cursor4 and stalled cursor1 both reconcile an old epoch to cursor1
  with a revocation notice and no intentional-purge overrun. Newly rearmed seq1
  is delivered whether the reader polled during the empty disarmed interval or
  first polls after rearm. Repeated peek returns the same frame/notice without
  committing reader state; auto-advance subsequently commits epoch/cursor.
- **Preserved loss/privacy distinctions:** a non-raw subset pull does not
  acknowledge an unseen raw epoch. Multiple unseen revocations can collapse to
  the bounded previous/current-epoch notice. After **135** new-epoch admissions
  into **128** slots, oldest is **8** and the stalled reader counts **7** actual
  new-epoch evictions once; repeated caught-up reads add no gap. Capture changes
  use the same epoch rule. Terminal error/disconnected/end still forbids rearm.
- These are executable **literal specification models**, not application tests
  or proof of actual hub behavior. Working copies of reader state start from
  the existing cursor/epoch values; the contract's raw-only reconciliation rule
  means a non-raw poll must preserve the unseen raw epoch. Future implementation
  tests must exercise those cases through the real hub and service seams.

### Static verification and preservation

- Read skill/handoffs, AGENTS, exact Cycle 003/author-response sections and current
  packet. Required repo context from the continuing review remains identical in
  the tracked baseline; relevant producer hooks/protocol/service and process/
  validation boundaries were checked read-only. No external API behavior or
  physical outcome was inferred from the literal model.
- Current submission changes are exactly the four claimed packet files:
  HUB-CONTRACT.md, PLAN.md, README.md and IMPLEMENTER-RESPONSES.md. All **658**
  pre-existing tracked-file hashes remain unchanged from Cycle 001; no proposed
  `backend/telemetry_admin/` or `backend/tests/telemetry_admin/` path exists yet.
  HEAD remains **ac86c0e50b38e341ef36b0efa403db8815c93bbe**.
- Before append, all **663** current baseline files matched. Reviewer log matched
  **d7cf02d388a3629148c7c0f0a7f76d2f0707b59d78267ae32587394021e8e026**;
  producer document matched
  **5e1ee634307a5afc5a0038a33227f7f89f7b5c83b66fd4f88d2e4b4785c72da4**.
  Final checks verify the original **53,366-byte** reviewer-history prefix and
  all other **662** baseline files unchanged, without new repository files.
- Five-doc Markdown local-link/fence/trailing-whitespace checks: **exit 0**,
  **25 valid local links** before append. Arithmetic/AST/preservation script:
  **exit 0**. Rings **14,155,776 B** + accounted non-ring **333,056 B** + headroom
  **715,520 B** = **15,204,352 B <= 16,777,216 B**; counter dimensions total **75**.
  AST rechecks **15** NativeEvent variants and all **20** metadata names in order.
  `git diff --check` and `git diff --exit-code HEAD`: **exit 0**; untracked packet
  docs were inspected separately. No failed reviewer checks in this cycle.
- `uv run --no-sync python .../verify_literal.py`: **exit 0**. Stdlib-only
  temporary script and receipts are in
  `/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-doe90-cycle004-86u96ex9/`:
  `verify_literal.py`, `literal-walkthroughs.json`, `baseline.json`,
  `static-verification-before-append.json`, `static-verification-final.json`.
  No application modules were imported or constructors invoked.
- No application/test code edits, app suites/build/e2e/benchmarks, service probes/
  reloads, private DB/recordings, hardware, Linear requests/mutations, installs,
  commits/pushes or DOE-91 work. All latency, service parity, heap/RSS, cleanup
  and real-client integration claims still require later implementation evidence.

### Approval and downstream gates

1. **User decision now:** explicitly approve or decline the reviewed DOE-90 Phase A
   **software-only** implementation: proposed hub module family, minimal app
   lifespan wiring and synthetic proving suites in PLAN/HUB-CONTRACT. This entry
   supplies readiness evidence only. The current user request explicitly keeps
   coding behind that approval; the invoked skill also states **"Neither AI
   grants user authorization."** No new track or hardware decision is needed.
2. After actual approval, record its exact provenance and bounded scope before
   implementation. Preserve source/consumer separation and meaningful behavior
   tests. Inspect test side effects and use isolated DB **and** recordings root;
   protect any active session before reload-sensitive edits. The current review
   does not authorize such edits, service restarts or hardware access.
3. Independently verify the implementation, including the §6 numerical gates and
   preservation contracts, before software acceptance. Current 14.5 MiB charge
   arithmetic is not measured heap/RSS or a hard-real-time guarantee. A missed
   gate requires evidence-backed investigation, not a post-hoc relaxed threshold.
4. UD-01 remains DOE-91 **BOTH NiceGUI AND Lichtblick**. UD-02 keeps all moved
   live MS-03/firmware/Stage 3B/N13/N14/N17/counter/finalization duties in DOE-92,
   with `n14_validated=False`, `counter_semantics_validated=False`, Stage 3B
   disabled and other unvalidated states intact. No synthetic result closes them.
5. Only after independent DOE-90 implementation acceptance and authorized docs/
   Linear closeout, provide the verified DOE-91 kickoff. DOE-91 is not started
   by this readiness decision. No commit/push or Linear mutation is authorized.

This entry is the current readiness record. Earlier README/PLAN submission status
and review history remain preserved; no further design pass or mandatory status
housekeeping is required before the user decides.

### Copyable approval-gate handoff

```text
FOR ANTIGRAVITY — IMPLEMENTER

Work in /Users/joshc/develop/museboard on DOE-90 Phase A.
Packet: /Users/joshc/develop/museboard/docs/plans/2026-12-09--shared-bounded-telemetry-hub.
Codex is independent Reviewer/Coordinator; the human relays prompts.

Read /Users/joshc/develop/museboard/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md and references/handoffs.md beside it, repo AGENTS.md and required docs, packet README.md / PLAN.md / HUB-CONTRACT.md and standing instructions. Read REVIEW-FEEDBACK.md section "2026-12-09T23:29:48-06:00 — Cycle 004 — DOE-90 F02 correction verification and design readiness gate", following your IMPLEMENTER-RESPONSES.md section "2026-12-09T23:24:08-06:00 — Response to Cycle 003 — DOE-90 Phase A F02 design corrections (F01, F03–F06 preserved)".

Disposition: ready_for_user_implementation_approval. Codex resolved F02 and preserved resolved F01/F03–F06 for design. The frozen-origin scheduler and raw-epoch rules passed independent static/literal checks. These checks are not application tests, measured performance or software acceptance.

NO DOE-90 implementation approval exists. This handoff does not grant it. No further design correction is requested. Wait for the user's explicit approval of the reviewed Phase A software-only scope before coding or running implementation checks. Do not infer approval from DOE-89 Done, dependency status, this handoff or the readiness verdict. If acknowledging this gate in IMPLEMENTER-RESPONSES.md, append only an honest timestamped acknowledgment; do not invent user approval or rewrite reviewer history.

Preserve HEAD ac86c0e50b38e341ef36b0efa403db8815c93bbe, producer contract1.0.0 / wire schema1 / 15 variants, all source contracts, unrelated work, private storage, active sessions and four-channel capture/CSV/marker/v1-review behavior. UD-01: DOE-91 delivers BOTH NiceGUI and Lichtblick. UD-02: DOE-92 retains the moved live fw3.1.29 CONTROL/0x88/0x53, Stage3B, N13/N14/N17 and counter/finalization obligations with unvalidated flags intact.

After actual user approval, record its exact provenance/scope, then follow the approved PLAN/HUB-CONTRACT and preserve all verification gates. Runtime checks require inspected side effects and disposable DB AND recordings root; protect an active session before reload-sensitive edits. No hardware, private-data access, Linear mutation, commit/push, producer/capture repair or DOE-91 work is authorized by this prompt. Independent DOE-90 implementation acceptance and authorized closeout must precede the DOE-91 kickoff.

Current next actor: user. No implementation work starts while approval is absent.
```

## 2026-12-10T01:47:02-06:00 — Cycle 005 — DOE-90 Phase A independent software verification

**Disposition: `changes_requested`. Next actor: replacement Codex implementer.**
Latest cycle is **005**. F01–F04 are verified for the software cases inspected
and exercised below. F05 needs a derived-projection correction; F06 remains
incomplete, with benchmark qualification and browser verification gates open.
**DOE-90 is not independently accepted; no closeout or DOE-91 kickoff is authorized.**

Reviewed response: [IMPLEMENTER-RESPONSES.md](IMPLEMENTER-RESPONSES.md) section
**2026-12-10T01:27:48-06:00 — Response to Cycle 004 — DOE-90 Phase A replacement
implementation and software verification**, all 21 implementation/doc/test paths,
current PLAN/HUB-CONTRACT and accepted predecessor contracts. The separate
replacement Codex instance is now Implementer; this Codex remains independent
Reviewer/Coordinator. Human relay and artifact ownership remain unchanged.

**Current authority:** existing user approval recorded at **2026-12-09T23:52:25-06:00**,
citing the **2026-12-09T23:48:51-06:00** user prompt, covers Phase A software-only
implementation and its bounded corrections. Approval persists; do not ask again.
Earlier design-only/approval-absent entries are historical. No hardware, private
replay, Stage 3B, producer/capture remediation, Linear writes, commits/pushes or
DOE-91 work was authorized for this independent review.

### Per-ID implementation dispositions

| ID | Severity / blocking status | Disposition | Evidence / scope |
| --- | --- | --- | --- |
| F01 | No new blocker in reviewed functional slice; load qualification is F06 | verified in reviewed software cases | Fixed seven rings, bounded latest/derived/version keys, count/charge limits, finite pre-copy guards, immutable projections and loop-thread rejection inspected. Saturation/oversize/churn tests pass; no forbidden visualization/UI/bridge imports. This does not certify full-rate heap/latency behavior. |
| F02 | No new blocker in reviewed functional slice | verified in reviewed software cases | Actual frozen-origin scheduler, canonical subsets, 1-based generation/raw-epoch resets, peek, fitting siblings, finite blocked/empty returns, independent gaps and leases pass the independent full suite, including the new hub cases. |
| F03 | No new blocker in reviewed functional slice | verified in reviewed software cases | Callback/source-clock freshness, real zero, run/capture separation and ErrorEvent-before-delayed-finalization behavior pass synthetic tests; silent EOF observation limits remain explicit. No physical disconnect/counter claim is accepted. |
| F04 | No new blocker in reviewed functional slice | verified in reviewed software cases | Default-off/headless lifespan and all 16 flag combinations, separate raw privilege/capture/generation gates, immediate purge/terminal latch, safe error projection and teardown tests pass. Existing browser failure below prevents a blanket integration-success claim. |
| F05 | Medium / blocks consumer-contract acceptance | partially_verified; changes_requested | All 15 NativeEvent paths and 20 metadata values have substantial passing coverage, but the derived DTO drops promised baseline fields and source freshness provenance. Exact counterexample and correction below. |
| F06 | High / blocks overall software acceptance | partially_verified; changes_requested | Author gate evaluator independently reproduces 54 passing comparisons, 3 failed Flood parity comparisons and 7 inconclusive rate checks. Fresh paired Flood reproduction also misses the schedule. Benchmark optics fixtures fail producer-schema validation; two full independent browser runs fail the same assertion. Numerical targets are not waived. |

The Cycle 004 design closures remain historical design readiness. The F05
implementation correction follows new executable evidence against the promised
mapping; it does not reopen settled product choices or request a redesign.

### F05 — Preserve the promised derived source fields

HUB-CONTRACT §1.2 row 16 promises a complete immutable copy including `freshness`
and `baseline_*`. Actual `HubDerivedSnapshot` (`contracts.py:494`) and mapper
(`contracts.py:1407–1506`) omit **baseline_windows_required** and
**baseline_window_cap** from the producer (`protocol.py:559–560`: **20**, **240**).
Source `freshness` is renamed to `effective_freshness` at admission and then
replaced with the hub's read-time value in `lifecycle.py:427–450`; there is no
separate source-freshness field. `stale_for_sec` is likewise overwritten in
the read-time view.

Independent synthetic probe: source snapshot `freshness="fresh"`,
`stale_for_sec=0.0`, last EEG observation **10.0**, hub clock **13.0**. Returned
view is `effective_freshness="stale"`, `stale_for_sec=3.0`; source freshness is
unavailable, and the two baseline limits are absent. A field comparison also
finds producer schema/contract version fields absent from this DTO. Existing
envelope/version constants may represent version identity, but the mapping must
make that explicit instead of silently claiming every source field is copied.

**Required outcome:** retain the two baseline limits and original source
freshness/staleness provenance alongside clearly distinct hub-effective values.
Audit the remaining producer fields, documenting any explicit aliases/version
representation consistently with the accepted producer contract. Keep DTOs
immutable, bounded and removable; do not change producer/capture contracts or
relax N13/N14/Stage 3B gates. Update charging and the packet mapping as needed.

**Proving cases:** compare required source fields/values with the DTO, including
20/240 limits; advance only the hub clock to stale and end the run, verifying
that original source freshness/staleness remains recoverable while effective
freshness becomes stale/ended. Preserve existing immutability, clocks, metadata,
capture attribution and parity/drop provenance tests.

### F06 — Correct the evidence path and meet the remaining gates

**A. Submitted full-duration evidence is not a qualifying pass.**

- Selected `.artifacts/doe90/final-evidence/measurements.json` contains **27**
  trials. All five production-module hash sets match the reviewed source in all
  27 rows. Re-running the evaluator on a temporary copy reproduces the author's
  gate-results.json exactly: **54 pass / 3 fail / 7 inconclusive**, process exit
  **1**. Original author evidence was not overwritten.
- All three failed predicates are Flood capture count/digest/completeness/stream
  parity. Six service rate qualifications are invalid in both disabled/enabled
  configurations; one direct trial is also short of its diagnostic target.
  Because the wall-clock-limited generator emits different amounts of work,
  unequal captured counts do **not** independently prove hub-induced corruption
  or writer loss. They still fail the required equal-input/parity qualification.
- Fresh independent diagnostic pair, each **5 s warmup + 30 s** measurement,
  sequential fresh workers after the test/browser runs completed:

| Submitted harness, Profile B | EEG / required | Discontinuities / required | Maximum schedule lag | Run / capture |
| --- | --- | --- | --- | --- |
| Hub disabled | **2,779 / 8,960** | **109,933 / 354,480** | **24.146 s** | passed / stopped, no incomplete-stream marker |
| Hub enabled | **2,211 / 8,960** | **87,459 / 354,480** | **26.365 s** | passed / stopped, no incomplete-stream marker |

Both diagnostic worker commands exit **0**, which means execution completed,
not that the schedule or acceptance gate passed. Both main and raw callbacks
are timed (100,473/30,720 disabled; 79,572/30,720 enabled). Diagnostic service p99
is 95.862/159.131 microseconds at these achieved rates; that is **not** proof of
full-rate service impact. This pair shares the fixture limitation below and is
a reproduction of the submitted harness, not replacement qualification evidence.

**B. The optics fixture is not a valid producer event.**

`benchmark.py:137–145` changes `make_optics(...).source_tag` to **0x36** through
`model_copy(update=...)` without changing its **four 0x34 channels/values** or
packet metadata (`subpkt_tag=0x34`). This bypasses producer validation.
Independent `OpticsEvent.model_validate(event.model_dump())` rejects that event
with **"Optics channels do not match source_tag layout"**. Thus source hashes
matching and completed worker runs do not establish a producer-valid mixed
0x34/0x36 workload. Do not repair production parsing to accommodate the fixture.

**Required outcome for A/B:** generate valid representative source layouts and
matching packet metadata; preflight every exercised factory branch against the
real producer schema without adding validation overhead inside measured hub
callbacks. Pin harness/fixture provenance as well as production hashes. Track
scheduled, emitted, admitted and persisted work separately and compare identical
deterministic inputs, without silently dropping late records, changing measured
duration/rates or treating an overloaded schedule as qualified. Correct cutoff
accounting for the direct shortfall, preserving failed attempts. If the unchanged
disabled service cannot sustain the required rate, isolate generator/instrumentation
cost from baseline pipeline capacity and report the exact bound/blocker. Do not
fix producer/capture internals or weaken accepted gates under this scope. A genuine
scope/gate change requires explicit user agreement; no waiver is granted here.
After relevant fixes, fresh qualifying measurements must cover the corrected
source/harness and all required configurations, not reuse invalid old rows as
passing replacements. Do not merely repeat all trials without a diagnosis.

**C. Independent browser verification remains failed.**

- First `npm run e2e`: **exit 1; 9 passed / 1 failed (1.4 m)**.
- One full repeat: **exit 1; 9 passed / 1 failed (1.4 m)**, with hub explicitly
  disabled. The original run also used the default-off hub (flag unset).
- Both fail `e2e/visualization-phase5.spec.ts:234`, `beforeFrames > 0`, actual
  **0**, in the Phase 5 Dual Delta/spectrogram test. The first run's isolated
  browser artifacts were copied to the reviewer evidence folder before the
  second run. No failure was erased or called a passing flaky retry.

**Required outcome for C:** investigate with preserved logs/artifacts and explicit
fixture/server settings. Supply a reproducible passing required browser run or
precise evidence of the external/out-of-scope blocker. Causality is unassigned:
these failures do not prove that DOE-90 caused a visualization regression.
Do not modify paused visualization work, weaken assertions, skip the scenario or
declare the gate irrelevant without authority. No unlimited rerun-until-green.

### Independent checks and preservation

| Reviewer check | Actual result |
| --- | --- |
| Node | **v24.21.0**, explicitly selected |
| `npm run check:all` | **exit 0**; Ruff format/lint and Pyright (0 errors/warnings), frontend checks; **347 Python passed / 4 physical skips**, **89.89% backend coverage**, 80% gate preserved; **48 frontend files / 218 tests passed** |
| `npm run build` | **exit 0**; existing bundle-size warning retained |
| Full `npm run e2e`, then one full repeat | **exit 1 / exit 1**, each 9 passed / 1 failed as detailed above |
| Copied author gate evaluator | **exit 1**, exact 54/3/7 reproduction |
| Synthetic contract probes | **exit 0**, positively reproducing F05 omissions and invalid optics fixture; exit 0 is probe completion, not acceptance |
| Independent full-duration diagnostic Flood workers | disabled **exit 0**, enabled **exit 0**; both rate qualifications invalid, no performance acceptance |
| Static source/docs/preservation | corrected script **exit 0**; six packet/run-guide Markdown documents, **28 valid local links**, balanced fences/no trailing whitespace; no forbidden hub imports; predecessor contracts unchanged; `git diff --check` exit 0 |

- Read AGENTS/required repo context, invoked skill/handoffs, Cycle 004, approval,
  current packet, actual implementation/test/measurement paths and relevant
  unchanged producer/capture/app seams. Runtime side effects were inspected;
  tests used explicit synthetic adapters, disposable **MUSEBOARD_DB and
  MUSEBOARD_RECORDINGS_ROOT**, pytest temp roots and Playwright-owned ports
  **8001/5174**, never the production 8000/5173 servers or personal captures.
  No reload-sensitive source file was edited, so this review did not interrupt
  an active recording. Four N13/N14/N17 skips remain DOE-92 obligations, not passes.
- Initial HEAD was **b62a3e5cfda1f9225b960993f86a977742255183**, with the 21
  claimed paths dirty/new. **External commits landed during review**:
  implementation **f46d3ee2de63f28d7038051cc171899a3eb02d7d**, then docs/evidence
  **83596cc4629c64ace5816552db2f70bfaa9f9af4**. All **678** initial file hashes
  remained identical; reviewed/tested content did not change. This reviewer
  did not commit/push, reset, checkout or alter those commits. The handoff's
  “uncommitted / HEAD b62a3e5” state is now historical; preserve the current HEAD.
- An initial static script exited **1** when it expected 21 working-tree changes
  but the external commits had made the tree clean. Rechecked the unchanged hashes
  and compared against the initial commit instead; corrected run exits **0** and
  confirms the same 21-path submission. No source was altered to satisfy a check.
  A guessed root `backend/tests/conftest.py` read was absent; actual fixtures and
  the browser server were inspected before runtime work.
- Reviewer history before append matches **b471586df9daacf12bc83e7bd415390f6d7556d60cc54f06b0bd903c9dfde2ff**;
  producer document matches **5e1ee634307a5afc5a0038a33227f7f89f7b5c83b66fd4f88d2e4b4785c72da4**.
  Final receipt checks the original feedback prefix and every other **677** file
  unchanged. Only this reviewer-owned log is appended. All source/manifests,
  unrelated work, producer/capture/analytics contracts and frontend files remain
  preserved. Author measurement JSON was evaluated via a temporary copy.
- Reviewer evidence directory:
  `/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-doe90-cycle005-po8_j1o4/`.
  Includes baseline/static/final preservation JSON, check/build/browser logs and
  exits, first-run browser artifacts, copied author measurement/gate evaluation,
  `independent-contract-probes.json`, two fresh service-worker receipts and
  `independent-service-pair-summary.json`. Author artifacts remain under
  `.artifacts/doe90/`; selected measurement SHA-256 is
  **dce45f7fa7627efb2978a7787024feca62177f69d01368175492bcd766dcd12e**.
- No hardware, private replay, Stage 3B enablement, producer/capture remediation,
  production-service changes, Linear operation, reviewer commit/push or DOE-91
  work. UD-01 remains **both NiceGUI AND Lichtblick**; UD-02/DOE-92 keeps the live
  firmware/physical/concession/counter/finalization obligations and false flags.

### Next copyable implementer handoff

```text
FOR CODEX — IMPLEMENTER (SEPARATE INSTANCE)

Continue DOE-90 Phase A in /Users/joshc/develop/museboard.
Packet: /Users/joshc/develop/museboard/docs/plans/2026-12-09--shared-bounded-telemetry-hub.
You are the replacement Implementer; this existing Codex chat remains independent Reviewer/Coordinator. The human relays prompts.

Read /Users/joshc/develop/museboard/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md and references/handoffs.md beside it, repo AGENTS.md and required docs, current PLAN.md / HUB-CONTRACT.md, standing instructions, REVIEW-FEEDBACK.md section "2026-12-10T01:47:02-06:00 — Cycle 005 — DOE-90 Phase A independent software verification", and your IMPLEMENTER-RESPONSES.md section "2026-12-10T01:27:48-06:00 — Response to Cycle 004 — DOE-90 Phase A replacement implementation and software verification".

Disposition: changes_requested. Existing user approval at 2026-12-09T23:48:51-06:00, recorded 23:52:25, covers Phase A software-only implementation and bounded corrections; do not ask again. F01–F04 are verified for reviewed software cases; preserve them. F05 and F06 need corrections/evidence. No DOE-90 acceptance or DOE-91 kickoff exists.

Current reviewed content is now committed externally: implementation f46d3ee2de63f28d7038051cc171899a3eb02d7d and docs HEAD 83596cc4629c64ace5816552db2f70bfaa9f9af4. These landed during review with all 678 source/file hashes unchanged. Inspect current Git state; do not reset, amend or repeat checkpoints. No new commit/push is authorized by this handoff.

F05: preserve baseline_windows_required=20 and baseline_window_cap=240 in the derived DTO, plus original source freshness/staleness separately from hub-effective decay. Audit remaining producer fields and explicit version/alias representation against row16's complete-copy promise. Add field/value and clock-only decay/end regressions without weakening immutable ownership or source contracts.

F06: fix benchmark.event_for('optics', odd_seq), which changes source_tag to0x36 while retaining four0x34 channels and packet metadata; real producer validation rejects it. Preflight valid source layouts/metadata and retain harness/fixture provenance. Diagnose the wall-time source cutoff and rate limits with separate scheduled/emitted/admitted/persisted counts and deterministic identical inputs; do not silently drop work or relax targets. The author evaluator remains 54 pass/3 fail/7 inconclusive. A fresh reviewer Flood pair also failed rate qualification: disabled EEG2779/8960, discontinuities109933/354480; enabled EEG2211/8960, discontinuities87459/354480. Different emitted workloads do not independently prove corruption, but they cannot qualify parity/full-rate gates. If the unchanged disabled baseline cannot sustain the schedule, isolate the exact harness versus baseline capacity blocker; do not remediate producer/capture internals under DOE-90. Fresh qualifying results must match the corrected source and all required configurations; preserve old failures.

Reviewer check:all passed (347 Python/4 preserved physical skips, 89.89% coverage;218 frontend), build passed. BOTH full browser runs failed9/10 at visualization-phase5.spec.ts:234, beforeFrames=0, with hub disabled. Preserve logs/artifacts and investigate causality boundedly; do not repair paused visualization work, weaken/skip assertions or declare the requirement waived. Report any genuine outside-scope blocker precisely.

Use Node24.21.0, explicit synthetic adapters and disposable MUSEBOARD_DB AND MUSEBOARD_RECORDINGS_ROOT. Inspect side effects and protect active sessions before reload-sensitive edits. Run focused regressions and applicable full checks after final edits; run measurements only after a concrete diagnosis and with qualified schedules. Keep synthetic TODO N18 separate from hardware evidence.

Preserve reviewer history, unrelated work, private storage, four-channel EEG/CSV/markers/v1 reviews and producer/capture/analytics contracts. No hardware/private replay, Stage3B, production-service changes, Linear mutation, commits/pushes or DOE-91. UD-01: DOE-91 delivers BOTH NiceGUI AND Lichtblick. UD-02: DOE-92 retains live/firmware/physical/concession/counter/finalization obligations with unvalidated flags intact.

Append a timestamped response TO Cycle005 in IMPLEMENTER-RESPONSES.md with per-ID dispositions, changed files, exact checks/exits, failures/reruns, qualified versus inconclusive evidence and blockers. Reconcile docs honestly; do not edit reviewer history or claim independent acceptance. End with ONE fenced prompt naming your exact new response section and requesting independent Cycle006 software verification, reviewer-log append and next handoff. DOE-90 acceptance and authorized closeout must precede DOE-91.
```

## 2026-12-10T02:53:25-06:00 — Cycle 006 — DOE-90 corrected projection verification and user-authorized scoped closeout

**Disposition: `accepted` for Phase A functional software under the user's revised
scope, with explicit Backlog deferrals.** F01–F05 are verified for the reviewed
software cases. **F06 full qualification remains open**, transferred to named
Backlog owners by **UD-03**; it is not a numerical pass. No major correctness,
privacy or dependency blocker to this software slice and DOE-91 design was found
in the inspected code and tests. This is not sustained high-rate, unattended,
real-client or physical validation.

Latest cycle is **006**. Reviewed author section:
**2026-12-10T02:42:06-06:00 — Response to Cycle 005 — DOE-90 Phase A source
projection correction and remaining load gates**, current code/diffs, PLAN,
HUB-CONTRACT, corrected measurement/capacity/browser evidence and prior Cycle 005.
Existing implementation approval recorded at 2026-12-09T23:52:25-06:00 persists;
it was not requested again. The replacement Codex instance is Implementer and
this Codex remains independent Reviewer/Coordinator.

### UD-03 — user decision during this review

The user explicitly authorized unfinished DOE-90 work to be put in Backlog,
documented and not lost, and authorized closing/proceeding if no major issue or
dependency was found. User fragments: **"I authorize pretty much everything
that we didn't do to be just put into the backlog"** and **"I'm authorizing to
close this out and proceed"**. Decision date is **2026-12-10**; recorded at this
Cycle 006 timestamp, not an invented exact timestamp for the original message.

This changes the closing scope: prior all-F06-before-close requirements no longer
block DOE-90 once the remaining obligations have named Backlog owners. Original
thresholds, failed/inconclusive evidence and future reliability gates remain
intact. The user's later instruction authorizes the scoped doc/Linear closeout
and proceeding to DOE-91 design, superseding the earlier no-Linear-mutation
boundary **for that closeout only**. It does not authorize hardware, private
replay, producer/capture or paused visualization repairs, commits/pushes, package
installation or unreviewed DOE-91 application code.

### Per-ID dispositions

| ID | Cycle 006 disposition | Independent evidence / remaining limit |
| --- | --- | --- |
| F01 | verified, preserved | Bounded ring/latest/derived ownership and immutable projections preserved. Hub/app/ring admission and wiring seams unchanged from the reviewed predecessor; complete suite passes. Physical/throughput claims remain separate. |
| F02 | verified, preserved | Frozen-origin fairness, subset rotation, generation/raw-epoch cursors, overrun/peek/lease cases pass. No scheduler/cursor code changed in this submission. |
| F03 | verified, preserved | Source-clock freshness and error/end boundaries remain; the derived view now changes effective fields without overwriting original source fields. No invented EOF notification or physical validation. |
| F04 | verified, preserved | Default-off, 16 flag combinations, independent raw privilege, capture/generation/terminal gates and immutable snapshots pass; no physical flag is promoted. |
| F05 | resolved for reviewed implementation | All producer derived model fields and nested map identity are reconstructable and value-equal, including schema/contract versions, baseline 20/240 and original freshness/staleness. Clock-only decay and end change only effective fields; ownership tests pass. |
| F06 | partially verified; remaining acceptance explicitly deferred by UD-03 | Valid optics/factory preflight, exact provenance and layered work accounting corrected. The original gate still exits 1 with 45 pass / 0 fail / 13 inconclusive. DOE-93 owns missing full-rate qualification/deadline work; DOE-87 owns browser readiness/reset reliability. No false pass or lowered target. |

### Corrected source and evidence inspection

- Read invoked skill/handoffs, AGENTS and required repo context from this
  continuing review, exact Cycle 005/author response, current plans/contracts,
  actual application/test diffs and runtime side effects. Read current Linear
  DOE-88/89/90/91/92 descriptions, relations and complete comments, plus DOE-87
  and project issue inventory to avoid duplicate backlog work.
- The derived DTO now keeps every producer field by exact source name, including
  `schema_version`, `contract_version`, `freshness`, `stale_for_sec`,
  `baseline_windows_required=20`, `baseline_window_cap=240`. Distinct
  `effective_freshness` / `effective_stale_for_sec` identify read-time decay.
  Channel/contact key tuples preserve mapping keys separately from nested
  channel labels. Whole-source reconstruction equals `source.model_dump()`;
  source mutation after admission does not leak, and stale/ended reads keep
  original source values. Extra version/effective fields remain charged.
- Optics factories now produce valid matching layouts/values/packet tags for
  **0x34/0x35/0x36 = 4/8/16 channels**. Independent factory preflight verifies
  odd/even native/raw branches, the extra optics layout, both derived scopes and
  session state before timed callbacks. The old invalid source-tag-only clone
  is removed; no producer parser was changed.
- Every one of the **21** selected rows matches all three current hash groups:
  five hub modules, harness/fixtures/tests, and the seven unchanged producer/
  capture/analytics files. Selected receipt SHA-256:
  **4023262ab1ed8274847c593c974fd1f0fe6fbb7b6b9a67522a2ec364b7ee4a20**.
  Copied evidence and independent gate calculation reproduce author gate results
  exactly: **45 pass / 0 fail / 13 inconclusive**, unchanged nonzero outcome.
- All three Nominal service pairs satisfy schedule, same-input and persisted
  count/digest assertions. Direct callbacks/retention/close subchecks are useful
  but do not qualify absent full-rate service cases. **Eight direct deadline
  misses**, **six missing full Flood service rows**, matrix-count/dimension checks
  and three missing-pair checks account for the open qualification.
- Corrected short Flood diagnostics have equal scheduled/emitted/processed/
  persisted counts and primary digests after drain. Enabled hub-admitted counts
  equal the native schedule; derived admission is reported separately. Deadline
  counts remain lower. About six source seconds taking **17–21 seconds** to
  drain supports eventual parity, **not rate qualification**.
- `capacity-selected.json` explicitly has `qualification=false`: factories about
  **80,975/s**, adapter/future/shield **7,409/s**, prebuilt future/shield **12,348/s**,
  unchanged no-capture service **5,983/s / 5,674/s**, capture/raw/analytics
  **3,842 main events/s**. This isolates combined harness/scheduling/baseline
  cost, not a proven pure producer-only bottleneck. No need to rerun the known
  blocked full matrix blindly; its remaining diagnosis/qualification is DOE-93.
- The author preserves original failed browser runs and a real-renderer reset
  probe. Its before/after HUD shows **ready/valid, Frames:1** becoming
  **ready/valid, Frames:0** after reset. Diagnostic source and untouched renderer,
  original E2E and config hashes were inspected. This demonstrates a readiness
  race boundary, not the precise causal reset for each original-suite failure.
  The author's original full 10/10 pass is retained as author evidence, not
  independent proof that the race is fixed.

### Fresh independent software checks

| Check | Result |
| --- | --- |
| Node | **24.21.0**, explicitly selected |
| `npm run check:all` | **Exit 0**, format/lint/types; **353 Python passed / 4 physical skips**, **89.89% backend coverage**, unchanged 80% gate; **218 frontend tests / 48 files passed** |
| `npm run build` | **Exit 0** |
| Original `npm run e2e`, hub explicitly disabled | **Exit 1**, **9 passed / 1 failed (1.3 m)**, original Phase 5 `beforeFrames=0` assertion at `visualization-phase5.spec.ts:234` |
| Independent selected gate evaluation / hash audit | Exact 45/0/13 reproduction, 21/21 hash matches in every group; no full-rate qualification |
| Scope/static and preservation | Final receipt verifies Markdown, links, fences, whitespace, source/contract hashes and allowed doc-only reviewer edits |

Tests used explicit synthetic adapters, disposable DB **and** recordings root,
pytest temporary paths and isolated Playwright servers at 8001/5174, with browser
output in this review's own evidence folder. No production-service probe/reload
or hardware/private recording access occurred. No application source was edited.
The four physical skips remain DOE-92 obligations. No additional blind browser
rerun was used to manufacture green evidence; this third independent failure is
transferred to the existing DOE-87 Backlog with the original passes/failures intact.

### Scope-adjusted acceptance, Backlog and next stage

- **[DOE-93](https://linear.app/doesitscript/issue/DOE-93)** created in Backlog for
  all remaining sustained Flood/deadline qualifications and capacity diagnosis.
  Original numerical thresholds, required 27-row matrix, commands, source
  provenance and completion criteria are retained. It is related context, not
  a new blocking edge on DOE-91.
- **[DOE-87](https://linear.app/doesitscript/issue/DOE-87)** remains Backlog/paused;
  its existing visualization obligations were preserved and a specific reset/
  readiness browser follow-up added. No duplicate issue or visualization code
  repair was needed. It is not a new prerequisite for DOE-91 design.
- **DOE-92** remains Backlog for UD-02 physical/live/firmware/counter/finalization
  duties. No code/hardware flag, test skip or personal evidence was changed.
- No major blocker to developing bounded opt-in DOE-91 consumers was identified
  in the tested slice. This is **not** permission to claim qualified sustained
  extreme-rate capture, unattended reliability, physical contact/timing, or
  actual Lichtblick interoperability. DOE-91 still needs its own reviewed
  design, dependency/client compatibility research, independent consumer
  isolation budgets and real browser/client synthetic acceptance.
- The user authorizes scoped DOE-90 closeout and progression. Linear closure
  follows this evidence record; the final closeout receipt records actual status
  readback. Keep the historical blocking relation to DOE-90 as a satisfied
  prerequisite rather than removing provenance; leave parent DOE-88 open.

Current source: HEAD **83596cc4629c64ace5816552db2f70bfaa9f9af4**, implementation
base **f46d3ee2de63f28d7038051cc171899a3eb02d7d**, plus **uncommitted corrected
source/harness**. Exact accepted five-module hashes are in [CLOSEOUT.md](CLOSEOUT.md).
HEAD alone does not contain the F05 corrections. No commit/push was made or is
implicitly authorized by closure. Preserve the current working tree for DOE-91.

Reviewer history at entry matched
**4dbc0080b3e817f0b8f5ef996eb681c8bfd25a3998d25e937596eb888bfbcf7c**;
producer document remains
**5e1ee634307a5afc5a0038a33227f7f89f7b5c83b66fd4f88d2e4b4785c72da4**.
Baseline covers **682** tracked/nonignored files. Final verification permits only
the explicit closeout docs and this append; application/test files, implementer
response history, unrelated work and all preexisting reviewer bytes remain intact.
Independent evidence is in
`/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-doe90-cycle006-ir30za8k/`.
Only scoped Backlog/closeout Linear updates are authorized by the later UD-03;
no other external mutation, installation, hardware/private replay, Stage 3B,
producer/capture or paused visualization repair occurred.

### Next copyable implementer handoff

```text
FOR CODEX — IMPLEMENTER / DESIGN AUTHOR (SEPARATE INSTANCE)

Proceed to DOE-91 DESIGN/RESEARCH in /Users/joshc/develop/museboard, following the complete ready-to-copy prompt in:
/Users/joshc/develop/museboard/docs/plans/2026-12-09--shared-bounded-telemetry-hub/DOE-91-KICKOFF.md

First read repo AGENTS.md and required docs; /Users/joshc/develop/museboard/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md and references/handoffs.md; DOE-90 CLOSEOUT.md; REVIEW-FEEDBACK.md section "2026-12-10T02:53:25-06:00 — Cycle 006 — DOE-90 corrected projection verification and user-authorized scoped closeout"; and IMPLEMENTER-RESPONSES.md section "2026-12-10T02:42:06-06:00 — Response to Cycle 005 — DOE-90 Phase A source projection correction and remaining load gates".

DOE-90 functional software is accepted under explicit UD-03 scope adjustment, not a full numerical pass. F01–F05 are verified; remaining F06 qualification is open in DOE-93, browser readiness in existing DOE-87, and physical/firmware duties in DOE-92. Preserve every deferred obligation and unvalidated flag. No major blocker to the next reviewed design was found; no sustainable extreme-rate or physical reliability claim is added.

The user authorized closing DOE-90 and proceeding after documented deferral. Prepare the DOE-91 packet and consumer/bridge/export design for BOTH NiceGUI AND Lichtblick (UD-01); do not reopen the track choice. AGENTS.md requires a reviewed design before new product coding. No UI/bridge code, installation, hardware/private replay, producer/capture or paused visualization repair, production-service change, commits/pushes or further Linear mutation is authorized by this design handoff.

Read current DOE-88/89/90/91/92/93/87 issues/comments/relations and both source packets. Use verified producer1.0.0 / wire1 /15 variants and hub1.0.0 with loop-thread-only bounded consumers, complete source/effective projections, independent drops and raw privacy. Preserve HEAD83596cc plus reviewed uncommitted corrections, private storage, active sessions, all contracts and histories. Exact source hashes and evidence are in CLOSEOUT.md; HEAD alone is insufficient.

Follow DOE-91-KICKOFF.md for compatibility/maintenance research, consumer lifecycle and numerical budgets, planned /telemetry-admin page, acknowledged service controls, explicit Lichtblick translation/layout/export interoperability, default-off flags and proving matrix. Preserve the existing main dashboard/Visualization Workspace. End the new design submission with a fenced prompt requesting DOE-91 Cycle001 independent design review from this existing reviewer. No DOE-91 coding starts before its design and explicit implementation-scope approval gates.
```

### Final authorized closeout receipt — 2026-12-10T03:14:04-06:00

Linear write/readback confirms **DOE-90 Done**, completed at
**2026-12-10T03:13:45-06:00**. DOE-89 remains Done; DOE-91 remains Backlog with
its historical prerequisite pointing to the now-completed DOE-90. DOE-88 remains
open/Backlog; its delivery summary now reflects those states. No new blocking
relation from deferred work was introduced. DOE-93 and DOE-87 remain Backlog with
the explicit remaining load/deadline and browser-readiness obligations; DOE-92
remains Backlog with prior physical/producer obligations intact. Current issue
descriptions link this receipt and the DOE-91 design handoff, while preserving
historical prompts and acceptance text.

Closeout documentation comprises this append, packet README/PLAN/HUB-CONTRACT,
new CLOSEOUT.md and DOE-91-KICKOFF.md, the run/disable guide, capability map,
validation gates, current status and dashboard source-plan status. It records
UD-03 and deferrals explicitly; it does not change numerical thresholds or
claim a full-rate/browser/physical pass. Application/test and implementer-response
bytes remain unchanged by the reviewer. No commits, pushes, hardware access or
production-service changes were performed.

Scoped static verification checked **118 local links**, balanced fences and
whitespace; `git diff --check` passed. One pre-existing broken historical
`docs/STATUS.md` link to `../lab/experiments/README.md` was confirmed in HEAD and
preserved; no new broken link was introduced. The initial all-doc link scan
reported that historical link, then the scoped recheck classified it explicitly.
The **682-file** preservation comparison found only authorized closeout-document
changes; reviewer history prefix SHA-256 remains **4dbc0080b3e817f0b8f5ef996eb681c8bfd25a3998d25e937596eb888bfbcf7c**,
and HEAD remains **83596cc4629c64ace5816552db2f70bfaa9f9af4**. Final machine-readable
static/source preservation and Linear readback receipts are retained in the
independent evidence folder named above. The next actor is the separate
Implementer/Design Author using DOE-91-KICKOFF.md; this reviewer awaits its
design submission for DOE-91 Cycle 001.
