# DOE-90 software closeout and retained obligations

Date: **2026-12-10**. Independent reviewer: Codex, Cycle 006 at
**2026-12-10T02:53:25-06:00** in [REVIEW-FEEDBACK.md](REVIEW-FEEDBACK.md).

**Accepted scope:** Phase A functional software, including the corrected lossless
derived projection, bounded passive hub and consumer API. **User-authorized
deferrals remain open**, rather than being counted as passing checks. Linear
[DOE-90](https://linear.app/doesitscript/issue/DOE-90) is **Done** under this revised
scope (Linear completion: **2026-12-10T03:13:45-06:00**);
[DOE-91](https://linear.app/doesitscript/issue/DOE-91) can proceed to its
reviewed design. The parent DOE-88 remains open.

## UD-03 — explicit user scope decision

During Cycle 006, the user authorized putting unfinished DOE-90 work into the
Backlog, documented and not lost, and closing/proceeding if no major issue or
dependency was found. Exact user fragments: "I authorize pretty much everything
that we didn't do to be just put into the backlog" and "I'm authorizing to close
this out and proceed". Recorded here on 2026-12-10; an exact original message
timestamp was not supplied.

This supersedes the prior requirement to keep DOE-90 open until every F06 gate
qualifies. It does **not** lower thresholds, convert inconclusive measurements
to passes, authorize hardware/private replay or waive DOE-91's own acceptance.
No major correctness/privacy blocker to the tested hub and next design stage was
found. Extreme-rate pipeline capacity and an existing visualization readiness
race still limit reliability claims; they are tracked below.

## Independent verification

| Check | Cycle 006 result |
| --- | --- |
| Node / Python | Node 24.21.0; uv Python 3.12.12 |
| `npm run check:all` | Exit 0; **353 Python passed, four physical skips**, **89.89%** backend coverage; **218 frontend tests / 48 files passed**; format/lint/type checks passed |
| `npm run build` | Exit 0 |
| Original full browser suite, hub disabled | Exit 1; **9 passed / 1 failed**, `visualization-phase5.spec.ts:234`, `beforeFrames=0` |
| Derived source projection | Every source field/value and nested mapping identity reconstructed; original versions, freshness/staleness and baseline limits **20/240** preserved through clock decay and run end; effective decay stays separate |
| Valid fixtures and provenance | Odd/even native/raw factories, all optics layouts, two derived scopes and session state pass schema preflight. All **21** selected rows match current hub, harness/fixture and baseline hashes |
| Unchanged gate evaluator | **Exit 1: 45 pass / 0 fail / 13 inconclusive**, 21 of 27 required rows; numerical qualification is not complete |

Runtime checks used explicit synthetic adapters, disposable DB **and** recordings
root, and isolated browser servers. No production-service restart, hardware or
personal recording was used. The four skips remain DOE-92 duties, not passes.

## Backlog ledger — open, nonblocking for DOE-91 design

| Owner | Remaining work | Evidence and completion boundary |
| --- | --- | --- |
| [DOE-93](https://linear.app/doesitscript/issue/DOE-93) | Full-rate telemetry/Flood qualification, exact-deadline source accounting and baseline capacity diagnosis | Six full Flood service rows absent; eight direct trials miss 1–3 diagnostics by deadline; all 27 required configurations still needed. Keep 5 s warmup / three 30 s trials, p99 <=250 us, p99.9 <=1 ms, service delta <=1 ms, heap <=64 MiB, RSS delta <=128 MiB, tail growth <=1 MiB, close <=1 s. Do not substitute eventual drain or change producer/capture code without reviewed scope. |
| [DOE-87](https://linear.app/doesitscript/issue/DOE-87) | Existing paused visualization work, now also carrying the original-suite spectrogram readiness/reset failure | Three independent full runs across Cycles 005/006 failed the same assertion, while the author's original full run passed 10/10. A real-renderer synthetic reset probe preserves ready/valid while clearing frames. It demonstrates a race boundary, not the exact cause of each failed run. Do not skip assertions or repair paused code under DOE-90. |
| [DOE-92](https://linear.app/doesitscript/issue/DOE-92) | Prior hardware/firmware/physical/concession and producer counter/finalization investigations | Live MS-03 CONTROL/0x88/0x53, Stage 3B, N13/N14/N17 and counter/finalization duties remain open. No validation flag is promoted. |

Nominal service pairs met their declared schedules and parity assertions. The
short corrected Flood pair eventually emitted/processed/persisted identical
finite inputs and matched primary digests; roughly six source seconds took
17–21 seconds to drain. These are different claims. Capacity diagnostics explicitly
set `qualification=false` and combine harness/scheduling/baseline costs; they do
not establish a pure producer-only limit. Do not advertise qualified sustained
10k/s capture, unattended reliability, calibrated time/units or validated contact.

## Contracts and exact reviewed source

- Producer contract **1.0.0**, worker schema **1**, **15 NativeEvent variants**;
  [producer document](../2026-12-08--full-telemetry-capture-and-open-equivalents/PRODUCER-CONTRACT.md)
  SHA-256 **5e1ee634307a5afc5a0038a33227f7f89f7b5c83b66fd4f88d2e4b4785c72da4**.
- Hub contract **1.0.0**, nominal charge **15,204,352 B**, eight subscribers,
  poll ceiling **128 records / 262,144 B**, loop-thread-only API. Source/effective
  freshness, consumer drop counts and producer discontinuities stay distinct.
- Baseline implementation commit **f46d3ee2de63f28d7038051cc171899a3eb02d7d**;
  current HEAD **83596cc4629c64ace5816552db2f70bfaa9f9af4**. **F05 and harness
  corrections are uncommitted working-tree changes. HEAD alone does not contain
  the accepted corrected contract.** No commit/push was performed for closeout.

| Reviewed file | SHA-256 |
| --- | --- |
| `backend/telemetry_admin/__init__.py` | `36d6825af95fe61078530f6d286b8b6e3e48b0ff0755668948857023a54a31ca` |
| `backend/telemetry_admin/contracts.py` | `af3e871167977c6cb1b4c1aba57bf3778a13106f4d805adc367e4cbb6e33a416` |
| `backend/telemetry_admin/hub.py` | `d824c66448e3819f2b6a289c99539f54b4d834cb9eebca15657cb3c91ca9294a` |
| `backend/telemetry_admin/lifecycle.py` | `478ae45841968190f571b1a904ce39f3136467474cf32d5d740c5ea06f5da8c8` |
| `backend/telemetry_admin/ring.py` | `e4992748149dfe47b62146c0b88f2e916ffdf2949898ab02356d49db9ad21159` |

Selected author evidence:
`.artifacts/doe90-cycle005/corrected-measurements/measurements.json`, SHA-256
**4023262ab1ed8274847c593c974fd1f0fe6fbb7b6b9a67522a2ec364b7ee4a20**;
`capacity-selected.json`, `browser-provenance.json`, and
`browser-reset-observation.json`. All are ignored local **synthetic** evidence.
Independent logs/hashes are in
`/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-doe90-cycle006-ir30za8k/`.
Essential outcomes, commands, thresholds and owners are retained here and in
Linear so they do not depend on temporary logs surviving.

## Run, disable and next stage

See [the run/disable guide](../../TELEMETRY-HUB.md). Hub enablement is startup-only,
default off; raw privilege is a separate default-off flag and requires an armed
producer capture. Restart only during an idle session. There is no new page in
DOE-90; the planned `/telemetry-admin` surface belongs to DOE-91.

UD-01 remains **NiceGUI AND Lichtblick**. Use [DOE-91-KICKOFF.md](DOE-91-KICKOFF.md)
to begin its design/research and reviewed consumer contract. No UI/bridge code,
dependency installation, hardware or production deployment is authorized by this
closeout. DOE-91 still needs its own reviewed design before coding and actual
browser/client/interoperability/isolation evidence before acceptance.
