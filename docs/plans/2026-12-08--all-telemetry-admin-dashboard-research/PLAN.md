# All-Telemetry Admin Dashboard — Draft Architecture & Implementation Plan

**Delivery update — 2026-12-10:** Phase A / DOE-90 functional software is accepted
in independent Cycle 006 under user decision **UD-03**, which moves unfinished
load/deadline qualification to Backlog DOE-93 and existing browser readiness work
to DOE-87. DOE-92 retains physical/firmware work. See the
[DOE-90 closeout](../2026-12-09--shared-bounded-telemetry-hub/CLOSEOUT.md) and
[DOE-91 design kickoff](../2026-12-09--shared-bounded-telemetry-hub/DOE-91-KICKOFF.md).
Both Track 3 surfaces are still required. The original research/rollout text below
is a historical proposal; it is not proof of current dependency compatibility,
UI implementation, performance qualification or physical acceptance.

Status: **Track 3 selected by the user on December 9, 2026; implementation not started.**
The existing design-review and verification requirements still apply. Track
selection is settled; do not ask the user to choose again.

## Delivery tracking and selected scope

Parent: [DOE-88 — Full telemetry and Track 3 delivery](https://linear.app/doesitscript/issue/DOE-88).
Execute the three linked implementation issues in this order:

1. [DOE-89 — Telemetry capture and open derived analytics](https://linear.app/doesitscript/issue/DOE-89):
   phases 1–4 of the prerequisite telemetry plan.
2. [DOE-90 — Shared bounded telemetry hub](https://linear.app/doesitscript/issue/DOE-90):
   Phase A below; blocked by DOE-89.
3. [DOE-91 — Track 3 NiceGUI + Lichtblick](https://linear.app/doesitscript/issue/DOE-91):
   Phases B–C below and the prerequisite plan's Phase 5 display/export integration;
   blocked by DOE-90. Both surfaces are required.

These are implementation work items, not implementation evidence. Each issue
contains acceptance criteria, source references, and continuation instructions.
After completing DOE-89, provide a prompt for DOE-90; after DOE-90, provide a
prompt for DOE-91. Keep missing required hardware evidence open and explicit.
DOE-85 (LSL/LabRecorder spike) is related research, not a blocking prerequisite.

**Apply:** after completing the telemetry-pipeline prerequisites in
[2026-12-08--full-telemetry-capture-and-open-equivalents/PLAN.md](../2026-12-08--full-telemetry-capture-and-open-equivalents/PLAN.md),
attach the selected **Track 3 NiceGUI + Lichtblick hybrid** strictly as an opt-in,
non-blocking consumer of `AcquisitionService` and derived DSP snapshots.
**Verify:** portable unit/integration tests with synthetic multi-rate fixtures
(`TODO N18` covering 256 Hz EEG/Aux, 64 Hz Optics, 52 Hz IMU, 32 Hz `0x53`,
0.2 Hz Battery/`0x88`, `CONTROL` JSON, packet drops, and raw hex) confirming
zero impact on acquisition latency or existing capture/review tests, followed by
an explicitly authorized live `MS-03` check.
**Undo:** disable via feature flag (`MUSEBOARD_ENABLE_TELEMETRY_ADMIN=0`
/ `MUSEBOARD_ENABLE_FOXGLOVE_BRIDGE=0`) using the documented restart/runtime
procedure, or detach the isolated adapter module;
existing acquisition, SQLite captures, NDJSON recordings, markers, and
Visualization Workspace remain 100% unaffected.
**Change class:** reversible opt-in observability/admin UI or bridge; zero
breaking changes to existing storage or hardware-owner contracts.

---

## 1. Recorded Decision — Track 3

The user selected **Track 3: NiceGUI plus Lichtblick**. The comparison below
preserves the researched alternatives; they are not unresolved scope choices.
Read [RESEARCH.md](RESEARCH.md) for the original evaluation. Validate dependency
maintenance, supported versions, and actual client interoperability before
pinning the bridge package; the draft `foxglove-websocket` choice and line-count
estimates are provisional. Environment flags require their documented restart
or runtime handling; they do not by themselves guarantee instant disable.

| Track | Primary Surface | Pros | Tradeoffs |
| :--- | :--- | :--- | :--- |
| **Track 1 (Recommended Python-Native)** | **NiceGUI** mounted on FastAPI (`/telemetry-admin`) + optional **Marimo** for offline RE | 100% Python, zero JS build, shares FastAPI memory, full bi-directional admin controls (debug toggle, hex viewer, JSON tree, gate badges, throttled ECharts waveforms) | Adds `nicegui` Python dependency; waveform charts run at throttled 10–20 FPS (fine for admin inspection; keep Visualization Workspace for 60 FPS WebGL) |
| **Track 2 (Recommended External Product)** | **Lichtblick** (open-source Foxglove fork) via opt-in `foxglove-websocket` Python bridge | Zero UI code to write/maintain, Intel macOS ready, best-in-class multi-rate plots + 3D IMU + raw JSON/hex + state transitions + `.mcap` replay | External desktop/web app (read-only visualization; interactive MuseBoard toggles stay in main UI/API) |
| **Track 3 (Recommended Hybrid)** | **Track 1 (NiceGUI)** for live admin controls/tables/hex + **Track 2 (Lichtblick bridge)** for deep multi-rate waveform & 3D IMU debugging | Best of both worlds with minimal code (~120 LOC bridge + compact Python admin page), both gated by opt-in env flags | Two optional dependencies (`nicegui`, `foxglove-websocket`) |
| **Track 4 (First-Party Consolidation)** | New `/admin/telemetry` route inside MuseBoard's existing **React + `webgl-plot` + `dockview-react`** frontend | Zero new UI frameworks, 60 FPS native GPU waveforms, single Playwright/Vitest/lint toolchain | Higher upfront TypeScript/React implementation effort than NiceGUI or Lichtblick |

*(Optional add-on for any track: lightweight **Prometheus `/metrics` exporter + Grafana** strictly for 0.2–1 Hz operational soak metrics during `N10`/`N17` stability trials—never for raw 256 Hz waveforms.)*

---

## 2. Shared Architectural Boundary (Applies to All Tracks)

```mermaid
flowchart LR
  Acq["AcquisitionService (Single BLE Owner)"] -->|"O(1) try/except put_nowait"| Bus["Bounded TelemetryAdminHub (Ring Buffers + Latest Snapshots)"]
  Dsp["Open-Source DSP (5-Band Abs/Rel/Score, Artifacts, N13 Drops, N14 Contact)"] -->|"1-10 Hz snapshots"| Bus
  Bus -->|"Opt-in: MUSEBOARD_ENABLE_TELEMETRY_ADMIN=1"| Nice["Track 1: NiceGUI (/telemetry-admin, 10-20 FPS flush)"]
  Bus -->|"Opt-in: MUSEBOARD_ENABLE_FOXGLOVE_BRIDGE=1"| Fox["Track 2: foxglove-websocket -> Lichtblick"]
  Bus -->|"Optional 0.2-1 Hz ops only"| Prom["Prometheus /metrics -> Grafana (N10/N17 soak ops)"]
  Bus -->|"REST/WS (/api/telemetry-admin/*)"| React["Track 4: First-Party React /admin Route"]
```

### Non-Negotiable Invariants
1. **Single Bluetooth owner:** No dashboard or bridge may ever open its own Bleak/OpenMuse/LibMuse connection. Everything reads passively from `AcquisitionService` via a non-blocking callback (`put_nowait`), dropping oldest frames on overflow rather than stalling acquisition.
2. **Decoupled ingest vs. render rate:** Raw `256 Hz` EEG/Aux, `64 Hz` Optics, `52 Hz` IMU, and `32 Hz` `0x53` streams accumulate in fixed-capacity Python ring buffers (`collections.deque`); browser-based admin views flush on a fixed **10–20 FPS** timer (`50–100 ms`).
3. **Truthful gate & unavailability display:** Every admin view MUST visually distinguish:
   - **Live & Verified** streams,
   - **Unverified / Gated** metrics (`N13` timing/drop calibration, `N14` electrode contact, `N17` power-off/keepalive, `N18` synthetic vs. real boundary),
   - **`libmuse`-Only** vendor algorithms (blocked on macOS 13.5+ / full Xcode, replaced by transparent open-Python equivalents),
   - **Permanently Unavailable** items (`PRESSURE`—no sensor on `MS-03`; consumer Calmness/Bird score—proprietary app only).
4. **Local privacy & Git hygiene:** Opt-in raw BLE hex dumps (`debug_raw_ble`), `CONTROL` JSON replies, and exported `.mcap` / `.ndjson` recordings stay strictly in local ignored storage (`recordings/`, `data/`) and never enter Git, fixtures, or cloud backends.

---

## 3. Prerequisite & Phased Rollout

1. **Prerequisite — Full Telemetry Capture Pipeline:**
   - Complete Phases 1–4 of [2026-12-08--full-telemetry-capture-and-open-equivalents/PLAN.md](../2026-12-08--full-telemetry-capture-and-open-equivalents/PLAN.md) (`AUX_1–4`, `OPTICS`, `ACCGYRO`, `BATTERY`, `CONTROL` JSON, hardware `pkt_time`/`pkt_index`/`subpkt_index`, `0x53` DRL/REF decoder, opt-in raw BLE debug hook, 5-band Abs/Rel/Score, and open artifact/drop/contact modules).
2. **Phase A — Shared Bounded `TelemetryAdminHub` (Backend-Only, Track-Agnostic):**
   - Create `backend/telemetry_admin/hub.py` holding bounded ring buffers per stream (`EEG`, `AUX`, `OPTICS`, `IMU`, `DRL_REF`, `RAW_BLE`) plus latest-value snapshots (`BATTERY`, `CONTROL`, `CLOCK_HEALTH`, `BANDS`, `ARTIFACTS`, `CONTACT`, `GATES_MATRIX`).
   - Add deterministic synthetic multi-rate fixture tests (`TODO N18`) verifying bounded memory, drop-oldest overflow safety, and zero acquisition blocking.
3. **Phase B — Mount Selected Admin Surface (Per Chosen Track):**
   - **If Track 1 (NiceGUI):** Add `backend/telemetry_admin/nicegui_app.py` mounted via `ui.run_with(app, mount_path="/telemetry-admin")` gated by `MUSEBOARD_ENABLE_TELEMETRY_ADMIN=1`, organized into 5 collapsible sections matching Tables 1–5 of `MUSE-TELEMETRY-AND-CAPTURE-AUDIT.md` (Hardware & Health Header, Multi-Rate Waveforms, 5-Band & Derived Analytics, Protocol/Clock/CONTROL/Hex Inspector, Capability & Gate Honesty Matrix).
   - **If Track 2 (Lichtblick Bridge):** Add `backend/telemetry_admin/foxglove_bridge.py` behind `ExternalWorkbenchBridge` gated by `MUSEBOARD_ENABLE_FOXGLOVE_BRIDGE=1`, publishing typed JSON schemas for all 11 telemetry topics and shipping a versioned default Lichtblick JSON layout file in `docs/plans/` or `config/`.
   - **If Track 3 (Hybrid):** Deliver Phase B for both Track 1 and Track 2 against the same `TelemetryAdminHub`.
   - **If Track 4 (React Native):** Add `GET/WS /api/telemetry-admin/*` endpoints and a dedicated `frontend/src/admin/` route reusing existing `webgl-plot` and session-status components.
4. **Phase C — Verification, Capability Map & Optional Soak Exporter:**
   - Run full repo checks (`npm run check:all`, `pytest`, `npm run build`), verify instant disable/rollback via feature flag, update [docs/CAPABILITY-MAP.md](../../CAPABILITY-MAP.md), and run an explicitly authorized live `MS-03` check.
   - Optionally add a read-only `GET /metrics` Prometheus exposition endpoint (`0.2–1 Hz` operational counters only) for `N10`/`N17` soak runs in Grafana.
