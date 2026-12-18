# Research guide: meaningful EEG features and preset mapping sandboxes

Research date: December 16, 2026. Requested by Josh for reference when connecting data/features/events to visualization and preset controls. Uses **Context7 and web research**, plus read-only checks of current MuseBoard source. This is a design/research resource, not implemented analysis, an engine selection or evidence from private EEG.

Read [the contract](VISUALIZATION-CONTRACT.md) and [the bounded proof plan](PROOF-OF-CONCEPT.md) first. Every proposed recipe below remains subject to data/event causality, repeatable state, bounded small-input response, truthful missing-data behavior and reconstructible lineage. Attractive output alone is not acceptance evidence.

## Findings that should guide our choices

1. **Start with a question, not an available knob.** Decide whether a sandbox emphasizes magnitude, frequency distribution, change from a reference, similarity between channels, or a marked event. Then choose a feature and a matching visual control. Do not label an engine bucket “alpha” just because a preset exposes a bass knob.
2. **Use explicit feature definitions.** Source channel, units, sample/window boundaries, frequency interval, denominator, baseline and validity policy are part of the feature's identity. The same short label can conceal different calculations.
3. **Keep numerical meaning visible.** A readable reference trace/spectrum and a scale/legend should accompany expressive interpretations. Static rule-based suggestions are a useful first form of “intelligence”; no trained model is required to select explainable mappings.
4. **Distinguish a data feature from its interpretation.** Band power, spectral concentration and signal similarity describe measurements. They are not automatically relaxation, attention, consciousness or communication between brain regions. Research on spectra and connectivity provides specific reasons to avoid those shortcuts. [Periodic/aperiodic spectra](https://pubmed.ncbi.nlm.nih.gov/33230329/), [connectivity pitfalls](https://www.frontiersin.org/journals/systems-neuroscience/articles/10.3389/fnsys.2015.00175/full).
5. **Prefer auditable mappings before complex combinations.** Demonstrate one property driven by one feature, then combine independently testable drivers. Preserve exactly which mapping revision generated an interesting effect.

The priorities and proposed mappings in this guide are our engineering synthesis. Sources support the underlying techniques and cautions; none of the papers validates these particular Butterchurn recipes or MuseBoard's physical measurements.

## 1. Question → feature → interpretation → control

```mermaid
flowchart LR
    Q["Exploration question"] --> F["Choose a defined feature and source window"]
    D["EEG, channel metadata and explicit events"] --> V["Continuity and feature-validity checks"]
    V --> F
    F --> S["Declared scale, bounds and source-time state update"]
    S --> M["Preset-specific binding to an audited visual control"]
    M --> O["Expressive output plus readable reference"]
    F --> P["Record feature, mapping, state and event lineage"]
    M --> P
    O --> R["Replay and controlled-change verification"]
    P --> R
```

Example questions: “Did the magnitude change?”, “Did power move toward higher frequencies?”, “How did this interval differ from my selected reference?”, “Are these two measured traces similar in this aligned window?” These can motivate different sandboxes over the same raw data. They do not assert what caused the EEG or what the person was experiencing.

## 2. Current capabilities versus research proposals

| Capability | Current source evidence | Connection status |
| --- | --- | --- |
| Selected-channel µV samples | [Time-series contract](../../../backend/visualization/contracts.py), [channel projection/scaling](../../../frontend/src/visualization/math/scaling.ts) | Existing data path. Physical units/contact/timing validation remains open. |
| Hann PSD, absolute/relative canonical bands, centroid, dominant bin and spectral entropy | [welch_psd.py](../../../backend/visualization/transforms/welch_psd.py) | Computed in scientific transform; arbitrary binding of these features to Butterchurn properties is **not implemented**. |
| Saved-review relative alpha | [analysis/models.py](../../../backend/analysis/models.py), [spectral.py](../../../backend/analysis/spectral.py) | Existing saved analysis, not a current Butterchurn driver. |
| A/B spectral differences, Pearson correlation, coherence and phase calculations | [delta.py](../../../backend/visualization/transforms/delta.py) | Existing typed calculations with validity/alignment gates; not proof of physiological connectivity or freely bindable preset inputs. |
| Butterchurn byte waveform input and frame timing | [runtime.ts](../../../frontend/src/visualization/plugins/butterchurn/runtime.ts), [adapter.ts](../../../frontend/src/visualization/plugins/butterchurn/adapter.ts) | Current interface supplies waveform arrays and elapsed time; it does not expose a general named-EEG-feature-to-shader binding API. |
| Independent mapping sandboxes, selectable feature bindings, explanatory lineage UI | VC-04 and proof plan | Proposed. Do not infer these are present because equations/shaders exist upstream. |
| MNE, spectral parameterization or ML-based suggestions | External research below | References only. No packages installed, model trained or runtime integration added. |

**Important existing definition mismatch:** saved observation alpha is 8–13-Hz power divided by **1–40-Hz power**. Live canonical relative bands divide each band's power by the **sum of the five canonical band integrals**, over the transform's configured/available frequency support. These are different quantities. Keep calculation/version/denominator in every binding; do not merge both as “relative alpha.” Verified in the source links above.

The current scientific PSD transform supplies exactly one analysis window to `scipy.signal.welch` with segment length equal to that window. Successive outputs overlap, but are not averaged together by that transform. A proposed smoother estimator must explicitly define its averaging rather than inherit it from the word “Welch.” [SciPy Welch](https://docs.scipy.org/doc/scipy/reference/generated/scipy.signal.welch.html).

## 3. Candidate feature and mapping recipes

These are **proposed recipes**, not established brain-state indicators or existing preset settings. Targets such as radius, displacement and color are examples of desired controls; audit whether a particular preset provides a usable independent control. Use only valid, continuous windows and preserve units/source-time semantics.

| ID / exploratory question | Defined driver | Possible mapping and useful companion | Priority / main limitation |
| --- | --- | --- | --- |
| R01 — What is the waveform doing? | Signed selected-channel sample, with explicit detrend and µV scale | Bounded signed displacement/coordinate deformation; keep the conventional trace alongside it. | First proof candidate. Preserve sign and fixed scale; do not let draw cadence repeatedly integrate one sample. |
| R02 — How large are fluctuations in this interval? | AC RMS: square root of the mean squared deviations from the window mean, in µV | Bounded geometric extent or line length; show numeric RMS and window. | First proof candidate; proposed explicit feature binding, not a current standalone endpoint. Noise/artifacts also increase RMS. |
| R03 — How much power is in a selected band? | Integral of PSD over declared lower/upper Hz limits, in µV² | A bounded shape/deformation amount or ordered lightness; show the band-power value and reference spectrum. | Strong descriptive candidate. Fix window/filter/limits; do not interpret it as a mental-state score. |
| R04 — What share of the spectrum occupies that band? | Band integral divided by a named broader-band integral | Secondary bounded color/lightness channel **paired with absolute power and denominator**. | Conditional. A fraction can rise when other power falls; disable/mark invalid below a predeclared denominator floor. |
| R05 — Where is spectral power concentrated? | Power-weighted spectral centroid in a declared frequency range, in Hz | Position along a labelled frequency axis; optional expressive coordinate bias. | Existing numerical feature. A centroid is not a single oscillation and can shift from noise/broadband changes. |
| R06 — Is there a supported spectral peak? | Peak location plus predeclared prominence/width and fit/validity criteria | Labelled location or bounded geometric parameter; show “no supported peak” when criteria fail. | Later. Existing dominant-bin argmax is not a validated oscillatory peak detector; do not animate a “frequency” selected from flat/noisy data. |
| R07 — Is power concentrated or broadly distributed? | Normalized spectral entropy on a fixed bin/range definition | A bounded texture/shape parameter with an adjacent entropy readout/spectrum. | Later. This describes spectral concentration, not consciousness or cognitive complexity; quiet spectra need a separate low-energy policy. |
| R08 — How does this interval differ from my reference? | Absolute power difference or a named baseline-rescaling formula | Diverging deformation/color around an explicit zero; show reference interval and signed numerical delta. | Good second interpretation. Freeze the reference selection/version; do not let an unnoticed moving baseline redefine the effect. |
| R09 — Do two channels have different power? | Signed A/B band-power difference in aligned windows | Two opposed geometric extents or a diverging coordinate, with both absolute values shown. | Conditional. Sensor/reference differences and artifacts can explain differences; not a claim about hemispheric emotion or dominance. |
| R10 — Are the measured waveforms similar? | Windowed Pearson r on coordinate-paired A/B samples, with nonzero variance and alignment validity | Bounded coupling/separation of two visible traces/shapes, alongside r and alignment status. | Conditional; respect current pairing/clock gates. Similarity can reflect shared reference or artifact, not communication. |
| R11 — Is there a stable frequency-specific relationship? | Magnitude-squared coherence, with defined segment averaging and sufficient observations; phase only with justified band/clock treatment | A frequency-labelled relation display; only later consider an expressive binding. | Defer from first proof. Short windows, shared reference, field spread and SNR bias complicate interpretation. |
| R12 — What changes around my event? | A declared feature in windows before/after an explicit marker, with fixed reference and trial handling | An event-labelled trajectory or overlay plus the original per-trial feature trace. | Good future sandbox. A marker describes an event/observation; temporal association is not proof of causation or a trained activity classifier. |

Underlying spectral computation is supported by [SciPy Welch](https://docs.scipy.org/doc/scipy/reference/generated/scipy.signal.welch.html). Baseline formula alternatives and event-locked workflows are documented by [MNE rescaling](https://mne.tools/stable/generated/mne.baseline.rescale.html) and [MNE ERDS example](https://mne.tools/stable/auto_examples/time_frequency/time_frequency_erds.html). The recipe definitions and priority choices are proposed synthesis, not source-endorsed default settings.

### Why absolute and relative quantities should travel together

Suppose absolute selected-band power stays at 2 arbitrary power units while the declared total drops from 10 to 5: the share rises from 20% to 40% although selected-band power did not grow. This is a synthetic arithmetic illustration, not recorded EEG. A preset that makes “more relative alpha” look like “more alpha magnitude” would hide the distinction.

Periodic peaks and aperiodic background can both affect band measures. Band ratios cannot uniquely identify which spectral component changed. Keep the spectrum and numerator/denominator available rather than presenting a ratio as a uniquely meaningful state. More elaborate periodic/aperiodic parameterization is a later research option requiring fit quality and sufficient data, not an automatic improvement to install now. [Donoghue et al., 2020, spectra](https://pubmed.ncbi.nlm.nih.gov/33230329/), [Donoghue et al., 2020, ratios](https://pubmed.ncbi.nlm.nih.gov/32978216/).

## 4. How to choose meaningful settings

### Window, hop and estimation are different decisions

At nominal 256 samples/s, these are useful **comparison candidates**, not approved production defaults:

| Samples | Time span | FFT-bin spacing | What to compare |
| --- | --- | --- | --- |
| 256 | 1 second | 1 Hz | Faster local change, coarser spectral description. |
| 512 | 2 seconds | 0.5 Hz | Intermediate history/resolution tradeoff. |
| 1024 | 4 seconds | 0.25 Hz | Finer bins and more temporal averaging by the finite window; longer span can blur changes. |

Bin spacing is not the same as true ability to resolve two nearby peaks: the taper matters. Zero-padding creates more interpolated bins, not additional observed information. Choose windows against the proposed feature and compare stability/latency in the synthetic proof. Record window time coordinates; a four-second estimate is not an instantaneous reading. Hop controls update eligibility, not frequency resolution. The batching/emission behavior documented in the proof must also be honored. [SciPy spectral tutorial](https://github.com/scipy/scipy/blob/v1.18.1/doc/source/tutorial/signal.rst).

For a future genuinely averaged spectrum, specify segment length, number of usable segments, overlap, taper, detrend, averaging rule and latency. Median averaging can be investigated for robustness, but is not artifact validation and is not selected here. Do not silently change the existing estimator while wiring a preset.

### Baselines should answer a stated comparison

Different questions need different reference rules. Subtraction retains a signed difference; a ratio compares to reference magnitude; logarithmic ratios emphasize multiplicative changes; z-scores compare against reference variability. These are not interchangeable and can behave badly at tiny reference magnitude/variance. MNE explicitly distinguishes these rescaling operations. [MNE baseline rescaling](https://mne.tools/stable/generated/mne.baseline.rescale.html).

Recommended design procedure:

1. Name and persist the exact reference interval, channels, method and revision before comparing.
2. Inspect continuity/feature validity and record why reference windows were included or excluded.
3. Estimate reference variability without treating densely overlapping windows as independent trials.
4. Define minimum reference magnitude/variance and gain bounds before the run. Below a floor, report a specific invalid/low-energy state instead of creating an enormous effect from division by a tiny value.
5. Preserve an absolute-unit view and show which comparison is active. A personally selected earlier interval is a reference, not automatically a controlled physiological baseline.

No fixed clinical threshold or population normalization is proposed. Any calibration must remain versioned and frozen during evaluation, or its updates must be explicit source/events with reconstructible state.

### Smoothing and nonlinear effects need a bounded contract

Use a source-time window/update rule, not “once per render frame.” Document delay, history length and warmup. If retaining stateful smoothing, specify its gain/reset behavior during gaps and how replay reconstructs it. Clamps alone do not make small-input responses meaningful; require an above-resolution positive control and cumulative-drift bounds as in the proof.

For a first experiment, a fixed bounded linear mapping is easier to inspect than hidden AGC. Log/soft compression can later help with wide power ranges, but must have a declared floor and must not turn near-zero changes into dramatic motion. Do not min/max-normalize every current window: tiny random fluctuations can then occupy the full output range. These are engineering recommendations to test, not findings that current presets already comply.

## 5. Signal validity, artifacts and correlation limits

MNE demonstrates explicit annotation/rejection of bad spans, rather than treating all windows as equally analyzable. Use that principle to design transparent validity states; do not import example rejection thresholds into Muse or claim automated artifact rejection is installed. Proposed continuity checks, clipping fractions and heuristics are signal evidence, not validated electrode-contact diagnosis. Preserve raw samples and annotation history. [MNE bad-span tutorial](https://mne.tools/stable/auto_tutorials/preprocessing/20_rejecting_bad_data.html).

Muscle artifacts can overlap high-frequency EEG content. High-frequency visual intensity must therefore describe measured spectral power, not automatically brain “gamma activity.” [Muthukumaraswamy, 2013](https://pubmed.ncbi.nlm.nih.gov/23596409/).

Pearson/coherence can reflect common reference, volume conduction, common input and SNR/sample-size differences. Coherence is a frequency-specific statistical relation, not a causal connection. Our current code already blocks coherence/phase without `shared_clock`; preserve that rule. Linked replay playback does not establish a shared physical clock. Even a valid shared-clock result does not certify physiological connectivity. [Bastos & Schoffelen, 2016](https://www.frontiersin.org/journals/systems-neuroscience/articles/10.3389/fnsys.2015.00175/full), [SciPy coherence definition](https://docs.scipy.org/doc/scipy/reference/generated/scipy.signal.coherence.html).

For later coherence work, require adequate segment averaging, matched windows, null controls and confidence/sample-size reasoning. A single-segment coherence calculation can be degenerate; “we called coherence” is not sufficient validation. Current code deliberately uses shorter segments, but that is not proof of reliable estimates on an arbitrary recording. Hilbert phase also needs a justified signal/band interpretation; do not turn broadband phase output into an unexplained rotating ornament.

**Constant is not missing.** A waveform can truthfully show constant received values while a spectrum feature is reported as flat/unsupported. A quiet but valid spectrum and a gap need different handling. Display/feature validity, data arrival, device connection and physical contact are separate facts; do not collapse them into one “quality” score.

## 6. Pair features with appropriate visual channels

Graphical perception experiments show that encoding choice affects quantitative judgments; do not assume an artistic visual lets a user accurately compare magnitudes. Use a readable position/length reference for exact comparisons and validate whether the expressive mapping helps the intended task. [Heer & Bostock, 2010](https://vis.stanford.edu/files/2010-MTurk-CHI.pdf).

| Data meaning | Candidate visual treatment | Constraint |
| --- | --- | --- |
| Ordered nonnegative magnitude | Length/extent or sequential lightness | Show scale, clipping/saturation and a numeric reference; hue cycling must not imply magnitude ordering. |
| Signed difference around zero | Diverging position/color with a clear neutral center | Preserve sign and a fixed symmetric range when appropriate. |
| Cyclic quantity such as a justified phase | Cyclic visual scale | Wraparound must not look like a discontinuous jump; keep phase validity visible. |
| Discrete source/preset/event category | Distinct labels/shapes, optionally categorical colors | Avoid implying an ordinal or quantitative difference. |
| Unavailable/stale/invalid feature | Explicit gap/status treatment | Do not reuse zero as a missing-data sentinel or make uncertainty look like signal strength. |

Sequential, diverging and cyclic colormap families have different semantic uses; perceptual lightness and accessibility matter. This research uses [Matplotlib's colormap guidance](https://matplotlib.org/stable/users/explain/colors/colormaps.html) as a design reference, not as a new frontend dependency. Exact preset colors/geometry remain a design decision. Avoid unbounded flashes or motion as the sole encoding; actual data inspection should not depend only on color.

A proposed “why did this happen?” view should show the selected feature value/window and its mapping alongside the conventional waveform/PSD, then let the user replay the transformation at that position. The traceable rule says what generated the picture; it does not infer what generated the person's EEG.

## 7. Combining drivers without hiding their roles

Treat an interesting combination as a testable rule graph:

- **Independent channels:** R02 controls a bounded extent; R05 controls a labelled position; an explicit marker controls a labelled overlay. Change one driver at a time and verify only its intended properties change.
- **Signed comparisons:** R08 controls a diverging deformation, with the reference interval fixed. Keep current and reference power visible so the effect is interpretable.
- **Conditioned effects:** A feature-derived event can trigger a bounded transformation only after a predeclared persistence rule and hysteresis. Log feature window, threshold crossing and configuration. No free-running oscillator should create new signal effects during missing data.
- **Interaction terms:** If combining normalized drivers, specify the operator (sum/product/condition), units, scales and contribution trace. A product can suppress one driver when another is zero; test this deliberately. Large nonlinear sensitivity is not justified merely by being deterministic.

Do not assume signal channels/features are independent, or call a designed interaction a discovered correlation. To investigate relationships, examine the data first and compare negative/alternative explanations; a visual control that forces two shapes to move together is not evidence that the corresponding EEG features covary.

```mermaid
flowchart TD
    A["Feature A: identity, units, window, validity"] --> N["Declared scale and bounds"]
    B["Feature B: identity, units, window, validity"] --> N
    N --> C["Explicit combination rule"]
    C --> P["Preset-specific control"]
    E["Recorded user/source event"] --> P
    C --> L["Trace inputs, contributions, rule and prior state"]
    P --> L
    L --> V["Replay plus one-driver-at-a-time comparison"]
```

## 8. Connection to Butterchurn and other engines

Context7 identifies editable preset equation/shape/wave/shader structures and the `render({audioLevels, elapsedTime})` input interface. These are different control levels: feeding byte waveforms is not equivalent to binding an independently calculated EEG feature to any desired property. [Butterchurn repository](https://github.com/jberg/butterchurn).

Our installed 2.6.7 source is the authority for current capability. Current upstream Context7 results include WASM and deterministic/seed options absent from that build. The previously inspected [upstream revision](https://github.com/jberg/butterchurn/tree/fbac2f6bab62fd9c6a50ebbeb29359c5eb05903e) is a feasibility lead, not a selected compatible release or proof of arbitrary feature injection. Inspect control persistence and per-frame equations: a base setting may be overwritten immediately. Audit public API, preset authoring, host adaptation and maintained engine modifications separately.

For every candidate visual control, fill in this worksheet before connecting it:

| Field | Required answer |
| --- | --- |
| Question and interpretation | What characteristic should this sandbox reveal? What claim is explicitly unsupported? |
| Driver | Source/channel, feature formula, units, sample/window/event coordinates and numerical validity. |
| Target | Actual preset property/equation/shader input, allowed range, update phase and whether equations overwrite it. |
| Access route | Supported public API, edited preset program, host adapter or engine fork; pin the relevant versions. |
| Scale/state | Reference/floors/bounds, initial state, warmup, source-time update rule and gap/reset behavior. |
| Independence | Can this preset change mapping without changing another sandbox or global state? |
| Lineage | Which inputs/events/rules/prior state explain the effect, and how is it reconstructed? |
| Positive and negative controls | Above-resolution input influence, quiet/constant/missing cases, changed batches/FPS and one-at-a-time changes. |
| Decision | Supported, adapt, blocked or unknown; measured evidence and next check. |

Do not route canonical EEG alpha into an undocumented “bass” slot and then describe the result as a direct alpha mapping unless the full intermediate transform is understood and recorded. Upgrade only if it helps controllability, replay and independent mapping authoring; a larger preset catalog is not the selection criterion. If useful controls cannot be accessed without impractical compromises, evaluate replacement using the same worksheet.

## 9. Recommended use when implementation reaches the connection layer

This is a prioritized proposal, not an automatic implementation work order:

1. Start with a conventional waveform/PSD reference and synthetic inputs; confirm source identities and clocks.
2. Use R01 or R02 for the first positive input-to-property control. Investigate R03 or R08 as the alternate interpretation within that preset or the second preset; select based on actual usable controls.
3. Keep R04 fractions secondary to absolute values. Keep R06/R07 and multi-channel relations behind their validity/interpretation checks; defer R11 from the first proof.
4. Define the feature and control worksheets before choosing gain/window/smoothing. Compare several predeclared settings against sensitivity, stability, latency and cumulative bounds, rather than choosing whichever produces the most activity.
5. Run the existing proof matrix and reconstruct one interesting transformation in a fresh run. Save numerical/property evidence separately from image comparison.
6. Only then consider suggesting mappings automatically. Explain a suggestion as “this feature has sufficient valid windows and stable measured range for this control,” with its evidence, not “this person is focused.” Keep selection manual and recorded initially.

### What “intelligence” can mean without opaque interpretation

A later, deterministic assistant could rank **eligible** feature/control combinations by usable-data coverage, informative variation above the effective resolution, mapping sensitivity, stability, saturation, latency and reproducibility. These are proposed measurable engineering criteria, not a validated combined intelligence score. Never reward raw motion or high variance alone: artifacts can create both. Do not equate low variation with useless data; quiet/constant behavior is meaningful and the mapping must preserve it.

If we later investigate correlations or statistical/model-based suggestions, separate exploration from confirmation: define the question, compare sessions/references, guard against overlap leakage and multiple comparisons, and evaluate held-out contiguous blocks/sessions. Freeze learned/calibrated parameters for evaluation and record them. Data-dependent tuning can overfit a beautiful pattern. No ML training, classifier, model call on recordings or causal inference is approved or implemented by this guide. Reporting/control principles in [CRED-nf](https://pubmed.ncbi.nlm.nih.gov/32176800/) are useful background, but this application is not thereby a validated neurofeedback intervention.

## 10. Proposed mapping record — illustrative, not an existing API

```yaml
mapping_id: exploratory_band_extent_v1
status: proposed_template_not_implemented
question: how_selected_band_power_changes
source: selected_channel_and_capture_or_live_stream
feature:
  formula: integral_of_declared_psd_over_band
  units: uV_squared
  band_hz: declared_before_trial
  sample_rate: source_contract_and_clock_status
  estimator: exact_method_version_window_segment_hop_and_detrend
  denominator: none_for_absolute_power
  window_coordinates: exact_source_sample_range
validity:
  required: contiguous_usable_window
  missing: unavailable_not_zero
  quiet: explicit_feature_specific_policy
mapping:
  target: audited_preset_property
  access: verified_control_path_required
  scale: fixed_and_recorded_before_evaluation
  low_input_bound: declared_for_feature_and_trial_horizon
  saturation: declared_and_reported
state:
  updates: source_sample_or_event_positions
  reset_and_gap: explicit_policy
  initial_state: reconstructible
lineage:
  include: source_feature_preset_engine_mapping_and_configuration_versions
  replay: deterministic_history_or_checkpoint_plus_history
verification:
  require: positive_control_missing_input_replay_and_cadence_checks
```

The template is a checklist for a later versioned contract, not a new production schema. Borrow explicit metadata discipline from EEG-BIDS—sampling frequency, reference, channel units and status—without claiming this packet implements BIDS export or modifying canonical recordings. [EEG-BIDS specification](https://bids-specification.readthedocs.io/en/stable/modality-specific-files/electroencephalography.html).

## 11. Research status and follow-up questions

- [x] Research feature estimation, baseline methods, limitations, visual encodings and preset control layers with Context7 and web sources.
- [x] Compare relevant existing calculations against current source and identify the relative-alpha definition mismatch.
- [x] Provide proposed recipes, setting methodology, a connection worksheet and a staged recommendation.
- [ ] Choose feature/control pairs from actual audited preset capabilities; no recipe-to-preset binding is assumed implemented.
- [ ] Resolve low-energy/flat/invalid handling per feature and numerical floors without inventing physical thresholds.
- [ ] Define comparison horizons, tolerances and validity/lineage coverage in the proof.
- [ ] Demonstrate an independent second preset and two mappings within the first under VC-04.
- [ ] Evaluate upgrade/adaptation/replacement using measured controllability and replay evidence.

This guide does not resolve DOE-102 research or DOE-103 physical gates. No personal recording, database or active session was read, no runtime launched, and no dependencies/models were installed. App code and the default transport remain untouched.

## Sources and retrieval notes

Context7 was queried for `/scipy/scipy/v1.18.1`, `/mne-tools/mne-python` and `/jberg/butterchurn`. Web discovery used Firecrawl search; the official/primary pages below were then read. Context7 is a discovery/documentation aid, not a guarantee of API availability in our pinned versions. SciPy stable web pages currently identify 1.18.0 while local manifests/source reference 1.18.1; MNE stable pages identify the 1.13 series and are research-only. Installed engine and pinned source evidence take precedence over current upstream examples.

| Source | Used for | Boundary |
| --- | --- | --- |
| [SciPy Welch](https://docs.scipy.org/doc/scipy/reference/generated/scipy.signal.welch.html), [1.18.1 spectral tutorial](https://github.com/scipy/scipy/blob/v1.18.1/doc/source/tutorial/signal.rst) | Estimator parameters, density, averaging and spectral tradeoffs | Does not select a Muse-specific window or certify units. |
| [SciPy coherence](https://docs.scipy.org/doc/scipy/reference/generated/scipy.signal.coherence.html) | Magnitude-squared spectral relation definition | Not a causal or physiological connectivity claim. |
| [MNE bad-span tutorial](https://mne.tools/stable/auto_tutorials/preprocessing/20_rejecting_bad_data.html) | Explicit annotations/rejection semantics | Its example thresholds are not adopted. |
| [MNE baseline rescaling](https://mne.tools/stable/generated/mne.baseline.rescale.html) | Distinct subtraction/ratio/log/z-score operations | No formula is automatically the correct baseline. |
| [MNE ERDS example](https://mne.tools/stable/auto_examples/time_frequency/time_frequency_erds.html) | Event-aligned frequency-power comparison | Example sensor montage/tasks are not Muse capabilities or this user's activities. |
| [Donoghue et al., 2020, periodic/aperiodic spectra](https://pubmed.ncbi.nlm.nih.gov/33230329/) | Band changes can combine periodic and aperiodic changes | No spectral-fit package is integrated. |
| [Donoghue et al., 2020, band ratios](https://pubmed.ncbi.nlm.nih.gov/32978216/) | Ratios are not unique oscillatory interpretations | Not a ban on descriptive ratios with proper context. |
| [Muthukumaraswamy, 2013](https://pubmed.ncbi.nlm.nih.gov/23596409/) | Muscle contamination of high-frequency measurements | No artifact classifier or contact validation added. |
| [Bastos & Schoffelen, 2016](https://www.frontiersin.org/journals/systems-neuroscience/articles/10.3389/fnsys.2015.00175/full) | Shared-reference/field-spread/SNR/sample-size connectivity pitfalls | No validated brain-network inference. |
| [Heer & Bostock, 2010](https://vis.stanford.edu/files/2010-MTurk-CHI.pdf) | Visual encoding choice changes quantitative perception | Their static-chart results do not validate animated presets. |
| [Matplotlib colormap guidance](https://matplotlib.org/stable/users/explain/colors/colormaps.html) | Sequential/diverging/cyclic semantics and lightness | Reference only; no plotting dependency change. |
| [EEG-BIDS specification](https://bids-specification.readthedocs.io/en/stable/modality-specific-files/electroencephalography.html) | Explicit reference, sampling and channel metadata | No BIDS conversion/export implemented. |
| [Ros et al., 2020, CRED-nf](https://pubmed.ncbi.nlm.nih.gov/32176800/) | Reporting and experimental-control background | Not evidence for a clinical/neurofeedback benefit. |
| [Butterchurn](https://github.com/jberg/butterchurn), [inspected revision](https://github.com/jberg/butterchurn/tree/fbac2f6bab62fd9c6a50ebbeb29359c5eb05903e) | Preset authoring/control structure and upgrade investigation | Current upstream differs from installed 2.6.7; compatibility and compliance remain open. |
