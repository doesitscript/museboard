# DOE-104 / DOE-102 — reviewer feedback log

## Standing instructions

- Repository: `/Users/joshc/develop/museboard-doe-83`; packet: `/Users/joshc/develop/museboard-doe-83/docs/plans/2026-12-16--doe-104-butterchurn-eeg-mappings/`.
- Reviewer/coordinator: originating Codex chat. Implementer: Antigravity. Transport: user-relayed copy/paste, no automatic orchestration.
- Skill: [human-relayed-feature-review-alpha](/Users/joshc/develop/museboard-doe-83/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md); read its references/handoffs.md.
- Sources of truth: [EXECUTION-WORK-ORDER.md](EXECUTION-WORK-ORDER.md), [VISUALIZATION-CONTRACT.md](VISUALIZATION-CONTRACT.md), [PROOF-OF-CONCEPT.md](PROOF-OF-CONCEPT.md), [plan.md](plan.md). Research informs choices without establishing implemented capability.
- Reviewer owns this log; implementer owns [IMPLEMENTER-RESPONSES.md](IMPLEMENTER-RESPONSES.md) and authorized code/plan edits. Append entries; preserve history. Only reviewer resolves review findings. Author claims are not independent acceptance.
- Protect private data/captures/markers, other worktrees/processes, accepted DOE-96 behavior, ignored receipts and pre-existing untracked packet. [IMPLEMENTATION-BASELINE.json](IMPLEMENTATION-BASELINE.json) records the pre-kickoff snapshot.
- Verification: isolated synthetic numerical/browser work, pinned Node 24.21.0 and existing Python/Chromium. Review code read-only; use scoped proving checks and distinguish mocked, actual rendering and physical evidence.
- Timezone: America/Chicago. Scope and approval persist; neither AI grants user authority.

## User decisions and authorization history

### 2026-12-16T19:51:24-06:00 — UD-01 — carried-forward product contract

Source: Josh's clarifications recorded in DISCUSSION.md and VC-01–VC-04. All effects must be data/event-driven, traceable and repeatable; small input must not cause wild output and missing samples must not invent effects. Each supported preset is a creative, independently configurable mapping sandbox. Shared signal processing is allowed; one mandatory fixed interpretation is not. Evaluate adaptation/upgrade/replacement without assuming compliance or preserving uncontrolled decorative effects.

### 2026-12-16T19:51:24-06:00 — UD-02 — implementation authorized; Antigravity counterpart

Source: latest user message, quoted verbatim:

> I'm giving you permission to implement this. Begin the process starting with the first prompt that I will give to the other AI agent who in this case will be anti-gravity

This authorizes the bounded proof work order and supersedes earlier design-only/pending implementation statements for that scope. First implement W01–W04; W05 remains already authorized for the next review-directed slice. No new approval request merely to begin or continue those slices. Hardware/SDK/global installs, private EEG, model inference, deployment, commits/pushes and production rollout are outside this handoff.

## 2026-12-16T19:51:24-06:00 — Cycle 001 — implementation kickoff

**Disposition:** implementation_authorized / next actor Antigravity / first slice W01–W04. No application proof has been submitted or reviewed; no software acceptance is claimed. W05 and all empirical/physical gates remain open.

**Inspected state:** branch `doe_104/document_eeg_to_butterchurn_mappings_and_preset_interpretation_pipelines`, HEAD `03eba5243d661715e8720ad43be97d5d7066f39f`. Git reported only the pre-existing untracked packet. Read current proof, contracts/research references, skill/handoffs, repo instructions and check conventions. No runtime/test/hardware work was run for this documentation kickoff.

**Work IDs:** W01 effective control/mapping contract; W02 working isolated real-preset proof; W03 synthetic influence/behavior/reconstruction evidence; W04 focused checks/provenance/receipt. W05 independent mappings/second preset is the next approved slice. Work IDs are tasks, not defect findings; no F-series finding exists yet. Future independent reviews assign F01 onward based on evidence.

**Preservation:** recorded a pre-kickoff file/hash manifest, created role-owned logs and filled handoff, and linked current authority. No source/runtime/default dependency changes or private-data reads. No new user decision is needed for the initial approved work.

### Copyable implementer handoff

```text
Implement the initial DOE-104 / DOE-102 preset-sandbox proof in:
/Users/joshc/develop/museboard-doe-83
Branch: doe_104/document_eeg_to_butterchurn_mappings_and_preset_interpretation_pipelines
Packet: /Users/joshc/develop/museboard-doe-83/docs/plans/2026-12-16--doe-104-butterchurn-eeg-mappings/

You are Antigravity, the implementer. The originating Codex chat independently reviews. Josh manually carries prompts between us; do not spawn or message another agent automatically.

Read before editing:
- /Users/joshc/develop/museboard-doe-83/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md and its references/handoffs.md.
- Repo AGENTS.md and its required project docs.
- Packet EXECUTION-WORK-ORDER.md, VISUALIZATION-CONTRACT.md (VC-01–VC-04), PROOF-OF-CONCEPT.md, MAPPING-METHODOLOGY-RESEARCH.md and RESEARCH-SOURCES.json.
- REVIEW-FEEDBACK.md, especially “2026-12-16T19:51:24-06:00 — Cycle 001 — implementation kickoff”. Consult MAPPINGS.md, PRESET-CATALOG.md and SOURCE-AUDIT.json for current source evidence.

AUTHORITY: Josh explicitly said, “I'm giving you permission to implement this. Begin the process starting with the first prompt that I will give to the other AI agent who in this case will be anti-gravity”. UD-02 and EXECUTION-WORK-ORDER.md supersede planning-only/pending approval text for this bounded proof. Start implementation; do not return another planning-only submission or ask again whether to begin.

FIRST SLICE — complete W01–W04 from the work order:
W01: Audit an actual preset, starting with _Mig_085; choose one simpler genuine alternative only if justified. Identify usable controls and how our chosen data/features drive them. Before measuring acceptance, declare source/event update semantics, gap detection/delay, effective input resolution, above-resolution positive control, initial/reset state, immediate/cumulative bounds, observation horizon and separate state/property/image tolerances.
W02: Build an isolated opt-in experiment under experiments/ using one real preset and a useful authored mapping. Preserve useful preset machinery. Produce actual controllable data-to-property behavior, not a generic toy drawing, frozen output or seed-only demonstration. Compare installed adaptation with a concrete compatible pinned upgrade/replacement route as needed; distinguish source evidence from tested compatibility. A seed alone does not satisfy causality.
W03: Exercise constant/tiny/large/noisy/missing/resumed input, configuration events, restart, batching and render cadence. Small input cannot become wild output; missing samples create no new signal effects. Timeline/status presentation may continue. Extra render calls must not advance signal accumulators/feedback. Save a machine-readable synthetic trace and replay command; reconstruct a chosen transformation in a fresh run. Prove above-resolution influence and bound cumulative drift. Use actual browser rendering for visual claims, separately from mocked/state tests.
W04: Add focused regressions and run/rollback documentation, update experiments/README.md and docs/CAPABILITY-MAP.md as applicable, run appropriate checks, and report actual evidence/limitations. Retain failed attempts; do not weaken checks or count unrun tests as passes.

BOUNDARIES: Preserve the pre-existing untracked packet, unrelated changes, DOE-96 fixes, default acquisition/production dependencies, captures/markers, private recordings, prior receipts and other running processes/worktrees. Verify Git/ports first. Use synthetic inputs and existing Node 24.21.0/Python/Chromium. Necessary experiment-only engine dependencies may be pinned/fetched in an isolated environment with provenance/removal instructions; do not silently upgrade the production runtime or hand-edit node_modules as the deliverable. No hardware, SDK/system installation, private EEG reads, model inference, deployment, commits, pushes or tags. Resolve routine implementation choices from the approved contract; report concrete blockers without fabricating success.

W05 (two mappings in the first preset plus one independently mapped second preset and isolation) is already authorized as the next bounded slice after independent review of W01–W04. Keep its acceptance unchecked now; do not claim whole-catalog or physical acceptance. No new user implementation approval is needed between these approved slices.

Append a timestamped “Response to Cycle 001 — initial implementation (W01–W04)” in IMPLEMENTER-RESPONSES.md. Give per-ID addressed/partially_addressed/disputed_with_evidence/blocked, actual changed files, commands/exits, synthetic artifact paths, browser/environment details, failed/skipped/inconclusive checks and remaining scope. Do not edit REVIEW-FEEDBACK.md or declare reviewer acceptance.

End with a filled, fenced prompt for Codex to independently review your actual files/diffs and evidence, naming your exact response heading/timestamp, requesting scoped independent checks and append-only Cycle 002 findings/dispositions, then the next implementer handoff. Preserve privacy and accepted behavior. Do not stop at proposing work that this handoff authorizes you to execute.
```

## 2026-12-16T19:59:40-06:00 — User scope clarification UD-03 — continue past proof

Josh asked whether the plan carries implementation beyond the proof without him having to remind/revisit the topic. The previous work order ended at W05 and would not have ensured that outcome. This clarifies the intended destination of the preceding implementation approval: the complete local application preset-sandbox capability, governed by VC-01–VC-04.

[FULL-IMPLEMENTATION-ROADMAP.md](FULL-IMPLEMENTATION-ROADMAP.md) adds W06 integration/engine design, W07 application binding/replay integration, W08 usable explanations/provenance, W09 catalog coverage, W10 end-to-end checks and W11 honest closeout. After accepting a slice, the reviewer must hand off the next authorized implementation slice, without another routine implementation approval. Concrete technical design/review remains required. A genuine product conflict or external-action authorization can still require the user; this is not unbounded scope expansion.

The first W01–W04 implementation request and next W05 check remain unchanged. The current CYCLE-001-IMPLEMENTER-PROMPT.md has an authority addendum; the original Cycle 001 copy above remains historical. Neither a proof pass, seed-only demonstration nor two successful presets constitutes full product acceptance. User relay between independent chats is still necessary; no automatic cross-agent execution. Existing hardware/private-data/model/deployment/commit/push limits remain. No implementation submitted/reviewed; no new numbered review cycle or software findings created for this clarification. Next actor: Antigravity.

## 2026-12-16T20:17:50-06:00 — Cycle 002 — independent W01–W04 implementation review

**Verdict:** changes_requested; real implementation and narrow positive evidence verified, but the initial slice is not accepted until F01–F03 are corrected. **Next actor:** Antigravity, corrective coding under existing UD-02/UD-03; no new user approval needed. W05 and full integration W06–W11 remain authorized and open.

**User clarification:** The submission does contain executable code: pure feature/state mapping, a stock-preset adapter, synthetic fixtures, local server, WebGL harness, matrix/replay runners and regressions. It is intentionally isolated from production frontend/backend in this first slice. Documentation/provenance changes accompany that code; this is not a documentation-only submission. Full application integration has not occurred yet.

**Reviewed submission:** IMPLEMENTER-RESPONSES.md `2026-12-16T20:09:16-06:00 — Response to Cycle 001 — initial implementation (W01–W04)`, actual tracked/untracked files, CONTRACT/audit/readme, source and runner paths, canonical and retained failed receipts, synthetic screenshots. Read current work order/full roadmap, VC-01–VC-04, skill/handoffs and repository instructions. Branch remains the DOE-104 branch at `03eba5243d661715e8720ad43be97d5d7066f39f`; tracked changes are only the two capability-guide entries, plus the new untracked experiment/packet.

### Work dispositions

| Work | Disposition | Evidence / remaining requirement |
| --- | --- | --- |
| W01 | partially_verified | Genuine preset/control audit and explicit bounds/clock/features exist; input/order validation and actual reset provenance fail F01/F02. |
| W02 | partially_verified | Real stock geometry/shaders preserved, authored RMS/mean property mapping, source-step renders and separate status presentation independently exercised. Source/config boundary failures prevent complete acceptance. |
| W03 | partially_verified | Ten supplied cases and canonical fresh reconstruction pass, but additional probes expose reset/history and fail-open verifier gaps F02/F03. Passing receipts do not establish those missing guarantees. |
| W04 | partially_verified | Focused tests/run docs/capability entries exist. Author full check totals not rerun wholesale; fix regression/verifier coverage and reconcile limitations after corrections. |
| W05–W11 | open, already authorized | Not reviewed or implemented by this submission. Continue after the corrective review; the proof is not product closeout. |

### Findings

| ID | Severity / blocking | Disposition | Concrete evidence and required correction |
| --- | --- | --- | --- |
| F01 | High / blocks initial-slice acceptance | open | Source-time/input/config handling can duplicate signal updates, generate NaN state and remain poisoned after rejection. Fix finite/ranged and chronological validation transactionally, with boundary regressions. |
| F02 | High / blocks reconstruction claim | open | Trace initial/reset data can contradict the run, and replay drops supported gap/reset events/source timing. Capture and replay enough actual ordered history for supported reset/gap cases. |
| F03 | High / blocks verification claim | open | Malformed numeric expectations and conflicting mapping metadata both receive allPassed=true. Reject invalid/inconsistent evidence, compare all required values and enforce declared acceptance metrics at matching source checkpoints. |

**F01 details:** `mapping_core.mjs:242` checks only sample rate and forward gaps; duplicate/backward intervals are not rejected. Independent replay of the same 64-sample interval at source t=0 advanced stepIndex 1→2 and q1 0.3309196599132722→0.6287473538352173 without advancing lastSourceTimeSec (0.24609375). Configuration paths at lines 75–79 and 211–220 accept any number: phaseGain=NaN caused the next q1 to be NaN. Non-finite samples are detected only after appending a complete pending window; after rejecting a NaN window, the next valid window leaves stepIndex=0 because pending length exceeds the equality trigger. These are reproducible boundary defects, not hypothetical rendering variability. Reject invalid values/order before corrupting state; explicitly define source chronology and config bounds, and allow clean recovery after rejected input.

**F02 details:** `mapping_core.mjs:172` captures immutable initialState, but reset at 354–367 can use a different config, clears the history and records no reset config. After reset to 1.5/inverted, getTrace.initialState.config still reports 1/default; the first actual step uses 1.5/inverted, reset payload is empty. `replay_trace.mjs:73–105` regenerates a continuous fixture and only applies config_change events, ignoring gap/reset operations and original post-gap source positions. Fix supported trace/state/event chronology and prove a fresh reconstruction across gap/resume and non-default reset. It is acceptable to reject unsupported trace versions/contracts explicitly; silently ignoring supported recorded history is not acceptable.

**F03 details:** `maxObjDiff()` at replay_trace.mjs:27–33 converts missing expected properties to NaN differences, which never update the max from zero. Deleting all expected step-25 properties/features still returns numericalPass=true, max differences=0, imagePass=true and exit 0. Separately, changing contract.vRefUv from 50 to 5000 with the old expected result also returns allPassed=true because replay constructs the default engine and does not validate/consume most recorded contract fields. These two synthetic corruptions should fail. Matrix batch/isolation checks at run_proof_matrix.mjs:693–697 and 775 onward enforce MAPE but omit the declared max-channel/fraction limits; config comparison falls back to baseline step 40 for the changed run's step 25. Enforce all declared gates and align controls by source/event position. Do not loosen tolerances or replace numerical validation with image-only equality.

### Independent verification and preservation

- `node --test experiments/butterchurn-eeg-sandbox/mapping_core.test.mjs`: **exit 0, 6/6 passed** with pinned Node 24.21.0.
- Actual `run_proof_matrix.mjs`: **exit 0, 10/10 passed, zero page errors**, HeadlessChrome 149.0.7827.55 / WebGL2 / 320×180. Runner binds loopback port 0; no production backend or database involved. Fresh summary in `.artifacts/doe-104-review/cycle002/independent-matrix/`.
- Canonical author trace, fresh browser replay step 25: **exit 0**, feature/property diffs=0, image difference=0 and exact RGBA hash. Separate result `.artifacts/doe-104-review/cycle002/independent-replay.json`.
- Independent `core-probes.mjs`: **exit 1, four assertion failures** (duplicate source interval, non-finite config, poisoned ingestion, reset trace config). Initial scratch invocation failed module resolution due to a reviewer relative-path mistake; corrected before these reproductions. That initial error is not a product finding.
- `trace-altered-contract.json` and `trace-missing-numerical-values.json` each incorrectly **exit 0 / allPassed=true** in actual fresh browser replay. Results are saved separately under the reviewer artifact directory. These demonstrate false acceptance, not new successful coverage.
- Visually inspected only synthetic constant/large-control images; they show actual different preset imagery, not blank placeholders. This is structural/behavioral proof, not physiological interpretation or hardware acceptance.
- Author unit/frontend/Ruff/preservation-suite totals remain author-reported except the independent checks above. No reason to rerun all production suites with only isolated new code and guide changes. No hardware/private EEG, installs, builds, deployment, commits or pushes performed by reviewer.
- Before any execution, hashed all 31 submitted tracked/untracked files and captured reviewer history. Backed up all author synthetic receipts/screenshots because runner output paths are fixed. Saved independent results, then restored author files byte-for-byte; zero receipt differences. Before this append all 31 submission hashes matched. After append only this reviewer-owned log may differ; application/test/experiment code remains untouched by reviewer.

**Usable state / remaining work:** there is a runnable isolated real-preset proof with passing canonical browser/replay evidence. It is not yet robust enough to certify source-order/reset/provenance verification. Correct F01–F03 now, then advance to W05 and the already-authorized full implementation roadmap. No new human decision is needed.

### Copyable implementer handoff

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

## 2026-12-16T21:42:24-06:00 — Cycle 003 — independent corrective implementation review

**Verdict:** changes_requested for the remaining F03 verifier-consistency defect. **F01 and F02 resolved** for the reviewed isolated proof. Significant corrective code and positive numerical/browser evidence are verified; full W01–W04 acceptance remains pending F03. **Next actor:** Antigravity, focused code correction under UD-02/UD-03. No user decision/permission is needed; W05 and full W06–W11 remain already authorized, not abandoned.

**Reviewed submission:** IMPLEMENTER-RESPONSES.md section `2026-12-16T21:12:30-06:00 — Response to Cycle 002 — corrective implementation (F01–F03)`, current mapping core/replay/verifier tests/matrix, contract and guides, author `cycle002-fix` receipts and retained failed 10-Hz attempt. Read skill/handoffs, repo instructions, Cycle 002 findings, current work order/full roadmap/VC contracts/proof. Current branch/HEAD remains the same DOE-104 branch at `03eba5243d661715e8720ad43be97d5d7066f39f`; production source/dependencies unchanged in Git.

### Per-ID dispositions

| ID | Disposition | Verified outcome / remaining work |
| --- | --- | --- |
| F01 | resolved | Pre-mutation finite/config/order checks prevent the original duplicate interval, NaN state and poisoned-buffer failures. All original probes now pass; new boundary regressions pass. Scope is the stated synthetic input contract, not physical timing/contact acceptance. |
| F02 | resolved | Reset records actual initial configuration/payload; ordered sample/event operations reconstruct the tested non-default-reset plus gap/resume run in a fresh browser with zero feature/property/source-time/image differences. |
| F03 | partially_resolved; remains blocking | Original altered-contract and missing-field cases now fail closed; strict finite checks, identity/contract guards, all three image metrics and matched step-25 event controls improved. However finite but unsupported initial-state claims are ignored, and disagreement between duplicate checkpoint/step expectations is computed but not enforced. |
| W01 | verified for declared isolated contract | Control/clock/bounds contract and effective guard corrections are established; no whole-catalog or hardware claim. |
| W02 | verified for the one-preset mapping | Retains real preset machinery and useful authored mapping; root frontend/backend and dependencies remain unchanged. |
| W03 | partially_verified | Eleven supplied cases and both chosen fresh replays independently pass; proof acceptance still blocked by F03 false-positive provenance verification. |
| W04 | partially_verified | Focused regressions/provenance/guides exist. Add remaining negative verifier regression coverage and reconcile stale kickoff status text; do not declare acceptance prematurely. |
| W05–W11 | open, already authorized | Second mapping/preset and full application integration have not been reviewed or accepted here. |

### Remaining F03 — ignored or unenforced numerical provenance

`replay_trace.mjs:153–158` calls strictMaxObjDiff(initialState.properties, initialState.properties,...), which checks finiteness but cannot detect a supported-profile mismatch. The browser at lines 295–300 uses only initialState.config when constructing a new pane; declared properties are not restored. Independent current-trace probe changes only initialState.properties.q1 from 0 to **123**. **Actual fresh-browser CLI exits 0, allPassed=true, feature/property/image diff=0 and exact hash**, because it silently starts from zero rather than the declared state. This is the residual metadata-not-consumed/validated failure from F03, not new product scope.

Additionally lines 234–245 compute differences between checkpoint features/properties and the expected step but discard the returned maximum. Changing only checkpoints['25'].properties.q1 to **999** alongside the original step is accepted by validateTraceForReplay. Independent `remaining-verifier-probes.mjs` has two failing assertion checks for these cases. The first also has an actual browser false-pass receipt; the second is independently proved at validator level and supported by the discarded-return code path.

Required outcome: for the fixed supported mapping, explicitly validate relevant declared initial state against the actual supported initializer (or restore it if supported), and enforce checkpoint/step numerical agreement within the declared tolerance. A generic snapshot framework is unnecessary; rejecting unsupported initialization is sufficient. Add validator and CLI negative regressions using current-format traces, producing nonzero exits and allPassed=false; retain the valid canonical and reset/gap reconstruction paths. Do not weaken bounds or redesign resolved mapping/source logic.

### Independent checks and receipts

Pinned Node v24.21.0; isolated loopback HTTP port 0 and existing Chromium. Receipts are separate under `.artifacts/doe-104-review/cycle003/`.

- `node --test experiments/butterchurn-eeg-sandbox/mapping_core.test.mjs experiments/butterchurn-eeg-sandbox/verifier_negative.test.mjs .artifacts/doe-104-review/cycle002/core-probes.mjs`: **exit 0, 18/18 passed**, including the four original reviewer reproductions.
- `node experiments/butterchurn-eeg-sandbox/run_proof_matrix.mjs --out-dir .artifacts/doe-104-review/cycle003/matrix`: **exit 0, 11/11 passed, zero page errors**. HeadlessChrome 149.0.7827.55 / WebGL2 / 320×180. Synthetic gap/reset image inspected; real adapted preset imagery is present.
- Fresh canonical step 25 and non-default-reset/gap step 15 replays: **both exit 0**, step/config match, source-time diff=0, feature/property diff=0, MAPE=0, max-channel diff=0, changed-pixel fraction=0 and exact hash matches. Results `replay-step25.json` / `replay-gap-reset-step15.json`.
- Original reviewer altered-contract / missing-numerical traces: **both exit 1**, allPassed=false. The old missing-values artifact is rejected for missing current operations; current-format missing numeric coverage also passes in verifier_negative.test.mjs.
- New `trace-inconsistent-initial-state.json`: **incorrect exit 0 / allPassed=true** in `inconsistent-initial-state-result.json`. New `remaining-verifier-probes.mjs`: **exit 1, 0/2 passed**, both expected rejections absent.
- Author preservation/frontend/Ruff totals remain author-reported; no new production code requires wholesale full-suite reruns here. No hardware/private EEG, installs, builds, deployment, commits/pushes or application edits by reviewer.

**Fixture/evidence limit:** the below-resolution browser fixture is now 8 Hz, yielding an integer number of cycles per 64-sample window and isolating its quiet AC path with a constant mean. The retained 10-Hz attempt had q1=0 but a small nonzero signed-mean/color contribution (MAPE ≈0.0006033, max channel diff=6); it failed the strict three-metric comparison. This is disclosed, not lost evidence. Acceptance of the 8-Hz case does not establish that every sub-deadband waveform perturbation leaves every visual property unchanged. W05 should keep the mean/RMS distinction explicit; no global zero-response guarantee is accepted.

**Preservation:** hashed all 33 submission files and 64 prior author/reviewer artifacts before execution. All matched after tests and before this append; new test outputs use a separate review folder. Reviewer history prefix is preserved. Only this reviewer log, the next reviewer handoff and ignored technical receipts/probes are written; no implementer code/history is changed. Numeric values here are generated synthetic-test values, not personal EEG.

**Usable state / next step:** input validation and supported reset/gap reconstruction are now corrected, and the isolated one-preset proof runs with strong positive evidence. One narrow F03 integrity correction remains before W01–W04 acceptance and W05 handoff. Implement it now; no new approval or planning cycle is required.

### Copyable implementer handoff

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

## 2026-12-16T23:31:42-06:00 — Recheck of Cycle 003 — unchanged Cycle 002 submission

The user repeated the review request for implementer response `2026-12-16T21:12:30-06:00`. Compared all submitted file hashes against the Cycle 003 snapshot: no non-reviewer submission changes, and no Response to Cycle 003 exists. Retained the completed Cycle 003 rather than creating another numbered review.

Performed a focused repeat of the mapping_core, verifier_negative, original reviewer probes and remaining-verifier probes together under Node 24.21.0: **exit 1, 18/20 passed, two remaining F03 assertions failed**. The unchanged code still accepts an unsupported finite initial state and conflicting checkpoint/step expectations. F01/F02 remain resolved; F03 remains partially resolved and blocking. Prior actual browser matrix and dual fresh replay receipts remain applicable to the unchanged submission; they were not rerun for this recheck.

Next actor remains Antigravity for the actual corrective code/regression work in CYCLE-003-IMPLEMENTER-PROMPT.md, then a new Response to Cycle 003 and Cycle 004 review request. UD-02/UD-03 implementation/full-continuation authority persists. No app/experiment edits, private data, hardware, installs, commits or pushes by reviewer.


## 2026-12-16T23:49:17-06:00 — Cycle 004 — independent F03 closure and W01–W04 acceptance review

**Verdict:** `accepted` for the bounded isolated one-preset synthetic proof (**W01–W04**); **F03 resolved** (joining previously resolved **F01** and **F02**). **Next actor:** Antigravity, proceeding to already-authorized **W05** under existing **UD-02 / UD-03** authority. No new user approval is needed; **W06–W11** remain open and authorized after W05, and **DOE-102** empirical research / **DOE-103** physical headband validation remain separate and open.

**Reviewed submission:** `IMPLEMENTER-RESPONSES.md` section `2026-12-16T23:37:54-06:00 — Response to Cycle 003 — remaining F03 verifier correction`, actual current `experiments/butterchurn-eeg-sandbox/replay_trace.mjs`, `experiments/butterchurn-eeg-sandbox/verifier_negative.test.mjs`, `experiments/butterchurn-eeg-sandbox/mapping_core.mjs`, `experiments/butterchurn-eeg-sandbox/README.md`, `EXECUTION-WORK-ORDER.md`, `FULL-IMPLEMENTATION-ROADMAP.md`, tracked diffs in `experiments/README.md` and `docs/CAPABILITY-MAP.md`, and author receipts under `.artifacts/doe-104-sandbox/cycle003-fix/`. Branch remains `doe_104/document_eeg_to_butterchurn_mappings_and_preset_interpretation_pipelines` at HEAD `03eba5243d661715e8720ad43be97d5d7066f39f`; tracked diffs are strictly the two documentation rows (`2 insertions(+)`). Production `backend/`, `frontend/`, `package.json`, `package-lock.json`, `node_modules/`, `REVIEW-FEEDBACK.md`, prior author/reviewer receipts, and private recordings remain untouched.

### Per-ID dispositions

| ID | Disposition | Verified outcome / remaining scope |
| --- | --- | --- |
| **F01** | `resolved` (preserved) | Pre-mutation finite/config/source-chronology validation remains intact and passes all unit and Cycle 002 reviewer probes. |
| **F02** | `resolved` (preserved) | Post-reset `initialState.config`, reset payload provenance, and ordered `operations` replay remain intact and pass fresh-browser step-25 and gap/reset step-15 reconstruction. |
| **F03** | `resolved` | `validateTraceForReplay` now validates `trace.initialState` against `createInitialState(validateAndNormalizeConfig(trace.initialState.config))` (rejecting mismatched `stepIndex`, `eventIndex`, `signalRenderCount`, `lastSourceTimeSec`, `inGap`, `status`, or `properties` above `tol.numericalMaxAbsDiff`) and enforces `strictMaxObjDiff <= tol.numericalMaxAbsDiff` between `checkpoints[step]` and `expectedStep` for both `features` and `properties`. Focused validator and CLI negative regressions cover both defect classes on current operations-bearing traces and fail closed with nonzero exit and `allPassed: false`. |
| **W01–W04** | `accepted` (bounded isolated synthetic proof) | Isolated `_Mig_085` real-preset proof (`mig085_r02_rms_r01_mean_v1` on `butterchurn@2.6.7` / `butterchurn-presets@2.4.7`), pre-declared contract, 11-case synthetic WebGL2 matrix (Cycle 003 verified, runner unchanged), fail-closed fresh-run replay across config/gap/reset, negative verifier regressions, provenance/rollback guides, and synchronized status docs are verified. Does **not** establish multi-mapping/second-preset compliance (W05), whole-catalog coverage (W09), production integration (W07), or physical headband/biological validity (DOE-103/DOE-102). |
| **W05** | `open`, already authorized (next slice) | Second authored mapping in `_Mig_085`, audited and independently mapped second preset, cross-preset/cross-pane isolation, repeated VC-01–VC-04 checks, and keep/adapt/upgrade/replace recommendation. |
| **W06–W11** | `open`, already authorized | Concrete integration design (W06), local application binding/replay/provenance/catalog/E2E/closeout (W07–W11) under UD-03 after W05 review. |

### Independent verification and preservation

Pinned Node `v24.21.0`; isolated loopback HTTP (`port: 0`) and existing Chromium (`HeadlessChrome/149.0.7827.55`, WebGL2 `WebKit WebGL`, `320x180`). Reviewer outputs written separately under `.artifacts/doe-104-review/cycle004/`.

- `node --test experiments/butterchurn-eeg-sandbox/mapping_core.test.mjs experiments/butterchurn-eeg-sandbox/verifier_negative.test.mjs .artifacts/doe-104-review/cycle002/core-probes.mjs .artifacts/doe-104-review/cycle003/remaining-verifier-probes.mjs`: **exit 0, 22/22 passed** (including all 4 Cycle 002 core probes, both Cycle 003 remaining-verifier probes, and the new F03 validator/CLI regressions).
- `replay_trace.mjs` on `.artifacts/doe-104-review/cycle003/trace-inconsistent-initial-state.json --checkpoint 25 --out .artifacts/doe-104-review/cycle004/neg-inconsistent-initial-state.json`: **exit 1**, `validationError: "Unsupported initialState.properties: maxDiff=123 > 1e-12"`, `allPassed: false`.
- Independent CLI check on a current-format trace with mutated `checkpoints["25"].properties.q1 = 999` (`.artifacts/doe-104-review/cycle004/trace-disagreeing-checkpoint.json`): **exit 1**, `validationError: "Checkpoint 25 properties disagree with step 25: maxDiff=995.2507954091512 > 1e-12"`, `allPassed: false` (`neg-disagreeing-checkpoint.json`).
- Fresh browser replay of `.artifacts/doe-104-sandbox/cycle002-fix/trace-large-positive-control.json` at step 25 (`replay-step25.json`): **exit 0**, `numericalPass=true`, `stepAndConfigMatch=true`, `sourceTimeAbsDiff=0`, `maxPropertyAbsDiff=0`, `maxFeatureAbsDiff=0`, `imagePass=true`, `MAPE=0`, `maxChannelDiff=0`, `fractionPixelsDiffGt2=0`, `exactSha256Match=true` (`e49c5cb5742a40dc184313b54d2020212da21a76c5ed8c3ac4fb02a683fe35f8`).
- Fresh browser replay of `.artifacts/doe-104-sandbox/cycle002-fix/trace-gap-and-reset.json` at step 15 (`replay-gap-reset-step15.json`): **exit 0**, `numericalPass=true`, `stepAndConfigMatch=true`, `sourceTimeAbsDiff=0`, `maxPropertyAbsDiff=0`, `maxFeatureAbsDiff=0`, `imagePass=true`, `MAPE=0`, `maxChannelDiff=0`, `fractionPixelsDiffGt2=0`, `exactSha256Match=true` (`1ca30ebefe63edbe882e013e4c58e5c76019d92ddff56fd71b18527d00448eab`).
- **Not rerun (unchanged scope):** `run_proof_matrix.mjs` (unchanged since Cycle 003 independent 11/11 pass), production `vitest`, `pytest`, `ruff`, `prettier`, `tsc`, and `npm run e2e` (production code/dependencies unchanged). No hardware, private EEG, installs, builds, deployment, commits, pushes, or application edits by reviewer.
- **Disclosed limits preserved:** `03_below_resolution_tiny` uses an 8.0-Hz integer-cycle fixture isolating the AC RMS deadband; the retained 10-Hz attempt (`MAPE ≈ 0.0006033`, `maxChannelDiff = 6` via signed-mean leak) remains preserved and is not misrepresented as a global zero-response guarantee. All evidence is synthetic/headless-browser only, distinct from physical Muse headband acceptance (`DOE-103`).

### Copyable implementer handoff

```text
Continue DOE-104 / DOE-102 implementation in /Users/joshc/develop/museboard-doe-83.
Branch: doe_104/document_eeg_to_butterchurn_mappings_and_preset_interpretation_pipelines
Packet: /Users/joshc/develop/museboard-doe-83/docs/plans/2026-12-16--doe-104-butterchurn-eeg-mappings/
You are Antigravity, the implementer; the reviewer independently checks your work and Josh relays prompts between us. Do not spawn or message another agent automatically.

Read before editing:
- /Users/joshc/develop/museboard-doe-83/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md and its references/handoffs.md.
- Repo AGENTS.md and required project docs.
- Packet EXECUTION-WORK-ORDER.md (W05), FULL-IMPLEMENTATION-ROADMAP.md (UD-03), VISUALIZATION-CONTRACT.md (VC-01–VC-04), PROOF-OF-CONCEPT.md (VC-04 extension), PRESET-CATALOG.md / SOURCE-AUDIT.json, and MAPPING-METHODOLOGY-RESEARCH.md.
- REVIEW-FEEDBACK.md section “2026-12-16T23:49:17-06:00 — Cycle 004 — independent F03 closure and W01–W04 acceptance review” and your prior response “2026-12-16T23:37:54-06:00 — Response to Cycle 003 — remaining F03 verifier correction” in IMPLEMENTER-RESPONSES.md.

AUTHORITY & DISPOSITION: Cycle 004 resolved F03 and accepted W01–W04 for the bounded isolated one-preset synthetic proof. Under existing UD-02 / UD-03 authority, proceed directly to the already-authorized next slice: **W05**. No new user implementation permission is needed, and this is not a planning-only gate.

NEXT SLICE — complete W05 (multi-mapping + second-preset sandbox check & engine recommendation):
1. **Second authored mapping in `_Mig_085`:** Author a genuinely distinct second mapping inside `_Mig_085` that changes a real data/feature-to-visual-property rule (not merely a color palette tweak or seed) while retaining `_Mig_085`'s useful visual machinery. Keep explicit separation of mean vs AC RMS (or other clearly defined shared features) and make the mapping selection/switch a replayable configuration/event with declared bounds and tolerances before measuring.
2. **Audit and independently map one structurally different second preset:** Select one structurally different stock preset from `butterchurn-presets@2.4.7` (with different useful visual control targets than `_Mig_085`). Produce a real control/shader/equation audit (recording any `sampler_noise_*`, `rand_*`, `time`, or unreachable controls explicitly) and implement an independently authored mapping that reuses shared EEG feature processing where appropriate without forcing `_Mig_085`'s interpretation.
3. **Cross-preset & cross-pane independence:** Prove in actual headless Chromium WebGL2 that running simultaneous panes (e.g., `_Mig_085` mapping A vs `_Mig_085` mapping B, and `_Mig_085` vs the second preset) exhibits zero cross-pane or cross-preset state/config/RNG leakage, and that changing one pane's mapping/config/input does not alter the other.
4. **Repeat VC-01–VC-04 verification & fail-closed reconstruction:** Exercise positive control (above-resolution response in the documented target properties), bounded small-input behavior (keep mean vs RMS deadband distinctions explicit; do not claim a global zero-response guarantee from an integer-cycle AC fixture), delivered noise, missing/resume without fabricated signal effects, batching/render-cadence invariance, and fresh-process trace reconstruction for both the alternate `_Mig_085` mapping and the second preset. Generalize/dispatch `replay_trace.mjs` validation by `mappingId` / `presetName` while preserving all F01–F03 fail-closed guards and adding focused unit + negative verifier regressions for the new mappings/preset.
5. **Evidence-backed keep/adapt/upgrade/replace recommendation:** Document a concrete engine/control recommendation across both audited presets (comparing installed `butterchurn@2.6.7` adaptation, a compatible pinned upgrade route, and replacement against control access, shader-randomness handling, isolation, determinism, and maintenance burden) to feed directly into W06 integration design.

PRESERVE & BOUNDARIES:
- Keep all W01–W04 accepted behavior, `mapping_core.test.mjs`, `verifier_negative.test.mjs`, and prior receipts (`.artifacts/doe-104-sandbox/`, `.artifacts/doe-104-review/`) intact; write new W05 receipts to a separate `--out-dir` (e.g. `.artifacts/doe-104-sandbox/w05/`).
- Keep work isolated under `experiments/butterchurn-eeg-sandbox/` (no production `backend/`, `frontend/`, `package.json`, `package-lock.json`, or `node_modules/` edits in W05; default-runtime changes belong to W06/W07).
- Preserve `REVIEW-FEEDBACK.md`, DOE-96 fixes, unrelated packet files, active processes, and private recordings. Use pinned Node `v24.21.0` and existing Chromium (loopback HTTP `port: 0`). No hardware, private EEG, SDK/system installs, model inference, deployment, commits, pushes, or tags.
- Update `experiments/butterchurn-eeg-sandbox/README.md`, `experiments/README.md`, `docs/CAPABILITY-MAP.md`, and implementer-owned packet status lines honestly (keep W06–W11, whole-catalog coverage, and DOE-103 physical validation open).

Append a timestamped “Response to Cycle 004 — W05 multi-mapping and second-preset sandbox proof” to IMPLEMENTER-RESPONSES.md with per-ID author dispositions, actual changed/added files, exact commands/exits, artifact paths, retained failures, limitations, and engine recommendation summary. Do not edit REVIEW-FEEDBACK.md or declare reviewer acceptance. End with a filled, fenced prompt for independent Cycle 005 review naming your exact response section and evidence, after which W06–W11 continue under UD-03.
```


## 2026-12-17T00:16:33-06:00 — Cycle 005 — independent W05 multi-mapping, second-preset, and engine-recommendation review

**Verdict:** `accepted` for bounded **W05** (two authored mappings in `_Mig_085`, audited and independently mapped second preset `Zylot - Star Ornament`, simultaneous multi-pane cross-mapping/cross-preset WebGL2 isolation, generalized fail-closed verification, and Route A engine recommendation). No new blocking findings. **Next actor:** Antigravity, proceeding directly to already-authorized **W06** (concrete local application integration design) under **UD-03**. No new user approval is needed; **W07–W11**, whole-catalog coverage, **DOE-102** empirical research, and **DOE-103** physical headband validation remain open.

**Reviewed submission:** `IMPLEMENTER-RESPONSES.md` section `2026-12-17T00:08:00-06:00 — Response to Cycle 004 — W05 multi-mapping and second-preset sandbox proof`, `CONTRACT-W05.md`, `audit-zylot-star-ornament.json`, `ENGINE-RECOMMENDATION.md`, `mapping_core.mjs`, `mig085_adapter.mjs`, `star_ornament_adapter.mjs`, `sandbox_page.html`, `replay_trace.mjs`, `run_w05_matrix.mjs`, `w05_sandbox.test.mjs`, `experiments/butterchurn-eeg-sandbox/README.md`, `EXECUTION-WORK-ORDER.md`, `FULL-IMPLEMENTATION-ROADMAP.md`, tracked diffs in `experiments/README.md` and `docs/CAPABILITY-MAP.md`, and author W05 receipts/screenshots (including retained failed attempts 1 and 2) under `.artifacts/doe-104-sandbox/w05/`. Branch remains `doe_104/document_eeg_to_butterchurn_mappings_and_preset_interpretation_pipelines` at HEAD `03eba5243d661715e8720ad43be97d5d7066f39f`; tracked diffs are strictly the two documentation rows (`2 insertions(+)`). Production `backend/`, `frontend/`, `package.json`, `package-lock.json`, `node_modules/`, `REVIEW-FEEDBACK.md`, prior receipts, and private recordings remain untouched.

### Per-ID dispositions

| ID | Disposition | Verified outcome / remaining scope |
| --- | --- | --- |
| **W01–W04 & F01–F03** | `accepted` / `resolved` (preserved) | All prior unit/negative/Cycle 002–003 probes pass, and Cycle 002 backward-compatible step-25 replay passes with exact numerical and SHA-256 parity. |
| **W05.1 (`_Mig_085` Mapping B)** | `accepted` | `mig085_r05_centroid_r03_band_v1` genuinely shifts `_Mig_085` to shared 64-point Hann DFT spectral centroid (`energyGate` -> `q1`, `q8` alpha inversion) and `8–12 Hz` alpha band power (`zoom`/brightness), separates equal-RMS `24 Hz` vs `8 Hz` (`MAPE = 15.4322`), keeps `±2 µV` bounded (`maxDeltaQ1 <= 0.025`, `MAPE = 1.0811 < 0.5 * 11.5037`), and records transactional intra-preset `mapping_change` events cleanly (including clearing `q8 -> 0` when switching back to Mapping A). |
| **W05.2 (`Zylot - Star Ornament`)** | `accepted` | Independently verified stock preset structure (`enabledWaves=0`, `enabledShapes=4`, `hasPixelEqs=true`, empty `warp`/`comp` shaders). `star_ornament_r02_orbit_r01_shift_v1` drives central star + 3 orbiting satellites + `pixel_eqs` over shared Float64 features, passing no-input, constant, 8-Hz sub-deadband, small (`maxDeltaOrbit <= 0.025`, `MAPE = 0.0285`), positive control (`MAPE = 18.2127`), noisy, gap/resume (`MAPE = 0`), batching (`16`/`64`/`128`, `MAPE = 0`), and matched-checkpoint `config_change` (`MAPE = 12.9801`) checks. |
| **W05.3 (Multi-pane & cross-preset isolation)** | `accepted` | Simultaneous WebGL2 panes (`_Mig_085` Mapping A vs Mapping B, and `_Mig_085` Mapping B vs `Zylot - Star Ornament` with gap + `config_change`) independently verified at `stateDiff = 0`, `imageMape = 0`. |
| **W05.4 (Generalized fail-closed replay & regressions)** | `accepted` | `replay_trace.mjs` dispatches by `mappingId`/`presetName`, validates spectral contract parameters, rejects cross-preset `mapping_change` operations and `initialState.mappingId` mismatches, and reconstructs all three traces in fresh browser processes with `0` numerical/image diff and exact RGBA SHA-256 matches. |
| **W05.5 (Engine recommendation)** | `accepted` | Route A (adapt installed `butterchurn@2.6.7` via public `loadPreset` JS closures + host-side Float64 feature/state engine + explicit static/runtime preset shader-noise audit/allowlist) is well-supported by two structurally distinct presets and honestly scopes its GLSL shader-noise boundary (`sampler_noise_*`/`rand_*`/`time`) for W06/W09. |
| **W06** | `open`, already authorized (next slice) | Concrete local application integration design under Route A (module boundaries, contracts, shader-noise compliance gate, replay/provenance storage/bounds, UI control/lineage surfaces, removal path, compatibility/acceptance tests) prior to W07 production edits. |
| **W07–W11** | `open`, already authorized | Production integration (W07), usable explanations/provenance (W08), full catalog audit/coverage (W09), end-to-end app checks (W10), and honest closeout (W11) under UD-03 after W06 review. |

### Independent verification and preservation

Pinned Node `v24.21.0`; isolated loopback HTTP (`port: 0`) and existing Chromium (`HeadlessChrome/149.0.7827.55`, WebGL2 `WebKit WebGL`, `320x180`). Reviewer outputs written separately under `.artifacts/doe-104-review/cycle005/`.

- `node --test` on `mapping_core.test.mjs`, `verifier_negative.test.mjs`, `w05_sandbox.test.mjs`, Cycle 002 `core-probes.mjs`, and Cycle 003 `remaining-verifier-probes.mjs`: **exit 0, 27/27 passed**.
- Independent stock preset audit of `Zylot - Star Ornament` (`butterchurn-presets@2.4.7`): confirmed `enabledWaves=0`, `enabledShapes=4`, `hasPixelEqs=true`, `warp=""`, `comp=""`.
- Independent Cycle 005 edge-case probes (`.artifacts/doe-104-review/cycle005/w05-probes.mjs`): **exit 0, 4/4 passed** (altered `bandPowerRefUv2`/`spectralPowerFloorUv2` rejected; cross-preset `mapping_change` op and `initialState.mappingId` mismatch rejected; `±2 µV` per-step delta `<= 0.025` for both Mapping B and Star Ornament; Mapping B -> Mapping A switch cleanly clears `a.q8` to `0`).
- Independent `run_w05_matrix.mjs --out-dir .artifacts/doe-104-review/cycle005/w05-matrix`: **exit 0, 6/6 passed, `pageErrors: []`**. Visually inspected `mig085-mappingB-24hz-step20.png` and `star-ornament-large-step20.png`; both render genuine, structurally distinct Butterchurn preset imagery.
- Independent fresh-process `replay_trace.mjs` runs into `.artifacts/doe-104-review/cycle005/`:
  - `trace-mig085-mapping-switch.json` step 20 (`replay-mig085-switch-step20.json`): **exit 0**, `maxPropertyAbsDiff=0`, `maxFeatureAbsDiff=0`, `MAPE=0`, `maxChannelDiff=0`, `fractionPixelsDiffGt2=0`, `exactSha256Match=true` (`b868d3e5d8ed52ef74bef9bf7df19be32eee96259317b48dfe3c98a0034db314`).
  - `trace-star-ornament.json` step 20 (`replay-star-ornament-step20.json`): **exit 0**, `maxPropertyAbsDiff=0`, `maxFeatureAbsDiff=0`, `MAPE=0`, `maxChannelDiff=0`, `fractionPixelsDiffGt2=0`, `exactSha256Match=true` (`e99de9aa2c4eb28e5bad15747be91dae1a2f03b12dcea79b3e28370e372d1fe8`).
  - Cycle 002 `trace-large-positive-control.json` step 25 (`replay-cycle002-compat-step25.json`): **exit 0**, `maxPropertyAbsDiff=0`, `maxFeatureAbsDiff=0`, `MAPE=0`, `maxChannelDiff=0`, `fractionPixelsDiffGt2=0`, `exactSha256Match=true` (`e49c5cb5742a40dc184313b54d2020212da21a76c5ed8c3ac4fb02a683fe35f8`).
- **Not rerun (unchanged scope):** `run_proof_matrix.mjs`, production `vitest`, `pytest`, `ruff`, `prettier`, `tsc`, and `npm run e2e` (production code/dependencies unchanged). No hardware, private EEG, installs, builds, deployment, commits, pushes, or application edits by reviewer.
- **Disclosed limits preserved:** Two audited presets (three mappings) on synthetic `AF7` `µV` waveforms (`320x180` WebGL2); `8.0 Hz` integer-cycle sub-deadband fixture scope remains explicit; custom-shader presets with `sampler_noise_*`/`rand_*`/`time` are not overridden by JS closures alone and require an explicit W06/W09 gate; DOE-102 empirical research and DOE-103 physical headband validation remain open.

### Copyable implementer handoff

```text
Continue DOE-104 / DOE-102 in /Users/joshc/develop/museboard-doe-83.
Branch: doe_104/document_eeg_to_butterchurn_mappings_and_preset_interpretation_pipelines
Packet: /Users/joshc/develop/museboard-doe-83/docs/plans/2026-12-16--doe-104-butterchurn-eeg-mappings/
You are Antigravity, the implementer; the reviewer independently checks your work and Josh relays prompts between us. Do not spawn or message another agent automatically.

Read before editing:
- /Users/joshc/develop/museboard-doe-83/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md and its references/handoffs.md.
- Repo AGENTS.md and required project docs.
- Packet FULL-IMPLEMENTATION-ROADMAP.md (UD-03, W06–W11), EXECUTION-WORK-ORDER.md, VISUALIZATION-CONTRACT.md (VC-01–VC-04), PRESET-CATALOG.md / SOURCE-AUDIT.json, and experiments/butterchurn-eeg-sandbox/ENGINE-RECOMMENDATION.md.
- REVIEW-FEEDBACK.md section “2026-12-17T00:16:33-06:00 — Cycle 005 — independent W05 multi-mapping, second-preset, and engine-recommendation review” and your prior response “2026-12-17T00:08:00-06:00 — Response to Cycle 004 — W05 multi-mapping and second-preset sandbox proof” in IMPLEMENTER-RESPONSES.md.
- Inspect the actual current production visualization architecture (`frontend/src/visualization/`, especially `frontend/src/visualization/plugins/butterchurn/`, `TransformBinder`, replay/session hooks, and relevant `backend/visualization/` contracts) before designing W06.

AUTHORITY & DISPOSITION: Cycle 005 accepted W05 (multi-mapping, second preset, simultaneous WebGL2 isolation, generalized fail-closed verification, and Route A engine recommendation). Under existing UD-03 authority, proceed directly to **W06 — Concrete integration design and evidence-backed engine decision** so W07–W11 implementation can proceed cleanly once W06 design passes technical review. No new user implementation permission is needed.

NEXT SLICE — complete W06 (concrete integration design; design artifact slice before W07 production edits):
Write a concrete, inspectable integration design document in the packet (e.g., `docs/plans/2026-12-16--doe-104-butterchurn-eeg-mappings/W06-INTEGRATION-DESIGN.md`) grounded in the actual current MuseBoard `frontend/src/visualization/` and `backend/visualization/` code, covering:
1. **Engine decision & removal path (Route A):** Pin `butterchurn@2.6.7` / `butterchurn-presets@2.4.7` closure-injection architecture, exact feature flag / opt-out / rollback path, and why Route B/C are deferred (with explicit trigger conditions if W09 catalog audit hits an unacceptable shader-noise wall).
2. **Exact module & contract boundaries:** Specify exact frontend (and any minimal additive backend, if genuinely needed) modules, TypeScript interfaces, and data flow connecting existing MuseBoard live-shaped and recorded-shaped EEG streams (and existing replay/session controls) to the host-side Float64 feature/state engine and per-preset closure adapters. Preserve DOE-96 inactivity guards, existing scientific panes, capture/marker contracts, and raw recordings.
3. **Preset compliance & shader-noise gate (for W07 & W09):** Define the exact static + runtime audit rules (`sampler_noise_*`, `rand_frame`, `rand_preset`, `time`, `baseVals.warp`, `baseVals.wave_a`, `blendTime > 0`) and explicit disposition taxonomy (`compliant_closure_adapted`, `shader_adapted_with_provenance`, `unsupported_excluded`) so un-audited or decorative-noise presets can never silently run as EEG-driven sandboxes.
4. **Authorable mapping configuration, events & lineage/replay (W07 & W08 readiness):** Specify the versioned mapping/config/event schema (`mapping_change`, `config_change`, `gap_start`, `gap_end`, `reset`, `marker`), initial/reset semantics, source-time clock integration with MuseBoard's existing replay/live sources, bounded storage/privacy rules (no per-pixel logging by default; private EEG stays local/ignored), and the user-facing controls & lineage-inspection UI needed in W07/W08 without inventing unrequested features (no node-graph editor, trained model, or clinical claims).
5. **Compatibility & acceptance test plan (for W07–W10):** Specify exact unit, negative-verifier, Vitest, Playwright/WebGL2, and existing DOE-96 preservation checks that W07–W10 must pass, keeping synthetic/browser acceptance strictly separate from physical DOE-103 headband validation.

PRESERVE & BOUNDARIES:
- W06 is a **design-and-specification slice**: do **not** modify production `backend/`, `frontend/`, `package.json`, `package-lock.json`, `node_modules/`, or `experiments/butterchurn-eeg-sandbox/` code yet (unless a tiny read-only inventory script is needed; if so, keep it isolated and documented).
- Preserve `REVIEW-FEEDBACK.md`, all W01–W05 accepted code/receipts, DOE-96 fixes, unrelated packet files, and private recordings. No hardware, private EEG, SDK/system installs, model inference, deployment, commits, pushes, or tags.
- Synchronize implementer-owned packet status lines (`EXECUTION-WORK-ORDER.md`, `FULL-IMPLEMENTATION-ROADMAP.md`) honestly (marking W05 accepted in Cycle 005 and W06 design submitted for Cycle 006 review; W07–W11 open).

Append a timestamped “Response to Cycle 005 — W06 local application integration design” to IMPLEMENTER-RESPONSES.md with per-ID author dispositions, actual added/updated files, exact production files inspected, any genuine unresolved product decisions (or explicitly state none), and remaining W07–W11 scope. Do not edit REVIEW-FEEDBACK.md or declare reviewer acceptance. End with a filled, fenced prompt for independent Cycle 006 review of W06, after which W07 production implementation begins under UD-03.
```


## 2026-12-17T00:31:47-06:00 — Cycle 006 — independent W06 integration design technical review

**Verdict:** `accepted` (with two explicit W07 implementation conditions noted below; no blocking design findings and no extra design-only cycle needed). **Next actor:** Antigravity, proceeding directly to already-authorized **W07 + W08** (production local application integration, binding/replay, and usable mapping explanations/provenance UI) under **UD-03**. No new user approval is needed; **W09–W11**, whole-catalog coverage, **DOE-102** empirical research, and **DOE-103** physical headband validation remain open.

**Reviewed submission:** `IMPLEMENTER-RESPONSES.md` section `2026-12-17T00:29:00-06:00 — Response to Cycle 005 — W06 local application integration design`, `W06-INTEGRATION-DESIGN.md`, `EXECUTION-WORK-ORDER.md`, and `FULL-IMPLEMENTATION-ROADMAP.md`. Cross-checked against actual production code: `frontend/src/visualization/contracts.ts`, `frontend/src/visualization/experiment-serializer.ts`, `frontend/src/visualization/plugins/butterchurn/{config,index,renderer}.ts`, and `backend/visualization/experiment_store.py`. Branch remains `doe_104/document_eeg_to_butterchurn_mappings_and_preset_interpretation_pipelines` at HEAD `03eba5243d661715e8720ad43be97d5d7066f39f`; tracked diffs remain strictly the two documentation rows (`2 insertions(+)`). Zero edits to `backend/`, `frontend/`, `package.json`, `package-lock.json`, `node_modules/`, `experiments/butterchurn-eeg-sandbox/`, or `REVIEW-FEEDBACK.md`.

### Per-ID dispositions

| ID | Disposition | Verified outcome / remaining scope |
| --- | --- | --- |
| **W01–W05 & F01–F03** | `accepted` / `resolved` (preserved) | Standalone sandbox oracle and prior receipts remain untouched. |
| **W06 (Integration Design)** | `accepted` (with 2 W07 conditions) | Concrete, grounded Route A design covering pinned dependencies/rollback, exact frontend module tree (`plugins/butterchurn/sandbox/`), zero backend API/SQLite schema changes (respecting `FORBIDDEN_MANIFEST_KEYS`), static+runtime preset shader-noise gate (`compliant_closure_adapted`, `shader_adapted_with_provenance`, `unsupported_excluded`), bounded lineage buffer (`256` steps / `500` events, zero per-pixel logging), UI surfaces, and W07–W10 test plan. |
| **W07–W08** | `open`, already authorized (next slice) | Implement the Route A Butterchurn sandbox in `frontend/src/visualization/plugins/butterchurn/` (plus minimal `contracts.ts` / serializer wiring), HUD/SettingsDrawer/`MappingInfoPopover` lineage & event disclosures, and full unit/Vitest/check/build/WebGL2 E2E verification. |
| **W09–W11** | `open`, already authorized | Full catalog audit/coverage (W09), end-to-end app acceptance (W10), and honest closeout (W11) under UD-03 after W07–W08 review. |

### Independent verification and two concrete W07 implementation conditions

- **Independent stock shader scan (`butterchurn-presets@2.4.7`, Node `v24.21.0`):** confirmed exact counts reported in W06 (`total: 100`, `emptyShaders: 14`, `cleanCustomShaders: 33` → `47` noise/time-free presets, `shaderTimeOnly: 8`, `shaderNoiseOrRand: 45`).
- **Production contract cross-check:** confirmed `backend/visualization/experiment_store.py` `FORBIDDEN_MANIFEST_KEYS` and `frontend/src/visualization/contracts.ts` `TimeSeriesFrame` / `VisualizationPluginDescriptor` match the design.
- **Condition C1 (wire `migrateConfig` and `configSchemaVersion` in load/save paths):** Independent grep of `frontend/src/visualization/` showed `descriptor.migrateConfig` is declared on `VisualizationPluginDescriptor` (`contracts.ts:498`) but is **not yet invoked** by the experiment load/restore path, and `experiment-serializer.ts:233` hard-codes `loaded?.configSchemaVersion ?? 1`. In W07, wire `migrateConfig` during experiment restore (when `paneSpec.configSchemaVersion < descriptor.configSchemaVersion`), serialize `descriptor.configSchemaVersion` on save, AND ensure `validateButterchurnConfig(raw)` still normalizes legacy v1 configs cleanly if called directly.
- **Condition C2 (keep WebGL `visualizer.render()` strictly inside `render(tick)`, never directly inside `ingest()`):** In `W06-INTEGRATION-DESIGN.md` §2.2, `ingest()` is described as calling `visualizer.render()` for each emitted step. To preserve DOE-96 / F11 / F13 / F25 guarantees unconditionally when paused, hidden, context-lost, or in a terminal slot state, `ingest()` (and `onConfigChange()` / `mapping_change`) must only enqueue emitted step property snapshots into the renderer, and `render(tick)` must drain that queue strictly once per emitted step only when `!paused && !isStaleInput && visible && !contextLost && !hasTerminalBoundSlot()` — guaranteeing `0` `visualizer.render()` calls while paused/stale/hidden/terminal AND exact 1-render-per-step cadence invariance while active.

### Copyable implementer handoff

```text
Continue DOE-104 / DOE-102 in /Users/joshc/develop/museboard-doe-83.
Branch: doe_104/document_eeg_to_butterchurn_mappings_and_preset_interpretation_pipelines
Packet: /Users/joshc/develop/museboard-doe-83/docs/plans/2026-12-16--doe-104-butterchurn-eeg-mappings/
You are Antigravity, the implementer; the reviewer independently checks your work and Josh relays prompts between us. Do not spawn or message another agent automatically.

Read before editing:
- /Users/joshc/develop/museboard-doe-83/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md and its references/handoffs.md.
- Repo AGENTS.md and required project docs.
- Packet W06-INTEGRATION-DESIGN.md, FULL-IMPLEMENTATION-ROADMAP.md (UD-03, W07–W08), EXECUTION-WORK-ORDER.md, and VISUALIZATION-CONTRACT.md (VC-01–VC-04).
- REVIEW-FEEDBACK.md section “2026-12-17T00:31:47-06:00 — Cycle 006 — independent W06 integration design technical review” (including Conditions C1 and C2) and your prior response “2026-12-17T00:29:00-06:00 — Response to Cycle 005 — W06 local application integration design” in IMPLEMENTER-RESPONSES.md.

AUTHORITY & DISPOSITION: Cycle 006 accepted W06 (`W06-INTEGRATION-DESIGN.md`) with two concrete W07 implementation conditions (C1 and C2). Under existing UD-03 authority, proceed directly to **W07 + W08 production implementation** in MuseBoard's local frontend visualization plugin (`frontend/src/visualization/`). No new user implementation permission is needed.

NEXT SLICE — complete W07 (local application binding/replay integration) + W08 (usable mapping explanations & reconstructible provenance UI):
1. **Shared contract & experiment serializer wiring (Condition C1):**
   - Widen `VisualizationPluginDescriptor.configSchemaVersion` in `frontend/src/visualization/contracts.ts` from `1` to `number` (keeping `contractVersion: 1` and all other plugins at `configSchemaVersion: 1`).
   - Wire `descriptor.migrateConfig(paneSpec.configSchemaVersion, paneSpec.pluginConfig)` into the experiment restore/load path when `paneSpec.configSchemaVersion < descriptor.configSchemaVersion`, and serialize `descriptor.configSchemaVersion` in `frontend/src/visualization/experiment-serializer.ts` when saving. Also make `validateButterchurnConfig(raw)` safely handle legacy v1 config objects if called directly.
2. **Production Route A sandbox modules (`frontend/src/visualization/plugins/butterchurn/sandbox/`):**
   - Implement `types.ts`, `audit-gate.ts` (static + runtime shader-noise/rand/time & baseVals compliance gate enforcing `compliant_closure_adapted`, `shader_adapted_with_provenance`, `unsupported_excluded`), `features.ts` (64-sample Float64 + Hann DFT), `engine.ts` (`ButterchurnSandboxEngine` with transactional validation, `mapping_change`, `config_change`, `gap_start`/`gap_end`, `reset`, `marker`, and bounded FIFO lineage ring `maxSteps=256`, `maxEvents=500`, zero per-pixel logging), `adapters/mig085.ts` (Mapping A + Mapping B), `adapters/star-ornament.ts`, and `registry.ts`.
3. **Production `plugins/butterchurn/{config,index,renderer}.ts` integration (Condition C2):**
   - Advance `butterchurnPlugin` to `configSchemaVersion: 2` (`ButterchurnConfig`: `presetName`, `mappingId`, `vRefUv`, `deadbandUv`, `phaseGain`, `colorPaletteMode`; `BUTTERCHURN_CONFIG_FIELDS`; `migrateConfig(1, raw)` with explicit fallback disclosure when a legacy preset is excluded).
   - Integrate `ButterchurnSandboxEngine` and the audited closure adapters into `ButterchurnRenderer` using neutral `Uint8Array(1024).fill(128)` audio levels and `blendTime = 0`.
   - **Condition C2 (DOE-96 preservation):** Do **not** invoke `visualizer.render()` directly inside `ingest()` or `onConfigChange()`. Queue emitted step property snapshots from `ingest()` / `config_change` / `mapping_change` and drain them strictly inside `render(tick)` (one `visualizer.render({ audioLevels: NEUTRAL, elapsedTime: 1 / 30 })` per emitted step, followed by `captureFrozenSnapshot()`), only when `!paused && !isStaleInput && tick.hasReceivedAnyData !== false && !tick.inactiveReason && visible && !contextLost && !hasTerminalBoundSlot()`. Extra RAF ticks with no queued step must execute **0** `visualizer.render()` calls.
   - Handle `discontinuityBeforeFirstSample !== "none"`, `vizTransportDropCountBeforeBatch > 0`, `gapped`/`ended` slots, `reset` (`seek`/`loop_wrap`/`source_switch`/`source_discontinuity`), and `onMarkersChange` cleanly without inventing samples.
4. **User-facing HUD, `SettingsDrawer`, and W08 lineage/provenance UI:**
   - Pane HUD: audited **Preset** selector (showing only compliant presets from `registry.ts`) and **Mapping** selector (lists authored mappings for the active preset, emitting replayable `mapping_change` + persisting via `onConfigUpdate`).
   - `SettingsDrawer`: consumes `BUTTERCHURN_CONFIG_FIELDS` (`vRefUv`, `deadbandUv`, `phaseGain`, `colorPaletteMode`) and updated `BUTTERCHURN_CAPABILITIES`.
   - `MappingInfoPopover` ⓘ / `describeMapping()`: surfaces active preset, `mappingId`, window/scale/deadband spec, compliance disposition, exact feature-to-property equations, recent replayable event history (`mapping_change`, `config_change`, `gap_start`, `gap_end`, `reset`, `marker`), optional user-triggered synthetic/metadata lineage JSON export (no raw EEG arrays / no pixels), and explicit `N13`/`N14`/exploratory caveats.
5. **Verification & preservation (full production quality gates):**
   - Add focused Vitest unit & negative-verifier suites for `sandbox/{features,engine,audit-gate}`, `config.ts` (`migrateConfig`), and `renderer.ts` (including DOE-96 pause/stale/gap/reset freeze, extra-RAF-tick `0`-render invariance, cross-pane isolation, and legacy v1 experiment restore).
   - Run `npm run test:frontend`, `npm run check:frontend`, `npm run build`, and `uv run --no-sync pytest backend/tests/visualization/ --no-cov -v` (confirming `FORBIDDEN_MANIFEST_KEYS` and zero backend regression).
   - Add and run a focused Playwright WebGL2 E2E test (`e2e/visualization-butterchurn-sandbox.spec.ts`) exercising live-shaped/recorded-shaped synthetic streams, preset/mapping switching, simultaneous-pane isolation, pause/gap freeze, and experiment save/reload — plus keep existing `experiments/butterchurn-eeg-sandbox/` (`27/27`) passing.

PRESERVE & BOUNDARIES:
- Zero backend API/SQLite schema changes unless genuinely unavoidable (W06 confirmed none needed); zero `package.json`, `package-lock.json`, or `node_modules/` edits.
- Check active recording state before any command that starts/reloads an API; never touch private recordings or `MUSEBOARD_DB` personal data (use isolated/temporary test DBs for E2E).
- Preserve `REVIEW-FEEDBACK.md`, all W01–W05 sandbox files/receipts, DOE-96 fixes, unrelated packet files, and scientific panes. No hardware, private EEG, SDK/system installs, model inference, deployment, commits, pushes, or tags.
- Update `docs/CAPABILITY-MAP.md` and implementer-owned packet status lines (`EXECUTION-WORK-ORDER.md`, `FULL-IMPLEMENTATION-ROADMAP.md`) honestly (keeping W09 catalog audit, W10 full E2E pass, W11 closeout, DOE-102, and DOE-103 open).

Append a timestamped “Response to Cycle 006 — W07/W08 local application integration and lineage UI” to IMPLEMENTER-RESPONSES.md with per-ID author dispositions (including C1 and C2), actual changed/added files, exact commands/exits, artifact paths, retained failures, and open limits. Do not edit REVIEW-FEEDBACK.md or declare reviewer acceptance. End with a filled, fenced prompt for independent Cycle 007 review, after which W09–W11 continue under UD-03.
```


## 2026-12-17T01:35:00-06:00 — Cycle 007 — independent W07 + W08 local application integration and lineage UI review

**Verdict:** `accepted` for bounded **W07 + W08** (Condition C1 migration/versioning, Condition C2 DOE-96 queued `render(tick)`, Route A production sandbox & shader-noise compliance gate, HUD Preset/Mapping selectors, `SettingsDrawer`, ⓘ equations/events/caveats, and bounded JSON lineage export without raw EEG or pixels). Zero blocking defects; one non-blocking test-timeout hygiene note (`Phase3WorkspaceHost.test.tsx:152` under `vitest --coverage`) carried into the next slice. **Next actor:** Antigravity, proceeding directly to already-authorized **W09** (`PRESET-CATALOG.md` full `butterchurn-presets@2.4.7` catalog audit, classification, and expanded compliant coverage) under **UD-03**. No new user approval is needed; **W09–W11**, whole-catalog coverage, **DOE-102** empirical research, and **DOE-103** physical headband validation remain open.

**Reviewed submission:** `IMPLEMENTER-RESPONSES.md` section `2026-12-17T01:24:05-06:00 — Response to Cycle 006 — W07/W08 local application integration and lineage UI`, framework files (`contracts.ts`, `experiment-serializer.ts`, `pane-slot-patches.ts`, `useVisualizationPane.ts`, `pane-binding-helpers.ts`, `pane-sync.ts`, `pane-transport.ts`), Butterchurn Plugin 02 Route A files (`config.ts`, `index.ts`, `renderer.ts`, `renderer-dom.ts`, `renderer-events.ts`, `sandbox/{types,audit-gate,features,properties,engine,registry,sandbox.test}.ts`, `sandbox/adapters/{mig085,star-ornament}.ts`), updated Vitest/Playwright suites (`butterchurn.test.tsx`, `f23-f25-regressions.test.tsx`, `doe96-*.test.tsx`, `e2e/visualization-butterchurn-sandbox.spec.ts`, `e2e/visualization.spec.ts`), and docs (`docs/CAPABILITY-MAP.md`, `EXECUTION-WORK-ORDER.md`, `FULL-IMPLEMENTATION-ROADMAP.md`). Branch remains `doe_104/document_eeg_to_butterchurn_mappings_and_preset_interpretation_pipelines`. Verified zero edits to `backend/`, `package.json`, `package-lock.json`, `node_modules/`, `experiments/butterchurn-eeg-sandbox/`, and prior `REVIEW-FEEDBACK.md` history.

### Per-ID dispositions

| ID | Disposition | Verified outcome / remaining scope |
| --- | --- | --- |
| **W01–W06 & F01–F03** | `accepted` / `resolved` (preserved) | Standalone sandbox oracle (`21/21` unit/negative tests passing) and `W06-INTEGRATION-DESIGN.md` remain untouched. |
| **Condition C1 (Schema & Migration)** | `resolved` | `VisualizationPluginDescriptor.configSchemaVersion` widened to `number` (`contractVersion: 1` preserved; all other plugins remain v1). `reconstructOnePane` (`experiment-serializer.ts`) and lazy-mount `mountLoadedDescriptor` (`pane-slot-patches.ts`) invoke `migrateConfig` when `configSchemaVersion < loaded.configSchemaVersion`; `resolvePaneConfigVersion` persists `configSchemaVersion: 2`; `validateButterchurnConfig(raw)` safely normalizes legacy v1 configs directly and records `migratedFromPreset` when an unaudited preset is excluded. |
| **Condition C2 (DOE-96 Queued Render)** | `resolved` | `ButterchurnRenderer` (`renderer.ts`) contains zero `visualizer.render()` calls inside `ingest()`, `onConfigChange()`, `switchPreset()`, `switchMapping()`, `reset()`, or `mount()`. Emitted step properties enqueue in `pendingRenderSteps` and drain strictly inside `render(tick)` with `NEUTRAL_AUDIO_LEVELS` (`Uint8Array(1024).fill(128)`) and `elapsedTime: 1 / 30` followed by `capture2dSnapshot()`, gated by `!disposed && visible && !contextLost && !paused && !isStaleInput && hasReceivedAnyData !== false && !inactiveReason && !hasTerminalBoundSlot()`. Extra RAF ticks with an empty queue execute `0` renders. |
| **W07 (Route A Integration & Gate)** | `accepted` | `audit-gate.ts` enforces static (`sampler_noise_*`, `rand_frame`, `rand_preset`, `time`) and runtime (`unsupported_excluded`, `baseVals.warp === 0`, `baseVals.wave_a === 0`) checks; `blendTime = 0` everywhere; `evalMig085WavePointEqs(a, invertY)` independently verified verbatim against stock `butterchurn-presets@2.4.7` `_Mig_085` `waves[0..1].point_eqs_str`; `renderer-events.ts` aligns on `sampleTimestampsUs` (falling back to `elapsedSecs`) with `<= 0.5 / fs` quantization clamping and resets cleanly on backward `source_discontinuity` or stream-signature changes. |
| **W08 (HUD, Settings & Lineage UI)** | `accepted` | Pane HUD exposes audited Preset/Mapping selectors, Next Preset, and Export Lineage JSON (`rawEegSamplesIncluded: false`, `pixelDataIncluded: false`, bounded `256` steps / `500` events). `SettingsDrawer` renders `vRefUv`, `deadbandUv`, `phaseGain`, `colorPaletteMode` and Route A disclosures. ⓘ `MappingInfoPopover` + Full input details surface active preset/mapping, compliance disposition, equations, 8-row preview of the 500-event ring, v1 migration note, and explicit `N13`/`N14`/exploratory caveats. Zero `FORBIDDEN_MANIFEST_KEYS` in `ButterchurnConfig`. |
| **W09** | `open`, already authorized (next slice) | Full `butterchurn-presets@2.4.7` (`100` stock presets) catalog audit & classification in `PRESET-CATALOG.md`, expanded audited compliant preset coverage beyond the initial 2 presets, plus non-blocking `Phase3WorkspaceHost.test.tsx:152` `waitFor` timeout hardening. |
| **W10–W11** | `open`, already authorized | Full end-to-end app acceptance (W10) and honest closeout (W11) under UD-03 after W09 review. |

### Independent verification and non-blocking note

Pinned Node `v24.21.0`; ports `8001`/`5174` verified idle before E2E; zero application edits by reviewer.

- `npm run check:frontend` (`prettier --check`, `eslint`, `tsc`): **exit 0**.
- `npm run build` (`vite build frontend`): **exit 0** (`2.65s`; `butterchurn` and `butterchurnPresets.min` remain lazy-split).
- `uv run --no-sync pytest backend/tests/visualization/ --no-cov -v`: **exit 0** (**62/62** passed in `49.13s`).
- `node --test experiments/butterchurn-eeg-sandbox/mapping_core.test.mjs experiments/butterchurn-eeg-sandbox/verifier_negative.test.mjs experiments/butterchurn-eeg-sandbox/w05_sandbox.test.mjs`: **exit 0** (**21/21** passed).
- `npx playwright test e2e/visualization-butterchurn-sandbox.spec.ts e2e/visualization-inactivity.spec.ts e2e/visualization.spec.ts`: **exit 0** (**4/4** passed in `1.7m`; only expected injected `PaneFaultProbe` exception in Phase 4 fault-isolation test).
- Stock `_Mig_085` `waves[0..1].point_eqs_str` spot-check (`butterchurn-presets@2.4.7`): confirmed verbatim match with `evalMig085WavePointEqs(a, invertY)`.
- `npm run test:frontend` (`vitest run --root frontend --coverage`) — **retained failed attempts + non-blocking hygiene note**:
  - Attempt 1 (concurrent with other suites): **exit 1** (`50/52` files, `232/234` tests; timeouts in `CapturePanel.test.tsx:92` and `Phase3WorkspaceHost.test.tsx:154`).
  - Attempt 2 (solo run): **exit 1** (`51/52` files, `233/234` tests; `Phase3WorkspaceHost.test.tsx:154` `useWorkspaceCatalog > loads plugin choices and the sources inventory, and refreshes` failed `waitFor` 1000ms default timeout while dynamically importing all 6 plugins including the expanded `plugins/butterchurn/` module graph under v8 coverage instrumentation).
  - Isolated `npx vitest run --root frontend src/visualization/components/Phase3WorkspaceHost.test.tsx`: **exit 0** (`10/10` passed; that test took `680ms` alone, leaving only `320ms` margin under the 1000ms `waitFor` default).
  - **Non-blocking carry-forward for W09:** Raise the `waitFor` timeout (e.g. `{ timeout: 5000 }`) at `frontend/src/visualization/components/Phase3WorkspaceHost.test.tsx:152` so full `npm run test:frontend` passes reliably under `--coverage` without CPU-timing flakiness.
- **Disclosed limits preserved:** Only 2 of 100 stock presets (`_Mig_085`, `Zylot - Star Ornament`) are currently enabled in the audited registry; W09 whole-catalog coverage, W10 full E2E acceptance, W11 closeout, `DOE-102` empirical research, and `DOE-103` physical headband validation remain open.

### Copyable implementer handoff

```text
Continue DOE-104 / DOE-102 in /Users/joshc/develop/museboard-doe-83.
Branch: doe_104/document_eeg_to_butterchurn_mappings_and_preset_interpretation_pipelines
Packet: /Users/joshc/develop/museboard-doe-83/docs/plans/2026-12-16--doe-104-butterchurn-eeg-mappings/
You are Antigravity, the implementer; the reviewer independently checks your work and Josh relays prompts between us. Do not spawn or message another agent automatically.

Read before editing:
- /Users/joshc/develop/museboard-doe-83/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md and its references/handoffs.md.
- Repo AGENTS.md and required project docs.
- Packet W06-INTEGRATION-DESIGN.md (§3 Preset Compliance & Shader-Noise Gate), FULL-IMPLEMENTATION-ROADMAP.md (UD-03, W09), EXECUTION-WORK-ORDER.md, VISUALIZATION-CONTRACT.md (VC-01–VC-04), PRESET-CATALOG.md, and SOURCE-AUDIT.json.
- REVIEW-FEEDBACK.md section “2026-12-17T01:35:00-06:00 — Cycle 007 — independent W07 + W08 local application integration and lineage UI review” and your prior response “2026-12-17T01:24:05-06:00 — Response to Cycle 006 — W07/W08 local application integration and lineage UI” in IMPLEMENTER-RESPONSES.md.

AUTHORITY & DISPOSITION: Cycle 007 resolved Conditions C1 and C2 and accepted W07 + W08 for the bounded two-preset Route A production integration and lineage UI. Under existing UD-03 authority, proceed directly to **W09 — Preset/catalog coverage and compatibility** (plus the one non-blocking test-timeout hygiene fix from Cycle 007). No new user implementation permission is needed.

NEXT SLICE — complete W09 (full 100-preset catalog audit, explicit classification, and expanded compliant coverage):
1. **Non-blocking Cycle 007 test hygiene fix:**
   - In `frontend/src/visualization/components/Phase3WorkspaceHost.test.tsx:152`, add `{ timeout: 5000 }` to the `waitFor(...)` block in `useWorkspaceCatalog > loads plugin choices and the sources inventory, and refreshes` so dynamic plugin imports under `vitest --coverage` do not flake at the 1000ms default.
2. **Full `butterchurn-presets@2.4.7` (100-preset) automated audit & classification:**
   - Run a reproducible audit script over all 100 stock presets in `butterchurn-presets@2.4.7` inspecting `warp`/`comp` GLSL tokens (`sampler_noise_*`, `rand_frame`, `rand_preset`, `time`), `init_eqs`/`frame_eqs`/`pixel_eqs`, `waves[0..3]`, `shapes[0..3]`, and `baseVals`.
   - Update `PRESET-CATALOG.md` (and any machine-readable catalog inventory in the packet) so every single one of the 100 stock presets has an explicit, evidence-backed disposition (`compliant_closure_adapted`, `shader_adapted_with_provenance`, or `unsupported_excluded`) with concrete reasons and retained/muted controls. Never claim all 100 presets are supported without evidence, and never allow hidden decorative fallback.
3. **Expand audited compliant preset coverage in `frontend/src/visualization/plugins/butterchurn/sandbox/`:**
   - Expand `registry.ts` (and modular adapter(s) under `sandbox/adapters/`) beyond the initial 2 presets so users have a meaningful, structurally varied set of audited compliant presets (covering distinct visual archetypes from the 47 noise/time-free presets — e.g., custom-wave, custom-shape, per-vertex `pixel_eqs`, and clean custom-shader presets — each with explicit `PresetAuditRecord`, `SandboxMappingContract`, and passing `audit-gate.ts`). If any `shader_adapted_with_provenance` preset is included, document exact shader diffs/provenance and verify zero noise/rand/time tokens pass `audit-gate.ts`.
   - Keep every offered preset strictly governed by `audit-gate.ts`, neutral `128` audio levels, `blendTime = 0`, `baseVals.warp = 0`, `baseVals.wave_a = 0`, and Condition C2 queued `render(tick)`.
4. **Verification & preservation:**
   - Add focused Vitest unit & negative-verifier regressions covering every newly enabled preset/adapter (finite outputs, `audit-gate.ts` pass, constant/small/positive-control separation, isolation, and explicit rejection of `unsupported_excluded` presets) plus verify the full `100`-preset catalog disposition count matches `PRESET-CATALOG.md`.
   - Run `npm run check:frontend`, `npm run test:frontend` (confirming 52/52+ files pass cleanly under `--coverage`), `npm run build`, `uv run --no-sync pytest backend/tests/visualization/ --no-cov -v`, standalone sandbox `node --test` (`21/21`), and Playwright WebGL2 E2E (`e2e/visualization-butterchurn-sandbox.spec.ts`, `e2e/visualization-inactivity.spec.ts`, `e2e/visualization.spec.ts`).

PRESERVE & BOUNDARIES:
- Keep zero `backend/`, `package.json`, `package-lock.json`, or `node_modules/` edits unless a genuine blocker requires revisiting Route B/C (in which case document and stop for review).
- Check active recording state before any command that starts/reloads an API; never touch private recordings or `MUSEBOARD_DB` personal data.
- Preserve `REVIEW-FEEDBACK.md`, all W01–W08 accepted behavior/receipts, DOE-96 fixes, and scientific panes. No hardware, private EEG, SDK/system installs, model inference, deployment, commits, pushes, or tags.
- Update `docs/CAPABILITY-MAP.md`, `PRESET-CATALOG.md`, `EXECUTION-WORK-ORDER.md`, and `FULL-IMPLEMENTATION-ROADMAP.md` honestly (keeping W10 full E2E acceptance, W11 closeout, DOE-102, and DOE-103 open).

Append a timestamped “Response to Cycle 007 — W09 full catalog audit and compliant preset coverage” to IMPLEMENTER-RESPONSES.md with per-ID author dispositions, exact catalog counts, actual changed/added files, exact commands/exits, retained failures, and open limits. Do not edit REVIEW-FEEDBACK.md or declare reviewer acceptance. End with a filled, fenced prompt for independent Cycle 008 review, after which W10–W11 continue under UD-03.
```


## 2026-12-17T02:40:00-06:00 — Cycle 008 — independent W09 full catalog audit and compliant preset coverage review

**Verdict:** `accepted` for bounded **W09** (reproducible 100-preset catalog audit, explicit W06 §3.2 classification with zero hidden decorative fallbacks, expanded 6-preset / 7-mapping Route A coverage, and Cycle 007 `Phase3WorkspaceHost.test.tsx` timeout hygiene fix). Zero blocking defects. **Next actor:** Antigravity, proceeding directly to already-authorized **W10 + W11** (full end-to-end application acceptance gate, including active WebGL2 rendering checks across all 6 audited presets, and honest documentation closeout) under **UD-03**. No new user approval is needed; **W10–W11**, **DOE-102** empirical research, and **DOE-103** physical headband validation remain open.

**Reviewed submission:** `IMPLEMENTER-RESPONSES.md` section `2026-12-17T02:28:57-06:00 — Response to Cycle 007 — W09 full catalog audit and compliant preset coverage`, `experiments/butterchurn-eeg-sandbox/audit_catalog.mjs`, `CATALOG-AUDIT.json`, `PRESET-CATALOG.md`, `frontend/src/visualization/components/Phase3WorkspaceHost.test.tsx`, `frontend/src/visualization/plugins/butterchurn/sandbox/{types.ts,properties.ts,registry.ts,catalog-coverage.test.ts}`, `frontend/src/visualization/plugins/butterchurn/sandbox/adapters/archetype-adapters.ts`, `e2e/visualization-butterchurn-sandbox.spec.ts`, `docs/CAPABILITY-MAP.md`, `EXECUTION-WORK-ORDER.md`, and `FULL-IMPLEMENTATION-ROADMAP.md`. Branch remains `doe_104/document_eeg_to_butterchurn_mappings_and_preset_interpretation_pipelines`. Verified zero edits to `backend/`, `package.json`, `package-lock.json`, `node_modules/`, and prior `REVIEW-FEEDBACK.md` history.

### Per-ID dispositions

| ID | Disposition | Verified outcome / remaining scope |
| --- | --- | --- |
| **W01–W08, F01–F03, C1–C2** | `accepted` / `resolved` (preserved) | All prior standalone sandbox tests (`21/21`), backend visualization tests (`62/62`), DOE-96 inactivity guards, Condition C1 migration, and Condition C2 queued `render(tick)` remain intact. |
| **Cycle 007 Hygiene (`Phase3WorkspaceHost.test.tsx:152`)** | `resolved` | `{ timeout: 5000 }` added to `waitFor(...)` in `useWorkspaceCatalog > loads plugin choices and the sources inventory, and refreshes`; full solo `npm run test:frontend` (`vitest --coverage`) now passes reliably (`53/53` files, `238/238` tests). |
| **W09.1 (Full 100-Preset Audit & Classification)** | `accepted` | `audit_catalog.mjs`, `CATALOG-AUDIT.json`, and the 100-row table in `PRESET-CATALOG.md` accurately classify every installed preset in `butterchurn-presets@2.4.7`: `47` clean-shader, `53` shader-blocked; `6` `compliant_closure_adapted`, `0` `shader_adapted_with_provenance`, `94` `unsupported_excluded` (`53` shader-blocked + `41` clean-shader unadapted, fail-closed rejected with zero hidden decorative fallback). |
| **W09.2 (Expanded 6-Preset / 7-Mapping Coverage)** | `accepted` | `archetype-adapters.ts`, `properties.ts`, and `registry.ts` cleanly add `Goody - The Wild Vort`, `_Mig_049`, `Zylot - True Visionary (Final Mix)`, and `Flexi - smashing fractals [acid etching mix]` alongside `_Mig_085` (2 mappings) and `Zylot - Star Ornament`. All 6 pass `audit-gate.ts`, enforce `baseVals.warp = 0`, `baseVals.wave_a = 0`, `blendTime = 0`, neutral `128` buffers, and Condition C2 queued `render(tick)`, execute with finite outputs, and preserve fail-closed rejection of both shader-blocked and clean-shader-unadapted presets (`catalog-coverage.test.ts`). |
| **W10–W11** | `open`, already authorized (next slice) | Full end-to-end application acceptance (including active WebGL2 rendering verification of all 4 newly added W09 presets plus full repo regression suite) and honest closeout under UD-03. |

### Independent verification

Pinned Node `v24.21.0`; zero application edits by reviewer.

- In-memory `audit_catalog.mjs` (`buildCatalogAudit()`) parity check against `butterchurn-presets@2.4.7`: **exit 0** (`totalPresets: 100`, `cleanShaderPresets: 47`, `shaderBlockedPresets: 53`, `compliant_closure_adapted: 6`, `shader_adapted_with_provenance: 0`, `unsupported_excluded: 94`, `shader_noise_rand_or_time: 53`, `clean_shader_unadapted_equations: 41`).
- `npm run test:frontend` (`vitest run --root frontend --coverage`, solo): **exit 0** (**53/53** test files passed, **238/238** tests passed in `36s`; `archetype-adapters.ts` `96.99%` stmt coverage; `Phase3WorkspaceHost.test.tsx` green).
- `npm run check:frontend` (`prettier --check`, `eslint`, `tsc`): **exit 0**.
- `npm run build` (`vite build frontend`): **exit 0** (`955ms`; lazy-split Butterchurn bundle preserved).
- `uv run --no-sync pytest backend/tests/visualization/ --no-cov -v`: **exit 0** (**62/62** passed in `29.34s`).
- `node --test experiments/butterchurn-eeg-sandbox/mapping_core.test.mjs experiments/butterchurn-eeg-sandbox/verifier_negative.test.mjs experiments/butterchurn-eeg-sandbox/w05_sandbox.test.mjs`: **exit 0** (**21/21** passed).
- `npx playwright test e2e/visualization-butterchurn-sandbox.spec.ts e2e/visualization-inactivity.spec.ts e2e/visualization.spec.ts`: **exit 0** (**4/4** passed in `1.2m`; only expected injected `PaneFaultProbe` exception in Phase 4 fault-isolation test).
- **W10 observation:** In `e2e/visualization-butterchurn-sandbox.spec.ts:139-147`, `Goody - The Wild Vort` is selected before `captureSource` is bound and then switched to `Zylot - Star Ornament`; in W10, verify active WebGL2 rendering (non-blank pixels + zero console/page errors) across all 4 newly added W09 presets while streaming live/recorded synthetic EEG.
- **Disclosed limits preserved:** `6` of `100` stock presets enabled (`7` mappings); `94` remain explicitly excluded fail-closed (`53` shader-blocked + `41` clean-shader unadapted); `W10–W11`, `DOE-102` empirical research, and `DOE-103` physical headband validation remain open.

### Copyable implementer handoff

```text
Continue DOE-104 / DOE-102 in /Users/joshc/develop/museboard-doe-83.
Branch: doe_104/document_eeg_to_butterchurn_mappings_and_preset_interpretation_pipelines
Packet: /Users/joshc/develop/museboard-doe-83/docs/plans/2026-12-16--doe-104-butterchurn-eeg-mappings/
You are Antigravity, the implementer; the reviewer independently checks your work and Josh relays prompts between us. Do not spawn or message another agent automatically.

Read before editing:
- /Users/joshc/develop/museboard-doe-83/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md and its references/handoffs.md.
- Repo AGENTS.md and required project docs.
- Packet FULL-IMPLEMENTATION-ROADMAP.md (UD-03, W10–W11), EXECUTION-WORK-ORDER.md, W06-INTEGRATION-DESIGN.md (§5 Compatibility & Acceptance Test Plan), PRESET-CATALOG.md, and CATALOG-AUDIT.json.
- REVIEW-FEEDBACK.md section “2026-12-17T02:40:00-06:00 — Cycle 008 — independent W09 full catalog audit and compliant preset coverage review” and your prior response “2026-12-17T02:28:57-06:00 — Response to Cycle 007 — W09 full catalog audit and compliant preset coverage” in IMPLEMENTER-RESPONSES.md.

AUTHORITY & DISPOSITION: Cycle 008 resolved the Cycle 007 `Phase3WorkspaceHost.test.tsx` timeout note and accepted W09 (100-preset catalog audit and 6-preset / 7-mapping Route A coverage). Under existing UD-03 authority, proceed directly to the final local application slices: **W10 (End-to-end quality and acceptance in the application)** + **W11 (Honest closeout and remaining external validation)**. No new user implementation permission is needed.

NEXT SLICE — complete W10 + W11 (final local end-to-end acceptance gate and honest closeout):
1. **W10 Active WebGL2 E2E acceptance across all 6 audited presets & live/recorded paths:**
   - Extend `e2e/visualization-butterchurn-sandbox.spec.ts` so that in addition to `_Mig_085` (Mapping A & B) and `Zylot - Star Ornament`, all 4 W09 presets (`Goody - The Wild Vort`, `_Mig_049`, `Zylot - True Visionary (Final Mix)`, `Flexi - smashing fractals [acid etching mix]`) are switched while actively streaming synthetic EEG in headless Chromium WebGL2, verifying non-blank rendered pixels, updated ⓘ `MappingInfoPopover` equations/events, zero console/page errors, pause/resume freeze, independent multi-pane state, and ExperimentStore save/reload.
   - Verify live-shaped and recorded-shaped synthetic paths both work cleanly without breaking existing acquisition, capture, observation, bookmark-recovery, or DOE-96 behavior.
2. **W10 Full repository quality & regression gate (pinned Node `v24.21.0`, existing Python `.venv`):**
   - Run and report exact commands/exits for:
     - `npm run check` (both frontend and Python checks, or `npm run check:frontend` + `npm run check:python`)
     - `npm run test:frontend` (`vitest --coverage`)
     - `npm run test:python` (including `backend/tests/visualization/` and `backend/tests/acquisition/test_capture*.py`)
     - `npm run build`
     - `node --test experiments/butterchurn-eeg-sandbox/mapping_core.test.mjs experiments/butterchurn-eeg-sandbox/verifier_negative.test.mjs experiments/butterchurn-eeg-sandbox/w05_sandbox.test.mjs`
     - `node experiments/butterchurn-eeg-sandbox/audit_catalog.mjs` (confirming zero diff vs `CATALOG-AUDIT.json`)
     - Full Playwright E2E suite (`npm run e2e`, or explicitly list every spec run and any skipped/blocked spec with reason) using isolated temporary DBs (`data/museboard.sqlite` untouched).
3. **W11 Honest documentation & packet closeout:**
   - Synchronize `docs/CAPABILITY-MAP.md`, `experiments/README.md`, `PRESET-CATALOG.md`, `EXECUTION-WORK-ORDER.md`, and `FULL-IMPLEMENTATION-ROADMAP.md` to exact measured W10 results.
   - State clearly and honestly:
     - What is usable now in MuseBoard (`6` audited `compliant_closure_adapted` presets / `7` authored EEG mappings in Plugin 02 Route A sandbox, `configSchemaVersion: 2` + v1 migration, Condition C2 queued `render(tick)`, HUD/SettingsDrawer/ⓘ equations/events/bounded JSON lineage export, rollback path).
     - What remains explicitly excluded/open (`94` `unsupported_excluded` presets = `53` shader-blocked + `41` clean-shader unadapted; `DOE-102` empirical research; `DOE-103` physical Muse headband validation, unverified contact quality `N14`, uncalibrated clock `N13`).
     - Who acts next (reviewer for final Cycle 009 closeout review, then user for any commit/push/hardware validation decisions).

PRESERVE & BOUNDARIES:
- Keep zero `backend/`, `package.json`, `package-lock.json`, or `node_modules/` edits unless a genuine regression forces a minimal fix (document if so).
- Check active recording state before any command that starts/reloads an API; never touch private recordings or `MUSEBOARD_DB` personal data.
- Preserve `REVIEW-FEEDBACK.md`, all W01–W09 accepted behavior/receipts, DOE-96 fixes, and scientific panes. **Do NOT commit, push, tag, deploy, access hardware/private EEG, or claim physical/clinical validation.**

Append a timestamped “Response to Cycle 008 — W10 end-to-end acceptance and W11 closeout” to IMPLEMENTER-RESPONSES.md with per-ID author dispositions, actual changed/added files, exact commands/exits, retained failures (if any), and explicit open boundaries. Do not edit REVIEW-FEEDBACK.md or declare reviewer acceptance. End with a filled, fenced prompt for independent Cycle 009 final closeout review.
```


## 2026-12-17T05:44:00-06:00 — Cycle 009 — independent W10 + W11 final closeout review

**Verdict:** `accepted` — final closeout acceptance for the complete authorized local application implementation (**W01–W11** under **UD-03**). Zero blocking defects. **Next actor:** `user` (for commit/push decisions and any future **DOE-102** empirical research or **DOE-103** physical Muse headband validation). No further implementer edits are requested.

**Reviewed submission:** `IMPLEMENTER-RESPONSES.md` section `2026-12-17T03:31:06-06:00 — Response to Cycle 008 — W10 end-to-end acceptance and W11 closeout`, `e2e/visualization-butterchurn-sandbox.spec.ts`, `docs/CAPABILITY-MAP.md`, `experiments/README.md`, `PRESET-CATALOG.md`, `CATALOG-AUDIT.json`, `EXECUTION-WORK-ORDER.md`, and `FULL-IMPLEMENTATION-ROADMAP.md`. Branch remains `doe_104/document_eeg_to_butterchurn_mappings_and_preset_interpretation_pipelines` at HEAD `03eba5243d661715e8720ad43be97d5d7066f39f` (zero commits, pushes, or tags). Verified zero edits to `backend/`, `package.json`, `package-lock.json`, `node_modules/`, and prior `REVIEW-FEEDBACK.md` history.

### Per-ID final dispositions

| ID | Disposition | Verified outcome / residual boundaries |
| --- | --- | --- |
| **W01–W09, F01–F03, C1–C2** | `accepted` / `resolved` (preserved) | Standalone sandbox oracle (`21/21`), Route A production Plugin 02 integration (`6` audited presets / `7` mappings), Condition C1 v1→v2 migration, Condition C2 queued `render(tick)`, `audit-gate.ts`, 100-preset `CATALOG-AUDIT.json` parity, and `Phase3WorkspaceHost.test.tsx` timeout hygiene all remain green. |
| **W10 (End-to-End Application Acceptance)** | `accepted` | `e2e/visualization-butterchurn-sandbox.spec.ts` exercises both recorded-shaped capture replay (`_Mig_085` Mapping A/B, `Zylot - Star Ornament`, pause/resume freeze, multi-pane isolation, ⓘ equations/events, ExperimentStore save/reload) and live-shaped synthetic EEG streaming across all 4 W09 presets (`Goody - The Wild Vort`, `_Mig_049`, `Zylot - True Visionary (Final Mix)`, `Flexi - smashing fractals [acid etching mix]`), verifying full-canvas non-blank WebGL2 snapshot pixels, live ⓘ popover updates, and zero console/page errors. Full repository check/unit/build/Python/E2E gates pass cleanly (`13/13` Playwright E2E across all 8 specs, `0` skipped). |
| **W11 (Honest Closeout & Remaining Boundaries)** | `accepted` | `docs/CAPABILITY-MAP.md`, `experiments/README.md`, `PRESET-CATALOG.md`, `CATALOG-AUDIT.json`, `EXECUTION-WORK-ORDER.md`, and `FULL-IMPLEMENTATION-ROADMAP.md` are synchronized to measured results and honestly separate what is usable now (`6` audited presets / `7` mappings) from what remains excluded/open (`94` excluded stock presets, `DOE-102`, and `DOE-103` physical headband validation `N13`/`N14`). |

### Independent final verification

Pinned Node `v24.21.0` and existing `.venv`; isolated temporary E2E DBs (`data/museboard.sqlite` untouched); zero application edits by reviewer.

- `audit_catalog.mjs` in-memory byte-for-byte parity vs `CATALOG-AUDIT.json`: **exit 0** (`exactByteMatch: true`; `100` presets: `6` `compliant_closure_adapted`, `0` `shader_adapted_with_provenance`, `94` `unsupported_excluded` = `53` shader-blocked + `41` clean-shader unadapted).
- `npm run test:frontend` (`vitest run --root frontend --coverage`, solo): **exit 0** (**53/53** test files passed, **238/238** tests passed in `40s`).
- `npm run check` (`ruff format --check`, `ruff check`, `pyright`, `prettier --check`, `eslint`, `tsc`): **exit 0** (`105` Python files formatted, `0` errors/warnings).
- `npm run build` (`vite build frontend`): **exit 0** (`773ms`; lazy-split Butterchurn bundle preserved).
- `npm run test:python` (`uv run pytest`): **exit 0** (**230 passed, 4 skipped** in `49.04s`, `89.32%` coverage; the 4 skips are the expected hardware-pending `N13`/`N14`/`N17` tests in `backend/tests/acquisition/test_openmuse_pending.py`).
- `node --test experiments/butterchurn-eeg-sandbox/mapping_core.test.mjs experiments/butterchurn-eeg-sandbox/verifier_negative.test.mjs experiments/butterchurn-eeg-sandbox/w05_sandbox.test.mjs`: **exit 0** (**21/21** passed).
- `npm run e2e` (`playwright test e2e`, all 8 specs): **exit 0** (**13/13** passed in `2.1m`, `0` skipped; only expected injected `PaneFaultProbe` exception in Phase 4 fault-isolation test).

### Residual limits & open external gates (not claimed complete)

- **Excluded catalog entries:** `94` of `100` stock `butterchurn-presets@2.4.7` presets remain explicitly `unsupported_excluded` (`53` shader-blocked by unadapted `sampler_noise_*`/`rand_frame`/`rand_preset`/`time` + `41` clean-shader unadapted equations), fail-closed rejected by `audit-gate.ts`.
- **Separate open issues:** **DOE-102** empirical mapping research and **DOE-103** physical Muse headband validation (unverified contact quality `N14`, uncalibrated sample-relative clock `N13`, power-off/keepalive `N17`, live hardware `N18`). Synthetic fixtures and headless browser E2E verify software integration, isolation, determinism, and traceability only — never physical hardware or biological/clinical claims.

### Closeout handoff (no further implementer changes)

```text
Read reviewer Cycle 009 at /Users/joshc/develop/museboard-doe-83/docs/plans/2026-12-16--doe-104-butterchurn-eeg-mappings/REVIEW-FEEDBACK.md section “2026-12-17T05:44:00-06:00 — Cycle 009 — independent W10 + W11 final closeout review”.

Disposition: `accepted` for the complete authorized local implementation scope (W01–W11 under UD-03). All independent full-repository gates passed (`npm run check`, `53/53` Vitest / `238/238`, `230` passed / `4` hardware-skipped pytest, `npm run build`, `21/21` standalone sandbox oracle, exact `CATALOG-AUDIT.json` parity, and `13/13` Playwright E2E across all 8 specs), and all W11 closeout docs honestly record the `6` usable presets / `7` mappings versus the `94` excluded presets, `DOE-102`, and `DOE-103` hardware gates.

No further changes are requested; wait for the user's next explicit instruction (e.g., commit/push review, expanding additional presets, DOE-102 research, or DOE-103 hardware validation). Do not commit, push, tag, or start unapproved work.
```
