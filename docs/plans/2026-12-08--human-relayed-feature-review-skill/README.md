# Human-relayed feature review — draft skill packet

**Status:** draft, 2026-12-08. Captures our MuseBoard/Codex/Antigravity working
method for future features and other repositories. The skill is usable by an
explicit file-path instruction now; it is **not installed or globally synced**.

## Start a new conversation

Paste this into Codex, Antigravity, or another AI with access to these files,
then describe the feature and target repository:

```text
Read and follow this draft skill:
/Users/joshc/develop/museboard/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md

Use our human-relayed feature review loop. You are the reviewer/coordinator;
the other AI is the implementer, initially Antigravity. I will carry prompts
between the conversations. Bootstrap or resume the feature's own plan packet,
preserve my decisions and existing authorizations, and end each substantive
review cycle with the exact next prompt for the implementer. That prompt must
teach a fresh implementer its role and require a return prompt for your review.
This draft packet is the workflow reference, not the feature's working folder.

Feature and target repository: [describe them here]
```

The reviewer will construct the implementer's first prompt. You should not
have to explain the workflow again in that second chat. If a different harness
cannot read this path, give it the skill and its linked files or an accessible
copy; a skill name alone does not transfer instructions between machines.

## Files

- [PLAN.md](PLAN.md): intent, boundaries, existing-skill overlap, and refinement plan.
- [Draft SKILL.md](draft-skill/human-relayed-feature-review-alpha/SKILL.md): portable instructions for either role.
- [Handoff templates](draft-skill/human-relayed-feature-review-alpha/references/handoffs.md): first and later prompts, reviewer return, and approval gates.
- [Feedback template](draft-skill/human-relayed-feature-review-alpha/assets/REVIEW-FEEDBACK.template.md): reviewer-owned log and standing contract.
- [Response template](draft-skill/human-relayed-feature-review-alpha/assets/IMPLEMENTER-RESPONSES.template.md): implementer-owned response log.
- [VALIDATION.md](VALIDATION.md): verification scope and behavior walkthroughs.

The eventual home should be the shared global skill library, after refinement
and an overlap review. This packet does not create a second installed authority.
No application implementation, runtime synchronization, commit, or push is
part of this draft capture.
