# DOE-89 — full telemetry capture and open derived analytics — implementer response log

## Standing instructions

- Repository: `/Users/joshc/develop/museboard`.
- Feature packet: `/Users/joshc/develop/museboard/docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents`.
- Reviewer feedback: `/Users/joshc/develop/museboard/docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents/REVIEW-FEEDBACK.md`.
- Implementer log: `/Users/joshc/develop/museboard/docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents/IMPLEMENTER-RESPONSES.md`.
- Plan/specs: this packet's `PLAN.md` and `README.md`; `docs/plans/2026-12-08--all-telemetry-admin-dashboard-research/PLAN.md`; `docs/MUSE-TELEMETRY-AND-CAPTURE-AUDIT.md`; repo `AGENTS.md` and its required documents; `docs/bluetooth/VALIDATION-TODO.md`, `docs/VALIDATION-GATES.md`, capture design and signal compatibility master properties. Read current Linear DOE-88/89/90/91, comments and relations.
- Skill reference: `/Users/joshc/develop/museboard/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md`; handoff reference: `/Users/joshc/develop/museboard/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/references/handoffs.md`.
- Initialized from: `/Users/joshc/develop/museboard/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/assets/IMPLEMENTER-RESPONSES.template.md`.
- Implementer: Antigravity. Independent Reviewer/Coordinator: Codex. Human-relayed prompts only; no automatic orchestration/agent spawning.
- Goal / current scope: DOE-89 only, phases 1–4 producer/capture/derived-analytics foundation. DOE-90 owns the admin hub; DOE-91 owns selected Track 3 surfaces and Phase 5 integration.
- Current authority/provenance: the user's 2026-12-09 bootstrap request authorizes design review and a design-refinement handoff. The follow-up confirms Codex is reviewer. Next pass is packet design/plan documents and this response log only; no DOE-89 implementation approval is recorded.
- Binding decision: UD-01, user selected NiceGUI AND Lichtblick (Track 3) on 2026-12-09, explicitly supplied in the bootstrap and corroborated by current plans/Linear. Do not re-ask. Selection is not implementation/hardware authorization.
- Protected resources: unrelated dirty work (initially `docs/visualize-discussion/IMPLEMENTATION-PLAN.md` and `PAUSE-RESUME.md`), personal recordings/reports/databases and active sessions, existing samples/CSV/markers/revisions/open ranges and review digests, single BLE owner/default transport.
- Verification environment / timezone: read-only current source and static design checks in this checkout; America/Chicago, timestamp entries with actual ISO offset. No app imports/server/test suite, installs, hardware/model calls, runtime changes, commits/pushes or Linear writes for this design pass. Inspect side effects/storage roots before later authorized test execution. TODO N18 synthetic evidence is separate from N13/N14/N17 physical acceptance.
- Latest reviewer entry: `2026-12-09T06:48:20-06:00 — Cycle 001 — DOE-89 phases 1–4 design review`; verdict `changes_requested`; open F01–F08; next actor Antigravity. Next independent review is Cycle 002.
- Later closeout: only after independent Codex acceptance of DOE-89, update relevant docs and Linear with fresh evidence and remaining hardware obligations and produce the DOE-90 kickoff prompt carrying verified producer contracts/revisions, evidence, relevant docs and DOE-91 awareness. DOE-90 must likewise hand off to DOE-91; never start downstream implementation automatically. If required hardware acceptance is missing, retain the issue open unless the user explicitly accepts moving the obligation; report exact blockers.

Read the exact reviewer entry and current user authorization before work.
Append one timestamped response per revision pass; preserve earlier responses.
Do not edit the reviewer's history, close reviewer findings, or expand scope
from an AI sign-off. Distinguish new edits from pre-existing working-tree changes.

## Response entries

No implementer response has been submitted. Codex initialized this standing
contract at 2026-12-09T06:48:20-06:00; this is not an Antigravity response or evidence of
addressed findings. All F01–F08 await the implementer's design-refinement pass.

Use the source response template for each appended entry:

- Heading: actual ISO timestamp with offset — Response to Cycle 001 — addressed IDs/design scope.
- Reviewer entry addressed / authority: exact Cycle 001 section above and actual user authorization.
- Changed paths and resulting behavior: design changes only in the current pass.
- Per-finding table: Finding / Author disposition / Actual change and evidence / Remaining gap. Use `addressed`, `partially_addressed`, `disputed_with_evidence` or `blocked`; these are author claims, not reviewer closure.
- Checks run: exact commands, exit codes, results and evidence paths.
- Not run / limitations: separate source/document checks, future portable/mocked checks and unexecuted physical validation.
- Plan/status reconciliation: completed design versus pending implementation/tests/hardware; preserve unmet acceptance.
- Binding decisions integrated / new decisions needed: UD-01 plus any genuine remaining choice, without inventing approval.
- Remaining risks / next actor: Codex for independent Cycle 002 verification.
- Copyable reviewer return prompt: fill the skill's implementer-to-reviewer template with the exact new response section, changed files, IDs, checks/evidence, unresolved items, current authority, protected resources, request for independent inspection/scoped checks, appended Cycle 002 and next implementer handoff.

## 2026-12-09T07:03:57-06:00 — Response to Cycle 001 — DOE-89 phases 1–4 design refinement (F01–F08)

- **Reviewer entry addressed:** `2026-12-09T06:48:20-06:00 — Cycle 001 — DOE-89 phases 1–4 design review` (`changes_requested`).
- **Current authority:** **DESIGN REFINEMENT ONLY** (from the user's 2026-12-09 bootstrap request and follow-up confirming Codex as independent Reviewer/Coordinator and Antigravity as Implementer). No DOE-89 implementation or hardware approval exists.
- **Binding decisions integrated:** `UD-01` — user selected **Track 3: NiceGUI AND Lichtblick** on 2026-12-09. Delivery sequence remains `DOE-89` (phases 1–4) → `DOE-90` (shared bounded hub) → `DOE-91` (Track 3 surfaces + Phase 5 display/export integration).

### Changed paths and resulting design updates

All changes in this pass are **design documentation only** inside `docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents/`. Application code, tests, manifests/locks, `REVIEW-FEEDBACK.md`, upstream docs, and pre-existing unrelated dirty files (`docs/visualize-discussion/IMPLEMENTATION-PLAN.md`, `docs/visualize-discussion/PAUSE-RESUME.md`, and `docs/plans/2026-12-08--all-telemetry-admin-dashboard-research/{README.md,APPENDIX.md,PRAGMATIC-NEXT-STEP.md}`) were preserved untouched.

1. **[PRODUCER-CONTRACT.md](PRODUCER-CONTRACT.md)** *(new)*: defines `PRODUCER_CONTRACT_VERSION = "1.0.0"`, keeps `EegEvent` strictly 4-channel (`TP9, AF7, AF8, TP10`) with optional `packet_meta: PacketTimingMeta | None = None`, adds `AuxEegEvent` + `OpticsEvent` + `ImuEvent` + `BatteryEvent` + `ControlEvent` + `DrlRefEvent` + `RawDebugEvent` + `DebugControlAckEvent`, specifies `LEGACY_EVENT_TYPES` filtering on `_Session.retained` / `/api/sessions/{run_id}/events`, defines `TelemetryProducerObserver` and `ProducerSessionState` for `DOE-90`, defines the 4 clocks + `PacketIntegrityTracker` counter/clock-wrap/inversion/ambiguous-gap rules + 4 separate loss domains + `QUANTIZATION` correction, documents `0x53` source research + Stage 3A/3B gated design, and specifies bounded pre-validation (`openmuse_framing.py`), variable `0x88` handling, and string-aware bounded `CONTROL` framing (`openmuse_control.py`).
2. **[CAPTURE-AND-PRIVACY-CONTRACT.md](CAPTURE-AND-PRIVACY-CONTRACT.md)** *(new)*: specifies opt-in multi-stream capture (`samples.ndjson` unchanged + lazy `aux_eeg`, `optics`, `imu`, `battery`, `control`, `drl_ref`, `discontinuities`, opt-in `debug_raw_ble`), common `monotonic()` origin, `manifest_schema_version: 2` atomic writes, backward-compatible SQLite defaults, explicit numerical queue/byte/timeout bounds, startup/disk/overflow/flush/`_recover()` failure handling, multi-capture isolation per BLE session, DOE-89 vs. DOE-91 export ownership, rollback toggle (`MUSEBOARD_ENABLE_EXTENDED_TELEMETRY=0`), default-off raw-debug multi-command stdin/ACK protocol, strict `CONTROL` allowlist (`fw, hw, rc, bp, preset, ps`; stripping `hn, sn, mac, bt_addr, id`, unknown keys), routing/log exclusions, `0o700`/`0o600` symlink-safe paths, and tracked/non-ignored repo-path refusal.
3. **[DERIVED-ANALYTICS-CONTRACT.md](DERIVED-ANALYTICS-CONTRACT.md)** *(new)*: preserves legacy `activity_summary_v1` (`1024/512`, `8–13 / 1–40 Hz`) and `welch_psd@1.0.0` (`256/32`), defines shared `spectral_bands_v2` (`512/64`, `0.5 Hz` exact bin edges, `post_fft_power_mean`, `absolute_uv2`/`absolute_log10`/`relative`), defines strictly causal `session_score_v1` (`log10` input, `W_base=240`, `N_min=20` prior valid windows, median/IQR with `std` fallback and `constant_baseline` guard, logistic mapping), specifies browser-independent off-callback `LiveTelemetryAnalytics` + sibling `telemetry-reviews` endpoint (`<= 1e-9` live/offline equivalence), defines `detectors_v1` (`blink_candidate_v1`, `jaw_clench_candidate_v1` with 50/60 Hz notch mask, `head_motion_candidate_v1` magnitude deviation, `contact_quality_candidate_v1` with `n14_validated=False`), specifies `host_monotonic_sec` alignment + tri-state `None`/`False`/`True` honesty, and keeps `backend/visualization/sync_anchors.py` untouched.
4. **[PLAN.md](PLAN.md)** & **[README.md](README.md)** *(updated)*: integrates `UD-01`, corrects stale/unsupported claims (`NumPy 2.5.5`/`SciPy 1.18.1` without `MNE`, `PRESSURE` permanently unavailable, `QUANTIZATION` N/A on Athena, `backend/tests/acquisition/` paths, DOE-91 UI ownership), reconciles every obligation to current code/owner/contract/proving check, adds implementation sequence & rollback, lists deferred upstream closeout doc edits, adds proposed unexecuted `N13`/`N14` physical protocols & `N17` boundary, and keeps all implementation/test/hardware checklist items unchecked.

### Per-finding author claims (not reviewer closure)

| Finding | Author Disposition | Design Evidence & Target File(s) | Remaining Gap / Gate |
| :--- | :--- | :--- | :--- |
| **F01** | `addressed` | [PRODUCER-CONTRACT.md](PRODUCER-CONTRACT.md) §1: 4-ch `EegEvent` + additive `AuxEegEvent` & typed union, `LEGACY_EVENT_TYPES` WS filter, `telemetry_hooks.py` for `DOE-90`, proving checks. | Awaiting Cycle 002 review, user approval, implementation, and `TODO N18` tests. |
| **F02** | `addressed` | [PRODUCER-CONTRACT.md](PRODUCER-CONTRACT.md) §2: 4 clocks, `PacketTimingMeta`, single-pass `PacketIntegrityTracker` (`subpkt_position==0` null normal, 8-bit wrap/dup/reorder/skip/ambiguous, 32-bit inversion vs wrap vs jump), 4 separate drop domains, window invalidation, `QUANTIZATION` N/A correction. | Software design only; physical `N13` timing/loss/scaling remains open and hardware-gated. |
| **F03** | `addressed` | [CAPTURE-AND-PRIVACY-CONTRACT.md](CAPTURE-AND-PRIVACY-CONTRACT.md) §1: opt-in start, common `monotonic()` origin, `manifest_schema_version: 2`, queue/byte/timeout bounds, failure/flush/`_recover()`, multi-capture isolation, DOE-89 vs DOE-91 export split, rollback flag. | Awaiting Cycle 002 review, user approval, implementation, and storage/failure tests. |
| **F04** | `addressed` | [CAPTURE-AND-PRIVACY-CONTRACT.md](CAPTURE-AND-PRIVACY-CONTRACT.md) §2: default-off `set_raw_debug` + `DebugControlAckEvent` lifecycle (`2.0 s` ACK), `CONTROL` allowlist (`hn`/`sn`/`mac` stripped), routing/log exclusions, `0o700`/`0o600`/symlink/Git-path guards; `DOE-91` owns NiceGUI toggle UI. | Awaiting Cycle 002 review, user approval, implementation, and privacy/ACK tests. |
| **F05** | `addressed` | [DERIVED-ANALYTICS-CONTRACT.md](DERIVED-ANALYTICS-CONTRACT.md) §1: `spectral_bands_v2` (`512/64`), causal `session_score_v1`, gap/flat/constant-baseline guards, off-callback `LiveTelemetryAnalytics`, sibling `telemetry-reviews`, `<= 1e-9` equivalence, v1 `Review` preservation. | Awaiting Cycle 002 review, user approval, implementation, and numerical/equivalence tests. |
| **F06** | `addressed` | [DERIVED-ANALYTICS-CONTRACT.md](DERIVED-ANALYTICS-CONTRACT.md) §2: versioned `detectors_v1` formulas + positive/negative numerical examples, `host_monotonic_sec` alignment, tri-state `None`/`False`/`True`, `sync_anchors.py` untouched, `n14_validated=False`. | Synthetic math design only; physical `N14` contact validation remains open and hardware-gated. |
| **F07** | `addressed` | [PRODUCER-CONTRACT.md](PRODUCER-CONTRACT.md) §3: `0x53` source references (`OpenMuse` `a9be2521`, `eugenehp/muse-rs`, `Amused-EEG/amused-py`), safe Stage 3A 24-byte framing (`undecoded_pending_spec`), gated Stage 3B requirements, `openmuse_framing.py` bounds + variable `0x88`, `openmuse_control.py` framing/limits. | **Stage 3B numeric `0x53` decoding remains gated** until pinned `eugenehp/muse-rs` `src/parse.rs` commit inspection + sanitized reference fixtures + authorized live `MS-03` hex verification. |
| **F08** | `addressed` | [PLAN.md](PLAN.md) & [README.md](README.md): corrected `MNE`/`PRESSURE`/`QUANTIZATION`/test-path/UI-ownership claims, full obligation reconciliation matrix, rollback plan, deferred closeout doc list, proposed `N13`/`N14` protocols & `N17` boundary, unchecked readiness checklist. | Closeout edits to upstream audit/`VALIDATION-TODO`/`PROCESS`/`CAPABILITY-MAP` and Linear updates deferred until authorized implementation closeout. |

### Checks run (read-only verification)

- Pre-edit baseline: `git status --short` and `shasum -a 256` on `REVIEW-FEEDBACK.md` and the 5 pre-existing unrelated dirty files (`exit 0`).
- Read-only code/Linear inspection: inspected `backend/acquisition/{protocol,openmuse_packets,openmuse_session,openmuse_worker,openmuse_client,worker_io,service,api,diagnostics,store}.py`, `backend/acquisition/platforms/macos_native.py`, `backend/capture/{writer,manager,models,samples,store,api}.py`, `backend/analysis/{models,spectral,review,api}.py`, `backend/visualization/{transforms/welch_psd,sync_anchors,event_bus,workbench_bridge}.py`, `backend/app.py`, `frontend/src/{api,api-decode}.ts`, `.venv/lib/python3.12/site-packages/OpenMuse/{decode,muse}.py`, `pyproject.toml`, `package.json`, `.gitignore`, and live Linear `DOE-88..91` (`hasNextPage=false`, empty comments).
- Static consistency check on the 5 design docs (`README.md`, `PLAN.md`, `PRODUCER-CONTRACT.md`, `CAPTURE-AND-PRIVACY-CONTRACT.md`, `DERIVED-ANALYTICS-CONTRACT.md`) + `git diff --check`: `exit 0` (`ERRORS: []`, `OK: 5 design docs checked` — balanced fences, zero trailing whitespace, all relative Markdown links resolve on disk).
- Final post-append static verification across all 6 packet docs (including this response log), `git status --short`, `git diff --check`, and post-edit `shasum -a 256` preservation check: run immediately after saving this section and reported in the Cycle 002 chat summary.

### Skipped checks & limitations

- **Skipped (prose/design-only pass):** `npm run check:all`, `pytest`, `vitest`, `npm run build`, `npm run e2e`, dependency installs, `create_app()`/backend imports, live service `/api/sessions/current` HTTP probing, hardware scans/trials, and Linear mutations.
- **Evidence limits:** `eugenehp/muse-rs` `src/parse.rs` was referenced via web search summaries rather than fetched verbatim at a pinned commit SHA (`0x53` remains safely in Stage 3A `undecoded_pending_spec` until pinned inspection + authorized live capture). Future `TODO N18` synthetic tests never satisfy physical `N13`, `N14`, or `N17` gates.

### Plan / status reconciliation & decisions

- **Status:** DOE-89 phases 1–4 design refined for Cycle 002 review; zero application code written; all implementation, portable test, and hardware acceptance checklist items in `PLAN.md` remain `[ ]`.
- **Binding decisions integrated:** `UD-01` (Track 3 NiceGUI + Lichtblick).
- **New user decisions needed now:** none for Cycle 002 design review. After Codex issues `ready_for_user_implementation_approval`, explicit **user implementation approval** is required before coding; later, **hardware authorization** and **agreed `N13`/`N14` references and tolerances** are required before live hardware trials.
- **Remaining risks & next actor:** `0x53` internal payload layout and `0x88` trailing bytes remain unverified until authorized live `MS-03` inspection; `N10`/`N17` sustained stability remains open. **Next actor: Codex** for independent Cycle 002 verification.

### Copyable reviewer return prompt (Cycle 002)

```text
Independently review DOE-89 phases 1–4 design refinement in /Users/joshc/develop/museboard, feature packet /Users/joshc/develop/museboard/docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents.
Read /Users/joshc/develop/museboard/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md, repo AGENTS.md and its required docs, reviewer Cycle 001 at “2026-12-09T06:48:20-06:00 — Cycle 001 — DOE-89 phases 1–4 design review”, current packet files (README.md, PLAN.md, PRODUCER-CONTRACT.md, CAPTURE-AND-PRIVACY-CONTRACT.md, DERIVED-ANALYTICS-CONTRACT.md), and my response at /Users/joshc/develop/museboard/docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents/IMPLEMENTER-RESPONSES.md section “2026-12-09T07:03:57-06:00 — Response to Cycle 001 — DOE-89 phases 1–4 design refinement (F01–F08)”.

I addressed F01–F08 (author claims, awaiting reviewer verification). Changed/added (packet docs only): updated README.md and PLAN.md; added PRODUCER-CONTRACT.md, CAPTURE-AND-PRIVACY-CONTRACT.md, and DERIVED-ANALYTICS-CONTRACT.md; appended response in IMPLEMENTER-RESPONSES.md.
Checks: read-only source and Linear inspection, static Markdown link/fence/whitespace validation, git diff --check, and SHA-256 preservation verification on REVIEW-FEEDBACK.md and all pre-existing unrelated dirty files; skipped app test suites, build, e2e, service probes, and hardware trials (prose-only design pass).
Open/gated items: Stage 3B numeric 0x53 decoding remains explicitly gated on pinned eugenehp/muse-rs src/parse.rs inspection + authorized live MS-03 inspection (safe Stage 3A framing is designed); physical N13/N14/N17 hardware obligations and upstream closeout doc/Linear updates remain open/deferred.
Binding decisions/current authority: UD-01 (Track 3 NiceGUI AND Lichtblick, 2026-12-09; do not re-ask). Authority is DESIGN REFINEMENT ONLY; no DOE-89 implementation approval exists.
User decisions needed: none for Cycle 002 design review; later explicit user implementation approval after design readiness, plus hardware authorization and N13/N14 reference/tolerance agreement before live trials.

Inspect actual current packet files, git status/diffs, and referenced production code read-only, and run scoped static documentation verification. Preserve REVIEW-FEEDBACK.md history, unrelated dirty work (docs/visualize-discussion/IMPLEMENTATION-PLAN.md, PAUSE-RESUME.md, and research-plan files), existing four-channel captures/CSV/markers/v1 reviews, personal storage, and any active session. Do not modify application code as reviewer.
Append Cycle 002 with per-ID dispositions to /Users/joshc/develop/museboard/docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents/REVIEW-FEEDBACK.md, preserving history, then end with the next copyable implementer prompt. If the design is ready, set disposition to ready_for_user_implementation_approval and wait for explicit user approval before any DOE-89 coding starts.
```

## 2026-12-09T07:29:17-06:00 — Response to Cycle 002 — DOE-89 phases 1–4 design corrections (F01, F02, F04, F05, F06, F07)

- **Reviewer entry addressed:** `2026-12-09T07:14:19-06:00 — Cycle 002 — DOE-89 phases 1–4 design refinement verification` (`changes_requested`).
- **Reviewer dispositions respected:** `F03` and `F08` are `resolved` for design only (preserved); `F01`, `F02`, `F04`, `F05`, `F06`, and `F07` were `partially_resolved` and addressed below.
- **Current authority:** **DESIGN REFINEMENT ONLY**. No DOE-89 implementation or hardware approval exists.
- **Binding decision & sequence:** `UD-01` (Track 3: NiceGUI AND Lichtblick); sequence `DOE-89` → `DOE-90` → `DOE-91`.

### Changed paths (packet docs only; prior history & unrelated dirty files preserved)

1. **[PRODUCER-CONTRACT.md](PRODUCER-CONTRACT.md)** (`F01`, `F02`, `F07`):
   - **F01:** Added shared `SampledEventBase`, full Pydantic v2 schemas for `ControlAllowlistSnapshot`, `DerivedAnalyticsSnapshot`, `ChannelBandsSnapshot`, `ArtifactCandidateState`, `ChannelContactCandidate`, `ControlCommandAckEvent`, `ProducerSessionState`, and updated `RawDebugEvent`/`DebugControlAckEvent` (`capture_id`, `debug_generation`). Enumerated exact 4/8/16-channel Optics lists; added `"expected_not_yet_observed"` state; standardized monotonic freshness (`observed_monotonic_sec`) across all streams including `BatteryEvent`; specified `register_telemetry_observer(..., include_raw_debug: bool = False)` (duplicate ID rejected, idempotent unregister, all callbacks marshaled to FastAPI/asyncio event-loop thread, late-attach immediate state, terminal session-end flush); preserved `service._consume()` `event_timeout` reset on both `eeg` and `connected` transitions.
   - **F02:** Reconciled pinned `OpenMuse` (`a9be2521`) vs. directly inspected pinned `eugenehp/muse-rs` (`0293bc791c2c53a1c5a2c4e1047bbcc4f5836d2a` `src/parse.rs` & `src/types.rs`), preserving `raw_pkt_unknown1_hex`, `raw_subpkt_counter_byte`, `raw_subpkt_unknown_hex`, `openmuse_subpkt_index`, and `candidate_sensor_counter` (`counter_semantics_validated = False`); defined canonical non-decreasing notification observation `elapsed_seconds` + intra-subpacket derived offsets; specified per-stream `host_gap_threshold_sec` (`1.0 s` continuous, `15.0 s` battery, `None` control), strict top-down precedence + `hw_counter` high-water + 16-entry `seen_recent` (`7→10→9→11` non-regressing), and exhaustive 6-branch 32-bit `pkt_time_raw` partition (including `-5 s..-1 s` `clock_large_backward_anomaly`).
   - **F07:** Cited directly inspected pinned `eugenehp/muse-rs` (`0293bc791c2c53a1c5a2c4e1047bbcc4f5836d2a` `Cargo.toml` v0.2.4 `Apache-2.0`, `src/parse.rs`, `src/types.rs:141-160`), preserving unknown DRL vs. REF channel identity and volt conversion (`DRL_REF_CH0_RAW`/`DRL_REF_CH1_RAW`, `raw_u16_adc` in gated Stage 3B; Stage 3A `undecoded_pending_spec`); incorporated Cycle 002's correction to the zero-length `OpenMuse/decode.py` crash hazard (`IndexError`/`struct.error` before `offset += pkt_len`); unified first-party primary (`pos==0`) and secondary (`pos>=1`) traversal for `0x53` and variable `0x88` with next-notification recovery; fixed `CONTROL` incoming prefix ambiguity (139-byte / 124-byte / NUL-padded / coalesced), strict UTF-8 rejection (`invalid_utf8`), and combined `{}` + `[]` `container_depth <= 16`.
2. **[CAPTURE-AND-PRIVACY-CONTRACT.md](CAPTURE-AND-PRIVACY-CONTRACT.md)** (`F04`, plus minimal F01/F02 cross-reference consistency in §1):
   - Specified serialized `debug_control_lock` transitions, `debug_generation` + `capture_id` scoping, **sink-ready → worker-apply → ACK** ordering, sink-open rollback, 2 s timeout corrective disarm + `"unconfirmed_worker_state"` fail-safe, stale `RawDebugEvent` / late-ACK rejection, explicit `query_control_status` stdin + HTTP contract (`ControlCommandAckEvent`), dual-lane overload isolation across worker `Output` (`essential_queue(1024)` vs `raw_debug_queue(256)`), `NativeAdapter` (`_queue(1024)` vs `_raw_debug_queue(256)`), and `TelemetryStreamWriter`, and shared `validate_private_storage_root()` enforced across **every** newly added private output (including `MUSEBOARD_SDK_ROOT`, tracked trees, non-ignored repo paths, and symlinks).
3. **[DERIVED-ANALYTICS-CONTRACT.md](DERIVED-ANALYTICS-CONTRACT.md)** (`F05`, `F06`):
   - **F05:** Added dual live scopes (`live_session` vs. capture-synchronized `capture_aligned` yielding `<= 1e-9` parity for mid-run `t=30 s` captures and Capture #2), explicit `range_baseline_policy` (`"capture_causal"` default vs `"range_local"`), consumable `pending_eeg_drop_gap` recovery (one `"gapped"` snapshot then `"valid"` after 512 contiguous post-drop samples, separate from `analytics_drop_count_total`), and complete bounded `telemetry-reviews` schema/checksums/`_file_identity`/atomic `telemetry_<sha256>.json` reopen contract.
   - **F06:** Added typed per-stream queues (`eeg=1024`, `imu=512`, `drl_ref=256`, `control=64`) with per-stream consumable drops, `AcquisitionService` lifespan thread ownership + `loop.call_soon_threadsafe` handoff, strictly causal alignment (`t_start - 0.10 <= t_aux <= t_end` and `(t_aux, seq_aux) <= (t_end, seq_end)` — zero future lookahead), and batch coverage guard (`>= 52` IMU samples AND arrival span `>= 0.80 s` AND staleness `<= 0.50 s`).
4. **[PLAN.md](PLAN.md)** & **[README.md](README.md)**: Minimal cross-reference updates for Cycle 003 status, pinned `muse-rs` `0293bc79` URL/license, neutral `0x53` raw channel names, `"expected_not_yet_observed"`, `capture_aligned` parity, causal alignment, and `query_control_status`; all accepted F03/F08 decisions preserved.

### Per-finding author claims (not reviewer closure)

| Finding | Author Disposition | Design Evidence & Target File(s) | Remaining Gap / Gate |
| :--- | :--- | :--- | :--- |
| **F01** | `addressed` | [PRODUCER-CONTRACT.md](PRODUCER-CONTRACT.md) §1: concrete schemas (`SampledEventBase`, `ControlAllowlistSnapshot`, `DerivedAnalyticsSnapshot`, `ProducerSessionState`), exact Optics channels, `"expected_not_yet_observed"`, monotonic freshness, `register_telemetry_observer(..., include_raw_debug)`, `service._consume()` preserved. | Cycle 003 review, user approval, implementation, `TODO N18` tests. |
| **F02** | `addressed` | [PRODUCER-CONTRACT.md](PRODUCER-CONTRACT.md) §2: reconciled `OpenMuse` vs `muse-rs` headers, preserved raw header bytes, canonical observation clock, per-stream gap thresholds, ordered precedence + high-water `7→10→9→11`, exhaustive 6-branch 32-bit clock rules. | Portable contract only; physical `N13` timing/loss/scaling remains hardware-gated. |
| **F03** | *(preserved resolved)* | [CAPTURE-AND-PRIVACY-CONTRACT.md](CAPTURE-AND-PRIVACY-CONTRACT.md) §1: accepted decisions preserved; synced `elapsed_seconds` & `"expected_not_yet_observed"` cross-refs only. | Implementation & storage tests after user approval. |
| **F04** | `addressed` | [CAPTURE-AND-PRIVACY-CONTRACT.md](CAPTURE-AND-PRIVACY-CONTRACT.md) §2: sink-ready→worker-apply→ACK order, `debug_generation` + `capture_id`, timeout corrective disarm/`unconfirmed_worker_state`, `query_control_status`, 3-stage dual-lane overload isolation, `validate_private_storage_root` on all new private outputs. | Cycle 003 review, user approval, implementation, race/overload/root tests. |
| **F05** | `addressed` | [DERIVED-ANALYTICS-CONTRACT.md](DERIVED-ANALYTICS-CONTRACT.md) §1: `live_session` vs `capture_aligned` (`<= 1e-9` mid-run/Capture #2 parity), `range_baseline_policy`, consumable `pending_eeg_drop_gap` recovery, bounded `telemetry-reviews` checksum/reopen contract. | Cycle 003 review, user approval, implementation, numerical/parity tests. |
| **F06** | `addressed` | [DERIVED-ANALYTICS-CONTRACT.md](DERIVED-ANALYTICS-CONTRACT.md) §2: typed multi-stream ingress & lifespan thread handoff, strictly causal `[t_start - 0.10, t_end]` alignment (zero lookahead), `span >= 0.80 s` coverage guard closing shared-timestamp bursts. | Synthetic alignment only; physical `N14` contact validation remains hardware-gated. |
| **F07** | `addressed` | [PRODUCER-CONTRACT.md](PRODUCER-CONTRACT.md) §3: directly inspected pinned `eugenehp/muse-rs` (`0293bc79`, `Apache-2.0`), neutral `DRL_REF_CH0_RAW`/`DRL_REF_CH1_RAW` (`raw_u16_adc`) gated to Stage 3B, Cycle 002 zero-length crash correction, unified primary/secondary `0x53`/`0x88` traversal, unambiguous `CONTROL` prefix + strict UTF-8 + `{}`/`[]` depth. | Stage 3B & physical `fw 3.1.29` / `N14` checks remain gated on authorized live `MS-03` trial. |
| **F08** | *(preserved resolved)* | [PLAN.md](PLAN.md) & [README.md](README.md): accepted matrix/ownership/protocols/rollback/checklist preserved; minimal Cycle 003 & `muse-rs` `0293bc79` cross-refs updated. | Closeout upstream doc/Linear updates deferred until authorized implementation closeout. |

### Checks run (read-only & literal walkthroughs; observed outcomes)

- **Pinned external source fetch:**
  - Sandboxed `curl` to `raw.githubusercontent.com` exited `6` (`Could not resolve host`, expected sandbox network restriction).
  - Unsandboxed read-only `curl -fsSL` of `eugenehp/muse-rs` `src/parse.rs`, `src/types.rs`, and `Cargo.toml` at commit `0293bc791c2c53a1c5a2c4e1047bbcc4f5836d2a` to conversation scratch exited `0`, and all three files were read directly.
- **Pre-append static check & literal Cycle 002 counterexample walkthrough (`python3`):** exited `0` (`STATIC_6_OK`, `COUNTEREXAMPLES_ALL_OK`), proving:
  - 6 packet Markdown files pass balanced fences, zero trailing whitespace, and local link resolution.
  - `CONTROL` prefix rule passes `139 B` unprefixed JSON, `124 B` unprefixed JSON, `20 B` NUL-padded prefixed JSON, `124 B` `{`-prefixed JSON, and strict `UnicodeDecodeError` rejection.
  - `CounterTracker` high-water state passes `7→10→9→11` (`11` normal), `1.5 s` silence + `delta==1` (`ambiguous_gap_or_reset`), `5.5 s` Battery cadence (`none`), and 6-branch `pkt_time_raw` clock classification (`-2.5 s` → `clock_large_backward_anomaly`).
  - `pending_drop` consumes once (`"gapped"`) and recovers after 512 samples; F06 causal alignment excludes `t_end + 0.05` and rejects 52 shared-timestamp samples (`span == 0.0 < 0.80`).
- **Final post-append static verification across all 7 packet docs (`IMPLEMENTER-RESPONSES.md` included), `git diff --check`, `git status --short`, and post-edit `shasum -a 256` preservation check:** executed immediately after saving this section and reported in the Cycle 003 chat handoff.

### Skipped checks & limitations

- **Skipped (prose/design-only pass):** `npm run check:all`, `pytest`, `vitest`, `npm run build`, `npm run e2e`, dependency installs, service probes/restarts, hardware trials, and Linear updates.
- **Evidence limits:** Source inspection of `eugenehp/muse-rs` (`0293bc79`) does **not** establish physical behavior on this user's `MS-03` (`fw 3.1.29`), DRL/REF channel polarity, volt scaling, `N13`, `N14`, or `N17`.

### Plan / status reconciliation & decisions

- **Status:** Design corrections for `F01`, `F02`, `F04`, `F05`, `F06`, `F07` complete for Cycle 003 review; `F03` & `F08` preserved; zero application code written.
- **Binding decisions:** `UD-01` (Track 3: NiceGUI AND Lichtblick).
- **New user decisions needed:** none for Cycle 003 design review; later explicit user implementation approval after design readiness (`ready_for_user_implementation_approval`), plus hardware authorization and `N13`/`N14` reference/tolerance agreement before live trials.
- **Next actor:** **Codex** for independent Cycle 003 verification.

### Copyable reviewer return prompt (Cycle 003)

```text
Independently review DOE-89 phases 1–4 Cycle 002 design corrections in /Users/joshc/develop/museboard, feature packet /Users/joshc/develop/museboard/docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents.
Read /Users/joshc/develop/museboard/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md, references/handoffs.md, repo AGENTS.md and required docs, reviewer Cycle 002 at “2026-12-09T07:14:19-06:00 — Cycle 002 — DOE-89 phases 1–4 design refinement verification”, current packet docs (README.md, PLAN.md, PRODUCER-CONTRACT.md, CAPTURE-AND-PRIVACY-CONTRACT.md, DERIVED-ANALYTICS-CONTRACT.md), and my response at /Users/joshc/develop/museboard/docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents/IMPLEMENTER-RESPONSES.md section “2026-12-09T07:29:17-06:00 — Response to Cycle 002 — DOE-89 phases 1–4 design corrections (F01, F02, F04, F05, F06, F07)”.

I addressed F01, F02, F04, F05, F06, and F07 (author claims, awaiting reviewer verification) and preserved accepted F03 and F08 decisions. Changed (packet docs only): updated PRODUCER-CONTRACT.md, CAPTURE-AND-PRIVACY-CONTRACT.md, DERIVED-ANALYTICS-CONTRACT.md, PLAN.md, README.md, and appended IMPLEMENTER-RESPONSES.md.
Checks: direct read-only inspection of pinned eugenehp/muse-rs (0293bc791c2c53a1c5a2c4e1047bbcc4f5836d2a src/parse.rs, src/types.rs, Cargo.toml), static link/fence/whitespace validation across all packet docs, literal Python counterexample walkthroughs (139B/124B/prefixed CONTROL, 7->10->9->11 & 1.5s & -2.5s F02 rules, consumable F05 drop recovery, causal F06 alignment & batch span guard), git diff --check, and SHA-256 preservation verification on REVIEW-FEEDBACK.md and all pre-existing unrelated dirty files; skipped app test suites, build, e2e, service probes, and hardware trials (prose-only design pass).
Open/gated items: Stage 3B numeric 0x53 decoding (neutral DRL_REF_CH0_RAW/DRL_REF_CH1_RAW raw_u16_adc), fw 3.1.29 inspection, physical N13/N14/N17 hardware obligations, and upstream closeout doc/Linear updates remain open/gated.
Binding decisions/current authority: UD-01 (Track 3 NiceGUI AND Lichtblick, 2026-12-09; do not re-ask). Sequence DOE-89 -> DOE-90 -> DOE-91. Authority is DESIGN REFINEMENT ONLY; no DOE-89 implementation approval exists.
User decisions needed: none for Cycle 003 design review; explicit user implementation approval after design readiness, plus hardware authorization and N13/N14 reference/tolerance agreement before live trials.

Inspect actual current packet files, git status/diffs, and referenced production code read-only, and run scoped static documentation verification. Preserve REVIEW-FEEDBACK.md history, unrelated dirty visualization/research-plan files, existing four-channel capture/CSV/marker/v1-review contracts, private storage, and any active session. Do not edit application code as reviewer.
Append Cycle 003 with per-ID dispositions to /Users/joshc/develop/museboard/docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents/REVIEW-FEEDBACK.md, preserving history, then end with the next copyable implementer prompt. If the design is ready, set disposition to ready_for_user_implementation_approval and wait for explicit user approval before any DOE-89 coding starts.
```

## 2026-12-09T07:47:28-06:00 — Response to Cycle 003 — DOE-89 phases 1–4 design corrections (F01, F04, F05, F06, F07)

- **Reviewer entry addressed:** `2026-12-09T07:34:31-06:00 — Cycle 003 — DOE-89 Cycle 002 design-correction verification` (`changes_requested`).
- **Reviewer dispositions respected:** `F02`, `F03`, and `F08` are `resolved` for design (preserved); `F01`, `F04`, `F05`, `F06`, and `F07` were `partially_resolved` and addressed below.
- **Current authority:** **DESIGN REFINEMENT ONLY**. No DOE-89 implementation or hardware approval exists.
- **Binding decision & sequence:** `UD-01` (Track 3: NiceGUI AND Lichtblick); sequence `DOE-89` → `DOE-90` → `DOE-91`.

### Changed paths (packet docs only; prior history & unrelated dirty files preserved)

1. **[PRODUCER-CONTRACT.md](PRODUCER-CONTRACT.md)** (`F01`, `F07`, preserving `F02`):
   - **F01:** Added compact `ChannelSampleEvent(SampledEventBase)` + concrete `EegEvent`, `AuxEegEvent`, `OpticsEvent` (with exact `source_tag`-to-channel validator), `ImuEvent` (exact 6-axis validator), `DrlRefEvent` `@model_validator` enforcing legal Stage 3A/3B combinations only, and explicit 14-variant discriminated `NativeEvent` union (`_EVENT_ADAPTER`). Changed `ChannelBandsSnapshot.score_status` to per-band `dict[BandKey, BandScoreStatus]` with strict `score_status[b] == "valid"` ↔ `session_score[b]` invariant, and added `live_offline_parity_status` on `DerivedAnalyticsSnapshot`. Specified single `AcquisitionService._observe()` fallback `effective_observed_monotonic_sec` for legacy/`libmuse`/scripted `observed_monotonic_sec=None` passed consistently to both `captures` and `TelemetryProducerObserver` without mutating legacy JSON or old report IDs. Updated §1.4 seam matrix for F04 dequeue-time sequencing & side-channel dispatch.
   - **F07:** Replaced the per-packet prefix autodetection heuristic with explicit fixed-mode `ControlReassembler(framing_mode: Literal["muse_length_prefixed", "raw_utf8_stream"])` (`MUSEBOARD_CONTROL_FRAMING_MODE`, default `"muse_length_prefixed"`, never switching mid-stream or using first-character exceptions): `"muse_length_prefixed"` fails closed with `ControlEvent(parse_status="framing_error")` on unprefixed/malformed lengths; `"raw_utf8_stream"` strips only trailing `0x00` NULs and never touches byte `0`. Walked through Cycle 003's `b'{"fw":"'` + `b'2' + b'x'*48 + b'"}'` continuation showing zero silent deletion in either mode; preserved strict UTF-8, combined `{}`+`[]` depth, unified `0x53`/`0x88` traversal, pinned `muse-rs` `0293bc79`, neutral `0x53` raw names, and physical gates.
2. **[CAPTURE-AND-PRIVACY-CONTRACT.md](CAPTURE-AND-PRIVACY-CONTRACT.md)** (`F04`, plus `F01` fallback cross-ref in §1.1, preserving `F03`):
   - Aligned §1.1 `elapsed_seconds` wording to `effective_observed_monotonic_sec` from `AcquisitionService._observe()`.
   - Specified single **dequeue-time wire `sequence` allocation** inside `worker_io.Output.run()` (strictly draining `essential_queue(1024)` before `raw_debug_queue(256, 512 KiB)`; raw drops occur pre-numbering so `0, 2, 1` inversions and wire gaps cannot happen), keeping sample/causal identity (`PacketTimingMeta`) and raw attribution (`capture_id`, `debug_generation`) separate from transport `sequence`.
   - Specified `NativeAdapter._read_stdout()` running `EventDecoder.decode()` on every wire frame first, then dispatching `RawDebugEvent` exclusively to `_raw_debug_queue(256)` → side-channel `service._observe_raw_debug()` while essential events flow in strictly increasing subsequence to `_queue(1024)` → `service._observe()` (both strict validators preserved intact).
   - Specified terminal discard (`disconnected` / `ErrorEvent` clears queued `raw_debug_queue` and rejects new raw offers so zero post-terminal frames appear) and honest bounded single-frame head-of-line pipe latency (`<= 5 KiB` `RawDebugEvent`). Preserved accepted sink/apply/ACK, `debug_generation`, `query_control_status`, and all-private-output root safeguards.
3. **[DERIVED-ANALYTICS-CONTRACT.md](DERIVED-ANALYTICS-CONTRACT.md)** (`F05`, `F06`):
   - **F05:** Defined `full_support_within_range` (`window_start >= range_start` AND `window_end <= range_end`, never reading past `range_end`), explicitly showing why Cycle 003's `24.5 s` centered window ending at `25.49609375 s` is excluded from `[10.0, 25.0]` and matched over the identical subset. Explicitly qualified live/offline `<= 1e-9` equality with zero live consumer drops (`comparable_zero_consumer_drops` vs `diverged_live_consumer_drops_occurred`), preserving offline evaluation on complete raw recordings without inventing dropped live frames.
   - **F06:** Restored the complete, single authoritative `detectors_v1@1.0.0` specification under §2.3 (`§2.3.A–§2.3.D`): exact blink causal median/FWHM (`r - l + 1` contiguous half-height samples `/ 256.0` in `[0.05, 0.60] s`) and bilateral check; jaw-clench notch-masked EMG; IMU magnitude-deviation/gyro; and full `contact_quality_candidate_v1` definitions (`is_flat`, `railing_fraction`, `mains_ratio = (P_{48..52} + P_{58..62}) / P_{0.5..100}`, `broadband_std_uv = sqrt(P_{0.5..45})`), 6-step ordered status precedence, `n14_validated=False`, and all positive/negative numerical proving examples, while preserving accepted causal alignment, multi-stream queues, and span guard.
4. **[PLAN.md](PLAN.md)** & **[README.md](README.md)**: Minimal cross-reference updates for Cycle 004 review status, compact `ChannelSampleEvent`/`NativeEvent` union, dequeue-time sequencing, `full_support_within_range` + zero-drop equality precondition, §2.3.A–D `detectors_v1@1.0.0`, and explicit `CONTROL` framing mode; preserved all accepted `F02`/`F03`/`F08` content.

### Per-finding author claims (not reviewer closure)

| Finding | Author Disposition | Design Evidence & Target File(s) | Remaining Gap / Gate |
| :--- | :--- | :--- | :--- |
| **F01** | `addressed` | [PRODUCER-CONTRACT.md](PRODUCER-CONTRACT.md) §1.2, §1.6 & [CAPTURE-AND-PRIVACY-CONTRACT.md](CAPTURE-AND-PRIVACY-CONTRACT.md) §1.1: `ChannelSampleEvent`, concrete `AuxEegEvent`/`OpticsEvent`/`ImuEvent`/`DrlRefEvent` validator, 14-variant `NativeEvent` union, per-band `score_status`, consistent `observed_monotonic_sec=None` fallback. | Cycle 004 review, user approval, implementation, `TODO N18` tests. |
| **F02** | *(preserved resolved)* | [PRODUCER-CONTRACT.md](PRODUCER-CONTRACT.md) §2: accepted header/precedence/clock/canonical-time design preserved unchanged. | Physical `N13` timing/loss/scaling remains hardware-gated. |
| **F03** | *(preserved resolved)* | [CAPTURE-AND-PRIVACY-CONTRACT.md](CAPTURE-AND-PRIVACY-CONTRACT.md) §1: accepted multi-stream capture/recovery/export design preserved; §1.1 synced to F01 fallback wording. | Implementation & storage tests after user approval. |
| **F04** | `addressed` | [CAPTURE-AND-PRIVACY-CONTRACT.md](CAPTURE-AND-PRIVACY-CONTRACT.md) §2.5, §2.7 & [PRODUCER-CONTRACT.md](PRODUCER-CONTRACT.md) §1.4: dequeue-time `Output` wire numbering (`0, 1, 2`), pre-sequence raw drops, `EventDecoder`-before-side-channel dispatch preserving strict `_observe()`, terminal raw discard, bounded single-frame head-of-line latency. | Cycle 004 review, user approval, implementation, lane/race/overload tests. |
| **F05** | `addressed` | [DERIVED-ANALYTICS-CONTRACT.md](DERIVED-ANALYTICS-CONTRACT.md) §1.3–1.5: `full_support_within_range` window rule (`24.5 s` center ending `25.49609375 s` excluded from `[10, 25]`), zero-consumer-drop equality precondition + `diverged_live_consumer_drops_occurred` parity flag. | Cycle 004 review, user approval, implementation, parity/range/drop tests. |
| **F06** | `addressed` | [DERIVED-ANALYTICS-CONTRACT.md](DERIVED-ANALYTICS-CONTRACT.md) §2.3–2.4: complete authoritative `detectors_v1@1.0.0` math/thresholds/precedence/examples restored (`blink` FWHM & bilateral, `jaw_clench`, `head_motion`, `contact` `mains_ratio`/`broadband_std_uv`/6-step precedence), causal alignment & span guard preserved. | Synthetic math only; physical `N14` contact validation remains hardware-gated. |
| **F07** | `addressed` | [PRODUCER-CONTRACT.md](PRODUCER-CONTRACT.md) §3.3–3.4: explicit deterministic `ControlReassembler(framing_mode)` (`"muse_length_prefixed"` fail-closed `framing_error` vs `"raw_utf8_stream"`), eliminating Cycle 003's silent `'2'` deletion without first-char hacks; accepted traversal/UTF-8/pinned `muse-rs`/neutral `0x53` preserved. | Stage 3B numeric `0x53` & incoming `fw 3.1.29` framing mode verification remain gated on authorized live `MS-03` trial. |
| **F08** | *(preserved resolved)* | [PLAN.md](PLAN.md) & [README.md](README.md): accepted matrix/ownership/protocols/rollback/checklist preserved; minimal Cycle 004 cross-refs updated. | Closeout upstream doc/Linear updates deferred until authorized implementation closeout. |

### Checks run (read-only & literal walkthroughs; observed outcomes)

- **Pre-append static check & literal Cycle 003 counterexample walkthrough (`python3`):** exited `0` (`STATIC_6_OK`, `CYCLE_003_COUNTEREXAMPLES_ALL_OK`), proving:
  - 6 pre-append packet Markdown docs pass balanced fences, zero trailing whitespace, and local link resolution.
  - **F01:** mixed per-band `score_status` (`alpha="constant_baseline"`/`None` + `beta="valid"`/`0.65`) and `observed_monotonic_sec=None` fallback (`elapsed = 1.25 >= 0.0`).
  - **F04:** dequeue-time priority draining yields wire `0, 1, 2` (`eeg`, `debug_control_ack`, `raw_debug`), passing `EventDecoder` (`0, 1, 2`) and side-channel `_observe()` (`0, 1`).
  - **F05:** `512/64` grid window `k=94` centered at `24.5 s` spans `[23.5, 25.49609375]` (`> 25.0 s`, excluded under `full_support_within_range`); last included window `k=92` ends at `24.99609375 <= 25.0`.
  - **F06:** `contact_status` precedence maps `mains=0.997` + `artifact=True` → `"unverified_candidate_poor"`, `mains=0.05` + `artifact=True` → `"unverified_candidate_artifact_confounded"`, `artifact=False` → `"unverified_candidate_nominal_signal"`.
  - **F07:** Cycle 003 continuation `b'{"fw":"'` + `b'2' + b'x'*48 + b'"}'` (`len=51`, `ord('2')=50`) preserves all 49 chars under `"raw_utf8_stream"`, fails closed immediately on unprefixed `b'{"fw":"'` under `"muse_length_prefixed"`, and preserves all 49 chars on genuinely length-prefixed `bytes([51]) + ...`.
- **Final post-append static verification across all 7 packet docs (`IMPLEMENTER-RESPONSES.md` included), `git diff --check`, `git status --short`, and post-edit `shasum -a 256` preservation check:** executed immediately after saving this section and reported in the Cycle 004 chat handoff.

### Skipped checks & limitations

- **Skipped (prose/design-only pass):** `npm run check:all`, `pytest`, `vitest`, `npm run build`, `npm run e2e`, installs, service probes/restarts, hardware trials, and Linear updates.
- **Evidence limits:** No code or tests implemented yet; pinned `eugenehp/muse-rs` (`0293bc79`) inspection and literal walkthroughs do not establish physical `MS-03` (`fw 3.1.29`) `0x53` meaning, incoming `CONTROL` wire framing mode, `N13`, `N14`, or `N17`.

### Plan / status reconciliation & decisions

- **Status:** Cycle 003 design corrections complete for Cycle 004 review; `F02`/`F03`/`F08` preserved; zero application code written.
- **Binding decisions:** `UD-01` (Track 3: NiceGUI AND Lichtblick).
- **New user decisions needed:** none for Cycle 004 design review; explicit user implementation approval after design readiness (`ready_for_user_implementation_approval`), plus hardware authorization and `N13`/`N14` reference/tolerance agreement before live trials.
- **Next actor:** **Codex** for independent Cycle 004 verification.

### Copyable reviewer return prompt (Cycle 004)

```text
Independently review DOE-89 phases 1–4 Cycle 003 design corrections in /Users/joshc/develop/museboard, feature packet /Users/joshc/develop/museboard/docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents.
Read /Users/joshc/develop/museboard/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md, references/handoffs.md, repo AGENTS.md and required docs, reviewer Cycle 003 at “2026-12-09T07:34:31-06:00 — Cycle 003 — DOE-89 Cycle 002 design-correction verification”, all five current packet design documents (README.md, PLAN.md, PRODUCER-CONTRACT.md, CAPTURE-AND-PRIVACY-CONTRACT.md, DERIVED-ANALYTICS-CONTRACT.md), and my response at /Users/joshc/develop/museboard/docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents/IMPLEMENTER-RESPONSES.md section “2026-12-09T07:47:28-06:00 — Response to Cycle 003 — DOE-89 phases 1–4 design corrections (F01, F04, F05, F06, F07)”.

I addressed F01, F04, F05, F06, and F07 (author claims, awaiting reviewer verification) and preserved accepted F02, F03, and F08 decisions. Changed (packet docs only): updated PRODUCER-CONTRACT.md, CAPTURE-AND-PRIVACY-CONTRACT.md, DERIVED-ANALYTICS-CONTRACT.md, PLAN.md, README.md, and appended IMPLEMENTER-RESPONSES.md.
Checks: static Markdown link/fence/whitespace validation across all packet docs (ALL_7_DOCS_OK), literal Python walkthroughs reproducing Cycle 003 cases (F01 mixed score_status & None fallback; F04 dequeue-time 0,1,2 wire sequence + side-channel _observe(); F05 24.5s/25.49609375s range exclusion under full_support_within_range; F06 contact precedence; F07 b'{"fw":"' + b'2'+b'x'*48+b'"}' under explicit framing modes), git diff --check, and SHA-256 preservation verification on REVIEW-FEEDBACK.md and all pre-existing unrelated dirty files; skipped app suites, build, e2e, service probes, and hardware trials (prose-only design pass).
Open/gated items: Stage 3B numeric 0x53 decoding (neutral DRL_REF_CH0_RAW/DRL_REF_CH1_RAW raw_u16_adc), incoming fw 3.1.29 CONTROL mode confirmation, physical N13/N14/N17 hardware obligations, and upstream closeout doc/Linear updates remain open/gated.
Binding decisions/current authority: UD-01 (Track 3 NiceGUI AND Lichtblick, 2026-12-09; do not re-ask). Sequence DOE-89 -> DOE-90 -> DOE-91. Authority is DESIGN REFINEMENT ONLY; no DOE-89 implementation approval exists.
User decisions needed: none for Cycle 004 design review; explicit user implementation approval after design readiness, plus hardware authorization and N13/N14 reference/tolerance agreement before live trials.

Inspect actual current packet files, git status/diffs, and referenced production code read-only, and run scoped static documentation verification. Preserve REVIEW-FEEDBACK.md history, unrelated dirty visualization/research-plan files, existing four-channel capture/CSV/marker/v1-review contracts, private storage, and any active session. Do not edit application code as reviewer.
Append Cycle 004 with per-ID dispositions to /Users/joshc/develop/museboard/docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents/REVIEW-FEEDBACK.md, preserving history, then end with the next copyable implementer prompt. If the design is ready, set disposition to ready_for_user_implementation_approval and wait for explicit user approval before any DOE-89 coding starts.
```


---

## 2026-12-09T09:31:56-06:00 — Explicit User Implementation Approval Recorded (DOE-89 Phases 1–4 Software-Only)

- **Reviewer baseline:** Codex Cycle 004 (`2026-12-09T08:52:44-06:00`, verdict `ready_for_user_implementation_approval`, `F01`–`F08` resolved for design only).
- **User approval source:** User reply `"Yes, proceed."` (`2026-12-09T09:28:27-06:00`) directly answering the scope clarification prompt (`"Would you like to approve software-only implementation of DOE-89 phases 1–4 now (keeping hardware trials deferred)?"`).
- **Exact approved scope:**
  - Implement **DOE-89 phases 1–4** software modules and portable/synthetic `TODO N18` tests against frozen contracts (`PRODUCER-CONTRACT.md`, `CAPTURE-AND-PRIVACY-CONTRACT.md`, `DERIVED-ANALYTICS-CONTRACT.md`, `PLAN.md`).
  - Stage 3A `0x53` (`undecoded_pending_spec`) included; **Stage 3B numeric `0x53` decoding, incoming `fw 3.1.29` `CONTROL` framing verification, and physical `N13`/`N14`/`N17` hardware trials remain explicitly deferred/gated**.
  - Binding decisions preserved: **`UD-01` (Track 3: NiceGUI AND Lichtblick)**; **`DOE-89` only** (do not start `DOE-90` or `DOE-91`, do not edit `REVIEW-FEEDBACK.md`, upstream closeout docs, `frontend/`, v1 `Review`, `sync_anchors.py`, or unrelated working-tree files).

---

## 2026-12-09T11:46:24-06:00 — Implementation Report — DOE-89 Phases 1–4 Software-Only (Cycle 005 Review Request)

- **Authorization & Scope:** Implemented under explicit user software-only approval (`"Yes, proceed."`, `2026-12-09T09:28:27-06:00`, recorded above) following Codex Cycle 004 (`ready_for_user_implementation_approval`). Covers **DOE-89 phases 1–4 only** (Stage 3A `0x53` included; Stage 3B numeric `0x53` decoding, incoming `fw 3.1.29` `CONTROL` framing verification, and physical `N13`/`N14`/`N17` hardware gates remain open). Binding decision `UD-01` (Track 3: NiceGUI AND Lichtblick) preserved; `DOE-90` / `DOE-91`, `frontend/`, v1 `Review`, `sync_anchors.py`, `welch_psd.py`, upstream closeout docs, manifests/locks, and `REVIEW-FEEDBACK.md` untouched.

### Summary by Finding (`F01`–`F08`, author claims awaiting independent Codex Cycle 005 verification)

- **`F01` (Producer contract, observer boundary & WS compat):**
  - Added versioned events (`PRODUCER_CONTRACT_VERSION = "1.0.0"`, `PacketTimingMeta`, `AuxEegEvent`, `OpticsEvent`, `ImuEvent`, `ControlAllowlistSnapshot`, `ControlEvent`, `BatteryEvent`, `DrlRefEvent`, `RawDebugEvent`, `DebugControlAckEvent`, `ControlCommandAckEvent`, `DerivedAnalyticsSnapshot` + `EventDecoder` union) in [backend/acquisition/protocol.py](../../../backend/acquisition/protocol.py) while preserving unconstrained `EegEvent` channel lists for existing `backend/analysis/review.py` validation.
  - Added `ProducerSessionState`, `TelemetryProducerObserver`, initial stream availability, and monotonic staleness helpers in [backend/acquisition/telemetry_hooks.py](../../../backend/acquisition/telemetry_hooks.py).
  - Updated [backend/acquisition/service.py](../../../backend/acquisition/service.py) and [backend/acquisition/api.py](../../../backend/acquisition/api.py) to filter `/api/sessions/{run_id}/events` to `LEGACY_EVENT_TYPES`, keep `event_timeout` fed only by `connected` and `eeg`, normalize `observed_monotonic_sec` once per incoming event, and expose telemetry observer registration (`include_raw_debug=False` default).
- **`F02` & `F07` (OpenMuse framing, 32-bit clocks, Stage 3A `0x53`, variable `0x88` & `CONTROL` framing):**
  - Implemented `AthenaFramingDecoder` and `PacketIntegrityTracker` in [backend/acquisition/openmuse_framing.py](../../../backend/acquisition/openmuse_framing.py), preserving `OpenMuse` `a9be2521` and `muse-rs` `0293bc79` header/counter fields (`counter_semantics_validated=False`), bounded `pkt_len` recovery, primary/secondary `0x53` Stage 3A `DrlRefItem` traversal, primary/secondary `0x88` variable-length skipping, 6-branch 32-bit clock classification, and high-water counter reorder/duplicate detection.
  - Implemented `ControlReassembler` in [backend/acquisition/openmuse_control.py](../../../backend/acquisition/openmuse_control.py) with explicit `framing_mode` (`"muse_length_prefixed"` fail-closed vs `"raw_utf8_stream"` — rejecting length-prefix guessing so the Cycle 003 `b'{"fw":"'` + `b'2' + b'x'*48 + b'"}'` vector preserves `"2"` verbatim), strict incremental UTF-8, `4096 B` cap, combined `{}`/`[]` depth `<= 16`, and strict allowlist filtering (`fw`, `hw`, `rc`, `bp`, `preset`, `ps`).
  - Preserved legacy `PacketDecoder.feed()`, added `TelemetryPacketDecoder.feed_notification()` in [backend/acquisition/openmuse_packets.py](../../../backend/acquisition/openmuse_packets.py), and wired `openmuse_session.py` + `openmuse_worker.py`.
- **`F03` (Bounded multi-stream capture, atomic manifest v2, crash recovery, CSV exports & rollback):**
  - Added [backend/capture/storage_guard.py](../../../backend/capture/storage_guard.py) (`validate_private_storage_root`, `ensure_no_symlink_in_subtree`, allowing ignored `recordings`, `.artifacts`, `.work`, `data` while blocking tracked folders, symlinks, non-ignored repo paths, and `MUSEBOARD_SDK_ROOT`).
  - Extended [backend/capture/models.py](../../../backend/capture/models.py), [backend/capture/writer.py](../../../backend/capture/writer.py) (`SampleWriter.max_sample_elapsed` + `TelemetryStreamWriter` lazy stream files, `0o600` `O_EXCL`/`O_NOFOLLOW`, `64 MiB` raw-debug cap, non-locking drain on unbind), [backend/capture/telemetry_readers.py](../../../backend/capture/telemetry_readers.py), [backend/capture/manager.py](../../../backend/capture/manager.py) (atomic `manifest_schema_version: 2`, `Path.write_text` compat, crash recovery across all `*.ndjson`, `MUSEBOARD_ENABLE_EXTENDED_TELEMETRY=0` rollback), and [backend/capture/api.py](../../../backend/capture/api.py) (`GET /api/captures/{capture_id}/streams/{stream_name}.csv`).
- **`F04` (Default-off raw BLE debug, Sink-Ready -> Worker-Apply -> ACK, dual-lane `worker_io`, side-channel adapter):**
  - Updated [backend/acquisition/worker_io.py](../../../backend/acquisition/worker_io.py) (`Output` essential `1024` prioritized over `raw_debug` `256` / `512 KiB`, dequeue-time wire `sequence`, pre-sequence drop, terminal raw discard; `Controls` bounded `4096 B` multi-command stdin loop) and [backend/acquisition/platforms/macos_native.py](../../../backend/acquisition/platforms/macos_native.py) (`_raw_debug_queue` split after `EventDecoder.decode()`).
  - Updated [backend/acquisition/service.py](../../../backend/acquisition/service.py) and [backend/capture/api.py](../../../backend/capture/api.py) with `debug_control_lock`, generation-guarded sink prepare/unbind, `2.0 s` ACK timeout corrective disarm + `unconfirmed_worker_state`, `POST /api/captures/{capture_id}/debug-raw`, and rate-limited `POST /api/sessions/{run_id}/query-control-status` (with `CONTROL` `v6`/`s` worker support).
- **`F05` & `F06` (Open spectral math `bands_v2`, causal `session_score_v1`, `detectors_v1`, live/offline parity, immutable `telemetry_<sha256>.json`):**
  - Added [backend/analysis/bands_v2.py](../../../backend/analysis/bands_v2.py) (`spectral_bands_v2@1.0.0`, `session_score_v1@1.0.0`, `StreamingBandsEngine`), [backend/analysis/detectors_v1.py](../../../backend/analysis/detectors_v1.py) (`detectors_v1@1.0.0` with `[t_start - 0.10, t_end]` causal IMU alignment, blink FWHM/bilateral, notched jaw clench, `N14`-unverified contact candidate precedence), [backend/analysis/live_runner.py](../../../backend/analysis/live_runner.py) (dual `live_session` / `capture_aligned` scopes and consumable drop recovery), [backend/analysis/telemetry_review.py](../../../backend/analysis/telemetry_review.py) (`full_support_within_range`, `capture_causal`/`range_local` policies, isolated `telemetry_<sha256>.json`), and [backend/analysis/api.py](../../../backend/analysis/api.py) (`telemetry_router` + `telemetry_analysis_router`).
- **`F08` (Acceptance coverage & honest hardware separation):**
  - Added/updated portable synthetic `TODO N18` test suites across `backend/tests/acquisition/` (`test_protocol.py`, `test_openmuse_framing.py`, `test_openmuse_control.py`, `test_telemetry_capture.py`, `test_raw_debug_privacy.py`, `test_macos_native.py`, `test_worker_io.py`, `test_openmuse_wire_integration.py`, `test_service.py`) and `backend/tests/analysis/` (`test_bands_v2.py`, `test_detectors_v1.py`, `test_live_runner.py`, `test_telemetry_reviews.py`), preserving all 4 `TODO N13`/`N14`/`N17` skips in `test_openmuse_pending.py` and existing `test_observation_review.py` / `test_review_api.py`.

### Actual Post-Final-Edit Verification Commands & Outcomes

- **`PATH="/Users/joshc/.nvm/versions/node/v24.21.0/bin:$PATH" npm run check:all`** -> **exit 0** (sandboxed, Node `v24.21.0` matching `.nvmrc` / `package.json` `engines.node`; earlier attempt under default `v20.20.0` failed in Vitest with `undici` `TypeError: webidl.util.markAsUncloneable is not a function`):
  - `check:python`: `uv run ruff format --check && uv run ruff check && pyright` -> `120 files already formatted`, `All checks passed!`, `0 errors, 0 warnings, 0 informations`
  - `check:frontend`: `prettier`, `eslint`, `tsc` -> passed (`exit 0`)
  - `test:python` (`uv run pytest`): **`254 passed, 4 skipped in 46.52s`**, **`89.06%`** total coverage (threshold `80.0%`). All 4 skips are the unchanged hardware-gated `N13`/`N14`/`N17` tests in `backend/tests/acquisition/test_openmuse_pending.py`.
  - `test:frontend` (`vitest run --root frontend --coverage`): **`Test Files 48 passed (48)`**, **`Tests 218 passed (218)`**
- **`PATH="/Users/joshc/.nvm/versions/node/v24.21.0/bin:$PATH" npm run build`** -> **exit 0** (`✓ built in 540ms`)
- **`PATH="/Users/joshc/.nvm/versions/node/v24.21.0/bin:$PATH" npm run e2e`** -> **exit 0**, **`10 passed (1.2m)`** (`BypassSandbox: true` for loopback/Playwright after sandboxed run timed out probing `http://127.0.0.1:8001/api/runtime`; note no source edits occurred after this E2E run)
- **`git status --short && git diff --check`** -> **exit 0** (no whitespace/conflict markers; only approved DOE-89 paths + the 5 pre-existing unrelated dirty docs)

### Preservation SHA-256 Verification

- `docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents/REVIEW-FEEDBACK.md`: `1f6ab99900c9d521e540ea9e02ac429350d670182be4f33aa7fcd144f7c0a3d9` (exact match)
- `docs/visualize-discussion/IMPLEMENTATION-PLAN.md`: `3c0a9e03b76f9cf5469901f9d09311ee6c29971b735d94279d369efea8cfa431` (exact match)
- `docs/visualize-discussion/PAUSE-RESUME.md`: `caad939b6112e53d31e33790e974323c72b1e5175accd3cf848c96ef8cd25d15` (exact match)
- `docs/plans/2026-12-08--all-telemetry-admin-dashboard-research/README.md`: `9144fdd2ff92a23d80f8822cbc7699fe139e279dd24d87b6e9401dd337c6a65a` (exact match)
- `docs/plans/2026-12-08--all-telemetry-admin-dashboard-research/APPENDIX.md`: `3f5b9f5942675f4368b6fac01e4495ac2058c59bee040756384f3846dce87e6c` (exact match)
- `docs/plans/2026-12-08--all-telemetry-admin-dashboard-research/PRAGMATIC-NEXT-STEP.md`: `b5d7c73c67dee31cff0373912d7853e64e394af8503e0ef8726e0c405bd4037d` (exact match)
- Existing legacy files untouched (`frontend/**`, `backend/analysis/models.py`, `backend/analysis/spectral.py`, `backend/analysis/review.py`, `backend/visualization/**`, `backend/tests/acquisition/test_openmuse_pending.py`, `backend/tests/analysis/test_observation_review.py`, `backend/tests/analysis/test_review_api.py`, `pyproject.toml`, `uv.lock`, `package.json`, `.gitignore`, `docs/MUSE-TELEMETRY-AND-CAPTURE-AUDIT.md`, `docs/CAPABILITY-MAP.md`, `docs/PROCESS.md`, `docs/bluetooth/VALIDATION-TODO.md`).

### Changed & Added Implementation Paths (from `git status --short`)

- **Modified:** `backend/acquisition/api.py`, `backend/acquisition/openmuse_packets.py`, `backend/acquisition/openmuse_session.py`, `backend/acquisition/openmuse_worker.py`, `backend/acquisition/platforms/macos_native.py`, `backend/acquisition/protocol.py`, `backend/acquisition/service.py`, `backend/acquisition/worker_io.py`, `backend/analysis/api.py`, `backend/capture/api.py`, `backend/capture/manager.py`, `backend/capture/models.py`, `backend/capture/writer.py`, `backend/tests/acquisition/test_openmuse_wire_integration.py`, `backend/tests/acquisition/test_protocol.py`, `backend/tests/acquisition/test_service.py`, `backend/tests/acquisition/test_worker_io.py`, plus `docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents/IMPLEMENTER-RESPONSES.md`.
- **Added:** `backend/acquisition/openmuse_control.py`, `backend/acquisition/openmuse_framing.py`, `backend/acquisition/telemetry_hooks.py`, `backend/analysis/bands_v2.py`, `backend/analysis/detectors_v1.py`, `backend/analysis/live_runner.py`, `backend/analysis/telemetry_review.py`, `backend/capture/storage_guard.py`, `backend/capture/telemetry_readers.py`, `backend/tests/acquisition/test_macos_native.py`, `backend/tests/acquisition/test_openmuse_control.py`, `backend/tests/acquisition/test_openmuse_framing.py`, `backend/tests/acquisition/test_raw_debug_privacy.py`, `backend/tests/acquisition/test_telemetry_capture.py`, `backend/tests/analysis/test_bands_v2.py`, `backend/tests/analysis/test_detectors_v1.py`, `backend/tests/analysis/test_live_runner.py`, `backend/tests/analysis/test_telemetry_reviews.py`.

### Open / Hardware-Gated Obligations (Unchanged & Explicitly Preserved)

- All new verification added in this pass uses synthetic/portable fixtures (`TODO N18`). Synthetic checks never close physical hardware gates.
- Open obligations awaiting physical MS-03 authorization + agreed `N13`/`N14` references/tolerances:
  1. Live firmware `3.1.29` incoming `CONTROL` framing mode confirmation (`"muse_length_prefixed"` vs `"raw_utf8_stream"`).
  2. Stage 3B numeric `0x53` decoding (`DRL_REF_CH0_RAW`/`DRL_REF_CH1_RAW` `raw_u16_adc` calibration/units).
  3. Physical `N13` (independent timing/unit validation, packet loss/reorder checks), `N14` (labeled contact-quality/artifact trials), and `N17` (keepalive/power-off verification).
- **Deferred downstream scope:** `DOE-90` (`TelemetryAdminHub` / `MUSEBOARD_ADMIN_TOKEN`), `DOE-91` (`NiceGUI` AND `Lichtblick` UI per `UD-01`), upstream closeout docs (`MUSE-TELEMETRY-AND-CAPTURE-AUDIT.md`, `CAPABILITY-MAP.md`, `VALIDATION-TODO.md`, `PROCESS.md`), and Linear status/comment updates remain untouched pending independent Codex acceptance of this DOE-89 software-only slice.
- **Next actor:** **Codex** for independent Cycle 005 implementation verification.

### Copyable Reviewer Return Prompt (Cycle 005)

```text
Independently verify DOE-89 phases 1–4 software-only implementation in /Users/joshc/develop/museboard, feature packet /Users/joshc/develop/museboard/docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents.
Read /Users/joshc/develop/museboard/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md, references/handoffs.md, repo AGENTS.md and required docs, reviewer Cycle 004 at “2026-12-09T08:52:44-06:00 — Cycle 004 — DOE-89 design readiness and user implementation approval gate”, current packet docs (README.md, PLAN.md, PRODUCER-CONTRACT.md, CAPTURE-AND-PRIVACY-CONTRACT.md, DERIVED-ANALYTICS-CONTRACT.md), and my response at /Users/joshc/develop/museboard/docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents/IMPLEMENTER-RESPONSES.md sections “2026-12-09T09:31:56-06:00 — Explicit User Implementation Approval Recorded (DOE-89 Phases 1–4 Software-Only)” and “2026-12-09T11:46:24-06:00 — Implementation Report — DOE-89 Phases 1–4 Software-Only (Cycle 005 Review Request)”.

I implemented F01–F08 across DOE-89 phases 1–4 (author claims, awaiting independent reviewer verification):
- Modified: backend/acquisition/{api.py,openmuse_packets.py,openmuse_session.py,openmuse_worker.py,platforms/macos_native.py,protocol.py,service.py,worker_io.py}, backend/analysis/api.py, backend/capture/{api.py,manager.py,models.py,writer.py}, and backend/tests/acquisition/{test_openmuse_wire_integration.py,test_protocol.py,test_service.py,test_worker_io.py}.
- Added: backend/acquisition/{openmuse_control.py,openmuse_framing.py,telemetry_hooks.py}, backend/analysis/{bands_v2.py,detectors_v1.py,live_runner.py,telemetry_review.py}, backend/capture/{storage_guard.py,telemetry_readers.py}, backend/tests/acquisition/{test_macos_native.py,test_openmuse_control.py,test_openmuse_framing.py,test_raw_debug_privacy.py,test_telemetry_capture.py}, and backend/tests/analysis/{test_bands_v2.py,test_detectors_v1.py,test_live_runner.py,test_telemetry_reviews.py}.

Checks (all run after final code edit):
- PATH="/Users/joshc/.nvm/versions/node/v24.21.0/bin:$PATH" npm run check:all -> exit 0 (ruff format --check / ruff check / pyright 0 errors across 120 files; prettier / eslint / tsc exit 0; uv run pytest -> 254 passed, 4 skipped in 46.52s, 89.06% coverage >= 80.0%; vitest -> 48 files / 218 passed). Node v24.21.0 matches .nvmrc and package.json engines.node (default shell v20.20.0 fails vitest/undici webidl check).
- PATH="/Users/joshc/.nvm/versions/node/v24.21.0/bin:$PATH" npm run build -> exit 0 (built in 540ms).
- PATH="/Users/joshc/.nvm/versions/node/v24.21.0/bin:$PATH" npm run e2e -> exit 0, 10 passed (1.2m) (run outside sandbox for loopback 127.0.0.1:8001 after sandboxed run timed out waiting on webServer).
- git status --short, git diff --check, and SHA-256 hashes verified exact match on REVIEW-FEEDBACK.md and all 5 pre-existing unrelated dirty docs.
- Skipped: hardware MS-03 trials, live firmware 3.1.29 CONTROL mode check, Stage 3B numeric 0x53 verification, and physical N13/N14/N17 validation.

Open/gated items: live fw 3.1.29 incoming CONTROL framing confirmation, Stage 3B numeric 0x53 decoding/validation, physical N13/N14/N17 hardware obligations, upstream closeout doc/Linear updates, and unapproved DOE-90 / DOE-91 work.
Binding decisions/current authority: UD-01 (Track 3 NiceGUI AND Lichtblick, 2026-12-09; do not re-ask). Sequence DOE-89 -> DOE-90 -> DOE-91. Authority covers DOE-89 phases 1–4 software-only per user "Yes, proceed." (2026-12-09T09:28:27-06:00).
User decisions needed: none for software verification; explicit hardware authorization and N13/N14 reference/tolerance agreement remain required for physical acceptance, and explicit user closeout/handoff acceptance before starting DOE-90.

Inspect actual implementation files, diffs, tests, and runtime behavior against PRODUCER-CONTRACT.md, CAPTURE-AND-PRIVACY-CONTRACT.md, DERIVED-ANALYTICS-CONTRACT.md, and PLAN.md, and independently run the portable verification suite. Preserve REVIEW-FEEDBACK.md history, unrelated dirty visualization/research-plan files, existing four-channel capture/CSV/marker/v1-review contracts, private storage, and any active session. Do not edit application code as reviewer.
Append Cycle 005 with per-ID dispositions to /Users/joshc/develop/museboard/docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents/REVIEW-FEEDBACK.md, preserving history, then end with the next copyable implementer prompt (closeout/DOE-90 handoff gate if accepted, noting remaining hardware obligations, or Cycle 005 correction instructions if changes are requested).
```

---

## 2026-12-09T14:16:36-06:00 — Response to Cycle 005 — DOE-89 Phases 1–4 Software-Only Corrections (`F08`, `F09`–`F18`)

- **Authorization & Scope:** Executed under explicit user software-only approval (`"Yes, proceed."`, `2026-12-09T09:28:27-06:00`) following Codex Cycle 005 (`2026-12-09T13:30:27-06:00`, verdict `changes_requested`). Covers **DOE-89 phases 1–4 software-only corrections** only. Stage 3B numeric `0x53` decoding (`stage3b_enabled=False`), incoming `fw 3.1.29` `CONTROL` framing verification, physical `N13`/`N14`/`N17` gates, upstream closeout docs, Linear updates, and `DOE-90` / `DOE-91` remain open/unstarted. Binding `UD-01` (**Track 3: NiceGUI AND Lichtblick**) preserved.
- **Pre-fix failing regressions recorded (`TODO N18`):** Added failing regression cases before fixes; initial suite execution observed `11 failed, 6 passed` across targeted `F09`–`F18` cases prior to implementing production corrections, followed by `capture/protocol/worker_io/test` fixes verified after the final code edit.

### Per-ID Responses (`F08` and `F09`–`F18`, awaiting independent Codex Cycle 006 verification)

- **`F09` (`addressed`):** Rewrote `_work` cancellation/teardown in [backend/acquisition/service.py](../../../backend/acquisition/service.py) using `try ... finally`, handling `asyncio.CancelledError` inside `_cancel_raw_task`, calling `_fail_pending_acks`, and completing `_close_transport`, `captures.stop_run`, and `store.save` on timeout, pre-connect `stop_session`, worker `error`, and unexpected EOF with a pending `raw_debug_events()` reader. Regression test in [backend/tests/acquisition/test_service.py](../../../backend/tests/acquisition/test_service.py).
- **`F10` (`addressed`):** Updated `pending_debug_acks` and `debug_control_lock` in [backend/acquisition/service.py](../../../backend/acquisition/service.py) to track and validate `(capture_id, debug_generation, expected_enabled)` on every ACK, re-check `unconfirmed_worker_state` and active recording status inside the lock, unwrap `_arm_raw_debug` on `BaseException`, bound `_send_disarm` by `RAW_DEBUG_ACK_TIMEOUT_SEC` with `stop_capture`/`_disarm_after_byte_cap` transitioning to `unconfirmed_worker_state` on disarm failure, and gate `_observe_raw_debug` on active matching capture/generation. Verified in [backend/tests/acquisition/test_raw_debug_privacy.py](../../../backend/tests/acquisition/test_raw_debug_privacy.py).
- **`F11` (`addressed`):** Clamped sigmoid exponent arguments (`EXP_ARG_CLAMP = 34.0`) and clamped scores into `(SCORE_EPS, 1.0 - SCORE_EPS)` (`SCORE_EPS = 1e-12`) in [backend/analysis/bands_v2.py](../../../backend/analysis/bands_v2.py), and hardened `_worker_loop` exception handling (`worker_error_count`) in [backend/analysis/live_runner.py](../../../backend/analysis/live_runner.py). Verified online/offline on warmup + `+-100.0` outlier vectors in [backend/tests/analysis/test_bands_v2.py](../../../backend/tests/analysis/test_bands_v2.py) and [backend/tests/analysis/test_telemetry_reviews.py](../../../backend/tests/analysis/test_telemetry_reviews.py).
- **`F12` (`addressed`):** Added strictly causal per-scope `pending_imu` buffering (`advance_imu_through(eeg.obs_sec, eeg.sequence)` right before `_step_eeg`) in [backend/analysis/live_runner.py](../../../backend/analysis/live_runner.py). Verified delayed interleaved EEG + future gapped IMU batch equivalence against sample-by-sample causal replay in [backend/tests/analysis/test_live_runner.py](../../../backend/tests/analysis/test_live_runner.py).
- **`F13` (`addressed`):** Added `STALE_THRESHOLD_SEC = 2.0` monotonic idle staleness publishing (`build_stale_snapshot`) and synchronous queue draining across `_closing_captures`/`_closing_runs` before publishing `build_ended_snapshot()` while ignoring late samples for ended runs in [backend/analysis/live_runner.py](../../../backend/analysis/live_runner.py). Verified in [backend/tests/analysis/test_live_runner.py](../../../backend/tests/analysis/test_live_runner.py).
- **`F14` (`addressed`):** Propagated fatal `(OSError, CaptureError, ValueError)` telemetry write failures via `TelemetryWriterConfig.on_fatal_error` in [backend/capture/writer.py](../../../backend/capture/writer.py) and `_on_telemetry_fatal_error` / `_merge_live_writer_state` in [backend/capture/manager.py](../../../backend/capture/manager.py) to immediately finish `SampleWriter`, persist `status="failed"` + `streams_incomplete`, save `manifest.json`, and release `by_run`. Verified against an `imu.ndjson` directory collision in [backend/tests/acquisition/test_telemetry_capture.py](../../../backend/tests/acquisition/test_telemetry_capture.py).
- **`F15` (`addressed`):** Tracked `SampleWriter.first_sample_elapsed` in [backend/capture/writer.py](../../../backend/capture/writer.py) and persisted `manifest.json` inside `_finalize_stopped_capture` before releasing live writer/discontinuity maps in [backend/capture/manager.py](../../../backend/capture/manager.py), preserving 1-row elapsed bounds, `integrity_summary.discontinuity_counts`, `raw_debug_policy` (`stopped_byte_limit_reached`), and recovery stats across stop/reopen/marker edits. Verified in [backend/tests/acquisition/test_telemetry_capture.py](../../../backend/tests/acquisition/test_telemetry_capture.py).
- **`F16` (`addressed`):** Enforced ancestor symlink rejection (`_check_no_user_symlink_ancestors`, exempting only Darwin OS aliases `/var`, `/tmp`, `/etc`), `git ls-files`, and `git check-ignore -q --no-index` checks in [backend/capture/storage_guard.py](../../../backend/capture/storage_guard.py), and enforced publish safety in [backend/analysis/telemetry_review.py](../../../backend/analysis/telemetry_review.py). Verified for `!recordings/published/`, tracked descendants, `CaptureManager.start()`, and external symlink ancestors in [backend/tests/acquisition/test_raw_debug_privacy.py](../../../backend/tests/acquisition/test_raw_debug_privacy.py).
- **`F17` (`addressed`):** Restricted `openmuse`/packet-backed `EegEvent` channel cardinality to `1..4` in [backend/acquisition/protocol.py](../../../backend/acquisition/protocol.py) and [backend/acquisition/service.py](../../../backend/acquisition/service.py) while keeping non-packet legacy `backend/analysis/review.py` tests intact; also made `kind` positional-only in `Sink.offer` / `Output.offer` ([backend/acquisition/openmuse_session.py](../../../backend/acquisition/openmuse_session.py), [backend/acquisition/worker_io.py](../../../backend/acquisition/worker_io.py)) to eliminate the `DiscontinuityEvent.kind` keyword collision. Verified in [backend/tests/acquisition/test_protocol.py](../../../backend/tests/acquisition/test_protocol.py), [backend/tests/acquisition/test_service.py](../../../backend/tests/acquisition/test_service.py), and unchanged `test_observation_review.py`.
- **`F18` (`addressed`):** Emitted standalone sanitized `DiscontinuityEvent` records for empty/malformed/unknown packets and carried `_pending_char_disc[char_uuid]` to the next sample in [backend/acquisition/openmuse_framing.py](../../../backend/acquisition/openmuse_framing.py), [backend/acquisition/openmuse_session.py](../../../backend/acquisition/openmuse_session.py), and [backend/capture/manager.py](../../../backend/capture/manager.py) (`record_discontinuity`, deduplicating `(continuity_epoch, characteristic_uuid, kind)`). Verified in [backend/tests/acquisition/test_openmuse_framing.py](../../../backend/tests/acquisition/test_openmuse_framing.py) and [backend/tests/acquisition/test_telemetry_capture.py](../../../backend/tests/acquisition/test_telemetry_capture.py).
- **`F08` (`addressed` for Cycle 006 software review):** Fixed all 22 broken relative links in the Cycle 004 report above (`backend/...` -> `../../../backend/...`), updated stale status headers/tables in [README.md](README.md) and [PLAN.md](PLAN.md) while leaving `PRODUCER-CONTRACT.md`, `CAPTURE-AND-PRIVACY-CONTRACT.md`, `DERIVED-ANALYTICS-CONTRACT.md`, and `REVIEW-FEEDBACK.md` unmodified, verified `0` broken Markdown links/fences/trailing whitespace across all 7 packet docs, ran full portable verification (`Node v24.21.0`, isolated temp `MUSEBOARD_DB` + `MUSEBOARD_RECORDINGS_ROOT`), and recorded E2E attribution probes (`task-1250`, `task-1256`, `task-1265`, `task-1271`) below.

### Actual Verification Commands, Retained E2E Failures & Attribution (Post-Final Code Edit)

- **Focused backend suites (`uv run pytest --no-cov backend/tests/acquisition backend/tests/analysis -q`):** **`217 passed, 4 skipped in 26.48s`** (only the 4 unchanged hardware-gated `N13`/`N14`/`N17` skips in `backend/tests/acquisition/test_openmuse_pending.py`).
- **Full repository check (`PATH="/Users/joshc/.nvm/versions/node/v24.21.0/bin:$PATH" MUSEBOARD_DB="/tmp/museboard-doe89-verify-c5/museboard.sqlite" MUSEBOARD_RECORDINGS_ROOT="/tmp/museboard-doe89-verify-c5/recordings" npm run check:all`):** **exit 0**:
  - `check:python`: `uv run ruff format --check && uv run ruff check && pyright` -> `120 files already formatted`, `All checks passed!`, `0 errors, 0 warnings, 0 informations`
  - `check:frontend`: `prettier`, `eslint`, `tsc` -> **exit 0**
  - `test:python`: **`266 passed, 4 skipped in 52.04s`**, **`89%`** total coverage (`9943` stmts, `1066` miss)
  - `test:frontend`: **`Test Files  48 passed (48)`**, **`Tests  218 passed (218)`**
- **Frontend production build (`npm run build` with Node `v24.21.0` & isolated temp storage):** **exit 0** (`✓ built in 478ms`).
- **Playwright E2E (`npm run e2e` & attribution probes, isolated `/tmp/museboard-doe89-*` DB/recordings, Node `v24.21.0`):**
  1. Sandboxed `npm run e2e` (`task-1245`) -> **exit 1** (sandbox blocked Playwright `127.0.0.1:8001` `config.webServer` probe after 60,000 ms).
  2. Unsandboxed full `npm run e2e` (`task-1250`, default `MUSEBOARD_ENABLE_EXTENDED_TELEMETRY=1`) -> **exit 1**: **`9 passed, 1 failed (1.4m)`**. Notably, Phase 4 (`e2e/visualization.spec.ts` / `C2-H` test #10) **passed in 33.0s**. Only test #8 (`e2e/visualization-phase5.spec.ts:54` at line `234`) failed (`expect(beforeFrames).toBeGreaterThan(0)` received `0` immediately after clicking `Refresh Sources` and switching to `.dv-tab` `"Spectrogram"`).
  3. Scoped rerun (`task-1256`, `npx playwright test e2e/visualization-phase5.spec.ts`, telemetry enabled `1`) -> **exit 1** at line `234` (`Columns: 0 · Frames: 0` right after tab switch/refresh).
  4. Attribution probe (`task-1265`, `MUSEBOARD_ENABLE_EXTENDED_TELEMETRY=0`, `npx playwright test e2e/visualization-phase5.spec.ts`) -> **exit 0** (`1 passed`, test `13.4s`).
  5. Second scoped rerun (`task-1271`, `MUSEBOARD_ENABLE_EXTENDED_TELEMETRY=1`, `npx playwright test e2e/visualization-phase5.spec.ts`) -> **exit 0** (`1 passed`, test `14.5s`).
  - **Attribution conclusion:** The `e2e/visualization-phase5.spec.ts:234` flake is an unrelated intermittent timing race in the pre-existing Phase 5 test (line 232 reads `Frames:` immediately after clicking `.dv-tab` `"Spectrogram"` and `refresh-sources-btn` before polling, whereas lines 235–243 poll for `> beforeFrames`); both `MUSEBOARD_ENABLE_EXTENDED_TELEMETRY=0` and `=1` pass on scoped runs (`task-1265`, `task-1271`) and Phase 4 passed on the full run (`task-1250`). Unrelated `e2e/`, `frontend/`, and `backend/visualization/` files were left untouched.
- **Scoped Markdown check across all 7 packet docs:** `broken_links: 0`, `unbalanced_fences: 0`, `trailing_ws: 0`.
- **Preservation SHA-256 verification & `git diff --check` (`exit 0`, clean):**
  - `REVIEW-FEEDBACK.md`: `79fb7591503892b2c8c4bd0e1085b4ac198691dc8cdb96b4a9d770c2b529d526` (exact match)
  - `docs/COMMUNITY.md`: `3050985da3dfd5042c033b70f0771d02e84a7e18435456abcce065a250ef9ee4` (exact match)
  - `docs/visualize-discussion/IMPLEMENTATION-PLAN.md`: `3c0a9e03b76f9cf5469901f9d09311ee6c29971b735d94279d369efea8cfa431` (exact match)
  - `docs/visualize-discussion/PAUSE-RESUME.md`: `caad939b6112e53d31e33790e974323c72b1e5175accd3cf848c96ef8cd25d15` (exact match)
  - `docs/plans/2026-12-08--all-telemetry-admin-dashboard-research/README.md`: `9144fdd2ff92a23d80f8822cbc7699fe139e279dd24d87b6e9401dd337c6a65a` (exact match)
  - `docs/plans/2026-12-08--all-telemetry-admin-dashboard-research/APPENDIX.md`: `3f5b9f5942675f4368b6fac01e4495ac2058c59bee040756384f3846dce87e6c` (exact match)
  - `docs/plans/2026-12-08--all-telemetry-admin-dashboard-research/PRAGMATIC-NEXT-STEP.md`: `b5d7c73c67dee31cff0373912d7853e64e394af8503e0ef8726e0c405bd4037d` (exact match)

### Copyable Reviewer Return Prompt (Cycle 006)

```text
Independently verify DOE-89 phases 1–4 Cycle 005 software-only corrections in /Users/joshc/develop/museboard, feature packet /Users/joshc/develop/museboard/docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents.
Read /Users/joshc/develop/museboard/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md, references/handoffs.md, repo AGENTS.md and required docs, Cycle 005 at “2026-12-09T13:30:27-06:00 — Cycle 005 — DOE-89 phases 1–4 software-only implementation verification” in REVIEW-FEEDBACK.md, current packet docs (README.md, PLAN.md, PRODUCER-CONTRACT.md, CAPTURE-AND-PRIVACY-CONTRACT.md, DERIVED-ANALYTICS-CONTRACT.md), and my response at /Users/joshc/develop/museboard/docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents/IMPLEMENTER-RESPONSES.md section “2026-12-09T14:16:36-06:00 — Response to Cycle 005 — DOE-89 Phases 1–4 Software-Only Corrections (F08, F09–F18)”.

I claim F08 and F09–F18 are addressed for Cycle 006 software-only verification (awaiting independent verification):
- Modified implementation: backend/acquisition/{openmuse_framing.py,openmuse_session.py,protocol.py,service.py,worker_io.py}, backend/analysis/{bands_v2.py,live_runner.py,telemetry_review.py}, and backend/capture/{manager.py,storage_guard.py,writer.py}.
- Modified/added regression suites (TODO N18 synthetic): backend/tests/acquisition/{test_openmuse_framing.py,test_openmuse_session.py,test_protocol.py,test_raw_debug_privacy.py,test_service.py,test_telemetry_capture.py} and backend/tests/analysis/{test_bands_v2.py,test_live_runner.py,test_telemetry_reviews.py}.
- Updated packet docs: README.md, PLAN.md, IMPLEMENTER-RESPONSES.md (0 broken links across all 7 packet docs; three contracts and REVIEW-FEEDBACK.md untouched).

Checks after final code edit (with Node v24.21.0 and isolated temp MUSEBOARD_DB + MUSEBOARD_RECORDINGS_ROOT):
- uv run pytest --no-cov backend/tests/acquisition backend/tests/analysis -q -> 217 passed, 4 skipped (unchanged N13/N14/N17 hardware skips).
- npm run check:all -> exit 0 (ruff format --check / ruff check / pyright 0 errors across 120 files; prettier / eslint / tsc exit 0; pytest 266 passed, 4 skipped, 89% coverage; vitest 48 files / 218 passed).
- npm run build -> exit 0 (478ms).
- npm run e2e: sandboxed failed (60s loopback timeout); unsandboxed full run -> 9 passed, 1 failed (1.4m; Phase 4 test #10 passed in 33.0s; Phase 5 test #8 failed at e2e/visualization-phase5.spec.ts:234 beforeFrames=0); scoped Phase 5 reruns: telemetry=1 failed once (line 234), telemetry=0 passed (18.4s), telemetry=1 passed on second rerun (19.9s). Pre-existing visualization/e2e files left untouched.
- Skipped: live MS-03 trials, fw 3.1.29 CONTROL framing check, Stage 3B numeric 0x53 decoding, and physical N13/N14/N17 validation.

Binding context: UD-01 (Track 3 NiceGUI AND Lichtblick), sequence DOE-89 -> DOE-90 -> DOE-91, user software-only approval “Yes, proceed.” (2026-12-09T09:28:27-06:00). Preserve REVIEW-FEEDBACK.md history, unrelated dirty docs, existing four-channel capture/CSV/marker/v1-review contracts, private storage, and any active session. Do not edit application code as reviewer.

Inspect actual implementation files, tests, docs, and preservation hashes; independently verify F08 and F09–F18; append Cycle 006 to REVIEW-FEEDBACK.md with per-ID dispositions; and emit the next copyable handoff prompt (closeout/DOE-90 handoff gate with remaining hardware obligations if accepted, or corrective instructions if changes remain).
```

---

## 2026-12-09T15:30:30-06:00 — Response to Cycle 006 & Cycle 006 Recheck — DOE-89 Phases 1–4 Software-Only Corrections (`F08`, `F13`, `F15`, `F16`, `F18`)

- **Authorization & Scope:** Executed under existing user software-only authority (`"Yes, proceed."`, `2026-12-09T09:28:27-06:00`) following Codex Cycle 006 (`2026-12-09T14:25:09-06:00`) and Cycle 006 recheck (`2026-12-09T14:57:56-06:00`), verdict `changes_requested`. Covers **DOE-89 phases 1–4 software-only corrections** only. Hardware authorization, agreed `N13`/`N14` references/tolerances, live `fw 3.1.29` `CONTROL` framing verification, Stage 3B numeric `0x53` decoding (`stage3b_enabled=False`), physical `N13`/`N14`/`N17`, upstream closeout docs, Linear mutations, and downstream `DOE-90`/`DOE-91` remain open/unstarted. Binding `UD-01` (**Track 3: NiceGUI AND Lichtblick**) preserved.
- **Pre-fix failing regressions recorded (`TODO N18`):** Added Cycle 006 regression tests reproducing every reported counterexample before editing production code; initial targeted execution (`uv run pytest --no-cov -k ...`) failed **5/5** (`test_f13_rapid_next_run...`, `test_f15_manifest_persists_truthful_observed_optics...`, `test_f16_validates_every_actual_private_destination...`, `test_f18_distinct_same_epoch_skips...`, and `test_f18_intervening_battery_does_not_consume_pending_eeg_break`).

### Per-ID Responses (`F08`, `F13`, `F15`, `F16`, `F18` + Preserved `F09`–`F12`, `F14`, `F17`; awaiting Codex Cycle 007 verification)

- **`F09`, `F10`, `F11`, `F12`, `F14`, `F17` (preserved from Cycle 006 resolved baseline):** All six previously resolved software implementations remain intact and re-passed within the post-fix full `pytest` suite (`272 passed, 4 skipped`).
- **`F13` (`addressed`):** Replaced global single-run queues/scopes in [backend/analysis/live_runner.py](../../../backend/analysis/live_runner.py) with per-run `_RunContext` isolation (`MAX_CLOSING_RUNS = 4`, `MAX_ENDED_RUN_IDS = 64`), FIFO closing-run batch prioritization across rapid `run A end -> run B start` ingress (preserving both `live_session` and active/closing `capture_aligned` scopes through drain to terminal `ended` snapshots), and `shutdown_incomplete_count` tracking in `close()`. Guarded `AcquisitionService._latest_derived_snapshot` in [backend/acquisition/service.py](../../../backend/acquisition/service.py) against prior-run snapshot bleed into newer active sessions. Regression verified in [backend/tests/analysis/test_live_runner.py](../../../backend/tests/analysis/test_live_runner.py).
- **`F15` (`addressed`):** Tracked observed channels, source tags, nominal rates, and variant descriptors in `StreamStats` / `SampleWriter` / `update_observed_stream_layout` ([backend/capture/writer.py](../../../backend/capture/writer.py)) and `scan_ndjson_recovery_details` ([backend/capture/telemetry_readers.py](../../../backend/capture/telemetry_readers.py)); updated `_build_streams_manifest` / `_stats_for_stream` in [backend/capture/manager.py](../../../backend/capture/manager.py) to separate `observed_*` and `expected_*` metadata while setting top-level `channels` / `nominal_rate_hz` solely from observed rows (`[]` when empty, `None` when rates mix). Verified across `0x34`, mixed `0x34`/`0x36`, mixed `0x88`/`control_bp`, reopen/marker edits, and crash recovery in [backend/tests/acquisition/test_telemetry_capture.py](../../../backend/tests/acquisition/test_telemetry_capture.py).
- **`F16` (`addressed`):** Added exact destination validation `validate_private_output_path` and multi-extension root probes (`.ndjson`, `.json`, `.tmp`) in [backend/capture/storage_guard.py](../../../backend/capture/storage_guard.py), enforcing `git ls-files`, `git check-ignore -q --no-index`, ancestor/subtree symlinks, and `MUSEBOARD_SDK_ROOT` BEFORE directory/file creation across `CaptureManager.start`, `_save_manifest` ([backend/capture/manager.py](../../../backend/capture/manager.py)), `TelemetryStreamWriter.prepare_debug_sink` / `_write_aux_row` ([backend/capture/writer.py](../../../backend/capture/writer.py)), and `_publish` ([backend/analysis/telemetry_review.py](../../../backend/analysis/telemetry_review.py)) using `O_WRONLY | O_CREAT | O_EXCL | O_NOFOLLOW` without altering existing files on refusal. Verified for `recordings/**/*.ndjson`-only ignores and negated `analysis/*.json` outputs in [backend/tests/acquisition/test_raw_debug_privacy.py](../../../backend/tests/acquisition/test_raw_debug_privacy.py).
- **`F18` (`addressed`):** Added immutable `discontinuity_occurrence_id` on `PacketTimingMeta` and `occurrence_id`, `ble_notification_seq`, `packet_in_notification` on `DiscontinuityEvent` / `DiscontinuityRecord` ([backend/acquisition/protocol.py](../../../backend/acquisition/protocol.py), [backend/acquisition/openmuse_framing.py](../../../backend/acquisition/openmuse_framing.py), [backend/acquisition/openmuse_session.py](../../../backend/acquisition/openmuse_session.py)); replaced single-slot `_pending_char_disc` with per-stream `_pending_stream_disc[(char_uuid, stream_kind)]` across `AFFECTED_DATA_STREAMS` so intervening `battery`/`imu` items preserve pending breaks for `eeg`; replaced coarse epoch dedup in `CaptureManager._write_discontinuity_row` ([backend/capture/manager.py](../../../backend/capture/manager.py)) with bounded FIFO `_BoundedDedup` (`4096` keys, `occurrence_id` primary + coordinate tuple fallback). Repaired `test_f18_empty_unknown_packet_discontinuity_persists_to_manifest` to route EEG through `mgr.offer()` alongside multi-occurrence and `508 EEG -> unknown -> battery -> 4 EEG` `StreamingBandsEngine` gap/recovery regressions in [backend/tests/acquisition/test_openmuse_framing.py](../../../backend/tests/acquisition/test_openmuse_framing.py) and [backend/tests/acquisition/test_telemetry_capture.py](../../../backend/tests/acquisition/test_telemetry_capture.py).
- **`F08` (`addressed` for Cycle 007 software review):** Reconciled [PRODUCER-CONTRACT.md](PRODUCER-CONTRACT.md) (added `DiscontinuityEvent` to §1.3, 15-variant `NativeEvent` union, `discontinuity_occurrence_id`, and §4 Implementation Addendum), [CAPTURE-AND-PRIVACY-CONTRACT.md](CAPTURE-AND-PRIVACY-CONTRACT.md) (§3 Addendum for `F15` & `F16`), [DERIVED-ANALYTICS-CONTRACT.md](DERIVED-ANALYTICS-CONTRACT.md) (§3 Addendum for `EXP_ARG_CLAMP`/`SCORE_EPS` & `F12`/`F13`), [README.md](README.md), and [PLAN.md](PLAN.md) while keeping `REVIEW-FEEDBACK.md` untouched and retaining all failed/flaky browser evidence below with qualified attribution.

### Actual Verification Commands & Retained Evidence (Post-Final Code Edit)

- **Focused backend suites (`uv run pytest --no-cov backend/tests/acquisition backend/tests/analysis -q`):** **`223 passed, 4 skipped in 32.00s`** (all 4 skips are unchanged hardware-gated `N13`/`N14`/`N17` contracts in [test_openmuse_pending.py](../../../backend/tests/acquisition/test_openmuse_pending.py)).
- **Full portable suite (`PATH="/Users/joshc/.nvm/versions/node/v24.21.0/bin:$PATH" MUSEBOARD_DB="/tmp/museboard-doe89-verify-c6/museboard.sqlite" MUSEBOARD_RECORDINGS_ROOT="/tmp/museboard-doe89-verify-c6/recordings" npm run check:all`):** **exit 0**:
  - `check:python`: `uv run ruff format --check && uv run ruff check && pyright` -> `120 files already formatted`, `All checks passed!`, `0 errors, 0 warnings, 0 informations`.
  - `check:frontend`: `prettier`, `eslint`, `tsc` -> **exit 0**.
  - `test:python`: **`272 passed, 4 skipped in 57.80s`**, **`89%`** total coverage (`10174` stmts, `1095` miss).
  - `test:frontend`: **`Test Files  48 passed (48)`**, **`Tests  218 passed (218)`**.
- **Production frontend build (`npm run build`, Node `v24.21.0`, isolated temp storage):** **exit 0** (`✓ built in 571ms`; existing large-chunk Vite advisory retained).
- **Playwright E2E (`MUSEBOARD_DB="/tmp/museboard-doe89-verify-c6/museboard.sqlite" MUSEBOARD_RECORDINGS_ROOT="/tmp/museboard-doe89-verify-c6/recordings"`, Node `v24.21.0`):**
  - Sandboxed `npm run e2e -- --output="/tmp/museboard-doe89-verify-c6/e2e-results"` (`task-1468`) -> **exit 1** (sandbox blocked `127.0.0.1:8001` `config.webServer` probe after `60000 ms`).
  - Unsandboxed full `npm run e2e -- --output="/tmp/museboard-doe89-verify-c6/e2e-results"` (`task-1472`) -> **exit 1: `9 passed, 1 failed (1.5m)`** (Phase 4 test #10 passed in `33.1s`; test #8 `e2e/visualization-phase5.spec.ts:54` failed at line `234` with `expect(beforeFrames).toBeGreaterThan(0)` receiving `0` after clicking `Refresh Sources` and `.dv-tab` `"Spectrogram"`).
  - Scoped Phase 5 rerun (`npx playwright test e2e/visualization-phase5.spec.ts --output="/tmp/museboard-doe89-verify-c6/e2e-p5-rerun"`, `task-1476`, telemetry enabled) -> **exit 0: `1 passed (19.5s)`** (test `14.5s`).
  - **Qualified browser attribution:** Retaining prior Cycle 005/006 failed browser attempts alongside `task-1472` (`9/10`) and `task-1476` (`1/1`) confirms intermittent timing behavior at `visualization-phase5.spec.ts:234`; as noted in Cycle 006, intermittency across telemetry-enabled and telemetry-disabled probes does **not** prove causal irrelevance to `DOE-89` or establish a clean `HEAD` browser baseline without a clean-`HEAD` control run. Unrelated `e2e/`, `frontend/`, and `backend/visualization/` files remain untouched.
- **Preservation SHA-256 verification, 7-doc Markdown check & `git diff --check` (`exit 0`):**
  - `REVIEW-FEEDBACK.md`: `a7324e3e55e4bb033862a0663163d5708c459e3b139aa0bc91bd75b3fbf7a560` (exact match to pre-Cycle-006 baseline)
  - `docs/COMMUNITY.md`: `3050985da3dfd5042c033b70f0771d02e84a7e18435456abcce065a250ef9ee4` (exact match)
  - `docs/visualize-discussion/IMPLEMENTATION-PLAN.md`: `3c0a9e03b76f9cf5469901f9d09311ee6c29971b735d94279d369efea8cfa431` (exact match)
  - `docs/visualize-discussion/PAUSE-RESUME.md`: `caad939b6112e53d31e33790e974323c72b1e5175accd3cf848c96ef8cd25d15` (exact match)
  - `docs/plans/2026-12-08--all-telemetry-admin-dashboard-research/README.md`: `9144fdd2ff92a23d80f8822cbc7699fe139e279dd24d87b6e9401dd337c6a65a` (exact match)
  - `docs/plans/2026-12-08--all-telemetry-admin-dashboard-research/APPENDIX.md`: `3f5b9f5942675f4368b6fac01e4495ac2058c59bee040756384f3846dce87e6c` (exact match)
  - `docs/plans/2026-12-08--all-telemetry-admin-dashboard-research/PRAGMATIC-NEXT-STEP.md`: `b5d7c73c67dee31cff0373912d7853e64e394af8503e0ef8726e0c405bd4037d` (exact match)

### Copyable Reviewer Return Prompt (Cycle 007)

```text
Independently verify DOE-89 phases 1–4 Cycle 006 software-only corrections in /Users/joshc/develop/museboard, feature packet /Users/joshc/develop/museboard/docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents.
Read /Users/joshc/develop/museboard/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md and references/handoffs.md, repo AGENTS.md and required docs, REVIEW-FEEDBACK.md Cycle 006 ("2026-12-09T14:25:09-06:00 — Cycle 006 — DOE-89 Cycle 005 software-correction verification") and Cycle 006 recheck ("2026-12-09T14:57:56-06:00 — Cycle 006 recheck — DOE-89 same-submission independent verification"), updated packet docs (README.md, PLAN.md, PRODUCER-CONTRACT.md, CAPTURE-AND-PRIVACY-CONTRACT.md, DERIVED-ANALYTICS-CONTRACT.md), and IMPLEMENTER-RESPONSES.md section “2026-12-09T15:30:30-06:00 — Response to Cycle 006 & Cycle 006 Recheck — DOE-89 Phases 1–4 Software-Only Corrections (F08, F13, F15, F16, F18)”.

I claim F08, F13, F15, F16, and F18 are addressed for Cycle 007 software-only verification while preserving F09, F10, F11, F12, F14, and F17:
- Modified implementation: backend/acquisition/{openmuse_framing.py,openmuse_session.py,protocol.py,service.py}, backend/analysis/{live_runner.py,telemetry_review.py}, and backend/capture/{manager.py,storage_guard.py,telemetry_readers.py,writer.py}.
- Modified/added regression suites (TODO N18 synthetic): backend/tests/acquisition/{test_openmuse_framing.py,test_raw_debug_privacy.py,test_telemetry_capture.py} and backend/tests/analysis/test_live_runner.py.
- Reconciled packet docs: PRODUCER-CONTRACT.md (§1.3 + §4), CAPTURE-AND-PRIVACY-CONTRACT.md (§3), DERIVED-ANALYTICS-CONTRACT.md (§3), README.md, PLAN.md, IMPLEMENTER-RESPONSES.md (REVIEW-FEEDBACK.md and all 6 unrelated dirty docs unchanged).

Checks after final edit (Node v24.21.0, isolated /tmp/museboard-doe89-verify-c6 DB and recordings root):
- uv run pytest --no-cov backend/tests/acquisition backend/tests/analysis -q -> 223 passed, 4 skipped (unchanged N13/N14/N17 hardware skips in test_openmuse_pending.py).
- npm run check:all -> exit 0 (ruff format --check / ruff check / pyright 0 errors across 120 files; prettier / eslint / tsc exit 0; pytest 272 passed, 4 skipped, 89% coverage; vitest 48 files / 218 passed).
- npm run build -> exit 0 (571ms).
- npm run e2e: sandboxed timed out (60s loopback); unsandboxed full run -> exit 1 (9 passed, 1 failed in 1.5m; Phase 4 test #10 passed in 33.1s; Phase 5 test #8 failed at e2e/visualization-phase5.spec.ts:234 beforeFrames=0); scoped Phase 5 rerun with telemetry enabled -> exit 0 (1 passed in 19.5s). Previous failed browser runs retained and attribution explicitly qualified.
- Skipped: live MS-03 hardware trials, fw 3.1.29 CONTROL framing confirmation, Stage 3B numeric 0x53 decoding/validation, and physical N13/N14/N17 checks.

Binding context: UD-01 (Track 3 NiceGUI AND Lichtblick), sequence DOE-89 -> DOE-90 -> DOE-91, user software-only approval "Yes, proceed." (2026-12-09T09:28:27-06:00). Preserve REVIEW-FEEDBACK.md history, unrelated dirty docs, existing four-channel capture/CSV/marker/v1-review contracts, private storage, and any active session. Do not edit application code or mutate Linear/hardware.

Independently verify F08, F13, F15, F16, and F18 (and regression preservation of F09–F12/F14/F17) against code, contracts, and portable checks; verify preservation hashes; append Cycle 007 to REVIEW-FEEDBACK.md with per-ID dispositions; and emit the next copyable handoff prompt (authorized closeout/DOE-90 handoff gate noting remaining hardware obligations if accepted, or corrective instructions if blocking defects remain).
```

---

## 2026-12-09T17:26:38-06:00 — Response to Cycle 007 — DOE-89 Phases 1–4 Software-Only Corrections (F18, F19)

Scope and authority: **DOE-89 phases 1–4 software-only corrections** under explicit user authorization (`"Yes, proceed."`, `2026-12-09T09:28:27-06:00`) and binding `UD-01` (**Track 3: NiceGUI AND Lichtblick**; sequence `DOE-89 → DOE-90 → DOE-91`). Preserved `F08`, `F09`–`F17`, `REVIEW-FEEDBACK.md` history, all 6 unrelated dirty visualization/research docs, legacy 4-channel EEG/CSV/marker/v1-review contracts, `frontend/`, `e2e/`, `backend/visualization/`, `test_openmuse_pending.py`, upstream closeout docs, manifests/locks, private storage, and active sessions.

### Per-ID Responses

- **`F18` — `addressed`:**
  - **Root causes fixed:** (1) `AthenaFramingDecoder.decode_notification` (`backend/acquisition/openmuse_framing.py`) previously applied `_propagate_pending_discontinuities` at the end of a notification instead of advancing pending break state in packet/subpacket traversal order, causing coalesced `[unknown 128 + battery 129 + EEG 130]` and `[valid before + break + valid after]` notifications to miss/misattribute breaks across rows or emit `warming_up` instead of `gapped`; (2) `AthenaFramingDecoder._walk_subpackets` previously treated unknown packet tags like `0x99` inside `_record_truncated_subpacket`, emitting spurious `submal` `ambiguous_gap_or_reset` breaks instead of keeping only the skipped-counter break; (3) `TelemetryPacketDecoder.feed_notification` (`backend/acquisition/openmuse_packets.py`) returned `result.discontinuities if not envelopes else ()`, dropping standalone diagnostics whenever the same notification also decoded any item.
  - **Implemented fixes:**
    - `backend/acquisition/openmuse_framing.py`: replaced post-hoc notification propagation with traversal-order `_pending_stream_disc` updates via `_mark_pending_break(char_uuid, kind, occ_id, streams)`, consuming `(ctx.char_uuid, spec.kind)` on the first emitted row of each affected stream in `_emit_subpacket`, marking `_mark_pending_break` on malformed tails in `_record_malformed_notification` and truncated known subpackets in `_record_truncated_subpacket`, and adding `_is_truncated_subpacket` so unknown tags (e.g., `0x99`) terminate subpacket walking cleanly without inventing false truncation errors while truncated known headers/subpackets (`0x88` 1 B, truncated secondary `0x47`, etc.) record `ambiguous_gap_or_reset`.
    - `backend/acquisition/openmuse_packets.py`: changed `TelemetryPacketDecoder.feed_notification` line 140 to return `envelopes, result.discontinuities` unconditionally.
  - **Regression coverage added (synthetic `TODO N18`):**
    - `backend/tests/acquisition/test_openmuse_framing.py`: `test_f18_coalesced_notification_508_eeg_skip_battery_eeg_gaps` (exact 508 EEG samples `0..126` -> coalesced 76 B `[unknown 128 + battery 129 + 4-ch EEG 130]` -> `StreamingBandsEngine` emits `spectral_status == "gapped"` with `{"inferred_packet_skip": 1}`) and `test_f18_coalesced_before_skip_and_truncated_secondary_preserve_prior_rows` (preserves `"none"` on rows before the break while propagating break/occurrence to rows after the break inside one notification, across both packet skips and truncated secondary `0x47` subpackets).
    - `backend/tests/acquisition/test_telemetry_capture.py`: `test_f18_coalesced_notification_end_to_end_session_capture_and_export` (drives real `TelemetryPacketDecoder` + `_Session.receive` + `Output` + `EventDecoder` + `AcquisitionService` + `CaptureManager` across coalesced skip, malformed tail, and post-tail packet-7 recovery, proving `LEGACY_EVENT_TYPES` / `/events` exclusion, deduplicated `manifest["integrity_summary"]["discontinuity_counts"] == {"inferred_packet_skip": 1, "ambiguous_gap_or_reset": 1}`, `manifest["sample_count"] == 8` with legacy `samples.ndjson` untouched, `aux_eeg.ndjson` recovery transition back to `"none"`, and `stream_csv("discontinuities")` persistence/reopen).

- **`F19` — `addressed`:**
  - **Root cause fixed:** `backend/analysis/telemetry_review.py` `_publish` previously constructed a deterministic `.telemetry-review-{report.id}.{os.getpid()}.tmp` path and deleted it in `finally` even when `os.open(..., O_EXCL)` failed, risking unlinking a colliding sentinel and causing both synchronized concurrent identical publications to fail.
  - **Implemented fix (`backend/analysis/telemetry_review.py`):**
    - Added `_make_publish_temp_path(folder, report_id)` returning `.telemetry-review-{report_id}.{os.getpid()}.{uuid4().hex}.tmp`.
    - Updated `_publish` to retry up to `_MAX_TEMP_CREATE_ATTEMPTS = 8` on `FileExistsError`, validating every actual candidate path with `validate_private_output_path(captures.root, candidate, captures.project_root)` BEFORE `folder.mkdir(mode=0o700, exist_ok=True)` and `os.open(..., os.O_WRONLY | os.O_CREAT | os.O_EXCL | nofollow, 0o600)`.
    - Tracked handle-owned `owned_temp` so unowned colliding paths are **never** unlinked, and only `owned_temp` is cleaned up in `finally`.
    - Caught `FileExistsError` from `os.link(owned_temp, destination)` separately to idempotently return `_read_saved(captures, destination, report.capture_id, report.id)` while non-existence `OSError`s fail cleanly as `CaptureError`.
  - **Regression coverage added (synthetic `TODO N18`):**
    - `backend/tests/analysis/test_telemetry_reviews.py`: `test_f19_publish_sentinel_preservation_collision_and_link_failure` (preserves pre-existing legacy sentinel across normal publish, forced `O_EXCL` temp collision raising `CaptureError`, `os.fsync` write failure, and `os.link` failure with 0 `.tmp` leftovers) and `test_f19_publish_concurrent_identical_reports_idempotent` (two threads paused at `os.link` both succeed idempotently with 0 `.tmp` leftovers, followed by synchronous destination collision check proving identical SHA-256 bytes and reopen invariance).

- **Preserved resolved findings (`F08`, `F09`–`F17`):**
  - Reconciled Cycle 007 status updates in `PRODUCER-CONTRACT.md` (§4 item 4), `CAPTURE-AND-PRIVACY-CONTRACT.md` (§3 item 3), `README.md`, and `PLAN.md`. Left `F09`–`F17` production logic intact and verified by passing regression suites below.

### Changed Paths (Cycle 007)

- Implementation: `backend/acquisition/openmuse_framing.py`, `backend/acquisition/openmuse_packets.py`, `backend/analysis/telemetry_review.py`
- Tests (`TODO N18` synthetic): `backend/tests/acquisition/test_openmuse_framing.py`, `backend/tests/acquisition/test_telemetry_capture.py`, `backend/tests/analysis/test_telemetry_reviews.py`
- Packet documentation: `docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents/{PRODUCER-CONTRACT.md,CAPTURE-AND-PRIVACY-CONTRACT.md,README.md,PLAN.md,IMPLEMENTER-RESPONSES.md}`

### Verification Ledger (All Final-State Commands Run After Last Code/Doc Edit)

- **Focused pre-fix failure confirmation (`Cycle 007` initial regressions):** `uv run pytest --no-cov backend/tests/acquisition/test_openmuse_framing.py backend/tests/acquisition/test_telemetry_capture.py backend/tests/analysis/test_telemetry_reviews.py -q` -> failed pre-fix (`3 failed in 4.38s` on `F18` and `F19` reproductions).
- **Scoped Python lint/typecheck + acquisition/analysis suites (post-final code edit):**
  - `PATH="/Users/joshc/.nvm/versions/node/v24.21.0/bin:$PATH" npm run check:python` -> `exit 0` (`ruff format --check`: 120 files formatted; `ruff check`: All checks passed; `pyright`: `0 errors, 0 warnings, 0 informations`).
  - `uv run pytest --no-cov backend/tests/acquisition backend/tests/analysis -q` -> `exit 0` (`228 passed, 4 skipped` in `29.14s`; skips are unchanged `TODO N13/N14/N17` hardware skips in `backend/tests/acquisition/test_openmuse_pending.py`).
- **7-doc packet Markdown validation (post doc edits + post response append):**
  - `broken_links=0 unbalanced_fences=0 trailing_ws=0` across all 7 packet `.md` files (`exit 0`).
- **Full repository check & production build (`Node v24.21.0`, isolated `/tmp/museboard-doe89-verify-c7/museboard.sqlite` and `/tmp/museboard-doe89-verify-c7/recordings`):**
  - `npm run check:all` -> `exit 0` (`check:python` 0 errors across 120 files; `check:frontend` prettier/eslint/tsc 0 errors; `test:python` `277 passed, 4 skipped in 62.51s (0:01:02)`, coverage `89%` (`10179` stmts, `1086` missed); `vitest` `48` test files passed, `218` tests passed).
  - `npm run build` -> `exit 0` (`built in 496ms`).
- **Playwright E2E (`Node v24.21.0`, isolated `/tmp/museboard-doe89-verify-c7` DB + recordings root + `--output=/tmp/museboard-doe89-verify-c7/e2e-results`):**
  - Sandboxed run -> `exit 1` (`Timed out waiting 60000ms from config.webServer.` on `http://127.0.0.1:8001` — retained; standard sandbox blocks loopback).
  - Unsandboxed full run -> `exit 0` (`10 passed (1.6m)` — all 10 specs passed cleanly in one run, including Phase 5 `#8` and Phase 4 `#10`).
- **Preservation & hygiene checks:**
  - `git diff --check` -> `exit 0`.
  - Unchanged SHA-256 verification:
    - `docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents/REVIEW-FEEDBACK.md`: `fcf4da06d625311db16978f0a6e84deab7ac721c50d7ad2cf1f2c1b8bd62fa90` (matches pre-Cycle-007 baseline)
    - `docs/COMMUNITY.md`: `3050985da3dfd5042c033b70f0771d02e84a7e18435456abcce065a250ef9ee4`
    - `docs/visualize-discussion/IMPLEMENTATION-PLAN.md`: `3c0a9e03b76f9cf5469901f9d09311ee6c29971b735d94279d369efea8cfa431`
    - `docs/visualize-discussion/PAUSE-RESUME.md`: `caad939b6112e53d31e33790e974323c72b1e5175accd3cf848c96ef8cd25d15`
    - `docs/plans/2026-12-08--all-telemetry-admin-dashboard-research/README.md`: `9144fdd2ff92a23d80f8822cbc7699fe139e279dd24d87b6e9401dd337c6a65a`
    - `docs/plans/2026-12-08--all-telemetry-admin-dashboard-research/APPENDIX.md`: `3f5b9f5942675f4368b6fac01e4495ac2058c59bee040756384f3846dce87e6c`
    - `docs/plans/2026-12-08--all-telemetry-admin-dashboard-research/PRAGMATIC-NEXT-STEP.md`: `b5d7c73c67dee31cff0373912d7853e64e394af8503e0ef8726e0c405bd4037d`
- **Skipped / Still Open (Hardware & Downstream):**
  - Live `MS-03` hardware trials, incoming `fw 3.1.29` `CONTROL` framing mode confirmation, gated Stage 3B numeric `0x53` decoding (`stage3b_enabled=False`), physical `N13`/`N14`/`N17` validation, upstream documentation closeout (`MUSE-TELEMETRY-AND-CAPTURE-AUDIT.md`, `VALIDATION-TODO.md`, `PROCESS.md`, `CAPABILITY-MAP.md`), Linear state mutation, and `DOE-90`/`DOE-91` implementation.

### Copyable Reviewer Return Prompt (Cycle 008)

```text
Independently verify DOE-89 phases 1–4 Cycle 007 software-only corrections (F18 and F19) in /Users/joshc/develop/museboard, feature packet /Users/joshc/develop/museboard/docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents.
Read /Users/joshc/develop/museboard/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md and references/handoffs.md, repo AGENTS.md and required docs, REVIEW-FEEDBACK.md Cycle 007 ("2026-12-09T17:02:59-06:00 — Cycle 007 — DOE-89 Cycle 006 software-correction verification"), updated packet docs (README.md, PLAN.md, PRODUCER-CONTRACT.md §4, CAPTURE-AND-PRIVACY-CONTRACT.md §3), and IMPLEMENTER-RESPONSES.md section "2026-12-09T17:26:38-06:00 — Response to Cycle 007 — DOE-89 Phases 1–4 Software-Only Corrections (F18, F19)".

I claim F18 and F19 are addressed for Cycle 008 software-only verification while preserving F08 and F09–F17:
- Implementation changes: backend/acquisition/openmuse_framing.py (traversal-order _mark_pending_break / _emit_subpacket state progression, _is_truncated_subpacket separating unknown tags from truncated known subpackets, unconditional malformed diagnostic marking), backend/acquisition/openmuse_packets.py (TelemetryPacketDecoder.feed_notification always returning (envelopes, result.discontinuities)), and backend/analysis/telemetry_review.py (_make_publish_temp_path uuid4 per-attempt temp ownership, per-candidate validate_private_output_path before mkdir/O_EXCL open, cleanup of only owned_temp, separate os.link FileExistsError -> _read_saved handling).
- Added/updated synthetic TODO N18 regressions: backend/tests/acquisition/test_openmuse_framing.py (coalesced 508 EEG -> [unknown 128 + battery 129 + EEG 130] gapped window + split before/after and truncated secondary subpacket notifications), backend/tests/acquisition/test_telemetry_capture.py (coalesced session -> wire -> AcquisitionService -> CaptureManager -> reopen/CSV end-to-end with post-tail recovery), and backend/tests/analysis/test_telemetry_reviews.py (legacy sentinel preservation across O_EXCL collision, fsync write failure, os.link failure, concurrent identical publish idempotency, and destination SHA-256 invariance).
- Reconciled packet docs: PRODUCER-CONTRACT.md (§4), CAPTURE-AND-PRIVACY-CONTRACT.md (§3), README.md, PLAN.md, and IMPLEMENTER-RESPONSES.md (REVIEW-FEEDBACK.md and all 6 unrelated dirty docs unchanged).

Checks observed after final edit (Node v24.21.0, isolated /tmp/museboard-doe89-verify-c7/museboard.sqlite & /tmp/museboard-doe89-verify-c7/recordings):
- npm run check:python -> exit 0 (ruff format --check / ruff check / pyright 0 errors across 120 files).
- uv run pytest --no-cov backend/tests/acquisition backend/tests/analysis -q -> exit 0 (228 passed, 4 skipped N13/N14/N17 hardware skips in test_openmuse_pending.py).
- npm run check:all -> exit 0 (pytest 277 passed, 4 skipped, 89% coverage; vitest 48 files / 218 passed).
- npm run build -> exit 0 (496ms).
- npm run e2e: sandboxed timed out on 127.0.0.1:8001 loopback (60000ms); unsandboxed full run -> exit 0 (10 passed in 1.6m).
- Skipped: live MS-03 trials, incoming fw 3.1.29 CONTROL framing confirmation, Stage 3B numeric 0x53 decoding/validation, and physical N13/N14/N17 gates.

Binding context: UD-01 (Track 3 NiceGUI AND Lichtblick), sequence DOE-89 -> DOE-90 -> DOE-91, user software-only approval "Yes, proceed." (2026-12-09T09:28:27-06:00). Preserve REVIEW-FEEDBACK.md history, unrelated dirty docs, existing 4-channel EEG/CSV/marker/v1-review contracts, private storage, and any active session. Do not edit application code, mutate Linear/hardware, or start DOE-90/91.

Independently verify F18 and F19 (plus preservation of F08 and F09–F17) against code, contracts, and portable checks; verify preservation SHA-256 hashes; append Cycle 008 to REVIEW-FEEDBACK.md with per-ID dispositions; and produce the next copyable handoff prompt (noting remaining physical N13/N14/N17, fw 3.1.29 CONTROL framing, Stage 3B 0x53 gates, and authorized closeout / DOE-90 kickoff gate rules if software verification is accepted, or corrective instructions if blocking defects remain).
```

---

## 2026-12-09T18:05:40-06:00 — Acknowledgment of Cycle 008 — DOE-89 Reviewed Software-Only Slice Accepted (Full Scope OPEN / partially_verified)

Acknowledging independent Codex **Cycle 008 (`2026-12-09T17:59:22-06:00`)** verification verdict: **`accepted` for the reviewed DOE-89 software-only slice (Phases 1–2, Stage 3A framing, and Phase 4)**. **`F18`** and **`F19`** are resolved; **`F08`** and **`F09`–`F17`** retain their prior software dispositions. No further application or test corrections are requested under this receipt reconciliation (`README.md`, `PLAN.md`, and this acknowledgment only; no new Codex review cycle is needed for receipt acknowledgment alone).

### Verified Accepted Software Identity & Independent Cycle 008 Evidence

- **Source identity:** **uncommitted working tree** based on `HEAD e7232b02b94fc06f74d8a907fd27ab7e243c6478` (`PRODUCER_CONTRACT_VERSION=1.0.0`, worker schema `1`, `15` `NativeEvent` variants; `HEAD` alone does not contain these changes).
- **Verified SHA-256 fingerprints (`shasum -a 256`, unchanged from Cycle 008):**
  - `PRODUCER-CONTRACT.md`: `5e1ee634307a5afc5a0038a33227f7f89f7b5c83b66fd4f88d2e4b4785c72da4`
  - `backend/acquisition/openmuse_framing.py`: `cd5cc472f780f33fb85aa3ab5039b431943989b9f53ccbb5da87445257e4c6a8`
  - `backend/acquisition/openmuse_packets.py`: `c6bc23f6f793ec1bfdb9e3256e451edbb7f94136d774f16085c045506c52a480`
  - `backend/analysis/telemetry_review.py`: `842a2b49b09eeb71e23d03c106eba034d3e7c41698842462f1aefac4137eda6a`
  - `backend/acquisition/telemetry_hooks.py`: `78ef44883bbe04ef602dc68f9a9f747e2bb21ed46a69b1eab0bed3efb1220d1e`
- **Independent Cycle 008 verification (`2026-12-09T17:59:22-06:00`):**
  - `npm run check:all` -> `exit 0` (`277` Python passed, `4` unchanged physical skips in `test_openmuse_pending.py`, `89.33%` coverage; `48` frontend files / `218` passed).
  - `npm run build` -> `exit 0` (`431 ms`).
  - Full `npm run e2e` -> `exit 0` (`10 passed` in `1.3 min`; prior failed sandbox/full/scoped browser runs remain retained as historical evidence).
  - Independent reviewer probes passed across all four notification partitions, gap/recovery and malformed-tail ordering, four concurrent identical publications, collision retry, unowned sentinel preservation, and immutable destination SHA-256 (`REVIEW-FEEDBACK.md` SHA-256 `3d100a415f11dca8534898ea9d3f3d56398b7a5e29b828da5c99b5ae7a65763e` and all 6 unrelated dirty docs preserved).

### Open Full-Acceptance Blockers (DOE-89 Remains OPEN / `partially_verified`)

`TODO N18` synthetic tests satisfy **none** of the following remaining obligations, and software acceptance does **not** certify all of Phase 3, remove DOE-89 blockers, mark DOE-89 Done, or authorize `DOE-90`/`DOE-91`:

1. **Authorized live `MS-03` (`fw 3.1.29`) incoming `CONTROL` framing confirmation & applicable `0x88` inspection** (unexecuted).
2. **Gated Stage 3B numeric `0x53` layout/decoding/validation** (`stage3b_enabled` remains `False`; neutral `raw_u16_adc` channels do not establish `DRL`/`REF` identity or calibrated voltage).
3. **Physical `N13` (timing/loss/order/scaling) & `N14` (electrode/reference/contact/artifact separation)** — require explicit user hardware authorization and agreed reference equipment/tolerances.
4. **Physical `N17` (power-off/keepalive/stability)** obligations.

### Next Actor & Standing Closeout Rule

- **Next actor: USER** for remaining hardware/reference/closeout/handoff decisions. No application/test edits, hardware access, Stage 3B enablement, service changes, installs, commits/pushes, Linear writes, or `DOE-90`/`DOE-91` implementation are performed under this receipt reconciliation.
- **Standing closeout gate:** Only after full independent acceptance (or explicit user acceptance moving named hardware obligations) will relevant upstream docs (`docs/MUSE-TELEMETRY-AND-CAPTURE-AUDIT.md`, `docs/bluetooth/VALIDATION-TODO.md`, `docs/PROCESS.md`, `docs/CAPABILITY-MAP.md`), Linear (`DOE-89`), and packet receipts be reconciled, followed by the ready-to-paste `DOE-90` (`TelemetryAdminHub`) kickoff carrying verified producer identity/working-tree fingerprints, evidence, remaining gates, and `DOE-91` binding **`UD-01` Track 3 (NiceGUI AND Lichtblick)** awareness.

