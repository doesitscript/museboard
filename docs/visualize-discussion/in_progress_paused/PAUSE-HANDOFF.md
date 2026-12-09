# MuseBoard Visualization Workspace — Pause & Pickup Handoff (Cycle 028 → Cycle 029)

**Paused At:** `2026-12-09T06:28:45-06:00`  
**Branch:** `DOE-87/phase_5_f33_and_phase_6_live_acceptance` (pushed & merged into `main`)  
**Workspace:** `/Users/joshc/develop/museboard`  
**Unread Codex Prompt:** [`prompt_anti-gravity__kodex_unread.md`](./prompt_anti-gravity__kodex_unread.md)

---

## 1. Where We Got To (Current State)

| Area / ID | Current Status | Summary |
| :--- | :--- | :--- |
| **Design (`F01–F10`)** | **Accepted** | Engine-independent contracts, binding `UD-01a` (read-only stock Butterchurn disclosure) & `UD-02` (per-pane multi-source timing/traceability). |
| **Phases 0–4 (`F11–F25`)** | **Accepted** (Cycles 008, 012, 021) | Runtime smoke & GPU budget (`maxResidentWebGLContexts = 6`), backend leases/replay/Welch/experiments, frontend workspace + plugins `01–05` (lazy Butterchurn split, HUD preset persistence, WebGL context release, multi-slot UD-02 clocks). |
| **Phase 5 (`F26–F32`, `C25-B`, `C26-B`)** | **Resolved** (Cycles 023–028) | Bounded DSP state, streaming 64s/finite-EOF/empty-EOF/gap-safe selected-range baseline caching, clock/sample-rate propagation, FIFO terminal delivery, Dual Delta channels/renderer/settings, isolated DB/recordings, Spectrogram monotonic `Frames:` counter & capacity proof, honest checkpoints. |
| **Phase 5 (`C27-A`, `C27-B` single-pane)** | **Verified** (Cycle 028) | Explicit user overrides separated from first-branch display defaults; same-capture disjoint/overlap/offset rules preserved across orders & forms; explicit `2.5` and `0` offsets propagate through planning, `syncPaneBindings`, and single-pane detached Save/Reopen. |
| **Phase 5 — `F33` (`C28-C`)** | **Remediated (author-verified; awaiting Codex Cycle 029)** | Fixed false `"sample_clock_discontinuity"` flushes in `backend/visualization/transforms/delta.py` (`_detect_pair_discontinuity`) and `delta_baseline.py` (`StreamingWelchMeanAccumulator.push`) that previously compared host wall-clock arrival `elapsed_sec` against `1/256 Hz ± 10 ms`. Now aligned with `event_bus.py` (`timestamp_us` + `+1` sequence for sample clock; `> 1.0 s` on `elapsed_sec` for host arrival gap). Added `test_c28c_host_arrival_jitter_stays_valid_while_real_gaps_still_flush` and obtained a fresh sequential `10/10` full E2E pass. |
| **Phase 5 — `F34` (`C28-A`, `C28-B`)** | **Remediated (author-verified; awaiting Codex Cycle 029)** | Fixed multi-pane detached Save/Reopen aliasing and experiment-wide lineage leakage in `frontend/src/visualization/experiment-snapshot-helpers.ts`, `experiment-serializer-helpers.ts`, and `pane-clock-types.ts`. Imported sources key by canonical effective `(captureId, start, end, loop, speed, groupId, memberOffsetSec)`; transforms deduplicate by canonical `(transformId, transformVersion, params, sorted remapped inputRefs)` instead of local `src-1`/`tx-1`; `pruneGraphToTarget()` and `walkGraphSnapshot()` scope recovery/lineage strictly to the selected target's reachable DAG. Added `experiment-detached-multipane.test.ts`; Cycle 028 `probe-detached-multipane.cjs` passes all 4 cases cleanly. |
| **Phase 5 Overall** | **Not Yet Accepted** | Portable software acceptance is held pending independent **Codex Cycle 029** verification of `F33` and `F34`. |
| **Phase 6 Live Hardware Trial** | **`partially_verified` / Pending `[ ]`** | Original 4-pane active-WebGL2 live MS-03 acceptance (`01 None Raw + 02 Butterchurn [active WebGL2] + 04 Spectrogram + 05 Welch PSD & 5-Band` + switching/eviction/closing continuity) remains unchecked `[ ]`. Honest `2026-12-01` partial trial (`49.80 s`, `12,680` samples, WebGL2 unavailable in that browser session, later failed run) remains recorded. |
| **Open Hardware Gates (`N13`, `N14`, `N17`)** | **Pending** | Reference timing/packet loss/scaling (`N13`), electrode contact quality (`N14`), and sustained connection/keepalive (`N17`) remain open in `docs/VALIDATION-GATES.md`. |

---

## 2. Author-Side Verification Snapshot at Pause (`2026-12-09T06:24:24-06:00`)

Environment: **Node `v24.21.0`**, **Python `3.12.12`**, `UV_NO_SYNC=1 UV_OFFLINE=1` (isolated DB & capture roots; zero hardware access).

- **`npm run check:all`:** **PASS (exit `0`)**
  - `ruff format --check` (`102` files), `ruff check`, `pyright` (`0` errors / `0` warnings).
  - `prettier --check`, `eslint` (`0` errors / `0` warnings), `tsc` (`0` errors).
  - Python: **`217` passed, `4` skipped** (`34.89s`), `0` warnings, **`89%` coverage** (`6,467` stmts, `692` missed).
  - Frontend: **`48` test files, `218` tests passed**, **`86.63%` Stmts / `76.11%` Branch / `87.87%` Funcs / `89.16%` Lines**.
- **`npm run build`:** **PASS (`498ms`)** — lazy chunks (`dual-delta`, `butterchurn`, `butterchurnPresets.min`) preserved; pre-existing >500 kB chunk warning unchanged.
- **Focused Phase 5 Python regressions:** **`19/19` passed** (`3.99s`).
- **Focused Phase 5 & F34 Frontend regressions:** **`8` files / `21` passed** (`3.17s`).
- **Current Cycle 027/028 Probes:**
  - `probe-service-numerics.py`: **PASS** (`maxAbsolutePsdError: 7.105427357601002e-15`).
  - `probe-clock-and-owned.cjs`: **PASS** (`exit 0`).
  - `probe-detached-multipane.cjs`: **PASS** (`exit 0`, all 4 cases clean).
- **Fresh Full Sequential `npm run e2e`:** **`10/10` passed (`1.3m`)** (host load `12.06 -> 8.76`; test 8 Phase 5 `15.1s`, test 9 `9.0s`, test 10 Butterchurn/C2-H `33.7s`; `0` unexpected browser/page errors, `1` expected injected `PaneFaultProbe` fault, `0` `write EPIPE`, `0` `read ECONNRESET`, `0` Python tracebacks).

---

## 3. All Pending Items (Exact Resume Order)

1. **Independent Codex Cycle 029 Verification (Next Immediate Step):**
   - Open **Codex** (not Antigravity) and paste the contents of [`prompt_anti-gravity__kodex_unread.md`](./prompt_anti-gravity__kodex_unread.md).
   - Codex will independently inspect & retest `F34` (`C28-A`/`C28-B`) and `F33` (`C28-C`), append Cycle 029 to `docs/visualize-discussion/DESIGN-REVIEW-FEEDBACK.md`, and either grant **Phase 5 portable software acceptance** or return a concrete Cycle 029 Antigravity handoff.
2. **Phase 6 Live MS-03 Hardware Acceptance (Separate User-Coordinated Window):**
   - Run the original unchecked 4-pane live criterion on a WebGL2-capable browser with the Muse MS-03 headband (`01 None Raw + 02 Butterchurn [active WebGL2] + 04 Spectrogram + 05 Welch PSD & 5-Band`, switching/eviction/closing continuity, and BLE stability check).
3. **Open Hardware Validation Gates (`docs/VALIDATION-GATES.md`):**
   - `N13` (reference timing, packet loss, scaling), `N14` (labeled electrode contact quality), and `N17` (sustained connection / keepalive).

---

## 4. Key Files & References for Pickup

- **Author response log (latest entry `2026-12-09T06:24:24-06:00`):** [`../ANTIGRAVITY-DESIGN-RESPONSES.md`](../ANTIGRAVITY-DESIGN-RESPONSES.md)
- **Codex independent review log (latest entry Cycle 028 `2026-12-09T05:31:28-06:00` — Codex-owned, never edited by Antigravity):** [`../DESIGN-REVIEW-FEEDBACK.md`](../DESIGN-REVIEW-FEEDBACK.md)
- **Plan & Master Specs:** [`../IMPLEMENTATION-PLAN.md`](../IMPLEMENTATION-PLAN.md), [`../SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md`](../SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md), [`../../STATUS.md`](../../STATUS.md)
- **Key Phase 5 / F33 / F34 Implementation Files:**
  - Backend: `backend/visualization/transforms/delta.py`, `backend/visualization/transforms/delta_baseline.py`, `backend/tests/visualization/test_c24_phase5_remediations.py`
  - Frontend: `frontend/src/visualization/experiment-snapshot-helpers.ts`, `frontend/src/visualization/experiment-serializer-helpers.ts`, `frontend/src/visualization/experiment-serializer.ts`, `frontend/src/visualization/pane-clock-types.ts`, `frontend/src/visualization/pane-clock-policy.ts`, `frontend/src/visualization/components/pane-derived-leases.ts`, `frontend/src/visualization/components/pane-derived-sync.ts`, `frontend/src/visualization/components/pane-sync.ts`, `frontend/src/visualization/components/pane-transport.ts`, `frontend/src/visualization/components/useVisualizationPane.ts`, `frontend/src/visualization/components/pane-slot-patches.ts`, `frontend/src/visualization/components/VisualizationPaneView.tsx`, `frontend/src/visualization/plugins/scientific/spectrogram.ts`
  - Regressions & E2E: `frontend/src/visualization/experiment-detached-multipane.test.ts`, `frontend/src/visualization/pane-clock-c27.test.ts`, `frontend/src/visualization/components/pane-derived-c26.test.ts`, `frontend/src/visualization/components/pane-derived-c26-nested-and-cap.test.ts`, `frontend/src/visualization/components/pane-derived-survival.test.ts`, `e2e/visualization-phase5.spec.ts`
- **Quick Re-Verification Command on Pickup:**
  ```bash
  PATH=/Users/joshc/.nvm/versions/node/v24.21.0/bin:$PATH UV_NO_SYNC=1 UV_OFFLINE=1 npm run check:all && npm run build && npm run e2e
  ```
