# Record an activity and bookmark interesting moments

## Your incantation-observation workflow

1. Connect the headband. Check **Receiving EEG**; connection does not imply recording.
2. Choose `incantation_observation` in Activity preset, or check it as an additional
   label. Add `self_reported_exhaustion` only when it describes your observation.
3. Press **Start range**. This starts a recording if needed and saves the opening
   marker with the selected labels. Look for **Saved range start** and the saved
   labels in **Open range**. Alternatively start one continuous recording first.
4. During that range, press **Mark point** whenever a moment deserves attention.
   This does not end the range. Each successful save shows its label and timestamp.
5. Press **End range** when the activity finishes. An ordinary range recording
   then stops; a range inside a continuous recording ends its annotation while
   continuous recording stays open until **Stop recording**.

You can leave a range open for a long activity. If the device disconnects or the
acquisition session ends, signal recording stops and the range remains explicitly
unfinished. The app does not assert that your activity ended at disconnection.
Later, End range can explicitly close it at the recording's end; it cannot recover
samples after disconnection. All-day streaming reliability still needs live tests.

## Automatic status while you work

The top strip shows the saved open range and labels, saved point-marker count and
latest saved point. It updates from the recording API without an assistant being
present. A selected preset is a draft until Start range, Mark point or Apply
selected labels saves it. Stopped/error metadata is labeled accordingly.

## The seconds field is a timestamp override

Leave **Marker time in seconds (optional)** blank for normal use. It does not
set a duration or predict an activity's end. `0.003` means three milliseconds
after recording began; `60` means one minute after recording began. **Use click
time** clears it, and a successful save resets the override so the next click
uses its own time. Original click times and edit history are retained.

## Labels selected before versus after Start range

The open-range message shows saved labels. Checkbox/input changes prepare the
next marker; they do not silently rewrite earlier annotations. To add a checked
label to an already-open range, use **Apply selected labels to open range**.
Its acknowledgment confirms the edit; paired range labels stay consistent.

## What a gap-time bookmark means

Mark point remains available while a recording is open, even when live EEG is
stale. It stores the observation at its actual recording-relative click time,
not at the last sample. A bookmark is not proof of surrounding EEG.

Saved rows report **at-save** context: a saved sample was found within one second
of that marker time, none was found, or the check was unverified. This is a bounded
presence check using host observation time; it proves neither continuous coverage
nor good electrode contact, accurate sample clocks or the meaning of the signal.
Late-arriving data can change what is available later; the saved context records
only evidence available at creation/time correction. Editing just labels keeps
that context; correcting time recomputes it and preserves the old revision.

If the API cannot save, the dashboard shows an error rather than claiming success.
There is no offline retry queue. After a session has ended, use an explicit time
for retrospective marks within that saved recording, or create a new recording.

## Find and review your observations later

Choose **Saved recording**, then find the label/time in **Recording markers**.
Point and range timestamps, original click times, context and corrections are in
Markers CSV and Metadata JSON. Reopen the stopped recording or completed range
under Observation review for waveforms, spectra and exploratory relative alpha.
Signal samples remain private in the recording; labels are observations, not
trained classifications. Automatic point-centered snippet extraction is still a
separate feature; a point does not invent or automatically export a time window.

## Restore / Reconnect

The button queries the live backend session first. An existing session is
reattached without creating another Bluetooth owner, and recording metadata is
refreshed. A saved history row marked running is not proof of a live session.
If no live session remains, it rediscovers your selected headband before starting
a connection. Device identity is remembered for this browser tab; if none is
known, Scan and select it first. A different device is never silently chosen.
API/lease/cleanup errors are shown; recovery does not kill another worker.

A fresh connection does not restart or join old recordings. Confirm fresh EEG,
then Start recording or Start range. A powered-off headband still needs its power
button. Continuous automatic reconnect/retry is not implemented.
