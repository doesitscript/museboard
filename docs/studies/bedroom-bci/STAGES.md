# Stage-by-stage study

These notes describe the author's choices and results, not a validated recipe.
Source identifiers resolve in [the originals register](originals/README.md).

## 1. Choose a question and hardware — S1

The author framed an inexpensive home BCI and selected Muse 2 for accessibility.
Four measurement channels plus a reference were involved; the reference is not
a fifth independent signal channel. The article introduces the acquisition →
processing → interpretation loop. Its hardware choice later proved poorly suited
to the selected motor-imagery task. [Original part 1](https://medium.com/building-a-bedroom-bci/why-what-and-how-to-start-your-own-brain-computer-interface-project-5473557f051d).

## 2. Collect labeled examples — S2

Mind Monitor supplied CSV recording and marker buttons. The author chose saved
recordings over initial live streaming, using processed band features at 10 Hz
rather than treating them as raw 256 Hz EEG. The experiment alternated imagined
left/right bottle pickup. Three participants contributed about 15 minutes;
discarding poor recordings left about 10 minutes. The inputs were five band
features for each of four channels, or 20 features. Plotting labels alongside
signals was the first sanity check. [Original part 2](https://medium.com/building-a-bedroom-bci/collecting-brain-signal-data-using-the-muse-2-eeg-headset-a2d45ae00455).

## 3. Transform data into features — S3

The experiment used three-component mixture models for outliers, a probability
cutoff of 0.0005, and linear interpolation after removal. Four PCA components
and 20 ICA components were added experimentally. Statistics over 1/2/3-second
windows, with overlapping windows and frequency-derived features, expanded 20
inputs to 584. The author explicitly questioned whether all these features were
necessary or correct. Interpolation and component expansion are historical
choices, not defaults to transplant into our raw-signal path.
[Original part 3](https://medium.com/building-a-bedroom-bci/pre-processing-of-muse-2-eeg-data-27666baeb631).

## 4. Compare offline models — S4

Feature subsets and several classifiers were compared using a random 60/20/20
train/validation/test division. Random forest with tuning performed best in the
author's experiment. The initially reported F1 near 0.85 omitted the resting
condition; adding the third, undefined class reduced it to about 0.63. That
correction changes the meaning of the result. Mixed-person random splits do not
establish performance on an unseen person or day.
[Original part 4](https://medium.com/building-a-bedroom-bci/experimenting-with-machine-learning-for-eeg-data-ed4059a1e320).

## 5. Try live feedback — S5

Mind Monitor's OSC stream fed batches of 30 band-feature observations over three
seconds. The preparation steps produced a classifier input, and the predicted
class moved a dot. Actual predictions were strongly biased left. Part 5 recalls
F1 as 0.58, differing from part 4's corrected 0.63; neither figure should be
silently substituted for the other. Sensor loss could pause the program.
The author proposed more data, raw EEG and more EEG-specific methods next.
[Original part 5](https://medium.com/building-a-bedroom-bci/real-time-motor-imagery-predictions-with-a-bedroom-bci-system-8db20fb7c36a).

## 6. Revisit the failures — S6 / S7

The later guide describes a closed loop: user → collection → preprocessing →
features → prediction → output → user. This makes live feedback a separate
validation problem rather than an automatic consequence of an offline score.
[2022 guide opening](https://medium.com/the-ultimate-bedroom-bci-guide/the-6-essential-steps-to-build-your-bedroom-bci-bef7081d9c81).

The retrospective identifies electrode location, experiment setup, generic
feature engineering and cross-person variability as mistakes. The second project
used a g.tec Unicorn with motor-area coverage. That hardware change matters:
improved results are not proof the original Muse pipeline became reliable.
Its headline about traditional methods is the author's conclusion, not a universal
prohibition on simple EEG baselines.
[2022 retrospective](https://medium.com/the-ultimate-bedroom-bci-guide/building-my-first-bedroom-bci-4-mistakes-i-made-74e420d3c5ae).

## Code inspection — R1

Reviewed upstream revision `41b04ebb26aaa7a2c89fad85df34123e545c2653`:

| Entry | What it does | Reuse concern |
| --- | --- | --- |
| `1_createdata.py` | CSV/label preparation entry | Mind Monitor columns differ from our raw capture schema. |
| `3_features.py` | Components and window features | Sets `fs = 100` although the article describes 10 Hz band inputs. Frequency units need audit. |
| `4_MLmodels.py` | Splitting, feature subsets and classification | Random splitting follows previously generated overlapping features; leakage must be excluded in a new design. |
| `5_realtime_predictions.py` | OSC callbacks, buffering, feature generation and dot feedback | Fabricated calendar index; counts callbacks rather than proving synchronized channel frames; refits preparation on each batch. |

These are concrete reasons to reuse the workflow selectively. A Fourier transform
of a 10 Hz band-power trajectory describes that trajectory's variation, not the
original alpha oscillation. The repository contains serialized models; none were
loaded or executed. No license file appeared in its pinned tree, so source was
inspected as a reference and not copied into our application.
[Pinned code](https://github.com/Timm877/BCI_Project/tree/41b04ebb26aaa7a2c89fad85df34123e545c2653).

## Later CNN follow-up — separate from the original five stages

Research note: the author's [2022 CNN article](https://medium.com/data-science/convolutional-neural-networks-for-eeg-brain-computer-interfaces-9ee9f3dd2b81)
is now reviewed in [the EEGNet follow-up](../../brain-model-research/EEGNET-CNN-REVIEW.md).
It adds architecture/input-contract and transfer-learning questions; it does not
retroactively replace the original random-forest experiment or its results.
