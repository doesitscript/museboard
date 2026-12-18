# Cycle 002 — corrective implementation handoff

```text
Continue implementation of DOE-104 / DOE-102 in /Users/joshc/develop/museboard-doe-83.
Branch: doe_104/document_eeg_to_butterchurn_mappings_and_preset_interpretation_pipelines
Packet: /Users/joshc/develop/museboard-doe-83/docs/plans/2026-12-16--doe-104-butterchurn-eeg-mappings/
You are Antigravity, the implementer; originating Codex independently reviews. Josh relays prompts.

Read /Users/joshc/develop/museboard-doe-83/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md and references/handoffs.md, repo AGENTS.md, the packet's EXECUTION-WORK-ORDER.md, FULL-IMPLEMENTATION-ROADMAP.md (UD-03), VC-01–VC-04, PROOF-OF-CONCEPT.md, your 2026-12-16T20:09:16-06:00 response, and reviewer entry:
2026-12-16T20:17:50-06:00 — Cycle 002 — independent W01–W04 implementation review
in REVIEW-FEEDBACK.md.

Implementation remains authorized by UD-02/UD-03. This is a corrective coding pass, not another planning gate. The reviewed submission contains real experiment code: the six unit tests, ten-case actual WebGL matrix and canonical step-25 replay independently passed. Narrow positive evidence is retained. Full W01–W04 acceptance is blocked by F01–F03; fix the owning code and add meaningful regressions.

F01 (high): Correct source/input/config boundary handling in mapping_core.mjs. Repeating the same source interval currently advances q1/stepIndex twice. Non-finite phaseGain reaches q1 as NaN. A rejected NaN sample window poisons pendingSamples so subsequent valid input never emits. Validate finite/ranged values and monotonic/non-overlapping source positions before mutation; explicitly reject/deduplicate invalid ordering rather than integrating twice. Ensure rejection leaves state usable. Define and test supported config bounds and timestamps, preserving declared quiet/small/large behavior.

F02 (high): Correct reconstructible trace initialization and event history. Resetting with phaseGain=1.5/inverted produces a trace initialState still reporting 1/default and an empty reset payload. replay_trace.mjs applies only config_change, ignoring gap/reset chronology and rebuilding a continuous fixture timeline. Serialize the actual initial/reset configuration and sufficient ordered sample/source/event operations (or a clearly specified equivalent snapshot+history) to reconstruct supported gap/resume/reset runs. Add a fresh-process replay across a gap and a non-default reset, with matching state/property/image checkpoints. Do not redesign production storage or copy private EEG.

F03 (high): Make proof verification fail closed. Two reviewer probes currently exit 0/allPassed=true: a canonical trace with contract.vRefUv changed from 50 to 5000, and a trace whose expected step-25 properties/features are empty. Validate the trace schema/required finite values and the supported contract/version/mapping; consume declared parameters or explicitly reject mismatches. Missing/NaN comparisons cannot count as zero difference. Compare required state/features/properties, and enforce ALL predeclared image criteria (MAPE, max channel difference, fraction changed) for replay/batch/isolation. Repair the config-event comparison to use the same source checkpoint with/without the event, rather than fallback step 40 for step 25. Add negative verifier regressions requiring nonzero exits without false acceptance receipts.

Reviewer reproductions and receipts are under .artifacts/doe-104-review/cycle002/ (core-probes.mjs, two trace-integrity probes and their results, independent-matrix/, independent-replay.json, RESULTS.md). First probe invocation had a reviewer scratch import-path error; the corrected invocation produced four genuine assertion failures. Preserve original author receipts/screenshots and failed attempt 1; do not overwrite evidence during reruns (add output-dir control if useful).

Preserve real preset geometry/shaders and source-driven signal updates, unchanged default frontend/backend/dependencies, DOE-96 accepted fixes, unrelated untracked packet edits and private originals. Code is confined to the isolated proof unless a concrete authorized need is documented. No hardware, private EEG, SDK/system installs, model inference, deployment, commits or pushes. Keep meaningful numerical, real-browser and physical evidence distinct; do not weaken tolerances to pass.

Run the corrected unit/browser/reconstruction tests and the new negative/edge regressions; retain failures and exact exits. Append “Response to Cycle 002 — corrective implementation (F01–F03)” with timestamp, per-ID author dispositions, actual paths, commands/results, artifact locations, limits and plan/status reconciliation to IMPLEMENTER-RESPONSES.md. Do not edit reviewer history or declare acceptance.

End with a copyable prompt for independent Codex Cycle 003 review naming your exact new response section and evidence. After these corrections pass independent review, W05 and then W06–W11 remain already authorized: proceed through the next review-directed implementation handoffs to the full local application. No new user implementation permission is needed.
```
