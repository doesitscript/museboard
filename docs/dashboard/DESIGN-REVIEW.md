# Dashboard design review and capability options

November 24, 2026. Purpose: support a focused **30-minute design discussion**,
not choose a complete BCI architecture in advance. The user requested immediate
board improvements plus an understandable feature/tool/workflow table.

## Bounded improvement made now

The live EEG chart previously divided values by 20 around a fixed zero baseline.
That could make small variations above a large offset look almost flat. The
existing preview now provides:

- Per-channel window centering by default, using the midpoint of visible minimum
  and maximum; original zero-baseline mode remains selectable.
- Explicit display half-ranges of ±10, ±50, ±200 and ±1200 recorded units;
  smaller ranges magnify visible variation, with ±50 the default.
- Per-channel display center, clipped-reading count and missing-reading count.
- Missing channel values appear as gaps and unavailable readings, not invented
  zeros. Channel names are matched across layout changes; isolated points render.

These are display-only calculations. They do not filter, normalize, calibrate or
modify saved EEG or the SciPy analysis pipeline. A centered flat input stays flat.
Magnifying noise does not improve signal quality. The view identifies its latest
sample-frame count rather than claiming a verified duration; timestamp accuracy,
physical packet gaps and contact validation remain open.

**Apply:** frontend-only chart refinement under the current user request.
**Verify:** known synthetic offsets/flat/clipped/missing/layout/extreme-value
fixtures, UI controls and existing recording/review browser scenario.
**Undo:** revert `EegPanel.tsx`/`eeg-display.ts` and related tests; recordings and
API/database contracts are unaffected. **Change class:** reversible application UI.

Open the dashboard with `npm run dev`, then use **Display centering** and
**Display half-range** under EEG channels. Controls reset when the view reloads;
they are not a persisted preprocessing configuration.

## Capability and tool table

“Available” describes implemented software, not validated electrode contact or a
completed long hardware trial. “Proposed” means the review suggests a useful
direction, not that the tool has been integrated into our product.

| Priority / status | Capability or tool | What it is, in one sentence | Where it fits in the workflow / user value |
| --- | --- | --- | --- |
| Available | OpenMuse + Bleak | The current acquisition library and Bluetooth client receive and decode the MS-03 stream. | **Acquire:** connect once and supply the same data to preview and opt-in recording. |
| Improved now | First-party live preview | A display-only chart with selectable centering/magnification and explicit clipping/missing readings. | **Inspect live:** see small changes without treating line height as a measurement-quality score. |
| Available | SQLite metadata + NDJSON recordings | SQLite stores capture/annotation metadata while append-only files retain decoded sample frames. | **Record:** keep the source data and event history for later reopening/export. |
| Available | Event markers, activity labels and context tags | Point markers and paired ranges associate chosen activity names and additional observations with recording time. | **Annotate:** mark `invisible_light_manipulation` and context such as `incantation_observation`, then recover the same interval later. |
| Available | SciPy Welch PSD / relative alpha | Welch estimation summarizes frequency power and our relative-alpha fraction over valid recorded windows. | **Review:** inspect spectra and alpha alongside waveforms, saved labels, exclusions and source identity. |
| P0 proposed | Recording acknowledgement and concurrent-client tests | First-party API/UI work would distinguish draft/pending/saved markers and verify overlapping callers, retry identity and edit conflicts. | **Annotate reliably:** a button or command-line request should return an identifiable saved event or an actionable error. |
| Partial implementation; further checks proposed | Signal-health panel | First-party counters would show sample age, delivered rate, explicit gaps and suspicious flat/clipped data separately from validated electrode contact. | **Before/during recording:** detect unavailable or suspect input early without inventing a “good fit” score. |
| P1 proposed | Repeatable observation protocol | A session template would record baseline/activity intervals, instructions and context consistently across runs. | **Collect comparable examples:** preserve rest/comparison conditions and avoid silently treating selected draft labels as observations. |
| P1 proposed | SciPy-based condition comparison | A first-party analysis module could compare per-channel feature distributions across labeled intervals and sessions. | **Analyze offline:** compare repeated activity and baseline ranges with exclusions and uncertainty visible. |
| P1 proposed | Timing/contact validation harness | Controlled reference trials would test clock/channel contracts and any chosen contact-quality indicator. | **Validate measurements:** required before precise event-locked or quality-dependent interpretations; it is not solved by making the chart larger. |
| P2 candidate | MNE-LSL PlayerLSL | A replay tool can publish an MNE-readable saved recording as an LSL stream for repeatable development. | **Replay/test:** reuse known input while the headband is off; requires an explicit format/units/marker adapter and bounded files. |
| P2 candidate | SciPy or MNE preprocessing | Explicit signal-processing stages could produce derived filtered data while retaining untouched originals and method metadata. | **Prepare analysis:** evaluate artifact/frequency handling on controlled input; offline ICA/zero-phase filtering must not silently become a live method. |
| P3 candidate | scikit-learn LDA baseline | Linear discriminant analysis is a relatively simple trained classifier to compare against chance and other baselines. | **Optional modeling:** only after repeatable labeled examples and validation, test whether features distinguish chosen conditions on new sessions. |
| P3 candidate | scikit-learn Pipeline + grouped validation | Pipelines and group-aware splits help keep fitted transformations and related sessions out of held-out evaluation data. | **Evaluate modeling:** fit on training data only and split by session/day, preventing overlapping windows from making results look better than they are. |
| Later research | CNN/LSTM classifier | The 2020 paper's neural approach combines convolutional and recurrent layers for its specific motor-imagery experiment. | **Optional modeling after baselines:** consider only if our data/task justify it; the paper's result is not a pretrained capability we have imported. |
| Later research | EEGNet / optional Braindecode | EEGNet is a compact temporal/spatial CNN architecture with explicitly configured channel/time dimensions. | **Optional offline modeling after baselines:** [review](../brain-model-research/EEGNET-CNN-REVIEW.md) records rate/shape/transfer gates; no model or weights installed. |

The review covers families of methods; the named package choices above are our
implementation candidates, not endorsements or prescriptions attributed to its
authors. Keep acquisition, annotations, signal-processing features and trained
predictions distinct. No new external runtime dependency was added in this pass.

## Workflow and boundaries

```mermaid
flowchart LR
  A[Acquire: OpenMuse / Bleak] --> P[Inspect: centered live preview]
  A --> C[Record: original sample frames]
  L[Annotate: event markers / activity label / context tags] --> M[(SQLite marker history)]
  C --> R[Review: waveform / Welch PSD / relative alpha]
  M --> R
  R -. Proposed .-> D[Compare baseline and activity across sessions]
  C -. Proposed .-> X[Replay with preserved clocks / labels]
  D -. Optional later .-> T[Train classifier with session-held-out tests]
  T -. Validate first .-> F[Live feedback with measured latency]
```

Display centering is upstream of your eyes only: recording reads acquisition
events directly. Spectral analysis reads saved samples, not SVG coordinates.
Labels/tags are human observations; only the future modeling branch creates
predicted classes. Keep future derived processing removable and versioned.

## Suggested 30-minute discussion

| Time | Decision to make |
| --- | --- |
| 0–5 minutes | Confirm the first useful outcome: capture a labeled activity and reliably reopen its source/review. |
| 5–10 minutes | Try the preview controls and agree what recording/saved/quality feedback is still confusing. |
| 10–20 minutes | Choose between annotation reliability, signal-health feedback and repeatable baseline/activity collection for the next small slice. |
| 20–25 minutes | Agree required evidence: synthetic API tests, replay tests and separately scheduled physical measurements. |
| 25–30 minutes | Record the chosen scope, acceptance criteria and deferred features; avoid installing several overlapping frameworks. |

Recommended next order: annotation acknowledgement/concurrency and signal-health
feedback → repeatable sessions → condition comparison/replay → optional model.
No meeting was scheduled and no larger candidate was implemented by this document.

## Related work and sources checked

- Existing code: `EegPanel.tsx`, `eeg-display.ts`, `CapturePanel.tsx`,
  `backend/capture/`, `backend/analysis/` and [capability map](../CAPABILITY-MAP.md).
- [Current observation workflow](../observations/README.md),
  [annotation/replay/model draft](../plans/2026-11-24--observation-workflow/PLAN.md),
  [physical validation gates](../VALIDATION-GATES.md).
- [2023 systematic review](../support-material/papers/sensors-2023-2798/article.md),
  especially Sections 5.3–7: processing families, protocols, datasets and limits of
  offline-to-online transfer; [publisher](https://www.mdpi.com/1424-8220/23/5/2798).
- [2020 response-time study](../support-material/papers/sensors-2020-6730/article.md),
  Sections 3–4: that experiment's acquisition/processing/model/response workflow;
  [publisher](https://www.mdpi.com/1424-8220/20/23/6730).
- Context7 official-source intake: `/reactjs/react.dev` controlled selects;
  `/mne-tools/mne-lsl` PlayerLSL and rolling bandpower;
  `/scikit-learn/scikit-learn` grouped cross-validation.
  [React selects](https://react.dev/reference/react-dom/components/select),
  [MNE-LSL source/examples](https://github.com/mne-tools/mne-lsl),
  [scikit-learn grouped validation](https://scikit-learn.org/stable/modules/cross_validation.html#cross-validation-iterators-for-grouped-data).

## Verification for this refinement

`npm run check:frontend`, `npm run test:frontend`, `npm run build` and
`npm run e2e` returned exit 0: **72 frontend tests** and **6 browser scenarios**.
Synthetic tests cover offset centering, flat data, magnification, clipping,
missing/latest-unavailable readings, channel reordering and finite extremes;
the browser scenario changes preview gain and still records/reopens expected
10/20 Hz results. Frontend statement coverage is 92.67%, above the existing gate.
No backend/runtime dependencies changed; physical contact/timing and native
acceptance were not rerun or certified by this frontend refinement.

The [persistent session-status strip](SESSION-STATUS.md) now supplies fresh/stale
EEG, sample age and separate recording/progress messages. Delivered-rate, gap and
contact-quality instrumentation remain separate work; no good-contact score is
inferred from these indicators.


## Why a waveform can look wilder without losing saved data

The early chart used `value / 20` vertical positioning (effective +/-1200 range).
The centered +/-50 display uses `60 * displacement / 50`, making equal-sized
changes 24 times taller. +/-200 is four times less magnified than +/-50. Display
clipping limits SVG coordinates only; acquisition, saved values and analysis do
not use these coordinates. Changes in actual recorded signal are still possible;
a screenshot cannot establish their cause or electrode quality.

MNE's [artifact overview](https://mne.tools/stable/auto_tutorials/preprocessing/10_preprocessing_overview.html)
describes eye-related and other artifacts. Those are possible sources to investigate,
not an interpretation established for this user's recording. For comparisons,
keep display scale/centering constant and distinguish display clipping from any
future validated acquisition/contact-quality measurements.
