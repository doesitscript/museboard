# LaBraM: promising EEG candidate, not yet integrated

[Official project](https://github.com/935963004/LaBraM) ·
[Author paper](https://openreview.net/forum?id=QzTpTRVtrP).
**Recommendation:** investigate this after readable summaries and simple baselines.
It is an EEG-specific representation model, so its input domain is closer to
Muse than MRI/fMRI models. That is a reason to test it, not evidence of accuracy.
No model weights or dependencies have been installed in MuseBoard.

## Why it is worth investigating

The inspected `utils.py` channel map contains **AF7, AF8, TP9 and TP10**.
`get_input_chans` maps channel names to position embeddings, while
`modeling_finetune.py` accepts channel/time patches and selected positions.
This supplies a concrete seam for our four explicitly named channels. The code
also contains a downstream classifier; it is not automatically a future-wave
prediction head. Four-channel Athena performance remains unknown.

The repository LICENSE is MIT; checkpoint, dataset and third-party terms still
need separate review. Source was inspected at
`c431221e6cfd23dbfa9950e0180682fb322b0548`. [Full evidence](SOURCES.md).

## Start with source inspection, outside MuseBoard

Optional commands for a fresh checkout only; they were **not executed** by this
documentation reorganization. Preserve an existing checkout if that path exists.

```bash
cd /Users/joshc/develop
git clone https://github.com/935963004/LaBraM.git LaBraM
cd LaBraM
git checkout --detach c431221e6cfd23dbfa9950e0180682fb322b0548
less README.md
less utils.py
less modeling_finetune.py
```

Read the upstream fine-tuning and dataset recipe before choosing a model/checkpoint.
Its documented preprocessing includes 200 Hz and microvolt inputs; our stream is
nominally 256 Hz with units/timing still marked unvalidated. The upstream recipe
also mentions a 50 Hz notch: validate the actual noise environment and intended
analysis before adopting that setting. Do not relabel sample rate or units.

The published setup recipe uses CUDA/PyTorch, and pretraining recipes target
multiple NVIDIA GPUs. Do not run that installation recipe in MuseBoard's working
Mac environment. A first trial should use a separate pinned environment, a small
pretrained model/bounded batch and a measured compatible runtime. CPU inference
speed/memory and supported dependency versions on this Intel Mac have not been
benchmarked; we are not proposing to pretrain the model from scratch.

## Bridge our two projects explicitly

| Existing MuseBoard boundary | Proposed LaBraM adapter responsibility | Required proof |
| --- | --- | --- |
| `backend/capture/samples.py`, saved frames and channel names | Read bounded complete windows and map actual channel order through upstream positions | Four-channel ordering, missing/stale/flat/gapped input behavior; no dummy channels invented |
| `capture/manager.py` manifest and `labs/openmuse_packets.py` | Validate scale/reference, then explicitly filter/resample into the checkpoint's expected recipe | Known-unit fixtures, resampling tests and physical unit/reference validation; never silently assume microvolts |
| `capture/models.py` point/range markers, edits and history | Build label/window records from an immutable marker-revision snapshot | Preserve IDs/history; exclude open/reversed/ambiguous ranges; map marker and sample clocks |
| Existing independent captures/sessions | Build whole-session train/validation/test splits | No overlapping-window leakage; normalization fitted on training data only |
| Optional separate process, not a current module | Extract frozen features first; compare a simple head with simpler spectral features | Measurable improvement on unseen sessions, resource bounds and reproducible tool/checkpoint provenance |

Proposed data flow, **not a callable API today**:

```text
capture + manifest + marker snapshot
  → validate units/times/channel order/gaps
  → bounded windows + explicit preprocessing/resampling
  → LaBraM channel positions + pretrained features
  → simple task-specific head + held-out comparison report
```

Clock mapping is substantive: stored sample observation time, reconstructed EEG
sample time and browser click time are not automatically interchangeable. The
[offline adapter review](../KRIGOLSON-REPLACEMENTS.md) explains this gap. Work is
more than renaming a tensor, but it can remain a small isolated adapter plus an
evaluation harness rather than a rewrite of our app. Size/effort is unmeasured.

## Initial targets and decision points

1. **Shape/contract smoke test:** synthetic known-unit four-channel input reaches
   the intended feature output, with finite values and a deterministic eval-mode
   path. This checks software compatibility, not useful recognition.
2. **Frozen-feature comparison:** compare repeated labeled activities against
   simple band-power features using the same held-out sessions and quality rules.
   Report failures/chance-level results as well as any gain.
3. **Only then consider adaptation:** a small trained head or finetuning may be
   justified if frozen features help and enough independent labeled sessions
   exist. Classifying a task label does not establish calmness or skill improvement.

Daily-use targets and current dashboard controls: [activity summaries](ACTIVITY-SUMMARIES.md).
N13/N14/N18 physical gates remain open. Keep derived outputs private and separate
from source recordings. Removing this future adapter/environment must leave
Scan/Connect, capture, marker edits and exports working. No dashboard flag,
database change or model-runtime module exists for LaBraM today.
