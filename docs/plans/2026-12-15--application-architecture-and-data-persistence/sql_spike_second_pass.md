# Second pass: a small SQL persistence spike

Linear issue: [DOE-100](https://linear.app/doesitscript/issue/DOE-100/spike-compare-sqlite3-and-sqlmodel-for-participant-linked-recordings).

Historical proposal: DOE-100 was canceled by the owner. The December 16, 2026
[issue snapshot](linear-snapshots/DOE-100.md) records the direction to use DOE-99
for the actual spike. The original brief below is preserved.

Prepared December 15, 2026. **Timebox: two working days, plus up to half a day for
review.** Tracking: [linear.md](linear.md). The original
[100-point rubric](evaluation_rubric.md) and DOE-99 remain reference material;
completing them is not required here.

## One question, two approaches

**Does SQLModel make a small participant-linked recording workflow easier to
write, understand and change than our current `sqlite3` approach?**

Compare `sqlite3` with **SQLModel**, keeping SQLite for both. SQLModel is the one
challenger because MuseBoard already uses Pydantic and FastAPI. Neither approach
is the presumed winner.

**Junior developer note:** We are answering one practical question, not choosing
the world's best framework. A small experiment can prevent a much larger rewrite.

## One shared example

Use two fictional participants, four assigned recording metadata records and one
older, unassigned recording. Each isolated example must:

- Associate a recording with a participant and list that participant's recordings.
- Close/reopen the database and get the same associations and counts.
- Add prototype participant support to a synthetic database with the existing
  capture/marker metadata shape. Preserve old IDs, marker times and revision
  payloads; leave the older recording's participant unknown.
- Reject an association to a nonexistent participant. Force one multi-step write
  to fail and show that it leaves no partial database update.

Use the **same behavior tests** for both. This is a prototype relationship,
not the final production schema.

**Junior developer note:** Shared tests make the comparison fair. Reopening and
failed writes reveal problems that a successful first save would miss.

## How to spend the time

**Day 1:** Read `backend/capture/models.py` and `store.py`. Build the shared tests,
the plain-SQL example, then the SQLModel example. Record versions/setup commands.

**Day 2:** Finish the checks and table. Note dependencies, license and setup/debugging
concerns. Write at most one page: keep `sqlite3`, pursue SQLModel, or defer with a
specific unanswered question.

**Review:** Walk a teammate through one query, the failed-write test and the decision.
Stop at the timebox; record blockers and the next check rather than expanding scope.

**Junior developer note:** “Keep the current approach” is a useful result when
you can explain why. The deadline limits the investigation, not your learning ability.

## Five-question checklist to fill in

Use **Good / Concern / Not checked**, with one sentence and a file/test reference
in each cell. No scores. A data-loss failure blocks adoption.

| Question                                                                                         | `sqlite3` result and evidence | SQLModel result and evidence |
| ------------------------------------------------------------------------------------------------ | ----------------------------- | ---------------------------- |
| Does it express the participant query clearly, with correct counts and separation?               | Not checked                   | Not checked                  |
| Does saving/reopening work, and does a failed write roll back without partial state?             | Not checked                   | Not checked                  |
| Can the example gain participant support while preserving old metadata and unknown ownership?    | Not checked                   | Not checked                  |
| Can we set it up and test it with our Python, typing and API-contract conventions?               | Not checked                   | Not checked                  |
| Is the benefit worth the extra dependencies, concepts, maintenance and eventual conversion work? | Not checked                   | Not checked                  |

For the setup row, use declared Python/Pydantic versions and applicable Ruff/type
checks. Explain the mapping to existing API models; keep those contracts intact.
Use parameterized SQL or library-bound queries.

**Junior developer note:** “Good: test X passes” is useful evidence. “Concern”
should name a problem. “Not checked” records an unknown; it is not a bad grade.

## Keep these boundaries

Use an isolated experiment, disposable databases and synthetic metadata. Keep
root dependencies, production stores/APIs and private recordings untouched. With
application test helpers, isolate both `MUSEBOARD_DB` and `MUSEBOARD_RECORDINGS_ROOT`.
No headband, acquisition service or model calls are needed.

Park benchmarks, PostgreSQL, RAG/vectors, DuckDB and other ORM comparisons.
Demonstrate the one prototype schema change; a production migration system is a
later design. `create_all` does not safely upgrade existing table definitions.

## Finished means

- [ ] Both small implementations and the shared tests can be rerun from written commands.
- [ ] The five questions contain concrete findings or explicit unknowns, with failures disclosed.
- [ ] A recommendation of at most one page explains the benefit/cost and smallest next step.
- [ ] A teammate has reviewed the example and decision; findings are linked from the issue.

The brief contains no experimental results. In Progress is the requested workflow
status. The timebox is an effort target, not a committed calendar due date.

References: [participant discussion](discussion_red_line.md),
[SQLModel overview](https://sqlmodel.tiangolo.com/),
[separate table/API models](https://sqlmodel.tiangolo.com/tutorial/fastapi/multiple-models/).
Context7 consulted December 15, 2026 using `/websites/sqlmodel_tiangolo`.
