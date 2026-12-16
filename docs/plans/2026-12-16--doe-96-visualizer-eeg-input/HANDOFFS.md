# DOE-96 — human-relayed handoffs

The user copies these prompts between chats. Codex reviews; the other agent
prepares the plan and later implements only approved scope. No background
messaging, watchers, or automatic agent launch is configured by this packet.

## 2026-12-16T07:36:03-06:00 — Cycle 001 — reviewer to implementer

```text
Work on DOE-96 in /Users/joshc/develop/museboard-doe-83.
Packet: /Users/joshc/develop/museboard-doe-83/docs/plans/2026-12-16--doe-96-visualizer-eeg-input/
Branch: doe_96/fix_visualizer_eeg_source_binding_and_no_data_behavior
Base: bc354947ecd180a38accee1c5334f146885d422a (main).

You are the implementer/plan author. Codex in the originating chat is the independent reviewer/coordinator; the user copies prompts between us.

Read repository AGENTS.md and required project documents. Read this workflow skill and its references/handoffs.md:
/Users/joshc/develop/museboard-doe-83/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md
Read packet README.md, plan.md, DISCUSSION.md, ISSUE.md, IMPLEMENTER-RESPONSES.md, and REVIEW-FEEDBACK.md including standing instructions, UD-01 through UD-05, and the exact reviewer entry:
2026-12-16T07:36:03-06:00 — Cycle 001 — planning kickoff.

Current authority is read-only source inspection and documentation refinement. The user will review the finalized plan before application, test, or diagnostic harness code changes. Starting this paired loop does not waive that boundary. Do not launch other agents, run tests/replays, start or stop servers, access hardware, install dependencies, commit, or push in this pass.

Address F01–F03:
F01: Inspect actual main-based source/replay/subscription paths. Identify the precise seam for feeding real recorded EEG as live-like input and stopping frames without stopping host render ticks or sending a pause. Separate supported existing controls from a proposed isolated harness; name any proposed code files, data/clock contracts, and disable/remove path without implementing it.
F02: Make the six-visualizer matrix measurable: establish selected versus effective source, genuine frame progress and input response, queued transform drain, no-first-input, pause, natural end, silent interruption, explicit terminal state, resume/switch, and loss of one required input. Observe immediately, around five seconds, and at least ten seconds after the last frame. Distinguish retained plots, canvas repaint, and autonomous animation from new EEG-driven output. Propose result-table fields; do not invent results.
F03: Make the diagnostic setup bounded and runnable after review: inspect existing storage/environment/server seams; propose isolated metadata/recording handling, ports, prerequisites, exact diagnostic actions, and remaining choices with recommended defaults. Separate investigation approval from later fix implementation. Keep runtime and physical acceptance unchecked.

Update plan.md and append DISCUSSION.md with evidence-backed recommendations. Preserve all six visualizers, existing acquisition/replay/capture/marker contracts, the below-visualizer explanation for verified intentional animation, and the user's review gate. Preserve pre-existing untracked documents and other worktrees. Do not edit REVIEW-FEEDBACK.md or change Linear ownership/status. Private EEG stays out of prompts, logs, screenshots in tracked docs, and fixtures; no sample-value reads are needed for this planning pass. Real historical EEG with simulated delivery is not generated synthetic EEG. Earlier 14 tests were on DOE-83, not proof of this main-based branch.

Verify documentation links and reconcile claims with inspected source; report actual commands/outcomes and checks not run. Append a timestamped response to Cycle 001 in IMPLEMENTER-RESPONSES.md, with a disposition for each F01–F03, changed paths, evidence, limits, unresolved decisions, and next actor. Your claims do not close reviewer findings.

End your response with one ready-to-copy prompt back to Codex. Fill in your exact new response heading/timestamp and changed paths. Request independent inspection, a Cycle 002 entry in REVIEW-FEEDBACK.md with per-ID dispositions, and the next copyable handoff. Restate the design-only boundary. If the plan is ready, request ready_for_user_implementation_approval; do not begin coding.
```

## Return handoff

The implementer writes the filled return prompt after its work, in its response
log and chat reply. No submission timestamp or successful outcome is invented
in advance. Copy that actual prompt back to the originating Codex chat for
independent Cycle 002 review.
