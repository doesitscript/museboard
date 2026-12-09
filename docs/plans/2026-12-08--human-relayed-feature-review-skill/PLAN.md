# Draft plan: make the manual feature-review loop repeatable

**Status:** draft skill captured; promotion and cross-harness trials pending.
**User intent:** recreate the way we jointly clarify a feature, refine its plan,
hand implementation to another AI, independently verify the result, and repeat
with useful prompts and durable history. Keep the human in control of scope.

## Deliverable and ownership

Keep a portable `human-relayed-feature-review-alpha` draft in this packet.
Default roles are Codex reviewer/coordinator and Antigravity implementer, but
either role can run in another harness. The user relays messages manually.
New features receive their own packets; this workflow packet is a reference.

**Apply:** create this documentation packet and draft skill/resources.
**Verify:** structural validation, link checks, and scenario walkthroughs in
[VALIDATION.md](VALIDATION.md). No product test or live-system claim follows.
**Undo:** remove only this new packet; do not remove any feature's work/history.
**Change class:** reversible documentation; no deployment or runtime change.

## What makes this particular process useful

- The reviewer helps turn a loosely described goal into an inspectable plan,
  preserving the user's real-world intent and later clarifications.
- The first handoff teaches the implementer its side of the loop; subsequent
  handoffs name exact review sections, findings, scope, and proving checks.
- Reviewer feedback and implementer responses are separate append-only logs.
  Stable finding IDs and recorded user decisions survive new chats.
- Review examines actual files, behavior, and evidence; an implementer's
  `addressed` claim is not reviewer acceptance. Passing tests are not proof
  that a different, untested user outcome works.
- Design readiness, phase acceptance, remaining live validation, and user
  authorization remain distinct. Accepted work stays accepted unless evidence
  establishes a regression; recurring failures prompt diagnosis, not churn.
- Each substantive work cycle ends with a ready-to-copy next prompt. The human
  does not assemble the next agent's instructions from scattered chat messages.

## Relationship to existing global skills

| Existing skill | Reuse / boundary |
| --- | --- |
| `paired-agent-plan-evaluator` | Closest evaluator workflow; owns a different artifact family and assumes an existing plan/accounting packet. Evaluate extension versus a manual-mode adapter before promotion. |
| `paired-agent-feedback-artifacts` | Reuse role ownership and durable evidence principles. Do not impose its wait/ready files or heartbeat on this existing two-log manual contract. |
| `agent-work-evaluator-bootstrap` | Useful research preparation; its guided calibration alone does not construct this full design/implementation/verification loop. |
| `multiagent-paired-review-designer` | Designs paired skills with different artifacts/tool options. No peer messaging, worker spawning, or orchestration is needed here. |
| `bring-me-up-to-speed-alpha` | Optional explanation support when the human needs context; not a dependency or a replacement for the technical review. |

**Placement:** reusable global workflow, temporarily held as a project-sourced
draft. It depends on no MuseBoard APIs, test commands, data paths, or hardware.
Promotion must choose one canonical owner and adapt to the global library's
metadata/catalog/validation/bridge contract. Do not duplicate active skills or
silently replace an existing campaign's artifact names.

## Workflow diagram

```mermaid
flowchart LR
  U[User goal and decisions] --> R[Reviewer: clarify, plan, inspect]
  R --> F[Append reviewer feedback and copyable prompt]
  F --> H[Human carries prompt]
  H --> I[Implementer: authorized changes and checks]
  I --> A[Append response and reviewer return prompt]
  A --> H2[Human carries return prompt]
  H2 --> V[Reviewer: independent verification]
  V -->|Corrections needed| F
  V -->|Scoped acceptance| G[Next authorized slice or user decision]
  G -->|Explicit authorization required| U
```

Diagram inventory: the diagram covers structure, artifact ownership, handoff,
and approval boundaries. No infrastructure, host targeting, or data model is
introduced by this documentation-only draft.

## Refinement and promotion

- [x] Extract the repeated manual workflow and capture a callable draft.
- [x] Supply first-handoff, return, continuation, and approval-wait templates.
- [ ] Trial the draft with a new feature in fresh reviewer/implementer chats.
- [ ] Check recovery in a second harness using only the packet and handoff.
- [ ] Refine instructions from actual failures without accumulating unrelated rules.
- [ ] Resolve overlap, promote to the canonical global library, validate its
      metadata, then preview/sync/verify runtime bridges when requested.

## Documentation provenance

Origin/root intent: the user's 2026-12-08 request in the MuseBoard feedback-loop
conversation. Direct project evidence: [standing instructions and review history](../../visualize-discussion/DESIGN-REVIEW-FEEDBACK.md)
and [implementer responses](../../visualize-discussion/ANTIGRAVITY-DESIGN-RESPONSES.md).
These are provenance, not mandatory history to reload for future features.
Sources checked also include MuseBoard AGENTS/PROCESS/CODE_STANDARDS and the
existing global skills named above. Authoring guidance: `skill-creator`,
`operational-pattern-to-skill-extractor`, and
`project-vs-global-skill-placement-advisor`. Consumers: new reviewer and
implementer chats through [SKILL.md](draft-skill/human-relayed-feature-review-alpha/SKILL.md).
