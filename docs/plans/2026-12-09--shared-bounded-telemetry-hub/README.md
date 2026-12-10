# DOE-90 — Shared bounded telemetry hub

**Current implementation status (2026-12-10):** explicit user approval at
2026-12-09T23:48:51-06:00 is recorded in IMPLEMENTER-RESPONSES.md. The prerequisite
checkpoint b62a3e5 was pushed. Replacement Codex implementer has submitted the
Phase A software implementation, synthetic proving and full benchmark evidence
for independent Cycle 005 review; F06 qualification remains open. Earlier design-stage approval/absence
statements below are historical and superseded by that recorded approval. No
independent software acceptance or DOE-91 kickoff is claimed. See
[run/disable guide](../../TELEMETRY-HUB.md) and the latest implementation response.


Status: **Phase A software implementation and proving submitted under the
recorded user approval; F06 qualification and independent Cycle 005 verification pending.** Cycle 004
resolved F01–F06 for design at 2026-12-09T23:29:48-06:00. Current runtime results
belong to the latest [implementer response](IMPLEMENTER-RESPONSES.md); historical
reviews do not establish software or physical acceptance.

The implemented hub provides bounded, passive, consumer-neutral telemetry reads for the
later **DOE-91 NiceGUI AND Lichtblick** surfaces. It will not own hardware,
perform DSP, persist data, or implement either UI.

- [PLAN.md](PLAN.md): scope, predecessor evidence, obligation-to-proving-case matrix and gates.
- [HUB-CONTRACT.md](HUB-CONTRACT.md): refined **implementer-submitted** v1.0.0 Phase A contract
  (reconciled budgets, DTOs, O(1) rings, pull API, lifecycle, privacy, and proving methodology;
  acceptance targets remain unchanged; actual measurement results are reported separately).
- [REVIEW-FEEDBACK.md](REVIEW-FEEDBACK.md): reviewer-owned Cycles 001–004 and handoffs.
- [IMPLEMENTER-RESPONSES.md](IMPLEMENTER-RESPONSES.md): implementer-owned responses.

Recorded delivery sequence (no Linear read/update during implementation): [DOE-88](https://linear.app/doesitscript/issue/DOE-88) →
[DOE-89](https://linear.app/doesitscript/issue/DOE-89) **Done** →
[DOE-90](https://linear.app/doesitscript/issue/DOE-90) **Backlog / prerequisite satisfied** →
[DOE-91](https://linear.app/doesitscript/issue/DOE-91) **blocked by DOE-90**.
The retained relation to completed DOE-89 does not make it an unfinished blocker.
[DOE-92](https://linear.app/doesitscript/issue/DOE-92) owns the user-moved live and
physical/concession work, including the newly reported counter-stride flood and
disconnect/finalize investigation. Those are open, not physical passes or reasons
to redo DOE-89 under DOE-90.

Sources: [dashboard Phase A](../2026-12-08--all-telemetry-admin-dashboard-research/PLAN.md),
[producer contract](../2026-12-08--full-telemetry-capture-and-open-equivalents/PRODUCER-CONTRACT.md),
[capture/privacy](../2026-12-08--full-telemetry-capture-and-open-equivalents/CAPTURE-AND-PRIVACY-CONTRACT.md),
[derived analytics](../2026-12-08--full-telemetry-capture-and-open-equivalents/DERIVED-ANALYTICS-CONTRACT.md).

## Documentation Provenance

Origin: user's DOE-90 reviewer/coordinator kickoff on 2026-12-09.
Root authority: current user scope, repo AGENTS, current Linear issues/discussion
and accepted producer contracts. Direct inputs: committed code at
ac86c0e50b38e341ef36b0efa403db8815c93bbe and research packet.
Outputs: this design/review packet and human-relayed implementer prompt.
Skill: human-relayed-feature-review-alpha. Hub limits remain the reviewed
acceptance targets. Implementation and measurements are author evidence pending
independent verification; no closeout or next-phase authorization is implied.
