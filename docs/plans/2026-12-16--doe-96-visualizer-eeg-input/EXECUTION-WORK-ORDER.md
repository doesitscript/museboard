# DOE-96 — approved execution work order

## Authority — UD-08, 2026-12-16T08:17:57-06:00

Josh clarified in the originating Codex chat:

> I've meant for you to be understanding that I wanted you to execute on this
> plan and start work between you and the other agents with these prompts.
> Please give me an updated prompt for the other agent

This authorizes execution of the narrowed DOE-96 plan: diagnostic code, isolated
recorded-data trials, defect fixes, regression tests, and verification. Earlier
planning-only handoffs and pending Gate 1/Gate 2 wording are superseded for
this scope. Do not return another documentation-only submission or ask again
for approval of these already authorized steps. The scope restriction UD-07
still governs: deeper visualization research is separate and unresolved.

## Roles and working location

Implementer: the other agent. Independent reviewer/coordinator: Codex in the
originating chat. Josh relays prompts; no automated agents or messaging needed.

- Repository: `/Users/joshc/develop/museboard-doe-83`.
- Branch: `doe_96/fix_visualizer_eeg_source_binding_and_no_data_behavior`.
- Main base: `bc354947ecd180a38accee1c5334f146885d422a`.
- Packet: `docs/plans/2026-12-16--doe-96-visualizer-eeg-input/`.
- Read the human-relayed-feature-review-alpha skill linked in README.md,
  repo AGENTS.md and required documents, plan.md, VISUALIZER-NOTES.md, current
  reviewer log, DISCUSSION.md and prior implementer responses.

## Execute now

1. Verify branch and existing changes. Reconcile the active plan with UD-07/08
   as the first part of execution: remove research from DOE-96 requirements and
   replace stale planning-only approval language. F01–F03 are reviewer-resolved
   for planning; F04 is the scope reconciliation to address here. Do not stop
   after updating prose or wait for another plan review to begin authorized code.
2. Build the smallest opt-in diagnostic harness under
   `experiments/visualizer-eeg-diagnostic/` using the accepted topic-gate,
   EOF-isolation, per-output measurement and clock contracts. Keep source-loss
   diagnostics independent of ordinary replay pause. Preserve real EOF paths.
   Honor first-party test-first standards for meaningful new behavior, using
   synthetic signals for committed automated tests.
3. Check active sessions and port/process ownership before runtime actions.
   Use private isolated SQLite/recording copies under `.artifacts/doe-96-diag/`
   from the sibling checkout's stopped recordings. Original database and signal
   files remain untouched. Use 8002/5175 only if free; never stop another user's
   service or capture. Pinned Node is 24.21.0; use the existing uv environment.
4. Run all six visualizers with real recorded EEG through native replay and
   live-substitute delivery as applicable. Verify basic effective source/binding
   and signal delivery, then stop samples while leaving pane and host rendering
   alive. Cover no-first-input, pause, natural EOF, silent interruption, explicit
   terminal states, source changes/recovery and required-input partial loss.
   Use the corrected F01/F02 counters/timing and report inconclusive cases
   honestly. Do not use generated test EEG as a substitute for the requested
   real-recording browser trial.
5. Record the pre-fix behavior, add meaningful failing synthetic regressions,
   and implement narrow fixes for confirmed in-scope defects. Ensure missing
   input produces very obvious inactivity. Retained history may remain if
   unmistakably inactive; explanatory text alone is insufficient. If verified
   intentional independent animation remains, include the requested concise
   explanation below that visualizer while making absent EEG visibly clear.
   Preserve capture/marker history, replay leases/clocks and acquisition owners.
6. Run checks appropriate to changed code, browser verification of actual
   visible states, and the build; retain failed attempts and actual results.
   Repeat relevant recorded-data scenarios after fixes. Distinguish numerical,
   synthetic, browser-with-recorded-EEG and physical hardware evidence. Stop
   unnecessary repeated checks after relevant checks pass.
7. Update capability/source documentation for added diagnostic code and affected
   contracts. Preserve research #TODOs as unresolved separate work. Check for a
   matching Linear research issue before creating one; capture and link the
   research follow-up without doing that research. If Linear is unavailable,
   save an actionable issue brief and report the tracking gap while continuing
   the authorized implementation; do not spend this task setting up a connector.
8. Append a timestamped response to Cycle 003 / UD-08 execution in
   IMPLEMENTER-RESPONSES.md: changed files, F04 disposition, code behavior,
   actual commands/exits, non-personal diagnostic results, limitations, remaining
   issues and review targets. Do not edit reviewer history or self-approve.
   End with a filled prompt back to Codex for independent Cycle 004 review.

## Scope limits and evidence

- Out of scope: comprehensive same-input visual/numerical repeatability research,
  random/time-effect characterization, seed support/features, detailed engine
  interpretation and their broader application/testing design. Preserve those
  questions in the research follow-up; do not require C10 research or closure
  of all 12 mixed research TODOs to complete the inactivity fix.
- Normal regression reproducibility and a basic changed-input binding check
  remain useful engineering checks; do not confuse them with the deferred
  research campaign.
- No private EEG values, labels, personal screenshots, raw recordings or derived
  personal signal artifacts in prompts, logs shared with agents, Git or test
  fixtures. Share counts, states, timing and non-personal technical outcomes.
- No hardware access, deployment, dependency/toolchain installation, commits,
  or pushes are added by this work order. Use recorded EEG and isolated local
  runtimes. Hardware evidence remains separate.
- If a specific runtime prerequisite is unavailable, complete other independent
  authorized work and report the exact blocker. Do not invent results or use a
  prose-only pass as a substitute for implementation.

This file records authorization and work to perform, not completed diagnostics,
working code, or reviewer acceptance.
