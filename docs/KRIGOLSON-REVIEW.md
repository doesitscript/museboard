# Krigolson approach and MuseBoard — keep the workflow, adapt selectively

Reviewed November 24, 2026. **Recommendation: keep MuseBoard's Athena acquisition,
editable local markers and storage; adopt the lab's experiment methodology and
consider an optional LSL/XDF interchange bridge.** This page records research and
proposals; it does not introduce a new analysis or feedback feature.

> **Caution — reviewed legacy links are not an implementation dependency.**
> A fresh check still finds a 404 for the linked driver and an archived redirect
> for the MATLAB tools. Preserve our first-party capture path; isolate any future
> adapter so it can be removed without changing recordings or marker history.
> [Maintained replacement candidates and code-contract review](KRIGOLSON-REPLACEMENTS.md).

## What the sources actually establish

The [working-with-Muse page](https://www.krigolsonlab.com/working-with-muse.html)
separates connection, recording and conversion. It describes LSL EEG plus a
separate marker stream, recorded together by LabRecorder. Its linked Mac/Linux
`krigolson/uvicMuse` repository returned GitHub API 404 during this review.

The linked MATLAB tools redirect to
[Deprecated_Muse-LSL-Matlab-Tools](https://github.com/chadcwilliams/Deprecated_Muse-LSL-Matlab-Tools),
reviewed at `f2cf215265f22e36552675e9c43e0b750ac00e90`. `LSL_flipandmark.m`
places a marker after a Psychtoolbox screen flip; its example explicitly refers
to 2016 Muse devices. The tools also launch external apps through AppleScript;
that process-control pattern is not needed in our service.

An available companion, [uvicMuseBLED](https://github.com/krigolson/uvicMuseBLED),
reviewed at `076f1cb13702845c4645d848e34b9409db84d33b`, links to
[bardiabarabadi/uvicMUSE](https://github.com/bardiabarabadi/uvicMUSE), reviewed at
`e648d62384c43560fafe3b19bb9fa7721e6f1f14`. Their checked READMEs identify
**MU-02/MU-03**, not evidence of **MS-03 Athena** compatibility. The Mac README
is useful to investigate further, but these names must not be treated as equivalent.
Local research copies are under ignored `.work/diagnostics/krigolson-review/`.
No MATLAB implementation or participant dataset was copied into our application.

The [MATLAB analysis example](https://www.krigolsonlab.com/muse-analysis-matlab.html)
illustrates segmentation, baseline handling, artifact rejection and averaging
conditions. It assumes a particular older 500 Hz setup, fixed-length trials and
its own amplitude conventions; those parameters must not be transferred to our
nominal-256-Hz Athena path without validation.

## Comparison and decision

| Area | Useful pattern | What we should keep/adapt |
| --- | --- | --- |
| Device connection | A streamer owns the physical device separately from analysis | Keep pinned OpenMuse/Bleak. Older Muse compatibility and a working website are not proof of Athena support. |
| Recording | Record continuously; markers identify events/conditions | Keep our append-only source recordings and SQLite edits/audit. Optional LSL/XDF export could help external tools and multiple synchronized sources. |
| Event placement | Generate a marker from the event-producing program | Adapt later for game telemetry/stimulus events. Manual button tags are suitable for broad activity intervals; exact shot/stimulus timing needs latency/reference validation. |
| Segmentation | Compare repeated labeled trials instead of isolated attractive traces | Our range exports already identify slices. Future analysis should group comparable trials, reject/flag artifacts and preserve reasons and provenance. |
| Feedback | Investigate measurable relationships before closing a feedback loop | First compare conditions and task outcomes. Neither their example nor our capture feature establishes that a pattern predicts better aim or that feedback improves skill. |

## Your Halo / meditation example

Use a range such as `Halo / sniper practice` and point tags for interesting
moments. Record task context and outcomes separately: for example a trial number,
hit/miss or accuracy, plus movement/interruptions and a baseline period. These
outcome/context fields are a **proposed extension**; current labels are plain text.
A tag says what you were doing, not what the EEG has independently recognized.

A useful next analysis deliverable would compare repeated, similarly recorded
conditions and show per-channel spectra/bandpower with data-quality flags. Test
on synthetic known-frequency signals first, then repeated labeled captures.
Evaluate any learned relationship on different sessions rather than splitting
near-identical overlapping windows between training and evaluation. An apparent
pattern could follow eye/head movement or task context instead of the intended
skill/state; label and inspect those alternatives.

Only after those comparisons should a feedback experiment test whether feedback
helps the task outcome. “Brain training” is a research goal here, not an existing
capability or a conclusion from finding a correlation.

## Optional interoperability, not a replacement application

Proposed sequence: current four-channel stream + versioned markers → optional
LSL outlets → LabRecorder/XDF or MNE-based analysis. Keep original marker IDs,
labels, corrections, clock source and capture/segment boundaries. Do not publish
our sample-relative microseconds as an accurate LSL wall clock; calibration is
still N13 work. Historical corrections need an explicit revision/export policy,
not silent changes to a marker stream already consumed elsewhere.

Context7's [MNE-LSL EpochsStream](https://github.com/mne-tools/mne-lsl) reference
supports event-based windows and rejection settings, but does not support
irregular string-typed marker streams directly. The older MATLAB string-marker
example therefore needs a stable numeric codebook/adapter for that path; it is
not automatically compatible. Variable-length activity ranges also need explicit
onset/duration handling rather than assuming one fixed trial size.

## Upstream feature candidates in recommended order

1. **Existing capture + offline analysis:** closest to the requested labeled-data
   workflow; avoid changing acquisition while validating timing/units/contact.
2. **MNE-LSL/LSL interoperability:** worthwhile optional boundary when another
   program supplies events or an analysis tool needs XDF/LSL. It requires design,
   clock mapping, edit semantics and synthetic synchronization tests first.
3. **OpenMuse PR25 reconnect:** retained as an isolated experiment. Its normal-
   completion fix has control-flow tests, but ordinary disconnects return normally,
   deadlines reset and segment clocks need handling; not promoted as reliable recovery.
4. **OpenMuse issue26 processing:** useful proposal for EEG/HRV operations, not a
   delivered API. Review license and tests; offline zero-phase filtering cannot
   simply become live causal filtering. Our product does not yet collect optical
   streams for a validated HRV pipeline.

Potential contribution: a PR25 correction separating normal completion, user stop
and link loss, with a total retry deadline, cancellation tests and visible gaps.
The local minimal patch/tests are preparation only; no upstream issue/comment/PR
has been posted. Hardware verification remains explicitly user-deferred.

[Individual experiment commands](../lab/experiments/README.md) ·
[Current capture guide](ACTIVITY-CAPTURE.md) · [Validation gates](VALIDATION-GATES.md).
