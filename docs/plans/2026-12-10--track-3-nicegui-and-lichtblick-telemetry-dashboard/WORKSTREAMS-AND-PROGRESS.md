# Work toward usable MuseBoard pages

## Current priority — UD-12, 2026-12-18

Start with [scope split and branch closeout](SCOPE-SPLIT-AND-BRANCH-CLOSEOUT.md).
The user decided to separate Lichtblick visualization/replay delivery from
MuseBoard responsibilities and assess a smaller branch closeout for a possible
later merge to `main`. **Documentation only now; no implementation or merge.**
S01–S03 preservation, allocation and scope review come first when resuming.
This supersedes older Hermes-first/C01–C06 execution ordering and prompts below.
Hermes remains a separate selected harness; the hybrid and accepted work are
preserved. Full gates stay open; exact scope/acceptance allocation needs review.

This is the working task ledger requested by the user on 2026-12-10. Read it
with [PLAN](PLAN.md), [acceptance criteria](ACCEPTANCE-MATRIX.md) and the
[continuation handoff](CONTINUATION-HANDOFF.md). It organizes work; it does not
replace the reviewed contracts or declare the full A01–A18 gates passed.

## User direction and how to read progress

- Keep BOTH NiceGUI and Lichtblick, the pinned versions and the recommended
  stage order. The user directed continued implementation rather than asking
  to choose libraries. Do not ask again for approval of completed corrections.
- Recommend concrete implementations and build/evaluate them within reviewed
  scope. When a new product idea needs design work, label it proposed and give
  the user examples instead of asking them to invent technical solutions.
- Use a high-trust person selector, not a new accounts/roles/password project.
  See [people and recording attribution](PEOPLE-AND-RECORDING-ATTRIBUTION.md).
- UD-01–04/DOE-94 remain: both surfaces; DOE-92 duties/false flags; DOE-90
  acceptance with DOE-93/87 deferrals; KNOWN SLOW LAB HOST, NOT REPRESENTATIVE
  OF TYPICAL CPU CAPACITY. All existing limits remain unchanged.
- HVH-02 target specs and exploratory database/RAG direction are now recorded
  in [Windows/automation](WINDOWS-AND-AUTOMATED-REVIEW.md) and
  [database/search experiments](EXPERIMENTS-DATABASES-AND-SEARCH.md). They are
  tracked in their own scopes. The user's later UD-10/11 explicitly makes the
  selected native Windows Hermes setup/readiness the next prerequisite; database
  experiments remain optional. This is a user-directed priority change, not an
  inferred infrastructure requirement.

## Immediate prerequisite: selected Windows agent workflow

| Item | Meaning / recommendation | Finished work / evidence | Rough progress | Work left / next actor |
| --- | --- | --- | --- | --- |
| Harness selection | Hermes first, Aider second; use native Kanban review/change routing and keep delegation as an option | Primary docs and pinned native handlers verified; user pre-approval applied | **Choice locked; not deployed** | Next AI follows HERMES-WINDOWS-IMPLEMENTATION-PROMPT |
| Native Windows readiness | Resolve actual Server2025/SSH/Cursor and macOS-supervisor portability issues | W01–W10 checklist created | Required target checks not run | Implementer: WINDOWS-READINESS-CHECKLIST; no silent WSL or waived cleanup |
| Model routes | User will choose later | Deliberately unset | Pending later decision | Setup/static work first; live pilot only after explicit routes/budgets |
| Automatic review pilot | Writer → reviewer → routed corrections → re-review/accept with no intermediate copy/paste | Designed feature established; R01–R08 acceptance defined | Not run | Implementer performs bounded pilot; independent reviewer verifies actual evidence |

The six application stages below remain in order after this requested prerequisite.

**Rough progress** uses observable phases: not started → design → implementing →
checking → usable in isolation → integrated/verified. Add completed/total proving
items when there is a stable denominator, separately for implementation and
verification. Do not derive percentages from review cycles or treat a written
plan as completed software. This fulfills the user's request for rough progress
without pretending to know elapsed time or a completion percentage.

Every implementation pass must update the affected row's finished work, actual
evidence, rough phase, remaining work and next actor. Split a row before starting
if it contains independently finishable tasks. Keep failures and earlier evidence;
append dated receipts rather than rewriting histories. Recommendations and the
ideas column are not implemented features until their evidence says so.

## Stage overview

| Stage | Meaning in this app | Recommended outcome / tools | Finished work / evidence | Rough progress | Work left / next actor |
| --- | --- | --- | --- | --- | --- |
| 1. Synthetic demonstration | Generated input with known answers, displayed by real interfaces; no headband | NiceGUI/ECharts and actual local Lichtblick show identical known EEG; existing app-owned hub | Focused lifecycle/evidence correction accepted in Cycle006; C01–C06 new demonstration not run | Preparation accepted; 0/6 new cases verified | Implementer: directed C01–C06 isolated scope; separate reviewer checks actual results |
| 2. Compatibility/resources | Ensure interfaces coexist, clean up and stay within limits | Existing Python/browser checks, public framework observations and measured memory/queue limits | Focused F05–F09 evidence only; no full resource qualification | Partial focused evidence; full stage open | Implementer: Q rows below; reviewer: qualify each declared profile |
| 3. Integration and people | Make the pages part of normal MuseBoard use and keep recordings attributable | Existing FastAPI/React app plus optional NiceGUI/Lichtblick surfaces; simple person dropdown | Accepted hub exists; integrated new pages and person UI not delivered | Design; new person-binding design needs review | Implementer/design author, then reviewer; implement reviewed portions in bounded slices |
| 4. Export/replay | Reopen existing recordings, markers and derived results without changing originals | Preserve CSV; additive MCAP with real Lichtblick replay | Existing capture/CSV and saved reviews precede DOE-91; new MCAP path not implemented | Design | Implementer: E rows; reviewer: source/clock/marker and actual-client evidence |
| 5. Software acceptance | Prove complete workflows and existing app regressions | Existing pytest/frontend checks/Playwright plus separate review | Prior focused checks do not certify completed DOE-91 | Full gates open | Implementer produces final evidence; independent reviewer assesses |
| 6. Live acceptance | Verify physical MS-03 input and real operator workflow | Existing OpenMuse/Bleak path; supervised session then required longer checks | Earlier live foundation evidence is historical; new surfaces have no live acceptance | Awaiting implemented software and hardware window | User supplies suitable device window; implementer/reviewer perform authorized checks |

## 1. Known synthetic data in both interfaces

These rows use the exact C01–C06 proposal in PLAN. A real page with generated
input is useful test evidence, not an installed product or real-person data.

| ID | Meaning / recommendation | Ideas for MuseBoard | Finished work / evidence | Rough progress | Remaining work / finish evidence |
| --- | --- | --- | --- | --- | --- |
| C01 | One app-owned hub receives deterministic typed four-channel EEG, battery and status; 10 frames/s within existing source ceiling | Clear channel legend; known-signal troubleshooting view; onboarding without a headband | Reviewed proposal only | Not started | Freeze sources/pins/storage and compare emitted versus consumed sequences/values on both clients |
| C02 | Real NiceGUI chart applies four series and acknowledges actual batch/sequence | Stacked waveform view; pause inspection; visible stale-data state | Earlier label/lifecycle prototype is not this chart proof | Not started | Render/value positive and suppressed-render negative; freeze source and verify clock-only stale state |
| C03 | Actual local Lichtblick consumes standard protocol/schema and plots numeric paths | Configurable plots; decoded-field inspector; battery/status panels | Assets/pins documented; meaningful telemetry interoperability not accepted | Not started | Verify Plot/Messages/Gauge/State Transitions, units/exact integers, zero versus absent and console/network errors |
| C04 | Import/export/reopen layout and keep gap/generation transitions honest | Saved investigation layouts; clear reconnect boundaries; repeatable screen setup | Proposal only | Not started | Real-client layout reopen, pause gap and old-generation clearing; retain fixture/framework identities separately |
| C05 | Wrong value, missing chart application and invalid protocol requests must fail | Trustworthy ready indicator; useful failure explanations; reliable regression testing | Prior accepted fail-closed logic is a reusable reference, not automatically integrated | Not started | Test the adaptation before runtime; retain actual launch evidence, original predicates and separate negative meta verdict |
| C06 | One client of each type runs concurrently; a failed consumer does not stall its sibling | Inspect in two windows; keep capture independent of a closed tab; show view-specific drops | Focused prior cleanup only | Not started | Joint progress, bounded independent failure and real release counts; no larger-profile qualification inferred |

## 2. Expanded compatibility and resource evaluation

Use these individually trackable cases rather than a single “compatibility done”
checkbox. Keep small compatibility evidence separate from sustained/load evidence.

| ID | Meaning / recommended implementation | Ideas for MuseBoard | Finished work / evidence | Rough progress | Remaining work / finish evidence |
| --- | --- | --- | --- | --- | --- |
| Q01 | Reuse pinned dependency lock/assets and verify target OS/browser | Reproducible setup; clearer unsupported-runtime message; predictable upgrades | Existing isolated environment provisioned; no Windows acceptance | Partial preparation | Record actual target identities/asset hashes and verify startup; no silent upgrade |
| Q02 | Verify initial connect, close/reload/reconnect, pending draw and root shutdown | Tabs can close safely; clear reconnect state; no duplicated listeners | F05–F07 focused outcomes accepted; F08/F09 evidence accepted | Focused subset verified | Preserve those cases; extend only for new chart/bridge behavior without reopening accepted work |
| Q03 | Repeat app factories and the required 100-cycle client churn | Reliable day-to-day reopening; fewer restart requirements; confidence in long sessions | Full case not executed | Not started | Equivalent checkpoints, task/handle/raw-reference counts, retained growth and error evidence |
| Q04 | Count/reserve first-party model/FIFO/in-flight bytes and task slots | Bounded chart history; explicit “view dropped samples”; stable multi-window use | Contract ledger specified, not measured new consumers | Design | Implement reviewed reservations; saturate models and show actual enforcement at each bound |
| Q05 | Observe public NiceGUI/Socket.IO/ASGI/parser copies and ingress behavior | Visible unhealthy-client state; controlled rejection of oversized traffic; stable sibling pages | Framework peak/layer targets remain unproved | Not started | Measure layer-specific retention/peak and declared fragmented/coalesced/oversize cases; unknown required bounds stop qualification |
| Q06 | Measure warm heap, RSS, saturated tail growth and cold imports separately | Understand ordinary laptop needs; distinguish startup cost from leaks; compare machines honestly | Slow-host caveat and fixed gates recorded | Not started | Same-source paired trials and distributions; no threshold tuning or representative-CPU claim from this host |
| Q07 | Verify four admitted clients/fifth rejection and slow/failing subscribers | Multiple inspection windows; predictable capacity message; independent per-view gaps | Small one-plus-one case only proposed | Not started | Full quota/adverse profile, no starvation, no extra acquisition owner and bounded cleanup |
| Q08 | Compare identical scheduled inputs through real acquisition/persistence | Prove pages do not lose recordings; distinguish source loss from view drops; useful capture health summary | DOE-93 foundation qualification remains deferred; DOE-91 A13 still open | Not started for DOE-91 | Required nominal trials, exact count/digest parity and latency; under-capacity baseline is inconclusive |
| Q09 | Protect existing React/Visualization traffic on unchanged listener settings | Keep familiar screens working; new pages remain optional; clean disable path | No new shared-listener regression trial | Not started | All flag/viz combinations, legitimate main-client traffic and original assertions; no paused-code repair under this task |
| Q10 | Resolve native Windows supervision before relocating tests | Faster test runner; Mac remains device-validation station; host-comparison receipts | Platform-specific Mac supervisor known; no Windows pilot | **Required Windows readiness** | Complete W04–W07, preserve limits and actual role/descendant identity; WSL is a separately directed fallback, not Windows acceptance |

## 3. Integration, simple people selection and data handling

This is not a new authentication project. Keep existing recording integrity,
explicit device commands and raw-debug opt-in behavior while making the normal
workflow simple. New person attribution is designed in its own document first.

| ID | Meaning / recommended implementation | Ideas for MuseBoard | Finished work / evidence | Rough progress | Remaining work / finish evidence |
| --- | --- | --- | --- | --- | --- |
| I01 | Default-off page/bridge wiring using existing app lifecycle and one acquisition owner | Open both tools from MuseBoard; consistent connection header; easy disable | Assembly design reviewed; no new routes integrated | Design | Implement bounded reviewed wiring; prove all flags and lifecycle order |
| I02 | Guided NiceGUI inspection with waveform, status and decoded metadata | “Connect and inspect” screen; expandable technical detail; named view presets | Isolated prototypes only | Design | Turn C evidence into reviewed product components; evaluate actual screenshots and tasks with user |
| I03 | Local Lichtblick launch/layout using the same data owner | Deep plots beside guided UI; reusable investigation layouts; compare stream timing | Layout/client workflow unproved | Design | Prove real client first, then optional integration; no cloud service or archived SDK adoption |
| I04 | Dropdown plus Add person, stable person identity and recording binding | Filter recordings by person; show owner on session cards; avoid mixed participant exports | User requested concept; current Capture has no person field | Design required | Review PEOPLE-AND-RECORDING-ATTRIBUTION before schema/UI work; do not label this implemented |
| I05 | Pin the selected person for a recording and make changes explicit | Persistent “Recording for…” banner; next-session person switch; visible attribution correction history | Proposed | Not started | Test selection changes, reload, duplicate names and interrupted sessions; preserve raw bytes and existing marker history |
| I06 | Use existing acknowledged device/capture operations without an accounts/roles UI | Clear start/stop state; applied/error acknowledgment; avoid accidental duplicate recording | Existing service operations precede these pages | Design | New page actions reconcile against authoritative backend state; no automatic acquisition on page open |
| I07 | Keep original source/unknown/gap/stale/unit distinctions visible | Meaningful zero battery; honest lost-signal message; distinguish disconnected from finalized | Foundation preserves relevant data; new display not built | Design | Project and render all required source fields/states; do not infer physical validation |
| I08 | Preserve local storage and existing explicit raw-debug opt-in; scope display preferences | Simple everyday UI; advanced raw inspector stays deliberate; layouts do not contain samples | Existing contracts preserved | Design | Verify queued-data revocation and data-free layout/preference serialization; no new login/RBAC feature |
| I09 | Evaluate screenshots with concrete proposed defaults | Four stacked EEG traces; compact status strip; person/session panel | Ideas only | Not started | Implement reviewed screen, show alternatives and recommend defaults; user gives workflow feedback rather than choosing libraries |

## 4. Export and replay

| ID | Meaning / recommended implementation | Ideas for MuseBoard | Finished work / evidence | Rough progress | Remaining work / finish evidence |
| --- | --- | --- | --- | --- | --- |
| E01 | Preserve existing capture/CSV/marker/v1-review behavior | Keep familiar downloads; stable old recordings; confidence in upgrades | Existing foundation capability, not requalified here | Existing capability; regression check pending | Byte/value/history regressions on disposable synthetic captures |
| E02 | Bind selected immutable saved report to exact source and marker snapshots | Reopen the analysis actually computed; explain later marker edits; reproducible exports | Detailed F03 design resolved | Design | Verify content/source hashes and saved/current marker separation; no silent recomputation |
| E03 | Stream typed rows with finite/nondecreasing clocks and deterministic ties | Consistent cross-stream timeline; readable gaps; reproducible analyses | Detailed F04 design resolved | Design | Reject malformed/order-changing data without source rewrites or false complete outputs |
| E04 | Add bounded MCAP beside CSV, retaining canonical originals | One replay file for Lichtblick; share a deliberately exported session; keep CSV for other tools | Candidate MCAP pin recorded; converter not implemented | Design | Reviewed file-only worker, caps/private output/atomic publication and independent reader |
| E05 | Open/seek/reopen the actual generated recording in pinned Lichtblick | Review earlier activity ranges; compare notes with signals; revisit a saved layout | No actual exported-file client acceptance | Not started | Compare counts/values/units/markers/clocks both ways in time; writer-only roundtrip insufficient |
| E06 | Carry person binding into manifests/derived exports without rewriting originals | Per-person session bundles; prevent ambiguous files; optional pseudonymous sharing later | New person binding proposed | Design required | Add to reviewed attribution/export contract; retain unknown legacy owner and distinct session identities |

## 5–6. Software and real-headband acceptance

| ID | Meaning / recommended implementation | Ideas for MuseBoard | Finished work / evidence | Rough progress | Remaining work / finish evidence |
| --- | --- | --- | --- | --- | --- |
| S01 | Full source/model/privacy/protocol tests and original quality/build/browser checks | Confidence that a complete workflow works; meaningful failure messages; preserved familiar UI | Historical suites and focused corrections exist; no final DOE-91 suite | Full gate open | Run only appropriate reviewed stages; preserve skips/failures and coverage gates |
| S02 | Independent reviewer checks actual changed snapshot and evidence | Trustworthy completion report; no self-certification; reproducible run instructions | Manual workflow in use; accepted correction complete | Ongoing review process | Review each new implemented slice; do not create corrective cycles solely to acknowledge accepted work |
| S03 | Documentation/capability/run/disable/source accounting and progress ledger | Usable setup guide; clear “what works”; understandable screen feedback | New ledger created in this documentation pass | Documentation established; A18 open | Update rows on each implementation pass; final guide must match delivered software |
| L01 | Short authorized real-MS-03 session reaches both pages with one owner | See your real EEG; verify both views agree; confirm normal controls | Earlier foundation live evidence only | Awaiting software and hardware window | Identify available device/session and record actual outcomes without interpreting activity |
| L02 | Required sustained/disconnect/reconnect/finalization checks | Dependable recording sessions; recover with explicit state; honest missing-data report | DOE-92/N17/finalization obligations open | Not started for new surfaces | Separate physical window and evidence; synthetic results do not replace it |
| L03 | Physical timing/units/contact/counter/firmware duties | Better-supported analysis; accurate uncertainty labels; no fabricated good-contact status | False/unvalidated flags retained | Open separate obligations | Follow DOE-92/N13/N14/Stage3B duties; report remaining limitations individually |
| L04 | Final independent closeout after all required evidence or explicit scope decisions | Clear delivered feature list; remaining obligations not lost; no misleading “all done” | DOE-91 remains open | Not started | Full A01–A18 accounting; issue changes/commits/pushes only when later authorized |

## Reporting instruction for every following AI

Before a handoff snippet, explain what can actually be opened/used, what advanced
(product/design/prototype/checking), and what remains. End substantive responses
with concrete work left, next actor and current authority. Instruct the following
AI to do the same and update these rows. Recommend technical defaults; ask the
user only for a real preference, target-machine detail or physical test window
that cannot be determined from the project. Never use review cycles as progress.
