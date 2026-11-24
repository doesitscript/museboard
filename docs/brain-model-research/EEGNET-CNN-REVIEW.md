# EEGNet/CNN follow-up: candidate architecture, not an installed detector

Reviewed November 24, 2026. [Tim de Boer's September 13, 2022 article](https://medium.com/data-science/convolutional-neural-networks-for-eeg-brain-computer-interfaces-9ee9f3dd2b81)
is a later follow-up to his original bedroom-BCI work. This page adds research and
reversible experiment requirements; it does not change acquisition or install a model.

## What the article adds

The article explains EEGNet through temporal, spatial and separable convolutions,
with TensorFlow/PyTorch examples and transfer-learning discussion. Its adaptation
uses eight channels and 500 time points. It emphasizes variability between devices,
environments, people and sessions, proposing calibration/fine-tuning rather than
assuming a general model transfers directly. These are useful design prompts,
not measured results on MuseBoard or the user's activities.

The extracted code embeds appeared only as “Medium” placeholders. We therefore
inspected the original authors' repository instead of inventing the missing code.
No complete Medium article or third-party images are reproduced here.

## Primary implementation checked

Original source: [vlawhern/arl-eegmodels, EEGModels.py](https://github.com/vlawhern/arl-eegmodels/blob/4a512e503198db2010848813ead9afbf8cd54c97/EEGModels.py),
revision `4a512e503198db2010848813ead9afbf8cd54c97`.
The Keras function accepts `nb_classes`, `Chans` and `Samples`; its tensor shape
is `(batch, channels, samples, 1)`. Temporal kernels span time, the depthwise
spatial kernel spans the configured channels, and separable layers combine features.

Its source comments assume 128 Hz and explicitly caution that changing temporal
kernels/pooling for other rates needs evaluation. A 64-sample kernel spans 0.5 s
at 128 Hz but 0.25 s at nominal 256 Hz. Constructor compatibility is therefore not
proof of equivalent behavior. Source header licensing distinguishes CC0 and Apache
2.0 portions; GitHub reports `NOASSERTION`. Inspect `LICENSE.TXT` before reuse.
Only source inspection occurred; no model was executed or copied into the product.

Context7 did not resolve the exact ARL repository. It did resolve
`/braindecode/braindecode`, whose EEGNet source also exposes channel/time configuration
and temporal/depthwise/separable blocks. [Braindecode EEGNet](https://github.com/braindecode/braindecode/blob/master/braindecode/models/eegnet.py)
is an alternative implementation candidate, not an installed dependency or a selected
version. [Provenance register](../studies/bedroom-bci/originals/cnn-eegnet-sources.json).

## Corrections to avoid over-reading the article

- Learned feature extraction does not remove researcher choices: data selection,
  labels, preprocessing, windows, architecture and evaluation still shape results.
- Daily fine-tuning is a proposed strategy, not a universal requirement proved for
  our setup. First measure held-out-session behavior and compare calibration options.
- Architecture code is not pretrained weights, and weights are not a validated
  activity detector. Transfer across different channels/tasks needs evidence.

## How it could fit our project — proposed only

[Concrete input examples and small deliverables](INPUT-CONTRACT-EXAMPLES.md)
walk through the user's activity labels, four-channel windows and realistic
comparison/replay/report prototypes before model training.

| Stage / tool | Role | MuseBoard seam and next evidence |
| --- | --- | --- |
| Existing capture and markers | Store original sample frames and user observations. | Keep `backend/capture/`, primary labels, tags, revisions and private source files unchanged. |
| Future epoch adapter | Convert completed ranges into explicitly described numeric arrays. | Separate optional module reads exports; validate four-channel order, units, clocks, gap policy and window length before any tensor construction. |
| Existing SciPy summary / future simple baseline | Establish an interpretable reference before a neural model. | Preserve `backend/analysis/` as independent source-linked review; comparisons and classifier baselines still need a reviewed implementation slice. |
| Optional EEGNet or Braindecode experiment | Learn temporal/spatial features and predict declared classes. | Separate pinned environment/entry point; no production transport switch and no silent download. Test shapes first, then training/reproducibility and unknown inputs. |
| Session-held-out evaluation | Test new data without training/evaluation leakage. | Split sessions before overlapping windows; calibration data and final test data remain disjoint. Compare against chance/rest/abstention and simple baselines. |
| Possible live feedback | Consume validated predictions and measure end-to-end latency. | Only after offline/replay parity, contact/timing evidence and held-out results; keep an explicit disable path. |

An EEG CNN consumes numeric channel-by-time arrays; creating pictures of plots is
not required. The arrays' axes carry different meanings, so arbitrary channel
reordering is not harmless. Our four primary channels are not equivalent to eight
other electrodes merely because a constructor can accept `Chans=4`.

For `invisible_light_manipulation` or `incantation_observation`, preserve chosen
labels/context and compare repeated sessions first. Future predictions would mean
the model distinguishes patterns associated with those recorded labels under the
tested conditions—not that it establishes an activity's mechanism or cause.

## Plannable contract for a later experiment

```yaml
capability: eegnet_offline_experiment
status: research_only_not_implemented
input:
  source: closed_capture_or_completed_range
  channels: explicitly_named_and_ordered
  nominal_rate_hz: 256
  physical_units_and_clock: require_validation_or_explicit_experimental_limit
  representation: numeric_raw_samples_not_SVG_or_bandpower_columns
  gaps: exclude_or_explicitly_handle_without_inventing_observed_samples
  labels: preserve_human_observations_and_context_separately
evaluation:
  split_unit: session_or_day_before_windowing
  transforms: fit_on_training_data_only
  calibration: disjoint_from_held_out_test
  compare: [simple_baseline, class_balance, rest_or_abstention]
output: private_versioned_report_with_source_split_and_model_identity
runtime: isolated_pinned_environment_after_design_review
rollback: detach_experiment_preserve_recordings_and_marker_history
```

This is not a second implementation plan approval or a recommendation to install
PyTorch/TensorFlow on the current Mac immediately. Package/CPU/macOS compatibility,
dataset suitability, compute cost, licenses and actual four-channel performance
remain research/validation tasks.

[Current practical first pass](FIRST-PASS-IMPLEMENTATION.md) ·
[Original study stages](../studies/bedroom-bci/STAGES.md) ·
[Dashboard feature/tool table](../dashboard/DESIGN-REVIEW.md).

## Archived primary source

The requested pinned [EEGModels source and original license](references/arl-eegmodels/README.md)
are now stored locally and mirrored with a download/checksum manifest. This is a
reference import only; no TensorFlow dependency, trained weights or runtime
integration was introduced. [Recording duration versus window length](INPUT-CONTRACT-EXAMPLES.md#ten-minutes-of-recording-four-seconds-at-a-time)
explains how a ten-minute activity can supply successive short analysis windows.
