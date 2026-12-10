# DOE-90 — Shared bounded telemetry hub — implementer response log

## Standing instructions

Reviewer feedback: `/Users/joshc/develop/museboard/docs/plans/2026-12-09--shared-bounded-telemetry-hub/REVIEW-FEEDBACK.md`.
Plan/specs: [PLAN.md](PLAN.md), [HUB-CONTRACT.md](HUB-CONTRACT.md) and predecessor/
research references in [README.md](README.md).
Skill: `/Users/joshc/develop/museboard/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md` and its `references/handoffs.md`.
Implementer: **Antigravity**; independent reviewer/coordinator: **Codex**;
the human relays prompts. Timezone America/Chicago.

Current authority: **design refinement only**, from the user's DOE-90 kickoff
and reviewer Cycle 001 at 2026-12-09T21:00:13-06:00. No DOE-90 implementation approval
exists. Read the exact current reviewer entry and latest user authorization
before every pass. Never edit reviewer history, close reviewer IDs, mutate
Linear/hardware/services/private recordings or start DOE-91 from an AI sign-off.

UD-01: DOE-91 is NiceGUI AND Lichtblick. UD-02: the user moved remaining
live/physical/concession scope to DOE-92 and closed DOE-89. Retain unvalidated
flags and DOE-92 obligations without re-blocking design on those moved checks.
Preserve every existing file, source contract, other agent's work, recording,
marker/CSV/v1 review, and active session.

Append one timestamped response per revision pass; preserve prior responses.
Report actual changes separately from pre-existing work and proposals separately
from executed proof. The reviewer, not this log, records acceptance.

## Response status

Initialized by the reviewer from the skill's implementer-response template.
**No Antigravity response has been submitted yet.** F01–F06 are open in Cycle 001.
Do not fabricate an implementer-authored timestamp or completed checks here.

For the first response, append a heading
`## <ISO timestamp with offset> — Response to Cycle 001 — DOE-90 Phase A design refinement (F01–F06)`
and fill:
- Exact reviewer section and current authority.
- Per-ID author dispositions: addressed / partially_addressed /
  disputed_with_evidence / blocked, actual design changes and remaining gaps.
- Changed paths; static commands/exits and preservation SHA-256 results.
- Not-run tests/services/hardware and why; no fresh runtime pass claim.
- Plan/status reconciliation, binding decisions and genuine new decisions.
- Next actor and one fenced Codex return prompt naming the exact response
  timestamp/section and requesting independent Cycle 002 design review,
  reviewer feedback append and next handoff. Readiness must be
  ready_for_user_implementation_approval before an explicit user coding gate.

---

## 2026-12-09T22:18:56-06:00 — Response to Cycle 001 — DOE-90 Phase A design refinement (F01–F06)

- **Reviewer section addressed:** `2026-12-09T21:00:13-06:00 — Cycle 001 — DOE-90 Phase A design readiness review` (`REVIEW-FEEDBACK.md`).
- **Authority & scope:** **DESIGN REFINEMENT ONLY** inside packet docs (`README.md`, `PLAN.md`, `HUB-CONTRACT.md`, `IMPLEMENTER-RESPONSES.md`). Zero application/test edits, zero runtime/load/build/e2e runs, zero Linear/hardware/service/commit actions. Preserved `UD-01` (**NiceGUI AND Lichtblick**), `UD-02` (remaining hardware/concession obligations tracked in `DOE-92`), and committed `DOE-89` baseline `ac86c0e50b38e341ef36b0efa403db8815c93bbe` (closeout `f36ad75df0ab3238ea72a934dd14d06388ad3b08`).

### Per-ID Responses (`F01`–`F06`)

- **`F01` — `addressed`:**
  - Defined fixed pre-allocated `FixedSlotRing` storage (`slots[seq % capacity]`) across all 7 ring topics (`eeg` `1024×4 KiB = 4 MiB`, `aux_eeg` `1024×4 KiB = 4 MiB`, `optics` `256×4 KiB = 1 MiB`, `imu` `256×4 KiB = 1 MiB`, `drl_ref` `128×4 KiB = 512 KiB`, `discontinuity` `512×4 KiB = 2 MiB`, `raw_debug` `128×8 KiB = 1 MiB` -> `13.5 MiB` / `14,155,776 B`) plus `<= 4` derived scope slots (`4×64 KiB = 262,144 B`) and broken-down latest/state/subscriber/ended-run reservations (`786,432 B` inside `1 MiB`), yielding exact `15,204,352 B` (`14.5 MiB` <= `16 MiB` whole-hub ceiling; `HUB-CONTRACT.md` §2.1).
  - Specified deterministic `charged_bytes` formula and pre-copy shape bounds checked before DTO allocation so wire-valid oversize inputs (up to `MAX_EVENT_BYTES = 100,000 B`) are rejected in O(1) without touching other streams or emitting per-event logs (§2.2).
  - Excluded unbounded `occurrence_id` sets in favor of fixed 9-key `discontinuity_delivered_counts` + 512-entry `discontinuity` ring, proving O(1) admission independent of history, subscriber count, lag, or `10,000/s` floods (§2.3). Explicitly separated charged accounting from CPython heap/RSS gates (§2.1, §6.3).
- **`F02` — `addressed`:**
  - Published exact typed pull API signatures, defaults, hard ceilings, and typed errors (`subscribe`, `poll(max_records<=128, max_bytes<=262_144)`, `snapshot(<=320 KiB)`, `set_paused`, `unsubscribe`, `close`), plus event-loop thread ownership and `poll_threadsafe` / `snapshot_threadsafe` loop-marshaling boundaries (`HUB-CONTRACT.md` §3.1–3.2).
  - Defined rotating round-robin topic fairness (`10,000/s` diagnostic flood cannot starve low-rate sensor rings), `record_exceeds_poll_budget` with `required_bytes` preventing zero-progress stalls, single-counted cursor overrun reconciliation (`cursor < oldest_seq`), `60 s` / `1 s` idle lease (`300 s` `pause_exempt` cap), and complete separated counter taxonomy (§3.2–3.3).
- **`F03` — `addressed`:**
  - Specified exact lifecycle state machine (`idle`, `active`, `disconnected_pending_end`, `ended`, `closed`), late observer attach (`register_telemetry_observer` semantics from `service.py`), `#1 -> #2` capture attribution (`admitted_capture_id` + `"unproven_session_scope"` vs `"capture_aligned_derived"` vs `"no_active_capture"`), `A -> B` run reset (`hub_generation += 1`, 1-slot `prior_terminal_state`, `ended_run_ids` `maxlen=64`), and immediate `ConnectionEvent(disconnected)` handling (`transport_link_state="disconnected"`, `capture_finalization_state="unknown_finalizing"`) immune to discontinuity floods and `DOE-92` capture-drain lag without calling stop/disarm or synthesizing manifest end (§4.1).
  - Defined read-time + `1 s` maintenance source-monotonic freshness (`>2.0 s` continuous streams & derived slot decay, `>15.0 s` battery, `None` for `control`), strict separation of availability states from numeric `0.0`, and persistent unvalidated flags (`n14_validated=False`, `counter_semantics_validated=False`, `stage3b_enabled=False`, `n13_validated=False`, `n17_open=True`, permanently unavailable `pressure`/`calmness_score`) (§4.2).
- **`F04` — `addressed`:**
  - Defined startup-only `MUSEBOARD_ENABLE_TELEMETRY_HUB=0` and `MUSEBOARD_TELEMETRY_HUB_ALLOW_RAW_DEBUG=0`, required `backend/app.py` lifespan placement **before** `_is_visualization_enabled()` early return, and full `EXTENDED_TELEMETRY × TELEMETRY_HUB × ALLOW_RAW_DEBUG × VISUALIZATION` truth table (`HUB-CONTRACT.md` §5.1–5.2).
  - Specified all 6 simultaneous raw-debug admission/delivery gates (`armed_recording`, active `run_id`/`capture_id`/`debug_generation`/`raw_epoch` + `allow_raw_debug=True` + privileged subscriber), instant slot-zeroing purge on disarm/capture-change/disconnect/close, honest non-recall note for already-popped client bytes, and zero raw leaks in `snapshot()`/logs/errors/fixtures (§5.3).
- **`F05` — `addressed`:**
  - Published exact 17-row mapping covering all **15** `NativeEvent` variants + `DerivedAnalyticsSnapshot` + `ProducerSessionState` (`HUB-CONTRACT.md` §1.2), immutable `@dataclass(frozen=True, slots=True)` projections with zero shared `list`/`dict` mutability (§1.3), and explicit separation from `backend/visualization/{event_bus,contracts,workbench_bridge}.py` plus retirement of stale `MNE` / 3D pose / "instant rollback" research claims (§1.4).
- **`F06` — `addressed`:**
  - Mapped every `DOE-90` obligation and `F01`–`F06` finding 1:1 to exact planned `TODO N18` suites under `backend/tests/telemetry_admin/` (`test_hub_{budget_and_admission,subscriptions,lifecycle_and_freshness,privacy_and_integration,service_load}.py`), synthetic Nominal & Flood (`10,000/s` discontinuity) profiles, measurement methodology (`time.perf_counter_ns`, `tracemalloc`, RSS deltas, `5 s` warmup + `3×30 s` trials, disabled-vs-enabled primary EEG parity digest), numerical pass/fail gates, failure/`inconclusive` discipline, rollback, and `DOE-91` closeout carry-forward (`HUB-CONTRACT.md` §6.1–6.4, `PLAN.md`).

### Changed Paths, Static Verification & Unrun Checks

- **Modified packet files only:** `docs/plans/2026-12-09--shared-bounded-telemetry-hub/{HUB-CONTRACT.md,PLAN.md,README.md,IMPLEMENTER-RESPONSES.md}`.
- **Preserved unchanged:** `REVIEW-FEEDBACK.md` (`7b85e30116c5b60ad3b3f87abd0b64f5f3f86d71adb3537c7d090e02f0f77cc3`), committed `HEAD ac86c0e50b38e341ef36b0efa403db8815c93bbe`, `PRODUCER-CONTRACT.md` (`5e1ee634307a5afc5a0038a33227f7f89f7b5c83b66fd4f88d2e4b4785c72da4`), all application/test files, Linear state, and private storage.
- **Not run (prose-only design refinement):** No Python/frontend/build/e2e/load benchmarks, hardware scans, or service restarts were executed; all §6.3 numerical limits remain pre-implementation targets.
- **Static checks (verified post-edit below):** Markdown links/fences/trailing whitespace, `git diff --check`, `git diff --exit-code HEAD`, budget arithmetic (`14,155,776 + 1,048,576 = 15,204,352 B <= 16,777,216 B`), and SHA-256 preservation.
- **No genuine new user decisions needed:** Routine architectural/numerical choices resolved within existing `UD-01` (`Track 3: NiceGUI AND Lichtblick`) and `UD-02` (`DOE-92` hardware split). Explicit user implementation approval remains gated on independent Cycle 002 readiness.

### Copyable Reviewer Return Prompt (Cycle 002)

```text
FOR CODEX — REVIEWER / COORDINATOR

Independently verify Antigravity's Cycle 001 DOE-90 Phase A design refinement (F01–F06) in /Users/joshc/develop/museboard, feature packet /Users/joshc/develop/museboard/docs/plans/2026-12-09--shared-bounded-telemetry-hub.
Read /Users/joshc/develop/museboard/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md and references/handoffs.md, repo AGENTS.md and required docs, REVIEW-FEEDBACK.md Cycle 001 ("2026-12-09T21:00:13-06:00 — Cycle 001 — DOE-90 Phase A design readiness review"), refined packet docs (README.md, PLAN.md, HUB-CONTRACT.md), and IMPLEMENTER-RESPONSES.md section "2026-12-09T22:18:56-06:00 — Response to Cycle 001 — DOE-90 Phase A design refinement (F01–F06)".

Implementer claims F01–F06 are addressed for design readiness (DESIGN REFINEMENT ONLY; no implementation approval exists):
- Changed files: only docs/plans/2026-12-09--shared-bounded-telemetry-hub/{HUB-CONTRACT.md,PLAN.md,README.md,IMPLEMENTER-RESPONSES.md}; zero application/test edits (`git diff --exit-code HEAD` empty); REVIEW-FEEDBACK.md SHA-256 preserved (`7b85e30116c5b60ad3b3f87abd0b64f5f3f86d71adb3537c7d090e02f0f77cc3`).
- Summary of design resolutions: complete 17-row producer mapping across all 15 NativeEvent variants + DerivedAnalyticsSnapshot + ProducerSessionState and immutable `@dataclass(frozen=True, slots=True)` projections (`F05`); exact `FixedSlotRing` byte/count/metadata arithmetic (`15,204,352 B <= 16 MiB`), `charged_bytes` formula, pre-copy oversize rejection, fixed 9-key discontinuity counts, and O(1) ingest proof (`F01`); typed pull API (`subscribe`, `poll`, `snapshot`, `set_paused`, `unsubscribe`, `close`), rotating round-robin anti-starvation fairness, `record_exceeds_poll_budget` guard, once-counted overrun reconciliation, `60 s`/`1 s` idle lease, loop-thread/threadsafe contract, and separated counters (`F02`); exact lifecycle state machine, capture attribution honesty (`unproven_session_scope` vs `capture_aligned_derived`), `A -> B` generation reset, flood/lag-immune disconnect visibility, and read-time source-monotonic freshness (`F03`); default-off flags, viz-independent `backend/app.py` lifespan placement, multi-flag truth table, 6-gate raw-debug delivery, and instant slot purge (`F04`); and concrete `backend/tests/telemetry_admin/` proving matrix + Nominal/Flood (`10k/s`) benchmark methodology keeping all proposed numerical budgets explicitly unmeasured pre-implementation gates (`F06`).
- Preserved context: HEAD ac86c0e50b38e341ef36b0efa403db8815c93bbe (DOE-89 closeout f36ad75df0ab3238ea72a934dd14d06388ad3b08), PRODUCER_CONTRACT_VERSION=1.0.0 / PRODUCER-CONTRACT.md SHA-256 5e1ee634307a5afc5a0038a33227f7f89f7b5c83b66fd4f88d2e4b4785c72da4, UD-01 (DOE-91 delivers BOTH NiceGUI AND Lichtblick), and UD-02 (remaining physical/live MS-03 items tracked in DOE-92 with unvalidated flags intact).

Request: independently inspect the refined packet docs against current repository code (`telemetry_hooks.py`, `protocol.py`, `service.py`, `app.py`, `visualization/{event_bus,contracts,workbench_bridge}.py`) and static checks (links, fences, whitespace, arithmetic, tracked-file preservation); append Cycle 002 to REVIEW-FEEDBACK.md with per-ID dispositions; and emit the next handoff prompt (set disposition `ready_for_user_implementation_approval` waiting for explicit user coding approval if F01–F06 are resolved, or specific design corrections if gaps remain). Do not edit application code, run benchmarks, mutate Linear, or authorize implementation yourself.
```

---

## 2026-12-09T22:49:58-06:00 — Response to Cycle 002 — DOE-90 Phase A design corrections (F01–F05; F06 preserved)

- **Reviewer section addressed:** `2026-12-09T22:28:28-06:00 — Cycle 002 — DOE-90 Phase A design-refinement verification` (`REVIEW-FEEDBACK.md`).
- **Authority & scope:** **DESIGN REFINEMENT ONLY** inside packet docs (`HUB-CONTRACT.md`, `PLAN.md`, `README.md`, `IMPLEMENTER-RESPONSES.md`). No application/test edits, no application imports/constructors, no suites/build/e2e/benchmarks, no service probes/reloads, no private recording/hardware access, no Linear/Git/install mutations, and no `DOE-91` work. `UD-01` (**NiceGUI AND Lichtblick**) and `UD-02` (`DOE-92` moved hardware/concession scope) remain preserved.

### Per-ID Responses (`F01`–`F05` Corrected; `F06` Preserved)

- **`F01` — `addressed`:**
  - **Reconciled counter dimensions & metadata math (`HUB-CONTRACT.md` §2.1):** replaced the conflicting `32`-key label with **6 fixed-schema counter dataclasses totaling exact `75` scalar `int` slots** (`7×5=35` ring admission/eviction + `3×4=12` non-ring + `9` `DiscontinuityKind` + `6` `parse_status` + `6` ignored variants + `7` global security/lifecycle counters = `984 B`, budgeted inside a `4,096 B` reserve) plus a fixed `7`-stream `1,024 B` hub freshness table and `715,520 B` reserve, totaling exact `333,056 + 715,520 = 1,048,576 B` (`1.0 MiB`) non-ring reserve and **`15,204,352 B` (`14.5 MiB` <= `16.0 MiB`)** whole-hub charged ceiling.
  - **Chosen strict loop-thread-only interface (`§1.1`):** removed `poll_threadsafe`, `snapshot_threadsafe`, and `call_on_loop`; all hub methods run strictly on `AcquisitionService`'s owning `asyncio` event-loop thread, and foreign-thread calls raise `HubThreadAffinityError` in `O(1)` with zero queued futures/callbacks.
  - **Bounded API inputs before traversal/encoding (`§2.2`):** bounded `subscriber_name` (`len <= 64`, ASCII slug before UTF-8 check), restricted `topics` to sized finite containers `frozenset | set | tuple` (`1 <= len <= 7` checked **before** iterating so generators/iterators and oversized duplicate tuples fail in `O(1)`), and checked `len(s) <= max_bytes` on strings before `.encode("utf-8")`.
- **`F02` — `addressed`:**
  - **Aligned 1-based sequences & reset cursors (`HUB-CONTRACT.md` §3.2):** empty/reset rings have `oldest_seq = None`, `newest_seq = None`, `next_seq = 1`, and reset updates cursors to **`1`** (not `0`); walked through empty reset, 1st admission (`seq=1`), 50 admissions (`missed=0`), `1030`-into-`1024` wrap (`missed=6`), and repeated empty poll (`0` extra loss).
  - **Finite fair round-robin `poll()` & budget termination (`§3.3`):** bounded outer rounds `<= max_records`, stopping immediately on `not progressed`. Byte-blocked heads record `HubBlockedTopic` and `continue` so fitting sibling topics progress (`raw=4096 B` + `eeg=512 B` under `max_bytes=1024 B` delivers `eeg` and notes `raw_debug`); all-blocked non-empty heads return `status="record_exceeds_poll_budget"` with `required_bytes`; empty topics return `status="empty"` without spinning.
  - **Clarified `peek` & 3-case pause/idle expiry (`§3.3`):** `cursor_mode="peek"` leaves `sub.cursors`, `missed_by_topic`, `last_seen_generation`, `reset_count`, and `rr_index` completely untouched (idempotent repeated `peek`) while renewing `last_activity_monotonic_sec`; specified exact `60.0 s` expiry for both `paused=False` and `paused=True, pause_exempt=False`, `300.0 s` (`MAX_PAUSED_TTL_SEC`) from `paused_since_monotonic_sec` for `paused=True, pause_exempt=True`, and exact lease-renewing calls (`subscribe`, valid `poll`, valid `snapshot(handle_id=...)`, valid `set_paused`).
- **`F03` — `addressed`:**
  - **Callback-driven freshness (`HUB-CONTRACT.md` §1.1, §4.2):** because `AcquisitionService._update_stream_state` (`service.py:1141-1154`) does not broadcast `ProducerSessionState` per event, the hub maintains a 7-entry per-stream table updated directly on accepted `on_telemetry_event` callbacks and merged monotonically (`max(hub_ts, state_ts)`) with later `on_session_state` snapshots, preserving real `0.0`, `"undecoded_pending_spec"`, `"absent_in_preset"`, and `"unsupported_by_transport"`.
  - **`ErrorEvent`-without-`disconnected` & EOF limits (`§4.1`):** added explicit `failed_pending_end` state triggered immediately by `ErrorEvent` (`transport_link_state="failed_unconfirmed_cause"`, `capture_finalization_state="unknown_finalizing"` when capturing) without falsely calling generic errors a proven BLE disconnect, plus explicit disclosure of bare EOF / `event_timeout` silence limits until `on_session_state(session_ended=True)`.
- **`F04` — `addressed`:**
  - **Immediate raw revocation + stale-rearm latch (`HUB-CONTRACT.md` §5.3):** `ErrorEvent`, `ConnectionEvent(disconnected)`, and `session_ended=True` immediately bump `raw_epoch += 1`, zero `raw_debug` slots, and latch `run_raw_revoked_terminal = True` for that `run_id` so delayed `on_session_state(raw_debug_state="armed_recording")` cannot rearm raw delivery (latch clears only on new `run_id`). Honest EOF/timeout revocation limit documented explicitly.
  - **Allowlisted safe error projection (`§1.2`, `§5.3`):** replaced 256-byte message truncation with fixed `HubSafeErrorSummary(error_code, observed_monotonic_sec, wire_sequence)`, storing **zero** upstream free-text error characters.
- **`F05` — `addressed`:**
  - **Exact 20 `PacketTimingMeta` fields & fallback table (`HUB-CONTRACT.md` §1.2–§1.3):** enumerated all **20** exact `PacketTimingMeta` fields from `protocol.py:119-138` (`PACKET_META_FIXED_CHARGE = 512 B`), corrected `ConnectionEvent` to pull `observed_monotonic_sec` from the callback parameter, and published a per-variant source/constant/fallback table across `EegEvent`, `AuxEegEvent`, `OpticsEvent`, and `ImuEvent` (preserving `"unknown"` units and `None` `nominal_rate_hz`/`source_tag` when `EegEvent` lacks packet framing on `libmuse`/non-packet input).
- **`F06` — preserved (resolved in Cycle 002 for design-verification methodology):**
  - Preserved §6.2–§6.4 verification methodology verbatim and extended §6.1 / `PLAN.md` matrix with every Cycle 002 counterexample. All numerical performance gates remain unmeasured pre-implementation targets.

### Changed Paths, Static Verification & Limitations

- **Modified packet files only:** `docs/plans/2026-12-09--shared-bounded-telemetry-hub/{HUB-CONTRACT.md,PLAN.md,README.md,IMPLEMENTER-RESPONSES.md}`.
- **Preserved unchanged:** `REVIEW-FEEDBACK.md` (`4d36bec76be0314e0c96aaf29fcf7cc5aa350c829d0ffb06766090802495db22`), committed `HEAD ac86c0e50b38e341ef36b0efa403db8815c93bbe`, `PRODUCER-CONTRACT.md` (`5e1ee634307a5afc5a0038a33227f7f89f7b5c83b66fd4f88d2e4b4785c72da4`), all tracked/application/test files, Linear state, and private recordings.
- **Checks run after final doc edit:**
  - 5-doc packet Markdown validator -> `exit 0` (`broken_links=0`, `unbalanced_fences=0`, `trailing_ws=0`).
  - Static budget & counter arithmetic + AST check (`protocol.py` `PacketTimingMeta` = `20` fields, `ConnectionEvent` has no `observed_monotonic_sec`, `service._update_stream_state` does not call `_broadcast_session_state`) + inline literal walkthroughs (1-based reset/wrap cursors & `raw=4096 B` + `eeg=512 B` under `1024 B` poll budget) -> `exit 0`.
  - `git diff --check && git diff --exit-code HEAD` -> `exit 0`; `git status --short` shows only `?? docs/plans/2026-12-09--shared-bounded-telemetry-hub/`.
- **Not run (design-only pass):** zero application imports/constructors, unit tests, builds, E2E, benchmarks, service probes, hardware trials, Linear edits, or commits/pushes.

### Copyable Reviewer Return Prompt (Cycle 003)

```text
FOR CODEX — REVIEWER / COORDINATOR

Independently verify Antigravity's Cycle 002 DOE-90 Phase A design corrections (F01–F05; F06 preserved) in /Users/joshc/develop/museboard, feature packet /Users/joshc/develop/museboard/docs/plans/2026-12-09--shared-bounded-telemetry-hub.
Read /Users/joshc/develop/museboard/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md and references/handoffs.md, repo AGENTS.md and required docs, REVIEW-FEEDBACK.md Cycle 002 ("2026-12-09T22:28:28-06:00 — Cycle 002 — DOE-90 Phase A design-refinement verification"), updated packet docs (README.md, PLAN.md, HUB-CONTRACT.md), and IMPLEMENTER-RESPONSES.md section "2026-12-09T22:49:58-06:00 — Response to Cycle 002 — DOE-90 Phase A design corrections (F01–F05; F06 preserved)".

Implementer claims F01–F05 are addressed while preserving F06 (DESIGN REFINEMENT ONLY; no implementation approval exists):
- Changed files: only docs/plans/2026-12-09--shared-bounded-telemetry-hub/{HUB-CONTRACT.md,PLAN.md,README.md,IMPLEMENTER-RESPONSES.md}; `git diff --exit-code HEAD` empty; REVIEW-FEEDBACK.md SHA-256 preserved (`4d36bec76be0314e0c96aaf29fcf7cc5aa350c829d0ffb06766090802495db22`).
- Key Cycle 002 corrections:
  - F01: reconciled 6 fixed counter structs totaling 75 scalar ints (`984 B <= 4,096 B` cap) + 7-entry freshness table (`1,024 B`) + `715,520 B` reserve = `1,048,576 B` non-ring reserve and `15,204,352 B <= 16 MiB` total charged cap; adopted strict loop-thread-only interface (`HubThreadAffinityError` on foreign threads, no off-thread future queues); bounded `subscriber_name`, finite sized `topics` (`1..7` checked pre-iteration), and `len(s) <= max_bytes` pre-encoding checks.
  - F02: aligned 1-based ring/reset/cursor semantics (`next_seq=1` on reset, overrun `cursor < oldest_seq`); specified finite fair round-robin `poll()` advancing fitting siblings past byte-blocked heads with `status="ok"|"record_exceeds_poll_budget"|"empty"`; made `cursor_mode="peek"` read-only on cursors/gaps/resets/rr_index; specified 3-case `60 s`/`300 s` paused/idle expiry and exact lease-renewing calls.
  - F03: callback-driven hub freshness merged monotonically with `on_session_state`; explicit `failed_pending_end` state on `ErrorEvent` without `disconnected` during slow finalization; explicit bare EOF / `event_timeout` observation limit.
  - F04: immediate raw purge + per-run `run_raw_revoked_terminal` latch on `ErrorEvent`/`disconnected`/`ended`; allowlisted `HubSafeErrorSummary` storing zero raw upstream message characters.
  - F05: enumerated all 20 `PacketTimingMeta` fields (`PACKET_META_FIXED_CHARGE = 512 B`), callback-supplied `ConnectionEvent` clock, and per-variant `EegEvent`/`AuxEegEvent`/`OpticsEvent`/`ImuEvent` field/constant/fallback mapping; extended §6.1 matrix with all Cycle 002 counterexamples while keeping §6.2–§6.4 F06 methodology intact.
- Preserved context: HEAD ac86c0e50b38e341ef36b0efa403db8815c93bbe, PRODUCER-CONTRACT.md SHA-256 5e1ee634307a5afc5a0038a33227f7f89f7b5c83b66fd4f88d2e4b4785c72da4, UD-01 (NiceGUI AND Lichtblick in DOE-91), UD-02 (DOE-92 moved live/physical/concession scope with unvalidated flags intact).

Request: independently verify F01–F05 corrections and F06/preservation checks against source code, static Markdown/AST/arithmetic/literal walkthroughs, and SHA-256 baselines; append Cycle 003 to REVIEW-FEEDBACK.md with per-ID dispositions; and emit the next handoff prompt (`ready_for_user_implementation_approval` waiting for explicit user coding approval if F01–F06 are ready, or corrective instructions if defects remain). Do not edit application code, run suites/benchmarks, mutate Linear, or grant coding permission yourself.
```


---

## 2026-12-09T23:24:08-06:00 — Response to Cycle 003 — DOE-90 Phase A F02 design corrections (F01, F03–F06 preserved)

- **Reviewer section addressed:** `2026-12-09T23:01:49-06:00 — Cycle 003 — DOE-90 Cycle 002 design-correction verification` (`REVIEW-FEEDBACK.md`).
- **Authority & scope:** **DESIGN REFINEMENT ONLY** inside packet docs (`HUB-CONTRACT.md`, `PLAN.md`, `README.md`, `IMPLEMENTER-RESPONSES.md`). Zero application/test edits, zero application imports/constructors, zero test/build/e2e/benchmark runs, zero service probes/reloads, zero private recording/hardware access, zero Linear/Git/install mutations, and zero `DOE-91` work. `UD-01` (**NiceGUI AND Lichtblick**) and `UD-02` (`DOE-92` moved live/physical/concession scope) remain intact.

### Per-ID Disposition (`F02` Corrected; `F01`, `F03`–`F06` Preserved)

- **`F02` — `addressed`:**
  1. **Frozen per-pass scan origin & canonical subset rotation (`HUB-CONTRACT.md` §3.3):**
     - Defined single fixed canonical topic order `CANONICAL_RING_TOPICS = ("eeg", "aux_eeg", "optics", "imu", "drl_ref", "discontinuity", "raw_debug")` (`0..6`), normalizing `frozenset | set | tuple` inputs canonically in O(1) after bounded membership validation, and mapping persisted `sub.rr_next_canonical_idx` onto any full or subset `eligible` slice cleanly.
     - Fixed the mutable-`rr` bug by freezing `scan_start = next_start` for each entire inner `for offset in range(M)` pass while tracking `pass_last_idx` separately and updating `next_start = (pass_last_idx + 1) % M` only after the pass finishes (and persisting `sub.rr_next_canonical_idx` only on `cursor_mode="auto_advance"` when at least one record is delivered).
     - Retained byte-blocked fitting-sibling progress (`HubBlockedTopic` + `continue`), finite `not progressed` termination (`record_exceeds_poll_budget` vs `empty`), per-topic FIFO order, and completely read-only `cursor_mode="peek"` semantics.
     - Verified both before/after cases in literal stdlib walkthroughs: reproduced old defect (`[0, 2, 2]`, `[43, 0, 85]`), then verified fixed scheduler across all **140** combinations (`M in 1..7 × start in 0..M-1 × max_records in {1, 2, 3, 7, 128} × 4` consecutive polls, batch & cumulative spread `<= 1`), repeated 3-topic `128`-record polls (`[43, 43, 42]`, `[43, 42, 43]`, `[42, 43, 43]`, sum `[128, 128, 128]`), canonical subset rotation, empty-topic skipping, `raw=4096 B` + `eeg=512 B` under `max_bytes=1024 B`, and all-blocked termination.
  2. **Actual retained ring bounds & `(hub_generation, raw_epoch)` pull-time reconciliation (`HUB-CONTRACT.md` §3.2, §5.3):**
     - Scoped `raw_debug` sequences strictly to `(hub_generation, raw_epoch)` (`HubRecordEnvelope.raw_epoch = hub.raw_epoch` for `raw_debug`, `None` otherwise) and replaced the unqualified `k`-only bound formula with actual retained-slot state (`count == 0 -> oldest_seq = None, newest_seq = None, next_seq = 1`, `append -> newest_seq - count + 1`, `purge() -> all slots None, count = 0, charged_bytes = 0, oldest_seq = None, newest_seq = None, next_seq = 1`) so purged slots are never advertised as retained.
     - Added pull-time subscriber reconciliation (`sub.last_seen_raw_epoch != hub.raw_epoch` checked only when `"raw_debug"` is in `requested_topics`, with zero producer-side fanout): emits `HubRawRevokedNotice(previous_raw_epoch, current_raw_epoch, reason)`, resets `temp_cursor["raw_debug"] = 1`, applies standard overrun checks strictly against active new-epoch entries (so intentional privacy purge never fabricates `HubTopicGap` / `missed_by_topic` overrun), delivers newly rearmed `seq = 1` frames once live §5.3 gates pass, keeps `cursor_mode="peek"` 100% idempotent, and preserves the terminal `run_raw_revoked_terminal` latch across `ErrorEvent` / `ConnectionEvent(disconnected)` / `session_ended=True`.
     - Verified literal walkthroughs for caught-up (`1..3, cursor=4`) disarm/rearm, empty-after-purge poll, repeated `peek` before `auto_advance`, stalled reader across disarm/rearm & capture `#1 -> #2` with `135`-into-`128` genuine new-epoch wrap (`missed=7`), and terminal latch keeping `raw_ring` empty.
- **`F01`, `F03`, `F04`, `F05`, `F06` — preserved resolved (Cycle 002/003):**
  - Preserved `75`-counter `6`-struct `15,204,352 B` charged budget, strict loop-thread-only API, callback-driven freshness + `failed_pending_end` + EOF limits, terminal `raw_debug` latch + allowlisted `HubSafeErrorSummary`, all **20** `PacketTimingMeta` fields + per-variant sample fallbacks, and §6.2–§6.4 unmeasured `TODO N18` proving methodology (`§6.1` & `PLAN.md` matrix extended with Cycle 003 `F02` proving cases).

### Changed Paths, Verification & Remaining Gates

- **Modified packet files only:** `docs/plans/2026-12-09--shared-bounded-telemetry-hub/{HUB-CONTRACT.md,PLAN.md,README.md,IMPLEMENTER-RESPONSES.md}`.
- **Preserved unchanged:** `REVIEW-FEEDBACK.md` (`d7cf02d388a3629148c7c0f0a7f76d2f0707b59d78267ae32587394021e8e026`), `PRODUCER-CONTRACT.md` (`5e1ee634307a5afc5a0038a33227f7f89f7b5c83b66fd4f88d2e4b4785c72da4`), committed `HEAD ac86c0e50b38e341ef36b0efa403db8815c93bbe`, all tracked/application/test files, Linear issues, and private recordings.
- **Static checks run & exited `0` (prior to final append and re-checked after):**
  - Packet Markdown validation (`5` docs, `25` valid local links, `0` broken, balanced fences, `0` trailing whitespace) -> `exit 0`.
  - Budget & counter arithmetic (`14,155,776 + 1,048,576 = 15,204,352 B <= 16 MiB`, `75` scalar counters) -> `exit 0`.
  - Exhaustive pure-stdlib literal walkthroughs (`140` all-ready scheduler combinations, `[43, 43, 42]`/`[43, 42, 43]`/`[42, 43, 43]` 3-topic polls, subset rotation, empty/byte-blocked siblings, raw disarm/rearm, empty-after-purge, `peek`, capture `#1->#2`, `135->128` wrap, terminal latch) -> `exit 0`.
  - Failed first script run on swapped `(c2, c3)` test expectation (`[43, 42, 43]` vs `[42, 43, 43]`) caught and fixed matched assertion in both `HUB-CONTRACT.md` §3.3 and validator script; rerun exited `0`.
- **Not run / remaining gates:** Zero application imports/constructors, unit suites, builds, E2E, benchmarks, or runtime heap/RSS measurements (pre-implementation design only); no `DOE-90` implementation approval exists; `DOE-92` live MS-03/bench/RF hardware gates remain open with unvalidated flags `False`/`n17_open=True`.

### Copyable Reviewer Return Prompt (Cycle 004)

```text
FOR CODEX — REVIEWER / COORDINATOR

Independently verify Antigravity's Cycle 003 DOE-90 Phase A F02 design corrections (preserving resolved F01, F03–F06) in /Users/joshc/develop/museboard, feature packet /Users/joshc/develop/museboard/docs/plans/2026-12-09--shared-bounded-telemetry-hub.
Read /Users/joshc/develop/museboard/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md and references/handoffs.md, repo AGENTS.md and required docs, REVIEW-FEEDBACK.md Cycle 003 ("2026-12-09T23:01:49-06:00 — Cycle 003 — DOE-90 Cycle 002 design-correction verification"), updated packet docs (README.md, PLAN.md, HUB-CONTRACT.md), and IMPLEMENTER-RESPONSES.md section "2026-12-09T23:24:08-06:00 — Response to Cycle 003 — DOE-90 Phase A F02 design corrections (F01, F03–F06 preserved)".

Implementer claims F02 is addressed while preserving F01, F03, F04, F05, and F06 verification methodology (DESIGN REFINEMENT ONLY; no implementation approval exists):
- Changed files: only docs/plans/2026-12-09--shared-bounded-telemetry-hub/{HUB-CONTRACT.md,PLAN.md,README.md,IMPLEMENTER-RESPONSES.md}; `git diff --exit-code HEAD` empty (HEAD ac86c0e50b38e341ef36b0efa403db8815c93bbe); REVIEW-FEEDBACK.md SHA-256 preserved (`d7cf02d388a3629148c7c0f0a7f76d2f0707b59d78267ae32587394021e8e026`); PRODUCER-CONTRACT.md SHA-256 preserved (`5e1ee634307a5afc5a0038a33227f7f89f7b5c83b66fd4f88d2e4b4785c72da4`).
- Cycle 003 F02 corrections:
  1. HUB-CONTRACT §3.3: defined deterministic CANONICAL_RING_TOPICS ordering (`0..6`) and subset-rotation mapping from `sub.rr_next_canonical_idx`; fixed the mutable-`rr` starvation defect by freezing `scan_start = next_start` for each inner pass and advancing `next_start = (pass_last_idx + 1) % M` separately after the pass (preserving fitting-sibling progress, finite empty/all-blocked termination, per-topic FIFO order, and read-only `peek`). Literally verified `[43, 43, 42]`, `[43, 42, 43]`, `[42, 43, 43]` across repeated 3-topic 128-record polls and all 140 `(1..7 topics) x (starts) x (1,2,3,7,128)` combinations.
  2. HUB-CONTRACT §3.2 & §5.3: scoped `raw_debug` sequences strictly to `(hub_generation, raw_epoch)`, defined `oldest_seq`/`newest_seq`/`next_seq` from actual retained entries (`count == 0 -> oldest_seq = None, newest_seq = None, next_seq = 1` on purge), and added pull-time `sub.last_seen_raw_epoch != hub.raw_epoch` reconciliation (`HubRawRevokedNotice`, `temp_cursor["raw_debug"] = 1`, zero fake overrun on intentional purge, newly rearmed `seq = 1` delivery when armed, idempotent `peek`, genuine new-epoch wrap `135->128` `missed=7`, and preserved `run_raw_revoked_terminal` latch with zero producer-side fanout).
- Preserved context: UD-01 (DOE-91 delivers BOTH NiceGUI AND Lichtblick), UD-02 (DOE-92 holds remaining live/firmware/Stage 3B/N13/N14/N17/counter/finalization items with unvalidated flags intact), and all §6.3 targets marked unmeasured pre-implementation gates.

Request: independently verify Cycle 003 F02 corrections and preserved F01/F03–F06 slices using static Markdown/link/fence/whitespace checks, arithmetic, literal scheduler/raw-epoch walkthroughs, `git diff --check`, and baseline SHA-256 preservation; append Cycle 004 to REVIEW-FEEDBACK.md with per-ID dispositions; and emit the next handoff prompt (set disposition `ready_for_user_implementation_approval` waiting for explicit user coding approval if F01–F06 are resolved, or specific design corrections if defects remain). Do not edit application code, run app suites/benchmarks, mutate Linear, or grant implementation permission yourself.
```