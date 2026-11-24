# Mistakes, corrections and reuse cautions

Keep three kinds of evidence separate: the author's later corrections, our code
inspection, and our own implementation/communication corrections. Sources resolve
in [originals](originals/README.md). No upstream classifier was copied or loaded.

## Author's corrections

| Finding | What changed | What we take from it |
| --- | --- | --- |
| Task/hardware mismatch | The retrospective moved motor-imagery work to a headset with motor-area electrodes. | Choose questions our available channels can reasonably inform. Do not promise motor-imagery decoding from this example. |
| Distracting experiment setup | The later work used a more deliberate protocol. | Record instructions, comparison conditions and context consistently. |
| Generic feature expansion | The author later favored EEG-specific methods. | Start with interpretable summaries; measure whether each new feature helps. |
| Cross-person/day variability | A pooled model did not automatically generalize. | Evaluate on separate days/sessions and participants where applicable. |

These four points come from the [2022 retrospective](https://medium.com/the-ultimate-bedroom-bci-guide/building-my-first-bedroom-bci-4-mistakes-i-made-74e420d3c5ae).
They do not imply the same failure was demonstrated in MuseBoard.

Later research note: [the EEGNet follow-up](../../brain-model-research/EEGNET-CNN-REVIEW.md)
now checks architecture/input/rate contracts and records why learned features do
not remove experimental choices or guarantee transfer across sessions/devices.

Two original-series findings also matter: removing the rest condition inflated the
initial result, and live predictions were biased despite a working end-to-end
pipeline. See [stages 4–5](STAGES.md). An offline metric is not proof of reliable
live control.

## Source-code cautions identified in this study

- `3_features.py` and `5_realtime_predictions.py` use `fs = 100` while the described
  processed stream is 10 Hz. Audit units before reusing frequency features.
- The online path fabricates a calendar index and prepares components again on
  each batch. A replacement should retain actual clock metadata and reuse fitted
  training transforms.
- Random splitting after overlapping-window preparation risks evaluation leakage.
  This is a risk identified from the pipeline, not a measured leakage rate.
- Serialized upstream models were not loaded; no license file was found in the
  pinned tree. Reference inspection is not a code-import decision.

[Pinned code and exact revision](STAGES.md#code-inspection--r1).

## MuseBoard corrections and open questions

| Item | Actual evidence / correction | Remaining work |
| --- | --- | --- |
| “API locked out” | The probe could not connect because the development server was absent. No SQLite lock error was observed. The server was restarted. | Availability diagnostics should distinguish server down, HTTP failure and database contention. |
| Label checkbox misunderstood as a saved marker | Checkboxes prepare additional labels. A successful explicit marker request saves them. No matching activity marker was found in the inspected local store. | Keep clear saved/pending feedback; never reconstruct an unconfirmed click as if recorded. |
| Almost-flat live trace | The fixed `/20` SVG scale suppresses small visible changes. | Add explicit gain/time scale as proposed; contact and true signal flatness need separate checks. |
| “Avoid copying the old classifier” wording | No old classifier had been copied. This referred to the article's random-forest model predicting left/right/neither imagined movement. | Future reuse notes must say whether code is inspected, adapted or installed. |
| Failed-start warning lost during polling | Background refresh errors could replace a failed-stop warning. The controller now preserves the actionable warning; its test waits through a polling interval. | Continue outage/retry validation in the concurrency plan. |

The article study does not change labels into automatic detections. Selecting a
preset or tag never establishes that the activity occurred or had a particular effect.
