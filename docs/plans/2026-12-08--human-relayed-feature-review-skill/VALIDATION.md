# Draft validation and trial plan

This validates a documentation draft, not MuseBoard features or the behavior of
an installed skill in another client. No application suites or hardware trials
are needed for this packet.

## Structural checks

- Run the local `skill-creator/scripts/quick_validate.py` on the draft folder.
- Resolve every local Markdown link within this packet.
- Check balanced code fences, valid skill name/frontmatter, and that every
  supporting resource is reachable from README or SKILL.md.
- Check the repository diff is confined to this new packet. No catalog entry,
  runtime symlink, installed skill or existing campaign log should change.

## Behavior walkthroughs

These are author walkthroughs of written instructions, **not independent AI or
cross-harness execution tests**.

| Scenario | Expected behavior / instruction location |
| --- | --- |
| New feature described informally | Reviewer clarifies the outcome, creates a feature packet, records design-only authority when no implementation approval exists, then supplies the first implementer prompt. SKILL: Establish / Reviewer; handoffs: first handoff. |
| Fresh implementer chat with no history | Prompt supplies repo/packet/skill paths, exact feedback entry, role, authority, work/checks and mandatory return prompt. Handoffs: first handoff. |
| Author says all findings addressed | Reviewer inspects actual changed files and proving behavior, carries unresolved IDs forward, and does not accept from the summary alone. SKILL: Reviewer; both log assets. |
| User already approved phase 1, phase 2 still unapproved | Keep phase 1 authorization; verify that slice, then wait for phase 2 approval without re-asking phase 1 or treating sign-off as phase 2 approval. SKILL: authority rules; handoffs: approval gate. |
| Resume in a different harness | Recover standing contract, current authority/decisions, latest entries and actual file state; preserve artifact names and finding IDs. SKILL: Establish / Keep effective. |
| Repeated defect or weak test | Create a minimal reproduction and inspect the governing boundary; report evidence limits, preserve failed attempts, and avoid repeated cosmetic patches. SKILL: Reviewer / Keep effective. |
| Human asks what a term means | Explain with a concrete scenario, record a binding clarification if one is made, then continue the existing objective without inventing a new phase. SKILL: Keep effective. |
| Authorized scope complete | Record scoped acceptance and actual remaining limitations; use a closing/wait prompt rather than inventing more work. Handoffs: closeout. |

## Execution receipt — 2026-12-08

- Skill validator: **exit 0, `Skill is valid!`**, using the existing global-skills
  environment:

  ```bash
  /Users/joshc/develop/global-skills/bin/gs-env \
    /Users/joshc/.codex/skills/.system/skill-creator/scripts/quick_validate.py \
    /Users/joshc/develop/museboard/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha
  ```

- Initial validator attempt through MuseBoard's `uv run python` could not import
  `yaml` (`ModuleNotFoundError`). The existing global-skills environment already
  has PyYAML; no dependency was installed or changed. Its wrapper also printed
  the host's nonfatal `LC_ALL` locale warning.
- Local checks: **7 Markdown files, 15 relative links, 0 broken links,
  0 unbalanced code fences**, and both roles/all four handoff types present.
- `git diff --check`: **exit 0**. Git scope check: **0 existing tracked files
  modified; 7 draft files confined to this packet**. A final whole-repository
  untracked-file assertion also detected an additional unrelated file,
  `docs/plans/2026-12-08--inprogress/inprogress.md`, that appeared during the
  task. It was left untouched; validation was rerun for this packet's scope.
  No application, campaign
  log, installed skill, catalog or runtime bridge was changed.
- Walkthroughs above were checked against the written instructions. No agent
  was spawned and no fresh-chat or cross-harness behavioral trial was run;
  those remain explicit promotion tasks in [PLAN.md](PLAN.md).

The draft is invoked by explicit file path until promotion and runtime bridging
are requested. Structural validation is not proof of client discovery or of
another AI following the workflow. Application suites and hardware checks were
not run because only this documentation packet changed.

## Usable-feature status refinement — 2026-12-10

User request: make both agents explain practical progress in the inline
conversation before the prompt snippet, explicitly distinguishing review progress
from progress toward usable pages. Updated SKILL.md to0.1.1-alpha and the shared
handoff instructions/all four templates. The update requires usable-now state,
what actually advanced, remaining work and the next authorized actor/milestone.
It applies to status answers without a prompt as well. No feature authority changes.

- `skill-creator/scripts/quick_validate.py` using the existing global-skills
  Python environment: **exit0, Skill is valid!** No installation.
- Written-instruction walkthrough: a passing isolated cleanup/evidence test must
  be described as verification progress; integrated pages cannot be claimed from
  it. A genuinely usable page is described by the workflow actually verified.
  An approval-wait handoff reports remaining work without starting it. Both roles
  put this explanation outside the code fence rather than only in a log/prompt.
- These are documentation walkthroughs, not new agent or cross-client trials.
  No application, active feature log, runtime bridge or installed skill changed.
