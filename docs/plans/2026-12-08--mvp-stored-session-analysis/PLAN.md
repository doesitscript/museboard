# MVP Stored-Session Spike Analysis — Implementation Plan

> December 10, 2026: The user subsequently authorized an agent-designed, bounded
> teaching implementation through the UI. The placeholder-only/user-owned TODO
> instructions below are historical and superseded for this teaching slice.
> [Current implementation and verification](../2026-12-08--mvp-stored-session-analysis_Teaching/RUNNING-DEMO.md).


Status: **approved scaffold; spike-detection algorithm intentionally left for
the user to implement**.

## Goal

Create a reusable offline algorithm framework and a dashboard section for
reviewing spike-analysis output on the saved blink-test recording. Keep
algorithm registration, capture selection, API dispatch and presentation
independent so additional algorithms can be added without changing capture
storage or acquisition.

The framework and user interface are scaffolded, but the spike-detection
algorithm is deliberately a placeholder. Until the user implements it, the
result must say that analysis is pending and must never imply that no spikes
were found.

## Scope

### In scope

- A first-party algorithm registry with stable IDs, versions, typed results and
  independent dispatch.
- One placeholder algorithm entry: **blink-test spike candidates**. The user
  implements its signal-processing logic separately.
- Static/offline analysis of stopped recordings only.
- Use the saved blink-test recording marked with both `single-blink` and
  `triple-blink`; do not select the newest recording as a fallback.
- A new front-page section to choose that recording, run a registered algorithm
  and view candidate spike output or an explicit pending/no-session state.
- Bounded reads and existing source/provenance checks.
- Immutable, content-identified derived result storage when an algorithm
  produces a completed result.
- Synthetic tests first; hardware limits remain separately identified.
- Reuse existing capture and report conventions where applicable.

### Out of scope

- Analysis of an active recording or live/rolling algorithm execution.
- Automatic selection of a newest or "best" session, or substitution of another
  recording when the blink-test recording is missing or ambiguous.
- Trained models, MRI data, audio, causal claims or clinical conclusions.
- Claims that spikes identify an activity, mental state, cause or contact quality.
- Implementing the spike-detection logic in this scaffold.

## Existing contracts to reuse

- `backend/capture/models.py` for capture status and marker metadata.
- `backend/capture/store.py` for persisted capture discovery.
- `backend/capture/samples.py` and `samples.ndjson` for canonical source rows.
- `backend/analysis/models.py` and `backend/analysis/review.py` for existing
  stopped-capture, checksum, warning and immutable-report conventions.
- `recordings/<capture-id>/analysis/` for private derived reports.
- Existing capture APIs and the front-page React composition.

Keep algorithm-specific work out of acquisition. Extend existing source and
report contracts instead of duplicating capture parsing, marker semantics or
storage behavior.

## Blink-test recording selection

The target is the saved blink-test recording documented in the project status:
the recording whose marker labels include both `single-blink` and
`triple-blink`. Use these labels to recognize the intended capture without
embedding a private capture ID in source code. Only stopped, failed or
interrupted recordings are eligible.

The dashboard may preselect the capture when exactly one match exists. When
there are zero matches, show that the blink-test recording is unavailable.
When there are multiple matches, require an explicit choice. Never silently
substitute another session, live data or synthetic data.

Use the whole blink-test recording for this first pass. Do not silently narrow
analysis to a marker range. Preserve the marker snapshot as source context if
the completed result contract includes it.

## User-owned algorithm

Register the placeholder as `blink_spike_candidates` version `1.0.0`. It
advertises `implementation_pending` and returns an explicit pending result with
no candidate list. This means "not implemented", not "no spikes".

The user will implement the actual detector separately. The scaffold provides
typed candidate output fields (channel, elapsed seconds and amplitude), but
does not prescribe detection thresholds, filtering, event merging or scientific
interpretation.

The implementation must remain offline and detached from Bluetooth acquisition.
It must not infer clinical state, activity, cause or contact quality from the
signal. Keep channel units, timing uncertainty and other validation limits
visible when the user implementation becomes available.

## Scalable architecture

Add purpose-specific modules, not a second broad capture-analysis implementation:

```text
backend/analysis/
  algorithms.py          # registry, dispatch protocol and result contract
  source.py              # bounded, checksum-identified stopped-capture input
  spike_candidates.py    # user-owned TODO; placeholder only
  models.py              # existing observation review types
  spectral.py            # existing bounded spectral primitives
  review.py              # existing capture/range/source/report orchestration
  api.py                 # reviews plus algorithm registry/dispatch routes
frontend/src/analysis/
  analysis-types.ts      # typed API contracts
  analysis-api.ts        # centralized HTTP client adapter
  SpikeAnalysisPanel.tsx # front-page blink-test selection and result view
```

Future algorithms should declare a stable ID and version, supported source and
session requirements, typed input/result contracts, bounded processing limits,
warnings and claim limits. Keep blink-test capture recognition separate from
algorithm registration: selection chooses the source, while dispatch chooses
how to analyze it. The registry must not be coupled to one algorithm's result
shape. Each new result schema must have a matching frontend decoder and
presentation renderer before the dashboard offers it.

## API shape

The scaffold exposes:

- `GET /api/analysis/algorithms`
- `POST /api/analysis/captures/{capture_id}/algorithms/{algorithm_id}`
- `GET /api/analysis/captures/{capture_id}/algorithms/{algorithm_id}/results`
- `GET /api/analysis/captures/{capture_id}/algorithms/{algorithm_id}/results/{report_id}`

The registry route returns stable IDs, versions, names and implementation
status. The run route accepts only a stopped capture and never starts or stops
acquisition. Every operation has a stable operation ID.

The pending placeholder returns the selected capture ID/status, algorithm ID
and version, a pending status, an explanation and an empty candidate array.
Do not report an empty candidate array as a completed "no spikes" result.

Results include source identity, marker snapshot and warnings, and are persisted
as immutable, content-identified reports. The scaffold's report routes also
save the explicit pending result so it can be reopened.

## Front-page presentation

The front page adds a distinct stored-session analysis section. It should:

- Identify the blink-test recording by its `single-blink` and `triple-blink`
  labels and show recording date, status and sample count.
- Allow an explicit choice if multiple labeled matches exist.
- List registered algorithms with their implementation status.
- Show the pending placeholder distinctly from completed analysis and never
  display an empty candidate list as proof that no spikes exist.
- When implemented, show candidate time, channel and amplitude and provide a
  route to reopen the immutable result.
- Surface missing/ambiguous-session and unreadable-source errors honestly.
- Keep synthetic/live evidence and physical timing/units/contact limits explicit.

## Test plan

Tests should be written red-first for application behavior.

### Session selection and algorithm scaffold

- No stopped capture with both blink labels shows an explicit unavailable state.
- The blink-test capture is identified by marker labels, not a hard-coded ID.
- When multiple matches exist, the UI requires an explicit capture choice.
- Active capture is excluded and the API refuses direct analysis requests.
- Registry metadata exposes algorithm ID, version and implementation status.
- The placeholder returns `implementation_pending`; no empty result is called
  "no spikes".
- Unknown algorithms and unreadable/unknown captures return explicit errors.
- Adding another registered algorithm does not alter capture storage.

### User-owned spike algorithm (separate implementation)

- Implement and test signal processing against synthetic data independently.
- Verify candidate channel/time/amplitude bounds and all source warnings.
- Verify source checksum and marker snapshot create a stable immutable result ID.
- Retries produce the same report ID; concurrent publication cannot replace a
  saved result.
- Do not use personal recordings as committed fixtures.

### API/UI

- The front-page panel selects the blink-test recording and displays the pending
  algorithm result honestly.
- A completed implementation can generate and reopen an immutable report.
- Active capture cannot be selected for generation.
- No-session, ambiguous-session and unreadable-source states are honest.
- Existing capture/review tests remain compatible.
- Existing 80% coverage gates remain unchanged.

## Verification

Run the focused checks during scaffold work, then the project portable checks:

```text
uv run pytest backend/tests/analysis/
npm run test:frontend
npm run check:all
npm run build
npm run e2e
```

Live acceptance is separate. A synthetic pass does not validate Muse channel
units, physical timing, packet loss, electrode contact or the occurrence of a
real blink. Use only an explicitly authorized bounded capture and report stored
session evidence separately from physical gate evidence.

No test fixture should represent the user's real biosignal or be copied into
prompts, logs or Git.

## Definition of done

- The intended blink-test recording is recognized from its labels without a
  source-code capture ID or fallback to another session.
- The front page lists the target session and registered algorithms and can
  display the placeholder result.
- The placeholder clearly reports that spike detection remains unimplemented.
- Future algorithms can register without changing capture storage or acquisition.
- Existing capture, review, API, frontend and coverage contracts remain intact.
- Missing/ambiguous-session states are explicit.
- The user's algorithm is tested separately; synthetic checks do not certify
  real blink or hardware interpretation.

## Reversibility

Keep the registry, blink-session recognition, routes and frontend entry point
detachable. Algorithm files and analysis reports must not modify canonical
samples or markers. Removing the analysis capability should leave acquisition,
captures, manifests, NDJSON, CSV exports and observation markers unchanged.
