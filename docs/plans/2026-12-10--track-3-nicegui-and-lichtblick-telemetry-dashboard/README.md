# DOE-91 — NiceGUI and Lichtblick telemetry dashboard

## Current priority — UD-12, 2026-12-18

Start with [scope split and branch closeout](SCOPE-SPLIT-AND-BRANCH-CLOSEOUT.md).
The user decided to separate Lichtblick visualization/replay delivery from
MuseBoard responsibilities and assess a smaller branch closeout for a possible
later merge to `main`. **Documentation only now; no implementation or merge.**
S01–S03 preservation, allocation and scope review come first when resuming.
This supersedes older Hermes-first/C01–C06 execution ordering and prompts below.
Hermes remains a separate selected harness; the hybrid and accepted work are
preserved. Full gates stay open; exact scope/acceptance allocation needs review.

**New conversation / resume:** read [START-HERE](START-HERE.md) for current
direction, Mac versus HVH-02 work division, immediate TODOs and copyable
worker/reviewer restart prompts. Hermes is the selected automation destination;
manual two-chat review remains the fallback until it is actually verified.

**Immediate next priority (latest user direction):** deploy/verify the selected
Hermes solution on native HVH-02 over SSH, with Cursor as access/editor where
verified and models chosen later. Read [HARNESS-DECISION](HARNESS-DECISION.md),
[required Windows readiness](WINDOWS-READINESS-CHECKLIST.md) and the complete
[next-AI implementation prompt](HERMES-WINDOWS-IMPLEMENTATION-PROMPT.md).
Native agent handoff is verified by documentation/pinned source, so the user's
conditional tool-selection pre-approval has been applied. Target deployment and
live model-backed review remain untested; no agent or host action is performed
by writing these documents. The C01–C06 app milestone follows readiness.

Status: **User-directed continuation and expanded working roadmap. F08/F09
remain accepted; the reviewed C01–C06 milestone is the next directed implementation
slice. This pass creates planning/tracking documents, not runtime results. Simple
people attribution is a new design item; HVH-02/Hermes and database/search options
are recorded with their untested boundaries. Full A01–A18 remain open.**

Previous closeout status: F08/F09 offline correction accepted by the independent Cycle006 review
at 17:31:58-06:00, preserved by the 17:52:05-06:00 addendum. Documentation closeout
recorded; no further fixes, corrective reruns or repeat acceptance are requested.
F01–F04 remain resolved for design; F05–F07 retain independently verified focused
scope. No integrated usable page was delivered. Full DOE-91 and A01–A18 remain
open; that documentation-only handoff did not grant broader execution or promotion.
Date: 2026-12-10, America/Chicago.
Author: replacement Codex Implementer / Design Author. Reviewer: the existing
independent Codex Reviewer/Coordinator; the human carries prompts. No agent
spawning or automatic relay is part of this workflow.

Deliver **both** `/telemetry-admin` (NiceGUI controls and inspection) and a
Foxglove-protocol endpoint with a reusable **Lichtblick** layout and local
recording/export/replay workflow. Use the single existing acquisition owner and
accepted hub; preserve the main dashboard and Visualization Workspace.

- [PLAN.md](PLAN.md): authority, architecture, scope accounting, implementation slices and rollback.
- [CONSUMER-BRIDGE-EXPORT-CONTRACT.md](CONSUMER-BRIDGE-EXPORT-CONTRACT.md): proposed v1 consumer, transport, clock, privacy, export and lifecycle contract.
- [RESEARCH.md](RESEARCH.md): current pins, source evidence, compatibility findings and unresolved decisions.
- [ACCEPTANCE-MATRIX.md](ACCEPTANCE-MATRIX.md): numerical budgets and required software, real-client and separately authorized live evidence.
- [IMPLEMENTER-RESPONSES.md](IMPLEMENTER-RESPONSES.md): author-owned timestamped design submissions.
- [REVIEW-FEEDBACK.md](REVIEW-FEEDBACK.md): reviewer-owned cycle history and standing contract; preserved unchanged by the implementer.
- [SOURCE-RECEIPT.md](SOURCE-RECEIPT.md): predecessor identity, current Linear readback and preservation/check receipt.

## Start here: practical ideas and working tables

- [Workstreams and progress](WORKSTREAMS-AND-PROGRESS.md): expanded six-stage task
  ledger, recommended implementation, app ideas, finished work/evidence, rough
  progress and work left per subitem.
- [Focused prototype to product](FOCUSED-PROTOTYPE-TO-PRODUCT.md): what the small
  prototype proved and several useful screen/workflow ideas beyond it.
- [Telemetry foundation opportunities](TELEMETRY-FOUNDATION-OPPORTUNITIES.md):
  what already exists and concrete ways new pages can use it.
- [People and recording attribution](PEOPLE-AND-RECORDING-ATTRIBUTION.md): simple
  dropdown/Add person design; stable recording identity without an accounts project.
- [Windows and automated review](WINDOWS-AND-AUTOMATED-REVIEW.md): HVH-02 speed
  expectations, Mac/WSL/Windows boundaries and an installed-Hermes pilot proposal.
- [Harness decision](HARNESS-DECISION.md): Hermes and Aider first in the tool
  comparison; Hermes selected using built-in handoff evidence, with delegation
  retained as an option and target/model status clearly separate.
- [Required Windows checklist](WINDOWS-READINESS-CHECKLIST.md): mandatory native
  process ownership, cleanup, paths, measurement, SSH/recovery and review cases.
- [Hermes implementation prompt](HERMES-WINDOWS-IMPLEMENTATION-PROMPT.md): complete
  scoped instructions for another AI to implement the Windows solution.
- [Experiments, databases and search](EXPERIMENTS-DATABASES-AND-SEARCH.md): keep
  SQLite now; assess PostgreSQL/vector/RAG experiments when measurable value exists.
- [Continuation handoff](CONTINUATION-HANDOFF.md): next-AI scope, table maintenance
  and plain-language usable-progress reporting, with a copyable prompt.

The preexisting [table explanation](TABLE_EXPLANATION.md) is preserved as the
original concise explanation; the new ledger expands it without overwriting it.

## Decisions and current authority

| ID | Binding meaning and provenance |
| --- | --- |
| UD-01 | User selected Track 3, **NiceGUI AND Lichtblick**, 2026-12-09. Neither surface substitutes for the other. |
| UD-02 | DOE-92 retains physical/live/firmware/Stage 3B/N13/N14/N17/counter/finalization obligations and concessions. Unvalidated flags stay false. |
| UD-03 | User authorized DOE-90 scoped closeout with documented Backlog deferral, recorded in independent Cycle 006 on 2026-12-10. Functional software accepted; numerical qualification was not passed. |
| UD-04 | This known slow lab host is NOT representative of typical CPU capacity. DOE-94 is the Backlog fixed-limit audit; every resource/timing receipt carries the caveat, and no limit tuning is authorized. |
| UD-05 | User agreed to pinned tools, BOTH interfaces, stage order and AI recommendations/implementation rather than being asked to invent technical choices. The reviewed C01–C06 slice is directed to continue; this request first creates the practical Markdown roadmap. New product features still require reviewed design. |
| UD-06 | High-trust multi-person use: simple person dropdown/Add person and unambiguous ownership of collected recordings. Do not introduce an accounts/roles/password project; preserve original data/recording integrity. |
| UD-07 | Expand multi-part stages into per-item tables. Include several app ideas, recommendations, finished work/evidence, rough progress and concrete work left; every AI carries the usable-state/progress/next-actor reporting discipline forward. |
| UD-08 | Target machine named by user: HVH-02, Windows Server 2025,64 GB RAM, RTX 5090,fast storage. Research largely hands-free pairing with installed harnesses; no migration, service change or agent execution is performed by this documentation pass. |
| UD-09 | Database/RAG/vector capabilities are exploratory when they add value. Do not make a new database/service mandatory for the current pages; preserve stable source/person identities for future extension. |
| UD-10 | User specifies SSH access, Windows-hosted Hermes on HVH-02, Cursor as access/editor where supported, and model choices later. Native Windows is the initial attempt; macOS-specific supervision/identified portability issues are required readiness work, not optional caveats. |
| UD-11 | User pre-approves locking the harness if agent handoff is a designed feature. Primary docs/pinned native handler source establish Hermes qualifies; **Hermes selected**, Kanban review flow recommended, delegation retained as option. “Aer” is provisionally Aider, second candidate. Immediate next task is the documented Windows Hermes implementation; no intermediate human copy/paste loop. |
| UD-12 | 2026-12-18: prioritize separate external Lichtblick delivery and a smaller potential branch closeout. Document now; preserve prior work; no implementation or merge. S01–S03 precede older execution prompts. Retain the hybrid; exact NiceGUI scope/acceptance allocation needs review. |
| Current instruction | Documentation only. Resume at S01–S03 in SCOPE-SPLIT-AND-BRANCH-CLOSEOUT.md; older Hermes-first/C01–C06 ordering below is historical. |

[DOE-90 closeout](../2026-12-09--shared-bounded-telemetry-hub/CLOSEOUT.md) is the
predecessor receipt. DOE-89/90 are Done; DOE-88/91/92/93/87 remain Backlog in the
read-only Linear snapshot. DOE-93 and DOE-87 do not block this design; their open
qualifications cannot be claimed as passes. DOE-91 has its own consumer-isolation,
browser, actual-client, export/replay and live acceptance gates.

## Research outcome requiring review

The following is the historical design research summary. Later isolated
provisioning/startup evidence is recorded in IMPLEMENTER-RESPONSES; its accepted
cleanup/evidence correction does not establish full client compatibility.

Propose NiceGUI **4.1.0**, a small first-party **ASGI-loop** Foxglove v1 adapter,
and Lichtblick **1.31.0 web build hosted locally**. The historical
`foxglove-websocket` package is deprecated/archived; the maintained Foxglove SDK
uses a separate Tokio runtime. Current Lichtblick desktop depends on Electron 45,
which requires macOS 13, while this host is macOS 12.7.6. A universal DMG is not
proof of OS support. No package or client has been installed or started here.
The web build is a candidate, not verified browser interoperability.

Include offline MCAP conversion using candidate `mcap==1.7.0`, not a second live
recorder. Preserve existing CSV/markers/v1 reviews. Do not infer live-to-MCAP
recording capability from a working WebSocket viewer. See research for exact
upstream revisions/licenses, limitations and proposed dependency gates.

## Provenance

Immediate origin: [complete kickoff](../2026-12-09--shared-bounded-telemetry-hub/DOE-91-KICKOFF.md)
and the user's relayed design instruction. Inputs: predecessor receipts/contracts,
current source/installed metadata, current Linear descriptions/comments/relations,
[dashboard research](../2026-12-08--all-telemetry-admin-dashboard-research/README.md),
Context7 and primary upstream sources. Workflow:
[human-relayed-feature-review-alpha](../2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md).
This packet supersedes historical package/line-count/pose/instant-rollback claims
for DOE-91 design only; it does not rewrite predecessor history or grant approval.

## Cycle 001 refinement

The current contract adds normative lifespan/synchronous-close versus async-drain
ownership (F01), a complete 15,400,960 B first-party ledger with distinct parser /
framework targets and a bounded unexecuted spike (F02), immutable saved report /
source/marker and integer UTC binding (F03), and typed finite/nondecreasing input
validation with deterministic merge ties (F04). A01–A18 remain prospective proving
gates. These are author corrections pending Cycle 002, not reviewer closure or
runtime compatibility evidence. This describes the historical Cycle001 submission;
Cycle002 subsequently resolved F01–F04 **for design**. See the latest response in
the author log for the failed runtime candidate and scoped Cycle003 corrections.

## Historical isolated correction boundary (Cycle004 submission)

Both .artifacts/doe91-cycle002-spike/ and doe91-cycle003-correction/ are frozen.
New work lives only in .artifacts/doe91-cycle004-correction/ plus author docs.
Cycle004 adds immediate connection/JS failure sealing, repeated-connect old-lease
sealing, semantic cleanup predicates and held-session/kernel-birth ownership.
Final paired/nonrevival and genuinely pending-root cases pass; an asymmetric
in-flight timeout remains a rejected negative. Earlier failed paired01 is retained.

One-second release remains separate from unchanged framework retry defaults and
the existing case ceiling. No timing/resource limit changed. These scoped author
results await Cycle005; full A01–A18/transport/export/client/live acceptance and
broader implementation remain open. UD-01–04 and DOE-94 remain binding.

## Cycle005 offline evidence correction (historical submission)

All three prior artifact families are immutable, including Cycle004. New policy,
scenario/guardian validation, negative controls and tested summary/meta/provenance
writers live only in `.artifacts/doe91-cycle005-correction/`. Runtime sources and
dependencies are unchanged; the three frozen focused cases were re-evaluated
offline. This supersedes the older “Cycle005 next” status above.

Paired evidence means **both peer closes requested; old lease sealed on repeated
server connect**, not an observed disconnect callback. Browser case document_id
is the fixture page-load UUID; framework document_id/tab_id come separately from
the routed URL. Only the observed same-document branch is qualified by this
focused trace; fresh-document admission is not newly proved. The asymmetric
local-seal-before-task_error-before-root meta-pass remains separate from its
intentional candidate failure. See the exact Response to Cycle005 for commands,
hashes, preserved report collision and open gates. UD-01–04/DOE-94 and every limit
remain unchanged; this KNOWN SLOW LAB HOST IS NOT REPRESENTATIVE OF TYPICAL CPU
CAPACITY. No further implementation automatically follows independent review.

## Current practical milestone and remaining work

The correction loop is complete: Cycle006 accepted the offline evaluator and
reproducible evidence, with frozen paired/pending-root pass and asymmetric timeout
still a rejected candidate with a passing negative meta-test. Verification
advanced; this closeout adds no executable feature. Earlier pages were isolated
prototypes. There is no integrated NiceGUI/Foxglove consumer in the inspected
application assembly, and no currently running dashboard URL was checked.

| Work left | Next outcome / boundary |
| --- | --- |
| Smallest remaining compatibility milestone | [Proposed synthetic demonstration](PLAN.md#proposed-next-milestone--both-surfaces-show-known-synthetic-telemetry): one real NiceGUI waveform and one actual local Lichtblick Plot/Messages/Gauge/State Transitions layout using the same known telemetry. Proposal only; no new files or runtime executed. |
| Remaining compatibility qualification | Public framework/parser bounds, shared-listener regressions, repeated factories, full source expiry, four-client/fifth-rejection profile and churn; full A02/A05/A08/A09/A14/A15 stay open. |
| Integrated product delivery | Reviewed shared projection, default-off routes/lifetimes, full source/state coverage, acknowledged controls, raw privacy and layout preferences; A01–A10 remain open as full gates. |
| Export/replay and isolation | Canonical capture/report/marker binding, bands CSV, bounded MCAP converter and actual client seek/replay; nominal persistence parity, resource/load trials and original quality/browser suite; A10–A16 remain open. |
| Live and final closeout | Separately authorized MS-03 trial, operator/capability documentation and independent implemented-slice acceptance; A17/A18 remain open. DOE-92/93/87 duties and DOE-94 audit remain. |

The later user direction is now recorded in UD-05–11 and the working tables.
Immediate implementation work is the selected native Windows Hermes setup and
required readiness checks in HERMES-WINDOWS-IMPLEMENTATION-PROMPT.md; model-backed
dispatch waits for the deferred model/budget choice. The directed synthetic
milestone follows harness readiness, with person attribution handled in its
reviewed scope. No new corrective review is needed merely to acknowledge F08/F09
acceptance. Both roles must end substantive reports and
handoffs with the concrete work left, its next actor/authority, and an instruction
for the following AI to continue that same reporting discipline. Explain usable
state and practical progress in conversation before any prompt snippet.
