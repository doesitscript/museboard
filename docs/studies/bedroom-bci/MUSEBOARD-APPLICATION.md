# Applying the study to MuseBoard

The current implementation records observations and creates exploratory summaries.
This study adds documentation, not a trained detector or a new acquisition path.
Article stages and corrections are traced in [STAGES](STAGES.md).

## Existing capability seams

| Need | Related project code | Value and boundary |
| --- | --- | --- |
| Acquire our actual device | `backend/labs/openmuse_worker.py`, configured OpenMuse runtime | Keep Athena acquisition separate from the older Muse 2 app/OSC route. Confirm the actual worker path in [capability map](../../CAPABILITY-MAP.md) before changing it. |
| Name activities consistently | `config/observation-activities.json`, `frontend/src/observations/ActivityLabels.tsx` | Editable presets plus extra context labels. Selecting a label alone saves nothing. |
| Align events and recording | `backend/capture/`, `frontend/src/useCaptureController.ts` | Preserve click time, retrospective corrections and shared range identity; never invent a missing click. |
| Inspect captured data | `backend/analysis/`, `frontend/src/observations/` | Waveform previews, Welch PSD and relative alpha tied to a saved interval and source checksum. |
| Retain analysis history | `recordings/<id>/analysis/<digest>.json` | Immutable private snapshots; revised markers produce a distinct report. |
| Verify behavior without hardware | `backend/tests/analysis/`, `e2e/observations.spec.ts` | Synthetic frequencies verify math and save/reopen paths; they do not verify contact or activity recognition. |

See [operator steps](../../observations/README.md) and
[label definitions](../../observations/labels/README.md). The named activity is
the user's observation; relative alpha does not confirm its mechanism or effect.

## Proposed follow-up work, in recommended order

These are plannable candidates, not implementation promises or new dependencies.

| ID | Candidate | Inputs → outputs | Test / acceptance before promotion |
| --- | --- | --- | --- |
| BCI-01 | Make live charts interpretable — display refinement implemented | Existing stream → centered display, selectable half-range, clipping/missing counts and frame-window explanation | Synthetic display/UI checks verify magnification without source mutation; actual physical time-axis/gap accuracy remains open. [Design review](../../dashboard/DESIGN-REVIEW.md). |
| BCI-02 | Repeatable observation protocol | Labels, session IDs and user notes → balanced activity/comparison intervals | Exports retain all conditions, including rest/unlabeled periods. No label inferred from a checkbox draft. |
| BCI-03 | Explicit quality exclusions | Raw samples, gaps and validated fit evidence → per-window inclusion reasons | Disconnected, flat and artifact-likely windows stay distinguishable; no invented impedance or clinical quality score. Requires contact/timing validation. |
| BCI-04 | Compare saved conditions | Multiple reviewed intervals → per-channel distributions and session-level comparison | Unit/frequency schema matches; held-out sessions and movement/vocalization context remain separate. No causal conclusion from a single interval. |
| BCI-05 | Deterministic offline/online replay | One saved source and marker snapshot → equivalent feature outputs | Same clocks, ordering, channel set, transform revision and gap policy; no fabricated timestamps or runtime transform refitting. |
| BCI-06 | Optional classifier baseline | Reviewed, session-separated training examples → calibrated predictions plus abstention | Training-only fit; no overlapping-window leakage; explicit baseline/rest class; held-out day results reported before feedback use. |

BCI-01 can improve readability without claiming better measurements. BCI-02 and
BCI-04 serve daily use: compare several labeled sessions and return to the exact
waveforms behind each result. BCI-05 provides development data while the physical
headband is off; it cannot keep the physical device powered.

## Contracts to preserve

Raw Athena sample rate, amplitude units, timestamps and gaps must remain explicit.
Mind Monitor's processed/log-band fields are not interchangeable with our raw
samples or relative-alpha percentages. Any later importer needs a schema identifying
representation, units, channel order and clock source before analysis is allowed.

Keep a future analysis experiment in its own module and explicit selector. Removal
must preserve source files, marker history and saved reports. Fit scalers/components
on training data only, reuse those fitted transforms online, and compare against
simple baselines before adding feature families or a large model.

## Additional reading candidates

The retrospective links these later articles. They are identified, **not yet
reviewed here**; evaluate source/code and device assumptions before adoption:

- [Experiment design and collection](https://medium.com/the-ultimate-bedroom-bci-guide/a-beginners-guide-to-brain-computer-interfaces-part-3-how-to-collect-brain-signal-data-761f15af16c3).
- [Common-average reference](https://medium.com/the-ultimate-bedroom-bci-guide/improving-preprocessing-of-eeg-data-in-one-line-of-code-with-car-a9f7cc52e3fc).
- [EEG outlier methods](https://medium.com/the-ultimate-bedroom-bci-guide/an-overview-of-outlier-detection-algorithms-in-eeg-data-with-code-examples-48545c252e01).
- [Motor-imagery features](https://medium.com/the-ultimate-bedroom-bci-guide/feature-engineering-for-motor-imagery-bcis-with-code-examples-b296992b0936).
- [EEG classifiers](https://medium.com/the-ultimate-bedroom-bci-guide/effective-machine-learning-for-eeg-bcis-fe322e584627).
- [CNN/transfer-learning follow-up](../../brain-model-research/EEGNET-CNN-REVIEW.md): subsequently reviewed, including a pinned primary EEGNet implementation. Architecture/shape/rate contracts and isolated evaluation are documented; no model integrated.

Context7's Muse-LSL documentation confirms a separate pattern for recording EEG
with an LSL marker stream and explicit device selection. That is a reference for
future interchange, not evidence that our clock/contact validation is complete.
[Muse-LSL source](https://github.com/alexandrebarachant/muse-lsl).
