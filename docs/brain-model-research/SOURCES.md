# Research sources and reproducibility

Snapshot: November 24, 2026. Exact pins below describe inspected source, not newly
adopted release/dependency pins. No models were benchmarked, installed or trained;
no weights, participant scans/signals or paired EEG/fMRI data were downloaded.
Selected source/documentation text remains ignored under
`.work/diagnostics/brain-model-review/`.

| Project | Reviewed revision / files | Finding routed to |
| --- | --- | --- |
| [BrainIAC](https://github.com/AIM-KannLab/BrainIAC) | `ba60f45bed832ee0e5683c678caeaeefe2072f0d`: `src/model.py`, `dataset.py`, `load_brainiac.py`, feature source, README and LICENSE | [Rejected direct-use candidates](REJECTED-FOR-DIRECT-USE.md) |
| [BrainLM](https://github.com/vandijklab/BrainLM) | `eded39c86c27e03f5ead1d6a14311e92d1305e5e`: `brainlm_mae/configuration_brainlm.py`, `modeling_brainlm.py`, toolkit, README, LICENSE and author model card | [Rejected direct-use candidates](REJECTED-FOR-DIRECT-USE.md) plus learning-method inspiration |
| [LaBraM](https://github.com/935963004/LaBraM) | `c431221e6cfd23dbfa9950e0180682fb322b0548`: `utils.py`, `modeling_finetune.py`, README and LICENSE | [Candidate and bridge](LABRAM-CANDIDATE.md) |
| MuseBoard | `capture/{models,manager,samples,writer,api}.py`, `labs/openmuse_packets.py`, frontend capture controls and export guide | [Daily use and summary targets](ACTIVITY-SUMMARIES.md) |

## Research method and primary references

Context7 was tried first with the remembered description, then with BrainIAC and
BrainLM after web discovery. It returned unrelated libraries, not matching
indexed projects; they were not substituted. Firecrawl searches located author
repositories/papers, followed by direct pinned code/model-card inspection.
Context7 `/mne-tools/mne-python` did supply relevant EEG time-frequency methods.

- BrainIAC [Nature Neuroscience 2026 paper](https://www.nature.com/articles/s41593-026-02202-6)
  and [inspected model](https://github.com/AIM-KannLab/BrainIAC/blob/ba60f45bed832ee0e5683c678caeaeefe2072f0d/src/model.py).
- BrainLM [ICLR 2024 paper](https://openreview.net/forum?id=RwI7ZEfR27),
  [author model card](https://huggingface.co/vandijklab/brainlm),
  [inspected model](https://github.com/vandijklab/BrainLM/blob/eded39c86c27e03f5ead1d6a14311e92d1305e5e/brainlm_mae/modeling_brainlm.py).
- LaBraM [author paper](https://openreview.net/forum?id=QzTpTRVtrP),
  [channel map](https://github.com/935963004/LaBraM/blob/c431221e6cfd23dbfa9950e0180682fb322b0548/utils.py),
  [recipe](https://github.com/935963004/LaBraM/blob/c431221e6cfd23dbfa9950e0180682fb322b0548/README.md).
- MNE [time-frequency methods](https://mne.tools/stable/auto_tutorials/time-freq/index.html),
  used as an analysis-method reference, not an MRI-to-EEG conversion promise.

BrainIAC's custom research-only license, BrainLM's CC BY-NC-ND 4.0 repository
license and LaBraM's MIT repository license were inspected. They do not establish
separate checkpoint, training-data or third-party dependency terms. Resolve those
for the specific artifacts before copying/redistributing/adopting them.

## Future evidence to add

Record the exact checkpoint/source/dependency revisions, input/channel/unit/clock
contract, preprocessing and marker snapshot, dataset/session split, measured
resources, baseline comparison and failures for every executed experiment. Retain
unknowns and rejected results. Raw participant data stays private; no biosignals
belong in public mirrors or Git. [Current index](README.md).

## Later EEGNet/CNN intake — November 24, 2026

The [EEGNet review](EEGNET-CNN-REVIEW.md) adds Tim de Boer's later article and
primary ARL source at `4a512e503198db2010848813ead9afbf8cd54c97`. Context7 had
no exact ARL match; Braindecode source excerpts were checked as an alternative.
Firecrawl retrieved the article, but embedded code appeared as placeholders.
The [machine-readable source record](../studies/bedroom-bci/originals/cnn-eegnet-sources.json)
includes URLs, hashes, license caveats and acquisition limits. No model executed,
no weights installed and no production dependencies changed.

## Primary-source archive — November 24, 2026

[ARL reference snapshot](references/arl-eegmodels/README.md) preserves the requested
`EEGModels.py` and actual upstream `LICENSE.txt` from the pinned revision above.
The source header capitalizes the license filename differently; the first request
for `LICENSE.TXT` returned HTTP 404, then the pinned Git tree supplied the correct
case. Per-file URLs, bytes and SHA-256 are recorded in the snapshot manifest.
No reference code was imported or executed.
