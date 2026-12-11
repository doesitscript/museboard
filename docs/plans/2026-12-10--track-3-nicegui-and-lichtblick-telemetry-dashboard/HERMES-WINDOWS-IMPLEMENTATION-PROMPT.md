# Implement Hermes on HVH-02: scope, success criteria and next-AI prompt

## What is happening

The user wants the implementer/reviewer checks-and-balances workflow to run on
**native Windows Server 2025 on HVH-02**, accessed remotely over SSH and through
Cursor where its remote editing works. Hermes runs on the server; Cursor is the
access/editor surface. Provider/model selection is deliberately deferred.

The user pre-approved the harness choice if actual agent handoff is designed in.
[HARNESS-DECISION](HARNESS-DECISION.md) verifies that condition from primary
documentation and pinned native handler source. **Hermes is selected.** Recommend
its durable Kanban review/change-request flow, with the requested
[Hermes delegation option](https://hermesagent.com/docs/user-guide/features/delegation)
retained for shorter child tasks. Aider is the second comparison option, not an
additional dependency required to get Hermes working.

This file is the implementation brief and initial handoff to another AI. It does
not ask the human to keep relaying review feedback. Routine writer/reviewer
handoff, correction and acceptance reporting must be automatic after setup.
No Windows deployment or model-backed test has been performed by this author.

## Authorized scope and boundaries

User pre-approval covers selecting and preparing the selected Hermes solution
for implementation on HVH-02, including the required Windows readiness work.
The next AI should inspect the actual target, install/configure an isolated
Hermes setup using the existing management owner where applicable, create the
role/task/workspace/policy/reporting integration and verify it in stages. Do not
ask again whether to choose Hermes. Do not select models/providers or run paid /
local inference until the user makes the deferred model choice and execution
budgets are explicit. Missing model routing is a real pending item, not a failed
harness selection and not permission to inherit an arbitrary default model.

The current task is Hermes infrastructure and a disposable public-data pilot,
not finishing DOE-91 application features. Do not change existing acquisition,
capture, private recordings, root app dependencies, production services or other
agents' settings. Do not transfer private storage, secrets or all ignored files
with a broad mirror. No host reboot, blanket firewall change, automatic commits,
pushes, merges, Linear edits, hardware access or private replay is authorized.
If a necessary host-wide action is discovered, first make its exact impact
reviewable and obtain authority for that action rather than guessing.

Agent runs are part of the intended scoped Hermes pilot once selected model
routes/budgets permit them, not permission for unrelated delegation. During the
setup/static stage, no model-backed agents are needed. Preserve the existing
manual workflow until actual pilot evidence establishes its replacement.

## Implementation sequence

| Phase | Concrete work / recommended default | Finish evidence | Gate / remaining input |
| --- | --- | --- | --- |
| A. Target preflight | Use existing SSH inventory/configuration for HVH-02, inspect actual Server build/account/shell/paths/tools and management ownership; verify Cursor remote workspace separately from terminal access | Safe inventory, baseline manifests, exact access path and scoped install/workspace proposal | No secret values, unrelated SSH changes or guessed hostname credentials |
| B. Isolated native setup | Dedicated Hermes home/install/output paths under an agreed local nonshared workspace; pin artifact/revision, install target-appropriate dependencies and capture public source provenance | Native startup/static diagnostics, paths/versions/hashes and reversible config; no active paid/default dispatch | Models remain explicitly unselected; no moving-main install or Mac-instance upgrade |
| C. Native workflow configuration | Dedicated project board, implementer/reviewer roles, persistent pilot workspace, native request-review/request-changes, exact snapshot manifests and human-readable reports | Config/source files, effective schemas/tool access, dry/static routing checks and missing-model refusal | Use public Hermes features; enforce/detect review bypass; do not write a second custom agent framework |
| D. Windows readiness | Resolve all applicable W01–W10 rows in WINDOWS-READINESS-CHECKLIST, especially Darwin supervision replacement and actual child/Chrome ownership | Native positive/negative cleanup evidence, no unknown/unrelated process signaling, measurement/deadline interpretation | Public Windows mechanisms; unchanged product limits; no WSL substitution counted as Windows success |
| E. Live handoff pilot | After model choice: writer submits a tiny public-data task, different reviewer rejects a seeded defect, native feedback routes correction, fresh review accepts corrected exact snapshot | Retained failing/corrected tests, board/task/run/role identities, automatic transitions and final verified receipt | No user copying intermediate prompts; finite budgets and maximum3 correction rounds |
| F. Recovery/readiness | Test disconnect/reconnect, interrupted worker/dispatcher, missing route, stale/foreign verdict, review bypass, protected-path attempt and explicit stop/disable | R01–R08 results, preserved evidence, safe status/start/stop and no duplicate writer or false acceptance | No claim of hands-free readiness until tested; then propose routing only approved MuseBoard ledger tasks |

Setup/static phases may be completed before the model decision. A complete
model-backed acceptance claim cannot be made while that decision is pending.
Do not spend a turn re-asking it before doing the useful independent setup work.

## Native handoff contract

Use installed target-version schemas/help as authority for exact commands.
The following are **conceptual native tool actions**, not executable shell lines:

```text
implementer task run
  → kanban_request_review(summary, reviewer, artifacts/metadata)
  → dispatcher starts the designated fresh reviewer run
  → reviewer executes permitted checks on the exact submitted snapshot
      failure → kanban_request_changes(reason)
              → dispatcher routes the task back to the original implementer
      success → reviewer completion + independently validated acceptance receipt
```

Do not confuse “two models” with independent review. The reviewer must not be the
writer pretending to review itself or inherit author reasoning as proof. It must
inspect actual files/results. Protect tests/evidence/source boundaries, keep the
writer inactive during review, and validate role/run/snapshot binding in the
acceptance evaluator. Ordinary board `done` status alone does not prove review.
Test a writer self-completion/bypass attempt and fail the readiness verdict unless
the mandatory independent-review policy is enforced. Prefer supported tool/
profile policies plus a thin deterministic acceptance check; do not patch private
Hermes internals or assume a prompt provides an OS security boundary.

Native automatic messaging is the requirement. Files/logs remain durable evidence
and user-readable records; writing a markdown handoff that nobody schedules is
not an implemented automatic loop. A notification alone is not proof that the
reviewer actually ran. Capture the real dispatcher/run transition.

## Windows-specific requirements

Read [WINDOWS-READINESS-CHECKLIST](WINDOWS-READINESS-CHECKLIST.md) as mandatory.
The old Mac test supervisor uses libproc/POSIX identities and must not simply be
run or skipped on Windows. Implement/review a Windows ownership adapter or
equivalent proven approach. Windows Job Objects/process creation identity are
the recommended candidate; verify actual assignment/descendants/nested-job/
breakaway behavior rather than asserting it works for Chrome.

Keep Hermes-worker ownership separate from MuseBoard synthetic test supervision.
An isolated handoff-only pilot can be staged independently with its own proven
bounded cleanup, but full unattended MuseBoard readiness requires the relevant
Windows adapter and negative cases. Never change the accepted source30s/case60s/
draw250ms/view1s/teardown5s or other fixed caps to make the port pass. Keep Windows
memory metric definitions explicit. Unknown ownership/cleanup is a blocker.

The user connects through SSH; Hermes uses its **local Windows backend**. Do not
set the Hermes backend to remote SSH by accident and silently lose workspace
features. Cursor may provide a remote terminal even if native Windows remote
editing is unsupported by the actual extension; verify/report the distinction.
Provide an inspectable scoped dispatcher start/status/stop mechanism and test
survival/recovery across an SSH disconnect. Do not expose a public dashboard to
avoid configuring SSH forwarding. WSL is a fallback proposal only after evidence
of a native blocker and user direction, not this implementation's default.

Snapshot the actual approved dirty source/untracked files via an explicit manifest
if a MuseBoard copy becomes necessary. HEAD-only worktrees omit accepted changes.
Default worktree cleanup/archive may commit or remove outputs; do not allow that
under the current no-commit/no-loss boundary. A persistent dedicated pilot
directory is a sensible initial choice. Preserve original evidence and private
data and never run a cleanup command against all artifact families.

## Deliverables and reporting

1. A native HVH-02 installation/configuration and bounded pilot, with exact
   artifact pins, source links, working paths and safe disable/rollback procedure.
2. Distinct role/task/run identities and actual automatic review/change-routing
   evidence, or a precise pending-model/native-runtime blocker instead of a pass.
3. Completed/partial/blocked dispositions per W01–W10 and R01–R08, with changed
   files, commands/exits, failures/reruns, budgets and process cleanup receipts.
4. Preserved working-tree/private/environment boundaries and updated progress
   rows. Do not edit reviewer history or declare full DOE-91 acceptance.
5. A concise user explanation of what they can now start/use over SSH/Cursor,
   what setup is complete, what remains model-dependent, and the next useful step.

Record original message provenance: user specified SSH/Windows-hosted Hermes,
models later, priority Hermes/Aer and conditional harness pre-approval. The
choice condition is verified in HARNESS-DECISION; original message timestamp was
not supplied. Preserve UD-01–11, accepted F01–F09 scopes, DOE-92 duties/false flags,
DOE-90/DOE-93/87 dispositions and DOE-94 unchanged limits/caveat. Models/Windows
readiness are not a reason to re-request the already settled harness choice.

## Copyable implementation prompt

```text
FOR THE NEXT AI — IMPLEMENT HERMES ON HVH-02 WITH NATIVE AUTOMATIC REVIEW HANDOFF

Source repository: /Users/joshc/develop/museboard. Plan packet: docs/plans/2026-12-10--track-3-nicegui-and-lichtblick-telemetry-dashboard/. Target: HVH-02, native Windows Server 2025, user-reported64 GB RAM/RTX 5090/fast storage; access over existing SSH, with Cursor as the user's editor/terminal interface where verified. Do not assume the Mac path exists on Windows.

Read source/target repository instructions, current packet and human-relayed-feature-review-alpha SKILL.md/references/handoffs.md. In particular read HARNESS-DECISION.md, WINDOWS-READINESS-CHECKLIST.md, this complete HERMES-WINDOWS-IMPLEMENTATION-PROMPT.md, CONTINUATION-HANDOFF.md and latest author response. Hermes is selected under the user's pre-approval: native delegation and native Kanban request-review/request-changes are verified designed features. Do not reopen tool selection or ask again for approval to choose Hermes. “Aer” is provisionally Aider, the second evaluation candidate; do not install it just to satisfy a comparison table.

Implement the selected Hermes setup and bounded pilot on native Windows. Prefer built-in Kanban durable review/change-routing; keep https://hermesagent.com/docs/user-guide/features/delegation as an explicit alternative for short child tasks. The user must not relay intermediate prompts. Use separate implementer/reviewer runs, exact snapshot/artifact/test evidence, finite correction/budget/worker limits and safe owned-process cleanup. Board done status or a changing label cannot substitute for actual independent verification. Verify model-facing tools and actual dispatcher scheduling, not merely generated handoff files.

Models/providers will be decided later. First finish target inspection, isolated native installation/configuration, static/dry routing and missing-model refusal using phasesA–D where independent of model calls. Leave routes explicitly unset and pause model-backed dispatch; do not silently inherit/pick a model, spend tokens or download weights. Once models/budgets are explicitly chosen, perform phasesE–F and all applicable W/R cases. Missing model choice is pending live validation, not a reason to skip useful setup or revisit the harness choice.

Make Windows readiness required: the current Mac supervisor's Darwin/POSIX process ownership cannot be reused unchanged. Resolve W01–W10, especially actual Windows descendant/Chrome ownership, PID/creation identity, safe cleanup, shell/path/storage/measurement parity and SSH disconnect/restart. Use Windows Job Objects or an equivalently proven public mechanism; never broadly kill names or waive unknown ownership. Keep product source30s/case60s/draw250ms/view1s/teardown5s and all byte/rate/resource limits unchanged. Do not silently substitute WSL; report a native blocker with evidence and a concrete alternative if needed.

Use an isolated dedicated Hermes home/board/persistent pilot workspace; inspect existing management ownership and preserve unrelated services and agent configs. Do not upgrade/repair the Mac Hermes instance. Pin an appropriate artifact with the required native handlers; researched upstream candidate a5b0384e34329858960853aeb510ac774006f449 is source evidence, not target acceptance. Read target help/schema before exact commands. SSH is user access; Hermes's terminal backend is local Windows. Test Cursor remote editing separately from SSH terminal access.

Preserve accepted uncommitted source corrections, untracked files, all artifact/history/research/skill/private-session boundaries and stable data/source identities. Any needed source transfer uses an explicit allowlist/hash snapshot, not HEAD-only or a broad mirror of ignored files. No automatic commits/pushes/merges/Linear edits, private replay, hardware, host reboot, unrelated SSH/firewall/service changes or DOE-91 application implementation is authorized by this harness task. Scope any necessary host-wide action concretely before obtaining its authority. Pilot agent execution belongs only to this selected harness task after models/budgets permit it; no unrelated delegation.

Demonstrate writer → automatic separate reviewer rejection of a seeded public-data defect → automatic return/fix → fresh review/accept without human copy/paste. Test bypass/foreign verdict/wrong snapshot, finite failure budgets, interruption/SSH reconnect, preserved artifacts and stop/rollback. Preserve failed attempts; complete W01–W10 and R01–R08 only with actual evidence. A working loop is not full MuseBoard or A01–A18 acceptance.

Append implementation receipt with approval provenance, target/pins/config/files, actual commands/exits, role/task/run IDs, tests/failures/cleanup, model-pending items and next step. Update HARNESS-DECISION, WINDOWS-READINESS-CHECKLIST and WORKSTREAMS-AND-PROGRESS finished-work/evidence/rough-progress/work-left cells. Do not edit reviewer history. Preserve UD-01–11 and DOE-94; Windows receipts name the actual target and old slow-Mac results remain separately labeled.

Before any prompt snippet explain what the user can actually start/use, what advanced and what remains. End every substantive response with concrete work left, next actor and current authority; instruct the following AI to keep that discipline. Recommend technical defaults and only ask the user for genuinely missing target access, later model/budget choice or real product preference. Return a self-contained verification handoff; neither AI expands the user's scope.
```
