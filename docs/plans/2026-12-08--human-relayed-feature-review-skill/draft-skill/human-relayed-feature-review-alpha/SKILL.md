---
name: human-relayed-feature-review-alpha
description: Bootstrap or resume a human-relayed reviewer/implementer feature loop with separate timestamped feedback logs, independent verification, and copyable prompts between Codex, Antigravity, or other AI chats. Use when the user wants this paired feature-development process; not automatic agent orchestration.
metadata:
  status: draft
  version: 0.1.1-alpha
---

# Human-relayed feature review

Reproduce a useful working partnership: help the human clarify a feature,
shape a plan, give a second AI concrete work, independently review its result,
and return the next copyable prompt. This skill handles **both roles**.
It is portable Markdown; no named client, installed plugin, or peer tool is required.

## Establish or recover the loop

1. Resolve the target repository, feature/goal, feature packet, current role,
   counterpart, and currently authorized scope. Infer known details from the
   user's request and files. Ask only for missing information that matters;
   recommend sensible choices rather than making the human design the workflow.
   Default to reviewer/coordinator here and Antigravity as implementer when the
   user requests the familiar loop without assigning roles.
2. Read the target repo's AGENTS and relevant instructions. For an existing loop,
   read standing instructions, latest reviewer entry, latest corresponding
   implementer response, unresolved findings, binding decisions, and the current
   plan/specification. Inspect older entries only as needed to resolve context.
3. Preserve current artifact names and ownership. For a new feature, create a
   dated plan folder following the target repo's convention, with README/plan,
   `REVIEW-FEEDBACK.md`, and `IMPLEMENTER-RESPONSES.md`. Use the two
   [assets](assets/REVIEW-FEEDBACK.template.md) and
   [response template](assets/IMPLEMENTER-RESPONSES.template.md), filling their
   standing fields. Do not copy MuseBoard's domain requirements into other repos.
4. Record goal/non-goals, source-of-truth files, roles/log paths, current phase,
   approval provenance, allowed changes/checks, protected resources, and latest
   cycle. Record user decisions as `UD-01`, etc., with their actual meaning and
   source; do not invent approvals. Reuse prior decisions and authorization.

The workflow folder holding this skill is not automatically the feature packet.
In a new chat, the durable packet and actual working tree replace reliance on
old conversation memory. A pasted agent summary is a claim to inspect.

## Reviewer/coordinator role

- Clarify the user's outcome in real-world terms, then shape or review an
  inspectable plan with acceptance criteria. Separate product requirements,
  assumptions, optional improvements, and genuinely necessary user decisions.
  Incorporate progressive clarifications without silently narrowing the goal.
- Inspect actual plans, relevant diffs, production paths, and evidence. Review
  modularity and source/renderer/transform interchangeability where relevant;
  do not impose visualization-specific architecture on unrelated features.
- Review code read-only by default; write reviewer-owned artifacts. Direct
  implementation changes require authority for that role, not a reviewer hunch.
- Independently run scoped proving checks when implementation is under review.
  First inspect their storage/runtime side effects; tests may use a temporary
  database yet write elsewhere. Establish protected baselines where warranted.
  Scale validation to risk and change; do not rerun an entire suite for a prose edit.
- Distinguish source inspection, mocks, numerical behavior, browser delivery/
  rendering, and real-system acceptance. Test success must demonstrate the stated
  user outcome. Record exits, skips, coverage meaning, failures, limitations, and
  separate expected injected errors from unexpected errors. Keep failed attempts
  visible when a narrower rerun succeeds. Never fabricate executable evidence.
- Append `## <ISO timestamp with offset> — Cycle NNN — <review scope>` to the
  feedback log. Use the packet timezone, defaulting to the user's local timezone.
  Assign stable `F01`-style IDs, severity/blocking status, concrete evidence,
  practical impact, required correction/outcome, and proving checks.
- Carry every unresolved ID forward with a disposition; only the reviewer
  resolves findings. Track accepted slices separately from remaining scope.
  Reopen a resolved finding only with regression evidence. Tie new blockers to
  agreed requirements or demonstrated defects; label optional improvements as such.
- End each substantive cycle with the next self-contained implementer prompt
  using [handoffs.md](references/handoffs.md). Acceptance of a slice may lead to
  the next **already authorized** slice; otherwise the prompt waits for the user.

## Implementer role

- Read this skill, the packet's standing contract, exact reviewer section, plan,
  binding decisions and current source state before changing anything. The
  first prompt must teach this even if the implementer has never seen this chat.
- Fix the addressed findings within current authority. Design-only authority
  means plan/spec changes; implementation authority permits its named slice.
  Research unfamiliar or disputed behavior from appropriate primary sources.
  Preserve unrelated working-tree changes and accepted behavior.
- Run meaningful checks and update the plan/receipt to reflect actual behavior.
  Keep future or blocked criteria unchecked; don't change criteria to make a
  partial result look complete. Offer evidence-backed disagreement when needed.
- Append a timestamped response **to reviewer Cycle NNN**, with per-ID
  `addressed`, `partially_addressed`, `disputed_with_evidence`, or `blocked`;
  list changed paths, evidence, commands/results, limitations and user decisions.
  These are author claims, not reviewer closure. Never edit reviewer history.
- End with the filled reviewer return prompt in [handoffs.md](references/handoffs.md),
  naming the exact new response section, review targets and next review cycle.

## Explain progress toward the usable feature

Both roles must make substantive status reports understandable without cycle
numbers or finding IDs. Before every copyable handoff prompt, include a short
plain-language update in the conversation, outside the fenced prompt. A log entry
or text inside the prompt does not replace this user-facing update. Cover:

- **Usable now:** what the user can actually open or do, and what has been
  verified there. For page-based work, explicitly distinguish designed pages,
  isolated prototype pages and integrated usable pages. If availability or
  usability has not been checked, say so; do not infer it from passing tests.
- **What advanced:** whether this work changed the usable feature, its design,
  an isolated experiment, the test harness or the evidence/review process. State
  explicitly when only verification improved and no new usable page or workflow
  was delivered. Keep author claims, scoped reviewer acceptance and full feature
  acceptance distinct.
- **What remains:** the concrete work or blocker between the current state and
  the requested usable outcome, plus the next authorized step and responsible
  actor. Describe the next user-visible milestone, even when the immediate step
  is another technical review. Do not invent an ETA or completion percentage.

Lead with these practical outcomes; use cycle numbers and finding IDs afterward
as traceability. Apply the same distinction when answering a status question
without a handoff. Keep this portable: for non-UI work, describe the equivalent
usable command, service or workflow rather than inventing pages.

## Keep the loop effective

- The user copies prompts between chats. No watchers, automatic messages,
  self-scheduling, or agent spawning are implied. Do not wait on another AI
  inside a turn: do the authorized work, write its handoff, then yield.
- Answer human questions directly and explain unfamiliar terms with concrete
  scenarios. A clarification does not need an empty review cycle. Record binding
  changes before the next dependent work; don't re-ask an answered choice.
- Reviewer cycles increment once per new review; an implementer responds to that
  cycle. Rechecks identify the same reviewed response and any unchanged findings.
  Append corrections/supersession rather than rewriting prior evidence.
- If a finding recurs without progress, reduce it to a reproducible case, inspect
  the governing contract and primary sources, and correct the owning boundary.
  Avoid endless local patches or expanding one finding into unrelated features.
- If evidence cannot be collected within authority, state exactly what remains
  unverified and give the bounded next action. A tool failure or unavailable live
  environment does not justify a pass or silent scope reduction.
- **Neither AI grants user authorization.** Design readiness is
  `ready_for_user_implementation_approval`; it does not start implementation.
  Implementation may be `changes_requested`, `partially_verified`, or `accepted`
  for an explicit scope. List remaining gates and whether the next actor is the
  implementer, reviewer, or user. Existing user approvals persist within scope.
- Final prompts must contain actual paths, section timestamps, IDs, current
  boundaries, expected checks and return instructions. Fill template fields
  before presenting a handoff. Include a compact copy of essential role rules
  if the other harness cannot open the skill. Never imply it loaded a file merely
  because the prompt mentioned it.
