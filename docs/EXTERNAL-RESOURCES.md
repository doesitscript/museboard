# External processing resources and useful first examples

Reviewed November 24, 2026 using Context7, Firecrawl, downloaded examples and
read-only upstream source/issues. These are research recommendations; no new
processing product feature or dependency was introduced by this document.
Community discovery/status: [COMMUNITY](COMMUNITY.md).

[Bedroom BCI series study](studies/bedroom-bci/README.md) records stages, decisions,
results, later corrections, original source links and workflow maps. It distinguishes
raw Athena recordings from the older project's processed Muse 2 band features.
The approved [first-pass review](observations/README.md) now implements waveform/
PSD/relative-alpha summaries; broader comparisons and classifiers remain proposals.

[Resource roles, status and practical possibilities](RESOURCE-ROLES.md) records
the MNE-LSL sibling clone, sample-to-analysis boundaries and replay prerequisites.

## High-priority research — EEGLAB automated pipelines

**User priority, December 10, 2026:** This is a **high-priority item to research
and incorporate into MuseBoard**. Incorporation is the intended direction;
the integration approach and suitability still need research and design.

Source: [EEGLAB — Automated processing pipelines](https://eeglab.org/tutorials/11_Scripting/automated_pipeline.html),
reviewed December 10, 2026.

The tutorial shows how to automate EEG analysis across datasets in MATLAB using
EEGLAB. Its examples import BIDS data into a STUDY, re-reference and clean the
recordings with clean_rawdata, run independent component analysis (ICA) using
Picard, and use ICLabel to flag artifact components. They then produce either
event-related potentials (averaged responses around events) or spectral
comparisons between conditions. It also discusses dataset-specific cleaning
parameters, checking how much data was rejected, and controlling randomness.

For MuseBoard, research a repeatable offline preprocessing and analysis workflow
with recorded settings, quality/rejection reports and reproducible comparisons.
Determine how to connect our recordings and markers to EEGLAB, and compare direct
interoperability with equivalent steps in the existing Python stack. Evaluate
channel/reference/rank assumptions for our four primary EEG channels, preserve
gaps and event clocks, and check MATLAB/plugin/runtime and licensing requirements
before selecting an integration. Suitability of the tutorial defaults for
Muse/Athena remains unvalidated.

**Status:** research intake and user priority recorded; no pipeline executed or
software installed. Original recordings and marker history remain authoritative;
any cleaned data would be a separate derived artifact. Existing contact/timing
validation gates remain open.

## High-priority research — EEGChain

**User priority, December 10, 2026:** As with the EEGLAB tutorial above, this is
a **high-priority item to research and incorporate into MuseBoard**. The intended
direction is recorded; the integration approach still needs research and design.

Source: [fardinafdideh/EEGChain](https://github.com/fardinafdideh/EEGChain),
[README at revision 3bf7300](https://github.com/fardinafdideh/EEGChain/blob/3bf730080e8623876ccc7d2a60f3890da907284e/README.md),
reviewed December 10, 2026.

EEGChain is an EEGLAB-based graphical toolbox for building and managing EEG
processing pipelines in MATLAB. Its documented workflow lets users add, remove
and reorder processing blocks, edit each block's parameters, save and reload
named pipeline configurations, and execute them interactively or automatically
across multiple datasets. It complements the EEGLAB scripting tutorial with a
visual workflow editor and reusable batch-processing recipes.

For MuseBoard, research its pipeline-editor design, reusable configurations,
parameter tracking and batch-results workflow. Compare direct EEGChain/EEGLAB
interoperability with incorporating suitable workflow ideas into our existing
Python application. Evaluate four-channel inputs, units, gaps and marker/event
timing, plus MATLAB/EEGLAB/plugin requirements. The pinned repository
[license is GPL-3.0](https://github.com/fardinafdideh/EEGChain/blob/3bf730080e8623876ccc7d2a60f3890da907284e/LICENSE);
include licensing in the integration review.

**Status:** README and license reviewed; no toolbox installed, pipeline executed
or Muse/Athena compatibility validated. Preserve original recordings and marker
history, with any future processing outputs stored separately as derived data.

## Earlier processing recommendations

| Recommended order | Resource / useful outcome | Fit, missing work and honest limits |
| --- | --- | --- |
| 1 | [MNE-LSL rolling bandpower](https://mne.tools/mne-lsl/stable/generated/examples/20_bandpower.html): summarize how much signal energy lies in a frequency range instead of just drawing a waveform. [Source](https://github.com/mne-tools/mne-lsl/blob/main/examples/20_bandpower.py). | Concrete rolling-window example, also uses replay. Adapt channel names, sampling rate, units, artifact exclusions and gap handling. Its sample dataset is not Athena evidence; bandpower is not a validated calm/focus score. |
| 2 | [MNE-LSL PlayerLSL](https://mne.tools/mne-lsl/stable/): repeat known input as a stream for reproducible, long-running development. | Generate our own synthetic signal/file; assert expected frequency peaks, interruption handling and cleanup. LSL transport and clock correction cannot repair inaccurate device timestamps. Current MuseBoard worker does not publish an LSL outlet; an explicit optional bridge would be needed. |
| 3 | [OpenMuse processing/source](https://github.com/DominiqueMakowski/OpenMuse), [EEG/HRV proposal #26](https://github.com/DominiqueMakowski/OpenMuse/issues/26): learn channel selection, preprocessing and windowed-feature patterns. | The issue is an **open proposal**, not an installed API or independently verified result. Review tests and licensing before reuse; do not paste its offline zero-phase filters into a live causal pipeline unchanged. PPG/fNIRS extraction remains an upstream validation area. |
| 4 | [BrainFlow Athena support](https://brainflow.readthedocs.io/en/stable/SupportedBoards.html#muses-athena): independent board acquisition plus a broader signal-processing toolkit. | Documents Mac 10.15+ (12.3+ for scanning issues) and Linux; our Mac clears that stated OS floor. Actual release/package/binary/device testing is pending. Do not replace our pinned transport based on documentation alone. Its preset optics descriptions differ from OpenMuse's table: verify actual firmware behavior before choosing a power-saving preset. |
| 5 | [Krigolson Lab working with Muse](https://www.krigolsonlab.com/working-with-muse.html): recording, event markers and links to analysis/oddball examples. | Strong experimental-method reference. Its listed older Muse models do not establish Athena compatibility. Event-locked response work must wait for N13 timing validation; do not assume a nominal sample clock suffices. |
| 6 | [LabRecorder](https://github.com/labstreaminglayer/App-LabRecorder): record LSL streams and markers together for later analysis. | Installation on this Mac and an optional LSL bridge still need validation. Recording policy/storage and unit/timing metadata must precede exports. It records input; it cannot certify electrode contact. |

## Small grounded showcase proposals — not yet implemented

- **Signal-health summary:** show last sample age, decoded rate, explicit gaps,
  flatline/clipping indicators and source. Test known clean/flat/dropout inputs;
  these indicators flag suspicious data, not validated electrode impedance.
- **Frequency summary:** a four-second window per primary EEG channel with
  spectral peak and relative 8–13 Hz power. First test synthetic 10 Hz versus
  20 Hz signals, mixed amplitudes, insufficient windows, DC offsets and missing
  samples; only then try a labeled eyes-open/closed exploratory comparison.
- **Motion/blink annotations:** compare time-aligned EEG excursions with motion
  data and intentional blink/movement trials. Current product exposes four EEG
  channels only; adding IMU and synchronizing it is additional work. A threshold
  alone cannot diagnose poor contact or identify the cause of every excursion.
- **Recording/replay integration:** deterministically replay clean input, inject
  a gap, disconnect/reconnect a viewer, then stop/restart the service. Prove
  resource bounds and accurate gap labels before calling long runs dependable.

Suggested processing sequence (pseudocode, not a current callable API):

```text
source + channel/unit/timing metadata
  → select TP9/AF7/AF8/TP10
  → reject missing/stale/gapped windows
  → apply documented, stateful live preprocessing
  → spectrum/bandpower + quality flags
  → display window length, units, source and limitations
```

Required gates: N13 channel scaling/clock/loss, N14 contact trials, N11 resource
stress and N17 sustained power/connection. Synthetic analysis can proceed before
these hardware checks; interpretation of live recordings must retain their
uncertainty. See [VALIDATION-GATES](VALIDATION-GATES.md).

## Where the work lives

```text
backend/labs/                         acquisition, session ownership and safe failure history
backend/tests/labs/                   synthetic unit/integration checks; no personal EEG
  test_openmuse_wire_integration.py   real decoder/command path with simulated Bluetooth
  test_session_integration.py        concurrent start, failure/retry and saved history
  test_openmuse_pending.py           skipped contact/timing/power obligations, not passes
backend/validation/n10.py             optional service soak; hardware requires explicit flag
e2e/                                 real browser + HTTP/WebSocket integration on fake hardware
docs/testing/UPSTREAM-INTEGRATION-REVIEW.md  borrowed patterns and rejected test shortcuts
docs/testing/scenarios/               operational cases and required evidence
docs/bluetooth/                       methods, contact guidance, limitations and next checks
docs/COMMUNITY.md                     checked/planned source register
docs/EXTERNAL-RESOURCES.md            processing candidates and showcase proposals
```

[Upstream test review](testing/UPSTREAM-INTEGRATION-REVIEW.md) records what we
adapted. Missing: a product LSL/replay adapter, validated quality metrics,
reference timing/loss fixtures and measured long-running resource bounds.
These are explicit engineering/verification tasks, not dependencies secretly
installed by this research.

## User decision — November 24, 2026

Replay/synthetic development and the concrete rolling band-power example are
**accepted directions**, not merely interesting links. Implementing a product
analysis/replay surface remains future work; [proposal.markdown](../proposal.markdown)
records concise recommendations, and the [isolated PR25 experiment](../lab/experiments/openmuse-reconnect/README.md)
records actual retry tests and the remaining integration blockers.
