# Brain MRI/fMRI models: possible identification and value for MuseBoard

Reviewed November 24, 2026. **The remembered project is not confirmed.** BrainIAC
is the strongest match to a recent MRI-image model; BrainLM is the closer match
to temporal brain-state prediction. Both are worth understanding, but neither
provides a validated pretrained Muse EEG model. This is research only: no weights,
participant scans/signals or new runtime dependencies were downloaded or executed.

## Search trail and candidate identification

Context7 was tried first with the description, then with BrainIAC and BrainLM
after web discovery. It returned unrelated libraries, not matching official
entries; those results were not substituted for the requested projects. Firecrawl
search led to author repositories, the BrainIAC paper and the BrainLM paper/model
card. Direct pinned source filled the Context7 gaps. Context7's MNE-Python
reference did supply relevant EEG time-frequency methods.

| Candidate | What its authors/code actually work on | Why it may be the remembered project / MuseBoard fit |
| --- | --- | --- |
| [BrainIAC](https://github.com/AIM-KannLab/BrainIAC), [2026 Nature Neuroscience paper](https://www.nature.com/articles/s41593-026-02202-6) | Structural brain MRI representations, with downstream anatomy/clinical-analysis tasks and saliency visualizations. | Strongest recent-image-model candidate. Our inspected implementation expects a single-channel 3-D MRI volume, not four electrode traces. Learn representation/evaluation ideas; do not treat its predictions or heatmaps as EEG brain mapping. |
| [BrainLM](https://github.com/vandijklab/BrainLM), [ICLR 2024 paper](https://openreview.net/forum?id=RwI7ZEfR27) | Self-supervised masked prediction over fMRI activity dynamics; authors describe future-state forecasting. | Closest conceptual match to upcoming-pattern prediction, but older than BrainIAC. Its [model card](https://huggingface.co/vandijklab/brainlm) explicitly says training/testing were fMRI-only; EEG transfer is unverified. |
| [LaBraM](https://github.com/935963004/LaBraM) | EEG-specific channel/time patch representations and downstream fine-tuning. | A more relevant technical lead for EEG embeddings/activity experiments, not an identification of the MRI project. Four-channel Athena performance and a forecasting task are not established. |

## What the code inspection established

| Pinned code | Concrete input/implementation | Consequence |
| --- | --- | --- |
| BrainIAC `src/model.py`, `dataset.py`, `load_brainiac.py` | MONAI ViT configured for `96 × 96 × 96` volumes with `16 × 16 × 16` patches; one imaging channel, strict checkpoint loading. Loader supports a CPU device argument as well as its default CUDA path. | A spectrogram is not a compatible MRI volume merely because it can be reshaped. Changing dimensions/embedding inputs entails a new transfer-learning experiment; CPU support in a loader is not a benchmark on our Intel Mac. |
| BrainLM `brainlm_mae/configuration_brainlm.py`, `modeling_brainlm.py` | Signal vectors are `[batch, brain locations, timepoints]`; spatial vectors are `[batch, brain locations, 3]`. Inspected configuration defaults include 424 locations, 490 timepoints and temporal patches of 49; those are configuration values, not universal requirements for every checkpoint. | The trained spatial/temporal representation is for fMRI. Four scalp electrodes plus invented coordinates/duplicated channels are not equivalent inputs; a scientifically justified new mapping/training task is required. |
| LaBraM `utils.py`, `modeling_finetune.py` | Channel-position lookup contains AF7/AF8/TP9/TP10; `get_input_chans` maps names to embeddings. Finetuning accepts selected channel positions and channel/time patches; a provided example uses 200-sample patches and its classifier returns task outputs. | There is a concrete adapter seam, but matching names does not establish compatible units, referencing, preprocessing, sampling or four-channel accuracy. Validate the recipe/weights; do not silently reinterpret our 256-Hz stream as 200-Hz data. Classification support is not a ready forecasting head. |

These are source-contract observations, not inference/training results. No upstream
setup scripts, checkpoints or code were executed. Only selected source/document
text was retained under ignored `.work/diagnostics/brain-model-review/`.

## Why “it all becomes math” is useful but not sufficient

The common mathematical tools can transfer: patching a signal, learning an
embedding, hiding part of an input and learning to predict it, and comparing
held-out outcomes. The measured quantities still differ. Structural MRI encodes
spatial anatomy; fMRI follows blood-oxygen-related changes across brain locations;
Muse measures a small set of scalp electrical signals. Identical tensor shapes
would not give those numbers the same physical meaning or training distribution.

An EEG spectrogram is a legitimate image-like representation: time along one
axis, frequency along another, power as the value, with channels kept explicit.
MNE provides [time-frequency methods](https://mne.tools/stable/auto_tutorials/time-freq/index.html)
for this. Consecutive windows can form a sequence that an EEG-trained model
learns from. That is a promising interpretation of “images cascading into other
images”; it does not turn the data into anatomical MRI or validate MRI-model weights.

A learned EEG↔fMRI relationship is a separate multimodal research hypothesis.
It would require suitable aligned paired recordings/tasks, clock and measurement
models, and held-out validation. Reshaping four Muse traces alone supplies no
such correspondence. Generated brain-looking images would need independent
validation before being described as the wearer's anatomy or measured brain map.

## Useful next experiments, in recommended order — proposals only

1. **Labeled time-frequency summaries.** Reuse saved point/range markers to
   compare bounded, quality-flagged spectra across activities/sessions. Begin with
   synthetic known-frequency fixtures and the existing MNE conversion proposal.
   This produces an understandable result before introducing a large model.
2. **Small causal forecast benchmark.** Predict a defined future window of EEG
   or per-band power using past data only. Compare with last-value/persistence and
   a small autoregressive/linear baseline. Predictable short-term oscillation is
   not by itself evidence of attention, intentions, task success or brain training.
3. **EEG-specific representations.** After timing/units/gaps are handled, trial
   LaBraM in a separate pinned environment with explicit channel mapping, verified
   preprocessing and a frozen-feature/simple-head baseline. Its value would be
   better held-out activity comparison than our simple features, not model size.
4. **Adapt BrainLM's learning idea, not its fMRI checkpoint assumptions.** A
   masked EEG reconstruction objective could be explored, followed by a genuinely
   causal forecast evaluation. Random masked reconstruction can use later context;
   it must not be reported as future prediction. Training data and compute needs
   are unmeasured here; no feasibility promise is made for this Mac.

Use whole recording/session/day splits and a gap appropriate to the lookback plus
forecast horizon; overlapping windows must not leak between training and testing.
Fit normalization on training data only. Report horizon, error, baseline results,
quality exclusions and performance on new sessions; movement/eye artifacts must
not become an unexplained activity detector. Event-label recognition and improved
game performance are separate objectives requiring their own measured outcomes.

## Reversibility, prerequisites and licensing findings

Keep analysis a separate explicit offline process reading existing exports and
marker-revision snapshots, with derived private output and its own dependency
lock. Do not import it into Bluetooth startup, rewrite canonical recordings or
change the database to accommodate a model. Stopping/removing the optional process
must preserve acquisition and stored data. [Replacement boundary](KRIGOLSON-REPLACEMENTS.md).

N13 timing/units/loss, N14 contact and N18 recording validation remain open for
physical interpretation. Synthetic algorithm experiments can begin independently;
this research does not remove those gates. The downloaded recipes commonly use
CUDA/PyTorch; no working Mac runtime, training budget or model performance was tested.

The actual license files also matter before adapting implementation/weights:
BrainIAC's custom license restricts use to noncommercial academic research and
education and requires separate commercial permission; BrainLM's repository
LICENSE is CC BY-NC-ND 4.0. LaBraM's repository LICENSE is MIT. These observations
are not clearance of checkpoint, training-data or third-party dependency terms;
record/check those separately before redistribution or product adoption. No code
was copied into the application and no model was deployed by this review.

## Reviewed source revisions and evidence

- BrainIAC `ba60f45bed832ee0e5683c678caeaeefe2072f0d`:
  [model code](https://github.com/AIM-KannLab/BrainIAC/blob/ba60f45bed832ee0e5683c678caeaeefe2072f0d/src/model.py), README, dataset/loader/feature source and LICENSE.
- BrainLM `eded39c86c27e03f5ead1d6a14311e92d1305e5e`:
  [model code](https://github.com/vandijklab/BrainLM/blob/eded39c86c27e03f5ead1d6a14311e92d1305e5e/brainlm_mae/modeling_brainlm.py), configuration, toolkit, README, LICENSE and author model card.
- LaBraM `c431221e6cfd23dbfa9950e0180682fb322b0548`:
  [channel map](https://github.com/935963004/LaBraM/blob/c431221e6cfd23dbfa9950e0180682fb322b0548/utils.py), `modeling_finetune.py`, README and LICENSE.
- Context7 initial identification and exact-name attempts had no matching entry;
  MNE-Python time-frequency reference and primary paper/repository fallback were used.

[Resource roles](RESOURCE-ROLES.md) · [Capability/source map](CAPABILITY-MAP.md) ·
[Capture workflow](ACTIVITY-CAPTURE.md) · [Validation gates](VALIDATION-GATES.md).
