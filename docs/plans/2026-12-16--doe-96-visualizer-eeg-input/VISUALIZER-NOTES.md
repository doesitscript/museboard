# Visualizer notes — EEG response, inactivity, and repeatability

## Scope correction UD-07 — December 16, 2026

The user clarified that unresolved questions requiring understanding/research
must be captured in a **separate research issue**, not assumed solved in DOE-96.
This supersedes the UD-06 proposal below to incorporate comprehensive
repeatability/seed research into DOE-96 acceptance.

DOE-96 covers the inactivity defect and basic selected-source/binding checks.
The repeatability, random/time effects, seed support, detailed input-to-effect
interpretation, and broader application explanation/testing design portions of
the per-visualizer #TODOs below remain **open research, out of scope**.
Inactivity and its clear first-pass UI state remain DOE-96 requirements.

- #TODO DOE96-RESEARCH-ISSUE: Create and link a separate research issue carrying
  every unresolved per-visualizer consideration below. No new issue was created
  by this scope correction; this tracking action is still pending.
- #TODO DOE96-RESEARCH-CLOSEOUT: Distinguish DOE-96's verified inactivity fix
  from unresolved research at closeout. Do not mark those research TODOs solved
  or promise deterministic imagery/seed support as a result of this fix.

The earlier research notes below are preserved as candidate follow-up scope,
not approved DOE-96 implementation or a claim of known visualization behavior.

User clarification UD-06, December 16, 2026. **Requirements and planning notes;
no implementation or executed test results.** Applies alongside plan.md and
the current Cycle 002 corrections. `#TODO` items below track application and
test-design follow-up for each visualizer; none are completed by these notes.

## Binding interpretation

The expected premise is that visualizers react to their selected EEG data.
DOE-96 must establish both that EEG drives them while present and that losing
input produces **very obvious inertness/inactivity**. A moving image alone is
not proof of EEG response; an unchanged image alone is not proof of failure.
Retained historical plots may remain visible with an obvious inactive state.

Reopening/restarting a panel on the same recording must reproduce its
data-dependent pattern when the relevant conditions match. Compare the same
sample coordinates, channels, transformations, scales, preset/configuration,
initial buffers, playback timeline, viewport, and any supported random seed.
Scientific numerical output and rendered pixels need separate comparisons;
GPU/font/antialiasing differences do not imply different EEG computation.

For each renderer, document deterministic parts, random/time-driven parts,
whether a seed exists/is exposed, and what can be repeated. Do not assume a
`supportsSeed: false` flag means random behavior: deterministic renderers also
declare no seed control. Conversely, do not promise a seed exists for a random
engine. Investigate actual behavior and interfaces.

Use repeated identical input with controlled initial conditions, then a known
input change, and finally input cutoff. For exploratory visuals, separate
input influence from time/random evolution using matched control runs. Where
exact repeatability is unavailable, test the actual waveform-to-renderer binding
and input sensitivity, state the visual limitation, and keep an untestable
claim unresolved rather than declaring a pixel match or response proved.

An intentional idle-animation explanation requested earlier remains applicable,
but text alone does not satisfy obvious inactivity for EEG-driven output.
Show an unmistakable inactive presentation and distinguish any decorative
motion. Whether such a special case exists is to be determined; do not use it
as a blanket exception allowing apparently live output without EEG.

## None (Raw Stream)

Expected repeated pattern: the same selected rows, sample coordinates, and
statistics at the same recording position with matching channel selection.
No random visual effects identified in the inspected renderer; verify rather
than infer randomness from the common seed capability flag.

- #TODO DOE96-RAW-APP: Decide how the app explains selected EEG, repeatable
  raw values, and visibly inactive retained rows when delivery stops.
- #TODO DOE96-RAW-TEST: Specify same-input restart equality for rows/statistics,
  a changed-input contrast, and frozen counts plus inactive-state checks.

## Calibrated Multichannel Waveform

Expected repeated pattern: matching waveform at matching sample coordinates,
channels, window, scaling, and detrend settings. Viewport and marker overlays
can change pixels independently of signal. No random visual effects identified
in the inspected renderer; confirm in the investigation.

- #TODO DOE96-WAVEFORM-APP: Explain data/scale/window mapping and make a
  retained trace clearly inactive after loss of input.
- #TODO DOE96-WAVEFORM-TEST: Specify sample/trace comparison after a clean
  restart, input-change contrast, rendering tolerances, and no advancing signal
  history with an obvious inactive state after cutoff.

## Scrolling Spectrogram

Expected repeated pattern: matching PSD columns for the same sample windows,
FFT/Welch settings, channel aggregation, color scale, and initial column history.
Compare the numerical power matrix separately from color/pixel output. Different
warmup/window alignment must not be mistaken for random behavior.

- #TODO DOE96-SPECTROGRAM-APP: Explain spectral windowing/warmup and show
  that retained columns represent past EEG once delivery stops.
- #TODO DOE96-SPECTROGRAM-TEST: Specify clean-restart window/column alignment,
  numerical/pixel tolerances, input-response contrast, and no new columns after
  measured drain, with an unmistakable inactive presentation.

## Live Welch PSD & 5-Band

Expected repeated pattern: matching spectra and band summaries for the same
samples, channels, Welch parameters, and absolute/relative band mode. Compare
numerical values with justified tolerances independently of chart pixels.

- #TODO DOE96-PSD-APP: Explain the input window/band mode and clearly mark
  retained bars as inactive instead of current incoming EEG.
- #TODO DOE96-PSD-TEST: Specify same-window restart comparisons for PSD/bands,
  controlled input changes, and frozen measurements plus obvious inactivity
  after cutoff/EOF, including the transform propagation path.

## Dual-Input Comparison & Residual Delta

Expected repeated pattern: matching valid comparisons for the same ordered A/B
inputs, windows, clocks/alignment, baseline policy, transformations, and initial
state. Unsupported independent-clock comparisons must remain explicitly
unavailable. Test each input's influence and availability separately.

- #TODO DOE96-DUAL-APP: Explain both inputs, comparison availability and
  repeatability conditions; make partial or total input loss visibly inactive
  wherever a required input is missing.
- #TODO DOE96-DUAL-TEST: Specify clean A/B restart comparisons, change A alone
  and B alone, then stop each separately and together; confirm stable valid
  outputs and explicit inactive/unavailable derived results where appropriate.

## Butterchurn Presets

Current repository contract, `frontend/src/visualization/plugins/butterchurn/config.ts`,
declares `supportsSeed: false` and explicitly describes unseeded `Math.random()`
and an FPS-estimated clock. Its renderer also supplies waveform-derived input
to the engine. Thus random/time-dependent effects and genuine EEG response can
coexist; these declarations do not prove runtime input sensitivity or exact
repeatability. Inspect actual preset behavior and available engine controls.
No seed support or reproducible pixel sequence is promised by current code.

- #TODO DOE96-BUTTERCHURN-APP: Determine how to explain EEG-driven properties
  versus time/random effects, preset-specific repeatability and seed support or
  absence. Keep any applicable idle-animation explanation below the stage and
  make no-EEG inactivity unmistakable. Do not imply the engine ignores EEG.
- #TODO DOE96-BUTTERCHURN-TEST: Specify repeated identical-input/preset runs
  with controlled timeline/reset and seed only if supported; verify matching
  adapter inputs and input-sensitive response separately from random pixels.
  Use known-input contrasts and cutoff controls. Record limits if reproducible
  visual patterns cannot be established; do not silently accept uncontrolled
  randomness as proof of EEG response or require an unapproved engine fork.

## Proposed evidence additions for implementer integration

- Per pane/preset: input mapping; deterministic/random/time-dependent components;
  seed capability and actual seed if supported; reset/timeline conditions;
  repeated-run expected comparison; tolerance and reason; observed result;
  input-change response; post-cutoff inactivity; application explanation status.
- Add a same-data reopen/restart scenario alongside C1–C9 without replacing
  source-loss cases. Record numerical repeatability and visual repeatability
  separately, including unsupported/inconclusive results.
- All runtime trials and checks remain pending. Real recordings stay private;
  later automated regressions use non-personal synthetic signals.
