# Scope split and smaller branch closeout — next starting point

Recorded 2026-12-18 (America/Chicago). Decision **UD-12**.
Related: [DOE-91](https://linear.app/doesitscript/issue/DOE-91),
[original plan](PLAN.md), [working ledger](WORKSTREAMS-AND-PROGRESS.md).

## Decided direction and authority

The user prioritizes separating the external-tool portion of the hybrid from
MuseBoard implementation, reducing this branch's remaining scope and preparing
a possible smaller merge to `main`. This is an iteration of existing work,
not abandonment. **Documentation only now: no implementation, code movement,
installation, deployment, commit, push or merge is authorized by this request.**

The recorded hybrid is NiceGUI AND Lichtblick. This plan identifies **Lichtblick**
as the external visualization/replay tool. Hermes is the separately selected
agent/review harness, not a telemetry viewer. Its readiness work remains tracked
separately; deployment is no longer a prerequisite for this scope assessment.

**When work resumes, start with S01–S03 below before the older Hermes-first or
C01–C06 execution prompts.** The separation and smaller closeout are the decided
priority. Exact code ownership and revised acceptance need an evidence-based
review before implementation. Keep UD-01's two-interface direction: propose
minimal NiceGUI controls/status rather than silently canceling that interface.

## Proposed responsibility boundary

Work “in Lichtblick” primarily means configuring existing panels/layouts and
verifying real-client behavior. This decision does not require or authorize an
upstream fork, plugin or new repository. Exact packaging is decided in S03.
These allocations are proposals, not claims that interoperability works.

| Work | Proposed owner / deliverable | MuseBoard responsibility retained |
| --- | --- | --- |
| Deep multi-rate plots, decoded fields, gauges/state views and supported 3D inspection | Lichtblick configuration and synthetic versioned layouts; verify supported fields/units | Truthful typed data; no invented pose/calibration or duplicate deep panel suite |
| Layout reopening, replay and seeking | Separate Lichtblick workflow and actual-client acceptance | Canonical capture/report/marker contracts; optional validated file converter if needed |
| Live interoperability | Separate bridge/client workstream | Small default-off bounded adapter over existing hub; no second hardware owner |
| Device/capture controls and raw consent | Existing MuseBoard service/UI; proposed minimal NiceGUI controls/status | Authoritative state, explicit ACKs, permission/revocation and lifecycle cleanup |
| Acquisition, capture, metadata, markers and derived analysis | MuseBoard foundation | Preserve original data, edit history, clocks, units, identities and validation flags |
| People attribution, database/RAG experiments and wider admin polish | Deferred independent designs/workstreams | No schema/service expansion required for smaller foundation closeout |
| Agent/reviewer automation on HVH-02 | Separate selected Hermes workstream | Preserve model/readiness boundaries without making deployment a scope-review prerequisite |

The adapter, schemas, layouts, compatibility, privacy and replay checks still
need owners and evidence. Separating delivery does not eliminate interface work.
A separate workstream does not necessarily require a separate repository.

## Priority queue for the next working window

| ID / order | Deliverable | Status now | Completion evidence / next actor |
| --- | --- | --- | --- |
| S01 / first | Preserve and inventory actual branch source, docs, accepted evidence and local artifacts | Planning only; baseline below | Implementer records tracked/dirty/untracked inventory, hashes and ancestry without exposing private data; reviewer checks preservation |
| S02 / second | Allocate remaining tasks and every A01–A18 obligation to foundation, bridge, external client or later product work | Proposed crosswalk below | Design author supplies complete task/subcheck crosswalk with destinations and open failures; reviewer verifies no lost obligation |
| S03 / third | Review reduced branch scope, interface contracts and candidate merge contents | Not performed | Exact file/commit manifest, dependency order, applicable checks, deferrals and rollback; review before implementation |
| S04 / after reviewed scope and execution authority | Prepare smallest foundation closeout candidate independently of external-tool delivery | Future work | Relevant regression results, preservation receipt and independent acceptance of exact slice; excluded work remains visible |
| S05 / separate delivery | Implement bridge and Lichtblick workflow in bounded slices; retain minimal in-project controls as separately tracked work | Future work | Real-client connect/layout/replay and isolation/privacy evidence; do not rebuild the external panel suite in MuseBoard |
| S06 / later explicit instruction | Merge approved candidate to `main` | Potential only; not authorized or executed | Exact reviewed contents, appropriate checks and named unresolved gates; later user merge instruction; no full DOE-91 completion implied |

S04 contents are not preselected. Inspect `main` ancestry/diffs before proposing
new code or replaying old work. Existing commits may already cover the foundation;
a documentation closeout may suffice. Do not assume the entire branch is ready.

## Acceptance crosswalk to refine in S02

The original [matrix](ACCEPTANCE-MATRIX.md) and
[contract](CONSUMER-BRIDGE-EXPORT-CONTRACT.md) remain intact. Proposed ownership
is not a pass, waiver or lowered threshold. Split mixed rows into explicit
subchecks in the reviewed revision; one workstream cannot close the whole row.

| Original obligations | Proposed allocation |
| --- | --- |
| A01 | Foundation preservation/source identity; reconcile historical hashes with current accepted commits |
| A02–A04 | Shared contracts, bridge/dependency/flags; separate NiceGUI and real-client subsets |
| A05–A07 | Minimal in-project UI, authoritative controls and privacy; retain bridge privacy subchecks with bridge |
| A08–A09 | External protocol/client/layout/reconnect; track NiceGUI preferences and shared lifecycle separately |
| A10 | Foundation capture/export compatibility; new derived exports remain explicit later deliverables |
| A11–A12 | Separate offline export/conversion and real Lichtblick replay, preserving source/report/marker binding |
| A13–A15 | Isolation/resource/rollback checks for each delivered consumer and joint checks when both delivered; splitting grants no waiver |
| A16 | Applicable original quality/build/browser checks for each candidate; preserve known failures and reviewer dispositions |
| A17 | Separately authorized live acceptance; synthetic/client success never certifies hardware |
| A18 | Per-slice documentation/source accounting and independent closeout; full issue/parent closure remains separate |

DOE-92 physical duties, DOE-93 qualification, DOE-87 browser/workspace gaps and
DOE-94 fixed-limit audit stay visible. No timing/contact/counter/finalization
flag changes or numerical tuning. A smaller merge may be considered without full
DOE-91 acceptance; deferred features stay absent/default-off as appropriate and
must not be advertised as delivered. No issue status was changed here.

## Preservation baseline and future closeout receipt

Read-only inspection for this planning update:

- Branch: `DOE-89/implement_full_telemetry_capture_and_open_derived_analytics`.
- HEAD: `f720d2a1974a89c4d13e1d9f4312614659d66af3`.
- Working tree was clean before these documentation edits.
- Existing `7628cdd` is the telemetry feature commit; `f720d2a` records stabilization
  verification/documentation. Older notes about uncommitted corrections at
  `83596cc` are historical; inventory current commit contents and source.
- `backend/telemetry_admin/` contains the foundation modules. Their presence does
  not establish an integrated NiceGUI page, bridge or usable external client.
- No running UI, headband, private recording, remote `main` or external service
  was checked. Existing receipts remain evidence only for their recorded scope.

Before restructuring, record source hashes, dirty/untracked inventory, commit
ancestry and accepted-evidence pointers. Preserve ignored artifact families
locally; never add private recordings/databases/biosignal data to Git or mirrors.
Review logs and frozen artifacts remain append-only. Keep failed/inconclusive
results beside accepted evidence. Do not reset, delete, squash or reimplement
accepted work merely to simplify the scope story.

The eventual merge receipt must list included commits/files, excluded-but-retained
work and destinations, unchanged contracts/data, checks/exits/known failures,
rollback/disable path, outstanding gates and owners. Commits, pushes, issue
updates and merging require separate instructions.

## Resume handoff

Read this decision and inspect current Git state. Complete S01–S03 planning/review
before executing old deployment/app prompts. Propose the smallest defensible
foundation closeout and separate bridge/Lichtblick delivery, preserving the
selected hybrid and accepted work. Report what can actually be opened/used,
what is preserved, remaining work and next actor/authority. This documentation
does not authorize implementation. New product designs still require review.
