# Record, mark and extract data

Start MuseBoard with the commands in [PROCESS](PROCESS.md), then open
http://127.0.0.1:5173 and connect the headband. All recording/marker controls
are on this dashboard; no additional dependency or remote server is required.

## Two workflows

- **Capture one activity:** enter a label, press **Start range**, then **End range**.
  Start range creates a recording when one is not already open; End range closes
  that range recording and exposes **Download range CSV**. The Bluetooth connection
  remains available. No minutes of padding are added automatically.
- **Collect a longer session:** press **Start recording**, then add **Mark point**
  or paired range markers as needed. In this mode End range ends its annotation,
  while **Stop recording** finishes the recording. A point remains a single tag;
  it does not automatically select or extract a surrounding window.

A range started inside an existing long recording becomes an annotation in that
recording, not another signal collection pipeline. One range can be open at a
time; multiple completed ranges and point markers can coexist. If disconnected
before End range, the unfinished range remains explicitly open.

## Correct or add timestamps later

Leave **Marker time in seconds (optional)** empty to use the button time.
Enter a relative time to add a retrospective marker to an existing recording.
Edit a marker's time/label in the table and press **Save marker**; original
assigned time, original click timestamp and revision history remain available.

Times must fall inside the actual recording and a range end cannot precede its
start. Editing markers changes subsequent range exports, never the original
signal file. It cannot recover samples from before recording began. Reopen a
saved recording to continue annotations; after reload the live view can also
reattach to the existing session without another Bluetooth connection.

## Download and interpret

- **EEG CSV:** the entire recording, one row per channel measurement.
- **Range CSV:** the exact inclusive start/end interval, using a file-offset index.
- **Markers CSV:** point/range tags with original and corrected positions.
- **Metadata JSON:** source/version, state, markers/revisions and known limitations.

Sample CSV columns are `sequence`, `elapsed_seconds`, `timestamp_us`,
`timestamp_source`, `channel`, `value`, `capture_id`, `range_id`.
`sample_count` counts EEG frames; four-channel data produces four CSV rows per
frame. The stable capture/range IDs support joining extracted pieces to labels.
Download metadata alongside snippets so provenance and correction history travel
with the research dataset.

**Match marker `at_seconds` to sample `elapsed_seconds`.** Both refer to this
recording's timeline; the source `timestamp_us` is a separate clock and must not
be treated as that offset. Browser click time and backend observation time are
approximate alignment, not independently validated brain-event timing. Contact
quality, physical packet loss and signal scaling remain open validations; labels
are operator observations, not inferred activities or verified mental states.

## Storage and long-term use

```text
data/museboard.sqlite                  runs, captures, markers, edits and block indexes
recordings/<capture-id>/samples.ndjson append-only decoded EEG frames
recordings/<capture-id>/manifest.json  finalized metadata and current annotations
backend/capture/                       writer, annotation rules, API and streaming export
frontend/src/CapturePanel.tsx          dashboard controls
frontend/src/useCaptureController.ts   API lifecycle and recording status
backend/tests/labs/test_capture*.py    synthetic files/API/failure tests
e2e/capture.spec.ts                    real browser + HTTP + SQLite + synthetic acquisition
```

SQLite holds metadata and an offset index every 256 frames; signal values stay
in append-only files. CSV export streams rows and range export seeks to a nearby
block, keeping memory bounded without requiring a more powerful server.
CSV responses batch rows into bounded chunks to avoid a thread switch per sample.
Restart recovery currently scans unfinished files once; the saved-recording selector
is unpaginated. Benchmark these paths before building a very large library.
A future object/file store or columnar format can keep the same capture/marker IDs;
search/pagination and large-library performance still need their own validation.

The default database upgrades from `.work/museboard.sqlite` using a consistent
SQLite backup only if the new destination is absent. The old database is retained
and an existing new database is never overwritten. Explicit `MUSEBOARD_DB` settings
are honored; `MUSEBOARD_RECORDINGS_ROOT` changes the signal-file location. Export
these settings in the launching shell; `.env` is not loaded automatically.

Stop the application before a simple filesystem backup and preserve **both** the
metadata database and recordings tree. These files, including SQLite journals,
are excluded from Git and public source mirrors. Synthetic tests use isolated
storage even if the production recording-directory environment variable is set.

## Failure behavior and remaining validation

The writer has a bounded queue and writes on its own thread. Queue overflow,
file/manifest failures and unfinished writes are reported as failed/incomplete
recordings; healthy live acquisition is not relabeled as a successful recording.
A service restart marks an unfinished segment interrupted, recovers its valid
sample prefix and rebuilds the offset index. A truncated trailing record is not
exported as a measurement; invalid complete rows fail explicitly.

Synthetic/integration/browser tests cover these contracts. Sustained hardware,
reference timing/contact quality, power-loss durability and large recording
libraries remain separate checks in [VALIDATION-GATES](VALIDATION-GATES.md).
This feature does not implement automatic classification, model training, point
window extraction or a pre-trigger buffer. [Approved design](ACTIVITY-CAPTURE-DESIGN.md).

## Named observations and saved review

Choose Activity preset and additional labels, then explicitly Start range or add
a Mark point during recording. Selecting a checkbox alone saves no event. Marker
tags survive paired edits/history and exports. Closed captures can generate
waveform/PSD/relative-alpha snapshots; [operator guide](observations/README.md).

## Always-visible session status

The top status strip stays visible while scrolling. **Receiving EEG** means this
browser received a sample within five seconds; **No recent EEG** warns that the
waveform is no longer fresh. **Recording** additionally requires an active capture
and recent growth in the API's stored-sample count. **Not recording** means your
data is not being saved. **Recording needs attention** covers stalled saving,
stale input or unconfirmed status. Watch this strip after starting a capture.
[Exact meanings, limitations and verification](dashboard/SESSION-STATUS.md).


[Bookmarking, long open ranges, timestamp overrides and Restore / Reconnect](observations/BOOKMARKS-AND-RANGES.md)
is the detailed operator guide. Point bookmarks can be saved during gaps in an open
recording; rows state nearby saved EEG evidence independently from save success.
