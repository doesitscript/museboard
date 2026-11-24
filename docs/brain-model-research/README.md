# Brain-model research

Research snapshot: November 24, 2026. **No model is installed, trained or validated
for MuseBoard.** Existing recording and editable markers work independently of
these proposals. The MRI project originally remembered remains unconfirmed.

| Read this for… | Document | Decision/status |
| --- | --- | --- |
| Models we decided against using directly | [Rejected direct-use candidates](REJECTED-FOR-DIRECT-USE.md) | BrainIAC and BrainLM: input/training/usage restrictions do not support direct Muse adoption. Not failed runtime tests. |
| The EEG model worth investigating | [LaBraM candidate and bridge](LABRAM-CANDIDATE.md) | Promising source-contract match; four-channel performance, environment and preprocessing still unvalidated. |
| Useful daily workflows and initial experiment targets | [Activity summaries and daily use](ACTIVITY-SUMMARIES.md) | Current capture/export steps plus clearly proposed analysis, comparisons and forecasting. |
| Exact source revisions and how findings were obtained | [Sources and research method](SOURCES.md) | Context7-first discovery, official source/paper fallback and pinned code inspection. |

Recommended sequence: verify recording/data contracts → produce readable labeled
summaries → establish simple held-out baselines → evaluate LaBraM only if it adds
measurable value. A large model is not required for the first useful result.

All analysis should be a separate explicit offline process reading existing
exports and writing derived private outputs. No core acquisition/database changes,
automatic model downloads or product feature flags were introduced by this
research. Removing an experiment must preserve recordings and marker history.
[Capability/removal map](../CAPABILITY-MAP.md) ·
[Current recording guide](../ACTIVITY-CAPTURE.md) ·
[Open validation gates](../VALIDATION-GATES.md).
