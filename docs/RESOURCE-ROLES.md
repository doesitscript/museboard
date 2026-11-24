# Resource roles, status and useful possibilities

Reviewed November 24, 2026. This is a map of what each resource contributes,
not a list of newly enabled product features. “Candidate” means useful work to
evaluate, not a verified integration. [Community/source register](COMMUNITY.md).

[Readiness checks and vendor SDK value](NATIVE-EXAMPLES.md) explains when and
where checks run. [Visual fitting candidates](bluetooth/contact-display-research.md)
records community implementations and their contact-validation limits.

[Legacy-source replacements](KRIGOLSON-REPLACEMENTS.md) records fresh maintenance
checks, compatible interfaces and the units/clock gaps before optional adoption.

[MRI/fMRI model investigation](brain-model-research/README.md) identifies plausible
BrainIAC/BrainLM matches and an EEG-specific LaBraM lead. These are research
references, not installed models or validated Muse capabilities.

| Resource | Status in MuseBoard | Why we use it / what it could let you do | Missing work |
| --- | --- | --- | --- |
| [OpenMuse + Bleak](https://github.com/DominiqueMakowski/OpenMuse) | Pinned default acquisition; short live streaming previously demonstrated | Turn MS-03 Bluetooth packets into labeled EEG samples for our dashboard and recordings. | Sustained recovery, contact quality and reference timing remain open validations. |
| Our activity capture | Implemented; [run guide](ACTIVITY-CAPTURE.md) | Mark a meditation or game-practice interval, correct its label/time later, and export that exact slice for comparison. | Physical capture acceptance remains deferred; labels describe activities, not detected mental states. |
| [MNE-LSL](https://github.com/mne-tools/mne-lsl) | Source cloned beside MuseBoard; processing/replay integration is proposed | Replay the same saved session while improving a dashboard, or compare frequency summaries across tagged activities. Its rolling-bandpower example provides a concrete starting point. | Convert our samples/metadata into MNE-compatible input, or add an optional LSL bridge. Verify units, channels, gaps, clocks and Mac runtime compatibility first. |
| [Lab Streaming Layer (LSL)](https://github.com/sccn/labstreaminglayer) | Upstream transport used by external tools; our worker does not currently publish an outlet | Let a recorder, analysis program and event-marker producer receive related streams without each opening Bluetooth. | Optional outlet and marker/clock mapping; no physical power-management guarantee. |
| [LabRecorder](https://github.com/labstreaminglayer/App-LabRecorder) | External recorder candidate; not our current storage engine | Record several LSL streams together in XDF—for example EEG plus independently generated task events. | Install/runtime validation and an LSL source. Our local capture already records EEG; do not add a second mandatory recording path. |
| [Krigolson methodology](https://www.krigolsonlab.com/working-with-muse.html) | Reviewed reference; [assessment](KRIGOLSON-REVIEW.md) | Structure repeated trials and event markers so later comparisons answer a question rather than merely display attractive waveforms. | Adapt older-model assumptions and validate event timing before precise event-locked conclusions. |
| [OpenMuse reconnect PR25](https://github.com/DominiqueMakowski/OpenMuse/pull/25) | Isolated, source-verified CLI experiment; not default recovery | Try upstream retry behavior without replacing the dashboard's pinned acquisition. | Normal-disconnect, deadline and segment-clock gaps; [commands and limits](../lab/experiments/README.md). |
| [BrainFlow](https://brainflow.readthedocs.io/en/stable/SupportedBoards.html#muses-athena) | Documentation-reviewed candidate; no device validation claimed | Possible independent acquisition/processing comparison if we need another implementation to investigate a defect. | Package, Mac binary and physical Athena checks before adopting it. |

## MNE-LSL: where it is and what “after acquisition” means

Repository: `/Users/joshc/develop/mne-lsl`, cloned from
`https://github.com/mne-tools/mne-lsl.git`; reviewed commit
`2f190178cb5556a4fa3fe3f539627df01b00210d` (BSD-3-Clause).
It is a sibling checkout, not copied into MuseBoard or added to its lockfiles.
Source was inspected; its dependencies/examples were not installed or executed.

“After acquisition” means after another component has obtained the samples.
Processing can run immediately as samples arrive; it does not have to wait
until the whole recording finishes. For replay, an existing recording supplies
those samples instead of a live headband.

The upstream `examples/20_bandpower.py` replays a sample recording and computes
8–13 Hz bandpower over rolling four-second windows. A potential MuseBoard
showcase is replaying one labeled session repeatedly while comparing processing
choices. Such a display measures frequency content; it does not automatically
measure calmness, focus or game skill. The example can download its own sample
dataset when executed; none was downloaded by this clone/review.

`PlayerLSL` accepts an MNE-readable recording or an in-memory MNE `Raw` object.
Our NDJSON/CSV recordings are not automatically accepted as that object; an
explicit conversion with units, sample rate, channel names and gap/marker policy
is still needed. File replay preloads the recording into memory, so use bounded
clips initially rather than assuming unlimited recordings are inexpensive.

Individual source inspection, requiring no installation or headband:

```bash
cd /Users/joshc/develop/mne-lsl
git rev-parse HEAD
git status --short
less examples/20_bandpower.py
less src/mne_lsl/player/player_lsl.py
```

The checked source requires Python 3.11+. For a future runnable trial, follow its
[installation guide](https://mne.tools/mne-lsl/stable/resources/install.html) in a
separate environment first. Current MuseBoard launch remains `npm run dev`;
this checkout adds no new dashboard button or activation flag.

## Why transport/recording does not guarantee Muse stays on

The layers have different jobs:

```text
powered Muse → Bluetooth acquisition (OpenMuse/Bleak)
             → optional LSL outlet → analysis and/or LabRecorder
saved compatible recording → PlayerLSL → analysis (Muse can be off)
```

LSL distributes data between programs, while LabRecorder writes received data.
Neither is a validated Athena firmware keep-awake command. A running recorder
can simply wait with no new samples if acquisition stops. It cannot power a
switched-off headband back on, restore a depleted battery, or prove a lost
Bluetooth connection was caused by shutdown.

An active acquisition session might affect the device's idle behavior; that is
a separate hardware hypothesis to test, not something ruled out by this wording.
Compare powered-but-unconnected idle, connected idle and active streaming while
observing the device's actual power state. A connection alone and active sample
streaming are different conditions. Our prior disconnects do not establish which
power/radio/host condition caused them.

The useful scenario is to capture a bounded live session, then turn the device
off and develop against replay. This reduces repeated manual power cycling
during coding; it does not solve unattended live recording. See
[sustained-connection findings](bluetooth/sustained-connection-research.md).

## HTTP 410: a lookup-tool limitation, not a project verdict

A fresh call to Firecrawl's `firecrawl_research_search_github` returned:

```text
Tool 'firecrawl_research_search_github' execution failed: Request failed with status code 410
```

This was Firecrawl's specialized GitHub-research route, not a failed clone from
GitHub. Direct cloning of MNE-LSL succeeded in the same review. HTTP 410 normally
means a requested resource is no longer available and likely permanently so
([HTTP semantics](https://www.rfc-editor.org/rfc/rfc9110.html#name-410-gone));
the tool supplied no explanation of the underlying cause. It does not establish
quota exhaustion, excessive downloads, a removed upstream repository or a bug in
Muse. Use direct source/docs and other available search routes for that research.

Sources checked: Context7 `/mne-tools/mne-lsl` PlayerLSL reference; cloned README,
LICENSE, pyproject, `examples/20_bandpower.py`, `src/mne_lsl/player/_base.py`;
existing community, capture and sustained-connection notes; fresh Firecrawl
tool response; RFC 9110 §15.5.11. Hardware testing remains user-deferred.
