# DOE-96 — reviewer feedback log

## Standing instructions

- Repository: `/Users/joshc/develop/museboard-doe-83`.
- Feature packet: `docs/plans/2026-12-16--doe-96-visualizer-eeg-input/`.
- Branch: `doe_96/fix_visualizer_eeg_source_binding_and_no_data_behavior`;
  main base `bc354947ecd180a38accee1c5334f146885d422a`.
- Goal: prove selected EEG drives the existing visualizers and determine their
  no-data behavior using recorded EEG with controlled delivery interruption.
- Sources: `plan.md`, `DISCUSSION.md`, `ISSUE.md`, current user decisions,
  repository instructions, and actual main-based source. Prior branch receipts
  are historical evidence, not proof of this branch's behavior.
- Reviewer/coordinator: Codex in the originating chat. Implementer/plan author:
  the other agent, default Antigravity. The user relays prompts between chats.
- Reviewer owns this file; implementer owns `IMPLEMENTER-RESPONSES.md` and
  currently authorized plan edits. Preserve history and unrelated changes.
- Skill: `docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md`.
  Use its `references/handoffs.md`. This packet's existing log family governs;
  do not introduce a second evaluator artifact family or automated orchestration.
- Timezone: America/Chicago; append ISO timestamps with numeric offset.
- Protected: original database, private recordings, markers, edit history,
  active sessions, unrelated worktrees, and default acquisition ownership.
- Current phase: plan refinement and independent review. No application, test,
  or harness code changes; no runtime tests, replay trials, service lifecycle
  operations, hardware, installs, commits, or pushes in Cycle 001.
- Only the reviewer resolves findings. Neither agent grants user approval.

## User decisions and authorization history

- **UD-01 — December 16, 2026:** Josh requested investigating continued
  visualization after Muse disconnect, checking recorded sessions, and text
  below any visualizer intentionally animating without EEG. This defines the
  outcome, not a proved cause or affected-renderer list.
- **UD-02 — December 16, 2026:** Josh required the exact branch above, based
  on main. Verified after fetching origin/main; no DOE-83-only commits carried.
- **UD-03 — December 16, 2026:** Josh proposed iterating visualizers with past
  recorded EEG, stopping delivery, and checking whether output stops. Historical
  real EEG and simulated delivery must be distinguished from generated EEG.
- **UD-04 — December 16, 2026:** Josh asked for a plan folder, discussion log,
  and plan.md, and stated he will review everything after discussion is finalized
  before code changes. That review gate remains open.
- **UD-05 — 2026-12-16T07:36:03-06:00:** Josh requested the two-agent skill and
  copyable prompts between this chat and the other agent. This authorizes starting
  the human-relayed planning/review loop. It does not expressly supersede UD-04.
  No autonomous workers are launched.

## 2026-12-16T07:36:03-06:00 — Cycle 001 — planning kickoff

**Verdict:** changes_requested for plan specificity; implementation approval pending.
**Next actor:** other agent as implementer/plan author, via human relay.
**Reviewed inputs:** current plan.md, DISCUSSION.md, main-based host and Butterchurn
source, Git HEAD/status, skill and handoff templates. No implementer submission yet.

| ID | Severity / blocking? | Disposition | Evidence / required outcome |
| --- | --- | --- | --- |
| F01 | Plan readiness / blocking | open | Phase 1 leaves the live-substitution/interruption seam undecided. Inspect actual replay/source/subscription boundaries and name the exact hook for stopping frames while host ticks continue. Explain what existing tooling supports, what needs an isolated harness, its proposed changed files and rollback. Do not implement it yet. |
| F02 | Plan readiness / blocking | open | Phase 2 lists useful scenarios but needs a concrete measurement and result contract. Define each pane's evidence of actual signal delivery/response, queue drain, no-data/terminal state, independent animation, and multi-input loss. Distinguish data progress from canvas repaint, retained images, and tick-driven animation. Propose a non-personal result table without claiming trials ran. |
| F03 | Plan readiness / blocking | open | Before review, make the investigation executable and bounded: identify the existing configuration/storage/server seams, safe isolated DB and recording strategy, prerequisites, diagnostic scope versus later fix scope, and exact unresolved behavior recommendations. Keep observed code paths distinct from hypotheses and all runtime/physical criteria unchecked. |

**Impact:** approving an underspecified interruption test could validate only
replay pause while missing a silently stalled live source. Motion alone can also
misclassify retained plots or an independent preset engine as fresh EEG.

**Required author work:** address F01–F03 with read-only source inspection and
documentation changes only. Update plan.md and append DISCUSSION.md. Recommend
defaults for genuine choices rather than repeatedly asking Josh routine questions.
Keep original requirements intact; add neither a new visualization product feature
nor a production transport. Distinguish a planned check from executed evidence.

**Verification:** Git HEAD is `bc354947ecd180a38accee1c5334f146885d422a` on the
requested branch. Source inspection found the pre-first-frame stale-duration
condition and Butterchurn pause/stale guards. No tests, browser, runtime replay,
hardware, or private signal reads were run for this cycle. Existing 14-test
receipt belongs to DOE-83 and does not validate the interruption matrix.

**Preservation:** packet was already untracked before kickoff. Do not discard
or misattribute those files as new application changes. Inspect source read-only;
do not open personal samples into model/tool output. Counts/presence are enough
for preparation; complete recording selection is future runtime work.

**Handoff:** exact copyable prompt is in `HANDOFFS.md`,
`2026-12-16T07:36:03-06:00 — Cycle 001 — reviewer to implementer`.
The implementer appends its actual response and returns a filled prompt asking
Codex for Cycle 002 independent plan review. Design readiness will be
`ready_for_user_implementation_approval`, not permission to begin coding.

## 2026-12-16T07:50:52-06:00 — Cycle 002 — independent plan refinement review

**Verdict:** changes_requested (documentation corrections only).
**Next actor:** implementer, via the copyable prompt below.
**Current authority:** UD-01–UD-05; source inspection and plan refinement.
Gate 1 diagnostic code/runtime and Gate 2 production fixes remain unapproved.

**Submission reviewed:** IMPLEMENTER-RESPONSES.md section
`2026-12-16T07:47:36-06:00 — Response to Cycle 001 — plan refinement (F01–F03)`;
plan.md SHA-256 `04e2701b7b93e38905a2b24f339136b9aec2fe6f28e1a386b5c5692613c360a3`;
corresponding DISCUSSION.md addition. HEAD remains main base
`bc354947ecd180a38accee1c5334f146885d422a` on the required branch.

| ID | Severity / blocking? | Reviewer disposition | Evidence and remaining correction |
| --- | --- | --- | --- |
| F01 | Plan readiness / blocking | partially_resolved | Actual adapter injection, source topic, replay-control limitations, and isolated harness files are now identified. The proposed topic gate and injected terminal controls still need an ordering/suppression contract: plan.md:230–244 and C7 propose emitting end/error but do not stop subsequent producer data. `StreamTopic.publish()` (event_bus.py:325–337) marks the topic ready on the very next DataEnvelope and forwards it to subscribers and transform callbacks. A one-off injected terminal event can be immediately overwritten by continuing replay, so it cannot prove sustained terminal behavior. Define the gate boundary, dropped-vs-buffered data, explicit terminal latch, pass-through control events, and restart/epoch semantics; preserve natural EOF propagation through transforms rather than injecting derived EOF to manufacture success. |
| F02 | Plan readiness / blocking | partially_resolved | The six-pane criteria, C1–C9, pixel-vs-signal distinction, and result schema substantially improve coverage. However plan.md:345–354 and :396 incorrectly convert four queued input jobs plus one running job into a limit of five emitted frames and reset observation time after drain. `BoundedProcessorRunner._on_complete()` (worker_pool.py:409–418) publishes one DataEnvelope for EACH output dictionary entry; DualDelta returns multiple outputs (delta.py:907–910, plus the paired-output path). Live-ingest and subscriber queues also exist outside the DSP mailbox. Define per-stage/per-output counters, remove the blanket <=5-output-frame rule, and use distinct source-stop, last-slot-arrival, terminal-arrival, and acquisition-timeout timestamps. Do not let post-drain re-zeroing move the nominal 10-second silent-loss observation beyond the 15-second acquisition timeout. |
| F03 | Plan readiness / blocking | resolved for planning scope | Read-only backup of original SQLite, writable isolated diagnostic copy, sibling DB/recordings layout, original-storage protection, dedicated loopback ports with occupancy checks, runtime prerequisites, rollback, and investigation-vs-fix scope are concrete enough for this planning requirement. Source independently confirms custom database path handling (service.py:163–179), startup capture recovery (capture/manager.py:40–51), and adapter injection (app.py:27–61). This is design acceptance only; recording usability, free ports, actual trials and all physical acceptance remain unverified. |

### Required corrections and proving checks

**F01 — make controlled interruption deterministic.** State where the diagnostic
gate intercepts production topic publication, whether held data is dropped or
buffered, which envelope types can pass, and how each trial resets its state.
For C7, define an ordered cutoff/terminal operation that prevents later same-trial
data from undoing the end/error. For C6, preserve the intended silent condition:
no injected pause/end/error before the separately identified natural timeout.
Natural C5 EOF must still traverse the real transform path; injecting status at
a derived output is a different case, not evidence of upstream EOF propagation.
The wrapper remains instance-local and opt-in, and renderer/host ticks remain
untouched. These are design contracts to document, not code to write now.

**F02 — measure the right events and clocks.** Treat `4 queued + 1 in-flight`
as an input-job capacity per processor, not a transport/output-frame bound.
Account for multiple outputs, chained/shared transforms, live ingestion, and
subscriber delivery; for partial-loss C9, continuing sibling outputs are not
automatically a draining backlog. Record attempted vs forwarded source data and
browser-received counts by output/slot, with a bounded definition of quiescence
and a timeout/inconclusive result if it cannot be established. A final adapter
yield is not proof of browser receipt: `offer_live_eeg()` enqueues work and a
separate consumer publishes it (event_bus.py:462–480, :515–548).

Keep all timestamps monotonic with explicit origins. Schedule silent-loss checks
against source silence and separately report each delivery slot's last-arrival
age, the shared host's last-arrival age where relevant, and the eventual terminal
event. If queues delay the measured silent interval past the automatic timeout,
record that interval as inconclusive rather than passing it as a silent case.
Replace every <=5-output-frame assertion in tables, schema, and narrative.

**Minor command correction (nonblocking, while editing F01/F02):** plan.md:295
uses `/Users/joshc/.nvm/versions/node/24.21.0/bin`; the installed pinned directory
and prior successful command use `/Users/joshc/.nvm/versions/node/v24.21.0/bin`.
Correct the runnable example or use the existing nvm selection procedure.

### Independent verification and preservation

- Read-only source inspection verified: main-based host pre-first-frame handling,
  bridge pause handling, pane-wide freshness, adapter injection and 15-second
  event timeout, live queue/topic fanout, replay pacing/EOF paths, worker output
  fanout, Welch EOF hook absence, DualDelta outputs, renderer mechanics, storage
  derivation, and capture startup recovery. These establish code structure,
  not a runtime reproduction of Josh's report.
- Git HEAD/status and tracked diff inspection: required branch at `bc354947...`;
  no tracked application/test/harness changes; the packet remains untracked.
- Independent Markdown link validation across all seven packet documents:
  zero missing local targets. Runtime manifests inspected for pinned versions.
- No tests, builds, server lifecycle actions, runtime trials, hardware, private
  samples, installs, Linear mutations, commits, or pushes were performed.
- Recorded packet hashes and reviewer-log prefix length/hash before this append.
  Reviewer edits are restricted to appending this Cycle 002 entry. Earlier
  feedback and implementer-owned plan/discussion/response content are preserved.

**Usable state:** this remains a documentation-only plan over the existing
main-based app; the actual per-pane diagnostic matrix has not run. The proposed
diagnostic harness is not implemented. F03 is accepted for plan readiness;
F01/F02 need the concrete corrections above. Production behavior is unmodified.

**User decisions:** no new decision is needed to correct these technical plan
errors. Keep the five recommended defaults as proposals; do not ask Josh to
choose harness internals. After this narrow correction and independent recheck,
present the coherent Gate 1 investigation scope for Josh's existing review gate.
Do not claim `ready_for_user_implementation_approval` yet.

### Copyable implementer handoff — Cycle 002 corrections

```text
Continue DOE-96 as implementer/plan author in /Users/joshc/develop/museboard-doe-83.
Packet: /Users/joshc/develop/museboard-doe-83/docs/plans/2026-12-16--doe-96-visualizer-eeg-input/
Branch: doe_96/fix_visualizer_eeg_source_binding_and_no_data_behavior

Read repository AGENTS.md; the workflow skill at /Users/joshc/develop/museboard-doe-83/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md and its references/handoffs.md; current packet files; your response at 2026-12-16T07:47:36-06:00; and the exact REVIEW-FEEDBACK.md entry “2026-12-16T07:50:52-06:00 — Cycle 002 — independent plan refinement review.”

Verdict: changes_requested. F03 resolved for planning scope. F01 and F02 partially_resolved; correct only the remaining plan contracts.

F01: Define instance-local topic gate ordering, dropped-vs-buffered samples, envelope pass-through, terminal latching that prevents subsequent data undoing injected end/error, and trial restart/epoch behavior. Preserve the real upstream-to-transform EOF path for C5; distinguish direct derived-state injection. Silent C6 must remain free of pause/terminal controls until its separately recorded automatic timeout. Keep host rendering alive.

F02: Replace the blanket <=5 emitted-frame assumption with per-processor input-job capacity and measured per-output/slot counts, including transport/live queues and partial-input cases. Distinguish source-stop, last upstream delivery, last browser/slot arrival, terminal arrival, and acquisition timeout timestamps. Specify bounded quiescence and inconclusive outcomes; never re-zero after drain and accidentally count post-timeout terminal behavior as a 10-second silent-loss check. Update narrative, table and result schema consistently.

Also correct the Node path example to /Users/joshc/.nvm/versions/node/v24.21.0/bin or the existing nvm selection procedure. Do not expand the product or implement the harness.

Authority remains UD-01–UD-05: read-only source inspection and documentation refinement only. No application/test/harness code, tests/builds, runtime replay, server starts/stops, private sample reads, hardware, installs, Linear edits, commits, or pushes. Preserve REVIEW-FEEDBACK.md history and all private/unrelated state.

Update plan.md and append DISCUSSION.md and a timestamped response to Cycle 002 in IMPLEMENTER-RESPONSES.md. Give per-ID dispositions for F01/F02 and carry F03 as reviewer-resolved. Validate local links, source consistency, and zero tracked code changes. Keep all runtime acceptance unchecked and approval gates pending. End with a filled copyable return prompt naming your exact response section and requesting Codex's independent Cycle 003 review and next handoff.
```

## 2026-12-16T08:00:32-06:00 — User clarification addendum to Cycle 002 (UD-06)

No new review cycle or implementer submission is implied by this addendum.

**UD-06 (user instruction in this chat):** visualizers are expected to react to
EEG; missing EEG must produce very obvious inertness/inactivity. Verify both
input influence and same-session pattern repeatability after reopening/restarting,
with explicit per-visualizer consideration of random effects and seeds if
available. Add individual notes and hashtag TODOs covering app clarity and tests.

The reviewer recorded the user instruction in VISUALIZER-NOTES.md, with an APP
and TEST #TODO for every existing pane, and appended DISCUSSION.md. These are
requirements/planning artifacts, not implemented UI or executed checks.

Source inspection: Butterchurn config.ts:65–78 declares `supportsSeed: false`,
unseeded randomness, and an FPS-estimated clock; config.ts:168–173 already has a
randomness caveat. The common no-seed flag in scientific renderers is not proof
of randomness. Do not claim that current Butterchurn supports a seed or that
same-input pixel equality is guaranteed. Verify EEG-to-engine binding and input
response separately from random/time-driven imagery, documenting any inability
to establish repeatable patterns. Adding seed controls or replacing the engine
is not implicitly approved by this clarification.

**Next action for implementer:** continue the existing Cycle 002 F01/F02
documentation corrections (F03 remains resolved); also integrate UD-06 and
VISUALIZER-NOTES.md into plan.md goals, same-data restart scenario, per-pane
measurements, result schema, acceptance, and outstanding #TODOs. Preserve the
notes; note deterministic components, seeds/support, initial state/timeline,
comparison tolerances, changed-input contrasts, and obvious post-cutoff
inactivity. A text disclaimer alone does not meet the inactivity requirement.
Keep random-effect exceptions conditional and explicit, without declaring an
unverified renderer non-data-driven. Return one response to Cycle 002 addressing
both its findings and UD-06, then request Cycle 003 review. Design-only authority
and pending user review gates remain unchanged.

## 2026-12-16T08:07:55-06:00 — User scope correction addendum (UD-07)

Josh explicitly requested that unresolved visualization-understanding questions
be captured in a separate issue as out-of-scope research, not assumed solved
within DOE-96. This supersedes the previous addendum's direction to integrate
comprehensive repeatability, random/time-effect, seed, and detailed application/
testing research as DOE-96 acceptance requirements.

**Implementer direction:** preserve the six per-visualizer research notes and
#TODOs, but classify them as unresolved follow-up research. Reconcile plan.md
and any pending response accordingly. DOE-96 retains obvious inactivity and
basic selected-source/binding verification. Do not claim exact repeatability,
seed support, or detailed engine mappings solved. Creating/linking the separate
research issue remains an open action recorded in Linear; no new issue was
created by this update. Existing F01/F02 corrections, F03 disposition, and
code/runtime review boundaries remain unchanged. No new numbered review cycle
or code approval is implied by this user clarification.

## 2026-12-16T08:12:43-06:00 — Cycle 003 — cutoff corrections and latest scope review

**Verdict:** changes_requested for UD-07 scope reconciliation only.
**Next actor:** implementer/plan author via human relay.
**Authority:** documentation refinement and read-only source inspection. User
review remains pending before diagnostic code/runtime or production fixes.

**Submission reviewed:** IMPLEMENTER-RESPONSES.md section
`2026-12-16T08:09:44-06:00 — Response to Cycle 002 — plan corrections (F01, F02, UD-06)`;
current plan.md SHA-256
`51254488513e9c4e7120644533b92ac8092b86ccb720b0e747064ebe15e0d149`;
Cycle 002, UD-06, and the later UD-07 scope correction. The pasted handoff's
UD-01–UD-06 authority list is stale: the actual user's latest scope correction
and durable UD-07 entry govern. It is not an instruction to undo UD-07.

| ID / decision | Severity / blocking? | Reviewer disposition | Evidence / outcome |
| --- | --- | --- | --- |
| F01 | Prior plan blocker | resolved for planning | plan.md:300–358 defines instance-local interception before topic state/fanout; silent data drops without buffering; terminal cutoff/latching before emission; same-epoch producer suppression; reset/higher-epoch rules; and C5 natural EOF vs C7a upstream cutoff vs C7b direct-derived isolation. This addresses the sustained-terminal and propagation-test gaps. No harness or actual terminal response is validated by this disposition. |
| F02 | Prior plan blocker | resolved for planning | plan.md:457–520 replaces the five-output-frame assumption with per-processor input-job capacity, multiple output fanout and external queues; defines per-stage/per-output/browser-slot counts and separate source-stop, last-arrival, terminal and timeout coordinates; proposes bounded quiescence and explicit inconclusive outcomes. Checkpoints no longer re-zero after drain. Node path corrected. These are planned measurements, not executed evidence. |
| F03 | Previously resolved | resolved, carried forward | The isolated-storage and bounded diagnostic setup remains materially intact. No recording usability, free ports, browser delivery, hardware result or runtime acceptance is inferred. |
| UD-06 | User requirement, narrowed by UD-07 | inactivity/basic-binding portion retained; research portion superseded | Obvious inactivity and basic source/binding verification remain DOE-96 scope. Comprehensive repeatability, seeds, randomness/time effects, deeper input-to-effect interpretation and broader application/test explanation research remain unresolved follow-up work under UD-07. |
| F04 | Scope / blocking plan readiness | open | plan.md:10–13 limits current authority to UD-01–UD-06 and contains no UD-07 text. Its goals (:21–54), Gate 1 (:69), repeatability matrix (:533–542), C10 (:558), result schema (:574–578), Phase 3 (:606–608), Phase 4 (:620–634), and acceptance (:667–670, :682–683) still require research/repeatability and all 12 mixed research TODOs to be resolved within DOE-96. This contradicts UD-07 in this log, DISCUSSION.md:163 onward, and VISUALIZER-NOTES.md's leading scope correction. |

### F04 — required narrow documentation correction

1. Restore UD-07 as the latest scope authority in plan.md and reconcile the
   whole active plan, not just a disclaimer at its top. Preserve historical
   submissions and reviewer entries as history.
2. Keep DOE-96's six-pane inactivity matrix, basic source/binding verification,
   obvious inertness when input is unavailable, replay/live-substitute source-loss
   checks, F01/F02 contracts, privacy, and existing review boundary.
3. Remove comprehensive same-input visual/numerical repeatability, seed-support
   research, deterministic/random component characterization, detailed engine
   interpretation, and their broader app/test explanations from DOE-96's active
   goals, diagnostic workload, fix scope, result requirements and acceptance.
   Preserve those proposals as explicitly unresolved research notes for a
   separate issue; do not erase them or mark them solved. Do not require C10a
   repeatability as proof of the basic binding check. A simple input contrast
   may remain where needed for that check, without an engine-research campaign.
4. Split mixed per-visualizer #TODO content: the inactivity-specific portion may
   remain in scope, while the research-specific portion stays open and is
   assigned to follow-up capture. The blanket requirement that all 12 TODOs be
   resolved by DOE-96 must go.
5. Keep a concrete unchecked create/link-research-issue action, a proposed title
   and concise candidate scope in the packet. No follow-up issue has been
   created by the review; do not invent an ID, closure, seed capability or
   research approval. Actual creation can follow the user's instruction; this
   correction pass remains documentation-only with no Linear mutation.
6. Reconcile README/plan/notes links and append the author response referencing
   UD-07. Do not require Josh to reconfirm earlier superseded research choices
   as a prerequisite to the inactivity plan. Keep the Gate 1/Gate 2 proposal
   scoped to the current defect and its diagnostic needs.

**Proving checks:** independently compare the active goals, scenario matrix,
result schema, Phases 3/4, TODO grouping, acceptance and defaults against UD-07.
Research remains visible/unresolved outside the active execution and completion
criteria. Validate local links and preservation of all prior review/response
history. F01–F03 do not need another redesign or unrelated checks.

### Independent inspection and evidence limits

- Git HEAD is `bc354947ecd180a38accee1c5334f146885d422a` on
  `doe_96/fix_visualizer_eeg_source_binding_and_no_data_behavior`.
  Tracked Git diff is empty; only the untracked packet exists.
- Source inspected read-only: StreamTopic publication and callback order
  (event_bus.py:300–337), live queue boundaries, processor mailbox constants
  and per-output fanout (worker_pool.py:409–418), replay EOF/epoch paths
  (sources.py), acquisition timeout/deadline handling (service.py:492–514),
  custom-database recording path (service.py:163–179), and frontend
  stream-manager ended/ready delivery handling. No executable experiment ran.
- All eight packet documents' local Markdown targets resolve. A static scan
  found no remaining <=5 output-frame assertions in plan.md. Direct source and
  document inspection, not link existence alone, informed the dispositions.
- Recorded packet file hashes and reviewer-log prefix before this append;
  only REVIEW-FEEDBACK.md is written by this review. Prior reviewer history,
  implementer files, VISUALIZER-NOTES.md and private recordings are preserved.
- No application/test/harness edits, tests/builds, runtime trials, services,
  hardware, private EEG reads, installs, Linear updates, commits, or pushes.

**Usable state:** source-only existing app; no per-pane interruption trials have
run and no diagnostic harness is implemented. The cutoff and measurement designs
are accepted for planning, but current scope conflicts prevent
`ready_for_user_implementation_approval`. Remaining work is F04 documentation
reconciliation, independent recheck, then Josh's review of the narrowed plan.

### Copyable implementer handoff — Cycle 003 scope reconciliation

```text
Continue DOE-96 as implementer/plan author in /Users/joshc/develop/museboard-doe-83.
Packet: /Users/joshc/develop/museboard-doe-83/docs/plans/2026-12-16--doe-96-visualizer-eeg-input/
Branch: doe_96/fix_visualizer_eeg_source_binding_and_no_data_behavior

Read repository AGENTS.md, the human-relayed-feature-review-alpha skill at /Users/joshc/develop/museboard-doe-83/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md and references/handoffs.md, the actual latest packet, your 2026-12-16T08:09:44-06:00 response, UD-07 at 2026-12-16T08:07:55-06:00, and REVIEW-FEEDBACK.md entry “2026-12-16T08:12:43-06:00 — Cycle 003 — cutoff corrections and latest scope review.”

F01/F02 are now reviewer-resolved for planning; F03 remains resolved. Do not redesign them. F04 is the sole plan-readiness blocker: the submitted plan omitted UD-07 and reintroduced out-of-scope research through C10, goals, result schema, Phase 3/4 work and the all-12-TODO completion requirement.

Follow the six F04 correction steps in Cycle 003. Keep obvious inactivity and basic source/binding verification in DOE-96. Preserve comprehensive repeatability, randomness/time effects, seed support, detailed visualization understanding and broader app/test explanations as explicitly unresolved research for a separate issue. Remove them from DOE-96 execution/acceptance; split mixed inactivity/research TODOs. Preserve the research notes and an unchecked create/link-follow-up action with a proposed research title/scope, without inventing an issue ID or marking research solved.

Authority remains documentation refinement and read-only source inspection only. No application/test/harness code, tests/builds, runtime trials, server lifecycle actions, private sample reads, hardware, installs, Linear edits, commits, or pushes. Preserve REVIEW-FEEDBACK.md, prior response history, private data and unrelated worktrees. No new user decision is needed to apply the already binding UD-07 boundary.

Validate the active goals/matrix/schema/Phases 3–4/TODOs/acceptance/defaults against UD-07, Markdown links, and zero tracked code changes. Update plan.md and append DISCUSSION.md plus a timestamped response to Cycle 003 in IMPLEMENTER-RESPONSES.md addressing F04 and carrying F01–F03 as reviewer-resolved. Keep runtime criteria unchecked and approval gates pending.

End with a filled copyable return prompt naming your exact response section and requesting Codex's independent Cycle 004 scope recheck and next handoff. If consistent, request ready_for_user_implementation_approval for the narrowed investigation plan, not permission to start coding.
```

## 2026-12-16T08:17:57-06:00 — UD-08 execution authorization addendum

Josh clarified in the originating chat that his intent is execution of the plan
between the two agents and requested an updated execution prompt. This is user
authorization for diagnostic code, isolated recorded-data trials, in-scope defect
fixes, tests and verification. It supersedes the earlier planning-only boundary
and pending Gate 1/Gate 2 approvals for narrowed DOE-96 execution. UD-07 remains
binding; comprehensive visualization research is not authorized by this scope.

Primary work order: EXECUTION-WORK-ORDER.md. The implementer reconciles F04 and
stale approval prose as its first execution step, then proceeds with actual code
and diagnostics without another planning handoff. F01–F03 remain resolved for
planning. F04 is not declared resolved until the author changes are reviewed.

Next actor: implementer for coding/execution. Codex remains independent reviewer
and has not launched workers or implemented the feature. The author returns
actual implementation/test/recorded-data evidence for Cycle 004 independent
review, not another request for permission to begin. Preserve reviewer history,
unrelated work and private originals; no commits/pushes, hardware, installs or
deployment are added by this authorization.

## 2026-12-16T09:45:13-06:00 — Cycle 004 — independent execution and regression review

**Verdict:** changes_requested; implemented work partially verified, not accepted
for DOE-96 completion. **Next actor:** implementer for authorized corrective code,
tests and diagnostic reruns under UD-08. No new planning/approval loop is needed.
UD-07 research remains out of scope and unresolved in DOE-102.

**Submission:** IMPLEMENTER-RESPONSES.md section
`2026-12-16T09:38:22-06:00 — Cycle 004 — implementer execution & verification response (UD-08)`;
current dirty working tree at main base `bc354947...` on the requested branch.
Reviewed actual source/test/harness changes, recorded matrices' technical fields,
plan/discussion/work-order scope, and Linear DOE-102 readback. Captured hashes of
38 submission files plus reviewer-log prefix before checks.

| ID | Severity / blocking? | Reviewer disposition | Evidence / required outcome |
| --- | --- | --- | --- |
| F01 | Prior plan finding | resolved, carried forward | Instance-local gate design exists in the opt-in harness; gate tests independently pass. Actual diagnostic target-selection/evidence problems are F08, not a reopened design debate. |
| F02 | Prior plan finding | resolved, carried forward | Per-output capacity/timing design remains accepted. F08 covers incomplete execution/receipts against that design. |
| F03 | Prior plan finding | resolved, carried forward | Explicit diagnostic DB/recordings isolation remains. Reviewer tests used synthetic temporary storage, not original personal DB/recordings. |
| F04 | Prior scope finding | resolved for scope reconciliation | Current plan narrows active work to C1–C9/basic binding and defers C10/research. DOE-102 exists in Backlog, is related to DOE-96, and explicitly preserves unresolved repeatability, randomness/time, seed and per-plugin research. This does not certify the implementation or research itself. |
| F05 | High / blocking correctness | open | `instance-freshness.ts:108–112, 128–146`: one pane-wide hasReceivedData enables the pane after any slot emits; a never-received required slot borrows the other slot's continually refreshed lastDataArrivalMs. Reviewer probe streams traceB for 12 seconds without any traceA: isInactive=false, staleSlots=[]. Missing first input is masked indefinitely. |
| F06 | High / blocking correctness | open | `butterchurn/renderer.ts:259–264` clears slotStates on every onBindingsChange, including idempotent metadata. The manager preserves its ended state for unchanged bindings but still calls the renderer; render():187–191 ignores tick.inactiveReason. Reviewer public-manager/actual-renderer probe: data -> EOF -> identical setBindings -> tick increments engine render count 1 to 2 while snapshot still reports ended/inactive. EOF animation can resume without new EEG. |
| F07 | Medium / blocking regression | open | `resolveTrackedDeliverySlots()` always treats traceA and traceB as continuously required. Under fixed_range_mean, valid cached A is intentionally reusable after A EOF (backend guard test passes and delta.py preserves it), but frontend findTrackedTerminalReason marks the whole pane ended even as B and spectralDelta keep arriving. The reviewer host-state probe reproduces this false-inactive state. Preserve valid fixed-reference behavior; do not equate intentional baseline completion with target signal loss. |
| F08 | High / blocking validation and closeout | open | The 36-row receipts are not the claimed all-pane interruption verification. Waveform/Spectrogram have C1/C3/C4/C5 only; Dual Delta adds C9 but has no C6. Row 32 C7a remains active because first-active-topic selection targets an earlier replay. run_browser_matrix.mjs records observations without asserting delivery prerequisites or case pass/fail and lacks the planned per-slot browser counters/clock validity. Correct target binding, fill relevant silent-loss coverage, and reconcile checked completion claims with actual outcomes. |

### F05 — per-required-input first-frame availability

Preserve the distinction between a slot that has never delivered and one with
fresh data. Do not use sibling arrival time to represent missing first input.
Keep required input availability truthful before and after the stale threshold,
including a required binding that is unavailable/null. Respect optional slots
and known static-reference policies. Add committed typed regressions where A
never starts and B continues, vice versa, and after a one-slot seek/rebind/reset.
Check both snapshot/banner state and any animated renderer's actual render calls.

### F06 — retain terminal freeze across metadata refresh

Preserve terminal state for unchanged bindings or make renderer freeze derive
from authoritative host activity, with explicit handling of genuine new binding,
new frames, seek/restart/loop-wrap and unpause. A metadata refresh alone must not
resume animation after EOF/error. Add a regression exercising the real manager
and Butterchurn renderer with a fake engine, then a browser scenario. Do not fix
it by globally preventing legitimate scientific redraws of labeled retained data.

### F07 — preserve valid fixed-range baseline operation

Make input activity policy aware of a confirmed reusable/cached fixed reference.
Label the reference as completed/static while keeping valid live/replay target
and derived comparison available. An insufficient/failed baseline must remain
unavailable, and genuine target loss must still produce inactivity. The reviewer
probe demonstrates the host-label defect, not a full browser/cache integration;
add that integration coverage using the backend's actual fixed_range_mean
contract and verify it beyond the existing backend-only EOF exception test.
This is preserving an existing capability, not UD-07 engine research.

### F08 — repair diagnostics and report real coverage

- Resolve current topics from the pane's effective leases/slot graph, never the
  first global active replay/transform topic. Correct Row 32 and both C9 loss
  directions; assert the selected current source actually forwards/receives
  data before interruption and the intended slot stops while siblings continue.
- Add recorded-EEG silent cutoff checks for Waveform, Spectrogram and Dual Delta,
  and the regressions from F05–F07 where appropriate. Report each source mode
  and supported scenario actually covered; preserve original receipts and mark
  invalid/missing cases rather than treating raw row count as a pass matrix.
- Collect the accepted per-stage/per-slot data/status counters and actual
  checkpoint arrival ages/terminal timing, or clearly identify an unavailable
  measurement and avoid the corresponding conclusion. A changing stage can
  include labels/preset motion; zero pixels can mean input never arrived.
- Enforce semantic assertions or an explicit pass/fail/inconclusive evaluator
  rather than exiting successfully merely because JSON was written. Unexpected
  errors must remain actionable; identify expected negative HTTP probes by
  route/status, not just aggregate console-error counts.
- Reconcile plan checkboxes and closeout language. DOE-102 correctly keeps
  research open, but its context currently says DOE-96 fixed all states; while
  these findings remain, describe that implementation as under review rather
  than independently accepted. Do not expand or execute deferred research.

### Independent checks and evidence

Reviewer receipt and executable reproductions live in ignored local storage:
`.artifacts/doe-96-review/cycle004/RESULTS.md` and
`.artifacts/doe-96-review/cycle004/freshness-probe.test.ts` (synthetic only).

1. Focused submitted frontend suites: **7 passed / 2 files**, exit 0.
   `PATH=/Users/joshc/.nvm/versions/node/v24.21.0/bin:$PATH ./node_modules/.bin/vitest run --root frontend src/visualization/doe96-inactivity-and-binding.test.tsx src/visualization/doe96-pane-ui.test.tsx`
2. Focused submitted Python EOF/gate suites: **7 passed**, exit 0, 3.43s;
   `uv run --no-sync pytest backend/tests/visualization/test_doe96_eof_propagation.py backend/tests/visualization/test_diag_topic_gate.py --no-cov`.
   No reviewer coverage percentage is claimed from this focused run.
3. Submitted synthetic browser regression: **1 passed**, exit 0, 11.9s;
   `UV_NO_SYNC=1 PATH=/Users/joshc/.nvm/versions/node/v24.21.0/bin:$PATH ./node_modules/.bin/playwright test e2e/visualization-inactivity.spec.ts`.
   Ports 8001/5174 were free beforehand and had no listeners afterward. Fixture
   database/recordings are temporary under ignored e2e storage. Despite its
   title mentioning EOF, the test ends with Pause assertions, not natural EOF.
4. Reviewer scratch probes: first **2 failed**, then **3 failed**, exit 1,
   after adding the actual manager/Butterchurn refresh case. These are deliberate
   desired-behavior assertions exposing F05–F07, not acceptance success.
   `PATH=/Users/joshc/.nvm/versions/node/v24.21.0/bin:$PATH ./node_modules/.bin/vitest run --config frontend/vite.config.ts .artifacts/doe-96-review/cycle004/freshness-probe.test.ts`
5. Static working-tree whitespace check passed. Source review and safe JSON
   inspection verified 36 pre and 36 post rows, their actual scenario subsets,
   and Row 32's active result. Reviewer did not rerun private recorded trials or
   read/output personal sample values, markers or screenshots.

jsdom canvas-context messages are a test-environment limitation; the renderer
call-count probe uses a fake engine and does not certify real WebGL pixels.
The implementer's full check/build/coverage/E2E totals are author-reported; they
were not rerun wholesale because focused checks and confirmed correctness
failures already determine this review. Four author-reported hardware skips and
all physical N13/N14/N17/N18 limits remain explicit. No physical Muse session was
started. No model calls, installs, deployment, commits or pushes occurred.

**Nonblocking maintenance note:** new test_doe96_eof_propagation.py imports helper
functions directly from another test module. CODE_STANDARDS.md rule 7 prefers
shared test support modules. Extract/reuse typed helpers while adding the
corrective tests, rather than coupling test modules further.

**Usable state:** visible inactivity cues and common EOF handling are implemented
and focused submitted checks pass; ordinary recorded replay paths have author
receipts. The specific first-input/terminal-refresh/fixed-baseline defects and
incomplete diagnostic cases above prevent full acceptance. Existing authorization
already permits their fixes; next actor is the implementer, then Codex for
Cycle 005 review. Research is captured/open in DOE-102. Preserve every prior
review/response entry and the user's original private data.

### Copyable implementer handoff — Cycle 004 corrective execution

```text
Continue DOE-96 implementation in /Users/joshc/develop/museboard-doe-83 on doe_96/fix_visualizer_eeg_source_binding_and_no_data_behavior.
Packet: /Users/joshc/develop/museboard-doe-83/docs/plans/2026-12-16--doe-96-visualizer-eeg-input/

Read repo AGENTS.md, the human-relayed-feature-review-alpha skill linked in README.md and its references/handoffs.md, EXECUTION-WORK-ORDER.md, your 2026-12-16T09:38:22-06:00 response, and REVIEW-FEEDBACK.md entry “2026-12-16T09:45:13-06:00 — Cycle 004 — independent execution and regression review.”

Verdict: changes_requested. F01–F04 remain resolved for their planning/scope requirements. Implement fixes/tests for F05–F08 under existing UD-08 authorization; do not ask again to code or return another planning-only pass.

F05: Required input that never sent its first frame is masked by fresh sibling arrivals. Correct per-required-slot availability, including post-reset/rebind cases, without making optional/static inputs false failures.
F06: After data -> EOF -> identical setBindings -> tick, actual Butterchurn engine renders again while host snapshot remains ended. Preserve terminal freeze across unchanged metadata and prove legitimate recovery still works.
F07: Fixed-range cached baseline A EOF falsely makes the whole comparison inactive while B/derived outputs continue. Preserve valid cached-reference behavior, signal insufficient baselines and true target loss, and add frontend/backend integration coverage.
F08: Repair recorded-data runner topic resolution, assert actual bound data progress and intended cutoff, fill missing silent-loss coverage for Waveform/Spectrogram/Dual Delta, rerun corrected Row 32 and both multi-input loss directions, and report per-slot counters/timing/pass/fail/inconclusive rather than JSON row count. Reconcile premature completion claims and keep failed/invalid receipts visible.

Reviewer synthetic reproductions and commands: .artifacts/doe-96-review/cycle004/RESULTS.md and freshness-probe.test.ts. Adapt them into meaningful typed committed regressions; the scratch probes intentionally fail and contain no personal EEG.

Preserve original recordings/database, active sessions, capture/marker history, default acquisition and replay contracts, private artifacts, and unrelated work. Keep repeatability/randomness/seeds/deeper visualization research open in DOE-102, not part of these fixes. No commits/pushes, hardware, installs or deployment.

Run applicable quality checks, focused regressions, browser verification and relevant corrected recorded-EEG diagnostics; update plan and evidence honestly. Preserve REVIEW-FEEDBACK.md history. Append a timestamped per-ID response to Cycle 004 in IMPLEMENTER-RESPONSES.md with actual files, commands/exits, diagnostic results and limitations. End with a filled return prompt requesting Codex's independent Cycle 005 implementation review and next handoff.
```

## 2026-12-16T13:04:08-06:00 — Cycle 005 — independent corrective implementation review

**Verdict: accepted** for the narrowed DOE-96 software inactivity/binding fix and
documented synthetic/recorded-browser evidence scope. **F05–F08 resolved.** No
further corrective coding requested. Physical hardware, precise timing/queue
instrumentation and DOE-102 research are explicitly outside this acceptance.

**Role update:** Josh reports that a separate Codex chat took over Antigravity's
implementation. This originating Codex chat remains independent reviewer.
Human-relayed transport is unchanged; no autonomous workers were launched.

**Submission:** CYCLE-005-REVIEW-PROMPT.md and IMPLEMENTER-RESPONSES.md section
`2026-12-16T12:01:19-06:00 — Response to Cycle 004 — corrective implementation takeover (F05–F08)`;
actual tracked/untracked source, tests, opt-in harness, current plan/discussion,
work order, diagnostic guide and sanitized v7 receipt. Branch is unchanged at
main base `bc354947...`, with uncommitted changes. Captured hashes for 44
submission files and reviewer-log prefix before checks.

| ID | Reviewer disposition | Evidence and outcome |
| --- | --- | --- |
| F01–F04 | resolved, carried forward for planning/scope | Previous design, storage and UD-07/08 scope dispositions remain intact. Research remains open in linked DOE-102. |
| F05 | resolved | Required slots now retain their own wait starts and arrivals. Both missing A/B directions, null required binding, optional Butterchurn right and slot reset pass typed regressions. Original never-A probe now reports inactive/partial_slot_loss and traceA stale after 12 seconds. Recorded F05 asserts zero A data and continued B delivery. |
| F06 | resolved | Butterchurn retains terminal states for unchanged stream/output/epoch bindings and honors authoritative tick.inactiveReason. Original manager/real-renderer/fake-engine EOF-refresh probe now stays at render count 1. Typed seek/new-data recovery passes. Independent browser test verifies natural EOF, Refresh Sources, and continued ended/inactive UI. |
| F07 | resolved | A valid fixed-range spectral result confirms cached A; only confirmed reusable A is exempt from ongoing samples. Pending/insufficient/flat references and target B loss remain inactive. Typed frontend and backend tests pass; independent browser integration shows A:cached (static), B:ready and no false inactive banner. Recorded F07 checks reference EOF, target/derived progress and target-stop inactivity. |
| F08 | resolved for functional evidence/closeout | Runner resolves current pane leases/upstream graph, checks actual data rather than status traffic, handles recreated topics/event-loop injection, rejects missing prerequisites/unknown targets, evaluates semantic assertions and unexpected errors, preserves failed receipts and sanitizes output. V7 covers corrected Row 32, missing scientific silent-loss cases and both C9 directions. Unavailable precision instrumentation is documented unimplemented rather than claimed proved. |

### Independent proving checks

Local reviewer receipt: `.artifacts/doe-96-review/cycle005/RESULTS.md` (ignored,
synthetic/technical evidence only). Used installed Node 24.21.0 and existing uv.

- Frontend corrective/inactivity/UI suites: **12 passed / 3 files**, exit 0.
  `PATH=/Users/joshc/.nvm/versions/node/v24.21.0/bin:$PATH ./node_modules/.bin/vitest run --root frontend src/visualization/doe96-corrective-f05-f07.test.tsx src/visualization/doe96-inactivity-and-binding.test.tsx src/visualization/doe96-pane-ui.test.tsx`
- Python EOF/gate suites: **13 passed**, exit 0, 6.86s, no coverage claim.
  `uv run --no-sync pytest backend/tests/visualization/test_doe96_eof_propagation.py backend/tests/visualization/test_diag_topic_gate.py --no-cov`
- Original Cycle 004 reviewer probes: **3 passed**, exit 0, formerly 3 failures.
  `PATH=/Users/joshc/.nvm/versions/node/v24.21.0/bin:$PATH ./node_modules/.bin/vitest run --config frontend/vite.config.ts .artifacts/doe-96-review/cycle004/freshness-probe.test.ts`
- Matrix helper checks: **5 passed**, standalone exit 0.
  `PATH=/Users/joshc/.nvm/versions/node/v24.21.0/bin:$PATH node --test experiments/visualizer-eeg-diagnostic/matrix_helpers.test.mjs`
- Updated synthetic browser integration: **1 passed**, exit 0, 17.7s; includes
  actual EOF, refresh-after-EOF and frontend/backend fixed cached reference.
  `UV_NO_SYNC=1 PATH=/Users/joshc/.nvm/versions/node/v24.21.0/bin:$PATH ./node_modules/.bin/playwright test e2e/visualization-inactivity.spec.ts`
- git diff --check passed; all local Markdown targets in the packet resolve.

First helper shell call included a trailing lsof: Node reported 5 passing tests,
then lsof returned 1 because there were no listeners. Standalone Node rerun
returned 0; this was not a helper-test failure. Owned synthetic fixture servers
used free 8001/5174 ports and left no listeners after teardown. jsdom canvas
warnings limit synthetic pixel conclusions; actual browser evidence is separate.

### Recorded-data receipt and closeout boundaries

Inspected sanitized `post_fix_matrix_v7.json`, generated
`2026-12-16T17:59:44.797Z`, RESULTS-CORRECTIVE.md and actual runner/evaluator.
**42 rows pass; 206 assertions true; no empty check lists, failed/inconclusive
rows or unexpected errors.** This independently verifies the author's receipt
and its evaluation logic; reviewer did not rerun the real-EEG matrix. No original
recordings, raw samples, prior private numerical summaries or images were read
or output. Failed/partial diagnostic attempts remain preserved and disclosed.

Coverage is the guide's actual combinations, not a Cartesian claim: C1 and replay
C3/C4/C5 cover all six plugins; silent C6 covers all six via documented replay or
live-substitute modes; C2 is Raw/Butterchurn; live resume/terminal is Raw/PSD;
corrected upstream EOF/direct-transform termination is PSD; both C9 loss
directions, two Butterchurn presets and F05/F06/F07 have explicit evidence.
Corrected upstream C7a checks current-source resolution, positive source data,
zero data forwarding after stop, ended UI/banner/inline state and sampled zero
motion. Pixel motion and server counters do not establish browser arrival time.

Live Linear readback verifies DOE-102 is Backlog/open, related to DOE-96, with
repeatability/randomness/time/seeds/per-plugin research unresolved. Its context
now says implementation under corrective review rather than premature accepted
completion. Reviewer changed no Linear state. The new shared Python helpers
also address Cycle 004's nonblocking test-module coupling note.

**Remaining limits:** no physical MS-03 checks; N13/N14/N17/N18 and existing
hardware skips remain separate. No BLE, contact, reference units/timing or
keepalive certification. Unimplemented diagnostic instrumentation remains in
VALIDATION-GATES.md and the guide: per-processor admit/complete/history,
status-kind and WebSocket send/receive counters, browser per-slot arrival times,
precise terminal-to-render latency and bounded 500ms/2000ms quiescence search.
No exact browser deadline, queue-drain bound, causal/numerical signal sensitivity
or research result is accepted here. These are explicit limits, not solved gates.

Full quality/build/coverage/all-suite totals remain author-reported. Focused
independent checks and source/receipt inspection suffice for these corrective
findings; no new blocker justified wholesale reruns. Only reviewer-owned log and
ignored receipt notes were written. Submission hashes and review-history prefix
are checked for preservation; no application/test/harness edits, original-data
changes, hardware, installs, deployment, commits or pushes.

**Usable state / next actor:** narrowed inactivity handling is accepted; no
additional corrective code is requested. The counterpart may synchronize its
documentation acceptance status, preserving every physical/instrumentation/
research limit. After status-only closeout, next actor is Josh for new work.
No new implementation/review cycle should be manufactured to continue the loop.

### Copyable counterpart handoff — accepted scope / documentation closeout

```text
DOE-96 Cycle 005 independent review is complete in /Users/joshc/develop/museboard-doe-83.
Packet: /Users/joshc/develop/museboard-doe-83/docs/plans/2026-12-16--doe-96-visualizer-eeg-input/
Read REVIEW-FEEDBACK.md entry “2026-12-16T13:04:08-06:00 — Cycle 005 — independent corrective implementation review,” EXECUTION-WORK-ORDER.md, repo instructions and the human-relayed skill linked in README.md.

F05–F08 are resolved; F01–F04 remain resolved for prior planning/scope. The narrowed software inactivity fix is accepted. Reviewer independently passed 12 frontend tests, 13 Python tests, 3 original probes, 5 helper checks and 1 updated browser test; inspected 42 passing v7 recorded rows/206 assertions. This is not a reviewer rerun of real EEG or physical/precise-timing acceptance.

No additional corrective code is requested. Synchronize only implementer-owned README/plan/status documentation with this acceptance and append a short timestamped acknowledgment in IMPLEMENTER-RESPONSES.md. Preserve prior submissions/reviewer history and failed/private receipts. Keep DOE-102 research, physical gates and unimplemented precision instrumentation open. Report actual documentation paths changed, then stop; no new tests or numbered review cycle are needed for status-only edits.

No commits, pushes, installs, hardware or deployment. Do not change Linear state or begin new research/features without the user's instruction. After documentation closeout, next actor is the user; wait for new work.
```
