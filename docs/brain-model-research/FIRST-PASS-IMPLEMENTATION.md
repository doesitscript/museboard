# Activity Observation Review Implementation Plan

> Execution: coordinated test-driven implementation with scoped backend-analysis
> and review-UI workers, as required by the applicable Superpowers execution skill.
> The primary agent owns labels, contracts, integration and final verification. The user explicitly authorized implementation in the
> current request, superseding the previous research-only boundary for this scope.

**Goal:** connect the existing MS-03 workflow to multi-label activity recordings,
reopenable waveforms and exploratory alpha summaries for
`invisible_light_manipulation` and `incantation_observation`.

**Architecture:** preserve acquisition and canonical capture files. Extend marker
metadata additively and mount a separate bounded analysis/review API. Store derived
reports beneath each private capture; use separate frontend observation components.

**Tech stack:** existing FastAPI/SQLite/React/TypeScript, NumPy 2.5.5 and SciPy 1.18.1
(already installed transitively; declare direct usage). No trained model or MRI code.

## Executable contract

```yaml
capability: activity_observation_review
status: software_verified_user_activity_pending
primary_activity_presets:
  - invisible_light_manipulation
  - incantation_observation
metadata:
  label: existing_primary_label
  tags: additional_context_labels_max_12
  compatibility: old_markers_default_to_empty_tags
review:
  create: POST /api/captures/{capture_id}/reviews
  request: {range_id: null_or_completed_range_id}
  list: GET /api/captures/{capture_id}/reviews
  reopen: GET /api/captures/{capture_id}/reviews/{report_id}
  requires: stopped_recording
  storage: recordings/{capture_id}/analysis/{report_id}.json
  invalidation: immutable_report_with_source_checksum_and_marker_snapshot
analysis:
  nominal_sample_rate_hz: 256
  window_samples: 1024
  step_samples: 512
  alpha_band_hz: [8, 13]
  relative_denominator_hz: [1, 40]
  method: scipy.signal.welch_hann_density_constant_detrend
  max_selected_samples: 1000000
  waveform_bins_per_channel: 512
  max_channels: 4
  reject: [active_recording, invalid_range, malformed_samples, invalid_report_path]
  exclude_windows: [flat_channel, channel_change, sample_clock_discontinuity, observed_arrival_gap]
  arrival_gap_threshold_seconds: 1
claims:
  contact: unknown
  physical_clock_units_and_loss: unvalidated
  labels: user_observations_not_inferred_causes
  alpha: relative_frequency_power_not_a_mental_state_score
```

## Task 1 — additive observation labels (tests first)

Files: `config/observation-activities.json`, `backend/capture/{models,manager,store}.py`,
`frontend/src/{capture-types,capture-decode,useCaptureController,MarkerEditor}.tsx/ts`,
`frontend/src/observations/ActivityLabels.tsx` and related capture controls.

- [x] Test legacy missing tags, finite bounded tags, range-end inheritance,
  paired label/tag correction and preserved revision history in
  `backend/tests/labs/test_observation_labels.py`.
- [x] Observe red with `uv run pytest backend/tests/labs/test_observation_labels.py --no-cov`.
- [x] Add `tags: tuple[str, ...] = ()` to marker inputs, values and revisions;
  preserve omission on legacy updates, validate nonempty bounded entries, and
  propagate shared range label/tags atomically while preserving each endpoint's time.
- [x] Use one JSON preset source; primary editable datalist plus additional
  comma-separated labels. Keep API/decoder legacy compatibility and expose tags
  in manifest/marker CSV/history.
- [x] Verify targeted tests plus the existing capture/API tests.

Acceptance example:

```python
start = captures.add_marker(key, MarkerInput(
    kind="range_start", label="invisible_light_manipulation",
    tags=("incantation_observation",), at_seconds=0))
end = captures.add_marker(key, MarkerInput(kind="range_end", at_seconds=1))
assert end.tags == start.tags
```

## Task 2 — bounded signal analysis (tests first)

Create `backend/analysis/{__init__,models,spectral,review}.py` and
`backend/tests/analysis/test_observation_review.py`.

- [x] Synthetic 10 Hz has greater alpha fraction than synthetic 20 Hz; amplitude
  scaling preserves relative alpha. Flat channels, insufficient samples,
  discontinuities and invalid files remain explicit, not false zero scores.
- [x] Preserve known channel order, source checksums and marker/tag snapshots;
  reject active captures/open ranges and enforce selected-sample bounds.
- [x] Observe red, implement streaming bounded windows, average PSD and alpha
  time series, and min/max waveform previews. Never derive metrics from SVG data.
- [x] Persist content-identified immutable reports in the capture's `analysis/`
  folder; existing reports reopen without acquisition. New marker revisions
  produce distinct reports; old reports remain snapshots.

Run: `uv run pytest backend/tests/analysis --no-cov`.
Expected: the named signal, provenance, recovery and validation assertions pass.

## Task 3 — review API and real storage integration (tests first)

Create `backend/analysis/api.py`; mount in `backend/labs/api.py` without a cyclic
service import. Add `backend/tests/analysis/test_review_api.py` exercising actual
HTTP, SQLite, private files, report reopening and invalid path/recording rejection.
Use dependencies from `capture/api.py` only at the HTTP boundary; analysis accepts
an existing `CaptureManager`, never a Bluetooth client. API workers run analysis
outside the async acquisition loop. Source values are never logged or mirrored.

## Task 4 — dashboard review and scenario (tests first)

Create grouped `frontend/src/observations/` types, decoder, client and review/chart
components. Integrate via `CapturePanel`, preserving legacy API fixtures with an
optional review capability. Show complete-range/whole-recording selection, saved
report list, four waveforms, PSD/alpha timeline, relative alpha and warning text.
Reopening a selected recording must recover its existing review after page reload.

- [x] Add frontend tests for named presets, multiple labels, saved review/reload,
  insufficient data and useful error presentation; retain individual test output.
- [x] Add `e2e/observations.spec.ts` with synthetic known-frequency acquisition;
  record the named activity with additional incantation label, stop, generate,
  reload and reopen raw/alpha visualizations through actual API/files.
- [x] Run `npm run test:frontend` and `npm run e2e`; fixtures carry TODO N18 live
  comments. Never substitute synthetic data in normal operation.

## Task 5 — document, verify and live acceptance

- [x] Update `ACTIVITY-SUMMARIES.md` into requirements/accounting pointing here;
  add `docs/observations/` operator/incantation guides and capability/source links.
- [x] Run `npm run check:all`, `npm run build`, `npm run e2e`; retain red/green
  evidence privately and update `docs/PLAN-VERIFICATION.md` with actual results.
- [x] When the user confirms available hardware, run a bounded connection/capture
  check, retaining only metadata in reports to the conversation. No automated
  recording purports to be the user's actual activity. Otherwise report live
  acceptance explicitly pending; software fixtures do not satisfy it.
- [x] Mirror only source/docs and commit/push the implementation (`33d50ca`);
  the study/receipt documentation is a separate closeout commit.

## Definition of done and reversibility

Portable completion: all named tests/checks pass with unchanged coverage gates;
legacy recordings remain readable; both presets and multiple labels survive
edits/reload; stopped captures reopen raw waveforms and saved relative-alpha
reports tied to source and marker snapshots. Physical completion separately
requires an available MS-03 and the user's actual labeled capture/review.

Keep unrelated legacy names stable. Use purpose-specific observation/analysis
modules rather than broad renames; source comments identify first-party work and
SciPy method provenance. No audio recording, causal explanation of observations,
clinical classification, automatic detection, LaBraM or new Bluetooth driver is
introduced. Disable/remove the review router/components to detach analysis;
preserve all original recordings, metadata, labels and saved derived reports.

## Verification and remaining acceptance

Current software evidence is in [PLAN-VERIFICATION](../PLAN-VERIFICATION.md):
205 Python tests passed, four explicitly pending physical-validation contracts
skipped, 65 frontend tests passed, six browser scenarios passed. Format/lint/types
and production build passed with unchanged coverage gates. Independent review
approved the final warning-preservation correction.

The prior bounded technical hardware recording contained 3,048 samples across
four channels and generated/reopened a report. This does not validate the user's
actual named activity. That physical/user workflow remains pending; a later local
metadata check found no saved `invisible_light_manipulation` marker. Draft label
selection must never be converted into an invented historical observation.

The later [article study](../studies/bedroom-bci/README.md) and
[concurrent annotation draft](../plans/2026-11-24--observation-workflow/PLAN.md)
are documentation; their proposed classifiers, replay, conflict/idempotency and
load guarantees are not implemented by this first pass.
