# Rejected for direct Muse use: BrainIAC and BrainLM

**Decision scope:** do not install either as MuseBoard's pretrained EEG model.
This is a suitability decision from code/model-card review, not a claim that
inference tests failed or that either research project lacks value. Useful
learning methods remain ideas for later EEG-specific experiments.

## BrainIAC — MRI anatomy, not four electrode signals

[Official repository](https://github.com/AIM-KannLab/BrainIAC) ·
[2026 paper](https://www.nature.com/articles/s41593-026-02202-6).
This is the strongest match to the remembered recent MRI-image model. It learns
structural MRI representations for downstream brain-image tasks and visualizations.

Inspected `src/model.py` configures a single-channel MONAI ViT for a
`96 × 96 × 96` volume with `16 × 16 × 16` patches and strict checkpoint loading.
Its loader accepts CPU as well as CUDA, but no runtime/memory benchmark was run
on our Intel Mac. The custom license limits use to noncommercial academic
research/education, with separate permission required for commercial use.

**Why rejected here:** an EEG spectrogram does not become anatomical MRI by
reshaping it. A new input layer and finetuning experiment would not establish
that the existing MRI representations are useful for our task. There is no
validated route here from four Muse traces to the wearer's anatomical brain map.
Representation learning and careful downstream evaluation remain useful ideas;
[LaBraM](LABRAM-CANDIDATE.md) is a closer input-domain candidate.

## BrainLM — fMRI temporal learning, not a ready EEG checkpoint

[Official repository](https://github.com/vandijklab/BrainLM) ·
[ICLR 2024 paper](https://openreview.net/forum?id=RwI7ZEfR27) ·
[Author model card](https://huggingface.co/vandijklab/brainlm).
This better matches the memory of forecasting brain activity, but is older than
BrainIAC. The authors explicitly describe training/testing on fMRI only.

The inspected model consumes signal vectors `[batch, brain locations, timepoints]`
and spatial vectors `[batch, brain locations, 3]`. Configuration defaults include
424 locations, 490 timepoints and patches of 49; these are not universal values
for every checkpoint. Its repository LICENSE is CC BY-NC-ND 4.0.

**Why rejected here:** four scalp electrodes do not provide those fMRI locations,
coordinates or blood-oxygen signals. Duplicating channels or inventing coordinates
would satisfy neither the physical measurement nor the training distribution.
The masked-learning idea can inspire an EEG objective, but adapting that method
is a new training/evaluation task. Random masked reconstruction may use later
context; it must not be presented as causal future prediction.

## What “they both become math” does and does not allow

Structural MRI describes spatial anatomy, fMRI follows blood-oxygen-related
changes and Muse measures scalp electrical signals. Common tools—patches,
embeddings, masked learning—can transfer as methods. Merely matching array
shapes does not make their observations equivalent.

Time-frequency images are a valid EEG representation and can form sequences;
[initial experiments](ACTIVITY-SUMMARIES.md) describe how to use that idea without
pretending the images are MRI. An actual EEG↔fMRI model would require suitable
aligned paired measurements, task/clock models and independent validation.
Generated brain-looking images alone would not validate anatomy or brain mapping.

## What would change these decisions?

Revisit only with a specific task, suitable data, compatible terms and an
independent held-out benchmark showing a benefit over simpler EEG methods.
Retain source/capture provenance and keep any trial optional. Do not modify the
live acquisition path to force a model into it. Exact source revisions, code
files and license observations: [sources](SOURCES.md).
