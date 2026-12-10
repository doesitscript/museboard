# Blink Identification & Workflow Design

> [!NOTE]
> No prior Mermaid architecture or workflow documentation existed for blink identification in MuseBoard. This document captures both blink-related paths currently in the repository and keeps their implemented versus scaffolded status explicit.

MuseBoard has **two separate offline blink-identification paths** over saved local captures (`data/museboard.sqlite` and `recordings/<capture-id>/samples.ndjson`). Neither path runs in the live Bluetooth/OpenMuse acquisition loop or modifies raw capture files:

1. **Path A — Visualization Blink-Sync Anchors (Implemented):**
   An inspectable off-loop `AF7`+`AF8` peak detector (`backend/visualization/sync_anchors.py`) exposed at `POST /api/visualization/captures/{capture_id}/sync-candidates`. It proposes **unconfirmed** single-blink and triple-blink candidates to help a human pick relative alignment anchors (`linked_playback_offset`) between separate recordings.
2. **Path B — Stored-Session Spike Analysis (Scaffolded / User-Owned Placeholder):**
   An offline algorithm registry and immutable-report workflow (`backend/analysis/`) paired with a front-page selector (`frontend/src/analysis/SpikeAnalysisPanel.tsx`) that discovers stopped blink-test captures labeled with both `single-blink` and `triple-blink`. The registered `blink_spike_candidates` (`1.0.0`) entry point intentionally returns `implementation_pending` until the spike-detection algorithm is implemented separately.

---

## 1. High-Level System Overview

```mermaid
flowchart TB
  subgraph Storage["Private Local Capture Storage (Read-Only, Gitignored)"]
    DB["data/museboard.sqlite (captures, markers, tags)"]
    NDJSON["recordings/capture-id/samples.ndjson (canonical EEG rows)"]
  end

  subgraph PathA["Path A: Visualization Blink-Sync Anchors (Implemented)"]
    SyncAPI["POST /api/visualization/captures/id/sync-candidates"]
    SyncDet["sync_anchors.py (AF7+AF8 peak & triple-blink detector)"]
    Human["Human Review (confirmed=False candidates)"]
    Anchor["Manual or confirmed marker (sync_anchor:blink_pulse)"]
    Offset["compute_sync_offset_us -> linked_playback_offset only"]
    Overlay["MarkerOverlayChannel + DualDeltaProcessor (shared_clock NEVER granted)"]
  end

  subgraph PathB["Path B: Stored-Session Spike Analysis (Scaffolded / Pending)"]
    UI["SpikeAnalysisPanel.tsx (requires single-blink + triple-blink labels)"]
    AlgoAPI["POST /api/analysis/captures/id/algorithms/blink_spike_candidates"]
    Source["AnalysisSource (SHA-256 fingerprint, bounds, verify_unchanged)"]
    Spike["BlinkSpikeCandidates.run (status=implementation_pending)"]
    Report["Immutable Report JSON (0o600, SHA-256 ID)"]
  end

  DB --> SyncAPI
  NDJSON --> SyncDet
  SyncAPI --> SyncDet
  SyncDet --> Human
  Human --> Anchor
  Anchor --> Offset
  Offset --> Overlay

  DB --> UI
  UI --> AlgoAPI
  DB --> Source
  NDJSON --> Source
  AlgoAPI --> Source
  Source --> Spike
  Spike --> Report
```

---

## 2. Path A: Blink-Sync Candidate Detection Pipeline (Implemented)

Implemented in [sync_anchors.py](../backend/visualization/sync_anchors.py) and mounted in [backend/visualization/api.py](../backend/visualization/api.py#L661-L683).

```mermaid
flowchart TD
  Start["POST /api/visualization/captures/id/sync-candidates"] --> Lookup["CaptureStore.get(capture_id)"]
  Lookup -->|Not found| Err404["HTTP 404 (VizNotFoundError)"]
  Lookup -->|Found| CheckSamples{"sample_count > 0 and samples.ndjson exists?"}
  CheckSamples -->|No| Err409a["HTTP 409 (EmptyCaptureSyncError: empty_capture)"]
  CheckSamples -->|Yes| Read["read_samples(samples.ndjson, offset=0, allow_partial=True)"]

  Read --> Extract["_extract_frontal_series: keep finite AF7 / AF8, average (AF7+AF8)/2"]
  Extract -->|No frontal samples| Err409b["HTTP 409 (EmptyCaptureSyncError)"]
  Extract -->|Series ready| Baseline["Compute median(frontal) and mag = abs(frontal - baseline)"]

  Baseline --> Loop["For idx = 0 .. n-1 over extracted frontal series"]
  Loop --> AmpGate{"amp >= threshold_uv (default 75.0 uV)?"}
  AmpGate -->|No| Loop
  AmpGate -->|Yes| LocalMax{"amp >= mag[idx-1] and amp > mag[idx+1]?"}
  LocalMax -->|No| Loop
  LocalMax -->|Yes| Refractory{"t_sec - last_time < min_distance_sec (0.25 s)?"}
  Refractory -->|Yes, and amp > last peak_uv| Replace["Replace prior BlinkCandidate (sample_index=idx, confirmed=False)"]
  Refractory -->|Yes, and amp <= last peak_uv| Loop
  Refractory -->|No| Append["Append BlinkCandidate(at_seconds, peak_uv, sample_index=idx, confirmed=False)"]
  Replace --> Loop
  Append --> Loop

  Loop -->|Done| Triple["_group_triple_blinks: check consecutive triplets (p2 - p0 <= 2.5 s)"]
  Triple -->|Match| EmitTriple["Emit TripleBlinkSequenceCandidate(anchor=p0, confirmed=False); idx += 3"]
  Triple -->|No match| StepOne["Advance window: idx += 1"]
  EmitTriple --> Triple
  StepOne --> Triple

  Triple -->|Done| Resp["Return BlinkSyncCandidatesResponse (alignment_semantics=linked_playback_offset)"]
  Resp --> Confirm["User manually confirms or adds sync_anchor:blink_pulse marker"]
  Confirm --> DeltaUs["compute_sync_offset_us(anchor_a, anchor_b) = round((t_B - t_A) * 1e6)"]
```

### Key Path A Implementation Details

- **Index semantics (`sample_index=idx`):** `idx` is the 0-based position in the extracted frontal series (`_extract_frontal_series`), which matches the raw capture row index only when no rows were skipped for missing/non-finite `AF7` and `AF8` values.
- **No automatic clock promotion:** Every returned `BlinkCandidate` and `TripleBlinkSequenceCandidate` carries `confirmed: Literal[False] = False`. Even after a user confirms or adds a `sync_anchor:blink_pulse` marker, [marker-channel.ts](../frontend/src/visualization/marker-channel.ts#L13-L55) only shifts displayed overlay timestamps by `syncOffsetUs / 1_000_000`, and [delta.py](../backend/visualization/transforms/delta.py#L12-L16) keeps coherence and Hilbert phase difference hard-gated to `shared_clock` (`None` + `"blocked_independent_clocks"` for separate recordings).
- **HTTP validation & status codes:** Negative or non-finite `threshold_uv` / `min_distance_sec` return HTTP `422`; missing captures return `404`; empty captures or captures with zero finite `AF7`/`AF8` samples raise `EmptyCaptureSyncError` (mapped to HTTP `409`).

---

## 3. Path B: Stored-Session Blink Spike Analysis Workflow (Scaffolded)

Designed in [PLAN.md](plans/2026-12-08--mvp-stored-session-analysis/PLAN.md) and implemented as a reusable scaffold across `backend/analysis/` and `frontend/src/analysis/`.

```mermaid
sequenceDiagram
  actor User
  participant UI as SpikeAnalysisPanel
  participant CapAPI as Capture API
  participant AnaAPI as Analysis API
  participant Src as AnalysisSource
  participant Algo as BlinkSpikeCandidates
  participant Store as Report Store

  User->>UI: Open Stored-Session Analysis panel
  UI->>CapAPI: GET /api/captures & markers per non-recording capture
  UI->>UI: Filter captures having both single-blink and triple-blink labels
  UI->>AnaAPI: GET /api/analysis/algorithms
  AnaAPI-->>UI: blink_spike_candidates v1.0.0 (status=implementation_pending)

  User->>UI: Select capture (explicit choice if multiple) and click Run
  UI->>AnaAPI: POST /api/analysis/captures/id/algorithms/blink_spike_candidates
  AnaAPI->>Src: load_analysis_source(captures, capture_id)
  Src->>Src: Reject active recording, symlinks, >4 channels, >1,000,000 samples
  Src->>Src: Compute source_sha256 & marker_snapshot_sha256
  Src-->>AnaAPI: Validated AnalysisSource
  AnaAPI->>Algo: run(source)
  Algo-->>AnaAPI: SpikeAnalysisPayload(status="implementation_pending", candidates=())
  AnaAPI->>Src: verify_unchanged()
  AnaAPI->>Store: publish_run -> atomic 0o600 JSON at recordings/id/analysis/algorithms/blink_spike_candidates/report_id.json
  Store-->>UI: AlgorithmRunResult (report_id = SHA-256 of canonical content)

  User->>UI: Reopen saved report later
  UI->>AnaAPI: GET /api/analysis/captures/id/algorithms/blink_spike_candidates/results/report_id
  AnaAPI->>Store: get_report (verifies capture_id, algorithm_id, and SHA-256 digest)
  Store-->>UI: Immutable AlgorithmRunResult
```

### Key Path B Implementation Details

- **Strict session matching (no fallback):** `loadBlinkSessions` and `isBlinkTestSession` in [SpikeAnalysisPanel.tsx](../frontend/src/analysis/SpikeAnalysisPanel.tsx#L198-L221) include only captures where `status !== "recording"` and trimmed, lowercased marker labels/tags contain **both** `single-blink` and `triple-blink`. It never falls back to the newest capture.
- **Pending honesty contract:** [spike_candidates.py](../backend/analysis/spike_candidates.py#L14-L35) intentionally performs no detection and returns `status="implementation_pending"` with `candidates=()`. Both backend and UI treat this as "analysis not yet implemented", never as "no spikes found".
- **Bounded & immutable storage:** [source.py](../backend/analysis/source.py#L14-L120) enforces `MAX_CHANNELS = 4`, `MAX_SELECTED_SAMPLES = 1_000_000` (from [models.py](../backend/analysis/models.py#L16-L17)), symlink rejection, and post-run `verify_unchanged()`. [algorithm_reports.py](../backend/analysis/algorithm_reports.py#L83-L126) persists reports atomically via `NamedTemporaryFile` + `os.fsync` + `os.link` with `0o600` file permissions inside `0o700` folders.

---

## 4. Side-by-Side Comparison

| Aspect | Path A: Visualization Blink-Sync Anchors | Path B: Stored-Session Spike Analysis |
| --- | --- | --- |
| **Status** | **Implemented** | **Scaffolded (`implementation_pending`)** |
| **Primary goal** | Propose frontal blink anchors to manually offset two recordings for visual comparison | Run user-owned offline spike detection on a labeled blink-test recording and store immutable reports |
| **Backend entry point** | [sync_anchors.py](../backend/visualization/sync_anchors.py) | [spike_candidates.py](../backend/analysis/spike_candidates.py) |
| **API route(s)** | `POST /api/visualization/captures/{capture_id}/sync-candidates` ([visualization/api.py](../backend/visualization/api.py#L661-L683)) | `/api/analysis/algorithms` & `/api/analysis/captures/{capture_id}/algorithms/{algorithm_id}...` ([analysis/api.py](../backend/analysis/api.py#L33-L69)) |
| **Frontend consumer** | [marker-channel.ts](../frontend/src/visualization/marker-channel.ts) (`sync_anchor:blink_pulse`) | [SpikeAnalysisPanel.tsx](../frontend/src/analysis/SpikeAnalysisPanel.tsx) |
| **Defaults / bounds** | `DEFAULT_THRESHOLD_UV = 75.0`, `DEFAULT_MIN_DISTANCE_SEC = 0.25`, `DEFAULT_TRIPLE_WINDOW_SEC = 2.5` | `MAX_CHANNELS = 4`, `MAX_SELECTED_SAMPLES = 1_000_000`, `MAX_REPORT_BYTES = 16 MiB` |
| **Output & storage** | Ephemeral `BlinkSyncCandidatesResponse` (`confirmed=False`) | Content-addressed immutable JSON under `recordings/<id>/analysis/algorithms/blink_spike_candidates/` |
| **Synthetic test coverage** | [test_delta_and_sync.py](../backend/tests/visualization/test_delta_and_sync.py#L584-L716) | [test_algorithm_api.py](../backend/tests/analysis/test_algorithm_api.py) |

---

## 5. Guardrails & Open Validation Limits

- **Synthetic vs. hardware evidence:** Unit and API tests exercise synthetic Gaussian pulses (`_make_blink_rows`) and synthetic captures. As recorded in [STATUS.md](STATUS.md#L130-L142), hardware validation gates `N13`, `N14`, and `N17` remain open, so channel units, packet loss, physical timing, and electrode contact quality are not independently certified.
- **No clinical or activity claims:** Detected peaks and future spike candidates are exploratory signal events only (`SOURCE_WARNINGS` in [source.py](../backend/analysis/source.py#L20-L24)).
- **Private data isolation:** Saved captures (such as the `2026-12-01` labeled blink-test capture `9a507a1cc7834a7cb080d9f995a3d538`) live in gitignored local storage (`data/museboard.sqlite` and `recordings/`) and must never be committed to Git or test fixtures.
