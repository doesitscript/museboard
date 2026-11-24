# Activity observations: record, label and review

First-pass workflow: real acquisition and local recording, multiple observation
labels, stopped-recording waveform/PSD review and exploratory relative alpha.
No trained model, audio recording, causal explanation or activity detector is used.
[Implementation contract](../brain-model-research/FIRST-PASS-IMPLEMENTATION.md).

[Quick guide: bookmarks, long ranges and connection recovery](BOOKMARKS-AND-RANGES.md).

## Start and collect an activity

```bash
cd /Users/joshc/develop/museboard
npm run dev
```

Open http://127.0.0.1:5173. If already Connected, leave the power button alone;
otherwise power the unplugged MS-03 on, Scan, select it and Connect. The Mac
connection uses OpenMuse/Bleak; no consumer app pairing step is required.

1. Under Activity preset, choose `invisible_light_manipulation` or
   `incantation_observation`, or type a custom Marker label. The neutral initial value is `Interesting`; choosing
   a preset prepares the label for your next marker; it does not record or save
   anything by itself. Additional-label checkboxes are also draft selections.
2. Choose additional observation labels with their checkboxes or the editable
   field. For example, an incantation observation can also carry
   `self_reported_exhaustion`. Their definitions are [listed below](labels/README.md).
3. Press **Start range** immediately before your activity. This starts a private
   recording and stores its opening marker. There is no recording merely because
   the headband is connected; buttons initiate it explicitly.
4. Press **End range** when finished. This closes the paired interval and stops a
   range-mode recording, while leaving the headband session connected.
5. In Observation review select the completed range (or whole recording), then
   **Generate review**. Review original-sample previews, frequency spectra and
   relative-alpha summaries. Short/flat data has an unavailable result, not a zero score.
6. Later select Saved recording and Saved review to recover the same report.
   Reports preserve their original marker revisions. Generate again after edits
   to produce a new snapshot; the old report remains readable.

For several intervals in one capture, use **Start recording**, add paired ranges
and point markers, then **Stop recording** before review. Point markers do not
automatically select an analysis interval. Enter retrospective times when needed;
original times/history remain. Paired range label/tag corrections stay consistent.

## What the charts and values mean

- The live EEG preview now defaults to a centered display with a ±50 recorded-unit
  half-range. Display centering subtracts the visible amplitude midpoint; a smaller
  half-range magnifies changes. Original zero-baseline mode and ±1200 approximate
  the old scale. Per-channel clipping/missing counts explain visible limits; missing
  readings leave gaps. These controls affect SVG coordinates only, not recordings
  or spectral analysis, and do not validate contact, units or physical timing.
- Waveforms are bounded min/max previews of recorded samples over observed host
  elapsed time. Connecting lines can cross excluded/unobserved intervals; use
  Download EEG CSV for the exact recorded values.
- Spectra show recorded-amplitude-squared per Hz, not calibrated microvolt power.
  Relative alpha is integrated 8–13 Hz power divided by integrated 1–40 Hz power.
  Its percentage is a frequency-content summary, not a mental-state score.
- Four-second, 1024-sample windows advance by 512 samples at nominal 256 Hz.
  Flat windows and windows spanning channel/clock/observed-arrival discontinuities
  are excluded. Actual packet loss, electrode contact, physical timing and units
  remain unvalidated; these software checks do not certify them.
- Labels are your observations. Apparent changes during vocalization may include
  movement or muscle-related artifacts; record context instead of assigning a cause.

## Private storage and reversible analysis

```text
data/museboard.sqlite                         capture/marker metadata and revisions
recordings/<capture-id>/samples.ndjson         original decoded sample rows
recordings/<capture-id>/manifest.json          source/clock/contact metadata
recordings/<capture-id>/analysis/<digest>.json immutable derived review snapshot
recordings/<capture-id>/observations/          suggested private manual notes location
```

The last notes folder is a convention, not an automatically generated feature.
A manual note may use a preset ID as its name, for example
`incantation_observation.md`. Keep actual run observations and biosignals here,
out of Git/public mirrors; repository label pages describe definitions/templates.
Preserve source data and SQLite together when backing up. Analysis does not
modify canonical samples; reports are content-identified and stored separately.

Current review limit: one million selected samples, four channels, bounded
waveform/spectrum/window arrays. Choose a smaller completed range for longer
captures. Generation runs on demand outside the acquisition event loop. Detach
review routes/components to remove analysis without deleting captures or reports.

[Label definitions and observation logs](labels/README.md) ·
[Capture details](../ACTIVITY-CAPTURE.md) · [Validation gates](../VALIDATION-GATES.md).
