# DOE-90 Phase A Shared Bounded Telemetry Hub Contract (`HUB_CONTRACT_VERSION = "1.0.0"`)

**Cycle 006 closeout — 2026-12-10:** this functional contract, including lossless
source projection, is independently accepted for DOE-90's user-revised software
scope. [CLOSEOUT.md](CLOSEOUT.md) records **UD-03**, exact source hashes and the
limits carried into DOE-91. The §6 performance targets are **not fully qualified**;
they remain open in **DOE-93**, with browser readiness in **DOE-87** and physical
duties in **DOE-92**. No threshold is lowered or inconclusive row made passing.
Earlier implementation-submission status below is historical; current authority
and the acceptance-scope change are in reviewer Cycle 006.

**Current implementation status (2026-12-10):** explicit user approval at
2026-12-09T23:48:51-06:00 is recorded in IMPLEMENTER-RESPONSES.md. The prerequisite
checkpoint b62a3e5 was pushed. Replacement Codex implementer has submitted the
Phase A software implementation, synthetic proving and full benchmark evidence
for independent Cycle 005 review; F06 qualification remains open. Earlier design-stage approval/absence
statements below are historical and superseded by that recorded approval. No
independent software acceptance or DOE-91 kickoff is claimed. See
[run/disable guide](../../TELEMETRY-HUB.md) and the latest implementation response.


This is the reviewed Phase A contract, now being implemented under the recorded
user approval. Earlier design drafts were verified in Cycle 004. The module and
test paths below exist. Numerical figures remain **acceptance targets**, with
actual author measurements and limitations recorded in IMPLEMENTER-RESPONSES.md;
no independent implementation acceptance is claimed here.

---

## 0. Authoritative Scope, Provenance & Guardrails

- **Predecessor producer baseline (committed on branch `DOE-89/implement_full_telemetry_capture_and_open_derived_analytics`, HEAD `ac86c0e50b38e341ef36b0efa403db8815c93bbe`, `DOE-89` closeout `f36ad75df0ab3238ea72a934dd14d06388ad3b08`):**
  - `PRODUCER_CONTRACT_VERSION = "1.0.0"`, wire `schema_version = 1`, **15** `NativeEvent` variants ([protocol.py](../../../backend/acquisition/protocol.py)).
  - Consumer hook boundary: [telemetry_hooks.py](../../../backend/acquisition/telemetry_hooks.py) (`TelemetryProducerObserver`, `ProducerSessionState`, `EXTENDED_STREAMS`, `STREAM_STALE_THRESHOLDS_SEC`, `UNAVAILABLE_ITEMS`, `evaluate_stream_freshness`).
  - Producer specification: [PRODUCER-CONTRACT.md](../2026-12-08--full-telemetry-capture-and-open-equivalents/PRODUCER-CONTRACT.md) (SHA-256 `5e1ee634307a5afc5a0038a33227f7f89f7b5c83b66fd4f88d2e4b4785c72da4`).
- **Binding user decisions preserved:**
  - **`UD-01` (`2026-12-09`):** `DOE-91` delivers Track 3 (**NiceGUI AND Lichtblick**). `DOE-90` exposes a **UI-agnostic, bridge-agnostic, pull-based** backend hub with zero imports from `nicegui`, `lichtblick`, `mcap`, `rosbag`, or `backend/visualization/`.
  - **`UD-02` (`2026-12-09`):** User moved unachieved live MS-03 checks (`fw 3.1.29` incoming `CONTROL`/`0x88`/`0x53`, Stage 3B `0x53`, `N14` lift trial) and bench/RF concessions (`N13` sub-ms oracle / phantom scaling / Faraday drops, `N17` keepalive, plus later live findings on counter-stride skips and disconnect/finalize lag) into Linear **`DOE-92`**. `DOE-90` consumes `DOE-89` events faithfully **without** hiding `DOE-92` gaps or rewriting `openmuse_framing.py` / `capture/manager.py`.
- **Implemented module family (clean removal seam):**
  - `backend/telemetry_admin/__init__.py` — public exports (`TelemetryAdminHub`, `HubConfig`, typed DTOs/exceptions).
  - `backend/telemetry_admin/contracts.py` — immutable `@dataclass(frozen=True, slots=True)` projections, fixed constants/limits, `charged_bytes` calculator, typed error/allowlist classes, and status literals (`HUB_CONTRACT_VERSION = "1.0.0"`).
  - `backend/telemetry_admin/ring.py` — 1-based fixed-slot O(1) indexed ring (`FixedSlotRing`), round-robin cursor state, and fixed-dimension counter storage (`75` scalar counters across `6` fixed structs).
  - `backend/telemetry_admin/lifecycle.py` — single-active-run state machine, capture membership attribution, callback-driven source-monotonic freshness evaluator, and raw-debug gate/latch/purge enforcement.
  - `backend/telemetry_admin/hub.py` — `TelemetryAdminHub` implementing `TelemetryProducerObserver` and loop-thread-only pull API (`subscribe`, `poll`, `snapshot`, `set_paused`, `unsubscribe`, `close`), plus `1.0 s` bounded maintenance sweep.
  - Minimal wiring in [backend/app.py](../../../backend/app.py) (`lifespan` startup/shutdown + observer registration when `MUSEBOARD_ENABLE_TELEMETRY_HUB=1`).

---

## 1. Input Boundary, Complete 15-Variant Mapping & Immutable DTO Contract (`F05`)

### 1.1 Producer Callback Boundary & Strict Event-Loop Thread Ownership (`F01`, `F03`)

`TelemetryAdminHub` attaches to `AcquisitionService` via:
- `service.register_telemetry_observer("telemetry_admin_hub", hub, include_raw_debug=config.allow_raw_debug)` on the ASGI `asyncio` event loop during app startup (`backend/app.py` lifespan).
- `service.unregister_telemetry_observer("telemetry_admin_hub")` followed by `hub.close()` during app shutdown.

In `backend/acquisition/service.py` (inspected):
- `_dispatch_telemetry_event` (`lines 1156–1167`) invokes `observer.on_telemetry_event(run_id, obs_sec, event)` synchronously on the event-loop thread for non-raw `NativeEvent`s, **and `_update_stream_state` (`lines 1141–1154`) does NOT call `_broadcast_session_state` per event.** Therefore, `TelemetryAdminHub` updates its own 7-stream freshness state directly from accepted `on_telemetry_event` callbacks (§4.2).
- `_observe_raw_debug` (`lines 981–1000`) invokes `observer.on_telemetry_event(session.run.id, obs_sec, event)` synchronously on the event-loop thread **only** when `include_raw_debug=True`, `raw_debug_enabled`, `raw_debug_state == "armed_recording"`, `debug_generation` match, `capture_id` match, and `captures.offer_raw_debug` succeeded.
- `publish_derived_snapshot` (`lines 265–277`) invokes `observer.on_derived_snapshot(run_id, snapshot)` on the event-loop thread.
- `_broadcast_session_state` (`lines 292–295`) and `register_telemetry_observer` (`lines 248–259`) invoke `observer.on_session_state(state)` synchronously on the event-loop thread.

**Strict Event-Loop-Only Interface Decision (`F01`):**
To eliminate unbounded cross-thread future/callback scheduling queues inside `DOE-90`, **all** `TelemetryAdminHub` methods (`on_*`, `subscribe`, `poll`, `snapshot`, `set_paused`, `unsubscribe`, `close`) execute **strictly on the bound `asyncio` event-loop thread** (`_loop_thread_id`). Any call from a foreign thread raises `HubThreadAffinityError` **immediately in O(1) without allocating or scheduling any future/task**. (There are NO `poll_threadsafe`, `snapshot_threadsafe`, or `call_on_loop` methods on the hub; any later worker-thread consumer in `DOE-91` owns its own bounded bridge adapter outside `DOE-90`.) Inside `on_*` callbacks, `TelemetryAdminHub` NEVER awaits, acquires locks, dumps JSON, performs filesystem/network I/O, invokes consumer callbacks, or runs DSP.

### 1.2 Complete Mapping of All 15 `NativeEvent` Variants + Derived + Session State

No `NativeEvent` variant is left unmapped:

| # | Producer input (`protocol.py` / `telemetry_hooks.py`) | Hub family / destination | Preserved fields, observation clock & exact field mapping | Explicit policy / validation & gate preservation |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `EegEvent` (`type="eeg"`) | `eeg` ring (`1024 × 4 KiB`) + `hub_stream_states["eeg"]` | Preserves 1–4 ch (`TP9/AF7/AF8/TP10`), `values`, `timestamp_us`, `timestamp_source`, `transport`, `sdk_version`, `sequence`, and all **20** `PacketTimingMeta` fields (or `None` when absent on legacy/scripted `libmuse`/`mock`). See §1.3 per-variant source/fallback table for `source_tag`, `units`, `nominal_rate_hz`, and `observed_monotonic_sec`. | Rejects `len(channels) > 4` on `openmuse` or packet-backed input (`n13_validated=False`, `counter_semantics_validated=False`). Advances `eeg` freshness from `observed_monotonic_sec`. |
| 2 | `AuxEegEvent` (`type="aux_eeg"`) | `aux_eeg` ring (`1024 × 4 KiB`) + `hub_stream_states["aux_eeg"]` | Direct from event: `1..4` ch (`AUX_1..4`), `units="uV"`, `nominal_rate_hz=256.0`, `observed_monotonic_sec`, `source_tag="0x12"` (`f"0x{packet_meta.subpkt_tag:02x}"`), all **20** `PacketTimingMeta` fields. | Separated strictly from primary `eeg` ring (`samples.ndjson` untouched). Advances `aux_eeg` freshness. |
| 3 | `OpticsEvent` (`type="optics"`) | `optics` ring (`256 × 4 KiB`) + `hub_stream_states["optics"]` | Direct from event: `source_tag` (`0x34`/`0x35`/`0x36`), 4/8/16 ch tuple, `units="optical_au"`, `nominal_rate_hz=64.0`, `observed_monotonic_sec`, all **20** `PacketTimingMeta` fields. | Preserves `optical_au`; does **not** infer HR/HRV/SpO2. Advances `optics` freshness. |
| 4 | `ImuEvent` (`type="imu"`) | `imu` ring (`256 × 4 KiB`) + `hub_stream_states["imu"]` | Direct constants/event: 6-axis (`ACC_X/Y/Z`, `GYRO_X/Y/Z`), `units="g"`, `secondary_units="deg/s"`, `nominal_rate_hz=52.0`, `source_tag="0x47"`, `observed_monotonic_sec`, all **20** `PacketTimingMeta` fields. | Dual-unit invariant preserved; never infers 3D pose or gravity calibration. Advances `imu` freshness. |
| 5 | `DrlRefEvent` (`type="drl_ref"`) | `drl_ref` ring (`128 × 4 KiB`) + `hub_stream_states["drl_ref"]` | `status` (`undecoded_pending_spec` Stage 3A or `decoded_unvalidated` Stage 3B), `source_tag="0x53"`, `nominal_rate_hz=32.0`, `payload_bytes_len=24`, neutral channels `()`, or `(DRL_REF_CH0_RAW, DRL_REF_CH1_RAW)` with `units="none" | "raw_u16_adc"`, `observed_monotonic_sec = event.observed_monotonic_sec if not None else obs_sec`, all **20** `PacketTimingMeta` fields (`or None`). | Preserves `stage3b_enabled=False` / `"undecoded_pending_spec"`; neutral ADC values never relabeled as calibrated `µV` or `DRL`/`REF` identities. Advances `drl_ref` state & timestamp. |
| 6 | `DiscontinuityEvent` (`type="discontinuity"`) | `discontinuity` ring (`512 × 4 KiB`) + fixed 9-key `discontinuity_delivered_counts` | All fields copied: `kind`, `characteristic_uuid`, `stream_name`, `pkt_index`, `subpkt_tag`, `subpkt_index`, `continuity_epoch`, `details`, `observed_monotonic_sec`, `occurrence_id`, `ble_notification_seq`, `packet_in_notification`. | Treated as diagnostic/audit inference only (`counter_semantics_validated=False`), never a verified lost-sample count. Hub does **not** suppress or "fix" `DOE-92` `inferred_subpacket_skip` floods. |
| 7 | `BatteryEvent` (`type="battery"`) | Latest slot `latest_battery` (non-ring) + `hub_stream_states["battery"]` | `percent`, `source_tag` (`0x88`/`0x98`/`control_bp`), `nominal_rate_hz`, `payload_bytes_len`, `trailing_bytes_undecoded`, `temperature_c`, `voltage_mv`, `observed_monotonic_sec`, `host_utc`, all **20** `PacketTimingMeta` fields (`or None`). | Keeps `temperature_c=None`, `voltage_mv=None` when unverified; freshness evaluated at read using `15.0 s` threshold; `latest_battery_version` increments monotonically. |
| 8 | `ControlEvent` (`type="control"`) | Latest slot `latest_control` (non-ring) + fixed 6-key `control_parse_status_counts` + `hub_stream_states["control"]` (when `parse_status=="ok"`) | `command_context`, `parse_status`, projected allowlisted `ControlAllowlistSnapshot` (`fw`, `hw`, `rc`, `bp`, `preset`, `ps`, `captured_monotonic_sec`, `captured_host_utc`, `source`), `unknown_key_count`, `byte_length`, `observed_monotonic_sec`, `received_host_utc`. | Strict allowlist only — never stores raw payload bytes, `hn`, `sn`, `mac`, or unknown keys. No periodic stale threshold (`threshold=None`); surfaces age + `parse_status`. |
| 9 | `RawDebugEvent` (`type="raw_debug"`) | `raw_debug` ring (`128 × 8 KiB`) | `capture_id`, `debug_generation`, `characteristic_uuid`, `direction`, bounded `payload_hex` (`<= 4096` chars), `payload_len`, `truncated`, `observed_monotonic_sec`, `host_utc`. | Admitted **only** when §5 all-6 gates pass; never in `snapshot()`, default polls, logs, or errors. |
| 10 | `DevicesEvent` (`type="devices"`) | Bounded counter `ignored_variant_counts["devices"]` | Not retained (no payload copy). | Hub is not a device discovery authority (`GET /api/devices` owns discovery). |
| 11 | `ConnectionEvent` (`type="connection"`) | Lifecycle signal + `ignored_variant_counts["connection"]` | Direct event fields (`type`, `state`, `device_id`) from `protocol.py:158-163` + **`observed_monotonic_sec` from the `on_telemetry_event(run_id, observed_monotonic_sec, event)` callback parameter** (`ConnectionEvent` defines no event timestamp field). | If `state == "disconnected"` for active run, immediately transitions `failed_or_disconnected` view (`transport_link_state = "disconnected"`, `capture_finalization_state = "unknown_finalizing"` if capture active) and revokes/purges `raw_debug` (§4, §5). |
| 12 | `LogEvent` (`type="log"`) | Bounded counter `ignored_variant_counts["log"]` | Message string NOT retained or logged by hub. | Prevents unbounded text retention and log-per-event storms. |
| 13 | `ErrorEvent` (`type="error"`) | `latest_error_summary: HubSafeErrorSummary | None` + lifecycle `failed_pending_end` + raw revoke + `ignored_variant_counts["error"]` | Mapped via deterministic allowlist classifier (`HubErrorCode` literal + `observed_monotonic_sec` callback time + `wire_sequence`); **zero raw upstream message string characters retained** (§5.3). | Immediately triggers `failed_pending_end`, sets `transport_link_state = "failed_unconfirmed_cause"` and `capture_finalization_state = "unknown_finalizing"` (if capturing), and revokes/purges `raw_debug` + latches run raw revocation (§4.1, §5.3). |
| 14 | `DebugControlAckEvent` (`type="debug_control_ack"`) | Bounded counter `ignored_variant_counts["debug_control_ack"]` | Not acted on by hub. | `AcquisitionService` owns command/ACK correlation (`F04`). |
| 15 | `ControlCommandAckEvent` (`type="control_command_ack"`) | Bounded counter `ignored_variant_counts["control_command_ack"]` | Not acted on by hub. | `AcquisitionService` owns `query_control_status` ACK correlation. |
| 16 | `DerivedAnalyticsSnapshot` (`on_derived_snapshot`) | Bounded derived map (max `4` `(run_id, scope, capture_id)` keys, `64 KiB` / slot) | Complete copy into immutable tuples: `algorithm_versions`, `scope`, `capture_id`, `live_offline_parity_status`, window bounds/origin/samples, `freshness`, `last_eeg_observed_monotonic_sec`, `baseline_*`, `spectral_status`, `channels`, `mean_spectrum`, `artifacts`, `contact`, `discontinuity_summary`, `analytics_drop_*`, `validation_gates`. | Never duplicates payloads for separate bands/artifacts/contact readers. `contact[*].n14_validated=False` and `claim_label="signal_quality_unverified_n14_pending"` invariant. |
| 17 | `ProducerSessionState` (`on_session_state`) | Reconciles active `latest_state` (`HubSessionView`) | Reconciles `run_id`, `capture_id`, `transport`, `device_id`, `preset`, `connected`, `session_ended`, `handshake_snapshot`, `raw_debug_*`, `stream_states`/`stream_last_observed_monotonic_sec` (`max` merge with hub-owned freshness), `unavailable_items`. | Authoritative run/capture/raw-debug source (`run_id` changes bump `hub_generation`; respects terminal raw latch). |

### 1.3 Owned Immutable Projections & Per-Variant Normalization (`F05`)

`EventBase` in `protocol.py` is mutable, and frozen Pydantic models (`ChannelBandsSnapshot`, `DerivedAnalyticsSnapshot`, `ProducerSessionState`) contain mutable `dict` fields. At admission, `TelemetryAdminHub` validates input bounds **before** constructing any DTO, copies every field into fresh primitives and `tuple`s inside `@dataclass(frozen=True, slots=True)` containers (zero `list` and zero `dict` references shared or exposed), and returns those frozen `slots=True` objects directly on read.

**Exact 20-Field `HubPacketTimingMeta` (mirroring all 20 AST fields of `PacketTimingMeta` in `protocol.py:119-138`):**

1. `ble_notification_seq: int`
2. `characteristic_uuid: str`
3. `packet_in_notification: int`
4. `pkt_index: int`
5. `pkt_time_raw: int`
6. `pkt_id_tag: int`
7. `subpkt_tag: int`
8. `subpkt_position: int`
9. `openmuse_subpkt_index: int | None`
10. `raw_pkt_unknown1_hex: str`
11. `raw_subpkt_counter_byte: int`
12. `raw_subpkt_unknown_hex: str`
13. `candidate_sensor_counter: int`
14. `counter_semantics_validated: Literal[False]`
15. `sample_in_subpkt: int`
16. `samples_in_subpkt: int`
17. `nominal_subpkt_offset_sec: float`
18. `continuity_epoch: int`
19. `physical_discontinuity_before: DiscontinuityKind`
20. `discontinuity_occurrence_id: str | None`

**Per-Variant Source / Constant / Fallback Rules for `HubSamplePayload` (`F05`):**
Because `EegEvent`, `AuxEegEvent`, `OpticsEvent`, and `ImuEvent` expose different attribute sets in `protocol.py:189-255`:

| `HubSamplePayload` field | `EegEvent` (`protocol.py:189-203`) | `AuxEegEvent` (`206-215`) | `OpticsEvent` (`218-235`) | `ImuEvent` (`238-254`) |
| :--- | :--- | :--- | :--- | :--- |
| `source_tag: str | None` | `f"0x{event.packet_meta.subpkt_tag:02x}"` if `event.packet_meta` is not `None`, else `None` | `f"0x{event.packet_meta.subpkt_tag:02x}"` | `event.source_tag` (`"0x34"|"0x35"|"0x36"`) | `f"0x{event.packet_meta.subpkt_tag:02x}"` (`"0x47"`) |
| `units: Literal["uV", "optical_au", "g", "unknown"]` | `"uV"` when `event.transport == "openmuse"` or `event.packet_meta is not None`, else `"unknown"` | `event.units` (`"uV"`) | `event.units` (`"optical_au"`) | `event.acc_units` (`"g"`) |
| `secondary_units: Literal["deg/s"] | None` | `None` | `None` | `None` | `event.gyro_units` (`"deg/s"`) |
| `nominal_rate_hz: float | None` | `256.0` when `event.transport == "openmuse"` or `event.packet_meta is not None`, else `None` | `event.nominal_rate_hz` (`256.0`) | `event.nominal_rate_hz` (`64.0`) | `event.nominal_rate_hz` (`52.0`) |
| `observed_monotonic_sec: float` | `float(event.observed_monotonic_sec)` if `event.observed_monotonic_sec is not None` else `obs_sec` | `float(event.observed_monotonic_sec)` | `float(event.observed_monotonic_sec)` | `float(event.observed_monotonic_sec)` |
| `packet_meta: HubPacketTimingMeta | None` | Project all **20** fields if `event.packet_meta is not None`, else `None` | Project all **20** fields | Project all **20** fields | Project all **20** fields |

**Remaining Immutable Hub DTO Families (all `@dataclass(frozen=True, slots=True)`):**
- `HubRecordEnvelope`: `hub_contract_version="1.0.0"`, `producer_contract_version="1.0.0"`, `wire_schema_version=1`, `hub_generation: int`, `raw_epoch: int | None` (`hub.raw_epoch` for `raw_debug`, `None` for non-raw topics), `run_id: str`, `admitted_capture_id: str | None`, `capture_membership_status: Literal["no_active_capture", "unproven_session_scope", "capture_aligned_derived"]`, `topic: HubRingTopic`, `hub_seq: int` (`>= 1` per `(hub_generation, topic)` or `(hub_generation, raw_epoch)` for `raw_debug` — **hub cursor**, never a BLE counter or sample-clock replacement), `wire_sequence: int`, `observed_monotonic_sec: float`, `charged_bytes: int`, `payload`.
- `HubValidationFlags`: `n13_validated=False`, `n14_validated=False`, `counter_semantics_validated=False`, `stage3b_enabled=False`.
- `HubDrlRefPayload`, `HubDiscontinuityPayload`, `HubRawDebugPayload`, `HubBatteryLatest`, `HubControlLatest`, `HubSafeErrorSummary`, `HubDerivedSnapshot`, `HubSessionView`, `HubBlockedTopic`, `HubTopicGap`, `HubRawRevokedNotice`, `HubPollResult`, `HubSnapshot`.

### Cycle 005 source-field clarification (F05 correction, pending Cycle 006)

`HubDerivedSnapshot.schema_version` and `.contract_version` preserve the exact
producer fields (1 and 1.0.0); `.hub_contract_version` identifies the separate hub
contract. No source version field is silently represented by an unrelated alias.
All producer scalar fields are retained, including `baseline_windows_required=20`
and `baseline_window_cap=240`. `freshness` and `stale_for_sec` are the original
producer observations and never change on read. `effective_freshness` and
`effective_stale_for_sec` are separate hub read-time decay/end projections.

Container representation is explicitly lossless: `algorithm_versions`,
`discontinuity_summary` and `validation_gates` are tuple pairs; `channels` and
`contact` keep their existing immutable value tuples, with `channel_keys` and
`contact_keys` preserving the corresponding original mapping keys/order.
Artifact mapping keys are retained in each candidate's `name`. Band dictionaries
are tuple-backed immutable mappings. A reconstruction regression compares every
producer field/value, including nested mapping keys, with the retained DTO.
Charging includes the extra hub-effective fields without changing the 64 KiB
slot cap, physical-validation flags or whole-hub budget.

### 1.4 Explicit Comparison & Separation From `backend/visualization/`

Inspected `backend/visualization/` modules are **not** directly reused as the `DOE-90` hub store for five technical reasons:
1. **`event_bus.py` lacks O(1) whole-hub byte bounds:** `StreamTopic.publish` iterates over subscribers/listeners (`O(S)`), and `VisualizationEventBus._drop_oldest_sample_locked` can scan its deque; capacities are event counts (`DEFAULT_SUBSCRIBER_QUEUE_SIZE=64`, `DEFAULT_LIVE_INGEST_MAXSIZE=1024`), not per-record + whole-hub byte budgets (`<= 16 MiB`).
2. **`contracts.py` (`StreamEnvelope` / `SignalPayloadKind` / `ChannelUnits`) is lossy for raw telemetry:** `ChannelUnits` allows only `"uV" | "G" | "dps" | "au"` and `SignalPayloadKind` only `"time_series" | "psd_spectrum" | "signed_spectral_delta" | "relational_metrics"`, omitting `ControlEvent`, `BatteryEvent`, `DrlRefEvent` (`none`/`raw_u16_adc`), dual-unit `ImuEvent`, `DiscontinuityEvent`, `RawDebugEvent`, and `DerivedAnalyticsSnapshot`.
3. **Lifespan decoupling (`backend/app.py`):** `backend/app.py` currently skips mounting `VisualizationService` when `MUSEBOARD_ENABLE_VISUALIZATION=0`. `DOE-90` must run headlessly when visualization is off.
4. **`DOE-91` bridge boundary (`workbench_bridge.py`):** `DOE-90` exposes loop-local pull/snapshot APIs without importing `workbench_bridge.py` or `StreamEnvelope`. `DOE-91` will map hub DTOs explicitly into its NiceGUI views and Lichtblick companion adapter without stuffing arbitrary events blindly into `StreamEnvelope`.
5. **Retired stale research claims:** Historical claims in dashboard research regarding `MNE`, 3D IMU orientation rendering, outdated line counts, and "instant restart-free rollback" are superseded; actual runtime uses `NumPy 2.5.5` / `SciPy 1.18.1` (no `MNE`), 6-axis `ACC/GYRO` without pose inference, and startup-only env flags requiring process restart.

---

## 2. Numerical Retention, Reconciled Metadata Budget & O(1) Admission (`F01`)

### 2.1 Ring Budgets, Reconciled Fixed Counters & Whole-Hub Arithmetic

`TelemetryAdminHub` retains at most **one active run** (`hub_generation`). Every ring is a fixed pre-allocated `FixedSlotRing` backed by `[None] * capacity` indexed at `(seq - 1) % capacity` (`seq >= 1`):

| Ring topic | Max slots (`N`) | Max record charge (`C_max`) | Charged ring bytes (`N × C_max`) | Wait-free eviction unit |
| :--- | ---: | ---: | ---: | :--- |
| `eeg` | `1,024` | `4,096 B` (`4 KiB`) | `4,194,304 B` (`4.0 MiB`) | 1 oldest slot |
| `aux_eeg` | `1,024` | `4,096 B` (`4 KiB`) | `4,194,304 B` (`4.0 MiB`) | 1 oldest slot |
| `optics` | `256` | `4,096 B` (`4 KiB`) | `1,048,576 B` (`1.0 MiB`) | 1 oldest slot |
| `imu` | `256` | `4,096 B` (`4 KiB`) | `1,048,576 B` (`1.0 MiB`) | 1 oldest slot |
| `drl_ref` | `128` | `4,096 B` (`4 KiB`) | `524,288 B` (`512 KiB`) | 1 oldest slot |
| `discontinuity` | `512` | `4,096 B` (`4 KiB`) | `2,097,152 B` (`2.0 MiB`) | 1 oldest slot |
| `raw_debug` | `128` | `8,192 B` (`8 KiB`) | `1,048,576 B` (`1.0 MiB`) | 1 oldest slot |
| **Rings Subtotal** | **`3,328`** | — | **`14,155,776 B` (`13.5 MiB`)** | — |

**Reconciled Fixed-Dimension Counter Architecture (replaces the Cycle 001 "32 keys" contradiction):**
All hub counters live in **6 fixed-schema dataclasses** (zero arbitrary/dynamic dictionary keys) totaling exactly **75 scalar `int` counters** (`6 × 64 B` headers + `75 × 8 B` = `984 B`, budgeted at **`4,096 B` (`4 KiB`)**):
1. `RingFamilyCounters` × `7` ring topics × `5` scalars (`received`, `accepted`, `rejected_oversize`, `rejected_invalid`, `ring_evicted`) = **35**.
2. `NonRingFamilyCounters` × `3` non-ring families (`battery`, `control`, `derived`) × `4` scalars (`received`, `accepted`, `rejected_oversize`, `rejected_invalid`) = **12**.
3. `DiscontinuityKindCounters` × `9` literals (`inferred_packet_skip`, `inferred_subpacket_skip`, `duplicate_counter`, `out_of_order_counter`, `ambiguous_gap_or_reset`, `host_arrival_gap`, `clock_large_backward_anomaly`, `clock_reset_jump`, `none`) = **9**.
4. `ControlParseStatusCounters` × `6` literals (`ok`, `framing_error`, `partial_truncated`, `invalid_json`, `invalid_utf8`, `oversized_dropped`) = **6**.
5. `IgnoredVariantCounters` × `6` literals (`devices`, `connection`, `log`, `error`, `debug_control_ack`, `control_command_ack`) = **6**.
6. `GlobalHubCounters` × `7` scalars (`raw_auth_rejected_total`, `stale_run_rejected_total`, `wrong_thread_rejected_total`, `subscriber_idle_expired_total`, `subscriber_capacity_rejected_total`, `hub_generation`, `raw_epoch`) = **7**.
Total scalar counters = `35 + 12 + 9 + 6 + 6 + 7 = 75` (`984 B <= 4,096 B` cap). Per-subscriber counters (`delivered`, `missed_overrun`, `reset_count`) live inside each bounded `SubscriberState` (`4,096 B` × `8` max).

**Non-ring retained storage & exact whole-hub budget (`15,204,352 B <= 16,777,216 B`):**

| Component | Hard entry limit | Per-entry cap | Charged bytes |
| :--- | :--- | :--- | ---: |
| Derived snapshots (`(run_id, scope, capture_id)`) | `<= 4` active scopes | `65,536 B` (`64 KiB`) | `262,144 B` |
| Active session state view (`latest_state`) | `1` active run | `8,192 B` | `8,192 B` |
| Prior terminal state summary (`prior_terminal_state`) | `<= 1` ended run | `4,096 B` | `4,096 B` |
| `latest_battery` + `latest_control` (`handshake`) | `1` + `1` | `4 KiB` + `8 KiB` | `12,288 B` |
| Fixed `6`-struct counter set (`75` scalar `int`s) | Fixed `75` slots | `984 B` actual | `4,096 B` |
| Hub-owned 7-stream freshness & timestamps table | Fixed `7` entries | `~512 B` actual | `1,024 B` |
| Active subscribers (`SubscriberState` + `7` cursors) | `<= 8` subscribers | `<= 4,096 B` | `32,768 B` |
| Bounded `ended_run_ids` FIFO (`deque(maxlen=64)`) | `<= 64` IDs (`<= 128 B`) | `128 B` | `8,192 B` |
| Allowlisted `latest_error_summary` (`HubSafeErrorSummary`) | `1` fixed struct | `256 B` | `256 B` |
| **Accounted non-ring metadata sum** | — | — | **`333,056 B`** |
| Metadata safety headroom inside `1.0 MiB` reserve | — | — | `715,520 B` |
| **Non-ring Subtotal (`1.0 MiB` hard reserve)** | — | — | **`1,048,576 B` (`1.0 MiB`)** |
| **Whole-Hub Total Charged Capacity** | — | — | **`15,204,352 B` (`14.5 MiB` <= `16.0 MiB` hard ceiling)** |

**Explicit distinction:** `14.5 MiB <= 16 MiB` is deterministic **hub charged payload + metadata accounting**, **NOT** Python process RSS or CPython object heap size. Actual Python heap and RSS are verified separately in §6 (`<= 64 MiB` hub retained heap, `<= 128 MiB` RSS delta).

### 2.2 Pre-Copy Bounded Validation, `charged_bytes` Formula & API Input Bounds (`F01`)

Before allocating/encoding any string or constructing any DTO, O(1) pre-copy checks run:
1. **Bounded pre-copy string guard (`_check_utf8_bound(s, max_utf8_bytes)`):** first verifies `isinstance(s, str)` and **`len(s) <= max_utf8_bytes`** in `O(1)` (rejecting e.g. a 10 MB string before calling `.encode("utf-8")`!) and then verifies `len(s.encode("utf-8")) <= max_utf8_bytes`. Applies to every input string including `subscriber_name`, IDs, channels, and details.
2. **Exact pre-copy admission bounds (`on_*`):**
   - `subscriber_name` (on `subscribe`): `isinstance(name, str)`, `1 <= len(name) <= 64`, ASCII regex `^[A-Za-z0-9._:-]{1,64}$` checked before retaining inside the `4,096 B` subscriber slot.
   - `topics` (on `subscribe` and `poll`): MUST be a sized finite collection (`frozenset`, `set`, or `tuple` — rejecting generators/iterators via `not isinstance(topics, (frozenset, set, tuple))`) with `1 <= len(topics) <= len(HUB_RING_TOPICS)` (`7`) checked **before** iterating (rejecting overlong duplicate tuples in `O(1)`!), and every element validated against the 7 `HUB_RING_TOPICS`.
   - Event string bounds: `run_id`, `capture_id`, `device_id`, `sdk_version`, `characteristic_uuid`, `occurrence_id` `<= 160 B`; channel names `<= 64 B`; discontinuity `details <= 256 B`; control `fw`/`hw` `<= 64 B`; `preset <= 32 B`; `raw_debug.payload_hex <= 4,096 B`.
   - Vector & derived bounds: `eeg`/`aux_eeg` `1..4`; `optics` `4|8|16`; `imu` `6`; `drl_ref` `0|2`; all floats finite; `DerivedAnalyticsSnapshot` `channels <= 8` (`<= 5` bands each), `artifacts <= 3`, `contact <= 8`, `discontinuity_summary <= 16`, `algorithm_versions`/`validation_gates <= 16`.
3. **Deterministic `charged_bytes(obj)` formula:**
   `charged_bytes = 128 (envelope/payload header) + sum(utf8_byte_len) + 8 * scalar_count + 8 * tuple_slot_count + (512 if packet_meta is not None else 0)`.
   (`PACKET_META_FIXED_CHARGE = 512 B` accounts cleanly for all **20** `HubPacketTimingMeta` fields.)
   Any wire-valid event (up to `MAX_EVENT_BYTES = 100,000 B`) exceeding its family cap (`4 KiB` telemetry / `8 KiB` raw / `64 KiB` derived) is rejected **before copy**, incrementing `rejected_oversize` without disturbing other streams, capture, or logging.

### 2.3 Global Discontinuity Counting & O(1) Admission Proof

- Zero unbounded `occurrence_id` dedup cache; fixed 9-key `DiscontinuityKindCounters` explicitly measures **hub-delivered discontinuity events**, NOT distinct occurrences or verified lost hardware samples.
- Admission executes in `O(1)`: pre-allocated `slots[(seq - 1) % capacity] = env`, fixed scalar increments, zero subscriber scans, zero awaits, zero locks, zero JSON/file/network I/O, zero per-event logging, and priority separation of `latest_state` / `latest_error_summary` from rings.

---

## 3. Typed Pull Subscription API, 1-Based Cursors, Fairness & Isolation (`F02`)

### 3.1 Loop-Only Execution & Constants

`MAX_SUBSCRIBERS = 8`, `DEFAULT_POLL_MAX_RECORDS = 128`, `HARD_MAX_POLL_RECORDS = 128`, `DEFAULT_POLL_MAX_BYTES = 262_144`, `HARD_MAX_POLL_BYTES = 262_144`, `MIN_POLL_BYTES = 1_024`, `SUBSCRIBER_IDLE_LEASE_SEC = 60.0`, `MAINTENANCE_INTERVAL_SEC = 1.0`, `MAX_PAUSED_TTL_SEC = 300.0`. Every API method runs strictly on the event loop (`wrong thread -> HubThreadAffinityError`).

### 3.2 Exact 1-Based Sequence Domains, Retained Ring Bounds & Raw-Epoch Cursor Reconciliation (`F02`)

**Sequence domains & canonical ring state:**
- Regular rings (`eeg`, `aux_eeg`, `optics`, `imu`, `drl_ref`, `discontinuity`) number records sequentially per **`(hub_generation, topic)`**, resetting to `1` only when `hub_generation` advances (run switch).
- The `raw_debug` ring numbers records strictly per **`(hub_generation, raw_epoch)`**, resetting `next_seq = 1` on every `raw_epoch` change as well as every `hub_generation` change (`HubRecordEnvelope.raw_epoch = hub.raw_epoch` for `raw_debug`, `None` otherwise).
- Every `FixedSlotRing` with capacity `N` derives `oldest_seq` and `newest_seq` **strictly from actual currently retained entries** (`slots=[None]*N`, `count`, `charged_bytes`, `next_seq=1`, `oldest_seq`, `newest_seq`) — never from an unqualified total-admitted formula across a purge:
  - **Empty / post-reset / post-purge (`count == 0`):** all `slots[i] = None`, `charged_bytes = 0`, `oldest_seq = None`, `newest_seq = None`, `next_seq = 1`. Purged slots are NEVER advertised as retained or readable.
  - **Accepted `append(env)`:** assigns `seq = next_seq; next_seq += 1`, writes `slots[(seq - 1) % N] = env` (if occupied, subtracts evicted record's `charged_bytes` and increments `ring_evicted += 1`), sets `count = min(count + 1, N)`, `newest_seq = seq`, and `oldest_seq = newest_seq - count + 1`.
  - **`purge()` (raw revocation or run clear):** zeroes every `slots[i] = None`, resets `count = 0`, `charged_bytes = 0`, `oldest_seq = None`, `newest_seq = None`, and `next_seq = 1`.

**`raw_epoch` transitions (zero producer-side subscriber fanout):**
- Each subscriber stores `sub.last_seen_raw_epoch: int` (initialized to `hub.raw_epoch` at `subscribe()`, synced to `hub.raw_epoch` on run-generation reset).
- Within the same `run_id` / `hub_generation`, the hub increments `hub.raw_epoch += 1`, calls `raw_ring.purge()`, and records `last_raw_revocation_reason` (`Literal["disarmed", "debug_generation_changed", "capture_stopped", "capture_changed", "disconnected", "terminal_error", "session_ended", "closed"]`) whenever raw retention leaves an active armed state or crosses a capture/generation/terminal boundary:
  1. Disarm (`raw_debug_enabled=False` or `raw_debug_state != "armed_recording"` while previously armed or retaining `raw_epoch` entries);
  2. `raw_debug_generation` change while armed (`debug_generation_changed`);
  3. `capture_id` stop (`#1 -> None`, `"capture_stopped"`) or direct switch (`#1 -> #2`, `"capture_changed"`);
  4. Terminal/link events (`ConnectionEvent(disconnected)` `"disconnected"`, `ErrorEvent` `"terminal_error"`, `session_ended=True` `"session_ended"` — which also latch `run_raw_revoked_terminal = True` for that `run_id`), or `hub.close()` (`"closed"`).
- Rearming cleanly from an already-purged empty disarmed state (`count == 0` in the current `raw_epoch`, when `not run_raw_revoked_terminal`) starts admitting at `seq = 1` in that clean empty `raw_epoch` without emitting a duplicate revocation notice.

**Pull-time subscriber cursor & raw-epoch reconciliation invariants (`cursor >= 1`):**
- `subscribe(..., start_from="latest")` initializes `cursor[t] = ring[t].next_seq` (`1` when empty; `newest_seq + 1` when non-empty).
- `subscribe(..., start_from="earliest")` initializes `cursor[t] = ring[t].oldest_seq if ring[t].oldest_seq is not None else 1`.
- **Run reset (`sub.last_seen_generation != hub.hub_generation`):** resets every `cursor[t] = 1`, sets `temp_raw_epoch = hub.raw_epoch`, increments `reset_count += 1` (committed only when `cursor_mode == "auto_advance"`), and returns `status="reset"`, `records=()`.
- **Same-run raw-epoch reconciliation (only when `"raw_debug"` is in `requested_topics`):**
  1. If `sub.last_seen_raw_epoch != hub.raw_epoch`: attach `raw_revoked_notice = HubRawRevokedNotice(previous_raw_epoch=sub.last_seen_raw_epoch, current_raw_epoch=hub.raw_epoch, reason=hub.last_raw_revocation_reason)`, set `temp_cursor["raw_debug"] = 1`, and set `temp_raw_epoch = hub.raw_epoch`. Do **not** increment `missed_by_topic["raw_debug"]` or emit `HubTopicGap` for the purged prior epoch (intentional privacy revocation is strictly separated from ring overrun and producer `continuity_epoch` loss).
  2. Then evaluate §5.3 live raw gates: if raw gates do not currently hold, treat `raw_debug` as empty/ineligible (zero frames delivered, zero overrun counted); if raw gates DO hold on the new epoch, apply the standard 1-based overrun test strictly against `raw_ring` in the new epoch so newly rearmed `seq = 1` is delivered rather than skipped.
- **Standard 1-based cursor overrun test (never invents false gaps):**
  - On any eligible topic `t`, gap occurs **if and only if** `ring[t].oldest_seq is not None and temp_cursor[t] < ring[t].oldest_seq`:
    `missed = ring[t].oldest_seq - temp_cursor[t]`; emit one `HubTopicGap(..., expected_seq=temp_cursor[t], resumed_at_seq=ring[t].oldest_seq, missed_count=missed)` and advance `temp_cursor[t] = ring[t].oldest_seq`.
- **Literal walkthrough proofs:**
  1. *Empty reset & 1st admission / 50 admissions / wrap (`1030` into `1024`):* empty reset `oldest_seq = None, cursor = 1 -> missed = 0`; 1st admission `oldest_seq = 1, cursor = 1 -> missed = 0`, delivers `seq = 1 -> cursor = 2`; `50` admissions -> `missed = 0`, delivers `1..50 -> cursor = 51`; `1030` into `1024` (`oldest_seq = 7, next_seq = 1031`, stalled `cursor = 1`) -> `1 < 7` -> `missed = 6`, `cursor = 7`, next empty poll -> `0` extra gaps.
  2. *Caught-up disarm/rearm within same run:* `raw_epoch = 0` admits `1..3`; caught-up reader has `last_seen_raw_epoch = 0, cursor["raw_debug"] = 4`. Disarm bumps `raw_epoch = 1` and purges (`count = 0, oldest_seq = None, newest_seq = None, next_seq = 1`).
     - *If reader polls before rearm (empty-after-purge):* sees `last_seen_raw_epoch (0) != 1` -> emits `HubRawRevokedNotice(0, 1, "disarmed")`, `temp_cursor = 1`, `oldest_seq is None` -> `missed = 0`, `status = "empty"`, commits `last_seen_raw_epoch = 1, cursor = 1`. Later rearm admits `seq = 1` in `raw_epoch = 1`; next poll delivers `seq = 1` (never skipped!).
     - *If rearm admits `seq = 1` before reader polls, and reader calls `peek` then `auto_advance`:* `peek` reconciles `0 -> 1` in temps (`temp_cursor = 1`), returns `HubRawRevokedNotice(0, 1, "disarmed")`, `records = (seq=1,)`, `missed = 0`, `is_peek = True`, leaving `sub.last_seen_raw_epoch = 0, sub.cursors["raw_debug"] = 4, missed_by_topic["raw_debug"] = 0` unchanged across repeated `peek`s; subsequent `auto_advance` returns the same notice + `seq = 1` and commits `last_seen_raw_epoch = 1, cursor = 2`.
  3. *Stalled reader across disarm/rearm + new-epoch genuine wrap (`N = 128`), and capture `#1 -> #2`:* stalled reader (`last_seen_raw_epoch = 0, cursor = 1`) misses purge/rearm or capture switch `#1 -> #2` (`raw_epoch = 1, reason = "capture_changed"`), after which `135` new frames fill the `128`-slot ring (`oldest_seq = 8, newest_seq = 135, next_seq = 136`). On pull: `0 -> 1` emits `HubRawRevokedNotice(0, 1, "capture_changed")` and resets `temp_cursor = 1` (zero fake overrun from purged `#1`); then `1 < 8` emits `HubTopicGap("raw_debug", expected_seq=1, resumed_at_seq=8, missed_count=7)` strictly for the new epoch's true eviction and delivers from `seq = 8`. Terminal `ErrorEvent` / `ConnectionEvent(disconnected)` / `session_ended=True` still latches `run_raw_revoked_terminal = True`, keeping `raw_ring` permanently empty (`count = 0, oldest_seq = None`) for the rest of that `run_id`.

### 3.3 Exact Typed Operations, Deterministic Canonical Ordering & Frozen-Origin Round-Robin (`F02`)

**Deterministic canonical topic ordering & subset rotation:**
- Ring topics have a single fixed canonical order:
  `CANONICAL_RING_TOPICS: tuple[HubRingTopic, ...] = ("eeg", "aux_eeg", "optics", "imu", "drl_ref", "discontinuity", "raw_debug")` (canonical indices `0..6`).
- Whenever `topics` is passed to `subscribe` or `poll` as `frozenset`, `set`, or `tuple`: pre-check container type and `1 <= len(topics) <= 7`, validate membership in `CANONICAL_RING_TOPICS`, then normalize into canonical order via `tuple(t for t in CANONICAL_RING_TOPICS if t in topic_set)`. Set-iteration nondeterminism and caller order variance are eliminated.
- Each subscriber persists `sub.rr_next_canonical_idx: int` (`0..6`, initialized to `0`). At the start of `poll()` over canonically ordered `eligible` (`M = len(eligible)`, `1 <= M <= 7`), compute the initial pass index `next_start` as the **first `i in range(M)` where `CANONICAL_RING_TOPICS.index(eligible[i]) >= sub.rr_next_canonical_idx`**, wrapping to `0` if none. Thus saved rotation transfers deterministically across both full-topic and subset `poll(topics=...)` calls without starving higher-index topics.

1. **`subscribe(subscriber_name: str, topics: frozenset[HubRingTopic] | set[HubRingTopic] | tuple[HubRingTopic, ...], *, include_raw_debug: bool = False, start_from: Literal["latest", "earliest"] = "latest", pause_exempt: bool = False) -> HubSubscription`**
   - Pre-mutation checks (exact order): loop-thread affinity (`HubThreadAffinityError`), closed check (`HubClosedError`), `subscriber_name` syntax & byte cap (`HubInvalidArgumentError`), `topics` finite container + `1 <= len <= 7` + known topic literals (`HubInvalidArgumentError`), `start_from in {"latest", "earliest"}` (`HubInvalidArgumentError`), `include_raw_debug` privilege (`allow_raw_debug` must be `True` -> else `HubPrivilegeError`), `len(subscribers) < 8` (`HubCapacityError`), duplicate name check (`HubDuplicateSubscriberError`). Initializes `last_seen_generation = hub.hub_generation`, `last_seen_raw_epoch = hub.raw_epoch`, `rr_next_canonical_idx = 0`, and `last_activity_monotonic_sec = now_mono`.

2. **`poll(handle_id: str, *, max_records: int = 128, max_bytes: int = 262_144, topics: frozenset[HubRingTopic] | set[HubRingTopic] | tuple[HubRingTopic, ...] | None = None, cursor_mode: Literal["auto_advance", "peek"] = "auto_advance") -> HubPollResult`**
   - Pre-mutation checks: thread affinity, closed check, handle exists (`HubUnknownHandleError` — invalid/unknown handle never mutates anything), `1 <= max_records <= 128`, `1024 <= max_bytes <= 262_144`, `cursor_mode in {"auto_advance", "peek"}`, and if `topics is not None`: sized container `1 <= len <= 7` subset of `sub.topics`.
   - Renews `sub.last_activity_monotonic_sec = now_mono`.
   - **Generation check:** if `sub.last_seen_generation != hub.hub_generation`, sets temporary reset cursors `temp_cursors[t] = 1`, `temp_raw_epoch = hub.raw_epoch`; commits reset + `reset_count += 1` only if `cursor_mode == "auto_advance"`, returning `status="reset"`, `is_peek=(cursor_mode == "peek")`, `records=()`, `raw_revoked_notice=None`, current `session_view`.
   - **Raw-epoch & per-topic overrun step (§3.2):** reconciles `raw_debug` epoch if `"raw_debug"` is in `eligible` (producing optional `raw_revoked_notice`), then reconciles `temp_cursor[t]` vs `ring[t].oldest_seq` on eligible ready topics into `topic_gaps` and temporary `missed_by_topic` increments (committed **only** when `cursor_mode == "auto_advance"`).
   - **Finite Frozen-Origin Fair Round-Robin Delivery Loop:**
     Initialize `local_bytes = 0`, `records = []`, `blocked: dict[HubRingTopic, HubBlockedTopic] = {}`, `last_delivered_idx: int | None = None`, and `next_start` from `sub.rr_next_canonical_idx`.
     Run outer passes `while len(records) < max_records`:
     - **Freeze `scan_start = next_start` for this entire inner scan** (`scan_start` is NEVER mutated inside the inner loop):
     - Set `progressed = False`, `pass_last_idx: int | None = None`.
     - For `offset in range(M)`:
       - `idx = (scan_start + offset) % M`, `t = eligible[idx]`.
       - Skip `t` if `t in blocked`, `ring[t].count == 0`, `temp_cursor[t] >= ring[t].next_seq`, or (`t == "raw_debug"` and live §5.3 raw gates fail).
       - Inspect head record `rec = ring[t].at(temp_cursor[t])`.
       - If `local_bytes + rec.charged_bytes > max_bytes`:
         - Record `blocked[t] = HubBlockedTopic(topic=t, next_record_bytes=rec.charged_bytes, exceeds_poll_max_bytes=(rec.charged_bytes > max_bytes))` and **`continue`** so smaller fitting sibling topics STILL progress in the same `poll()`.
       - Deliver `rec`: append `rec`, `local_bytes += rec.charged_bytes`, `temp_cursor[t] += 1`, `progressed = True`, `pass_last_idx = idx`, `last_delivered_idx = idx`.
       - If `len(records) == max_records`: `break` inner scan immediately (preserving mid-pass stop point).
     - After inner scan:
       - If `not progressed`: **`break`** cleanly (guaranteed `<= M` checks when all topics are empty or byte-blocked).
       - Update **`next_start = (pass_last_idx + 1) % M`** so the next pass (or remainder of a full cycle) starts immediately after the last topic that delivered without mutating the finished pass's `scan_start`.
   - **Result classification & commit rules:**
     - If `cursor_mode == "auto_advance"`: commit `sub.cursors`, `sub.last_seen_raw_epoch = temp_raw_epoch`, `sub.missed_by_topic`, `sub.delivered_total += len(records)`, and (only if `last_delivered_idx is not None`) `sub.rr_next_canonical_idx = (CANONICAL_RING_TOPICS.index(eligible[last_delivered_idx]) + 1) % 7`.
     - If `cursor_mode == "peek"`: **leave `sub.cursors`, `sub.last_seen_raw_epoch`, `sub.missed_by_topic`, `sub.last_seen_generation`, `sub.reset_count`, and `sub.rr_next_canonical_idx` completely untouched** (only `last_activity_monotonic_sec` updates so repeated `peek()` calls return identical `records`, `topic_gaps`, and `raw_revoked_notice` idempotently).
     - Status field (`HubPollResult` also carries `raw_revoked_notice: HubRawRevokedNotice | None`):
       - `len(records) > 0` → `status="ok"` (`blocked_topics=tuple(blocked.values())`, `has_more=any_remaining_eligible_record`).
       - `len(records) == 0` and `len(blocked) > 0` → `status="record_exceeds_poll_budget"` (with `blocked_topics` & `required_bytes = min(b.next_record_bytes for b in blocked.values())`).
       - `len(records) == 0` and `len(blocked) == 0` → `status="empty"`.
     - **Walkthrough proofs (verifiable literally):**
       1. *3 continuously ready topics (`[0, 1, 2]`, `512 B` each, ample `max_bytes`, initial `next_start = 0`):*
          - `max_records = 3`: inner pass freezes `scan_start = 0`, scans offsets `0, 1, 2` -> delivers **`[0, 1, 2]`** (zero starvation of topic 1!) and persists `next = (2 + 1) % 3 = 0`.
          - `max_records = 128`: passes 1..42 freeze `scan_start = 0` and deliver `[0, 1, 2]` (`42 × 3 = 126` records); pass 43 freezes `scan_start = 0` and stops mid-pass at offset 1 -> `[0, 1]`, yielding topic counts **`[43, 43, 42]`** (spread `<= 1`) and advancing persisted rotation to topic `2`. Next `128`-record poll starts at `2` (`[43, 42, 43]`), third starts at `1` (`[42, 43, 43]`) -> cumulative **`[128, 128, 128]`** across 3 polls!
       2. *Tight byte budget sibling progress (`raw=4096 B`, `eeg=512 B`, `max_bytes=1024 B`, `scan_start` at `raw`):* Pass 1 inspects `raw`: `0 + 4096 > 1024` -> marks `raw` blocked and continues to `eeg`: `0 + 512 <= 1024` -> delivers `eeg`, updates `next_start` past `eeg`. Next pass finds `raw` blocked and `eeg` empty -> `progressed=False` -> breaks cleanly with `status="ok"`, `records=(eeg,)`, `blocked_topics=(HubBlockedTopic("raw_debug", 4096, exceeds_poll_max_bytes=True),)`. Next poll requesting `raw` alone returns `status="record_exceeds_poll_budget"`, `required_bytes=4096`.

3. **`snapshot(handle_id: str | None = None) -> HubSnapshot`**
   - Loop-thread-only; bounded `<= 320 KiB`; never includes raw BLE bytes.
   - If `handle_id is not None`: validates handle exists (raises `HubUnknownHandleError` without mutating on invalid handle) and renews `sub.last_activity_monotonic_sec = now_mono`.
   - Computes source-monotonic freshness at read time, returns version integers (`state_version`, `battery_version`, `control_version`, `derived_versions`) and `subscriber_lags`.

4. **`set_paused(handle_id: str, paused: bool) -> HubSubscriberStatus`, `unsubscribe(handle_id: str) -> bool`, `close() -> None`**
   - `set_paused`: validates loop thread, open hub, `isinstance(paused, bool)`, existing handle; renews `last_activity_monotonic_sec = now_mono`; if `paused=True` sets `paused_since_monotonic_sec = now_mono` (else `None`).
   - **Exact 3-Case Idle / Paused Lease Matrix (swept every `1.0 s` over `<= 8` handles):**
     1. `paused=False` → expires when `(now_mono - last_activity_monotonic_sec) > 60.0 s`.
     2. `paused=True` and `pause_exempt=False` → expires when `(now_mono - last_activity_monotonic_sec) > 60.0 s` (pause without `pause_exempt=True` does NOT grant extended lease).
     3. `paused=True` and `pause_exempt=True` → exempt from ordinary `60 s` expiry, expires when `(now_mono - paused_since_monotonic_sec) > 300.0 s` (`MAX_PAUSED_TTL_SEC`), holding zero duplicate ring memory.
   - **Lease-renewing API calls:** `subscribe`, valid `poll` (both `auto_advance` and `peek`), valid `snapshot(handle_id=<existing>)`, and valid `set_paused`. Rejected/invalid calls and `snapshot(handle_id=None)` never renew any lease.
   - `unsubscribe` & `close`: idempotent; `close()` clears rings, derived slots, raw frames, and handles synchronously in `O(1)` (`<= 1 s` gate) without waiting for readers or capture flush.

---

## 4. Callback-Driven Freshness, Lifecycle & Failure/EOF Limits (`F03`)

### 4.1 Explicit Lifecycle States & Real `service.py` Event Ordering

States: `idle`, `active`, `disconnected_pending_end`, `failed_pending_end`, `ended`, `closed`.

1. **Late observer attach (`register_telemetry_observer` during live run):** `service.py` calls `on_session_state(state)` and at most one latest `on_derived_snapshot(run_id, snap)`. Hub enters `active`, merges `stream_states` & `stream_last_observed_monotonic_sec`, initializes ring `next_seq = 1`, and marks unreceived streams as `"expected_not_yet_observed"` / `"absent_in_preset"` / `"unsupported_by_transport"` honestly.
2. **Capture transitions `#1 -> None -> #2` on one run:**
   - Every `on_telemetry_event` stamps `admitted_capture_id = latest_state.capture_id` and `capture_membership_status`: `"unproven_session_scope"` if `capture_id` is non-None (`NativeEvent` payloads do not prove disk persistence) or `"no_active_capture"` if `None`. `on_derived_snapshot` stamps `"capture_aligned_derived"` when `snapshot.scope == "capture_aligned"`.
   - Any `capture_id` change immediately purges `raw_debug` (`raw_epoch += 1`), retains up to `4` `(run_id, scope, capture_id)` derived slots separately, and never relabels previously retained records.
3. **Run `A -> B` & late `A` callbacks:**
   - On `on_session_state(session_ended=True)` for active run `A`: archives `prior_terminal_state` (`<= 1` slot), appends `A` to `ended_run_ids` (`maxlen=64`), purges `raw_debug` + sets `run_raw_revoked_terminal = True`, marks `lifecycle_state = "ended"`.
   - On `on_session_state(run_id = B != active_run_id)`: increments `hub_generation += 1`, clears all 7 rings, active `latest_battery`/`latest_control`/derived slots, resets `run_raw_revoked_terminal = False` for `B`, and rejects any subsequent `A` callbacks across all three `on_*` hooks using `ended_run_ids` + `run_id != active_run_id` (`stale_run_rejected_total += 1`).
4. **Disconnect & `ErrorEvent`-without-`disconnected` before delayed finalization (`F03`):**
   - Inspecting `openmuse_session.py:409-422`, `openmuse_worker.py:117-120`, and `service.py:928-954, 1068-1073`:
     - Clean disconnect dispatches `ConnectionEvent(state="disconnected")`, then runs `captures.stop_run()` and `store.save()`, and only then calls `_broadcast_session_state(session_ended=True)`.
     - Unexpected link loss / worker failure raises `ProtocolError` inside `_Session` and emits **`ErrorEvent`** on the event stream **with NO `ConnectionEvent(state="disconnected")`**, causing `service._observe` to raise immediately before `await self._close_transport`, `captures.stop_run()`, `store.save()`, and final `_broadcast_session_state(session_ended=True)`.
   - **Hub handling:**
     - On `ConnectionEvent(state="disconnected")` for active run: enter `disconnected_pending_end`, set `transport_link_state = "disconnected"`, `capture_finalization_state = "unknown_finalizing"` (when `capture_id` active else `"not_capturing"`), and immediately revoke/purge `raw_debug` (§5.3).
     - On `ErrorEvent` for active run: enter `failed_pending_end`, set `transport_link_state = "failed_unconfirmed_cause"` (never claims unconfirmed error is a proven BLE disconnect), `latest_error_summary = HubSafeErrorSummary(...)`, `capture_finalization_state = "unknown_finalizing"` (when `capture_id` active else `"not_capturing"`), and immediately revoke/purge `raw_debug` + latch `run_raw_revoked_terminal = True` (§5.3).
     - Because `latest_state` sits outside `discontinuity`/`eeg` rings, both `disconnected_pending_end` and `failed_pending_end` remain immediately visible in `snapshot()`/`poll()` even during `10,000/s` floods or multi-hundred-MB capture drain (`DOE-92`). Hub NEVER calls stop/disarm and NEVER synthesizes `"stopped"` / `"manifest_written"`.
   - **Explicit EOF / Timeout Observation Limit:** If a worker hits silent EOF (`event is None`) or `event_timeout` without emitting `ConnectionEvent` or `ErrorEvent` first, `AcquisitionService._consume` raises internally without sending an early `on_telemetry_event`. The hub honestly reports live `> 2.0 s` `"stale"` silence until `_run_session`'s `finally` emits `on_session_state(session_ended=True)` (and never invents a synthetic early disconnect event).

### 4.2 Callback-Driven Source-Monotonic Freshness & Validation Gates

Because `AcquisitionService` does **not** broadcast `ProducerSessionState` per sample (`service.py:1141-1154`), the hub maintains a 7-entry per-stream table (`eeg`, `aux_eeg`, `optics`, `imu`, `battery`, `control`, `drl_ref`) updated in O(1) directly upon **accepted** admission of telemetry events:
- `on_telemetry_event` for streams `{"eeg", "aux_eeg", "optics", "imu", "battery"}` sets `hub_stream_last_observed[stream] = obs_sec` and `hub_stream_states[stream] = "live_unvalidated"`.
- `ControlEvent` with `parse_status == "ok"` sets `hub_stream_last_observed["control"] = obs_sec` and `hub_stream_states["control"] = "live_unvalidated"`. (Failed control parse statuses keep parse failure counters updated without marking healthy live control.)
- `DrlRefEvent` sets `hub_stream_last_observed["drl_ref"] = obs_sec` and `"undecoded_pending_spec"` (Stage 3A) or `"live_unvalidated"` (if gated Stage 3B).
- Rejected oversize/invalid or stale-run events NEVER update freshness.
- **Reconciliation with subsequent `on_session_state(state)`:** For each stream `k`, timestamp merges monotonically as `max(hub_ts, state_ts)` (rejecting stale backward overwrites if `state_ts < hub_ts`), while preserving `"absent_in_preset"`, `"unsupported_by_transport"`, `"disabled_by_default"`, and `"undecoded_pending_spec"` when `hub_ts is None`.
- **Read-time evaluation (`snapshot()` + `1.0 s` maintenance):** Computes `evaluate_stream_freshness` against `now_mono = time.monotonic()` (`> 2.0 s` continuous sensors → `"stale"`, `> 15.0 s` battery → `"stale"`, `control` → no periodic stale threshold; shows `control_age_sec`, `parse_status`). Derived snapshots likewise compute `effective_freshness = "ended"` (when run ended) or `"stale"` (when `(now_mono - slot.last_eeg_observed_monotonic_sec) > 2.0`). Real `0.0` numeric values remain distinct from unavailable states. Every DTO preserves `n14_validated=False`, `counter_semantics_validated=False`, `stage3b_enabled=False`, `n13_validated=False`, `n17_open=True`, and `pressure`/`calmness_score = "permanently_unavailable"`.

---

## 5. Default-Off Assembly, Flag Truth Table & Raw-Debug Privacy (`F04`)

### 5.1 Startup Flags & `backend/app.py` Lifespan Seam

- Startup env flags (default off, restart required to change):
  - `MUSEBOARD_ENABLE_TELEMETRY_HUB="0"` (enabled only when normalized lowercase value is not in `{"0", "false", "off", "no"}`).
  - `MUSEBOARD_TELEMETRY_HUB_ALLOW_RAW_DEBUG="0"` (controls `include_raw_debug` passed to `register_telemetry_observer`; ignored when hub disabled).
- **`MUSEBOARD_ENABLE_TELEMETRY_HUB=0` guarantee:** Zero rings, zero maintenance timer, `telemetry_admin_hub` NOT registered, `application.state.telemetry_hub = None`.
- **`backend/app.py` attachment:** Wraps `app.router.lifespan_context` **before** `if not _is_visualization_enabled(): return app` (`line 36`), so `HUB=1` + `VISUALIZATION=0` starts and shuts down the hub cleanly.

### 5.2 Multi-Flag Truth Table (`DOE-90` + Downstream `DOE-91`)

| `EXTENDED_TELEMETRY` | `TELEMETRY_HUB` | `ALLOW_RAW_DEBUG` | `VISUALIZATION` | Hub state | `DOE-91` / API status behavior |
| :-: | :-: | :-: | :-: | :--- | :--- |
| `1` | `0` | `0` or `1` | `0` or `1` | Disabled (`None`, no observer) | `DOE-91` reports `"disabled_by_default"` (`MUSEBOARD_ENABLE_TELEMETRY_HUB=0`); never spawns a second hub or BLE client. |
| `1` | `1` | `0` | `0` | Running headless (`raw=False`) | Hub active with viz off; `raw_debug` rejected at subscribe (`HubPrivilegeError`). |
| `1` | `1` | `0` | `1` | Running (`raw=False`) | Hub & Visualization active independently; `raw_debug` rejected at subscribe. |
| `0` | `1` | `0` or `1` | `0` or `1` | Running passive (`eeg` + session state only; extended streams `"disabled_by_default"` / `"unsupported_by_transport"`). | Honest `disabled_by_default` gate surfaced; never fabricates extended streams. |
| `1` | `1` | `1` | `0` or `1` | Running (`raw_allowed=True`) | Raw subscriptions allowed; bytes delivered **only** when all 6 live gates below pass. |

### 5.3 Raw-Debug Six-Gate Delivery, Terminal Purge/Latch & Safe Error Allowlist (`F04`)

A `RawDebugEvent` enters `raw_debug` and is delivered on `poll()` **only when all six hold simultaneously**:
1. `MUSEBOARD_ENABLE_TELEMETRY_HUB=1` and `MUSEBOARD_TELEMETRY_HUB_ALLOW_RAW_DEBUG=1`.
2. Producer state reports `raw_debug_enabled is True`, `raw_debug_state == "armed_recording"`, non-empty `capture_id`, `raw_debug_generation >= 1`, AND `not run_raw_revoked_terminal`.
3. Event matches active `run_id`, `capture_id == latest_state.capture_id`, and `debug_generation == latest_state.raw_debug_generation`.
4. Hub `raw_epoch` matches `raw_debug` ring epoch.
5. Subscriber subscribed with `include_raw_debug=True`.
6. Neither capture, session, nor hub has ended/failed/disconnected/closed/disarmed before `poll()` returns.

**Revocation, Immediate Purge & Stale Rearm Latch:**
Any disarm (`raw_debug_enabled=False` or `raw_debug_state != "armed_recording"`), `debug_generation` change, `capture_id` change/stop, `ConnectionEvent(disconnected)`, **`ErrorEvent`**, session end, run switch, or `hub.close()` immediately bumps `raw_epoch += 1`, purges every slot in `raw_debug` (`slots[i] = None`, `count = 0`, `charged_bytes = 0`, `oldest_seq = None`, `newest_seq = None`, `next_seq = 1`), and preserves zero producer-side subscriber fanout: each raw-subscribed reader reconciles `sub.last_seen_raw_epoch != hub.raw_epoch` lazily on pull per §3.2 (`HubRawRevokedNotice`, `temp_cursor["raw_debug"] = 1`, zero fake overrun). Moreover, `ConnectionEvent(disconnected)`, `ErrorEvent`, and `session_ended=True` set **`run_raw_revoked_terminal = True`** for the active `run_id` so any delayed/in-flight `on_session_state(raw_debug_state="armed_recording")` for that same `run_id` can NEVER rearm raw delivery (latch resets only when a brand-new `run_id` begins). **Honest limit:** If a worker hits silent EOF/timeout without `ErrorEvent`/`ConnectionEvent`, raw revocation waits until `on_session_state(session_ended=True)` (up to capture-drain completion in `service.py:937-952`), and bytes already returned to a caller cannot be recalled.

**Allowlisted Safe Error Projection (`ErrorEvent` Row 13 — zero raw upstream text):**
Instead of truncating raw `ErrorEvent.message`, the hub classifies it without retaining the original string into fixed `HubSafeErrorSummary`:
- `error_code: Literal["bluetooth_connection_lost", "protocol_or_framing_error", "native_unavailable", "producer_error_observed"]` (mapped by fixed substring/prefix matching only against known safe `service.py` / `openmuse_worker.py` classes, defaulting to `"producer_error_observed"`),
- `observed_monotonic_sec: float`,
- `wire_sequence: int`.
The raw `ErrorEvent.message` string is **never** stored in `HubSafeErrorSummary`, snapshots, logs, or exceptions.

---

## 6. Proving Cases, Obligation Matrix & Acceptance Benchmark Methodology (`F06`)

All `DOE-90` verification uses synthetic `TODO N18` fixtures and temporary storage (`MUSEBOARD_DB` + `MUSEBOARD_RECORDINGS_ROOT`); **never** replay private files from `recordings/`. Every numerical gate below remains a required implementation check. Actual runs, failures and inconclusive measurements are recorded in IMPLEMENTER-RESPONSES.md; none is waived by unit-test success.

### 6.1 Obligation-to-Proving-Case Matrix (`backend/tests/telemetry_admin/`)

| Obligation / Finding | `HUB-CONTRACT.md` § | Planned test module (`TODO N18`) | Exact proving assertions (incl. Cycle 002 counterexamples) |
| :--- | :--- | :--- | :--- |
| All 15 variants + derived + state mapping, 20 `PacketTimingMeta` fields, `ConnectionEvent` callback clock, `EegEvent` source/units/rate fallbacks, immutability, viz/bridge separation (`F05`) | §1.2–1.4 | `test_hub_budget_and_admission.py` | Feeds all 15 variants + derived + state (incl. `EegEvent` with `packet_meta=None` & `libmuse` `"unknown"` fallback, `ConnectionEvent` using callback clock, and all **20** `PacketTimingMeta` fields); mutates source inputs and checks frozen DTOs unchanged; verifies zero `visualization`/`nicegui`/`mcap` imports and intact legacy CSV/marker/v1-review. |
| Exact `15,204,352 B` budget, 75-counter fixed reconciliation, pre-copy oversize & string/topic/name input rejection, loop-only thread check, 10k/s flood (`F01`) | §1.1, §2.1–2.3 | `test_hub_budget_and_admission.py` | Asserts `rings + derived + metadata == 15,204,352 B <= 16 MiB` and fixed `75` scalar counters (`0` dynamic keys); oversize `subscriber_name` (`> 64 B` / bad chars), duplicate-heavy/generator `topics` input rejected in O(1) pre-traversal; foreign-thread call raises `HubThreadAffinityError` with 0 scheduled tasks; `100,000 B` wire-valid event rejected pre-copy; `2×` wrap & `10k/s` discontinuity flood preserve priority state. |
| 1-based reset/wrap & raw-epoch cursors, frozen-origin fairness (`1..7` topics), fitting-sibling progress, idempotent `peek`, 3-case pause/idle expiry, 9th client (`F02`) | §3.1–3.3 | `test_hub_subscriptions.py` | Empty reset + 1st admission (`seq=1`) + `50` admissions (`missed=0`), `1030` wrap (`missed=6`, `0` double-count); frozen-origin RR across `1..7` ready topics, varied starts, `max_records in {1, 2, 3, 7, 128}`, mid-pass truncation, repeated polls (`<= 1` spread), deterministic subset rotation, empty & byte-blocked (`raw=4096 B` + `eeg=512 B` under `1024 B`) siblings, all-blocked guard; disarm/rearm & capture `#1->#2` for caught-up (`1..3, cursor=4`) & stalled handles, `peek` before `auto_advance`, empty-after-purge poll, new-epoch wrap (`135` into `128` -> `missed=7`), and terminal latch; `60 s`/`300 s` pause expiry; 9th client reject. |
| Callback-driven freshness, `ErrorEvent`-without-`disconnected` during slow finalization, EOF/timeout limits, `A->B`, `#1->#2` attribution (`F03`) | §4.1–4.2 | `test_hub_lifecycle_and_freshness.py` | Initial state -> EEG-only callbacks (`no state broadcast`) -> `"live_unvalidated"` -> `> 2.0 s` silence -> `"stale"` -> next EEG `"live_unvalidated"`; `battery > 15 s`; `control` no periodic threshold; `ErrorEvent` without `disconnected` during delayed `stop_run` shows `failed_unconfirmed_cause` + `capture_finalization_state="unknown_finalizing"`; bare EOF silence limit; `#1->#2` attribution honesty; `A->B` stale rejection; real `0.0` vs unavailable & `n14_validated=False`. |
| Raw revocation/purge on `ErrorEvent`, stale-rearm latch, allowlisted error projection (sentinel non-leak), viz-off assembly, 6 raw gates (`F04`) | §5.1–5.3 | `test_hub_privacy_and_integration.py` | Armed synthetic raw -> `ErrorEvent` without `disconnected` -> delayed terminal state -> `raw_debug` poll returns 0 frames, slots zeroed, stale `on_session_state(armed_recording)` cannot rearm run; synthetic private sentinel inside `ErrorEvent.message` is absent from `HubSafeErrorSummary`, snapshots, logs, and disk; tests `VISUALIZATION=0` + `HUB=1` lifespan & full flag truth table. |
| Measured ingest latency, service impact parity, heap/RSS stability, `close() <= 1 s` (`F06`) | §6.2–6.3 | `test_hub_service_load.py` | Runs Nominal & Flood (`10k/s`) benchmark harnesses comparing `HUB=0` vs `HUB=1` through real `AcquisitionService` + `CaptureManager`, asserting §6.3 targets and identical primary EEG counts, SHA-256 sample digest, capture completeness, and zero added producer drops. |

### 6.2 Synthetic Benchmark Profiles (`TODO N18` Input Only)

- **Profile A — Nominal Synthetic Multi-Rate (`30 s` after `5 s` warmup, 3 repeated trials):**
  `eeg` 256/s, `aux_eeg` 256/s, `optics` 64/s (`0x34`/`0x36`), `imu` 52/s, `drl_ref` 32/s (`undecoded_pending_spec`), `battery` 0.2/s, `control` 1/s, `2` derived scopes at 4/s each, `discontinuity` 128/s, optional synthetic `raw_debug` 256/s up to `2048` payload chars, plus state transitions. *(Test-harness input rates, NOT verified hardware telemetry rates.)*
- **Profile B — Flood & Contention Stress (`30 s` after `5 s` warmup, 3 repeated trials):**
  Profile A + **`10,000` `discontinuity` events/s** + concurrent `raw_debug` saturation + `8` subscribers (6 polling at `20 Hz`, 1 completely stalled, 1 paused / error-handling). *(Stress envelope for `DOE-92`-class floods, NOT a claimed live MS-03 rate.)*

### 6.3 Measurement Method & Pre-Implementation Numerical Acceptance Gates

Every benchmark run must record **OS, CPU model, Python version (`3.12.x`), clock (`time.perf_counter_ns`), warmup (`5 s`), trial count (`3 × 30 s`), min/p50/p95/p99/p99.9/max, and baseline vs. enabled deltas**:

1. **Direct ingest callback latency (`test_hub_service_load.py`):** measured via `time.perf_counter_ns()` wrapping `on_*` under 0, 2, and 8 subscribers during saturated Profile B: **`p99 <= 250 µs`**, **`p99.9 <= 1.0 ms`**. Report `max` and OS outliers honestly.
2. **Service-level disabled (`HUB=0`) vs. enabled (`HUB=1`) baseline comparison:** paced synthetic session through `AcquisitionService` + `CaptureManager` into isolated temp `MUSEBOARD_DB` + `MUSEBOARD_RECORDINGS_ROOT`: identical primary EEG event/sample count, identical primary `samples.ndjson` SHA-256 value digest, identical capture completeness, zero new capture/analytics/acquisition errors/drops, added `p99` service per-event delta **`<= 1.0 ms`**.
3. **Retained memory & RSS stability (`tracemalloc` current vs. peak + process RSS):** hub retained heap delta **`<= 64 MiB`**, process RSS delta vs. `HUB=0` **`<= 128 MiB`**, last `10 s` post-saturation heap growth **`<= 1.0 MiB`**, zero monotonic growth across `10×` subscribe/unsubscribe & `A -> B` cycles.
4. **Poll & maintenance budgets:** `poll()` respects `<= 128` records / `<= 256 KiB`; `1.0 s` maintenance touches at most `8` subscriber handles and `4` derived keys (`O(1)` bounded work, zero source-ring scans).
5. **Shutdown latency:** `hub.close()` completes unregister/purge/clear within **`<= 1.0 s`**.
6. **Failure / Inconclusive Discipline:** Failing a gate triggers investigation/fix — NEVER weaken gates post-hoc. Host starvation invalidating baseline `HUB=0` is recorded `inconclusive`, never passed. Benchmarks never prove hard real-time or MS-03 hardware reliability (`DOE-92`).

### 6.4 Rollback & `DOE-91` Closeout Contract

- **Rollback / disable:** Export `MUSEBOARD_ENABLE_TELEMETRY_HUB=0` (`MUSEBOARD_TELEMETRY_HUB_ALLOW_RAW_DEBUG=0`) and restart backend. Existing captures, markers, v1 reviews, and visualization panes remain completely intact.
- **`DOE-91` closeout carry-forward:** Only after independent acceptance of `DOE-90` implementation and authorized doc (`docs/CAPABILITY-MAP.md` + run/disable guide) + Linear closeout, produce the `DOE-91` kickoff naming verified `PRODUCER_CONTRACT_VERSION=1.0.0`, `HUB_CONTRACT_VERSION=1.0.0`, exact commit SHAs, measured §6.3 results, `UD-01` (**Track 3: NiceGUI AND Lichtblick**), and open `DOE-92` hardware gates.
