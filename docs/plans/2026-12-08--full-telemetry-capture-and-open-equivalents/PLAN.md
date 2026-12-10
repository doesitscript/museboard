# Full MS-03 telemetry capture & open-source LibMuse equivalents

Status: **Cycle 008 (`2026-12-09T17:59:22-06:00`) `accepted` FOR THE REVIEWED SOFTWARE-ONLY SLICE (Phases 1–2, Stage 3A framing, Phase 4; `F08`–`F19` resolved for reviewed software cases); remaining live `MS-03` & physical/concession obligations explicitly split by user authorization on `2026-12-09` into Linear [DOE-92](https://linear.app/doesitscript/issue/DOE-92), closing `DOE-89` software delivery and unblocking `DOE-90` (`PRODUCER_CONTRACT_VERSION=1.0.0`, wire schema `1`, `PRODUCER-CONTRACT.md` SHA-256 `5e1ee634307a5afc5a0038a33227f7f89f7b5c83b66fd4f88d2e4b4785c72da4`)**. Live `MS-03` (`fw 3.1.29`) incoming `CONTROL`/`0x88`/`0x53` inspection, gated Stage 3B `0x53` numeric decoding (`stage3b_enabled=False`), physical `N13`/`N14`/`N17` & bench/RF concessions remain open in `DOE-92` (`# TODO (DOE-92)` comments recorded in code); `DOE-90` / `DOE-91` remain unstarted pending user handoff.

## Linked implementation issues & binding decisions (`UD-01`)

Tracked under [DOE-88 — Full telemetry and Track 3 delivery](https://linear.app/doesitscript/issue/DOE-88).
- **[DOE-89](https://linear.app/doesitscript/issue/DOE-89)** owns **phases 1–4** of this packet (producer protocol, bounded framing, multi-stream capture, privacy/debug backend controls, and open derived analytics) and blocks **[DOE-90](https://linear.app/doesitscript/issue/DOE-90)** (`TelemetryAdminHub`).
- **[DOE-90](https://linear.app/doesitscript/issue/DOE-90)** blocks **[DOE-91](https://linear.app/doesitscript/issue/DOE-91)**, which owns the user-selected **`UD-01` Track 3 (NiceGUI AND Lichtblick)** surfaces and **Phase 5** display/export integration.
- **Binding `UD-01` (recorded 2026-12-09):** the user selected **Track 3: NiceGUI AND Lichtblick**. Do not re-ask track selection. Issue creation and design refinement do not authorize application edits or hardware trials.

**Apply (once approved):** extend `OpenMuse` packet/control framing, worker protocol, `CaptureManager`, and `backend/analysis/` additively while keeping 4-channel EEG, legacy WebSockets, CSV exports, marker history, and v1 `Review` digests unchanged.
**Verify (once approved):** portable unit/integration suites with synthetic/sanitized fixtures (`TODO N18`, explicitly distinct from physical `N13`/`N14`/`N17`) first; then explicitly authorized `MS-03` hardware trials after agreeing on `N13`/`N14` references and tolerances.
**Undo:** disable via `MUSEBOARD_ENABLE_EXTENDED_TELEMETRY=0` or detach additive modules while preserving all existing captures, markers, SQLite metadata, and v1 reviews.
**Change class:** DOE-89 phases 1–4 software-only reversible implementation + additive local storage changes (zero destructive SQLite migrations; downstream `DOE-90`/`DOE-91` and hardware Stage 3B/`N13`/`N14`/`N17` untouched).

---

## 1. Origin, Contracts & References

- **Focused DOE-89 Design Contracts (Authoritative Specification for Phases 1–4):**
  - [PRODUCER-CONTRACT.md](PRODUCER-CONTRACT.md) — `F01` (4-ch `EegEvent` + `ChannelSampleEvent` compact vector schema + `NativeEvent` union, per-band `score_status`, consistent `observed_monotonic_sec=None` fallback, `expected_not_yet_observed` & monotonic freshness, `include_raw_debug` observer contract, legacy WS filtering, `DOE-90` hook), `F02` *(resolved for design)* (`OpenMuse` vs `muse-rs` header reconciliation, 4 clocks, `PacketTimingMeta`, deterministic precedence & high-water rules, canonical observation timestamp), `F07` (pinned `eugenehp/muse-rs` `0293bc79` `0x53` two-stage contract with neutral raw channels, unified primary/secondary traversal, explicit fail-closed `CONTROL` framing mode & UTF-8/depth bounds).
  - [CAPTURE-AND-PRIVACY-CONTRACT.md](CAPTURE-AND-PRIVACY-CONTRACT.md) — `F03` *(resolved for design)* (opt-in multi-stream NDJSON, common origin, `manifest_schema_version: 2`, queue/byte bounds, failure/recovery, DOE-89 vs. DOE-91 exports), `F04` (sink-ready → worker-apply → ACK ordering, `debug_generation`, race reconciliation, `query_control_status`, dequeue-time wire sequence allocation & side-channel `RawDebugEvent` dispatch preserving strict validators, all-private-output root safeguards).
  - [DERIVED-ANALYTICS-CONTRACT.md](DERIVED-ANALYTICS-CONTRACT.md) — `F05` (`spectral_bands_v2` `512/64` + causal `session_score_v1`, `capture_aligned` live/offline `1e-9` parity qualified by zero consumer drops, `full_support_within_range` window selection, recoverable consumable drop invalidation, bounded `telemetry-reviews` lifecycle, v1 review preservation), `F06` (authoritative `detectors_v1@1.0.0` math/thresholds/status precedence in §2.3, multi-stream ingress, strictly causal alignment + span coverage guard, `sync_anchors.py` untouched).
- Tracked in [UPCOMING_FIXES.md](../../../UPCOMING_FIXES.md#L41-L42).
- Inventory audit: [MUSE-TELEMETRY-AND-CAPTURE-AUDIT.md](../../MUSE-TELEMETRY-AND-CAPTURE-AUDIT.md) *(see Section 7 for deferred closeout corrections)*.
- Related plans and gates: [Battery plan](../2026-12-08--headband-battery-indicator/PLAN.md), [Validation TODO](../../bluetooth/VALIDATION-TODO.md), [Validation Gates](../../VALIDATION-GATES.md), [Signal Compatibility Master Properties](../../visualize-discussion/SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md), [Activity Capture Design](../../ACTIVITY-CAPTURE-DESIGN.md), [Capability Map](../../CAPABILITY-MAP.md), [Process](../../PROCESS.md).

---

## 2. Executive Summary: What Exists vs. What Is Blocked (`F08` Corrected)

### A. Band powers & scores — current state vs. DOE-89 target
- **Live Visualization Workspace (already built, ephemeral UI transforms only):** [backend/visualization/transforms/welch_psd.py](../../../backend/visualization/transforms/welch_psd.py) computes all 5 bands (`Delta`, `Theta`, `Alpha`, `Beta`, `Gamma` × `bandsUv2` / `bandsRelative`) on `256/32` defaults only inside active Visualization Workspace streams.
- **Offline observation review (`activity_summary_v1`):** [backend/analysis/spectral.py](../../../backend/analysis/spectral.py) computes `1024/512` Welch PSD + exploratory relative Alpha (`8–13 Hz / 1–40 Hz`, `MAX_CHANNELS = 4`). **Preserved unchanged** for v1 compatibility.
- **DOE-89 Phase 4 target (`spectral_bands_v2` + `session_score_v1`):** shared pure-Python/SciPy (`NumPy 2.5.5`, `SciPy 1.18.1` declared in [pyproject.toml](../../../pyproject.toml#L14-L15); **`MNE` is NOT installed or required**) `512/64` engine running both off-callback in `LiveTelemetryAnalytics` (browser-independent) and on-demand in `telemetry-reviews`.

### B. Honest Blocker Classification
1. **Permanently unavailable (no physical sensor or vendor API):**
   - **Consumer app "Calmness / Bird" score:** proprietary to Muse mobile app; not emitted by headband or LibMuse. Never fabricate or alias a band ratio as "calmness."
   - **Barometric `PRESSURE`:** standard Muse headbands including `MS-03` have no physical pressure sensor. Permanently `permanently_unavailable`. *(Phase 3 live `0x88`/`CONTROL` inspection checks only unverified battery voltage/temperature/status bytes—never `PRESSURE`.)*
2. **Blocked ONLY for InteraXon's exact proprietary binary outputs (`MUSEBOARD_TRANSPORT=libmuse`):**
   - `HSI_PRECISION`, `IS_GOOD`, `ARTIFACTS` (`blink`, `jaw_clench`, `headband_on`), vendor `_ABSOLUTE`/`_RELATIVE`/`_SCORE`, `DROPPED_*`, `QUANTIZATION`: `LibMuse 8.0.9` requires macOS 13.5+ + full Xcode (host is macOS 12.7.6); `8.0.5` previously failed `StartStreaming` with `BadStateError`.
   - `QUANTIZATION` is `not_applicable_on_athena` (Athena transmits fixed 14-bit packed integers).
   - **Why DOE-89 unblocks the user outcome:** `OpenMuse/Bleak` delivers raw `p1041` streams without Xcode; DOE-89 builds transparent open Python equivalents (with `contact` explicitly marked unverified until physical `N14`).
3. **Unverified / gated until live inspection or physical trials:**
   - **`0x53` DRL/REF payload bit layout** (Stage 3A advances 24 B cleanly as `undecoded_pending_spec`; pinned `eugenehp/muse-rs` commit `0293bc791c2c53a1c5a2c4e1047bbcc4f5836d2a` `src/parse.rs` / `src/types.rs` reports 12×`u16 LE` with unknown DRL/REF channel order and unknown volt conversion, so gated Stage 3B retains neutral `DRL_REF_CH0_RAW`/`DRL_REF_CH1_RAW` in `raw_u16_adc` pending authorized live `MS-03` `fw 3.1.29` inspection).
   - **`0x88` trailing ~186–228 bytes** (`TEMPERATURE` / voltage presence unverified on `fw 3.1.29`; requires authorized Phase 3 debug capture).
   - **Physical `N13` (timing/loss/scaling), `N14` (electrode contact), `N17` (power-off/keepalive):** remain open until authorized live hardware trials.

---

## 3. Master Item-by-Item Matrix & Obligation Reconciliation (`F08`)

Every obligation from the original gap matrix, Phases 1–4, audit Tables 1–3, and Linear `DOE-89` is mapped below to current code, owning issue, exact contract section, and acceptance evidence:

| Obligation / Item | Current Code Baseline | Owner | Target Design Contract | Planned Acceptance & Proving Check | Current Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Primary 4-ch EEG (`TP9, AF7, AF8, TP10`, `0x11`/`0x12`, 256 Hz)** | Emitted by `openmuse_packets.py` + `protocol.py` (`1..4` ch validated on `openmuse`/packet-backed events; `F17` resolved in Cycle 006), saved in `samples.ndjson`, streamed to WS/CSV/v1 review | **DOE-89** *(preserve)* | `PRODUCER-CONTRACT.md` §1.1–1.4, §4 | `test_openmuse_*.py`, `test_protocol.py`, `test_service.py`, `test_capture*.py`, `test_observation_review.py` | **Resolved for reviewed software cases (Cycle 006)** *(timing/units `N13` open)* |
| **Auxiliary EEG (`AUX_1–4`, `0x12`, 256 Hz)** | Emitted as `AuxEegEvent` by `TelemetryPacketDecoder` + captured to `aux_eeg.ndjson` | **DOE-89** (Phase 1–2) | `PRODUCER-CONTRACT.md` §1.1, §1.3 (`AuxEegEvent`), `CAPTURE-AND-PRIVACY-CONTRACT.md` §1 (`aux_eeg.ndjson`) | `test_openmuse_packets.py`, `test_protocol.py`, `test_telemetry_capture.py` (`aux_eeg.ndjson` + CSV); 4-ch `samples.ndjson`/v1 review intact | **Implemented (software-only `TODO N18`; awaiting Cycle 007 review)** |
| **fNIRS / PPG Optics (4/8/16-ch, `0x34–0x36`, 64 Hz)** | Emitted as `OpticsEvent` by `AthenaFramingDecoder`/`TelemetryPacketDecoder` + truthful `observed_*` manifest metadata (`F15`) | **DOE-89** (Phase 1–2) | `PRODUCER-CONTRACT.md` §1.3 (`OpticsEvent`), `CAPTURE-AND-PRIVACY-CONTRACT.md` §1, §3 | `test_openmuse_framing.py`, `test_protocol.py`, `test_telemetry_capture.py` (`0x34`, mixed `0x34`/`0x36`, recovery, CSV) | **Resolved for reviewed software cases (`F15` Cycle 007; `TODO N18`)** |
| **6-Axis IMU (`ACC_X/Y/Z`, `GYRO_X/Y/Z`, `0x47`, 52 Hz)** | Emitted as `ImuEvent` by `AthenaFramingDecoder`/`TelemetryPacketDecoder` + captured to `imu.ndjson` | **DOE-89** (Phase 1–2) | `PRODUCER-CONTRACT.md` §1.3 (`ImuEvent`), `CAPTURE-AND-PRIVACY-CONTRACT.md` §1 (`imu.ndjson`) | `test_openmuse_framing.py`, `test_protocol.py`, `test_telemetry_capture.py` (`imu.ndjson` + CSV) | **Implemented (software-only `TODO N18`)** |
| **Battery % (`0x88` 188–230 B / `0x98` 20 B / `control_bp`)** | Emitted as `BatteryEvent` (`temperature_c=None`, `voltage_mv=None`) + truthful multi-rate manifest metadata (`F15`) | **DOE-89** (producer/capture), **DOE-91** (admin UI), separate battery spike (global header) | `PRODUCER-CONTRACT.md` §1.3 (`BatteryEvent`), §3.2 (`0x88` variable handler); `CAPTURE-AND-PRIVACY-CONTRACT.md` §3 | `test_openmuse_framing.py`, `test_telemetry_capture.py`: `2 B`, `188 B`, `230 B`, truncated `1 B`, mixed `0x88`/`control_bp` | **Resolved for reviewed software cases (`F15` Cycle 007; `TODO N18`)** |
| **`CONTROL` JSON (`v6`, `s`, `fw`, `bp`, allowlist)** | Implemented in `openmuse_control.py` + `openmuse_session.py` (`ControlEvent` + allowlist) + `control.ndjson` | **DOE-89** (Phase 1–2) | `PRODUCER-CONTRACT.md` §1.3, §3.3 (`openmuse_control.py`), `CAPTURE-AND-PRIVACY-CONTRACT.md` §2.4 (strict allowlist) | `test_openmuse_control.py`: fragmented, coalesced, explicit framing modes, split/bad UTF-8, depth/cap overflow, allowlist filtering | **Implemented (software-only; `fw 3.1.29` incoming framing unconfirmed)** |
| **Clocks & Counters (`pkt_time_raw`, `pkt_index`, `subpkt_index`)** | Implemented via `PacketTimingMeta`, `PacketIntegrityTracker`, `DiscontinuityEvent` + `discontinuities.ndjson` with traversal-order coalesced notification progression & unconditional diagnostic emission (`F18`) | **DOE-89** (Phase 1, 4) | `PRODUCER-CONTRACT.md` §2, §4 (`PacketTimingMeta`, `PacketIntegrityTracker`, `DiscontinuityEvent`) | `test_openmuse_framing.py`, `test_telemetry_capture.py`: coalesced 508-sample skip/battery/EEG gap, split valid-before/invalid-after, truncated secondary, session->service->capture->CSV | **Resolved for reviewed software cases (`F18` Cycle 008; `TODO N18`; `N13` hardware gated)** |
| **`0x53` DRL / Reference Grounding (24 B, ~32 Hz)** | Stage 3A `DrlRefEvent` (`undecoded_pending_spec`, primary & secondary `0x53`) + `drl_ref.ndjson`; Stage 3B gated `False` | **DOE-89** (Phase 3A framing, gated 3B decode) | `PRODUCER-CONTRACT.md` §1.2 (`DrlRefEvent`), §3.1–3.2 (Stage 3A vs 3B) | `test_openmuse_framing.py` (primary/secondary Stage 3A cleanly advances); Stage 3B stays disabled (`openmuse_drl_ref.py` absent until `fw 3.1.29` check) | **Stage 3A Implemented (`3B` disabled; `N14` physical gated)** |
| **Raw BLE Hex & `0x88` Trailing Bytes (Opt-In Debug)** | Implemented via `worker_io.py`, `macos_native.py`, `service.py` (`F09`/`F10` resolved in Cycle 006), `storage_guard.py` (`F16` resolved in Cycle 007), `capture/api.py` | **DOE-89** (backend command/ack/storage), **DOE-91** (NiceGUI admin toggle UI) | `CAPTURE-AND-PRIVACY-CONTRACT.md` §2, §3 (`set_raw_debug`, `debug_raw_ble.ndjson`, per-destination `validate_private_output_path`) | `test_raw_debug_privacy.py`, `test_service.py`, `test_worker_io.py`, `test_macos_native.py`: `F09`/`F10`/`F16` resolved | **`F09`/`F10`/`F16` resolved for reviewed software cases** |
| **5 EEG Bands (Abs `µV²`, `log10`, Rel) & Session Score (`[0..1]`)** | Implemented in `bands_v2.py` (`F11` resolved), `live_runner.py` (`F13` resolved in Cycle 007), `telemetry_review.py` (`F19` resolved in Cycle 008) + `analysis/api.py`; `welch_psd.py` & `spectral.py` intact | **DOE-89** (Phase 4) | `DERIVED-ANALYTICS-CONTRACT.md` §1, §3 (`spectral_bands_v2` `512/64`, `session_score_v1`, `LiveTelemetryAnalytics`, `telemetry-reviews`), `CAPTURE-AND-PRIVACY-CONTRACT.md` §3 (`_publish` temp ownership) | `test_bands_v2.py`, `test_live_runner.py`, `test_telemetry_reviews.py` (F19 sentinel/collision/fsync/link/concurrent publish & hash invariance), `test_observation_review.py` | **Resolved for reviewed software cases (`F11`/`F13`/`F14`/`F19` Cycle 008)** |
| **Artifact Candidates (`blink`, `jaw_clench`, `head_motion`)** | Implemented in `detectors_v1.py` + causal queued IMU/EEG alignment in `live_runner.py` (`F12` resolved); `sync_anchors.py` untouched | **DOE-89** (Phase 4) | `DERIVED-ANALYTICS-CONTRACT.md` §2.1–2.3, §3 (`detectors_v1@1.0.0`, `sync_anchors.py` untouched) | `test_detectors_v1.py`, `test_live_runner.py`, `test_telemetry_reviews.py` | **`F12` resolved for reviewed software cases (Cycle 006)** |
| **Electrode Contact / Fit Quality (`N14`-Gated)** | Implemented in `detectors_v1.py` (`contact_quality_candidate_v1`, `n14_validated=False`, `"signal_quality_unverified_n14_pending"`) | **DOE-89** (Phase 4 candidate metrics; physical `N14` gate) | `DERIVED-ANALYTICS-CONTRACT.md` §2.3.D (`contact_quality_candidate_v1`, `n14_validated: False`) | `test_detectors_v1.py`, `test_live_runner.py`: precedence checks, never emits `"good_contact"` | **Implemented (software-only `TODO N18`; `N14` hardware gated)** |
| **Vendor `DROPPED_*` / `QUANTIZATION`** | LibMuse-only; Athena discontinuity counters + `QUANTIZATION = not_applicable_on_athena` | **DOE-89** (discontinuity counters; `QUANTIZATION` N/A) | `PRODUCER-CONTRACT.md` §2.4 | `test_openmuse_framing.py`, `test_telemetry_capture.py`, `test_live_runner.py` | **Implemented (`QUANTIZATION` N/A; `N13` hardware gated)** |
| **Shared Bounded Hub (`TelemetryAdminHub`)** | Does not exist yet (`telemetry_hooks.py` producer boundary ready) | **DOE-90** | `PRODUCER-CONTRACT.md` §1.5 (consumer-neutral hook) | Deferred to `DOE-90` after `DOE-89` acceptance | **Deferred to DOE-90** |
| **Track 3 NiceGUI + Lichtblick + Phase 5 Display/Export** | Does not exist yet (backend CSV streams ready) | **DOE-91** | `CAPTURE-AND-PRIVACY-CONTRACT.md` §1.6 (backend CSV streams ready) | Deferred to `DOE-91` after `DOE-90` acceptance | **Deferred to DOE-91** |
| **Consumer "Calmness / Bird" Score & Barometric `PRESSURE`** | Not in headband/SDK | **None** *(permanently out of scope)* | `PRODUCER-CONTRACT.md` §1.5 (`permanently_unavailable`) | Explicit `permanently_unavailable` disclosure; zero fabrication | **Permanently unavailable** |

---

## 4. Phased Implementation Sequence & Rollback Plan (`DOE-89`, After Approval)

Execute strictly in order once the user grants explicit implementation approval:

1. **Phase 1 — Bounded Framing, `CONTROL` & Additive Worker Protocol:**
   - Add `openmuse_framing.py` (pre-validator + variable `0x88` + `0x53` Stage 3A skip + `PacketIntegrityTracker`), `openmuse_control.py`, and `telemetry_hooks.py`.
   - Extend `protocol.py` (`PacketTimingMeta` + additive events), `openmuse_packets.py`, `openmuse_session.py`, `worker_io.py` (`Output(1024)`, multi-command `Controls`), `macos_native.py` (`_queue(1024)`), and `service.py` (strict `LEGACY_EVENT_TYPES` retention + `TelemetryProducerObserver` dispatch).
   - **Verify Phase 1:** `uv run pytest backend/tests/acquisition/test_protocol.py backend/tests/acquisition/test_worker_io.py backend/tests/acquisition/test_openmuse_*.py backend/tests/acquisition/test_service.py`.
2. **Phase 2 — Multi-Stream Capture, Raw-Debug Command/Ack & Safeguards:**
   - Extend `capture/models.py`, `capture/writer.py` (`TelemetryStreamWriter`), `capture/manager.py` (common origin, `manifest_schema_version: 2`, multi-file `_recover`), `capture/telemetry_readers.py`, and `capture/api.py` (`POST /debug-raw`, `POST /query-control-status`, `GET /streams/{name}.csv`).
   - **Verify Phase 2:** `uv run pytest backend/tests/acquisition/test_capture*.py backend/tests/acquisition/test_recording_storage.py`.
3. **Phase 3 — `0x53` Stage 3A/3B & Authorized Live `MS-03` Inspection:**
   - Stage 3A is complete in Phase 1–2 (`DrlRefEvent` `undecoded_pending_spec`).
   - Only with explicit live hardware authorization: run bounded `MS-03` (`fw 3.1.29`) opt-in debug capture to inspect `0x53` bytes, `0x88` trailing bytes, and `CONTROL` framing against the pinned `eugenehp/muse-rs` (`0293bc791c2c53a1c5a2c4e1047bbcc4f5836d2a`, `Apache-2.0`) reference before enabling Stage 3B `openmuse_drl_ref.py` (`DRL_REF_CH0_RAW`/`DRL_REF_CH1_RAW`, `raw_u16_adc`).
4. **Phase 4 — Open Derived Analytics (`spectral_bands_v2`, `session_score_v1`, `detectors_v1`):**
   - Implement `backend/analysis/bands_v2.py`, `backend/analysis/detectors_v1.py`, `backend/analysis/live_runner.py`, and sibling `POST /api/captures/{id}/telemetry-reviews`.
   - **Verify Phase 4 + Full Portable Suite:** `npm run check:all && npm run build && npm run e2e` (using isolated temp DB & recording roots; never modifying `data/museboard.sqlite` or `recordings/`).
5. **Rollback / Undo Path:**
   - Export `MUSEBOARD_ENABLE_EXTENDED_TELEMETRY=0` (runtime/restart disable) or detach `TelemetryStreamWriter` / `LiveTelemetryAnalytics` / `telemetry_hooks` registrations. All legacy `samples.ndjson`, `samples.csv`, `markers.csv`, `ranges/*.csv`, SQLite tables, and v1 `Review` files remain 100% intact.

---

## 5. Proposed Physical Validation Protocols (`N13`, `N14`, `N17` — UNEXECUTED)

**Status:** **PROPOSED / UNEXECUTED.** Requires explicit user hardware authorization AND agreement on reference equipment and pass/fail tolerances before any trial. Passing `TODO N18` synthetic tests never satisfies these gates.

### 5.1 Proposed `N13` Protocol (Timing, Loss/Order & Scaling)
- **Prerequisite:** Agreed external reference timing source (e.g., hardware photodiode/TTL pulse injected or synchronized reference audio/click event logged against monotonic reference, OR calibrated external signal generator for scaling).
- **Candidate acceptance targets to agree before trial:**
  1. **Scaling:** known calibration sine (`50 µVpp` / `100 µVpp` @ `10 Hz` into bench input if hardware fixture available, or explicit `unvalidated_without_bench_phantom` scope) agrees within `±5%` amplitude.
  2. **Effective rate & drift:** mean decoded EEG sample rate over 5 min within `256.0 ± 0.5 Hz` (`±0.2%`) against host monotonic elapsed time across gap-free segments; zero unexplained `continuity_epoch` breaks when device sits within 1 m line-of-sight.
  3. **Discontinuity honesty:** intentional RF shielding (brief Faraday cover / distance walk) triggers explicit `inferred_packet_skip` / `ambiguous_gap_or_reset` + `discontinuities.ndjson` rows without synthesizing missing samples and invalidates spanning derived windows.

### 5.2 Proposed `N14` Protocol (Electrode Contact & Artifact Separation)
- **Trial sequence (labeled via dashboard range/point markers):**
  1. `baseline_fit` (`60 s`): fit `MS-03` cleanly on forehead/ears, settle `15 s`.
  2. `deliberate_blinks_and_jaw` (`30 s`): 5 deliberate blinks + 3 jaw clenches while fit remains seated.
  3. `lift_tp9`, `lift_af7`, `lift_af8`, `lift_tp10`, `lift_ref_band` (`20 s` each, separated by `15 s` `restore_fit` segments).
- **Candidate pass/fail criteria to agree before trial:**
  - `unverified_candidate_poor` triggers on lifted electrode segment (`>= 80%` of windows in lifted range) via flat/railing/high-mains/`0x53` metrics, and clears back to `nominal` within `<= 5 s` of `restore_fit`.
  - Seated `deliberate_blinks_and_jaw` triggers `blink_candidate_v1` / `jaw_clench_candidate_v1` without persistently misclassifying contact as poor after artifact passes.
  - Until this physical trial passes and is recorded, UI/API MUST keep `n14_validated = False` and `"signal_quality_unverified_n14_pending"`.

### 5.3 `N17` Power-Off / Keepalive Boundary
- `DOE-89` records `N17` open limits (unexplained mid-stream drops in `N10` at `129,546` and `16,748` samples and `8fe691b7` failure at `1,005,400` packets) and captures `BatteryEvent` + `ControlEvent` diagnostics to help distinguish battery depletion from BLE drops. `DOE-89` does **not** rewrite session keepalive behavior or claim `N17` resolved; keepalive changes remain separate work gated on reproducing unconnected vs. connected-idle vs. streaming power-off behavior.

---

## 6. Deferred Upstream Documentation Corrections (For Later Closeout Only)

Do **not** edit upstream docs during this packet-only design refinement pass. At authorized `DOE-89` closeout, apply these exact corrections:
1. [docs/MUSE-TELEMETRY-AND-CAPTURE-AUDIT.md](../../MUSE-TELEMETRY-AND-CAPTURE-AUDIT.md): replace `SciPy/MNE` mentions with `NumPy 2.5.5 / SciPy 1.18.1` (`MNE` is not installed); remove the claim that `pkt_index`/`subpkt_index` replaces `QUANTIZATION`; note `0x88` `data_len=188` vs `188–230 B` variable handling.
2. [docs/bluetooth/VALIDATION-TODO.md](../../bluetooth/VALIDATION-TODO.md#L7) & [docs/PROCESS.md](../../PROCESS.md#L153): update stale `backend/tests/labs/test_openmuse_pending.py` path to [backend/tests/acquisition/test_openmuse_pending.py](../../../backend/tests/acquisition/test_openmuse_pending.py).
3. [docs/CAPABILITY-MAP.md](../../CAPABILITY-MAP.md): add `DOE-89` new modules (`openmuse_framing.py`, `openmuse_control.py`, `telemetry_hooks.py`, `telemetry_readers.py`, `bands_v2.py`, `detectors_v1.py`, `live_runner.py`, optional `openmuse_drl_ref.py`) with URL + pinned commit hashes and rollback seams.

---

## 7. Implementation Readiness & Verification Checklist

- [x] **Design gate:** Independent Codex Cycle 004 (`2026-12-09T08:52:44-06:00`) → `ready_for_user_implementation_approval` → explicit user software-only approval (`"Yes, proceed."`, `2026-12-09T09:28:27-06:00`).
- [x] **Phase 1–2 & Stage 3A portable tests (`TODO N18`):** `test_protocol.py`, `test_worker_io.py`, `test_openmuse_packets.py`, `test_openmuse_framing.py`, `test_openmuse_control.py`, `test_openmuse_session.py`, `test_service.py`, `test_capture*.py`, `test_telemetry_capture.py`, `test_raw_debug_privacy.py`, `test_macos_native.py`, `test_openmuse_wire_integration.py`, `test_recording_storage.py` *(independently accepted in Cycle 008 `2026-12-09T17:59:22-06:00` for software-only slice; physical gates open)*.
- [x] **Phase 4 portable tests (`TODO N18`):** `test_bands_v2.py`, `test_detectors_v1.py`, `test_live_runner.py`, `test_telemetry_reviews.py`, `test_observation_review.py` & `test_review_api.py` (v1 non-regression) *(independently accepted in Cycle 008 `2026-12-09T17:59:22-06:00`)*.
- [x] **Full portable repo checks:** `npm run check:all` (`277` Python passed, `4` unchanged physical skips, `89.33%` coverage; `48` frontend files/`218` passed), `npm run build` (`431 ms`), `npm run e2e` (`10 passed` in `1.3 min`) independently verified in Cycle 008 (`Node 24.21.0`, isolated temp `MUSEBOARD_DB` & `MUSEBOARD_RECORDINGS_ROOT`; earlier failed browser runs retained as historical evidence).
- [ ] **Authorized Phase 3 live `MS-03` inspection & Stage 3B `0x53` verification** *(moved by user authorization to Linear `DOE-92`; `stage3b_enabled=False`, `fw 3.1.29` incoming `CONTROL` framing + applicable `0x88` inspection open)*.
- [ ] **Authorized physical `N13`, `N14`, & `N17` trials + bench/RF concessions** *(moved by user authorization to Linear `DOE-92`; live `N14` marker-labeled trial + informal blink/click `N13` runnable with `MS-03`, while sub-ms photodiode, bench phantom µV scaling, Faraday RF drops, Stage 3B volts, and `N17` keepalive are documented `# TODO (DOE-92)` concessions)*.
- [x] **DOE-89 Closeout & `DOE-90` Handoff Ready:** upstream docs (`MUSE-TELEMETRY-AND-CAPTURE-AUDIT.md`, `VALIDATION-TODO.md`, `PROCESS.md`, `CAPABILITY-MAP.md`), Linear `DOE-92` backlog & `DOE-89` closeout, scoped `DOE-89` commit, and ready-to-paste `DOE-90` kickoff completed (awaiting user instruction to begin `DOE-90` / `DOE-91`).
