# Full MS-03 telemetry capture & open-source LibMuse equivalents

Status: **high-priority draft / planning only (requires reviewed design approval before implementation)**.

## Linked implementation issues

Tracked under [DOE-88 — Full telemetry and Track 3 delivery](https://linear.app/doesitscript/issue/DOE-88).
[DOE-89](https://linear.app/doesitscript/issue/DOE-89) owns phases 1–4 of this
plan and blocks [DOE-90](https://linear.app/doesitscript/issue/DOE-90), which
provides the shared bounded telemetry hub. DOE-90 then blocks
[DOE-91](https://linear.app/doesitscript/issue/DOE-91), which owns the selected
**Track 3 NiceGUI + Lichtblick** integration and this plan's Phase 5
display/export obligations. No phase is removed by this division of work.

The user selected Track 3 on December 9, 2026. Issue creation does not establish
implementation or physical validation. Follow each issue's acceptance and
handoff instructions; preserve the source plan's design-review requirement.

**Apply:** extend the `OpenMuse` worker, protocol, and capture pipeline in small,
backward-compatible increments to capture all `MS-03` (`p1041`) hardware streams
plus opt-in raw debug capture, then compute transparent Python equivalents for
all 5 EEG bands, artifact flags, packet-drop counters, and `N14`-validated
contact quality.
**Verify:** portable unit/integration tests with synthetic fixtures (`TODO N18`)
for every new event/storage/analysis contract first, followed by explicitly
scheduled live `MS-03` hardware trials and physical `N13`/`N14` checks.
**Undo:** keep every new stream file, debug capture toggle, and derived detector
additive and detachable while preserving existing `samples.ndjson`, SQLite
captures, marker history, and 4-channel EEG CSV exports unchanged.
**Change class:** reversible application + additive local storage changes; no
breaking schema migrations without an explicit compatibility/backup step.

---

## 1. Origin and references

- Tracked in [UPCOMING_FIXES.md](../../../UPCOMING_FIXES.md#L41-L42) (*Proposed features and UX spikes*).
- Full acronym, channel/tag, and blocker inventory: [MUSE-TELEMETRY-AND-CAPTURE-AUDIT.md](../../MUSE-TELEMETRY-AND-CAPTURE-AUDIT.md).
- Related plans and gates:
  - [Headband battery indicator plan](../2026-12-08--headband-battery-indicator/PLAN.md)
  - [Validation TODO (`N13`, `N14`, `N17`, `N18`)](../../bluetooth/VALIDATION-TODO.md)
  - [Signal Compatibility Master Properties](../../visualize-discussion/SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md)
  - [Capability map](../../CAPABILITY-MAP.md)

---

## 2. Executive summary: what is missing, what is blocked, and why

### A. Band powers & scores — what exists vs. what is still missing
- **Live UI (already built, ephemeral only):** `backend/visualization/transforms/welch_psd.py`
  **already computes live** all 5 canonical bands (`Delta`, `Theta`, `Alpha`,
  `Beta`, `Gamma`) with **Absolute (`bandsUv2`)** and **Relative (`bandsRelative`)**
  power, plus centroid/peak/entropy, for the Visualization Workspace—**but**
  these values are ephemeral in-memory UI frames and are not persisted during capture.
- **Offline review reports (`backend/analysis/spectral.py`):** Currently only
  outputs Welch PSD + exploratory **relative Alpha** (missing the other 4 bands
  and absolute band powers).
- **Missing metric everywhere:** Rolling **Session Score (`[0..1]` baseline-normalized)**
  is not yet implemented live or offline.

### B. Blocker classification (what is truly blocked vs. unblocked)

1. **Permanently blocked (unobtainable from any SDK or BLE stream):**
   - **Consumer app "Calmness / Bird" meditation score:** Proprietary to the
     consumer Muse mobile app; neither headband firmware nor LibMuse exposes it.
   - **Barometric `PRESSURE`:** Standard Muse headbands (including `MS-03`) do
     not have a physical pressure sensor.
2. **Blocked right now ONLY for InteraXon's *exact proprietary binary output*:**
   - **LibMuse closed-source detectors & scores** (`HSI_PRECISION`, `IS_GOOD`,
     `ARTIFACTS` [`blink`, `jaw_clench`, `headband_on`], vendor
     `_ABSOLUTE`/`_RELATIVE`/`_SCORE`).
   - **Why:** These are *not* separate hardware sensors on the headband—they are
     closed-source algorithms compiled inside InteraXon's macOS `LibMuse` static
     framework that run on the host computer after reading raw BLE packets.
     Running that framework on this Mac (macOS 12.7.6, no full Xcode) is blocked
     because `LibMuse 8.0.9` requires **macOS 13.5+ and full Xcode**, and `8.0.5`
     previously failed `StartStreaming` with `BadStateError`. A Linux container
     or VM cannot replace Xcode for this because `libmuse_macos_*` is an Apple
     static framework.
   - **Why this does NOT block the user's goal:** Because `OpenMuse/Bleak`
     delivers the exact same underlying raw hardware streams on this Mac without
     Xcode, MuseBoard can compute **open, transparent, equally convenient Python
     equivalents** (`SciPy`/`MNE` already in `.venv`).
3. **Unverified (not permanently blocked — needs live inspection):**
   - **`TEMPERATURE` (battery thermistor) & trailing ~186–228 bytes of `0x88`:**
     Unverified whether `MS-03` firmware `3.1.29` populates battery voltage/temperature
     inside `0x88` or `CONTROL` JSON. Resolved by enabling opt-in raw debug capture
     on live hardware and inspecting the bytes.
4. **Everything else is UNBLOCKED and high priority.**

---

## 3. Master item-by-item matrix: gap / blocker → way forward

| Item | Category | Current Gap / Blocker | Concrete Way Forward |
| :--- | :--- | :--- | :--- |
| **Auxiliary EEG (`AUX_1`–`AUX_4`, `0x12`, 256 Hz)** | Hardware stream (already decoded by `OpenMuse`) | Truncated by `row[:4]` in `openmuse_packets.py`; `EegEvent` and `samples.ndjson` only carry 4 channels. | Emit all 8 channels (or attach `aux_channels`/`aux_values` additively so existing 4-ch EEG consumers remain intact) and persist alongside primary EEG. |
| **fNIRS / PPG Optics (16-ch, `0x34`–`0x36`, 64 Hz)** | Hardware stream (already decoded by `OpenMuse`) | Ignored by `_Decoded` in `openmuse_packets.py`; no `OpticsEvent` in `protocol.py` or capture writer. | Extract `"OPTICS"` in `openmuse_packets.py`, add `OpticsEvent` to `protocol.py`, persist to `recordings/<id>/optics.ndjson`, expose live summary/stream to dashboard. |
| **6-Axis IMU (`ACC_X/Y/Z`, `GYRO_X/Y/Z`, `0x47`, 52 Hz)** | Hardware stream (already decoded by `OpenMuse`) | Ignored by `_Decoded` in `openmuse_packets.py`; no `ImuEvent` in `protocol.py` or capture writer. | Extract `"ACCGYRO"`, add `ImuEvent` to `protocol.py`, persist to `recordings/<id>/imu.ndjson`, feed live motion-artifact detector and dashboard. |
| **Battery % (`0x88` / `0x98`, ~0.2–1.0 Hz)** | Hardware stream (first 2 B decoded by `OpenMuse`) | Ignored by `_Decoded` in `openmuse_packets.py`; no `BatteryEvent` in `protocol.py`; no UI indicator. | Extract `"BATTERY"`, add `BatteryEvent` to `protocol.py`, persist in session metadata/stream, and wire into the reviewed battery UI design ([battery plan](../2026-12-08--headband-battery-indicator/PLAN.md)). |
| **`CONTROL` JSON (`v6`, `s`, `fw`, `bp`, status)** | Hardware telemetry | Explicitly discarded by `lambda _: None` in `openmuse_session.py:87`. | Add JSON brace-nesting reassembler on `CONTROL`, emit `ControlEvent` in `protocol.py`, store handshake firmware/status snapshot in capture `manifest.json` / SQLite. |
| **256 kHz Hardware Clock & Packet Counters (`pkt_time`, `pkt_index`, `subpkt_index`)** | Hardware timing & integrity metadata | Already attached by `OpenMuse/decode.py`, but dropped in `openmuse_packets.py:62` in favor of synthetic `sample_index / 256`. | Preserve `pkt_time_raw`, `pkt_index`, `subpkt_index`, and `message_time` on emitted/stored records; compute live packet-drop counts; use for **`N13`** calibration and gap detection. |
| **DRL / Reference Grounding (`0x53`, 24 B, ~32 Hz)** | Hardware stream (`OpenMuse` gap) | Transmitted under `p1041`, but `OpenMuse/decode.py:102` marks `0x53` `"Unknown"` and returns `None`. | Implement a bounded first-party `0x53` decoder (referencing community `muse-rs` layout), unit-test on captured hex fixtures, and verify live on `MS-03` for **`N14`**. |
| **Raw BLE Hex, `subpkt_unknown`, & `0x88` Trailing Bytes (~186–228 B)** | Optional debug / RE capture | Dropped pre-decode; `0x88` trailing bytes and `TEMPERATURE`/`PRESSURE` presence are unverified on `MS-03` fw `3.1.29`. | Add an **opt-in debug capture toggle** (`debug_raw_ble.ndjson` in ignored local `recordings/<id>/`) so normal sessions stay lean while debug sessions capture every raw byte for inspection/RE. |
| **All 5 EEG Band Powers & Scores (`Delta`, `Theta`, `Alpha`, `Beta`, `Gamma` × Abs / Rel / Score)** | Open-source LibMuse equivalent | `backend/visualization/transforms/welch_psd.py` already computes live 5-band Abs/Rel ephemerally in the UI, but capture does not persist them, offline `spectral.py` only outputs relative Alpha, and Session Score (`_SCORE`) is not yet implemented. | Reuse/align `welch_psd.py` and `backend/analysis/spectral.py` so all 5 bands (Abs, Rel, and Session Score) are available live, in offline review reports, and optionally persisted/exported with captures. |
| **Artifact Flags (`blink`, `jaw_clench`, `head_motion`)** | Open-source LibMuse equivalent | Vendor `ARTIFACTS` is LibMuse-only (blocked on Xcode + macOS 13.5+ + `8.0.5` `BadStateError`). | Implement transparent, versioned Python detectors using forehead EEG (`AF7`/`AF8`) + 6-axis IMU (`ACCGYRO`) + optional `0x53`; store/display as explicit derived flags without mutating raw EEG. |
| **Electrode Contact / Fit Quality** | Open-source LibMuse equivalent (`N14`-gated) | Vendor `HSI_PRECISION`/`IS_GOOD` is LibMuse-only; any custom metric is blocked from claiming "good contact" until physical **`N14`** validation passes. | Compute transparent signal-quality metrics (variance/railing/line-noise + decoded `0x53` DRL/REF), keep UI explicitly labeled unverified until physical `N14` (`fit → settle → lift → restore`) evidence is recorded. |
| **Vendor `DROPPED_*` / `QUANTIZATION`** | Open-source LibMuse equivalent | LibMuse-only packets. | Replace directly with exact `pkt_index` / `subpkt_index` discontinuity counters from Athena headers (satisfies **`N13`** packet-loss tracking). |
| **Consumer "Calmness / Bird" Score** | Permanently blocked | Proprietary to consumer mobile app; not emitted by headband or SDK. | **Out of scope / permanently unavailable.** Do not fabricate or label any band ratio as a "calmness" score. |

---

## 4. Phased implementation roadmap (for AI execution)

Execute in order; each phase must remain independently testable and reversible:

1. **Phase 1 — Worker Protocol & `OpenMuse` Unblocking (No Breaking Changes)**
   - Extend [backend/acquisition/protocol.py](../../../backend/acquisition/protocol.py) with additive typed events (`OpticsEvent`, `ImuEvent`, `BatteryEvent`, `ControlEvent`, `DrlRefEvent`, `RawDebugEvent`) and optional hardware timing/aux metadata while keeping `EegEvent` backward-compatible.
   - Update [backend/acquisition/openmuse_session.py](../../../backend/acquisition/openmuse_session.py) to reassemble `CONTROL` JSON instead of discarding it with `lambda _: None`, and support an opt-in raw BLE debug hook.
   - Update [backend/acquisition/openmuse_packets.py](../../../backend/acquisition/openmuse_packets.py) to forward `AUX_1–4`, `OPTICS`, `ACCGYRO`, `BATTERY`, and hardware `pkt_time`/`pkt_index`/`subpkt_index` instead of discarding them.
2. **Phase 2 — Multi-Stream Local Capture & Opt-In Debug Storage**
   - Extend `backend/capture/` (`writer.py`, `manager.py`, `models.py`, `api.py`) so a recording stores additional streams in separate append-only NDJSON files inside `recordings/<capture-id>/` (`optics.ndjson`, `imu.ndjson`, `battery.ndjson`, `control.ndjson`, `drl_ref.ndjson`, and opt-in `debug_raw_ble.ndjson`), leaving `samples.ndjson` and existing CSV exports 100% backward-compatible.
   - Add an explicit UI/API toggle for **Debug Raw BLE Capture** (default off).
3. **Phase 3 — `0x53` DRL/REF Decoder & Live `0x88` / `CONTROL` Inspection**
   - Implement and unit-test a first-party `0x53` decoder (with explicit provenance comment citing community `muse-rs` layout and pinned revision).
   - Run a short live `MS-03` debug capture to verify `0x53` decoding and inspect `0x88` trailing bytes + `CONTROL` JSON (settling whether `TEMPERATURE`/`PRESSURE` are present on fw `3.1.29`).
4. **Phase 4 — Open-Source Derived Analytics (Bands, Artifacts, Packet Drops, Contact)**
   - Expand `backend/analysis/spectral.py` (or a new sibling module) to compute all 5 canonical EEG bands (`Delta`, `Theta`, `Alpha`, `Beta`, `Gamma` × absolute, relative, and explicit session-relative score) cleanly for both live rolling windows and offline review.
   - Add transparent, versioned `blink`, `jaw_clench`, and `head_motion` detectors (EEG + IMU) and packet-drop counters (`pkt_index` / `subpkt_index`).
   - Add candidate electrode-contact metrics backed by EEG + `0x53`, keeping contact quality explicitly marked unverified until physical **`N14`** protocol evidence is recorded.
5. **Phase 5 — Live Telemetry Dashboard & Export Integration**
   - Surface live multi-stream indicators (5-band readouts, IMU/motion & artifact flags, Optics/PPG status, Battery via the reviewed battery UI design, packet-drop count, and optional debug capture toggle) in `frontend/src/`.
   - Update [docs/CAPABILITY-MAP.md](../../CAPABILITY-MAP.md) with every new module, provenance, integration hook, and rollback seam.

---

## 5. AI execution guardrails & verification contract

- **Check active recording state before any edit that reloads the backend API.**
- **Synthetic vs. hardware honesty (`N18`):** Write portable unit/integration tests with synthetic fixtures first (keep `TODO N18` markers on synthetic fixtures). Never claim physical `N13`, `N14`, or `N17` acceptance from synthetic tests.
- **Privacy & Git hygiene:** Personal biosignal recordings, `CONTROL` dumps, and raw BLE debug files must stay strictly in ignored local storage (`recordings/`, `data/`) and never enter Git, fixtures, prompts, or logs.
- **Provenance & reversibility:** Document any external reference (e.g., `OpenMuse`, `muse-rs`) with URL + pinned commit hash in code docstrings and [docs/CAPABILITY-MAP.md](../../CAPABILITY-MAP.md).
- **Non-causal framing:** Label all derived bands, scores, and artifact flags transparently by their mathematical definition—never as validated clinical or "calmness/focus" states.
