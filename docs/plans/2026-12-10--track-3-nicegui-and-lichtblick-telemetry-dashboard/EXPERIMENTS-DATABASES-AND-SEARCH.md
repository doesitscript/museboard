# Experimenting with databases, search and RAG when they add value

## User direction

The user wants room to experiment with proper databases, retrieval-augmented
generation (RAG) and vector databases when they improve the experience, rather
than requiring them immediately. HVH-02 has user-reported Windows Server 2025,
64 GB RAM, RTX 5090 and fast storage. GPU/driver/model/runtime capability has not
been tested. No database service, model, embedding job or index is installed/run
by this planning pass. This exploratory direction does not replace DOE-91's pages.

SQLite is already a real transactional relational database. A person dropdown
and multiple named participants do not by themselves require replacing it.
Recommend keeping current SQLite metadata and canonical recording files for the
first useful screens. Design stable identities and repository boundaries so a
later storage change extends the system rather than rewriting all consumers.

## Plain-language choices and recommendations

| Option | What it does | Ideas for MuseBoard | Recommendation / trigger | Finished work / evidence | Rough progress | Work left |
| --- | --- | --- | --- | --- | --- | --- |
| Existing SQLite | Local structured metadata/markers, without a separate database server | Person/session lists; tags and recording filters; stable report/source lookup | Keep now; add reviewed attribution/index changes only when needed | Existing app uses SQLite; no new schema in this task | Existing foundation | Person-binding design, query/backup/regression evidence |
| SQLite full-text search (FTS5) | Finds words/phrases in notes and document text | Search observation labels; find troubleshooting notes; browse research by phrase | First search baseline when the text corpus exists; verify this runtime's FTS5 capability | Documentation researched; no index built | Idea/design | Select synthetic/public corpus, expected queries, bounded index and measured retrieval |
| PostgreSQL | Shared client/server structured database with stronger central concurrency needs | Shared experiment catalog; several operators editing metadata; centralized recording metadata without relocating raw files | Consider when actual concurrent writers/central-service needs justify operations, migrations and backups | Not installed/migrated | Future option | Define real bottleneck, compare against SQLite baseline and review reversible storage migration |
| PostgreSQL + pgvector | Adds similarity search over embedding vectors alongside relational IDs/filters | Find similarly worded notes; retrieve related research passages; combine person/session filters with meaning search | Preferred first vector candidate if semantic retrieval beats keyword baseline and PostgreSQL is justified | Upstream extension researched only | Future experiment | Pin extension/model, define corpus/quality/latency/resource criteria; no silent metadata migration |
| RAG | Retrieve source passages, then have a model answer with those references | “Which notes mention disconnect recovery?”; cited research assistant; help finding a saved observation | Begin with public/project documentation, not raw EEG or arbitrary private files; model generation only after retrieval is useful | No retrieval/model pipeline added | Idea | Ground-truth questions, source citations, no-answer cases, exact document/revision links and model/runtime review |
| Dedicated vector service | Separate search/index lifecycle from transactional metadata | Large independent research index; retrieval experiments with separate scaling; interchangeable search backend | Defer unless corpus/latency/concurrency measurements justify an extra service over the simpler baseline | No service chosen or installed | Deferred option | Evidence that pgvector/local search is insufficient; concrete service recommendation then, not user guesswork |
| Local GPU model/embeddings | Runs selected models on available GPU rather than a cloud route | Offline research lookup; local note embeddings; experimental assistant with measured costs | Reuse an existing suitable model route/runtime if available; otherwise research a bounded disposable experiment | Hardware reported, no installed model capability verified | Future experiment | Verify actual driver/GPU access, model/license, embedding compatibility and benchmark; do not infer from RTX model alone |

RAG is an answer workflow, not a database type. A vector database is a retrieval
component, not a replacement for capture identity, marker revisions, SQLite or
canonical recording files. Similar text does not mean similar brain activity.
Raw EEG similarity requires its own signal representation/validation research;
do not claim a notes-search experiment recognizes activities or proves causality.

## Experiments worth trying, in order

| ID | Experiment / recommended implementation | Ideas for use with MuseBoard | Finished work / evidence | Rough progress | Finish evidence / work left |
| --- | --- | --- | --- | --- | --- |
| X01 | Structured search/filter prototype using known synthetic metadata | Person + date + activity filters; find unassigned recordings; browse saved ranges | Existing metadata supports parts; new person/search UI not built | Proposal | Exact expected session IDs/results, no lost legacy records and useful screen feedback |
| X02 | Keyword search over public project/research notes | Find EEGLAB/EEGChain entries; search recovery explanations; surface linked references | Research intake exists; no FTS index | Proposal | Fixed evaluation questions and known relevant passages; measure against simple filename/tag lookup |
| X03 | Semantic retrieval over the same corpus | Find “signal went quiet” when a note says “stale stream”; related documentation suggestions; alternate wording support | No embeddings generated | Future | Compare relevant-result ranking against X02, pin corpus/model revisions, report misses and latency |
| X04 | Cited answers over retrieved public text | “Why is contact unknown?” with source links; explain a status field; summarize open validation work | No model answers implemented | Future | Every material claim linked to retrieved source, correct no-answer behavior and bounded model cost |
| X05 | Person/session-linked note search | Revisit observations for a person; jump from answer to marker/range; compare manually recorded context | Person attribution not implemented | Future design | Stable IDs and explicit corpus selection; no guessing owner, activity or report origin |
| X06 | Storage scalability comparison | Evaluate genuine shared-use needs; compare query/index/backup cost; plan a reversible migration | No bottleneck measured | Deferred until value | Same synthetic workload on candidate stores, backup/restore and source-contract parity before adopting |

Use the workstream progress rules: rough phases and completed/total criteria when
known; never percentages from review count. Expand each experiment into smaller
rows before implementation when it needs multiple passes. Build the recommended
smallest useful experiment in its reviewed scope, collect real feedback, and
discard an unhelpful index without losing canonical files or attribution.

## Sources and boundaries

- [SQLite appropriate uses](https://www.sqlite.org/whentouse.html) explains local
  storage versus client/server concurrency/centralization tradeoffs.
- [SQLite FTS5](https://www.sqlite.org/fts5.html) documents full-text indexing;
  available build options still need checking before implementation.
- [pgvector](https://github.com/pgvector/pgvector) is an extension for vector
  similarity search in PostgreSQL. No new version is selected in this research.

Next actor: design author/implementer for a concrete corpus-and-evaluation proposal
when the current pages make room for it, then reviewer for the scoped experiment.
No immediate user database choice is needed. Following AI must report usable
state/progress/work left, update the table and name next actor/authority before
passing the same instruction onward. Model calls and service installation remain
explicit executable work, not a consequence of merely documenting this interest.
