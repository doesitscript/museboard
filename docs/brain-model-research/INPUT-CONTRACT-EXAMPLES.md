# Input contracts: concrete activity examples and near-term outcomes

This is a teaching example and a list of proposed next slices, not an installed
model or new feature implementation. [EEGNet research](EEGNET-CNN-REVIEW.md) and
[the current record/review guide](../observations/README.md) describe the boundaries.

## What the contract means

A saved signal needs a description of what its numbers represent. A particular
trained model also has an expected description. Before using one with the other,
we check channel identities/order, rate, time-window length, units/representation
and preprocessing. Matching the array dimensions alone is insufficient.

For example, a four-second interval at **nominal 256 samples per second** contains
1,024 samples per channel. Four channels produce a `4 × 1024` numeric array.
Each row is a channel; each column is the next sample position. An EEG CNN can
consume those arrays directly; a screenshot or image of the wave is unnecessary.
Physical timing/units and actual packet loss still require our open validations.
The shape assumes a continuous nominal-grid window; an elapsed-time export is
not guaranteed to contain exactly that many frames.

## Example: your activity and its observation tags

```python
# PSEUDOCODE ONLY. Identifiers are fabricated; no personal signal values shown.
example = {
    "capture_id": "example_capture",
    "range_id": "example_completed_range",
    "activity_label": "invisible_light_manipulation",
    "context_tags": ["incantation_observation"],
    "start_seconds": 20,
    "end_seconds": 24,
    "channels": ["TP9", "AF7", "AF8", "TP10"],
    "sample_rate_hz": 256,           # nominal, not proof of clock accuracy
    "samples_per_channel": 1024,
    "representation": "saved_decoded_samples",
    "units": "recorded_units_unvalidated",
}

X = [
    TP9_readings_for_that_range,     # 1,024 numbers
    AF7_readings_for_that_range,     # 1,024 numbers
    AF8_readings_for_that_range,     # 1,024 numbers
    TP10_readings_for_that_range,    # 1,024 numbers
]                                  # shape: channels × samples
```

The activity name tells us what you marked. It does not change the readings.
Context tags let us group or exclude observations later. For a future classifier,
the label is a separate training target: feeding that target into the signal input
would leak the answer into the model.

One such interval is one **window** or **epoch**. A batch of six windows would
have shape `6 × 4 × 1024` in a channels-first representation. The inspected ARL
Keras EEGNet expects an additional final singleton axis:
`6 × 4 × 1024 × 1`. Another framework can require a different axis layout; a
documented adapter translates it. This is an illustration of an expected contract,
not a claim that we already have suitable trained weights.

## What goes wrong when the descriptions disagree

| Situation | Why it matters | Appropriate action |
| --- | --- | --- |
| Same channels arrive in another order | The row intended for TP9 could be interpreted as AF7. | Reorder using trustworthy channel names into the declared order. |
| A channel is absent | Four rows would include invented data if we silently filled the missing row with zeros. | Flag/reject the window or use a separately validated missing-data method. |
| 1,024 samples are recorded at 128 Hz | That spans eight seconds, not the four seconds assumed at 256 Hz. | Validate rate/duration; any resampling and resulting shape belong in the declared preprocessing contract. Relabeling the rate is not resampling. |
| An eight-channel example is changed to four | A spatial kernel and its learned weights refer to particular channels/locations. | Design/evaluate an appropriate model or adapter; duplicating rows does not reproduce the missing measurements. |
| Raw readings are replaced with processed band powers | A raw waveform and a 10 Hz band-power trajectory encode different information. | Use the representation the chosen pipeline was trained/evaluated on. |
| Units or normalization change | The same physical signal can have a very different numerical magnitude. | Establish the units and reuse training-fitted transformations; do not guess a conversion while our units are unvalidated. |
| The dashboard gain changes | The displayed line becomes larger, while stored sample values remain the same. | Continue reading original capture data for analysis/model inputs, never SVG coordinates. |

The inspected EEGNet source describes a 128 Hz starting assumption. A 64-sample
temporal kernel covers half a second at 128 Hz and a quarter-second at 256 Hz.
That illustrates why “the code accepts the array” is a weaker check than “this
array has the meaning the trained model expects.”
[Pinned primary implementation](https://github.com/vlawhern/arl-eegmodels/blob/4a512e503198db2010848813ead9afbf8cd54c97/EEGModels.py).

## A useful first outcome without training anything

```python
# PSEUDOCODE: read_capture/build_window/compare are illustrative, not existing APIs.
# Our current app already creates saved per-range waveform/PSD/alpha reviews.
baseline = read_capture("baseline_range")
activity = read_capture("invisible_light_manipulation_range")

for source in [baseline, activity]:
    windows = build_windows(source, channels=EXPECTED_ORDER,
                            samples=1024, step=512)
    for window in windows:
        if window_has_known_gap_or_missing_channel(window):
            record_exclusion(window)
            continue
        feature_rows.append({
            "capture_id": source.capture_id,
            "activity_label": source.activity_label,
            "context_tags": source.context_tags,
            "relative_alpha_by_channel": welch_relative_alpha(window),
        })

compare_distributions(feature_rows, grouped_by="activity_label")
```

The proposed result is a comparison of recorded intervals: for each channel,
show the distribution of relative alpha, how many windows contributed and which
were excluded. This can answer “what differed in these recordings?” It does not
establish why it differed. The pseudocode's gap checks are requirements, not a
claim that current software detects every physical missing sample.

Our existing per-range review is the starting point. The group-comparison layer
in this example is proposed; no trained model is needed to build it.

## Realistic small deliverables

Rough prototype effort assumes the current app works and suitable recordings
exist. It excludes collecting enough data, resolving hardware faults and validating
scientific interpretations. These are scope estimates, not delivery commitments.

| Suggested order | Deliverable | Tools / workflow role | Useful output | Rough prototype scope |
| --- | --- | --- | --- | --- |
| Available now | Labeled waveform, spectrum and alpha review | Existing capture + SciPy + review UI: **record → mark range → stop → review**. | Reopen the exact interval associated with your activity and tags. | Already implemented; measurement validation remains separate. |
| 1 | Baseline-versus-activity comparison | First-party aggregation of existing SciPy reports: **review → compare**. | Side-by-side channel summaries/plots for `quiet_baseline` versus your chosen activity, including valid/excluded counts. | One small coding slice, roughly half to one development day. |
| 2 | Point-marker navigator | Existing capture index + a bounded read/view endpoint: **mark → revisit**. | Select an interesting point and inspect, for example, five seconds before/after within an already recorded capture. | About one small coding slice; no recovery of data from before recording started. |
| 3 | Repeatable replay | First-party replay of saved event frames; optional MNE-LSL adapter later: **saved capture → simulated acquisition → test**. | Reproduce chart changes and interruptions while the physical headband is off. | Roughly one development day for a minimal single-format replay; integration breadth adds work. |
| 4 | Shareable private session report | Existing saved review/marker metadata plus a local exporter: **review → document**. | One HTML/Markdown report with plots, activity labels, context, source identity and exclusions. | A small coding slice; default output stays outside public mirrors. |
| After replay validation | Instrument-style live bar or tone | Bounded rolling SciPy features: **acquire → feature → feedback**. | A bar/tone that tracks a declared frequency statistic, without naming it a calmness or concentration score. | A larger slice: streaming lifecycle, unavailable-input handling and latency tests are needed. |

My recommendation is the **baseline/activity comparison**, followed by the
**point-marker navigator**. They turn your existing annotations into something
you can inspect and compare, and prepare useful data for later work.

An EEGNet activity detector, cross-person transfer or prediction of upcoming brain
waves is a separate research effort. A model-training script may be quick to write;
credible performance needs repeatable data and held-out-session evidence. That is
not a short-turnaround promise from the imported projects.

## Source and implementation boundaries

These examples combine our existing capture/review contracts with reviewed EEGNet
input conventions; the proposals are our own engineering recommendations. No model,
dependency or new analysis product feature is installed by this guide.

- [EEGNet/CNN source and limitations](EEGNET-CNN-REVIEW.md).
- [Original study and correction history](../studies/bedroom-bci/STAGES.md).
- [2023 review and offline/online cautions](../support-material/papers/sensors-2023-2798/README.md).
- [Current dashboard and feature/tool table](../dashboard/DESIGN-REVIEW.md).
- Context7 `/braindecode/braindecode`: channel/time/rate parameters and EEGNet source;
  [official implementation](https://github.com/braindecode/braindecode/blob/master/braindecode/models/eegnet.py).
