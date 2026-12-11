# DOE-90 — Shared bounded telemetry hub

**Authoritative closeout — 2026-12-10, Cycle 006:** functional Phase A software
accepted under **UD-03**, the user's explicit approval to move unfinished
qualification into documented Backlog and proceed. [CLOSEOUT.md](CLOSEOUT.md)
records independent evidence, exact working-tree hashes and the scope change.
**DOE-93** retains full-rate/deadline qualification; **DOE-87** retains browser
readiness; **DOE-92** retains physical/firmware duties. They are open, not passed.
[DOE-91 kickoff](DOE-91-KICKOFF.md) begins the next reviewed design, not UI coding.
Earlier submission/pending-review status below is historical.

**Current implementation status (2026-12-10):** Cycle 005 disposition is
`changes_requested`. Existing Phase A software approval at
2026-12-09T23:48:51-06:00 remains in force. The implementer has corrected the F05
source projection and F06 invalid optics fixtures/accounting; independent Cycle
006 verification is required. F06 numerical qualification remains blocked by an
under-capacity hub-disabled Flood baseline. Fresh measurements and the isolated
capacity diagnosis are author evidence, not acceptance. The full original browser
suite passed on this correction run; both reviewer failures remain preserved.
See the latest [implementer response](IMPLEMENTER-RESPONSES.md) and
[run/disable guide](../../TELEMETRY-HUB.md).

Status: **Phase A corrections submitted; F05/F06 remain reviewer-owned open
findings pending independent Cycle 006.** Commits f46d3ee and 83596cc are preserved;
this correction handoff authorizes no commit, push, closeout or DOE-91 work.
Historical design-stage approval statements below are superseded by the recorded
user approval; historical checks do not establish software or physical acceptance.

The implemented hub provides bounded, passive, consumer-neutral telemetry reads for the
later **DOE-91 NiceGUI AND Lichtblick** surfaces. It will not own hardware,
perform DSP, persist data, or implement either UI.

- [PLAN.md](PLAN.md): scope, predecessor evidence, obligation-to-proving-case matrix and gates.
- [HUB-CONTRACT.md](HUB-CONTRACT.md): refined **implementer-submitted** v1.0.0 Phase A contract
  (reconciled budgets, DTOs, O(1) rings, pull API, lifecycle, privacy, and proving methodology;
  acceptance targets remain unchanged; actual measurement results are reported separately).
- [REVIEW-FEEDBACK.md](REVIEW-FEEDBACK.md): reviewer-owned Cycles 001–005 and handoffs.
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
