# SQL persistence evaluation: spike brief and rubric

Linear issue: [DOE-99](https://linear.app/doesitscript/issue/DOE-99/spike-evaluate-sql-persistence-libraries-and-migrations-for-museboard).

Prepared December 15, 2026. **Research task, not approval to migrate MuseBoard.**
The issue is indexed in [linear.md](linear.md). No candidate has been scored or
prototyped by preparing this brief.

## Decision to make

Should MuseBoard keep explicit `sqlite3` access, adopt SQLAlchemy Core, adopt
SQLAlchemy ORM, or use SQLModel? What schema-upgrade approach should accompany
that choice? Recommend the smallest approach that meets the next reviewed needs
while preserving existing recordings, markers and reports.

**Junior developer note:** It is reasonable to question how much evaluation is
necessary. This spike uses one small example to check assumptions before a
change becomes expensive to undo. “Keep what works” is a successful outcome.
We are buying confidence in a decision, not trying to use the most tools.

## Compare tools that do the same job

| Layer                 | Candidates                                                                     | Scope                                                                                                   |
| --------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| Python data access    | Current `sqlite3` plus explicit SQL; SQLAlchemy Core; SQLAlchemy ORM; SQLModel | Main comparison, initially on the same SQLite engine                                                    |
| Schema upgrades       | Reviewed, versioned SQL migrations; Alembic with SQLAlchemy-based metadata     | Compare separately, including compatibility with the shortlisted data-access approach                   |
| Operational database  | Current SQLite; PostgreSQL                                                     | Brief assessment of when shared deployment/concurrent writers justify a service; no server installation |
| Text/vector retrieval | SQLite FTS5; PostgreSQL with pgvector; Qdrant                                  | Brief assessment of future use cases and adoption triggers; no embedding or RAG implementation          |
| Offline analytics     | Existing Python/files; DuckDB and Parquet                                      | Brief assessment for cross-session analysis; no signal-format conversion                                |

SQLModel builds on SQLAlchemy and Pydantic. Alembic handles migrations; it is not
an alternative database engine. FastAPI and React remain the application stack.

**Junior developer note:** Comparing an ORM with a database engine would be like
comparing a steering wheel with a car. Hold SQLite constant for the main test so
we can tell what the Python library changes. Compare other layers on their own
requirements; do not put Qdrant and SQLite in one overall popularity ranking.

## Keep the investigation small

1. Read the current stores/models and use Context7 plus official documentation
   for compatible candidate versions. Record exact versions, relevant license
   terms, maintenance evidence and known limitations.
2. Review all four data-access options on paper. Prototype the existing baseline
   and **at most two promising challengers**, with the same small contract and
   inputs. Record why other options were deferred or rejected; do not invent
   implementation scores for them.
3. Compare migration approaches using the same synthetic legacy database and
   one additive participant-association change. Leave old associations unknown
   unless explicitly supplied in the fixture. This example is not a final schema.
4. Complete the evidence-backed rubric and a short recommendation. Give the
   future database/search/analytics options a use case, cost and adoption trigger,
   or a reason to defer. Stop at this decision; broader work is a follow-up.

Use invented participants and metadata, marker revisions and tiny synthetic
signal/report files. Cover a participant/date/label query, paired-marker edits,
report lookup, reopening, an invalid association, and failure during a transaction.
Define whether a query returns recordings or ranges so joins cannot inflate counts.
Keep SQL transactions and file recovery as separate concerns.

For performance, agree on a representative synthetic workload and an acceptable
latency/resource budget **before** measuring. Record row counts, repetitions,
machine, cold/warm conditions, query count, latency and memory. Apply identical
conditions to the baseline and finalists; do not extrapolate from tiny fixtures.

**Junior developer note:** “The tutorial ran” only proves that example ran. Our
important behavior includes preserving marker corrections and opening old
recordings. A single shared example makes the comparison fair and limits the work.

## Requirements that a score cannot override

Record each as **pass, fail or unverified**, with evidence. An unresolved required
gate prevents adoption, even if a candidate's numerical score looks attractive.

- Preserve recording/marker identifiers, original and corrected timestamps,
  revision history, gaps/open ranges, source hashes and existing API/report contracts.
- Demonstrate an upgrade from a synthetic old database and safe repeated startup;
  reopen old data and verify unchanged canonical signal/report files. Demonstrate
  failure handling and an isolated backup/restore route. Do not assume a downgrade
  can undo information loss.
- Verify paired database edits commit or roll back together. Do not claim SQL
  rollback also rolls back external files. Document connection/session ownership
  across request and writer threads/tasks; keep database work off the acquisition
  event path and preserve bounded recording input.
- Verify compatibility with the declared Python/FastAPI/Pydantic environment,
  typing/checks and documented platform targets; distinguish tested support from
  documentation-only claims. Exercise constraints on actual connections, including
  SQLite foreign-key enforcement if used; declarations alone are insufficient.
- Use disposable storage with explicit `MUSEBOARD_DB` and
  `MUSEBOARD_RECORDINGS_ROOT` for any application-level tests. Use no private
  recordings, credentials, hardware, paid/model calls or shared database services.
  Keep dependency experiments isolated from the root manifests and runtime.

**Junior developer note:** A faster tool cannot compensate for losing the edit
history that makes a recording understandable. These checks protect behavior
the product already promises. They also apply to improvements using plain SQL.

## Weighted rubric for the core data-access decision

Agree on these weights before trials. Each row asks for evidence, not a marketing claim.

| Criterion                                        | Weight | Evidence to collect for MuseBoard                                                                                                                      |
| ------------------------------------------------ | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Fit for queries and relationships                | 15     | Same participant/date/label query, unknown historical association and report lookup; inspect generated SQL, joins and indexes                          |
| Correctness and recovery                         | 20     | Constraint/error behavior, atomic paired-marker edits, rollback/reopen, connection ownership and database/file recovery boundaries                     |
| Schema evolution and existing-data compatibility | 15     | Old-fixture upgrade, JSON/default/NULL behavior, preserved IDs/history, repeated startup and backup/restore; account for migration-tool work           |
| Integration and architecture                     | 10     | FastAPI dependency lifetime, Pydantic/TypeScript API compatibility, typing and a contained replacement of store internals                              |
| Maintainability and learning effort              | 10     | Small code review and junior walkthrough: explain a query, an error, commit/rollback and one field change; inspect SQL visibility and debugging effort |
| Runtime behavior and concurrency                 | 10     | Same-workload query counts/latency/memory, bounded results, locking and concurrent read/write behavior; check for unnecessary repeated queries         |
| Testing and reproducibility                      | 5      | Isolated fixtures, deterministic failures, migration tests and repeatable commands with pinned versions                                                |
| Privacy and security                             | 5      | Parameter binding, safe dynamic query construction, participant filtering, explicit public response fields and safe logs; no private-data exposure     |
| Maintenance, documentation and licensing         | 5      | Current official docs, Python/dependency support, recent maintenance/security response evidence and applicable license obligations                     |
| Operating cost, portability and exit path        | 5      | Setup/upgrades, added dependencies/services, backup effort, conversion cost, database-specific features and a practical removal/restore path           |

**Junior developer note:** Fewer lines are useful when they remain understandable.
An ORM may reduce repetitive SQL while adding session and loading rules. Test
whether those rules help this team rather than assuming either approach wins.

### Scoring and evidence rules

- **0:** cannot meet the criterion; **1:** major shortcomings; **2:** possible with
  substantial workarounds; **3:** meets our needs; **4:** clear demonstrated benefit;
  **5:** exceptional benefit relevant to our requirements, supported by evidence.
- **U:** unverified. Do not turn missing evidence into a pass or a guessed score.
- For complete, comparable scorecards: **total = sum(weight × score / 5)**, out of 100. Do not publish a definitive ranking while applicable rows remain U.
- Mark a criterion N/A only when it is inapplicable to the whole comparison;
  explain why and renormalize shared weights. Otherwise record the tradeoff.
- Beside every score record the candidate/version, command or review evidence,
  observed result, limitation and extra work required. Distinguish tested results
  from documentation findings and assumptions.
- A close score is not a mandate to rewrite. Explain whether measured benefits
  justify conversion and ongoing costs. Record uncertainty and what could change
  the recommendation. Retaining the baseline with a targeted migration improvement
  is a valid outcome.

Use one result row per candidate and criterion:

| Candidate/version | Criterion         | Score or U | Evidence          | Limitation / additional work |
| ----------------- | ----------------- | ---------- | ----------------- | ---------------------------- |
| Not yet evaluated | Not yet evaluated | U          | No experiment run | Populate during the spike    |

**Junior developer note:** The numbers help expose different priorities; they do
not make judgment automatic. A useful conclusion might be “we gain little today,
so keep sqlite3 and revisit when this specific query or deployment need appears.”
That conclusion saves work and gives the team a reason it can explain later.

## Deliverables and completion criteria

- [ ] Record the baseline, candidate versions, shared example and declared workload/budget.
- [ ] Complete the small baseline/finalist trials and migration/recovery checks,
      recording actual commands/results and any blocked or unverified gates.
- [ ] Produce scored evidence for evaluated finalists and reasons for deferring others.
- [ ] Assess SQLite/PostgreSQL, FTS5/pgvector/Qdrant and DuckDB/Parquet within their
      separate roles; state the trigger for considering each, without installing them all.
- [ ] Write a short decision: keep/change/defer, expected benefit, costs, known gaps,
      data-preservation plan and the smallest next step. No migration is authorized
      merely by completing the spike; obtain a reviewed implementation design.
- [ ] Have the implementer and reviewer explain one query, one failed write and
      one old-data upgrade together. Update the issue with evidence; keep its link
      in this folder's `linear.md`.

A documented blocker can be a useful spike result when it explains what was
learned and the next check. It does not count as passing adoption criteria.
Record a time budget when scheduling the spike; no delivery date or effort
estimate has been committed here. This task creates the brief, not its results.

## References and documentation findings

- [Initial discussion](DISCUSSION.md), [participant follow-up](discussion_red_line.md),
  [exploratory storage/search discussion](discussion_red_line_exploratory.md).
- Current seams: `backend/capture/{models,store,manager,writer}.py`,
  `backend/acquisition/store.py`, `backend/analysis/{review,algorithm_reports}.py`,
  `backend/visualization/experiment_store.py` and `pyproject.toml`.
- [SQLAlchemy overview](https://docs.sqlalchemy.org/en/20/intro.html) and
  [session/concurrency guidance](https://docs.sqlalchemy.org/en/20/orm/session_basics.html):
  connection/transaction lifetime must be explicit; sessions are stateful and should
  not be shared across concurrent threads/tasks.
- [SQLModel separate models](https://sqlmodel.tiangolo.com/tutorial/fastapi/multiple-models/):
  database table models and input/public response models serve different contracts.
- [Alembic autogeneration](https://alembic.sqlalchemy.org/en/latest/autogenerate.html)
  and [SQLite batch migrations](https://alembic.sqlalchemy.org/en/latest/batch.html):
  generated migrations require review; some SQLite changes use table-copy workflows.

Context7 consulted December 15, 2026: `/sqlalchemy/sqlalchemy`,
`/websites/sqlmodel_tiangolo`, `/websites/alembic_sqlalchemy_en`. These findings
inform the rubric; no candidate compatibility, performance or migration result
has been established by this documentation task.
