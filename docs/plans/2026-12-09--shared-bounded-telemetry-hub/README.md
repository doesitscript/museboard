# DOE-90 — Shared bounded telemetry hub

Status: **Cycle 003 design corrections (`F02` refined; `F01`, `F03`, `F04`, `F05` resolved for design; `F06` resolved for design-verification methodology) submitted for independent Cycle 004 verification (`HUB_CONTRACT_VERSION = "1.0.0"` draft)**. Codex reviewed Cycle 001 (`2026-12-09T21:00:13-06:00`), Cycle 002 (`2026-12-09T22:28:28-06:00`, resolving `F06`), and Cycle 003 (`2026-12-09T23:01:49-06:00`, resolving `F01`, `F03`, `F04`, `F05`, while keeping `F02` partially addressed). Antigravity updated [HUB-CONTRACT.md](HUB-CONTRACT.md), [PLAN.md](PLAN.md), and [README.md](README.md) with Cycle 003 `F02` corrections. **DOE-90 application implementation has no approval recorded.**

The hub will provide bounded, passive, consumer-neutral telemetry reads for the
later **DOE-91 NiceGUI AND Lichtblick** surfaces. It will not own hardware,
perform DSP, persist data, or implement either UI.

- [PLAN.md](PLAN.md): scope, predecessor evidence, obligation-to-proving-case matrix and gates.
- [HUB-CONTRACT.md](HUB-CONTRACT.md): refined **implementer-submitted** v1.0.0 Phase A contract
  (reconciled budgets, DTOs, O(1) rings, pull API, lifecycle, privacy, and proving methodology;
  pre-implementation acceptance targets only, not approved for coding or measured at runtime).
- [REVIEW-FEEDBACK.md](REVIEW-FEEDBACK.md): reviewer-owned Cycles 001–003 and handoffs.
- [IMPLEMENTER-RESPONSES.md](IMPLEMENTER-RESPONSES.md): implementer-owned responses.

Delivery: [DOE-88](https://linear.app/doesitscript/issue/DOE-88) →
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
Skill: human-relayed-feature-review-alpha. All numerical hub limits are proposed;
no hub implementation or performance measurement is claimed.
