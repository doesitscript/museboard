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

---

## 2026-11-30T12:17:46-06:00 — Cycle 004 — Codex review of Antigravity Cycle 003 response

**Decision:** `changes_requested`. Eight original findings are resolved at the
design level. F03 and F10 remain partially resolved for **one acquisition/rebind
identity gap** described in C4-A. C3-A, C3-C and C3-D are accepted; the direct
acquisition, multiplexing and cleanup portions of C3-B are also accepted. No
new architecture, visualization outcome or user decision is requested.
**Binding UD-01a retained:** custom adapter normalization, extra smoothing and
onset controls remain deferred from v1. Do not ask the user again.

**Response reviewed:** `ANTIGRAVITY-DESIGN-RESPONSES.md`,
`2026-11-30T12:08:45-06:00 — Response to Cycle 003 (F03, F04, F08, F10 via C3-A–C3-D; F01, F02, F05, F06, F07, F09 Preserved)`.
The current v0.4 files, signatures and scenario paths were inspected directly.
The latest packet commit, `2daaef8` versus `626ef64`, combines several review
cycles; its whole diff is not attributed to this response alone. The working
tree was clean at this review's pre-append snapshot.

**Apply:** append this review only; Antigravity makes the bounded documentation
correction below. **Verify:** inspect request identity and replacement paths,
local links, future checkboxes, diff whitespace and content hashes. **Undo:**
remove only this appended cycle if explicitly requested. **Change class:**
reversible documentation-only work. No product implementation is authorized.

### Dispositions for every original finding

| ID | Codex disposition | Evidence and remaining scope |
| --- | --- | --- |
| F01 | resolved | Engine-independent payloads, renderer-local adapters, synchronous factories and the small registry extension seam remain intact. |
| F02 | resolved | Contiguous batches with per-sample coordinates, distinct spectral/residual payloads, finite/null rules and explicit channel aggregation remain defined. |
| F03 | partially_resolved | Generic direct-output leases, independent consumers of existing derived outputs, multiplexing, grace cleanup and scoped epochs are accepted. Stable subscription IDs still conflate retries with replacement acquisitions (C4-A). |
| F04 | resolved | ChannelProjectionSpec now survives user binding, direct/transform resolution, metadata and saved logical refs. Provider/transform protocols and canonical computation/cache keys are restored. Runtime lease replacement is tracked under F03 rather than reopening this extension contract. |
| F05 | resolved | Resident GPU budgeting, hidden suspension versus eviction, bounded DSP admission, cancellation and isolated disposal remain concrete future implementation requirements. |
| F06 | resolved | The immutable stock Butterchurn pin, full buffers, positive active elapsedTime, paused render suppression and unseeded limitation remain accurately disclosed. Runtime smoke remains future work. |
| F07 | resolved | Logical experiment graphs, validation before allocation, fresh runtime reconstruction, duplicate remapping, import/export and placeholders remain specified. |
| F08 | resolved | Independent per-slot epochs, processor dependency epochs and subscriber-local loss are explicitly scoped. Unique-batch ingest is separate from RAF render, including pause, stale input and hidden-resident behavior. C4-B is a stale field name, not a request to redesign this model. |
| F09 | resolved | Accepted UD-01a remains integrated in active controls and deferred scope. |
| F10 | partially_resolved | C3-A–C3-D contracts and behavioral criteria are substantially synchronized. Carry C4-A into the request/API/examples/tests and correct the isolated C4-B terminology residue. |

### Design assessment against the user's objectives

The packet now provides a small, credible extension structure: sources and
transforms register behind explicit protocols; renderers consume typed delivery
slots; generic settings come from descriptors; engine-specific adaptation stays
local. Live, saved and derived outputs can feed compatible panes, and experiment
manifests reconstruct the graph without retaining dead runtime handles.

The six visualizations remain an initial roster rather than a pane-count limit.
Independent pane instances and duplicate/vary workflows are preserved, with
explicit finite GPU/DSP budgets and suspension/eviction instead of an unlimited
hardware-capacity promise. The remaining C4-A issue directly affects the user's
ability to swap sources and vary an experiment in an already-open pane.

### C4-A — High / blocking: distinguish a retry from a replacement acquisition (F03/F10)

**Locations:** plan §4.3 line 145 and §6 acquisition routes (251–254); master
`StreamSubscriptionRequest.subscriptionId` (418, 427); Dual Delta's fixed
`slot:traceA`, `slot:traceB`, `tx:dual_delta` examples (8–12); Phase 1/2 lease and
binding acceptance criteria. Line numbers describe the pre-review v0.4 files.

The current rule says every acquisition with the same
`(client_id, pane_id, subscription_id)` returns the exact same lease. The examples
make subscription IDs stable slot/transform labels. Neither this rule nor the
API specifies a request revision, payload conflict or replacement operation.
`paneBindingRevision` filters frontend callbacks but is absent from acquisition
identity. `SharingKey` distinguishes computations, but does not resolve which
rule wins when the same retry key is submitted with a different payload.

**Concrete trace:** pane P acquires `slot:traceA` on Live A and receives L1.
The user switches that slot to an existing Replay B, using the same documented
subscription ID. The literal idempotency rule returns L1, still bound to Live A.
Likewise, `tx:welch_psd` with window 256 followed by window 512 can return the old
processor lease despite the changed SharingKey. Release-first could work, but
the packet does not define invalidation of the old retry key or delayed POST
behavior; it must not be left as an implicit exception to "exact same lease."

**Required correction — one small lifecycle contract:**

1. Separate the stable logical subscription/slot identity from the identity of
   a particular resource acquisition. For example, let the host-owned binder
   add an acquisition revision/token when effective backend inputs or transform
   parameters change; retries of that acquisition reuse it. A coherent explicit
   replacement API is also acceptable. Keep token generation in the host so
   plugin authors do not implement their own HTTP/retry protocol.
2. Define identical-key/identical-payload retry behavior, identical-key/changed-
   payload behavior (e.g. a conflict rather than returning an unrelated lease),
   and what happens to a released acquisition key. Specify the selected
   replacement ordering and handling of failed or late acquisitions. A stale
   response must release its own lease without attaching it to the new binding
   or deleting the new binding's lease. Unchanged sibling slots and external
   consumers of the old shared transform retain their independent leases.
3. Distinguish presentation-only changes, client-side direct channel projection,
   and effective backend computation changes. Existing SharingKey rules already
   define the latter; do not duplicate DSP for a color/axis change or require a
   new backend resource merely to project another available direct channel.
4. Align the canonical request types, API table, fixed-ID examples and future
   Phase 1/2 criteria with this rule. A short request sequence is sufficient;
   no new service or broad rewrite is needed.

**Unchecked future behavioral criterion:** in one open pane, switch source
Live A → Replay B → Live A and change Welch 256 → 512 while interleaving retries
and out-of-order POST completions. Assert the final binding/processor matches
the latest choice, each true retry has one lease, stale acquisitions are released,
the unchanged other slot is uninterrupted, and a second pane retaining the old
derived output stays valid. After closing the last consumers, visualization
leases/dependencies converge to zero while acquisition remains running.
This is a design trace and future test requirement, not a runtime failure claim.

### C4-B — Low / nonblocking terminology cleanup (F10)

`first_pass_visualizations/06-dual-source-comparison-delta.md`, alignment policy
item 2 (line 36), still pairs within `group.generation`; the canonical v0.4
contracts use scoped `streamEpoch` and `dependencyEpochs`. Replace this obsolete
field reference with the actual group/dependency epoch and loop scope from plan
§4.2–§4.3. The canonical model is accepted; no additional epoch design is needed.

### Evidence, limits and next action

- Current-turn Node filesystem/crypto/link inspection exited **0**: **26 Markdown
  files**, **312 relative file links**, **0 broken local file targets**, **0
  checked future test boxes** outside the historical logs. Fragment anchors were
  not certified. Post-append preservation checks exited **0**: all **67,856**
  previous feedback bytes match their original hash, the other **25** packet
  documents are unchanged, and all ten finding dispositions are present.
  `git diff --check` exited **0**; Git reports only this feedback file modified.
- Feedback before this append: **67,856 bytes**, SHA-256
  `7dac75ee1b6e723c8f1d3371da358b57ab0d96fa8bec39f954d4956e46d59ea4`,
  matching the response. All 26 packet files were snapshotted by hash to verify
  that this review preserves the previous log bytes and the other 25 documents.
- Independent scenario inspection confirmed explicit projection propagation,
  direct lease acquisition, unequal scoped epochs and once-per-envelope ingest.
  The changed-payload retry counterexample above remains unspecified even though
  all claimed structural token probes can pass. No original probe script was
  available in the packet; its reported 11/11 and 13/13 results were not rerun.
- Sources checked: standing instructions and Cycle 003 feedback; Cycle 003
  response; v0.4 master contracts; full implementation plan and API/diagrams;
  all six first-pass specs and index; research index/Butterchurn/mapping/deferred
  scope; relevant available commit diff; MuseBoard AGENTS and project guidance;
  paired-agent-feedback-artifacts and verification-before-completion skills.
  Previously recorded immutable upstream audit evidence was checked for
  consistency, without a new upstream fetch or execution in this cycle.
- No application tests/builds, package installs, Phase 0 execution, hardware
  checks, service/database mutations, commits or pushes were run. Those checks
  remain future work because this is design refinement. Phase 0 and N13/N14/N17
  remain execution gates, not reasons to reopen accepted static-source design.

**Next action:** Antigravity should correct C4-A and the small C4-B reference,
preserving the eight resolved findings. Design readiness awaits that bounded
correction; explicit user implementation approval remains a separate step.

### Next Antigravity prompt

```text
Continue the MuseBoard visualization DESIGN-REFINEMENT loop in
/Users/joshc/develop/museboard/docs/visualize-discussion.

Read DESIGN-REVIEW-FEEDBACK.md standing instructions and the new section:
2026-11-30T12:17:46-06:00 — Cycle 004 — Codex review of Antigravity Cycle 003 response.
Read your Cycle 003 response in ANTIGRAVITY-DESIGN-RESPONSES.md.

Codex decision: changes_requested. F01, F02, F04, F05, F06, F07, F08 and F09
are resolved at the design level. Preserve them, all six visualization outcomes,
and binding UD-01a. Do not re-ask accepted scope decisions.

Remaining F03/F10 require one focused lifecycle correction (C4-A): distinguish
stable logical subscription IDs from acquisition retry identity, so changed
sources or transform parameters cannot return the prior binding's lease.
Define same-payload retries, changed-payload conflicts, replacement/release and
late-response cleanup. Keep this generic in TransformBinder/ResourceLeaseManager;
preserve sibling slots, shared consumers and presentation-only DSP reuse.
Synchronize request types, API table, fixed-ID examples and an unchecked rapid
A -> B -> A / Welch 256 -> 512 acceptance scenario with interleaved retries.
Use the concrete trace and requirements in Cycle 004; no broad redesign.
Also fix C4-B's stale group.generation reference in the Dual Delta spec using
the accepted scoped epoch model.

Documentation/read-only research only. Do not implement application code,
change dependencies, install packages, run Phase 0, access hardware, restart
services, mutate databases, commit or push. Leave Codex's feedback log unchanged.
Append a timestamped response to ANTIGRAVITY-DESIGN-RESPONSES.md with the revised
locations, F03/F10 accounting, a concrete replacement request trace, actual
checks and explicit checks-not-run. Preserve earlier entries.

End with the filled-in copy-and-paste Codex return prompt required by the
standing instructions, asking Codex to inspect the revisions, append Cycle 005
and provide the next Antigravity prompt. If the design is ready, Codex should
record ready_for_user_implementation_approval; neither AI's sign-off authorizes
Phase 0 or product implementation. Wait for explicit user approval to execute.
```

---

## 2026-11-30T12:30:14-06:00 — Cycle 005 — Codex review of Antigravity Cycle 004 response

**Decision:** `ready_for_user_implementation_approval`.
All original findings F01–F10 are resolved **at the design level**. C4-A now
distinguishes logical subscriptions from acquisition attempts and defines
replacement, retry, conflict and stale-response behavior. C4-B's obsolete group
field is corrected. No further blocking design revision or user scope decision
is required. This decision supersedes Cycle 004's `changes_requested` status.

**Authorization boundary:** the user has authorized design refinement only.
Neither this decision nor Antigravity's response authorizes Phase 0, package
installation, application code, hardware access, service/database changes or
commits/pushes. Await explicit user implementation approval. UD-01a remains
binding; do not re-ask whether custom processing controls belong in v1.

**Response reviewed:** `ANTIGRAVITY-DESIGN-RESPONSES.md`,
`2026-11-30T12:23:02-06:00 — Response to Cycle 004 (F03, F10 via C4-A–C4-B; Eight Resolved Findings Preserved)`.
Reviewed the actual five revised active documents and response-log append,
their Git diffs and the surrounding contracts, APIs, diagrams and acceptance
criteria. The pre-existing Codex Cycle 004 feedback append is not attributed
to Antigravity. The prior per-file snapshot independently confirms that only
those five active documents plus the response log changed since that review.

**Apply:** append this review only. **Verify:** inspect concrete request traces,
current document assertions, links, future checkboxes, Git diff whitespace and
content hashes. **Undo:** remove only this cycle's append if explicitly
requested. **Change class:** reversible documentation-only work.

### Dispositions for every original finding

| ID | Codex disposition | Evidence and final scope |
| --- | --- | --- |
| F01 | resolved | Engine-independent signal contracts, plugin-local adapters, resource-free factories and registry-based renderer extension remain intact. |
| F02 | resolved | Contiguous bounded batches preserve sample coordinates; payload kinds, units, per-channel aggregation, finite/null/status rules and signed scaling remain explicit. |
| F03 | resolved | Plan §4.3 now separates subscription_key from host-owned acquisition_token across all three acquisition routes. True retries reuse leases, changed payloads conflict, released attempts are tombstoned, and replacement/late-response cleanup preserves independent consumers. Existing direct-output, group-clock and ref-counted ownership rules remain intact. |
| F04 | resolved | Typed projections, declarative transform binding, restored source/transform protocols and canonical sharing/cache identities remain defined. Plugins declare logical subscriptionKey values without managing transport retries or tokens. |
| F05 | resolved | Finite resident GPU and DSP budgets, suspension versus eviction, cancellation, ordered processing and per-pane failure isolation remain required. Capacity and load behavior still require implementation evidence. |
| F06 | resolved | Published Butterchurn source evidence, immutable pin/integrity, full buffers, truthful stock processing/seed/time limitations and the opening Phase 0 runtime gate remain preserved. |
| F07 | resolved | Logical graph persistence, reconstruction without stale runtime handles, duplicate/remap semantics, import/export and missing-resource placeholders remain specified. |
| F08 | resolved | Scoped stream/processor/dependency/pane/subscriber state and separate ingest/render semantics remain intact. Dual Delta now names group streamEpoch through dependencyEpochs rather than group.generation. |
| F09 | resolved | Accepted UD-01a is preserved: custom normalization, extra smoothing and onset controls are deferred; stock engine internals remain disclosed read-only. |
| F10 | resolved | The C4 identity rules are synchronized across canonical request comments, API routes/error rules, diagram edge, relevant plugin examples and Phase 1/2 behavioral criteria. C4-B is corrected. No blocking contradiction remains in the reviewed changes. |

### Independent acceptance of C4-A and C4-B

- **Retry versus replacement:** descriptor `subscriptionKey` remains stable.
  The host mints a new acquisition token for an effective backend change, while
  actual retries retain the same four-part identity and canonical payload.
  All three POST routes carry that identity. Payload mismatch and released-token
  responses have explicit `409` codes instead of returning the wrong lease.
- **Rapid source changes:** the documented T1/Live A → T2/Replay B → T3/Live A
  sequence selects T3 as current, acquires/attaches L3 before releasing L1, and
  deletes late L2 without attaching it or deleting L3. Pane closure follows the
  same stale-response cleanup rule; unattached leases have a grace expiry.
- **Experiment variation:** Welch 256 → 512 obtains a new computation identity
  and independent lease while another pane's Welch 256 lease remains valid.
  Presentation-only changes make no backend calls; same-stream direct channel
  selection reuses its full-channel lease and resets only the changed slot.
- **Failure and cleanup:** current replacement failure becomes a visible slot
  error rather than showing the old source as the new selection. Old external
  consumers retain their own leases; final release tears down visualization
  dependencies without stopping acquisition. Phase 1/2 criteria explicitly
  require proving these outcomes during implementation.
- **Epoch wording:** Dual Delta alignment item 2 now uses group streamEpoch,
  dependencyEpochs and loopEpoch, consistent with the canonical scoped model.

These are accepted design traces, not observed application behavior. Concurrent
server retry serialization, WS attachment failures, retry deadlines and bounded
tombstone expiry should be exercised by the planned lifecycle tests. A 60-second
tombstone cache does not establish protection against arbitrarily late requests;
implementation must make its retry/deadline policy and cleanup behavior agree.
This is ordinary implementation verification, not another requested architecture.

One nonblocking editorial clarification for implementation: master §3.3's
`bc.clock.step` table still mentions `deltaRecordingSec`; the explicit selected
algorithm in master §3.2, plan §4.4 and Plugin 02 governs: positive
`tick.hostDeltaSec` for active stock-engine steps, no extra replay-speed factor,
and zero engine calls on pause/stale input. Follow that canonical rule and align
the table when maintaining the specification during authorized implementation.
This does not reopen the accepted clock design or require another refinement pass.

### Preservation of user intent and readiness limits

The reviewed plan supports compatible live, saved and derived sources through
small registries and typed contracts; renderer creation and settings do not
require rewriting the workspace. Independent instances, linked playback,
shared transforms, saved experiments and Duplicate & Vary preserve the intended
exploration workflow. All six initial visualization outcomes remain required.
They are an initial roster, not a fixed plugin or pane-count limit. Actual
simultaneous rendering remains subject to explicit GPU/DSP budgets and the
documented activation/suspension/eviction behavior.

After explicit user approval, Phase 0 remains the first execution gate: verify
package integrity, toolchain bundling, browser Option A behavior and target GPU
capacity before depending on them. Subsequent phases must satisfy their
unchecked behavioral and regression criteria. An unsuccessful gate requires
evidence and a bounded correction; this review is not permission to silently
fork engines, weaken checks or change accepted scope. Existing N13/N14/N17 and
other applicable MuseBoard validation obligations remain open; synthetic results
cannot certify hardware timing, contact quality or sustained capture reliability.

### Current-cycle evidence and sources checked

- Node filesystem/crypto/link check exited **0**: **26 Markdown files**, **324
  relative file links**, **0 broken local file targets**, **0 checked future
  boxes** and **0 stale subscriptionId/subscription_id/group.generation hits in
  active documents**. Historical logs/discussion exports were excluded from the
  stale-symbol scan. Fragment anchors were not certified.
- Independent document assertions exited **0**, **17/17**: logical/host identity
  ownership; all three acquisition routes; retry/conflict/released-token rules;
  changed-resource tokens; replacement/stale/failure rules; projection and
  presentation reuse; rapid-switch gate; old shared consumer; corrected epoch
  reference; six specs; Phase 0 approval boundary. These support the direct
  scenario review above and do not substitute for runtime tests. The author's
  scratch verification script was not rerun.
- `git diff --check` exited **0**. Pre-append feedback is **81,163 bytes**, hash
  `32fe123fbd23133d9f9e4109080f428d80eb70c9913ea0afe45ff0db1a485679`,
  matching the response. Post-append hash verification exited **0**: all prior
  feedback bytes and the other **25** packet documents are unchanged by this
  review, all ten dispositions are resolved, and the closing prompt is present.
- Sources checked: standing instructions and Cycle 004 feedback; Cycle 004
  response/trace; current master contracts; implementation plan and its
  API/diagram/test sections; changed Butterchurn/Dual Delta specs and mapping
  checklist; unchanged first-pass roster/specification boundaries, research and
  deferred scope; actual Git diffs; MuseBoard AGENTS, product direction, process
  and validation gates; verification-before-completion skill and repo gate.
  No new upstream capability claim or package selection was introduced.
- No product checks/tests/builds, package installations, Phase 0 execution,
  hardware checks, service/database changes, commits or pushes were performed.
  Their absence is required by the current design-only authority, not a pass.

**Next actor:** the user, for the implementation decision. There are no open
design finding IDs to carry into another mandatory correction cycle. Antigravity
should hold the reviewed packet and wait; do not start work merely because a
closing prompt or reviewer readiness status is copied to it.

### Closing Antigravity prompt — await explicit user approval

```text
Read the MuseBoard visualization packet in
/Users/joshc/develop/museboard/docs/visualize-discussion,
especially DESIGN-REVIEW-FEEDBACK.md standing instructions and:
2026-11-30T12:30:14-06:00 — Cycle 005 — Codex review of Antigravity Cycle 004 response.
Also read your Cycle 004 response in ANTIGRAVITY-DESIGN-RESPONSES.md.

Codex decision: ready_for_user_implementation_approval.
All F01–F10 are resolved at the design level. No further blocking design
correction is requested. Preserve all six visualization outcomes, extensible
source/transform/renderer boundaries, independent panes, experiments and UD-01a.
Keep the Cycle 005 implementation notes with the phase acceptance criteria.

WAIT for explicit user implementation approval. This prompt and either AI's
sign-off are not that approval. Do not implement application code, change
dependencies, install packages, run Phase 0, access hardware, mutate services
or databases, commit or push. Do not edit Codex's feedback log or mark future
checks complete. Acknowledge design readiness and the pending user decision.

If the user later explicitly approves implementation, follow the reviewed
IMPLEMENTATION-PLAN.md from Phase 0, honor the actual scope of that approval,
and record real test/build/runtime evidence separately from hardware evidence.
When returning authorized work for review, append an accounting entry to
ANTIGRAVITY-DESIGN-RESPONSES.md and provide a filled-in copy-and-paste Codex
prompt naming changed files, actual checks/results, checks not run and open
issues. Ask Codex to inspect the work, append the next timestamped feedback
section without changing history, and return the next Antigravity prompt.
```

---

## 2026-11-30T14:06:16-06:00 — Cycle 006 — Codex verification of Phase 0 execution

**Decision:** `changes_requested` for **Phase 0 verification/accounting**.
Package integrity, the regression gate, isolated compilation/bundling and basic
software-rendered integration are independently confirmed. Phase 0 as a whole
is **not accepted as complete**: the smoke runner can exit successfully with a
false required result, its replacement pause proof targets a different canvas,
and the target-GPU calibration requirement was checked off using a software
backend. New execution findings are F11–F13 below.

Cycle 005's design-level resolutions F01–F10 are preserved. This entry does not
reopen the architecture or negate design readiness; it distinguishes readiness
to execute from evidence that an executed gate actually passed.

**Response reviewed:** `ANTIGRAVITY-DESIGN-RESPONSES.md`,
`2026-11-30T13:59:33-06:00 — Phase 0 Execution Report (Explicit User Phase 0 Approval)`.
The user also supplied exact scratch-harness and saved-log locations during
this review. Both original source and saved output were inspected directly.

### Authority, scope and dispositions

**Binding authorization update:** the user explicitly approved **Phase 0 only**.
That replaces the earlier design-only boundary only for the authorized package,
bundling and browser smoke work and its verification. It does **not** authorize
Phase 1+, acquisition hardware access, commits or pushes. UD-01a is unchanged.
Do not defer an unmet Phase 0 requirement into Phase 4/6 merely by calling it an
observation; a scope change or deferral belongs to the user.

**Apply:** append this review only; no application or manifest edits.
**Verify:** inspect manifest/lock/source diffs, hash cached package tarballs,
rerun existing isolated regressions/builds and the existing scratch smoke.
**Undo:** remove only this appended review if explicitly requested; no dependency
rollback is requested. **Change class:** reversible documentation plus bounded
local Phase 0 verification. No hardware/acquisition/service work performed.

| ID | Codex disposition | Current meaning |
| --- | --- | --- |
| F01 | resolved | Engine-independent contracts and renderer-local adapters remain accepted; no Phase 1 files were added. |
| F02 | resolved | Typed payload, batching, units and mathematical distinctions remain accepted design obligations. |
| F03 | resolved | Accepted lease, retry/replacement and playback ownership contracts are unchanged; their product implementation is not yet authorized. |
| F04 | resolved | Accepted source/transform/plugin extension and projection contracts are unchanged. |
| F05 | resolved | GPU/DSP lifecycle design remains accepted. Execution evidence for the Phase 0 capacity gate is tracked separately under F12. |
| F06 | resolved | All four direct pins and cached tarball hashes match. Null-context Butterchurn rendering is reproduced. Remaining smoke-evidence gaps are F11, not a repudiation of the immutable source audit. |
| F07 | resolved | Logical experiment persistence/reconstruction design is unchanged and still unimplemented. |
| F08 | resolved | Scoped epochs and separate ingest/render design remain accepted. Evidence of actual pause/recovery is tracked under F11. |
| F09 | resolved | Binding UD-01a and truthful stock-engine limitations are preserved. |
| F10 | resolved | Cycle 004 design corrections remain accepted. New execution-report/API synchronization gaps are tracked as F13. |
| F11 | open | High: Phase 0 smoke assertions and claimed pause/recovery evidence are insufficient. |
| F12 | open | High: target-GPU calibration remains pending; six contexts is provisional. |
| F13 | open | Medium: synchronize the Phase 0 receipt and affected specs with observed APIs, limits and evidence paths. |

### Independently confirmed work

- `package.json` has exact `butterchurn@2.6.7`, `butterchurn-presets@2.4.7`,
  `dockview-react@8.9.0`, `webgl-plot@1.1.2`. Lock entries and installed metadata
  agree; all four licenses are MIT. **Actual cached tarball bytes** were SHA-512
  hashed, not just compared as strings in the lockfile; all four match. The
  Butterchurn hash also matches the previously reviewed immutable pin.
- The lock diff adds 11 package entries and promotes existing `@babel/runtime`
  to a production dependency; no unrelated existing version changes were found
  in that diff. Dockview's resolved transitive versions are 8.11.0 as reported.
- Fresh `npm run check:all` under Node **24.21.0**, with `UV_NO_SYNC=1` and
  `UV_OFFLINE=1` to avoid synchronization/install side effects, exited **0**:
  Ruff/Pyright/frontend checks pass; **168 Python passed, 4 skipped, 89% coverage**;
  **12 Vitest files / 82 tests passed, 91.64% statement coverage**. The four
  physical-contract skips remain skips, not hardware passes.
- Fresh `npm run build` exited **0**, **203 ms**, main bundle **267.26 kB**.
  Scratch `tsc --project .../phase0_smoke/tsconfig.json` exited **0**. This uses
  strict local ambient declarations for the two untyped Butterchurn packages;
  it is not evidence that those packages ship their own declarations.
- Fresh isolated Vite build exited **0**, **394 ms** using `--configLoader native`,
  with **1,532.03 kB JS / 346.51 kB gzip** and the expected large-chunk warning.
  An initial default config-loader build also exited 0 but printed unresolved
  optional `esbuild`/`@vitejs/devtools/config` config-bundling warnings; switching
  the scratch build to Vite's documented CLI native-loader option removed those
  warnings. No package was installed to suppress them. Eager bundle size supports
  the planned lazy-loading choice; lazy chunk behavior has not been tested yet.
- Fresh original Chromium runner exited **0** in both its modes. It reproduced
  **100 default presets**, Dockview visibility `[false, true]`, **672** nonzero
  sampled plot pixels, null-context Butterchurn creation, **19,200** nonzero
  sampled Butterchurn pixels, changing output and loss/restoration events, with
  empty console/page error arrays. Both modes report **SwiftShader**, including
  the mode named `macos_angle_metal`. These useful results do not cure F11/F12.
- `git diff --exit-code -- backend frontend/src uv.lock pyproject.toml` exited
  **0**; `backend/visualization/` and `frontend/src/visualization/` are absent.
  Existing dirty documentation from earlier cycles was preserved, not attributed
  wholesale to Phase 0. No Phase 1 application implementation was found.

### F11 — High / blocking Phase 0 acceptance: make the smoke prove its assertions

**Locations:** scratch `run_chromium_smoke.mjs:38–58`, `main.tsx:215–250`,
`verify_pause_screenshot.mjs:24–48`; plan Phase 0 browser checkbox (299), master
§7 browser checkbox (654), execution report §3.

Both the saved author output (`task-771.log`) and this review's fresh output say
**`butterchurnPauseStaticOk: false`**. Nevertheless, the runner exits 0 because
it checks only top-level `error` and `pageErrors`. It does not require a report,
assert the report's required booleans/counts or reject `report.consoleErrors`.
There is also a Playwright call-shape error: the options object is supplied as
the second, page-function-argument parameter of `waitForFunction`, so the stated
60-second timeout is not actually set there. This is a harness issue, not proof
of a broken application pause implementation.

The follow-up screenshot script creates `#pause-check`, calls `gl.clearColor`
and `gl.clear`, then compares its screenshots. It never renders Butterchurn on
that canvas. Identical green-canvas hashes establish compositing behavior for
that probe, not the reported Butterchurn freeze. The original non-preserved
backing-store `toDataURL()` comparison is already recognized as unsuitable.

The restore test observes two browser events, waits, loses the context again
and removes the canvas. It never renders after restoration or proves a viable
recreate/remount path. Likewise, changing the input buffer and comparing pixels
after one `elapsedTime: 0` call does not isolate whether the engine clock advanced.
The zero-fallback source fact remains accepted; the runtime claim is stronger
than this test establishes.

**Required correction within authorized Phase 0:**

1. Make missing report, failed required assertions and unexpected console/page
   errors produce a nonzero runner exit with named failures. Use bounded waits
   with the options in the correct parameter position. Demonstrate a negative
   control (e.g. force one assertion false and show exit nonzero).
2. Freeze an actual rendered Butterchurn canvas; compare two nonblank composited
   screenshots with a counted zero-render interval, then resume and prove output
   evolves. Keep resizing out of that interval or test it separately. Record the
   backing-store artifact honestly rather than silently ignoring a false field.
3. After loss/restoration, prove visible rendering again using the planned
   recovery method. If stock resources require a fresh visualizer, establish that
   bounded scratch remount path and update the recovery contract; do not patch
   upstream or implement the product manager in Phase 0.
4. Either measure engine-time behavior with otherwise controlled inputs/state,
   or retain zero elapsedTime fallback as source-verified rather than claiming
   that a changed-pixel checksum independently proves it.

Keep the established successful package/null-context/render evidence. Leave the
combined browser gate incomplete until these narrower assertions are evidenced.

### F12 — High / blocking Phase 0 completion: separate software limits from target-GPU calibration

**Locations:** plan Phase 0 heading/completion text and checkbox 300; master §7
checkbox 655; execution report §3 calibration and §4 deferral.

The 16-context limit/first eviction at 17 was reproduced for **this Chromium
149.0.7827.55 / Playwright 1.61.0 / SwiftShader setup**. It is not a universal
Chromium or Intel GPU capacity fact. Both modes are headless software rendering.
The report itself says headed hardware-GPU timing is unmeasured, but nevertheless
checks the original target-GPU gate and calls six resident contexts calibrated.

The timing loop (`main.tsx:291–298`) measures five batches of JavaScript render
calls without a completion fence/readback in the measured interval, sustained
RAF cadence, representative viewport/DPR coverage or tail-latency criterion.
It does not establish completed GPU/compositor frame time. Timings also vary:
this rerun's 4-pane call duration was **18.68 ms** in default mode and **45.32 ms**
in the purported Metal mode, although both report SwiftShader. This is useful
exploratory smoke data, not a stable calibration of the user-facing workload.

**Required correction:** retain the software smoke/context-eviction result with
its exact environment and qualify **`maxResidentWebGLContexts = 6` as provisional**.
Restore an unchecked/pending target-renderer calibration item in both active
gate lists. Do not silently move it to Phase 4/6 or call Phase 0 fully complete.
Describe a bounded reproducible measurement with actual renderer identification,
viewport/DPR/preset/load, warmup/sample duration, completed work/presentation
timing, frame-budget target and eviction behavior. Distinguish resident resource
limits from the number of actively drawing panes and their FPS.

If the required target renderer cannot be exercised within the current approved
environment, record that result and the remaining prerequisite. The user may
explicitly accept a provisional policy or defer the gate; neither AI may make
that scope decision. No new acquisition hardware or Phase 1 work is authorized.

### F13 — Medium: reconcile the receipt, discovered API and known lifecycle limit

The Phase 0 findings are useful and should reach the canonical specs, not remain
only in the response prose:

- Master §3.1 still summarizes webgl-plot through `WebglLine`/`ColorRGBA`, and
  Plugin 03's property table still names a `WebglLine` vertex array. Installed
  1.1.2 declarations and the working harness use
  `WebglPlot.newThinLinePlotter(...).initLines({points, color}[])`/`draw`/`cleanup`.
  Align the selected construction/update/cleanup path with that working API;
  distinguish legacy/deprecated exported types from the selected implementation.
- The report notes that resizing a paused non-preserved Butterchurn canvas can
  clear it, while the active master/Plugin 02 simply say resize with
  `setRendererSize` and make zero engine steps. Specify a truthful chosen policy
  (for example a frozen snapshot overlay until resume) and its later acceptance
  criterion. Keep zero engine advancement on pause; do not introduce a hidden
  render step to make the screenshot appear stable.
- Replace blanket completed/future boilerplate with the actual mixed status:
  plan §4 assumptions and master §3 still call executed portions future, while
  the phase lists say all three passed. Keep completed subchecks checked, failed
  or unproved subchecks pending, and all Phase 1+ checks unchecked. Append a
  correction to the author response log; preserve its original execution entry.
- Add the exact harness/log paths, runnable commands, environment and source
  hashes to the durable receipt. Keeping the harness outside the repo is fine;
  a reproducer must be locatable. Do not describe an eager build as a completed
  dynamic-import test. No source-file implementation is requested here.

### Evidence artifacts, audit note and verification limits

Author harness:
`/Users/joshc/.gemini/antigravity/brain/dfc273a1-204d-4b3a-a6a9-30f8a0e075c4/scratch/phase0_smoke/`.
Saved author logs: sibling `.system_generated/tasks/task-771.log` and
`.system_generated/steps/776/output.txt` under that same brain task directory.

Current-turn independent artifacts:
`/tmp/museboard-codex-phase0-lx90qi/` contains `baseline.json`,
`package-integrity.json`, `check-all.log`, `build.log`, `isolated-build.log`,
`isolated-build-native.log`, `chromium-original.json`, `chromium-original.stderr`
and `audit.json`. This is scratch evidence and may be removed by OS cleanup.
The original harness and saved logs were not changed; the independent isolated
build wrote to the review scratch directory.

Commands run from MuseBoard with the Node 24.21.0 bin directory prepended to
PATH: `UV_NO_SYNC=1 UV_OFFLINE=1 npm run check:all`; `npm run build`;
`node node_modules/typescript/bin/tsc --project <author-harness>/tsconfig.json`;
`node node_modules/vite/bin/vite.js build --config <author-harness>/vite.config.mjs --configLoader native --outDir /tmp/museboard-codex-phase0-lx90qi/isolated-dist`;
`node <author-harness>/run_chromium_smoke.mjs`. `<author-harness>` expands to the
exact directory above. Source inspection, cache hashing and Git/link probes
support the individual conclusions; a zero smoke process exit is not acceptance.

Fresh `npm audit --json` returned **exit 1**, **20 affected package entries**
(14 moderate, 4 high, 2 critical). All listed vulnerable node paths resolve to
the same versions already present in `HEAD:package-lock.json`; the 11 newly
added entries are not among those affected paths. This does not certify safety
of legacy dependencies. Record legacy support/deprecation separately: the
`babel-runtime`/`core-js` chain comes through **butterchurn-presets**. Historical
postinstall blocking is author-reported; this review did not reinstall packages
or independently observe that past install. No audit-fix/upgrade is authorized
or needed to explain the Phase 0 findings.

`git diff --check` exited **0**. Packet inspection checked **328 relative file
links**, **0 broken targets**, and **0 checked Phase 1+ plan criteria**; fragment
anchors were not certified. Before this append, the feedback's **93,365 bytes**
hash to `dd2744560b612fc0024a917cdb9c2686fca00010cedd70cdb756ec289f6f00b2`,
matching the execution report. Snapshot hashes cover all packet documents and
both dependency manifests for final preservation verification.

Sources checked: standing instructions/Cycle 005; Phase 0 report and user-supplied
artifact locations; actual package/lock diff, installed metadata/declarations,
cached archives; active master/plan/affected plugin specs; scratch TS/config/
browser/screenshot sources and saved logs; fresh commands above; MuseBoard
agent/process/test isolation guidance; verification-before-completion skill and
repo gate. Existing-app E2E, headed target-GPU timing, Phase 1+ tests and MS-03
N13/N14/N17 acceptance were not run. No production code, dependencies, hardware,
running application services or real recording databases were modified by this
review; no commit or push was performed.

**Post-append preservation check:** exited **0**. All **93,365** prior feedback
bytes retain their original hash; the other **25** packet documents and both
dependency manifests are unchanged by this review. All 13 dispositions and the
handoff prompt are present; `git diff --check` remains **0**.

### Next Antigravity prompt — correct Phase 0 evidence only

```text
Continue the MuseBoard visualization PHASE 0 VERIFICATION loop in
/Users/joshc/develop/museboard/docs/visualize-discussion.

Read DESIGN-REVIEW-FEEDBACK.md standing instructions and:
2026-11-30T14:06:16-06:00 — Cycle 006 — Codex verification of Phase 0 execution.
Read your 2026-11-30T13:59:33-06:00 Phase 0 Execution Report and the artifact
locations/evidence in Cycle 006.

Codex accepts the pins/tarball hashes, regression checks, isolated strict source
compilation/bundling and basic SwiftShader integration. F01–F10 remain resolved
at the design level. Phase 0 is not accepted complete. Address new F11–F13:

1. Fix the outside-repo smoke harness to assert required outcomes and fail on
   missing/false/error results. Demonstrate a negative control. Test an actual
   nonblank Butterchurn canvas across zero render calls and resume, and prove
   visible rendering after context restoration via a viable recovery strategy.
   Correct the engine-time assertion or keep it labeled source-verified.
2. Preserve observed software context limits but label six contexts provisional.
   Restore the target-renderer calibration gate to pending. Use the bounded
   measurement requirements in F12; do not silently defer the gate to Phase 4/6.
   If unavailable within authorized scope, report the prerequisite and pending
   user decision instead of claiming success or changing scope yourself.
3. Synchronize active plan/master/plugin API and pause-resize policy, mixed gate
   statuses and source/log/command evidence as specified in F13. Preserve the
   original execution response and append its correction/accounting entry.

User approval covers PHASE 0 ONLY. Keep harness code outside the repo. No Phase 1
application code, new feature implementation, acquisition hardware, service or
real-database changes, dependency upgrades, commit or push. Preserve the four
pins, all six visualization outcomes, accepted architecture and UD-01a. Do not
edit Codex's feedback file. Do not mark unproved checks passed.

Append a timestamped F11–F13 response with exact changed paths, actual results,
failed/remaining checks and requested user decisions to
ANTIGRAVITY-DESIGN-RESPONSES.md. End with a filled-in copy-and-paste Codex prompt
requesting independent verification, a new Cycle 007 feedback entry and the next
Antigravity handoff. Even accepted Phase 0 verification is not user approval
to start Phase 1+; wait for that separate approval.
```

---

## 2026-11-30T14:46:07-06:00 — Cycle 007 — Codex verification of Phase 0 remediation

**Decision:** `awaiting_user_decision` on **F12 only**. **F11 and F13 are
resolved** following independent source/specification inspection, clean scratch
compilation/bundling, a passing two-mode browser rerun and a genuinely failing
negative control. There is no further mandatory software correction from this
review. Phase 0 remains **partially verified**, not fully complete: target
hardware-GPU calibration is still pending, accurately recorded and not silently
deferred. No new finding IDs are introduced.

**Response reviewed:** `ANTIGRAVITY-DESIGN-RESPONSES.md`,
`2026-11-30T14:39:49-06:00 — Cycle 006 Response — Phase 0 Verification Remediation (F11–F13)`.
The response's author labels were treated as claims; dispositions below follow
inspection of the actual harness, saved outputs and current specifications.

**Authority:** Phase 0 only. F01–F10's design resolutions, all six visualization
outcomes and binding UD-01a remain intact. No Phase 1+, headed browser session,
acquisition hardware, dependency upgrade, application/service/database change,
commit or push is authorized by this review. A decision about F12 does not
implicitly authorize Phase 1. The earlier standing design-only wording is
superseded only to the limited extent of the explicit Phase 0 authorization
already recorded in Cycle 006.

**Apply:** append this review only. **Verify:** rerun the outside-repo Phase 0
smoke and negative control; compile/rebuild the harness independently; compare
artifact/source hashes, mixed gate states, specification/API/lifecycle text and
scope. **Undo:** remove only this append if explicitly requested. **Change
class:** reversible documentation and isolated Phase 0 verification.

### Dispositions carried forward

| ID | Codex disposition | Evidence and remaining scope |
| --- | --- | --- |
| F01 | resolved | Engine-independent signal/plugin boundaries remain unchanged; no product implementation was added. |
| F02 | resolved | Accepted typed payloads, batching, coordinates, units and mathematical distinctions are preserved. |
| F03 | resolved | Accepted retry/replacement, lease ownership and playback contracts are preserved; implementation remains future work. |
| F04 | resolved | Accepted registries, projections, declarative transform binding and extension contracts are preserved. |
| F05 | resolved | Resource/lifecycle design remains accepted; the outstanding execution calibration obligation remains separately tracked as F12. |
| F06 | resolved | The four dependency pins/manifests are unchanged from Cycle 006; the null-context integration and fresh-canvas recovery path are empirically supported in software-rendered Chromium. |
| F07 | resolved | Logical experiment persistence/duplication/recovery design is preserved and remains unimplemented. |
| F08 | resolved | Scoped state and unique-ingest/separate-render design remain preserved; actual stock-engine pause/resume/recreation is now independently reproduced. |
| F09 | resolved | UD-01a remains binding; no custom normalization/smoothing/onset scope was reintroduced. |
| F10 | resolved | Earlier design corrections remain preserved; this review does not treat design readiness as product completion. |
| F11 | resolved | Strict runner assertions, correct bounded Playwright waits, real rendered-canvas pause/resume, visible fresh-instance recovery and negative-control nonzero exit are verified. Unisolated engine-time claims were removed. |
| F12 | partially_resolved | Reporting, provisional policy, improved software measurements and an explicit target-renderer protocol are corrected. Both headless modes still use SwiftShader. The target-GPU gate remains unchecked and needs F12-A execution or explicit user F12-B acceptance/deferral. |
| F13 | resolved | The affected master/plan/plugin/index/research API and lifecycle text, mixed statuses and locatable hash-backed evidence receipt are synchronized. Future product acceptance tests remain unchecked. |

### F11 acceptance — current-turn executable evidence

The revised runner now checks required reports/results and captured console/page
errors, emits named failures and derives its exit code from the assertions.
Its `waitForFunction(fn, undefined, { timeout: 60_000 })` call uses the correct
argument positions. The obsolete plain-canvas screenshot helper is absent.

- **Positive rerun:** original `run_chromium_smoke.mjs --probe-hw-gpu --out ...`
  exited **0**, `allPassed: true`, with both modes passing and no named failures
  or console/page errors. Both use Chromium **149.0.7827.55 / SwiftShader**.
- **Actual paused Butterchurn:** the runner targets `#bc-main`, retains the
  rendered engine canvas and counts zero engine calls across the 250 ms pause.
  Fresh default-mode PNG size was **114,747 bytes**; before/after pause hashes
  both equal `cf7ada32fee8b32a92d7a436dbde0acbb090d76b198a567ee64b438f54c420aa`.
  Ten resumed calls changed the screenshot and produced **19,200** nonzero
  sampled pixels. The full-channel headless mode independently passed the same
  zero-call/equal-pause/changed-resume criteria with its own image hashes.
- **Recovery:** both modes observed loss/restoration, reproduced **0** nonzero
  pixels from the old restored instance, then rendered **19,200** nonzero sampled
  pixels after fresh canvas + visualizer + preset recreation. The explicit old-
  instance failure is useful evidence for the selected recreation path, not a
  failed assertion that should be suppressed. The recreated result is checked.
- **Negative rerun:** `--fail-control` actually invoked three engine steps during
  the pause interval. The child runner exited **1**, `allPassed: false`, with
  exactly `pauseRenderCalls_zero: got 3` and `pauseScreenshotIdentical: ...`.
  The independent wrapper asserted that this expected failure occurred and
  exited **0**. This verifies the harness detects the regression; it is not an
  unexplained failing test or an application failure.
- The uncontrolled pixel-difference `elapsedTime: 0` test is gone. Static
  `if (elapsedTime)` fallback is accurately retained as source-verified. The
  scratch smoke is not evidence that the future product instance manager,
  snapshot overlay or reconnection logic is implemented.

### F12 — honest pending gate and the remaining user decision

Plan Phase 0 and master §7 both now leave the target-GPU calibration gate
unchecked, while keeping the two verified package/bundling and browser-smoke
checks checked. Six resident contexts is explicitly **provisional**. There are
zero checked Phase 1–6 plan criteria. The packet preserves software evidence
with renderer/environment identity rather than counting a Metal launch flag as
hardware rendering.

This review reproduced SwiftShader in default headless-shell and full
`channel: "chromium"` headless with the ANGLE/Metal/blocklist flags. Both again
observed first unexpected eviction at **17** and **16** contexts remaining, with
a successful manual eviction cycle. These remain limits observed in this setup,
not a universal browser or hardware capacity promise. Completed-work timings now
include `gl.finish()` fences. They are still a small software-rendered sample,
not target calibration: six-pane p95 was **41.5 ms** and **33.5 ms** in the two
fresh modes. Neither establishes a six-pane 60 FPS guarantee.

The plan now specifies renderer identification, viewport/DPR/preset/load,
warmup and sampling, RAF cadence plus completed-work timing, resident versus
actively drawing panes, eviction cycles and a declared frame budget. This is
sufficient preparation for the bounded target test. For that future receipt,
describe RAF deltas as scheduling/cadence evidence rather than literal scanout
timestamps, and report the actual renderer even if a headed run also falls back
to software. **Opening a headed window alone cannot close F12.**

**Next actor: the user. Choose explicitly:**

- **F12-A — recommended when a desktop test window is available:** authorize
  only the bounded headed target-renderer calibration in plan Phase 0. Record
  renderer identity and actual results; if hardware rendering remains unavailable,
  leave F12 pending with that prerequisite instead of declaring a pass. This
  retains the original gate and provides the strongest basis for a default cap.
- **F12-B — explicit accepted deferral:** accept six as a configurable provisional
  policy based on the software baseline and defer target-GPU calibration to a
  named future Phase 4/6 acceptance gate. Record the user's exact decision and
  named gate before closing Phase 0 on that revised basis. That closure would
  mean an **accepted deferral**, not a passed hardware calibration; the future
  validation item stays unchecked. The tradeoff is proceeding without measured
  hardware performance/capacity evidence.

Neither option is preselected or authorized by this entry. Neither implies
authorization for Phase 1+ or headband use. No further repeated headless
reruns are requested merely to rediscover the same missing target renderer.

### F13 acceptance — specification and accounting consistency

Inspected the updated master, plan, Plugin 02, Plugin 03, first-pass index and
scientific-WebGL research comparison. The selected webgl-plot 1.1.2 path now
names `WebglPlot.newThinLinePlotter` / `WebglLinePlot` and its
`initLines`/`updateLineY`/`draw`/`cleanup` APIs, agreeing with installed declarations
and the working harness. Legacy exports are distinguished from that path.

Butterchurn's context-loss contract and lifecycle diagram now require recreation
instead of resuming the invalidated instance. The master and Plugin 02 specify
a frozen 2D snapshot, zero paused engine steps and deferred renderer sizing on
resume. Phase 4 explicitly retains the product snapshot/resize and recreation
acceptance tests. That is an accepted future implementation policy; its product
behavior was not exercised by this narrow Phase 0 smoke.

Mixed Phase 0 status, source-verified time fallback, completed eager bundling
versus future lazy splitting, preserved old execution history and corrected
transitive attribution are explicit. All eight recorded harness/source/output
SHA-256 hashes in the response match the current files. The response now gives
exact artifact paths, commands and tool versions. These close F13 without
requiring product code or another documentation rewrite.

### Current-turn checks, preservation and limits

- Scratch **TypeScript check exited 0**. Independent Vite `8.3.1` build with
  `--configLoader native` exited **0**, **446 ms**, **1,533.58 kB JS / 346.89 kB
  gzip**. No config-loader warnings; the eager large-chunk warning remains
  expected and visible. Every rebuilt distribution file matched the author's
  distribution bytes, connecting the inspected source to the rerun artifact.
- Browser positive run exited **0**; intentional negative child exited **1**
  with the two expected named failures, verified by a wrapper exiting **0**.
  Author saved positive/negative outputs were independently inspected and their
  recorded hashes matched. Screenshot hashes vary between runs as expected for
  the unseeded stock engine; equality is asserted within the pause interval,
  not promised across independent runs.
- Node filesystem/link/gate inspection exited **0**: **26 Markdown files**,
  **329 relative file links**, **0 broken local file targets**, Phase 0 plan
  **2 checked / 1 unchecked**, Phase 1–6 **0 checked**. Fragment anchors were
  not certified. `git diff --check` exited **0**.
- `git diff --exit-code -- backend frontend/src uv.lock pyproject.toml` exited
  **0**; no `backend/visualization/` or `frontend/src/visualization/` exists.
  Dependency-manifest hashes still match the Cycle 006 verification snapshot.
  A manifest probe initially used the framework repository's working directory
  and reported missing `package.json`; rerunning from MuseBoard exited 0 with
  the expected matching hashes. No manifest or package was changed to fix it.
- Pre-append feedback: **112,949 bytes**, SHA-256
  `d84e7bbf675c2c88795e63a3a908dded2ec076c45938ed2333603a89678a0892`.
  Snapshot coverage includes all 26 packet documents, both manifests and eight
  author harness/output files so the final check can prove preservation.
- Independent scratch evidence is at `/tmp/museboard-codex-cycle007-sseR06/`:
  `baseline.json`, `build.log`, `rebuilt-dist/`, `smoke-pass.json`,
  `smoke-pass.stdout`, `smoke-pass.stderr`, `smoke-negative.json`,
  `smoke-negative.stdout`, `smoke-negative.stderr`. The author's source and saved
  outputs remain at the exact outside-repo paths in their Cycle 006 response.

Reproduction from MuseBoard: use Node `/Users/joshc/.nvm/versions/node/v24.21.0/bin/node`;
run installed TypeScript with `-p <author-harness>/tsconfig.json`; run installed
Vite with `build -c <author-harness>/vite.config.mjs --configLoader native --outDir /tmp/museboard-codex-cycle007-sseR06/rebuilt-dist`;
run `<author-harness>/run_chromium_smoke.mjs --probe-hw-gpu --out <review-scratch>/smoke-pass.json`,
then `--fail-control --out <review-scratch>/smoke-negative.json`, expecting exits
0 and 1 respectively. `<author-harness>` is the exact
`/Users/joshc/.gemini/antigravity/brain/dfc273a1-204d-4b3a-a6a9-30f8a0e075c4/scratch/phase0_smoke/`
directory; `<review-scratch>` is the exact review scratch directory above.

Sources checked: standing instructions and Cycle 006 feedback; Cycle 006 response;
all six requested changed specification/index/research documents and relevant
diffs; harness/controller/runner/config/ambient types; saved and fresh browser
outputs; installed webgl-plot declarations; actual scope/manifests/Git state;
MuseBoard agent/process boundaries; verification-before-completion skill and
repo gate. Full application regressions/build/E2E, npm audit and package installs
were not repeated: this pass changes only scratch verification and documentation,
and the unchanged application/manifests plus targeted fresh probes suffice for
F11/F13. Cycle 006's full regression results are historical evidence, not a new
claim of a full-suite run today. No headed calibration, Phase 1+, acquisition
hardware, service/database changes, commit or push was performed.

**Post-append verification:** preservation check exited **0**. All **112,949**
prior feedback bytes retain their original hash; the other **25** packet docs,
both manifests and all **8** author source/output files match the snapshot.
All 13 dispositions and the closing prompt are present; `git diff --check`
exited **0**. The author's response file was not edited.

### Next Antigravity prompt — wait for F12 decision; Phase 1 remains unauthorized

```text
Continue the MuseBoard PHASE 0 VERIFICATION loop in
/Users/joshc/develop/museboard/docs/visualize-discussion.

Read DESIGN-REVIEW-FEEDBACK.md standing instructions and:
2026-11-30T14:46:07-06:00 — Cycle 007 — Codex verification of Phase 0 remediation.
Read your 2026-11-30T14:39:49-06:00 Cycle 006 response as well.

Codex independently resolved F11 and F13. F01–F10 remain resolved at the design
level. F12 is partially_resolved: its reporting and protocol are corrected,
but target hardware-GPU calibration remains pending. Phase 0 is not complete.
No further software rewrite or repeated headless probing is requested now.

WAIT for the user's explicit F12 choice:
- F12-A: authorize only bounded headed target-renderer calibration using the
  protocol in IMPLEMENTATION-PLAN.md Phase 0. Identify the actual renderer;
  headed SwiftShader does not count as hardware calibration. Preserve existing
  desktop/browser state and record actual results or remaining prerequisites.
- F12-B: explicitly accept six contexts as provisional and defer calibration
  to a named Phase 4/6 gate. Record the exact user decision and retain that
  future gate unchecked; accepted deferral is not a hardware test pass.

Do not choose either option yourself or infer consent from this prompt.
Phase 1+ still requires separate explicit user implementation approval, even
after F12 is resolved or an accepted deferral closes the revised Phase 0 scope.
No acquisition hardware, dependency upgrades, application implementation,
service/database changes, commit or push. Preserve all six visualizations,
the accepted architecture and binding UD-01a. Leave Codex's feedback file alone.

After the user supplies a choice, perform only its authorized work, append a
timestamped F12 response with the exact decision, changed paths, actual checks,
evidence and remaining gates to ANTIGRAVITY-DESIGN-RESPONSES.md, and preserve
earlier entries. End with a filled-in copy-and-paste Codex prompt requesting
independent verification, an appended Cycle 008 review and the next handoff.
Until then, acknowledge the pending choice and wait; do not start Phase 1.
```

---

## 2026-11-30T15:11:57-06:00 — Cycle 008 — Codex verification of F12-A target-GPU calibration

**Decision:** `ready_for_user_implementation_approval`.
**F12 is resolved; Phase 0 is accepted as complete within its approved scope.**
All findings F01–F13 are resolved. This supersedes Cycle 007's pending F12 user
decision: the user chose **F12-A**, the headed test used actual Intel graphics,
and an independent headed rerun reproduced the material findings. No further
mandatory Phase 0 correction or scope decision remains.

**Plain-language outcome:** the graphics test is finished. Six graphics-heavy
panels can be kept loaded under the tested conditions; two drawing panels ran
at about 60 FPS, while six drawing together ran at about 35 FPS. That supports
the configurable initial resident-context limit of six, with the performance
limits below. The visualization workspace itself has not been implemented.

**Authority:** the explicit user F12-A choice covers only bounded Phase 0 headed
calibration and its verification. It does not approve Phase 1+, acquisition
hardware, dependency upgrades, application/service/database changes, commits or
pushes. **Wait for separate explicit user implementation approval.** UD-01a and
all six visualization outcomes remain binding. Completion of Phase 0 is not
completion of the full implementation plan or its future acceptance gates.

**Response reviewed:** `ANTIGRAVITY-DESIGN-RESPONSES.md`,
`2026-11-30T15:06:46-06:00 — Cycle 007 Response — User-Authorized F12-A Headed Target-Renderer Calibration`.
Inspected the dedicated source/config/runner, saved JSON and hashes, all three
current repository diffs, and the revised master/plan gate descriptions.

**Apply:** append this review only. **Verify:** one bounded independent headed
calibration using the author's ephemeral runner, strict scratch typecheck and
independent build, source/output hash checks, gate/link/scope checks and final
preservation checks. **Undo:** remove only this appended review if explicitly
requested. **Change class:** reversible documentation and approved isolated
Phase 0 verification. Only the test browser was launched/closed; existing user
browser profiles/windows were not targeted.

### Dispositions for every finding

| ID | Codex disposition | Evidence and scope retained |
| --- | --- | --- |
| F01 | resolved | Engine-independent signal/plugin contracts and local engine adapters remain accepted. |
| F02 | resolved | Accepted typed payloads, units, per-sample coordinates, batching and mathematical distinctions remain unchanged. |
| F03 | resolved | Accepted lease, retry/replacement, shared-consumer and playback ownership contracts remain unchanged and await implementation. |
| F04 | resolved | Accepted source/transform/plugin registries, projection and declarative extension paths remain unchanged. |
| F05 | resolved | Accepted GPU/DSP budgeting, suspension/eviction and fault-isolation design remains intact; the Phase 0 resident-context policy now has scoped hardware evidence. |
| F06 | resolved | Previously verified pins, immutable upstream audit, package integrity, basic bundling and truthful stock-engine limitations remain preserved. |
| F07 | resolved | Logical saved-experiment reconstruction, duplication and recovery design remains accepted and unimplemented. |
| F08 | resolved | Scoped epochs and distinct ingest/render contracts remain accepted; calibrated performance does not change clock semantics. |
| F09 | resolved | Binding UD-01a remains integrated; custom normalization, extra smoothing and onset controls stay deferred. |
| F10 | resolved | Earlier design corrections and future behavioral criteria remain intact. This review does not certify future product behavior. |
| F11 | resolved | Cycle 007's verified real-canvas pause/resume, assertion negative control and fresh-instance recovery evidence is preserved; all eight reviewed smoke source/output hashes are unchanged. |
| F12 | resolved | User-authorized headed calibration and an independent rerun both identify the Intel Iris Pro hardware renderer, produce nonzero output, measure active/mixed profiles and prove bounded manual eviction. The six-resident default is accepted within the measured workload, not as a universal FPS guarantee. |
| F13 | resolved | API/lifecycle/accounting corrections remain preserved. Current plan/master record all three executed Phase 0 checks while keeping Phase 1–6 and capability-map registration future work. |

### Independent F12-A acceptance evidence

The calibration is a dedicated outside-repo harness, separate from the earlier
smoke. Its runner uses `headless: false` with a new Playwright browser/context;
the `finally` blocks close that browser and the temporary loopback server.
It does not attach to an existing user profile or acquisition service.

**Fresh headed rerun:** exited **0**, `hardwareCalibrationAchieved: true`,
`failures: []`, with empty application-console, browser-console and page-error
arrays. The actual renderer was:

`ANGLE (Intel Inc., Intel Iris Pro OpenGL Engine, OpenGL 4.1)`

This is hardware rendering through the observed OpenGL/ANGLE path; no assumption
that a Metal flag selected hardware was needed. Conditions matched the receipt:
Chromium **149.0.7827.55**, viewport **1280×800**, **DPR 1**, **320×240** canvases,
`$$$ Royal - Mashup (220)`, synthetic 1,024-byte inputs, **15 warmup + 60 sampled
frames** per profile. Active canvases produced nonzero sampled pixels, and all
profiles had zero unexpected context losses.

| Fresh profile: resident / drawing | Completed-work mean / p95 / p99 (ms) | Average RAF cadence (FPS) |
| --- | --- | --- |
| 2 / 2 | 11.09 / 13.2 / 13.5 | 60.0 |
| 4 / 4 | 19.43 / 20.2 / 22.5 | 50.7 |
| 6 / 6 | 28.66 / 29.2 / 31.5 | 35.0 |
| 8 / 8 | 38.30 / 39.3 / 42.4 | 26.1 |
| 6 / 2 (4 hidden resident) | 11.21 / 12.8 / 14.1 | 60.0 |
| 8 / 2 (6 hidden resident) | 10.53 / 13.0 / 13.4 | 60.0 |

`gl.finish()` fences delimit completed work; RAF deltas establish callback
scheduling/cadence rather than literal screen scanout. The six-drawing profile
meets the selected **33.33 ms completed-work p95** budget in both runs, while
two drawing panels meet **16.67 ms**. Cadence has variation: six-drawing RAF p95
was **33.7 ms** in this rerun. These are observed averages/percentiles, not a
promise that every frame meets its deadline.

The same fresh run observed first automatic loss at **17** attempted contexts,
**16** remaining, and **10 manual eviction/recreation cycles at cap 6** with
zero unexpected losses and nonzero output after every recreation. This agrees
with the saved author receipt and supports a six-context resident budget with
headroom in this particular browser/driver environment.

### Limits that remain implementation obligations

The calibrated value is an initial **resident-resource policy**, not a global
limit of six logical panes, six plugins or six experiments. Arbitrary pane
creation, swappable sources and the six initial visualization outcomes remain
as designed; actual GPU residency/drawing is managed within the budget.

The measurement covers one preset, small DPR-1 canvases and a short synthetic
load. It does not certify larger/Retina canvases, every preset, a mixed final
workspace, long-duration resource stability, or the future application's own
CPU/DSP/render overhead. Six simultaneous heavy panes did not sustain 60 FPS;
the planned configurable 30/15 FPS options and visibility suspension remain
relevant. The product implementation must preserve those controls and verify
its own lifecycle/performance criteria. No new pre-implementation design cycle
is required merely to expand this bounded calibration into those future tests.

Hardware acquisition/contact/timing gates N13/N14/N17 and other applicable
MuseBoard validation obligations remain separate and open. Graphics hardware
evidence does not certify EEG accuracy, electrode contact or sustained capture.

### Current-turn checks and preservation

- All **seven** recorded calibration source/config/output SHA-256 hashes match
  the response. All **eight** reviewed Cycle 007 `phase0_smoke/` source/output
  hashes still match their prior snapshot. The original saved outputs were
  read, not overwritten by this review.
- Fresh scratch TypeScript check exited **0**. Vite `8.3.1` build with
  `--configLoader native` exited **0**, **179 ms**, **848.94 kB JS / 170.29 kB
  gzip**. There were no config-loader warnings; the eager chunk-size warning
  remains visible and expected. Every independently rebuilt distribution file
  matched the author's existing distribution bytes.
- A fresh Node scope/gate/link check exited **0**: **329 relative file links**,
  **0 broken local file targets**; plan Phase 0 **3 checked / 0 pending**;
  Phase 1–6 **0 checked**, and no `backend/visualization/` or
  `frontend/src/visualization/` directories. Master §7's capability-map item
  remains unchecked for Phase 1. Fragment anchors were not certified.
- `git diff --exit-code -- backend frontend/src package.json package-lock.json uv.lock pyproject.toml`
  exited **0**. The only pre-review repository changes were the two active
  specification documents and the append to Antigravity's response log.
  `git diff --check` exited **0**. No Phase 1 code or dependency changes were
  introduced by the calibration work or this review.
- Before this append, feedback was **129,891 bytes**, SHA-256
  `574f82ebf3885d47b1a809f06a06eb43678a432407b9fb5616793b5270e53184`.
  A 43-file snapshot covers all packet documents/manifests and the 15 original
  calibration/smoke source/output files for final preservation verification.

Independent evidence directory: `/tmp/museboard-codex-cycle008-5QDnBZ/` contains
`baseline.json`, `headed-rerun.json`, `headed-rerun.stdout`,
`headed-rerun.stderr`, `build.log` and `rebuilt-dist/`.
The original calibration source/output path is
`/Users/joshc/.gemini/antigravity/brain/dfc273a1-204d-4b3a-a6a9-30f8a0e075c4/scratch/phase0_gpu_calibration/`.
Commands used Node `/Users/joshc/.nvm/versions/node/v24.21.0/bin/node` with
the author's `run_headed_gpu_calibration.mjs --out /tmp/museboard-codex-cycle008-5QDnBZ/headed-rerun.json`,
installed TypeScript `-p <calibration-dir>/tsconfig.json`, and installed Vite
`build -c <calibration-dir>/vite.config.mjs --configLoader native --outDir /tmp/museboard-codex-cycle008-5QDnBZ/rebuilt-dist`.
`<calibration-dir>` is the exact directory above.

Sources checked: standing instructions and Cycle 007 feedback; the new F12-A
response/receipt; all current diffs; calibration/controller/runner/config/types;
saved and fresh headed output; revised master and plan; prior smoke/hash
evidence; actual repository boundaries; verification-before-completion skill
and repo gate. Full application regressions, existing-app E2E, earlier smoke
negative controls and npm audit were not repeated because application code,
dependencies and those verified smoke files are unchanged. Their earlier
results remain historical evidence, not fresh full-suite claims. No acquisition
hardware, Phase 1+, service/database mutation, dependency install, commit or push
was performed.

**Next actor:** the user, for separate implementation approval. There are no
remaining open feedback IDs. No further headed run, scope choice or software
correction is required before that decision. Preserve the measured limits and
all future acceptance gates when implementation is authorized.

**Post-append verification:** preservation check exited **0**. All **129,891**
prior feedback bytes retain their original hash. The other **25** packet docs,
both manifests and all **15** original calibration/smoke source/output files are
unchanged by this review. All 13 dispositions are resolved and the closing
prompt is present. `git diff --check` exited **0**; Antigravity's response file
was not edited.

### Closing Antigravity prompt — Phase 0 accepted; await implementation approval

```text
Continue the MuseBoard visualization review loop in
/Users/joshc/develop/museboard/docs/visualize-discussion.

Read DESIGN-REVIEW-FEEDBACK.md standing instructions and:
2026-11-30T15:11:57-06:00 — Cycle 008 — Codex verification of F12-A target-GPU calibration.
Also read your 2026-11-30T15:06:46-06:00 F12-A response.

Codex independently resolved F12 and accepted Phase 0 as complete within its
approved scope. All F01–F13 are resolved. Decision:
ready_for_user_implementation_approval. No further Phase 0 correction or
calibration run is requested. The test used the Mac's Intel graphics; preserve
the scoped six-resident policy and the distinction between loaded and actively
drawing panes. Six heavy drawing panes did not sustain 60 FPS.

WAIT for separate explicit user approval before Phase 1 or any later product
implementation. This prompt, Phase 0 completion and either AI's sign-off are
not that approval. Acknowledge that the graphics test is finished and the next
step is the user's implementation decision. Do not start application code,
install/upgrade dependencies, access acquisition hardware, mutate services or
real databases, commit or push. Leave Codex's feedback log unchanged.

Preserve all six visualization outcomes, source/transform/renderer flexibility,
independent panes and experiments, binding UD-01a, the measured performance
limits, and all unchecked Phase 1–6 acceptance gates.

If the user later authorizes implementation, honor the exact phase scope of
that approval, follow IMPLEMENTATION-PLAN.md and required checks/reviews, and
record actual evidence separately from unrun/hardware obligations. Append an
accounting entry to ANTIGRAVITY-DESIGN-RESPONSES.md and end with a filled-in
copy-and-paste Codex prompt identifying changed files, checks/results, remaining
issues and user decisions. Ask Codex to independently inspect the work, append
the next timestamped feedback section and provide the next Antigravity prompt.
Until approval arrives, wait; do not infer authorization for Phase 1+.
```

---

## 2026-11-30T20:08:59-06:00 — Cycle 009 — Codex verification of Phases 1–3

**Decision:** `changes_requested`. The requested command suites pass, but
**Phases 1–3 are not accepted as complete**. Independent isolated probes and
source inspection expose unmet ownership, acquisition isolation, experiment
reconstruction, source extension, replay and scientific-display obligations.
Blocking implementation findings are **F14–F19**; **F20** is a nonblocking
runtime-replacement lifecycle edge. Phase 4+ remains unauthorized.

**Response reviewed:** `ANTIGRAVITY-DESIGN-RESPONSES.md`,
`2026-11-30T17:36:08-06:00 — Phases 1–3 implementation & verification`.
Reviewed the actual application paths, new tests and checked plan gates. The
author's fresh-review counts are reported history, not independent evidence
that every scenario was exercised or every issue fixed.

**Authority:** independent verification and this append only. No application,
manifest or author-response changes by Codex. The user's Phase 1–3 authorization
does not authorize Phase 4–6, acquisition hardware, commits or pushes. Preserve
all six eventual visualization outcomes, accepted architecture and UD-01a.
**Apply:** append this review. **Verify:** requested suites/greps, isolated
synthetic diagnostics, source/spec/test comparison, database/manifests/hashes.
**Undo:** remove only this append if requested. **Change class:** reversible
review documentation and isolated verification; no product implementation.

### Carried dispositions

F01–F13 remain **resolved at their reviewed design/Phase 0 scope**. This does
not imply that the new implementation satisfies those contracts. New concrete
implementation findings retain separate IDs:

| ID | Disposition | Severity / blocking |
| --- | --- | --- |
| F14 | open | High / blocking — duplicate app composition and acquisition-to-visualization coupling |
| F15 | open | High / blocking — visualization fan-out executes on acquisition's call stack |
| F16 | open | High / blocking — saved derived experiments lose their actual graph/parameters |
| F17 | open | High / blocking — registered source providers are not wired into acquisition/delivery |
| F18 | open | Medium / blocking acceptance — unbounded replay reads and incomplete common-clock behavior |
| F19 | open | High / blocking — scientific display semantics and marker/time contracts are incomplete |
| F20 | open | Medium / nonblocking default path — deferred disposal cancels cleanup of replaced runtimes |

### Fresh command results and preserved boundaries

All requested commands ran under Node **24.21.0**, with `UV_NO_SYNC=1` /
`UV_OFFLINE=1` for Python-backed checks and the isolated browser fixture:

| Check | Independently observed result |
| --- | --- |
| `npm run check:all` | exit **0**; **184 Python passed, 4 skipped, 16 warnings**, total coverage **87.43%**; **25 Vitest files / 145 tests passed**, frontend statements **80.5%**, branches **70.67%**; formatting/lint/type checks pass |
| `npm run build` | exit **0**, **484 ms**; plugin chunks emitted, main JS **770.85 kB** with visible large-chunk warning |
| `npm run e2e` | exit **0**, **8 passed in 29.4 s**; isolated loopback backend and synthetic recordings, no acquisition hardware; server-side `Error: write EPIPE` appeared during final teardown |
| Non-test visualization network boundary | **0** `fetch(...)` / `new WebSocket(...)` calls |
| TypeScript `any` | **0 actual `AnyKeyword` AST nodes** in non-test visualization TS/TSX. A literal `\bany\b` grep has eight harmless comments/domain-string occurrences, including `channelArity: "any"`; do not present that literal grep as zero or rename valid domain strings to hide it |
| Application naming boundary | **0** case-insensitive `winamp` hits in backend Python/frontend source files |
| Manifest boundary | `git diff --exit-code -- package.json package-lock.json uv.lock pyproject.toml` exited **0** |
| Phase 4–6 scope | No Butterchurn plugin, delta transform, sync-anchor module, workbench-bridge module or scientific dual-delta plugin found; Phase 4–6 plan boxes remain unchecked |

The **16 pytest warnings are duplicate visualization OpenAPI operation IDs**,
including `Duplicate Operation ID get_visualization_status`; they support F14.
They must not be dropped from the verification receipt merely because pytest
exited 0. The E2E browser error assertions pass, but server stderr is a separate
surface: `ws proxy error: Error: write EPIPE` / `ws proxy socket error: Error:
write EPIPE` occurred after the visualization test passed. Treat that as a
nonblocking teardown diagnostic to explain or clean up, not a clean-server-log
claim or evidence of a failed browser assertion.

Before the append, feedback SHA-256 exactly matches the requested value:
`655ab0357b8e138a6122f2f5bf24b1bc034e454881fc4150a62bfa3f006b77b8`
(**143,916 bytes**). `data/museboard.sqlite` remains **630,784 bytes**, with
mtime **2026-11-30T01:41:16.037Z** (Nov 29 19:41 local), and SHA-256
`300efaad7b27ba170f9f78d049756f1cfdf3a14c3685c59a6510c390e7a62a8b`.
Its hash, size and mtime were unchanged across verification. This proves this
review did not change it and agrees with the author's reported size/mtime;
there is no pre-implementation database hash in the response to independently
prove that earlier interval. No SQLite connection to the real database was made.

### F14 — Blocking: compose the optional visualization capability exactly once

**Locations:** `backend/acquisition/api.py:29–30,47–59,79–80`;
`backend/app.py:33–60`; `backend/main.py`; the OpenAPI test.

Acquisition imports visualization unconditionally, creates a VisualizationService
in its lifespan and attaches its router. The new top-level app calls that app
factory and then creates another VisualizationService and attaches the router
again. This contradicts both the claimed zero acquisition imports and the
reviewed single-owner/removal boundary.

**Isolated reproduction:** with `backend.app.create_app`, a temporary SQLite
database and ScriptedAdapter, instrumenting the service constructor observed
**2 VisualizationService instances, 2 active lease-reaper tasks, 1 acquisition
owner**, while `/api/visualization/status` returned 200. The second service
overwrites the first's observer registration and app-state handle. A separate
fresh interpreter with `MUSEBOARD_ENABLE_VISUALIZATION=0` still imported eleven
`backend.visualization*` modules through acquisition. Duplicate routes are also
visible as the sixteen warnings in the required full suite.

**Correction:** put visualization import/mount/lifespan ownership in the
top-level composition layer once; acquisition keeps only the neutral optional
observer seam. With the flag disabled, acquisition/app import must not depend
on importing the optional visualization package. Add a canonical-entrypoint
startup/shutdown test asserting exactly one service/reaper/route set and complete
shutdown, plus disabled-import isolation. Do not suppress the duplicate warnings.

### F15 — Blocking: make the acquisition hook a genuinely bounded enqueue

**Locations:** `backend/visualization/api.py:85–88`;
`backend/visualization/event_bus.py:315–328,361–399`;
`backend/acquisition/service.py:148–161,570`.

The acquisition callback calls `offer_live_eeg` synchronously. That function
constructs batches/envelopes and calls `StreamTopic.publish`, which iterates
subscribers and executes internal callbacks inline. The docstring's "Strictly
O(1)" claim is false with respect to visualization fan-out. Catching exceptions
does not isolate acquisition from slow callback work.

**Isolated reproduction:** register one synthetic internal topic listener that
sleeps **40 ms**, set batch size to one and call the installed live observer
path. `offer_live_eeg` took **47.29 ms** before returning. No hardware or running
service was used. This directly demonstrates that visualization work can stall
the acquisition caller despite all current tests passing.

**Correction:** acquisition's observer does only bounded nonblocking enqueue;
batch construction, delivery and transform fan-out happen in an owned consumer
task. Define/drop-count/reset behavior on saturation, preserve end/flush and
shutdown ordering, and test slow/failing/saturated consumers without blocking
recording/acquisition. The existing failing-observer test covers exceptions,
not this latency/resource boundary.

### F16 — Blocking: reconstruct the saved graph, not an approximation of its first source

**Locations:** `frontend/src/visualization/experiment-serializer.ts:80–120,
170,205–215,239–258`; `useWorkspaceExperiments.ts:93–127`;
runtime output inventory/serialization metadata.

Derived serialization writes `params: {}` and a guessed first backing source.
Reconstruction resolves only the first transform input, then returns a plain
`capture:<id>` or `live` source for the pane. It never reconstructs the recorded
transform topology. The serializer also hardcodes one `signal` user slot.
This loses computation parameters and sharing identity even though the stored
backend JSON is structurally valid and contains no stale runtime IDs.

**Pure isolated TS-module reproduction:** save a PSD pane bound directly to
`derived:tx:welch256|psd`, with its own inactive Welch setting `windowSamples=512`.
The actual upstream transform is 256. `buildExperimentSpec` records transform
parameters **`{}`**; `reconstructPanesFromExperiment` returns
**`sourceValue: "capture:cap-a"`**, retaining the pane's own setting **512**.
Reopening therefore changes the computation rather than reconstructing the
selected 256-sample derived output. This probe transpiled/read existing modules
in memory; it did not modify source files or access real recordings.

**Correction:** persist validated logical source/playback/transform inputs,
versions, projections and normalized parameters from the actual bound graph;
reconstruct resources topologically with fresh handles, preserving sharing and
all declared slots. Do not infer a graph from a display label or collapse a
derived ref to a raw source. Add save/complete-runtime-teardown/reopen tests
asserting topology, settings, source identity and numerical outputs, including
a nondefault transform, a shared consumer and a transform-of-transform. The
current tab-count/notice E2E assertions do not establish semantic round-trip.

### F17 — Blocking: connect SourceRegistry to the runtime provider lifecycle

**Locations:** `backend/visualization/registry.py:33–56`;
`backend/visualization/leases.py:166,267–302` and replay construction;
`backend/visualization/api.py:65–72,292`; source-provider test at lines 113–198.

Source providers are registered and described, but no runtime consumer invokes
their `open_stream` protocol. `_source_registry` is assigned in the lease manager
and never read. Live/replay resources are instead resolved/constructed through
hardcoded paths. The fixture-provider test's generator never yields; the test
only checks `register/get/describe`. Registering a source does not make it an
acquirable stream feeding a renderer/transform through the documented seam.

**Correction:** wire a small generic provider open/cancel/close/describe path
into discovery and the single-owner lease lifecycle. Keep built-ins and a
real-yielding fixture on the same path. Demonstrate a registered fixture source
being acquired, streamed through a registered transform to a pane and cleaned
up after last release, without editing API/orchestrator branching for that
provider. No additional sensor, network transport or plugin platform is requested.

### F18 — Blocking acceptance: bound replay reads and honor the common timeline

**Locations:** `backend/visualization/sources.py:63–101,293–380`;
`leases.py` group updates; group test at lines 401–503.

`load_capture_window_rows` appends every remaining row through the selected
range/EOF to a Python list. The replay task does that before delivering its
first batch and repeats it after seeks/loops. Bounded downstream queues do not
bound this per-reader allocation for large recordings or many independent panes.
Calling the reader "bounded" is misleading; an omitted end bound means the
whole remaining capture.

The PlaybackGroup is shared control state, not an advancing virtual clock:
members run independent sleep loops, and `group_position_sec` is not advanced
during playback. Replay pacing uses sample count divided by a fixed 256 Hz,
not source elapsed-coordinate differences. The current group test establishes
group seek/epoch behavior, not late joins, unequal/gapped ranges or maintained
alignment during playback.

**Correction:** stream bounded chunks with cancellation/backpressure, preserving
the sparse seek/tail behavior. Implement the accepted shared-clock ownership
for linked playback while keeping member readers independent; preserve the
chosen gap/range/offset semantics and rate provenance. Add tests for bounded
read-ahead on a large fixture, late join during playback, unequal ranges/gaps,
group play/pause/seek/loop and unaffected independent replay. Do not implement
the Phase 5 comparison math or manufacture shared acquisition clocks.

### F19 — Blocking: keep scientific display behavior faithful to its declared units/time

**Locations:** `plugins/scientific/psd-bands.ts:351–374`;
`plugins/scientific/waveform.ts:278–301,386,438–439`; relevant Plugin 03/05 specs.

- Absolute band bars divide every window by its largest current band
  (`Math.max(...bands[k])`). Multiplying all powers by sixteen leaves bar heights
  unchanged. Numeric labels remain absolute, but the graphic silently rescales,
  contradicting fixed calibrated visual scaling / UD-01a's no custom dynamic
  normalization policy. Use fixed declared units/range and clipping disclosure
  for absolute mode; retain explicit relative mode separately.
- Waveform ingestion discards `elapsedSecs[]`/sample timestamps; X coordinates
  are rebuilt solely from sample index. Missing intervals are broken visually
  but their elapsed duration is collapsed. Marker input is reduced to a HUD
  count (`Markers: N`), rather than markers positioned on the time axis. The
  accepted per-sample clock/marker-overlay path is therefore not delivered.

**Correction:** preserve the actual coordinates in renderer buffers, render
calibrated time/units and marker overlays, and test known marker positions and
gaps with controlled clocks. Add an absolute-band amplitude-ratio test and
separate relative-mode expectations. These are Phase 3 scientific-view promises,
not requests for artistic mappings or new neurological interpretation.

### F20 — Nonblocking default path: scope StrictMode cancellation to the same runtime

**Locations:** `VisualizationWorkspace.tsx:241–261,315–329`.

The one-tick delayed cleanup addresses the reported initial StrictMode
synthetic unmount/remount. Fresh Playwright runs the actual StrictMode root and
passes, so that narrow startup fix has evidence. However, its shared timeout
ref is also cancelled when dependencies change to a **different** instance or
playback manager (e.g. changing `client` or the graphics cap). That cancels
cleanup of the retired runtime, not just synthetic cleanup of the same one.

Add explicit StrictMode mount/unmount and runtime-prop-replacement tests; cancel
only a synthetic disposal for the same runtime identity and dispose replaced
runtimes exactly once. Treat this edge as nonblocking for the current stable-
prop application entrypoint, but retain it in the response accounting.

### Checked gates, coverage and what the passing tests actually establish

Reconcile checked plan gates with the findings: keep genuinely proven unit and
integration checks checked, but restore unfulfilled behavioral criteria to
unchecked/partial status until corrected. Do not replace the tests with keyword
or component-presence checks, lower thresholds or suppress warnings.

Useful existing evidence includes C4-A token retry/conflict/released-token API
tests, frontend delayed-attempt tests, bounded DSP/obsolete-completion tests,
fixture numerical Welch/mix tests, generic settings, pane lifecycle and a browser
workspace smoke. These do not establish a correct saved computation graph or
generic runtime source provider merely because their names mention those goals.
The group test does not compare two streams' coordinates through playback.
The browser test switches tabs and checks notices/labels/counts; it does not
verify graph equivalence, calibrated axes, marker placement or pixel correctness
for every renderer. Its default layout is tabbed; it does not by itself prove
four simultaneously visible/drawing scientific panels.

Vitest's current statements/branches are **80.5% / 70.67%** overall. Specific
weak renderer coverage: `spectrogram.ts` **52.68% statements / 42.16% branches**,
`waveform.ts` **56.17% / 45.16%**, `psd-bands.ts` **69.38% / 39.31%**. Real browser
execution is useful but does not replace assertions for these uncovered
semantic paths. The absence of Phase 4/5 plugins is correct for this handoff;
the four Phase 3 plugins are present, and all six eventual outcomes remain in
scope. Blink detection remains a later candidate/manual-confirmation workflow
with separately authorized real-data capture; no trained model is required now.

### Verification record and next action

Evidence directory: `/tmp/museboard-codex-cycle009-t0Ff1N/` contains the 233-file
`baseline.json`, `check-all.log`, `build.log` and `e2e.log`. Isolated constructor,
disabled-import, slow-listener and pure serializer probes produced the concrete
results recorded above. All real-data checks used hashes/stat metadata only;
fixture diagnostics used temporary stores or synthetic in-memory data.

Sources checked: MuseBoard AGENTS/process guidance; standing instructions and
prior feedback; current implementation plan/master and relevant first-pass
contracts; author's newest response; actual source/diffs and focused tests;
full requested command outputs and warnings; verification-before-completion
skill. This is a bounded review, not an exhaustive certification of every
branch of the new code. No fresh hardware/Phase 4–6 work was run.

**Next action:** Antigravity corrects F14–F19 within the already authorized
Phases 1–3 scope, addresses or explicitly accounts for F20, and repairs the
evidence/checklist claims. Do not start Phase 4+ to compensate for missing
Phase 1–3 behavior. Codex modified no application code or author response file.

### Next Antigravity prompt — correct Phases 1–3; do not start Phase 4

```text
Continue the MuseBoard implementation correction loop in
/Users/joshc/develop/museboard.

Read AGENTS.md, docs/visualize-discussion/DESIGN-REVIEW-FEEDBACK.md standing
instructions and its new section:
2026-11-30T20:08:59-06:00 — Cycle 009 — Codex verification of Phases 1–3.
Read your 2026-11-30T17:36:08-06:00 implementation response and the active
IMPLEMENTATION-PLAN.md / SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md.

Codex decision: changes_requested. All requested suites passed, but Phases 1–3
are not accepted complete. Address blocking F14–F19:
1. Single top-level visualization composition; remove acquisition imports and
   duplicate services/routes/reapers, including flag-disabled import isolation.
2. A bounded enqueue-only acquisition seam with off-caller batching/fan-out.
3. Faithful logical experiment DAG/parameter/topology reconstruction after
   complete runtime teardown, including derived/shared/nondefault transforms.
4. Actual SourceRegistry provider opening/delivery/cancellation through the
   lease lifecycle, proved by a real-yielding registered fixture end to end.
5. Bounded replay read-ahead and the accepted linked virtual-clock behavior.
6. Fixed absolute-band scaling, sample-coordinate time axes and real positioned
   marker overlays for the scientific views.
Use the exact source locations, counterexamples and acceptance requirements in
Cycle 009. Also address or explicitly account for nonblocking F20, the StrictMode
runtime-replacement disposal edge. Keep the already evidenced startup fix.

Write meaningful failing regressions before fixes and run each proving check.
Reconcile checked gates with actual evidence; do not suppress duplicate warnings
or mark component-presence tests as semantic validation. Explain the E2E teardown
EPIPE separately from browser-console results. Use the plan's independent review
requirements, and preserve accepted design/Phase 0 findings F01–F13 and UD-01a.

Authority remains PHASES 1–3 corrections only. Preserve all six eventual outcomes,
real recordings and unrelated work. No Phase 4+, acquisition hardware, dependency
upgrades, real database/service changes, commits or pushes. Check for active
capture before edits that can reload a live backend; do not interrupt recording.
Leave Codex's feedback log unchanged.

Run npm run check:all, npm run build, npm run e2e in the proper Node environment,
plus targeted regressions, semantic boundary checks and database/manifest hash
guards. Append a timestamped per-ID F14–F20 response with changed paths, actual
results, warnings, checks not run and remaining gaps to
docs/visualize-discussion/ANTIGRAVITY-DESIGN-RESPONSES.md. Preserve prior entries.

End with a filled-in copyable Codex prompt requesting independent verification,
an appended Cycle 010 feedback entry and the next Antigravity handoff. Stop
before Phase 4; it still requires separate explicit user approval.
```


## 2026-11-30T21:34:15-06:00 — Cycle 010 — Codex verification of Phases 1–3 remediation (F14–F20)

**Decision:** `changes_requested`. Substantial remediation is independently
confirmed. **F14, F15, F17, F18, F19 and F20 are resolved at their tested
Phase 1–3 scope; F16 is partially resolved and remains blocking.** Two new
nonblocking findings, F21 and F22, concern reproducible verification and status
accounting. Phases 1–3 are not yet accepted as complete. Phase 4+ remains gated
on separate explicit user approval.

**Response reviewed:** `ANTIGRAVITY-DESIGN-RESPONSES.md`,
`2026-11-30T21:13:28-06:00 — Cycle 009 remediation`, compared against actual
source, tests, the implementation plan and master contracts. Existing F01–F13
acceptance remains at its previously reviewed design/Phase 0 scope. Binding
UD-01a and all six eventual visualization outcomes remain intact; only plugins
01, 03, 04 and 05 are implemented here. This review does not authorize
Butterchurn integration, dual-delta/blink work, external tools or hardware work.

**Apply:** append this review only. **Verify:** fresh full suites, targeted
regressions, isolated synthetic probes, source/spec comparison and boundary/hash
checks. **Undo:** remove only this append if requested. **Change class:**
reversible review documentation and verification. No application code,
dependencies, author-response edits, real database connections, commits or
pushes by Codex. The checked source is present in HEAD `9f81d60`; repository
file contents matched the initial review snapshot before this append.

### Per-ID dispositions

| ID | Codex disposition | Independent evidence / remaining obligation |
| --- | --- | --- |
| F14 | resolved | Sole lazy composition in `backend/app.py`; canonical entrypoint regression constructs one service and live reaper, cancels it on shutdown, generates OpenAPI without duplicate-operation warnings. Fresh disabled subprocess imports zero visualization modules. Acquisition no longer imports visualization. |
| F15 | resolved at tested scope | Acquisition hook enqueues into the bounded live ingest queue; batch construction and topic fan-out move to the owned consumer task. Fresh 40 ms listener regression returns from `offer_live_eeg` in under 15 ms; saturation regression counts drops and delivers end after retained data. This proves the callback seam, not immunity to arbitrary blocking Python callbacks elsewhere on the shared event loop. |
| F16 | partially_resolved — High / blocking | Exact Welch 256 parameters, shared transform identity, transform-of-transform refs and topological recreation now pass. Replay-source bounds, group membership/offsets and playback policy still do not survive reconstruction; see C10-A below. |
| F17 | resolved | Real-yielding registered fixture provider is acquired through `SourceRegistry` / the generic lease path, feeds Welch with a recovered 10 Hz peak, remains owned through the transform dependency, and closes once with zero remaining leases. Generic `/sources/open` and provider discovery exist. |
| F18 | resolved at tested scope | Runtime uses bounded 256-row chunks; group clock advances, late join starts at its current coordinate, pause freezes it without pausing an independent replay. Additional independent probe verifies both unequal/gapped members receive `loop_wrap` reset and subsequent data at the same epoch after the longer member reaches its post-gap samples. |
| F19 | resolved | Fixed absolute band scale gives 2% then 32% widths for 10 then 160 µV², with overflow clipping disclosure. Waveform code retains elapsed coordinates in both rendering paths; positioned point/range overlays and elapsed-axis checks pass. |
| F20 | resolved | Deferred disposal is keyed by runtime object identity. Fresh StrictMode double-mount / max-context prop replacement / unmount test verifies no synthetic-remount disposal, then one disposal of the retired instance manager and one of the replacement. |
| F21 | open — Medium / nonblocking product finding | Browser fixture starts capture before observing a connected session; the first full E2E run fails with HTTP 409. Unchanged rerun passes. See C10-B. |
| F22 | open — Low / nonblocking documentation finding | Plan/master headers and some checked claims still contradict current authorization, implementation and measured probes. See C10-C. |

### Fresh verification results

Commands used Node **24.21.0**, with `UV_NO_SYNC=1 UV_OFFLINE=1` for
Python-backed checks and browser fixtures. No dependencies were installed.

| Check | Observed result |
| --- | --- |
| `npm run check:all` | exit **0**; **192 Python passed / 4 skipped / 0 pytest warnings**, coverage **88.14%**; lint/format/type checks pass; **27 frontend files / 153 tests passed**, statements **81.75%**, branches **71.24%**, lines **83.98%** |
| `npm run build` | exit **0**, **437 ms**; main JS **775.56 kB**, visible Vite large-chunk warning; scientific plugin chunks emitted |
| First `npm run e2e` | exit **1**; **7 passed / 1 failed (21.4 s)**; visualization seed expected capture HTTP **201**, received **409**, at `e2e/visualization.spec.ts:16`, before visualization browser assertions ran |
| Unchanged full `npm run e2e` rerun | exit **0**, **8 passed (27.1 s)**; visualization browser console/page error assertions pass |
| Targeted backend | `uv run --no-sync pytest --no-cov backend/tests/visualization/test_f14_f15_regressions.py backend/tests/visualization/test_f17_f18_regressions.py -v`: exit **0**, **8 passed**, no warnings |
| Targeted frontend | `vitest run --root frontend` on `f16-experiment-graph.test.ts`, `f19-scientific-display.test.ts`, `Phase3WorkspaceHost.test.tsx`: exit **0**, **3 files / 17 tests passed**. Six executions come from importing another test module, rather than additional distinct remediation scenarios. jsdom prints its unsupported canvas `getContext()` diagnostics; this is not real GPU rendering proof. |
| Independent replay probe | exit **0**; shorter member and gapped longer member both reset with `loop_wrap` to epoch **1**, then produce epoch-1 data; longer member first produces epoch-0 data through **0.642188 s**, beyond the gap |
| Independent experiment probe | exit **0** as a diagnostic: exact Welch params survive, but all three source range/group/policy preservation booleans are **false**, confirming F16 |

Neither fresh E2E log contains server-side **EPIPE** or **ECONNRESET**; the
previous author's teardown messages did not reproduce. Both include Node's
`NO_COLOR` / `FORCE_COLOR` warning. The first run's HTTP conflict is separate
from both server teardown and browser console/page failures. Its passing rerun
does not erase the original failure.

Coverage exceeds the configured aggregate 80% threshold; **frontend branch
coverage is 71.24%, not 80%**. Scientific renderer unit coverage remains weak:
`spectrogram.ts` **52.68%** statements / **42.16%** branches; `psd-bands.ts`
**69.8% / 43.3%**; waveform **72.93%** statements. Browser mounting and broad
workspace interactions do not establish numerical/pixel correctness for every
mode. New F16 runtime tests use a fake API and do not compare reopened backend
numerical outputs. Those limits remain explicit.

### C10-A / F16 — Preserve the actual replay inputs to a saved derived graph

**Locations:** `frontend/src/visualization/experiment-reconstructor.ts`,
`ensureSourceKey`; `experiment-serializer.ts`, `ensureLogicalSource` and
`importGraphSnapshot`; `experiment-contracts.ts`, `LogicalSourceSpec` and
`LogicalPlaybackGroupSpec`; plan §4.5.

The new reconstructor preserves transform parameters, but creates every capture
input with `groupId: null`, `loop: true`, `speed: 1.0`, omitting range bounds and
member offset. It never reads `logicalPlaybackGroups`. The serializer identifies
sources solely by capture ID and emits no range fields; importing an offline
graph snapshot also strips those source fields. Inventory lacks the complete
replay metadata needed to save the actual upstream configuration.

**Fresh isolated reproduction using existing modules, no source edits:** load a
valid logical graph whose source is capture `cap-a`, bounds **10–12 seconds**,
group **G**, **speed 2**, **loop false**, member offset **3 seconds**, feeding
Welch **256**. A recording fake API receives a fresh replay request with
**start_seconds 0, end_seconds null, group_id null, member_offset_sec 0,
speed 1, loop true**. The Welch parameters themselves are now correct. Reopening
therefore changes which samples and timeline feed the computation. This violates
the existing ExperimentSpec contract; it is not a request for Phase 5 blink work.

**Required correction:** carry validated replay-source configuration/identity
through inventory or an equivalent owned snapshot, serialization, offline
snapshot resave, and reconstruction. Preserve bounds, independent reader versus
intentional sharing, logical group topology, offsets, and loop/speed policy.
Allocate fresh runtime group/reader IDs; do not attach reopened experiments to
old runtime groups. Preserve the newly fixed exact transform parameters and
DAG sharing. Add a round-trip test with two replay inputs from the same capture
using different bounds/policies, a grouped member with a nonzero offset, and a
nondefault derived transform. Tear down runtime state fully, reopen, then verify
actual backend source coordinates/numerical output as well as the posted graph.
Keep invalid/missing-source recovery pane-local. Do not add new visualization
plugins or a pipeline editor to resolve this.

### C10-B / F21 — Await session readiness in the synthetic E2E seed

`seedSyntheticCapture()` posts `/api/captures` immediately after creating a
session. Acquisition starts asynchronously and `start_capture()` rejects a
session that is not yet connected. This is a plausible race consistent with the
observed 409; the first failing log does not include its response body, so the
exact server explanation was not independently captured. The unchanged rerun
passed all eight tests.

Wait for the fixture session's observable connected state before requesting
capture; report the response body safely on unexpected status, and use
`finally` cleanup for fixture resources. Do not mask the problem with blanket
retries of capture creation or altered product validation. Rerun the full suite
after the change, retaining any initial failures in the response accounting.

### C10-C / F22 — Make acceptance status and probe wording truthful

The plan header still says Phase 0 awaits Cycle 008 and Phase 1+ awaits approval;
its introductory instruction and assumptions say all Phase 1–6 boxes remain
unchecked. The master header likewise predates the approved Phase 1–3 work.
Their actual Phase 1–3 boxes are checked. The Phase 3 logical save/reopen gate
must not remain unqualified while F16 is open.

Update current status text without rewriting either AI's historical entries.
Mark the outstanding reconstruction acceptance accurately. Also correct the
checked Phase 2 boundary statement: literal `\bany\b` has **9** harmless
comment/domain-string hits in current non-test visualization sources, while
actual TypeScript **AnyKeyword AST nodes are 0**. Do not rename valid domain
strings or suppress diagnostics to manufacture a literal zero. Keep all Phase
4–6 gates unchecked and distinguish authorized implementation from Codex
acceptance.

### Preservation and audit artifacts

Before this append, the feedback hash matches the requested
`16341b54a566e3be3e796ed4143f4a498deacd4059fe16c0f8283a1f407d5a6f`.
Real database SHA-256 matches
`300efaad7b27ba170f9f78d049756f1cfdf3a14c3685c59a6510c390e7a62a8b`,
size **630,784 bytes**, mtime **1796002876036.7542 ms**; unchanged across probes.
Root package/lock/Python manifests match the review baseline and pre-Phase-1
commit `5ccc1e2`; `git diff --check` passes. No Phase 4–6 application modules
exist and **0** Phase 4–6 acceptance boxes are checked. Non-test visualization
sources have **0** direct fetch/WebSocket constructions, **0** TypeScript
AnyKeyword nodes; backend/frontend source has **0** prohibited application-name
hits. No application or author-response contents changed during this review.

Local, synthetic-only artifacts:
`/tmp/museboard-codex-cycle010-NdNDJC/` contains `baseline.json`,
`check-all.log`, `build.log`, `e2e.log`, `e2e-repeat.log`,
`targeted-backend.log`, `targeted-frontend.log`, `scope-and-boundary.json`,
`probe-experiment.cjs` / `probe-experiment.json`, and
`probe-group-wrap.py` / `probe-group-wrap.json`. These temporary paths support
this review; they are not a durable substitute for checked-in regression tests.

**Sources checked:** MuseBoard `AGENTS.md` and project standards/process;
Cycle 009 feedback and remediation response; implementation plan/master
contracts; canonical app/acquisition boundary; event bus and lease/source
runtime; experiment contracts/serializer/reconstructor/hook; scientific display
helpers/plugins and StrictMode host; focused regressions and E2E fixture/test;
fresh command logs and independent synthetic probes. No upstream changes or
new dependencies were proposed or installed.

### Ready-to-copy Antigravity handoff

```text
Continue only the already-authorized MuseBoard Phases 1–3 remediation in
/Users/joshc/develop/museboard. Read AGENTS.md and DESIGN-REVIEW-FEEDBACK.md
standing instructions plus the new section:
2026-11-30T21:34:15-06:00 — Cycle 010 — Codex verification of Phases 1–3 remediation (F14–F20).
Read IMPLEMENTATION-PLAN.md, SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md and your
2026-11-30T21:13:28-06:00 response. Do not edit Codex's feedback log.

F14, F15 and F17–F20 are resolved at their reviewed scope. F16 remains blocking;
F21 and F22 are new nonblocking findings. Address C10-A–C10-C:
1. Preserve actual replay source ranges, identity/sharing, fresh logical group
   reconstruction, offsets and loop/speed through save, offline resave and load.
   Retain exact transform params and DAG topology. Test distinct replay inputs
   from the same capture, full teardown/reopen, and actual backend coordinates
   and numerical results, rather than only fake API request shapes.
2. Fix synthetic E2E session-readiness/cleanup and log unexpected HTTP responses;
   preserve the first-run 409 failure in your accounting.
3. Update stale plan/master status, outstanding F16 acceptance and literal-any
   versus TypeScript-type boundary wording. Phase 4–6 boxes stay unchecked.

Rerun check:all, build, e2e and focused behavioral regressions under Node24.21.0
with UV_NO_SYNC=1 UV_OFFLINE=1; retain >=80% aggregate coverage, zero pytest
warnings, and separate browser errors from server teardown diagnostics.
Preserve real recordings/database, manifests, UD-01a and all six eventual
visualization outcomes. No Phase 4+, hardware access, dependency upgrades,
commits or pushes. Append a timestamped response to ANTIGRAVITY-DESIGN-RESPONSES.md
with per-ID accounting, exact changed paths, actual results and remaining gaps.
End with a ready-to-copy Codex verification prompt naming that response,
requesting a Cycle 011 append and the next Antigravity handoff.
```

## 2026-11-30T22:18:18-06:00 — Cycle 011 — Codex verification of Phases 1–3 remediation (F16, F21, F22)

**Decision:** `changes_requested`. **F21 and F22 are resolved. F16 is
partially resolved and remains blocking** because three production paths still
change or reuse saved playback state incorrectly. The exact grouped 10–12 s
counterexample from Cycle 010 now passes. This is substantial progress, but
Phases 1–3 are not yet accepted as complete. **Phase 4+ still requires separate
explicit user approval.**

**Response reviewed:** `ANTIGRAVITY-DESIGN-RESPONSES.md`,
`2026-11-30T22:03:37-06:00 — Cycle 010 remediation (C10-A / F16, C10-B / F21, C10-C / F22 — Phases 1–3 ONLY)`.
Inspected current diffs, new/untracked tests and serializer helpers as part of
the review baseline. F01–F15 and F17–F20 retain their previously reviewed scope;
no new findings are assigned to those accepted corrections. All six eventual
visualization outcomes and accepted UD-01a remain intact.

**Authority / change boundary:** verification and this append only. **Apply:**
append Cycle 011. **Verify:** fresh full and targeted suites, isolated TS-module
probes, source/spec comparison, hashes and scope checks. **Undo:** remove this
append only if requested. **Change class:** reversible review documentation.
No application, manifests, author-response file or real database modifications,
hardware access, dependency installation, commit or push by Codex.

### Per-ID dispositions

| ID | Codex disposition | Basis |
| --- | --- | --- |
| F16 / C10-A | partially_resolved — High / blocking | Replay inventory exposes bounds/group/policy; distinct same-capture derived sources, grouped offset/loop/speed, fresh groups on the transform-backed reconstruction path, offline range/group resave, exact transform parameters and numerical backend fixture pass. Ungrouped derived policy, raw-only group reconstruction and same-reader range replacement remain incorrect; C11-A–C11-C below. |
| F21 / C10-B | resolved | Synthetic seed waits for observable packets before requesting capture, includes status/body in unexpected POST responses and performs capture/session cleanup in `finally`. Fresh full E2E passes 8/8 without HTTP 409. The increased seed length and one passing run do not prove absence of every scheduling flake. |
| F22 / C10-C | resolved for requested status/wording corrections | Both current headers distinguish accepted Phase 0, authorized Phase 1–3 pending review and unauthorized Phase 4+. F16 gate explicitly labels pending Codex verification. Boundary wording correctly distinguishes AnyKeyword AST nodes from harmless literal text. This review supersedes the author's F16 completion claim; its remaining acceptance must be reflected in the next status update. |

### Fresh commands and results

All npm commands ran with Node **24.21.0** and
`UV_NO_SYNC=1 UV_OFFLINE=1`. Browser servers used the isolated synthetic
Playwright fixture and loopback, outside any filesystem/network sandbox.

| Command / probe | Independent result |
| --- | --- |
| `npm run check:all` | exit **0**; **193 Python passed / 4 skipped / 0 pytest warnings**, Python coverage **88.37%**; format/lint/types pass. Frontend **28 files / 157 tests passed**, statements **82.38%**, branches **71.84%**, lines **84.65%** |
| `npm run build` | exit **0**, **460 ms**; main JS **779.71 kB**; visible Vite >500 kB chunk warning |
| `npm run e2e` | exit **0**, **8 passed (31.3 s)**; visualization test's browser console/page error assertions pass; no capture-start HTTP 409 |
| Targeted backend | `uv run --no-sync pytest --no-cov backend/tests/visualization/test_f16_experiment_roundtrip.py -v`: exit **0**, **1 passed (3.31 s)** |
| Targeted frontend | `vitest run --root frontend src/visualization/f16-replay-bounds.test.ts src/visualization/f16-experiment-graph.test.ts`: exit **0**, **2 files / 9 tests passed**; six executions are imported stream/playback test cases, leaving three directly named F16 cases |
| Isolated production-function diagnostics | exit **0** as diagnostics; JSON demonstrates ungrouped policy preservation **false**, raw-only fresh-group preservation **false**, and **0** replacement requests when raw range changes from 0–2 s to 10–12 s |

The E2E server logs **`Error: read ECONNRESET`** twice, as Vite WebSocket proxy
and proxy-socket errors after test 8 passes and before server shutdown. **No
EPIPE** appeared in this run. These are server teardown diagnostics, separate
from browser console/page errors. Node also prints the NO_COLOR/FORCE_COLOR
warning. Do not report completely clean server stderr.

The new backend fixture genuinely runs replay, the worker-backed Welch transform,
storage, teardown to zero runtime resources and numerical PSD comparison. It
uses a **hand-built ExperimentSpec and hand-written reopening calls**, however;
it does not execute the production frontend serializer/load hook. The frontend
case verifies grouped late input with nondefault policy, but its ungrouped early
input uses defaults. This split lets the defects below pass all supplied tests.
Its coordinate assertions check that a sampled frame starts inside each range;
they do not exhaustively assert every reopened coordinate or group phase.

Aggregate coverage exceeds 80%; frontend **branch** coverage remains 71.84%.
Spectrogram and PSD renderer unit coverage remains **52.68%** and **69.8%**
statements respectively. Synthetic fixtures do not close live N13/N14/N17 or
Phase 6 acceptance.

### C11-A / F16 — Preserve ungrouped derived-source playback policy

**Locations:** `experiment-serializer-helpers.ts:101–124`,
`experiment-reconstructor.ts:109–121,138–155`, logical source/playback schema.

`recordUpstreamSource()` preserves an upstream replay's loop/speed only when it
has a group. LogicalSourceSpec otherwise retains its capture and bounds but no
playback policy. Reconstruction's fallback reads pane policy only for a direct
`refKind: "source"`; panes consuming derived outputs have transform refs.
Those upstream sources therefore receive default `loop: true, speed: 1`.

**Independent production-module trace:** active ungrouped replay of capture
`cap-a`, bounds **10–12 s**, **loop false / speed 2**, feeding Welch 256;
even the consuming pane was configured loop false / speed 2. Save and reconstruct
with the actual serializer, reconstructor and PlaybackManager produced a replay
request with correct **10–12 s** bounds but **loop true / speed 1**. This is the
same preservation obligation as F16, not a new feature.

**Correction:** persist the actual policy on an unambiguous logical playback
owner for every upstream replay, including ungrouped readers referenced only
through transforms. Preserve that ownership/policy through offline resave.
Do not infer an upstream policy from whichever downstream pane appears first;
different independent readers of the same capture can legitimately differ.
Keep grouped offsets, exact transform params, sharing and fresh IDs working.

### C11-B / F16 — Allocate fresh group mappings for raw-only experiment loads

**Locations:** `components/useWorkspaceExperiments.ts:69–91`;
`experiment-serializer.ts`, `reconstructOnePane()`.

The host invokes `reconstructExperimentGraph()` only if
`logicalTransforms.length > 0`. An experiment containing only raw/waveform
capture panes follows pure pane reconstruction without `resolvedGroupIds`.
That function falls back to the saved logical group string as the runtime ID.

**Independent callback trace:** loading the same raw-only saved record twice
through `useWorkspaceExperiments` returned **G-existing** both times. The probe
uses minimal React hook stubs to execute the actual callback and pure helpers;
it is not a mounted React/browser test. Source inspection independently confirms
the transform-count branch and fallback. The next regression must exercise a
real mounted load/duplicate path.

**Correction:** allocate/map fresh runtime group IDs for valid experiment loads
regardless of transform count, including direct-only panes and repeated loads.
Preserve grouping within the loaded record while isolating it from still-active
groups/readers belonging to other instances. Avoid creating redundant replay
readers merely to generate a group mapping.

### C11-C / F16 — Apply changed saved bounds to an existing raw reader

**Locations:** `components/pane-binding-helpers.ts:61–85`;
`components/useVisualizationPane.ts`, binding-sync effect dependencies;
`PlaybackManager` reader configuration metadata.

The new request builder forwards start/end/offset only when a reader is created.
`resolveCaptureBinding()` reuses a reader if capture ID and group ID match,
without comparing bounds or offsets. The binding-sync effect also omits the new
bound/offset fields. Loading/resaving the same pane identity with a changed
window can therefore keep the old stream while displaying the new saved spec.

**Independent function trace:** an existing ungrouped reader for capture
`cap-a`, range **0–2 s**; requested pane specifies the same capture/group,
range **10–12 s**. Calling the actual `resolvePaneBinding()` returned
**replay:old** and issued **0** replacement requests. The replay manager in this
diagnostic is a recording stub; the production binding decision itself is real.

**Correction:** make bound/offset changes participate in reconciliation and
reader identity/configuration comparison. Replace or control the owned reader
as appropriate with the existing acquisition-token/lease rules; preserve
unaffected siblings and explicit sharing. Test changing a saved window while
the pane ID and capture ID stay constant, including the actual mounted hook and
backend emitted coordinates.

### Focused next pass and acceptance accounting

The remaining blocker is still F16. Before patching, trace the production
inventory → serializer → persisted graph → load hook → pane binding → replay
request path for grouped/ungrouped and direct/derived inputs. Identify the
owner of bounds, loop/speed, offsets and runtime group identity in each path.
Use existing repo contracts/tests as the source; no new library/platform
research or architecture expansion is required for these local branches.

Add regressions exercising those production paths, rather than a separate
hand-written reopening algorithm that can be correct while the UI is wrong.
Preserve all now-passing Cycle 010 cases. Keep F16 acceptance explicitly pending
until the three cases above pass; retain the resolved F21/F22 corrections and all
Phase 4–6 gates unchecked.

### Preserved boundaries and artifacts

Before append, feedback SHA-256 exactly matches
`f2fd0887a84619e788a07d06e1d242dd575977dc12068dd2c83902e03f137beb`.
Real DB remains **630,784 bytes**, SHA-256
`300efaad7b27ba170f9f78d049756f1cfdf3a14c3685c59a6510c390e7a62a8b`,
mtime **1796002876036754169 ns**. Hash/size/mtime match the initial review
snapshot. No connection to the real DB was opened.

Manifest diff against both HEAD and pre-Phase-1 commit `5ccc1e2` is empty;
`git diff --check` exits 0. Current source/spec contents matched the baseline
before this append, including Antigravity's untracked remediation files.
No Phase 4–6 implementation modules exist and **0** Phase 4–6 boxes are checked.
Non-test visualization code has **0** direct fetch/WebSocket constructions,
**0** AnyKeyword AST nodes, **9** harmless literal-any matches; application
backend/frontend code has **0** prohibited-name matches.

Synthetic-only audit directory: `/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-codex-cycle011-d6ql5uxa`.
Files: `baseline.json`, `check-all.log`, `build.log`, `e2e.log`,
`targeted-backend.log`, `targeted-frontend.log`,
`probe-replay-policy.cjs` / `probe-replay-policy.json`,
`scope-and-boundary.json`; final preservation check follows the append.
Temporary artifacts are supporting evidence, not substitutes for durable tests.

**Sources checked:** current MuseBoard AGENTS/project standards/process,
Cycle 010 feedback, latest author response, plan/master diffs and relevant
contracts; source inventory, logical graph helpers, reconstructor/load hook,
pane binding/synchronization and PlaybackManager; new backend/frontend tests
and E2E fixture; fresh commands and independent production-function probes.
Verification-before-completion skill applied. Repeated-blocker guidance was
consulted: concrete failures materially changed since Cycle 010, so no formal
unchanged-blocker research escalation is imposed.

### Ready-to-copy Antigravity handoff

```text
Continue only already-authorized MuseBoard Phases 1–3 remediation in
/Users/joshc/develop/museboard. Read AGENTS.md, DESIGN-REVIEW-FEEDBACK.md standing
instructions and:
2026-11-30T22:18:18-06:00 — Cycle 011 — Codex verification of Phases 1–3 remediation (F16, F21, F22).
Read your 2026-11-30T22:03:37-06:00 response, IMPLEMENTATION-PLAN.md and
SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md. Do not edit Codex's feedback file.

F21/F22 are resolved. F16 remains blocking. Preserve the now-passing grouped
10–12s / offset / exact-Welch / offline-resave cases and correct C11-A–C11-C:
1. Persist and reconstruct actual loop/speed for ungrouped replay inputs behind
   transforms, including offline resave and distinct same-capture readers.
2. Allocate fresh runtime group mappings on raw-only loads as well as derived
   loads; isolate repeated loads/duplicates from existing instances.
3. Reconcile changed bounds/offsets when pane ID and capture ID remain the same;
   never keep an old reader for a newly loaded range.

First trace and cite the production inventory/save/load/bind ownership paths.
Add mounted-hook and real-backend regressions that exercise production
reconstruction, not only manually rebuilt requests. Verify emitted coordinates
and PSD, cleanup and sibling isolation. Update F16 acceptance honestly.

Rerun check:all, build, e2e and focused tests with Node24.21.0,
UV_NO_SYNC=1 UV_OFFLINE=1. Retain >=80% aggregate coverage and zero pytest
warnings; distinguish server teardown errors from browser errors. Codex's fresh
run passed 193 Python / 157 frontend / 8 E2E tests but still exposed these gaps.

Preserve manifests, real recordings/database, UD-01a and all six outcomes.
No Phase 4+, hardware access, dependency upgrades, commits or pushes.
Append timestamped per-ID accounting to ANTIGRAVITY-DESIGN-RESPONSES.md with
changed paths, evidence, limitations and remaining gaps. End with a ready-copy
Codex prompt naming your response and requesting Cycle 012 independent
verification, a feedback append and the next Antigravity handoff.
```

## 2026-11-30T22:48:40-06:00 — Cycle 012 — Codex verification of Phases 1–3 (F16: C11-A–C11-C)

**Decision:** `phases_1_to_3_accepted`;
`ready_for_user_phase4_implementation_decision`.
**F16 is resolved**, including C11-A, C11-B and C11-C. No remaining review
blockers were found in the authorized Phases 1–3 scope. This supersedes the
Cycle 011 acceptance hold; it does not rewrite earlier evidence or findings.
**Phase 4–6 implementation is not authorized by this review.**

**Response reviewed:** `ANTIGRAVITY-DESIGN-RESPONSES.md`,
`2026-11-30T22:42:44-06:00 — Cycle 011 Remediation — Phases 1–3 (F16: C11-A, C11-B, C11-C)`.
Compared actual working-tree code, untracked tests/helpers, Cycles 009–011,
implementation plan and master contracts. F01–F15 and F17–F22 retain their
accepted scope; the fresh full suite reveals no regressions in their covered
behaviors. This is a scoped acceptance, not proof of every possible runtime
state, physical biosignal validity or future-phase requirement.

**Apply:** append this review only. **Verify:** full suites, focused regressions,
production-code inspection, additional isolated probes, boundaries and hashes.
**Undo:** remove this append only if requested. **Change class:** reversible
review documentation. No application code, manifests, author-response edits,
hardware access, dependency installs/upgrades, database migration, commit or
push by Codex. Existing user/Antigravity working-tree changes were preserved.

### Explicit dispositions

| Item | Disposition | Independently verified basis |
| --- | --- | --- |
| F16 / C11-A | resolved | Optional loop/speed survives backend Pydantic models, frontend JSON decode, active serialization, offline snapshot resave and topological reconstruction. Two distinct ungrouped readers of the same capture retain their actual bounds and policies, rather than downstream-pane settings. |
| F16 / C11-B | resolved | Raw-only load/repeated-load/duplicate paths allocate fresh group mappings in useWorkspaceExperiments. Mounted-hook regression verifies distinct runtime IDs between loads/duplicates, shared grouping within a load, retained member offset and zero eager replay readers in the load hook. |
| F16 / C11-C | resolved | Mounted pane hook observes bound/offset changes; ManagedReplay stores bounds, and binding reconciliation replaces a mismatched owned reader even with unchanged pane/capture IDs. Old lease release and sibling preservation pass; backend fixture confirms changed emitted coordinates, approximately 20 Hz Welch output and zero leases/replays/transforms after cleanup. |
| F16 overall | resolved | The original 256-versus-inactive-512 transform, DAG sharing/chains, grouped 10–12 s input, offline resave and all three Cycle 011 counterexamples now pass at their reviewed scope. |
| F01–F15, F17–F22 | remain resolved at previously reviewed scope | Full regression suites and targeted source/boundary inspection show no observed regression. Phase 0 evidence remains historical accepted evidence; it was not rerun as new GPU calibration here. |
| Phases 1–3 | accepted | Portable backend/frontend/workspace foundation and plugins 01/03/04/05 meet the reviewed acceptance scope with the limits below. |
| Phases 4–6 | pending separate user authorization | No Phase 4–6 modules created; all later-phase acceptance boxes remain unchecked. |

### Production-path verification

**C11-A:** `backend/visualization/contracts.py` now accepts optional source
`loop` and finite `0 < speed <= 4`. The frontend contract and
`decode-experiments.ts` retain those fields. Serializer helpers obtain actual
upstream replay metadata, identify independent sources by stream identity, and
include policy in offline snapshot identity. `applyExplicitSourcePolicies()`
supplies policy for ungrouped transform-only source refs; group policy remains
authoritative for grouped members, with legacy direct-pane fallback for old
records. Backend duplication uses the source model dump and preserves the new
fields. Existing v1 records can omit them.

The focused frontend regression saves two same-capture ungrouped inputs:
**10–12 s / loop false / speed 2**, and **0–2 s / loop true / speed 0.5**,
with consumer pane policies deliberately different. JSON decode, offline
resave and actual reconstructor/PlaybackManager requests retain the two distinct
source configurations and nondefault transform parameters.

**C11-B:** `allocateFreshGroupIds()` is shared by transform-backed reconstruction
and the raw-only branch of `useWorkspaceExperiments.applyRecord()`. The latter
maps group IDs without starting replay readers. Mounted tests run first load,
second load and duplicate, preserving sibling grouping and offset **1.25 s**
within each result while producing distinct fresh group IDs across results.
Actual replay readers are subsequently owned by pane binding, avoiding redundant
readers in the experiment hook.

**C11-C:** `ManagedReplay` records start/end; the pane hook's binding effect
includes start, end and offset dependencies. `replayBoundsOrOffsetChanged()`
compares all three and `reconcileCaptureReplay()` releases/replaces a changed
reader. In-place unlink is retained only when those parameters match. The
mounted regression changes the same pane/capture from **0–2 s / offset 0**
to **10–12 s / offset 1.5**, observes the replacement request and released old
lease, and leaves a sibling replay intact.

An additional outside-repo probe executed the production serializer,
reconstructor, load callback, PlaybackManager and binding helper. Results:
**ungrouped policy preserved true**, **raw-only fresh group IDs true**,
**exactly one range replacement request**, **old lease released true** and
**sibling preserved true**. Its load-callback probe uses minimal React hook
stubs; the separately rerun mounted regressions use real React hooks.

The real backend fixtures separately verify persisted optional source policy,
teardown/reopen, bounded source coordinates, approximately **20 Hz** PSD,
matching reopened PSD samples within the fixture tolerance, sibling existence
and zero-resource cleanup. They still hand-build backend reopening calls;
there is no single browser scenario comparing every production UI-loaded
numerical output to a backend oracle. Layered mounted-hook, production-function
and backend evidence is sufficient to close the concrete reviewed defects;
the limitation is retained rather than presented as exhaustive end-to-end proof.

### Fresh command receipt

Commands used Node **v24.21.0**, Python **3.12.12**, and
`UV_NO_SYNC=1 UV_OFFLINE=1`. No installation or dependency synchronization ran.
Browser tests used the isolated loopback fixture with synthetic recordings,
outside a sandbox; no headband was accessed.

| Check | Actual result |
| --- | --- |
| `npm run check:all` | exit **0**; lint/format/type checks pass; **194 Python passed / 4 skipped / 0 pytest warnings**, coverage **88.39%**; **29 frontend files / 160 tests passed**, statements **82.40%**, branches **72.28%**, lines **84.65%** |
| `npm run build` | exit **0**, **454 ms**; main JS **781.31 kB / 207.30 kB gzip** with the existing >500 kB warning; scientific renderer chunks remain separate |
| `npm run e2e` | exit **0**, **8 passed (32.8 s)**; browser console/page error assertions pass; no capture-start HTTP 409; **0 EPIPE/ECONNRESET** server teardown messages in this run |
| Focused backend | `uv run --no-sync pytest --no-cov backend/tests/visualization/test_f16_experiment_roundtrip.py -v`: exit **0**, **2 passed (4.63 s)** |
| Focused frontend | `vitest run --root frontend src/visualization/f16-c11-regressions.test.tsx src/visualization/f16-replay-bounds.test.ts src/visualization/f16-experiment-graph.test.ts`: exit **0**, **3 files / 12 tests passed** |
| Independent production-function probe | exit **0**, explicit assertions for corrected policy/group/range behavior pass; receipt in `probe-replay-policy.json` |
| Boundaries / manifests / whitespace | **0** non-test direct fetch/WebSocket constructions, **0** AnyKeyword AST nodes, **9** harmless literal-any matches, **0** prohibited application-name hits; manifest diffs empty; `git diff --check` exit **0** |

The focused frontend total includes six imported stream/playback test executions;
it is not twelve distinct new F16 cases. jsdom emits its unsupported canvas
`getContext()` diagnostics in mounted tests; those tests prove lifecycle and
request behavior, not GPU pixels. E2E logs retain the Node
NO_COLOR/FORCE_COLOR warning, separately from browser errors.

Aggregate coverage exceeds the configured 80% gates; branch coverage is
**72.28%, not 80%**. Scientific renderer unit coverage remains uneven
(spectrogram **52.68%**, PSD bands **69.8%** statements). The existing large
main chunk warning is nonblocking and visible. No claim is made that Phase 4's
Butterchurn lazy import, fault-isolation scenario, two-instance engine behavior,
Phase 5 comparisons/blink features or Phase 6 hardware checks have passed.

### User intent, scope and preservation

The engine-independent registry/lease/transform/renderer boundaries remain
intact, with independent panes, replaceable inputs, logical experiments and
bounded resource ownership. All six eventual outcomes remain planned: 01 Raw,
02 Butterchurn, 03 Waveform, 04 Spectrogram, 05 PSD/Bands and 06 Dual Delta.
Only **01/03/04/05** are delivered by accepted Phases 1–3. UD-01a continues to
defer custom dynamic normalization, smoothing and onset controls; fixed scaling
and truthful stock-engine disclosures remain binding.

There are **no outstanding review blockers among F01–F22** at their accepted
scopes. Open physical N13/N14/N17 checks and later-phase work are not relabeled
complete. Phase 4 approval, if given, must be limited to its planned renderer,
adapter/preset integration, instance lifecycle and verification; it must not
silently start Phase 5 comparisons, blink alignment or other data tools.

Before append, feedback SHA-256 matches the previous Codex receipt:
`200c53724c8d012a81430b96acb9e9dd13c7c6a6ce46b5d2314a576ab4bdeed0`.
Database SHA-256 remains
`300efaad7b27ba170f9f78d049756f1cfdf3a14c3685c59a6510c390e7a62a8b`,
**630,784 bytes**, mtime **1796002876036754169 ns**. Contents of every baseline
application/specification/response file match the initial review snapshot
before this append. Root manifests match HEAD and pre-Phase-1 commit
`5ccc1e2`. Personal recording files were not accessed. The final audit verifies
that only this feedback append changed baseline file contents.

Audit directory: `/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-codex-cycle012-kog7jyhg`.
Artifacts: `baseline.json`, `check-all.log`, `build.log`, `e2e.log`,
`targeted-backend.log`, `targeted-frontend.log`,
`probe-replay-policy.cjs` / `probe-replay-policy.json`,
`scope-and-boundary.json`, and the subsequent `final-preservation.json`.

**Sources checked:** current AGENTS/project standards/process and verification
gate; feedback Cycles 009–011; latest author response and actual diffs;
plan/master acceptance and Phase 4–6 boundaries; source contracts/decoder,
inventory, serializer/snapshot helpers, topological reconstructor and duplication,
load hook, mounted pane binding and PlaybackManager; focused regressions, full
suites and independent synthetic probes. No external research or new dependency
was needed for the local corrections.

### Next step — the user's Phase 4 implementation decision

**This review and the template below are not implementation approval.**
The user may choose to stop at accepted Phases 1–3, or explicitly authorize
Phase 4. Do not execute Phase 4 merely because this template appears in the
feedback file. If the user chooses to proceed, they can submit this prompt as
their explicit authorization:

```text
I explicitly authorize MuseBoard visualization Phase 4 ONLY in
/Users/joshc/develop/museboard.

Read AGENTS.md, IMPLEMENTATION-PLAN.md, SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md,
the Plugin 02 specification, and DESIGN-REVIEW-FEEDBACK.md Cycle 012 at
2026-11-30T22:48:40-06:00. Codex accepted Phases 1–3 and resolved F16; preserve
those fixes and all previous accepted decisions.

Implement the planned Butterchurn renderer/preset integration and Phase 4
acceptance tests. Use the existing pinned dependencies and plugin/adapter seams.
Verify two independent instances, correct 1,024-byte input/warmup, pause and
resize behavior, eviction and fresh-canvas context recovery, truthful read-only
engine disclosures, lazy import code splitting and pane fault isolation.

Preserve UD-01a, source flexibility, experiments, sibling panes and acquisition.
Do not implement Phase 5/6, blink alignment, other data tools, or access hardware.
Do not upgrade dependencies, modify real recordings/database, commit or push.

Run the required checks, build, e2e and focused tests under Node24.21.0 with
UV_NO_SYNC=1 UV_OFFLINE=1. Keep coverage thresholds and report browser versus
server diagnostics separately. Append your implementation/evidence response to
ANTIGRAVITY-DESIGN-RESPONSES.md without editing Codex's feedback log.
End with a copyable prompt requesting independent Codex Cycle 013 verification,
the next feedback append and the next handoff.
```

## 2026-12-01T00:09:24-06:00 — Cycle 013 — Codex verification of Phase 4 Butterchurn integration

**Decision:** `changes_requested`; **Phase 4 is not accepted yet**.
Adapter packing, basic renderer lifecycle, truthful disclosures and lazy bundle
separation are substantially implemented and the supplied suites pass. New
blocking findings **F23–F25** concern preset ownership, actual independent slot
bindings, and explicit GPU context cleanup during restoration. Accepted
**Phases 1–3 and F01–F22 retain their previously reviewed scope**; these findings
address integration obligations activated by Plugin 02, not a reversal of the
previous single-input scientific-plugin acceptance.

**Response reviewed:** `ANTIGRAVITY-DESIGN-RESPONSES.md`,
`2026-11-30T23:37:50-06:00 — Phase 4 Implementation — Butterchurn Preset Engine (Plugin 02) & Fault Isolation`.
Read actual production modules, host changes, emitted bundles, tests,
implementation plan, master contracts, Plugin 02 specification and Cycle 012.
The timestamp has crossed midnight in America/Chicago; this is the next review
of the November 30 implementation, not a new work scope.

**Authority:** independent Phase 4 verification and this append only. **Apply:**
append Cycle 013. **Verify:** fresh full suites and focused Butterchurn tests,
source/bundle inspection, isolated production-function probes and preservation
audit. **Undo:** remove this append only if requested. **Change class:**
reversible review documentation. No application/manifest/author-response edits,
dependency installation, real database connection, hardware access, commit or
push by Codex. Phase 5–6 remains unauthorized.

### Phase 4 dispositions

| Area / ID | Disposition | Evidence / limitation |
| --- | --- | --- |
| Local adapter and ingest/render split | implemented; supplied tests pass | Independent 1,024-sample rings, full mono/L/R arrays, 128 warmup/reset fill, fixed quantization/detrend and clip count. Packing does not ingest samples; 256 samples remain 256 after 60 packing passes. |
| Pause, throttling and recovery primitives | partially verified | Host pause callback defers resize, active render delta accumulates across maxFps throttling and remains positive; scoped reset and fresh-canvas restoration exist. Coverage limits and F25 prevent accepting the complete lifecycle claim. |
| UD-01a / disclosures | accepted at inspected scope | Seed/dynamic-normalization/smoothing capabilities are false; settings expose fixed controls and read-only stock effects. Mapping emits seven single-line items, five caveats styled through the existing RED caveat class. No fake onset/seed/AGC toggles found. |
| Lazy loading / main bundle separation | accepted | Main dynamically imports the descriptor; descriptor/runtime lazily imports separate stock engine and preset chunks. Neither vendor payload is merged into the main bundle. |
| E2E fault-isolation scenario | passes with limited scope | Actual React PaneErrorBoundary captures the named injected child error; sibling Butterchurn DOM survives, live fixture packet count advances and switching to Raw recovers. This does not inject a failure from visualizer.render itself or prove nonblank GPU pixels. |
| F23 | open — High / blocking | HUD preset selection is renderer-private and is lost on save/reopen or renderer recreation. |
| F24 | open — High / blocking | Plugin declares independent left/right inputs, but production host binds and saves only its first user slot. |
| F25 | open — High / blocking | Restored old canvas/context is removed without explicit release before creating its replacement; final dispose releases only the replacement. |
| Phase 5–6 | pending separate approval | All acceptance boxes remain unchecked and implementation modules remain absent. |

### Fresh command receipt

All commands ran with **Node v24.21.0**,
`UV_NO_SYNC=1 UV_OFFLINE=1`. No install, upgrade or dependency sync ran.
Playwright used the isolated synthetic acquisition/database fixture on loopback.

| Check | Independently observed result |
| --- | --- |
| `npm run check:all` | exit **0**; format/lint/types pass; **194 Python passed / 4 skipped / 0 pytest warnings**, coverage **88.39%**; **30 frontend files / 167 tests passed**, statements **83.09%**, branches **72.29%**, lines **85.37%** |
| `npm run build` | exit **0**, **456 ms**; main `index-Bii2Yipe.js` **782.29 kB / 207.55 kB gzip**, existing >500 kB warning remains visible |
| `npm run e2e` | exit **0**, **9 passed (53.1 s)**; no unexpected browser console/page errors under the test's explicit expected-fault filters; server-side **write EPIPE** occurs at teardown |
| Focused Butterchurn suite | `vitest run --root frontend src/visualization/plugins/butterchurn/butterchurn.test.tsx`: exit **0**, **7 passed (1.33 s)** |
| Independent integration/lifecycle diagnostic | exit **0** as diagnostic; selected **Beta** saves empty presetName/null presetId and reopens **Alpha**; host/saved slot keys are only **left**; instrumented restoration leaves **2** active contexts and final disposal leaves **1** |
| Manifests / whitespace | manifest diffs empty; `git diff --check` exit **0** |

EPIPE is a Vite WebSocket proxy/server teardown diagnostic after browser
assertions pass, separate from browser console/page errors. Node also prints
NO_COLOR/FORCE_COLOR warnings. The intentional React fault is excluded by the
test's named marker / PaneFaultProbe filters; do not describe that scenario as
containing zero total browser error events.

Build inspection confirms separate lazy assets:
`butterchurn-DjERhO30.js` **14,136 bytes** (descriptor/adapter/renderer),
`butterchurn-WhWLS3B1.js` **197,234 bytes** (stock engine), and
`butterchurnPresets.min-0YZAYmsp.js` **645,541 bytes** (catalog).
The main AST contains a dynamic import of the descriptor and contains neither
`getPresets` nor `createVisualizer` implementation. The word Butterchurn and
lazy chunk filenames naturally remain in the main registration code; payload
separation does not mean a literal-name grep returns zero.

### F23 — Persist the selected preset through the host-owned configuration

**Locations:** `plugins/butterchurn/renderer.ts`, `selectPreset()`,
`cyclePreset()`, `onConfigChange()`; `config.ts`; experiment serializer and
renderer/config update seam. Plan §4.5 requires cloned/saved preset state.

The HUD updates only `activePresetName` inside the renderer. It does not update
the host pane's `pluginConfig.presetName`. The serializer saves that unchanged
config and always writes `presetId: null`. Recreating the renderer on eviction
or reopening the experiment therefore selects the default/old preset.
Preserving the current private value through edits with an empty presetName
does not establish durable preset ownership.

**Independent reproduction:** mount with default config and a two-preset fake
engine, choose **Beta** using the actual HUD button, save using the actual
`buildExperimentSpec()`, then mount a fresh renderer from the saved config.
The saved fields are **presetName "" / presetId null** and the new HUD selects
**Alpha**, so preservation is **false**. No application files were edited.
Also inspect the nonempty-config case: a valid saved/imported presetName is
retained by unrelated SettingsDrawer edits and can reselect that old name after
a newer HUD choice. The current unit test deliberately passes an empty name.

**Required correction:** establish one host-owned selected preset value through
a small generic renderer-to-host config update seam or equivalent existing
mechanism. HUD changes must update saved/duplicate pane config; config changes
must preserve the current selection unless the user explicitly changes it.
Verify mounted workspace save/full teardown/reopen, Duplicate Pane/Experiment,
budget eviction/reactivation and unrelated SettingsDrawer edits. Do not add
fake seeds or promise deterministic stock-engine replay.

### F24 — Wire both declared input slots through the real workspace

**Locations:** `components/VisualizationPaneView.tsx` InputControls;
`components/pane-sync.ts` `syncPaneBindings()`; WorkspacePaneModel and
experiment serializer/reconstructor; Plugin 02 specification header and §3.

The descriptor accepts independent `left` and `right` user bindings, but the
host chooses `userInputSlots.at(0)`, resolves one pane-wide source/channel,
and calls `resolveSubscriptions({ [slotId]: binding }, ...)`. There is one
source/channel control and no right-slot selector or swap action. Serializer
writes only the first `userSlotRefs` entry. Plugin fallback automatically
derives AF7/AF8 from the same input when ALL is selected, or mirrors the same
single selected channel to both sides. That is a useful default, not the
specified two independently swappable slots.

**Independent production-path diagnostic:** execute `syncPaneBindings()` with
the actual descriptor and a live input. Descriptor receives keys **["left"]**;
the saved pane also contains only **["left"]**. Two delivery requests exist
solely because the descriptor fabricates the fallback right binding. No UI
state can represent a different right-side source/projection, and its saved
experiment cannot round-trip such a binding.

**Required correction:** expose bindings per declared user slot in the generic
host, including left/right source/channel choice and swap. Carry each slot's
logical source/projection through save, reopen and duplication. Preserve legacy
single-slot experiments and existing leases/readers; changing only left on the
same stream must not reset/reacquire right or disturb sibling panes. Exercise
real mounted controls and actual TransformBinder requests, not only a direct
descriptor call with manually supplied right input. Keep this bounded to
existing slot contracts; no visual pipeline editor or Phase 5 delta/blink code.

### F25 — Release the restored old context before allocating its replacement

**Locations:** `plugins/butterchurn/renderer.ts`,
`createFreshCanvasAndVisualizer()`, restoredHandler and dispose.

The restore handler correctly creates a new canvas/visualizer. Its helper
detaches listeners and removes the old canvas, then creates a new context,
without calling `releaseCanvasWebglContext(oldCanvas)`. Removing a DOM node
does not explicitly release its WebGL context. Dispose later operates only on
`this.canvas`, now the new canvas. This leaves context ownership dependent on
garbage collection and can temporarily exceed the resident lease budget.

**Independent instrumented lifecycle reproduction:** fake engine creates a
tracked context on each actual renderer canvas; simulate loss and restoration.
The old canvas receives **0 explicit loseContext calls**, **2 contexts remain
active after recreation**, and disposing the renderer releases the new one while
**1 old context remains active**. These are instrumented ownership observations,
not a claim that a real browser eviction or hardware stall was measured.

**Required correction:** detach old handlers and explicitly release the old
restored context before replacement allocation, while preserving cancellation,
error isolation and idempotent teardown. Verify repeated restoration/recreation
with retained old-canvas references, failure during recreation and final cleanup.
Add a bounded real-browser restoration check that verifies nonblank resumed
output and context lifecycle/budget behavior. Avoid relying on GC to uphold
`gpuContextsRequired: 1`.

### Coverage / evidence limits to preserve in the next receipt

The seven unit tests cover adapter math, basic config isolation, positive
throttled delta, pause-resize call counts, pre-aborted mount, fresh-canvas
identity and direct descriptor subscriptions. The suite does not directly
exercise a stale=true tick, cancellation while engine import is pending, explicit
WEBGL_lose_context call accounting, or real composed pause-resize pixel
preservation. Restoration and eviction tests use fake visualizers. E2E verifies
DOM presence/preset controls and React boundary recovery, rather than nonblank
canvas frames or a stock-engine render exception.

Keep those distinctions visible; supplement the relevant lifecycle tests during
F23–F25 corrections. Aggregate coverage passes, but frontend branch coverage is
72.29%, and passing tests do not close the observed ownership/integration gaps.
No new finding is assigned merely for a coverage percentage.

### Preservation / review artifacts

Preappend feedback SHA-256 matches Cycle 012:
`3176913dc149316543f53f8e43e1605d5a4cb88aaa763ca6af876d4f0595b57f`.
Real database remains **630,784 bytes**, SHA-256
`300efaad7b27ba170f9f78d049756f1cfdf3a14c3685c59a6510c390e7a62a8b`,
mtime **1796002876036754169 ns**. Root manifests are unchanged. Before append,
all snapshotted application/spec/author-response contents matched the review
baseline; no personal recording files were read. Non-test visualization code
has **0** direct fetch/WebSocket constructions, **0** AnyKeyword AST nodes and
**9** harmless literal-any matches; application naming scan has **0** prohibited
hits. No Phase 5–6 implementation modules exist and **0** Phase 5–6 acceptance
boxes are checked.

Synthetic audit directory: `/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-codex-cycle013-1rrllkd_`.
Artifacts: `baseline.json`, `check-all.log`, `build.log`, `e2e.log`,
`targeted-butterchurn.log`, `probe-butterchurn.cjs` /
`probe-butterchurn.json`, `scope-and-bundles.json` and the subsequent
`final-preservation.json`. Final audit verifies prior feedback byte-prefix
preservation and that this feedback append is the only changed baseline content.

**Sources checked:** current AGENTS/verification gate; Cycle 012 acceptance,
latest Phase 4 response, plan/master/Plugin 02 specification; actual new plugin,
host/binder/serializer/instance-manager and boundary code; emitted assets;
full/focused test output and independent module-level diagnostics. No dependency
or upstream changes are recommended; no outside source was needed to establish
these repo-local defects.

### Ready-to-copy Antigravity handoff

```text
Continue only already-authorized MuseBoard Phase 4 remediation in
/Users/joshc/develop/museboard. Read AGENTS.md and DESIGN-REVIEW-FEEDBACK.md
standing instructions plus:
2026-12-01T00:09:24-06:00 — Cycle 013 — Codex verification of Phase 4 Butterchurn integration.
Read your 2026-11-30T23:37:50-06:00 response, IMPLEMENTATION-PLAN.md,
SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md and Plugin 02 specification.

Phase 4 is not accepted. Address blocking F23–F25:
1. Persist HUD preset changes through host-owned pane configuration so settings
   edits, save/reopen, duplicate and eviction/reactivation retain the selection.
2. Wire independently selectable/swappable left/right source/channel bindings
   through generic controls, binder and all-slot experiment persistence. Preserve
   legacy single-slot records and unaffected slot/sibling leases.
3. Explicitly release the old restored WebGL context before replacement creation;
   prove repeated restoration and final disposal leave no unowned contexts.

Add mounted workspace regressions for presets and two-slot bindings, plus
instrumented and bounded real-browser context/pixel checks. Cover stale gating,
mid-import cancellation and composed pause-resize preservation honestly. Retain
working adapter math, positive throttled elapsedTime, UD-01a disclosures and
lazy vendor/preset code splitting. Update Phase 4 acceptance accounting without
rewriting Codex history or claiming unrun tests passed.

Rerun check:all, build, e2e and focused tests under Node24.21.0,
UV_NO_SYNC=1 UV_OFFLINE=1; keep aggregate coverage >=80% and zero pytest warnings.
Report expected injected faults, unexpected browser errors and server teardown
diagnostics separately. Codex's run passed 194 Python / 167 frontend / 9 E2E
tests but exposed these integration/ownership defects.

Preserve accepted Phases 1–3, F01–F22, all six outcomes, real recordings/database
and manifests. No Phase 5/6, hardware access, dependency upgrades, commits or
pushes. Do not edit DESIGN-REVIEW-FEEDBACK.md. Append timestamped F23–F25
accounting, changed paths, evidence and limitations to
ANTIGRAVITY-DESIGN-RESPONSES.md. End with a copyable Codex prompt requesting
Cycle 014 independent verification, a feedback append and the next handoff.
```

## 2026-12-01T00:59:19-06:00 — Cycle 014 — Codex verification of Phase 4 remediation (F23–F25)

**Decision:** `changes_requested`; **Phase 4 remains unaccepted**.
**F23 and F25 are resolved at the reviewed scope. F24 is partially resolved
and remains blocking**: independent controls and channel swaps now work, but
secondary-slot source reconstruction still loses playback identity, bounds and
policy. The existing acceptance of Phases 1–3 / F01–F22 is preserved.

**Response reviewed:** `ANTIGRAVITY-DESIGN-RESPONSES.md`,
`2026-12-01T00:51:11-06:00 — Cycle 013 Remediation — Phase 4 (F23, F24, F25)`.
Inspected staged and unstaged working-tree code, including new regression tests,
rather than only the staged diff. Read the standing instructions, Cycles 012–013,
plan/master status and Plugin 02 contract. An interrupted duplicate Cycle 013
request did not append another review; this is the next remediation review.

**Authority / change boundary:** verification and this append only. **Apply:**
append Cycle 014. **Verify:** fresh full/focused suites, production-path probes,
bundle/source inspection and preservation audit. **Undo:** remove this append
only if requested. **Change class:** reversible review documentation. No app,
manifest, author-response or real database edits, package installation, hardware
access, commit or push by Codex. Existing index and working-tree edits are
preserved. Phase 5–6 remains gated on separate explicit user approval.

### Per-ID dispositions

| ID | Codex disposition | Basis |
| --- | --- | --- |
| F23 | resolved | HUD emits generic onConfigUpdate; manager immediately updates record.config and forwards the patch; mounted pane hook updates host pluginConfig. Serializer/reconstructor preserves presetName and presetId. Independent probe saves/reopens Beta and exercises actual one-context-budget eviction/reactivation retaining Beta. |
| F24 | partially_resolved — High / blocking | Generic secondary Source/Channel controls and Swap exist; host supplies left/right; mounted real-binder test verifies left-only channel lease reuse without touching right. Explicit direct left/right capture selections round-trip. However different logical replay sources from the same capture collapse to the primary reader on load, and secondary bounds/policy disappear on resave. See C14-A. |
| F25 | resolved for explicit context ownership fix | Old listeners are detached and WEBGL_lose_context is called before replacement creation. Repeated restoration tests retain one instrumented active context, final disposal zero; independent probe observes one old-context release, one live replacement, then zero. Browser loss/restore creates a fresh visible canvas, with nonblank input-frame evidence; pixel-evidence limits remain below. |
| F01–F22 / Phases 1–3 | remain accepted at prior reviewed scope | Required full suites pass; no observed regression in their covered behaviors. The unresolved case is the new multi-slot load path activated in Phase 4. |
| Phase 4 overall | changes_requested | Close C14-A under F24 before requesting Phase 5 approval. |
| Phase 5–6 | not started / not approved | No later-phase implementation modules; all Phase 5–6 acceptance boxes remain unchecked. |

### Fresh command and build receipt

Commands ran under **Node v24.21.0** with
`UV_NO_SYNC=1 UV_OFFLINE=1`. Browser fixtures are synthetic and isolated on
loopback; no real headband, real recording reader or live database connection.

| Check | Independent result |
| --- | --- |
| `npm run check:all` | exit **0**; lint/format/types pass; **194 Python passed / 4 skipped / 0 pytest warnings**, coverage **88.39%**; **31 frontend files / 175 tests passed**, statements **83.32%**, branches **72.62%**, lines **85.65%** |
| `npm run build` | exit **0**, **869 ms**; main `index-DvWhZzEP.js` **787.41 kB / 208.92 kB gzip**; existing >500 kB warning remains visible |
| `npm run e2e` | exit **0**, **9 passed (1.4 m)**; no unexpected browser console/page errors under explicit fault filters; two server-side write EPIPE diagnostics during socket closure between tests 8 and 9 |
| Focused Butterchurn | `vitest run --root frontend src/visualization/plugins/butterchurn/butterchurn.test.tsx src/visualization/plugins/butterchurn/f23-f25-regressions.test.tsx`: exit **0**, **2 files / 15 passed (4.10 s)** |
| Preset/context diagnostic | exit **0** as a probe; chosen/saved/reopened preset **Beta**, actual budget eviction/reactivation **Beta**, old-context release count **1**, active contexts after restore **1**, after dispose **0** |
| Secondary-source diagnostic | exit **0** as a diagnostic; structured result shows **distinctReaderPreserved: false**, with right bounds/policy lost and only one actual replay request |
| Manifests / whitespace | `git diff HEAD --exit-code -- package.json package-lock.json uv.lock pyproject.toml` and `git diff --check`: exit **0** |

The two EPIPE messages are Vite `ws proxy error` and `ws proxy socket error`,
both **`Error: write EPIPE`**, after test 8 passed while the next test starts.
They are separate from browser assertions, not evidence of a failed E2E test.
No ECONNRESET appeared. Vite also forwards the expected named
`Injected Phase 4 E2E pane fault` / PaneFaultProbe React boundary diagnostic;
the browser test explicitly asserts and excludes that intentional fault.
NO_COLOR/FORCE_COLOR and jsdom unsupported-canvas diagnostics remain visible.
Do not claim zero total errors or completely clean server stderr.

Main-bundle separation is preserved: main dynamically imports
`butterchurn-04lAmOb_.js` (**14,448 bytes**), whose runtime lazily imports
stock engine `butterchurn-DnyXrckm.js` (**197,234 bytes**) and preset catalog
`butterchurnPresets.min-DYvUyvN5.js` (**645,541 bytes**). Neither vendor
payload is merged into the main bundle. Core contracts remain engine-independent.
UD-01a read-only internal-effect disclosures and false seed/dynamic-normalization/
smoothing capabilities remain intact.

### F23 — Corrected production preset ownership

Verified `selectPreset()` updates local config and emits only a small config
patch for HUD actions. Manager updates its cached record before forwarding;
`reactivateEvictedPane()` uses that cached config and retains the callback.
The pane hook merges the patch into current host pluginConfig. Save writes both
presetName and presetId; reopen restores the selected value without a fake seed.
Existing pane/experiment duplication clones this persisted config.

The supplied F23 test exercises host callback/save/reopen but its supposed
eviction section merely mounts a new manager with already-reopened config.
To verify actual eviction independently, the additional probe used the real
PaneInstanceManager with a **one-context pool**, selected Beta in pane A, hid A,
mounted B to evict A, hid B, and called `reactivateEvictedPane(A)`.
A was observed in **evicted_budget** and reactivated with **Beta**, while the
host callback had captured Beta. This closes the original private-state defect
without relying on the test's overbroad label.

### C14-A / F24 — Preserve the secondary slot's logical source, not only its label

**Locations:** `experiment-serializer.ts`, `PaneSlotSelection`,
`reconstructSecondarySlots()`, `buildPaneSlotRefs()`;
`components/pane-sync.ts`, `resolveSecondaryBinding()`.

The secondary selection retains only `sourceValue` and `channelModeId`.
Reconstruction resolves the complete source but drops its bounds, policy and
logical playback identity when constructing that selection. Resave explicitly
clears secondary start/end/group and inherits pane-wide loop/speed.
At runtime, `sameCaptureAsPrimary` compares only the capture label and then
unconditionally returns the primary reader with a different projection.

**Independent reproduction using current production functions:** start with a
valid saved Butterchurn ExperimentSpec containing:

- left logical source **S-left**, capture **cap-a**, **0–2 s**, loop **true**,
  speed **1**, projection AF7;
- distinct right logical source **S-right**, the same capture **cap-a**,
  **10–12 s**, loop **false**, speed **2**, projection AF8.

After `reconstructPanesFromExperiment()`, right is just
**{ sourceValue: "capture:cap-a", channelModeId: "AF8" }**.
After `buildExperimentSpec()`, its right logical source has **no bounds** and
**loop true / speed 1**. Running actual `syncPaneBindings()` with the real
PlaybackManager and a recording API creates **one** replay for **0–2 s**.
Both left and right delivery requests point to **replay:P1**.
Thus the right slot renders the wrong time window rather than its saved input.
The original spec is supported by existing backend contracts; no Phase 5
transform, blink feature or new signal kind is needed for this counterexample.

This is narrower than the original F24: the controls, two slot keys and basic
channel swap are now implemented. It is the remaining all-slot source-identity
and round-trip obligation, not a request for a pipeline editor.

**Required correction:**
1. Retain each slot's complete logical input/playback selection through
   reconstruction, slot state, serialization and binding. Preserve bounds,
   loop/speed and group/offset ownership, not merely a capture label.
2. Share a replay across slots only when they intentionally reference the same
   logical playback input. Two distinct readers of the same capture must remain
   distinct. Honor intentional sharing as well as independence.
3. Swap logical selections as a whole, including their source/playback metadata;
   changing one slot's channel alone must still reuse that slot's lease.
4. Add a mounted load → bind → save/reopen regression for the counterexample,
   checking actual replay requests and backend emitted coordinates, plus
   sibling/other-slot continuity and zero-lease cleanup. Preserve legacy
   single-slot records and the newly passing simple left/right controls.

### F25 — Corrected explicit context lifecycle; remaining evidence precision

Verified old-handler removal, visualizer clearing and explicit old-context loss
occur before new allocation. The instrumented suite covers two restorations,
stale=true rendering suppression, a mid-import AbortSignal cancellation and
zero active contexts on final disposal. Independent probe reproduces one old
release and one remaining context, followed by zero after dispose.

The browser helper checks nonzero RGB values from a **64×64 region of the
synchronous snapshot before loss**, performs real WEBGL_lose_context
loss/restoration, and verifies old-canvas removal, a fresh visible canvas and
the GPU lease badge. It does **not** check fresh pixels after restoration, or
prove old snapshot pixels changed. Add a post-restoration fresh-frame assertion
when extending these tests; do not describe the current check as proof of
nonblank resumed rendering. This coverage improvement is not a new blocking
finding: the explicit context ownership defect itself is corrected.

Aggregate coverage exceeds the configured gates; **branch coverage is 72.62%,
not 80%**. The fifteen focused executions include three imported stream/playback
cases, seven original Butterchurn tests and five new regression cases. Tests
remain synthetic. They do not close physical N13/N14/N17 or Phase 6 acceptance.

### Status accounting and preservation

Keep F23/F25 marked authored-and-reviewed resolved, with F24/Phase 4 pending.
Also synchronize the plan's stale Key Assumptions #2 paragraph, which still
says F16 awaits Cycle 012 and all Phase 4–6 boxes are unchecked; current headers
and checked Phase 4 rows say otherwise. This is a nonblocking status correction,
not a reopening of earlier design acceptance or permission to alter history.

Before append, feedback SHA-256 matches
`7b196c85133246b1a14a1377c50eba66dd063804524f01dbbb303545dfd2628d`.
Database remains **630,784 bytes**, SHA-256
`300efaad7b27ba170f9f78d049756f1cfdf3a14c3685c59a6510c390e7a62a8b`,
mtime **1796002876036754169 ns**. All baseline application/spec/author-response
contents matched before this append; no personal recording files were read.
No Phase 5–6 modules exist and **0** later-phase boxes are checked.
Boundary checks: **0** non-test direct fetch/WebSocket constructions,
**0** AnyKeyword AST nodes, **9** harmless literal-any matches and **0**
prohibited application-name hits. Root manifests are unchanged.

Synthetic artifact directory: `/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-codex-cycle014-81twuj10`.
Files: `baseline.json`, `check-all.log`, `build.log`, `e2e.log`,
`targeted-butterchurn.log`, `probe-preset-context.cjs` /
`probe-preset-context.json`, `probe-secondary-roundtrip.cjs` /
`probe-secondary-roundtrip.json`, `scope-and-bundles.json` and the final
preservation receipt after this append.

**Sources checked:** current AGENTS/verification gate, feedback Cycles 012–013,
latest author response, plan/master/Plugin 02 contract; actual config callback,
manager eviction, renderer restoration, generic controls/slot serializer/load
and binding code; emitted bundles, full/focused tests and independent probes.
No new dependency or external research was required for the repo-local gap.

### Ready-to-copy Antigravity handoff

```text
Continue only already-authorized MuseBoard Phase 4 remediation in
/Users/joshc/develop/museboard. Read AGENTS.md, feedback standing instructions
and DESIGN-REVIEW-FEEDBACK.md:
2026-12-01T00:59:19-06:00 — Cycle 014 — Codex verification of Phase 4 remediation (F23–F25).
Read your 2026-12-01T00:51:11-06:00 response and the plan/master/Plugin 02 spec.
Do not edit Codex's feedback file.

F23 and F25 are resolved. F24 remains blocking under C14-A:
Preserve complete per-slot logical source/playback identity, bounds, loop/speed,
group/offset and references through load, swap, binding and resave. Share a
reader only for an intentionally shared logical input, not merely equal capture
IDs. A saved left cap-a [0–2s, loop=true, speed=1] and distinct right cap-a
[10–12s, loop=false, speed=2] currently load as one [0–2s] reader and resave the
right without bounds. Fix this production path while retaining left-only channel
lease reuse, simple controls, legacy records and sibling isolation.

Add mounted load/bind/round-trip and real-backend coordinate/cleanup regressions.
Retain F23 preset persistence and actual eviction behavior, F25 explicit context
release, UD-01a and lazy bundle separation. Strengthen the browser check to
verify a fresh nonblank frame after restoration, not only the old snapshot.
Correct stale plan assumption/status text without rewriting earlier log entries.

Rerun check:all, build, e2e and focused tests under Node24.21.0 with
UV_NO_SYNC=1 UV_OFFLINE=1. Keep >=80% aggregate coverage and zero pytest warnings;
report expected injected faults, unexpected browser errors and server EPIPE
diagnostics separately. Codex's fresh run passed 194 Python / 175 frontend /
9 E2E tests, but the independent secondary-source trace still failed.

No Phase 5/6, hardware, dependency upgrades, real recording/database changes,
commits or pushes. Append timestamped per-ID accounting, changed paths,
actual results and limitations to ANTIGRAVITY-DESIGN-RESPONSES.md.
End with a copyable prompt requesting independent Codex Cycle 015 verification,
the next feedback append and next handoff.
```

## 2026-12-01T01:10:55-06:00 — Cycle 014 recheck — repeated verification request

**Decision remains:** `changes_requested`; Phase 4 is not accepted.
This is a fresh recheck of the same Antigravity response
(`2026-12-01T00:51:11-06:00`), requested again by the user. It is not a new
remediation cycle. No application, specification or author-response contents
changed since the preceding Cycle 014 review. Preserve that review's evidence,
corrections and acceptance limits; no new finding IDs are assigned.

| ID | Disposition after fresh recheck |
| --- | --- |
| F23 | resolved — preset save/reopen and actual budget eviction/reactivation retain Beta |
| F24 / C14-A | partially_resolved, High / blocking — secondary logical replay identity, bounds and policy are still lost |
| F25 | resolved for explicit context ownership — old context release 1; active contexts after recreation 1, after disposal 0 |
| F01–F22 / Phases 1–3 | retain prior acceptance at reviewed scope |
| Phase 5–6 | still unimplemented, unchecked and unauthorized |

**Fresh commands:** Node **24.21.0**, `UV_NO_SYNC=1 UV_OFFLINE=1`,
isolated synthetic loopback browser fixture, no installs or hardware:

- `npm run check:all`: exit **0**; **194 Python passed / 4 skipped /
  0 pytest warnings**, coverage **88.39%**; **31 frontend files /
  175 tests passed**, statements **83.32%**, branches **72.62%**,
  lines **85.65%**.
- `npm run build`: exit **0**, **796 ms**; same main **787,414 bytes**,
  descriptor **14,448**, engine **197,234**, presets **645,541** bytes;
  vendor/preset payloads remain separate lazy chunks. Existing large-chunk
  warning remains visible.
- `npm run e2e`: exit **0**, **9 passed (1.2 m)**, zero unexpected browser
  console/page errors under the explicit fault filters. The named injected
  PaneFaultProbe error is expected and logged. **No EPIPE or ECONNRESET** in
  this recheck; that does not erase those messages from the preceding receipt.
- Focused Butterchurn/regression suites: exit **0**, **2 files / 15 passed**.
- Both previous production-function diagnostics reran successfully as
  diagnostics. Preset/context results remain corrected. The secondary source
  diagnostic still returns **distinctReaderPreserved: false**: saved left
  **cap-a 0–2 s / loop true / speed 1** and distinct right
  **cap-a 10–12 s / loop false / speed 2** generate only one replay for the
  left window, and resaving loses the right window/policy.

**Preservation:** only this feedback addendum is written by Codex. Application,
manifests and Antigravity response remain unchanged. Database hash remains
`300efaad7b27ba170f9f78d049756f1cfdf3a14c3685c59a6510c390e7a62a8b`,
size **630,784**, mtime **1796002876036754169 ns**. No personal recording
files were accessed. Phase 5–6 modules remain absent and checked boxes **0**.
Preappend feedback hash:
`722bb559016432af57c63f4ad6ba7592900778f8b25e5ed10f3cbcb15de80086`.
All previous entries remain byte-for-byte intact.

**Apply / Verify / Undo / Change class:** append this recheck; fresh suites,
diagnostics and hashes; remove only this addendum if requested; reversible review
documentation. No application edits, dependency changes, author-response edits,
hardware, real database connection, commit or push. Source review and
verification-before-completion guidance from the preceding review remain in
effect; AGENTS and the requested current status/specification sections were
rechecked.

Fresh synthetic receipts are in `/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-codex-cycle014-recheck-8up7mo1l`:
`baseline.json`, `check-all.log`, `build.log`, `e2e.log`, `focused.log`,
`probe-secondary-roundtrip.json`, `probe-preset-context.json`,
`scope-and-bundles.json` and final preservation receipt.
The supplied diagnostic scripts remain in the original Cycle 014 artifact
directory referenced above. Full C14-A corrections and evidence limits remain
in the preceding Cycle 014 section.

### Copyable Antigravity handoff

```text
Continue only authorized MuseBoard Phase 4 remediation in
/Users/joshc/develop/museboard.

Read AGENTS.md and DESIGN-REVIEW-FEEDBACK.md Cycle 014 at
2026-12-01T00:59:19-06:00, including C14-A, and its fresh recheck at
2026-12-01T01:10:55-06:00. Read your 2026-12-01T00:51:11-06:00 response
and the implementation plan/master/Plugin 02 specification.

F23/F25 are resolved. Fix remaining F24: preserve each slot's complete logical
source/playback identity, bounds, policy, group and offset through load, swap,
bind and resave. Distinct windows of the same capture must remain distinct
readers unless sharing was explicitly intended. Add mounted and real-backend
round-trip/coordinate/cleanup regressions for C14-A, preserving other-slot
lease reuse and sibling continuity.

Retain preset persistence, explicit context release, UD-01a and lazy splitting.
Follow the original Cycle 014 requests for fresh post-restoration pixel evidence
and truthful status accounting. Rerun check:all, build, e2e and focused tests
under Node24.21.0 with UV_NO_SYNC=1 UV_OFFLINE=1.

No Phase 5/6, hardware, dependency changes, real database/recording changes,
commits or pushes. Do not edit Codex's feedback file. Append your evidence and
per-ID response to ANTIGRAVITY-DESIGN-RESPONSES.md, then end with a copyable
prompt requesting independent Codex Cycle 015 verification and the next
feedback/handoff.
```


## 2026-12-01T02:32:21-06:00 — Cycle 015 — Binding source/timing clarification and revised Phase 4 handoff

**Decision:** `changes_requested` for **F24 under clarified user intent**.
This entry records the user's new requirements and revises the next implementation
handoff. It is **not** the full runtime verification requested by Antigravity's
embedded return prompt. Phase 4 acceptance remains pending.

### On Deck — user decisions to integrate

**UD-02 — accepted/binding: experimental multi-source selection, capture-time
synchronization and input traceability.** The user's clarification in this turn
supersedes contradictory earlier review recommendations and positive test cases.

- Cross-recording combinations within one Butterchurn pane are supported.
  Each pane independently chooses either or both left/right inputs, including
  channels, windows, live/saved sessions and recordings. Baseline versus event
  and same-run exploration are **equally valid starting configurations**;
  neither limits other experimental combinations.
- Within a pane/combination, inputs originating in the **same capture share one
  capture-time position**. If one is at 00:10, all inputs from that capture must
  refer to 00:10. Different selected windows are valid only over their common
  capture-time support. Separate logical source IDs or transform wrappers do
  not grant independent time shifts.
- Inputs from **different captures may start at different capture coordinates**,
  e.g. A00:10 and B00:35. Preserve original timestamps and origins rather than
  rewriting them to a fabricated common acquisition time.
- Original playback rate is the default. Any visualization-defined rate change
  applies equally to **all** inputs and is disclosed in its information panel.
  This clarification **does not request speed controls**. Renderer cadence and
  maxFps are separate from playback speed.
- Each input must be inspectable from the visualization: source session or
  recording, channel/projection, selected window, timestamps and attached
  metadata including tags and baseline/event markers. Calculated/transformed
  inputs retain upstream provenance, coordinate mapping and window support.
- The contract generalizes to multiple sources and renderer-declared slot
  counts. Butterchurn itself remains a two-input renderer. This does not
  authorize implementing deferred Phase 5/6 visualizations or new calculations.

**Supersession and fairness to the revision author.** Antigravity's latest
remediation followed the previous C14-A directions to preserve distinct
same-capture windows and independent per-slot rates. Those directions no longer
describe the user's desired timing. Withdraw the previous positive counterexample
(left cap-a 0–2 s / speed 1; right cap-a 10–12 s / speed 2): disjoint windows are
incompatible under UD-02, and differing rates cannot drive one visualization.
Keep the per-slot identity/persistence improvements; change clock semantics,
validation and test expectations. Also withdraw any earlier recommendation to
limit a Butterchurn pane to one recording or to prohibit exploratory
cross-recording input combinations.

### Required F24 correction and evidence

**C15-A — distinguish selections, clocks and resources.** Preserve logical source
IDs, bounds, channel projection, transform graph and provenance through
reconstruction, swap, edits, serialization, resave and duplicate. Key timing
coordination by originating capture within the pane, not by logical source ID
alone; keep other panes independent. One clock does not require one physical
reader/lease. Preserve sharing, C4-A acquisition-token cleanup and
make-before-break behavior without disturbing other slots or sibling panes.

**C15-B — honest timeline validity.** Specify and implement concurrent validity
over common capture-time support. With windows [10,30] and [20,40], time 20–30
is valid; time 10 is unavailable to the second input. [0,2] and [10,12] have no
valid simultaneous time. Do not silently change selected windows or make a
comparison appear valid by independently looping, holding, padding or shifting
same-capture input. A same-capture baseline/event pair with non-overlapping
segments is not an exception: explain the incompatibility and allow correction,
an overlapping selection, or a different-capture reference. Do not invent a
static-baseline exception. For different captures, a useful acceptance trace is
A10/B35 -> A15/B40 after five playback seconds at rate 1.

Document and exercise pause, seek, restart, loops, endpoints, missing/gapped
input and imported legacy conflicting offsets/rates. Preserve saved selections;
surface a clear resolution path for an incompatible combination rather than
silently normalizing it. Do not imply user alignment between recordings proves
a common physical acquisition clock; existing shared_clock/coherence/phase and
N13/N14/N17 restrictions remain in force.

**C15-C — generality and traceability.** Use source lineage and timestamp
coordinates for transformed/calculated input; account for processing/window
support, not merely arrival time or renderer index. Keep generic slot handling
open to more than two inputs without adding new Phase 5/6 algorithms. Provide
input details from the pane using existing capture/marker metadata paths.
Do not add blink classifiers or fabricate baseline/event labels.

**C15-D — meaningful regressions and specification consistency.** Revise
plan/master/Plugin 02 and related generic contracts. Replace the old disjoint
same-capture positive regression with explicit incompatible-selection evidence.
Use distinct captures for independent-start positive tests. Exercise actual
mounted controls/binding and real-backend coordinates for overlap
synchronization, different-capture origins, uniform rate, derived lineage,
save/reopen/duplicate/swap, traceability, lease reuse, sibling isolation and
zero-lease cleanup. Maintain F23/F25 behavior and restoration pixel evidence.
Run the full authorized regression commands after changes; passing older tests
alone does not establish UD-02 compliance.

### Dispositions and independent inspection in this turn

| ID / scope | Disposition |
| --- | --- |
| F24 / previous C14-A | open / blocking pending UD-02 integration and independent verification |
| UD-02 / C15-A–C15-D | binding clarification; next implementation and verification target |
| F23, F25 | retain prior resolved dispositions; latest preservation claims not reverified by runtime suites here |
| F01–F22 / accepted Phases 0–3 | retain prior reviewed acceptance, subject to regression checks of touched shared infrastructure |
| Phase 4 | not yet accepted |
| Phase 5–6 | no new authorization; must remain unimplemented and unchecked |

**Sources checked:** MuseBoard AGENTS.md and project guidance read for this turn;
feedback standing instructions and Cycle 014 review/recheck; Antigravity's
2026-12-01T01:50:20-06:00 response; implementation plan, master properties and
Plugin 02 specification; production pane-sync.ts, pane-binding-helpers.ts and
per-slot workspace model. In particular, shouldSharePrimaryReader() currently
conditions sharing on logical identity/bounds/policy; resolveSecondaryBinding()
passes per-slot loop/speed/window/group/offset through to separate replay
resolution. This matches the earlier request but does not enforce UD-02.
No conclusion about full Phase 4 runtime correctness is drawn from that source
inspection. Antigravity's reported 195 Python / 178 frontend / 9 E2E passes
are **author-reported, not independently rerun in this turn**.

**Apply / Verify / Undo / Change class:** append only this clarification and
handoff; verify preserved history, protected-file hashes and resulting diff;
remove only this new entry if requested; reversible review documentation.
No check:all/build/e2e/focused application suite was run: this turn records
superseding user requirements and prepares implementation instructions, rather
than accepting the previous implementation against obsolete criteria.
No application code, author response, plan/master, manifests, recording content,
hardware, service/database state, commit or push is changed.

Preappend feedback SHA-256:
`0ff0037d1ce5b80562f7ccff31a15b757fa0272672249680efe8306b0e60a1b0`.
The preservation probe compares the original feedback byte prefix plus 253
baseline file hashes and database hash/size/mtime, excluding only this intended
feedback append. Receipt:
`/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-cycle015-clarification-6mh4iip2/preservation.json`.

### Copyable Antigravity handoff

```text
Continue MuseBoard Phase 4 remediation ONLY in /Users/joshc/develop/museboard.

Read AGENTS.md, then docs/visualize-discussion/DESIGN-REVIEW-FEEDBACK.md Cycle 015 at 2026-12-01T02:32:21-06:00, including binding user clarification UD-02 and the supersession of the old C14-A same-capture test. Read your 2026-12-01T01:50:20-06:00 response, IMPLEMENTATION-PLAN.md, SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md, and first_pass_visualizations/02-butterchurn-presets.md.

Your last implementation followed the earlier review instructions. The user has now clarified the intended behavior. Keep the per-slot metadata/persistence improvements; revise F24 to these rules:

1. Each Butterchurn pane independently selects/swaps left and right sources/channels/windows, including different recordings or sessions within one pane. Baseline-versus-event and synchronized same-run exploration are equally valid starting configurations, not exclusive modes. Support experimentation; do not restrict a pane to one recording.
2. Inputs from the SAME capture share one capture-time cursor within the pane, regardless of logical source IDs or transform wrappers. Different selected windows are valid only at common capture times. For [10,30] and [20,40], concurrent playback is valid within [20,30]; [0,2] and [10,12] are incompatible. Never silently offset, freeze, pad, or independently loop these into an apparently valid comparison. Explain an incompatible selection and preserve the user's selections for correction. Non-overlapping baseline/event segments from one capture do not create an exception.
3. DIFFERENT captures can have independent starting origins: A10/B35 at normal rate becomes A15/B40 five playback seconds later. Default original rate; any visualization-defined speed change applies equally to ALL inputs and is disclosed in the information panel. This does not request new speed controls. Keep render/maxFps cadence separate from playback rate. Define and test pause/seek/restart/loop/end/gap behavior without violating these rules.
4. Keep each pane's clock ownership independent. Separate logical selection identity, capture-clock identity and physical lease/reader sharing. One synchronized cursor does not require one physical reader. Preserve C4-A retry/replacement cleanup, channel-only lease reuse, sibling continuity and zero-lease teardown.
5. Apply the timing/provenance contract to transformed/calculated inputs and any number of declared slots; preserve capture coordinates, transform/window support and input lineage. Do not assume matching arrival times or renderer frame indices establish alignment. Butterchurn remains two inputs; do not implement Phase 5/6 renderers or calculations. Preserve shared_clock restrictions for coherence/phase; exploratory cross-recording mixing does not prove physiological alignment.
6. From the visualization, make EACH input's session/recording, channel/projection, selected window, original/current timestamps and attached metadata/tags/baseline/event markers inspectable. Derived inputs expose upstream lineage. Reuse existing metadata/marker APIs; do not invent labels or trained detectors.

Update plan/master/Plugin 02 and relevant generic contracts, plus the minimal shared runtime paths needed for Phase 4. Preserve full per-slot identity through load/swap/save/reopen/duplicate and legacy single-slot compatibility. Handle legacy conflicting offsets/rates explicitly. Replace the old disjoint-same-capture positive test with an incompatibility regression; retain independent-start coverage using DIFFERENT captures. Add mounted and real-backend tests for same-capture overlap synchronization, different-capture origins, derived lineage, uniform rate, persistence, traceability, sibling isolation and cleanup. Document any unsupported case honestly.

Retain F23 preset persistence, F25 explicit context release and fresh post-restoration pixels, UD-01a disclosures, fault isolation and lazy vendor/preset splitting. Rerun check:all, build, e2e and focused regressions under Node24.21.0 with UV_NO_SYNC=1 UV_OFFLINE=1. Report coverage, pytest warnings, expected injected faults, unexpected browser errors and server diagnostics separately.

No Phase 5/6 implementation, hardware, dependency installs/upgrades, real recording/database changes, commits or pushes. Do not edit Codex's feedback file. Append a timestamped response to ANTIGRAVITY-DESIGN-RESPONSES.md accounting for F24/UD-02, changed paths, clock mapping, tests and remaining limits. End with a copyable prompt requesting independent Codex Cycle 016 verification of the revised requirements and implementation, the next feedback append and handoff. Do not declare Codex acceptance or Phase 5 authorization.
```


## 2026-12-01T03:47:11-06:00 — Cycle 016 — Independent Codex verification of Phase 4 / F24 under UD-02

**Decision: `changes_requested`. F24 is `partially_resolved`, High / blocking;
Phase 4 is not accepted.** The existing regression suites pass, and the revised
raw same-capture overlap/rejection behavior is useful progress. Independent
production-path diagnostics nevertheless reproduce transport and derived-clock
defects; window selection and full traceability are also incomplete. UD-02
remains binding without further user decisions. Do not restart the old
disjoint-same-capture independent-playback requirement.

### Dispositions carried forward

| ID / obligation | Independent disposition |
| --- | --- |
| F24 / C15-A | partial: raw overlap uses the common capture window and direct sharing; general derived/runtime clock coordination remains incomplete |
| F24 / C15-B | partial: disjoint windows, same-capture conflicting offsets and basic capture rate conflicts reject; real incoming-frame transport behavior is incorrect |
| F24 / C15-C | partial: generic planner walks slots and produces lineage/metadata summaries; multi-upstream lineage loses constraints and full input details are not reachable |
| F24 / C15-D | partial: all requested suites rerun successfully; existing tests miss the reproduced scenarios and do not fully evidence the claims |
| UD-02 | accepted/binding, integration incomplete; C16-A–E below are the next corrections |
| F01–F22 / Phases 0–3 | retain accepted reviewed scope; fresh full regression suites found no failures, without claiming exhaustive proof of every historical invariant |
| F23 | retain resolved; focused preset persistence/regressions and browser scenario pass |
| F25 | retain resolved; explicit old-context release remains in production, focused tests and fresh post-restoration nonblank browser check pass |
| UD-01a | retained: fixed scaling/detrend and read-only stock AGC/FFT/smoothing/unseeded disclosures; no custom controls added |
| Phase 4 | pending corrections and independent verification |
| Phase 5–6 | no authorization; no implementations added and future boxes remain unchecked |

### Fresh verification evidence

All commands used **Node24.21.0**, explicitly prepending
`/Users/joshc/.nvm/versions/node/v24.21.0/bin` to PATH, with
`UV_NO_SYNC=1 UV_OFFLINE=1`. The default shell had Node20.20.0;
none of the reported npm verification used that version. Python was 3.12.12.
No installs/upgrades, hardware access, production server restart or real
database connection was needed. Playwright used the existing scripted fixture
backend/private temporary storage and isolated loopback ports 8001/5174.

| Command | Exit / evidence |
| --- | --- |
| `npm run check:all` | 0; Ruff 94 formatted files, lint and Pyright 0 errors/warnings; Prettier/ESLint/tsc pass; **196 Python passed, 4 skipped, 0 pytest warnings**, coverage **88.39%** (5420 statements / 629 missed); **34 frontend files / 180 passed**, statements **84.10%**, branches **73.92%**, functions **86.10%**, lines **86.46%** |
| `npm run build` | 0; **564 ms**; main 801,898 bytes; separate Butterchurn descriptor 14,448, engine 197,234, presets 645,541 bytes |
| `npm run e2e` | 0; **9 passed (1.2m)**, including two Butterchurn panes, sibling/acquisition fault isolation, old-canvas replacement and fresh nonblank post-restoration snapshot pixels |
| `uv run pytest backend/tests/visualization/test_f24_multislot_roundtrip.py --no-cov -v` | 0; **2 passed (1.15s)**, no warnings |
| `./node_modules/.bin/vitest run --root frontend src/visualization/plugins/butterchurn/` | 0; **5 files / 20 passed**, 5.67s |

**Diagnostics separately:** browser tests report **0 unexpected console/page
errors under their explicit filters**. The named
`Error: Injected Phase 4 E2E pane fault` / PaneFaultProbe boundary stack is
expected and appears in server-forwarded browser output. No EPIPE/ECONNRESET
appeared in this run. The production build still emits the existing >500kB
chunk-size warning. Frontend coverage's configured gate is **80% statements**;
branches at 73.92% are not an 80% branch-coverage claim.

Source/runtime import inspection and generated chunk references preserve the
lazy chain: main -> Butterchurn descriptor -> separate engine/preset chunks.
The main does not contain the sampled engine/preset implementation signatures.
Boundary scans found **0 non-test visualization fetch()/new WebSocket()
sites**, **0 non-test AnyKeyword AST nodes**, and **0 non-test application
Winamp hits**. Phase5/6 checked boxes: **0**; plugin06/delta/blink
implementations remain absent. All six intended visualization outcomes remain
in the plan; this review authorizes none of the deferred work.

### C16-A — High / blocking: planned derived synchronization is not runtime ownership

Source: [pane-clock-policy.ts](../../frontend/src/visualization/pane-clock-policy.ts),
[pane-sync.ts](../../frontend/src/visualization/components/pane-sync.ts),
[pane-binding-helpers.ts](../../frontend/src/visualization/components/pane-binding-helpers.ts).

The planner computes effective bounds for a derived slot, but
resolveDerivedBinding() takes only sourceValue/slotId/inventory/projection and
subscribes to the existing producer. It neither reconstructs pane-owned
upstreams nor applies the effective bounds/cursor/rate. The derived path releases
its replay ref; pane control dispatch consequently has no owned derived replay
target. A calculated label saying "same-capture sync" does not coordinate those
running streams.

**Executable source-path counterexample:** a contract-compatible synthetic
time-series transform wraps an existing cap-a replay over [0,40]. The same pane's
raw slot selects cap-a [10,30]. evaluatePaneClockPlan() returns compatible and
effective **[10,30] for both**, but actual syncPaneBindings() creates only the
raw [10,30] replay, leaves the derived binding at its existing tx:test stream
and sends **0 upstream control calls**. No shared-clock/group or per-pane
coordinate admission is installed on that existing stream. This tests the
generic extension seam; it does not claim a Phase5 time-series transform is
already implemented.

Separately, mergeDerivedWalk() uses the first non-null start/end/speed/offset;
walkGraphSnapshot() similarly takes the first source values. A synthetic
multi-input transform with same-capture upstreams **[0,40] speed1** and
**[45,50] speed2** is incorrectly accepted as **[0,40] speed1**, with both
capture labels listed but the second branch's constraints lost. Matching
capture IDs alone cannot prove valid multi-input timing.

**Correction:** preserve per-upstream coordinate/support/rate constraints,
validate every contributing branch and retain transform window semantics.
Establish actual pane-owned runtime dependencies or another explicit coordinate
coordination mechanism for supported derived combinations. Do not seek or
retime another pane's shared producer. Use existing graph/lease facilities and
keep extension contracts general; no Phase5 algorithms are requested. Unknown
or unsupported temporal mappings need an honest compatibility explanation,
rather than an asserted synchronized state. Do not solve this by prohibiting
valid derived or cross-recording experiments. Test positive derived streaming
and 3-slot runtime coordination, including two secondary slots from one capture;
the existing 3-slot assertion covers only the pure planner.

### C16-B — High / blocking: secondary telemetry corrupts the pane transport coordinate

Source: [pane-binding-helpers.ts](../../frontend/src/visualization/components/pane-binding-helpers.ts)
createPaneStreamBridge() (lines269–275);
[useVisualizationPane.ts](../../frontend/src/visualization/components/useVisualizationPane.ts)
dispatchReplayControl()/dispatchSecondaryReplays().

Every replay frame calls setPositionSec(ts), regardless of delivery slot. For
A starting10 and B starting35, the primary scrubber therefore alternates between
different capture coordinate systems as their frames arrive.

**Mounted production-hook counterexample:** using VisualizationPaneView,
PlaybackManager and real stream routing with synthetic API envelopes:
A emits position15 -> main scrubber **15**; B emits position40 -> main scrubber
**40**. Advancing that displayed position to41 sends
**seek A41 / B55** (B clamps to its endpoint).
A one-second advance at A15/B40 must instead retain the relationship
**A16/B41**. The diagnostic asserts and prints the observed faulty behavior;
its exit0 means the bug was reproduced, not that the application is correct.

**Correction:** keep per-slot timestamp telemetry separate from a defined
pane/primary transport coordinate. Derive seeks from the correct playback
origin, including effective overlap and group/member offsets, rather than the
last arriving input. Exercise both arrival orders and actual coordinate output
after seek/pause/resume/restart/loop. Document/test endpoints and gaps; an
unavailable/ended input's last rolling buffer must not be presented as a valid
current paired input. Preserve pane independence and uniform rate; live/read-only
or shared derived inputs cannot be claimed retimed merely by changing pane.speed.

### C16-C — High / blocking: user window selection/correction is absent

Source: [InputControls.tsx](../../frontend/src/visualization/components/InputControls.tsx),
[VisualizationPaneView.tsx](../../frontend/src/visualization/components/VisualizationPaneView.tsx),
[pane-sync.ts](../../frontend/src/visualization/components/pane-sync.ts)
buildSecondarySlotPatch().

The visible controls choose source/channel and offer one scrubber; they do not
choose either slot's start/end window. The secondary patch helper accepts and
copies only sourceValue/channelModeId, so passing startSeconds/endSeconds through
the broader PaneSlotSelection callback would also lose those edits.
The new tests configure windows by constructing an ExperimentSpec in test code.
That does not give the user a way to create A[10,30]/B[35,55] or correct the
disjoint selections the compatibility message tells them to change.

**Correction:** expose a bounded, accessible per-input origin/window selection
and correction path from the pane. Numeric window fields or reuse of an existing
range/marker selector can satisfy this; a new complex workbench is unnecessary.
Preserve logical selected bounds and effective overlap separately. Exercise
editing each slot, invalid-to-valid correction, swaps, save/reopen and duplicate
through actual controls. Baseline/event and same-run exploration remain equally
valid starting configurations; do not require JSON editing or add unrelated
speed-control scope.

### C16-D — Medium / blocking for UD-02 completion: full input details are not inspectable

Source: [pane-traceability.ts](../../frontend/src/visualization/pane-traceability.ts)
summarizeCaptureMarkers() (lines36–55), and
[MappingInfoPopover.tsx](../../frontend/src/visualization/components/MappingInfoPopover.tsx).

The marker list is truncated to four entries and "(+N more)", without a details
action, link or expansion. The popover tooltip repeats the same truncated line.
In the executable six-marker fixture, **marker-5/tag-5 is absent from every
returned disclosure entry**. This fails the requested ability to inspect attached
metadata even though the initial summary is useful.

The metadata hook also catches failures as [], displayed as "none recorded".
Timestamp state survives binding changes and falls back to the selected origin
when no frame has arrived, so selected/unknown/current states can be confused.
Derived multi-input lineage is additionally limited by C16-A.

**Correction:** retain concise summary lines and provide a reachable full
per-input details view/navigation using the existing metadata paths. Distinguish
loading/error/empty, clear outdated per-slot telemetry on binding replacement
and show unknown current time honestly. Include full markers/tags/ranges and
source/projection/selected/effective/current coordinates with upstream lineage;
do not fabricate labels or detectors.

### C16-E — Evidence limits and specification accounting

The backend overlap test manually computes max(start)/min(end), creates one
reader and checks one received frame against those bounds. It does not drive
frontend planning/binding or prove two independently sourced/derived coordinates
remain synchronized. Its cross-capture sibling test checks first-frame ranges
and cleanup; it does not exercise transport operations or long-running
coordinate correspondence. The new mounted cross-capture test mocks
subscribeStream() as a no-op, so no replay frame can expose C16-B. Negative
derived rejection and planner-only N-slot tests do not establish positive
derived runtime behavior.

Add production-path regressions for C16-A–D, with actual incoming frames, loop/
end/gap/reset transitions and numerical/coordinate checks through owned runtime
resources where relevant. Keep registered synthetic test producers inside test
fixtures; they are not new application algorithms or hardware evidence.
Update plan/master/Plugin02 claims to match that coverage; retain acceptance as
pending and correct Phase4 checkbox descriptions still saying "awaiting Cycle014".
Do not weaken gates or declare arbitrary calculated data synchronized because
the inventory walk returned a capture ID.

### Preservation, scope and receipts

**Apply / Verify / Undo / Change class:** append this review only; independently
run the requested suites plus outside-repo diagnostics and integrity probes;
undo only this append if requested; reversible review documentation.
All baseline application/test/specification/manifest and Antigravity-response
contents were unchanged before this append. No dependency install/upgrade,
personal recording read, hardware action, commit or push occurred. Existing
working-tree edits were retained.

Preappend feedback SHA-256:
`17afd20ba9fc4394e5c071f107023e55421fc7911aa62ceb3b1b4d7092d26252`.
Database SHA-256 remains
`300efaad7b27ba170f9f78d049756f1cfdf3a14c3685c59a6510c390e7a62a8b`,
size630,784; mtime1796002876036754169ns. Manifests also match HEAD.
The final preservation probe verifies the original feedback byte prefix, all
baseline file hashes except this intended append, and database hash/size/mtime.

**Sources checked:** AGENTS.md and relevant required project guidance; feedback
standing instructions and Cycle015; requested plan/master/Plugin02 and
Antigravity response; clock/traceability, pane binding/transport/UI paths;
serializer/reconstructor, PlaybackManager, backend inventory/leases/replay,
registered plugin/runtime/capability boundaries; new and retained focused tests,
Playwright fixture and fault/restoration assertions. Loaded Superpowers
verification-before-completion and using-superpowers; claims above use fresh
outputs, not the revision author's report.

Receipts and runnable diagnostics:
`/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-cycle016-1bo2exzn/`
contains baseline.json, check-all.log, build.log, e2e.log, focused-python.log,
focused-frontend.log, boundaries.json, bundle-and-types.json,
lazy-import-chain.json, probe-source-policy.mjs, probe-source-policy.log,
probe-source-policy.json, clock-probe.test.tsx, probe.vitest.config.mjs,
probe-mounted.log, preappend-preservation.json and preservation.json.
The mounted diagnostic uses an absolute scratch config; rerun with
`./node_modules/.bin/vitest run --config /private/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-cycle016-1bo2exzn/probe.vitest.config.mjs -t Codex`.
The source-path diagnostic runs with
`node /var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-cycle016-1bo2exzn/probe-source-policy.mjs`.
Initial scratch-only test-loading attempts failed on /var realpath resolution
and Vitest mock-hoisting/import identity; the final config resolves those
failures. Canvas is stubbed in the mounted transport diagnostic; it tests
coordinates/UI, not GPU rendering. Its inherited test is intentionally filtered
out (1 diagnostic passed / 1 filtered skip); this is separate from the full
application suites and their counts.

### Copyable Antigravity handoff

```text
Continue only authorized MuseBoard Phase 4 remediation in /Users/joshc/develop/museboard.

Read AGENTS.md, DESIGN-REVIEW-FEEDBACK.md Cycle 016 at 2026-12-01T03:47:11-06:00, binding UD-02 in Cycle 015, your 2026-12-01T03:04:56-06:00 response, and the implementation plan/master/Plugin 02 specification.

F24 remains partially_resolved / blocking. Existing suites passed independently, but Codex reproduced missing behavior. Address C16-A–C16-E in the feedback file:

C16-A: Implement actual pane-owned clock coordination for supported derived inputs and all declared slots, not just effective-window validation. resolveDerivedBinding currently subscribes to an existing upstream stream without applying the planned clock/window/rate; controls have no owned derived replay target. Reuse existing graph reconstruction/lease facilities to obtain appropriate pane-owned runtime dependencies without seeking or changing a sibling's shared producer. Track every contributing upstream's coordinates/window/rate/offset; do not discard all but the first branch. Codex's same-capture derived graph with upstreams [0,40] speed1 and [45,50] speed2 was incorrectly accepted. Add positive mounted + real-stream derived synchronization and negative multi-branch tests, plus 3-slot runtime coverage. Keep calculated sources extensible without adding Phase 5 calculations. Treat unmappable timing honestly rather than claiming synchronization; do not prohibit valid cross-recording or derived combinations.

C16-B: Fix the authoritative pane transport coordinate. With A15/B40, B's arriving frame currently overwrites the main scrubber to40; moving it to41 sends A41/B55, rather than a one-second advance to A16/B41. Maintain per-slot telemetry separately from the pane/primary transport coordinate; translate origins and group offsets correctly. Test real incoming frames, both arrival orders, seek, pause/resume, restart, loops/endpoints/gaps, grouped sources, and source swaps. Do not present an ended or unavailable input's last buffer as valid current data.

C16-C: Expose an actual per-input window/origin selection and correction path. Current controls only select source/channel; buildSecondarySlotPatch drops startSeconds/endSeconds patches. Users must be able to configure A[10,30]/B[35,55] and correct disjoint same-capture windows from the pane, without hand-editing experiment JSON. Preserve selected logical bounds independently of effective overlap and retain all-slot save/reopen/swap/duplicate and legacy compatibility. Baseline/event and same-run exploration remain equally valid starting configurations; no new speed-control requirement.

C16-D: Make full per-input traceability reachable. Current marker disclosure truncates after four entries with only "(+N more)" and no details/navigation; Codex's sixth marker/tag is inaccessible. Keep concise info summaries but provide complete marker/tag/range details. Distinguish metadata loading/failure from "none recorded", and clear stale timestamps when bindings change. Show source/capture/session identity, channel/projection, original/selected/effective/current coordinates and transform lineage truthfully.

C16-E: Strengthen evidence and correct overclaims. The backend overlap test currently computes the intersection itself and creates one reader; the cross-capture test checks first-frame ranges, while the mounted transport test supplies no incoming frames. Add production-path tests that catch the failures above, including a contract-compatible synthetic registered transform where needed, not a new product algorithm. Reconcile plan/master/Plugin02 implementation claims and stale Cycle014 gate labels with actual evidence.

Use Codex's outside-repo diagnostics and receipts referenced in Cycle016. Preserve accepted F01–F22, resolved F23/F25, UD-01a, preset persistence, explicit context release, fresh post-restoration E2E pixels, fault isolation, and lazy vendor/preset splitting. Keep same-capture overlap validity and different-capture independent origins. One clock need not mean one physical reader.

Rerun npm run check:all, npm run build, npm run e2e and focused tests under Node24.21.0 with UV_NO_SYNC=1 UV_OFFLINE=1. Report Python/frontend coverage, pytest warnings, expected injected faults, unexpected browser errors and server diagnostics separately. Do not lower gates or count mocks as proof of emitted coordinate alignment.

No Phase5/6 implementation, hardware access, dependency installs/upgrades, real recording/database changes, commits or pushes. Do not edit Codex's feedback file. Append a timestamped per-ID/C16-A–E response with changed paths, clock/ownership decisions, results and limitations to ANTIGRAVITY-DESIGN-RESPONSES.md. End with a copyable prompt requesting independent Codex Cycle017 verification and the next feedback/handoff. Phase4 remains unaccepted; Phase5 still needs separate explicit user approval.
```


## 2026-12-01T04:32:36-06:00 — Cycle 017 — Independent Phase 4 remediation verification (F24 / UD-02)

**Verdict: `changes_requested`. F24 remains `partially_resolved`, High /
blocking; Phase 4 is not accepted.** There is verified progress: per-input window
editing/recovery, complete marker details, primary scrubber filtering and neutral
ended/gapped buffers now work in the exercised paths. The remaining blockers
are derived graph ownership/composition and offset-aware transport. No new
top-level finding IDs are introduced; C17-A–C below carry forward the unresolved
parts of F24 / C16-A, C16-B and C16-E.

### Per-ID dispositions

| Finding / obligation | Disposition after independent checks |
| --- | --- |
| F24 / C16-A | partially_resolved / blocking: complete branch constraints improve known conflicts and 3-slot raw sharing works; derived ownership still depends on slot order and only rewires one level |
| F24 / C16-B | partially_resolved / blocking: A15/B40 primary isolation and ungrouped A16/B41 seek verified; ended/gapped null-frame reset verified; nonzero-offset seek conversion remains wrong |
| F24 / C16-C | resolved at reviewed scope: primary/secondary numeric Start/End controls retain patches, recover from disjoint windows and preserve selected bounds on save |
| F24 / C16-D | resolved for reachable full details, loading/error distinction, and source/window-driven awaiting-frame reset in the exercised paths; clock identity/offset transitions need the additional C17-B/C tests |
| F24 / C16-E | partially_resolved: tests and Cycle017 status labels updated; positive derived streaming and offset-aware integration remain unproven and independently fail structural/coordinate probes |
| UD-02 | binding, no new user decision needed; integration remains incomplete |
| F01–F22 / accepted Phases 0–3 | retain prior acceptance at reviewed scope; full fresh suites pass, without claiming exhaustive proof of every historical invariant |
| F23 / F25 | retain resolved: focused preset/lifecycle tests and browser fault/restoration pixel checks pass |
| UD-01a | preserved; stock engine disclosures remain read-only; no custom processing controls added |
| Phase 5–6 | unauthorized and unimplemented; checked future boxes 0 |

### Fresh commands and evidence

**Environment:** Node **24.21.0**, explicitly selected through PATH;
`UV_NO_SYNC=1 UV_OFFLINE=1`; Python **3.12.12**. Browser tests ran only the
existing loopback scripted fixture/private temporary database backend and
headless Chromium. No hardware or running production service was accessed.

| Command | Independent result |
| --- | --- |
| `npm run check:all` | exit0; Ruff 94 formatted files, Pyright 0 errors/warnings, Prettier/ESLint/tsc pass; **196 Python passed / 4 skipped / 0 pytest warnings**, Python **88.60%** coverage (5420 statements, 618 missed; printed rounded89%); **36 frontend files / 185 passed**, statements **84.79%**, branches **74.55%**, functions **87.00%**, lines **87.15%** |
| `npm run build` | exit0, **483ms**; main **811,155** bytes, descriptor **14,626**, Butterchurn engine **197,234**, presets **645,541**; lazy main -> descriptor -> engine/preset references preserved |
| `npm run e2e` | exit0, **9 passed (1.3m)**, including independent Butterchurn instances, preset retention, fault isolation, old-canvas replacement and fresh post-restoration nonblank pixels |
| `uv run pytest backend/tests/visualization/test_f24_multislot_roundtrip.py --no-cov -v` | exit0, **2 passed (2.45s)** |
| `./node_modules/.bin/vitest run --root frontend src/visualization/plugins/butterchurn/` | exit0, **7 files / 25 passed (5.81s)** |
| Outside-repo public-renderer neutral-buffer diagnostic | exit0, **1 passed (29ms test / 1.11s total)**; right buffer all128 after gap, left data preserved, left all128 after end |
| Outside-repo production binding/clock probe | exit0; reproduces C17-A, including swap/order dependence, nested transform bypass, missing-branch flag failure and stale owned lease |
| Outside-repo production dispatch + real-backend group probe | exit0; reproduces C17-B using synthetic captures; first emitted capture times **1.800781 / 4.902344s** from group requests **1.6 / 4.4s**, offsets **0.2 / 0.5s**; cleanup **0 leases** |

**Diagnostics kept separate:** Pytest has no warnings. Frontend/jsdom emits
`Not implemented: HTMLCanvasElement's getContext() method: without installing the canvas npm package`
during several mocked-renderer tests; these are nonfatal test-environment
diagnostics, not browser/GPU evidence. The production build retains its >500kB
chunk warning. E2E reports **0 unexpected browser console/page errors under its
explicit fault filters**; the deliberate
`Error: Injected Phase 4 E2E pane fault` / PaneFaultProbe boundary stack is
expected. No EPIPE/ECONNRESET or backend traceback appeared in this run.
Configured frontend coverage gate is **80% statements**, not an 80% branch
coverage claim. Four Python hardware-validation skips remain skips.

Boundary probes: **54** non-test visualization TS/TSX files, **0 AnyKeyword AST
nodes**, **0 fetch()/new WebSocket() sites**, **0 Winamp hits**.
Only Welch remains in the production transform family; no delta/sync-anchor/
workbench/Plugin06 implementation was added. Phase5–6 checkboxes remain unchecked.
All six planned visualization outcomes remain in the packet.

### C17-A — High / blocking: derived ownership is order-dependent and flattens the graph incorrectly

Source: [pane-sync.ts](../../frontend/src/visualization/components/pane-sync.ts)
syncPaneBindings()/seedCaptureBindings()/resolveSecondaryBinding(), and
[pane-derived-sync.ts](../../frontend/src/visualization/components/pane-derived-sync.ts)
buildRemappedInputBindings()/tryAcquirePaneOwnedDerived().

**Verified improvement:** raw primary cap-a[10,30] plus a derived secondary
directly wrapping cap-a[0,40] creates one pane replay and one pane-owned transform
using that replay. The original producer is not sought/retimed. Three raw slots,
including two secondaries from one capture, share the appropriate raw reader.

**Independent production-function matrix** (synthetic time-series extension
inventory, real syncPaneBindings and PlaybackManager, instrumented API):

- Raw first / derived second: compatible; **1 replay / 1 owned transform**;
  bindings point at owned:raw1 / owned:tx2.
- **Swapped, derived first / raw second:** compatible; **1 replay /
  0 owned transforms**; the primary still points to the original tx:a producer
  while the raw secondary points to owned:raw1. Primary resolution never calls
  the ownership helper, and the later raw reader cannot synchronize it.
- All-derived inputs: compatible; **0 owned replays / 0 owned transforms**,
  binding both slots to the original tx:a stream. There is no pane-owned
  transport target. This is not proof that an arbitrary original producer
  happens to be out of sync; it proves the pane has no independent clock
  ownership/control path for the accepted configuration.
- **Nested transform:** original gain7 -> gain3 graph produces only a new gain3
  transform, whose input requests **owned raw stream + output_id filtered**.
  The raw stream exposes raw, not filtered. Matching capture_id at an
  intermediate transform is not permission to replace that calculation with
  raw data. The input/output contract is invalid and the gain7 node is skipped.
  This is a constructed production request from a contract-compatible synthetic
  extension fixture, not a claim that Phase5 product calculations exist.
- A transform with one known branch plus a missing upstream returns
  **compatible=true / timingUnmappable=false**. walkInventoryDerived() drops
  unknown branches as empty walks; buildDerivedSlotLineage() flags only
  zero total branches, so partial missing metadata is treated as complete.
- Rebind owned derived A -> existing derived B with no raw B reader:
  fallback binds original tx:b, **release calls remain []** and the old
  right-slot owned lease remains cached until unmount. Cleanup at final
  disposal does not make obsolete resources during rebinding correct.

**Required correction:** separate source-clock acquisition from slot-order
resolution, reconstruct the reachable derived DAG topologically using existing
graph/registry/lease facilities, preserve every transform/output/projection and
parameter, then resolve all slots against that owned graph. Support derived
primary inputs, multiple derived-only inputs, nested graphs and N-slot ordering.
Do not mutate sibling producers or silently fall back to an uncontrolled stream
while claiming pane synchronization. Carry unknown timing constraints from every
branch and disclose/reject unmappable combinations truthfully. Release obsolete
owned graph resources on replacement, including fallback/cancel paths.
Preserve valid exploratory cross-recording/calculated input combinations;
no Phase5 calculations or new product algorithms are requested.

### C17-B — High / blocking: capture/group coordinate conversion applies offsets incorrectly

Source: [pane-transport.ts](../../frontend/src/visualization/components/pane-transport.ts)
computePrimaryOrigin()/buildSecondaryExtras()/dispatchReplayControl();
[leases.py](../../backend/visualization/leases.py) _update_group();
[sources.py](../../backend/visualization/sources.py) sync_from_group()/apply_control().

**Verified improvement:** primary-slot filtering fixes A15/B40 arriving in either
order, and the ungrouped zero-offset +1s path dispatches A16/B41. The independent
renderer diagnostic also verifies neutral128 reset on explicit null-frame
gapped/ended slot events without clearing its sibling slot.

**Remaining counterexample:** frontend dispatch for start A10/B35,
offsets2/5, separate group IDs and capture-time seek16 sends group requests
**A16 / B44**. Backend group coordinates are converted to member coordinates
by adding each member offset again. In a scaled real-backend synthetic fixture
(start1/3.5, offsets0.2/0.5), the corresponding requests **1.6/4.4** emit
**1.800781/4.902344**. The primary should seek to the requested capture1.6,
not1.8. Values are sample-grid rounded; the ~0.2s displacement is not a
sub-sample tolerance issue.

**Required correction:** define the authoritative pane/capture coordinate and
the backend replay/group command coordinate explicitly; translate exactly once
at the boundary, preserving effective overlap, selected origins and member
offsets. Check both grouped and independent replay controls with nonzero offsets,
not only the all-zero case. Keep intentionally linked group semantics explicit
and prevent accidental sibling clock changes. Swapping a derived source into
primary must retain transport ownership/availability rather than hide the replay
controls because sourceValue lacks the capture: prefix. Reset/revalidate telemetry
against the actual clock/binding identity when those coordinates change.
Retain uniform-rate, pause/restart/loop/end/gap behavior and pane independence.

### C17-C — Evidence and status reconciliation

C16-C and the core C16-D UI improvements now have useful mounted production-path
coverage: numeric edits recover disjoint windows, the selected logical windows
survive serialization, all six markers/tags appear in full details, marker
failures are distinguished from empty state and awaiting-frame text is exposed.

The new positive derived test still mocks createTransformInstance() and
subscribeStream() supplies no frames. It proves a single request remapping,
not preservation of nested calculations or emitted coordinate alignment.
The real-backend seek extension exercises production update_replay(), but only
asserts post-seek first-frame coordinates fall somewhere inside [target,end].
It does not assert the reset/epoch, exact first sample within a stated sample
grid tolerance, sequence continuity or numeric values; broad in-window bounds
can miss a wrong seek. The newly reconciled Cycle017 labels are correct as
pending-review labels, but checked Phase4 claims of general derived sync and
offset-aware transport still exceed the evidence.

Add production-path regressions for C17-A/B: both slot orders, derived-only
ownership, nested registered synthetic transform results, partial unknown
metadata, owned->other-derived fallback release, nonzero-offset emitted
coordinates, sibling continuity and zero leases. A small test-only registered
transform is appropriate; do not implement a new product analysis to test this.
Use meaningful expected coordinates/values/epochs, not only created bodies,
lease counts or broad range membership. Preserve the new UI and all earlier
accepted behaviors. Update plan/master/Plugin02 assertions to reflect actual
coverage and keep Phase4 acceptance pending.

### Scope, preservation and reproduction

**Apply / Verify / Undo / Change class:** append this review only; fresh full/
focused suites, production-path diagnostics and hashes; remove only this new
entry if requested; reversible review documentation. No application/test/spec/
author-response content was edited. No installs/upgrades, hardware access,
personal recording reads, commits or pushes. Existing author working-tree edits
were preserved.

**Protected preappend feedback hash:** unchanged from Cycle016 and the author's
report:
`4832214cd7cd94a51978a576ceeb179698db1e25cba0d348cde0392b8ab29211`.
Database hash **unchanged**:
`300efaad7b27ba170f9f78d049756f1cfdf3a14c3685c59a6510c390e7a62a8b`,
size630,784 / mtime1796002876036754169ns. Manifests match HEAD.
Preappend verification compared **534 baseline file hashes**, with **0 changes**,
plus database hash/size/mtime. The postappend probe checks the entire earlier
feedback byte prefix and every other baseline file.

**Sources checked:** AGENTS.md and the relevant project standards/process and
scope guidance already read for this loop; Cycle015 UD-02 and Cycle016 findings;
2026-12-01T04:16:38-06:00 Antigravity response; plan/master/Plugin02 contracts;
clock policy, binding/sync/derived/transport, window and metadata UI, renderer/
adapter, source graph/serializer/PlaybackManager, backend lease/replay contracts;
new focused tests and browser fixture/fault/restoration checks.
Superpowers verification-before-completion was loaded; claims above use this
turn's actual outputs.

**Evidence directory:**
`/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-cycle017-c1tl69s6/`
contains baseline.json, check-all.log, build.log, e2e.log, focused-python.log,
focused-frontend.log, probe-derived.mjs/.log/.json, probe-group-offset.py/.log,
neutral-slot.test.mjs, probe.vitest.config.mjs, neutral-slot.log,
boundaries-and-bundles.json, types.json, preappend-preservation.json and
preservation.json.

Rerun the outside-repo diagnostics from the MuseBoard root with the environment
above:
- `node /var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-cycle017-c1tl69s6/probe-derived.mjs`
- `uv run python /var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-cycle017-c1tl69s6/probe-group-offset.py`
- `./node_modules/.bin/vitest run --config /private/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-cycle017-c1tl69s6/probe.vitest.config.mjs`

The source probe uses synthetic inventory and instrumented APIs to inspect
production binding requests; the group probe uses real backend replay streams
and synthetic recordings in disposable storage. The neutral reset probe uses
public renderer ingest/render with an instrumented engine and null canvas
contexts; it is not GPU evidence. Diagnostic exit0 means its observed result
was reproduced, not that the affected application behavior is correct.

### Copyable Antigravity handoff

```text
Continue MuseBoard Phase 4 remediation ONLY in /Users/joshc/develop/museboard.

Read AGENTS.md, DESIGN-REVIEW-FEEDBACK.md Cycle 017 at 2026-12-01T04:32:36-06:00, binding UD-02 in Cycle015, and your 2026-12-01T04:16:38-06:00 response. Read the current implementation plan/master/Plugin02 specification.

Codex independently passed check:all (196 Python / 185 frontend tests), build, 9 E2E scenarios, 25 focused frontend tests and 2 focused backend tests. C16-C window editing/recovery and the C16-D full metadata/loading/error work are verified at the reviewed scope; retain them. The ungrouped A15/B40 scrubber/+1s fix and ended/gapped neutral-128 reset also work. F24 remains blocking for C16-A, the group-offset portion of C16-B, and incomplete C16-E evidence.

Address C17-A:
- Build pane-owned source clocks and the complete derived DAG independently of user slot order. Current synchronization only handles a secondary transform directly wrapping an already-created raw slot. Swapping derived to primary, using all-derived inputs, or referring to a capture before its raw slot is processed bypasses ownership.
- Preserve transform nodes, parameters, output IDs, projections and dependency order. Current nested test replaces an intermediate transform with a raw replay but keeps output_id filtered, skipping the calculation and constructing an invalid input.
- Propagate missing/unknown constraints from every branch. A known branch plus missing upstream currently returns compatible=true / timingUnmappable=false.
- Release obsolete owned transform leases on every successful binding replacement/fallback and on cancellation/disposal. Switching from owned derived A to existing derived B currently leaves the old A lease alive until unmount.
- Reuse the existing graph reconstruction/registry/lease mechanisms; do not create Phase5 calculations or prohibit valid calculated/cross-recording experiments. Do not seek or retime sibling producers.

Address C17-B:
- Define capture-time versus backend replay/group coordinates and convert member offsets exactly once. A frontend seek requesting capture1.6 with offset0.2 currently emits around1.8 on the real backend.
- Verify primary and secondary grouped/ungrouped inputs, nonzero offsets, explicit linked groups, swapped/derived primary sources and 3+ slots with real frames. Preserve A15/B40 -> A16/B41 and selected-window/effective-overlap semantics.
- Revalidate/reset telemetry with actual clock/binding identity changes. Preserve explicit pause/restart/loop/end/gap behavior and independent panes.

Address C17-C evidence/accounting:
Use the runnable outside-repo diagnostics referenced in Cycle017. Add meaningful mounted lifecycle and real-backend registered synthetic transform tests for the cases above, verifying emitted coordinates and transform results, source swap invariance, sibling continuity and zero leases. The existing positive derived test only mocks createTransformInstance and supplies no frames. Strengthen backend seek assertions beyond broad in-window bounds: check the seek/reset epoch, expected first sample coordinate within a stated sample-grid tolerance, and sample sequence/values.

Update plan/master/spec claims to match actual coverage and pending acceptance. Preserve F01–F22, F23/F25, UD-01a, lazy splitting, GPU ownership/restoration pixels, full input details and window editing. No Phase5/6 implementation, hardware access, dependency installs/upgrades, real database/recording changes, commits or pushes.

Rerun check:all, build, e2e and focused regressions under Node24.21.0 with UV_NO_SYNC=1 UV_OFFLINE=1. Report coverage, pytest warnings, jsdom diagnostics, expected injected faults, unexpected browser errors and server diagnostics separately.

Do not edit Codex's feedback file. Append a timestamped per-ID/C17-A–C response, changed paths, ownership/coordinate decisions, evidence and limits to ANTIGRAVITY-DESIGN-RESPONSES.md. End with a copyable prompt requesting independent Codex Cycle018 verification and the next feedback/handoff. Phase4 is not yet accepted; Phase5 requires separate explicit user approval.
```


## 2026-12-01T05:16:05-06:00 — Cycle 018 — Independent Phase 4 verification of C17-A–C17-C (F24 / UD-02)

**Verdict: `changes_requested`; F24 remains `partially_resolved`, High /
blocking. Phase 4 is not accepted.** The specific prior single-capture graph
and offset counterexamples are now corrected. Remaining blockers concern a
calculated input containing **several captures** and cancellation **after an
upstream node has already been acquired**. These are within the existing
multi-source/derived-source and lifecycle requirements, not new Phase5 work.
No new top-level finding IDs are assigned.

### Per-ID disposition

| Finding / obligation | Independent disposition |
| --- | --- |
| F24 / C17-A | partially_resolved: swap/all-derived/single-capture nested reconstruction, missing-branch rejection and obsolete-root release verified; C18-A per-capture runtime mapping and C18-B full cancellation cleanup remain blocking |
| F24 / C17-B | resolved at reviewed coordinate scope: frontend14/36 commands and real separate-group, shared-group and ungrouped offset frames match expected capture coordinates within1/256s; derived-primary transport remains visible and offset/rate changes enter the telemetry reset key |
| F24 / C17-C | partially_resolved: registered numeric/epoch tests are materially stronger; multi-capture-per-slot/cancel-after-child cases absent, focused shared-group test timed out once; C18-C applies |
| C16-C / C16-D | retain resolved reviewed window controls/recovery and full details/loading/error/source-window reset behavior |
| F01–F22 | retain prior accepted reviewed scope; fresh full suites pass, without claiming exhaustive reproof of every historical invariant |
| F23 / F25 | retain resolved; focused preset/ownership and browser fresh post-restoration pixel/fault-isolation scenarios pass |
| UD-01a / UD-02 | binding and unchanged; no new user decisions required |
| Phase5–6 | unauthorized/unimplemented; future checked boxes0 |

### Independent command results

**Environment:** Node **24.21.0**, explicitly selected using PATH;
`UV_NO_SYNC=1 UV_OFFLINE=1`; Python **3.12.12**. No packages installed/upgraded,
no hardware or production service access. All recordings used by diagnostics
were generated synthetic fixtures in disposable directories.

| Command | Actual result |
| --- | --- |
| `npm run check:all` | exit0; Ruff/Pyright/frontend format/lint/tsc pass; **198 Python passed / 4 skipped / 0 pytest warnings** in32.18s, coverage **88.73%** (5420 statements /611 missed; printed89%); **38 frontend files /193 tests**, statements **85.15%**, branches **75.50%**, functions **87.22%**, lines **87.60%** |
| `npm run build` | exit0, **704ms**; main **815,817** bytes; descriptor14,626 /engine197,234 /presets645,541 bytes, separate lazy chunks |
| `npm run e2e` | exit0, **9 passed (1.6m)**; independent panes, acquisition/fault isolation and fresh post-restoration pixels retained |
| Focused Python, initial run | **exit1; 3 passed /1 failed (5.48s)** — shared-group precision reader raised TimeoutError at test file line831 |
| Same focused Python file, isolated rerun | exit0; **4 passed (1.16s)**, no warnings; retained the initial failure and complete traceback |
| Focused Butterchurn frontend | exit0; **9 files /33 passed (12.42s)**; these runner counts include the duplicate registrations described in C18-D |
| Exact Cycle017 derived probe rerun | exit0; raw/derived, swapped and all-derived each1 replay/1 transform; nested1 replay/2 transforms; partial missing branch rejected; obsolete tx2 released; group requests14/36 |
| Exact Cycle017 neutral-slot probe rerun | exit0;1 passed, neutral128 ended/gapped reset and sibling buffer preservation |
| Exact Cycle017 group probe rerun | exit0; reproduces the **old hardcoded command** behavior at1.8/4.9 — see interpretation below |
| New corrected-offset real-backend probe | exit0; separate groups and ungrouped readers emit **1.601562 /4.101562** for desired1.6/4.1; shared group emits **1.601562 /1.902344** for desired1.6/1.9; reset epochs1; zero-lease teardown |
| New nonzero-sample numeric probe | exit0; seek2.013 ->first2.015625; **32 samples**, nonzero first sample, gain21 max error **1.1368683772161603e-13**, reset epoch1 |
| New production multi-capture/cancel probe | exit0 as an observational reproducer; confirms C18-A/B below |

Focused commands:
`uv run pytest backend/tests/visualization/test_f24_multislot_roundtrip.py --no-cov -v`
and
`./node_modules/.bin/vitest run --root frontend src/visualization/plugins/butterchurn/`.

**Old-probe interpretation:** probe-group-offset.py from Cycle017 intentionally
contains the old incorrect requests1.6/4.4 and asserts their resulting1.8/4.9
member coordinates. Rerunning it exactly does not test the repaired frontend.
It still correctly documents backend command semantics. The current frontend
probe sends14/36, and the new scaled real-backend probe sends1.4/3.6 and obtains
the correct1.6/4.1 coordinates. No claim is made that the old script's assertions
changed or now prove the fix.

**Diagnostics separately:** no pytest warnings; four hardware-validation skips.
Several frontend tests emit the nonfatal jsdom diagnostic
`Not implemented: HTMLCanvasElement's getContext() method: without installing the canvas npm package`.
The configured coverage gate is80% statements, not80% branches. Build retains
the >500kB chunk warning. Browser scenarios report **0 unexpected console/page
errors under their explicit injected-fault filters**; the named
`Error: Injected Phase 4 E2E pane fault` / PaneFaultProbe stack is expected.
No EPIPE/ECONNRESET or Python server traceback appeared in this fresh E2E run.
The author's earlier transient E2E runs remain in its response history; they
are not erased by this successful independent run.

### C18-A — High / blocking: one calculated input can silently rewrite another capture's window

Source: [pane-sync.ts](../../frontend/src/visualization/components/pane-sync.ts)
buildCaptureReplayModel(), collectCaptureClockSpecs(), acquireOneCaptureClock();
[pane-clock-types.ts](../../frontend/src/visualization/pane-clock-types.ts)
effectiveBySlot and source branch metadata.

The new implementation correctly acquires clocks before resolving slots, but
still uses **slot-level** effective bounds for every capture inside a calculated
slot, and uses **ownerSlotId** to store secondary clock resources. A renderer
slot can depend on more than one capture, so these are not sufficient identities.

**Independent production-path counterexamples:** a generic synthetic
time-series transform consumes multiple capture-backed inputs and is selected
as the primary input; the other renderer slot is live. The clock planner
accepts the combinations. The probe invokes actual evaluatePaneClockPlan(),
syncPaneBindings() and PlaybackManager with instrumented APIs:

1. Two upstream captures: **A[10,30]** and **B[35,55]**.
   Actual replay requests become **A[10,30] and B[10,30]**.
   B silently receives A's window. For a capture appearing only once,
   sameCaptureSync has no entry, so buildCaptureReplayModel() falls back to
   effectiveBySlot[slotId], derived from the slot's first upstream.
2. Three upstream captures: add **C[5,15]**.
   Actual requests become **A[10,30], B[10,30], C[10,30]**.
   B and C both use secondaryReplayIdsRef.current.left. Creating C releases
   B's owner lease **rp2**, but the newly created transform's B input still
   references **owned:raw2**, the stream belonging to that released replay.
   Final secondary ref contains only left:pb3.

These are structural request/ownership diagnostics, not a claim that a new
multi-input application algorithm exists. They exercise the generic transform
extension surface required by UD-02. The live companion is a synthetic inventory
entry; no acquisition or hardware access occurs.

**Correction:** compute an explicit capture-specific runtime mapping for **all**
upstream branches, including captures appearing only once. Preserve each
capture's own origin/window/policy/group/offset; intersect bounds only for
references to the **same** capture. Key retained resources by pane-local clock
identity, independently of renderer slot ID, with a separate consumer mapping.
Transport and traceability must use the corresponding clock metadata rather
than recover it from a single slot's first branch. Exercise2- and3-capture
calculated inputs, several renderer slots, both slot orders, save/reopen and
real emitted coordinates; retain A10/B35 ->A15/B40 semantics and independent
panes. Do not prohibit valid calculated or cross-recording combinations to
avoid this case, and do not implement Phase5 product calculations.

### C18-B — High / blocking: cancellation after a child acquisition leaves an unused owned node

Source: [pane-derived-sync.ts](../../frontend/src/visualization/components/pane-derived-sync.ts)
ensureNodeLease()/reconstructDerivedNode(), and
[pane-sync.ts](../../frontend/src/visualization/components/pane-sync.ts)
early returns when isAlive() becomes false.

**Verified improvement:** cancellation while creating the first/root-only
transform releases its response immediately. Successful obsolete-root
replacement releases the old owned lease. Nested gain7 ->gain3 reconstruction
now preserves both nodes and output IDs.

**Remaining counterexample:** let gain7 finish acquisition, then cancel while
gain3's request is in flight. The production response path releases parent
**tx3**, but keeps child **tx2** cached at probe:tx:a. The canceled sync never
reconciles those outputs into a slot, and returns before obsolete-resource
cleanup; child remains until unmount/another sync. The probe records two
created transforms, releaseCalls **[tx3]**, and the unreleased tx2 owner map
**before** its explicit final diagnostic teardown.

**Correction:** track resources acquired solely for a provisional graph/sync pass
and unwind abandoned acquisitions on cancellation **and** exceptions, including
ancestors already acquired before a parent fails. Preserve resources reused
by the prior committed graph or owned by a newer pass; do not replace a leak
with accidental sibling/newer-pass disposal. Test aborts after each DAG level,
parent request rejection, replacement races and immediate zero-unused-resource
cleanup, not just zero resources after the whole pane unmounts.

### C18-C — Test stability and meaningful numeric coverage

1. **Initial focused failure is real and retained.** The shared-group helper's
   `for range(160)` calls
   `await asyncio.wait_for(sub_q.get(), timeout=0.05)` without catching
   TimeoutError, so the intended loop can fail on the first50ms scheduling gap.
   Under concurrent verification it failed at line831, with3 other tests passed.
   After the full suite/browser processes finished, an informed isolated rerun
   passed all4. This is evidence of a fragile wait, **not** proof of a production
   coordinate error. Use readiness plus an overall bounded deadline/short-wait
   handling while retaining reset/epoch/exact-coordinate assertions.
2. **Gain21 assertion uses a zero crossing.** The checked-in test seeks2.0s and
   compares only the first AF7/AF8 values to sin(10Hz*2s)/sin(20Hz*2s), both zero
   apart from floating-point residue. That numerical assertion does not strongly
   distinguish gain1, gain7 and gain21. The independent off-crossing probe seeks
   2.013s and verifies32 output rows at21x with nonzero first values and max error
   ~1.14e-13, confirming the real backend chain works. Strengthen the retained
   regression to inspect nonzero/multiple samples and detect omitted gain nodes.
3. Add frontend-driven multi-capture graph/lifecycle coverage for C18-A/B.
   Current strengthened tests establish the single-capture paths, but none
   catches multiple capture clocks belonging to one renderer slot or abort
   after a child lease has already been committed to the owner map.

### C18-D — Nonblocking test-helper cleanup

[f24-c17-offsets.test.tsx](../../frontend/src/visualization/plugins/butterchurn/f24-c17-offsets.test.tsx)
imports shared factories from f24-c17-dag-and-offsets.test.tsx. That imports
its describe()/it() registrations too: the focused log shows the same three
C17-A tests under **both filenames**. Runner totals are reported honestly above,
but those are repeated registrations rather than additional independent
scenarios. Move factories to a normal test-support module; this also follows
CODE_STANDARDS.md item7 ("Do not import helpers from test files").
This alone would not block Phase4 acceptance.

### Preserved boundaries, evidence and next scope

Plan/master labels now correctly say pending Cycle018; they must remain pending
until the remaining behavior is verified. Plugin02, all six intended outcomes,
accepted Phases0–3, F23/F25 and UD-01a remain preserved in the reviewed scope.
Phase5–6 boxes checked **0**; only Welch exists in the production transform
family, with no delta/sync-anchor/workbench/Plugin06 implementation.
Boundary probes across **56** non-test visualization TS/TSX files found
**0 AnyKeyword nodes**, **0 fetch()/new WebSocket() sites**, **0 Winamp hits**.
Lazy references remain main ->Butterchurn descriptor ->separate engine/presets.

**Apply / Verify / Undo / Change class:** append this review only; fresh suites,
old and new diagnostics, file/index/database probes; undo only this appended
section if requested; reversible review documentation. No application/test/
specification/author-response edits, installs/upgrades, hardware, personal
recording content reads, commits or pushes. User/author staged changes were
preserved; index tree remains unchanged.

Preappend feedback SHA-256 **unchanged**:
`e80f86582fef4ed614b85779c6054eb359d3e35ca9e3059ca27b74bd5d87e418`.
Database hash **unchanged**:
`300efaad7b27ba170f9f78d049756f1cfdf3a14c3685c59a6510c390e7a62a8b`,
size630,784 /mtime1796002876036754169ns. Manifests match HEAD.
Preappend probe compared **538 baseline files**, **0 changed**, plus unchanged
database hash/size/mtime and Git index tree. Final probe verifies the earlier
feedback byte prefix and every other baseline file.

**Sources checked:** AGENTS.md/project standards and process guidance already
read for this loop; feedback standing instructions, Cycle015 UD-02 and Cycle017
C17-A–C; requested author response/plan/master/Plugin02; clock types/policy,
DAG sync/slot mapping/transport and telemetry, renderer/adapter, metadata/window
UI, graph/lease/replay contracts, new frontend/backend tests and retained
Playwright fault/restoration assertions. Superpowers verification-before-completion
was loaded and claims use current outputs.

**Evidence directory:**
`/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-cycle018-pmzh3bv3/`
contains baseline.json; check-all.log/build.log/e2e.log;
focused-python.log (initial full failure)/focused-python-isolated.log;
focused-frontend.log; old-derived.log/.json, old-group.log, old-neutral.log;
probe-multicapture-cancel.mjs/.log/.json;
probe-corrected-offsets.py/.log; probe-nonzero-gain.py/.log;
boundaries-and-bundles.json, types.json, preappend-preservation.json,
and preservation.json.

New diagnostics run from the repo root with the same environment:
- `node /var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-cycle018-pmzh3bv3/probe-multicapture-cancel.mjs`
- `uv run python /var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-cycle018-pmzh3bv3/probe-corrected-offsets.py`
- `uv run python /var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-cycle018-pmzh3bv3/probe-nonzero-gain.py`

Original Cycle017 scripts remain unchanged at the paths recorded in that entry;
all three were rerun exactly. Observational probe exit0 means its reported
behavior was reproduced; it does not certify the affected application path.

### Copyable Antigravity handoff

```text
Continue MuseBoard Phase 4 remediation ONLY in /Users/joshc/develop/museboard.

Read AGENTS.md, DESIGN-REVIEW-FEEDBACK.md Cycle 018 at 2026-12-01T05:16:05-06:00, binding UD-02 in Cycle015, and your 2026-12-01T05:07:08-06:00 response. Read the current plan/master/Plugin02 specification.

Verified progress: the previous single-capture swap/all-derived/nested gain7->gain3 cases, partial missing-branch rejection, obsolete-root release and capture-to-command offset conversion now work. C17-B is resolved at the tested coordinate scope. Preserve those fixes, the window/metadata UI, neutral buffers and accepted earlier behavior. F24 remains blocking for C18-A/B; C17-C also needs C18-C test reliability/evidence corrections.

C18-A — A renderer slot is not a capture-clock identity. For one calculated slot containing capture A[10,30] and B[35,55], syncPaneBindings currently opens BOTH at [10,30]. With a third capture C[5,15], B and C share ownerSlotId "left"; acquiring C releases B's replay before the transform is constructed, leaving the transform wired to that released stream. Build capture-specific clock specs from ALL branch metadata even when a capture appears only once. Key owned clock resources independently of renderer slot IDs; retain each capture's selected/effective origin/window, offsets/group/policy and consumer mapping. Carry that mapping into transport and traceability so every owned clock is controlled correctly. Preserve within-pane same-capture overlap sharing and cross-pane independence. Add 2- and 3-capture calculated-source tests, mixed raw/derived slots, both slot orders and one-frame coordinate correspondence. Use registered synthetic multi-input fixtures, not Phase5 product calculations.

C18-B — Make cancellation/error cleanup cover the complete provisional graph. Cancelling while creating the parent after gain7 has already been acquired releases the parent lease but leaves the unused child lease cached until unmount. Track resources acquired for the sync pass and release abandoned uncommitted nodes on cancellation/error, without releasing reused/current or newer-pass ownership. Exercise cancellation at each DAG level, parent rejection, replacement races, sibling continuity and zero unused leases immediately after abort.

C18-C — Harden and strengthen regressions. The focused Python run initially failed test_c17_grouped_and_shared_nonzero_offset_seek_precision at _read_post line831: one 50ms queue timeout escapes despite a 160-iteration loop. The isolated rerun passed4/4. Use an overall bounded deadline with readiness/short-wait handling; do not hide missing reset/data or loosen coordinate assertions. The gain test samples the 2.0-second sine zero crossing; assert several nonzero samples or seek off that crossing. Codex's independent 2.013-second probe emitted2.015625 and verified21x on32 samples with max error~1.14e-13. Add meaningful frontend-to-backend coverage for C18-A/B; existing tests do not cover a single slot containing several captures or cancellation after a child has committed.

C18-D (nonblocking cleanup): move shared test factories out of f24-c17-dag-and-offsets.test.tsx. Importing that test file from f24-c17-offsets.test.tsx registers its three tests twice and conflicts with CODE_STANDARDS.md item7. Preserve readable runner output and report actual results honestly.

Use the runnable diagnostics and receipts linked in Cycle018, particularly probe-multicapture-cancel.mjs and the corrected-offset/nonzero-gain probes. Update plan/master/Plugin02 claims to match actual coverage and pending acceptance. Preserve F01–F22, resolved F23/F25, UD-01a, lazy splitting, fault isolation and restoration pixels.

Rerun check:all, build, e2e and focused tests under Node24.21.0 with UV_NO_SYNC=1 UV_OFFLINE=1; verify focused backend stability without masking errors. Report all failed attempts and follow-up results, coverage, pytest warnings, jsdom diagnostics, expected injected faults, unexpected browser errors and server diagnostics separately.

No Phase5/6 implementation, hardware access, dependency installs/upgrades, real database/recording changes, commits or pushes. Do not edit Codex's feedback file. Append a timestamped F24/C18-A–D response with changed paths, clock/ownership decisions, results and limits to ANTIGRAVITY-DESIGN-RESPONSES.md. End with a copyable prompt requesting independent Codex Cycle019 verification and the next feedback/handoff. Phase4 is not yet accepted; Phase5 requires separate explicit user approval.
```


## 2026-12-01T05:49:23-06:00 — Cycle 019 — Independent verification of F24 / C18-A–C18-D

**Verdict: `changes_requested`. F24 remains `partially_resolved`, High /
blocking; Phase4 is not accepted.** The remaining F24 work is now **one
overlapping-pass ownership case under C18-B**, described as C19-A below.
C18-A multi-capture mapping, C18-C test corrections and C18-D helper extraction
are resolved at the reviewed scope. They are not deferred to another F24 task.

### Per-ID disposition

| Finding / obligation | Independent disposition |
| --- | --- |
| F24 / C18-A | resolved at reviewed scope: capture-specific windows/resource keys and all-clock seek verified for2/3-capture calculated slots, with no premature releases |
| F24 / C18-B | partially_resolved / blocking: canceled nested graph and parent-error cleanup work in the tested non-overlapping paths, but old-pass rollback destroys a replay adopted by a newer successful pass; C19-A |
| F24 / C18-C | resolved at reviewed scope: bounded shared-group reader, off-crossing multi-sample21x regression, new multi-capture/unwind tests and fresh focused backend run pass |
| F24 / C18-D | resolved: helper factories live in f24-c17-test-helpers.ts; duplicate suite registration removed; reviewed pending-status header says Cycle019 |
| F24 overall / Phase4 | pending C19-A correction and independent verification |
| C17-B, C16-C, C16-D | retain resolved offset conversion, window editing/recovery and full metadata/loading/error behavior |
| F01–F22 / Phases0–3 | retain prior reviewed acceptance; full fresh suites pass, without an exhaustive reproof claim for every historical invariant |
| F23 / F25 | retain resolved: focused preset/ownership and browser restoration/fault checks pass |
| UD-01a / UD-02 | binding and preserved; no new user decision needed |
| Phase5–6 | unauthorized/unimplemented; future checked boxes0 |

### Fresh verification results

**Environment:** Node **24.21.0** explicitly selected via PATH;
`UV_NO_SYNC=1 UV_OFFLINE=1`, Python **3.12.12**. No install/upgrade,
hardware action, production service restart or real database connection.
Browser tests use the existing isolated loopback scripted fixture backend and
private temporary storage. To avoid the previous unnecessary scheduling
contention, check:all finished before the browser/focused runs.

| Command / probe | Actual result |
| --- | --- |
| `npm run check:all` | exit0; format/lint/Pyright/tsc pass; **198 Python passed /4 skipped /0 pytest warnings**,28.85s, **88.75%** coverage (5420 statements /610 missed; printed89%); **39 frontend files /193 passed**, statements **85.12%**, branches **75.45%**, functions **86.81%**, lines **87.55%** |
| `npm run build` | exit0, **410ms**; main **818,094** bytes; descriptor14,626 /engine197,234 /presets645,541 bytes, separate lazy chunks |
| `npm run e2e` | exit0; **9 passed (1.1m)**, including preset retention, independent panes, acquisition/fault isolation and fresh nonblank post-restoration pixels |
| `uv run pytest backend/tests/visualization/test_f24_multislot_roundtrip.py --no-cov -v` | exit0; **4 passed (1.17s)**, no warnings or timeouts |
| `./node_modules/.bin/vitest run --root frontend src/visualization/plugins/butterchurn/` | exit0; **10 files /33 distinct tests passed (7.86s)**; duplicate C17-A registrations under the offsets filename are gone |
| Exact Cycle018 multi-capture/cancel diagnostic | exit0; A10–30/B35–55/C5–15 preserved; **0 premature releases**; refs cap:b and cap:c independent; canceled child+parent+provisional replay release tx3/tx2/rp1, empty owner map |
| Exact Cycle018 corrected-offset diagnostic | exit0; separate-group/ungrouped1.6/4.1 and shared-group1.6/1.9 emitted within1/256s, reset epochs1 |
| Exact Cycle018 nonzero-gain diagnostic | exit0; first2.015625 after seek2.013,32 nonzero-tested samples,21x max error **1.1368683772161603e-13** |
| Three-clock dispatch + real-backend emission diagnostic | actual frontend dispatch **A15/B40/C10**; scaled frontend-produced requests/control payloads emitted **A1.5/B4.0/C1.0**, reset epochs1, **0 leases** after cleanup |
| New overlapping-pass ownership diagnostic | exit0 as an observational reproducer; confirms C19-A: newer primary ref pb1 ->null and managed replays1 ->0 after older rollback |

The three-clock backend diagnostic verifies the captured frontend per-clock
acquisition/control payloads against real replay streams, scaled by0.1 to use
short synthetic fixtures. It does not claim a new multi-input product
calculation or real-hardware timing evidence.

**Separate diagnostics:** Pytest0 warnings;4 hardware-validation skips remain
skips. Mocked frontend canvas tests still emit
`Not implemented: HTMLCanvasElement's getContext() method: without installing the canvas npm package`.
The build retains the >500kB chunk warning. Frontend's configured coverage
gate is80% statements; branches75.45% are not an80% branch claim.

E2E asserts **0 unexpected browser console/page errors under the explicit
fault filters**. The named
`Error: Injected Phase 4 E2E pane fault` / PaneFaultProbe stack is expected.
Server output is **not clean**: Vite reports **8 occurrences** of
`Error: write EPIPE` and **2 occurrences** of `Error: read ECONNRESET`
across5 ws-proxy-error/socket-error pairs around connection teardown.
The repeated EPIPE stack is the same Node socket write path; ECONNRESET is
TCP.onStreamRead. No Python/Uvicorn traceback appeared. These notices did not
fail browser assertions and are separate from C19-A; no proxy fix was made.

### C19-A — High / blocking: older cancellation releases a replay adopted by a newer pass

Source:
[pane-sync.ts](../../frontend/src/visualization/components/pane-sync.ts)
acquireOneCaptureClock(), unwindProvisionalReplays(), syncPaneBindings();
[pane-derived-sync.ts](../../frontend/src/visualization/components/pane-derived-sync.ts)
staged graph acquisition/commit;
[PlaybackManager](../../frontend/src/visualization/playback-manager.ts)
replay reuse/release.

**Real-world trigger:** a user changes a pane while an earlier source/transform
request is still pending. The host cancels the older binding effect and starts
a newer pass. Both passes can use the same unchanged replay clock; old rollback
must distinguish abandoned ownership from a clock the newer pass has adopted.

**Deterministic production-function reproduction** (deferred promises, no
timing sleeps, real syncPaneBindings and PlaybackManager, instrumented API):

1. Pass1 creates replay **pb1/rp1** and waits for its transform response.
2. Mark Pass1 cancelled. Start Pass2 with the same pane/replay bounds.
   It reuses pb1, obtains its own transform **tx2** and commits its bindings.
3. **Before old rollback:** primaryRef **pb1**, managed replay count **1**,
   owner map contains the newer tx2, release calls **[]**.
4. Resolve Pass1's pending response. Its guard is false; rollback releases
   its own **tx1**, then also releases the shared replay owner **rp1**.
5. **After old rollback:** primaryRef **null**, managed replay count **0**,
   while newer tx2 and the newer left/right bindings still point at
   **owned:raw1 /owned:tx2**.

This proves the pane loses its playback-manager/control target even though the
newer binding pass succeeded. It does not assert that every stream immediately
disappears: backend transform/direct consumer refs may keep the stream alive.
That retention does not restore the missing replay-control ownership.

**Cause:** the older provisionalReplays list records pb1 as newly acquired.
The newer pass reuses the same ID but records no independent adoption. The old
unwind's current-ID equality check therefore sees the same pb1, clears the ref
and unconditionally calls releaseReplay(pb1). Equality distinguishes replacement
by another ID, not two owners/passes using the same ID.

**Required correction:** explicitly track replay adoption/ownership across
overlapping passes so rollback releases **only the canceled pass's abandoned
claim**. Preserve a replay adopted by a newer active or committed pass, for
both primary and cap:* clocks, while retaining immediate cleanup if nobody
adopts it. Keep the existing single-owner backend lease contract and do not
add duplicate reader/lease workarounds or global serialization that blocks
independent panes. Define successful commit, cancellation, error and final
disposal behavior clearly.

Add deterministic two-pass regressions with genuine overlap: delay Pass1's
response, let Pass2 adopt/commit, then settle Pass1. Cover older cancellation
and parent rejection, primary/secondary adoption, newer success/failure/cancel,
continued pause/seek controls, sibling continuity and final zero resources.
Where practical, carry the scenario through real backend coordinates after
old-pass cleanup. The existing reused-committed-child/parent-error test is
sequential and uses separate harnesses; despite its "replacement race" label,
it does not exercise this overlapping adoption.

### Verified corrections to preserve

- **C18-A:** explicit captureClocks contain per-capture bounds/policy/offset/
  group/consumers. cap:* keys separate several clocks belonging to one calculated
  renderer slot. Source probes and frontend tests preserve A10–30/B35–55/C5–15
  with no premature B release; all-clock dispatch gives A15/B40/C10. Backend
  scaled-coordinate probe confirms corresponding replay behavior.
- **C18-B progress:** a canceled nested graph with no adopter immediately
  releases parent, child and provisional replay in reverse dependency order.
  Parent rejection does not release a previously committed reused gain7 node.
  Preserve both while fixing the overlapping-pass case.
- **C18-C:** the shared-group reader now catches short-poll TimeoutError under
  an8s overall deadline; strict reset/epoch/sample-grid checks remain.
  The retained gain test now seeks2.013s, checks>=16 samples, requires nonzero
  first AF7/AF8 values and compares every batch sample against21x.
- **C18-D:** helpers moved to f24-c17-test-helpers.ts; focused logs show3 DAG
  tests and2 offsets tests under their own filenames, without cross-registration.

**Nonblocking documentation note:** main plan/master headers correctly say
pending Cycle019, but the plan's implementing-agent paragraph still says
"awaiting Codex Cycle017 sign-off". Align that stale sentence when appending
the next author response/status update. It is not another functional blocker.
All6 intended visualization outcomes remain in the plan; this review requests
no Phase5/6 features.

### Scope, preservation and receipts

**Apply / Verify / Undo / Change class:** append this review only; fresh full/
focused suites, exact prior diagnostics, targeted ownership/coordinate probes
and preservation checks; undo only this appended section if requested;
reversible review documentation. No application/test/spec/author-response
content edited. No installs, hardware, personal recording reads, commits or
pushes; existing staged/unstaged author work retained.

Protected preappend feedback SHA-256 is unchanged from Cycle018/author report:
`41e314ba88c32dae3e6ea95cf70a10361c406a668754614e8f6a3ffc7125ae3a`.
Database hash remains
`300efaad7b27ba170f9f78d049756f1cfdf3a14c3685c59a6510c390e7a62a8b`,
size630,784 /mtime1796002876036754169ns. Manifests match HEAD.
Preappend verification compared **540 baseline files**, **0 changed**, plus
unchanged database metadata and Git index tree. The final probe preserves the
entire earlier feedback byte prefix and all other baseline files/index state.

Boundary probes: **57** non-test visualization TS/TSX files, **0 AnyKeyword
nodes**, **0 fetch()/new WebSocket() sites**, **0 Winamp hits**.
Only Welch is in the production transform family; no delta/sync-anchor/workbench/
Plugin06 implementation. Phase5–6 checked boxes **0**. Lazy references remain
main ->Butterchurn descriptor ->engine/presets.

**Sources checked:** AGENTS.md and relevant project standards/process already
read for this loop; feedback standing instructions, Cycle015 UD-02 and Cycle018;
2026-12-01T05:40:40-06:00 response; requested plan/master/Plugin02 contracts;
capture-clock policy/types, source/derived synchronization and transport/
traceability, PlaybackManager/lease/replay lifetime paths, window/metadata/
renderer regressions, new and retained tests and E2E fault/restoration assertions.
Superpowers verification-before-completion was loaded; all result claims above
use fresh outputs.

**Evidence directory:**
`/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-cycle019-1djy1gpz/`
contains baseline.json, check-all.log, build.log, e2e.log,
focused-python.log, focused-frontend.log, old-multicapture.log/.json,
old-corrected-offsets.log, old-nonzero-gain.log,
probe-adopted-replay-race.mjs/.log/.json, multi-clock-controls.json,
probe-three-capture-emission.py/.log, boundaries-and-bundles.json, types.json,
preappend-preservation.json and preservation.json.

Rerun the remaining-blocker diagnostic from the repo root under the same Node:
`node /var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-cycle019-1djy1gpz/probe-adopted-replay-race.mjs`.
It exits0 to report observed behavior, not to certify correctness. The exact
Cycle018 scripts remain unchanged and were rerun at their prior recorded paths.
The three-capture backend probe consumes the saved frontend request/control
receipt and uses only synthetic disposable recordings.

### Copyable Antigravity handoff

```text
Continue MuseBoard Phase 4 remediation ONLY in /Users/joshc/develop/museboard.

Read AGENTS.md and DESIGN-REVIEW-FEEDBACK.md Cycle 019 at 2026-12-01T05:49:23-06:00, especially C19-A and its runnable overlapping-request probe. Read binding UD-02 and your 2026-12-01T05:40:40-06:00 response, plus the plan/master/Plugin02 contracts.

F24 is now narrowed to ONE remaining blocking obligation: C18-B must preserve replay clocks adopted by a newer sync pass. C18-A, C18-C and C18-D are resolved at the reviewed scope; preserve them.

Reproduce C19-A using probe-adopted-replay-race.mjs from the evidence directory in Cycle019:
1. Pass1 creates replay pb1 and waits for its transform response.
2. Pass1 is cancelled; Pass2 reuses pb1, completes its transform and commits bindings.
3. Pass1's response arrives; its rollback clears replayIdRef and releases pb1/rp1 even though Pass2 has adopted it.
The newer transform remains committed, but PlaybackManager has0 replays and the primary control ref is null.

Correct replay acquisition/adoption ownership across overlapping passes. A cancelled/failed pass must release only its abandoned ownership, preserving resources adopted by a successful or still-active newer pass. Comparing replay IDs alone cannot distinguish two passes reusing the same replay. Make the ownership/commit/rollback rules explicit and apply them to primary and cap:* clocks; preserve typed contracts and existing single-owner backend lease lifecycle. Keep immediate reverse-dependency cleanup when no pass adopts provisional resources.

Add deterministic deferred-promise regressions with TWO genuinely overlapping sync passes, not only a sequential committed-cache/parent-error test. Cover older cancellation and parent rejection, adoption of primary and secondary clocks, newer success/failure/cancellation, sibling isolation, continued pause/seek controls and final zero-lease cleanup. Where practical, verify real-backend continuation/coordinates after old-pass cleanup. Use the existing graph/playback architecture; no new product features are requested.

Preserve verified multi-capture A[10,30]/B[35,55]/C[5,15] windows and A15/B40/C10 control, nested transforms, offsets, source swaps, metadata/window UI, neutral buffers, F01–F22, F23/F25, UD-01a, lazy splitting and fault/restoration behavior.

Update documentation accounting to show only this remaining blocker and correct residual stale Cycle017 wording while keeping Phase4 pending independent review. Phase5–6 remain unchecked and unauthorized.

Rerun check:all, build, e2e, focused tests and the overlapping-pass diagnostic under Node24.21.0 with UV_NO_SYNC=1 UV_OFFLINE=1. Report coverage, pytest warnings, jsdom diagnostics, expected injected faults, unexpected browser errors and server diagnostics separately. Codex's fresh E2E passed9/9 but logged8 "Error: write EPIPE" and2 "Error: read ECONNRESET" server-proxy notices; retain honest diagnostic accounting.

No Phase5/6 implementation, hardware, dependency changes, real database/recording changes, commits or pushes. Do not edit Codex's feedback file. Append timestamped F24/C19-A accounting, changed paths, ownership decisions, tests and limits to ANTIGRAVITY-DESIGN-RESPONSES.md. End with a copyable prompt requesting independent Codex Cycle020 verification and the next feedback/handoff. Neither AI's review authorizes Phase5.
```


## 2026-12-01T06:19:10-06:00 — Cycle 020 — Independent Phase 4 verification of C19-A / F24

**Verdict: `changes_requested`; F24 remains `partially_resolved`, High /
blocking. Phase4 is not accepted.** The original C19-A failure is fixed exactly
as requested. One part of that same ownership requirement remains: registration
happens **after** awaited preparation of a reused replay, leaving a newer active
pass unprotected during that wait. C20-A below is a refinement of C19-A, not a
new feature or a separate later F24 task.

### Dispositions carried forward

| Finding / obligation | Independent disposition |
| --- | --- |
| F24 / C19-A / C18-B | partially_resolved: registered active/committed adoption and last-holder cleanup work in the exercised tests; early acquire/reuse wait still loses the newer clock, C20-A |
| Original Cycle019 overlapping-pass diagnostic | corrected: afterOldUnwind primaryRef pb1, replayCount1, newer tx2 owned, releaseCalls [tx1] |
| C18-A / C18-C / C18-D | retain resolved reviewed multi-capture identity/control, bounded/nonzero precision tests and helper separation |
| C17-B / C16-C / C16-D | retain resolved reviewed offset conversion, input window controls/recovery and full metadata details/states |
| F01–F22 | retain accepted reviewed scope; full fresh regressions pass, without an exhaustive reproof claim for every historical invariant |
| F23 / F25 | retain resolved; preset persistence, context ownership and fresh post-restoration browser pixels remain covered |
| UD-01a / UD-02 | unchanged and binding; no new user decision needed |
| Phase4 | pending C20-A correction and independent verification |
| Phase5–6 | unauthorized/unimplemented; checked future boxes0 |

### Fresh verification evidence

**Environment:** Node **24.21.0**, explicitly selected in PATH;
`UV_NO_SYNC=1 UV_OFFLINE=1`, Python **3.12.12**. No installs/upgrades,
hardware access, production server restart or real database connection.
check:all completed before the browser/focused suites to avoid unnecessary
contention. Browser tests use the existing loopback scripted fixture backend
with private temporary storage.

| Command / probe | Actual independent result |
| --- | --- |
| `npm run check:all` | exit0; Ruff94 formatted files, lint/Pyright/frontend format/ESLint/tsc pass; **198 Python passed /4 skipped /0 pytest warnings**,29.27s, **88.73%** coverage (5420 statements /611 missed; printed89%); **40 frontend files /196 distinct tests**, statements **85.20%**, branches **75.44%**, functions **86.80%**, lines **87.60%** |
| `npm run build` | exit0, **434ms**; main **819,503** bytes; descriptor14,626 /engine197,234 /presets645,541 bytes; lazy splitting intact |
| `npm run e2e` | exit0; **9 passed (59.4s)**, including independent panes, preset retention, acquisition/fault isolation, old-canvas release/replacement and fresh post-restoration nonblank pixels |
| `uv run pytest backend/tests/visualization/test_f24_multislot_roundtrip.py --no-cov -v` | exit0; **4 passed (1.28s)**, no warnings/timeouts |
| `./node_modules/.bin/vitest run --root frontend src/visualization/plugins/butterchurn/` | exit0; **11 files /36 passed (4.76s)**, including3 deferred overlapping-adoption tests |
| Exact Cycle019 probe-adopted-replay-race.mjs rerun | exit0; **primaryRef pb1 /replayCount1 /newer tx2 preserved /releaseCalls [tx1]** before explicit final teardown |
| New pending-control adoption probe | exit0 as an observational reproducer; newer pass waiting on control loses **pb1 ->null /managed replays1 ->0**, releaseCalls **[tx1,rp1]**, and later finishes with newer tx2 but still no primary clock owner |

**Diagnostics separately:** Pytest0 warnings;4 hardware-validation skips remain
skips. Several mocked-renderer frontend tests emit
`Not implemented: HTMLCanvasElement's getContext() method: without installing the canvas npm package`.
The frontend gate is80% statements, not80% branches. The Vite build retains the
>500kB chunk warning.

E2E reports **0 unexpected browser console/page errors under its explicit
injected-fault filters**. The named
`Error: Injected Phase 4 E2E pane fault` / PaneFaultProbe stack is expected.
This fresh server log contains **0 EPIPE, 0 ECONNRESET and 0 Python/Uvicorn
tracebacks**, followed by clean application shutdown. That does not erase the
earlier proxy notices retained in Cycles019 and the author response.

### Verified C19-A improvements

The new pane-local WeakMap ledger records active pass holders and committed IDs,
rather than relying only on matching replay IDs. New primary and secondary
cap:* tests protect a replay already claimed by a newer pass, verify continued
pause/seek dispatch and sibling isolation, and release a shared provisional
replay when the final active holder unwinds and no committed holder exists.

The exact prior diagnostic now returns:

```json
{
  "afterOldUnwind": {
    "primaryRef": "pb1",
    "replayCount": 1,
    "releaseCalls": ["tx1"]
  }
}
```

The newer owner map still contains tx2. Unmount/incompatible teardown clears
the ledger. Keep this work; the remaining defect is the claim's placement
relative to earlier awaits, not evidence that the holder-set logic should be
discarded.

### C20-A — High / blocking: reuse is awaited before the newer pass records ownership

Sources:
[pane-sync.ts](../../frontend/src/visualization/components/pane-sync.ts)
acquireOneCaptureClock();
[pane-binding-helpers.ts](../../frontend/src/visualization/components/pane-binding-helpers.ts)
tryReuseExistingReplay()/resolveCaptureBinding();
[pane-replay-ownership.ts](../../frontend/src/visualization/components/pane-replay-ownership.ts)
claimReplayForPass()/unwindReplayPass().

acquireOneCaptureClock() awaits resolvePaneBinding() **before** recording its
claim. During that call, tryReuseExistingReplay() can await a backend
playbackManager.control() to apply a loop/speed policy, and primary binding can
also await marker loading. The pass has selected/started using a managed replay,
but the ledger does not know it yet.

**Deterministic reproduction, using real production binding/reuse/manager code
and deferred API promises with markerChannel null:**

1. Pass1 creates/claims **pb1/rp1**, then waits on its transform response.
2. Cancel Pass1. Pass2 reuses the same pb1 and changes Loop to false (the
   pane and secondary slot carry the new uniform loop setting).
3. Pass2 reaches its awaited updateReplay request:
   `{ action: "play", loop: false, speed: 1 }`.
   At this point primaryRef is **pb1**, managed replay count **1**.
4. While that policy response remains pending, settle Pass1's transform.
   Its rollback removes the only registered holder, then releases
   **tx1 and rp1**, clearing the primary ref. The newer active pass has not
   reached claimReplayForPass().
5. Resolve Pass2's policy response. Its reuse function returns the old managed
   replay object/binding, and it later commits newer **tx2**, but primaryRef
   remains **null** and PlaybackManager still contains **0 replays**.

The probe explicitly shows the state both during the newer control wait and
after the newer pass completes. This is the same lost-control ownership
failure as C19-A at an earlier stage of adoption. A realistic trigger is a
Loop/policy change while earlier transform setup is still pending; no slow
hardware or synthetic sleeps are needed.

This diagnostic inspects real frontend production functions with instrumented
APIs; it does not claim a rendered GPU frame or a real network/backend failure.
It proves the newer pane's playback owner/control reference is missing even
though its binding pass finishes.

**Required correction:** reserve/claim the **exact selected replay** at the
acquire/reuse boundary **before awaiting** policy control/unlink/marker work
that depends on it. Carry that selected identity through the operation instead
of rereading whichever shared replayIdRef remains after await. Audit those
awaited preparation boundaries and stale guards as part of this same ownership
fix. Preserve last-holder cleanup for abandoned resources and the new ledger's
correct active/committed behavior. Independent panes need no global
serialization, and a new ownership subsystem is unnecessary.

Add deterministic deferred-response tests for pending updateReplay and relevant
metadata preparation, both primary and secondary clocks, old success/rejection,
newer success/cancel/failure and both final unwind orders. After old rollback,
the latest successful pane must retain its manager/ref target and continued
pause/seek control; fully abandoned cases and final disposal must release all
leases. The three checked-in overlap tests use markerChannel null and reach
transform creation (after acquisition/claim), so they do not cover this earlier
control-wait interval.

### Preservation and status

C18-A's per-capture mappings/keys/control, C18-C's bounded shared-group wait and
off-crossing multi-sample21x assertions, C18-D's helper separation, C17-B offsets,
C16-C/D UI controls/details, UD-01a read-only stock disclosures and lazy vendor
splitting remain present and exercised by the retained suites. All6 intended
visualization outcomes remain in the packet.

Plan/master now correctly say pending Cycle020 and the residual Cycle017
sign-off wording was corrected. Keep Phase4 pending until C20-A is independently
verified. Phase5–6 checkboxes are **0 checked**; production transform modules
remain Welch only, with no delta/sync-anchor/workbench/Plugin06 implementation.

Boundary probes across **58** non-test visualization TS/TSX files find
**0 AnyKeyword AST nodes**, **0 fetch()/new WebSocket() sites**, **0 Winamp hits**.
Generated references remain main ->Butterchurn descriptor ->separate
engine/preset chunks.

**Apply / Verify / Undo / Change class:** append this review only; fresh full/
focused suites, exact prior and new overlap diagnostics, protected-file/index/
database probes; undo only this new entry if requested; reversible review
documentation. No application/test/specification/author-response content edited,
no dependencies installed/upgraded, hardware, personal recording content reads,
commits or pushes. Existing author work is retained.

Preappend feedback SHA-256 unchanged from Cycle019/author report:
`fdb6121c3e2080131c4d4a89a945998c33be1c2e1b939c39755247bf82f6d2a9`.
Database hash remains
`300efaad7b27ba170f9f78d049756f1cfdf3a14c3685c59a6510c390e7a62a8b`,
size630,784 /mtime1796002876036754169ns. Manifests match HEAD.
Preappend probe compared **542 baseline files**, **0 changed**, plus unchanged
database metadata and Git index tree. Final preservation checks the entire
earlier feedback byte prefix and every other baseline file/index.

**Sources checked:** AGENTS.md and relevant project standards/process already
read for this loop; standing feedback instructions, UD-02 Cycle015 and C19-A
Cycle019; requested latest author response/plan/master/Plugin02; replay ledger,
capture/source/derived sync and manager/control/marker paths, teardown and
telemetry; new and retained frontend/backend tests, browser fixture and
fault/restoration assertions. Superpowers verification-before-completion
was loaded; the above result claims use current-turn output.

**Evidence directory:**
`/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-cycle020-aw1hxxht/`
contains baseline.json, check-all.log, build.log, e2e.log,
focused-python.log, focused-frontend.log, old-race.log/.json,
probe-active-adoption-control-wait.mjs/.log/.json, diagnostics.json,
boundaries-and-bundles.json, types.json, preappend-preservation.json and
preservation.json.

Rerun the remaining-case reproducer from the repo root with Node24.21.0:
`node /var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-cycle020-aw1hxxht/probe-active-adoption-control-wait.mjs`.
The exact Cycle019 original probe remains unchanged at its prior recorded path
and was rerun. An observational probe exiting0 means its stated behavior was
reproduced, not that the application path passed acceptance.

### Copyable Antigravity handoff

```text
Continue MuseBoard Phase 4 remediation ONLY in /Users/joshc/develop/museboard.

Read AGENTS.md, DESIGN-REVIEW-FEEDBACK.md Cycle 020 at 2026-12-01T06:19:10-06:00, especially C20-A, binding UD-02 and your 2026-12-01T06:01:34-06:00 response. Read the current plan/master/Plugin02 contracts.

The original C19-A diagnostic now passes exactly: pb1 and newer tx2 survive, and only tx1 is released. Preserve the pass-scoped ledger and those tests. F24 remains open for ONE earlier adoption boundary under the same ownership requirement.

Reproduce C20-A using the recorded probe-active-adoption-control-wait.mjs:
- Pass1 creates pb1, claims it and waits for its transform response.
- Cancel Pass1. Pass2 reuses pb1 but changes Loop to false; tryReuseExistingReplay awaits updateReplay before acquireOneCaptureClock registers Pass2's claim.
- Settle Pass1 while Pass2's control response remains pending: the ledger sees no other holder and releases rp1, clearing the ref.
- Resolve Pass2's control response: it proceeds with stale managed/binding objects and completes with primaryRef null and replayCount0.

Fix acquisition/reuse registration so a pass reserves/claims the exact selected replay BEFORE awaiting policy control/unlink or marker preparation on it. Carry that identity through the operation instead of claiming whichever shared ref remains after await. Audit the acquire/reuse path's awaited boundaries and stale guards as part of this same fix. Keep the ledger's correct committed/adopted-holder behavior and immediate last-holder cleanup; a new ownership system or global pane serialization is unnecessary.

Add deterministic deferred-promise regressions with pending updateReplay, older response success/rejection, newer success/cancel/error, primary and secondary cap:* clocks, and metadata waits where applicable. Verify the latest successful pane retains manager/ref ownership and pause/seek controls; both-abandoned cases and final disposal must reach zero leases. Preserve the existing post-acquisition overlap tests.

Retain resolved C18-A/C/D, C17-B, C16-C/D, F01–F22, F23/F25, UD-01a, multi-capture windows/control, nested transforms, lazy splitting and restoration/fault isolation. Keep Phase4 acceptance pending and Phase5–6 unchecked. This is a remaining part of F24, not a separate later task.

Rerun check:all, build, e2e, focused tests and both overlap diagnostics under Node24.21.0 with UV_NO_SYNC=1 UV_OFFLINE=1. Report coverage, pytest warnings, jsdom diagnostics, expected injected faults, unexpected browser errors and server diagnostics separately.

No Phase5/6 implementation, hardware access, dependency changes, real database/recording changes, commits or pushes. Do not edit Codex's feedback file. Append timestamped F24/C20-A accounting, changed paths, reservation/claim timing decisions, test results and limits to ANTIGRAVITY-DESIGN-RESPONSES.md. End with a copyable prompt requesting independent Codex Cycle021 verification and the next feedback/handoff. Phase5 still requires separate explicit user approval.
```


## 2026-12-01T07:08:10-06:00 — Cycle 020 recheck — repeated verification request

**Verdict unchanged: `changes_requested`; F24 / C19-A / C18-B remains
`partially_resolved`, High / blocking through C20-A. Phase4 is not accepted.**

This is a fresh recheck of the **same** Antigravity response at
2026-12-01T06:01:34-06:00. All application/test/specification/author-response
hashes match the preceding Cycle020 baseline. No newer remediation is being
reviewed. Preserve the original Cycle020 review at06:19:10 and its full C20-A
correction/evidence limits; no new finding IDs are assigned.

| Obligation | Disposition |
| --- | --- |
| Original C19-A overlap diagnostic | fixed again: primaryRef pb1, replayCount1, newer tx2 retained, only tx1 released |
| C20-A active reuse/policy wait | still blocking: older rollback releases rp1 while newer updateReplay is pending; newer completion retains primaryRef null /replayCount0 |
| C18-A/C/D, C17-B, C16-C/D | retain prior reviewed resolution |
| F01–F22, F23/F25, UD-01a/UD-02 | retain preceding accepted/resolved decisions and regression scope |
| Phase5–6 | still unauthorized/unimplemented, future checked boxes0 |

### Fresh commands

All used Node **24.21.0**, `UV_NO_SYNC=1 UV_OFFLINE=1`, Python3.12.12.
Quality/unit, build, browser and focused stages ran sequentially.

- `npm run check:all`: **exit0**; **198 Python passed /4 skipped /
  0 pytest warnings**,30.07s, Python coverage **88.73%** (5420 statements,
  611 missed); **40 frontend files /196 distinct tests passed**,
  statements **85.20%**, branches75.44%, functions86.80%, lines87.60%.
- `npm run build`: **exit0**, **439ms**; same main819,503 bytes and
  separate descriptor14,626 /engine197,234 /presets645,541 bytes. The
  existing >500kB warning remains; lazy references are preserved.
- `npm run e2e`: **exit0**, **9 passed (1.0m)**. **0 unexpected browser
  console/page errors under the existing filters**, expected named
  PaneFaultProbe injected error, **0 EPIPE /0 ECONNRESET /0 Python tracebacks**
  in this fresh server log.
- Focused Python (`uv run pytest backend/tests/visualization/test_f24_multislot_roundtrip.py --no-cov -v`):
  **exit0,4 passed (1.25s)**, no warnings/timeouts.
- Focused Butterchurn frontend (`./node_modules/.bin/vitest run --root frontend src/visualization/plugins/butterchurn/`):
  **exit0,11 files /36 passed (5.10s)**.
- Both original overlap diagnostics reran: post-acquisition committed adoption
  stays corrected; the earlier pending-Loop-control window still loses pb1.
  Diagnostic exit0 reports reproduced behavior, not Phase4 acceptance.

Mocked frontend runs retain the nonfatal jsdom getContext diagnostic. Configured
frontend coverage gate is80% statements, not80% branches. Four skipped physical
validation contracts remain skips.

**Scratch diagnostic attempt accounting:** the two SSR probes initially ran
concurrently and the original probe printed
`WebSocket server error: Port 24678 is already in use` while still producing
its result. The affected probe was rerun **alone**, exit0 with no port error,
and returned the exact corrected pb1/tx2/[tx1] result. The first log is preserved
as old-race-first-attempt.log. This was diagnostic harness contention; no
application/service configuration was changed.

### Preservation and scope

Only this feedback addendum is written. **542 baseline file hashes** were
compared before append: **0 changed**. Earlier feedback history is preserved
byte-for-byte. Application code, tests, plans, author response, manifests and
Git index are unchanged. Database hash/size/mtime remain:
`300efaad7b27ba170f9f78d049756f1cfdf3a14c3685c59a6510c390e7a62a8b`,
630,784 bytes /1796002876036754169ns. No hardware, dependency install/upgrade,
personal recording read, commit or push.

Preappend feedback hash, including the original Cycle020 review:
`b9ac265ffca7e736c1ede9f6b1326616ee2e5dbd320389ff67933882136188c4`.
This intentionally differs from the author's earlier pre-Codex-append hash.
Boundary probes remain0 non-test fetch()/new WebSocket()/Winamp hits,
0 AnyKeyword nodes across58 TS/TSX files,0 checked Phase5–6 boxes and no
Phase5 modules. Production transform family remains Welch only.

**Apply / Verify / Undo / Change class:** append this recheck; fresh suites,
diagnostics and preservation probes; remove only this addendum if requested;
reversible review documentation. AGENTS, standing feedback/UD-02/C19-A and
Cycle020 sources/status were rechecked; unchanged source hashes preserve the
preceding review's inspection scope. Superpowers verification-before-completion
was loaded and all results here use current-turn output.

Fresh receipts:
`/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-cycle020-recheck-erp6yxgh/`
contains baseline.json, check-all.log, build.log, e2e.log, focused-python.log,
focused-frontend.log, old-race-first-attempt.log, old-race.log/.json,
active-control.log/.json, boundaries.json, bundles.json, types.json,
diagnostics.json, preappend-preservation.json and preservation.json.
Diagnostic scripts remain unchanged at the paths in the original Cycle019/
Cycle020 reviews.

### Copyable Antigravity handoff

```text
Continue authorized MuseBoard Phase 4 remediation ONLY in /Users/joshc/develop/museboard.

Read AGENTS.md and DESIGN-REVIEW-FEEDBACK.md:
- Original Cycle020 review at 2026-12-01T06:19:10-06:00, especially C20-A.
- Cycle020 recheck at 2026-12-01T07:08:10-06:00.
Also read binding UD-02 and your 2026-12-01T06:01:34-06:00 response.

The repeated independent review found no source changes and the same remaining F24 blocker. Preserve the ledger fix: the original C19-A probe passes. Fix only the remaining early-adoption interval.

A newer pass reuses pb1 and waits for a Loop policy update before registering its ownership claim. If the older cancelled pass unwinds during that wait, pb1/rp1 is released; the newer pass completes with primaryRef null and replayCount0.

Reserve/claim the exact selected replay at the acquire/reuse boundary before awaited control/unlink/marker preparation; carry that identity through rather than rereading a shared ref after await. Keep correct adopted/committed-holder protection and immediate final-holder cleanup.

Use the C20-A reproducer recorded in the original review. Add deterministic deferred-response regressions for pending updateReplay, older success/rejection, newer success/cancel/error, primary and secondary cap:* clocks, relevant metadata waits, continued pause/seek and final zero-resource cleanup.

Preserve all resolved F01–F23/F25 behavior, UD-01a/UD-02, multi-capture windows/control, nested transforms, metadata/window UI, lazy splitting and restoration/fault isolation. Phase5–6 remain unauthorized and unchecked.

Rerun check:all, build, e2e, focused tests and both overlap diagnostics under Node24.21.0 with UV_NO_SYNC=1 UV_OFFLINE=1. Report warnings and expected injected faults separately from unexpected browser errors and server diagnostics.

No hardware, dependency changes, real database/recording changes, commits or pushes. Do not edit Codex's feedback file. Append timestamped F24/C20-A remediation accounting and evidence to ANTIGRAVITY-DESIGN-RESPONSES.md, then end with a copyable prompt requesting independent Codex Cycle021 verification and the next feedback/handoff.
```


## 2026-12-01T08:26:04-06:00 — Cycle 021 — Independent Phase 4 verification of C20-A / F24

**Verdict: `accepted` for Phase 4's portable software scope. F24 / UD-02 is
`resolved`, including C20-A and the remaining C19-A / C18-B overlap-ownership
requirement. No blocking findings remain in this review.** This supersedes the
pending/changes-requested Phase 4 verdicts in Cycle 020 and its recheck; their
historical evidence is preserved. **Phase 5–6 remain unimplemented and require
separate explicit user authorization.** Acceptance is not approval to start them.

### Dispositions carried forward

| Finding / obligation | Independent disposition |
| --- | --- |
| F24 / C20-A | resolved: the exact replay is claimed synchronously before dependent control/unlink/marker awaits, for primary and secondary capture clocks |
| C19-A / C18-B | resolved within the exercised ownership cases: active/committed adoption survives older rollback; an abandoned replay is released when its last active holder unwinds |
| C18-A / C18-C / C18-D | retain resolved multi-capture identities/control, bounded/nonzero backend precision checks, and shared test factories |
| C17-B / C16-C / C16-D | retain resolved offset conversion, per-input window correction controls, and complete reachable metadata/loading/error states |
| F01–F22 | retain preceding accepted/resolved scope; full regressions pass, without claiming exhaustive reproof of every historical invariant |
| F23 / F25 | retain resolved preset persistence and explicit old-context release/fresh post-restoration pixels |
| UD-01a / UD-02 | binding decisions preserved; no normalization/onset/seed controls added, and exploratory cross-recording combinations do not become a shared acquisition clock |
| Phase 4 | accepted; ready for the user's separate Phase 5 implementation decision |
| Phase 5–6 | unauthorized/unimplemented in this review; checked future boxes: 0 |

### C20-A production-path verification

In `pane-binding-helpers.ts`, `tryReuseExistingReplay()` invokes
`onReplaySelected(existing.playbackId)` before either policy-update control or
`unlink` is awaited. A newly started replay is assigned to its ref and claimed
synchronously before returning to marker loading. Cancellation checks prevent a
cancelled acquisition from proceeding into replacement/metadata preparation;
a newly returned replay for an already cancelled request is released.

`acquireOneCaptureClock()` in `pane-sync.ts` passes that callback directly to
`claimReplayForPass()`, carrying the selected ID instead of rereading a shared
ref after the await. Secondary `cap:*` clocks use a live getter/setter into the
pane's secondary-ref map, making newly selected secondary clocks visible to
adopting passes immediately. `pane-replay-ownership.ts` deduplicates claims by
key and playback ID while retaining active-holder/committed-owner checks during
unwind. Pane teardown still clears the ledger and releases its resources.

Both original outside-repo diagnostics ran **sequentially**, with Node
**24.21.0**, and exited **0** without stderr or HMR-port contention. Additional
assertions against their saved JSON confirmed:

```json
{
  "controlWait_afterOldUnwind": {
    "primaryRef": "pb1",
    "replayCount": 1,
    "releases": ["tx1"]
  },
  "controlWait_afterNewerCompletion": {
    "primaryRef": "pb1",
    "replayCount": 1,
    "ownedLease": "tx2"
  },
  "committedAdoption_afterOldUnwind": {
    "primaryRef": "pb1",
    "replayCount": 1,
    "ownedLease": "tx2",
    "releaseCalls": ["tx1"]
  }
}
```

Exact scripts, unchanged by this review:

- `/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-cycle020-aw1hxxht/probe-active-adoption-control-wait.mjs`
- `/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-cycle019-1djy1gpz/probe-adopted-replay-race.mjs`

The six new deterministic tests in
`f24-c20-early-adoption-wait.test.ts` exercise pending primary policy updates
with old resolve/reject, a primary marker wait, a secondary cap-b speed-update
wait, continued pause/seek including A15/B40, and abandoned-holder cleanup with
older-first versus newer-first unwind. The earlier C19 tests retain sibling
isolation and post-acquisition adoption coverage. Both sets passed freshly.

**Evidence limits:** these overlap tests/probes call production frontend
binding/manager functions with deferred API promises, rather than inducing
network latency through the browser. The new suite does not exhaust every
cross-product of clock, wait, rejection, and cancellation; in particular,
`unlink`-wait callback placement is source-inspected rather than a dedicated new
race test. Some successful preservation tests stop at ownership assertions;
final cleanup is additionally exercised by abandonment tests, existing mounted
lifecycle regressions, and real-backend zero-lease tests. This is sufficient to
close the reproduced C20-A defect, not a claim of universal race freedom.

### Fresh independent commands and results

All stages used explicit Node **24.21.0** in PATH and
`UV_NO_SYNC=1 UV_OFFLINE=1`. After the two probes, the following ran **in the
listed order, without overlapping test/build stages**:

| Command | Actual result |
| --- | --- |
| `npm run check:all` | exit 0; Ruff format/lint, Pyright, Prettier, ESLint and TypeScript pass; Pyright 0 errors/0 warnings; **198 Python passed / 4 skipped / 0 pytest warnings**, 29.68s; Python coverage **88.73%** (5420 statements, 611 missed; printed 89%); **41 frontend files / 202 tests passed**, statements **85.19%**, branches **75.43%**, functions **86.86%**, lines **87.60%** |
| `npm run build` | exit 0, **440ms**; separate lazy descriptor/engine/preset chunks preserved |
| `uv run pytest backend/tests/visualization/test_f24_multislot_roundtrip.py --no-cov -v` | exit 0; **4 passed**, 1.29s; no warnings/timeouts |
| `./node_modules/.bin/vitest run --root frontend src/visualization/plugins/butterchurn/` | exit 0; **12 files / 42 tests passed**, 5.47s, including all 6 new C20-A tests |
| `npm run e2e` | exit 0; **9 passed (1.0m)**; independent panes, preset persistence, real-browser context recovery/fresh pixels, sibling/acquisition continuity and injected-fault isolation remain covered |

**Diagnostics:** 0 unexpected browser console/page errors under the existing
explicit injected-fault filters. The named `Injected Phase 4 E2E pane fault`
was intentionally logged and caught; it is not an unexpected browser failure.
This server log has **0 EPIPE, 0 ECONNRESET, 0 Python tracebacks and 0 server
warning/error lines**, followed by clean shutdown. Mocked canvas unit tests
retain the nonfatal jsdom diagnostic:
`Not implemented: HTMLCanvasElement's getContext() method: without installing the canvas npm package`.
The existing Vite >500kB chunk warning remains. The frontend configured 80%
gate is for statements; branch coverage is **75.43%**, not 80%. Four physical
validation skips remain skips. No fresh headband or physical timing/contact/
keepalive acceptance is claimed; N13/N14/N17 remain open.

### Preserved boundaries and documentation closeout

Build inspection: main `index-CDa7DDNE.js` **819772 bytes** references the lazy
Butterchurn descriptor (**14626 bytes**), which in turn dynamically references
the separate engine (**197234 bytes**) and presets (**645541 bytes**). The
inspected engine/preset implementation markers are absent from main. UD-01a
capability disclosures remain read-only. F25 still releases the old canvas's
WebGL context before allocating its replacement. F23 host config persistence,
input windows/full metadata, telemetry reset and capture-offset conversion
remain in their production seams and passing regressions.

Boundary checks found **0** direct fetch()/new WebSocket() calls in non-test
visualization sources, **0** case-insensitive forbidden product naming hits in
backend/frontend source, and **0 TypeScript AnyKeyword nodes** in 58 TS/TSX
files excluding `.test`/`.spec` files (that scan also includes the shared test
helper). Phase 5–6 boxes remain unchecked, the proposed delta/sync-anchor/
workbench/plugin-06 paths are absent, and the production transform family is
still Welch only. The six-outcome delivery roster remains intact; Plugin 06
and its Phase 5 tools are future work, not part of this Phase 4 acceptance.

**Routine documentation closeout after this verdict:** synchronize the plan
and master status text to accepted in Cycle 021, including Phase 4 acceptance
rows still saying "awaiting Codex Cycle 020 verification" and the historical
F16 acceptance row still saying "awaiting Codex Cycle 012 verification".
Replace those with the respective actual acceptance references. This editorial
reconciliation requires no application change and does not block Phase 4.

**Preservation:** before append, all **543 baseline file hashes** matched;
feedback SHA-256 was
`b93ec849329ae3e7181f31df53f08c3f15a7ebbeef9d7d6f2556eab2a13e1187`.
Earlier feedback is retained byte-for-byte. Application/test/specification/
author-response files and the Git index are unchanged by this review.
`package.json`, `package-lock.json`, `pyproject.toml`, and `uv.lock` match both
the review baseline and HEAD. Real database hash remains
`300efaad7b27ba170f9f78d049756f1cfdf3a14c3685c59a6510c390e7a62a8b`,
size **630784**, mtime **1796002876036754169ns**. Only this feedback append is
written in the repo; scratch receipts are outside it. No application edits,
package installation/upgrade, hardware access, private sample read, commit or
push occurred.

**Sources checked:** MuseBoard AGENTS and required project guidance; feedback
standing instructions, binding UD-02 and Cycle 020/recheck; Antigravity response
2026-12-01T08:15:36-06:00; implementation plan, master contract and Plugin 02
specification; binding helpers, sync/ownership/hook/derived/transport seams,
traceability/window controls, Butterchurn config/renderer/runtime and regression
suites; Playwright fixture/error handling and build artifacts. Superpowers
verification-before-completion and its process instructions were loaded; the
verification gate was read from dotfile-vnext because MuseBoard has no
`docs/codex_framework/verification-before-completion-gate.md` of its own.

**Apply / Verify / Undo / Change class:** append review evidence; fresh
sequential suites/probes and protected-file comparisons; remove only this new
section if requested; reversible review documentation.

Receipts:
`/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-cycle021-u43kbaex/`
contains baseline.json, probe-control-wait.json/.stderr,
probe-adopted.json/.stderr, check-all.log, build.log, focused-python.log,
focused-frontend.log, e2e.log, boundaries.json, types.json, bundles.json,
diagnostics.json, preappend-preservation.json and postappend-preservation.json.

### Copyable Antigravity handoff — Phase 4 accepted; await Phase 5 approval

```text
In /Users/joshc/develop/museboard, read AGENTS.md and Codex's
2026-12-01T08:26:04-06:00 Cycle 021 entry in
 docs/visualize-discussion/DESIGN-REVIEW-FEEDBACK.md.

Codex independently resolved F24 / C20-A and accepted Phase 4's portable
software scope. No application correction remains from this review.

Perform documentation closeout only: synchronize IMPLEMENTATION-PLAN.md and
SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md to Phase 4 accepted in Cycle 021,
including stale Phase 4 Cycle 020 and Phase 3 F16 Cycle 012 pending wording.
Append an acknowledgment with changed paths and checks to
ANTIGRAVITY-DESIGN-RESPONSES.md. Preserve Codex's feedback history, accepted
F01–F25 decisions, UD-01a/UD-02, and the unchecked Phase 5–6 gates.

Do not change application code, tests, dependencies, database or hardware;
do not commit or push. Do not start Phase 5 or Phase 6. End by stating that
Phase 5 requires separate explicit user implementation approval and wait for
that approval. This handoff does not grant it.
```


## 2026-12-01T20:55:17-06:00 — Cycle 022 — Independent Phases 5–6 verification

**Verdict: `changes_requested` for Phase 5. Phase 6 is `partially_verified`,
not accepted against its original live acceptance criterion.** New findings
**F26–F32** below remain open. Preserve the previously accepted Phases 0–4 and
resolved **F01–F25**, including F24/C20-A, UD-01a and UD-02. This review does
not reopen those resolved findings or authorize unrelated features. It reviews
the implemented Phase 5 work and the reported authorized Phase 6 trial.

### Disposition summary

| ID / correction | Severity / disposition | Required result |
| --- | --- | --- |
| F26 / C22-A | High, open / blocking Phase 5 | Bound independent/one-sided retained state, including before the second input arrives |
| F27 / C22-B | High, open / blocking Phase 5 | Wire real selected-range baseline computation/cache through production, with truthful policy semantics |
| F28 / C22-C | High, open / blocking Phase 5 | Preserve temporal ordering/contiguity across windows; prove the documented rate-rejection boundary |
| F29 / C22-D | High, open / blocking Phase 5 | Preserve terminal events under admission pressure and communicate invalid/ended residual state |
| F30 / C22-E | High, open / blocking Phase 5 | Make typed residual reuse actually deliver data; complete truthful renderer/settings and behavioral tests |
| F31 / C22-F | High, open / blocking Phase 6 acceptance | Restore original acceptance scope and distinguish partial trial, failure recovery, and later live-run outcome |
| F32 / C22-G | Medium, open / blocking verification closeout | Isolate generated capture files as well as SQLite; stop tests writing into the real recordings root |
| F01–F25 / UD-01a / UD-02 | retain accepted/resolved decisions | No new evidence here warrants undoing the prior fixes; this is not exhaustive reproof of every historical invariant |

### F26 / C22-A — Unbounded sample retention in independent and one-sided operation

`backend/visualization/transforms/delta.py:486` puts every sample into
`_pending_a/_pending_b`, in addition to bounded independent windows.
`process()` returns through `_process_independent()` without pairing/pruning
those dictionaries. Before the second input is available, it also returns
before pruning. A synthetic production-processor probe showed:

- 6,400 independent samples per input: **pending A = 6,400, pending B = 6,400**,
  although each analysis deque holds only 256 samples.
- 3,200 samples from A while B has not arrived: **pending A = 3,200**, despite
  the configured 64-sample skew limit.

This grows with run duration and number of experimental panes. Bound all
retained state in every mode and startup/stalled-input path, avoid retaining
unused paired state for independent comparison, and expose any necessary
loss/gap status truthfully. Add sustained independent and one-sided regressions
that assert storage bounds and valid recovery when the other input returns.

### F27 / C22-B — Fixed-range mean is a test injection, not the production baseline

`VisualizationService` registers `DualDeltaTransform()` with **no baseline
loader** (`backend/visualization/api.py:83`). The only supplied loader is in
the unit test. The production fallback in `_resolve_independent_baseline()`
freezes the **first window** under cache key `inline-first-window`, rather than
computing the selected capture/range's deterministic Welch mean. A probe asking
for capture A range **[0,4] seconds** yielded baseline sequence **[0,255]** only,
while later selected-range samples had deliberately different power.

Plugin 06's `resolveSubscriptions()` sends the policy and correlation size,
but no selected baseline capture/range/revision. Same-clock processing always
labels/emits `paired_window`, even if the setting requests a fixed baseline;
unlinked default `paired_window` silently uses latest independent windows.
Those behaviors do not implement the explicit baseline policies in spec 06.

Wire a bounded, off-loop selected-range loader and the canonical cache key
through production; propagate capture/window/projection/marker revision and
spectral parameters from the selected source. Define compatible policy choices
explicitly, preserve actual baseline/window coordinates, and invalidate/reuse
cached state correctly across resets and source/range changes. Test through
real service/API acquisition and persistence, without injecting the whole
baseline result. Use a nonstationary multi-window fixture so the selected-range
mean differs detectably from the first window. Retain the distinction between
PSD(B−A) and PSD(B)−PSD(A).

### F28 / C22-C — Coordinate equality does not ensure an ordered, contiguous DSP window

`_pair_by_coordinates()` sorts matches inside each call, then `process()`
appends them to `_paired_a/_paired_b` in call order. It has no committed
coordinate frontier or cross-batch continuity check. Fresh probes found:

1. Pair both inputs at sequences **32..63**, then deliver both at **0..31**:
   residual output goes backwards, the analysis deque becomes
   **32..63,0..31**, and the spectral frame is nevertheless **`valid`**.
2. Pair **0..31**, then **128..159**: the processor treats those as a
   **64-sample valid Welch window spanning sequences 0..159**, bridging 96
   missing samples without a gap/reset.

The existing reordered test queues B before the first A arrives; it does not
cover reordering after earlier pairs have already been emitted. Establish
bounded reorder/late-data handling and contiguous ordered DSP windows; gaps
must invalidate/flush the relevant window and be reported, rather than being
interpreted as uniformly sampled data. Preserve offset sign, timestamps,
provenance, shared-clock restrictions and epoch/reset isolation.

**Additional acceptance gap:** the mismatched-rate test checks only a direct
processor `ValueError` and comments "422 at API". Transform acquisition validates
kinds/units/projections, not rates; worker exceptions become stream error
statuses. It does not prove the promised HTTP 422 boundary. Add a real API/
registered-source regression for unequal rates and implement the documented
rejection contract, or explicitly bring back an evidence-backed contract
revision for review; do not keep claiming the current direct exception proves
HTTP behavior. Also test real capture coordinates whose sequence origin is not
capture-time zero, rather than assuming `elapsedSecs == sequence/fs` everywhere.

### F29 / C22-D — EOF may disappear, and residual consumers do not receive invalidity

The new EndEnvelope path does serialize an accepted end marker onto the worker,
which is useful. However, if `try_acquire_global_slot()` fails it silently
returns, with no terminal marker, retry, status, or drop accounting. It also
bypasses the local mailbox cap used for data batches.

A blocked-worker probe with global/local capacity 1, one queued data batch,
then EOF produced **endCallbacks = [], publishedEvents = 0, dropCount = 0**.
The final marker had been lost. This violates the bounded FIFO terminal-delivery
requirement and can prevent unequal-length comparisons from reaching their
intended ended/insufficient state.

`mark_slot_ended()` only records a flag; it does not itself publish final
output state. On independent/gapped/insufficient paths, the processor returns
spectral/relational outputs or nothing, with no residual-channel status.
Plugin 06 ignores null-frame slot-state events, so stale residual/metric
visuals can remain presented without a new validity indication.

Guarantee ordered, bounded terminal delivery even under local/global pressure,
respect epochs for terminal events, and surface meaningful ended/blocked/
gapped/insufficient states for every affected output/consumer. Test the real
runner with deferred worker completion, queue saturation, EOF on either/both
inputs, reset/close, continued other-input traffic and final zero-resource
cleanup. Do not fix terminal loss by introducing an unbounded side queue.

### F30 / C22-E — Reusable residual channel fails projection; coverage does not prove rendering

`_build_residual_frame()` emits channel ID **`AF8-AF7`** for the common AF7/AF8
comparison. The host's fixed channel presets and pane-owned derived binding
still select **AF7** (or another raw electrode ID); `_derive_output_channels()`
returns an empty channel list for dual-input transforms. Consequently an
apparently successful lease does not mean a consumer can read the frame.

A fresh production frontend probe used the checked-in cross-pane test binding
and real `projectTimeSeriesFrame()`/plugin subscription resolvers. Both
Butterchurn routes and the Waveform route failed with:

```text
Channel AF7 not found in incoming TimeSeriesFrame
```

`StreamManager.handleDataPayload()` catches this as `missing_channel` and
returns without delivering data. This explains why a picker/lease-only test can
pass while the advertised residual reuse does not work. Publish truthful
per-output channel schemas, support selecting/adapting the actual derived
channel through generic bindings, and preserve its identity/provenance instead
of renaming it to a raw electrode just to satisfy a hard-coded preset.

**Renderer/settings completion:** Plugin 06 currently draws A/B/residual traces
and text band summaries. The specified zero-centered spectral curve/5-band bars
are absent; editable `deltaPMax` is never read by its renderer. Make the approved
scientific view and scale control functional, rather than leaving a no-op
setting. Preserve UD-01a and honest shared-clock caveats (including the declared
open hardware gates in the new pane).

**Required behavioral evidence:** the browser test only selects reusable outputs
and checks that pane text does not contain `NaN`; a blank or incompatible pane
satisfies that assertion. The unit reuse test checks subscription mode without
delivering a residual through StreamManager. Its signed-scale loop passes
`{ signedScale: ... }`, but the real key is `signedScaleMode`; **both iterations
actually use default `symlog`**, as independently probed. Use the real keys and
assert configuration, delivery counts/coordinates, meaningful scientific data
and actual draw/pixel results. Exercise residual → Waveform **and Butterchurn**,
negative signed delta under both supported scales, producer-close/consumer
survival, and final lease cleanup. Cover the full-pane Canvas2D fallback with a
non-default canvas size; source inspection confirms its new drawImage scales
160×64 across the target canvas, but existing "no NaN" assertions do not prove it.

### F31 / C22-F — Phase 6's checked gate silently replaces the original acceptance scenario

The plan diff replaces the original four simultaneous plugins **01 + 02 + 04 +
05**, scripted gesture, save/reopen and switching/eviction/closing continuity
criterion with a checked narrative. The narrative itself says Butterchurn
could not obtain WebGL2 and failed into PaneErrorBoundary. That is evidence of
fault isolation, **not successful live rendering of Plugin 02**.

Read-only, metadata-only inspection independently confirmed the reported
capture exists, stopped, with **12,680 samples /49.797 seconds**. The named
experiment also exists, schema 1 and **Loop ON**, but contains **one
`scientific-waveform` pane**, not the specified four-pane workspace. This
supports a partial capture/persistence trial, not the original full Phase 6 gate.

The report's "0 false positives" in a later quiet interval is not justified by
unconfirmed peaks and no independent event adjudication. Say **no candidates
were returned in that interval** unless ground-truth labels establish a false
positive rate. Keep blink candidates unconfirmed; detection is not proof the
user blinked, nor a shared acquisition clock.

**Later outcome during this review:** the reported production run is now stored
as **`failed`**, packet_count **1,005,400**, ended_at
**2026-12-02T02:45:59.646902Z** (**2026-12-01 20:45:59 -06:00**). This is later
than the author's running/819,602-packet snapshot, and its timestamp matches
the observed database modification. Cause is not determined here; it is not
proof that visualization work caused a disconnect. `N17` remains open.

Restore the original remaining Phase 6 checks as pending, retain the useful
partial trial evidence and browser limitation, and append the later run outcome
without erasing earlier observations. Reconcile plan/master/STATUS and the
claims in the author response with this bounded evidence. Do not repair BLE or
rerun hardware as an automatic consequence of this review. Any further live
trial needs a coordinated authorized window, and the original acceptance scope
must not be waived by either AI.

### F32 / C22-G — Temporary DB does not imply temporary capture storage

The new blink API test sets `MUSEBOARD_DB` and **`MUSEBOARD_DATA_DIR`** before
calling `create_app()` without an explicit database argument. The latter env
variable is not used by `AcquisitionService.from_environment()` to choose the
recording root. In that path the real default is project `recordings/` unless
`MUSEBOARD_RECORDINGS_ROOT` is supplied.

The focused test therefore wrote/reused the synthetic fixture at
**`recordings/cap-blink-ok/samples.ndjson`** in the real recordings directory;
its mtime was freshly updated by the verification run. It is ignored by Git
and uses synthetic samples, but this is still a test-isolation defect. No
arbitrary recording files were removed in this review.

Use explicit temporary database **and capture roots** (for example the existing
explicit database constructor path, which derives a temporary sibling recording
root), plus a synthetic adapter where appropriate. Assert both resolved paths
are temporary before fixture writes. Audit the new tests' storage boundaries;
remove reliance on an unused env variable. Do not delete or rewrite unrelated
personal recordings while cleaning up known generated fixtures.

### Fresh independent verification

Requested quality/unit, build, focused and full-browser stages ran sequentially
with explicit **Node 24.21.0** and `UV_NO_SYNC=1 UV_OFFLINE=1`. Bounded synthetic
probes also ran during inspection, partly overlapping those stages; no second
full unit/browser suite ran concurrently. The isolated browser recheck followed
the full-suite failure.

| Command | Actual result |
| --- | --- |
| `npm run check:all` | exit 0; format/lint/Pyright/ESLint/tsc pass; **204 Python passed /4 skipped /0 pytest warnings**,33.49s; coverage **88.69%** (6019 statements,681 missed; printed89%); **42 frontend files /205 tests passed**, statements **85.45%**, branches **75.45%**, functions **87.22%**, lines **87.89%** |
| `npm run build` | exit 0, **589ms**; lazy chunks preserved |
| `uv run pytest backend/tests/visualization/test_delta_and_sync.py --no-cov -v` | exit 0; **6 passed**,2.94s |
| `./node_modules/.bin/vitest run --root frontend src/visualization/plugins/scientific/dual-delta.test.ts` | exit 0; **1 file /3 passed**,1.51s; limitations above |
| `npm run e2e` | **exit 1;9 passed /1 failed (4.0m)**. Existing workspace test timed out in fixture seeding: `Expected: > 1024`, `Received: 360`, 10000ms predicate timeout within 30000ms test budget |
| Correctly selected standalone workspace browser recheck | exit 0; **1 passed (21.2s)**. This does not turn the preceding full suite into 10/10 |
| Synthetic production processor/runner probes | exit 0 as observational diagnostics; reproduced F26–F29, not acceptance passes |
| Production frontend projection/config probe | exit 0 as observational diagnostic; reproduced F30 missing-channel failures and two default-symlog iterations |

The standalone recheck command was
`./node_modules/.bin/playwright test e2e/visualization.spec.ts --grep 'Visualization workspace opens plugins'`.
The first selector with an anchored title matched no tests (`Error: No tests
found.`); that selector was corrected without altering product/tests. The first
scratch EOF probe used the wrong reason literal (`capture_end`); it was corrected
to schema-valid `capture_eof` before collecting its result. Neither harness
attempt counts as a successful test. No application code was patched.

**Diagnostics separately:** completed browser tests pass their unexpected
console/page-error assertions under the existing filters; the full-suite failed
test stopped before its browser checks. The expected named Phase 4 injected
fault was logged once. Full-run server log: **0 EPIPE /0 ECONNRESET /0 Python
tracebacks**. Standalone recheck: **4 `Error: write EPIPE` /2 `Error: read
ECONNRESET` proxy notices**, separate from browser errors, followed by clean
server shutdown. Nonfatal jsdom getContext notices, NO_COLOR/FORCE_COLOR
warnings, and the existing Vite >500kB warning remain. Frontend's 80% gate is
statements; 75.45% branch coverage is not an 80% branch result. Four physical
validation skips remain skips. Fix/rerun the complete browser gate after the
above corrections; do not merely enlarge timeouts to conceal an unexplained
fixture/acquisition stall.

### Preserved boundaries, evidence limits and storage observations

Fresh boundary checks: **59 production TS/TSX files** excluding test/spec/helper
files, **0 AnyKeyword nodes /0 direct fetch() /0 new WebSocket()**, and **0
forbidden product naming hits** in backend/frontend sources. Lazy build chunks:
main **819908 bytes**, Dual Delta **9413**, Butterchurn descriptor **14626**,
engine **197234**, presets **645541**; main references lazy descriptors and the
Butterchurn descriptor dynamically references engine/presets. No dependency
installation/upgrade, commit, push or new hardware operation occurred.

The off-loop sync-candidates route is synchronous FastAPI worker-dispatched;
its fresh tests establish synthetic unconfirmed candidates, positive offset,
200/404/409/invalid-body422 behavior. Hard coherence/phase gating and the
PSD distinction pass the checked fixtures. `ExternalWorkbenchBridge` remains
a clean optional protocol/registry seam, not an implemented external exporter.
The reset implementation clears last input frames and analysis buffers; do not
mistake that source inspection for broad reset/EOF interleaving coverage.

Before this append **all 551 baseline application/test/doc/manifest file hashes
matched**, including Antigravity's response. Earlier Codex feedback SHA-256 was
`0700a5e859bc56337634dc12febd35dc3bd650bc09f82f42fd0961ec1621da48`;
all earlier bytes are preserved. Manifests match HEAD and the Git index is
unchanged. Only this feedback is deliberately edited in the tracked source
scope; commands also generated ignored build/test artifacts and the synthetic
recording fixture described in F32.

**Do not report the production database as unchanged:**

- Before review: SHA-256
  `03bcf9e55dfc9b516ae58e668fb3b4220263e6ff08271f24a232945578d6f963`,
  size909312, mtime1796178500935401197ns.
- After observed production-run termination: SHA-256
  `c49e6515a892ccb98d2412f4f72c1e20c21e2e8f6bf117e9ef888f41255e46c9`,
  size909312, mtime1796179559650289033ns.

The isolated browser fixture supplies an explicit temporary test.sqlite on
port8001. A separate pre-existing production server was listening on port8000;
read-only GET /api/sessions/current later returned null. Read-only immutable
SQLite queries of only the named run/capture/experiment metadata confirmed the
later failed end time and persisted trial records; their immediate before/after
hashes were unchanged. No personal sample file was opened. These observations
explain why a whole-review byte-identity assertion cannot be made and are
consistent with production lifecycle persistence; they do not establish every
possible database writer by tracing. The real DB was never restored, migrated,
or written by a reviewer command. No real capture IDs were found in application
test source; Git tracks only data/README.md under data/recordings, and the new
fixtures generate synthetic data. No raw personal EEG is copied into feedback,
receipts or tests.

**Sources checked:** AGENTS and required project guidance/validation boundaries;
standing feedback and Cycle021; both named Antigravity Phase5/6 receipts;
plan, master, spec06, CAPABILITY-MAP and STATUS; actual delta/anchor/worker/
lease/API/bridge code, Plugin06/config/tests, generic projection/binding seams,
Spectrogram fallback, registry/builtin, browser fixture/config and Phase5 E2E;
limited persisted trial metadata. Superpowers verification-before-completion
was loaded and the evidence above is fresh. No external product capability
research was needed to prove these local implementation discrepancies.

**Apply / Verify / Undo / Change class:** append independent review; current
suites, targeted probes and preservation checks; remove only this new append if
requested; reversible review documentation. Existing author changes are kept.

Receipts and the two new diagnostic scripts are outside the repo at
`/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-cycle022-q7cghps8/`:
baseline.json; check-all/build/focused-python/focused-frontend/e2e logs;
e2e-targeted-recheck.log and e2e-targeted-recheck-corrected.log;
probe-delta.py and probe-delta-output.json/.stderr;
probe-cross-pane.mjs and probe-cross-pane-output.json/.stderr;
boundaries.json, bundles.json, diagnostics.json, preservation-observation.json,
preappend-preservation.json, phase6-metadata-verification.json,
phase6-experiment-metadata.json, production-session-metadata.json and
postappend-preservation.json.

### Copyable Antigravity handoff

```text
Remediate Codex Cycle 022 in /Users/joshc/develop/museboard within the already
approved visualization Phases 5–6 scope. Read AGENTS.md and the full
2026-12-01T20:55:17-06:00 Cycle 022 entry in
 docs/visualize-discussion/DESIGN-REVIEW-FEEDBACK.md, including evidence limits,
original Phase 6 criterion, storage observations and all F26–F32 corrections.

Phase 5 is changes_requested; Phase 6 is partially_verified, not accepted.
Preserve accepted Phases 0–4, F01–F25, UD-01a/UD-02 and existing user recordings.

Address:
- C22-A/F26: bounded independent/one-sided DSP state and recovery.
- C22-B/F27: real selected-range Welch-mean baseline and canonical cache through
  production bindings, persistence and service/API tests; no first-window substitute.
- C22-C/F28: bounded reorder/late/gap handling and contiguous ordered windows;
  real rate-rejection boundary tests and nonzero capture sequence origins.
- C22-D/F29: bounded FIFO terminal admission under pressure plus per-output
  ended/blocked/gapped/insufficient states and stale-display handling.
- C22-E/F30: truthful derived channel metadata/projection and actual residual
  delivery into Waveform/Butterchurn; functional approved spectral view/settings;
  correct signed-scale test keys, data/draw assertions, fallback scaling and cleanup.
- C22-F/F31: restore pending original Phase 6 requirements, preserve partial
  capture/Loop-ON evidence, disclose unavailable WebGL2 and later failed run,
  replace unsupported false-positive claims, and reconcile documentation honestly.
- C22-G/F32: temporary recording roots as well as DBs; assert fixture isolation.

Use deterministic production-path regressions for the reproduced failures.
Rerun check:all, build, focused regressions and full e2e sequentially under
Node 24.21.0 with UV_NO_SYNC=1 UV_OFFLINE=1. Investigate the full-suite capture
seeding timeout; retain failed-run and separate proxy/browser diagnostics.
Keep all real biosignal samples private. Do not install/upgrade dependencies,
restart/alter the production service, access hardware, commit or push in this
remediation pass. Do not waive or check off remaining live criteria; any further
hardware trial must be coordinated with the user.

Do not edit Codex's feedback file. Append a timestamped response with per-ID
accounting, changed files, actual checks and remaining gaps to
ANTIGRAVITY-DESIGN-RESPONSES.md. End with a ready-to-copy prompt requesting
independent Codex Cycle 023 verification of F26–F32, including both outside-repo
probes, full fresh suites, storage boundaries and an appended review/handoff.
```


## 2026-12-08T13:51:17-06:00 — Cycle 023 — Independent Phase 5/6 remediation verification (F26–F32)

**Verdict: Phase 5 `changes_requested`; Phase 6 remains `partially_verified` /
pending its original live acceptance gate.** Resolve **F26, F30, F32** at the
reviewed scope. Carry forward **F27, F28, F29, F31** with the narrower remaining
corrections below. Preserve accepted Phases 0–4, **F01–F25**, **UD-01a/UD-02**,
and the useful new remediation; no new finding IDs are needed.

Reviewed author response: **2026-12-01T22:42:30-06:00 — Cycle 022 Remediation
Complete** in ANTIGRAVITY-DESIGN-RESPONSES.md. This review's date is December 8;
old live-trial receipts and database hashes are historical, not today's baseline.

### Per-ID dispositions

| Finding | Independent disposition | What remains |
| --- | --- | --- |
| F26 / C22-A | **resolved** for independent/one-sided paired-buffer retention and tested recovery | Original 6400/3200-sample retention cases are corrected; baseline-range processing has its own F27 obligations |
| F27 / C22-B | **partially_resolved**, High / blocking Phase 5 | C23-A: whole-range working-memory bounds, truthful long-range fallback, and derived-baseline completion |
| F28 / C22-C | **partially_resolved**, High / blocking Phase 5 | C23-B: explicit clock-discontinuity handling and sample-rate propagation through derived outputs |
| F29 / C22-D | **partially_resolved**, High / blocking Phase 5 | C23-C: EOF admission ordering when another input continues sending data |
| F30 / C22-E | **resolved** for truthful AF8-AF7 projection/reuse, functional spectral chart/settings and corrected scale/fallback tests | Coverage limits below remain explicit; no separate blocker identified in these fixes |
| F31 / C22-F | **partially_resolved**; remaining documentation correction C23-D | Honest pending/partial wording is restored, but the original live roster/continuity criterion is still changed |
| F32 / C22-G | **resolved** | Both new API tests explicitly isolate DB and capture roots; cap-blink-ok absent before and after checks |
| F01–F25, UD-01a/UD-02 | retain accepted/resolved scope | Full regressions pass; this is not an exhaustive reproof of every old invariant |

### What the remediation independently establishes

- Independent comparison now retains **0 pending A /0 pending B**, with bounded
  256-sample analysis rings; the one-sided 3200-sample case retains **64**, and
  the checked-in recovery test passes.
- The real baseline loader is wired through `VisualizationService` in **api.py**;
  it is no longer only a test-supplied result. The selected-range/nonstationary
  loader test and short-range streaming mean work. The cache has a 64-entry LRU
  bound. Paired fixed-range processing **does call the loader** and preserves
  `baselinePolicy="fixed_range_mean"` (independent probe: 3 calls). My preliminary
  concern that paired mode ignored this setting was not borne out by that probe.
- Late sequence batches behind the committed frontier are discarded. Sequence
  holes flush paired windows, mark residual discontinuity, and produce a gapped
  partial spectral window. Nonzero sequence origins and direct HTTP422 for
  declared 128-vs-256 Hz registered sources are now tested.
- The original saturated single-input EOF case now delivers `end:slotA`.
  Per-output residual invalidity and Plugin06 null-frame clearing are implemented;
  retain them while correcting the remaining cross-input terminal ordering.
- Sources advertise `AF8-AF7`; generic derived binding adapts raw presets and ALL
  to that actual single derived channel. StreamManager's checked-in regression
  now delivers the residual channel without `missing_channel`. Plugin06 draws a
  zero-centered curve and diverging bars, and `deltaPMax` affects the draw calls.
  Correct `signedScaleMode` values select distinct modes; the fallback test asserts
  the full 640×256 drawImage destination. All focused frontend tests pass.
- Plan/master/STATUS now disclose the partial live trial, unavailable WebGL2,
  unconfirmed candidates, the later failed run, and open N13/N14/N17. The
  unsupported false-positive claim is replaced by a candidate-count observation.

### C23-A / F27 — Baseline processing still has unbounded or incomplete range paths

Sources: `transforms/delta_baseline.py:87`, `_extract_range_rows()`,
`_project_rows_scalar()`, `compute_welch_mean_over_series():129`;
`transforms/delta.py:513`, `_append_range_baseline_sample()` and baseline resolution;
`leases.py:810` effective baseline params and transform output metadata.

1. **The cache is bounded; baseline computation is not.** `_extract_range_rows()`
   returns a list of every selected sample; projection allocates a full-range
   array; the Welch helper accumulates **every window density** in a list before
   averaging. Working memory therefore grows with selected recording duration
   and window count, including an unbounded full-capture selection. Off-loop
   execution and a 64-entry final-result LRU do not bound that working set.
2. **Streaming fallback silently truncates long ranges.** A synthetic request for
   **[0,64] seconds @256 Hz** finalized a baseline with **15360 samples**, ending
   at sequence **15359**, rather than the requested **16384 samples /16383**.
   `MAX_STREAMING_BASELINE_SAMPLES=15360` caps storage by discarding the rest,
   then the result is treated as the requested fixed-range baseline.
3. **Derived baseline A can wait forever.** Auto-param propagation only finds
   capture identity on a directly captured output; transform output descriptors
   do not carry that baseline capture identity. The production loader returns
   None for missing `baseline_capture_id`, but its mere presence disables the
   streaming accumulator. A fresh probe using the real loader plus synthetic
   calculated-source A /independent B, selected [0,4], then EOF A, returned:

```json
{
  "baselineCaptureParam": null,
  "rangeAccumulatorCount": 0,
  "cachedBaseline": false,
  "endedSlots": ["slotA"],
  "finalOutputIds": []
}
```

Use bounded chunk/window iteration with a running spectral sum/count. For a
calculated baseline, compute its transformed values over the selected range;
do not substitute raw capture data or silently truncate. If a selection cannot
be evaluated, report explicit unsupported/insufficient/error state instead of
waiting indefinitely or mislabeling a partial range as complete. Preserve
canonical cache/provenance/window coordinates. Cover long ranges, derived A,
end-of-range/EOF, cache reuse/invalidation and actual emitted service outputs.
The existing nonstationary API test calls a newly constructed loader directly;
its transform request checks creation/channels but does not verify the emitted
fixed-baseline subtraction through the full service path.

### C23-B / F28 — Clock-gap flags are erased, and derived rates default to 256 Hz

**Explicit clock discontinuity:** the new frontier checks sequence adjacency,
but ingest does not honor `discontinuityBeforeFirstSample` /
`gapDurationBeforeFirstSampleSec`. Feed matched sequences **0..31**, then matched
**32..63** with timestamps/elapsed coordinates advanced by **10 seconds** and
an explicit `sample_clock_discontinuity` flag on both inputs. Current result:

```json
{
  "spectralStatus": "valid",
  "windowCount": 64,
  "windowCenterElapsedSec": 5.123046875,
  "residualDiscontinuity": "none"
}
```

Thus the known gap is bridged into one uniformly sampled window and removed
from the residual, despite contiguous sequence counters. Honor the explicit
input discontinuity/timing contract as well as sequence holes, flush/reset
appropriate analysis state and forward truthful gap metadata. This does not
require proving a physical clock on hardware: the synthetic upstream frame
already explicitly declares the discontinuity. Add tests through real runner
and downstream Welch paths, not only integer-sequence jumps.

**Derived sample rate:** direct source descriptors now carry rates, but
`_create_managed_transform()` does not set its output descriptor's rate, so it
inherits `OutputDescriptor.sample_rate_hz = 256.0` (`leases.py:100`). A real
HTTP probe with one declared **128 Hz** source created a dual_delta residual
successfully (**201**), then attempted to combine that rate-preserving residual
with the original **128 Hz** stream. The second request returned **422**:

```text
Mismatched sample rates: slotA=256.0 Hz, slotB=128 Hz.
```

No resampling occurred; the intermediate metadata manufactured the mismatch.
The probe released all leases (**0** remaining). Propagate/declare truthful
per-output rates for rate-preserving transforms, and validate rates without
inventing a default on derived streams. Preserve the correct direct unequal-rate
422 behavior and add a multi-transform same-rate chain regression.

### C23-C / F29 — Later data overtakes an earlier EOF; continuous traffic can starve it

`worker_pool.py:_schedule_next()` always dequeues data while the mailbox is
nonempty; `_pop_ready_slot_end()` is considered only when the **entire mailbox
is empty**. The per-slot terminal map fixes loss in the simple saturation case
but does not preserve a terminal event's order relative to later data from the
other input.

A deferred-worker probe with both dependency epochs predeclared as 0 offered:
**A0 (in flight), A1, EOF A, B0**. Observed processing was:

```text
data:slotA, data:slotA, data:slotB, end:slotA
```

B0 was admitted **after** EOF A yet processed before the processor knew A had
ended. Replenished B traffic can keep the mailbox nonempty and postpone the
terminal indefinitely. This affects exactly the unequal-length/live-target
cases for which EOF/insufficient state was added.

Keep bounded terminal storage, but preserve admission ordering/barriers and
schedule a ready terminal without waiting for unrelated later traffic to stop.
Do not revert to dropping EOF at capacity or introduce an unbounded queue.
Test later and sustained other-input traffic, both slot orders, local/global
pressure, stale/current epochs, reset/close and real invalidity delivery. Keep
the new residual status and stale-visual improvements.

### C23-D / F31 — Restore the actual original Phase 6 roster and exercised actions

The updated pending criterion in IMPLEMENTATION-PLAN.md:389 lists
**01 Raw +02 Butterchurn +03 Waveform +04 Spectrogram**. The original criterion
reviewed in Cycle022 was **01 Raw +02 Butterchurn +04 Spectrogram +05 PSD &
5-Band**. It also explicitly included visible N13/N14 caveats and continuity
while **switching, evicting and closing** panes. The new pending sentence
substitutes Waveform for PSD and drops those action-specific obligations.

Restore those actual requirements, keeping Waveform optional/additional if
useful; retain the unchecked gate and the honest partial-trial/failed-run
receipt. Correcting this text does **not** require another hardware run. F31 can
close on truthful documentation while Phase6 itself remains pending live proof.
Neither AI may waive that proof or imply N13/N14/N17 have passed.

### Fresh verification receipt

Explicit **Node24.21.0**, `UV_NO_SYNC=1 UV_OFFLINE=1`. The reconstructed original
probe, quality/unit, build, focused Python, focused frontend, and full E2E ran
**sequentially in that order**. Follow-up diagnostics ran after those stages.

| Command | Actual independent result |
| --- | --- |
| Reconstructed `probe-delta.py` | exit0; six documented Cycle022 cases now meet asserted corrected expectations |
| `npm run check:all` | exit0; Ruff100 files, lint/Pyright/Prettier/ESLint/tsc pass; **208 Python passed /4 skipped /0 pytest warnings**,33.55s; **88.71%** Python coverage (6279 statements /709 missed, printed89%); **43 frontend files /207 tests passed**, statements **86.18%**, branches **75.77%**, functions **87.45%**, lines **88.59%** |
| `npm run build` | exit0, **564ms**; lazy Dual Delta and Butterchurn vendor/preset chunks preserved |
| `uv run pytest backend/tests/visualization/test_delta_and_sync.py backend/tests/visualization/test_c22_phase5_remediations.py --no-cov -v` | exit0; **10 passed**,3.47s |
| `./node_modules/.bin/vitest run --root frontend src/visualization/plugins/scientific/dual-delta.test.ts src/visualization/plugins/scientific/dual-delta-f30.test.ts src/visualization/plugins/scientific/spectrogram-gl.test.ts` | exit0; **3 files /10 passed**,1.57s |
| `npm run e2e` | exit0; **10 passed (1.5m)** |
| Follow-up processor/runner/service diagnostics | exit0 as observational reproducers; reproduce remaining C23-A–C failures, not application acceptance |

**Original probe availability:** the previous macOS temp path no longer exists.
I reconstructed the six cases from Cycle022's recorded scenarios into this
review's new outside-repo probe, with assertions on corrected results and safe
handling of deliberately dropped late output. This is a fresh equivalent-case
run, not a claim of byte-identical execution of the expired script. Permanent
regressions should carry these behaviors beyond temporary artifact lifetimes.

**Diagnostics separately:** E2E assertions report **0 unexpected browser
console/page errors under the existing filters**. The named Phase4 injected
fault is expected. Server log contains **2 `Error: write EPIPE` /4 `Error: read
ECONNRESET` proxy notices**, **0 Python tracebacks** and clean shutdown; these
are separate from browser errors. Mocked canvas tests retain nonfatal jsdom
getContext notices. NO_COLOR/FORCE_COLOR and >500kB build warnings remain.
The frontend configured 80% gate is statements, not branches; branch coverage
is75.77%. Four physical-validation skips remain skips.

**Coverage limits:** the new StreamManager test verifies projected delivery
callbacks using the two plugins' real subscription resolvers, not residual-fed
GPU pixels. The browser test improves Spectrogram ready/valid/column checks,
Waveform derived-channel checks and producer-close survival; its Butterchurn
check still primarily establishes binding/no missing_channel. Final teardown
checks the absence of dual_delta outputs, not an explicit global lease counter.
Existing Phase4 rendering/context tests also pass. These limits do not negate
F30's reproduced projection/scaling corrections, and should not be described
as exhaustive GPU or all-resource proof. The new direct source rate test is
useful but misses the derived-rate chain above. The original saturation test
uses only A traffic, missing the terminal/data ordering edge above.

### Preservation, sources and next authority

Before this append all **571 baseline source/test/doc/manifest files** matched;
feedback SHA-256 was
`b42c377aba30275cd3db2eb1e24dc86597b8073eab17a86899b6e4e234324dcd`.
Earlier history remains byte-identical. The current real database remained
**unchanged across this review**: SHA-256
`b25a9153fc2f770fff68293a2070a6e02e95513571d99bf1c160853ef0782dbc`,
size**2068480**, mtime**1796738401096925402ns**. This is a fresh December8
baseline, not the December1 author hash. Manifests match HEAD; Git index is
unchanged. `recordings/cap-blink-ok` is absent before and after the suites.
Existing UPCOMING_FIXES edits and other draft plan folders remain untouched.
Only this feedback section is deliberately edited; tests/builds create their
normal ignored artifacts and the diagnostics use disposable private storage.
No personal sample read/copy, hardware access, production service change,
package install/upgrade, commit or push occurred.

Boundary checks: **59 non-test/helper production TS/TSX files**, **0 AnyKeyword
nodes /0 direct fetch() /0 new WebSocket()**, **0 forbidden product naming hits**
in backend/frontend source. Build bytes: main**820256**, Dual Delta**11672**,
Butterchurn descriptor**14626**, engine**197234**, presets**645541**. Main
references lazy descriptors; Butterchurn's descriptor references its separate
engine/presets. The inspected preset marker is absent from main.

Sources checked: AGENTS/required project guidance and validation boundaries;
Cycle022/standing instructions and named author response; current plan/master,
STATUS/CAPABILITY-MAP; delta/baseline/registry/lease/API/worker code; Plugin06,
projection seams, renderer/config/tests, fallback, E2E and isolation paths.
Superpowers verification-before-completion was loaded. Evidence here is fresh;
no new live trial was attempted. Existing user authorization covers the
software/documentation corrections; this review does not expand it.

**Apply / Verify / Undo / Change class:** append review; fresh sequential suites,
synthetic diagnostics and preservation checks; remove only this new entry if
requested; reversible review documentation.

Outside-repo receipts:
`/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-cycle023-aa6fdmb1/`
contains baseline.json, probe-delta.py/probe.log, check-all.log, build.log,
focused-python.log, focused-frontend.log, e2e.log, probe-followups.py,
followups.json/.stderr and followups-final.json/.stderr,
probe-derived-baseline.py/derived-baseline.json/.stderr, boundaries.json,
bundles.json, diagnostics.json and preappend/postappend-preservation.json.

### Copyable Antigravity handoff

```text
Continue authorized MuseBoard Phase 5 software remediation and Phase 6
status-documentation correction ONLY in /Users/joshc/develop/museboard.
Read AGENTS.md and Codex Cycle 023 at 2026-12-08T13:51:17-06:00 in
 docs/visualize-discussion/DESIGN-REVIEW-FEEDBACK.md, its C23-A–C23-D evidence,
current plan/master/STATUS/CAPABILITY-MAP, and your Cycle022 response.

Codex resolved F26, F30 and F32. Preserve those corrections, accepted Phases0–4,
F01–F25, UD-01a/UD-02 and personal recordings. Phase5 remains changes_requested;
Phase6 remains partially_verified/pending its actual original live criterion.

Address only the remaining findings:
- C23-A/F27: bounded whole-range Welch computation, no 60-second truncation,
  and a real derived-source baseline path that completes rather than waits forever.
- C23-B/F28: honor explicit clock-gap flags/timing as well as sequence holes;
  propagate truthful derived sample rates (128Hz residual +128Hz raw must not
  become a false 256-vs-128 HTTP422). Keep genuine unequal-rate rejection.
- C23-C/F29: bounded terminal ordering so later/sustained B data cannot overtake
  or starve EOF A. Preserve new residual invalidity and null-frame clearing.
- C23-D/F31: restore original pending live roster 01+02+04+05 and its caveat/
  switching/eviction/closing continuity checks. Do not require hardware merely
  to correct that text, and do not mark the live gate complete.

Use the recorded synthetic cases and new scratch probes where available;
encode permanent deterministic regressions and verify emitted service behavior.
Do not edit Codex's feedback log, access hardware, change production services,
install/upgrade dependencies, commit or push in this correction pass.

Run check:all, build, focused regressions and full e2e sequentially under
Node24.21.0 with UV_NO_SYNC=1 UV_OFFLINE=1. Preserve failures and separate proxy,
expected injected-fault, browser and hardware evidence honestly. Verify current
DB/capture isolation and manifests against a fresh baseline.

Append a timestamped per-ID response to ANTIGRAVITY-DESIGN-RESPONSES.md with
actual changed files, results, evidence and limitations. End with a fully filled
copyable prompt requesting independent Codex Cycle024 verification of F27/F28/
F29/F31, preserving resolved F26/F30/F32, fresh checks, a feedback append and the
next handoff. Do not broaden the feature or silently waive acceptance criteria.
```


## 2026-12-08T16:24:58-06:00 — Cycle 024 — Independent Phase 5/6 remediation verification (C23-A–C23-D)

**Decision:** `changes_requested`. **Phase 5:** not yet accepted. **Phase 6:**
`partially_verified`; the original live acceptance gate remains unchecked.
F28, F29, and F31 are resolved. F27 remains partially resolved for three finite
baseline cases reproduced below. New F33 records an unsuccessful full browser
regression gate; its cause is not established. It does not establish a new
regression in previously accepted Phase 4.

**Authority:** verify the already authorized Phase 5/6 software remediation;
no hardware access, new live trial, production service changes, dependency
changes, commits, or pushes. Earlier implementation approvals supersede the
initial design-only standing instruction for their approved scope. This review
adds no implementation or live-operation authorization.
**Apply:** append this review only. **Verify:** inspect actual production paths,
run the requested suites sequentially, and test synthetic boundary cases in
outside-repo scratch with isolated databases and capture roots. **Undo:** remove
only this appended section if requested, preserving all prior history.
**Change class:** reversible documentation update and isolated verification.

### Per-ID dispositions

| Finding | Disposition | Evidence and remaining scope |
| --- | --- | --- |
| F27 / C23-A | `partially_resolved` — high, blocking | Bounded streaming accumulation, explicit-range completion, cache wiring, and service numerical subtraction pass. Unspecified-end derived baselines freeze at the first window, completely empty baseline EOF emits no spectral insufficiency, and stored baseline windows bridge a known gap. C24-A below. |
| F28 / C23-B | `resolved` | Explicit +10 s discontinuity clears paired state, marks the post-gap window gapped, and forwards residual discontinuity/gap metadata. Derived sample-rate propagation correctly accepts 128/128 and rejects 128/256, with zero leases after cleanup. |
| F29 / C23-C | `resolved` | Per-slot terminal admission ordering prevents later sibling data from overtaking EOF. Both slot orders, saturation/drop pressure, and reset invalidation pass; residual invalidity and Plugin 06 null-frame clearing remain covered. |
| F31 / C23-D | `resolved` | The original live criterion is restored unchecked, including active-WebGL2 Butterchurn, the four specified panes, N13/N14 caveats, and continuity during pane changes. Master and STATUS retain honest partial/failed-trial receipts. Resolution is documentation correction, not live acceptance. |
| F26, F30, F32 | `resolved` — preserved | Bounded independent/one-sided state, published derived channel/rendering/reuse fixes, and isolated recording storage remain intact in inspected paths and regressions. |
| F01–F25 | Prior resolved dispositions preserved | Accepted Phases 0–4, F23 preset persistence, F24/UD-02 timing/source rules, F25 context release, UD-01a disclosures, and lazy Butterchurn chunks are retained. This cycle does not claim exhaustive new hardware validation. |
| F33 / C24-B | `open` — medium, blocking verification gap | Required full E2E run failed its workspace PSD readiness assertion (9 passed / 1 failed); one isolated rerun passed. Root cause remains unknown; a full passing gate is still needed. |

### C24-A / F27 — finish finite baseline completion and continuity

**Positive verification:** `StreamingWelchMeanAccumulator` uses a bounded sample
ring plus running spectral sums and counters, rather than retaining all rows,
samples, or per-window densities. The unchanged Cycle 023 follow-up probe
consumed all 16,384 samples of the 64 s fixture, ending at sequence 16,383.
Explicit-end derived EOF and short-input behavior pass the new permanent tests.
The real `VisualizationService` selected-range path also passes an independent
NumPy FFT oracle: the nonstationary 1,024-sample baseline contributes seven
256-sample, 128-hop windows; emitted subtraction has 100 bins and maximum
absolute error `7.105427357601002e-15`. This verifies the explicit bounded-range
case without treating the production Welch helper as its own oracle.

Three additional synthetic cases remain incorrect:

1. **An unspecified-end finite derived baseline silently becomes its first
   window.** With `baseline_policy="fixed_range_mean"`, the production loader
   present, no raw `baseline_capture_id`, no explicit end, and 1,024 baseline
   samples followed by EOF, the cached and emitted baseline window count stays
   **256** both before and after EOF. The fixture changes amplitude after the
   first 256 samples, so the omitted data materially changes the mean.
   In `backend/visualization/transforms/delta.py`,
   `_finalize_streaming_fixed_baseline()` treats
   `end_s is None and acc.total_samples >= window_samples` as range completion.
   A finite derived source must complete the intended baseline at EOF when no
   end is selected; do not relabel its first window as the full-range mean.
   For an unbounded source, require a truthful bounded policy or waiting/status
   behavior rather than silently choosing an arbitrary first-window baseline.
2. **Completely empty baseline EOF produces no spectral insufficiency.** Feed
   target B, send EOF for A without any A data, then continue B: both
   `mark_slot_ended("slotA")` and subsequent processing return no output frames.
   `mark_slot_ended()` only finalizes an existing accumulator;
   `_validate_rates_and_mode()` returns early when A has never supplied a frame.
   Handle terminal absence explicitly and publish `insufficient_data` through
   the appropriate output/status path without fabricating A coordinates. The
   new short-input fixture is not evidence for a truly empty input. Preserve
   residual terminal invalidity as well as spectral/relational clearing.
3. **Stored baselines form a Welch window across a known capture gap.** The real
   capture loader receives two 32-sample runs, sequences 0–31 and 2560–2591,
   with matching elapsed-time separation. A 64-sample window cannot fit in
   either run, yet the loader returns a 64-sample spectrum. Resetting only the
   rolling window at that discontinuity produces no valid spectrum, as expected.
   `_stream_capture_range_baseline()` in `delta_baseline.py` feeds rows into
   `acc.push()` without applying coordinate continuity checks. Honor the same
   established sample/time discontinuity contract on stored and streamed
   baseline paths, keep the running mean of valid contiguous windows, and
   report honest gap/insufficient status when no valid window exists. Do not
   bridge unrelated samples to manufacture a valid baseline. This is the F27
   baseline path; it does not reopen the resolved F28 paired-stream correction.

**Required evidence:** production-path tests for all three cases, including
finite derived EOF with omitted end and changing data, truly zero-row EOF,
and stored/derived gaps with no full contiguous window. Check complete-range
coordinates and independent numerical means, statuses/nulls, cache behavior,
bounded state, and isolated storage. Retain the explicit-end 64 s and service
subtraction regressions. Do not change `fixed_range_mean` to mean first-window
normalization or weaken the baseline contract to make the tests pass.

### C24-B / F33 — establish the full browser regression gate

The fresh sequential `npm run e2e` returned **exit 1: 9 passed / 1 failed**.
`e2e/visualization.spec.ts:163` waited 12,000 ms for `Alpha (8–13 Hz)` but received:

```text
TP9/AF7/AF8/TP10 (first: TP9) (warming_up) · Centroid: — · Peak: — · Entropy: —Bands unavailable (flat / warming up / gapped).
```

The assertion log alternates warming-up and gapped states. The single isolated
rerun of `Visualization workspace opens plugins` passed (**1 passed, 12.2 s**)
without any source or test changes. That pass narrows the conditions but does
not erase the full-run failure or establish its cause.

Investigate the actual PSD readiness, sample/epoch/drop state, lease lifecycle,
and test isolation as applicable; record evidence rather than assuming a timeout
or product cause. Preserve the failing output. Correct any demonstrated issue
within approved software scope and obtain a fresh passing full E2E run after
corrections. Do not remove the assertion or inflate a timeout/relax thresholds
without a measured cause and justified requirement.

### Fresh verification receipt

All requested stages ran **sequentially** using Node **v24.21.0**, with
`UV_NO_SYNC=1 UV_OFFLINE=1`; no installation or upgrades were performed.

| Command / check | Current-turn result |
| --- | --- |
| Unmodified Cycle 023 `probe-followups.py` | Exit 0: complete 64 s accumulation, +10 s gap behavior, FIFO EOF order, derived 128/128 acceptance, and zero leases. |
| Unmodified Cycle 023 `probe-delta.py` | Exit 0: bounded independent/one-sided state, late-coordinate handling, and original terminal-pressure probe. |
| `npm run check:all` | Exit 0: Ruff 101 files; Pyright 0 errors/warnings; Prettier, ESLint, TypeScript pass. Pytest **212 passed / 4 skipped / 0 warnings**; Python coverage **89.12%** (6427 statements, 699 missed). Frontend **43 files / 207 tests**, **86.18% statements**, 88.59% lines, 75.77% branches. The aggregate statement gates exceed 80%; branch coverage does not. |
| `npm run build` | Exit 0, 458 ms. Main, Butterchurn descriptor/engine/presets, and Dual Delta remain separate chunks; existing large-chunk warning remains. |
| Focused Python: `test_delta_and_sync.py`, `test_c22_phase5_remediations.py`, `test_c23_phase5_remediations.py`, `--no-cov -v` | **14 passed**, exit 0. |
| Focused frontend: `dual-delta.test.ts`, `dual-delta-f30.test.ts`, `spectrogram-gl.test.ts` | **3 files / 10 tests passed**, exit 0. |
| Full `npm run e2e` | **9 passed / 1 failed**, exit 1; F33 above. |
| Synthetic baseline edge probe | Exit 0; observed all three remaining F27 failures above. Its JSON is an observation report, not a passing product acceptance assertion. |
| Synthetic service numerical oracle | Exit 0; maximum PSD error `7.105427357601002e-15`. |
| One isolated workspace E2E recheck | **1 passed**, exit 0; does not replace the required full-run gate. |
| Production visualization boundaries | 59 TS/TSX files; **0 TypeScript AnyKeyword, 0 direct fetch, 0 new WebSocket, 0 forbidden product naming**. |

**Diagnostics:** nonfatal jsdom canvas-context notices and the build size warning
remain. The intentionally injected `Phase4PaneFaultProbe` appears in the full
browser run; completed scenarios enforce their expected-error filters. The
failed workspace case did not reach its final console/page-error assertions,
so this review does **not** claim zero unexpected browser errors for the entire
full suite. Both browser logs have **0 EPIPE, 0 ECONNRESET, and 0 Python
tracebacks**; normal teardown and the NO_COLOR/FORCE_COLOR notice are separate
from the browser assertion failure.

**Evidence directory:**
`/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-cycle024-giv4uuh0/`.
It contains `baseline.json`, the two original probe outputs, `check-all.log`,
`build.log`, focused-suite logs, `e2e.log`, `e2e-isolated-workspace.log`,
`probe-baseline-edges.py` / `baseline-edges.json`,
`probe-service-numerics.py` / `service-numerics.json`, and preservation/boundary/
bundle receipts. Original Cycle 023 scripts ran from
`/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-cycle023-aa6fdmb1/`.
The older `probe-derived-baseline.py` references removed `_range_accum_a` and
was not represented as a passing current probe; its explicit-end case is covered
by the new permanent tests, with current-interface EOF edges checked above.

### Preservation, limits, and sources checked

Before this append, all **575** baseline source/test/doc/manifest hashes match,
including Antigravity's response file. Feedback SHA-256 before append:
`6caf10b3447aacf98881932b157b9b531661d954a9137aa4e04089f34c1bb553`.
The current database SHA-256 stayed
`d9a3cf3a6c97dab3d431b5e84da63596d95554a7d59656cbe2d9e832cbbcf73c`
(size 2,199,552; original mtime retained). This is the current review baseline,
not an older author's receipt. Package/uv manifests match HEAD and their initial
hashes; the Git index is unchanged. Synthetic capture roots are under disposable
temporary databases, `recordings/cap-blink-ok` remains absent, and no personal
recording was read, copied, or written by these diagnostics. Existing unrelated
working-tree changes are preserved. Final prefix/hash checks are recorded in
`postappend-preservation.json` after this entry is written.

Sources checked: MuseBoard `AGENTS.md` and required guidance;
`DESIGN-REVIEW-FEEDBACK.md` Cycle 023; Antigravity's
`2026-12-08T14:29:45-06:00` response; current implementation plan, master contract,
and STATUS; production `delta.py`, `delta_baseline.py`, `worker_pool.py`,
`leases.py`, Welch processing, and relevant Plugin 06/residual/spectrogram paths;
focused Python/frontend tests, browser tests, generated bundles, and fresh
outside-repo probe outputs. Superpowers `verification-before-completion` was
loaded and applied. No new hardware trial or production service/database
migration was attempted. N13/N14/N17 remain open; software regression checks
cannot substitute for the pending original Phase 6 live criterion.

### Next Antigravity handoff

```text
Continue MuseBoard Phase 5/6 software remediation in /Users/joshc/develop/museboard.
Read AGENTS.md and the standing instructions plus Cycle 024 at
2026-12-08T16:24:58-06:00 in docs/visualize-discussion/DESIGN-REVIEW-FEEDBACK.md,
your latest response, IMPLEMENTATION-PLAN.md,
SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md, and docs/STATUS.md.

Open items: F27 / C24-A (high, blocking) and F33 / C24-B (blocking full-browser
verification gap). F28, F29, F31 are now resolved; preserve F26/F30/F32 and all
accepted Phases 0–4 / F01–F25, UD-01a and UD-02.

C24-A: complete an unspecified-end finite derived fixed_range_mean baseline at
EOF rather than freezing its first window; emit explicit insufficient_data for
truly empty baseline EOF without fabricated coordinates; prevent stored and
streamed baseline Welch windows from bridging known sequence/time gaps. Preserve
O(window_samples) state, valid-window running means, canonical cache behavior,
complete selected-range coordinates, and production off-loop service wiring.
Add production-path regressions for all three synthetic failures and retain
the 64 s / 16,384-sample and independent service numerical subtraction checks.
See the exact observations and scratch scripts in Cycle 024's evidence folder.

C24-B: retain the full E2E failure (workspace Alpha readiness assertion at
visualization.spec.ts:163, warming_up/gapped; 9 passed/1 failed) and the isolated
passing rerun as distinct results. Diagnose its cause using actual readiness,
stream/epoch/drop/lease/test-isolation evidence. Fix any demonstrated issue and
obtain a fresh passing full suite; do not silently remove assertions or inflate
timeouts to hide the failure. Correct status/acceptance wording honestly.

Run the applicable current-interface probes, check:all, build, focused Phase 5
Python/frontend tests, and full e2e sequentially under Node 24.21.0 with
UV_NO_SYNC=1 UV_OFFLINE=1. Report coverage, warnings, expected injected faults,
unexpected browser errors, and server diagnostics separately. Use isolated DBs
and capture roots, preserve personal recordings and manifests, and do not edit
DESIGN-REVIEW-FEEDBACK.md. Do not access hardware, run a new live trial, change
production services/dependencies, commit, or push. Keep the original Phase 6
live acceptance criterion unchecked with the honest trial receipts and
N13/N14/N17 caveats; this handoff adds no live-operation authorization.

Append a timestamped per-ID response to ANTIGRAVITY-DESIGN-RESPONSES.md with
changed paths, actual checks, residual gaps, and evidence locations. End with a
copyable prompt requesting independent Codex Cycle 025 verification, directing
Codex to read Cycle 024 and your exact new response, inspect the actual changes,
rerun the proving checks, append its feedback, and return the next handoff.
```


## 2026-12-08T16:53:24-06:00 — Cycle 025 — Independent Phase 5/6 verification (F27 / C24-A and F33 / C24-B)

**Decision:** `changes_requested`. **F27 is resolved. F33 is partially resolved
and remains blocking. Phase 5 is not yet accepted. Phase 6 remains
`partially_verified`, with its original live criterion unchecked.**

The earlier workspace PSD-readiness assertion now passes in the fresh full
browser run, and the replay pacing correction has independent causal evidence.
However, this cycle's full E2E result is again **9 passed / 1 failed**, at a
**different assertion**: the Phase 5 producer-close / consumer-survival check.
A single isolated rerun of that Phase 5 test passed with tracing enabled. It
cannot replace the failed full-suite gate or establish this new failure's cause.

**User clarification about the failed test:** Antigravity's sentence preserving
Cycle 024's `9 passed / 1 failed` and its isolated rerun describes historical
pre-fix evidence; it is not a current passing gate. Both that history and the
new failure below remain recorded. The next handoff explicitly requires
addressing the current failed assertion, rather than merely returning another
verification prompt or treating an isolated pass as resolution.

**Apply:** append only this review. **Verify:** inspect current production code,
rerun the requested commands sequentially, then perform bounded synthetic
outside-repo diagnostics and one isolated browser investigation. **Undo:** remove
only this new section if requested. **Change class:** reversible documentation
and isolated verification. No application-code edits, dependency installation or
upgrades, hardware access, new live trial, production service changes, commit,
or push were performed. The already approved software-remediation scope remains
in effect; this review adds no live-operation authorization.

### Dispositions and preserved decisions

| ID / scope | Disposition | Independent evidence / qualification |
| --- | --- | --- |
| F27 / C24-A | `resolved` | Omitted-end derived baseline waits for EOF and includes all 1,024 samples; empty EOF publishes all three ended/insufficient statuses without data coordinates; stored/streamed gap handling rejects bridged windows; bounded state, 64 s accumulation, canonical cache wiring, and service numerical subtraction are retained. |
| F33 / C24-B | `partially_resolved` — medium, blocking verification gap | Old PSD readiness failure passes in the current full run; signal-duration pacing is verified. Full E2E fails the separate producer-close/consumer-survival assertion at `e2e/visualization-phase5.spec.ts:227`. Root cause is undetermined. C25-A below. |
| F26, F28, F29, F30, F31, F32 | Prior `resolved` dispositions preserved | Inspected fixes and focused regressions pass. The unsuccessful full-suite consumer-survival observation is explicitly tracked under F33; this review does not claim that all F30 browser behavior is newly proved under full-suite conditions. F31's restored unchecked live criterion remains intact. |
| F01–F25 / Phases 0–4 | Prior resolved / accepted dispositions preserved | Full check/build, the workspace case, and the Phase 4 fault-isolation browser case pass. No unrelated implementation is rewritten; preset persistence, source/clock independence, context lifecycle, and lazy chunks remain protected. |
| UD-01a / UD-02 | Binding and preserved | No custom processing/seed controls added; same-capture overlap synchronization, cross-capture independent origins, uniform rate, derived lineage, and input traceability contracts remain in scope. |
| Phase 6 live acceptance / N13, N14, N17 | Pending; no new hardware evidence | Original four-pane active-WebGL2 criterion stays `[ ]`; partial trial, unavailable WebGL2, later failed-run receipt, and undetermined cause remain disclosed. |

### F27 / C24-A — verified resolution

- In `delta.py`, `_finalize_streaming_fixed_baseline()` no longer completes an
  unspecified-end baseline upon reaching its first Welch window. The unchanged
  Cycle 024 edge probe observes **no cache before EOF**, **1,024 samples after
  EOF**, and **1,024 samples in the emitted baseline coordinate**. An additional
  independent FFT check over the changing-amplitude fixture uses the actual
  default **256-sample window / 32-sample hop / 25 windows**, and measures maximum
  baseline error **`1.7053025658242404e-13`**, below `1e-12`. Coordinates are 0–1023
  and the streaming accumulator is released after finalization.
- `mark_slot_ended()` sets terminal insufficiency when baseline A has no samples;
  `BoundedProcessorRunner` emits `StatusEnvelope(slotState="ended",
  reason="insufficient_data")` for **waveform_residual, signed_spectral_delta,
  and relational_metrics**. The permanent test passes, and an independent
  EOF-before-any-data runner probe observes exactly those output IDs, no data
  envelope, and therefore no fabricated `inputWindowA`. The old processor-only
  edge probe still prints empty frame dictionaries for this case: those are
  expected because terminal validity is now published by the runner as status,
  not as invented numerical frames.
- `StreamingWelchMeanAccumulator.push()` detects sequence holes and elapsed-time
  jumps, flushing the sliding window while retaining sums of valid contiguous
  windows. The stored two-32-sample-runs fixture returns **None**, rather than
  manufacturing a 64-sample spectrum. Permanent tests verify insufficient
  spectral status. Additional sequence-only and elapsed-only gap probes each
  produce **two valid windows**, with only **64 retained samples**, across two
  separate valid runs. Explicit streamed discontinuity flags also clear the
  baseline window through `_append_range_baseline_sample()`.
- Inspection confirms bounded ring/spectral-sum state and a 64-entry canonical
  LRU loader, with the loader called through the off-loop processor path. The
  unchanged 64 s probe includes all **16,384 samples**, ending at **16,383**.
  The unchanged service-level independent FFT oracle again measures maximum
  emitted subtraction error **`7.105427357601002e-15`** on a real isolated
  `VisualizationService` selected-range fixture.

### F33 — pacing correction verified; different full-suite failure remains

**C24-B positive evidence:** `CaptureReplayInstance._pace_frame()` now enforces
`max(elapsed_delta, sample_count / 256 Hz) / effective_speed` for independent
replay, preserves longer elapsed gaps, and replaces grouped catch-up `sleep(0)`
with the existing interruptible minimum wait. E2E files and Playwright config
are unchanged from HEAD; no assertion was removed and no timeout increased.

A synthetic comparison joins actual replay pacing to `BoundedProcessorRunner`
and the real Welch processor with controlled 40 ms worker latency, processing
sixteen 32-sample batches. The elapsed-only negative control produces **3
processor drops**, **0 valid PSD frames**, and `viz_queue_drop` resets. Current
production pacing produces **0 drops**, **9 valid PSD frames**, and no reset.
This substantiates the independent replay burst mechanism; it is not a universal
latency guarantee for every GPU, playback group, or workload.

The formerly failing workspace Alpha-readiness case passes in the full run
(**7.4 s**). The newly failing case is:

```text
e2e/visualization-phase5.spec.ts:54:1
Phase 5 Dual Delta (Plugin 06) renders all 5 delivery slots and feeds ...

Error: expect(received).toBe(expected) // Object.is equality
Expected: true
Received: false
Call Log:
- Timeout 10000ms exceeded while waiting on the predicate
at e2e/visualization-phase5.spec.ts:227:6
```

After closing the Dual Delta producer and returning to Spectrogram, the test
polls `/api/visualization/sources` for an active `dual_delta` transform while
consumer panes should still own their derived resources. That poll remains
false. The preceding `State: ready/valid` assertion passes, but the saved page
snapshot also reports **stale input**, **unbound**, and **Columns: 19**; cached
rendered status is not proof of continued delivery. The selected-source control
appears as Live EEG (inactive) in that snapshot; the runtime source model and
actual ownership need inspection before attributing the cause to a particular
module. This is a failed observable outcome, not proof of which layer failed.

One isolated run with `--trace on` passes (**1 passed, 21.8 s**, test 16.3 s).
Preserve that narrow pass, Antigravity's reported earlier 10/10 pass, Cycle 024's
older PSD failure, and this cycle's different full-run failure as distinct
observations. No further blind retries or source changes were made by Codex.

**C25-A / F33 — required next correction and evidence:**

1. Reproduce/instrument the producer-close transition under full-suite
   conditions. Capture actual consumer selections/models, original and
   pane-owned transform/output IDs, lease acquisitions/releases, catalogue
   snapshots, dependency graph, cancellation/disposal order, and post-close
   delivery sequences. Separate a browser/test race from a real ownership or
   catalogue/reconciliation defect using evidence.
2. Inspect the seam among `useVisualizationPane.ts` binding keys,
   `pane-sync.ts`, `pane-derived-sync.ts`, catalogue refresh, binder disposal,
   and backend lease ref-counting. These are investigation locations, not an
   established root cause. Preserve pane-owned reconstruction: consumers may
   legitimately use new transform IDs rather than the producer's original ID.
3. Fix the demonstrated cause within approved software scope and add a
   deterministic regression for the failing ordering. Verify that surviving
   consumers actually receive advancing frames, not just cached ready text;
   close the final consumer and confirm zero resources. Do not remove this
   consumer-survival requirement, mask source loss with a stale display,
   inflate timeouts without measured justification, or special-case fixtures.
4. Obtain a fresh sequential **full** `npm run e2e` pass after corrections,
   alongside the applicable focused and portable gates. An isolated pass does
   not resolve F33. Preserve failed artifacts and report exact assertions.

### C25-B — nonblocking documentation reconciliation

The documents still contain stale checkpoints: the implementation plan header
awaits Cycle 022 and Key Assumption 2 says all Phase 5–6 items are unchecked,
while its Phase 5 rows are checked; the detailed status and master/STATUS await
Cycle 024. Reconcile these statements with Cycle 025: **F27 resolved, F33 still
blocking full software acceptance, Phase 6 live acceptance pending**. Preserve
historic receipts and the original unchecked live gate. This editorial follow-up
does not introduce a new product blocker or reopen resolved design decisions.

### Fresh sequential command receipt

Environment: Node **v24.21.0**, Python **3.12.12**,
`UV_NO_SYNC=1 UV_OFFLINE=1`. Full commands and exits are in `run-results.json`.

| Requested check | Current result |
| --- | --- |
| Cycle 024 `probe-baseline-edges.py` | Exit 0; full 1,024-sample EOF completion and stored-gap rejection corrected; runner status checked separately as above. |
| Cycle 024 `probe-service-numerics.py` | Exit 0; service subtraction error `7.105427357601002e-15`. |
| Cycle 023 `probe-followups.py` | Exit 0; 64 s accumulation, explicit clock gap, terminal ordering, derived-rate acceptance, and zero final leases. |
| Cycle 023 `probe-delta.py` | Exit 0; bounded independent/one-sided state and original ordering/terminal probes. |
| `npm run check:all` | Exit 0: Ruff 102 files, lint/format/types pass; Pyright 0 errors/warnings; pytest **216 passed / 4 skipped / 0 warnings**, coverage **89.26%** (6460 statements, 694 missed); frontend **43 files / 207 tests**, **86.18% statements**, 88.59% lines, 75.77% branches. Statement coverage exceeds 80%; branch coverage does not. |
| `npm run build` | Exit 0; 481 ms; separate main, Butterchurn descriptor/engine/presets, and Dual Delta chunks retained. Existing >500 kB warning remains. |
| Focused Python: `test_delta_and_sync.py`, `test_c22_phase5_remediations.py`, `test_c23_phase5_remediations.py`, `test_c24_phase5_remediations.py`, `--no-cov -v` | **18 passed**, exit 0, 4.01 s. |
| Focused frontend: `dual-delta.test.ts`, `dual-delta-f30.test.ts`, `spectrogram-gl.test.ts` | **3 files / 10 passed**, exit 0, 1.33 s. |
| Full `npm run e2e` | **Exit 1: 9 passed / 1 failed**, 1.6 min; current failure at Phase 5 line 227, not the earlier PSD line 163. |
| Additional synthetic FFT/terminal/gap/pacing probe | Final exit 0; numerical and negative-control observations above. |
| One isolated Phase 5 E2E run with trace | **Exit 0: 1 passed**, 21.8 s; does not replace the full gate. |
| Visualization boundary AST/source scan | 60 non-test TS/TSX/declaration files; **0 AnyKeyword, 0 direct fetch/new WebSocket, 0 forbidden product names**. |
| Integrity and `git diff --check` | Source baseline and protected storage unchanged before append; whitespace check exit 0. |

**Warnings and error accounting:** full browser output has **2 `write EPIPE`**
and **2 `read ECONNRESET`** server-side proxy diagnostics, **0 Python tracebacks**,
and the expected injected `Phase4PaneFaultProbe` error. The isolated run has none
of those socket/traceback diagnostics. Completed tests enforce their browser
error expectations, and the isolated Phase 5 case reaches its zero-error
assertions. The failed full-run Phase 5 case does **not** reach its final browser
console/page-error assertions; do not claim zero unexpected browser errors for
that incomplete scenario. jsdom canvas-context notices, the build size warning,
and the NO_COLOR/FORCE_COLOR notice remain separate from the failed assertion.
Four explicitly skipped physical-validation tests remain skips, not hardware
acceptance.

The extra outside-repo diagnostic initially failed due to reviewer harness
setup: the FFT oracle used hop 128 against production default hop 32; the pacing
fixture lacked capture metadata; and the comparison reused one asyncio Event
across separate event loops. Each error was inspected and corrected without
application edits. All three initial error logs are retained; only the final
successful diagnostic supports the numerical/causal claims above. The requested
four original probe scripts were run unmodified and their hashes are unchanged.

### Evidence, preservation, and scope limits

**Current evidence directory:**
`/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-cycle025-0ju3as1z/`.
It contains command logs and `run-results.json`, `full-e2e-error-context.md`,
`e2e-isolated-phase5.log` and its synthetic browser `trace.zip`,
`probe-c25-verification.py` / `.log`, the initial diagnostic-setup error logs,
`boundaries-and-bundles.json`, `browser-diagnostics.json`, and preservation
receipts. Cycle 023/024 source probes remain at the paths recorded in Cycle 024.

Before this append, **all 580** baseline source/test/doc/config/manifest hashes
match, including Antigravity's response and E2E files. Feedback preappend SHA-256:
`8b9f413ebc387c2279377e06a3aa05eb477b0d8e7ffd846c2bd0a8229ff433af`.
Database SHA-256 remains
`d9a3cf3a6c97dab3d431b5e84da63596d95554a7d59656cbe2d9e832cbbcf73c`
(size 2,199,552; original mtime retained). All **56** personal recording-file
size/mtime records are unchanged; their signal contents were not read or copied.
Manifests match HEAD and their initial hashes, Git index is unchanged, and
`recordings/cap-blink-ok` remains absent. Synthetic tests/probes use disposable
DB/capture roots; unrelated work is preserved. After append,
`postappend-preservation.json` records prefix preservation and the same checks.

Sources checked: MuseBoard `AGENTS.md`, application standards/process and
validation guidance; Cycle 024 and Antigravity's `2026-12-08T16:40:00-06:00`
response; current plan, master contract and STATUS; production `delta.py`,
`delta_baseline.py`, `worker_pool.py`, `sources.py`, Welch processing, lease and
frontend binding/derived-ownership/catalogue paths; permanent C22–C24 regressions,
original probes, generated bundles, and fresh full/isolated browser evidence.
Superpowers verification-before-completion was freshly loaded and applied.
No live hardware, production service, or personal recording investigation was
performed. N13/N14/N17 and the original Phase 6 live criterion remain open.

### Next Antigravity handoff

```text
Continue MuseBoard Phase 5/6 software remediation in /Users/joshc/develop/museboard.
Read AGENTS.md and Cycle 025 at 2026-12-08T16:53:24-06:00 in
 docs/visualize-discussion/DESIGN-REVIEW-FEEDBACK.md (including C25-A and C25-B),
your latest response, IMPLEMENTATION-PLAN.md,
SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md, and docs/STATUS.md.

F27 / C24-A is now resolved. Preserve its full finite-EOF mean, empty-EOF status,
gap-safe bounded accumulator, cache, and off-loop numerical regressions.
F33 remains partially resolved and blocking: the old PSD workspace case passed,
but Codex's fresh full E2E run was 9 passed / 1 failed at
 e2e/visualization-phase5.spec.ts:227 (producer closed; API poll found no surviving
 dual_delta transform while consumers remained). One isolated traced rerun passed;
it does not resolve the failed full gate. Read the exact saved error context and
logs in the Cycle 025 evidence directory. Address this failed test explicitly.

C25-A: diagnose actual consumer source/ownership and catalogue/reconciliation
state across producer close under full-suite conditions; capture lease/output
IDs, dependency graph and disposal/cancellation ordering. Do not assume a cause
from a timeout. Fix the demonstrated cause, add a deterministic regression, prove
continued fresh consumer delivery and final zero-resource cleanup, then obtain
a fresh passing full E2E gate. Preserve legitimate consumer-owned graph clones;
do not require the original producer ID to survive, remove assertions, mask
lost sources with stale displays, or inflate timeouts without measured evidence.
Retain the verified pacing correction: Codex's controlled old/new comparison had
3 drops/0 valid PSD frames versus 0 drops/9 valid frames.

C25-B: reconcile stale plan/master/STATUS checkpoint wording with Cycle 025:
F27 resolved, F33 still blocking Phase 5 acceptance, Phase 6 live gate pending.
Preserve all resolved F01–F32, accepted Phases 0–4, UD-01a/UD-02, original live
criterion and honest trial/failed-run receipts, personal recordings and manifests.

Run applicable probes, npm run check:all, npm run build, focused Phase 5 Python
and frontend suites, and full npm run e2e sequentially with Node 24.21.0 and
UV_NO_SYNC=1 UV_OFFLINE=1. Report every failed assertion, coverage, warnings,
expected injected faults, unexpected browser errors and server diagnostics
separately. Keep full versus isolated runs distinct. Use isolated DB/capture
roots. Do not edit DESIGN-REVIEW-FEEDBACK.md, access hardware, run another live
trial, change production services or dependencies, commit, or push.

Append a timestamped per-ID response to ANTIGRAVITY-DESIGN-RESPONSES.md with
changed paths, cause/evidence, actual checks, and remaining gaps. End with a
copyable prompt for independent Codex Cycle 026 verification referencing
Cycle 025 and your exact new response, asking Codex to inspect actual changes,
rerun proving checks, append feedback, and return the next handoff. Do not claim
Phase 5 accepted or Phase 6 complete on either AI's unverified assertion.
```


## 2026-12-08T22:21:15-06:00 — Cycle 026 — Independent F33 verification and corrected implementer handoff

**Decision:** `changes_requested`. **F33:** `partially_resolved`, still blocking
Phase 5 software acceptance. **C25-B:** resolved. **Phase 6:**
`partially_verified`; original live acceptance remains unchecked.

**Role/handoff correction:** The user reported that reviewer instructions had
been pasted into Antigravity's implementer session. Antigravity correctly refused
to impersonate Codex or edit this file. Codex has now performed Cycle 026 here;
this entry is the actual independent review, rather than another request for
the user to initiate it. The final handoff below is **for Antigravity to implement
Cycle 026 corrections**. Its eventual return prompt must be labeled **FOR CODEX
— paste into the Codex chat**, requesting Cycle 027. Author-side checks and an
independent Codex acceptance remain distinct. Neither author nor reviewer
acceptance authorizes a new hardware trial or production operation.

**Apply:** append this section only. **Verify:** actual code inspection, fresh
sequential probes/checks/build/focused suites/full E2E, followed by outside-repo
production-function diagnostics. **Undo:** remove only this new section if
requested. **Change class:** reversible documentation and isolated verification.
No application code, author response, manifests, hardware, production services,
commits, or pushes were changed by this review.

### Dispositions

| Item | Disposition | Current evidence |
| --- | --- | --- |
| F33 / C25-A | `partially_resolved` — blocking | Initial producer-close survival now passes its deterministic test and the full browser suite. Retained ownership is not carried consistently through clock planning and later rebinding: valid owned consumers can be unbound by a later reconciliation, or keep a transform wired to the old replay after requesting a replacement. C26-A below. |
| F33 fresh-delivery evidence | Incomplete | The browser assertion accepts an unchanged capped `Columns: 160` value. It does not prove continued post-close delivery at capacity. C26-B below. |
| C25-B | `resolved` | Plan header, assumptions, detailed status, master header, and STATUS now agree on F01–F32 resolved, F33 awaiting this independent review, and Phase 6 live acceptance pending. No claim of independent acceptance was substituted. |
| F01–F32 / accepted Phases 0–4 | Prior resolved / accepted dispositions preserved | Fresh suites and original numerical, EOF, gap, rate, ordering, resource and rendering regressions pass. The remaining defect is the new detached-producer ownership path under F33. |
| UD-01a / UD-02 | Binding; preserved requirements | Retained-source edits must continue honoring source identity, same-capture synchronization, independent cross-capture origins, uniform rate, and traceability. Do not weaken these rules to accommodate a missing original producer. |
| Phase 6 live gate / N13, N14, N17 | Pending | Original four-pane active-WebGL2 live criterion remains `[ ]`; partial trial, unavailable WebGL2, later failed run and undetermined cause remain disclosed. No new hardware evidence was obtained. |

### C26-A / F33 — retain usable source graphs, not only an existing output key

**What is fixed:** `OwnedDerivedLease` snapshots output/capture/dependency
information; source lookup and `derivedReady` can retain the owned clone when
the original output disappears; the source selector preserves the derived
selection. The current full E2E producer-close case passes after an explicit
inventory refresh. That is real progress over Cycle 025's failed assertion.

**Remaining production-path failures:**

1. `pane-clock-policy.ts` still resolves the pane's original `derived:tx:producer`
   reference from inventory or `pane.logicalTransformGraph`, without the retained
   owned graph used by `pane-derived-sync.ts`. `usePaneTraceabilityState()` and
   `syncPaneBindings()` invoke that clock planner with the original reference.
   For a valid two-slot time-series consumer, the diagnostic sees the original
   graph as compatible before closure, then `unmappable_upstream_timing` after
   closure **despite an active owned clone and replay descriptors remaining in
   inventory**. Calling the real `syncPaneBindings()` on this state records:

   ```json
   {
     "errors": ["unmappable_upstream_timing"],
     "replayReleases": ["pb-active"],
     "derivedReleases": ["L1"],
     "remainingOwnedNodes": [],
     "bindingReconciles": [[]]
   }
   ```

   A later settings/channel/config reconciliation can therefore destroy the
   previously surviving consumer. Avoiding one immediate `derivedReady` change
   does not make later reconciliations safe. Timing and traceability must use
   the same retained logical source graph as binding/ownership; do not suppress
   legitimate incompatibility checks or invent clock metadata.
2. In `pane-derived-sync.ts`, `reconstructDerivedNode()` immediately returns the
   committed output when the original key is absent. It does not compare/remap
   the newly requested capture bindings. The same production-function probe
   first creates `tx:owned-1` using `replay:consumer-window-1`, then requests
   `replay:consumer-window-2` after producer closure. It returns `tx:owned-1`
   again with **one total create**, still wired to window-1. The replacement
   binding is ignored. Current replay helpers legitimately replace a replay
   when bounds/offset/group identity change; retaining a transform connected to
   the old reader makes the pane's controls and selected data disagree.

The diagnostic executes actual production TypeScript functions (transpiled
outside the repo) with a synthetic transform graph, API/replay spies, and real
clock planning/reconciliation. It is not hardware or full mounted-browser proof;
its value is the deterministic observed ownership/rewiring error. It also
verifies final explicit teardown of the owned lease. The committed unit test
covers only unchanged single-slot reuse and helper-level final teardown, so it
does not exercise these later-edit or two-slot clock failures.

**Required correction:** resolve retained source identity/graph information
consistently through clock planning, traceability, and reconstruction after the
original producer disappears. Reuse an owned graph only when its effective
upstream bindings still match. On a real capture-clock replacement, reconstruct
against the new bindings while preserving transform parameters, projections,
output IDs, user-selected windows and transactional ownership. Keep no-change
reuse, nested dependencies, sibling isolation, cancellation/adoption safety,
and final zero-resource cleanup intact. Do not keep stale transforms or weaken
UD-02 validation merely to avoid unbinding. Check save/reopen of the retained
logical source as part of preserving the existing experiment contract.

**Required evidence:** production-path regressions for a two-slot consumer
(including Butterchurn) after producer closure plus inventory refresh and a
subsequent settings/channel edit; and detached-source replay replacement with
changed window/group/offset identity. Assert correct clock lineage, new
upstream bindings, fresh frames/coordinates, sibling continuity, and cleanup.
Include a nested derived graph so retained dependencies are genuinely usable.

### C26-B / F33 — make continued-delivery evidence valid at the history limit

At `e2e/visualization-phase5.spec.ts:239`, the predicate is:

```typescript
return cols > beforeCols || cols >= 160;
```

`Spectrogram.rawColumns` is capped at 160. With `beforeCols = 160` and
`cols = 160`, the predicate immediately returns true even if no subsequent frame
arrives. It therefore cannot establish the claimed fresh delivery at capacity.
Replace that fallback with an observable post-close frame/sequence/ingest
advance that remains meaningful after the history fills. The observation must
belong to the surviving consumer's actual delivery path. A frozen stream must
fail this assertion; a running stream at the cap must pass. Preserve explicit
post-close inventory refresh, resource-survival assertions, and final cleanup;
do not inflate timeouts or introduce a test-only fake data counter.

### Fresh verification receipt

All requested primary stages ran sequentially under Node **v24.21.0** with
`UV_NO_SYNC=1 UV_OFFLINE=1`; no installation or upgrades were performed.

| Command / check | Fresh result |
| --- | --- |
| Cycle 024 baseline edge and service numerical probes | Both exit 0. Finite derived EOF includes all 1,024 samples; stored gap returns no false spectrum; real service FFT subtraction error `7.105427357601002e-15`. Empty EOF runner status remains separately covered. |
| Cycle 023 follow-up and delta probes | Both exit 0; 64 s / 16,384 samples, gap propagation, bounded state, terminal ordering, correct derived rates and zero leases retained. |
| Cycle 025 numerical/terminal/gap/pacing diagnostic | Exit 0. Default-hop derived baseline FFT error `1.7053025658242404e-13`; all-output empty EOF statuses; old pacing 3 drops / 0 valid PSD frames versus current pacing 0 drops / 9 valid frames. |
| `npm run check:all` | Exit 0; Ruff 102 files; Pyright 0 errors/warnings; format/lint/types pass. Python **216 passed / 4 skipped / 0 pytest warnings**, **89.26%** statement coverage (6460 statements, 694 missed). Frontend **44 files / 208 passed**, **86.25% statements**, 88.61% lines, 75.76% branches. Statement gates exceed 80%; branch coverage does not. |
| `npm run build` | Exit 0, 511 ms; separate Butterchurn descriptor/engine/presets and Dual Delta chunks retained. Existing >500 kB warning remains. |
| Focused Phase 5 Python, four C22–C24/delta files, `--no-cov -v` | **18 passed**, exit 0, 5.51 s. |
| Focused frontend, survival + Dual Delta/F30/Spectrogram files | **4 files / 11 passed**, exit 0, 2.61 s. |
| Full `npm run e2e` | **10 passed**, exit 0, 1.7 min. The earlier PSD readiness and producer-close cases both pass this time. This does not erase their historical failures or cover C26-A/B. |
| Additional owned-source production-function diagnostic | Exit 0 as an observation probe; reproduces the two contract failures above. It is not a passing acceptance test for the incorrect behavior. Final expanded diagnostic was run after the requested sequence completed. |
| Boundary scan | 60 non-test TS/TSX/declaration files; 0 AnyKeyword, 0 direct fetch/new WebSocket, 0 forbidden names. |

**Diagnostics:** full E2E reaches its browser error assertions and passes, with
one expected injected `Phase4PaneFaultProbe`. Separately, the server proxy logs
**0 `write EPIPE`**, **6 `read ECONNRESET`** diagnostic lines, and **0 Python
tracebacks**; these are not unexpected browser console/page errors. Existing
jsdom canvas-context, NO_COLOR/FORCE_COLOR, and large-bundle notices remain.
Four physical-validation tests remain explicitly skipped.

### Evidence and preservation

Evidence directory:
`/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-cycle026-zpzg5f9o/`.
See `run-results.json`, suite/probe logs, `probe-owned-rebind.cjs` / `.log`,
`capped-counter.txt`, `boundaries-and-bundles.json`, `browser-diagnostics.json`,
and preservation receipts. Original Cycle 023–025 probes remain at their
previously recorded paths and were not rewritten. No personal samples are
included in these diagnostic outputs.

Before append, all **579 non-metadata** baseline source/test/doc/config/manifest
files match. An ignored macOS metadata file, `docs/.DS_Store`, changed during
the review; it was not edited or restored by Codex. It is excluded explicitly
from source-preservation claims, with the original baseline kept intact.
Feedback preappend SHA-256:
`a035a5d1454d17434f43c22e76d561f7eb7c7899c9ab66534d1db376d31dd066`.
Database hash remains
`d9a3cf3a6c97dab3d431b5e84da63596d95554a7d59656cbe2d9e832cbbcf73c`
with size/mtime unchanged. All 56 personal recording-file size/mtime records
match; contents were not read/copied. Manifests match the Cycle 025 baseline;
Git index is unchanged; `recordings/cap-blink-ok` is absent. Postappend prefix
and preservation checks are saved in `postappend-preservation.json`.

Sources checked: current MuseBoard AGENTS/project standards, Cycle 025,
Antigravity's 17:28:40 response, current plan/master/STATUS, all changed ownership,
clock, binding, selector and regression-test paths, production replay helpers,
fresh logs and outside-repo diagnostics. Verification-before-completion was
freshly loaded and applied. No hardware, live trial, production service,
dependency, commit, or push operation was performed.

### FOR ANTIGRAVITY — implementation handoff for Cycle 026

```text
FOR ANTIGRAVITY — IMPLEMENTER. Codex has now performed Cycle 026 and appended
its actual review. This prompt is for your implementation session, not a request
to impersonate Codex or independently review your own work.

Work in /Users/joshc/develop/museboard. Read AGENTS.md and Cycle 026 at
2026-12-08T22:21:15-06:00 in docs/visualize-discussion/DESIGN-REVIEW-FEEDBACK.md,
your latest response, IMPLEMENTATION-PLAN.md,
SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md, and docs/STATUS.md.

Current result: the fresh full browser suite passes 10/10, and C25-B is resolved.
F33 remains partially resolved for C26-A/C26-B; Phase 5 is not yet accepted.
Do not repeat the already completed Cycle 025 patch or report historical failures
as new ones. Address the new concrete findings:

C26-A: make retained consumer-owned source graphs usable after producer closure
through clock planning, traceability and later reconciliation. Codex reproduced
an active owned two-slot consumer becoming unmappable_upstream_timing, releasing
its replay/transform and reconciling empty bindings on the next edit. It also
reproduced a new requested replay being ignored while the retained transform
stayed wired to the old replay. Use the exact production-function diagnostic
and observations in the Cycle 026 evidence folder. Preserve valid no-change
reuse, but remap/reconstruct on real upstream changes. Preserve selected windows,
parameters/projections/output IDs, UD-02 clock rules, nested dependencies,
transactional ownership, sibling isolation and final zero-resource cleanup.
Add production-path regressions for post-close two-slot/Butterchurn edits and
capture-clock replacement, including a nested graph. Check retained-source
save/reopen against the existing experiment contract.

C26-B: replace the browser test's `cols > beforeCols || cols >= 160` shortcut.
A frozen Columns:160 value must not count as fresh delivery. Prove a post-close
consumer frame/sequence/ingest advance even at the history cap, with a frozen
negative control. Keep explicit inventory refresh, survival and cleanup checks.
Do not weaken assertions, fabricate frames, or inflate timeouts.

Preserve resolved F01–F32, accepted Phases 0–4, UD-01a/UD-02, personal recordings,
manifests, and the original unchecked Phase 6 live criterion/N13/N14/N17 caveats.
Update plan/master/STATUS checkpoint wording honestly for this remediation.
Run applicable probes, check:all, build, focused Phase 5 Python/frontend suites,
and full e2e sequentially under Node 24.21.0 with UV_NO_SYNC=1 UV_OFFLINE=1.
Report actual failures, coverage/warnings, expected injected faults, unexpected
browser errors and server diagnostics separately. Use isolated DB/capture roots.

Do not edit DESIGN-REVIEW-FEEDBACK.md, access hardware, run a live trial, change
production services/dependencies, commit, or push. Append your timestamped
Cycle 026 per-ID response to ANTIGRAVITY-DESIGN-RESPONSES.md with changed paths,
actual evidence and remaining gaps; your checks are author verification.

End your response with a prompt labeled:
FOR CODEX — COPY THIS INTO THE CODEX CHAT, NOT ANTIGRAVITY.
That return prompt must request independent Cycle 027 verification, reference
Cycle 026 and your exact new response, ask Codex to inspect/retest, append its
feedback, and return the next Antigravity handoff. Do not self-close Codex findings.
```


## 2026-12-09T03:53:53-06:00 — Cycle 027 — Independent C26-A/C26-B verification (F33)

**Decision:** `changes_requested`. **F33 / C26-A:** `partially_resolved`;
remaining timing-policy defects block Phase 5 acceptance. **F33 / C26-B:**
`resolved`. **Phase 6:** `partially_verified`, original live gate still unchecked.

The requested fresh software suites, including **full E2E 10/10**, pass.
The prior retained-source failures are corrected in the tested production paths:
post-close two-slot compatibility, no-change reuse, replay replacement, nested
reconstruction, and logical graph Save/Reopen. An independent clock-policy
probe nevertheless reproduces a regression introduced by the new single-capture
derived overrides: first-branch display defaults overwrite the constraints of
other upstream branches, and explicit pane offset edits can be ignored.
Passing existing tests therefore does not establish complete UD-02 preservation.

**Apply:** append only this review. **Verify:** inspect current code/diffs,
run the requested portable/focused/browser commands sequentially, then execute
fresh outside-repo numerical and production-function diagnostics. **Undo:**
remove only this section if requested. **Change class:** reversible documentation
and isolated verification. No application code, author response, dependencies,
hardware, production services, commits, or pushes were modified by this review.

### Dispositions

| Item | Disposition | Evidence / remaining work |
| --- | --- | --- |
| F33 / C26-A retained-source ownership | `partially_resolved` overall | Two-slot post-close reconciliation and unknown-source negative control pass; unchanged owned graph reuses, new replay rewires, nested nodes rebuild/clean up, and detached logical graph round-trip passes. New branch-constraint and explicit-offset defects remain under C27-A/B. |
| F33 / C26-B delivery at capacity | `resolved` | The real ingest path increments `ingestedFrames` for valid PSD/signed-delta frames; rendering/status-only events do not increment it. Frozen 160/160 remains 160 frames, a new valid frame produces 161, and E2E now requires strict Frames advancement with unchanged 10 s timeout. No capped-column shortcut remains. Counter reset on renderer reset is explicit. |
| C25-B / checkpoint wording | `resolved` — preserved | Plan/master/STATUS consistently distinguish author remediation awaiting Cycle 027 from reviewer acceptance and retain the original unchecked Phase 6 live gate. |
| F01–F32 / historic accepted Phases 0–4 | Prior dispositions preserved as history | Fresh regressions pass and their fixes were not rewritten. Do not infer a blanket current zero-regression claim: the new derived timing policy violates previously binding UD-02 rules as documented below under F33. |
| UD-01a / UD-02 | Binding | Read-only processing disclosures remain; source/clock/selection rules must be restored for the new derived-policy path. No new controls or different interpretation of same-capture synchronization is authorized. |
| Phase 6 / N13, N14, N17 | Pending | Original four-pane active-WebGL2 live acceptance remains `[ ]`; partial/unavailable-WebGL2/later-failed-run receipts and undetermined cause remain honest. No new live trial was run. |

### Verified C26 progress and limits

- `pane-derived-leases.ts` separates transactional ownership primitives from
  reconstruction. `inputOrigins` and `remappedBindings` let detached
  reconstruction remap real capture bindings instead of retaining an old
  output blindly. No-change reuse and replaced-lease release pass.
- A fresh independent production-function probe confirms the original failure
  is corrected: two-slot retained graph is compatible, no-change produces one
  total creation, replay replacement produces a second transform wired to
  `replay:reader2`, commit releases `L1`, and teardown releases `L2` with zero
  remaining owned nodes. The committed nested-DAG regression passes too.
- `walkOwnedFallback` / `walkInventoryDerived` carry retained lineage into
  planner/traceability paths. Unknown-source validation remains enforced in the
  permanent negative control. The newly captured logical graph survives the
  tested detached Save/Reopen round-trip.
- Coverage limits: the new Save/Reopen test checks graph/source identity, not
  every edited runtime coordinate; the replacement test requests a nonzero
  offset but primarily asserts transform count/key/parameter preservation.
  Those assertions do not prove the requested offset reached the replay API.
  C27-B requires that missing field-level evidence.
- Spectrogram frame telemetry is tied to valid ingestion and is independent of
  its 160-column storage limit. The capacity frozen/live controls and the fresh
  browser producer-close scenario pass. C26-B is accepted; do not undo it.

### C27-A / F33 — preserve every upstream same-capture branch constraint

**High / blocking.** In `pane-clock-policy.ts`,
`buildDerivedSlotLineage()` fills `selectedStartSec`, `selectedEndSec`, and
`memberOffsetSec` from the first upstream branch when no pane override exists.
New `buildBranchConstraint()` then applies those inferred values to every branch
of a single-capture derived source. These are not necessarily explicit user
choices. The result can silently change the selected source windows and hide
incompatible timing.

The independent probe uses a valid Dual Delta metadata graph with two distinct
replay inputs from the same capture, feeding one downstream time-series pane.
No explicit downstream window/offset override is set:

| Inputs / operation | Required UD-02 result | Actual production `evaluatePaneClockPlan()` result |
| --- | --- | --- |
| A `[0,2]`, B `[10,12]` | Incompatible; retain selections | Compatible, clock `[0,2]` |
| Same graph with input iteration order reversed | Same incompatibility | Compatible, clock `[10,12]` |
| A `[10,30]`, B `[20,40]` | Common clock `[20,30]` | Clock `[10,30]` |
| Same capture, branch offsets 1 s and 2 s, no explicit override | Incompatible offsets | Compatible, one 1 s offset |

This is not a synthetic numerical-data question or a new synchronization rule:
the binding plan already states the exact overlap and disjoint outcomes. It is
an order-dependent planning regression. The affected function is called before
lease acquisition/reconciliation, so incorrect decisions change runtime readers.

**Required correction:** keep inferred display defaults separate from explicit
pane/slot overrides. Preserve each upstream branch's window and offset for
validation/intersection. Do not copy the first branch onto the others or treat
its nonzero offset as a user override. Apply intentional user edits according
to the established contract without losing original selection/provenance or
silently making conflicting branches compatible.

**Required regressions:** the four cases above, input-order permutations, and
at least one nested graph. Exercise live inventory, retained owned fallback,
and saved logical graph forms. Verify actual effective capture clocks and the
replay acquisition arguments, in addition to compatibility booleans. Preserve
valid post-close reuse/replacement, same-capture sharing and sibling isolation.

### C27-B / F33 — honor explicit offset edits and prove their replay arguments

**Blocking within C26-A's requested replacement behavior.** A single-capture
derived pane explicitly sets `memberOffsetSec: 2.5` while its upstream replay
has offset 0. Production planning omits the requested offset (effective default
0). `buildDerivedSlotLineage()` selects `first.offsetSec` before the raw pane
value; `buildBranchConstraint()` additionally uses a nonzero sentinel instead
of explicitness. An explicit value of 0 must also remain distinguishable from
an absent override when clearing a previous nonzero selection.

**Required correction/evidence:** carry explicit offset edits, including zero,
through planning, `buildCaptureReplayModel`, real `syncPaneBindings()` and its
replay request. Extend the existing test to assert exact
`memberOffsetSec/startSeconds/endSeconds/groupId` arguments and the transform's
new upstream key. Verify the existing capture-to-command conversion still
subtracts the offset exactly once; preserve coordinate/epoch precision and
uniform pane controls. Extend detached Save/Reopen coverage to effective
windows/offset/group values, rather than checking transform identity alone.
Do not weaken the conflicting-branch checks from C27-A to make this pass.

### Fresh verification receipt

Node **v24.21.0**, Python **3.12.12**, `UV_NO_SYNC=1 UV_OFFLINE=1`.
All requested primary suites ran sequentially; no packages were installed.

| Check | Current-turn result |
| --- | --- |
| Fresh isolated service numerical probe | Exit 0; 1,024-sample selected baseline, 100 PSD bins, maximum subtraction error `7.105427357601002e-15` versus independent FFT (asserted `<=1e-12`). |
| `npm run check:all` | Exit 0; Ruff 102 files; Pyright 0 errors/warnings; formatter/lint/TypeScript pass. Pytest **216 passed / 4 skipped / 0 warnings**, **89.26%** statement coverage (6460 statements, 694 missed). Frontend **46 files / 212 tests**, **86.4% statements**, 88.84% lines, 75.89% branches. Statement gates exceed 80%; branch coverage does not. |
| `npm run build` | Exit 0; 670 ms; separate main/Butterchurn descriptor/engine/presets and Dual Delta chunks retained; existing >500 kB warning remains. |
| Focused Python: delta + C22/C23/C24 regressions, `--no-cov -v` | **18 passed**, exit 0, 5.03 s. Includes the permanent 64 s/EOF/gap/rate/terminal/baseline regressions. |
| Focused frontend: C26, C26 nested/cap, survival, Dual Delta, F30, spectrogram GL | **6 files / 15 passed**, exit 0, 4.32 s. |
| Full `npm run e2e` | **10 passed**, exit 0, 1.5 min. No isolated rerun substituted for this gate. |
| Fresh production clock/owned-graph diagnostic | Exit 0 as an observation probe; verifies corrected retained reuse/replacement and reproduces C27-A/B violations. It does not mark the incorrect policy outcomes accepted. |
| Boundary scan | 61 non-test TS/TSX/declaration files; 0 AnyKeyword, 0 direct fetch/new WebSocket, 0 forbidden names. |

**Browser/server diagnostics:** completed E2E reaches and passes its browser
error checks, including the expected injected `Phase4PaneFaultProbe`. Separately,
the server output has **0 `write EPIPE`**, **0 `read ECONNRESET`**, and **0 Python
tracebacks**. Existing jsdom canvas-context notices, NO_COLOR/FORCE_COLOR notice,
and bundle-size warning remain. Four physical-validation skips are not hardware
acceptance. Historic browser failures remain unchanged in earlier entries.

**Probe availability limitation:** older Cycle 023–026 scratch directories were
cleaned up before this turn. A preflight reuse attempt returned FileNotFoundError
for the old runner, so a new runner was created outside the repo. The old
`probe-followups.py`, `probe-delta.py`, and edge/ownership scripts were not
represented as freshly passing. Their committed behavioral regressions were
run, and a new independent service FFT probe and current-interface clock/owned
probe supply fresh evidence. Do not depend on temporary evidence paths for the
only durable description of a failure; the reproduction cases above are kept
in this feedback log.

### Evidence and preservation

Evidence directory:
`/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-cycle027-s6qn16p2/`.
See `run-results.json`, suite logs, `probe-service-numerics.py` / `.log`,
`probe-clock-and-owned.cjs` / `.log`, `boundaries-and-bundles.json`,
`browser-diagnostics.json`, and preservation receipts.

Before append, all **583 non-metadata** baseline source/test/doc/config/manifest
hashes match, including Antigravity's response and the unrelated DEFINITIONS
work. Feedback preappend hash:
`f5d284d79c5063f2d63baafa0bbf550cc8eb6086c5abbde604d1bd995779b3f4`.
Database SHA-256 remains
`d9a3cf3a6c97dab3d431b5e84da63596d95554a7d59656cbe2d9e832cbbcf73c`
with size/mtime unchanged. All 56 personal recording-file size/mtime records
match; sample contents were not read/copied. Manifests match HEAD and their
initial hashes; index is unchanged; `recordings/cap-blink-ok` is absent. Existing
dirty work is preserved. After append, the prefix and protected-file receipt is
saved as `postappend-preservation.json`; no other source file was edited.

Sources checked: MuseBoard AGENTS/project standards; standing instructions,
Cycle 026 and Antigravity's `2026-12-09T03:42:16-06:00` response; active plan,
master and STATUS; all changed lease/lineage/clock/binding/serialization/selector
and spectrogram paths; new and preserved tests; current diffs, fresh commands,
and independent numerical/policy evidence. Verification-before-completion was
freshly loaded and applied. No hardware, production operation or new approval
is implied.

### FOR ANTIGRAVITY — Cycle 027 implementation handoff

```text
FOR ANTIGRAVITY — IMPLEMENTER. Codex has performed Cycle 027; this prompt is
for your implementation session, not for independent Codex verification.

Work in /Users/joshc/develop/museboard. Read AGENTS.md and Cycle 027 at
2026-12-09T03:53:53-06:00 in docs/visualize-discussion/DESIGN-REVIEW-FEEDBACK.md,
your latest response, IMPLEMENTATION-PLAN.md,
SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md, and docs/STATUS.md.

Current evidence: full E2E 10/10, check:all, build and focused suites pass;
C26-B frame-counter/capacity proof is resolved. Retained ownership, nested
replacement and basic detached Save/Reopen now pass. F33 remains partially
resolved because the new derived timing overrides regress binding UD-02 rules.

C27-A / F33: preserve each same-capture upstream branch constraint and distinguish
explicit user overrides from first-branch display defaults. Codex reproduced:
- [0,2] + [10,12] incorrectly compatible, picking whichever branch is first;
- [10,30] + [20,40] incorrectly producing [10,30] rather than [20,30];
- branch offsets 1 s / 2 s incorrectly compatible with offset 1 s.
Fix the policy without weakening same-capture intersection/incompatibility or
silently changing selections. Add order-permutation, nested, inventory, retained
fallback and logical-snapshot regressions checking exact clocks/replay arguments.

C27-B / F33: an explicit derived-pane memberOffsetSec=2.5 currently becomes
effective zero. Preserve explicit offset edits, including explicit zero, through
planning, replay acquisition/replacement and save/reopen. Assert exact offset,
window and group request values in the production syncPaneBindings test, not
only allocated replay IDs. Preserve the single capture-to-command conversion,
coordinate precision, ownership/adoption safety and sibling continuity.

Keep the verified C26 ownership/nested reconstruction and frame telemetry fixes,
resolved F01–F32, UD-01a, the six visualization outcomes and existing contracts.
Update checkpoint wording honestly. Phase 5 remains unaccepted pending F33;
Phase 6's original live criterion and N13/N14/N17 remain pending and unchanged.

Run current applicable probes, check:all, build, focused Python/frontend suites,
and full e2e sequentially under Node 24.21.0 with UV_NO_SYNC=1 UV_OFFLINE=1.
Report actual checks, coverage, warnings, expected injected faults, unexpected
browser errors and server diagnostics separately. Older scratch probes were
cleaned up; do not claim to run unavailable files. The durable reproduction
table is in Cycle 027, with a current diagnostic in its evidence directory.

Use isolated DB/capture roots; preserve personal recordings, manifests and
unrelated work. Do not edit DESIGN-REVIEW-FEEDBACK.md, access hardware, run a
live trial, change production services/dependencies, commit, or push.
Append a timestamped Cycle 027 per-ID response to
ANTIGRAVITY-DESIGN-RESPONSES.md with paths, evidence and remaining gaps.

End with a prompt labeled FOR CODEX — COPY INTO THE CODEX CHAT, NOT ANTIGRAVITY.
Request independent Cycle 028 verification, referencing Cycle 027 and your exact
new response, asking Codex to inspect/retest, append feedback and return the next
Antigravity handoff. Do not self-close Codex findings or claim Phase 6 complete.
```


## 2026-12-09T05:31:28-06:00 — Cycle 028 — Independent C27-A/C27-B verification (F33) and multi-pane persistence finding F34

**Decision:** `changes_requested`. **Phase 5:** not accepted. **Phase 6:**
`partially_verified`, original live gate unchanged `[ ]`.
The reported branch-constraint and explicit-offset cases are corrected.
F33 remains `partially_resolved` because no fresh full E2E gate passed in this
turn. New **F34** is a separately reproduced, blocking multi-pane detached
Save/Reopen defect. A correct single-pane round-trip must not be generalized to
multiple independent panes without that evidence.

**Apply:** append only this section. **Verify:** inspect the actual revisions;
run both existing Cycle 027 probes and requested suites sequentially; retain
host-load samples; make one justified full-browser recheck after substantially
lower sampled starting load; and exercise production serialization/reconstruction
in an outside-repo synthetic diagnostic. **Undo:** remove only this append if
requested. **Change class:** reversible documentation and isolated verification.
No application code, author response, dependency, hardware, production service,
commit, or push was changed by Codex.

### Per-ID dispositions

| Item | Disposition | Fresh evidence / practical limit |
| --- | --- | --- |
| F33 / C27-A reported timing cases | Corrected in inspected/retested paths | Disjoint windows reject in both orders; overlap is exactly `[20,30]`; conflicting offsets remain incompatible with/without pane overrides. Permanent tests cover inventory, retained, saved-graph and nested forms; the old independent probe agrees. |
| F33 / C27-B reported explicit-offset cases | Corrected for the reported single-pane cases | Explicit 2.5 and explicit 0 reach asserted replay arguments and owned replacements; single offset conversion and single-pane detached Save/Reopen assertions pass. New multi-pane persistence failure is F34 below. |
| F33 overall | `partially_resolved` — blocking browser verification gap | First full run: 9 passed / 1 timed out. One full recheck: 8 passed / 2 failed. Load is measured but causation is unproved; no timeout/assertion weakening or isolated-pass substitution is accepted. C28-C below. |
| F34 (new) | `open` — high, blocking | Detached snapshot import can alias different panes onto one transform/source, lose offsets, and include unrelated panes in reconstructed lineage. C28-A/B below. |
| F01–F32 / historical accepted Phases 0–4 | Prior dispositions retained as history | Current numerical, EOF, gap, rate, lifecycle and focused regressions pass. This is not a claim of fresh whole-suite acceptance: browser coverage is incomplete and F34 violates the independent-experiment contract. |
| C25-B, C26-B | `resolved` — preserved | Checkpoint prose remains honest about pending acceptance; real Frames telemetry, capacity frozen/live control, explicit post-close refresh and cleanup assertions remain intact. |
| UD-01a / UD-02 | Binding | Do not weaken same-capture validation to hide corrupted saved graphs. Original source-selection, per-pane independence, clock, metadata and read-only disclosure requirements remain. |
| Phase 6 / N13, N14, N17 | Pending | Original live four-pane active-WebGL2 criterion remains unchecked. Partial trial, unavailable WebGL2, later failed-run receipt, and undetermined cause remain disclosed; no new trial was run. |

### Verified C27 corrections

`SlotLineageInfo` now distinguishes `explicitStartSec/explicitEndSec/
explicitOffsetSec` from inferred display values. Uniformity guards preserve
per-branch windows and offsets when upstream branches differ, while explicit
uniform edits, including zero, pass through. The existing Cycle 027
`probe-clock-and-owned.cjs` observes correct disjoint rejection, common overlap,
offset conflict rejection, explicit 2.5, unchanged graph reuse, replacement
wired to `replay:reader2`, replaced `L1` release, and final `L2` release with zero
owned nodes. The new `pane-clock-c27.test.ts` and extended C26 tests pass their
order permutations, nested/retained/snapshot forms, exact replay request fields,
zero clearing, and single-pane round-trip assertions. No speculative clock rule
change is needed for those corrected cases.

### F34 / C28-A — detached snapshot identities collide across panes

**High / blocking.** Fresh diagnostic invokes the real
`snapshotLogicalTransformGraph()`, `buildExperimentSpec()`,
`reconstructPanesFromExperiment()`, and `evaluatePaneClockPlan()` with synthetic
metadata. It does not write a database or access recordings. A one-pane control
round-trips correctly; adding another independently selected pane changes the
result.

| Save/Reopen setup | Actual production-function observation |
| --- | --- |
| One pane A: capture 1 `[5,15]`, group A, offset 2.5 | Correct: one source/transform; A reopens compatible with offset 2.5. |
| Two panes: A as above; B uses a different capture, same transform kind/params | Two source records but **one transform**. Both pane refs point to `tx-1`, whose input is source A; source B is not wired to its own root. Both reopened offsets are absent. |
| Two panes, same capture: A `[5,15]` / group A / 2.5; B `[20,30]` / group B / 0 | Two source records but one transform/root, both offsets absent; both reconstructed panes report `incompatible_same_capture_offset` because their lineage includes unrelated pane inputs. |
| Two panes, same capture/window `[5,15]`, independent groups A/B and offsets 2.5/0 | One source is assigned to both groups; A's reopened offset becomes **0**. |

The same-capture synchronization rule applies **within a pane**, not between
independent panes. Two independent panes choosing different windows/groups is
valid. Do not make these corrupted round-trips appear valid by relaxing UD-02.

In `experiment-snapshot-helpers.ts`, `importGraphSnapshot()` caches a transform
using only `snapshot:${tx.logicalTransformId}:${JSON.stringify(tx.params)}`.
Snapshot-local IDs such as `tx-1` are not global identity; this key omits remapped
inputs, transform ID/version, and the effective imported graph. Different
captures/windows therefore collide. `snapshotSourceOpts()` also omits effective
group/offset ownership from its source key, allowing one reader identity to be
placed in two independent groups. This is a real serialized-reference problem,
not merely a cosmetic restored label.

**Required correction:** preserve snapshot-local identity boundaries and the
complete effective input/source/playback identity during import and deduplication.
Different effective graphs must not share a saved transform root or reader merely
because local names/params match. Preserve intentional sharing for genuinely
identical inputs/ownership; do not solve this by disabling all deduplication.

### F34 / C28-B — reconstruct timing and overrides from each selected root

`resolveTransformSlotOverrides()` in `experiment-serializer-helpers.ts` decides
whether to restore coordinates using the number of capture sources in the
**entire experiment**, rather than sources reachable from the pane's selected
transform. `resolveReconstructedSlot()` attaches all experiment sources and
transforms to each snapshot, and `walkGraphSnapshot()` walks all those sources.
Consequently an unrelated pane can remove another pane's offset restoration or
become one of its timing branches. The group-by-source map then overwrites
membership when C28-A has aliased a source into multiple groups.

**Required correction:** recover group/offset/window metadata and timing lineage
from the selected logical reference's reachable DAG, preserving real dependency
branches while excluding unrelated panes. Keep distinct source/group ownership
and the intended sharing relationship. Reordering/adding an unrelated pane must
not change the first pane's selected inputs or effective clock.

**Required regressions for F34:** the four cases above; reversed pane order;
independent snapshots whose local IDs both start at `src-1/tx-1`; a nested DAG;
and a positive intentional-sharing control. Assert each pane's reachable source
capture, selected window, group, offset, transform parameters/projection/output,
and effective clock after complete teardown/reopen. Include explicit zero versus
nonzero offsets and unrelated added captures. Check valid serialized references
and end-to-end isolated store/runtime behavior where applicable. Existing tests
exercise one detached pane; their green result does not cover this requirement.

### F33 / C28-C — browser gate still unsuccessful; no established host-only cause

Tests were run sequentially, with both test ports free before each browser run
and no other repo suite launched by Codex concurrently. The host itself was
not uncontested: unrelated applications remained active. No process was stopped,
no browser user session was closed, and no host tuning was attempted.

**First fresh full `npm run e2e`: exit 1, 9 passed / 1 failed (2.0 min).**
Test 10 at `e2e/visualization.spec.ts:302` exceeded its unchanged 60,000 ms limit,
ending at line **421**, while waiting for the Spectrogram pane to be visible:

```text
Test timeout of 60000ms exceeded.
Expected: visible
Received: undefined
```

Sampled one-minute load during this run fell from **107.04 to 30.17**. The high
value followed the preceding portable checks; it is not proven to originate
only from external work. Load averages are context, not a root-cause diagnosis.

**One full recheck after lower sampled starting load: exit 1, 8 passed / 2 failed
(2.3 min), with no code/assertion/timeout changes:**

- Phase 5 case fails at `e2e/visualization-phase5.spec.ts:169`, before producer
  closure. Expected `State: ready/valid` within 10,000 ms; observed
  `State: ready/gapped`, `Frames: 0`, and a column count alternating 0–2.
- Test 10 again exceeds 60,000 ms, this time at
  `e2e/visualization.spec.ts:409`, waiting to click `butterchurn-preset-next`
  after resolving the button and waiting for visible/enabled/stable state.

The recheck started at load **15.93**, sampled range **15.93–30.34**, ended at
**28.46**. No quiet-host full pass was obtained. Both failed logs and error
contexts are preserved; no third blind rerun was made. Do not count Antigravity's
older timeouts, Cycle 027's passing full run, or these two fresh failures as
interchangeable evidence.

**Required next evidence:** retain traces and current epoch/reset/drop/lease/
source-coordinate diagnostics for a bounded reproduction. Distinguish actual
DSP gap/reset/readiness failures from browser actionability/deadline or host
resource limits before changing code. Correct a demonstrated issue within
approved scope and obtain a fresh full 10/10 gate in a suitable test window.
Do not weaken assertions, hide `gapped` output, inflate timeouts without measured
justification, or treat a presumed environmental cause as a passing result.

### Fresh command receipt

Environment: Node **v24.21.0**, Python **3.12.12**,
`UV_NO_SYNC=1 UV_OFFLINE=1`; no installs/upgrades.

| Check | Fresh result |
| --- | --- |
| Unmodified Cycle 027 service numerical probe | Exit 0; 1,024-sample baseline, 100 bins, subtraction error `7.105427357601002e-15` versus independent FFT. |
| Unmodified Cycle 027 clock/owned probe | Exit 0; corrected C27 cases and zero-resource retained replacement as described above. |
| `npm run check:all` | Exit 0; Ruff 102 files, Pyright 0 errors/warnings, format/lint/types pass. Python **216 passed / 4 skipped / 0 pytest warnings**, **89.26%** statement coverage (6460 statements, 694 missed). Frontend **47 files / 216 tests**, **86.72% statements**, 89.19% lines, 76.23% branches. Statement gates exceed 80%; branch coverage does not. |
| `npm run build` | Exit 0; 507 ms; lazy Butterchurn descriptor/engine/presets and Dual Delta remain separate; existing >500 kB warning retained. |
| Focused Python: delta + C22/C23/C24 files, `--no-cov -v` | **18 passed**, exit 0, 5.41 s. |
| Focused frontend: C27 clocks, C26, nested/cap, survival, Dual Delta/F30/spectrogram | **7 files / 19 passed**, exit 0, 4.35 s. |
| Full E2E, first run | **Exit 1: 9 passed / 1 failed**, 60 s test-10 timeout at line 421. |
| Full E2E, one lower-starting-load recheck | **Exit 1: 8 passed / 2 failed**, Phase 5 ready/gapped and test-10 timeout at line 409. |
| Fresh detached multi-pane production-function probe | Exit 0 as an observation report; correct one-pane control and deterministic F34 failures. No product acceptance assertion is implied by the probe's process exit. |
| Boundary scan | 62 non-test TS/TSX/declaration files; 0 AnyKeyword, 0 direct fetch/new WebSocket, 0 forbidden names. |

**Error accounting:** first browser log has **0 `write EPIPE`**, **4 `read
ECONNRESET`** diagnostic lines; recheck has **6 `write EPIPE`**, **0 `read
ECONNRESET`**. Both have **0 Python tracebacks**. Neither run reached the planned
injected PaneFaultProbe step, so neither supplies fresh browser proof of that
fault-isolation/recovery criterion. Completed cases enforce their browser-error
assertions, but failed cases do not reach all final console/page-error checks;
zero unexpected browser errors cannot be certified for the complete suite.
Existing jsdom canvas, NO_COLOR/FORCE_COLOR and bundle-size notices remain
separate. Physical-validation skips and Phase 6 live acceptance remain pending.

### Evidence and preservation

Current evidence directory:
`/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-cycle028-te4s79ei/`.
See `run-results.json`, suite logs, `host-load.json`, `e2e-recheck-result.json`,
`e2e-recheck-load.json`, preserved first/recheck error contexts,
`probe-detached-multipane.cjs` / `.log` (including single-pane and different-capture
controls), boundary/bundle diagnostics, and preservation receipts. Temporary
paths are supplementary; the durable failure descriptions above stand alone.
The two Cycle 027 probes still exist and were run unmodified; their hashes match.

Before append, all **585** non-metadata source/test/doc/config/manifest baseline
hashes match, including the response log and unrelated plan edits.
Feedback preappend SHA-256:
`b4739843bb1e3b13ee13f78a59c1c8773c02afe950595ca78b11f5dbe50684fd`.
Database SHA-256 remains
`d9a3cf3a6c97dab3d431b5e84da63596d95554a7d59656cbe2d9e832cbbcf73c`
with size/mtime unchanged; all 56 personal recording-file size/mtime records
match and sample contents were not read/copied. Manifests match HEAD and their
initial hashes; Git index is unchanged; `recordings/cap-blink-ok` is absent.
Postappend prefix/protected-file checks are saved in
`postappend-preservation.json`. Existing dirty work is preserved.

Sources checked: current MuseBoard AGENTS/project standards; standing review
instructions, Cycle 027 and Antigravity's `2026-12-09T04:18:45-06:00` response;
active plan/master/STATUS; changed clock, snapshot-import, serializer,
reconstruction and offset paths; C27/C26 regressions; both current probes,
fresh browser evidence and independent multi-pane diagnostics.
Verification-before-completion was freshly loaded and applied. No hardware or
production operation was performed or authorized by this review.

### FOR ANTIGRAVITY — Cycle 028 implementation handoff

```text
FOR ANTIGRAVITY — IMPLEMENTER. Codex completed Cycle 028 verification.
Read AGENTS.md and Cycle 028 at 2026-12-09T05:31:28-06:00 in
 docs/visualize-discussion/DESIGN-REVIEW-FEEDBACK.md, your latest response,
IMPLEMENTATION-PLAN.md, SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md and STATUS.md.

The reported C27-A branch rules and C27-B single-pane offset cases pass. Preserve
those fixes and resolved C26-B telemetry. F33 still lacks a passing fresh full
browser gate. New F34 blocks independent multi-pane detached Save/Reopen.

C28-A / F34: fix detached graph/source identity and deduplication. Codex's real
buildExperimentSpec/reconstructPanesFromExperiment probe reproduces:
- different captures producing two sources but one transform/root for both panes;
- independent windows/groups losing offsets and becoming incompatible after reopen;
- same-window independent groups collapsing onto one source and changing A's
  offset from 2.5 to 0.
Snapshot-local src-1/tx-1 names are not global identity. Include effective remapped
inputs, transform identity/version/params and playback ownership as appropriate;
preserve intentional sharing for genuinely identical graphs.

C28-B / F34: scope coordinate/group recovery and graph timing to the selected
logical reference's reachable DAG, not the entire experiment or a global
single-capture count. Unrelated panes must not enter a pane's lineage or erase
its offsets. Do not weaken UD-02 to hide corrupted graphs. Add independent
multi-pane, reversed-order, different-capture, nested, explicit-zero/nonzero,
and intentional-sharing round-trip regressions. Assert exact source references,
windows, groups, offsets and effective clocks after runtime teardown/reopen.
See the durable reproduction table and probe in Cycle 028's evidence folder.

C28-C / F33: preserve and address the failed browser evidence. Codex first ran
9 passed/1 timeout (test 10, visualization.spec.ts:421). A single lower-starting-
load full recheck ran 8 passed/2 failed: Phase 5 at visualization-phase5.spec.ts:169
stayed ready/gapped with Frames:0, and test 10 timed out at line 409 while clicking
Next Preset. Host load was sampled, but a host-only cause is not established.
Use bounded trace/epoch/reset/drop/lease/readiness diagnostics, fix any demonstrated
issue, and obtain a fresh full gate in a suitable window. Do not mask gaps, remove
assertions, inflate timeouts without evidence, or repeat blind reruns.

Keep F01–F32, accepted historic Phases 0–4, UD-01a/UD-02, six visualization outcomes,
C26 retained/nested ownership and current clock fixes intact. Update checkpoint
wording: F33 partially resolved, F34 open until verified, Phase 5 not yet accepted;
Phase 6 original live gate/N13/N14/N17 remain pending with honest trial receipts.
Run current probes, check:all, build, focused suites and full e2e sequentially with
Node 24.21.0 and UV_NO_SYNC=1 UV_OFFLINE=1. Report load, every failure, coverage,
warnings, expected injected faults, browser errors and server diagnostics separately.

Use isolated DB/capture roots; preserve personal recordings, manifests and unrelated
work. Do not edit DESIGN-REVIEW-FEEDBACK.md, access hardware, run a live trial,
change production services/dependencies, commit, or push. Append a timestamped
Cycle 028 per-ID response to ANTIGRAVITY-DESIGN-RESPONSES.md with paths, evidence
and remaining gaps. Do not self-close Codex findings.

End with FOR CODEX — COPY INTO THE CODEX CHAT, NOT ANTIGRAVITY, requesting
independent Cycle 029 verification of F33/F34, referencing Cycle 028 and your
exact response, fresh inspection/checks, a feedback append and the next handoff.
```
