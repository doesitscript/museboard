# Restart here — Hermes direction, Mac work and the two-agent loop

## Current priority — UD-12, 2026-12-18

Start with [scope split and branch closeout](SCOPE-SPLIT-AND-BRANCH-CLOSEOUT.md).
The user decided to separate Lichtblick visualization/replay delivery from
MuseBoard responsibilities and assess a smaller branch closeout for a possible
later merge to `main`. **Documentation only now; no implementation or merge.**
S01–S03 preservation, allocation and scope review come first when resuming.
This supersedes older Hermes-first/C01–C06 execution ordering and prompts below.
Hermes remains a separate selected harness; the hybrid and accepted work are
preserved. Full gates stay open; exact scope/acceptance allocation needs review.

Updated 2026-12-12, America/Chicago. This is the entry point for a new conversation.

Latest small app-stabilization detour: see [scan/history receipt](../2026-12-12--app-stabilization/README.md).
Main checkout now serves5175/API8002;5173/8000 belong to a separate checkout with
empty history. Saved23 recordings are intact; retry discovered one Muse. This
does not complete DOE-91 or change the Hermes direction below.

## Where we are going / where we are now

Deliver BOTH NiceGUI and Lichtblick interfaces for MuseBoard. Move the familiar
worker/independent-reviewer loop into **Hermes on native Windows HVH-02**, accessed
over SSH/Cursor, to reduce human handoffs. Hermes is selected; its native handoff
features were verified by docs/source. **Deployment and automatic review are not
verified in this packet yet.** Models/budgets remain undecided. No integrated
usable DOE-91 page has been delivered by the recorded work; all full A01–A18 gates
remain open. Read newer receipts before repeating these status claims.

The user may keep completing suitable tasks from the Mac. Windows setup is the
next harness priority, not a blanket stop on separately authorized Mac work.
Mac evidence cannot certify native Windows behavior or physical acceptance.

## Work division and immediate TODOs

| Track / actor | Work | Finished / current progress | Next / TODO |
| --- | --- | --- | --- |
| HVH-02 worker + independent reviewer | Native Hermes setup and automatic review routing | Tool selected; implementation brief written; no deployment receipt | Follow [Hermes implementation prompt](HERMES-WINDOWS-IMPLEMENTATION-PROMPT.md); setup/static checks first; models later |
| Windows verification | Ownership, child/Chrome cleanup, paths, metrics, SSH recovery and bounded pilot | Required checks defined; unverified | Complete [W01–W10 and R01–R08](WINDOWS-READINESS-CHECKLIST.md); preserve unchanged limits |
| Mac worker + independent reviewer | Suitable documentation/research and explicitly authorized software tasks from the ledger | Prior accepted slices preserved; no new work started by this guide | Choose one bounded task in [workstreams](WORKSTREAMS-AND-PROGRESS.md); record its scope/files before starting |
| Shared coordination | Keep both tracks from overwriting each other | This restart guide and relay prompts added | Record task ID, worker/reviewer, host, allowed paths, exact snapshot, evidence and next action for each active task |
| Product delivery | Known-data views → qualification → integration → export/replay → software/live acceptance | Isolated evidence only; full gates open | Follow [PLAN](PLAN.md) and reviewed authority; new product designs still require their gates |

One writer per task/file set; reviewers do not fix the worker's application code.
Use separate workspaces for concurrent Mac/Windows tasks and reconcile explicit
hash manifests before accepting/transferring work. HEAD-only copies can omit dirty
accepted corrections; never mirror private/ignored storage. Keep reviewer history
append-only and findings closure reviewer-owned. Do not restart accepted fixes.

## When asked “where are we?” or “resume”

1. Read repo AGENTS/required docs, this file, [continuation](CONTINUATION-HANDOFF.md),
   [harness decision](HARNESS-DECISION.md), current PLAN/contracts, workstreams and
   latest reviewer/author entries. Follow the workflow skill and handoff reference
   linked in CONTINUATION-HANDOFF. Inspect actual Git/workspace state; do not reset.
2. Explain usable-now state, actual progress and concrete remaining work. Check
   receipts for a newer deployment, selected models or an active task; do not
   infer a running Hermes loop from these documents or launch duplicate workers.
3. Default this conversation to reviewer/coordinator; establish a separate worker
   context. If the user assigned this chat as worker, use a separate reviewer.
   Recommend one next task/host within existing authority, rather than asking the
   human to design the workflow. Mac work can proceed without waiting for Hermes
   when its own scope permits it.
4. Use Hermes automatic routing only after the required pilot is verified and
   model/budget authority exists. Otherwise use two separate chats and the prompts
   below. A status question alone does not authorize installation, model calls or
   launching agents. If asked to start the pair, use available approved tooling;
   if unavailable, provide the two copyable role prompts without claiming launch.
5. Before dispatch, expand the appropriate prompt with the chosen task, exact
   source/snapshot, authority, relevant log section and allowed checks. No template
   placeholders in a dispatched prompt. Update progress/receipts after each pass.

## Copyable fallback: start the worker

Use this bootstrap in the other chat; the coordinator supplies the concrete task
in its dispatch message. The worker must return a filled reviewer prompt so the
human only copies the final fenced block back. Hermes replaces this relay after
its actual automatic loop is accepted.

```text
You are the WORKER for MuseBoard. Source repo: /Users/joshc/develop/museboard; packet: docs/plans/2026-12-10--track-3-nicegui-and-lichtblick-telemetry-dashboard/. On Windows resolve the actual checkout path; do not assume the Mac path exists. Read START-HERE.md, CONTINUATION-HANDOFF.md, repo instructions, the workflow skill/handoffs, current plan/contracts/progress and latest reviewer/author entries. A separate conversation is the independent reviewer/coordinator.

Use the coordinator's concrete task dispatch and existing user authority. If no task is attached, recover an active task from receipts or propose one bounded next task without coding, installing or running models. Hermes on native HVH-02 is selected; models are deferred and deployment is not yet verified by the recorded packet. Suitable authorized Mac work may continue separately. Preserve accepted findings, BOTH interfaces, all limits/UD decisions, dirty work, private/active sessions and histories. No automatic commits/pushes or scope expansion.

For the dispatched task, record host, allowed paths and exact snapshot; implement within scope and run appropriate checks. Append an exact timestamped task response to IMPLEMENTER-RESPONSES.md with changed files, commands/exits, evidence, failures and unfinished items. Update affected progress rows. Never edit reviewer history or close findings yourself.

Explain usable-now state, what advanced and work left in conversation. End with ONE fenced, fully filled prompt for the reviewer: actual repo/packet paths, task/authority, your exact response heading, changed files/snapshot, evidence, findings and remaining gates; request independent checks, an appended REVIEW-FEEDBACK.md entry and the next bounded worker prompt. Include instructions that the reviewer must return the same easy-copy handoff and reporting discipline. Neither agent expands authority.
```

## Copyable fallback: start/restart the reviewer

```text
You are the INDEPENDENT REVIEWER/COORDINATOR for MuseBoard. Repo: /Users/joshc/develop/museboard; packet: docs/plans/2026-12-10--track-3-nicegui-and-lichtblick-telemetry-dashboard/. Resolve actual target paths if remote. Read START-HERE.md, CONTINUATION-HANDOFF.md, repo instructions, workflow skill/handoffs, current plan/contracts/progress and latest reviewer/author receipts. Recover actual state from files, not conversation memory. Do not launch a duplicate worker or infer Hermes deployment from its selection.

If an unreviewed task response exists, identify its exact section/snapshot and independently verify only its scope. Do not change application code. Append task-specific findings/dispositions to REVIEW-FEEDBACK.md; only the reviewer closes findings. Preserve accepted slices, all full open gates and unrelated/private/active work. Keep Mac evidence and native Windows/live acceptance distinct. Neither agent grants new authority.

If there is no new submission, explain current usable state and recommend the next bounded authorized task/host. Issue a fully filled worker dispatch naming concrete task, exact paths/snapshot, authority, relevant sections, allowed checks and required evidence. If the next action lacks authority, state the precise pending decision; do not manufacture a corrective review cycle. Hermes setup follows HERMES-WINDOWS-IMPLEMENTATION-PROMPT.md; models remain deferred. Authorized Mac tasks can continue alongside it with separate file ownership.

Before each handoff explain usable-now state, what advanced and concrete work left. End with ONE fenced ready-to-copy worker prompt requiring a timestamped IMPLEMENTER-RESPONSES.md response and a filled reviewer-return prompt. State next actor/authority; instruct the worker and its successor to keep this reporting and simple copy/paste discipline. Use automatic Hermes routing instead only when its deployment/pilot/model authority is actually verified.
```

After every substantive pass, maintain the workstream rows and record the next
task/actor/authority plus exact latest response/review heading. This guide is
restart instructions, not evidence that two agents have already started.
