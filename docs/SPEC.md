# MuseBoard scope

MuseBoard runs local SDK example checks and a small headband workflow: select an
SDK, inspect prerequisites, prepare/build its original Mac sample, discover a
device, connect, display bounded EEG, disconnect and inspect persisted results.
The approved design is [PLAN](PLAN.md); execution is [PLAN-VERIFICATION](PLAN-VERIFICATION.md).

macOS is the initial target: user-confirmed macOS 12.7.6, Intel x86_64, MS-03.
OpenMuse reported firmware 3.1.29 during a live diagnostic. All five native Mac releases remain required; 8.0.9 needs
a suitable newer Mac. Linux has a separate [port boundary](LINUX-PORT.md).

The local FastAPI/React application and SQLite metadata are implemented.
OpenMuse/Bleak is the default live transport. The real Swift SDK helper is
selectable for vendor SDK investigations; original-sample native/UI tests and live
headband acceptance remain incomplete. Nearby FIXME comments identify dependencies; fixture EEG is only
used in isolated tests. Full acceptance requires every native/hardware obligation
to pass. [Scenarios](testing/scenarios/README.md) track sustained operation, timing and
contact-quality validation separately. Raw EEG is displayed in memory; opt-in recording now saves decoded frames to
local files, with SQLite metadata/markers and exact-range CSV export. See the
approved [capture design](ACTIVITY-CAPTURE-DESIGN.md) and [usage](ACTIVITY-CAPTURE.md).
Authentication, remote deployment, classification and model training remain
outside the implemented scope.

The user additionally approved first-pass Activity Observation Review: named
activity presets, multiple context labels, preserved marker revisions, reopened
waveforms/PSD and exploratory relative alpha linked to recorded intervals.
[Implementation plan](brain-model-research/FIRST-PASS-IMPLEMENTATION.md) and
[operator/label guide](observations/README.md) supersede research-only wording
for these features. Trained-model analysis, audio and causal/clinical conclusions
remain outside this implementation.
