# DOE-104 — EEG to Butterchurn mappings

**Run and evaluate the application:** use `npm run dev` and follow the
[application walkthrough](../../../experiments/butterchurn-eeg-sandbox/README.md#run-the-application-and-evaluate-doe-104).
The current branch includes frontend integration; the standalone proof isolation
wording describes the earlier W01–W05 phase.

**Full implementation destination (UD-03):** The proof is an intermediate phase. [FULL-IMPLEMENTATION-ROADMAP.md](FULL-IMPLEMENTATION-ROADMAP.md) requires the agents to carry this work into the local application through implementation/review slices, without another reminder or routine approval request. The user still relays prompts between chats.

**Implementation authorized (UD-02):** Josh approved implementation and named Antigravity as implementer. [EXECUTION-WORK-ORDER.md](EXECUTION-WORK-ORDER.md) supersedes earlier planning-only/pending implementation language for the bounded proof. Start with [the Cycle 001 prompt](CYCLE-001-IMPLEMENTER-PROMPT.md); Codex independently reviews.

Read [VISUALIZATION-CONTRACT.md](VISUALIZATION-CONTRACT.md) for Josh’s binding traceability and reproducibility requirement.

**Engine choice:** The plan includes installed-engine adaptation, a compatible pinned Butterchurn upgrade, and replacement if independent, reproducible preset mapping sandboxes are not practical.

**Approved next direction:** [PROOF-OF-CONCEPT.md](PROOF-OF-CONCEPT.md) — one audited preset, predictable response to small/constant input, truthful missing-data behavior and repeatable causal mappings.

**Connection-layer research:** [MAPPING-METHODOLOGY-RESEARCH.md](MAPPING-METHODOLOGY-RESEARCH.md) — Context7/web research, 12 proposed feature-to-visual recipes, meaningful settings, combination rules, interpretation limits and a binding worksheet. [RESEARCH-SOURCES.json](RESEARCH-SOURCES.json) records retrieval/source metadata.

Start with [MAPPINGS.md](MAPPINGS.md): the requested source-backed explanation with 20 Mermaid diagrams and contrasting preset paths.

- [CLARIFICATIONS.md](CLARIFICATIONS.md): Hann/Welch in plain language, ten preset examples and reproducibility limits.
- [plan.md](plan.md): scope, findings, completed Git sequence, checks and remaining research.
- [PRESET-CATALOG.md](PRESET-CATALOG.md): static inventory of all 100 default presets.
- [PRESET-CATALOG.json](PRESET-CATALOG.json): machine-readable catalog declarations and fingerprints.
- [SOURCE-AUDIT.json](SOURCE-AUDIT.json): source hashes and inspected main revision.
- [DISCUSSION.md](DISCUSSION.md): Josh's request and clarification of shared versus preset-specific processing.

Tracked by [DOE-104](https://linear.app/doesitscript/issue/DOE-104/document-eeg-to-butterchurn-mappings-and-preset-interpretation). The packet began as documentation/discovery and now includes application implementation; empirical research remains in DOE-102 and physical testing in DOE-103.

Execution loop: [reviewer feedback](REVIEW-FEEDBACK.md) · [implementer responses](IMPLEMENTER-RESPONSES.md) · [pre-implementation baseline](IMPLEMENTATION-BASELINE.json).
