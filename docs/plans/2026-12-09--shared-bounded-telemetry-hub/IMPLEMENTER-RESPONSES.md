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


---

## 2026-12-09T23:52:25-06:00 — User Implementation Approval Recorded — DOE-90 Phase A (Software-Only)

- **Approval gate addressed:** `2026-12-09T23:29:48-06:00 — Cycle 004 — DOE-90 F02 correction verification and design readiness gate` (`REVIEW-FEEDBACK.md`, SHA-256 `b471586df9daacf12bc83e7bd415390f6d7556d60cc54f06b0bd903c9dfde2ff`).
- **Pre-implementation Git baseline committed & pushed:** Branch `DOE-89/implement_full_telemetry_capture_and_open_derived_analytics`, commit `b62a3e5cfda1f9225b960993f86a977742255183` (pushed to `origin`).
- **Explicit user authorization source:** User prompt at `2026-12-09T23:48:51-06:00`: *"Yes proceed with DOE 90 phase a software only implementation. But before that add all unerased files and create a multiline commit for your committed files. Then push to origin before proceeding"*.
- **Authorized scope:** Bounded DOE-90 Phase A **software-only** implementation (`backend/telemetry_admin/`, minimal `backend/app.py` default-off lifespan assembly, and synthetic `TODO N18` proving suites under `backend/tests/telemetry_admin/`). Excludes hardware access, Stage 3B enablement, Linear edits, or `DOE-91` implementation (`UD-01` **NiceGUI AND Lichtblick**; `UD-02` `DOE-92` live/physical/concession scope preserved intact).


---

## 2026-12-10T01:27:48-06:00 — Response to Cycle 004 — DOE-90 Phase A replacement implementation and software verification

**Author disposition: implementation submitted for independent Cycle 005 review;
F01–F05 addressed by the implementer, F06 partially addressed. Performance
acceptance remains open. This is not independent acceptance or DOE-91 closeout.**

### Transition, approval and protected baseline

Codex replaced Antigravity as IMPLEMENTER, resumed the unfinished modules/tests,
and retained the existing separate Codex Reviewer/Coordinator and human relay.
Read the human-relayed-feature-review-alpha skill and handoffs, required repository
context, packet, Cycle 004 at **2026-12-09T23:29:48-06:00**, approval entry at
**2026-12-09T23:52:25-06:00**, and predecessor producer/capture/privacy/analytics
contracts. Earlier design-only approval-absence statements are historical.

Existing authorization is the user's **2026-12-09T23:48:51-06:00** prompt:
“Yes proceed with DOE 90 phase a software only implementation. But before that add
all unerased files and create a multiline commit for your committed files. Then
push to origin before proceeding”. The attachment repeated that authorization.
Implementation approval was not requested again. Arrival HEAD and live origin
matched **b62a3e5cfda1f9225b960993f86a977742255183** on
`DOE-89/implement_full_telemetry_capture_and_open_derived_analytics`; the completed
checkpoint was not repeated. Subsequent changes remain uncommitted; no checkout,
reset, commit, push or Linear operation was performed.

Initial read-only `GET http://127.0.0.1:8000/api/sessions/current` returned `null`
before backend edits. No active recording was stopped and no production service
was manually restarted for testing. Tests used explicit synthetic adapters and
disposable `MUSEBOARD_DB` **and** `MUSEBOARD_RECORDINGS_ROOT` under
`/tmp/museboard-doe90.Y6UxTM/`, pytest temporary directories and benchmark worker
TemporaryDirectories. Browser servers were the isolated Playwright-owned servers.
No personal recording was inspected/replayed, no hardware accessed, no Stage 3B
flag enabled and no DOE-91 implementation undertaken. TODO N18 fixture comments
and all false physical-validation flags remain intact.

Reviewer history is untouched: `REVIEW-FEEDBACK.md` SHA-256 remains
`b471586df9daacf12bc83e7bd415390f6d7556d60cc54f06b0bd903c9dfde2ff`.
The predecessor producer document remains
`5e1ee634307a5afc5a0038a33227f7f89f7b5c83b66fd4f88d2e4b4785c72da4`;
producer, capture, analytics, legacy CSV/marker/v1-review and frontend source
files were not changed.

### Actual changed files (21)

- `backend/app.py`: default-off observer/lifespan assembly before visualization's
  early return; register/start maintenance, unregister/close at teardown.
- `backend/telemetry_admin/__init__.py`, `contracts.py`, `ring.py`, `lifecycle.py`,
  `hub.py`: resumed and corrected the existing implementation; public DTOs/errors,
  fixed retention/counters, fair pull cursors, lifecycle/freshness and raw privacy.
- `backend/tests/telemetry_admin/_fixtures.py`,
  `test_hub_budget_and_admission.py`, `test_hub_subscriptions.py`,
  `test_hub_lifecycle_and_freshness.py`, `test_hub_privacy_and_integration.py`,
  `test_hub_service_load.py`, `test_hub_regressions.py`, `benchmark.py`,
  `benchmark_report.py`: synthetic proving plus explicit full-duration measurements
  and a nonzero gate evaluator. Short bursts remain clearly labeled smoke tests.
- `docs/CAPABILITY-MAP.md`, `docs/TELEMETRY-HUB.md`, and this packet's
  `README.md`, `PLAN.md`, `HUB-CONTRACT.md`, `IMPLEMENTER-RESPONSES.md`: actual
  implementation status, approval provenance, verification, run/disable/removal
  instructions and open gates. These are pending-review implementation docs,
  not independent closeout or a Linear status change.

### Response by finding ID

| ID | Author disposition | Implementation and proving evidence |
| --- | --- | --- |
| F01 | addressed | Fixed ring families and 75 scalar counters; charged capacities remain 14,155,776 + 1,048,576 = **15,204,352 B <= 16 MiB**. Tuple-backed immutable mapping projections; fixed seven-stream tables and <=4 derived version keys (including capture churn). Reject oversized vectors, strings and topic containers before proportional copying/encoding; wire-valid 95,000-character SDK string and generator/duplicate-heavy topics rejected. Foreign-thread calls raise immediately with no hub-owned scheduling bridge. Admission does not fan out to subscribers, run DSP, dump JSON or do I/O. |
| F02 | addressed | Preserved frozen-origin canonical RR, fitting siblings, finite all-blocked/empty exits and peek cursor/rotation/epoch idempotence. Actual hub tests cover 140 combinations of topic count/start/record limit, FIFO, repeated distributions, subsets, 1-based reset/wrap and no double overrun. Raw epochs reconcile only on raw pulls; caught-up/stalled readers, capture changes, empty purges and 135-into-128 new-epoch wrap remain distinct from intentional privacy purge. Lease/capacity and real maintenance expiry checks pass. |
| F03 | addressed | Accepted event source clocks drive freshness and envelopes, preserving numeric 0.0; later state merges cannot overwrite newer timestamps. Capture attribution remains unproven session scope; capture-aligned derived DTOs explicitly identify their membership. Reject late old-run state as well as old events/snapshots; metadata stays bounded. Real AcquisitionService test holds synthetic capture finalization open after ErrorEvent and observes failed_pending_end / failed_unconfirmed_cause / unknown_finalizing. Silent EOF/timeout still has no invented early callback. |
| F04 | addressed | Default-off assembly remains independent of visualization. All **16 startup flag combinations** use explicit synthetic adapters and disposable storage, with unregister/task/ring teardown assertions. Privileged raw delivery remains capture/generation/lifecycle gated. Error/disconnect/end purges clear every raw slot, reset retained bounds and latch the run against delayed rearm. Safe error classification retains no upstream free text; synthetic sentinel is absent from output/logs. |
| F05 | addressed | All 15 NativeEvent variants, derived and state inputs mapped; all **20 metadata names and values** compared with producer metadata. Preserve EEG legacy source/units/rate fallbacks, optics units, IMU dual units, neutral DRL/REF states and callback-supplied connection clock. Recursively check returned DTO trees for mutable dict/list/set storage and mutate source fields after admission. No visualization/NiceGUI/Lichtblick/MCAP/rosbag imports in the hub family; existing capture/export/review suites pass. |
| F06 | partially_addressed | Full 5 s warmup + 3 x 30 s measurements, all trial distributions, paired real-service capture checks, separate tracing/RSS passes, ten churn/run-switch cycles and shutdown measurements executed. Numerical callback, memory and shutdown comparisons pass, but **three Flood parity comparisons fail and seven rate qualifications remain inconclusive**. The gate evaluator exits **1**, not a software-performance pass. Details below; thresholds unchanged. |

These are implementer claims responding to the resolved Cycle 004 design; only
the independent reviewer may resolve implementation findings or accept a slice.

### Portable verification and failures retained

All final npm commands used **Node v24.21.0**. No dependencies, lockfiles,
coverage thresholds or existing check configuration were changed.

| Command / receipt under `.artifacts/doe90/` | Actual result |
| --- | --- |
| `uv run pytest backend/tests/telemetry_admin --no-cov` (`focused-complete.log`) | **54 passed**, exit 0, before adding the 16 startup combinations; final full suite includes all 70 hub cases. |
| `npm run check:all` (`check-all-release.log`, `.exit`) | **exit 0**: Ruff format/lint, Pyright **0 errors / 0 warnings**, frontend format/lint/types; **347 Python passed / 4 physical skips**, **89.87% backend coverage**; **218 frontend tests passed**. Frontend coverage: statements 86.63%, branches 76.11%, functions 87.87%, lines 89.16%; unchanged configured gates passed. |
| `npm run build` (`build.log`, `.exit`) | **exit 0**, production frontend bundle. |
| `npm run e2e` (`e2e.log`, `.exit`) | **exit 0**, **10 browser scenarios passed** with scripted hardware and isolated DB/recordings. App wiring behavior did not change after this run; subsequent backend edits corrected hub DTO/admission contracts, with all 16 wiring combinations in the final Python run. |
| Final focused Ruff checks / static AST and docs validation | exit 0: no forbidden hub imports; exact 20 metadata fields; budget arithmetic; local links/fences/whitespace; `git diff --check`. Local receipts `static-contract.json`, `doc-validation.json`, `final-source-sha256.json`. |

The four preserved skips are N14 contact, N13 clock, N13 physical loss/reorder and
N17 power/keepalive contracts. They remain DOE-92 work and are not hardware passes.
Frontend canvas warnings and intentionally injected test failures/errors are not
hardware evidence or a new runtime acceptance claim.

Retained unsuccessful attempts and why they were rerun:

1. `initial-focused.log`: **47 passed / 1 failed** (exit 1), undefined `paused`
   in inherited short-burst memory test. `initial-ruff.log` and
   `initial-pyright.log` also record early lint/type failures in fixture and projection
   typing, including my edits. The unfinished
   work was not assumed accepted; no predecessor benchmark outcome was invented.
2. `check-all-first.log`: **328 passed / 1 failed / 4 skipped**, exit 1. The new
   recursive immutability check found my snapshot conversion was misplaced; it
   was corrected. A later broad run (`check-all-final.log`) passed **331 / 4
   physical skips**, backend coverage 88.95%, and 218 frontend tests. Both logs
   remain; the final source is covered by `check-all-release.log` above.
3. `check-all-complete.log`, `.exit`: **exit 1**, three Pyright optional-member
   errors in the newly added flag-matrix shutdown assertions. Added explicit
   type narrowing; final full rerun passed without suppression.
4. Early `full-measurements.json` / `.log` was an exploratory incomplete run,
   stopped at **exit 143** after six nominal service trials, because its service
   workload/timer omitted raw-path coverage. `service-smoke*` and
   `raw-service-smoke*` are short **smoke** diagnostics, not benchmark gates.
5. First complete `final/measurements.json` has 27 full-duration trials but the
   service timer covered only `_observe` and the tracing pass missed the tail
   sample window (`tail_growth_bytes=None`). Its `final/gate-results.json` and
   logs retain the failures. Reran **all 12 service trials** with `_observe` and
   `_observe_raw_debug` timing (`service-all-lanes/`) and **all 6 memory trials**
   with prefilled rings, <=64-callback tracing batches and an explicit end-heap
   sample (`memory-bounded/`). No old trial was silently replaced in its source
   receipt and no median-trial rule was used to discard a failure.

### Full measurement environment, sources and numerical results

OS **macOS 12.7.6 x86_64**, CPU **Intel Core i7-4770HQ @ 2.20 GHz**, Python
**3.12.12**, clock **time.perf_counter_ns**. Every selected trial uses **5 s
warmup + 30 s measurement**, **three trials per configuration**, in fresh worker
processes. Service trials pace nominal A and flood B through real
AcquisitionService + CaptureManager, with synthetic raw capture and six polling,
one stalled and one paused subscriber when enabled. Direct Profile B also tests
0/2/8 subscribers. Raw capture's cap is raised to 512 MiB **inside synthetic
worker processes only**; ordinary startup/capture defaults are unchanged.
Latency is measured without tracemalloc; memory passes trace separately.

The final selected **27 trials** are assembled, with explicit source paths, in
`.artifacts/doe90/final-evidence/measurements.json`; full min/p50/p95/p99/p99.9/max,
counts, capture digests/completeness/errors, current/peak heap, sampled tail
clocks, churn and peak process RSS are retained per trial. Selection is nine
unchanged direct trials from `final/`, twelve corrected service trials from
`service-all-lanes/`, and six corrected memory trials from `memory-bounded/`.
All 27 selected production-source hash sets match the current five hub modules
(`final-source-sha256.json`). The app integration and standard suites provide
separate evidence; no benchmark substitutes for those tests.

Commands and exits:

- `uv run python -m backend.tests.telemetry_admin.benchmark --output .artifacts/doe90/final/measurements.json` -> **0**, all 27 workers exited 0; first-generation measurement limitations retained above.
- Same command with `--service-only --output .artifacts/doe90/service-all-lanes/measurements.json` -> **0**, twelve corrected workers exited 0.
- Same command with `--memory-only --output .artifacts/doe90/memory-bounded/measurements.json` -> **0**, six corrected workers exited 0.
- `uv run python -m backend.tests.telemetry_admin.benchmark_report --input .artifacts/doe90/final-evidence/measurements.json` -> **1**: **54 comparisons pass, 3 fail, 7 inconclusive**. Exact dispositions are in `final-evidence/gate-results.json`; no gate is waived.

Direct ingest, all units below in microseconds; limits remain **p99 <=250 us**
and **p99.9 <=1,000 us**, assessed for every trial:

| Subscribers / trial (zero-based) | min | p50 | p95 | p99 | p99.9 | max | Exact scheduled input counts |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0 / 0 | 11.602 | 23.322 | 51.156 | 81.224 | 196.835 | 18127.860 | yes |
| 0 / 1 | 12.706 | 23.214 | 50.555 | 80.831 | 219.221 | 81995.326 | yes |
| 0 / 2 | 11.865 | 23.022 | 50.768 | 82.740 | 207.233 | 76948.006 | yes |
| 2 / 0 | 12.599 | 23.337 | 49.849 | 78.655 | 213.067 | 76417.169 | yes |
| 2 / 1 | 12.703 | 23.467 | 51.339 | 83.031 | 216.989 | 43031.159 | **no** |
| 2 / 2 | 12.451 | 23.288 | 50.557 | 81.316 | 198.444 | 2819.731 | yes |
| 8 / 0 | 12.774 | 23.121 | 49.668 | 79.378 | 202.970 | 59073.195 | yes |
| 8 / 1 | 12.916 | 22.986 | 51.338 | 85.176 | 232.464 | 9227.541 | yes |
| 8 / 2 | 12.103 | 22.854 | 49.435 | 81.107 | 203.261 | 12340.089 | yes |

All nine callback percentile comparisons meet their numerical bounds. Maxima are
retained, including **81.995 ms**; these measurements are not a hard-real-time
claim. The 2-subscriber trial 1 offered **303,838 / 303,840** scheduled
discontinuities before its wall cutoff, so its exact-rate qualification remains
**inconclusive**, despite passing latency percentiles. These are callbacks never
offered by the synthetic driver, not an inferred hub/physical packet-loss count.

Service comparison uses all main and raw callback timings. Primary counts below
are **four-channel EEG frames/events**, not BLE notifications or channel-value
counts. The SHA-256 comparison covers deterministic values and nominal sample
timestamps in `samples.ndjson`, excluding nondeterministic host/capture metadata;
it is not a claim of byte-identical NDJSON files.

| Profile / trial | EEG frames baseline / enabled (target 8,960) | Value/time digest equal | Added service p99 (us; <=1,000) | Peak RSS delta (MiB; <=128) |
| --- | --- | --- | --- | --- |
| A / 0 | 8960 / 8960 | True | 137.433 | 2.746 |
| A / 1 | 8960 / 8960 | True | 141.193 | 2.898 |
| A / 2 | 8960 / 8960 | True | 153.455 | 2.551 |
| B / 0 | 2782 / 2265 | False | 57.952 | 1.180 |
| B / 1 | 2909 / 2156 | False | 88.049 | 1.402 |
| B / 2 | 2798 / 2308 | False | 44.503 | 1.812 |

All three **Nominal A** pairs match primary count, digest, sample metadata count,
stream counts, stopped status and completeness, with zero observed capture,
analytics or observer errors/drops. Each measured **23,677 main + 7,680 raw**
callbacks after warmup. Nominal service delta and RSS comparisons pass.

**Flood B does not qualify.** Its baseline already falls behind the unchanged
10,128-discontinuity/s profile (128/s nominal + 10,000/s added). Baseline/enabled
primary counts and digests differ; all three parity comparisons therefore fail.
All six B schedules are rate-inconclusive: baseline lag **23.64–24.13 s** and
enabled lag **25.99–26.58 s** within the 35-second run. Observed final captures
remain stopped with no incomplete streams, and observed analytics/observer
error/drop counters are zero for events actually offered. Each side also timed
30,720 raw callbacks. Underloaded callback deltas do **not** establish valid
10k/s service impact or an absence of losses at the required rate.

Read-only inspection identified per-event async consumption plus the existing
capture dedup/enqueue/writer path as profiling boundaries; it did not isolate a
single cause. No producer/capture fix or threshold reduction was made. Next
software check: independently profile synthetic generation, existing service
consumption and capture throughput, then obtain a valid unchanged-rate baseline
before repeating paired parity. Any producer/capture remediation remains outside
this DOE-90 handoff and requires the appropriate DOE-92/authorized scope.

Memory uses fresh-process baseline comparisons, tracemalloc current versus peak,
and peak process RSS (`ru_maxrss`, macOS bytes). Corrected tracing trials prefill
all rings before paced warmup, sample throughout bounded batches and conservatively
measure a tail spanning about **11 seconds**, at/before the final 10-second
boundary through the actual end heap. Trace overhead prevents a full source-rate
claim; the saturated retention measurement is separate from callback timing.

| Trial | Retained heap delta vs off (MiB; <=64) | Peak RSS delta vs off (MiB; <=128) | Tail growth (KiB; <=1,024) | Tail span (s) | Enabled current / peak traced heap (MiB) |
| --- | --- | --- | --- | --- | --- |
| 0 | 2.900 | 24.211 | 64.580 | 11.001 | 7.892 / 7.944 |
| 1 | 2.900 | 24.379 | 59.383 | 10.997 | 7.895 / 7.945 |
| 2 | 2.901 | 24.543 | 62.865 | 10.999 | 7.893 / 7.946 |

All ten subscribe/unsubscribe and run-switch churn cycles in each enabled memory
trial plateaued or declined in retained hub allocations after fixed-history
priming. The benchmark's results-list allocation is excluded from that churn
accounting. Actual per-cycle values and complete tail samples remain in receipts.
Poll checks enforce <=128 returned records / <=256 KiB charged records; maintenance
has <=8 handles and <=4 derived keys, no ring scanning for expiry/freshness.
The maximum measured unregister/close or direct close across selected enabled
trials was **0.004943456 s <=1 s**. These are synthetic software observations.

### Remaining gates and return to independent review

- [x] Approved Phase A implementation, provenance/run/disable docs and portable
  verification recorded; working changes left reviewable and uncommitted.
- [ ] **F06 complete performance qualification:** three Flood parity failures,
  six invalid Flood schedules and the exact-count direct cutoff remain open.
  No numerical gate or rate requirement was weakened to manufacture a pass.
- [ ] **Independent Cycle 005 implementation verification/acceptance.** Reviewer
  should inspect actual diffs, regression cases, measurement methods and receipts;
  author passing subchecks are not independent acceptance.
- [ ] Authorized closeout, including any later Linear update; no closeout done here.
- [ ] DOE-91 kickoff only after DOE-90 acceptance and authorized closeout.

**UD-01 remains BOTH NiceGUI AND Lichtblick in DOE-91. UD-02 remains DOE-92's
live MS-03/firmware CONTROL/0x88/0x53, Stage 3B, N13/N14/N17, counter-stride and
finalization work.** No new user feature decision or implementation approval is
needed for the already approved Phase A slice. Protected hardware, private
recordings, producer/capture contracts and reviewer history stay outside this
implementer's mutation scope. Next actor: existing independent reviewer, Cycle 005.


## 2026-12-10T02:42:06-06:00 — Response to Cycle 005 — DOE-90 Phase A source projection correction and remaining load gates

Role: replacement implementer, responding to reviewer **Cycle 005**,
`2026-12-10T01:47:02-06:00`. This is author evidence and a request for independent
Cycle 006 verification, not reviewer closure or DOE-90 acceptance.

### Authority and preservation

Read the human-relayed-feature-review-alpha skill and handoff reference, repo
instructions/required docs, current packet/contract, Cycle 005 and my preceding
Cycle 004 response. Existing approval at 2026-12-09T23:48:51-06:00 covers these
Phase A software corrections; no new approval was requested. HEAD remains
`83596cc4629c64ace5816552db2f70bfaa9f9af4`; both it and implementation commit
`f46d3ee2de63f28d7038051cc171899a3eb02d7d` are preserved. No commit/push,
reset/amend, hardware/private replay, Stage 3B, production-service operation,
producer/capture repair, Linear mutation or DOE-91 implementation was performed.
The reviewer-owned file was already dirty on arrival and retains SHA-256
`4dbc0080b3e817f0b8f5ef996eb681c8bfd25a3998d25e937596eb888bfbcf7c`.

All exercised acquisition paths are explicit synthetic adapters. Commands used
Node **24.21.0** (`/Users/joshc/.nvm/versions/node/v24.21.0/bin` first in PATH)
and uv Python **3.12.12**. Suite commands had disposable `MUSEBOARD_DB` and
`MUSEBOARD_RECORDINGS_ROOT` under `/tmp/museboard-doe90-cycle005.eDJent`;
benchmark workers additionally allocate their own TemporaryDirectory and both
storage variables. Side effects were inspected before checks. No real recording
was read or copied. Initial read-only port-8000 current-session probe was
unreachable (curl exit 7); a subsequent probe returned JSON null (exit 0).
No production process was started, restarted, stopped or reconfigured by these
commands. The isolated browser servers own ports 8001/5174 and cleanly stopped.

### Per-ID author dispositions

| ID | Disposition | Evidence / remaining obligation |
| --- | --- | --- |
| F01 | addressed, preserved from reviewed cases | Fixed bounds, immutable ownership and loop-thread behavior are unchanged. All focused tests pass; numerical load qualification stays under F06. |
| F02 | addressed, preserved from reviewed cases | Existing subscription/fairness/epoch cases pass; no scheduler/cursor code changed. |
| F03 | addressed, preserved from reviewed cases | Callback freshness/error/end cases pass; F05 only separates source from read-time derived freshness. |
| F04 | addressed, preserved from reviewed cases | Default-off/privacy/raw gates and assembly cases pass; flags are not promoted. |
| F05 | addressed, pending independent verification | Every derived source field is reconstructable and value-equal, including versions, 20/240 limits and mapping identity; clock-only decay/end changes only effective fields. |
| F06 | partially_addressed; numerical qualification remains blocked | Valid schemas, provenance, deterministic finite input and explicit work accounting corrected. Fresh measurements below do not replace missing full-rate Flood service pairs. Browser failures preserved and investigated without changing visualization. |

Only the reviewer resolves findings. No DOE-90 acceptance is claimed.

### F05 changes and source audit

`backend/telemetry_admin/contracts.py` now retains source `schema_version=1`,
`contract_version=1.0.0`, `freshness`, `stale_for_sec`,
`baseline_windows_required=20` and `baseline_window_cap=240` by their exact
source names. `hub_contract_version` identifies the separate hub contract;
`effective_freshness` / `effective_stale_for_sec` are explicitly hub-derived.
Source channel/contact mapping keys can differ from nested channel labels;
`channel_keys` / `contact_keys` preserve those keys beside immutable value tuples.
Other source maps remain reversible tuples; artifacts retain their original keys
in each item name. Existing raw envelope wire/producer/hub version aliases remain
explicitly documented in HUB-CONTRACT §1.3; no source version is inferred from a
consumer version.

The new `test_hub_source_projection.py` enumerates every current producer
`model_fields` entry, reconstructs nested source maps and compares the whole
result with `source.model_dump()`. It deliberately uses distinct mapping aliases,
then mutates the producer map to verify ownership. The second regression advances
only the clock (10→13 seconds), then ends the session, checking that source values
survive while effective freshness becomes stale/ended. No producer schema or
physical-validation contract changed. Charged source bytes already include source
mapping keys; the extra effective fields/version are charged before copying.
The same 64 KiB derived-slot and 16 MiB total limits remain enforced.

`backend/telemetry_admin/lifecycle.py` updates only effective fields at read time.
HUB-CONTRACT and `docs/TELEMETRY-HUB.md` describe the names and removal boundary.
Packet README/PLAN and `docs/CAPABILITY-MAP.md` now identify Cycle 005 corrections,
Cycle 006 review and the still-open load qualification; historical logs are intact.

### F06 harness correction and capacity isolation

Changed `_fixtures.py`, `benchmark.py`, `benchmark_report.py`; added
`benchmark_accounting.py`, `capacity_probe.py`, `test_benchmark_sources.py`.
Optics factories construct matching 0x34/0x35/0x36 layouts (4/8/16 channels),
values and packet subpacket tags. Each worker revalidates every exercised
odd/even native/raw factory, both derived scopes and producer session state before
any measurements. No invalid `.model_copy(source_tag=...)` layout remains.

Version-2 receipts pin all five hub modules, all telemetry test/harness/fixture
Python files and seven unchanged producer/capture/analytics modules. The latter
match HEAD exactly (`baseline-head-audit.json`). Hashes are captured before the
worker measures. Schedule/value fingerprints exclude host clocks and capture
UUIDs; expected, emitted and persisted primary timestamps/values use matching
SHA-256 input/output digests. Rate accounting separately reports scheduled,
emitted, emitted by deadline, emitted during the measurement window, hub-admitted,
service-processed, processed by deadline and persisted counts. Ring prefill is
reported separately from paced admission; paced counts are captured before the
later churn exercise. An initial measurement attempt was deliberately stopped
after this audit found churn being included in admission counters. Its six
Nominal rows, completed direct row, partial worker state (controller terminated deliberately, exit 143) and executed harness
snapshot remain in `initial-measurement-attempt`; they are not selected evidence.
That first attempt also overlapped the end of Pyright, another reason to exclude
it. Selected timed workers run serially without concurrent suite/check processes. Every non-traced finite input drains
fully after the fixed window if late. Traced runs explicitly report unfinished
counts. Neither late completion nor drained parity qualifies a missed rate gate.
The evaluator still demands all **27** required configurations, three trials,
5-second warmup/30-second measurement and unchanged numerical thresholds.

Historical `.artifacts/doe90/final-evidence` was not overwritten. The original
HEAD evaluator, copied to `.artifacts/doe90-cycle005/legacy-evaluation`, reproduces
**54 pass / 3 fail / 7 inconclusive, exit 1** against its original selected
receipt. Reviewer artifacts remain at
`/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-doe90-cycle005-po8_j1o4/`;
the preexisting root browser results were copied into this turn's artifact folder
before the new run. These old invalid-fixture rows are not reused to qualify gates.

Capacity command (exit 0):
`uv run python -m backend.tests.telemetry_admin.capacity_probe --output .artifacts/doe90-cycle005/capacity-final.json`.
This receipt explicitly says `qualification=false`. For the same six seconds of
finite Flood input (64,736 main records, plus setup where noted):

| Diagnostic boundary | Elapsed / throughput | Interpretation |
| --- | --- | --- |
| Factories only | 0.824 s / 78,608 events/s | Model creation alone sustains the planned 10,789.2 main events/s. |
| Adapter + per-event future/shield | 8.533 s / 7,587 events/s | The coupled synthetic adapter/accounting/task boundary already misses the schedule without the real service or hub. |
| Prebuilt async-for | 0.016 s / 4,064,342 events/s | Models are built outside timing; iterator-only upper bound, not a qualifying workload. |
| Prebuilt future/shield | 5.270 s / 12,284 events/s | Per-event task scheduling is substantial; this simplified prebuilt case alone exceeds the target. |
| Unchanged real service, no capture, extended off | 10.926 s / 5,925 events/s | Hub disabled, no raw lane or capture; still below target. |
| Unchanged real service, no capture, extended on | 11.383 s / 5,687 events/s | Hub disabled; analytics adds cost but does not explain all shortfall. |
| Real capture + raw + analytics, hub disabled, paced | 16.634 s / 3,892 main events/s | Six-source-second plan fully drains; only 502/1,536 EEG and 19,850/60,768 diagnostics emitted by deadline. |

The last case emits/processes/persists all 1,536 EEG, 60,768 discontinuities and
6,144 raw records after drain. Its primary digest is
`b8a0839e7b32dca4c7dbda5db10beb08d8a5ed629d7de1987952265c94b17c26`, matching
expected/emitted/persisted values, with stopped capture and no incomplete marker.
This diagnoses a coupled harness/task-scheduling/baseline capacity blocker, not
proof of hub-caused corruption or a pure factory-speed failure. Factory-only and
prebuilt-iterator speed must not be advertised as baseline capacity. The real
service adds cost even after the harness boundary is over budget. Resolving that
boundary would require separate harness design verification and potentially
producer/capture work outside DOE-90; neither was repaired here. Repeating all six
known-under-rate full Flood service trials would not supply qualifying evidence.
They remain required and unfulfilled; no lower rate or threshold is substituted.

### Fresh corrected measurements (selected receipt, not full qualification)

The following commands each completed all requested workers, exit 0. All selected
rows use the final frozen harness and production hashes; an end-of-run audit
confirmed every hash against the current files. The wrapper is retained as
`.artifacts/doe90-cycle005/run-selected.py`.

- `uv run python -m backend.tests.telemetry_admin.benchmark --service-only --service-profile A --output .artifacts/doe90-cycle005/corrected-measurements/nominal.json`: six full Nominal service trials.
- `uv run python -m backend.tests.telemetry_admin.benchmark --direct-only --output .artifacts/doe90-cycle005/corrected-measurements/direct.json`: nine full direct Flood trials (0/2/8 readers).
- `uv run python -m backend.tests.telemetry_admin.benchmark --memory-only --output .artifacts/doe90-cycle005/corrected-measurements/memory.json`: six full traced memory trials, disabled/enabled.
- `uv run python -m backend.tests.telemetry_admin.benchmark --worker service --profile B --enabled 0 --seconds 1 --output .artifacts/doe90-cycle005/corrected-measurements/flood-diagnostic-0.json`, repeated with enabled 1 and suffix 1: two short diagnostic rows, both exit 0, deliberately excluded from the selected qualification receipt.
- `uv run python -m backend.tests.telemetry_admin.capacity_probe --output .artifacts/doe90-cycle005/capacity-selected.json`: exit 0, current-source corroborating capacity isolation, explicitly nonqualifying.
- `uv run python -m backend.tests.telemetry_admin.benchmark_report --input .artifacts/doe90-cycle005/corrected-measurements/measurements.json`: **exit 1**, **45 pass / 0 fail / 13 inconclusive**. Gate results and evaluation log/exit are beside the receipt.

| Evidence slice | Result and limitation |
| --- | --- |
| Nominal, three disabled/enabled pairs | All scheduled input emitted/processed by deadline, all persisted counts and expected/emitted/persisted primary digests match; parity true in all pairs. Added service p99: 130.101 / 134.166 / 122.049 µs, below unchanged 1 ms gate. |
| Direct Flood, three trials per 0/2/8 readers | p99 76.624–81.219 µs; p99.9 189.740–232.631 µs, within unchanged 250 µs / 1 ms limits. All nine fully drain and final measurement-source counts equal target counts. Eight miss the exact deadline by 1–3 discontinuities out of 354,480; only two-reader trial 2 has no deadline shortfall. No rate waiver or silent discard. |
| Traced memory, three pairs | Retained heap deltas 3,155,616 / 3,163,666 / 3,163,201 B; RSS deltas 22,671,360 / 27,680,768 / 23,183,360 B. Enabled tail growth 104,376 / 110,700 / 109,510 B. All within unchanged bounds; no monotonic churn growth. Tracing leaves substantial explicit unfinished input, so these are retention comparisons, not traced full-rate certification. |
| Teardown | All enabled selected closes below 1 s (largest 0.004835 s). |
| Required full Flood service | Six 35-second source-plan workers absent/blocked, never replaced by short rows. The evaluator records matrix-count/dimension and three missing-pair inconclusives. |

The 13 inconclusives are eight direct exact-deadline misses, expected-27/found-21,
missing trial dimensions and three missing full Flood service pairs. **Zero failed
comparisons does not mean overall pass.** The missing rows and timing misses keep
the process nonzero and F06 open.

The corrected short Flood pair uses identical finite planned inputs, with every
scheduled item emitted, processed and persisted after drain. Both have the same
stimulus and expected/emitted/persisted primary digests. Disabled delivers only
488/1,536 EEG and 19,274/60,768 discontinuities by deadline; enabled delivers
384/1,536 and 15,173/60,768. Elapsed drain times are 17.308 / 20.906 s for six
source seconds. Enabled native admission counts equal the full schedule; its
separate derived count is 68. All 6,144 raw records also persist. Captures stop
without incomplete markers. This supports equal-input eventual parity, **not**
full-rate service parity or acceptance.

The final-hash capacity probe corroborates the earlier preserved diagnostic:
factory-only 80,975 events/s; adapter + future/shield 7,409/s; prebuilt async-for
4,012,353/s; prebuilt future/shield 12,348/s; unchanged no-capture service 5,983/s
(extended off) and 5,674/s (on); capture/raw/analytics baseline 3,842 main events/s.
This still isolates the combined harness/scheduling/baseline limitation. It does
not establish a pure producer-only capacity limit or authorize its remediation.

### Checks, failed attempts and browser causality limits

Evidence is under `.artifacts/doe90-cycle005/` (ignored local synthetic artifacts).

| Command / check | Actual result |
| --- | --- |
| New source regressions before correction | `f05-red.log`, exit 1, two expected failures. |
| Focused source/fixture checks after correction | `focused-source.log`, exit 0, five passed. |
| `uv run pytest backend/tests/telemetry_admin --no-cov -vv` | Initial `focused-all.log`: exit 0, **76 passed**. Final frozen-harness `focused-final.log/.exit`: exit 0, **76 passed in 14.08 s**, disposable root `/tmp/museboard-doe90-final.ihDxPp`. |
| Initial Pyright | `pyright-first.log`, exit 1, nine attribute errors in new preflight. Replaced dynamic hasattr branch with explicit event-type narrowing; no suppressions. |
| Corrected Pyright | `pyright-next.log`, `pyright-final.log` and final `pyright-final-accounting.log/.exit`, exit 0, zero errors/warnings. |
| `uv run ruff format --check backend/telemetry_admin backend/tests/telemetry_admin` and `uv run ruff check backend/telemetry_admin backend/tests/telemetry_admin` | Early formatting/import/line-length errors preserved in logs; final `format-final` / `lint-final` logs and exits both 0. |
| `npm run check:all` | `check-all.log/.exit`, **exit 0**, **353 Python passed / 4 physical skips**, **89.88% Python coverage**, **48 frontend files / 218 tests passed**. |
| `npm run build` | `build.log/.exit`, exit 0. |
| `npm run e2e -- --output=.artifacts/doe90-cycle005/e2e-results` | `e2e.log/.exit`, **exit 0, original full 10/10 passed**, hub explicitly disabled; no assertion/skip changes. Deliberate PaneFaultProbe error is expected. |
| Original Phase 5 test with extra read-only HUD instrumentation | `browser-probe.log/.exit`, exit 0, 1 passed; instrumentation can change timing, so not independent proof of failure removal. Playwright discarded passing-test attachments; no retained HUD timeline is claimed. |
| Isolated real renderer reset probe | First run exit 1 because diagnostic cleanup guessed nonexistent `unmount`; preserved source/log/results. Corrected cleanup to actual `dispose`, rerun **exit 0, 1 passed**. |

Final type command: `PATH=/Users/joshc/.nvm/versions/node/v24.21.0/bin:$PATH ./node_modules/.bin/pyright`, exit 0 (`pyright-final-accounting.log/.exit`). Browser diagnostics used `npx playwright test --config=.artifacts/doe90-cycle005/browser-probe/playwright.config.ts` with the respective `phase5-probe.spec.ts` or `renderer-reset.spec.ts` filename; original full-suite evidence remains separate.

Full check:all/build/browser checks ran after application corrections. Final CLI
selection/accounting-evaluator-only refinements were subsequently checked by
scoped format/lint/Pyright; no application code changed after the full suites.

Reviewer failures were both hub-disabled and reached `beforeFrames=0` at the
unchanged `visualization-phase5.spec.ts:234`. Source inspection finds
`spectrogram.ts` reset clears raw columns/frame count but retains slotState and
lastStatus. Pane binding calls that reset on source/projection changes. The
isolated probe mounts the real renderer, ingests one valid PSD frame, renders,
resets and renders again. `browser-reset-observation.json` records:

- Before: `State: ready/valid · Columns: 1 · Frames: 1`.
- After: `State: ready/valid · Columns: 0 · Frames: 0`.

Therefore the existing readiness predicate can observe ready/valid with zero
frames immediately after reset. This is a demonstrated renderer/test readiness
race boundary independent of the hub; the exact reset/timing that caused either
reviewer full-suite failure is **not proven** by this probe. This author full run
passes without repairs, but that does not erase two independent failures or
prove deterministic browser reliability. `browser-provenance.json` pins diagnostic sources/configuration and confirms
renderer, original test and Playwright configuration match HEAD. Visualization
code and original test assertions remain byte-unchanged from HEAD. Any renderer/readiness repair remains
outside this DOE-90 handoff; independent original-suite recheck is still requested.

### Remaining gates and next actor

Independent Cycle 006 must verify F05, preserved F01–F04, corrected fixture/data
accounting and exact evidence provenance. F06 full-rate Flood disabled/enabled
service qualification, direct exact-deadline shortfalls and all required
configurations remain open. Traced retention comparisons do not prove traced
full-rate delivery. The baseline
capacity limitation must be resolved under an appropriate separately reviewed
scope before claiming those measurements. Browser reliability needs independent
recheck with preserved failures; no requirement is waived. No physical evidence
is added.

UD-01: DOE-91 delivers **both NiceGUI AND Lichtblick**. UD-02: DOE-92 retains all
live MS-03/firmware CONTROL/0x88/0x53, physical/concession, Stage 3B,
N13/N14/N17, counter-stride and finalization obligations; unvalidated flags remain
intact. DOE-90 acceptance and authorized closeout must precede DOE-91. The next
actor is the independent reviewer, not an implementer starting the next phase.
