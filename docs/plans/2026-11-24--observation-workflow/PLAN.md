# Concurrent markers and useful activity analysis

Status: **draft / not implemented by this packet**. Keep the existing first-pass
recording/review capability; build follow-ups in small reversible increments.

**Apply:** add tests, then narrowly improve annotation reliability, readability
and condition comparisons. **Verify:** real local API/SQLite/file integration
with synthetic streaming, followed by explicitly scheduled hardware trials.
**Undo:** detach each optional capability while preserving captures, marker history
and saved reports. **Change class:** reversible application changes; any schema
migration needs a separate backup/compatibility step before implementation.

## What was actually unavailable

The development API was not running during the earlier probe. There was no
observed SQLite-lock error. The database was inspected read-only to check saved
marker metadata. These are different events from write contention.

Current code already exposes marker creation over HTTP. Dashboard clicks and
command-line callers can use the same service. Short SQLite transactions and a
process-local `RLock` coordinate existing capture mutations, but concurrent-client
latency, retry duplication and conflicting edits are not comprehensively validated.

```mermaid
flowchart LR
  A[Dashboard button] --> S[One local FastAPI service]
  B[curl or CLI caller] --> S
  C[Another local API client] --> S
  S --> M[Capture manager: validate and coordinate]
  M --> D[(Local SQLite metadata / markers)]
  Q[Acquisition] --> W[Bounded sample writer]
  W --> F[Private signal files]
  W --> D
  D --> R[Read / review / export]
  F --> R
```

This is concurrent access through an application service, not multiple programs
editing the database file independently. The hardware/session state belongs to one
service process; adding multiple Uvicorn workers is not a scalability fix here.

## Existing API operation

With the app running, inspect `GET /api/captures` and choose an active capture ID.
This example **creates a real point marker when executed**:

```bash
curl --fail-with-body -X POST \
  'http://127.0.0.1:8000/api/captures/<capture-id>/markers' \
  -H 'Content-Type: application/json' \
  -d '{"kind":"point","label":"invisible_light_manipulation","tags":["incantation_observation"]}'
```

Replace `<capture-id>` first. With no explicit time, the service assigns the
current capture offset; a program that needs original click timing can supply
`clicked_at`. A stopped recording requires an explicit valid `at_seconds`.
Success returns HTTP 201 and the saved marker. Check it through
`GET /api/captures/<capture-id>/markers`; HTTP failure is not a saved marker.
No dedicated ergonomic marker CLI exists yet. The dashboard refreshes active
capture metadata on a one-second poll; this is not immediate cross-client push.

## Gap map and priorities

| Priority / ID | Existing foundation | Missing capability / next step | Gate before relying on it |
| --- | --- | --- | --- |
| P0 / ANN-01 | HTTP marker endpoint and transaction boundaries | Concurrent dashboard/API callers during continuous sample writing | No lost accepted markers, bounded latency, increasing sample counts and exact accepted IDs after reopening. Measure p95 under stated load; choose threshold from that result. |
| P0 / ANN-02 | Original click and revision metadata | Idempotency keys and stale-edit conflict policy | Retries create one marker; two corrections cannot silently erase each other's intent. Decide behavior before migration. |
| P0 / ANN-03 | Visible errors, saved marker table | Clear pending/saved state and restart/offline diagnostics | Successful response corresponds to persisted record; server down differs from validation failure and database contention. Reload during opening-marker request has explicit behavior. |
| P1 / VIS-01 — partial implementation | Centered live waveforms, selectable half-range, clipping/missing counts | Physical time-axis/clock gaps still need validation; [implemented display scope](../../dashboard/DESIGN-REVIEW.md). | Synthetic changes magnify without modifying samples; missing channel values leave gaps. This is not a physical-loss or contact-quality pass. |
| P1 / DATA-01 | Presets, range export, saved review | Repeatable baseline/activity protocol and session notes | Rest/comparison intervals preserved, context included, no implicit labels from draft controls. |
| P1 / ANA-01 | Per-interval PSD/relative alpha | Cross-interval/session comparisons | Summaries trace to source and exclusions; no causal or activity-recognition claim. |
| P2 / REP-01 | Saved source files and known-frequency tests | Deterministic replay and offline/online feature parity | Identical preprocessing/clock/channel contracts; validated interruptions and reset boundaries. |
| P3 / ML-01 | Labeled intervals | Optional supervised baseline and feedback | Split by session/day before fitting, no overlap leakage, include rest/abstention and compare held-out performance. |

Hardware contact/timing validations remain prerequisites for event-locked claims;
they need separately controlled evidence. Existing synthetic fixtures cannot
certify these. Do not block ordinary annotation testing on model training.

## Tests before changes

```mermaid
sequenceDiagram
  participant A as Dashboard-like client
  participant B as CLI-like client
  participant API as Local API
  participant DB as Metadata store
  A->>API: Create point with request identity
  B->>API: Create another point during streaming
  API->>DB: Short coordinated transactions
  DB-->>API: Durable marker IDs
  API-->>A: Saved marker / explicit error
  API-->>B: Saved marker / explicit error
  A->>API: List markers / reopen
  API-->>A: Both accepted markers and revisions
```

Proposed integration scenarios:

1. Run actual local HTTP service with synthetic acquisition, two independent HTTP
   clients and simultaneous marker writes/status reads. Verify every 201 response
   reopens exactly once, sample writer progresses and no raw values enter logs.
2. Hold a database write transaction deliberately; assert bounded, actionable failure
   and retained capture rather than hanging indefinitely. Release and verify recovery.
3. Drop the marker response after server persistence; retry with a request identity.
   Verify deduplication. Also test opening-marker reload and failed-stop feedback.
4. Concurrently edit one revision; assert the selected conflict contract. Keep paired
   ranges and original times/history consistent in one transaction.
5. Restart service during writing, reopen the incomplete capture, and add an explicit
   retrospective marker. Never manufacture a continuation of the old device clock.

## Storage decision and evidence required

Keep local SQLite initially; no evidence in this incident justifies replacing it.
WAL can allow readers alongside a writer but does not create multiple simultaneous
writers. Current code does not configure WAL explicitly. Evaluate transaction
duration, busy timeout, bounded request retries and indexing with ANN-01/02 tests
before changing configuration. Persist raw signals in their separate append-only
files; avoid long analysis transactions holding annotation access.

Do not place the active SQLite file on the public SMB share. Keep all database-file
access on its host and use the API from clients. If later deployment needs multiple
service instances or sustained independent writers, evaluate PostgreSQL behind the
same capture/marker contracts with an explicit migration plan.
[SQLite concurrency](https://www.sqlite.org/wal.html),
[network access guidance](https://www.sqlite.org/useovernet.html),
[when a client/server database fits](https://www.sqlite.org/whentouse.html).
These official sources were retrieved through Context7 `/websites/sqlite_docs`.

## Diagram inventory and dependencies

- Current concurrent annotation architecture: first diagram above.
- Proposed acknowledgement/verification sequence: second diagram above.
- Offline, live, observation and evaluation workflows:
  [study diagram index](../../studies/bedroom-bci/WORKFLOWS.md).
- Related code/source seams and future BCI-01…06 candidates:
  [application mapping](../../studies/bedroom-bci/MUSEBOARD-APPLICATION.md).

No new infrastructure, remote endpoint, database mode or classifier was installed
by this plan. A future implementation should record actual load/latency results,
the chosen conflict policy, and a rollback that preserves private data.
