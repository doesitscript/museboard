# Bookmark continuity during signal interruptions

Status: implemented software workflow; physical acceptance remains pending. User direction: a
recording indicator should make one-click ad hoc observations trustworthy and
forgiving, rather than remove tagging merely because a signal warning appears.
Related implementation: SessionStatus.tsx, capture/useCaptureData.ts,
recovery/useSessionRecovery.ts, useCaptureController.ts and
backend/capture/manager.py. This document does not change timeout values or
promise automatic reconnect.

## Current behavior and mismatch

- Five seconds without browser EEG changes the status and disables live actions;
  it does not close a recording or start a five-second countdown.
- The separate server no-EEG deadline defaults to 15 seconds. EEG resets that
  deadline, so it does not limit a healthy recording to 15 seconds.
- Brief gaps can recover within the existing session. Powering a device back on
  after its session ended does not automatically reconnect or resume recording.
- The server closes a capture when acquisition ends and leaves unfinished ranges
  explicitly open. A stopped capture remains available for retrospective edits.
- Correction to the initial diagnosis: `SampleWriter.snapshot()` already reports
  elapsed host recording time during gaps, not the last sample endpoint. Gap-time
  markers fit that existing timeline. The implementation reuses it rather than
  introducing a second duration/schema. Bounds still reject out-of-recording times.

## Desired user workflow

Start a recording once → confirm recording status and stored progress → choose
an activity label → click Mark point whenever an observation occurs → find that
bookmark and available surrounding EEG later. Label selection remains a draft;
connection status alone never implies recording. No samples before recording
began are available to recover.

| Situation | Proposed behavior |
| --- | --- |
| Recording with fresh EEG | Save one-click point marker and actual click time. |
| Recording still open, EEG briefly interrupted | Keep bookmarking available; save actual time and report nearby saved-sample evidence independently. |
| Browser cannot reach API | Explicitly show unsaved/failed status. Durable retry requires a separately designed idempotent pending-marker queue; never display success from a click alone. |
| Acquisition ended | Preserve the recording and unfinished ranges. Show an explicit reconnect/start-recording action; retain retrospective annotation. Do not silently attach a new click to the old recording endpoint. |
| Signal returns in the same session | Resume healthy status automatically and retain gap history/bookmarks. |

## Implementation obligations before changing the live button

1. Define an observation timeline independently of the last received sample.
   Keep original click time, assigned offset and edit history; retain source
   clocks. Specify bounded validation for active versus stopped recordings.
2. Preserve point markers located in signal gaps through finalization, reload,
   edits, JSON/CSV export and review. Label unavailable coverage visibly; nearby
   samples alone do not establish continuity or electrode contact.
3. Preserve existing range/export boundaries without silently moving a bookmark
   backward to the last sample or inventing a range end. Old recordings must stay
   readable; any schema extension needs an explicit compatibility policy.
4. Test brief gaps, sustained loss/session end, recovery, API failures and reload.
   A marker saved successfully during a gap is not proof EEG was collected there.
5. Evaluate server timeout and reconnect independently from the UI threshold.
   Longer grace periods may be appropriate, but need bounded cleanup, retry and
   hardware evidence. Do not treat timeout length as a solution for device power.

Apply: change marker/timeline validation, coverage presentation and dashboard
control gating together after review. Verify: tests first across API, persistence,
exports and UI using synthetic gap scenarios, then separately authorized hardware
validation. Undo: disable the new UI path while retaining readable saved markers;
plan any schema rollback before migration. Change class: reversible application
behavior with persistence compatibility requirements.

## Restore / Reconnect control — additional user direction

Proposed dashboard button: Restore / Reconnect. Reuse `currentSession()` and the
existing App event subscription before creating any new acquisition session.
The backend owns sessions; the headband does not independently start application
sessions. App startup already attempts this reattachment, but an explicit control
would let the user retry it without reloading.

1. Disable duplicate recovery attempts while one is pending. Query the backend's
   current session; if active, reattach its event stream without starting a second
   BLE owner. Restore recording metadata/status separately through capture APIs.
2. If the backend is unreachable, show that failure; do not interpret it as an
   absent session or begin another connection attempt.
3. If no active backend session remains, offer a new connection to the known
   headband. If rediscovery is necessary, retain the selected identity and ask for
   selection when ambiguous. Respect the existing hardware lease and cleanup
   boundary; never kill an unknown worker to make room.
4. After new connection, confirm fresh EEG independently. A powered-off device
   cannot be revived by software. Preserve labels and old recordings, but do not
   silently concatenate data or claim an interrupted capture resumed.
5. Continuous automatic reconnect is a separate optional policy, default off,
   with bounded backoff/cancel, identity verification and a visible interruption
   history. Explicit Disconnect must cancel retries. Reconnecting does not itself
   authorize starting or resuming signal recording.

Tests to add before implementation: active-session reattach with no `start()`;
no-active-session recovery; unreachable API without duplicate start; concurrent
clicks; powered-off/not-found device; ambiguous discoveries; hardware lease still
owned/cleanup incomplete; fresh versus stale EEG after recovery; preserved labels
and separately finalized capture history. Use synthetic adapters first and mark
physical reconnect checks separately.

## Implemented shape and explicit limits

- `frontend/src/acquisition/useAcquisitionView.ts`: owns the existing event view
  and explicit reattachment without creating a second acquisition pipeline.
- `frontend/src/recovery/`: Restore / Reconnect control and query-first recovery;
  selected device identity is retained per browser tab; no continuous retry loop.
- `frontend/src/capture/useCaptureData.ts`: existing capture polling/restore and
  stored-count progress, refreshed on reattachment without discarding draft labels.
- `backend/capture/marker_context.py`: indexed +/-1-second saved-frame presence
  at marker save/time correction. This is not a physical loss/contact metric.
- Additive `signal_context` fields on markers/revisions default to `unverified`
  for old saved metadata. CSV/JSON/review snapshots retain them. No SQL migration,
  raw sample rewriting or new dependencies. A rollback may remove the UI path,
  but must retain a reader that accepts these new optional metadata fields; do
  not downgrade to an older strict reader against newly written recordings.
- Manual timestamp overrides clear after successful save. Open ranges show saved
  primary/additional labels; Apply selected labels is explicit and acknowledged.

The original five-second control-gating claim is superseded for point bookmarks:
stale EEG does not disable observation saving during an open recording. New live
recording/range starts still require ready input. Actual session end still closes
recording and preserves unfinished ranges. The existing 15-second no-EEG timeout
is unchanged. Offline marker queues, automatic reconnect and automatic point-window
extraction remain unimplemented. [Operator workflow](../observations/BOOKMARKS-AND-RANGES.md).


## Compatibility and corrected diagnosis

The initial claim that the active capture duration stopped at the last EEG sample
was incorrect: the writer already keeps an elapsed recording timer during gaps.
The existing bounded timeline is reused. The independent gap-bookmark regression
now verifies click time, nearby-data evidence, edits, CSV/JSON, stop and reopening.
New fields default to unverified for older marker JSON. Saved review hash checking
preserves which fields were actually present in older reports, so additive defaults
do not invalidate their original identifiers. A regression constructs a legacy
report without context fields and verifies reopening without file modification.

The development page briefly failed with `time is not defined` during the timestamp
control edit. The reference was corrected and a fresh browser rendered the page
and recording controls without errors. This was a frontend edit error, not evidence
of headband failure. HTTP 200 alone was insufficient; browser rendering was checked.


## Verification receipt — November 24, 2026

- `uv run pytest`: 207 passed, 4 existing physical-contract checks skipped;
  backend coverage 89.26%. Legacy review and gap-bookmark regressions first
  failed, then passed with their fixes.
- `npm run test:frontend`: 84 passed; statement coverage 91.83%.
- `npm run e2e`: 7 passed, including one-owner restore, explicit reconnect without
  new capture, saved range labels, point acknowledgment and preserved unfinished range.
- `npm run check` and `npm run build`: passed.
- Fresh browser probe of `http://127.0.0.1:5173/`: dashboard, recovery control and
  timestamp hint rendered without browser errors; final status Not recording.
- Live OpenMuse discovery: no Muse/Athena candidate found. No hardware connection
  or signal recording started; current headband power/advertising state and
  physical recovery/all-day stability remain unverified.

Pending: real power/radio/reconnect and long-recording trials, independent
contact/timing/loss validation, optional continuous reconnect policy, offline
idempotent bookmark queue and automatic point-window extraction. These are not
claimed by the implemented explicit recovery or nearby-frame metadata.
