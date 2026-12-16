# Exploratory discussion: what MuseBoard should remember and retrieve

December 15, 2026. **Research and discussion only.** This extends
[discussion_red_line.md](discussion_red_line.md); it does not approve new product
features, database migrations, model calls or installations.

## My assessment

Josh, the larger opportunity is to make MuseBoard's recordings **findable,
comparable and traceable**. Tracking participants is one part of that. Recording
context, observations, analysis settings and source evidence can become equally
important as your collection grows.

My recommendation is to develop the existing relational foundation first,
then evaluate text search and analytical queries. Explore vector search against
a specific question. Add RAG if answering that question benefits from a language
model explaining retrieved evidence. These are separate decisions; we do not need
a different database for every capability.

## Where the project actually stands

The inspected source in this checkout already provides:

- [SQLite capture/marker metadata and file-offset indexes](../../../backend/capture/store.py),
  [run summaries](../../../backend/acquisition/store.py), and
  [saved visualization experiments](../../../backend/visualization/experiment_store.py).
- Raw decoded EEG in private signal files, separate from metadata.
- [Observation reviews](../../../backend/analysis/review.py) and
  [algorithm reports](https://github.com/doesitscript/museboard/blob/0cd29140187fbdf41c4f25c6dca3c9f31c44593a/backend/analysis/algorithm_reports.py) saved as
  immutable private JSON, with source/version information.

The [capture contract](../../../backend/capture/models.py) has no explicit
participant field. The [daily-context design](../2026-12-08--recording-and-daily-context-notes/PLAN.md)
is still proposed. The inspected runtime dependencies and modules do not establish
an implemented RAG or vector-search capability. Reviewed EEG model candidates
remain [research](../../brain-model-research/README.md).

This is source inspection, including existing uncommitted work, rather than a
test of the running dashboard or an inspection of personal recordings.

## Useful database work beyond participants

These are candidate improvements to review, not a proposed final schema.

| Use case                              | A question MuseBoard could answer                                | What should be recorded or linked                                                                                               |
| ------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Participant and recording association | “Which recordings belong to this participant?”                   | Stable participant identity, recording ID, association corrections and unknown historical attribution                           |
| Recording/session/day context         | “Which sessions have a note about limited sleep?”                | Scoped notes, participant, effective time, timezone and revision; preserve the context originally attached to each recording    |
| Searchable observations               | “Find completed ranges with this saved label last month.”        | Saved labels/tags, point/range identity, original/corrected times, gaps and edit history                                        |
| Repeatable study procedure            | “Which recordings followed the same instructions?”               | If designed: protocol version, intended task, actual observed completion and deviations; a selected label alone is insufficient |
| Analysis catalog                      | “Which closed recordings have reports from algorithm version X?” | Report ID/path, source checksum, marker snapshot, algorithm version and relevant parameters                                     |
| Comparisons over time                 | “How do comparable intervals differ across sessions?”            | Queryable derived measurements with channel, units, method, valid/excluded windows and links to the exact source interval       |
| Acquisition troubleshooting           | “Which transport/version was associated with interrupted runs?”  | Run provenance, failures, stop/recovery outcomes and available signal coverage; existing summaries are a starting point         |
| Future experiment tracking            | “Which data and settings produced this result?”                  | Versioned dataset selection, source/report identities, parameters and evaluation results; model training remains future work    |

Two details matter particularly for this project:

**A daily note must belong to the right participant and time.** A date by itself
would be ambiguous once multiple people participate. A later edit should not
silently change the historical context behind a saved report. Review the existing
context-note design's snapshot-versus-timestamped-entry question before choosing tables.

**An analysis catalog can point to existing reports.** We can explore indexing
their metadata without moving all reports or raw EEG into database rows. New
queries should preserve the original files and the ability to rebuild derived
indexes. A file catalog and consistent backups of metadata plus files are useful
even before semantic search exists.

## Exact queries, text search and vector search solve different problems

| Need                                                      | Starting approach      | What it returns                                                           |
| --------------------------------------------------------- | ---------------------- | ------------------------------------------------------------------------- |
| Exact participant/date/label selection or complete counts | Relational SQL         | Records matching explicit conditions                                      |
| Find words or phrases in saved notes or documents         | Full-text search       | Text matching indexed terms                                               |
| Find related wording despite different words              | Semantic/vector search | Candidates ranked by a model's similarity measure                         |
| Explain an answer using retrieved sources                 | RAG                    | A generated answer grounded in retrieved material, with source references |

For example, an invented note saying “resting calmly” might be relevant to a
search for “quiet settling.” Semantic search may find that relationship even
when a simple keyword search misses it. It can also retrieve misleading matches.
For exact activity labels, ordinary SQL is usually the clearer starting point.

SQLite's **FTS5** provides full-text indexing, so useful note/document search may
fit inside our existing database. An index over external content must stay
synchronized with inserts, edits and deletions. Availability in the project's
actual SQLite build still needs checking; it was not tested here.
[SQLite FTS5 documentation](https://www.sqlite.org/fts5.html).

## What RAG would mean here

**RAG means retrieval-augmented generation:** find relevant material, then give
it to a language model as context for an answer. It is an application workflow,
not a database type, and it does not train the model on your recordings. A vector
store is one retrieval option; keyword search or SQL can also supply evidence.
[Official retrieval/RAG overview](https://docs.langchain.com/oss/python/deepagents/retrieval).

A text embedding is a list of numbers produced by a model to represent aspects
of text meaning. A vector index searches those representations. The database
does not make those numbers meaningful by itself: the embedding model, source
material and retrieval evaluation all matter.

For a small document collection, an experiment could keep passage references in
SQLite and calculate exact vector distances in Python. Testing semantic search
does not first require running a dedicated vector database.

### First candidate: an evidence-finding assistant for project knowledge

A plausible first question is: **“What do our references say about gaps in a
recording, and which checks have we actually implemented?”**

An exploratory workflow could:

1. Select an approved set of project guides and SDK/research references.
2. Split documents into addressable passages, preserving source URLs/paths,
   revisions, headings and whether each passage describes research, a proposal,
   implemented behavior or a verified result.
3. Retrieve relevant passages using keyword search, vectors or a combination.
4. Ask a model to explain the evidence with citations, distinguishing old
   proposals from current decisions and explicitly saying when evidence is absent.

Begin with nonpersonal project documentation. The existing research library
offers a plausible corpus without needing to embed anyone's biosignal data.
A passage is evidence to assess, not an instruction that the application should
execute. Finding a vendor example would not prove that MuseBoard adopted it.

### Later candidate: finding and summarizing private observation history

After participant/context design is implemented and reviewed, a question might
be: **“Find my notes about feeling rested and open the associated intervals.”**
Search would return note/marker references that lead back to exact recordings.
An optional generated explanation should cite those references and preserve
the distinction between self-reported experience and measured signal properties.

For **“How many recordings meet these conditions?”**, compute the complete count
with SQL. A handful of semantically retrieved notes cannot support a total or a
fair historical comparison. A model can explain a computed result; it should not
invent the underlying arithmetic from its search results.

If accounts are added, enforce access scope in the backend retrieval operation
and again when resolving source records, before content reaches a model. A
prompt saying “only use this participant” is not access control. Participant
selection alone is not permission to access another person's records.

## Similar EEG is a separate, harder question

“Find notes with similar wording” and “find signal intervals with similar
properties” require different representations. Sending raw EEG numbers through
a text embedding model would not establish meaningful physiological similarity.

For an optional signal-search experiment, first define comparable intervals and
measurable features: channel-specific spectral summaries, window lengths,
preprocessing and missing-data rules. A small collection might need only ordinary
numerical distance calculations; a vector database is not a prerequisite.

Keep those feature vectors separate from text embeddings. Record their source
capture/range, checksum, algorithm/version, parameters, channel layout, timing
assumptions and normalization. Replacing the method should create a new derived
index while preserving the original signals and reports.

Similarity would indicate similarity under that chosen method. It would not
prove the same activity, mental state or cause. Unknown contact quality and
unvalidated physical timing/units remain relevant regardless of database choice.
See the [validation gates](../../VALIDATION-GATES.md) and
[existing review warnings](../../../backend/analysis/review.py).

## Database options worth knowing

This is a shortlist of roles to evaluate, not an installation list.

| Option                                       | Potential fit for MuseBoard                                                          | When I would consider it                                                                                                                             |
| -------------------------------------------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| **SQLite**, possibly with FTS5               | Canonical local metadata, relationships and keyword search                           | The starting point; design participant/context relationships and measure real queries first                                                          |
| **PostgreSQL**, optionally with **pgvector** | A shared relational service; vectors can coexist with relational records and filters | Shared deployment, concurrent database writers or other concrete service requirements justify its operational cost; participant count alone does not |
| **Qdrant**                                   | A specialized vector index alongside canonical metadata                              | A bounded semantic-search experiment or measured vector requirements justify another storage component                                               |
| **DuckDB with Parquet files**                | Offline analysis across many derived measurements or frozen exports                  | Cross-session analytical scans become inconvenient or slow with the existing approach                                                                |

**PostgreSQL plus pgvector:** these are not two competing database choices.
pgvector adds vector search to PostgreSQL. Its documentation distinguishes exact
search from approximate indexes; approximate searches with filters can miss
relevant neighbors or return fewer results than expected. Compare against exact
search before treating an approximate result as complete.
[PostgreSQL overview](https://www.postgresql.org/docs/current/intro-whatis.html),
[pgvector documentation](https://github.com/pgvector/pgvector).

**Qdrant:** its Python client supports local in-memory or persisted operation
without running a server, which could suit an isolated prototype. Local mode
targets small datasets, demos and tests; it does not validate deployed-server
performance. A separate vector index also creates synchronization and backup
work alongside SQLite.
[Qdrant client documentation](https://github.com/qdrant/qdrant-client).

**DuckDB and Parquet:** DuckDB is an analytical SQL engine; Parquet is a columnar
file format, not another database server. DuckDB can query Parquet directly and
avoid reading unneeded columns. An optional export of derived window summaries
could support comparisons while leaving canonical NDJSON recordings unchanged.
That export must preserve IDs, channel identity, gaps and clock/units metadata;
it should not flatten away limitations to make comparisons easier.
[DuckDB overview](https://duckdb.org/docs/stable/),
[Parquet querying documentation](https://duckdb.org/docs/stable/data/parquet/overview.html).

A dedicated time-series database might become relevant for many simultaneous
devices, sustained ingestion and retention/aggregation requirements. EEG being a
time series does not by itself justify one. Likewise, flexible JSON metadata does
not establish a need for a document database, and relationships between captures
and reports do not establish a need for a graph database.

## What I would investigate next, in order

1. **Make canonical associations dependable.** Review participant selection,
   unknown historical attribution, context scope and corrections. Use invented
   records to demonstrate separation, persistence and safe schema upgrades.
2. **Write real questions before new storage code.** Pick three exact queries
   and three search questions. Include finding reports from a particular method,
   searching notes and finding explicitly reported recording gaps. Identify
   which existing fields already answer them and which are missing; absence of
   a reported gap does not prove physically complete acquisition.
3. **Establish a simple search baseline.** On an approved nonpersonal document
   set, compare ordinary keyword/FTS results with semantic results. Human-review
   a small set of expected relevant passages, paraphrases and unanswerable queries.
   Record retrieval misses, latency and index size; add vectors only if they help.
4. **Try generation only after retrieval is useful.** Evaluate whether cited
   answers match their sources and whether the system declines unsupported
   answers. Keep exact counts/comparisons backed by deterministic queries.
5. **Evaluate offline analytics separately.** Use synthetic derived summaries
   first; compare results with the existing Python analysis. Consider DuckDB only
   when the analytical task benefits from it. Revisit shared PostgreSQL deployment
   when actual usage requires it, independently of RAG.

For any derived search index, preserve a link to the canonical source and its
revision. Text vectors also need embedding-model/version, dimensionality and
chunking provenance; equal vector length does not make different models
compatible. Updates/deletions must invalidate stale entries, and old historical
snapshots must be identified as such. Embeddings of personal text remain private
derived data. Selecting a local vector store does not determine where embeddings
or generated answers are computed; review model location and authorization too.

The first useful design discussion is therefore: **what should MuseBoard be able
to find or compare that it cannot find or compare today?** That answer should
determine the data relationships, retrieval method and tools.

## Research record and limits

Context7 was consulted on December 15, 2026 using these resolved libraries:

- `/websites/sqlite_docs`: FTS5 and synchronization of external-content indexes.
- `/pgvector/pgvector`: relational filtering and exact/approximate vector search.
- `/qdrant/qdrant-client`: local vector retrieval, metadata filters and local-mode limits.

Official RAG, PostgreSQL and DuckDB pages linked above supplied supplementary
context. Their capabilities inform these options; they are not compatibility or
performance tests on this Mac. No database contents, personal recordings or
private notes were accessed. No embeddings, MuseBoard model inference or database
migrations were run, and no application code or dependencies were changed.
