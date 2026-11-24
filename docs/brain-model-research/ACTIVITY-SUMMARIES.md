# Activity summaries: first-pass requirements and implementation map

The first target is now the **Activity Observation Review** workflow, centered on
`invisible_light_manipulation` and `incantation_observation`. The user authorized
implementation, replacing the previous research-only status for this bounded
scope. [Machine-workable plan](FIRST-PASS-IMPLEMENTATION.md) ·
[Operator workflow](../observations/README.md) ·
[Label definitions/notes](../observations/labels/README.md).

## Scope and acceptance accounting

| Requirement | Implementation / verification target |
| --- | --- |
| Connect the MS-03 through the existing project | Existing OpenMuse/Bleak session; independent live validation, not synthetic substitution |
| Predefine activities without memorizing IDs | `config/observation-activities.json`; Activity preset dropdown plus editable Marker label, descriptions and additional-label checkboxes |
| More than one label on the same observation | Additive marker `tags`, inherited by range end, revision history and field-specific paired corrections; legacy missing fields default safely |
| Record a bounded activity and recover it later | Start range / End range, durable capture files and metadata; old recording and exact CSV contracts preserved |
| Review collected signals and alpha associated with that activity | Separate `backend/analysis/` generates bounded waveform/PSD/relative-alpha snapshots, labels/marker revisions, source checksum and settings |
| Reopen derived results after restart/reload | Content-identified private JSON under the capture's `analysis/` folder; Saved review selector reads original snapshots |
| Make uncertainty explicit | Nominal sample clock/units/loss/contact remain unvalidated; flat/short/discontinuous windows do not become fabricated good scores |
| Keep removal and future growth manageable | Grouped analysis and frontend observations modules; shared typed contracts, no trained model, Bluetooth-startup or storage rewrite |

The technical live validation used its own `technical_validation` label. It must
not be mistaken for a recording of the user's actual named activity.

## Current data flow and code ownership

```text
config/observation-activities.json             canonical preset IDs/descriptions
frontend/src/observations/ActivityLabels.tsx    preset selection and multiple labels
frontend/src/useCaptureController.ts           explicit capture/marker actions and cleanup
frontend/src/MarkerEditor.tsx                  reversible metadata/time corrections
frontend/src/capture-types.ts / capture-decode.ts  legacy-compatible marker contract
backend/capture/{models,manager,store}.py       persistence and paired revisions
backend/capture/{writer,samples}.py            canonical files and exact exports
backend/analysis/{models,spectral,review}.py   bounded, independent derived analysis
backend/analysis/api.py                       create/list/reopen review routes
frontend/src/observations/{review-*,ObservationReview,ReviewCharts}  private review UI
```

Preset descriptions are observations supplied by the user, not model predictions.
The incantation definition records the reported vocalization/brief soothing or
attention-focusing experience; no measured effect or cause is inferred. Real
capture-specific notes belong in private per-capture files, not source control.
[Definitions and file naming](../observations/labels/README.md).

## Scientific/engineering contract

The first pass uses 1024-sample windows advancing by 512 samples at nominal 256 Hz,
SciPy Welch density estimates, and relative 8–13 Hz power normalized to 1–40 Hz.
Waveform/alpha timeline positions use observed host elapsed time; spectral
frequencies use the nominal sample grid. Those are different clock assumptions.
The UI/report identifies these limits, source snapshots and excluded windows.
No mental-state score, automatic activity recognition or calibrated absolute
power claim is introduced.

Synthetic known-signal tests distinguish 10 Hz from 20 Hz, preserve relative
power under scaling and cover flat/short/gapped/invalid inputs, bounded output,
private storage, immutable reports, range/marker revisions and HTTP/browser
reopening. Integration cases are in `backend/tests/analysis/`,
`backend/tests/labs/test_observation_labels.py`, frontend observation tests and
`e2e/observations.spec.ts`. [Execution evidence](../PLAN-VERIFICATION.md).

## Future targets remain separate

1. Compare similarly collected labeled intervals across independent sessions,
   preserving quality exclusions and uncertainty rather than selecting a trace.
2. Build a causal future-window benchmark against last-value/persistence and
   autoregressive/linear baselines; masked reconstruction using future context
   is not a forecasting evaluation.
3. Evaluate [LaBraM](LABRAM-CANDIDATE.md) in an isolated environment only if it
   improves held-out results. No model is required for the implemented summaries.

Split future learning datasets by whole session/day with appropriate temporal
separation; fit normalization on training only. A task label or alpha difference
is not a task outcome or evidence of training benefit. N13/N14/N18 remain open
for full physical interpretation. Additional features need a reviewed design and
meaningful tests first. [Sources](SOURCES.md) · [Validation gates](../VALIDATION-GATES.md).
