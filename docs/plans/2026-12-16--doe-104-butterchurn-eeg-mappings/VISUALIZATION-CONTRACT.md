# Binding product requirement: traceable and repeatable visualization

Decision VC-01, December 16, 2026. Josh clarified that MuseBoard exists to support exploration. Visualizers and presets may apply expressive interpretations and combine effects, but every resulting visual transformation must map to its contributing source data or explicit events. Appealing output is welcome when its cause can be traced and replayed.

This requirement supersedes treating uncontrolled decorative animation as an acceptable product behavior merely because it is disclosed. Earlier descriptions of Butterchurn randomness/time effects describe the current implementation and its limitations; they are not permission to retain those effects. DOE-96's completed inactivity fix remains narrowly accepted and does not certify this stronger requirement.

**VC-02 refinement:** [The one-preset proof plan](PROOF-OF-CONCEPT.md) distinguishes constant/small readings, delivered noise and missing samples. Normal timeline/presentation activity need not stop; missing samples must produce no new signal effects. The examples explain the intent and do not prescribe a freeze/gap layout.

## Preset purpose — VC-03 clarification

Josh's goal is for presets to express different, explainable opinions about which characteristics of the same source data/events to emphasize. They share a trustworthy input foundation, but may select different features, combine them or map them to different visual properties. They need not identify the same characteristic or produce the same output.

Each supported preset must therefore state its interpretation: which source/feature it emphasizes, why its transformation changes, and how the mapping can be replayed. “Interesting” means an explicitly chosen exploratory emphasis, not a validated biological finding or statistical significance claim.

For example, a proposed preset could emphasize waveform magnitude through size, another an explicitly calculated EEG band feature through color, and another a two-source difference through geometry. These are illustrative mappings, not descriptions of existing Butterchurn capabilities; its stock audio buckets are not canonical EEG bands.

Existing Butterchurn presets share the input conversion/engine feature calculation but can also consume time, random/noise values and image history. Their author-defined visual programs cannot all be assumed to satisfy this purpose. Retain or adapt only interpretations shown to satisfy VC-01/VC-02, including bounded low-input behavior and no fabricated effects during missing input.

## Configurable preset sandboxes — VC-04 clarification

Josh clarified that a preset is a sandbox for creating an interpretation, not only a pre-authored opinion to accept unchanged. For each supported preset we must be able to choose which incoming EEG/data/features/events drive the functional visual transformations it offers, and define different creative mappings. The engine must not force every sandbox to consume the same fixed interpretation of its inputs.

Sharing acquisition, validated signal processing or feature calculations is acceptable. Sharing a mandatory, unchangeable feature-to-visual-property interpretation is not. The distinction is the ability to author different bindings and rules over that foundation while retaining the preset's useful visual functions.

A sandbox must identify its usable controls (for example, a supported shape parameter, coordinate transform or shader input), their units/ranges/state rules, and how the chosen drivers reach them. These are audit targets, not claims that Butterchurn exposes a public control API for each example. Source adaptation or a maintained fork may be required; the proof must distinguish supported interfaces from internal modifications.

Every mapping remains subject to VC-01 through VC-03: meaningful input influence, bounded low-input response, no invented effects from missing samples, deterministic event/state updates and reconstructible lineage. Exposing knobs or adding a seed without satisfying those requirements is insufficient.

**Technology decision:** explicitly evaluate a compatible pinned Butterchurn upgrade as well as adaptation of the installed version. Do not retain Butterchurn merely for its catalog. If neither reasonable route can provide independent, usable preset sandboxes under this contract, evaluate a replacement. Existing evidence establishes different stock visual programs, but does not establish the required authoring/control capability or upgrade compatibility.

The one-preset proof is the initial feasibility step. Before deciding the engine meets this sandbox requirement, add a bounded second-preset check and demonstrate alternate mappings within a preset. Success on one hard-coded mapping or a toy renderer that bypasses the preset's useful visual functions does not satisfy it. No whole-catalog certification is implied.

## Required behavior

1. **Known causes.** Every dynamic visual property has a defined mapping from EEG samples, derived features, explicit events, configuration and any prior state. The cause may be a combination of inputs; it need not be one EEG sample.
2. **Repeatable processing.** Replaying the same input/event history from the same declared initial state and versioned configuration must reproduce the same transformation state and visual behavior, with explicitly defined numerical/rendering tolerances. Identical current samples alone are insufficient when the mapping depends on past inputs.
3. **No invented signal effects.** Missing samples provide no new value to transform; do not synthesize a flat/zero measurement or evolve effects from stale buffers. Timeline/status/presentation may advance without fabricating signal activity. Constant valid input is still data; small variations must produce bounded small responses at the declared scale, not wild fluctuations from random, normalization or feedback effects. Delivered noisy samples differ from missing samples. Source status, gap/end events and explicit user actions may change the display when their causes are explicit and replayable. No required freeze/gap presentation is prescribed.
4. **Replayable event history.** A preset change, filter adjustment, marker, source switch or other event used to affect visualization must have a defined place in the source/event timeline. Proposed event capture must preserve existing recording and marker history; completeness is not assumed implemented.
5. **Traceable history.** Stateful smoothing, adaptive references, combined effects and previous-image feedback are permitted only with defined updates, initialization/reset and reconstructible history. Their previous state must itself derive from known inputs/events. A current frame cannot be explained only as “the engine did it.”
6. **Randomness is not a cause.** A seed alone does not justify a decorative effect or establish meaningful EEG dependence. Any apparently irregular behavior must be a specified, reproducible consequence of the allowed input/event history. Do not introduce seeded noise as a loophole or presume that seeding makes a preset compliant.
7. **Honest scope.** Describe transformation lineage rather than inferring a brain state or biological cause from an attractive pattern. Numerical and visual repeatability do not certify physical sensor calibration, contact quality or a scientific interpretation.

Static axes, labels and legends explain the display; they are not signal-generated effects. Data-independent status changes must be identified as status/UI events. Ordinary screen repainting of unchanged content is not a new signal transformation.

## What a trace must explain

For an observed transformation, the design must make it possible to identify:

- Relevant source/channel and sample range or explicit event IDs/timeline positions.
- Derived features, units, window boundaries and contributing combined inputs.
- Mapping/preset/engine versions, configuration and initialization/reset rules.
- Prior state or a replay path sufficient to reconstruct it, including reference windows and image feedback when applicable.
- The output property affected, its transformation rule and the point on the source/event timeline where the update occurred.

This is a required explanation contract, not an existing per-frame logging implementation. The storage/indexing/granularity design remains open; do not claim a trace UI already exists or log every pixel/raw sample. Keep personal EEG local and ignored; issue evidence and automated fixtures must stay non-personal.

## Conceptual model

```mermaid
flowchart LR
    EEG["Source EEG and derived features"] --> Rule["Versioned mapping and state update"]
    Events["Explicit source and user events"] --> Rule
    Config["Declared configuration and initial state"] --> Rule
    Prior["State reconstructed from prior inputs/events"] --> Rule
    Rule --> Visual["Visual property or transformation"]
    Rule --> Trace["Lineage: contributing inputs, rule and state"]
    Visual --> Check["Replay and compare within declared tolerance"]
    Trace --> Check
```

Time can be a coordinate of the recorded source/event history, and a timeline can keep scrolling during a gap. An independently advancing clock is not an EEG signal driver. Interpolation or transitions must be specified against a replayable timeline and must respect the no-data policy; recording arbitrary timer ticks alone does not justify autonomous decorative motion.

## Implications for the current implementation

- Scientific waveform/PSD panes are candidate foundations, not automatically compliant with every provenance/replay requirement. Verify exact analysis windows, configuration events, state resets and tolerances.
- Stock Butterchurn currently has uncontrolled random/noise initialization, an FPS-influenced clock, evolving state and image feedback. The source audit does not establish compliance for any of its 100 presets.
- Evaluate per-preset paths against this contract. Research may recommend adapting/removing effects, constraining supported presets, controlling engine execution or replacing a path. No specific solution, seed support or engine modification is approved or implemented by this decision.
- DOE-96 freezes the image after input loss. That is one existing policy, not a universal freeze requirement. The required invariant is no fabricated signal effects; retained data, gaps and continued timeline/status presentation must stay truthful. Its acceptance does not establish traceability, bounded low-input response or repeatability while samples arrive.
- [DOE-102](https://linear.app/doesitscript/issue/DOE-102/research-visualizer-repeatability-randomtime-effects-seed-support-and) owns the unresolved feasibility and per-plugin research, including its twelve preserved APP/TEST TODOs. [DOE-104](https://linear.app/doesitscript/issue/DOE-104/document-eeg-to-butterchurn-mappings-and-preset-interpretation) documents the actual pipeline and this requirement; [DOE-103](https://linear.app/doesitscript/issue/DOE-103/validate-visualizer-inactivity-with-a-physical-muse-headband) retains physical inactivity validation.

## Required design/verification work — all open

- [ ] Define allowed inputs/events, timeline semantics, initialization and replay capture requirements without altering private originals.
- [ ] Specify per-property mapping/provenance coverage, including combined inputs and reconstructed state.
- [ ] Classify effective paths for each supported plugin/preset; no catalog entry is presumed compliant.
- [ ] Prove matched-input/event replay from a clean start reproduces transformation state; separately define image tolerances and environment limits.
- [ ] Verify constant/small/noisy/missing input and explicit event transitions, including gaps and resumption, under the VC-02 behavior matrix without fabricated signal effects.
- [ ] Use controlled input/event changes to verify the intended output properties change for the documented reason; detect mappings that ignore their claimed EEG driver.
- [ ] Verify render cadence changes do not change source-timeline transformation state under the defined environment/tolerance contract.
- [ ] Design a user-facing way to inspect why an interesting effect occurred and replay it. Do not promise storage/granularity or UI before design.

Only documentation and issue requirements were updated for VC-01. No app changes, tests/runtime trials, hardware, commits or pushes are included in this clarification.
