# MVP Stored-Session Analysis — Implementation Plan

Status: **draft / planning only (not yet approved for implementation)**.

## Goal

Create the first reusable offline analysis capability for a stored Muse
session. The system should select one session deterministically, run a named
algorithm against its canonical NDJSON samples, publish a typed immutable
result, and expose that result through existing private capture storage.

This MVP establishes an extension pattern for future algorithms. It does not
provide a general session recommendation engine or classify a user's mental or
physical state.

## Scope

### In scope

- One first-party algorithm registry or equivalent typed dispatch seam.
- One starting algorithm: **relative alpha summary**.
- Static/offline analysis of a stopped recording only.
- Deterministic MVP session selection.
- Bounded reads and existing source/provenance checks.
- Immutable, content-identified derived result storage.
- Synthetic tests first, with `TODO N18` hardware limits where applicable.
- Small API/UI presentation that reuses existing capture review behavior.

### Out of scope

- Analysis of an active recording.
- Live or rolling algorithm execution.
- Selecting and comparing multiple sessions.
- Robust ranking by age, labels, ranges, duration, quality, or user intent.
- Trained models, MRI data, audio, causal claims, or clinical conclusions.
- Claims that relative alpha represents focus, calmness, activity, or contact quality.

## Existing contracts to reuse

- `backend/capture/models.py` for capture status and marker metadata.
- `backend/capture/store.py` for persisted capture discovery.
- `backend/capture/samples.py` and `samples.ndjson` for canonical source rows.
- `backend/analysis/models.py` for typed review data and limits.
- `backend/analysis/spectral.py` for bounded Welch/alpha/window logic.
- `backend/analysis/review.py` for stopped-capture, range, checksum, warning,
  and immutable-report behavior.
- `recordings/<capture-id>/analysis/` for private derived reports.
- Existing observation review components and capture APIs for presentation.

Implementation should extract or extend these contracts rather than duplicate
capture parsing, range semantics, or report storage.

## MVP session selection

The selector returns exactly one stored capture and one optional completed range.
It runs locally from SQLite capture metadata and marker metadata.

### Selection rule

1. Find persisted captures with `status` in
   `stopped`, `failed`, or `interrupted`.
2. Prefer a completed range with valid boundaries and at least 1024 source
   samples inside it.
3. If no usable range exists, use the newest usable whole capture.
4. Require source `samples.ndjson`, matching capture sample count, and at least
   one usable analysis window.
5. Ignore captures that are active, malformed, unreadable, over the existing
   one-million-selected-sample limit, or have no valid channel.

When a usable completed range exists, choose the newest range in the newest
capture that has not been superseded or invalidated by marker revisions.
Marker label/tag changes do not rewrite the source window; they may be included
as report metadata.

If no usable capture exists, return a typed "no eligible session" result rather
than falling back to synthetic or live data.

```python
# TODO: Replace newest/first usable session selection with a robust,
# user-intent-aware ranking strategy. Consider explicit session/range choice,
# label/activity filters, minimum quality gates, recency, duration, contact
# evidence, source provenance, and a no-auto-selection option.
```

The code comment and any implementation-facing TODO must use a distinct project
TODO identifier if the repository convention requires one.

## Starting algorithm: relative alpha summary

The first algorithm should be named `relative_alpha_summary_v1` and should
produce the current existing exploratory four-channel summary:

- Nominal 256 Hz source assumption.
- Four-second/1024-sample Welch windows.
- 512-sample advance.
- Alpha band: 8–13 Hz.
- Normalization band: 1–40 Hz.
- Relative alpha: integrated alpha power divided by integrated 1–40 Hz power.
- Per-channel bounded waveform preview and PSD.
- Valid/excluded window counts and observed discontinuities.
- Existing warnings for nominal timing, units, packet loss, and contact uncertainty.

The result must state that this is exploratory frequency power, not a
clinical, mental-state, calmness, or activity score. The algorithm must remain
detached from Bluetooth acquisition and must never infer cause or label meaning
from the signal.

## Scalable architecture

Add purpose-specific modules, not a second broad capture analysis implementation:

```text
backend/analysis/
  algorithms.py       # registry and algorithm metadata
  session_selection.py # MVP selector + explicit TODO
  models.py           # shared and versioned result types
  spectral.py         # reusable bounded signal primitives
  review.py           # capture/range/source/report orchestration
  api.py              # HTTP dispatch and persisted result routes
```

Future algorithms should declare:

- A stable algorithm ID and version.
- Supported source/session requirements.
- Optional range requirements.
- Existing or new typed input/result contracts.
- Bounded processing limits.
- Warnings and claim limits.
- A content-identifying report format.

The selector and algorithm registry are separate: session selection chooses a
source, while algorithm dispatch determines how to analyze it.

## API shape

Reuse capture review where practical. MVP routes may expose:

- `POST /api/captures/{capture_id}/analysis/{algorithm_id}`
- `GET /api/captures/{capture_id}/analysis`
- `GET /api/captures/{capture_id}/analysis/{report_id}`
- A convenience endpoint that runs the current default algorithm against the
  selector's chosen session.

The final API names should remain stable and operation IDs should be explicit.
No route may start or stop acquisition.

The convenience response must identify:

- Selected capture ID.
- Selected range ID, if any.
- Algorithm ID and version.
- Source SHA-256 and marker snapshot used.
- Whether the source is stopped/failed/interrupted.
- Claim and validation warnings.

## Frontend presentation

Use or extend `frontend/src/observations/` for the MVP. The first pass should:

- Show which stored capture/range was selected.
- Label it as automatic MVP selection.
- Link to saved result reopening.
- Reuse existing waveform, PSD, and relative-alpha presentation.
- Surface no-session and insufficient-data states.
- Preserve synthetic/live honesty and existing warning text.
- Avoid a ranking, comparison, or "best session" visual until selection becomes robust.

If adding an automatic route is unnecessary to the MVP, keep it backend-only and
present it through the existing saved-recording review UI.

## Test plan

Tests should be written red-first for application behavior.

### Session selection

- No stored captures returns no eligible session.
- Active capture is ignored.
- Newest stopped capture is selected.
- Completed range in a newer stopped capture is preferred as defined.
- Empty and malformed captures are ignored.
- A range shorter than 1024 samples is not selected.
- Capture with more than one million selected samples is rejected.
- Source/checksum mismatch is rejected.
- Marker revisions do not silently change the source range.
- `TODO` for robust selection is present in implementation and/or plan.

### Relative alpha algorithm

- Synthetic 10 Hz retains more relative alpha than synthetic 20 Hz.
- Amplitude scaling does not change relative alpha.
- Flat channels return unavailable, not zero.
- Insufficient data returns unavailable.
- Channel/clock/discontinuity spanning windows are excluded.
- Invalid NDJSON and partial tails return explicit results/errors.
- Source checksum and marker snapshot create a stable content ID.
- Retries produce the same report ID.
- Concurrent publication does not replace an existing immutable report.

### API/UI

- Stopped selected capture can generate and reopen a report.
- Active capture cannot be selected for generation.
- Saved report listing omits signal values.
- No-session, insufficient-data, and unreadable-source states are honest.
- Existing capture/review tests remain compatible.
- Existing 80% coverage gates remain unchanged.

## Verification

Portable checks:

```text
npm run test:python
npm run test:frontend
npm run e2e
npm run check:all
npm run build
```

Live acceptance is separate. A synthetic pass does not validate Muse channel
units, physical timing, packet loss, electrode contact, or a real activity.
If hardware is available, run only an explicitly authorized bounded capture,
then report stored-session evidence separately from physical gate evidence.

No test fixture should represent the user's real biosignal or be copied into
prompts, logs, or Git.

## Definition of done

- One stopped stored session is selected by a deterministic documented rule.
- The relative-alpha algorithm runs from canonical local session files.
- Results are typed, bounded, immutable, source-linked, and reopenable.
- Future algorithms can register without changing capture storage or acquisition.
- All existing capture, review, API, frontend, and coverage contracts remain intact.
- No-session and insufficient-signal states are explicit.
- `#TODO` documents the missing robust session selector.
- Synthetic software checks pass, while live validation remains separately gated.

## Reversibility

Keep the registry, selector, convenience route, and frontend entry point
detachable. Algorithm files and analysis reports must not modify canonical
samples or markers. Removing the analysis capability should leave acquisition,
captures, manifests, NDJSON, CSV exports, and observation markers unchanged.
