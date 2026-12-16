# Architecture and persistence research plan

Linear tracking is optional; see the [issue index](linear.md).

Status: initial source review completed December 15, 2026. Remaining steps are
proposed research; no framework adoption, schema change or product feature is approved here.

## Goal

Explain how MuseBoard works today and decide whether its next reviewed storage
requirement needs better use of existing tools or an additional database library.
Success can mean retaining the current stack with a documented reason.

## Steps and outputs

1. **Establish the baseline — completed for this discussion.**
   Read manifests, app assembly, capture routes, manager, models and stores.
   [DISCUSSION.md](DISCUSSION.md) records the source findings and their limits.
   There was no runtime test or personal-data inspection.
2. **Clarify the developer's concern.**
   Walk through editing one marker together. Ask whether their concern is UI/API
   separation, duplicated rules, database relationships or schema upgrades.
   Output: a short statement of the actual problem, without choosing a tool first.
3. **Define the next reviewed storage use case.**
   List required fields, relationships, queries and edit-history behavior in plain
   English. Keep daily-context proposals in their
   [existing design packet](../2026-12-08--recording-and-daily-context-notes/PLAN.md).
   Output: one bounded requirement and examples using invented, nonpersonal data.
4. **Review persistence against that requirement.**
   Inventory all store constructors/table ownership and existing relevant tests.
   Check JSON query needs, indexes, transaction boundaries, concurrent writers,
   record-format compatibility and database/file recovery. Identify which behavior
   already has tests before proposing new ones. Output: evidence-backed gaps,
   clearly separated from untested risks.
5. **Compare the smallest useful options.**
   Compare explicit SQL, SQLAlchemy Core/ORM and SQLModel against the same use case.
   Evaluate ordered migrations with the selected approach; assess Alembic if
   SQLAlchemy-based tooling is warranted. Check installed-version compatibility
   before an implementation proposal. Output: a decision note covering learning
   cost, dependency cost, conversion scope, queries, testing and reversibility.
6. **Write a reviewable implementation proposal if needed.**
   Name exact files and contracts affected, a synthetic proof of concept, and
   acceptance tests. For schema work, cover upgrade from an old fixture database,
   repeated startup, preserved IDs/timestamps/revisions, failure recovery and a
   backup/restore route. Review this proposal before implementing it.

## Boundaries for later implementation

- Preserve API contracts, original marker times/history, gaps, unfinished ranges
  and existing recordings. Keep raw signals separate from derived analysis.
- Use disposable databases and recording directories for validation, explicitly
  setting both `MUSEBOARD_DB` and `MUSEBOARD_RECORDINGS_ROOT`.
- Before backend edits or tests that could affect a running service, check current
  session state. Never reload an active personal recording as part of this research.
- Do not put personal records in documentation, fixtures or Git. Any later use of
  private storage needs an appropriate backup and a safe, authorized test window.
- Keep a practical disable/revert path. A code rollback alone may not reverse a
  database upgrade; define restoration and database/file compatibility explicitly.

## Decision checkpoint

Proceed only when we can explain: “The current approach makes **this specific
operation** difficult; **this change** improves it; **these checks** preserve
existing behavior.” If that statement lacks evidence, continue with the current
frameworks and narrow the research question.
