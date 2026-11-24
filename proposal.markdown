# Proposals: useful device workflows

November 24, 2026. Recommendations in order; research details and checked versus
planned sources are in [external resources](docs/EXTERNAL-RESOURCES.md) and
[community resources](docs/COMMUNITY.md).

- **Accepted: replay during development — MNE-LSL PlayerLSL.** Use synthetic or explicitly permitted recordings to exercise long-running analysis without keeping the headband powered on. Keep replay visibly labeled and retain separate live hardware acceptance.
- **Accepted direction: understandable frequency summaries — MNE-LSL/SciPy.** Adapt the rolling band-power example to four EEG channels, beginning with synthetic known-frequency tests and explicit missing-window handling. Validate units, timing and artifacts before interpreting live results; this is not a ready-made focus score.
- **Optional reconnect experiment — OpenMuse PR25.** The branch is downloaded separately, with an environment-selectable CLI experiment and a normal-completion fix tested against its real retry wrapper. Do not promote it into our worker yet: normal BLE-loss handling, Bleak compatibility, total duration, cleanup and explicit gaps still need integration tests.
- **Background acquisition and recovery — existing worker/Bleak lifecycle.** Keep a single acquisition owner running and evaluate bounded recovery with a new recorded segment after a dropout. No researched Athena keepalive command or method to wake a powered-off headband was established; retry is not proof of uninterrupted capture.
- **Independent transport candidate — BrainFlow Athena board.** Its documentation explicitly covers Mac and Linux, plus signal-processing facilities. Evaluate a pinned compatible release in isolation and compare channel units, timing and cleanup before considering a transport option.
- **Signal-health summary — sample-age/rate checks plus MNE/SciPy preprocessing.** Report stale data, gaps, flatline/clipping and motion-associated artifacts with clear labels. These flags help troubleshooting but do not establish electrode impedance or good skin contact.
- **Recording and event markers — LSL/LabRecorder and Krigolson examples.** These offer a grounded route to replayable experiments and synchronized annotations. They need an optional LSL bridge, storage policy and clock/reference validation before event-locked analyses.
- **Powered capture/USB-C — vendor engineering confirmation needed.** General support guidance says Bluetooth is unavailable while plugged in; no developer-specific Athena exception or USB data protocol was found. Treat this as an unresolved capability question rather than a consumer-app instruction proving every engineering possibility impossible.

The dashboard now reports one configured runtime row; sample Prepare/Build
remain developer CLI operations. [Reconnect experiment and known limitations](lab/experiments/openmuse-reconnect/README.md).

- **Implemented experiment: activity-labeled capture — existing worker plus a local recording sink.** Record operator-described activity intervals alongside decoded EEG for offline inspection and later replay, keeping gaps and timing uncertainty explicit. [Capture usage](docs/ACTIVITY-CAPTURE.md) documents point/range tags, corrections, durable metadata and exact snippet exports; labels are observations, not recognized activities.


- **Adopt Krigolson's experiment method selectively — current capture plus optional future LSL/MNE interchange.** Keep continuous source data, repeated labeled conditions, quality exclusions and task-outcome measures; retain our editable marker/audit storage and Athena driver. [Detailed comparison](docs/KRIGOLSON-REVIEW.md) identifies legacy assumptions, source availability and the steps needed before useful feedback or training claims.
- **Implemented: fast isolated upstream trials — pinned checkouts and an explicit environment selector.** The [experiment launcher](lab/experiments/README.md) checks reviewed source fingerprints, shares hardware ownership and keeps per-profile output separate. PR25 remains experimental; no branch or dependency is silently substituted into the dashboard.

- **Reversible legacy-methodology replacement:** prefer an optional offline MNE-Python conversion/annotation process, then MNE-LSL replay; LabRecorder/pyxdf are optional LSL/XDF interoperability tools. [Source/contract review](docs/KRIGOLSON-REPLACEMENTS.md) identifies unit, clock, marker and gap mappings that must be verified first. Keep acquisition and canonical recordings unchanged; no replacement adapter or dependency was installed by this review.

- **Brain-model methods — research, not a direct MRI-to-EEG integration.** [BrainIAC/BrainLM investigation](docs/brain-model-research/README.md) finds masked learning and time-frequency sequences worth studying, while their pretrained MRI/fMRI input assumptions do not match four-channel Muse data. Prefer labeled spectra and simple causal forecast baselines first, then an isolated EEG-specific LaBraM experiment if it improves held-out results; no model/dependency was installed.
