# Activity-labeled capture — proposed first experiment

Status: design for review; not implemented. User requested collecting live output
with activity labels for offline comparison, dashboards and possible later model
training. The first delivery should produce inspectable labeled data, not infer
an activity or train a model automatically.

## Proposed interaction

Connect using the existing acquisition path. Enter/select an activity label,
then press **Start activity** to begin an explicitly recorded interval; press
**End activity** to close it. For example: `eyes open, sitting still` → start →
end, followed by `eyes closed, sitting still` → start → end. Moment markers are
an alternative pending the user's preference; do not silently treat them as
intervals. A label records the participant/operator's description, not a verified
mental state or a sensor classification.

Recording state, elapsed capture time and stored sample count must remain visible.
Disconnect, radio loss or a write failure closes the interval with an explicit
reason. Recovery creates a new segment rather than joining across an invisible
gap. Stopping recording must not require stopping the live view; changing labels
must not create a second Bluetooth connection.

## Minimal useful artifact

Use a local ignored `recordings/<capture-id>/` directory outside Git/public
mirrors. Keep decoded four-channel EEG and metadata in a versioned JSON-lines
format, with a manifest and an offline CSV export; this is decoded signal data,
not original BLE packets. Activity intervals/markers reference the same capture,
segment and sample sequence, preserving source transport/version, channel order,
units/scaling status, nominal rate and why a segment ended.

Preserve both sample-relative time and host observation time, explicitly labeled
with their limitations. Store operator button times on the backend's monotonic
clock plus UTC metadata; do not claim exact brain-event alignment or interpolate
missing measurements. Missing/unknown contact quality, timing and loss detection
remain visible in the artifact, not replaced by zeros or a “good signal” label.
Labels are plain text, length limited, never filenames or executable expressions.

## Architecture and useful precedents

Reuse one existing session owner; attach an opt-in capture sink after validated
EEG decoding, not another Bluetooth pipeline. A bounded writer queue must fail
visibly on overflow or disk error instead of slowing the notification callback
or silently dropping data. Keep SQLite for run/capture metadata and raw signal
samples in local recording files; commit no real participant data.

Krigolson's Muse workflow demonstrates event-marker streams recorded alongside
EEG, and OpenMuse documents LabRecorder/LSL recording. Those are useful precedents
for a later interoperable export; the current application has no LSL outlet.
MNE-LSL PlayerLSL and its rolling band-power example support deterministic replay
and offline analysis, after channel/unit/timing contracts are checked.

Sources: [Krigolson workflow](https://www.krigolsonlab.com/working-with-muse.html),
[OpenMuse](https://github.com/DominiqueMakowski/OpenMuse),
[MNE-LSL band-power/replay example](https://mne.tools/mne-lsl/stable/generated/examples/20_bandpower.html).

## Tests first, then a small implementation

1. Synthetic API/file integration: opt-in start → known EEG frames → label end →
   stop → reopen/export, checking exact values, channel order, interval ownership
   and metadata. No recording files before explicit start.
2. Failure scenarios: empty capture, duplicate start, invalid label, gap/disconnect,
   restart, disk-full/write error and queue overflow; each must retain an honest
   terminal state and readable partial artifact or explicit failure.
3. Browser scenario: enter label, start/end interval, see recording status/count,
   export and reload the saved metadata. Existing live controls must still work.
4. Offline replay: known synthetic 10 Hz/20 Hz input plus labeled intervals, with
   one deliberate gap. Assert shapes/frequencies, segment boundaries and export
   consistency before using a personal recording for exploratory analysis.
5. Live acceptance: short explicitly consented labeled trial, inspect artifact
   locally, stop and reopen it; then a longer trial with disconnect/recovery.

N13 timing/scaling and N14 contact validations remain prerequisites for stronger
scientific interpretations, not a reason to invent values while exploring.
Initial capture can store known limitations; model-training or event-locked
claims require additional validation and a separate decision.

## Apply / Verify / Undo

Apply after design approval: first-party capture module, metadata migration,
local API endpoints and minimal recording controls; preserve original vendor
sources. Verify with the synthetic/integration/browser tests above, then the
explicit live trial; no live personal samples in automated fixtures. Undo disables
new recording controls and future writes while retaining user recordings for
explicit export/deletion; change class is reversible application feature work.
