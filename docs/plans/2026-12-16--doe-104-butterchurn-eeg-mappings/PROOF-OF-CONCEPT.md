# One-preset proof: predictable, traceable EEG-driven effects

**Full implementation destination (UD-03):** The proof is an intermediate phase. [FULL-IMPLEMENTATION-ROADMAP.md](FULL-IMPLEMENTATION-ROADMAP.md) requires the agents to carry this work into the local application through implementation/review slices, without another reminder or routine approval request. The user still relays prompts between chats.

**Implementation authorized (UD-02):** Josh approved implementation and named Antigravity as implementer. [EXECUTION-WORK-ORDER.md](EXECUTION-WORK-ORDER.md) supersedes earlier planning-only/pending implementation language for the bounded proof. Start with [the Cycle 001 prompt](CYCLE-001-IMPLEMENTER-PROMPT.md); Codex independently reviews.

## Approved direction and refined intent

Decision VC-02, December 16, 2026. Josh approved proceeding with the recommendation to prove the approach on one audited Butterchurn preset, refined by the behavior of an ordinary data-driven EEG display. This entry defines that bounded work; no application changes or runtime proof have been completed by writing it.

The requirement is **truthful dependence on the input**, not a prescribed freeze/gap/flat-line animation design. Josh's EEG examples explain that distinction; they are not a requested waveform-style redesign of Butterchurn.

- Constant or nearly constant samples are still arriving data. The timeline may progress; small variations should produce bounded small changes under the declared mapping and scale, not dramatic motion invented by random effects, normalization or image feedback.
- Larger changes may produce larger effects through documented, repeatable mappings. Combining signals/features/events and expressive preset transformations is allowed.
- A headset removed from the scalp may still deliver noisy samples. Noisy received input differs from missing input. Do not suppress measured variability merely because the user removed the headset, infer contact quality from the image, or declare the signal biologically meaningful. Muse contact validation remains open.
- With missing samples there is no new measured value to transform. Do not fabricate new signal effects, interpolate across an unexplained gap as though measured, synthesize zero/constant EEG, or keep advancing feedback from stale buffers. The panel can remain visible. Timeline/status/layout activity may continue if it does not imply new signal evidence.
- Muting or eliminating uncontrolled random influences is required. Making decorative randomness replayable with a seed alone does not meet the purpose.

[VC-01](VISUALIZATION-CONTRACT.md) retains the requirements for source/event lineage, replayable state and meaningful data influence. VC-02 corrects earlier shorthand that all rendering, scrolling or the timeline must stop whenever sample delivery stops. DOE-96's current freeze behavior is one implemented inactivity policy, not the required final presentation for every visualizer.

## Scope and starting candidate

Prove one source-to-preset path before changing the catalog. Initial candidate: **_Mig_085**, which has two base-enabled time-waveform custom waves and a bass/bass_att-driven movement accumulator. Its explicit accumulation is useful to test whether a seemingly simple mapping can advance wildly on low-level input. Selection is provisional until its effective equations, shaders and engine dependencies are audited; it is not assumed compliant. If unsuitable, document why and select one simpler alternative rather than expanding the experiment to all 100 presets.

The proof must answer two separate questions:

1. Can we make that path respond predictably to samples/events, including near-constant input, silence in delivery and true noisy data?
2. Can we reconstruct the state and explain the contributing inputs for an interesting observed change?

Keep experimental work isolated under `experiments/` with synthetic fixtures and explicit activation/rollback. Do not silently promote a new engine into the dashboard. The pinned production transport, raw recordings, marker history, replay ownership, scientific panes and prior DOE-96 fixes must survive unchanged unless a separately documented implementation specifically requires a narrow adjustment.

## VC-04 addition — upgrade and configurable sandbox feasibility

Josh explicitly requires each supported preset to act as a new sandbox for authored data interpretations. The investigation must test controllability of the preset's functional transformations, not just whether the stock preset reacts to the usual audio-style inputs. Shared data/feature processing is allowed; a mandatory fixed interpretation for every preset is not.

### Required engine/control comparison

| Candidate route | Evidence required before choosing it |
| --- | --- |
| Adapt installed Butterchurn 2.6.7 | Identify concrete per-preset control/equation/shader seams, mutable versus read-only internal behavior, required maintained changes, and whether independent mappings can satisfy the complete contract. |
| Upgrade Butterchurn | Identify a compatible release or exact revision and dependency/preset-format implications. Verify deterministic controls, state clock, meaningful mapping access and multiple-pane isolation. Upstream deterministic/seed code is a lead, not proof of EEG mapping flexibility or a selected upgrade. |
| Replace the engine/path | If neither Butterchurn route offers practical independent mapping sandboxes, compare alternatives against the same control, causality, replay and small/missing-input criteria. No replacement is selected or installed by this plan. |

For each route, distinguish public API, preset authoring, host adaptation and engine-fork changes. Document supported control targets, feasible drivers, known gaps, activation/removal path and maintenance burden. Supplying a different artificial waveform through one fixed audio adapter is not, by itself, proof that the intended controls are usable or that every desired mapping is achievable. Conversely, common raw-input processing does not by itself disqualify an engine.

### Bounded extension after the initial one-preset proof

1. For the initial candidate, inventory usable visual transformations and implement one documented mapping that passes the existing behavior/reconstruction matrix.
2. Demonstrate **two different authored mappings in that same preset**, changing a real data/feature-to-property rule while keeping its useful visual machinery. Record the mapping change as a replayable configuration/event. These are controlled experiments, not invented EEG-band capabilities of stock audio buckets.
3. Audit **one second, structurally different preset** with different useful control targets. Demonstrate that it can use a distinct data interpretation and that changing its mapping does not silently alter the first preset's mapping/state. Reuse shared EEG features where appropriate; do not force a common interpretation.
4. Require positive input-influence controls, repeated-history reconstruction and bounded small/missing-input behavior for those paths. Record unreachable/unsupported controls explicitly. A freeze, a static picture, a seed-only replay or replacing all preset behavior with the same generic drawing does not pass.
5. Produce a keep/adapt/upgrade/replace recommendation from the evidence. Defer expanding support to the remaining catalog until the engine/control approach is established; each supported sandbox still needs its own mapping/provenance definition.

The two-preset check is a bounded capability check, not a new promise to complete all 100 presets. Mapping editor UI, production migration and whole-catalog conversion are not implemented by these experiments. The direction is approved; actual installation/dependency/runtime actions remain subject to the repository's existing authorization boundaries.

## Research aid when choosing connections

Use [MAPPING-METHODOLOGY-RESEARCH.md](MAPPING-METHODOLOGY-RESEARCH.md) for proposed driver/control recipes and the connection worksheet. It separates existing feature calculations from unimplemented preset bindings and documents baseline/denominator, artifact and correlation pitfalls. Start with auditable drivers and positive controls; no recommendation in that guide overrides VC-01 through VC-04, the proof bounds or actual preset control availability.

## Implementation/research sequence

### 1. Audit effective dependencies

Trace the candidate's actual waveform, feature, frame/vertex, shader and feedback paths. Identify overwritten values, persistent state, normalization at low amplitude, time/frame uses, random calls/noise textures and transitions. Enumerate each visual property we will retain, its driver and all state required to reconstruct it.

Classify each dependency as data-derived, explicit event, necessary deterministic presentation, or uncontrolled/decorative influence. Do not let a logged timer tick or seeded texture masquerade as EEG influence. Decide which paths can be muted, bounded, removed or replaced without destroying the intended interpretation.

The audit must also state the candidate preset’s intended exploratory interpretation: which measured characteristic it emphasizes and which properties express that emphasis. A shared byte/audio-feature input alone does not make every stock visual effect a meaningful EEG interpretation. See VC-03 in [the contract](VISUALIZATION-CONTRACT.md).

### 2. Specify a measurable mapping before implementing the comparison

For every retained output property, document the input source/feature/units and sample window, mapping formula, fixed scale/reference and bounds, reset/warmup behavior and affected visual property. Adaptive normalization must not turn arbitrarily tiny fluctuations into full-strength effects. A fixed scale or bounded reference floor is a candidate, not a preselected implementation.

Define low-variation and larger-variation synthetic inputs plus expected allowed response ranges before comparing outputs. Choose property/state measures separately from pixel-motion measures: a scrolling timeline must not be counted as signal-generated activity. Define tolerances and the rendering environment before acceptance; do not tune a pass threshold to hide an unexplained observed effect.

Before running comparisons, specify these four parts of the proof contract:

- **State-update clock:** Choose sample indices, fixed source-time windows or explicit source/event positions as the basis for signal-state updates. Define window boundaries, ordering and how each update consumes or references input. Rendering the same input again must not advance signal accumulators or image feedback merely because another render tick occurred. Declare how gaps are detected from source timestamps, explicit events or an arrival timeout, including detection delay; distinguish source time from host arrival time and keep presentation-only updates separate. Define reset/continuity and catch-up behavior so resuming after a gap cannot integrate missing time as measured data. This is an experimental contract, not a change to DOE-96's default policy.
- **Sensitivity and resolution:** Include adapter detrending, byte quantization, clipping, channel mixing and downstream normalization in the effective mapping audit. Fix the scale and configuration for each comparison. Test perturbations below and above the effective input resolution, and report where information is removed. Sub-resolution changes may legitimately yield no output change; at least one above-resolution controlled change in a retained driver must produce a predeclared measurable response in its target property. A frozen output or disconnected mapping must fail that positive control. Butterchurn's bass/bass_att quantities remain engine features, not canonical EEG bands.
- **Cumulative bounds:** Declare the observation duration, warmup interval and checkpoints before measuring. Bound both immediate changes and accumulated displacement/drift or feedback amplification over that duration under constant and low-variation inputs. A small per-update increment alone is insufficient. State any clamp, decay or reset rule and its source-time basis; repeat the same-duration trial at different render cadences. A finite trial proves only its stated horizon; any claim of longer-term boundedness needs an accompanying argument about the update rule.
- **Reconstruction record:** Define a versioned, machine-readable synthetic trace and a minimal replay command. Record fixture identity and generation parameters, source/channel and sample ranges, source/event positions and ordering, feature values and units/windows, mapping/preset/engine versions, configuration, declared initial/reset state, and the affected output properties. Include relevant prior state or a complete deterministic replay path from initialization; if retained image feedback matters, include enough initialization/history or checkpoint data to reconstruct it. Define numerical/property tolerances separately from image tolerances and record the rendering environment. The trace is a proof artifact, not a proposed production database or per-pixel logging system.

### 3. Evaluate the smallest controllable engine path

Use the installed engine where feasible; identify any adaptation needed. Upstream revision `fbac2f6bab62fd9c6a50ebbeb29359c5eb05903e` offers deterministic/test initialization and seeds, but is only a feasibility lead. Its global RNG changes, multiple-pane isolation, preset format, timing and compatibility require evaluation. A seed is supporting execution control, not proof of acceptable semantics.

Dependency replacement/installation is not implied by writing this plan. First identify a concrete compatible pinned approach and its impact. Do not patch the ignored node_modules installation as the deliverable or upgrade the default runtime during an exploratory trial. Any actual dependency install, hardware access or deployment must remain within the repository's explicit authorization boundaries.

### 4. Run controlled synthetic comparisons

Replay the same synthetic input/event history from a clean declared state; compare mapping state and supported image/property measurements. Then change only the relevant data or event and verify the documented property responds. Compare different batch partitions, render cadences and a second concurrent pane to detect scheduling or shared-RNG coupling.

Compare checkpoints at matching source/event positions, not equal render-frame numbers or wall-clock delays. Exercise the above-resolution positive control and the full declared cumulative-bound duration. Reconstruct one selected transformation from the saved synthetic trace and declared initial state in a fresh run; compare the resulting features, state and output properties against their predeclared tolerances. A prose explanation alone does not satisfy reconstruction.

No private EEG is needed for the initial proof. Later saved-recording use must preserve private originals and remain separate from physical acceptance.

### 5. Produce a concrete feasibility result

Deliver an audited dependency/mapping table, minimal reproducible synthetic run, output measurements with defined tolerances, and an example showing the cause of one interesting visual transformation. State whether the candidate passes, fails or is inconclusive and why. Recommend retaining/adapting Butterchurn, limiting supported presets or replacing the path based on this evidence; do not promise all presets qualify.

Include the machine-readable synthetic trace, fixture/configuration identifiers, exact replay command, observation horizon, positive-control result and fresh-run reconstruction comparison. Report state/property agreement separately from image agreement, and identify any unsupported environment or duration. All these deliverables remain unimplemented until actual evidence is collected.

## Behavior matrix — verification remains open

| Case | What the proof must establish |
| --- | --- |
| No samples from start | No signal-generated effects; truthful waiting/unavailable status. No fake zero EEG. |
| Constant valid readings | Data is accepted and sample/event time can advance. No decorative evolution or arbitrary dramatic fluctuation. Any sample-driven warmup/settling is deterministic and bounded. |
| Tiny variations at fixed scale | Below- and above-resolution perturbations are distinguished. Resolvable small input/feature changes stay within immediate and cumulative small-response bounds over the declared duration. No AGC/noise/feedback amplification into wild movement. |
| Larger controlled changes | An above-resolution positive control produces a predeclared measurable, bounded response in its documented target property. A frozen or disconnected mapping fails. |
| Explicit configuration/preset event | Changes trace to the event and its configuration, not an invented EEG change. |
| Delivered noisy samples | Output follows the measured noisy input under the same bounds; it is not mistaken for missing input or proof of contact quality. |
| Missing interval | No new signal effects from absent data or stale buffers. Document gap detection and its delay; repeated renders of unchanged buffers do not advance signal state. Presentation may show retained history, a gap or unavailable state without implying measured zeros. Exact design remains open. |
| Resume after gap | A documented reset/continuity policy; no stale-buffer burst or unexplained jump. |
| Same history restarted | A fresh run reconstructs a selected transformation from the saved synthetic trace and declared initial state, with features/state/properties and supported images compared within their separate predeclared tolerances. |
| Changed batches/FPS or another pane | No unexplained change in source-timeline state or output beyond declared rendering tolerance; no cross-pane random/state leakage. |

For nonlinear/combined mappings, define the response in terms of the actual documented feature and event inputs. Do not assume that similar current voltages imply identical spectral/history features. Conversely, mere traceability of an amplifying formula does not satisfy the explicit low-variation/low-response requirement.

## Acceptance and tracking

VC-04 extends the acceptance decision: independent per-preset authoring and the retain/adapt/upgrade/replace comparison below must be demonstrated before declaring the engine suitable.


- [x] Record the approved one-preset direction and the small/constant/noisy/missing distinction.
- [ ] Select and audit the effective candidate path and all retained effects.
- [ ] Specify input/feature-to-property mappings, source-time update semantics and gap detection, effective resolution and positive control, immediate/cumulative bounds and observation duration, warmup/gap/reset policy and replay tolerances.
- [ ] Implement an isolated minimal proof without unapproved runtime/dependency changes.
- [ ] Exercise the behavior matrix and record actual numerical/visual evidence separately from unsupported claims.
- [ ] Produce the versioned machine-readable synthetic trace and replay command; demonstrate fresh-run reconstruction of an interesting transformation within declared state/property and image tolerances.
- [ ] Compare installed-engine adaptation, a concrete compatible pinned upgrade and replacement against mapping/control and reproducibility requirements.
- [ ] Demonstrate two different mappings in the initial preset and a distinct mapping in one second preset, with no cross-preset state/configuration leakage.
- [ ] Recommend the engine/control route and next concrete full-implementation slice under UD-03; the proof does not decide whether to abandon the already-approved product goal.

[DOE-102](https://linear.app/doesitscript/issue/DOE-102/research-visualizer-repeatability-randomtime-effects-seed-support-and) owns the open feasibility/repeatability and per-plugin research. [DOE-104](https://linear.app/doesitscript/issue/DOE-104/document-eeg-to-butterchurn-mappings-and-preset-interpretation) owns this discovery/plan packet. [DOE-103](https://linear.app/doesitscript/issue/DOE-103/validate-visualizer-inactivity-with-a-physical-muse-headband) remains the separate physical inactivity validation task. No issue is closed by this plan.

## References and interpretation

Josh supplied these references as explanatory context, not implementation prescriptions:

- [VA quantitative EEG presentation](https://www.epilepsy.va.gov/Library/Sackellares.pdf): conventional channel displays use amplitude versus time; quantitative methods transform the signal into other numerical descriptions.
- [OpenBCI EEG setup](https://docs.openbci.com/GettingStarted/Biosensing-Setups/EEGSetup/): electrode setup/reference and noise-control context. This is not evidence that Muse contact quality has been validated, nor a requirement to reproduce OpenBCI's UI.

Missing-data behavior and low-input response above are Josh's product requirements. No medical inference or hardware acceptance is drawn from the references. Source retrieval and documentation checks do not establish that the proposed proof passes.
