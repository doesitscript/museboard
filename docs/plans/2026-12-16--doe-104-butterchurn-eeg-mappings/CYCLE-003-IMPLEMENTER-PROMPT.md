# Cycle 003 — focused verifier correction

```text
Continue DOE-104 / DOE-102 implementation in /Users/joshc/develop/museboard-doe-83.
Branch: doe_104/document_eeg_to_butterchurn_mappings_and_preset_interpretation_pipelines
Packet: /Users/joshc/develop/museboard-doe-83/docs/plans/2026-12-16--doe-104-butterchurn-eeg-mappings/
You are Antigravity, the implementer; Codex independently reviews and Josh relays prompts.

Read /Users/joshc/develop/museboard-doe-83/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md and references/handoffs.md, repo instructions, EXECUTION-WORK-ORDER.md, FULL-IMPLEMENTATION-ROADMAP.md (UD-03), VC-01–VC-04 and PROOF-OF-CONCEPT.md. Read reviewer entry “2026-12-16T21:42:24-06:00 — Cycle 003 — independent corrective implementation review” in REVIEW-FEEDBACK.md and your response “2026-12-16T21:12:30-06:00 — Response to Cycle 002 — corrective implementation (F01–F03)”.

Disposition: F01 and F02 are resolved for the reviewed isolated proof. Preserve the transactional guards, source chronology, actual post-reset initial configuration and ordered gap/reset/sample history. Eighteen tests, all eleven actual WebGL cases, both fresh replays and the original corrupt-trace rejection checks independently pass. W01/W02's reviewed foundations are verified; W03/W04 acceptance remains blocked only by the residual F03 verification issue below. No new implementation permission is needed.

Correct F03 in actual verifier code and regressions:
1. validateTraceForReplay currently compares initialState.properties to itself (replay_trace.mjs:153–158). It accepts q1=123, while the browser creates its fixed zero initial state and ignores the declared properties. The actual CLI then exits 0/allPassed=true with exact image match. For this fixed mapping profile, validate the declared initial state against the actual supported initializer and reject inconsistent relevant fields, or faithfully restore a supported declared state. Do not implement an unnecessary arbitrary snapshot system just to fix this: explicit rejection of unsupported initial states is sufficient.
2. At replay_trace.mjs:234–245, strictMaxObjDiff computes differences between checkpoint.features/properties and the corresponding step, but its return is discarded. A checkpoint q1=999 alongside the unchanged step passes validation. Enforce agreement within the declared numerical tolerance; missing, non-finite and conflicting required expectations must fail.

Reviewer artifacts: .artifacts/doe-104-review/cycle003/remaining-verifier-probes.mjs (two failing assertions), trace-inconsistent-initial-state.json and inconsistent-initial-state-result.json (actual false CLI pass). Existing positive receipts and resolved original probes are in that same folder. Preserve reviewer history, author failed receipts and older evidence. Add focused validator AND CLI negative regressions using a current operations-bearing trace for these two cases; require nonzero exit and allPassed=false. Keep valid canonical step-25 and gap/reset step-15 fresh replays passing. Do not loosen numerical/image bounds or alter fixture selection to address a schema mismatch.

Synchronize stale implementation-status text in implementer-owned work order/plan/guide as part of the code response, without editing reviewer history or claiming independent acceptance. Preserve the disclosed 8-Hz below-resolution fixture scope: the old 10-Hz attempt is retained and its nonzero signed-mean response must not be described as a global deadband guarantee.

This is a small corrective implementation pass, not another design approval gate. Do not rework resolved source/mapper architecture or expand the proof. Keep production code/dependencies, acquisition, private originals, active processes and DOE-96 behavior intact. No hardware, private EEG, SDK/system installs, model inference, deployment, commits, pushes or tags. Existing UD-02/UD-03 authority and normal isolated test permissions persist.

Append a timestamped “Response to Cycle 003 — remaining F03 verifier correction” to IMPLEMENTER-RESPONSES.md with per-ID dispositions, actual changed paths, exact checks/exits, artifact paths and remaining work. Do not edit REVIEW-FEEDBACK.md. End with a filled Codex Cycle 004 review prompt naming your exact response section and evidence. After F03 acceptance, hand off already-authorized W05 and then W06–W11 toward full local application integration; no repeated user approval request or proof-only closeout.
```
