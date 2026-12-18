# DOE-91 source, authority and preservation receipt

Design research snapshot: **2026-12-10T04:21:03-06:00** (America/Chicago).
This receipt describes documentation work, not executed UI/bridge/export acceptance.

## Verified predecessor and working-tree identity

Read [kickoff](../2026-12-09--shared-bounded-telemetry-hub/DOE-91-KICKOFF.md),
[closeout](../2026-12-09--shared-bounded-telemetry-hub/CLOSEOUT.md), independent
Cycle 006 at **2026-12-10T02:53:25-06:00** in REVIEW-FEEDBACK.md, and author response
**2026-12-10T02:42:06-06:00** in IMPLEMENTER-RESPONSES.md. DOE-90 functional software
is accepted under UD-03; the 45/0/13 evaluator exits 1 and independent original
browser result remains 9/10. Deferred qualification was not passed.

HEAD **83596cc4629c64ace5816552db2f70bfaa9f9af4**; base implementation
**f46d3ee2de63f28d7038051cc171899a3eb02d7d**. Accepted source corrections are
uncommitted; this design does not reset/amend/stage/commit/push them.
All five accepted hub modules currently match the CLOSEOUT hashes:

| File | SHA-256 |
| --- | --- |
| `backend/telemetry_admin/__init__.py` | `36d6825af95fe61078530f6d286b8b6e3e48b0ff0755668948857023a54a31ca` |
| `backend/telemetry_admin/contracts.py` | `af3e871167977c6cb1b4c1aba57bf3778a13106f4d805adc367e4cbb6e33a416` |
| `backend/telemetry_admin/hub.py` | `d824c66448e3819f2b6a289c99539f54b4d834cb9eebca15657cb3c91ca9294a` |
| `backend/telemetry_admin/lifecycle.py` | `478ae45841968190f571b1a904ce39f3136467474cf32d5d740c5ea06f5da8c8` |
| `backend/telemetry_admin/ring.py` | `e4992748149dfe47b62146c0b88f2e916ffdf2949898ab02356d49db9ad21159` |

Producer document identity remains 1.0.0 / wire schema1 /15 native variants,
SHA-256 **5e1ee634307a5afc5a0038a33227f7f89f7b5c83b66fd4f88d2e4b4785c72da4**.
Current app, protocol, hub/lifecycle/public operations, service controls, capture
exports/readers, derived reports and ExternalWorkbenchBridge were inspected.
Related source-plan/accounting/required repo instructions and invoked review skill
were consulted. Historical plans saying “does not exist yet” are superseded by
actual source and the closeout, not silently implemented twice.

## Linear read-only snapshot

Retrieved descriptions, all comments and relations with get_issue(includeRelations)
and list_comments(limit=100) for each of the seven named issues. Every response
has hasNextPage=false; no hidden pagination is treated as complete. No writes.

| Issue | Current state | Authority / retained obligation |
| --- | --- | --- |
| [DOE-88](https://linear.app/doesitscript/issue/DOE-88) | Backlog/open | Parent; both predecessors Done, DOE-91 not accepted. |
| [DOE-89](https://linear.app/doesitscript/issue/DOE-89) | Done | Software phases 1–2, Stage 3A and Phase 4; physical work moved by explicit user authorization. |
| [DOE-90](https://linear.app/doesitscript/issue/DOE-90) | Done | Functional hub accepted; original DOE-91 blockedBy relation now points to a completed prerequisite. |
| [DOE-91](https://linear.app/doesitscript/issue/DOE-91) | Backlog | Both surfaces, current design/research step only; own compatibility/client/isolation/export/live acceptance remains required. |
| [DOE-92](https://linear.app/doesitscript/issue/DOE-92) | Backlog | Live CONTROL/0x88/0x53, physical/concessions/Stage3B/N13/N14/N17/counter/finalization. Its comment reports prior live collection and unresolved counter/finalization defects; no private recording was opened or data interpretation repeated. |
| [DOE-93](https://linear.app/doesitscript/issue/DOE-93) | Backlog | Original 27-row sustained Flood/deadline/capacity gates and failed/inconclusive evidence; no producer/capture repair authorized here. |
| [DOE-87](https://linear.app/doesitscript/issue/DOE-87) | Backlog/paused | Original F33/Phase6 plus the three independent readiness/reset browser failures. No visualization repair or extra blocking relation invented. |

Only DOE-89 and DOE-92 had comments in this snapshot; both were read. Historical
issue prompts/checklists remain history, superseded by the dated readiness/UD-03
entries. Native parent/blockedBy/relatedTo relations were read without changing
statuses, descriptions, comments or links. Compact readback and update timestamps
are in `.artifacts/doe91-design/linear-readback.json`.

## Research checks and limits

- Context7 resolve/query: NiceGUI, maintained Foxglove SDK and Lichtblick. These
  documentation results were checked against primary pinned source; they are not
  version/runtime tests. Firecrawl identified deprecation and Electron support
  sources; primary GitHub/PyPI metadata/source corroborates them.
- Read-only stdlib fetches saved primary metadata and source references under
  `.artifacts/doe91-design/`. Failed raw wiki and guessed MCAP source URLs returned
  404 and remain recorded; pinned code and hash-verified wheel inspection replace
  them. No installation or downloaded client application.
- `uv run --no-sync python` installed-metadata inspection and `sw_vers`: exit 0.
  Targeted Applications-name search exit 1 means no matching client. An initial
  guessed telemetry_models.py read path did not exist; actual immutable models
  are in telemetry_review.py, which was then inspected.
- MCAP wheel bytes were hash-checked and its writer source inspected in memory;
  no module imported/installed. Release web asset digest is metadata-only, not
  independently verified downloaded bytes. See RESEARCH for exact pins/licenses.
- No npm/unit/build/browser/performance/hardware/client runtime tests were run for
  this documentation-only pass. They remain prospective gates A01–A18. In
  particular there is no new green browser or MCAP interoperability claim.

## Preservation and static verification

Before writes, `.artifacts/doe91-design/baseline.json` hashed **684** tracked and
nonignored preexisting files, including all dirty/untracked accepted corrections,
predecessor history and closeout docs. Only this new DOE-91 packet is authored.
The comparison found **zero preexisting file changes** and all five accepted hub
hashes match. Final machine-readable preservation/link/fence/whitespace results
are retained in `.artifacts/doe91-design/validation.json`; no temporary artifact
is needed to interpret the essential authority/limits retained in this packet.

No application/test/manifest/lock edits, dependency installation, hardware or
private storage reads/replay, production-service queries/restarts, paused-source
repair, Linear mutation, Git staging/commit/push or automatic agents occurred.
Documentation writes do not reload the API; active sessions were left untouched.
Personal data directories and ignored recordings were never enumerated or opened.

Static checks: local Markdown target existence, balanced fences, newline/trailing
whitespace, obligation IDs, current-source preservation and `git diff --check`.
Final results are recorded with the timestamped author submission. New packet
review log contains standing fields only; the independent reviewer owns Cycle001.


## Cycle 001 refinement receipt — 2026-12-10T06:15:56-06:00

The preceding receipt describes the initial04:23 submission. Reviewer Cycle001
at **2026-12-10T05:42:02-06:00** now exists and is preserved verbatim; current
status is changes_requested with author F01–F04 refinements pending Cycle002.
No original receipt/history bytes were replaced. The new baseline covers **692**
tracked/nonignored files, including all eight packet docs and uncommitted source.
Permitted changes are seven author-owned packet documents only; reviewer log,
predecessor logs, code, tests, manifests, locks and unrelated files stay unchanged.

Read-only Linear was refreshed for DOE-88/89/90/91/92/93/87, with descriptions,
relations and all comments. Update timestamps/status/relations agree with the
initial snapshot, each hasNextPage=false; DOE-89/90 remain Done and others Backlog.
Compact readback is `.artifacts/doe91-cycle001-refinement/linear-readback.json`.
No external mutation or production-service probe occurred.

Focused research re-read six NiceGUI files at the existing exact pinned revision,
current app/registry/service cleanup, report ID/source hashing/origin code, typed
capture/sample/telemetry/discontinuity formats and installed Uvicorn0.54 sansio /
config source. Context7 corroborates public lifecycle and server settings; current
source/pin controls over main-version snippets. File hashes and successful pinned
fetches are retained under `.artifacts/doe91-cycle001-refinement/`.

Stdlib **literal design walkthroughs**, exit0, not app/runtime tests:

| Check | Literal outcome |
| --- | --- |
| First four client partitions | 9,699,328 B |
| Complete first-party allocation ledger | 15,400,960 B <=16,777,216 B; unallocatable margin1,376,256 B |
| Offline11-head/projection/frame/heap arena | 3,410,688 B <=4 MiB |
| Bounded marker/window sort indices | 7,123,792 B <=8 MiB |
| Adversarial-profile layer targets | 688 MiB; 768 MiB incremental peak stop ceiling,80 MiB margin; unexecuted targets, not parser guarantees |
| Expected lifecycle traces | N/A/H/V?/C, async C quiescence/unregister before V/H/A/N exits; this is a proposed order, not an executed lifecycle |
| Range-local saved10 +center1; current start12 |11 s from saved snapshot, not13 s from current marker |
| Aware origin 2026-12-10T12:34:56.123456+05:30 | integer UTC alias1796886296123456000 ns, stored microsecond precision retained |
| heapq.merge counterexample A=[10,3], B=[2] | [2,10,3] is not nondecreasing; proposed converter must reject before publication |
| Equal times / repeated sequences / sub-ns regression | deterministic ordinal/projection tie key preserves records; source elapsed decrease rejects even when rounded ns coincide |

The normal consumer16 MiB charge /192 MiB RSS /32 MiB heap /1 MiB tail and
DOE-93's old budgets remain distinct. The proposed5 s IDs-only command-settlement
root gate is separate from1 s view/transport cleanup and unchanged backend ACK /
disarm reconciliation, not evidence that any current command timing was measured.
Eleven iterators explicitly replace the prior ten so both marker snapshots remain
honest. File-only export parsing is separated from live consumers with one worker,
zero job queue and bounded parent chunks; no converter was coded or run.

Final link/fence/whitespace/ID/arithmetic/preservation results and exact updated
response heading are in the current IMPLEMENTER-RESPONSES entry and ignored
`validation.json`. All runtime/transitive/native-wheel/NiceGUI/client/MCAP/load /
live cases remain unexecuted. No install, implementation spike, hardware/private
storage/replay, production-service change, producer/capture/viz repair, Linear
mutation, staging/commit/push or agents. Current five hub/producer identities and
reviewer/history prefix hashes are checked against the unchanged baseline.


## Cycle003 bounded correction receipt — 2026-12-10T07:24:30-06:00

Existing isolated-spike approval persists; no full implementation approval.
F05–F07 were corrected/probed in a NEW ignored .artifacts/doe91-cycle003-correction/
family; original .artifacts/doe91-cycle002-spike/ remains frozen. Existing pinned
57-wheel environment was reused without installation or upgrade.

Known slow lab host, NOT representative of typical CPU capacity (UD-04/DOE-94);
all limits remain. Final policy12 tests and actual supervisor12 controls pass
(meta-tests reject injected candidates). Both real double-delete negatives return
exit1 with detected app/background errors. Corrected lifecycle01 also returns
exit1: reload/public deletion observed, then an owned250ms JS-roundtrip timeout
during reconnect. Stop; no pending-draw root or full lifecycle acceptance.

See exact author section **2026-12-10T07:24:30-06:00 — Response to Cycle 003 — DOE-91 fail-closed supervision and focused lifecycle correction** for approval, cases/exits, frozen hashes,
source/teardown/memory limits, failed evidence and remaining gates. Root source,
current environment, private storage/active sessions and reviewer/predecessor
histories remain protected. No promotion, app/test/manifest/lock edits, hardware,
private replay, production service, Linear mutation, agents, staging/commit/push.


## Cycle004 scoped correction receipt — 2026-12-10T08:29:30-06:00

Existing isolated-spike approval persists; F01–F04 remain design-resolved and
no broad DOE-91 implementation/promotion is approved. New code/evidence only in
.artifacts/doe91-cycle004-correction/; both earlier families remain frozen.
No dependency/environment/root application changes or production/private/hardware
access. UD-01–04/DOE-94 and all original numbers/deferrals/false flags survive.

Original12 policy tests, final15 semantic/ownership tests,3 exact view-method
stubs, a real owned orphan fixture and12 final supervised controls pass. Final
paired02 and actually-pending-root01 aggregates pass; asymmetric02 deliberately
rejects its real TimeoutError after immediate local seal. Failed paired01 remains
exit1 with its frozen evidence. All real cases reaped their three held guardians /
workers without force or remaining owned PID. These are scoped author results,
not full compatibility/physical/resource acceptance; independent Cycle005 is next.

See exact author section **2026-12-10T08:29:30-06:00 — Response to Cycle 004 — DOE-91 reconnect sealing, semantic lifecycle verdicts and held-session ownership**
for approval, commands/exits, source hashes, timing/resource caveat, preserved
failure/correction, semantic cleanup proof, lifetime ownership and remaining gates.
No root code, tests, manifests/locks, reviewer/predecessor history, private sessions,
Linear, agents or Git staging/commit/push is changed by this correction.


## Cycle005 offline correction receipt — 2026-12-10T17:21:56-06:00

Current author section **2026-12-10T17:21:56-06:00 — Response to Cycle 005 — DOE-91 scenario-bound offline verdicts and reproducible evidence** records F08/F09 corrections for Cycle006.
Only the new ignored .artifacts/doe91-cycle005-correction/ policy/tests/generators
and five author packet docs changed. Runtime sources/dependencies were not changed
or rerun; the three named frozen cases were evaluated offline with their original
launch records/raw streams/source hashes. Paired/pending-root pass; asymmetric
candidate still rejects with separate passing local-seal-before-error-before-root
meta-test. Six reviewer counterexamples reject; final43 tests pass. A failed
exclusive report-name collision and earlier successful outputs are preserved.

New tested code generates runtime summary/meta/provenance and pins evaluator /
input/output hashes; see offline02/ and the response's exact hash tables. Actual
preservation/static checks are in validation.json. All three old families, root
environment, reviewer history, author prefixes and unrelated EEGLAB/EEGChain intake
remain protected. No application/environment/private session/production/hardware/
Linear/agent/Git mutation. UD-01–04/DOE-94 and every limit stay unchanged; KNOWN
SLOW LAB HOST, NOT REPRESENTATIVE OF TYPICAL CPU CAPACITY. Full DOE-91 remains open.

## 2026-12-10T21:40:15-06:00 — Cycle006 documentation closeout receipt

Controlling authority: the user's documentation-only handoff, independent review
**2026-12-10T17:31:58-06:00 — Cycle 006 — offline evidence correction accepted;
usable dashboard remains ahead**, and **2026-12-10T17:52:05-06:00 — Cycle 006
addendum — preserve prior independent acceptance and documentation-only closeout**.
The supplementary17:49 recheck does not reopen F08/F09. No further fix,
corrective rerun or independent reconfirmation is required for this accepted slice.
F01–F04 design resolution and F05–F07 focused independent verification persist.

Current README/PLAN/ACCEPTANCE-MATRIX status now acknowledges that acceptance;
this source receipt and IMPLEMENTER-RESPONSES are appended. Historical receipts,
failed candidates/report collision and reviewer history remain intact. All
A01–A18 full gates stay open, with original rows, additions and limits preserved.
No new artifact family or runtime output was created for this closeout.

**Practical result:** verification advanced; no integrated usable page was
delivered. Read-only backend/app.py inspection still shows existing acquisition,
hub and optional visualization assembly, without integrated DOE-91 consumers.
No production URL/availability was queried. Prior startup/lifecycle observations
remain isolated-prototype evidence. Independent43-test/seven-output-reproduction
results are attributed to Cycle006, not rerun or relabeled as new results here.

[PLAN's proposed next milestone](PLAN.md#proposed-next-milestone--both-surfaces-show-known-synthetic-telemetry)
specifies prospective ignored files, frozen pins, six cases, one NiceGUI +one
actual local Lichtblick client showing the same known synthetic telemetry,
disposable DB/recordings/NiceGUI/browser storage, unchanged ceilings and fail-closed
stop conditions. It is not executed, promoted or broader authority. Existing
isolated-spike approval persists without being requested again; next actor is
the user for direction, with documentation-only proposal review available to the
counterpart. No new corrective review cycle is manufactured for this receipt.

Scoped static/preservation checks use stdlib file/hash/Markdown inspection and
read-only Git commands only. Before receipt appends, **exit0**:8 packet docs /
36 local links and anchors, balanced fences/final-newline/no trailing whitespace,
all18 original acceptance rows plus18 additions present, git diff --check0.
Baseline692 files: exactly3 current-status docs changed;689 other files unchanged.
The final comparison after both appends permits exactly5 named author docs and
requires687 other files unchanged; its actual outcome is appended below.

Current-start protected inventories: Cycle002 **10,730**, Cycle003 **365**,
Cycle004 **489**, Cycle005 **36**, Cycle006 reviewer **30**, root .venv **12,109**
entries, all unchanged with zero additions. These inventories include current
regular files/caches and symlink identities; they are not the older regular-file
10,670/10,180 inventories, whose historical receipts are preserved. Reviewer-log
SHA-256 remains `b103a3eb8619e076fa837b406fcfa37eb7a8a1e5f8f93854050973ef0c75c321`.
Both author append-prefixes and Git index/HEAD are protected; HEAD remains
`83596cc4629c64ace5816552db2f70bfaa9f9af4`. Research intake, updated workflow
skill/validation/handoffs, uncommitted source/tests/manifests/locks and predecessor
history are included in the workspace comparison, not reverted to older snapshots.
Private storage was not enumerated/opened and active sessions were not queried.

Local check evidence (outside the repo, temporary):
`/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-doe91-doc-closeout-dvc5wcle/`.
Baseline and pre-receipt-validation.json retain exact inventories/results; final
validation.json records the post-append comparison. Durable essential results
are retained in these two author receipts if temporary evidence expires.

**UD-01–04/DOE-94 unchanged:** BOTH surfaces; DOE-92 duties/false flags; DOE-90
functional acceptance with DOE-93/87 deferrals; KNOWN SLOW LAB HOST, NOT
REPRESENTATIVE OF TYPICAL CPU CAPACITY. No measurements or fixed limits changed.
No app/test coding, installs, runtime/browser/load execution, hardware/private
replay, production/environment changes, Linear mutation, agents, staging/commits/
pushes. Work-left list is in PLAN/README and the new author response; both roles
must carry it forward and instruct the following AI to continue the same reporting.

Post-append verification at **2026-12-10T21:42:22-06:00: exit0**, exactly5 author
docs changed, **687/687 outside files unchanged**,8 docs /37 links and anchors /
all36 acceptance rows, fences/newlines/whitespace and git diff --check0. All six
protected inventories above have zero changed/added entries; reviewer bytes,
both author-history prefixes and Git HEAD/index are unchanged. validation.json
retains this result; final-validation.json rechecks after adding these result
lines, without any test/runtime execution.


## Practical roadmap and platform/people research intake — 2026-12-10T23:47:10-06:00

Author section **2026-12-10T23:47:10-06:00 — User direction response — practical workstreams, people attribution and HVH-02 automation research** records newest user direction and delivered files.
Seven new Markdown documents provide expanded stage/subtask/idea/finished-work /
rough-progress/work-left tables and a continuation prompt. README/PLAN record
UD-05–09; acceptance rows remain unchanged. Person selector design is deliberately
simple and proposed; current Capture schema is untouched. HVH-02 specs are user-
reported, Hermes evidence is Mac installed-source/primary-doc research only, and
SQLite/PostgreSQL/vector/RAG options remain value-driven experiments.

No runtime/evaluator/agent/model/service, remote host/hardware/private replay,
installation/migration, application/schema change, Linear mutation or Git staging /
commit/push. Accepted findings and all full A01–A18 obligations persist. Actual
static/preservation receipts reside outside repo at `/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-roadmap-intake-nms0bvk9/`;
essential final counts are appended to the author response. No original reviewer
or author history bytes are replaced. Every following AI must update affected
ledger rows and report usable state/progress/work left/next actor/authority before
handoffs, instructing its successor to do the same.


## Selected native Windows Hermes harness — 2026-12-11T00:08:58-06:00

Author section: **2026-12-11T00:08:58-06:00 — User direction response — selected Hermes native Windows harness and implementation handoff**.
Primary docs and public source were retrieved read-only. Upstream source candidate
`a5b0384e34329858960853aeb510ac774006f449` is pinned in HARNESS-DECISION.md,
including native review/change-request handler, test and documentation links.
Windows installer `scripts/install.ps1`: 97,624 bytes, SHA-256
`22b86db2382109b13bfd2de63e5c7c36c8e87a94dde6444f623ebd6570556ecc`.
This is provenance, not installation approval of uninspected moving-main content
or a claim of successful Server 2025 execution. Exact target pins/hashes and all
runtime checks remain the implementer's responsibility.

Outside-repo source/baseline/validation folder:
`/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-hermes-decision-bmq0cxr3/`.
`upstream-source.json` retains commit metadata, URL/hash captures and failed404
path guesses; `selected-tree.json` records corrected source paths. No upstream
tests were run. No host/model/agent/installation/application change occurred.
New docs: HARNESS-DECISION.md, WINDOWS-READINESS-CHECKLIST.md and
HERMES-WINDOWS-IMPLEMENTATION-PROMPT.md. Author docs align the new priority and
retain all acceptance rows/history. Models deferred; Windows readiness required;
source-verified designed handoff is distinguished from untested deployment.

Static/preservation checks exit0:19 docs/102 local links/82 tables/38 core tasks/
36 acceptance rows;9 expected existing docs changed,3 new;691 other originals
unchanged. Reviewer bytes/author prefixes and HEAD/index preserved. Final hashes
and validation.json remain in the outside-repo receipt folder above.


## UD-12 scope split planning — 2026-12-18

User requested documentation only: separate external-tool implementation from
MuseBoard scope, preserve branch work and prioritize a smaller potential closeout
for later `main` integration. See [decision/baseline](SCOPE-SPLIT-AND-BRANCH-CLOSEOUT.md).
Current HEAD is `f720d2a1974a89c4d13e1d9f4312614659d66af3`;
working tree was clean before this pass. Earlier uncommitted-source receipts
are historical. No runtime/hardware/client, remote branch, deployment or Linear
verification occurred here. Review history, source and acceptance values remain
preserved. Local documentation checks are reported with this update.
