# DOE-96 — issue snapshot

UD-07 scope correction synchronized to Linear on December 16, 2026: unresolved
repeatability, random/time effects, seed support, detailed visualizer
interpretation, and broader app/test disclosure design must be captured in a
separate research issue. They remain unresolved and out of DOE-96 scope. DOE-96
covers obvious inactivity on sample loss and basic source/binding verification.
Creating/linking the research issue remains an explicit open checklist item;
no separate issue was created by this update. This supersedes the conflicting
UD-06 integration wording below.

Latest clarification synchronized to Linear on December 16, 2026 (UD-06):
EEG must drive the output while present; loss must produce obvious inactivity.
Same-data restart repeatability must be checked with matching configuration,
initial state and timeline, documenting random effects and seed support/absence.
Per-visualizer app/test hashtag TODOs are in [VISUALIZER-NOTES.md](VISUALIZER-NOTES.md).
The archived description below predates this clarification; UD-06 governs any
conflicting interpretation. This is not code or runtime approval.

Snapshot captured December 16, 2026 after recording the main-base correction and review boundary.
Source: https://linear.app/doesitscript/issue/DOE-96/fix-visualizer-eeg-source-binding-and-no-data-behavior

Status: In Progress. Assigned to Josh Castillo.

The description below is a snapshot, not implementation approval. Future discussion is tracked in DISCUSSION.md; the reviewed plan belongs in plan.md.

---

## Latest decisions — December 16, 2026

**Planning and discussion only; application, diagnostic harness, and test code changes await Josh's review after the plan is finalized.** In Progress remains the tracking status, not implementation approval.

Branch corrected to `doe_96/fix_visualizer_eeg_source_binding_and_no_data_behavior`, created directly from freshly fetched `origin/main` at `bc354947ecd180a38accee1c5334f146885d422a`. The earlier branch was incorrectly based on <issue id="28f2801b-def5-47ec-96da-02ccda7e7c0d" label="DOE-83" href="https://linear.app/doesitscript/issue/DOE-83/spike-implement-1st-algorithm" />. Earlier test results below belong to that <issue id="28f2801b-def5-47ec-96da-02ccda7e7c0d" label="DOE-83" href="https://linear.app/doesitscript/issue/DOE-83/spike-implement-1st-algorithm" /> revision, not the corrected main base.

Local draft packet: `docs/plans/2026-12-16--doe-96-visualizer-eeg-input/` — `plan.md`, `DISCUSSION.md`, `README.md`, and `ISSUE.md`. These files are currently uncommitted; no remote document link is implied.

Josh requested iterating every visualizer using past recorded EEG in place of live input, then stopping sample delivery and observing whether the expected EEG-driven behavior stops. The samples are real historical EEG; only their delivery in place of a live device is simulated. Test normal capture replay separately from a live-source substitute, and distinguish pause/end from silent cessation of frames. Pausing replay alone can directly freeze rendering and miss the reported failure.

Read-only inventory found no captures in the current checkout and 23 capture metadata rows plus 23 sample files in the sibling MuseBoard checkout. No personal samples were printed or copied. Use an isolated diagnostic database/runtime and protect originals. The matrix and corrections are proposed in the draft plan; runtime trials have not run.

## Problem

Some visualizers continue animating after the Muse device disconnects. This makes it unclear whether the display is responding to current EEG, retained samples, or an engine's own animation.

Josh observed this during live use; the affected visualizers and exact duration were not recorded. Disconnection is one observed trigger, not an established root cause. Continued animation alone does not prove that EEG is unwired.

## Expected behavior

A visualizer using live EEG must clearly reflect whether fresh EEG is available. Without valid input, stop advancing EEG-driven output and show a truthful waiting, unavailable, stale, ended, or error state. A frozen last frame or historical plot may remain if clearly identified as retained data.

A selected saved recording may play without a connected Muse device. Its behavior must follow its own playback state rather than the hardware connection indicator.

If a visualizer is intentionally designed to keep animating without EEG, put a short, visible explanation **directly below it** for this first pass, for example: “This visualizer can animate without EEG input. Current EEG input: unavailable.” Verify the renderer's behavior before applying this exception; do not assume every preset needs one.

## Reproduction and investigation

1. Open each visualizer with Live EEG selected before any device connection.
2. Connect a Muse and verify decoded EEG reaches the selected input and changes the output.
3. Disconnect through the app, then separately exercise interrupted input and device loss. Record sample freshness, pane source/status, and whether output advances immediately and beyond the existing five-second stale threshold.
4. Select a saved capture for each compatible visualizer with the device disconnected. Verify selection, play, pause, seek, loop, end-of-recording, gaps, and source switching. Check multi-input panes when only one source stops.
5. First use private past recorded EEG to compare normal delivery against stopped delivery for every supported visualizer. Cover no-first-input, pause, natural end, silent interruption, explicit terminal events, source switching, and partial multi-input loss. Later use deterministic synthetic signals for repeatable automated regressions; never commit personal EEG as fixtures.

Audit all six current types: None (Raw Stream), Butterchurn Presets, Calibrated Multichannel Waveform, Scrolling Spectrogram, Live Welch PSD & 5-Band, and Dual-Input Comparison & Residual Delta. Record source/transform compatibility and explain unsupported selections.

## Initial findings — December 16, 2026

Repository inspected at revision `320ccdbc9db4c5883aa346c56861192295259dfd`.

* Saved captures already appear in the shared per-pane source selector, and capture selections have a replay binding path. A passing synthetic component test exercises Live → Capture. This establishes an existing capability, not that every visualizer works with every recording.
* Shared host logic returns a stale duration of zero until a pane receives its first frame. Such a pane can continue receiving render ticks indefinitely without first input. This is a confirmed code path and a candidate explanation to reproduce.
* After first input, the host suppresses render ticks after more than five seconds without another frame. Butterchurn also guards pause/stale state, but otherwise advances its engine on render ticks using buffered waveform input; a changing image is therefore insufficient evidence of new EEG.
* Scientific panes generally redraw retained data when marked dirty; a retained plot is different from ongoing EEG-driven animation. Dual Delta explicitly clears affected outputs on ended/gapped/error events.
* **Validation:** 14 existing synthetic tests passed across three files using the repository-pinned Node 24.21.0. They cover adapter input packing, renderer lifecycle/pause behavior, scientific displays, and Live → Capture selection. jsdom reports unavailable canvas contexts; these tests do not certify real WebGL pixels, physical EEG, or the complete disconnect/replay matrix. The first attempt under the shell's Node 20 failed during worker startup; rerunning with the pinned runtime passed.
* The user-reported physical behavior was not reproduced in this triage. Whether the same symptom occurs for recorded sessions remains open and must be determined before closing this issue.

## Acceptance criteria

- [ ] Publish a per-visualizer audit covering supported live, capture replay, and derived/multi-input sources; identify actual bindings and distinguish confirmed defects from intentional engine behavior.
- [ ] Verify EEG-dependent outputs respond to their selected signal with meaningful synthetic input-change checks; fix incorrect or missing bindings found by the audit.
- [ ] Before first EEG, after disconnect, during silence/gaps, and after end/error, EEG-driven animation does not imply fresh samples. Retained displays are labeled; explicit terminal states are handled without relying only on the stale timeout.
- [ ] Any verified intentional animation without EEG has explanatory text directly below the visualizer, including current input availability.
- [ ] Saved-session selection works for supported inputs, or clearly explains incompatibility. Replay works without hardware and correctly handles play/pause/seek/loop/end and source changes without stale input leakage.
- [ ] Multi-input/derived panes reflect each required input's availability; one continuing input cannot hide another required input's loss.
- [ ] Add regression tests for never-received input, fresh → gapped/ended/disconnected, replay pause/end, input switching, and any intentional-animation disclosure. Use browser coverage for visible states and the below-visualizer text.
- [ ] Record a live hardware reproduction and retest when the Muse is available; keep synthetic evidence separate and do not mark physical acceptance passed without it.
- [ ] Preserve acquisition ownership, existing replay synchronization/leases, capture/marker history, and raw recordings. No private EEG in fixtures or issue attachments.

## Scope and planning

Bug investigation and correction of existing visualizers, with the first-pass explanation requested by Josh. Related to <issue id="77927fa3-c10b-451b-bd97-c43bb783ad4b" label="DOE-86" href="https://linear.app/doesitscript/issue/DOE-86/show-each-visualization-panes-active-inputs-and-what-they-drive" /> (active input explanations) and <issue id="9ba70989-ebb9-44eb-9a48-8708a6e31953" label="DOE-87" href="https://linear.app/doesitscript/issue/DOE-87/phase-5-f33-and-phase-6-live-acceptance" /> (remaining visualization/live acceptance); neither is assumed to block this work. No new visualization engine, analysis feature, or automatic reconnect policy is included.

Assigned to Josh Castillo; In Progress. Medium priority: observed misleading output, without established acquisition outage or data loss. Estimate, due date, cycle, and milestone remain unset until the audit establishes scope.

>>> Agent notes

Start with:

* `frontend/src/visualization/instance-types.ts`: `computeStaleDurationSec()`, `preparePaneTick()`, initial no-data state and five-second threshold.
* `frontend/src/visualization/instance-manager.ts`: frame arrival, status ingestion, render scheduling, multi-slot freshness.
* `frontend/src/visualization/components/InputControls.tsx`, `pane-binding-helpers.ts`, `pane-transport.ts`, and `useVisualizationPane.ts`: source selection, resolved bindings and replay ownership.
* `frontend/src/visualization/plugins/butterchurn/renderer.ts` and `adapter.ts`: buffered input, elapsed-time animation, pause/stale guards and neutral slot reset.
* `frontend/src/visualization/plugins/scientific/` and `plugins/raw-stream/index.ts`: data retention, dirty rendering and status display.
* Reuse `MappingInfoPopover.tsx` and `pane-traceability.ts` for detailed lineage; the requested autonomous-animation explanation belongs below the visualizer, not only in a popover.

Triage verification:

```bash
PATH=/Users/joshc/.nvm/versions/node/v24.21.0/bin:$PATH ./node_modules/.bin/vitest run --root frontend src/visualization/plugins/butterchurn/butterchurn.test.tsx src/visualization/components/Phase3Lifecycle.test.tsx src/visualization/plugins/scientific/f19-scientific-display.test.ts
```

Read AGENTS.md and required project documents before implementation. Check active recording state before changes that reload the API. Keep validation gaps explicit and report actual tests and limits. Next check: reproduce a Butterchurn pane with no initial input, then compare a live disconnect with replay pause/end using an isolated synthetic source.

>>>
