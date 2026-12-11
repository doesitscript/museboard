# DOE-91 independent reviewer feedback

## Standing review contract

Packet: `docs/plans/2026-12-10--track-3-nicegui-and-lichtblick-telemetry-dashboard/`.
Scope: BOTH NiceGUI AND Lichtblick, dashboard Phases B–C and telemetry Phase 5.
Role owner: existing separate Codex Reviewer/Coordinator. Human carries prompts;
no watchers, agent spawning or automatic relay. Workflow:
[human-relayed-feature-review-alpha](../2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md)
and its [handoffs](../2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/references/handoffs.md).

Current authority: design/research/documentation only. No application/test coding,
installation, hardware/private replay, production-service changes, source/capture
or paused visualization repairs, commits/pushes or further Linear mutation.
Reviewed concrete design plus explicit implementation-scope approval precede code.
Preserve the accepted uncommitted working tree and both predecessor histories.

UD-01: BOTH surfaces. UD-02: DOE-92 physical/live/firmware/concession and validation
flags remain. UD-03: DOE-90 functional software accepted after documented Backlog
deferrals; DOE-93/DOE-87 remain open, not passed. DOE-91 has its own client/browser/
consumer-isolation/export/live criteria, with no implicit waiver.

Reviewer writes timestamped `Cycle NNN` entries with DOE-91-local stable finding
IDs, per-ID dispositions, actual evidence and next handoff. Implementer owns
IMPLEMENTER-RESPONSES.md; only reviewer resolves findings. Design readiness is
not coding or final delivery acceptance. Application/source review is read-only
for the reviewer unless the human separately authorizes a different scope.

## Review entries

No Cycle 001 review has occurred. This file initializes standing fields only;
findings, disposition and acceptance are intentionally left to the reviewer.

## 2026-12-10T05:42:02-06:00 — Cycle 001 — DOE-91 independent Track 3 design review

**Disposition: `changes_requested` for design refinement.** Both NiceGUI and
Lichtblick remain the selected outcome. This is a documentation/source review,
not implementation acceptance or coding/installation approval. Four design
boundaries need concrete rules before the first implementation slice is ready.
No application defect is asserted for these not-yet-implemented consumers.

Reviewed submission: **2026-12-10T04:23:42-06:00 — Initial design submission —
DOE-91 both Track 3 surfaces** in IMPLEMENTER-RESPONSES.md. Read all eight packet
documents, the complete predecessor kickoff/closeout and Cycle 006 context,
required repository instructions, invoked review skill/handoffs, source plans,
current producer/capture/privacy/derived/hub contracts and relevant code. Current
Linear DOE-88/89/90/91/92/93/87 descriptions, relations and all comments were
retrieved read-only; each comment listing has `hasNextPage=false`.

### Authority and preserved decisions

- **UD-01:** BOTH surfaces; no track selection question.
- **UD-02:** DOE-92 remains the owner of prior live/firmware/physical/concession/
  counter/finalization duties. No validation flag is promoted.
- **UD-03:** DOE-90 functional acceptance and its DOE-93/DOE-87 deferrals remain
  intact. Those issues do not block design; they do not waive DOE-91 acceptance.
- Authority remains design/research/documentation only. Neither this review nor
  the previous closeout authorizes UI/bridge code, dependencies, hardware/private
  replay, production changes, producer/capture or paused visualization repairs,
  Linear mutation, commits/pushes or agents. No new human product decision is
  needed for the four corrections below. Reviewed concrete scope and explicit
  implementation approval still precede coding.

### Findings and required outcomes

| ID | Severity / blocking | Disposition | Design boundary |
| --- | --- | --- | --- |
| F01 | High / blocks design readiness | open; changes requested | Explicit lifespan and asynchronous cleanup ownership |
| F02 | High / blocks design readiness | open; changes requested | Complete charged-memory and transport enforcement boundary |
| F03 | High / blocks design readiness | open; changes requested | Immutable saved-report binding and exact offline time origin |
| F04 | Medium / blocks full export design readiness | open; changes requested | Validate the sorted-input precondition for bounded MCAP merge |

#### F01 — Specify actual lifespan ordering, not just the desired outcome

**Evidence:** PLAN architecture/configuration and contract §§1/5 require timers
after hub startup and consumers/bridge cleaned before hub teardown. The pinned
[NiceGUI run_with source](https://github.com/zauberzeug/nicegui/blob/8efe5e4bee83740f78be39782c5b11fac952c5d2/nicegui/ui_run_with.py)
lines 115–137 mount its global application and wrap the existing lifespan with
`async with _lifespan(app), main_app_lifespan(app)`. The framework therefore enters
first and exits last. Simply calling public `run_with` around the current app
does not establish the proposed consumer teardown order. Current backend/app.py
owns acquisition → hub → optional visualization nesting; VisualizationService
closes its WorkbenchBridgeRegistry, whose `unregister()` invokes synchronous
`close() -> None`. The proposal also requires awaiting sender/task cancellation.
The packet names one close owner but does not define this async/sync boundary or
failure-unwind sequence.

**Impact:** A direct implementation of the named wrappers can leave a timer or
sender using a closed hub, or mark a bridge closed while its tasks/raw references
remain. This matters with visualization both enabled and disabled, failed startup
and repeated app creation because NiceGUI has module-global state.

**Required outcome:** Add normative lifespan pseudocode and an ownership/order
table: framework initialization versus first-party consumer startup; exact point
where the existing hub/optional registry is acquired; async consumer shutdown
before visualization/hub teardown; and the idempotent synchronous bridge close
seam. Define how pending sends/commands and failed/partial initialization unwind,
without altering paused visualization internals or adding a second close owner.
Framework startup may precede the hub, but no consumer timer may run against an
unavailable hub. Preserve default-off/lazy imports and the missing-package 503
behavior. State how the current visualization-disabled early return is handled.

**Proving additions:** A03/A15 traces for normal startup/shutdown, visualization
on/off, exception after one client/task is created, repeated app instances and a
registry close during an outstanding send. Assert first-party tasks/raw state
are released before hub close; a mere final empty registry is insufficient.
No framework installation or executable app spike is requested in this pass.

#### F02 — Finish the resource arithmetic and name each enforcing layer

**Evidence:** Contract §1 gives useful fixed client/FIFO limits and a 16 MiB
logical charge, but shared/scratch storage and fixed metadata are only described
as bounded, without allocations or a complete charge formula. Four clients at
the stated model/FIFO/priority/in-flight maxima consume **9,699,328 B**. Adding
the 128 KiB catalog leaves **6,946,816 B** of the 16 MiB budget for every remaining
charged item. That remainder must account for actual projection/encoding scratch,
poll results/references, pending commands, subscription/catalog structures and
framework-owned copies where they belong; it is not itself an allocation proof.

The same table says incoming frames <=16 KiB / ten controls per second. The
current npm backend command uses Uvicorn `websockets-sansio`; installed Uvicorn
config defaults `ws_max_size` to **16 MiB**. Its protocol assembles/decodes a
message before placing it in the ASGI receive queue and then pauses reading.
An endpoint's later length/rate check does not make upstream assembly a 16 KiB
allocation. This is distinct from claiming that Uvicorn's queue is necessarily
unbounded: source includes read pausing, and that behavior must be accounted for.
NiceGUI's pinned outbox also has separate updates/messages/replay history;
`message_history_length=0` controls replay, not every pending transport copy.
D03 correctly acknowledges that uncertainty, but no concrete enforcement/layer
inventory currently covers both surfaces and the shared listener.

**Required outcome:** Define the charged-bytes convention, complete fixed/shared/
per-client/scratch budget and rejection point before each potentially large
projection/encoding copy. Distinguish application limits from framework/parser/
socket allocations and process RSS. Give a layer table for bridge ingress,
outbound sends, NiceGUI outbox/Socket.IO/Engine.IO and relevant control/consent
HTTP requests: selected public limits, ownership, maximum retained/in-flight work,
overflow/failure behavior and what remains a compatibility-spike measurement.
Do not call a post-ASGI 16 KiB rejection a preassembly transport cap. Any shared
server setting must preserve existing dashboard/visualization/NiceGUI traffic;
do not silently lower its limit or introduce another listener. A documented
larger bounded transport allowance may be considered separately from the 16 KiB
accepted application message size, provided arithmetic and proving gates are
honest. Do not monkeypatch private framework queues to claim a proof.

**Proving additions:** A02/A07/A12–A15 cases for fragmented/oversized inbound
messages, burst/coalesced controls before dispatch, stalled draws and pings,
projection expansion/oversize, raw revoke during queued work, and both surfaces
sharing the listener. Check peak allocations/cleanup as well as post-rejection
model length. Runtime tests remain unexecuted; define a bounded compatibility
spike with stop/review criteria rather than requiring fake measured results now.

#### F03 — Bind offline derived time to its saved source snapshot

**Evidence:** Contract §§2/7 say range-local windows add the recorded range start
and that source hashes are checked before publication, but do not identify the
authoritative range-marker snapshot or specify saved-report versus current-source
integrity checks. Actual TelemetryReview contains immutable `markers`, `range_id`,
`elapsed_origin`, `source_sha256s` and `partial_tails`. Capture markers remain
editable after a report is saved; current manifest markers can legitimately differ
from the report snapshot. Stability during an export is not the same as matching
the source identities used to compute the selected report.

**Counterexample:** A range_local report saved with range start **10 s** has a
window center **1 s** relative to that range. The marker is later edited to
**12 s**, before export starts. Its immutable window belongs at capture offset
**11 s**. Adding the current start produces **13 s**, even if all current files
remain unchanged throughout export. The packet's present wording leaves both
readings possible. Also, Capture exposes an aware `started_at` datetime, not an
existing `started_at_utc_ns` field; the proposed alias needs an exact conversion.

**Required outcome:** Specify the binding algorithm: validate selected report ID,
capture/range identity and relevant source digest/partial-tail/completeness policy;
derive range-local origin from the matching saved report marker snapshot;
preserve/report current-marker versus report-marker revisions separately. Define
rejection when origin/source identity is absent or mismatched. Never recompute
the baseline or silently realign an old report to edited current markers. Define
the canonical window timestamp (start/center/end) for MCAP and retain all three.
Derive UTC nanoseconds from the actual aware Capture.started_at with integer
arithmetic, preserving its stored precision/offset; distinguish that derived
alias from a persisted field and validate uint64 range. Cover missing optional
source files and a selected report with partial/incomplete provenance explicitly.

**Proving additions:** A10–A12 edited-range-after-save case above, source bytes
changed before export begins versus changed during export, mismatched report/
capture, missing range pair, capture_causal versus range_local, timezone/microsecond
origins and absent derived report. Source files/reports/markers remain unchanged;
these are synthetic contract walkthroughs now, not private replay.

#### F04 — Do not assume persisted iterators are already time-sorted

**Evidence:** Contract §7 promises at most ten sorted source iterators with one
lookahead and a canonical elapsed-time merge. Current public read_samples validates
each row but does not enforce nondecreasing elapsed time; read_telemetry_ndjson
validates JSON-object shape/elapsed presence rather than full typed per-row order.
The writer uses `max(0, observed - origin)` and does not itself establish monotonic
order. AcquisitionService accepts source observation values without a cross-event
monotonic check. Existing offline analytics separately rejects out-of-order primary
elapsed times, so that validation cannot be assumed to come from the reader.

**Literal counterexample:** Merging stream A `[10.0, 3.0]` and stream B `[2.0]`
with one-lookahead `heapq.merge` yields `[2.0, 10.0, 3.0]`, not sorted output.
This is a contract precondition counterexample, not an executed converter failure.

**Required outcome:** Define finite/nonnegative elapsed and typed-envelope
validation per input stream, plus a per-iterator nondecreasing-key check and
deterministic tie key. For this bounded design, rejecting the export on regression
before publication is sufficient; do not repair producer/capture code, reorder
canonical files or silently full-load up to 2 GiB. If external sorting is desired
instead, its disk/privacy/cleanup/resource contract needs explicit review. Bound
the marker/report sort separately because those sources are loaded under stated
caps. No silent clock clamp, lost diagnostic or false complete receipt.

**Proving additions:** A11/A12 secondary as well as primary time regression,
NaN/Infinity/missing elapsed, equal timestamps across topics and repeated source
sequence values, malformed typed payload, and failure after temporary MCAP bytes
have been written. Assert no published output/complete receipt and owned-temp
cleanup only; preserve the canonical inputs.

### D01–D05 dispositions and accepted design slices

| Decision | Reviewer disposition |
| --- | --- |
| D01 | Candidate NiceGUI 4.1.0 + locally hosted Lichtblick 1.31.0 web build is reasonable for the fixed Track 3 outcome. Direct metadata/source is corroborated; resolver/lock/transitive wheel inventory, asset-byte verification and actual browser/client startup remain unexecuted A02 gates. No installation approval. Desktop packaging is not OS compatibility. |
| D02 | First-party read-only ASGI Foxglove v1 subset is a defensible proposal; keep the pinned reference/license and real-client conformance requirement. Explicit typed telemetry ingress and no NativeEvent→StreamEnvelope cast are correct. Lifecycle/resource details need F01/F02; no SDK/thread-marshaling adoption is approved. |
| D03 | Acknowledged single draw, replay history off and bounded first-party models are useful design choices. Actual framework queue bounds remain unproven; F02 must specify layer ownership and spike scope, not manufacture a proof. |
| D04 | File-only MCAP conversion, original recording ownership and actual client replay/seek acceptance are appropriate. Range/source binding and streaming merge need F03/F04. MCAP writer/reader success alone remains insufficient. |
| D05 | Consumer-only structural 0x88 prefix/undecoded-tail inspection is acceptable as a design direction with existing bounds/parity/malformed tests and per-client raw consent. No numeric tail/CONTROL/Stage 3B meaning, physical validation or producer decoder change is inferred. |

A01–A18 cover both surfaces, flags, observable charts/negative controls, commands,
raw privacy, real Lichtblick, old exports, replay, isolation/churn, quality checks,
separately authorized live validation and closeout. Retain all eighteen and add
the cases above rather than replacing them. A13 Nominal service isolation remains
DOE-91's own gate; A14 consumer-overload testing does not replace DOE-93's sustained
pipeline qualification. A17 missing live acceptance keeps DOE-91 open unless the
user later changes its scope explicitly. No such waiver occurred in this review.

### Independent evidence and limits

- All eight submitted docs read; pre-append packet hash receipt matched exactly.
  Independent static check: **8 docs / 22 local links / zero errors**, balanced
  fences, final newlines, no trailing whitespace; `git diff --check` **exit 0**.
- Recomputed the author's original **684-file** baseline: **684/684 unchanged**.
  Reviewer baseline contains **692** current tracked/nonignored files including
  the eight new docs. Before this append all 692 hashes were unchanged. Final
  preservation permits only an append to this reviewer log; implementation,
  manifests/locks, all seven other packet docs and predecessor histories remain
  byte-identical. HEAD remains **83596cc4629c64ace5816552db2f70bfaa9f9af4**.
- Accepted five-module hub hashes match SOURCE-RECEIPT/CLOSEOUT. Producer document
  remains **5e1ee634307a5afc5a0038a33227f7f89f7b5c83b66fd4f88d2e4b4785c72da4**.
  Current uncommitted corrections are preserved; HEAD alone is insufficient.
- Fresh read-only primary fetches corroborated pinned NiceGUI run_with/outbox,
  Foxglove protocol, Lichtblick player/package/license and Electron changes;
  Context7 resolve/query corroborated public mount/JavaScript ACK/lifecycle APIs,
  not pinned runtime compatibility. Fresh version-specific PyPI metadata matches
  NiceGUI/MCAP versions, Python bounds and both wheel SHA-256 values in RESEARCH.
  MIT NiceGUI / MPL-2.0 Lichtblick source licenses checked; MCAP package metadata
  is not a replacement for its retained upstream MIT license/source receipt.
- Independent literal arithmetic/merge/range-origin walkthroughs support the
  findings. No package/client/wheel installation, browser launch, application
  suite/build/E2E/load benchmark or hardware/private replay was run for this
  documentation-only design review. Nothing here certifies current client
  interoperability, transitive native wheels, transport memory or physical units.
- Read-only Linear confirms DOE-89/90 Done; DOE-88/91/92/93/87 Backlog. Existing
  completed dependency is preserved. No Linear mutation or production query was
  performed; private storage and active sessions were not opened or changed.

Independent local receipts/public-source copies:
`/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-doe91-cycle001-mptuxx5l/`.
This durable entry retains essential findings and outcomes if temporary evidence
expires. Next actor: separate Implementer/Design Author, **design corrections only**.

### Next copyable implementer handoff

```text
FOR CODEX — IMPLEMENTER / DESIGN AUTHOR (SEPARATE INSTANCE)

Continue DOE-91 in /Users/joshc/develop/museboard. Packet:
/Users/joshc/develop/museboard/docs/plans/2026-12-10--track-3-nicegui-and-lichtblick-telemetry-dashboard/

Read repo AGENTS.md and required docs; the human-relayed-feature-review-alpha SKILL.md and references/handoffs.md under docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/; predecessor DOE-91-KICKOFF.md and CLOSEOUT.md; all eight current DOE-91 packet docs; reviewer section "2026-12-10T05:42:02-06:00 — Cycle 001 — DOE-91 independent Track 3 design review"; and your response "2026-12-10T04:23:42-06:00 — Initial design submission — DOE-91 both Track 3 surfaces".

Disposition: changes_requested, DESIGN/RESEARCH/DOCUMENTATION ONLY. Resolve F01–F04 with concrete normative rules and corresponding A01–A18 additions: F01 pinned NiceGUI versus service/hub/registry startup, async cleanup and partial-failure ownership; F02 exact charged-memory arithmetic and separate application/parser/framework/network limits, public enforcement and bounded compatibility-spike scope; F03 saved-report source/marker identity and precise range-local/UTC origins; F04 validated typed/finite/nondecreasing input and deterministic ties before bounded MCAP merge/publication. Read the specific counterexamples and required outcomes in Cycle 001. Do not implement application/test code or run the proposed runtime spike yet.

Preserve BOTH NiceGUI AND Lichtblick (UD-01), DOE-92/unvalidated flags (UD-02), DOE-90 functional acceptance and DOE-93/87 deferrals (UD-03), existing contracts and all eighteen acceptance gates. Current dependency/client choices remain candidates, not installed or runtime-verified. No new user track choice is needed. Preserve reviewed uncommitted corrections at HEAD83596cc, unrelated work, private storage, active sessions, four-channel/CSV/marker/v1-review contracts and predecessor histories.

Only refine packet design/research/acceptance docs and append your per-ID response to IMPLEMENTER-RESPONSES.md. Do not edit reviewer history. No coding, installation, hardware/private replay, production-service queries/changes, producer/capture or paused visualization repairs, Linear mutation, commits/pushes or agents. Use read-only pinned-source research, static Markdown/link/fence/whitespace/arithmetic checks and literal contract walkthroughs; retain failures and compare preservation hashes. Unknown runtime properties stay explicitly unexecuted gates.

Append a timestamped "Response to Cycle 001" with F01–F04 addressed/partially_addressed/disputed_with_evidence/blocked, actual changed paths, source evidence, checks/results and remaining decisions. End with one copyable prompt for this existing independent Codex reviewer requesting Cycle 002, naming your exact new response section, remaining IDs and evidence. Reviewed design plus explicit approval of concrete implementation scope still precede coding; neither AI grants that approval.
```

## 2026-12-10T06:26:17-06:00 — Cycle 002 — DOE-91 design-correction verification and lab-host limits tracking

**Disposition: `ready_for_user_implementation_approval` for a bounded, isolated
compatibility spike only.** F01–F04 are resolved for the refined design. This is
not approval to start that spike, install dependencies, enable either surface or
implement all of DOE-91. No full-product runtime/client/physical acceptance is
claimed. Unknown dependency, transport and cancellation behavior is the purpose
of the proposed spike, with explicit stop/review gates.

Reviewed author section: **2026-12-10T06:15:56-06:00 — Response to Cycle 001 —
DOE-91 lifecycle, memory and offline export design refinement**. Read all eight
current packet docs, Cycle 001, predecessor kickoff/closeout/current contracts
and relevant app/service/hub/registry/capture/report/parser code. Used the invoked
human-relayed review skill and handoffs. Repository instructions and accepted
predecessor identities remain in force.

### UD-04 — known slow lab machine and explicit parameter-review request

During this review the user explicitly asked for a Linear entry covering **all
limits, timeouts, timers and other fixed values**, especially those affected by
this slow lab computer. User-provided context: this computer is **not
representative of typical CPU power**; it is a known slow lab machine and may
affect the measurements. Decision date is **2026-12-10**; an exact original
message timestamp was not supplied.

**THIS LAB COMPUTER IS KNOWN TO BE SLOW AND IS NOT REPRESENTATIVE OF TYPICAL OR
TARGET CPU CAPACITY. Do not generalize its throughput, timer jitter, browser
latency or timeout misses into universal product limits.** This is an explicit
user operating-context statement, not a new benchmark or proof that every
failure has a CPU cause. Correctness/privacy defects still require their own
evidence and correction; no timing gate is automatically waived.

Created **[DOE-94 — Audit fixed limits, timeouts and timers on representative
hardware — slow lab host caveat](https://linear.app/doesitscript/issue/DOE-94/audit-fixed-limits-timeouts-and-timers-on-representative-hardware-slow)**
in **Backlog**, after checking the complete project issue inventory for duplicates.
Its first two paragraphs carry the caveat in bold. Scope includes source-backed
inventory, purpose/provenance/units/implemented-versus-proposed classification,
coupled deadlines and cancellation, host/context-tagged measurements, comparison
on an agreed representative machine when authorized/available, and evidence-backed
retain/configure/recalibrate recommendations. Missing representative hardware
keeps that comparison open. Include protocol/data/privacy/physical invariants and
test-only deadlines in the inventory so they are distinguished from CPU-dependent
policy, not casually tuned together.

Seed examples include 250 ms draw/send, one-second view cleanup, proposed
five-second IDs-only command settlement, existing two-second ACK/reconciliation,
15/120-second acquisition defaults, 50 ms/10 Hz/4 Hz consumers, freshness/leases,
all count/byte/rate/export/memory bounds, trial/warmup/Flood/browser deadlines,
spectral windows/baselines and validation thresholds. DOE-94 is related to
DOE-88/89/90/91/92/93/87; readback confirms **no new blocking edge**. Existing issue
states, descriptions and comments were not changed by this tracking request;
related-issue metadata updates are the expected effect of those links.

The user's direct request authorizes this specific Linear creation/linking despite
the pasted implementer handoff's no-Linear-write boundary. It does **not** authorize
further issue mutations, tuning, implementation, installation, production changes
or hardware work. Existing limits and DOE-93's original measurements/thresholds
remain unchanged. Carry this caveat and DOE-94 into every subsequent DOE-91
timing/resource receipt and handoff.

### Per-ID independent dispositions

| ID | Disposition / blocking status | Independent verification and remaining runtime boundary |
| --- | --- | --- |
| F01 | resolved for design; no remaining design blocker to isolated spike | Contract §1.1 specifies N→A→H→V?→C entry and C→V?→H→A→N exit, common attachment past the viz-off early return, readiness/app epoch, sole async ConsumerOwner, idempotent sync close request, awaited cleanup, partial startup and registry-close-during-send cases. Service raw-arm cancellation really invokes disarm reconciliation; view release and command settlement are now separate milestones before H/A teardown. Actual cooperative cancellation/repeated-global cleanup remains unexecuted. |
| F02 | resolved for design; runtime allocation/enforcement gates remain | §§1.2–1.3 give full owned/borrowed/copy/arena charging, pre-copy refusal and layer ownership. Recomputed 15,400,960 B plus 1,376,256 B unallocatable margin equals 16 MiB. Parser/framework/OS allocations and declared rejection profile are separate from first-party charge and ordinary RSS. Post-ASGI 16 KiB is no longer sold as preassembly 16 KiB; shared listener settings and public hooks remain explicit spike gates. |
| F03 | resolved for design | §7.1 binds actual saved-loader content semantics, capture/report IDs, whole analytic source digests, optional presence versus empty, partial/completeness policy, saved versus current marker snapshots and exact range origin. Window center is canonical; start/end/source coordinates remain. Integer aware-datetime conversion and rational offset rounding are explicit. Saved10+center1 stays11 after current start12; no-report means absent derived topics. |
| F04 | resolved for design | §7.2 validates typed/finite/nonnegative per-stream rows and original elapsed order before rounding, including a separate flattened-discontinuity schema. Stable ordinal/projection keys preserve ties/repeated sequences. Eleven capped iterators now represent both marker snapshots separately; late regression aborts owned temporary output before publication. Existing files/readers/producers are not repaired or rewritten. |

No new blocking design finding was established. These dispositions resolve the
**design corrections**, not the proposed implementation's executable gates.

### Timing and resource interpretation

The quoted one-second versus five-second distinction is supported as a design
separation. Existing service.py sets `RAW_DEBUG_ACK_TIMEOUT_SEC=2.0`;
`_arm_raw_debug` may await `_reconcile_failed_arm`/`_send_disarm` before its
cancelled task settles. A view can release its buffers/lease without claiming
that an already-issued service command has settled.

The **proposed five seconds is an unmeasured acceptance deadline**, not a new
service timeout or a guaranteed `2+2+I/O` upper bound. One-second view cleanup
also remains a proposed gate. Shielded owner cleanup must not abandon
reconciliation or declare success at deadline expiry. A noncooperative candidate
fails the isolated spike; its supervisor's nongraceful termination is failure,
not a successful shutdown trace or a production kill policy. DOE-94 must review
these values with their purpose and host context. No universal timing claim or
automatic increase follows from the slow machine.

Independent literal arithmetic:

| Item | Recomputed result / interpretation |
| --- | --- |
| Four model/FIFO/priority/in-flight partitions | 9,699,328 B |
| Full live first-party ledger | 15,400,960 B; 1,376,256 B unallocatable margin under 16,777,216 B |
| Four listed per-model sublimits | 983,040 B (960 KiB) within a reserved 1 MiB; the unused 64 KiB does not silently enlarge any sublimit or create free scratch |
| Eleven heads + projection/frame + heap | 3,410,688 B within declared 4 MiB arena |
| Metadata sort indices | 7,123,792 B within declared 8 MiB arena |
| Declared rejection-profile layer targets | 688 MiB versus a 768 MiB incremental peak stop ceiling; unexecuted targets, not hard allocation proofs |
| Aware origin 2026-12-10T12:34:56.123456+05:30 | 1,796,886,296,123,456,000 ns by integer UTC arithmetic |
| Saved range start10, current start12, local center1 | saved origin gives11 s; current-marker13 s interpretation is excluded |
| Regression smaller than ns rounding | source elapsed decrease still rejects even when both round to the same ns |
| Equal-time saved-window projections | source ordinal before projection rank retains each window's derived/artifact/contact order |

Normal <=192 MiB RSS / <=32 MiB heap / <=1 MiB tail, existing hub charge and
DOE-93's separate original gates remain intact. Memory ceilings and fixed counts
also belong in DOE-94's classification; passing a small profile does not establish
an arbitrary-connection/server-wide bound.

### A01–A18 and evidence limits

All eighteen original gates and their Cycle 001 case additions remain present.
A02/A03/A06/A09/A15 now make lifespan/cancellation ownership observable. A04/A07/
A08/A12–A15 cover allocation layers, fragments/coalesced/oversize inputs, raw
revocation, legitimate existing shared-listener traffic and peak cleanup. A10–A12
cover historical source identity, two marker snapshots, exact origins, full typed
ordering and failure-only-owned-temp cleanup. A13 qualifying service isolation
and A14 bounded consumer overload are distinct; neither substitutes for DOE-93.
A17 still requires its own separately authorized live MS-03 evidence. UD-03 is
not a waiver of DOE-91's own client/isolation/export/live acceptance.

D01–D05 candidate directions remain as previously reviewed: NiceGUI4.1.0, local
Lichtblick1.31.0 web build, first-party same-loop Foxglove v1 subset, optional
MCAP1.7.0 and consumer-only structural raw inspector. No compatibility result,
dependency installation or field interpretation is invented. Fresh pinned
[NiceGUI wrapper](https://github.com/zauberzeug/nicegui/blob/8efe5e4bee83740f78be39782c5b11fac952c5d2/nicegui/ui_run_with.py)
and [Uvicorn settings](https://github.com/kludex/uvicorn/blob/0.54.0/docs/settings.md)
were rechecked with current installed sansio/config/service/report sources.
Existing deferred package/client/hardware requirements remain visible.

Independent work used stdlib AST/source inspection and literal arithmetic/time/
ordering walkthroughs, **not asynchronous framework, application, converter or
client execution**. No application suites/build/E2E/load benchmark, package
installation, compatibility spike, hardware/private replay or production query
was run. No application/test/manifest/lock edits or Git staging/commit/push.

Pre-append static verification: **8 documents / 31 local links / zero errors**,
balanced fences, final newlines/no trailing whitespace, A01–A18 present and
`git diff --check` exit0. The implementer's 692-file baseline differs at exactly
its seven named author docs; **685 outside files match**, including reviewer
history and accepted uncommitted code. Reviewer's own 692-file start baseline
matched completely before this append. All five hub hashes and producer document
identity remain unchanged; HEAD remains **83596cc4629c64ace5816552db2f70bfaa9f9af4**.
The pre-Cycle002 reviewer history hash is
**4009922ec9036fcb87f44efcc1f71133f7a942c0441859283c34b75f311600b5**.
Final preservation permits only this reviewer append, plus the expressly requested
DOE-94 creation/relations externally. One initial patch-context lookup failed
without changing a file; the corrected append preserves prior bytes.

Local evidence:
`/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-doe91-cycle002-k2nb2suv/`.
The durable findings/UD-04/DOE-94 entry do not depend on temporary logs surviving.

### Concrete approval gate — bounded compatibility spike, not full delivery

**Next actor: user. No DOE-91 coding/install approval is recorded.** The concrete
scope ready for approval is:

1. Resolve candidate dependencies/licenses/native wheels and a frozen temporary
   lock in an isolated environment; preserve root manifests/lock, current env,
   accepted source and private data. Verify locally downloaded web-client asset
   bytes before use. Unexpected existing-pin changes return for review.
2. In ignored disposable work/evidence directories, prototype only the assembly/
   lifecycle, bounded consumer/transport enforcement and minimal real local
   Lichtblick/schema/layout/MCAP compatibility cases needed to settle D01–D04.
   Import the accepted checkout read-only with explicit synthetic adapters and
   disposable **both** DB/recordings variables. One disposable listener, existing
   app and proposed surfaces together; no production service or second BLE owner.
3. Use contract §1.3's declared <=4 admitted clients plus one rejection attempt,
   case/input/resource/cleanup caps and stop/review conditions. Record actual host
   context prominently as **known slow and not representative**. Missing or failed
   gates remain failures/inconclusive; no timeout/budget change to obtain green.
4. Return the prototype/source/dependency/evidence receipt for independent
   Cycle003 before promoting source, enabling product features or implementing
   the full admin/bridge/export family. Full acquisition/load qualification,
   production rollout, private replay and hardware remain outside this spike.

This scope includes only later **explicitly approved isolated** dependency/client
provisioning and prototype/tests. It does not approve root application code,
general UI delivery, complete exporter implementation, producer/capture or paused
visualization remediation, remote/representative-host access, hardware, commits/
pushes or further Linear writes. No prototype or installation was performed now.

### Next copyable implementer handoff

```text
FOR CODEX — IMPLEMENTER / DESIGN AUTHOR — APPROVAL GATE

Work in /Users/joshc/develop/museboard; packet:
/Users/joshc/develop/museboard/docs/plans/2026-12-10--track-3-nicegui-and-lichtblick-telemetry-dashboard/

Read repo AGENTS.md/required docs; human-relayed-feature-review-alpha SKILL.md and references/handoffs.md under docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/; all eight packet docs; predecessor kickoff/closeout; reviewer section "2026-12-10T06:26:17-06:00 — Cycle 002 — DOE-91 design-correction verification and lab-host limits tracking"; and your exact response "2026-12-10T06:15:56-06:00 — Response to Cycle 001 — DOE-91 lifecycle, memory and offline export design refinement".

F01–F04 are resolved for DESIGN. Disposition: ready_for_user_implementation_approval FOR THE BOUNDED ISOLATED COMPATIBILITY SPIKE ONLY described in Cycle002. Runtime A01–A18/client/physical gates are not passed. No DOE-91 coding/install/spike approval has been recorded; wait for the user's explicit approval of that concrete scope before starting it. Do not infer approval from DOE-90 closeout or this readiness decision.

Carry UD-01 BOTH NiceGUI AND Lichtblick; UD-02 DOE-92 obligations/unvalidated flags; UD-03 DOE-90 functional acceptance with DOE-93/87 deferrals; and new UD-04 / DOE-94. THIS IS A KNOWN SLOW LAB MACHINE, NOT REPRESENTATIVE OF TYPICAL CPU POWER. Every timing/resource receipt must say so and distinguish actual local results from representative-hardware qualification. DOE-94 is the Backlog audit of all fixed limits/timeouts/timers/rates/caps/thresholds; it does not authorize changing them. One-second view cleanup and proposed five-second IDs-only command settlement remain separate unmeasured gates; existing two-second service ACK/reconciliation and DOE-93 limits are unchanged.

After explicit user approval, follow only Cycle002's isolated dependency/prototype/client compatibility scope and contract §1.3 caps/stop gates. Preserve root source/manifests/locks/current environment, accepted uncommitted corrections at HEAD83596cc, private storage/active sessions, both predecessor histories and old capture/CSV/marker/v1-review contracts. Use synthetic adapters and disposable MUSEBOARD_DB AND MUSEBOARD_RECORDINGS_ROOT. No production service, hardware/private replay, producer/capture or paused visualization repair, remote host access, agents, commits/pushes or further Linear mutation.

When an approved spike is complete, append its exact scope/approval provenance, prototype/dependency pins, per-gate evidence, commands/exits/failures, host caveat and unresolved items to IMPLEMENTER-RESPONSES.md. Never edit reviewer history or claim product acceptance. Return one copyable prompt for this existing independent reviewer requesting Cycle003, naming the exact new response section and actual evidence. A failed compatibility candidate returns for reviewed correction; do not silently tune limits, promote prototype code or expand to full DOE-91 implementation.
```

## 2026-12-10T07:02:06-06:00 — Cycle 003 — failed isolated compatibility candidate and corrective review

**Disposition: `changes_requested`. The compatibility candidate FAILED.**
The browser runner's zero exit does not override the recorded server background
exception. No prototype promotion, broad DOE-91 implementation, dependency upgrade,
limit change or runtime/client/physical acceptance is authorized by this review.

Reviewed exact author section **2026-12-10T06:55:12-06:00 — Response to Cycle 002 —
DOE-91 isolated compatibility spike, cleanup failure and stop for review**,
Cycle002, all eight packet documents/current contracts and the ignored spike
sources/evidence. The other six design/receipt documents and prior reviewer
history have not changed since Cycle002; only the author-response append changed
from its 692-file baseline. Required repository instructions and the invoked
human-relayed review skill/handoffs continue to govern.

### Approval, decisions and current authority

The current user request explicitly confirms approval of **only Cycle002's
isolated compatibility spike**. The author's approval.json records “yes i approve”
and transcription at **2026-12-10T06:43:02.315182-06:00**, not the original user
message timestamp. This corroborates continuing authority for bounded isolated
correction/proving after this review; it is not full product approval. Do not
request that same spike approval again.

UD-01 BOTH NiceGUI AND Lichtblick, UD-02 DOE-92/false physical flags and UD-03
DOE-90 functional acceptance with DOE-93/87 deferrals remain. **UD-04 / DOE-94:
THIS KNOWN SLOW LAB HOST IS NOT REPRESENTATIVE OF TYPICAL CPU CAPACITY.** Local
throughput/import/draw/cleanup timings cannot define universal limits. The
deterministic double-deletion ordering below is a correctness problem, not
evidence that a slower CPU needs a longer timeout. All existing limits remain.
Read-only Linear confirms DOE-94 Backlog and its caveat; no Linear write occurred.

### Per-ID dispositions

| ID | Cycle003 disposition | Evidence / remaining scope |
| --- | --- | --- |
| F01 | design resolution preserved; runtime A02/A09/A15 failed in this candidate | The planned owner-before-hub ordering remains required. The chosen public callback/delete sequence violates actual pinned framework lifecycle; new runtime correction F05 below. Zero owned handles/tasks alone does not prove framework cleanup. |
| F02 | design resolution preserved; allocation/transport qualification unexecuted | Full ledger/adverse profile not exercised. Sparse startup/short-case absolute RSS is not an active-vs-idle delta, layer/heap/tail or saturation proof. F07 addresses missing harness enforcement. |
| F03 | design resolution preserved; saved-report/export implementation unexecuted | No real capture/report source binding, marker-origin, bounded converter or client replay was exercised. |
| F04 | design resolution preserved; full typed/order merge unexecuted | Toy MCAP writing/reading is not the eleven-iterator exporter, max-input/failure or publication proof. |
| F05 | **High / blocking revised lifecycle candidate; open** | Reentrant/framework second deletion from the disconnect callback |
| F06 | **High / blocking trust in any new green receipt; open** | Browser runner ignores server/background failures and multiple failure fields |
| F07 | **High / blocking another candidate run; open** | Independent source cutoff and complete supervisor/measurement boundaries missing |

### F05 — separate first-party sealing from framework-owned deletion

**Independent evidence:** prototype.py's synchronous on_disconnect callback calls
Owner.close_client → public client.delete(). Pinned installed client.py calls
disconnect handlers **before** creating/scheduling delete_content; that coroutine
later invokes self.delete() unconditionally. Client.delete() removes
Client.instances[self.id] with unconditional `del`. The saved server.stderr.txt
trace reaches delete_content line444 → delete line545 → KeyError for the same
synthetic client. All six inspected installed NiceGUI files match the pinned
8efe5e4bee83740f78be39782c5b11fac952c5d2 source hashes, including client.py.
Fresh [pinned client source](https://github.com/zauberzeug/nicegui/blob/8efe5e4bee83740f78be39782c5b11fac952c5d2/nicegui/client.py)
corroborates this ordering.

A focused independent execution of the **unmodified AST-extracted delete method
with stdlib stand-ins**, first then second call, produces KeyError. This verifies
the deletion mechanism, not actual asynchronous framework/client behavior. No
new app/server/browser candidate was launched. The author runtime trace supplies
the actual asynchronous failure evidence.

**Required public correction before retest:**

- on_disconnect/on_delete must perform idempotent first-party notification/
  sealing only: stop new view work, revoke consent, unsubscribe, cancel and track
  owned completion, and release first-party model references. Neither callback
  may call client.delete(), recursively or by merely deferring it one loop turn.
  An is_deleted check before a manual deletion does not prevent the framework's
  later unconditional delete.
- Let the framework own natural-disconnect deletion. Track its public completion
  separately from first-party seal/await completion. Public on_delete handlers
  execute **before** the rest of delete(), so that notification alone is not proof
  that the registry/elements/outbox are fully released. Public disconnected()/
  is_deleted observations may help, but their pinned semantics and reconnect
  behavior must be checked; do not equate socket loss with completed deletion.
- Define explicit root-close versus natural disconnect, reload/reconnect, pending
  draw, on_delete reentry and old app-epoch paths. Root close still awaits required
  owned cleanup before H/A exit. If no public cooperative path meets the unchanged
  gate, report failed/incomplete rather than touching private deletion tasks,
  Client.instances, NiceGUI globals or suppressing KeyError.
- Reconnect must not revive a sealed lease or issue hardware/capture commands.
  Any fresh view lease needs explicit new epoch/admission under unchanged quotas.

**Proving:** preserve the failing callback pattern as a negative control in a
separate attempt. First show the corrected harness detects its server failure.
Then test one small revised lifecycle candidate: close/reload/reconnect and
root-shutdown with a pending draw; observe first-party seal, awaited owned work,
actual framework deletion, no post-delete updates/error and owner-before-hub
order. Do not claim all-factories/churn/raw/command-settlement gates from this
small case. No framework patch, private task cancellation, version change,
fixed sleep “fix,” or timeout increase.

### F06 — fail the aggregate on every unexpected error channel

**Evidence:** browser-probe.mjs writes server stdout/stderr to files, but never
reads/aggregates the recorded background traceback. Its final predicate is only
`result.failure || stopReason`. Even populated result.errors or a false
case.passed does not affect that predicate. One case (Lichtblick startup) has no
explicit pass verdict. Owner.task discards completed tasks without retrieving/
recording unexpected exceptions; gather(return_exceptions=True) is not itself
an error verdict. Thus “server process looked alive / browser completed / own
counts zero” can still return exit0.

The [pinned background task implementation](https://github.com/zauberzeug/nicegui/blob/8efe5e4bee83740f78be39782c5b11fac952c5d2/nicegui/background_tasks.py)
routes task failures to app.handle_exception. Its public app.on_exception hook is
available; Context7 corroborates that API, while pinned source governs behavior.

**Required outcome:** before another candidate, implement a fail-closed harness
within the ignored spike family. Collect public NiceGUI app exceptions, owned
task results, asyncio loop errors, server stderr/log exceptions, browser page/
console/request failures, assertion verdicts, process exit/signal/stop reason and
missing evidence. Use public hooks/standard logging/loop APIs; no monkeypatching
framework internals. Preserve errors rather than replacing logs with a derived
green summary. Read final streams after child closure/reaping, so a delayed
disconnect exception is not missed by early result publication.

Every required case needs pass/fail/unexecuted with an assertion and actual
evidence. Missing/false/error outcomes cannot make that phase green. Mark
out-of-phase unexecuted cases explicitly rather than pretending startup exercised
protocol/layout/replay. Keep expected injected failures explicitly identified
as negative controls; the **injected candidate** fails, while its meta-test passes
only when the harness correctly rejects it. Unexpected errors are never ignored.

**Proving:** deterministic harness self-tests for a false case, browser error,
server background exception after successful page checks, owned-task error,
unexpected child exit, and missing final receipt. Each rejects the candidate/
returns nonzero; a clean minimal control passes. Reuse the original double-delete
failure as a real negative control under corrected supervision. Preserve all
attempts in separate immutable directories. The existing document.readyState
JavaScript response supports a JS roundtrip only, not ECharts finished rendering
or a qualified 250 ms draw-application acknowledgment.

### F07 — enforce source, phase, memory and teardown scope independently

**Evidence:** source() runs while owner.ready; there is no independently enforced
30-second publication deadline. The author correctly labels observed ~5.792 s
source activity as observation, not proof of a cutoff. The runner only has
60-second import/runtime supervisors. Also, peakBase remains undefined until
after readiness: early application-allocation peaks are outside its delta guard.
finally awaits browser.close() **before** starting its five-second server-stop
clock, and the final kill path does not robustly await/reap every owned child
before the verdict. Coarse 250 ms ps samples are not proof of instantaneous peak,
parser attribution, heap/tail or full-profile boundedness.

**Required outcome:** harden the harness first, preserving all declared values:

- Explicit phase/attempt identity and monotonic deadlines, no infinite readiness
  retry or stale undefined URL. Separate provisioning/import from the declared
  runtime case and report cold/end-to-end times. Do not retroactively reinterpret
  a failed 150x100 ms startup attempt as passed or lengthen a product limit.
- A <=30 s synthetic-source deadline with publisher-side stop and independently
  supervised expiry/stop acknowledgment; <=60 s case ceiling and <=5 s teardown
  as declared. Source stops even when the browser or scenario stalls. Freeze alone
  is not a hard stop. Report scheduled/emitted/observed/stop timestamps and gates.
- Establish/document the incremental-memory reference before the phase it guards;
  do not let a late baseline erase startup peaks. Retain absolute and incremental
  samples, missing-sample/guard failures and sampling limitations. If the existing
  watcher cannot measure/enforce a required property, leave it inconclusive.
  Do not call 151,696 KiB absolute sparse RSS a <=192 MiB delta pass.
- Bound cleanup of browser/context **and** server/owned descendants with one
  externally effective supervisor, including exception paths and open streams.
  Await/reap before publishing the final receipt; forced termination is failure.
  Only exact owned subprocesses may be stopped, never existing user browsers,
  production processes or broad name-based pkill.

Use deterministic/fake-clock supervisor tests before another candidate: hung
readiness, blocked browser close, source overrun, early RSS breach and late server
exception. These test the unchanged deadline logic, not a new shorter/larger
policy. Then run only the focused corrected lifecycle/negative-control cases.
Full adverse transport/client/export/qualification work waits for the next review.

### Verified progress versus open gates

| Slice | Independent conclusion |
| --- | --- |
| Approval/provisioning | Isolated-spike approval corroborated by current user and approval receipt. 57-package final frozen lock, overlap pin checks and binary-install/import receipts support provisioning on this host only; no full root SDK/dev compatibility claim. |
| Source/artifact provenance | Rehashed all **11** harness/prototype/lock provenance entries and **62** frozen evidence entries: zero mismatches. Six installed NiceGUI source hashes match their recorded pinned hashes. Prototype15cc5de… / harness2206599… identify the failed candidate. |
| Local web asset | Rehashed actual 40,752,745 B archive: **53e82b04c887cba89e6cb382128943929c13eedce5e80578f4a11c98cb5610df** matches. Source/license pins retained; no desktop compatibility claim or source vendoring. |
| NiceGUI page | Saved browser sequence13→20 and frozen44→44 support minimal synthetic page/JS activity; screenshot inspected. Full waveform values/units/channel/time conformance, draw-finished ACK, repeated factories and cleanup are not established. |
| Lichtblick | Screenshot/DOM show v1.31.0 “No data source” dialog. Real web startup only; no Foxglove connection/schema/layout, generated-MCAP open/seek/replay or multi-client acceptance. Its generic default 3D panel is not a MuseBoard pose capability. |
| MCAP fixture | Independently read the existing **3,078 B /20-message** synthetic file with candidate mcap reader and checked every known value/topic/log+publish timestamp. SHA **645df6be133ccfb8c0d706f9d481b8e0648b83449cfdfea010c492b5a5151b40** matches. Same-package reader, no independent decoder/client/converter validation. No source fixture was rewritten. |
| Runtime cleanup | FAILED. Owner C_quiescent and server stop observations do not erase delayed framework failure. Command-settlement/raw/registry-send cases unexecuted. |
| A01–A18 / resource gates | Retained. No saturated ledger/parser/framework peak, full four+one profile, service persistence parity, max exports, 100-cycle churn, old-app/shared-listener regression or physical gate passes from this candidate. |

Attempt1 ESM resolution failure, attempt2 finite-readiness failure, cold
backend-import diagnostic and attempt3 zero-exit/server-error evidence remain
visible and are not merged into a green run. The explicit preload barrier
separates import from app/listener/source creation; it does not establish cold
performance or representative-hardware qualification. No preserved result or
threshold was overwritten.

### Preservation, checks and next scope

Independent checks: stdlib AST/source/failure-mechanism check; Node harness source
inspection; frozen provenance/archive/source hashing; read-only synthetic MCAP
reader check; local Markdown/fence/newline/whitespace/acceptance-ID checks and
git diff --check. The initial verifier mis-resolved the manifest's packet
IMPLEMENTER-RESPONSES.md as artifact-relative; corrected lookup yielded **62/62**
matches without changing a file. No candidate runtime rerun, app import/startup,
browser launch, install, hardware/private replay, production-service query,
Linear write, agent, application/test/manifest/lock edit, commit or push.

Pre-append static check **8 documents /31 local links /zero errors**;
git diff --check **exit0**. Recomputed original root environment:
**10,180/10,180** inventoried .venv files unchanged. Author's 692-file baseline has
only its response append changed; reviewer baseline is also **692** files.
All accepted source/uncommitted corrections, six other author-owned docs,
predecessor histories and private storage remain intact. Final verification
permits only this reviewer append. HEAD remains
**83596cc4629c64ace5816552db2f70bfaa9f9af4**; earlier reviewer prefix SHA remains
**42c7211b3d8b5d5572cfc9b98c302dd689230deaff02602a4580538cd9e7780d**.

Independent evidence:
`/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-doe91-cycle003-jv48n_fh/`.
The original .artifacts/doe91-cycle002-spike/ is preserved, not a scratch output
target for retries.

**Next actor: Implementer.** Existing approval persists for the isolated slice.
Correct F05–F07 in a **new ignored** attempt family, with fail-closed harness
self-tests first, then the focused public lifecycle correction/negative control.
Return for Cycle004 before broader transport/client/export work or any promotion.
No new user decision is needed to correct these within the approved spike.
If the public cleanup path cannot meet unchanged gates, stop/report the exact
remaining blocker. Neither the slow-host caveat nor this handoff waives a gate.

### Next copyable implementer handoff

```text
FOR CODEX — IMPLEMENTER — BOUNDED SPIKE CORRECTION

Work in /Users/joshc/develop/museboard; packet:
/Users/joshc/develop/museboard/docs/plans/2026-12-10--track-3-nicegui-and-lichtblick-telemetry-dashboard/

Read repo instructions and human-relayed-feature-review-alpha SKILL.md/references/handoffs.md under docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/. Read all packet docs, reviewer section "2026-12-10T07:02:06-06:00 — Cycle 003 — failed isolated compatibility candidate and corrective review" and your exact response "2026-12-10T06:55:12-06:00 — Response to Cycle 002 — DOE-91 isolated compatibility spike, cleanup failure and stop for review".

Disposition: changes_requested; candidate FAILED despite browser exit0. F01–F04 design resolutions persist; new blocking F05–F07 cover public deletion ordering, fail-closed error aggregation and independent source/supervisor enforcement. Existing user approval "yes i approve" (approval.json transcription06:43:02-06:00, original message time unknown) covers only Cycle002's bounded isolated spike and its scoped correction; do not ask again or expand it.

Preserve .artifacts/doe91-cycle002-spike/ and all failed attempts unchanged. Work in a new ignored .artifacts/doe91-cycle003-correction/ family with per-attempt frozen sources/hashes/logs. First fix/prove the harness with deterministic negative controls: server background failure after successful browser checks, false/missing case, page/task error, child exit, source overrun, blocked cleanup and early RSS breach. Every unexpected error must reject the candidate and return nonzero. Enforce separate <=30s source, <=60s case, <=5s full owned-process teardown and declared resource ceilings without tuning them.

Then test only the focused revised lifecycle candidate: disconnect/delete callbacks seal first-party state and request tracked cleanup, never call/reenter/defer client.delete; let pinned framework own natural-disconnect deletion and verify actual public completion. Include close/reload/reconnect, pending draw and root shutdown; distinguish on_delete notification from completed deletion. No private framework/global/task patch or swallowed KeyError. Preserve the original failing pattern as a detected negative control. If public cooperative cleanup cannot meet the unchanged gates, stop and report.

Use only the existing isolated pinned environment, explicit synthetic factories, disposable MUSEBOARD_DB AND MUSEBOARD_RECORDINGS_ROOT and private NiceGUI storage. No production service, root source/manifests/locks/current-env edit, full DOE-91 implementation, further transport/export promotion, hardware/private replay, remote host, limit tuning, framework upgrade, Linear mutation, agents, commits/pushes.

Carry UD-01 BOTH surfaces, UD-02 DOE-92 flags, UD-03 DOE-90 acceptance/DOE-93+87 deferrals, and UD-04/DOE-94: KNOWN SLOW LAB HOST, NOT REPRESENTATIVE OF TYPICAL CPU CAPACITY. No CPU explanation excuses this deterministic deletion bug; local measurements still carry the caveat. Preserve all contracts, uncommitted work, private/active sessions and histories.

Append your per-ID Response to Cycle003 in IMPLEMENTER-RESPONSES.md with approval provenance, exact hashes/cases/commands/exits, detected negative controls, cleanup/error/source-stop evidence, failures and unexecuted gates. Update author-owned status docs to distinguish old design-only/provisioning text from current failed-spike state; do not edit reviewer history. Return one copyable prompt for this existing independent reviewer requesting Cycle004 and naming your exact new response section. No candidate acceptance or prototype promotion is implied.
```

## 2026-12-10T07:34:27-06:00 — Cycle 004 — reconnect fault, lifecycle verdict and owned-process verification

**Disposition: `changes_requested`; focused lifecycle candidate remains FAILED.**
The correction makes material progress: independent policy/control tests pass,
real double-delete negatives are rejected, and reload reaches public deletion.
Those results do not accept reconnect, pending-draw root shutdown, full cleanup
or the broader compatibility spike. F05–F07 remain open for the scoped outcomes
below; F01–F04 design resolutions remain intact.

Reviewed exact author section **2026-12-10T07:24:30-06:00 — Response to Cycle 003 —
DOE-91 fail-closed supervision and focused lifecycle correction**, Cycle003,
all current packet documents, frozen sources/receipts/raw streams, public API
references and relevant installed source. Followed repo instructions and the
human-relayed review skill/handoffs. Current approval still covers only the
isolated spike and scoped corrections; do not request it again or broaden it.

**UD-01 BOTH surfaces; UD-02 DOE-92 obligations/false flags; UD-03 DOE-90 functional
acceptance with DOE-93/87 deferrals; UD-04/DOE-94 unchanged. THIS KNOWN SLOW LAB
HOST IS NOT REPRESENTATIVE OF TYPICAL CPU CAPACITY.** No timer, rate, quota,
deadline, resource ceiling, package or production setting changed in this review.
A rejected intentional fault is not permission to ignore a real TimeoutError.

### Per-ID dispositions

| ID | Independent Cycle004 disposition |
| --- | --- |
| F01–F04 | resolved for design, preserved; broad runtime/transport/export/client/physical gates still open |
| F05 | **partially verified; blocking**. Corrected reload/natural deletion is supported, with no KeyError in lifecycle01. Reconnect uses a one-sided intercepted fault, draw timeout does not locally seal, and pending-draw root proving was not reached. |
| F06 | **partially verified; blocking lifecycle verdict gap**. All 12 supplied policy tests and 12 lightweight supervised controls independently meta-pass. Error aggregation correctly rejects real negatives and lifecycle01. The aggregate still ignores invalid/missing semantic cleanup traces. |
| F07 | **partially verified; blocking exact descendant-accounting gap**. Source/case/teardown decisions and declared control paths are exercised; actual saved children are reported reaped. The discovery algorithm can report no remaining PIDs while an unseen orphan of an owned process group survives. Instantaneous memory/full-load expiry/broader qualification remain unverified. |

### F05 — separate fault semantics, timeout sealing and reconnect policy

**Observed evidence:** lifecycle01 records initial view, then reload with a new
client/lease. First seal→public deletion is **0.253631 s**; on_delete reports
is_deleted=false and subsequent completion reports true/zero elements. The
second view hits task_error TimeoutError at server monotonic **105503.062110**.
Source stop follows at **105503.062638**, while that view's seal occurs later at
**105503.098959**, during shutdown/disconnect. Its public deletion subsequently
completes in **0.255917 s**. The root zero-count observation follows that unwind;
it is not evidence for the unreached deliberately pending-draw root case.

**Fault boundary:** browser.mjs calls route.connectToServer() but retains only
the page-side route, then invokes route.close(). The public
[Playwright WebSocketRoute API](https://playwright.dev/docs/api/class-websocketroute#web-socket-route-close)
defines close as one-sided. Installed Playwright1.61.0 coreBundle.js confirms
page-route.close calls closePage; the returned peer's close calls closeServer.
An independent execution of that extracted installed class with a stub channel
observed connect→closePage only, and closeServer only after explicit peer close.
No browser/network candidate was run by the reviewer. Default forwarding of
browser/server-originated closure events is distinct from assuming both routed
endpoints were closed by this API call.

This explains a **test-fixture ambiguity**, not a proved sole cause for every
timing failure. The frozen run lacks peer-close/timer-stage evidence to prove
which equal-duration 250 ms timeout fired first. Do not attribute it to CPU or
treat this proxy fault as proved physical/network disconnect behavior.

**Candidate defect:** Owner.draw's exception path only emits draw_finished;
spawn's done callback records the error. Neither seals that view on failure.
An independent AST-extracted draw check with a TimeoutError-producing stub client
left sealed=false and the synthetic handle present. This is a mechanism check,
not a framework runtime run. Actual saved trace likewise seals only after the
global supervisor begins unwinding. The contract requires unhealthy view cleanup
at its own failure boundary, without reliance on global scenario termination.

**Required bounded correction/proving:**

1. Retain both public routed endpoints, explicitly document the injected fault and
   record endpoint/document/client/lease identity and close events/times. For a
   normal transport-disconnect case, close/observe both intended legs rather than
   assume the original one-sided proxy call notified the server. Do not access
   NiceGUI private socket globals or change framework reconnect settings.
2. On unexpected connection/JS failure, immediately seal/revoke/unsubscribe that
   view through its idempotent owner and track cleanup; still record/reject the
   unexpected error. Cover initial connected() failure as well as an in-flight
   request; the current connected() await is outside draw's try/finally. Avoid
   untracked cleanup or a self-cancellation path that hides the original error.
3. Distinguish a no-roundtrip-in-flight transport-close/reconnect case from an
   intentionally stranded in-flight roundtrip. The latter may be an explicitly
   rejected negative candidate whose meta-test proves timely sealing/cleanup.
   Never turn a real timeout into a passing reconnect by suppressing it.
4. Distinguish the **one-second view-release gate** from automatic retry timing.
   browser.mjs also uses one second to wait for a new routed connection, but the
   reviewed contract does not establish a one-second client retry SLA. The pinned
   NiceGUI client leaves Socket.IO reconnection backoff defaults intact; its
   bundled client uses a 1000 ms initial delay with randomization. Reusing the
   cleanup gate as a retry expectation confuses different milestones. Clarify
   scenario semantics in author docs: keep one-second cleanup, unchanged framework
   retry defaults and the existing overall case ceiling; report retry observation/
   noncompletion separately. This is not authority to tune/increase a timeout.
5. Track same-document old-lease nonrevival separately from any framework-triggered
   new-document reload/fresh admission. A new document's valid fresh lease is
   different from reviving the sealed one; a global active_handles==0 check alone
   cannot classify both. Preserve per-view quotas/epochs and no acquisition start.
6. For the pending-draw root case, prove the request is actually pending **at root
   seal**, is cancelled/settled by that close, and completes the required ordering/
   zero-reference/cleanup gates. An earlier pending_draw flag or browser case
   emitted before shutdown is not its postcondition.

Use deterministic stub/timeline cases first, then only small focused isolated
lifecycle cases under the existing approval. No broader protocol/export/load work.

### F06 — keep the error coverage, add independent lifecycle predicates

Independent execution of the copied, byte-identical test_policy.py:
**12 tests passed, exit0**. Independent execution of the supplied 12 actual
lightweight supervisor fixtures: **12/12 meta-pass**, clean candidate exit0 and
all 11 injected candidates exit1. Output paths/module location bindings were
relocated to the reviewer's temporary evidence folder only; supervisor/policy/
fixture logic was unchanged. No NiceGUI app/browser was launched for those tests.

Frozen real negative-delete02 has successful page checks but rejected app/log/
stderr/server-final KeyError; the revised aggregate correctly does not use child
exit0 as a pass. lifecycle01 is also correctly rejected on task_error, worker_error,
server-final error, four missing cases and browser exit1. Preserve this progress.

**Remaining demonstrated counterexample:** on a synthetic in-memory copy only,
remove known injected error flags, give all required browser cases explicit pass/
evidence and children exit0/reaped, but set C_quiescent to **one client, one task,
one handle and two seconds**. Current verdict returns **passed=true / exit0**.
The real receipt was never edited. The function does not inspect that required
one-second/zero-owned-resource trace or ordering; it trusts case flags/error
channels to discover violations indirectly.

**Required outcome:** add phase-specific semantic predicates to the aggregate:
required uniquely bound terminal/cleanup events, finite coherent times, zero
owned views/tasks/leases, per-client release bound, root pending→seal→settled
relationship and C completion before hub/service exit. Bind final events to their
actual child/attempt/epoch; absent, duplicate or malformed required evidence is
not a pass. Keep unrelated later A01–A18 gates explicitly unexecuted.

Add negative policy cases for nonzero quiescent counts, >1 s view release,
missing/reordered cleanup, pending already expired before root seal and forged/
wrong-child final evidence. A clean trace must pass. Do not weaken existing
12 tests or turn intentionally rejected candidates into accepted application
runs. Keep all raw errors/streams and preserve cleanup failure even after a
primary scenario already failed.

### F07 — exact process ownership must survive parent exit

Independent fixture runs verify the current source/case/memory/teardown decision
paths, including source-overrun, early injected RSS breach and forced blocked-
cleanup rejection. Original lifecycle01's direct server exits0/browser exits1,
both marked reaped; no force-kill is reported. Its measured ~0.710 s owned teardown
is local short-case evidence, not arbitrary-load or instantaneous memory proof.

**Remaining demonstrated ownership gap:** snapshot starts only from Popen roots
whose poll() is None, then discovers current descendants by PPID and remembers
seen PIDs. Final remaining detection considers only that seen set. If an owned
root exits after creating a child that was not previously sampled, the child can
be reparented and disappear from this accounting. A pure execution of the actual
AST-extracted snapshot with mocked rows used an exited root1111 and surviving
child4242 with PPID1/PGID1111. The current final logic returned **[]**, omitting
that child. No OS process was started/signaled by this counterexample. It does
not establish that such a leak occurred in the saved runs.

**Required outcome before another browser candidate:** preserve verifiable launch/
creation and owned group/session provenance across root exit, discover still-
owned orphan members without relying only on current ancestry/previous samples,
and fail incomplete inventory. Protect signaling against PID/group reuse with
verifiable lifetime identity; if identity cannot be established, do not guess or
signal an unrelated process—report cleanup incomplete. Keep exact owned-process
scope and no name-based/broad process killing. A depth-limited walk that is not
complete must fail rather than silently count fewer descendants.

Add deterministic ownership fixtures for parent-before-first-child-sample exit,
reparenting, reused PID/group identity and an unrelated same-name process. Assert
the unrelated process is never selected for signaling and unknown ownership
cannot produce a clean receipt. Maintain unchanged 30/60/5 and 768 MiB gates.
Live OS escalation tests must stay limited to owned disposable fixtures; mock
identity edge cases need not create dangerous host conditions.

Publisher-side checks, independent supervisor stop decisions and accounting
remain useful. Full 30-second expiry under real framework load, late acknowledgment
semantics, saturated layer accounting, instantaneous peaks and representative
hardware remain unexecuted; do not qualify them from these controls. Sparse ps
sampling and a zero-before-spawn conservative reference are not heap/tail or
active-vs-disabled RSS measurements. No new performance claim.

### Provenance, preservation and checks

- All **364** files in final-provenance artifact manifest rehashed: zero mismatch.
  All **185** per-attempt frozen source entries match, including the final
  negative02/lifecycle01 shared five-source set and mode separation.
- Entire original spike baseline: **10,670/10,670 files unchanged**. Root
  environment inventory: **10,180/10,180 files unchanged**. Accepted hub/producer
  identities and uncommitted application/test/manifest/lock bytes are preserved.
- Author baseline692 differs at exactly its seven declared author docs,
  with **685 outside files unchanged**. Reviewer's own baseline692 matched
  completely before append. Earlier reviewer SHA-256 remains
  **f885694d3e94be6c5816a8ecba04b2469ee1f2aba4c073b8b584dba540c105d0**.
  HEAD remains **83596cc4629c64ace5816552db2f70bfaa9f9af4**.
- Pre-append static checks: **8 docs /31 local links /zero errors**; fences,
  final newlines/trailing whitespace and git diff --check passed. Final checks
  permit only this reviewer append. Original receipts/attempts remain untouched.
- Reviewer proving: 12 policy tests; 12 supervised lightweight child controls;
  extracted-method/counterexample checks for route close, draw failure, lifecycle
  verdict and process accounting; source/receipt/provenance/static inspection.
  The initial guessed unbundled Playwright file path was absent; actual installed
  coreBundle.js was then located/read. No application/browser candidate rerun,
  package installation, root source change, private framework patch, production
  query/change, hardware/private replay, Linear mutation, agent, commit or push.

Evidence:
`/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-doe91-cycle004-fe2h_2t9/`.
Policy/source stand-ins demonstrate specific mechanisms, not actual transport/
OS identity correctness or a passing new client candidate.

**Next actor: Implementer, same isolated corrective scope.** First harden/prove
F06/F07 predicates/ownership and F05 immediate sealing/scenario semantics with
deterministic checks; then test only the focused paired-close/nonrevival and
pending-draw root cases, preserving the asymmetric/in-flight timeout as a rejected
negative control where appropriate. Return for Cycle005 before broader spike or
product work. No user reapproval, numerical tuning or prototype promotion follows
from these directions; existing approval persists only for this slice.

### Next copyable implementer handoff

```text
FOR CODEX — IMPLEMENTER — CYCLE004 SCOPED CORRECTION

Work in /Users/joshc/develop/museboard; packet:
/Users/joshc/develop/museboard/docs/plans/2026-12-10--track-3-nicegui-and-lichtblick-telemetry-dashboard/

Read repo instructions, human-relayed-feature-review-alpha SKILL.md/references/handoffs.md, all packet docs, reviewer section "2026-12-10T07:34:27-06:00 — Cycle 004 — reconnect fault, lifecycle verdict and owned-process verification" and your response "2026-12-10T07:24:30-06:00 — Response to Cycle 003 — DOE-91 fail-closed supervision and focused lifecycle correction".

Disposition changes_requested: lifecycle01 remains FAILED. F01–F04 remain resolved for design. F05–F07 are partially verified/open. The 12 supplied policy tests and 12 supervised controls independently meta-pass; preserve those checks and all rejected candidates.

Existing approval covers only the isolated spike/scoped corrections; do not re-request or broaden it. Preserve both old artifact families unchanged. Use a new ignored .artifacts/doe91-cycle004-correction/ family with frozen per-attempt sources/results.

Before another browser candidate: fix/prove (F06) semantic lifecycle verdicts that reject nonzero counts, late/missing/reordered release and pending already expired at root seal; (F07) exact ownership across root exit/orphans plus PID lifetime/reuse-safe signaling; and (F05) immediate per-view seal on connection/roundtrip failure, while preserving the error verdict.

Correct the reconnect fixture using both public Playwright route peers and observable close events. Separate paired transport close from asymmetric in-flight timeout negative control; do not assume page-route.close closes both legs. Separate one-second view cleanup from client retry/backoff; keep all numbers/framework defaults and overall case ceiling unchanged. Track old document/lease nonrevival versus legitimate fresh document/lease. Prove genuinely pending request at root seal and awaited cleanup, not just a pre-close flag.

Then run only the focused corrected lifecycle/negative-control cases and return for Cycle005. No swallowed TimeoutError/KeyError, private patch, upgrade, limit tuning, root app/environment changes, prototype promotion, broader transport/export work, production services, hardware/private replay, Linear mutation, agents, commits or pushes.

Use existing isolated dependencies, synthetic-only factories and disposable MUSEBOARD_DB AND MUSEBOARD_RECORDINGS_ROOT/NiceGUI storage. Carry UD-01 BOTH surfaces; UD-02 DOE-92 flags; UD-03 DOE-90 acceptance/DOE-93+87 deferrals; UD-04/DOE-94: KNOWN SLOW LAB HOST, NOT REPRESENTATIVE OF TYPICAL CPU CAPACITY. Preserve all source/contracts/uncommitted work/private sessions/histories.

Append per-ID Response to Cycle004 in IMPLEMENTER-RESPONSES.md: exact sources/hashes, tests/commands/exits, negative-control detection, fault/timeout/seal ordering, semantic cleanup verdict, owned-process proof and remaining unexecuted gates. Do not edit reviewer history or claim acceptance. End with a copyable Cycle005 independent-review prompt naming your exact response section and actual evidence.
```

## 2026-12-10T09:08:00-06:00 — Cycle 005 — reconnect sealing, semantic verdict and held-session ownership verification

**Disposition: `changes_requested` (small, bounded); the scoped F05–F07 candidate is
substantially verified.** The three final runs (paired02, pending-root01,
asymmetric02) and every scoped control reproduce. The remaining gaps are in how the
aggregate verdict proves the scenario-specific behavior, not in the observed
runtime results. Nothing here accepts the broader compatibility spike, A01–A18,
Lichtblick, export or live gates.

Reviewed exact author section **2026-12-10T08:29:30-06:00 — Response to Cycle 004 —
DOE-91 reconnect sealing, semantic lifecycle verdicts and held-session ownership**,
Cycle004, all current packet documents and `.artifacts/doe91-cycle004-correction/`.
Followed repository instructions and the human-relayed review workflow. The skill
path in the standing contract is the draft under `2026-12-08--human-relayed-feature-review-skill/`;
no installed skill copy was found, so that draft was the reference. Existing
approval covers only the isolated spike and scoped corrections; it was neither
re-requested nor broadened.

**UD-01 BOTH surfaces; UD-02 DOE-92 obligations/false flags; UD-03 DOE-90 functional
acceptance with DOE-93/87 deferrals; UD-04/DOE-94 unchanged. THIS KNOWN SLOW LAB
HOST IS NOT REPRESENTATIVE OF TYPICAL CPU CAPACITY.** No timer, rate, quota,
deadline, resource ceiling, package or production setting was changed. The
reviewer-observed local timings below are local slow-host data only.

### Per-ID dispositions

| ID | Independent Cycle005 disposition |
| --- | --- |
| F01–F04 | resolved for design, preserved; broad runtime/transport/export/client/physical gates still open |
| F05 | **resolved for the scoped sealing/old-lease/pending-root outcomes; three labeling limits recorded below (non-blocking).** |
| F06 | **resolved for the scoped cleanup/identity/order/count verdicts.** The aggregate now rejects every Cycle004 counterexample. Scenario-specific evidence is not yet enforced; tracked as new F08. |
| F07 | **resolved for the scoped held-session launch model; non-blocking residuals recorded.** The Cycle004 orphan/reuse/unknown-identity gap is closed for the controlled launcher. |
| F08 (new) | **open, bounded.** Aggregate verdict does not require scenario-specific server evidence or audit every guardian (below). |
| F09 (new) | **open, bounded.** Derived negative-control/summary artifacts have no preserved generator (below). |

Only the reviewer resolves IDs; F05–F07 are resolved here only for the stated
scoped outcomes and not for any full-product, load or hardware claim.

### Independent reproduction

Reviewer-owned outputs: `/tmp/museboard-doe91-cycle005-rev/` (copied sources and
fresh attempt directories; nothing written into the author family). The copies were
bound to the existing isolated interpreter via a symlinked read-only root.
Supervisor/policy/fixture logic was unchanged.

| Check | Reviewer result |
| --- | --- |
| `test_policy.py` (original) | 12 tests pass |
| `test_corrections.py` | 15 tests pass |
| `test_view.py` (AST-extracted methods) | 3 tests pass |
| `test_ownership_os.py` (owned OS fixture) | pass, child exit 0, reaped, orphan seen with PPID 1 and own session before any census; 0.219 s local |
| `test_supervisor.py` fresh prefix `rv5` | 12/12 meta-pass; clean exit 0, 11 injected candidates exit 1 |
| Verdict recomputation over frozen receipts | paired02 pass, pending-root01 pass, asymmetric02 reject (`task_error`,`server_final_errors`), paired01 reject, asymmetric01 reject; all identical to the stored verdicts |

The sandbox blocks `ps`, which the ownership census needs. Only the owned OS
fixture and the supervised-control run were therefore executed outside it; those
two runs started only their own disposable fixtures. No NiceGUI app or browser
candidate was rerun. Afterward no owned process remained.

### F05 — verified outcomes and labeling limits

Verified from frozen raw events (server monotonic seconds):

- **asymmetric02 (rejected timeout negative):** held request deadline
  108490.415142; settled `failed` 108490.415784; **local seal 108490.415925**;
  `task_error` 108490.419284; root seal 108490.535904. The view seals about
  0.14 ms after the failure and before both the task error and global teardown.
  Error remains preserved and the aggregate rejects it. Cleanup 0.840 s, no forced
  signal, no remaining owned PID. The AST-extracted `test_view.py` cases separately
  show initial-connect and in-flight failures seal and re-raise the original error.
- **paired02:** with the roundtrip paused, both public route peers were asked to
  close. A new routed pair appears with the same framework client/document/tab
  identity; the server seals the old lease with reason `reconnect_old_document`
  (the second `client_connect` is logged `sealed=true`, `connections=2`); public
  deletion completes 0.281 s after seal; zero views/tasks/handles. No revival of
  the old lease and no fresh-document admission were observed. Same frozen sources.
- **pending-root01:** held request start 108310.601972, deadline 108310.851966,
  root seal 108310.675365 with the same request awaiting, cancelled at
  108310.675672 (0.31 ms later), public deletion 0.267 s after seal, then C
  quiescent, then exit events in order. Independent mutation controls reject
  root-after-deadline, early settlement, an acknowledged outcome, wrong client and an
  empty pending list.

Non-blocking limits to state in author docs (no rerun needed for these):

1. **“Paired close” is a requested close, not an observed one.** The receipt has
   `fault_legs_requested_closed` only. No `page_leg_closed` or server-side
   disconnect event exists in paired02; the seal came from the repeated-connect
   defense, 1.37 s later. That is the intended first-party behavior under the
   framework's reconnect grace period, but the case name/evidence
   (`paired_close … sealed:true`) must not imply the close itself notified the
   server. Describe it as “close requested on both peers; seal on repeated connect”.
2. **`document_id` in browser case evidence is a fixture-injected UUID**
   (`window.DOE91_document`), not the framework `document_id` in the routed socket
   URL (`70741645…` vs `5588cbe5…`). Classification actually keys on client id.
   Label it as the fixture's page-load identity and also record the framework
   document/tab identity from the routed URL.
3. The `retry_observed_ms` (12.9 ms) caveat is correctly documented by the author;
   keep it separated from the 1.376 s fault-to-routed-pair interval.

### F06 — scoped verdict verified, with counterexamples

In-memory mutations of copies of the real receipts (originals untouched) were all
**rejected** by the aggregate: nonzero quiescent task count, quiescent
time 1.5 s, seal-to-delete 1.2 s, repeated connect left unsealed, missing seal,
root after pending deadline, held request acknowledged rather than cancelled,
settled before root, wrong pending client, and no pending request. This confirms
the Cycle004 gap is closed.

### F07 — scoped ownership verified, residuals recorded

Code inspection plus the owned OS fixture confirm kernel identity (PID, UID, birth,
SID, PGID), launch records before exec, held leaders until audited release,
full-session census instead of a seen-PID set, and no signal after release or on
changed lifetime. Real receipts show three released, verified guardians per
browser attempt, no forced signal, no remaining PID and all children reaped.

Non-blocking residuals (state them; none changes a limit):

1. Escalation signals only the leader's process group. A verified member in a
   different process group of the same session would be reported as
   `unheld_owned_subgroup` and fail the run, but could survive the forced path.
   Document this or add a verified-member signal path.
2. A process that calls `setsid()` leaves the censused session. The author already
   states this is outside the controlled launch model; keep that statement.
3. The census `ps` call has a hard-coded 0.5 s timeout. Failure is fail-closed in
   every code path inspected (error recorded or exception with receipt written),
   but this is an unreviewed timing constant on a slow host; do not tune it, only
   document it as fail-closed.

### F08 (new) — scenario-specific evidence and all-guardian audit are not enforced

On in-memory copies of the real paired02 receipt the aggregate returned
**pass / exit 0** for each of these:

- all `fault_start`, `fault_legs_requested_closed` and `routed_pair` events removed;
- the repeated `client_connect` and the reconnect seal removed;
- every `client_connect` removed;
- `paired_close` and `reconnect_classified` evidence replaced by `{"x":1}`;
- the recorded classification flipped to `fresh_document_admission`;
- the third (Chrome) guardian set unreleased/unverified when `owned_browser_pid`
  was pointed at the server's guardian.

The real runs are unaffected, and the original Cycle004 cleanup counterexamples are
closed. But the aggregate trusts browser-emitted booleans for the scenario itself
and audits only the guardians named by browser-reported PIDs. Policy-level
regression would not be detected.

**Required bounded outcome:**

1. For `paired`: require uniquely bound server-observed evidence of the fault, a
   second routed pair for the same client, a repeated connect (`connections≥2`,
   `sealed=true`) preceded by a seal of the same lease/client with an allowed
   reason, and a classification consistent with those server events. For
   `asymmetric`: require the local-seal-before-`task_error`-before-root ordering
   as code in the verdict (see F09). For `pending_root`, keep the current checks.
2. Require every guardian present in the receipt to be verified, released with an
   empty-member audit and epoch-matching, and cross-check `owned_browser_pid`
   against the Chrome-role launch record rather than the browser event alone.
3. Add each mutation above as a negative policy test. Keep the original 12 + 15
   tests green and do not weaken any check.

### F09 (new) — derived negative-control artifacts need preserved generators

`asymmetric-01/02/meta-verdict.json` (`local_seal_before_error_and_global_teardown`)
and `summary.json` are not produced by any file in the frozen source set or test
scripts (`grep` found no writer). I recomputed the asymmetric predicate by hand and
it holds, so no result is disputed. As evidence, though, the meta-pass is not
reproducible from preserved code.

**Required:** put the asymmetric meta predicate (and the summary/provenance
generators) into a preserved, hashed, tested script, or fold the predicate into the
verdict per F08. Keep old derived files as historical.

### Provenance, preservation and checks

- All **488** `final-provenance.json` artifact hashes rehashed: zero mismatch.
  All **203** frozen per-attempt source entries match. paired02/pending-root01/
  asymmetric02 share identical seven-source hashes, and the live top-level sources
  equal the frozen set (server `54849b05…`, browser `ce984f84…`, supervise
  `c29605a5…`, policy `fe42f8da…`, fixture `fc180ff9…`, guardian `8ee90769…`,
  ownership `4b834cb7…`).
- Protected families: Cycle002 spike **10,670/10,670** manifest hashes unchanged
  and Cycle003 **365/365** unchanged. Three extra regular-file paths in the spike
  tree are pre-existing `venv/bin/python*` symlinks dated before this work, not
  additions.
- Working-tree baseline (692): 682 unchanged, **10 differ**. Seven are the declared
  author docs. Three are **not author changes and not mine**:
  `RESOURCE-INDEX.md`, `docs/EXTERNAL-RESOURCES.md` and
  `docs/brain-model-research/README.md` were modified 08:51–08:58, after the
  author's 08:31 validation, by an unrelated EEGLAB research-intake edit
  (+38 lines, documentation only, no packet content). Preserved, untouched, outside
  this review; the author's "685 outside files unchanged" was true when written.
  I did not rehash the 10,180-file root environment inventory this cycle.
- HEAD **83596cc4629c64ace5816552db2f70bfaa9f9af4**; no staged files. Reviewer
  pre-append SHA-256 of this file:
  `3e1fcf7590f46dd945d0f27af737bec544f5ee43e70eb2a7bb644cd4d5097db1`.
- Not run by the reviewer: any browser/NiceGUI candidate, full A01–A18, memory/
  churn, real framework-load expiry, Lichtblick/MCAP/export, hardware or private
  replay, package installs, private patches, production services, Linear, agents,
  commits or pushes.

**Next actor: Implementer, same isolated corrective scope.** Mutation scripts and
fresh controls are in `/tmp/museboard-doe91-cycle005-rev/root/.artifacts/rev/`
(`mut.py`, `mut2.py`). No reapproval, tuning or promotion follows.

### Next copyable implementer handoff

```text
FOR CODEX — IMPLEMENTER — CYCLE005 SCOPED CORRECTION

Work in /Users/joshc/develop/museboard; packet:
/Users/joshc/develop/museboard/docs/plans/2026-12-10--track-3-nicegui-and-lichtblick-telemetry-dashboard/

Read repo instructions, the human-relayed-feature-review-alpha draft SKILL.md/references/handoffs.md, all packet docs, reviewer section "2026-12-10T09:08:00-06:00 — Cycle 005 — reconnect sealing, semantic verdict and held-session ownership verification" and your response "2026-12-10T08:29:30-06:00 — Response to Cycle 004 — DOE-91 reconnect sealing, semantic lifecycle verdicts and held-session ownership".

Disposition changes_requested. F01–F04 resolved for design. F05, F06, F07 are resolved by the reviewer only for their scoped outcomes. F08 and F09 are open and bounded. Preserve the Cycle002/003/004 artifact families unchanged; use a new ignored .artifacts/doe91-cycle005-correction/ family. Do not touch the three unrelated EEGLAB research-intake docs (RESOURCE-INDEX.md, docs/EXTERNAL-RESOURCES.md, docs/brain-model-research/README.md); they are another change and must stay preserved.

Do, in order, with deterministic tests before any runtime:
1. F08: in the aggregate verdict, require server-observed paired evidence (fault, second routed pair for the same client, repeated connect connections>=2 sealed=true preceded by a seal of the same lease/client with an allowed reason, classification consistent with those events); require every receipt guardian to be verified, released, epoch-matched and member-empty; cross-check owned_browser_pid against the Chrome-role launch record. Add each reviewer mutation (mut.py/mut2.py in /tmp/museboard-doe91-cycle005-rev/root/.artifacts/rev/) as a negative test. Keep the original 12 policy and 15 correction tests unweakened.
2. F09: put the asymmetric local-seal-before-task_error-before-root predicate and the summary/provenance generators in preserved, hashed, tested code; old derived files stay historical.
3. Label limits in author docs: paired close is a requested close with seal on repeated connect, not an observed leg close; browser document_id is a fixture page-load identity, also record framework document/tab ids from the routed URL; escalation signals only the leader group; setsid escape is out of scope; the 0.5 s census ps timeout is fail-closed and untuned.
4. If only policy/tests/docs change, re-evaluate the three frozen receipts offline into new derived files and keep originals. If server.py, browser.mjs, supervise.py, guardian.py or ownership.py change, rerun only paired, pending-root and asymmetric at identical frozen sources. If you rerun, ps must run outside the sandbox only for your own fixtures.

Return for Cycle006. No swallowed TimeoutError/KeyError, private patch, upgrade, limit or timeout tuning, root app/environment change, prototype promotion, broader transport/export/load work, production services, hardware/private replay, Linear mutation, agents, commits or pushes. Carry UD-01 BOTH surfaces; UD-02 DOE-92 flags; UD-03 DOE-90 acceptance/DOE-93+87 deferrals; UD-04/DOE-94: KNOWN SLOW LAB HOST, NOT REPRESENTATIVE OF TYPICAL CPU CAPACITY. Preserve all source/contracts/uncommitted work/private sessions/histories.

Append a per-ID Response to Cycle005 in IMPLEMENTER-RESPONSES.md with exact sources/hashes, commands/exits, negative-control detection and remaining gates. Do not edit reviewer history or claim acceptance. End with a copyable Cycle006 independent-review prompt naming your exact response section and evidence.
```

### 2026-12-10T09:12:03-06:00 — Cycle 005 addendum — workflow conformance correction and superseding handoff

Not a new review cycle. Cycle005 findings, evidence and dispositions above are
unchanged. This addendum corrects the entry's workflow record and replaces its
handoff prompt.

**Correction of a record claim.** Cycle005 said the human-relayed review workflow
was followed and the draft was “the reference.” In fact the reviewer read the draft
[SKILL.md](../2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md),
[handoffs.md](../2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/references/handoffs.md)
and the feedback template only **after** appending Cycle005, at about 09:11. Cycle005
was then rechecked against them. The review substance conforms: actual files and
receipts were inspected; side effects were checked before checks were rerun in
reviewer-owned locations; mocked, mutation, OS-fixture and frozen-runtime evidence
were kept separate; failed attempts remain visible; IDs are stable; only the
reviewer resolves them. The fixes are to the record format and the handoff, below.

**Verdict / next actor / current authority:** `changes_requested` for the scoped
F05–F09 slice; next actor **implementer**; authority remains the user's existing
isolated-spike approval (“yes i approve”, recorded in the Cycle004 response) plus the
scoped corrections. No new user approval is required for this slice. None is
granted for broader DOE-91 work.

| ID | Severity / blocking? | Disposition |
| --- | --- | --- |
| F01–F04 | design / not blocking | resolved for design; broad runtime gates open |
| F05 | lifecycle / not blocking | resolved (scoped outcomes); label limits are doc work in the handoff |
| F06 | verdict / not blocking | resolved (scoped Cycle004 counterexamples) |
| F07 | ownership / not blocking | resolved (controlled launch model); residuals documented |
| F08 | verdict integrity / **blocking for this slice** | open |
| F09 | evidence reproducibility / **blocking for this slice** | open |

**Decisions needed from the user:** none. F08/F09 are corrections within existing
authority. Promotion, broader spike work and live/hardware acceptance stay
unapproved and are not requested here.

**Evidence durability:** reviewer outputs under `/tmp/museboard-doe91-cycle005-rev/`
are temporary. Each F08 mutation is listed in the F08 section above so that it
can be reproduced if the scripts are gone.

**Superseding implementer handoff:** the prompt below replaces the “Next copyable
implementer handoff” above. Content is the same, plus absolute paths, compact role
rules for a harness that cannot open the skill, and an explicit return-prompt
requirement.

```text
FOR CODEX — IMPLEMENTER — CYCLE005 SCOPED CORRECTION (supersedes the earlier Cycle005 prompt)

Continue DOE-91 Track 3 (NiceGUI AND Lichtblick telemetry dashboard) in /Users/joshc/develop/museboard as the IMPLEMENTER. Packet:
/Users/joshc/develop/museboard/docs/plans/2026-12-10--track-3-nicegui-and-lichtblick-telemetry-dashboard/
The independent reviewer is a separate chat. The human carries prompts between us; no watchers, agents or automatic relay.

Read first:
- /Users/joshc/develop/museboard/AGENTS.md and repo instructions it names.
- Workflow skill (draft, not installed): /Users/joshc/develop/museboard/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md and references/handoffs.md beside it.
- All packet docs (README, PLAN, ACCEPTANCE-MATRIX, CONSUMER-BRIDGE-EXPORT-CONTRACT, RESEARCH, SOURCE-RECEIPT).
- REVIEW-FEEDBACK.md sections "2026-12-10T09:08:00-06:00 — Cycle 005 — reconnect sealing, semantic verdict and held-session ownership verification" and its "2026-12-10T09:12:03-06:00 — Cycle 005 addendum — workflow conformance correction and superseding handoff".
- Your prior response in IMPLEMENTER-RESPONSES.md: "2026-12-10T08:29:30-06:00 — Response to Cycle 004 — DOE-91 reconnect sealing, semantic lifecycle verdicts and held-session ownership".

Role rules if you cannot open the skill: you own IMPLEMENTER-RESPONSES.md and authorized artifact/doc changes only. Never edit REVIEW-FEEDBACK.md or claim reviewer acceptance; your per-ID statuses are addressed / partially_addressed / disputed_with_evidence / blocked. Neither AI grants user authorization. Keep failed attempts visible; never relabel a failure green.

Authority: the user's existing isolated-spike approval ("yes i approve", recorded in your Cycle004 response) covers only the isolated spike and these scoped corrections. Do not re-request or broaden it. User decisions needed: none.

Reviewer dispositions: F01–F04 resolved for design. F05, F06, F07 resolved for their scoped outcomes only. F08 and F09 are open and BLOCKING for this slice.

Do, deterministic tests first, in a NEW ignored family .artifacts/doe91-cycle005-correction/:
1. F08: make the aggregate verdict enforce server-observed scenario evidence. For paired: the fault events; a second routed pair for the same client; a repeated client_connect with connections>=2 and sealed=true, preceded by a seal of the same client/lease with an allowed reason; and a classification consistent with those server events. For asymmetric: local seal before task_error before root_seal, as verdict code. Require EVERY receipt guardian to be verified, released, epoch-matched and member-empty. Cross-check owned_browser_pid against the Chrome-role launch record, not only the browser event. Add each Cycle005 F08 mutation as a negative test: fault/routed_pair events removed; repeated connect and reconnect seal removed; all client_connect removed; hollow paired/reconnect case evidence; classification flipped; Chrome guardian unreleased with owned_browser_pid pointed at the server guardian. The reviewer's mut.py/mut2.py may still be in /tmp/museboard-doe91-cycle005-rev/root/.artifacts/rev/, but /tmp is temporary. Keep the original 12 policy and 15 correction tests green and unweakened.
2. F09: put the asymmetric meta predicate and the summary/provenance generators into preserved, hashed, tested code. Existing meta-verdict.json/summary.json stay as historical files.
3. Author-doc labels: paired close is a requested close on both peers, with the seal from the repeated connect, not an observed leg close. The browser document_id is a fixture page-load UUID; also record the framework document/tab ids from the routed URL. Forced escalation signals only the leader process group. setsid escape is outside the controlled launch model. The 0.5 s census ps timeout is fail-closed and untuned.
4. If only policy/tests/docs change, re-evaluate the frozen paired-02, pending-root-01 and asymmetric-02 receipts offline into NEW derived files. Leave the originals untouched. If server.py, browser.mjs, supervise.py, guardian.py or ownership.py change, rerun only paired, pending_root and asymmetric, all at one identical frozen source set. If your sandbox blocks ps, elevate only the commands that start your own disposable fixtures.

Preserve: the .artifacts/doe91-cycle002-spike/, doe91-cycle003-correction/ and doe91-cycle004-correction/ families byte-for-byte; failed paired-01; all uncommitted work, private sessions and histories. Do NOT touch the unrelated EEGLAB research-intake edits in RESOURCE-INDEX.md, docs/EXTERNAL-RESOURCES.md and docs/brain-model-research/README.md.

Excluded: swallowed TimeoutError/KeyError, private patches, upgrades/installs, limit or timeout tuning, root app/environment changes, prototype promotion, broader transport/export/load/Lichtblick work, production services, hardware/private replay, Linear mutation, agents, commits and pushes.

Carry: UD-01 BOTH surfaces; UD-02 DOE-92 physical/live/firmware/concession obligations and false validation flags; UD-03 DOE-90 functional acceptance with DOE-93/87 deferrals; UD-04/DOE-94: KNOWN SLOW LAB HOST, NOT REPRESENTATIVE OF TYPICAL CPU CAPACITY. Limits unchanged (250 ms roundtrip, 1 s release, 30 s source, 60 s case, 5 s teardown, 768 MiB).

Append "<ISO timestamp> — Response to Cycle 005 — ..." to IMPLEMENTER-RESPONSES.md with per-ID status for F05–F09, exact source hashes, commands and exits, negative-control detection, any failed attempts, and remaining unexecuted gates. End your chat reply with ONE fenced, ready-to-copy prompt for the independent reviewer. That prompt must name your exact response section, the IDs, the changed files, the evidence paths and open items, and must request independent scoped verification, an appended Cycle 006 entry in REVIEW-FEEDBACK.md and the next implementer handoff.
```

## 2026-12-10T15:41:36-06:00 — Cycle 005 recheck — same-submission independent runtime and evidence verification

**Disposition: `changes_requested`; F05–F07 verified for the scoped correction,
F08/F09 remain blocking.** This is a recheck of the same author submission, not
Cycle006. The existing Cycle005 entry at 09:08 and its 09:12:03 addendum became
visible after this run's starting baseline. They are preserved in full. This
append adds independent browser reproduction and confirms their bounded findings;
it does not replace their history or grant broader authority.

Reviewed the exact **2026-12-10T08:29:30-06:00 — Response to Cycle 004 — DOE-91
reconnect sealing, semantic lifecycle verdicts and held-session ownership**,
Cycle004, current packet, repository instructions, draft review skill/handoffs,
actual frozen scripts/receipts and relevant application lifespan/storage seams.
Existing user approval still covers only the isolated spike/scoped corrections.
No approval needs to be repeated and no broader implementation is authorized.

**UD-01 BOTH surfaces; UD-02 DOE-92 obligations/false flags; UD-03 DOE-90 acceptance
with DOE-93/87 deferrals; UD-04/DOE-94 remain binding. THIS KNOWN SLOW LAB HOST IS
NOT REPRESENTATIVE OF TYPICAL CPU CAPACITY.** Every number below describes this
local synthetic run only. All limits, dependencies and production settings stayed
unchanged; DOE-94 grants no tuning authority.

### Per-ID dispositions and remaining gates

| ID | Severity / blocking | Independent recheck disposition |
| --- | --- | --- |
| F01–F04 | design / not blocking | Resolved for design, preserved. Full runtime acceptance remains open. |
| F05 | lifecycle / not blocking for this correction | Resolved for immediate failure/repeated-connect sealing, observed same-document old-lease nonrevival and genuinely pending root cancellation. Scope/identity labels below still apply. |
| F06 | semantic cleanup / not blocking for its Cycle004 counterexamples | Resolved for finite identity/order/count/release/pending-root predicates; scenario evidence gaps remain F08. |
| F07 | controlled ownership / not blocking for its Cycle004 counterexamples | Resolved for held-session/kernel-birth ownership, unsampled same-session orphan discovery and release/signaling guards. Arbitrary escaped sessions/subgroups, full-load expiry and resource qualification are not accepted. |
| F08 | verdict integrity / **blocking** | Confirmed independently: six scenario/all-guardian counterexamples still return pass. |
| F09 | evidence reproducibility / **blocking** | Confirmed: the saved asymmetric meta/overall summary/provenance generators are absent from the supplied frozen scripts. Their observed values are not disputed. |

### Independent proving in separate reviewer-owned outputs

Evidence folder:
`/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-doe91-cycle005-tbvsmlsp/`.
Original scripts were copied to its `harness/`. Only root/interpreter/output path
bindings were relocated: `supervise.ROOT`, `supervise.PYTHON` and the OS fixture's
interpreter path. The seven candidate sources and decision logic were unchanged.
Existing isolated Python and Node24.21.0 were reused, with bytecode writes off.
The runtime harness explicitly supplies its forbidden-to-start synthetic adapter,
disposable DB, recordings root and NiceGUI storage, visualization off, and an
ephemeral loopback listener. No acquisition was started or private data replayed.

| Reproduction | Result |
| --- | --- |
| Copied `test_policy.py` | exit0; 12 tests pass |
| Copied `test_corrections.py` | exit0; 15 tests pass |
| Copied `test_view.py` | exit0; 3 exact AST-method tests pass |
| Copied `test_ownership_os.py` | exit0; unsampled orphan observed at PPID1 in held session; cooperative stop, guardian exit0/reaped; 0.261467 s |
| Copied `test_supervisor.py`, prefix `review-controls` | exit0; 12/12 meta-pass, clean candidate0 and all 11 injected candidates1 |
| `review-pending-root` | candidate0, no errors; total17.411229 s / teardown1.756485 s |
| `review-paired` | candidate0, no errors; total15.356533 s / teardown1.242988 s |
| `review-asymmetric` | candidate1 as required; task_error/server_final_errors preserved; total14.408708 s / teardown2.006726 s |

These three browser cases are NEW independent reproductions, in addition to the
earlier Cycle005 review's offline receipt checks. All three had no forced
termination, zero remaining owned PIDs, three verified/released guardians and
worker exit0/reaped. A final kernel-lifetime check found none of the reviewer's
guardians still alive. Control-case forced termination remains an expected failed
candidate, not a passing browser cleanup.

Independently recomputed the raw event/launch-record relationships, not only each
stored verdict:

- Pending root: browser-executed request still awaiting with **223.595490 ms**
  until its deadline at root seal; matching request cancelled **0.247749 ms**
  later. Seal-to-public-delete **0.267052 s**; root-to-quiescent **0.267491 s**;
  zero owned views/tasks/leases/data/pending, followed by C exit, existing
  hub/service exit and framework shutdown. This is JavaScript/lifecycle proving,
  not completed ECharts rendering or service-command reconciliation.
- Paired: close requested on both routed peers, same-document repeated connect
  seals the old lease; seal-to-public-delete **0.286588 s**. The new routed pair
  and same-document classification do not prove either requested close was
  observed as a server disconnect. No old lease revival occurred. The fixture
  page-load UUID remains distinct from framework document/tab identity.
- Asymmetric: local `failure:roundtrip` seal precedes view_failure, task_error and
  root seal. The original timeout remains rejected. Seal-to-public-delete
  **0.338696 s**; root-to-quiescent **0.102294 s**. Child exit0 does not erase the
  error. The one-second view gate remains separate from five-second total teardown.
- Source scheduled/emitted counts were **63/59**, **61/58**, **50/49** respectively.
  These short cases do not qualify a sustained source rate, 30-second expiry
  under framework load, exact capture parity or any DOE-93/ordinary memory gate.

Author pending-root01/paired02/asymmetric02 retain their original pass/pass/reject
results and identical seven-source hashes. Failed paired01 remains rejected and
untouched. Public cleanup and memory-layer limitations from Cycle005 still apply.

### F08/F09 confirmation and handoff clarification

Preserved runnable reviewer script `recheck_scenarios.py` mutates only in-memory
copies of paired02. All six following invalid evidence variants return exit0:
missing fault/routed-pair events; missing repeated connect with the retained
cleanup seal relabeled `delete_notice`; all connects absent; hollow scenario case
evidence; contradictory fresh-document classification; and Chrome guardian
unverified/unreleased while owned_browser_pid aliases the server guardian.

**Precision correction to the earlier F08 wording:** the second mutation retains
the cleanup seal and changes its reason; deleting every seal is already rejected.
Do not weaken that existing predicate. Also, fault/route events originate in the
browser harness. Correlate them with actual server connect/seal events and the
client/lease/framework-document/tab/epoch identities; do not label browser fault
requests as server-observed disconnects or require a nonexistent server-side
Playwright event. Requested peer closure and observed lifecycle consequences are
separate evidence. This clarifies F08 without widening its required outcome.

Require all guardians, not merely aliased required roots, to satisfy verified,
epoch-bound empty-member release audits. Bind the browser guardian to its actual
Chrome-role launch record. Preserve the asymmetric local-seal-before-error-before-
root meta-test as executable code, distinct from the candidate's intentional
exit1. Preserve tested summary/provenance generation as requested in F09. The
summary file for supervisor controls is a different artifact; its existing writer
does not generate the overall runtime summary/meta-verdict/provenance files.

### Preservation and verification limits

Independent rehash: **488/488** current artifact entries, **203/203** frozen source
entries, **10,670/10,670** original-spike regular-file manifest entries,
**365/365** Cycle003 entries, **10,180/10,180** root-environment entries and all
seven author packet docs match. Three pre-existing interpreter symlinks are
outside the regular-file inventory, not newly added files. Original author-log
and source-receipt prefixes, starting reviewer prefix and the complete existing
Cycle005/addendum prefix are preserved.

Starting review inventory was692 files. Before this append,688 still matched:
three unrelated research docs changed externally (`RESOURCE-INDEX.md`,
`docs/EXTERNAL-RESOURCES.md`, `docs/brain-model-research/README.md`) and the existing
Cycle005/addendum appeared in this reviewer log. All four are preserved. No
application/test/manifest/lock bytes changed during this review. Against the
author's earlier baseline, differences are its seven declared docs, those three
unrelated docs and the reviewer append; do not repeat its old685-outside-files
count as a fresh whole-tree result.

Scoped static checks: eight packet docs,33 local links before this append,
balanced fences, whitespace/final newlines, Python AST, Node24 syntax and
git diff --check passed. The first reviewer inventory command used a duplicated
`.venv` base path and included pre-existing interpreter symlinks; its errors were
checker mistakes, corrected by `verify_preservation.py`, not changed inputs.
That intermediate output remains in the reviewer folder. HEAD remains
`83596cc4629c64ace5816552db2f70bfaa9f9af4`; nothing is staged.

Full A01–A18, repeated factories/100-cycle churn, instantaneous/per-layer memory,
full-load source expiry, command settlement/raw revocation, main-client shared-
listener regressions, actual Lichtblick schemas/layout/replay and canonical export
remain open. No full suite, install/upgrade, root application edit, private patch,
production-service change, hardware/private replay, Linear mutation, agent,
commit or push was performed. Full DOE-91 acceptance is not claimed.

**Next actor: Implementer; same bounded F08/F09 corrections.** No broader spike,
transport/export/load work or promotion before the correction returns for
Cycle006. The following handoff retains the earlier Cycle005/addendum scope and
includes the precision corrections above. No user decision is needed.

### Next copyable implementer handoff

```text
FOR CODEX — IMPLEMENTER — CYCLE005 F08/F09 CORRECTION

Continue DOE-91 in /Users/joshc/develop/museboard. Packet: /Users/joshc/develop/museboard/docs/plans/2026-12-10--track-3-nicegui-and-lichtblick-telemetry-dashboard/.

Read AGENTS.md/required docs, /Users/joshc/develop/museboard/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md and references/handoffs.md beside it, all packet docs, Cycle005 at 09:08:00 and its 09:12:03 addendum, and "2026-12-10T15:41:36-06:00 — Cycle 005 recheck — same-submission independent runtime and evidence verification" in REVIEW-FEEDBACK.md. Review your exact 2026-12-10T08:29:30-06:00 response to Cycle004.

Disposition changes_requested. F01–F04 remain design-resolved; F05–F07 are verified only for the focused correction. F08/F09 remain blocking. Independent fresh browser reproductions passed paired/pending-root and correctly rejected asymmetric timeout. Existing isolated-spike approval persists; do not re-request or broaden it.

Use a NEW ignored .artifacts/doe91-cycle005-correction/ family. Before any runtime, add negative tests for all six F08 mutations and enforce scenario-specific fault/route/connect/seal/classification identity relationships. Correlate browser fault requests with server lifecycle events; do not mislabel requested close as observed disconnect. Keep the existing all-seals-missing rejection. Audit EVERY guardian and bind owned_browser_pid to the actual Chrome-role launch record. Preserve and enforce asymmetric local-seal-before-task_error-before-root as a separate negative meta-test; the candidate must still fail. F09: preserve hashed, tested scripts for meta verdicts and runtime summary/provenance generation, retaining old outputs unchanged.

Clarify author labels: fixture page-load UUID versus framework document/tab IDs; requested paired close versus observed repeated-connect sealing; leader-group-only escalation, unsupported setsid escape and unchanged fail-closed0.5s census timeout. Keep every timing/resource limit unchanged.

If only policy/tests/docs/generators change, re-evaluate frozen paired02/pending-root01/asymmetric02 offline into NEW outputs; no browser rerun is needed. If runtime candidate/browser/supervisor/guardian/ownership sources change, rerun only those three focused cases with identical frozen sources, existing dependencies, explicit synthetic adapter and disposable DB AND recordings root. Preserve all prior failed attempts and all three original artifact families. Do not edit reviewer history or the three unrelated research-intake docs.

Carry UD-01 BOTH NiceGUI AND Lichtblick; UD-02 DOE-92 obligations/false flags; UD-03 DOE-90 acceptance/DOE-93+87 deferrals; UD-04/DOE-94 KNOWN SLOW LAB HOST, NOT REPRESENTATIVE OF TYPICAL CPU CAPACITY. No limit tuning, broader transport/export/load/client work, root application/environment changes, promotion, private patches, upgrades, production services, hardware/private replay, Linear mutation, agents, commits or pushes.

Append a timestamped per-ID Response to Cycle005 to IMPLEMENTER-RESPONSES.md with changed files/hashes, actual checks/exits, counterexample detection, rejected candidates and remaining gates. Do not claim reviewer acceptance; neither AI expands user authority. End with ONE fenced prompt requesting independent Cycle006 verification, naming your exact response section, IDs, source/evidence paths and unresolved items, followed by the next bounded handoff.
```

## 2026-12-10T17:31:58-06:00 — Cycle 006 — offline evidence correction accepted; usable dashboard remains ahead

**Disposition: `accepted` for the F08/F09 offline correction only. No further
correction is requested for this slice.** F01–F04 remain resolved for design and
F05–F07 retain their independently verified focused scope. Full DOE-91, the
remaining compatibility spike and A01–A18 are not accepted by this review.

### Practical progress and standing reporting instruction

**No new usable page or workflow was delivered or started.** This pass accepts
the checks and reproducible evidence around an isolated prototype. The existing
application still has no integrated NiceGUI consumer/route or Foxglove/Lichtblick
consumer/route in the inspected app assembly/module family. Earlier page startup
and cleanup observations are prototype evidence, not an installed dashboard or a
current running URL. Production page availability was not queried.

| Usable-feature milestone | Current evidence/status |
| --- | --- |
| Telemetry producer/capture and shared hub | Predecessor functional acceptance preserved, with DOE-92/93/87 obligations unchanged; not requalified here. |
| Focused prototype cleanup and trustworthy test evidence | F05–F07 verification preserved; F08/F09 accepted now. This correction loop is complete. |
| Both candidate interfaces show meaningful telemetry | Broader NiceGUI chart/transport and actual Lichtblick protocol/schema/layout proving remain incomplete. Merely opening a client or changing a label does not establish this milestone. |
| Integrated pages usable from MuseBoard | Shared projection, default-off route/lifespan wiring, controls/privacy, concurrent clients and integration regressions remain future implementation/acceptance work. |
| Recording export/replay and complete delivery | Canonical source/marker/derived export, actual client replay, resource/load/churn and separately authorized live acceptance remain open. |

**Standing instruction from the user's current message:** for the rest of this
work, both roles must explain usable-now state, what actually advanced, concrete
remaining work and the next authorized actor/milestone in the conversation
**before** every handoff. Distinguish designed, isolated-prototype and integrated
pages; review-cycle/finding counts are traceability, not a completion estimate.
Do not invent an ETA or percentage. The concurrently updated draft workflow
skill v0.1.1-alpha now states the same rule and was re-read during this review.

The immediate next actor is the implementer for **documentation closeout only**:
record the accepted correction and the above product progress, and present a
concrete proposal for completing the remaining isolated compatibility milestone.
No new corrective runtime run is needed. This handoff does not start broader
compatibility/load/client/export work or full application implementation. That
continuation is outside the current relayed request; existing approval for the
already performed isolated spike/corrections is neither revoked nor re-asked.

### Submission, authority and per-ID dispositions

Reviewed exact author section **2026-12-10T17:21:56-06:00 — Response to Cycle 005 —
DOE-91 scenario-bound offline verdicts and reproducible evidence**, Cycle005,
its addendum and15:41:36 recheck, current packet documents, repo instructions,
workflow skill/handoffs and actual ignored correction sources/output/history.

**UD-01 BOTH NiceGUI AND Lichtblick; UD-02 DOE-92 duties and false/unvalidated
flags; UD-03 DOE-90 acceptance with DOE-93/DOE-87 deferrals; UD-04/DOE-94 remain.
THIS KNOWN SLOW LAB HOST IS NOT REPRESENTATIVE OF TYPICAL CPU CAPACITY.** No
timing/rate/quota/resource limit, dependency or production setting changed. The
new output contains historical synthetic timings, not fresh capacity measurements.

| ID | Severity / blocking now | Independent disposition |
| --- | --- | --- |
| F01–F04 | design / not blocking this correction | resolved for design, preserved; broad implementation/acceptance still open |
| F05 | focused lifecycle / not blocking this correction | scoped verification preserved; runtime files and original observations unchanged |
| F06 | scoped cleanup verdict / not blocking this correction | scoped verification preserved; original predicates/tests retained |
| F07 | controlled ownership / not blocking this correction | held-session scope preserved; no claim about arbitrary escaped sessions/subgroups |
| F08 | evidence integrity / no longer blocking | **resolved for the three-case offline aggregate**: scenario/identity relationships, all-guardian audits and actual Chrome-role binding verified |
| F09 | reproducibility / no longer blocking | **resolved**: tested, preserved generators reproduce summaries, negative-control results and rehashable provenance |

### F08 — required outcomes independently verified

The copied suite passes all **43 tests**, exit0, zero failures/errors/skips. The
original12 policy tests and15 correction tests, plus ownership.py, remain
byte-identical to Cycle004; ten scenario and six generator tests provide the new
coverage. All-seals-absent remains rejected. None of these tests starts an app,
browser or hardware session; the original policy suite's stdlib child exits7 as
intended and is communicated/reaped.

The exact six reviewer mutations now return exit1: missing fault/routes; missing
repeated connect with the retained cleanup seal relabeled delete_notice; no
connect events; hollow scenario evidence; contradictory fresh-document
classification; and unverified/unreleased Chrome guardian plus server-PID alias.
Additional supplied identity/order/flag/guardian negatives also pass.

Inspected actual predicates: browser fault/route requests correlate with server
admission, lease, connect, seal and public deletion. Parsed framework client,
document and tab IDs remain separate from the fixture page-load UUID. Paired
means closes **requested** on both peers and old-lease sealing on repeated
connect; it does not claim an observed server disconnect. All receipt guardians
are audited, and the independently loaded original launch records bind role,
nonce/epoch, kernel lifetime, worker exit and Chrome's parent Node-worker lifetime.
An aliased browser PID cannot evade that binding.

Pending-root retains the actual-awaiting/deadline/matching-cancellation checks.
Asymmetric enforces the failed request's local seal before task_error before
root, preserving its TimeoutError. Its separate meta-test cannot make the
intentional failed candidate successful. Browser and server clocks are evaluated
separately, not subtracted as if synchronized.

This accepted evaluator is **offline**. The old frozen supervisor/policy files
were not replaced or silently promoted. Any later runtime that uses this logic
must supply the same launch-record/identity inputs and preserve these checks;
this is a future integration requirement, not another open F08 correction.

### F09 — reproducible outputs and provenance

Independent generation into NEW reviewer-owned `harness/review-offline/` returns
exit0 and reproduces **seven author offline02 files byte for byte**: the three
case evaluations, overall summary, asymmetric meta verdict, six-counterexample
detection and runtime-source hashes. The reproduced decisions are:

| Frozen input | Candidate verdict | Separate negative-control meta |
| --- | --- | --- |
| paired-02 | exit0/pass | not applicable |
| pending-root-01 | exit0/pass | not applicable |
| asymmetric-02 | **exit1/fail**, task_error + server_final_errors | exit0/pass; expected rejection and local seal/order verified |

Both original and regenerated provenance rehash cleanly: **48 input**, **11
evaluator/test source** and **7 output** entries. Original provenance file itself
matches the SHA-256 pinned in the author response. The reviewer provenance has
different output/evaluator paths by design; its referenced bytes are verified.
All203 per-attempt frozen source entries match, and the final three attempts
still share the same seven-source runtime set.

Source inspection and generator tests cover raw stdout→receipt agreement,
original launch/source hashes, complete three-case summary requirements,
asymmetric rejection/meta distinction, deterministic evaluation, changed-output
digest detection, frozen-source mismatch rejection and exclusive output creation.
The author's earlier report-name collision remains preserved as exit1; the later
verified43-test run does not erase it or the earlier failed browser attempts.

### Scoped checks, preservation and limits

Reviewer outputs:
`/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-doe91-cycle006-7keio4f4/`.
Copied all11 supplied Python sources byte-identically into `harness/`. Rebound
only `evidence.OLD` to the original frozen family while keeping all writes in
the reviewer folder. Used the existing isolated Python with bytecode disabled.
`run_review.py` invokes the copied runner with `--label review`; generated
`review-tests.log` and `review-test-results.json` report43/43 pass, exit0.

Independent rehash/preservation: old families **10,670/365/489** regular files,
all **10,180** root-environment entries, both author-history prefixes, complete
reviewer-history prefix, current36-file correction family and all source/test/
manifest/lock/private-session boundaries remain intact. No private storage was
opened. No staging or HEAD change; HEAD is
`83596cc4629c64ace5816552db2f70bfaa9f9af4`.

The692-file reviewer starting inventory changed externally at exactly three
workflow docs: the review skill, handoffs and their VALIDATION.md. Their new
reporting rule was inspected and preserved. Application/test bytes, research
intake and all feature packet files matched this review's start before append.
The strict author preservation function currently returns exit1 because those
three concurrent docs are outside its five-author-doc allowlist; its protected
family/environment checks still show zero mismatches. The earlier author
validation.json remains an historical exit0 receipt, not a fresh whole-tree pass.
The independent checker explicitly accounts for the three external changes and
this reviewer append; no feature defect or new finding follows from that drift.

One initial reviewer wrapper exited1 **after** successful offline generation
because it omitted an explicit importlib.util import. The subsequent read-only
preservation invocation corrected that wrapper error; strict external-doc drift
is recorded separately above. No author input/output was repaired or overwritten.
Scoped AST/Markdown link/fence/final-newline/whitespace, ignored-family checks and
git diff --check pass. The final checker permits only the documented external
docs plus this append and verifies original bytes/prefixes.

No new browser/server, hardware/private replay, installation/upgrade, root app
change, private patch, production-service action, Linear mutation, agent, commit
or push. No full suite/build/e2e, load/memory trial or live acceptance run was
needed for this offline correction. Full A01–A18 and broader compatibility,
resource/churn/source-expiry, controls/privacy, actual Lichtblick plotting/layout/
replay/export and separately authorized live gates remain open.

### Next bounded handoff — documentation closeout, then wait

```text
FOR CODEX — IMPLEMENTER — EVIDENCE CORRECTION ACCEPTED; DOCUMENTATION CLOSEOUT ONLY

Work in /Users/joshc/develop/museboard. Packet: /Users/joshc/develop/museboard/docs/plans/2026-12-10--track-3-nicegui-and-lichtblick-telemetry-dashboard/.

Read AGENTS.md/required docs, current packet and /Users/joshc/develop/museboard/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md (v0.1.1-alpha) and references/handoffs.md beside it. Read reviewer section "2026-12-10T17:31:58-06:00 — Cycle 006 — offline evidence correction accepted; usable dashboard remains ahead" and your exact "2026-12-10T17:21:56-06:00 — Response to Cycle 005 — DOE-91 scenario-bound offline verdicts and reproducible evidence".

Reviewer disposition: F08/F09 accepted/resolved for the offline correction; no further fixes requested. Preserve F01–F04 design resolutions and F05–F07 scoped verification. Independent43-test run passed; seven offline outputs reproduced byte-identically; paired/pending-root pass and asymmetric remains a failed candidate with a passing negative meta-test. This does not accept full DOE-91 or authorize broader work.

Do documentation closeout only: update the current status portions of your README/PLAN/ACCEPTANCE-MATRIX and append a brief SOURCE-RECEIPT/IMPLEMENTER-RESPONSES receipt referencing this acceptance. Preserve historical text, reviewer ownership and all still-open A01–A18 gates. No new artifact family, test run or browser rerun is required merely to acknowledge acceptance.

Add a short practical milestone view: no new usable page delivered; isolated cleanup/evidence correction complete; meaningful NiceGUI chart + actual Lichtblick telemetry/layout compatibility remain to prove; integrated pages/controls/privacy/export and separately authorized live acceptance remain ahead. Present a concrete remaining-compatibility scope proposal from the existing contract for the user's next direction, without executing it or inventing another corrective review cycle.

For the rest of this work, before every handoff and in every substantive status, explain what the user can actually open/do, what advanced (product/design/prototype/checking), what remains and the next authorized actor/milestone. Keep this outside the code fence; no completion percentage or ETA from cycle numbers. State that this pass improved verification only.

Carry UD-01 BOTH NiceGUI AND Lichtblick; UD-02 DOE-92 obligations/false flags; UD-03 DOE-90 acceptance with DOE-93/87 deferrals; UD-04/DOE-94 KNOWN SLOW LAB HOST, NOT REPRESENTATIVE OF TYPICAL CPU CAPACITY. All limits unchanged. Existing isolated-spike approval is preserved, but this closeout starts no broader compatibility/load/client/export work or full application implementation.

Preserve all four prior artifact families, failed attempts/report collision, reviewer history, uncommitted work, private sessions, research intake and concurrent review-skill edits. No application/environment changes, installations, promotion, private patches, tuning, hardware/private replay, production services, Linear mutation, agents, commits or pushes.

Verify only scoped documentation links/fences/whitespace and preservation. Return a brief closeout receipt and the proposed next usable-feature milestone. Wait for user direction before dependent executable work. No new corrective review is required solely to acknowledge this accepted slice; neither AI expands the user's authority.
```


## 2026-12-10T17:49:39-06:00 — Cycle 006 — offline scenario and provenance verification with same-chat independence limit

**Disposition: `partially_verified`: F08/F09 technical checks pass; separate-instance
independent closure remains pending. No new blocking software defect found in
this bounded submission; no new code correction is requested by this entry.**

Reviewed exact author section **2026-12-10T17:21:56-06:00 — Response to Cycle 005 —
DOE-91 scenario-bound offline verdicts and reproducible evidence**, Cycle005 at
09:08, its09:12:03 addendum and15:41:36 recheck, repository instructions, current
packet and actual policy/scenario/generator/test/evidence files. Applied workflow
skill0.1.1-alpha and handoffs, including its new conversational product-status rule.
The recent skill edits are preexisting user-authorized work, preserved unchanged.

### Reviewer identity and practical product status

The user assigned reviewer duties in this turn. **This chat also authored the
reviewed correction earlier.** The commands below are fresh reviewer-role runs,
with separately reconstructed mutation probes and new outputs, but that is NOT
independent authorship or a separate reviewer instance. I do not claim the standing
separate-chat independent-review condition has been satisfied. Preserve the
technical evidence for the existing separate reviewer to confirm; do not invent
a software finding or change passing code merely to work around that limitation.
F08/F09 are technically verified here, with final independent dispositions pending.

**Usable now:** DOE-91 pages remain designed/isolated prototype work, not integrated
usable NiceGUI/Lichtblick pages in the main application. A source query for
telemetry-admin/nicegui/Foxglove in backend/app.py, backend/telemetry_admin,
frontend/src and pyproject.toml returned exit1/no matches. This is scoped source
inspection, not a production route probe. No running application was queried.
This pass added no usable page, controls or replay workflow. It improved confidence
that the prototype's recorded cleanup tests and evidence checks tell the truth.

**Path toward usable pages:** first obtain separate-reviewer confirmation of these
focused corrections. Remaining compatibility work must prove public framework /
transport bounds, repeated startup/churn, shared-listener behavior and actual pinned
Lichtblick interoperability within a concrete reviewed scope. The next user-visible
milestone is a bounded synthetic NiceGUI page and real Lichtblick client working
with verified transport/cleanup behavior, still isolated. Main-app integration,
full telemetry/control/layout/export workflows and required live acceptance remain
later gates; accepting this correction does not approve those implementations.

**UD-01 BOTH NiceGUI AND Lichtblick; UD-02 DOE-92 duties/false flags;
UD-03 DOE-90 functional acceptance with DOE-93/87 deferrals; UD-04/DOE-94:
KNOWN SLOW LAB HOST, NOT REPRESENTATIVE OF TYPICAL CPU CAPACITY.** Existing
isolated-spike approval persists. No deadline, rate, byte/memory budget, timeout,
dependency or production setting changed. This was offline verification of
historical synthetic runtime, not fresh timing/resource qualification.

### Per-ID dispositions

| ID | Review disposition / boundary |
| --- | --- |
| F01–F04 | Prior design resolution preserved; no new full runtime claim. |
| F05–F07 | Prior separate reviewer verification preserved only for focused lifecycle/semantic cleanup/controlled held-session ownership outcomes. No runtime change or broadened acceptance. |
| F08 | **Technical correction verified.** All six exact counterexamples now reject; original12+15 tests and all-seals-absent rejection preserved. Scenario/lease/document/tab/epoch relationships and every-guardian/Chrome-role provenance checks reproduce. Separate-instance final closure pending, not a new software defect. |
| F09 | **Technical correction verified.** Preserved tested writers reproduce runtime summary, asymmetric meta and provenance; all hashes match. The timeout candidate remains rejected, distinct from its meta-pass. Separate-instance final closure pending. |

### Fresh execution and independent probe construction

Reviewer-owned evidence: `.artifacts/doe91-cycle006-review/`. Copied all11 Python
scripts byte-for-byte from Cycle005 into this new ignored sibling folder.
The scripts' public __file__-relative HERE binding therefore points to the reviewer
folder; OLD still points at the original frozen Cycle004 sibling. No source
patch, import hook, monkey patch, dependency change or author output relocation
was needed. Generator test temporaries and reports stay inside the reviewer folder.
Original real receipts, launch records/raw streams and sources are read-only.

Inspected side effects before execution. Used only the existing isolated Python
`.artifacts/doe91-cycle002-spike/venv/bin/python`, with bytecode writes off. The
original policy suite starts one stdlib error child, communicates/reaps it. No
server, browser, ownership OS fixture, database, recordings/NiceGUI store or
private-session request is started/opened by this pass. Runtime sources did not
change, so the user's offline branch applies; no three-case browser rerun needed.

| Command / check | Actual outcome |
| --- | --- |
| `PYTHONDONTWRITEBYTECODE=1 .artifacts/doe91-cycle002-spike/venv/bin/python .artifacts/doe91-cycle006-review/run_checks.py --label reviewer` | **exit0,43 tests,0 failures/errors/skips**; reviewer-tests.log/reviewer-test-results.json |
| Same interpreter `evidence.py --output .artifacts/doe91-cycle006-review/offline01` | **exit0**; paired-02 candidate0, pending-root-01 candidate0, asymmetric-02 candidate1/task_error+server_final_errors, asymmetric meta0 |
| Same interpreter `reviewer_probes.py` | **exit0,19 reconstructed probes pass**; reviewer-probes.json |
| Same interpreter `verify_review.py` | **exit0** before append; preappend-preservation.json |
| Node24.21.0 `--check .artifacts/doe91-cycle004-correction/paired-02/browser.mjs` | **exit0**, syntax only, no browser/runtime started |
| `git diff --check`; `git check-ignore .artifacts/doe91-cycle006-review/reviewer_probes.py` | **exit0 /exit0** |
| Targeted product integration source query described above | exit1/no matches; expected source observation, not test failure or production-route verification |

No new test/command failure occurred in these reviewer runs. The author's original
FileExistsError/report-name collision and original failed candidates remain
preserved; fresh successful runs do not rewrite them.

`reviewer_probes.py` reconstructs the six mutations directly from the Cycle005
prose, **without importing the author's mutation helper**. It additionally tests
four Chrome guardian audit failures with both browser PID claims aliased to the
valid server root, three routed framework identity changes, removal of all seals,
and five asymmetric-order/request/error/false-success mutations:19 probes total.
All invalid variants are rejected, with the candidate/meta distinction intact.

| Exact Cycle005 counterexample | Fresh result |
| --- | --- |
| Remove fault_start/fault_legs_requested_closed/routed_pair | candidate1 |
| Remove repeated connect, retain seal but relabel reason delete_notice | candidate1 |
| Remove every client_connect | candidate1 |
| Replace paired/reconnect evidence with {x:1} | candidate1 |
| Flip classification to fresh_document_admission | candidate1 |
| Unverify/unrelease Chrome guardian, alias owned_browser_pid to server | candidate1 |

### Evidence interpretation and reproducibility

The policy audits **all** guardian entries, not merely roots selected by browser
PID fields. Separate actual launch records bind role server/browser/chrome,
nonce/epoch, leader birth identity, worker exit and Chrome parent to the launched
Node worker. A forged agreement between browser PID claims does not override the
Chrome-role record. Empty-member release and every existing cleanup predicate
remain required. The original ownership module and12+15 tests are byte-identical
to Cycle004. This verifies the controlled launch model only, not arbitrary escaped
sessions/groups or general OS sandboxing.

Paired proof is both peer closes **requested**, a second routed socket with the
same framework client/document/tab, and server old-lease seal on repeated connect.
There is no server disconnect callback/observed physical close claimed. The fixture
page-load document UUID is separately bound through document_bound and final
public deletion; it is not mislabeled as the framework document UUID. Browser and
server clocks are ordered independently. Only the observed same-document branch
is qualified by these receipts; fresh-document admission remains a future case.

Asymmetric held-request failure -> local seal -> view_failure/task_error -> root
ordering reproduces. The separate meta predicate rejects late/missing seal, root
before task error, wrong request, missing task error and a falsely green candidate.
The actual candidate remains1 with exactly the two expected errors; meta0 verifies
the negative-control outcome, not successful runtime compatibility.

Rehashed the author's offline02 provenance: **48 input,7 output and11 evaluator
entries, zero mismatch**; generated provenance's own hash matches the exact author
response pin. Fresh evaluation rows equal author rows exactly. The three attempts
retain identical seven runtime-source hashes; generator code explicitly checks
all of them and compares receipt payloads with each original child stdout stream.
Summary/meta/provenance writers are now preserved, executable and covered by the
six generator tests, including no-overwrite, deterministic values and input-hash
mismatch rejection. New evaluator is an offline gate, not automatically installed
into the historical supervisor. Future reuse must supply the same launch evidence.

Reviewer-authored executable probe/checker hashes:

| File under .artifacts/doe91-cycle006-review/ | SHA-256 |
| --- | --- |
| `reviewer_probes.py` | `c2f7cff208522760d371e416f3f0f609b02bac392cd034811037cf8cc273d7f0` |
| `verify_review.py` | `3bcb9b03497b531abf07d8c28e4765b7ceac4531d25374d43e453acf581bf249` |

The unchanged copied11-file source set is pinned by reviewer offline01/provenance;
its original counterparts and author response pins were rehashed, not trusted
from prose alone. All new reviewer file hashes will be captured in final receipt.

### Preservation and remaining gates

Before this append, **692/692 workspace files unchanged**. All four old families
match the review-start inventory:10,670 Cycle002 /365 Cycle003 /489 Cycle004 /
36 Cycle005 regular files, with no additions or changed paths. Rehashed all488
Cycle004 final-provenance entries and203 frozen per-attempt source entries.
All10,180 original root-environment entries match. The three research intake docs,
three updated workflow-skill docs, author docs/logs, root source/tests/manifests /
locks and predecessor histories are unchanged. After append only this reviewer
log is permitted to differ; its complete starting prefix must remain identical.
HEAD83596cc4629c64ace5816552db2f70bfaa9f9af4, no staged files. Static check:8 packet
docs /33 local links, Python AST, fences/newlines/whitespace, Node24 syntax and
git diff --check pass. No full suite/build/browser/client/load/live work claimed.

Full A01–A18 remain open: parser/framework/instantaneous/steady-state memory,
full-load30s expiry, repeated factories/100-cycle churn, command settlement/raw
revocation, shared-listener regressions, actual Lichtblick schemas/layout/replay,
canonical export/source/marker/order and separately authorized physical/live duties.
DOE-92 flags and DOE-93/87 deferrals remain. No app/environment/production change,
installation, private patch, hardware/private replay, Linear mutation, agents,
staging/commit/push or broader implementation occurred.

**Next actor:** the existing separate reviewer for final independent F08/F09
confirmation, using these reproducible checks. The implementer has no new software
fix requested here and must not broaden execution. A documentation-only next-scope
proposal can identify the smallest remaining compatibility milestone and its
boundaries, for review before any new execution. No existing approval is re-asked;
no later scope is granted. No new user decision is needed to confirm this slice.

### Next bounded implementer handoff

```text
FOR CODEX — IMPLEMENTER — REVIEW STATUS AND NEXT-SCOPE DOCUMENTATION ONLY

Work in /Users/joshc/develop/museboard. Packet:
docs/plans/2026-12-10--track-3-nicegui-and-lichtblick-telemetry-dashboard/
Read repo instructions, all current packet docs and the human-relayed-feature-review-alpha SKILL.md/references/handoffs.md under docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/.
Read REVIEW-FEEDBACK.md section:
“2026-12-10T17:49:39-06:00 — Cycle 006 — offline scenario and provenance verification with same-chat independence limit”
Read the reviewed author response at2026-12-10T17:21:56-06:00.

Fresh reviewer-role checks passed43 tests,19 separately reconstructed probes and frozen paired/pending-root/asymmetric offline re-evaluation. F08/F09 are technically verified; this chat also authored the submission, so separate-instance independent closure remains pending. No new software correction is requested. F05–F07 remain independently verified only for their prior focused scope.

Do not change passing code or rerun runtime merely to create another cycle. Preserve .artifacts/doe91-cycle002-spike/, doe91-cycle003-correction/, doe91-cycle004-correction/, doe91-cycle005-correction/ and doe91-cycle006-review/, all histories/uncommitted work, updated workflow skill, research intake and private sessions.

Documentation only: reconcile current status without claiming separate-reviewer acceptance. Describe what is designed, isolated or integrated/usable. Identify the smallest remaining compatibility milestone toward BOTH usable surfaces, with concrete proposed files, cases, pins, bounds, disposable storage and stop conditions mapped to the existing contract. Distinguish existing isolated-spike approval from any unapproved expansion; do not request existing approval again. Do not execute this proposal or promote prototypes.

Carry UD-01 BOTH surfaces; UD-02 DOE-92 duties/false flags; UD-03 DOE-90 acceptance with DOE-93/87 deferrals; UD-04/DOE-94 KNOWN SLOW LAB HOST, NOT REPRESENTATIVE OF TYPICAL CPU CAPACITY. All limits unchanged. Full A01–A18 remain open.

No coding, installation, new spike/browser/load execution, root application/environment changes, hardware/private replay, production changes, Linear mutation, agents, commits or pushes.

Append any documentation response to IMPLEMENTER-RESPONSES.md without editing reviewer history. Before the prompt snippet, explain usable-now state, practical progress and remaining work in conversational prose. Return one prompt for the existing separate reviewer to confirm F08/F09 against the same author submission and review the concrete next-scope proposal. Neither technical verification nor future acceptance authorizes execution beyond the user's scope.
```


## 2026-12-10T17:52:05-06:00 — Cycle 006 addendum — preserve prior independent acceptance and documentation-only closeout

**Controlling disposition: accepted for the F08/F09 offline correction only.**
The existing independent reviewer entry **2026-12-10T17:31:58-06:00 — Cycle 006 —
offline evidence correction accepted; usable dashboard remains ahead** already
resolved F08/F09. It is present in this recheck's saved starting prefix, not a
later external change. I missed that latest entry during initial recovery.

The17:49:39 entry above is supplementary same-submission verification, not another
independent review cycle. Its `partially_verified`, pending-independent-closure
statements and any instruction to obtain another independent F08/F09 confirmation
are **superseded by this addendum**. Its same-chat limitation still accurately
qualifies those additional runs; it does not qualify away the prior separate
reviewer's acceptance. No regression was found and accepted findings must not
be reopened without regression evidence. No new corrective review is required
merely to acknowledge this accepted slice.

| IDs | Current disposition |
| --- | --- |
| F01–F04 | Prior design resolutions preserved. |
| F05–F07 | Prior independently verified focused scope preserved. |
| F08/F09 | **Resolved / accepted for the three-case offline correction**, by the17:31:58 independent review; the fresh43-test/19-probe runs reinforce it. |
| Full DOE-91 / A01–A18 | Still incomplete; broader compatibility, usable integration, client/export/load and live duties are not accepted or newly authorized. |

The substantive evidence in the17:49 recheck remains valid:43 tests pass,19
reconstructed probes reject invalid evidence, paired/pending-root pass, asymmetric
candidate fails with a separate meta-pass, provenance matches, all four author
artifact families/environment entries remain unchanged. The final post-append
comparison found only this reviewer log changed: **691/691 other starting files
unchanged**, complete original reviewer prefix preserved. Original final receipt
and all earlier outputs remain historical; new post-addendum receipts are separate.

**Practical progress:** no integrated usable page was delivered. The isolated
cleanup/evidence correction is complete. Both surfaces still need meaningful
synthetic telemetry/client compatibility, followed by reviewed integration and
controls/privacy/export proving before normal use. Keep UD-01 BOTH surfaces,
UD-02 DOE-92 duties/false flags, UD-03 DOE-90 acceptance/DOE-93+87 deferrals and
UD-04/DOE-94 KNOWN SLOW LAB HOST, NOT REPRESENTATIVE OF TYPICAL CPU CAPACITY.
Every limit stays unchanged.

**Next actor: implementer, documentation closeout only**, following the original
17:31:58 Cycle006 handoff. Update current status and append an acceptance receipt;
propose the smallest concrete remaining compatibility milestone without executing
it. Do not rerun passing corrections, seek repeat approval of the performed spike,
or invent a new corrective review solely for closeout. Existing approval persists;
this handoff grants no broader spike/application implementation. The user receives
a concrete next-scope proposal before any dependent execution.

### Controlling next implementer handoff

```text
FOR CODEX — IMPLEMENTER — ACCEPTED EVIDENCE CORRECTION; DOCUMENTATION CLOSEOUT ONLY

Work in /Users/joshc/develop/museboard. Packet: docs/plans/2026-12-10--track-3-nicegui-and-lichtblick-telemetry-dashboard/.
Read repository instructions, current packet, and human-relayed-feature-review-alpha SKILL.md/references/handoffs.md under docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/.
Read the independent acceptance at “2026-12-10T17:31:58-06:00 — Cycle 006 — offline evidence correction accepted; usable dashboard remains ahead” and “2026-12-10T17:52:05-06:00 — Cycle 006 addendum — preserve prior independent acceptance and documentation-only closeout”. The17:49 same-chat recheck is supplementary and does not reopen acceptance. Reviewed author submission:2026-12-10T17:21:56-06:00 Response to Cycle005.

F08/F09 are accepted/resolved for the offline correction; no further software fixes or corrective reruns requested. Preserve F01–F04 design and F05–F07 focused verification. Full DOE-91 and A01–A18 remain open.

Do documentation closeout only: update current README/PLAN/ACCEPTANCE-MATRIX status and append SOURCE-RECEIPT/IMPLEMENTER-RESPONSES receipts referencing acceptance, preserving histories. Explain that no new usable page was delivered; isolated cleanup/evidence correction is complete. Propose a concrete smallest remaining compatibility milestone toward BOTH NiceGUI and Lichtblick showing meaningful synthetic telemetry, including proposed files/cases/pins/bounds/disposable storage/stop conditions. Distinguish that proposal from authorized execution. Do not execute it or promote prototypes.

Preserve all four author artifact families and reviewer evidence including .artifacts/doe91-cycle006-review/, all failed attempts, unrelated research intake, updated workflow skill, uncommitted work and private sessions. No application/test coding, installation, new spike/browser/load execution, production/environment changes, hardware/private replay, Linear mutation, agents, commits or pushes.

Carry UD-01–04/DOE-94, BOTH surfaces, DOE-92 duties/false flags and DOE-90 acceptance/DOE-93+87 deferrals. KNOWN SLOW LAB HOST, NOT REPRESENTATIVE OF TYPICAL CPU CAPACITY; all limits unchanged. Existing isolated-spike approval persists and is not re-requested; no broader scope is granted.

Run only scoped documentation/static/preservation checks. Return a brief closeout receipt and concrete next-scope proposal, with usable-now/progress/remaining-work prose outside and before any prompt snippet. No new corrective review is required solely to acknowledge acceptance. Wait for user direction before dependent execution.
```


## 2026-12-10T21:56:11-06:00 — Cycle 007 — documentation assessment of proposed synthetic compatibility milestone

**Disposition: `ready_for_user_implementation_approval` for PLAN's named six-case
isolated synthetic compatibility milestone only.** This is a documentation
assessment of new proposed work, not a corrective review or rerun of accepted
F08/F09. No blocking documentation finding is raised; no proposal rewrite or
repeat acceptance of the completed correction is requested. Readiness describes
the concrete scope's suitability, not a claim that its runtime will pass.

Reviewed the current eight packet documents and exact author response
**2026-12-10T21:40:15-06:00 — Response to Cycle 006 — documentation closeout and
proposed synthetic compatibility milestone**, controlling independent acceptance
at17:31:58 and17:52:05 addendum, repository instructions and workflow
SKILL.md0.1.1-alpha/references/handoffs.md. The latest user instruction limits
this turn to documentation. Existing isolated-spike approval persists; this
assessment neither revokes/re-asks it nor authorizes execution of the proposed
continuation. User direction on that concrete continuation is the next gate.

### Usable now and practical progress

No integrated usable NiceGUI/Lichtblick page is delivered by this assessment.
Earlier observations are isolated-prototype/evidence results; no current URL or
production session was queried. What advanced here is review of a concrete path
to both interfaces showing meaningful synthetic data. The next visible milestone
would be the same known four-channel waveform in a real NiceGUI chart and the
actual locally hosted pinned Lichtblick client, with its saved layout reopened.
That remains an isolated demonstration, not a normal MuseBoard operator workflow.

### Assessment of the proposed boundary

| Aspect | Assessment / evidence required at any later authorized run |
| --- | --- |
| BOTH surfaces | C01–C03 require the same known typed synthetic EEG values/units/sequences in a real ECharts page and real Lichtblick protocol/schema/Plot/Messages/Gauge/State Transitions workflow. A ready label, generic socket or empty client cannot pass. This preserves UD-01. |
| Render and state honesty | C02 requires actual applied chart data and acknowledgment; source freeze prevents new data while freshness ages. C03 distinguishes0% from unknown/null. Existing EEG silence threshold is2s in telemetry_hooks.py and the hub uses that evaluation; this is source inspection only. |
| Continuity/layout | C04 proposes real client export/import/reopen, visible gaps and generation changes with old-history clearing. Fixture page-load and framework document/tab identities remain separate. These outcomes are prospective, not already proved. |
| Fail-closed evidence | C05 includes wrong-value/suppressed-render negatives and malformed protocol rejection. New harness adaptation must retain accepted lease/identity/order/count/all-guardian/Chrome-role predicates and original launch inputs. Accepted offline logic is not presumed installed in a future runtime. |
| Joint behavior | C06 proposes one client of each type concurrently, sibling progress through one failed/stalled consumer and real release counts. The small profile cannot qualify full quota/adversarial, A13 isolation or full memory/churn gates. |
| Source/ownership scope | Existing app-owned hub, direct deterministic loop-local synthetic injection, forbidden-to-start adapter, no acquisition/capture mutation, no root app edits or paused visualization repair. Direct injection is not AcquisitionService/persisted-count evidence. |
| Pins/storage | Named ignored future family, existing frozen dependencies/assets, explicit disposable DB AND recordings AND NiceGUI/browser/output storage, no-symlink guards, single ephemeral loopback listener. Missing pins/assets or public compatibility stop; no implicit installation, download or upgrade. |
| Limits/stop rules | Existing source30s/case60s/teardown5s/draw250ms/view1s and original byte/rate/resource limits remain. Wrong values, unexpected errors, unknown required retention, cap/identity drift, external network or private-patch need stop with frozen failed/inconclusive evidence. Forced cleanup does not pass. |

For future implementation receipts, bind any chart application acknowledgment to
its actual batch/sequence and expected values; distinguish source pause from
wall-clock source lifetime, and keep the source deadline unchanged across
pause/resume. State the finite source/case/teardown boundaries per attempt and
all applied configuration. These are consequences of the existing proposal's
value/order/deadline contract, not added scope, timer tuning or a request for
another documentation correction cycle. Slow-host feasibility remains unmeasured.

The proposal is a sensible first visible compatibility increment rather than a
claim to complete all of slice1. It explicitly defers larger parser/framework
profiles, main-client shared-listener regressions, source expiry under load,
repeated factories/churn, controls/raw consent, full source coverage, export/replay,
acquisition parity and live work. A successful later C01–C06 run can add subset
evidence but cannot close any full A01–A18 gate on that basis alone.

### Accepted work and authority remain intact

F01–F04 design resolutions, F05–F07 independent focused verification and accepted
F08/F09 offline correction remain unchanged. No new failure/regression or reopened
finding is asserted. The21:40 author wording that calls this a reviewed-scope
proposal is treated as a proposal submission, not as runtime acceptance or an
author grant of execution authority. This entry supplies documentation assessment
only. The controlling user handoff expressly grants no broader execution.

UD-01 BOTH surfaces; UD-02 DOE-92 physical/live/firmware/concession/Stage3B/
N13/N14/N17/counter/finalization duties and false flags; UD-03 DOE-90 functional
acceptance with DOE-93/87 open deferrals; UD-04/DOE-94 all persist. **KNOWN SLOW
LAB HOST, NOT REPRESENTATIVE OF TYPICAL CPU CAPACITY.** No performance measurement,
limit change or physical claim is made. Existing approval need not be repeated
for completed work; only direction on this proposed continuation remains.

### Checks, preservation and limitations

Only stdlib Markdown/file/hash inspection and read-only Git checks were run.
No app import, tests, evaluator/generator, spike, browser, service or load process
was executed. No dependency/API research or new version selection was performed;
this assessment uses the frozen candidate pins already documented, not a claim
that they are current upstream latest releases or freshly revalidated installations.
No private storage was enumerated/opened, and no existing sessions queried.

Pre-append static checks **exit0**:8 packet docs /37 local links and anchors,
36 A01–A18 rows (18 original +18 additions), six ordered C01–C06 cases,
fences/newlines/no trailing whitespace, git diff --check. All692 starting workspace
files matched before append. Only this reviewer log is changed; final comparison
permits its append and requires691 other files plus the original reviewer prefix
unchanged. Artifacts/environment files are not written, relocated or rerun; no
claim is made that old artifact/physical acceptance checks were newly executed.

Two read-only lookup mistakes occurred: an initial guessed workflow path and a
guessed telemetry_status.py path did not exist. Actual workflow files and
backend/acquisition/telemetry_hooks.py were then read. Neither failed lookup was
runtime/test evidence or required any environment change. No coding, installation,
production/environment change, hardware/private replay, Linear mutation, agents,
staging/commit/push or prototype promotion occurred.

Evidence outside the repo:
`/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-doe91-milestone-assessment-jf8uqisf/`.
Baseline/static/preservation receipts are temporary supporting records; essential
assessment and scope are recorded in this log. No new repo artifact family.

### Concrete work left, next actor and continuation instruction

1. **Next actor: user**, for direction on the named C01–C06 isolated synthetic
   compatibility continuation. **Current authority: documentation only**; no
   implementation/run begins from this assessment. Existing approval persists.
2. After that direction, implementer prepares/tests only the directed isolated
   family, then a separate reviewer evaluates actual values/render/protocol/layout/
   lifecycle evidence and every failure. The intended visible outcome is BOTH
   interfaces showing meaningful known telemetry, still isolated.
3. Remaining compatibility qualification: full public parser/framework/HTTP
   bounds, shared-listener main-client regressions, full source expiry, repeated
   factories, four-client/fifth-rejection and100-cycle churn.
4. Later reviewed/authorized product work: full typed projection/source states,
   default-off app integration for BOTH surfaces, acknowledged controls, raw
   consent/revocation/privacy, flags and complete layout/preferences behavior.
5. Later export and software acceptance: immutable capture/report/marker/source/
   clock binding, bounded ordered CSV/MCAP, independent reader and real replay /
   seek; acquisition/persistence parity, memory/load and original quality/browser
   gates. DOE-93/87 qualifications remain visible.
6. Separately authorized live/final work: available-MS-03 A17 and DOE-92 duties /
   false flags; A18 operator/capability/evidence docs and independent closeout;
   DOE-94 fixed-limit audit/representative hardware. Issue closure, commits and
   pushes require later authority. Every full A01–A18 gate remains open.

Following AI: carry this concrete work-left list forward, update it only from
actual evidence, and end substantive reports with work left, next actor and
current authority. Explain usable-now state, what advanced and remaining work
outside and before any handoff snippet, then instruct the following AI to keep
that same reporting discipline. Do not manufacture another corrective F08/F09
review or turn this documentation assessment into execution.

### Next-AI handoff — wait for direction on the reviewed milestone

```text
Work in /Users/joshc/develop/museboard. Packet: docs/plans/2026-12-10--track-3-nicegui-and-lichtblick-telemetry-dashboard/.
Read repository instructions, all packet docs, and human-relayed-feature-review-alpha SKILL.md/references/handoffs.md under docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/.
Read “2026-12-10T21:56:11-06:00 — Cycle 007 — documentation assessment of proposed synthetic compatibility milestone” and author response “2026-12-10T21:40:15-06:00 — Response to Cycle 006 — documentation closeout and proposed synthetic compatibility milestone”. Preserve controlling Cycle006 acceptance/addendum: F08/F09 are closed; no corrective rerun or repeat approval of completed work is needed.

The C01–C06 proposal is ready for user direction as the next isolated compatibility milestone. Current authority remains documentation only. Do not code, install, execute runtime/browser/load, promote prototypes, change production/environment, use hardware/private replay, mutate Linear, spawn agents, commit or push from this prompt. Preserve all work/history/artifacts/research/skill/private sessions, UD-01–04/DOE-94 and unchanged limits. Both NiceGUI and Lichtblick remain required; all full A01–A18 gates stay open.

Next actor is the user for direction on that concrete continuation. Then an implementer may perform only the directed scope and return actual evidence to the separate reviewer. Remaining work: meaningful values/render/client/layout compatibility, larger bounds/churn/isolation qualification, product integration/controls/privacy, export/replay, software and separately authorized live acceptance, and final documentation/closeout. Carry this list forward.

Before any prompt snippet, explain usable-now state, practical progress and remaining work. End your report with concrete work left, next actor and authority, and instruct the following AI to continue the same discipline. Do not invent a correction cycle merely to acknowledge the accepted evidence slice.
```
