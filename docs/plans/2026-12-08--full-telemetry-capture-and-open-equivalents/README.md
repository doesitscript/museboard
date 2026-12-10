# Full MS-03 telemetry capture & open-source LibMuse equivalents — design & plan

Requested December 8, 2026. **Software-only slice accepted in Cycle 008 (`2026-12-09T17:59:22-06:00`) for Phases 1–2, Stage 3A framing, and Phase 4 (`F08`–`F19` resolved for reviewed software cases); remaining live `MS-03` & physical/concession obligations explicitly split by user approval on `2026-12-09` into Linear [DOE-92](https://linear.app/doesitscript/issue/DOE-92), closing `DOE-89` software delivery and unblocking `DOE-90`:** this packet specifies every `MS-03` (`p1041`) hardware stream, backward-compatible producer/storage/privacy contracts, bounded framing rules, and transparent Python derived analytics over `OpenMuse/Bleak` (`PRODUCER_CONTRACT_VERSION=1.0.0`, worker schema `1`, `PRODUCER-CONTRACT.md` SHA-256 `5e1ee634307a5afc5a0038a33227f7f89f7b5c83b66fd4f88d2e4b4785c72da4`).

Delivery tracking: [DOE-88](https://linear.app/doesitscript/issue/DOE-88) groups:
1. [DOE-89](https://linear.app/doesitscript/issue/DOE-89) — phases 1–4 producer, capture, and derived-analytics foundation *(reviewed software-only slice accepted in Cycle 008; remaining live/physical checks & bench/RF concessions moved by user authorization to Linear `DOE-92`; `DOE-90` unblocked)*.
2. [DOE-90](https://linear.app/doesitscript/issue/DOE-90) — shared bounded `TelemetryAdminHub` *(unblocked by `DOE-89` closeout; awaiting user start authorization)*.
3. [DOE-91](https://linear.app/doesitscript/issue/DOE-91) — binding **`UD-01` Track 3 (NiceGUI AND Lichtblick)** admin surfaces and Phase 5 display/export integration *(blocked by DOE-90; not started)*.

The user selected Track 3 (`UD-01`) on December 9, 2026 and authorized software-only `DOE-89` phases 1–4 (`2026-12-09T09:28:27-06:00`). Stage 3B numeric `0x53` decoding (`stage3b_enabled=False`), `fw 3.1.29` incoming `CONTROL` framing confirmation, and physical `N13`/`N14`/`N17` hardware validation remain open pending explicit hardware authorization.

## Packet documents

- [PLAN.md](PLAN.md) — phased roadmap, corrected gap/blocker matrix, obligation-to-code/acceptance reconciliation (`F08`), rollback plan, and proposed `N13`/`N14`/`N17` protocols.
- [PRODUCER-CONTRACT.md](PRODUCER-CONTRACT.md) — versioned additive worker protocol, legacy WebSocket filtering, `DOE-90` producer hooks (`F01`), clocks/discontinuity semantics (`F02`), `0x53` research & bounded raw/`CONTROL` framing (`F07`).
- [CAPTURE-AND-PRIVACY-CONTRACT.md](CAPTURE-AND-PRIVACY-CONTRACT.md) — bounded multi-stream NDJSON capture, `manifest_schema_version: 2`, failure/recovery (`F03`), and default-off raw-debug command/ack/privacy safeguards (`F04`).
- [DERIVED-ANALYTICS-CONTRACT.md](DERIVED-ANALYTICS-CONTRACT.md) — `spectral_bands_v2` & causal `session_score_v1` baseline (`F05`), plus `detectors_v1` artifact/contact candidates (`F06`).
- [REVIEW-FEEDBACK.md](REVIEW-FEEDBACK.md) — independent Codex Cycle 001+ review log.
- [IMPLEMENTER-RESPONSES.md](IMPLEMENTER-RESPONSES.md) — Antigravity response log.

## Related repository references

- Origin: [UPCOMING_FIXES.md](../../../UPCOMING_FIXES.md#L41-L42).
- Signal & blocker audit: [MUSE-TELEMETRY-AND-CAPTURE-AUDIT.md](../../MUSE-TELEMETRY-AND-CAPTURE-AUDIT.md) *(deferred closeout doc updates listed in `PLAN.md`)*.
- Downstream Track 3 plan: [2026-12-08--all-telemetry-admin-dashboard-research/PLAN.md](../2026-12-08--all-telemetry-admin-dashboard-research/PLAN.md).
- Validation gates & TODOs: [VALIDATION-GATES.md](../../VALIDATION-GATES.md) and [VALIDATION-TODO.md](../../bluetooth/VALIDATION-TODO.md).
