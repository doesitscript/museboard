# Brain-model research

Research snapshot: November 24, 2026. **No model is installed, trained or validated
for MuseBoard.** Existing recording and editable markers work independently of
these proposals. The MRI project originally remembered remains unconfirmed.

| Read this for… | Document | Decision/status |
| --- | --- | --- |
| High-priority automated EEG preprocessing and analysis | [EEGLAB automated pipelines](../EXTERNAL-RESOURCES.md#high-priority-research--eeglab-automated-pipelines) | User priority recorded December 10, 2026: research and incorporate into MuseBoard; integration approach and four-channel suitability still to evaluate. |
| High-priority visual EEG pipeline building and batch processing | [EEGChain](../EXTERNAL-RESOURCES.md#high-priority-research--eegchain) | Same user priority, December 10, 2026: research and incorporate into MuseBoard; README/license reviewed, integration and compatibility unvalidated. |
| Models we decided against using directly | [Rejected direct-use candidates](REJECTED-FOR-DIRECT-USE.md) | BrainIAC and BrainLM: input/training/usage restrictions do not support direct Muse adoption. Not failed runtime tests. |
| The EEG model worth investigating | [LaBraM candidate and bridge](LABRAM-CANDIDATE.md) | Promising source-contract match; four-channel performance, environment and preprocessing still unvalidated. |
| A compact CNN architecture and later transfer-learning guidance | [EEGNet/CNN follow-up](EEGNET-CNN-REVIEW.md) | Article plus pinned primary implementation reviewed; optional training experiment only, no weights/model installed. |
| Archived primary EEGNet source | [ARL source snapshot](references/arl-eegmodels/README.md) | Exact requested revision, original license and download/checksum manifest; documentation only. |
| Understand the inputs and choose a small useful deliverable | [Input-contract examples](INPUT-CONTRACT-EXAMPLES.md) | Four-channel activity-window pseudocode, mismatch scenarios and concrete comparison/replay/report proposals. |
| Useful daily workflows and initial experiment targets | [Activity summaries and daily use](ACTIVITY-SUMMARIES.md) | First-pass capture/review implementation; comparisons and forecasting remain proposals. |
| Approved implementation and operator steps | [First-pass plan](FIRST-PASS-IMPLEMENTATION.md), [observation guide](../observations/README.md) | Named presets, multiple labels and bounded waveform/PSD/relative-alpha review. No trained model. |
| A complete community experiment and its corrections | [Bedroom BCI study](../studies/bedroom-bci/README.md) | Five original articles, later corrections, workflows and proposed integration tests. |
| Exact source revisions and how findings were obtained | [Sources and research method](SOURCES.md) | Context7-first discovery, official source/paper fallback and pinned code inspection. |

Recommended sequence: verify recording/data contracts → produce readable labeled
summaries → establish simple held-out baselines → evaluate LaBraM only if it adds
measurable value. A large model is not required for the first useful result.

The approved first pass adds on-demand analysis of closed captures and separate
private derived reports. Model work remains an optional future experiment;
no model download/training is part of this implementation. Removing analysis
must preserve recordings and marker history.
[Capability/removal map](../CAPABILITY-MAP.md) ·
[Current recording guide](../ACTIVITY-CAPTURE.md) ·
[Open validation gates](../VALIDATION-GATES.md).
