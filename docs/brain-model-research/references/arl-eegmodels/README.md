# ARL EEGModels reference snapshot

Unmodified reference source requested for the EEGNet study; **not a MuseBoard
runtime module, installed model or set of trained weights**. Read alongside the
[EEGNet review](../../EEGNET-CNN-REVIEW.md) and
[input-contract examples](../../INPUT-CONTRACT-EXAMPLES.md).

- Upstream: https://github.com/vlawhern/arl-eegmodels
- Pinned revision: `4a512e503198db2010848813ead9afbf8cd54c97`.
- [Local original source](EEGModels.py): CNN architecture definitions including EEGNet.
- [Original license](LICENSE.txt): retain in full; combines CC0 terms with a
  patent provision and Apache 2.0 terms for applicable portions. Do not replace
  this with a generic single-license label.
- [Download URLs, byte counts and SHA-256](source-manifest.json): redownload the
  exact revision and verify the archived files. The upstream root tree listed
  `LICENSE.txt` and no separate NOTICE file at this revision.

The source header refers to `LICENSE.TXT`, but the actual upstream filename is
`LICENSE.txt`; this snapshot preserves the real filename and original bytes.
The source describes older TensorFlow dependencies and a 128 Hz starting
assumption. Copying this reference does not establish compatibility with our
Python environment, four-channel montage or nominal 256 Hz acquisition. Any future
experiment needs its own isolated environment, declared input/preprocessing
contract, session-separated evaluation and explicitly selected model settings.
Do not add this folder to the application import path.

Mirrored reference location:
`smb://HOM-LAB-HVH-01/public/apps/muse-sdk/docs/brain-model-research/references/arl-eegmodels/`.
Remove this folder and its research links to undo the reference import; captures
and runtime dependencies are unaffected.
