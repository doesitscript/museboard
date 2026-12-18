# DOE-104 — Butterchurn EEG mapping discovery

**Full implementation destination (UD-03):** The proof is an intermediate phase. [FULL-IMPLEMENTATION-ROADMAP.md](FULL-IMPLEMENTATION-ROADMAP.md) requires the agents to carry this work into the local application through implementation/review slices, without another reminder or routine approval request. The user still relays prompts between chats.

**Implementation authorized (UD-02):** Josh approved implementation and named Antigravity as implementer. [EXECUTION-WORK-ORDER.md](EXECUTION-WORK-ORDER.md) supersedes earlier planning-only/pending implementation language for the bounded proof. Start with [the Cycle 001 prompt](CYCLE-001-IMPLEMENTER-PROMPT.md); Codex independently reviews.

**Binding requirement VC-01:** All visualization transformations must be data/event-driven, traceable and repeatable. See [VISUALIZATION-CONTRACT.md](VISUALIZATION-CONTRACT.md). Descriptions of existing randomness/time effects below document limitations, not acceptable final behavior. Research and implementation compliance remain open.

Issue: [DOE-104](https://linear.app/doesitscript/issue/DOE-104/document-eeg-to-butterchurn-mappings-and-preset-interpretation), assigned to Josh Castillo, In Progress.

Read [MAPPINGS.md](MAPPINGS.md) for the requested explanation and **20 individual Mermaid diagrams**. [PRESET-CATALOG.md](PRESET-CATALOG.md) covers all 100 installed default presets; [PRESET-CATALOG.json](PRESET-CATALOG.json) and [SOURCE-AUDIT.json](SOURCE-AUDIT.json) preserve non-personal static evidence.

## Active next step — approved one-preset proof

Josh approved the bounded proof direction, refined by VC-02. See [PROOF-OF-CONCEPT.md](PROOF-OF-CONCEPT.md) for the starting candidate, audit/implementation sequence, behavior matrix and open acceptance checks. Missing samples must produce no new signal effects; small input variation must not become wild output. Constant readings and noisy delivered samples remain data. The timeline may continue; no specific freeze/gap design is prescribed. This plan update does not claim the proof has run.

**VC-04:** Explicitly evaluate a compatible Butterchurn upgrade and independent per-preset mapping sandboxes. The proof now includes alternate mappings within the initial preset and a bounded second-preset check before selecting an engine. If installed adaptation and upgrade cannot meet the contract, evaluate replacement. See the engine/control comparison in [PROOF-OF-CONCEPT.md](PROOF-OF-CONCEPT.md). Shared input processing alone is not a failure; a fixed unchangeable interpretation is.

## Research reference for future bindings

Josh requested Context7 and web research before reaching the connection/preset layer. [MAPPING-METHODOLOGY-RESEARCH.md](MAPPING-METHODOLOGY-RESEARCH.md) supplies 12 proposed recipes, signal/feature selection methodology, baseline/window/scale choices, correlation/artifact limits, visual encoding guidance and a per-preset connection worksheet. Definitions were checked against current code, including different saved/live relative-alpha denominators. This is a reference resource, not a new implemented feature set, automatic cognitive interpretation or proof that a recipe can be bound to a particular preset.

## Purpose and findings

Explain why the mapping disclosure remains unchanged when choosing a Butterchurn preset. Trace EEG processing to visual properties and distinguish shared preprocessing from preset-specific interpretation. The disclosure is engine-wide and static. The presets share input conversion and feature extraction, then differ in equations, basic/custom waveform routes, shape use and shaders. Source inspection identifies different downstream branches, including time-waveform versus FFT-spectrum custom waves; it does not establish their perceptual sensitivity.

The engine's 44.1-kHz bucket assumption is not EEG calibration. The report documents actual bin selection, quantization and lost information; it distinguishes basic-wave smoothing, custom-wave smoothing and adaptive band normalization.

## Authorized sequence and scope

Josh authorized committing all DOE-96 work, a minor bump, merging into local main, and creating this branch from main before adding this packet. Completed in that order:

1. `4b3ec6f`: application fixes and synthetic/browser regressions; two comment-only lint corrections included.
2. `03eba52`: diagnostic harness, review packet, remaining gates and minor release **0.1.0 → 0.2.0**, in `pyproject.toml` and the root package record in `uv.lock`. The npm package has no version field and is not a release mirror. No tag requested.
3. Local `main` fast-forwarded from `bc35494` to `03eba5243d661715e8720ad43be97d5d7066f39f`. Freshly fetched origin/main still matched the old base before the merge. Main was not checked out in another worktree.
4. Created `doe_104/document_eeg_to_butterchurn_mappings_and_preset_interpretation_pipelines` directly from that main revision; HEAD and main matched before packet files were added.
5. Created this documentation packet on the new branch. No app logic changes on this branch. No pushes or tags; the new packet is left uncommitted for review.

Existing private originals, ignored diagnostic receipts, reviewer history and other worktree branches were preserved. The only historical packet cleanup was a trailing blank line in ISSUE.md for `git diff --cached --check`.

## Work and acceptance

- [x] Inspect source resolution, byte adapter, stock engine and installed default catalog.
- [x] Diagram source framing, projection, rings, detrend, quantization, packing, signed/smoothed arrays, FFT/equalization, buckets, normalization, equations, optional geometry/shaders, feedback, time/randomness and inactivity.
- [x] Contrast four named presets from the supplied screenshot and inventory all 100 default presets.
- [x] Record shared versus variable processing, controls and conditional EEG-frequency interpretation.
- [x] Separate static evidence from runtime/physical findings and preserve follow-up questions.
- [x] Josh approved the one-preset proof direction and clarified VC-02; its bounded implementation/research scope and open checks are recorded in PROOF-OF-CONCEPT.md.

## Verification and evidence limits

For DOE-96 closeout: `npm run check` passed after two comment-only lint corrections; both commits also passed their installed pre-commit foundation checks. Twelve focused frontend inactivity tests passed (three files). jsdom canvas warnings do not certify pixels. `uv lock --check --offline` passed without installs. Existing Cycle 005 Python/browser/recorded-data evidence remains recorded in the prior packet; it was not rerun wholesale for this closeout.

For this packet, validation passed: 100 unique catalog entries, 100 matching Markdown table rows, eight source hashes, no broken relative links, balanced Markdown fences, and structural checks for all 20 Mermaid blocks. Metadata was generated from the installed `getPresets()` records. Mermaid diagrams are static source descriptions, not runtime captures. No Mermaid rendering tool was installed; rendered appearance has not been verified. No EEG samples, private numeric signal summaries, model calls, hardware, servers or dependency installs were used for this discovery.

Audit method: enumerate the default catalog in Node; recursively inspect public equation/shader strings and function representations for explicit band/value/time/random tokens; count only truthy base `enabled` slots (engine default disabled); classify each enabled custom wave by its base spectrum flag (default zero); record basic-wave defaults and custom shader presence. This is not data-flow/reachability analysis. Serialized catalog entry hashes omit function bodies under normal JSON serialization and identify the inspected data records; source bundle hashes identify the complete installed artifacts.

## Follow-ups

- [DOE-103](https://linear.app/doesitscript/issue/DOE-103/validate-visualizer-inactivity-with-a-physical-muse-headband): Backlog validation task, assigned to Josh and related to DOE-96. Physical Muse inactivity behavior remains unverified; hardware testing has not been authorized by creating an issue.
- [DOE-102](https://linear.app/doesitscript/issue/DOE-102/research-visualizer-repeatability-randomtime-effects-seed-support-and): unresolved EEG influence, repeatability, seed/random/time and per-plugin app/test research. This documentation answers source-path questions, not the deferred empirical research.
- [DOE-96](https://linear.app/doesitscript/issue/DOE-96/fix-visualizer-eeg-source-binding-and-no-data-behavior): accepted narrowed software fix, now committed and merged locally. Physical/instrumentation/research limits remain explicit in its packet and validation gates.

Next scoped work: execute the one-preset feasibility proof described in PROOF-OF-CONCEPT.md. Current result is the refined plan; proof implementation, measurements, dependency compatibility and product/UI changes are not claimed complete.
