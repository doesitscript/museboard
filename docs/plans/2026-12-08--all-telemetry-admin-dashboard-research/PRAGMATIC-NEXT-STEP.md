# Pragmatic Next Step — All-Telemetry Admin Dashboard

Status: **Track 3 selected December 9, 2026 (implementation not started)** — tracked in [DOE-88](https://linear.app/doesitscript/issue/DOE-88) (`DOE-89` → `DOE-90` → `DOE-91`).  
Full research & trade-off analysis: [RESEARCH.md](RESEARCH.md) · Option reference tables: [APPENDIX.md](APPENDIX.md) · Full phased plan: [PLAN.md](PLAN.md).

---

## Recommended Path Forward: Prerequisite Pipeline → Track 3 Hybrid

Rather than rewriting MuseBoard's existing React/FastAPI app or forcing one tool to do everything poorly, take a **two-stage, reversible hybrid path** that covers 100% of [MUSE-TELEMETRY-AND-CAPTURE-AUDIT.md](../../MUSE-TELEMETRY-AND-CAPTURE-AUDIT.md) with minimal code and instant rollback:

### Stage 0 — Prerequisite (`DOE-89` & `DOE-90`, Unlocks Every Option)
1. **Full Telemetry Pipeline ([DOE-89](https://linear.app/doesitscript/issue/DOE-89)):** Complete **Phases 1–4** of [2026-12-08--full-telemetry-capture-and-open-equivalents/PLAN.md](../2026-12-08--full-telemetry-capture-and-open-equivalents/PLAN.md) so `AcquisitionService` stops discarding `p1041` streams (`AUX_1–4`, 16-ch `OPTICS`, 6-axis `ACCGYRO`, `BATTERY`/`0x88`, `CONTROL` JSON, 256 kHz hardware clock + `pkt_index`/`subpkt_index`, `0x53` DRL/REF, and opt-in raw BLE hex) and computes transparent Python equivalents for 5-band Abs/Rel/Score, artifact flags, packet drops, and `N14`-gated contact metrics.
2. **Shared Bounded Hub ([DOE-90](https://linear.app/doesitscript/issue/DOE-90)):** Expose those streams into one bounded, non-blocking **`TelemetryAdminHub`** (`backend/telemetry_admin/hub.py`, fed via `try/except put_nowait` ring buffers so acquisition is never blocked or duplicated).

### Stage 1 — Track 3 Hybrid Admin Surface ([DOE-91](https://linear.app/doesitscript/issue/DOE-91), Opt-In & Reversible)
Run two lightweight, complementary surfaces off the same `TelemetryAdminHub`, each gated behind an environment flag:

1. **Python-Native Admin Page (`NiceGUI` on FastAPI — `MUSEBOARD_ENABLE_TELEMETRY_ADMIN=1`)**
   - Mount directly onto MuseBoard's existing FastAPI server via `ui.run_with(app, mount_path="/telemetry-admin")` (same process, zero JS build, zero second BLE owner).
   - Owns **bi-directional admin controls and structured inspection**: live KPIs, `CONTROL` JSON tree (`ui.json_editor`), packet-drop & channel-health grid (`ui.aggrid`), opt-in raw BLE hex & `0x88` trailing-byte viewer, debug-capture toggle switch, `N13`/`N14`/`N17`/`N18` + unavailable-field honesty matrix, and throttled **10–20 FPS** `ui.echart` waveforms.
2. **External Zero-UI-Code Telemetry Cockpit (`foxglove-websocket` → `Lichtblick` — `MUSEBOARD_ENABLE_FOXGLOVE_BRIDGE=1`)**
   - Add a ~120-line Python `foxglove-websocket` adapter behind `ExternalWorkbenchBridge` publishing typed topics for all 11 audit streams.
   - Connect locally with **Lichtblick** (100% open-source MPL-2.0 Foxglove fork, Intel macOS 12.7.6 ready) for synchronized **30+ channel waveforms**, **3D IMU head orientation**, **Raw Messages**, **State Transitions** (`blink`/`jaw_clench`/gaps), **Gauges**, saveable JSON layouts, and `.mcap` offline replay—with zero frontend code to maintain.

### Optional Companions (Add Only When Needed)
- **Offline Reverse-Engineering & Validation (`Marimo`):** Dev-only reactive `.py` notebooks for inspecting `debug_raw_ble.ndjson`, verifying `0x53` DRL/REF bit layouts, inspecting `0x88` trailing bytes, and running `N13`/`N14` math.
- **Long-Term Soak Observability (`Prometheus /metrics` → `Grafana`):** Only if multi-day `N10`/`N17` stability/battery-drain trending is needed (`0.2–1 Hz` operational counters only—never raw 256 Hz EEG).
- **Long-Term Product Consolidation (Optional Later):** Once telemetry contracts stabilize, promote only the high-value everyday indicators into MuseBoard's first-party **React + `webgl-plot`** UI, keeping NiceGUI and/or Lichtblick as detachable power-user diagnostics.

---

## Guardrails & Instant Rollback

- **Zero impact on acquisition:** Single BLE owner (`AcquisitionService`); non-blocking `put_nowait` callbacks drop oldest admin frames on overflow.
- **Local privacy:** Personal biosignals, `CONTROL` dumps, raw BLE hex, and `.mcap` exports stay strictly in ignored local storage (`recordings/`, `data/`).
- **Instant undo:** Set `MUSEBOARD_ENABLE_TELEMETRY_ADMIN=0` and `MUSEBOARD_ENABLE_FOXGLOVE_BRIDGE=0` (or remove `backend/telemetry_admin/`). Existing captures, SQLite DB, NDJSON files, markers, and the Visualization Workspace remain untouched.
