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
