# Headband and recording status

The sticky top-of-dashboard strip separates app connection, fresh EEG and saving.
It reports neither the headband's battery/power state nor electrode contact.
[Bookmark/range usage](../observations/BOOKMARKS-AND-RANGES.md) ·
[Approved continuity and recovery design](BOOKMARK-CONTINUITY-DESIGN.md).

| Status | Meaning and action |
| --- | --- |
| Disconnected from this app | No active app session, or disconnection was reported. The band may still have power. Use Restore / Reconnect or Scan/Connect. |
| Waiting for EEG | A session is being viewed, but no EEG has arrived in this browser yet. |
| Receiving EEG | This browser received an EEG event within five seconds. This alone does not mean recording. |
| No recent EEG | At least five seconds since the last browser EEG event. Existing waveforms are historical, not proof of current input. |
| Checking recording status | Capture lookup has not resolved; saving is not confirmed. |
| Not recording | The selected capture is stopped or no recording exists. Start recording or Start range to save future data. |
| Recording | The capture is active, stored-sample count has recently advanced and browser EEG is fresh. Show count and elapsed recording time. |
| Recording needs attention | Input is stale, stored count stopped advancing, the capture failed/interrupted, or a control/status error needs inspection. Successful bookmark saving is reported independently. |

## Five seconds is not a shutdown countdown

At 12:00:05, a last event received at 12:00:00 is five seconds old. That produces a
UI warning and disables **new live recording/range starts** until input is ready.
**Mark point remains available during an open recording**, including EEG gaps.
Stop recording, End range, saved review and explicit-time annotations remain
available. Recovery of fresh input updates the status automatically within the
same session; it does not reconnect a session that has ended.

The backend owns a separate no-EEG timeout: `LabService.event_timeout` defaults to
15 seconds; EEG or the initial connection resets its deadline. This does not cap
healthy recording length at 15 seconds. If the acquisition session ends, the
backend closes the capture and leaves any unfinished activity range explicitly
unfinished. The browser does not force a second closure at five seconds.

The thresholds use host/browser receipt time, not a validated device clock.
Background-tab throttling can delay repaint; age uses elapsed wall-clock time
when checked. A closed browser cannot show status. Neither green status nor
nearby-frame evidence proves continuous sampling, contact quality or disk
power-loss durability. The first stored-count observation establishes a baseline;
subsequent progress is needed before the saving indicator turns green.

## Explicit recovery

Restore / Reconnect first queries the backend live session. An active session is
reattached; capture status is refreshed independently. An orphaned historical
running row is not proof of live ownership. If no current session remains, the
button rediscovers the headband selected in this browser tab before starting a
new connection. It does not start/merge recordings, choose a different device,
kill workers or implement continuous automatic retries.

## Ownership, verification and undo

`App.tsx` composes `acquisition/useAcquisitionView.ts`, `SessionStatus.tsx` and
`recovery/`. The acquisition hook timestamps events; the strip checks age each
second. `capture/useCaptureData.ts` owns the existing capture polling and stored
counter; `CapturePanel.tsx` reports it to the strip. There is one acquisition and
one capture pipeline. [Capability/source map](../CAPABILITY-MAP.md).

Apply: reversible UI/control changes plus additive bookmark metadata, using the
approved design. Verify: synthetic stale clocks, gap-time markers, counter stalls,
API failure, restore/reattach/reconnect, old-review compatibility and full suites.
Undo: remove the UI/callback/recovery paths while keeping compatible readers for
new marker metadata. Never rewrite raw samples or discard marker history.
Change class: reversible application behavior; no runtime dependency was added.


## Automatic saved-observation summary

The sticky strip automatically reports the selected recording's open saved range
(primary/additional labels and its start offset), saved point-marker count, and
latest saved point label/time. It uses the existing capture/marker API polling
while recording and immediate refresh after saves. No activity name is hard-coded
in the production status component and no agent/manual page editing is required
for updates. Draft preset/checkbox changes do not appear as saved observations.
Stopped captures show an unfinished saved range; a metadata error shows the last
confirmed range instead of asserting current activity.

Implementation: CapturePanel passes its saved markers through RecordingStatus;
`capture/SavedObservationStatus.tsx` renders them. `capture/marker-summary.ts`
shares open-range detection with the controls. No new API route, polling loop,
backend reload, recording operation or runtime dependency was introduced.
Verification: component tests change the saved range, tags, points, end marker,
stopped/error state; the browser workflow verifies automatic range/point updates.
Undo: remove the summary component, optional markers property and callback field;
saved data and capture lifecycle are unaffected.


### Verification — November 24, 2026

- 86 frontend tests passed; 91.98% statement coverage.
- Seven isolated browser tests passed, including automatic range-label and point-count updates.
- Frontend format/lint/types and production build passed.
- A read-only browser check of the running app displayed the real saved
  `incantation_observation` range and point count with no browser errors. The same
  capture remained recording and its stored count advanced during that check.
- Frontend-only change: no backend restart, recording start/stop or manual insertion
  of observation data. Physical signal-quality interpretation remains unvalidated.
