# Headband and recording status

User-authorized dashboard correction: a persistent indicator must distinguish
fresh EEG from an old connection state and from actually saving samples.

Apply: add a top-of-dashboard status strip using the existing event subscription
and recording-controller polling. No new backend routes, dependencies or automatic
recording. Verify: synthetic tests for waiting/fresh/stale/disconnected EEG,
recording disabled, progressing storage, stalled storage and API failure; existing
frontend suite, quality checks and browser suite. Undo: remove SessionStatus and
its recording-status callback; captures and marker contracts remain unchanged.
Change class: reversible application UI change.

## Display contract

- Receiving EEG: an event arrived in the last five seconds in this browser.
- Waiting for EEG: session exists but this browser has not received a sample yet.
- No recent EEG: no event for at least five seconds; old waveforms are historical.
- Disconnected: no active session or the device reported disconnection.
- Not recording: the recording controller reports no active capture.
- Recording: current capture reports recording, stored sample count is advancing,
  and live EEG remains fresh. Show stored sample count and elapsed recording time.
- Recording needs attention: active capture with stale input, stalled sample count,
  failed/interrupted capture or a recording-status error. Never infer physical
  power, electrode contact or disk durability from a green badge.
- Checking recording status: the capture lookup has not resolved. A saved stopped
  capture is historical; do not label it as an active recording.

The five-second threshold is a UI warning heuristic, not a packet-loss test. It
uses browser receipt/progress time, not the device timestamp. Background timer
throttling may delay repaint; when evaluated, age uses elapsed wall-clock time.
A browser cannot report status while closed. This adds no alarm or auto-reconnect.
For surrounding data, Start recording before Mark point. Wearing/connecting the
headband or selecting a label alone does not save data. Start range is the
alternative that starts a recording automatically.

## Files and verification

`App.tsx` timestamps incoming events; `SessionStatus.tsx` ages them once per
second. `useCaptureController.ts` reuses its existing one-second API polling to
track stored-count changes; `CapturePanel.tsx` reports that snapshot to the strip.
The first count observation establishes a baseline; green saving requires a
subsequent change. Existing active captures are preferred when restoring the UI.
The recording status describes the capture selected in these controls; starting
a capture through another client after this view loads requires reloading to
rediscover it. An API outage is not interpreted as a confirmed stopped capture.

Run `npx vitest run --root frontend src/SessionStatus.test.tsx
src/CapturePanel.test.tsx src/App.test.tsx` on one line for synthetic clock, stale
input, persistence progress and lifecycle checks. These are simulated counters,
not new live-headband evidence. No recording starts during the status check.

## Verification — November 24, 2026

- Frontend suite: 76 tests passed, 92.97% statement coverage.
- Six isolated browser tests passed; capture flow checks separate connected/live
  and not-recording states, stored progress, reload and stopped recording.
- Frontend format/lint/type checks and production build passed.
- Read-only inspection of the existing local API reported no current session and
  no active capture. The running development page displayed Disconnected and Not
  recording. No hardware scan, connection or recording was started for this check.
- Long-duration physical streaming, electrode contact and sample-clock accuracy
  remain unvalidated; this status strip does not certify them.
