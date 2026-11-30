---
document_type: design-review-feedback-log
workflow: human-relayed-codex-antigravity
reviewer: Codex (OpenAI)
revision_author: Antigravity
created_at: 2026-11-30T11:08:06-06:00
timezone: America/Chicago
---

# Visualization design feedback and review loop

## Standing instructions for both AIs

The user requested this persistent, human-relayed loop on November 30, 2026:
Codex reviews the visualization design; Antigravity implements the recommended
**changes to the plan and specifications**; the user carries a return prompt to
Codex; Codex checks the actual changes and appends further feedback here. Repeat
until the design is ready for implementation.

**Current authority: design refinement only.** Do not implement the product,
change application code or dependency manifests, install packages, access the
headband, restart services, migrate databases, commit, or push as part of this
loop. Research through read-only upstream sources is permitted. If an isolated
executable experiment is necessary to resolve a design decision, describe its
exact scope and obtain authorization before creating/running it. Do not confuse
implementing feedback in documentation with implementing the application.

### Ownership and history

- Codex owns this file. Append each review as a **new timestamped section**;
  preserve previous entries, decisions, evidence, and prompts. Do not rewrite old
  findings to make them appear resolved. Later entries may explicitly supersede
  an earlier recommendation with reasons.
- Use America/Chicago timestamps including the UTC offset, for example
  `2026-11-30T11:08:06-06:00`, plus an increasing cycle number.
- Antigravity owns the plan/specification revisions and an append-only response
  log, `ANTIGRAVITY-DESIGN-RESPONSES.md`, beside this file. Create that response
  file during the first revision pass. Each response section identifies the
  exact Codex cycle and feedback IDs it addresses.
- Antigravity must not edit this feedback log, close Codex findings, or declare
  evaluator sign-off. Codex assigns reviewed dispositions after inspecting the
  actual files. Antigravity may disagree with a recommendation using evidence
  and a concrete alternative; agreement without a change is insufficient.
- Findings retain their IDs across cycles. New findings receive new IDs. Every
  Codex review includes a disposition for all previously open findings, including
  unresolved items not changed in that cycle.
- Review the current working tree. Existing uncommitted edits are part of the
  review baseline and must be preserved; do not reset or replace them wholesale.
- This is a manual copy-and-paste loop. No watchers, automatic agent sessions,
  messages to other people, or orchestration infrastructure are required.

### Scope and authority of the discussion history

Read [MuseBoard AGENTS.md](../../AGENTS.md) and its required project guidance.
Read the [implementation plan](IMPLEMENTATION-PLAN.md),
[master property/type specification](SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md),
[first-pass specification index](first_pass_visualizations/README.md) and all six
linked specifications, [research index](research_comparison/README.md), and
[deferred exploration plan](DEFERRED-EXPLORATION-PLAN.md).

The three Markdown exports under `discussion/` are progressive conversations
with substantial repeated history. Trace the later clarifications rather than
treating every early suggestion or AI recommendation as a final user decision.
The late objective is minimal necessary mathematical adaptation into an existing
visualization ecosystem, supporting exploration and hypothesis formation.
Custom artistic mappings and neurological conclusions are not prerequisites.
Preserve the other discussion topics as reference; do not expand the first pass
into every research direction mentioned there.

The six initial visualizations are the first delivery roster, not an architectural
limit. Preserve that roster while improving the underlying extension boundaries.
Retain the modular React/FastAPI application and existing capture formats. Keep
external workbenches, downloadable third-party runtime plugins, additional sensor
acquisition, and a full visual pipeline editor deferred unless the user changes
scope. Small interfaces and registries are sufficient; avoid a speculative
general-purpose plugin platform.

### Required Antigravity handoff

After each revision pass, append a response section containing:

1. Timestamp, cycle, and exact Codex feedback section addressed.
2. Changed file paths and relevant sections; separate your changes from the
   pre-existing working-tree changes.
3. One row per open feedback ID: `addressed`, `partially_addressed`,
   `disputed_with_evidence`, or `blocked`; link the actual revised sections,
   explain the decision, and state remaining gaps. These are author responses,
   not Codex acceptance decisions.
4. Source-backed decisions with upstream release/revision, URLs and inspection
   date where applicable. Separate observed source behavior from assumptions.
5. Checks actually run, outputs/results, and checks not run with reasons. Planned
   future tests must remain unchecked. Documentation review is not runtime proof.
6. Any user decision needed, plus your recommended default and its tradeoff.
7. A concise summary of remaining design risks.

**End your chat response with a fenced, ready-to-copy prompt for Codex.** Fill
in all brackets in the template below; retain instructions to append feedback
and return the next Antigravity prompt. Include the actual change summary in the
prompt so the user does not have to assemble it from other messages.

```text
Continue the MuseBoard visualization design review loop in
/Users/joshc/develop/museboard/docs/visualize-discussion.

Read DESIGN-REVIEW-FEEDBACK.md, including its standing instructions and latest
Codex entry, and my response in ANTIGRAVITY-DESIGN-RESPONSES.md at [exact section].
I addressed Codex cycle [number], feedback IDs [IDs].
Changes: [concise factual summary and changed paths].
Checks: [actual checks/results; explicitly state what was not run].
Open/disputed items: [IDs and reasons, or none claimed by the revision author].
User decisions needed: [details, or none].

Inspect the actual current plans, specifications, and relevant diffs. Verify my
claims independently and check cross-document consistency, source flexibility,
experimentation, multi-instance lifecycle, and preservation of user intent.
Append a new timestamped Codex review section to DESIGN-REVIEW-FEEDBACK.md;
preserve all earlier entries. Carry forward every unresolved finding by ID.
End your answer with a ready-to-copy Antigravity prompt referencing the new
section and listing the next corrections. If no design blockers remain, record
ready_for_user_implementation_approval and provide a closing Antigravity prompt
that waits for explicit user approval. This remains design refinement; do not
implement application code or treat either AI's sign-off as user authorization.
```

### Required Codex review and stopping rule

Re-read current source files and the latest Antigravity response. Check the
implementation plan, contracts, API descriptions, diagrams, individual specs,
research tables, deferred scope, and planned acceptance criteria against each
other. Inspect actual revisions rather than accepting the response log as proof.
When commits do not isolate a cycle, use the changed-section references and
response accounting to identify its changes; do not attribute the entire dirty
working tree to that cycle.

Append a review section with timestamp, cycle, decision, sources/checks,
findings with locations and consequences, a complete disposition matrix for
previously open IDs, and next actions. Use these review decisions:

- `changes_requested`: actionable design gaps remain.
- `awaiting_user_decision`: an identified decision needs the user; continue any
  independent review work and explain the recommended choice.
- `ready_for_user_implementation_approval`: all design blockers have evidence of
  resolution; implementation acceptance tests may still be future work.

Finding dispositions are `open`, `partially_resolved`, `resolved`, or
`superseded_with_rationale`. Distinguish blocking design uncertainty from
scheduled implementation/hardware validation. Do not demand product tests for
code that this planning loop does not authorize. Conversely, do not call an
unresolved foundational integration assumption implementation-ready merely by
moving its investigation to a late phase. Define a bounded, honest research or
experiment gate when evidence is still required.

End every Codex review with a fenced prompt addressed to Antigravity identifying
the latest section in this file, the open IDs, required revisions and evidence,
and the return-prompt obligation above. At readiness, the closing prompt must
state that the design is ready for the user's implementation decision and that
Antigravity must wait for that approval. User corrections override this workflow
and should be recorded in the next appended section.

## 2026-11-30T11:08:06-06:00 — Cycle 001 — Codex initial design review

**Decision:** `changes_requested`.
**Reviewed state:** current uncommitted plan/specification versions. The initial
review was read-only. This entry records that review and the newly requested
handoff contract; it is not an implementation approval or a runtime assessment.
**Apply:** Antigravity revises the planning packet and its own response log.
**Verify:** trace every ID below into consistent contracts, design decisions,
diagrams and future behavioral acceptance criteria; verify source-specific claims.
**Undo:** revert only this cycle's documentation edits, preserving prior edits.
**Change class:** reversible documentation-only change; no host/runtime mutation.

### Current findings and required revisions

#### F01 — High / blocking — Engine-independent common contract

Location: master specification, `AdaptedSignalFrame`, `CompatibilityPolicy` and
`VisualizationPlugin`; implementation plan Phase 2 and shared compatibility tree.
All renderers currently receive Butterchurn-oriented byte waveforms, stereo
buffers, three-band energies and onset flags. This couples future renderers to
one engine's representation.

Specify an engine-independent signal boundary with declared input capabilities.
Keep engine-specific buffers and driver conversion inside the engine adapter.
Separate common metadata from plugin-specific validated settings. Require a
factory that creates independent instances, stable plugin/API/config versions,
and a clear extension example showing what files change for another renderer.
Do not force raw/scientific views through quantized creative-engine data.

#### F02 — High / blocking — Typed outputs and correct difference semantics

Location: master `SignalFrame`; scientific PSD, spectrogram and dual-delta specs.
The current single-spectrum, fixed-µV frame does not identify per-channel spectra
or distinguish raw waveforms, nonnegative PSD, signed spectral differences, and
relational outputs. In general `PSD(B - A) != PSD(B) - PSD(A)`.

Define explicit output types, units, channel identities, valid shapes, frequency
coordinates, window/hop metadata and derivation provenance. Give waveform
residual and spectral difference separate output identities. Define signed
heatmap scaling; ordinary `log10(power)` cannot accept negative differences.
Specify incompatible-input rejection and zero/flat/insufficient-data behavior
for ratios, entropy, correlation and coherence; never serialize NaN/Infinity as
valid data. The initial supported types may be small with an explicit extension
path; no obligation to acquire every future sensor now.

#### F03 — High / blocking — Multi-input bindings and playback ownership

Location: `InputAritySpec`, `update(frame)`, stream-manager sharing rule, replay
routes, and dual-input comparison specification.
Multiple declared slots currently feed a single-frame update contract. Recording
identity, playback instance identity and processing output identity are not
clearly distinguished.

Define each slot's source-instance/output/channel binding and compatible types.
Specify delivery/alignment for two inputs, readiness, unequal lengths, rates,
gaps and end/loop behavior. Permit independent replay instances of one capture
and intentional linked playback groups. Define who owns play/pause/seek, sharing
keys, subscription reference counts, dependent derived-source lifetime and
cleanup. Parameterized deltas need collision-safe identity including bindings,
alignment and processing configuration, not merely two capture IDs. Preserve
shared acquisition and avoid one pane's close/seek affecting unrelated panes.

#### F04 — High / blocking — Extensible reusable transformations

Location: `sources.py`, `spectral_stream.py`, shared fan-out claims and deferred
plugin ecosystem language.
Named live/replay/delta classes alone do not define how another experiment can
be added without expanding central branching logic.

Specify a minimal source-adapter and transformation registration contract:
typed inputs/outputs, validated parameters, versions, state/reset, cancellation,
error reporting and cleanup. Derived outputs must be independently selectable
and reusable by compatible renderers. Share results by matching input instances
and processing configuration, including channel selection/mix, window, hop,
detrend and algorithm version. Explain where sharing stops. Preserve independent
experiments without building a visual graph editor or distributed service.

#### F05 — High / blocking — Many panes, lifecycle and fault isolation

Location: plugin lifecycle, instance manager, acquisition callback, Phase 4
WebGL cap and multi-pane acceptance criteria.
The design lacks behavior for hidden panes, resource exhaustion, reconfiguration,
asynchronous creation/close races, and renderer failure.

Separate unlimited-by-design registered visualizations/saved pane configurations
from hardware-limited active rendering. Define configurable/measured resource
budgets, visible degradation/paused states, rendering cadence, visibility-based
suspension, context loss/recovery, source-switch reset and idempotent disposal.
Specify that acquisition hooks only enqueue bounded work, cannot propagate
visualization exceptions, and never run expensive DSP inline. A bounded queue
alone does not prove event-loop isolation. Record transport/queue loss distinctly
from source gaps so dropped visualization samples are never silently joined in
DSP windows. Define tests for initialization cancellation and failing plugins.

#### F06 — High / blocking — Resolve Butterchurn input assumptions early

Location: master Phase 0 inventory; implementation plan Phase 4; Butterchurn
research/spec documents.
Upstream inspected during the preceding review exposes
`render({ audioLevels, elapsedTime })` for external time-domain byte arrays.
That path still calls internal FFT and `AudioLevels.updateAudioLevels`; it is
not a public injection point for arbitrary backend PSD or fixed band scalars.
Inspected `AudioProcessor` allocates 1,024 input samples and downsamples stereo
waveforms to 512; `AudioLevels` retains audio-frequency band assumptions and
running normalization. Several current inventory and bypass claims conflict
with that source behavior.

Recheck a selected release or immutable revision and record its exact API,
buffer shapes, scaling, timing and unavoidable internal behavior. Compare direct
waveform injection, a genuinely small supported adapter if available, and the
proposed AudioWorklet fallback. Do not assume a fork/worklet is required, or that
direct waveform input bypasses AGC. Keep no-major-rewrite policy. Put this
decision before shared-contract freeze. Separate source findings from runtime
claims; propose a bounded experiment gate if runtime evidence is needed under
separate authorization. Do not claim calibrated backend spectral injection unless
the selected integration actually supports it.

#### F07 — High / blocking — Save and restore experiments as a first-pass feature

Location: implementation plan persistence section and workspace/pane design.
Optional SQLite-or-JSON storage is not a decision-complete reproducible workflow.

Choose a storage boundary with rationale. Specify versioned workspace and pane
configuration, source bindings, playback-group relationships, transformation
versions/parameters, renderer/preset identity and settings, supported seed/state
controls, and capture/marker revision references. Cover duplicate-and-vary,
save/reopen, unsupported versions, missing/deleted recordings and removed plugins
with recoverable placeholders. Save configuration/provenance separately from
personal raw recordings. Define save/load API or local persistence operations
consistently with the chosen owner and removal/disable behavior.

#### F08 — High / blocking — Clock, gap and replay reproducibility semantics

Location: master timing inventory; replay/source states; sync anchors;
scientific plots and reproducibility claims.
Sample timestamp, capture-relative host elapsed time, source sequence and replay
position serve different purposes. A seed plus timestamp does not establish
bit-exact rendering. Blink alignment alone does not establish shared-clock
physiological phase relationships between independent trials.

Preserve those clock domains and define their mappings, provenance, loop epochs,
render stepping, pause, seek, discontinuity resets and warmup. Keep original gap
durations and host-arrival evidence where available. Specify alignment validity
and gate unsupported phase/coherence claims rather than only adding a caveat.
Distinguish repeatable numerical results, supported equivalent visual playback,
and unsupported cross-GPU pixel identity. Define rounding/quantization tolerances:
4x waveform amplitude yields 16x power for otherwise identical unclipped inputs;
8-bit mapping cannot promise exact amplitude ratios for arbitrary values.

#### F09 — Medium / blocking decision — Reconcile progressive user scope

Location: latest `Branch · Branch` conversation ending at 05:47:31; current
policy controls, master inventory, research tables and deferred plan.
The late discussion defers dynamic normalization and extra smoothing, whereas
the current plan builds user toggles immediately and simultaneously permits
unavoidable stock-engine normalization.

Trace the relevant user decisions, including any newer decisions available in
the working packet. Distinguish deferred custom processing, unavoidable disclosed
engine behavior and explicitly approved first-pass controls. Recommend the
smallest consistent scope. If the available record cannot settle a material
choice, mark it as a specific user decision with a recommended default; do not
invent authorization. UI must report effective capabilities and behavior, not
show an ineffective OFF toggle while the engine still normalizes internally.

#### F10 — High / blocking — Consistent plan and architectural acceptance gates

Location: implementation phases, all six first-pass specifications, compatibility
tables, research readiness claims and deferred plan.
Revise these together so the final plan specifies the same types, APIs, owners,
supported mappings and limits throughout. Include architecture/data-flow and
lifecycle/ownership diagrams relevant to the revised design, plus Apply/Verify/
Undo, assumptions, sequencing and remaining research gates. Preserve the six
visualization outcomes; phase ordering may change without silently deleting them.

Add future behavioral acceptance scenarios covering:

- Another fixture source and minimal renderer added through documented extension
  points without changing workspace orchestration.
- Two instances of one engine with independent presets/settings and independent
  replay of the same capture; intentional linked playback also works.
- A compatible pane switched among live, replay and derived outputs with clean
  resets; incompatible inputs produce an explicit reason.
- Identical processing shared once, distinct processing isolated, and one
  consumer closing without destroying resources still used by another.
- Pane duplication, save/reopen, missing source/plugin recovery and version handling.
- Waveform-residual PSD distinguished from signed PSD difference, with correct
  units, gaps, invalid-value handling and signed display policy.
- Hidden/resource-limited panes, context loss, failed initialization and plugin
  exceptions handled without interrupting acquisition or recording.

These are planned implementation tests, not tests to mark passed during this
documentation loop. Remove overclaims such as guaranteed O(1) capture seek,
universal exact 4x quantized ratios, or bit-for-bit GPU replay unless justified
by the actual algorithm and evidence.

### Cycle 001 disposition matrix

| ID | Codex disposition | Required evidence for next review |
| --- | --- | --- |
| F01 | open | Neutral contracts, factory/descriptor and extension example |
| F02 | open | Typed per-channel outputs and correct signed/residual semantics |
| F03 | open | Binding, clock/alignment and playback/resource ownership contracts |
| F04 | open | Minimal reusable source/transform contracts and computation-sharing keys |
| F05 | open | Lifecycle/resource/failure policy with corresponding acceptance scenarios |
| F06 | open | Release/revision-backed input audit and an honest integration decision/gate |
| F07 | open | Chosen persistence owner, versioned saved state and recovery workflow |
| F08 | open | Explicit clock/reset/gap rules and bounded reproducibility guarantees |
| F09 | open | User-decision trace and reconciled first-pass processing scope |
| F10 | open | Consistent packet, diagrams, phase sequencing and future test criteria |

### Sources and limits for Cycle 001

- Discussion exports under `discussion/`, the implementation/master/deferred
  documents, all six first-pass specs and their index, and supporting
  `research_comparison/` documents were consulted in the preceding review.
- Relevant first-party inspection included `backend/acquisition/service.py`,
  `backend/acquisition/protocol.py`, `backend/capture/samples.py`,
  `backend/capture/store.py`, `backend/capture/writer.py`,
  `backend/analysis/spectral.py`, package manifests and MuseBoard guidance.
- The implementation plan and draft type contract were re-read while writing
  this entry. Initial working tree: nine modified files in this packet.
- Upstream source findings below were collected in the preceding review, not
  re-fetched for this documentation handoff; master-branch URLs are mutable and
  must be replaced/supplemented by immutable revision evidence in F06:
  [Butterchurn renderer](https://github.com/jberg/butterchurn/blob/master/src/rendering/renderer.js),
  [audio processor](https://github.com/jberg/butterchurn/blob/master/src/audio/audioProcessor.js),
  [audio levels](https://github.com/jberg/butterchurn/blob/master/src/audio/audioLevels.js).
- Context7 supplied Butterchurn direct-input and Dockview lifecycle references;
  Firecrawl supplied the upstream source. Dockview's
  [visibility example](https://github.com/dockview/dockview/blob/master/packages/docs/docs/core/panels/rendering.mdx)
  supports visibility-based rendering policies, not a measured target-device
  capacity guarantee.
- No application tests, builds, installation, capture-data reads or hardware
  checks were performed for this initial design review/handoff. No product
  implementation or clinical/physiological acceptance is claimed.

### Next action and prompt for Antigravity

Address F01–F10 in the documentation, challenge recommendations where the source
evidence warrants it, and return the required response accounting and Codex
prompt. Do not begin product implementation.

```text
Work in /Users/joshc/develop/museboard. Continue the visualization plan-refinement
loop. Read docs/visualize-discussion/DESIGN-REVIEW-FEEDBACK.md in full, including
its standing instructions and Cycle 001 dated 2026-11-30T11:08:06-06:00.
Follow MuseBoard AGENTS.md and required guidance. Review the progressive
discussion exports for user intent and the current planning packet for context.

Implement the documentation corrections for F01–F10 across IMPLEMENTATION-PLAN.md,
SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md, all affected first-pass visualization
specs/index, and affected research/deferred documents. Preserve pre-existing
edits, the six visualization outcomes and the no-major-upstream-rewrite policy.
Keep source/transform/renderer boundaries small, typed, replaceable and suited
to many independent experiments. Verify upstream assumptions at an identified
release/revision; document unresolved decisions honestly.

This authorizes design/documentation refinement only, not application code,
dependency changes, installation, hardware, service restarts, database migration,
commits or pushes. Leave Codex's feedback log unchanged. Append your timestamped
response to docs/visualize-discussion/ANTIGRAVITY-DESIGN-RESPONSES.md with per-ID
dispositions, changed sections, source evidence, actual checks and remaining gaps.

End your final answer with the filled-in ready-to-copy Codex return prompt from
the feedback file. It must summarize your actual work and ask Codex to inspect
the files, append a new timestamped review, and return the next Antigravity
prompt. Continue this manual loop until ready for explicit user implementation
approval; do not treat your own revision pass as evaluator sign-off.
```

## 2026-11-30T11:33:43-06:00 — Cycle 002 — Codex review of Antigravity Cycle 001 response

**Decision:** `changes_requested`. The neutral signal/renderer architecture is
substantially improved, but the concrete contracts still leave delivery,
resource ownership and replay behavior ambiguous. This is not design sign-off.
**User decision recorded this cycle:** The user explicitly selected
**"Defer custom processing controls (recommended)"** in response to the v1 scope
question. **UD-01a is now accepted:** defer custom adapter-side normalization,
extra smoothing and onset triggers from v1; retain fixed scaling and truthful
read-only disclosure of unavoidable stock Butterchurn processing. Antigravity
must integrate this decision throughout the packet and remove the pending UD-01
approval gate. This decision does not authorize product implementation, package
installation or a runtime spike.

### Reviewed response, baseline and change contract

Reviewed `ANTIGRAVITY-DESIGN-RESPONSES.md`, section
`2026-11-30T11:27:17-06:00 — Response to Cycle 001 (F01–F10)`, against the actual
current master specification, implementation plan, six first-pass specs/index,
and affected research/deferred documents. Author statuses are not acceptance.
Read relevant diffs and first-party capture indexing/timestamp code. Git's
baseline advanced during this review; file-content hashes, rather than dirty
status alone, are the preservation check for this cycle.

**Apply:** append this review only; Antigravity makes the next plan/spec revisions.
**Verify:** current file/source inspection, document links, future-checkbox state,
feedback-prefix integrity, and non-feedback document hashes.
**Undo:** remove only this cycle's appended section if explicitly requested;
preserve Cycle 001 and Antigravity's work.
**Change class:** reversible documentation-only change. No application execution,
dependency installation, headband access, service restart, database access or
Git mutation is authorized or performed by this review.

### Improvements accepted and feedback-ID dispositions

Accepted design improvements include neutral discriminated payloads,
per-channel PSD, separate waveform residual and signed spectral difference,
null/validity rules, generic registries, instance factories, explicit resource
states, saved experiments, and truthful stock-AGC disclosure. Preserve them.

| ID | Codex disposition | Evidence and remaining work |
| --- | --- | --- |
| F01 | resolved | Master §4.2/§4.4 separates neutral payloads, descriptors and factories from Butterchurn-local byte packing. Preserve this boundary; complete host wiring under F04 and lifecycle under F05/F08 below. |
| F02 | partially_resolved | Four payload kinds and signed scaling address the original mathematical conflation. Batched timing/status delivery and channel-mix semantics still require C2-B below. |
| F03 | partially_resolved | Instance/group/output identities and refcounts are useful. Group membership, pairing rules and REST/WS ownership still require C2-C. |
| F04 | partially_resolved | Generic source/transform APIs and sharing keys exist. The UI-to-transform-to-renderer path is not specified end to end; see C2-A. |
| F05 | partially_resolved | Fault states and off-loop DSP are added. GPU residency, actual queue bounds, cancellation and reset interfaces still require C2-D/C2-E. |
| F06 | partially_resolved | Stock FFT/AGC limitation is corrected. This review obtained immutable package metadata and published-code evidence without installation; integrate C2-F, including newly disproved pause/seed assumptions. |
| F07 | partially_resolved | SQLite ownership, saved experiment fields and placeholders are accepted. Specify durable-reference reconstruction, duplication and import/export routes under C2-G. |
| F08 | partially_resolved | Clock domains and phase/coherence gating are improved. Batched coordinates, generation/reset delivery, pairing, speed and engine-specific reproducibility remain under C2-B/C2-C/C2-E/C2-F. |
| F09 | resolved | User explicitly accepted UD-01a in this cycle. No further choice is needed; integrate this binding decision everywhere under F10. |
| F10 | partially_resolved | Phases, diagrams and future behavioral checks improved. Concrete contradictions and source overclaims remain; see C2-H and all associated acceptance criteria below. |

No new feedback IDs are introduced: C2-A through C2-H refine existing findings.
Carry forward all eight partially resolved IDs; do not re-open F01 or F09
without new evidence and an explicit explanation.

### C2-A — Blocking: connect user actions, transformations and renderer slots (F04/F10)

**Locations:** implementation plan §4.2 and API table (lines 114–125, 217–243);
master `SlotFrameBundle`/descriptor (lines 324–392); dual-delta spec lines 5,
41–46. The delta renderer declares only two `time_series` slots, but displays
`PsdSpectrumFrame`, signed deltas and relational metrics that its declared inputs
never deliver. `onFrame(bundle)` has no other derived-output path. Similarly,
the source picker lists active outputs, but the user interaction that creates
a Welch transform when selecting Live EEG for Spectrogram is unspecified.

Specify one small end-to-end composition mechanism: a generic transform form or
declarative input recipes/required-output subscriptions are both viable. Choose
one, identify its owner, and show concrete flows for Live → Spectrogram, two
sources → Dual Delta, and residual → another renderer. Declare every delivered
input/output in the contract. A renderer may request computation through an
explicit host service, but must not make its own API client or recompute shared
DSP privately. Explain how plugin-specific validated settings become editable
without adding a new branch to the shared SettingsDrawer. Do not build a visual
graph editor or scatter engine-specific conditionals through the host.

**Future acceptance:** starting with zero active transforms, those three flows
create/reuse the required processors and typed subscriptions through documented
extension points; a fixture plugin with one custom setting is editable without
changing workspace orchestration.

### C2-B — Blocking: make batching, status and mapping mathematically explicit (F02/F08)

**Locations:** master `FrameTiming` (113–136), `TimeSeriesFrame` (169–181), slot
bundle (324–328); spectrogram input selector (`MEAN_ALL`); delta spec line 27.
`samples[sampleIdx][channelIdx]` is batched, but a single timestamp/sequence/host
elapsed value does not define first-vs-last sample coordinates or preserve
within-batch gaps. `waveform_residual` is said to emit `status: insufficient_data`,
but `TimeSeriesFrame` has no status and the wire-level status/reset envelope is
not defined. A single derived frame also needs an unambiguous output/window
coordinate when its inputs have different clocks.

Choose a bounded batch representation and define coordinates precisely. Either
retain per-sample original coordinates, or specify a justified contiguous-batch
rule with splitting at discontinuities and sufficient start/end/host metadata.
Define transport envelopes for data, status, reset and end events, and their
decoder and slot-state mapping. Explain live host-relative time when recording
is not active. Never invent samples to fill unavailable data.

Define `MEAN_ALL` explicitly: `PSD(mean(channels))` generally differs from
`mean(PSD(channels))`. Put a waveform mix before Welch when the intended source
is mixed EEG; if average channel power is also offered, give it a distinct name
and provenance. Define clipping of signed symlog output above the configured
ceiling. Keep finite-value and shape validation at both boundaries.

**Future acceptance:** batch boundaries do not change numerical/marker timing;
a gap inside an input batch is preserved; warming-up/end events validate; two
opposite-phase channels distinguish waveform-mix PSD from average channel PSD.

### C2-C — Blocking: define the pair coordinator and lease ownership (F03/F08)

**Locations:** implementation plan §4.1–§4.3 (100–136), replay/transform API
(224–243); master `AlignmentMode`/`SlotBinding`; delta spec lines 27–30 and 55.
A linked group is described as sharing one playback instance, yet A-vs-B needs
different captures with coordinated positions. `SlotFrameBundle` is a dictionary,
not a rule for pairing asynchronous samples/windows. Current text allows Live
vs Saved residuals in an example without defining how a live stream joins a
linked replay group. `DELETE` detaches a subscriber but supplies no subscriber
or lease identity; REST ownership and WS ownership may double-count or race.

Specify group clock versus member playback instances, join/unlink/duplicate
semantics, the default for two panes intentionally inspecting one source, and
server-validated clock provenance. Pair inputs by documented source coordinates,
not arrival order or latest-value coincidence. Define offset sign and units,
sub-sample rounding/rejection policy (no hidden resampling), loop/range boundary
policy and bounded skew waiting. Define the comparison meaning for independent
spectral windows, including how a saved baseline is selected and refreshed.
Grouping recordings must never manufacture shared hardware-clock validity.

Choose one lease/refcount owner spanning acquire, REST controls, WS subscribe,
disconnect/reconnect and final release. Define idempotent release and lifetime
of upstream resources used by derived outputs. Keep this contract small.

**Future acceptance:** delayed/reordered arrival does not mispair windows; two
captures can share a group clock without sharing a capture reader; seek affects
only intended members; reconnect/repeated release cannot leak or destroy sibling
consumers; Live-vs-Saved comparisons have a defined tested policy.

### C2-D — Blocking: bound resident GPU resources and queued work (F05)

**Locations:** implementation plan lifecycle diagram (68–77), §4.4 (145–148),
`worker_pool.py` description (172). Suspending RAF retains a WebGL context.
Pausing an LRU pane therefore does not necessarily free a context for Activate;
creating a renderer before checking budget can exceed the limit during init.
Also, `ThreadPoolExecutor(max_workers=2)` limits running threads, not queued
submissions. CPython 3.12.12 uses an unbounded `queue.SimpleQueue` internally.

Define a resident-context/resource lease acquired before canvas/context creation.
Count hidden-but-resident and initializing contexts until genuinely released;
distinguish cheap render suspension from eviction/disposal and explain rebuild
or warmup after eviction. A small resident pool or explicit eviction is enough;
do not require shared-context rendering. Account for plugins with multiple
canvases and failed initialization.

Specify bounded pending admission outside the executor, per-processor ordering
and fairness, overload/drop or coalescing semantics with visible gap/reset
accounting, and rejection of results from obsolete generations. Cancelling an
async waiter must not be described as forcibly terminating running thread work.

**Future acceptance:** repeatedly opening, hiding and activating more panes than
the budget never exceeds resident-context limits; a saturated DSP worker cannot
accumulate unbounded pending jobs, reorder a stateful processor, or publish old
results after seek/close.

### C2-E — Blocking: make lifecycle promises expressible in the interfaces (F05/F08)

**Locations:** master `VisualizationRendererInstance`/descriptor (359–392);
implementation plan lifecycle diagram and reset prose (68, 131, 147, 189).
The plan says both `createInstance` and `mount` receive `AbortSignal`, but only
`mount` declares it. `ResetEvent` is repeatedly required, but no renderer reset
method or typed reset delivery exists. `onInputsChange` alone cannot signal a
seek on unchanged bindings. `loopEpoch` does not identify repeated seeks within
one loop. A multi-slot pane also receives one clock without a clock-owner rule.

Choose either synchronous resource-free construction plus cancellable mount,
or cancellable asynchronous creation, and align signatures with that choice.
Specify reset/reconfiguration generation, reason and ordering across server,
worker completion, WS decoder and renderer; old frames/results cannot cross the
generation boundary. Define pause/seek/loop warmup and the pane render-clock
owner for multiple slots. Define speed conversion once: delivery pace and
recording-time progression must not both multiply an already advanced delta.

**Future acceptance:** close during creation, seek A→B→A, source switch, loop
and delayed old worker results all follow the same explicit lifecycle; a paused
renderer cannot keep advancing through a zero-delta engine call.

### C2-F — Blocking: integrate published-package evidence; fix pause and seed claims (F06/F08)

This cycle resolved several purported installation blockers using read-only HTTP
inspection. **No packages were installed and no upstream code was executed.**

Source evidence collected on 2026-11-30:

- [npm metadata for butterchurn 2.6.7](https://registry.npmjs.org/butterchurn/2.6.7)
  reports `gitHead: d90f271be02969d8f16a3ed6b6960c971da6eff9`, tarball
  `https://registry.npmjs.org/butterchurn/-/butterchurn-2.6.7.tgz`, and integrity
  `sha512-BJiRA8L0L2+84uoG2SSfkp0kclBuN+vQKf217pK7pMlwEO2ZEg3MtO2/o+l8Qpr8Nbejg8tmL1ZHD1jmhiaaqg==`.
- The [published 2.6.7 JavaScript](https://unpkg.com/butterchurn@2.6.7/lib/butterchurn.js)
  and [revision-associated audio processor](https://github.com/jberg/butterchurn/blob/d90f271be02969d8f16a3ed6b6960c971da6eff9/src/audio/audioProcessor.js)
  allocate **1,024 input bytes for each mono/L/R array** and derive 512 stereo
  display samples. A 512-element `.set()` only overwrites a prefix; it does not
  define valid contents for the remaining input. Specify full-length data and
  explicit warmup/silence padding (center byte 128 if padding is chosen).
- [Construction](https://github.com/jberg/butterchurn/blob/d90f271be02969d8f16a3ed6b6960c971da6eff9/src/visualizer.js)
  forwards the context into a conditionally initialized audio processor; null
  context is statically accommodated. This is not a runtime WebGL/browser pass.
  A context-related runtime failure does not by itself prove an AudioWorklet is
  necessary: distinguish creating an AudioContext from feeding an audio node.
- The [published renderer's clock implementation](https://github.com/jberg/butterchurn/blob/d90f271be02969d8f16a3ed6b6960c971da6eff9/src/rendering/renderer.js)
  tests `if (elapsedTime)`, so **zero selects wall-clock fallback**; it also
  advances engine time using an FPS estimate rather than assigning the supplied
  signal timestamp. The current `elapsedTime = 0 when paused` promise is wrong.
  Stop engine stepping while paused; define static redraw separately. Do not
  advertise exact sample-clock control without source/runtime evidence.
- [Noise](https://github.com/jberg/butterchurn/blob/d90f271be02969d8f16a3ed6b6960c971da6eff9/src/noise/noise.js)
  and [preset initialization](https://github.com/jberg/butterchurn/blob/d90f271be02969d8f16a3ed6b6960c971da6eff9/src/equations/presetEquationRunner.js)
  use `Math.random()`. The inspected public factory/render API has no seed
  parameter establishing isolated seeded replay. `supportsSeed: true` in the
  Butterchurn spec (line 38), Restart Seed controls and universal Tier 2 visual
  trajectory promises are unsupported. Report seed/visual-replay capability as
  unsupported or unverified until a small, instance-isolated supported mechanism
  is demonstrated. Do not globally replace `Math.random`, which would couple
  independent panes, and do not fork upstream to rescue the claim.

Record these as source observations, replace mutable-only upstream references
with version/revision evidence, and correct all dependent inventory/control/
reproducibility text. Preserve numerical DSP reproducibility separately from
what a stock creative renderer can promise. Tarball integrity verification,
actual Vite/TypeScript bundling and browser/GPU smoke remain future execution
gates, not completed evidence. The source pin/array audit no longer needs an
installation approval. After the incorrect design claims are fixed, ordinary
runtime smoke may be an opening gate of eventual user-approved implementation;
a separate pre-approval spike is not automatically mandatory.

### C2-G — Blocking: persist logical experiments, not expired runtime handles (F07)

**Locations:** implementation plan §4.5 (152–159), API table (230–236), master
`SlotBinding` (299–305). The save manifest includes runtime stream keys and
playback/group IDs, but the logical-reference-to-fresh-runtime mapping on load
is not specified. Duplicate & Vary gives fresh IDs without explaining which
references are remapped versus deliberately shared. JSON export/import is a
first-pass promise absent from the API table.

Define the saved source/transform/pane graph with stable logical IDs, capture
and marker references, and version/config provenance; reconstruct fresh runtime
leases/keys on load. Specify ID remapping and explicit shared-vs-independent
source behavior on pane/experiment duplication. Validate graphs (missing refs,
cycles, incompatible types/versions) before starting resources. Name export/
import routes or explicitly use the existing manifest GET/POST operations with
documented semantics. Preserve placeholders without attempting invalid work.

**Future acceptance:** save, stop all resources/backend, reopen, and duplicate
the experiment with no stale runtime identifiers and preserved intended sharing.

### C2-H — Blocking: synchronize remaining prose and add semantic checks (F10)

The reported zero-link/unchecked-box checks are useful and were independently
reproduced, but pattern counts do not establish design consistency:

- `research_comparison/music-to-eeg-mapping-and-checklist.md:26–29` still uses
  the old `SignalFrame` shape, describes backend FFT injection for Butterchurn,
  and instructs bypassing internal normalization. Its later checklist says the
  opposite. Correct the table or explicitly label unsupported engine-specific
  mappings; it is not wholly archived just because its execution checklist is
  superseded.
- `research_comparison/README.md:19` still describes bypassing `longAvg`.
- `research_comparison/02-butterchurn.md:24–30` still describes byte-frequency
  input and Analyser dB/smoothing behavior inconsistent with the selected
  internal-FFT path; line 69 calls an unrun Phase 0 verified. Re-audit exact
  exposed symbols/units and label planned checks as planned.
- `IMPLEMENTATION-PLAN.md:130` and the scorecard assert `O(log B)` plus at most
  256 rows for `CaptureStore.block_before()`. Actual `store.py:118–126` filters
  on `start_seconds` and orders by `byte_offset`; the existing secondary index
  is `(capture_id, end_seconds)` (`store.py:40–43`). The claimed query complexity
  does not follow from that index. Also distinguish time-coordinate domains and
  missing/incomplete index tails. Describe current indexed assistance honestly;
  if a stronger seek guarantee is required, plan and test the matching index/
  query/coordinate contract rather than asserting it already exists.
- Marker overlays are required throughout the specs but neither a typed marker
  side-channel nor its mapping through replay/range/offset/revisions is named.
  Reuse existing marker API contracts and specify that path; do not add personal
  signal values to manifests. Complete referenced core type definitions, such
  as `PropertyCompatibilityClass`, if the shown snippets are the coding basis.
- Integrate the now-accepted UD-01a into all specs, tables and gates. Do not ask
  the user to decide it again. Scope reductions or changes to earlier user
  requests must remain explicit.

Add unchecked behavioral criteria for C2-A–C2-G, not just keyword absence.
For deliberately injected renderer failures distinguish handled test errors from
unexpected console/unhandled errors; an unconditional zero-console rule should
not conceal the expected error-path evidence. Recheck diagrams and ownership
tables against the actual signatures. Preserve the six visualization outcomes.

### Current-cycle checks, sources and limits

- Fresh document inspection: **26 Markdown files** enumerated; **0 broken local
  file links**; **0 checked future implementation boxes** outside discussion/
  feedback/response history. This file-existence check does not certify all
  fragment anchors or semantic claims. `git diff --check` exited 0.
- Before appending, the feedback file hash was exactly the author-reported
  `e15c778ccd662222399f00b31df1d1fa1f4420eaec02fffc9e63430b6473d8c7`.
  Its original 25,682-byte prefix was independently rehashed after the decision
  append and still matched. Final preservation checks accompany the handoff.
- A direct structural probe confirmed: descriptor `createInstance` declares no
  AbortSignal, renderer interface declares no reset method, and TimeSeriesFrame
  declares batched samples with neither a status field nor a per-sample or
  first/last batch-coordinate rule. These are design observations, not failing
  product tests.
- Sources checked: current plan/master, all six first-pass specs and index,
  Antigravity response, affected research index/Butterchurn/mapping/scorecard/
  deferred documents, MuseBoard AGENTS, capture store/writer/API source, and
  published/revision-associated upstream sources linked in C2-F.
- [CPython 3.12.12 executor source](https://github.com/python/cpython/blob/v3.12.12/Lib/concurrent/futures/thread.py)
  establishes the unbounded internal pending-work queue;
  [WebGL context-loss documentation](https://developer.mozilla.org/en-US/docs/Web/API/WEBGL_lose_context/loseContext)
  distinguishes destroying graphics resources from merely suspending rendering.
- Verification-before-completion and paired-agent-feedback-artifacts skills were
  consulted. The user-defined single appended feedback log and human-relayed
  prompts remain the artifact authority.
- No npm/pytest/Vitest/Playwright/build, runtime spike, package installation,
  physical timing/contact validation or target-GPU capacity test ran. Those are
  future execution checks. No application implementation is claimed.

### Next Antigravity action and ready-to-copy prompt

```text
Continue the MuseBoard visualization DESIGN-REFINEMENT loop in
/Users/joshc/develop/museboard/docs/visualize-discussion.

Read DESIGN-REVIEW-FEEDBACK.md standing instructions and its new section:
2026-11-30T11:33:43-06:00 — Cycle 002 — Codex review of Antigravity Cycle 001 response.
Read your prior ANTIGRAVITY-DESIGN-RESPONSES.md entry before revising.

Codex decision: changes_requested. F01 is resolved (neutral contracts/factory).
F09 is resolved by an explicit NEW USER DECISION: UD-01a accepted — defer custom
normalization, extra smoothing and onset controls from v1; keep fixed scaling
and honest stock-engine disclosures. Integrate it; do not ask again.

Address remaining F02–F08 and F10 using C2-A–C2-H in that section. Prioritize
end-to-end transform/output wiring, batched timing/status envelopes, pair/group
and lease ownership, resident GPU and pending-DSP bounds, cancellable lifecycle
and typed generation/reset delivery, saved-reference reconstruction, and actual
cross-document consistency. Keep the architecture small and all six outcomes.

Codex obtained butterchurn@2.6.7 metadata, its published JS and immutable-revision
source through read-only HTTP. Incorporate the exact pin/integrity and source
evidence in C2-F: 1024-byte mono/L/R input; elapsedTime:0 falls back to wall clock;
the inspected API does not establish per-instance seed support. Correct pause,
seed, inventory and reproducibility claims. No package installation is needed
to integrate that source audit. Runtime bundling/GPU smoke remains a future
execution gate, not evidence already obtained. Do not globally patch randomness
or fork upstream to satisfy an unsupported promise.

Documentation and read-only research only: no application code, dependency
changes, installation, headband use, service restart, database mutation, commit
or push. Leave Codex's feedback log unchanged. Append a timestamped response
to ANTIGRAVITY-DESIGN-RESPONSES.md with each remaining ID's status, changed
sections, evidence, actual checks and unresolved gaps. Preserve previous entries.

End your answer with the filled-in copy-and-paste Codex return prompt required
by the standing instructions: summarize actual work, ask Codex to inspect the
files, append Cycle 003 feedback and return the next Antigravity prompt. No AI
sign-off authorizes product implementation; that still requires user approval.
```

## 2026-11-30T11:59:38-06:00 — Cycle 003 — Codex review of Antigravity Cycle 002 response

**Decision:** `changes_requested`. Six findings are resolved at the design level;
four remain partially resolved. The outstanding work is a bounded correction to
binding/subscription, lease, epoch and rendering contracts, not another redesign.
No new feedback IDs are introduced and no user decision is needed for this pass.
**Binding user decision retained:** UD-01a remains accepted. Custom adapter-side
normalization, extra smoothing and onset controls remain deferred from v1.

**Response reviewed:** `ANTIGRAVITY-DESIGN-RESPONSES.md`,
`2026-11-30T11:54:24-06:00 — Response to Cycle 002 (F02–F08, F10 via C2-A–C2-H; F01 & F09 Resolved)`.
Reviewed current v0.3 contracts, implementation plan, all six first-pass specs,
their index, updated Butterchurn/mapping/research/scorecard text and relevant
diffs. The author's structural PASS checks are useful, but do not establish
that selections, resource acquisitions and generations connect end to end.

**Apply:** append this review only; Antigravity revises the remaining contracts.
**Verify:** read concrete signatures, trace the scenarios below, check packet
links/unchecked future tests and preserve existing content by hash.
**Undo:** remove only this cycle's appended review if explicitly requested.
**Change class:** reversible documentation-only change; no application, package,
runtime, hardware, database or Git mutation is authorized or performed.

### Dispositions for every original finding

| ID | Codex disposition | Evidence and remaining scope |
| --- | --- | --- |
| F01 | resolved | Neutral signal contracts and renderer-local adapters/factories remain intact. Schema-driven plugin settings now have a concrete descriptor path. |
| F02 | resolved | Master §4.1–§4.3 now defines bounded contiguous batches, per-sample coordinates, wire data/status/reset/end variants, distinct PSD/residual/signed types, explicit mix-versus-power averaging and signed clipping. Remaining epoch/delivery issues are tracked specifically under F03/F04/F08. |
| F03 | partially_resolved | Group clock/member readers, pairing and release concepts improved. Acquisition for direct outputs and retry identity remain incomplete (C3-B); multi-stream epoch ownership is still ambiguous (C3-C). |
| F04 | partially_resolved | Declarative resolver, delivery slots and generic settings are accepted. Selected channels/aggregation are lost at the request boundary, and provider/transform protocol plus sharing-key definitions were removed in the rewrite (C3-A). |
| F05 | resolved | Resident-context leases before mount, suspension versus eviction, bounded admission outside the executor, one in-flight job per processor, synchronous construction/cancellable mount and idempotent disposal address the resource/lifecycle design concerns. Future runtime/load tests remain required; epoch correctness is retained under F08. |
| F06 | resolved | Published 2.6.7 source pin/integrity, 1,024-byte buffers, 128 padding, null-context distinction, pause stopping render(), and supportsSeed:false are accurately reflected. Phase 0 is honestly an opening runtime gate, not a reported pass. |
| F07 | resolved | Logical experiment graph, validation before resource allocation, fresh runtime reconstruction, duplicate remapping, placeholders and export/import operations now define the persistence boundary. Future save/stop/reopen tests remain unchecked. |
| F08 | partially_resolved | Per-sample/window coordinates, meaningful pairing policies, approximate stock-engine time and seed limits improved. Independent stream epochs and data-ingestion/render-tick semantics need C3-C/C3-D. |
| F09 | resolved | Accepted UD-01a is integrated into the active plan/specification controls and deferred scope. Do not ask again. |
| F10 | partially_resolved | Most previously identified contradictions and overclaims are corrected. Synchronize the four remaining contract changes and their behavioral checks; do not substitute more keyword-presence probes for the scenario traces below. |

### C3-A — High / blocking: preserve channel bindings and restore extension contracts (F04/F10)

**Locations:** master `UserSlotBinding` (379–387), `StreamSubscriptionRequest`
(389–405), renderer construction/delivery (479–521); plan §4.1 and generic
registry references (§5/§6). The user's binding carries `channelSelection` and
`aggregationKind`, but the resolved direct request contains only stream/output
keys. Transform input bindings also contain only those keys. A renderer receives
neither the original binding nor a declared projected-channel view.

**Counterexample:** `left = live-run.AF7` and `right = live-run.AF8` resolve to
the same live stream/output with different delivery slot names. Nothing in the
request states which channel either slot should consume. Changing AF7 to TP9
may therefore leave an identical subscription and no specified projection/reset.
The same omission can cause Welch requests for different channel sets to share
the wrong computation.

**Required correction:** carry a validated, typed channel/aggregation selection
through direct and transform requests, or define an equally explicit generic
projection service at this boundary. Specify whether delivered frames are
projected or preserve all channels with a separate selection descriptor; a
plugin must never guess a channel by position or parse it from a stream key.
Reflect the selected inputs in mapping info, invalidation and saved logical refs.

Also restore the small backend extension contract removed by the latest rewrite:
the prior plan declared `SourceProvider` (`describe`, validated open parameters,
stream/cancel/close) and `TransformDefinition` (typed input/output schemas,
parameter model, version, processor reset/close). The current plan only names
these protocols in the tree/API/tests; `git diff` explicitly removes their
definitions, the canonical `SharingKey` formula and its sharing-stop rules.
Restore or link a single canonical definition. Include selected channels/mix,
input playback instances/output IDs, window/hop/detrend, alignment/offset,
normalized parameters and algorithm version in computation identity. A cached
`fixed_range_mean` baseline must also distinguish spectral parameters/version,
not only capture/range/marker revision. Keep presentation-only settings out of
shared DSP identity.

**Future behavioral criterion:** bind two channels of the same stream to stereo,
switch only Left, and demonstrate correct channel data and unchanged Right.
Two Welch requests differing only in channel/mix or spectral parameters must
not share incorrectly; identical requests must share. A new fixture source and
transform must use the documented protocol without changing orchestration.

### C3-B — High / blocking: acquire leases for direct subscriptions (F03/F10)

**Locations:** plan §4.3 (128–132), API table (237–253); master direct request
variant (391–396); Raw/Butterchurn/Waveform and cross-pane derived-output specs.
Every WS requires an existing `lease_id`, but the documented acquisition routes
create leases only for replay instances or transforms. There is no acquisition
operation for Raw → Live EEG, or for a new consumer attaching directly to an
already-existing derived output. `GET /sources` lists outputs; it does not
acquire a lease. Reusing another pane's lease would defeat independent lifetime
and the promise that a derived output survives its creator pane closing.

**Required correction:** define one generic direct-output acquisition operation
(or extend a clearly specified existing operation) covering live, replay and
derived outputs. It should acquire a consumer lease on an existing output,
retain dependent resources as needed, validate selection, return the stream's
initial epoch/state, and never create a second hardware owner. Keep acquisition,
retry, WS attachment, grace expiry and idempotent release consistent.

Define the idempotency identity beyond `client_id + pane_id`: a delta pane has
several direct and transform subscriptions. Retrying one acquisition must not
collapse distinct subscriptions or duplicate leases. Specify when several
outputs of one shared transform reuse a pane's resource lease, how multiple WS
attachments affect its lifetime, and how a returned lease is released if the
pane closes before WS attachment completes.

**Future behavioral criterion:** with only live acquisition active, open Raw
without constructing an unnecessary Welch transform. Separately acquire a delta
output in a second pane, close its producing pane, and prove the output stays
alive; release the last consumer and prove visualization resources converge to
zero while acquisition continues. Retry interleaved acquisitions within one
pane without leaks or incorrect lease reuse.

### C3-C — High / blocking: scope epochs across independent and derived streams (F03/F08/F10)

**Locations:** master `ResetEvent` (157–162), `StreamEnvelope` (305–330),
`SlotFrameBundle` (439–444), renderer reset contract; plan §4.2–§4.4 (112,
119–145). A reset generation is described as monotonic per stream/group, while
worker overload separately bumps a processor's `active_generation`. The bundle
has a single generation and its renderer promises only matching-generation
frames. Different upstream streams/processors need not have the same generation.

**Counterexample:** a live input remains epoch 0, an independent replay has
seeked to epoch 3, and their shared derived processor resets to epoch 1 after
overload. A literal numeric equality test cannot combine these valid inputs or
tell which dependency changed. A queue drop after the backend DSP (one slow WS
subscriber) also must not implicitly invalidate healthy subscribers upstream.

**Required correction:** state who owns each epoch and where comparisons apply.
A small per-stream epoch plus a pane-local binding revision, with explicit
dependency-epoch tracking for transforms, is sufficient; another coherent design
is acceptable. Define initial handshake, reset-before-data ordering, dependency
reset propagation and stale worker-result rejection without requiring unrelated
epoch counters to coincide. Connection/stream identity may supply event scope;
do not infer it from an unqualified integer. Specify how one affected slot
invalidates a renderer/binary result while unrelated streams remain usable.

Make envelope decoding agree with the chosen shape: plan line 112 uses
`envelope.generation` for every variant, but the reset variant exposes only
`event.generation`. Normalize explicitly or make the field common. Separate
source/processor loss from subscriber-local display loss and define the scope
of each reset/drop counter.

**Future behavioral criterion:** exercise independent unequal epochs, a seek
on one input, a processor overload, reconnect, and one slow WS subscriber. Reject
obsolete results, accept fresh valid inputs, and preserve healthy sibling panes
without restarting hardware or silently joining missing samples.

### C3-D — Medium / blocking: distinguish ingesting samples from drawing frames (F08/F10)

**Locations:** master `onFrame(bundle, clock)` (479–485), `RenderClockState`
(469–477), plan lifecycle/RAF text and Butterchurn 1,024-sample ring/`maxFps`.
Data arrives in batches of up to 64 samples, while visualization drawing may
run at 15/30/60 FPS. The plan does not define whether `onFrame` is invoked once
per arriving batch or once per render tick with the latest cached bundle.

**Failure to prevent:** appending a cached 64-sample batch on each RAF duplicates
EEG and fills a supposedly four-second ring in a fraction of that time. Calling
the engine only when a full batch arrives can instead reduce it to four draws
per second at 256 Hz. `Math.max(1e-4, deltaRecordingSec)` is not a substitute for
defining what happens between new samples or during stale live input.

**Required correction:** choose one explicit ownership model: separate data and
render callbacks, or once-per-envelope ingestion plus a plugin-local bounded
render loop. Specify how each unique sample is consumed once, how the render
clock advances between batches, what happens during no-new-data intervals,
pause, seek and visibility suspension, and whether a hidden resident pane keeps
ingesting into its bounded ring or resets/warmups on return. Preserve stock
Butterchurn's disclosed approximate timing and avoid another speed multiplier.
Update the extension example so future renderers inherit the same rule.

**Future behavioral criterion:** deliver 256 samples in four 64-sample batches
while advancing 60 render ticks. The ingest ring must contain exactly 256 unique
samples, render cadence may remain smooth, and pause adds neither samples nor
engine steps. Test stale input and hide/show without duplicated samples.

### Current-cycle evidence, limits and next action

- Enumerated **26 Markdown files** and checked **289 relative file links**:
  **0 broken local file targets**. Fragment anchors were not certified.
  Future implementation checkboxes remain unchecked. `git diff --check` exited 0.
- Before this append, feedback hash matched the response exactly:
  `e4cdcb407151c537ecfa4231a322f60408525fc75972a3a393b61b8870830ff7`
  (50,569 bytes). Final prefix/non-feedback-file checks accompany the handoff.
- Structural probes confirmed `UserSlotBinding` has channel selection but both
  subscription variants omit a dedicated selection field; reset has no common
  top-level generation; bundle uses a single generation; current plan omits the
  previous canonical sharing-key and source-provider protocol definitions.
  These observations support the counterexample traces above; keyword counts
  alone are not approval evidence.
- Sources checked: current feedback/response logs; master specification; full
  implementation plan; all six first-pass specs and index; affected research
  index/Butterchurn/mapping/scorecard/deferred text and diffs; MuseBoard AGENTS,
  code standards and technology foundation; paired-agent-feedback-artifacts and
  verification-before-completion skills. Existing immutable Butterchurn audit
  evidence from Cycle 002 was matched against the revised claims; it was not
  re-fetched or executed this cycle.
- No application tests, builds, installation, runtime spike, hardware checks,
  service changes, database reads/migrations or commits/pushes were performed.
  Phase 0 bundling/browser/GPU checks and N13/N14/N17 remain future execution
  gates. They do not justify reopening the corrected static-source findings.

Antigravity should correct only the four remaining contract areas, synchronize
their dependent specs/diagrams/API descriptions, restore the removed protocol
definitions, and add the concrete future scenarios. Preserve the six resolved
findings and avoid another wholesale rewrite that loses established boundaries.

### Next Antigravity prompt

```text
Continue the MuseBoard visualization DESIGN-REFINEMENT loop in
/Users/joshc/develop/museboard/docs/visualize-discussion.

Read DESIGN-REVIEW-FEEDBACK.md standing instructions and its new section:
2026-11-30T11:59:38-06:00 — Cycle 003 — Codex review of Antigravity Cycle 002 response.
Read your previous ANTIGRAVITY-DESIGN-RESPONSES.md entry before editing.

Codex decision: changes_requested. F01, F02, F05, F06, F07 and F09 are resolved
at the design level. Preserve them and accepted UD-01a; do not re-ask the user.
Remaining F03, F04, F08 and F10 need only C3-A–C3-D corrections:
1. Preserve selected channels/aggregation through direct/transform subscription
   resolution; restore the removed provider/transform protocols and canonical
   sharing/cache identity definitions.
2. Add a coherent direct-output lease acquisition path, including live Raw and
   a second pane attaching to an existing derived output; define retry identity
   and multi-output lease/attachment lifetime.
3. Define scoped upstream/processor/subscriber epochs and pane binding revision
   so unequal valid generations can coexist; align reset-envelope decoding and
   prevent a slow subscriber from resetting healthy upstream consumers.
4. Separate unique-sample ingestion from render ticks with explicit clock,
   pause/stale-input/hidden-pane rules; 60 ticks must not duplicate four batches.

Use the locations, counterexamples and future behavioral criteria in Cycle 003.
Update only affected plan/specification/API/diagram sections; no wholesale
rewrite or scope expansion. All six visualization outcomes remain required.

Documentation and read-only research only. Do not implement application code,
change dependencies, install packages, run a runtime spike, access hardware,
restart services, mutate databases, commit or push. Leave Codex's feedback log
unchanged. Append your per-ID response and actual checks/evidence to
ANTIGRAVITY-DESIGN-RESPONSES.md, preserving previous entries.

End with the filled-in copy-and-paste Codex return prompt required by the
standing instructions. Ask Codex to inspect your actual revisions, append
Cycle 004 feedback and provide the next Antigravity prompt. Explicit user
approval is still required before any product implementation or Phase 0 runs.
```
