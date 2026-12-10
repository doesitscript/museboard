# DOE-89 Multi-Stream Capture, Recovery, and Raw-Debug Privacy Contract

Status: **design refinement for Cycle 004 review (`F03` resolved for design; `F04` refined; no implementation approved)**.
Scope: **DOE-89 phases 2–3 storage, lifecycle, and privacy boundary** (`F03` accepted for design, `F04` refined for Cycle 004).
UI ownership boundary (`UD-01`): **`DOE-91` owns the Track 3 NiceGUI `/telemetry-admin` UI controls and Lichtblick bridge/layout**; `DOE-89` owns the backend command, acknowledgment, capture, storage, and export contracts below.

---

## 1. Multi-Stream Local Capture Lifecycle & Storage (`F03`, Accepted Design + Cross-Ref Alignment)

### 1.1 Opt-In Guarantee, Common Clock Origin & Handshake Attribution

- **No writes before opt-in start:** Before `POST /api/captures` succeeds on a live connected session, `CaptureManager` creates zero folders or `*.ndjson` / `manifest.json` files. Handshake `CONTROL` snapshots (`ControlAllowlistSnapshot`) are held transiently in `AcquisitionService._latest` memory only.
- **Common capture-relative origin & canonical non-decreasing `elapsed_seconds`:** In `CaptureManager.start(run, mode=...)`, one `origin = time.monotonic()` and one `started_at = datetime.now(UTC)` are captured **once** and shared across `SampleWriter` (`samples.ndjson`) and `TelemetryStreamWriter`. Every row's `elapsed_seconds = max(0.0, effective_observed_monotonic_sec - origin)` uses the canonical observation time resolved once at `AcquisitionService._observe()` (`event.observed_monotonic_sec` when present, or `time.monotonic()` fallback when `None` for legacy/`libmuse`/scripted events; `PRODUCER-CONTRACT.md` §1.2, §2.2), guaranteeing non-decreasing `elapsed_seconds` (`backend/analysis/review.py:129`) without subtracting `None` or mutating legacy `EegEvent` fields.
- **Handshake attribution:** On `CaptureManager.start()`, the frozen allowlisted `handshake_snapshot` currently held by `AcquisitionService._latest` is copied onto the new capture's metadata and `manifest.json` (and updated if a `ControlEvent` arrives during that capture).

### 1.2 Per-Capture Directory Layout (`recordings/<capture-id>/`)

All folders use `0o700` permissions; all created files use `O_WRONLY | O_CREAT | O_EXCL` with `0o600` permissions after passing `validate_private_storage_root()` (§2.6).

| File Path | Creation Policy | Row Envelope (`NDJSON`) | Preserved / New |
| :--- | :--- | :--- | :--- |
| `samples.ndjson` | Opened eagerly on `CaptureManager.start()` | `{"elapsed_seconds": float, "event": EegEvent}` | **Preserved 100% unchanged** (`TP9, AF7, AF8, TP10` only; existing `sample_blocks` SQLite index untouched) |
| `aux_eeg.ndjson` | Lazy-opened on first `AuxEegEvent` | `{"stream_schema_version": 1, "elapsed_seconds": float, "event": AuxEegEvent}` | Additive (`AUX_1..AUX_4`) |
| `optics.ndjson` | Lazy-opened on first `OpticsEvent` | `{"stream_schema_version": 1, "elapsed_seconds": float, "event": OpticsEvent}` | Additive (4/8/16-ch) |
| `imu.ndjson` | Lazy-opened on first `ImuEvent` | `{"stream_schema_version": 1, "elapsed_seconds": float, "event": ImuEvent}` | Additive (6-axis IMU) |
| `battery.ndjson` | Lazy-opened on first `BatteryEvent` | `{"stream_schema_version": 1, "elapsed_seconds": float, "event": BatteryEvent}` | Additive (`0x88`/`0x98`/`control_bp`) |
| `control.ndjson` | Lazy-opened on first `ControlEvent` | `{"stream_schema_version": 1, "elapsed_seconds": float, "event": ControlEvent}` | Additive (allowlisted fields ONLY) |
| `drl_ref.ndjson` | Lazy-opened on first `DrlRefEvent` | `{"stream_schema_version": 1, "elapsed_seconds": float, "event": DrlRefEvent}` | Additive (Stage 3A status or Stage 3B decoded) |
| `discontinuities.ndjson` | Lazy-opened on first discontinuity | `{"stream_schema_version": 1, "elapsed_seconds": float, "kind": DiscontinuityKind, "characteristic_uuid": str, "pkt_index": int, "subpkt_tag": int \| None, "subpkt_index": int \| None, "continuity_epoch": int, "details": str}` | Additive explicit BLE gap/order audit log |
| `debug_raw_ble.ndjson` | Opened **ONLY** by parent before arming `set_raw_debug` (§2.3) | `{"stream_schema_version": 1, "elapsed_seconds": float, "event": RawDebugEvent}` | **Default off**, private ignored debug only |
| `manifest.json` | Written atomically on `stop()`, `_recover()`, and marker edits on stopped captures | JSON (`manifest_schema_version: 2`, preserves all v1 keys) | Additive v2 metadata |

- **Never-observed vs. absent vs. unsupported streams:** Streams that emit zero events during a recording create **zero empty files** on disk and preserve their true `StreamAvailabilityState` in `manifest.json["streams"]`: `"expected_not_yet_observed"` (if expected under active preset, e.g. `p1041`, and never arrived), `"absent_in_preset"` (e.g. `aux_eeg` under `p1035`), or `"unsupported_by_transport"` (e.g. `optics`/`imu` under `libmuse`). Zero events never auto-converts an expected stream to `"absent_in_preset"` or `"unsupported_by_transport"`.

### 1.3 Atomic `manifest.json` (`manifest_schema_version: 2`) & SQLite Compatibility

- **Atomic write procedure:** Write serialized JSON to `manifest.json.tmp` (`0o600`), `flush()` + `os.fsync()`, then `os.replace(tmp, path)`. On `OSError`, transition capture `status = "failed"` in SQLite with `"Recording manifest write failed."`.
- **Backward-compatible `manifest.json` schema:**
  - **Preserved v1 keys:** `schema_version`, `id`, `run_id`, `mode`, `sdk_version`, `transport`, `transport_version`, `source_hash`, `started_at`, `ended_at`, `status`, `elapsed_seconds`, `sample_count`, `message`, `clock_validation`, `marker_clock`, `signal_context_meaning`, `samples_file`, `index_block_frames`, `contact_quality`, `units_validation`, `sample_format`, `elapsed_clock`, `open_range`, `markers`.
  - **Additive v2 keys:** `manifest_schema_version: 2`, `handshake_snapshot`, `streams` map (per-stream `file`, `stream_schema_version`, `availability_status`, `row_count`, `byte_count`, `first_elapsed_seconds`, `last_elapsed_seconds`, `nominal_rate_hz`, `channels`, `units`, `clock_provenance`, `completeness`, `error`), `integrity_summary`, and `raw_debug_policy`.
- **SQLite `CaptureStore` compatibility:** `Capture` adds ONLY optional fields with defaults (`telemetry_stream_counts: dict[str, int] = {}`, `raw_debug_enabled: bool = False`, `streams_incomplete: tuple[str, ...] = ()`). Stopped-service backup step (`cp data/museboard.sqlite data/museboard.sqlite.bak`) remains required before any future schema migration.

### 1.4 Numerical Queue, Byte & Timeout Bounds (DOE-89 Scope)

| Component / Queue | Capacity / Limit | Overflow / Error Policy |
| :--- | :--- | :--- |
| Worker `Output.essential_queue` ([worker_io.py](../../../backend/acquisition/worker_io.py)) | `1024` events | Raises `ProtocolError("OpenMuse essential output exceeded the bounded queue.")` (worker-output failure, separate from BLE loss) |
| Worker `Output.raw_debug_queue` ([worker_io.py](../../../backend/acquisition/worker_io.py)) | `256` events / `512 KiB` | Drops overflowing `RawDebugEvent` **before** wire `sequence` allocation, increments `worker_raw_debug_dropped_count`, **never** raises `ProtocolError` or blocks essential events/ACKs |
| `NativeAdapter._queue` ([macos_native.py](../../../backend/acquisition/platforms/macos_native.py)) | `1024` events (essential) | Fed **after** `EventDecoder.decode()`; awaits consumer during normal bursts |
| `NativeAdapter._raw_debug_queue` | `256` events (`put_nowait`) | Fed **after** `EventDecoder.decode()`; drops overflowing `RawDebugEvent` with `adapter_raw_debug_dropped_count`, **never** blocks `_read_stdout()` or enters `service._observe()` |
| `SampleWriter` (`samples.ndjson`) | `2048` events on `museboard-recording` | Sets `error`, transitions capture to `"failed"` |
| `TelemetryStreamWriter` (non-debug streams) | `aux_queue_limit = 4096` on `museboard-telemetry-recording` | Transitions affected streams to `"incomplete_overflow"` AND capture `status = "failed"`, preserves valid prefixes |
| `TelemetryStreamWriter` raw-debug sub-queue | `debug_queue_limit = 2048`; byte cap `MAX_DEBUG_CAPTURE_BYTES = 64 MiB` (`MUSEBOARD_MAX_DEBUG_CAPTURE_BYTES` `1..512 MiB`) | Closes ONLY `debug_raw_ble.ndjson` cleanly (`stopped_byte_limit_reached` / `incomplete_overflow`), disarms worker debug, **never aborts EEG/sensor capture** or auto-deletes files |
| Live analytics queues (`backend/analysis/live_runner.py`) | `eeg_queue=1024`, `imu_queue=512`, `drl_ref_queue=256`, `control_queue=64` | Drop-oldest per stream (`pending_drop_gap` consumable flag, §1.3/§2.1 of `DERIVED-ANALYTICS-CONTRACT.md`) |
| Writer shutdown join timeout | `5.0 s` per writer thread (`flush()` + `os.fsync()`) | Timeout marks incomplete streams `"incomplete_flush_timeout"` and capture `status = "failed"` |

### 1.5 Partial Startup, Failure, Crash Recovery & Multi-Capture Rules

- Partial startup failure marks capture `"failed"`, cleans open handles, leaves `by_run` clean.
- Non-debug stream queue overflow, disk error, or flush timeout marks capture `"failed"`, preserves valid prefixes, writes atomic `manifest.json`.
- Crash/restart `_recover()` scans `samples.ndjson` and every existing optional `*.ndjson` file (`MAX_EVENT_BYTES + 1024`, `allow_partial=True`), retains valid prefixes, marks `"interrupted"` / `"interrupted_recovered"`, writes `manifest.json`, and never silently resumes/concatenates.
- Stopping capture #1 drains/closes writers and disarms raw debug while keeping BLE open; capture #2 gets a new `capture_id`, new `origin`, copied `handshake_snapshot`, and raw debug `OFF`.

### 1.6 Bounded Readers, Reopen/Export Ownership Split & Rollback

- **DOE-89 owns:** `backend/capture/telemetry_readers.py` (symlink rejection, bounded `readline`, `allow_partial`), unchanged `samples.csv` / `markers.csv` / `ranges/{range_id}.csv` / `manifest`, and additive `GET /api/captures/{capture_id}/streams/{stream_name}.csv` (`aux_eeg`, `optics`, `imu`, `battery`, `control`, `drl_ref`, `discontinuities`; never exports `debug_raw_ble.ndjson`).
- **DOE-91 owns (Phase 5):** NiceGUI / Lichtblick export & display integration and optional `.mcap` recording/replay.
- **Rollback:** `MUSEBOARD_ENABLE_EXTENDED_TELEMETRY=0` disables auxiliary capture while retaining all existing recordings, markers, SQLite rows, and v1 reviews.

---

## 2. Raw-Debug Command/Ack Lifecycle, Overload Isolation & All-Private-Output Safeguards (`F04`)

### 2.1 Explicit Authority & UI Ownership

- **DOE-89 owns:** Backend command/ack authority (`worker_io.py`, `macos_native.py`, `openmuse_session.py`, `service.py`, `capture/api.py`), overload isolation, `CONTROL` allowlisting, and private storage safeguards.
- **DOE-91 owns:** Track 3 NiceGUI `/telemetry-admin` UI controls calling DOE-89's API.

### 2.2 Default-Off State Machine, Per-Capture Generation & Serialized Transitions

- **Default state:** `raw_debug_enabled = False`, `raw_debug_generation = 0` (monotonically incremented per arm/disarm within a BLE session; reset to `0` ONLY on new BLE session / reconnect), `raw_debug_state = "off"`.
- **Serialization lock:** `AcquisitionService` owns a per-session `debug_control_lock: asyncio.Lock` so concurrent `POST /debug-raw` (`enabled=True`/`False`), `stop_capture`, `stop_session`, and disconnect cleanup execute **strictly one transition at a time** — eliminating arm/stop/new-capture interleaving races.
- **HTTP Control Endpoint:** `POST /api/captures/{capture_id}/debug-raw` (`{"enabled": bool}`, `extra="forbid"`):
  - Requires active connected `openmuse` session AND `capture_id` is the currently active `"recording"` capture.
  - Rejects (`409` `CaptureError`) when disconnected, scanning, capture stopped/failed/interrupted, `transport == "libmuse"`, or `raw_debug_state == "unconfirmed_worker_state"` (requires reconnect before re-arming).
  - Never opens a second BLE owner or silently starts a new recording.

### 2.3 Strict Sink-Ready → Worker-Apply → ACK Ordering & Race Reconciliation

Enabling raw debug (`enabled=True`) MUST follow this exact ordered sequence under `debug_control_lock`:

1. **Step 1 — Parent Prepares & Binds Sink FIRST:**
   - Allocate `target_generation = session.raw_debug_generation + 1` and `request_id = uuid4().hex`.
   - Call `captures.prepare_debug_sink(capture_id, target_generation)` which runs `validate_private_storage_root()`, verifies `capture.status == "recording"`, opens `recordings/<capture-id>/debug_raw_ble.ndjson` (`O_WRONLY | O_CREAT | O_EXCL` or `O_APPEND` on re-arm within same capture, `0o600`, zero symlinks), and binds `(active_debug_capture_id = capture_id, active_debug_generation = target_generation)` in `TelemetryStreamWriter`.
   - **Sink-open failure rollback:** If `prepare_debug_sink` raises `OSError` / `CaptureError`, abort immediately (`raw_debug_state` stays `"off"`, worker command is never sent, error returned).
2. **Step 2 — Worker Applies State BEFORE Emitting ACK:**
   - Parent sends `{"command": "set_raw_debug", "enabled": True, "capture_id": capture_id, "debug_generation": target_generation, "request_id": request_id}\n` to worker stdin.
   - Inside worker (`openmuse_worker.py` / `openmuse_session.py`, single asyncio loop thread), `Controls._read()` enqueues the control request; the session handler validates preconditions (connected, capture/generation monotonic), sets `self._raw_debug_armed = True`, `self._raw_debug_capture_id = capture_id`, `self._raw_debug_generation = target_generation` **BEFORE** calling `output.offer("debug_control_ack", request_id=..., capture_id=..., debug_generation=..., enabled=True, applied=True)` on the essential lane.
3. **Step 3 — Parent Correlates `(request_id, capture_id, debug_generation)` & Handles Races/Timeouts:**
   - Parent awaits the matching `DebugControlAckEvent` (`2.0 s` timeout).
   - **Late / stale event guard:** `TelemetryStreamWriter.offer_raw_debug(event)` accepts `RawDebugEvent` **ONLY if** `(event.capture_id, event.debug_generation) == (bound_capture_id, bound_generation)` and `debug_enabled` is True. Any stale event from Capture #1 or an expired generation is dropped (`stale_debug_events_dropped += 1`) — old capture bytes can **never** leak into Capture #2!
   - **Late ACK / timeout reconciliation:**
     - If the `2.0 s` arm ACK times out: immediately unbind the sink in `TelemetryStreamWriter` (and unlink `debug_raw_ble.ndjson` ONLY if it was newly created in this step and still has `0` written bytes — never deleting pre-existing data), then issue a bounded corrective disarm (`set_raw_debug(enabled=False, debug_generation=target_generation + 1)` with `2.0 s` wait).
     - If the corrective disarm ACKs cleanly → state returns to `"off"` and HTTP returns `504` timeout error (zero false acknowledgment).
     - If the corrective disarm ALSO fails/times out (or worker stdin is broken) → transition `raw_debug_state = "unconfirmed_worker_state"`, emit updated `ProducerSessionState`, block any future arming on this session until disconnect/reconnect, and return explicit error without aborting primary EEG!
   - **Capture stop / session stop:** Under `debug_control_lock`, unbind sink + send `set_raw_debug(enabled=False)` (waiting up to `2.0 s` if session still connected) before closing `TelemetryStreamWriter`. Late ACKs matching expired `request_id` are discarded cleanly (`stale_acks_ignored += 1`).

### 2.4 Accepted Worker Stdin Commands & `query_control_status`

Update `Controls._read()` in [backend/acquisition/worker_io.py](../../../backend/acquisition/worker_io.py) to read bounded `\n`-delimited JSON lines (`CONTROL_BYTES = 4096` per line) without closing stdin on non-terminal commands:

1. `{"command": "stop"}` → set `self.stop`, close stdin.
2. `{"command": "disconnect"}` → set `self.stop`, close stdin.
3. `{"command": "set_raw_debug", "enabled": bool, "capture_id": str, "debug_generation": int, "request_id": str}` → mutates worker debug state first, emits `DebugControlAckEvent`.
4. `{"command": "query_control_status", "request_id": str}` → exposed by parent `POST /api/sessions/{run_id}/query-control-status` (`openmuse` connected only, rate-limited `<= 1` request per `5.0 s` in parent & worker); sends ONLY existing read-only `v6` and `s` commands (`MuseS.send_command`) and emits `ControlCommandAckEvent(command="query_control_status", request_id=..., applied=bool, reason=...)` on the essential lane. If BLE write fails, returns `applied=False` without killing EEG unless connection itself is lost.

Invalid/unknown/oversized commands set `self.invalid = True` and stop cleanly.

### 2.5 Wire Sequencing, Strict Validator Preservation & End-to-End Debug Isolation

To preserve both strict wire ordering (`EventDecoder.decode()` in [protocol.py](../../../backend/acquisition/protocol.py#L113) and `AcquisitionService._observe()` in [service.py](../../../backend/acquisition/service.py#L549)) **and** isolate optional raw-debug load across worker, pipe/adapter, and writer boundaries:

1. **Single dequeue-time wire sequence allocation (`worker_io.Output`):**
   - `Output.offer(kind, **payload)` validates the payload fields (excluding `sequence`) and enqueues `(kind, payload)` into either `essential_queue(1024)` (fatal `ProtocolError` on full) or `raw_debug_queue(256, 512 KiB)` (drops incoming `raw_debug` **before** assigning any wire `sequence`, increments `worker_raw_debug_dropped_count`, never raises `ProtocolError`).
   - `Output.run()` strictly drains `essential_queue` before `raw_debug_queue` and **allocates `sequence` (`seq = self.sequence; self.sequence += 1`) and serializes JSON strictly at dequeue time** immediately before `_write()`.
   - **Priority drain trace (no `0, 2, 1` inversion):** Suppose essential EEG, `raw_debug`, and essential ACK are offered before `Output.run()` drains → `Output.run()` drains essential EEG (`seq=0`), essential ACK (`seq=1`), then `raw_debug` (`seq=2`) → wire order is strictly **`0, 1, 2`**. Any dropped `raw_debug` item was discarded pre-numbering, so it never creates a wire `sequence` gap.
   - **Source identity vs. transport order:** Wire `sequence` measures stdout frame order only; causal/sample identity uses `PacketTimingMeta` (`ble_notification_seq`, `packet_in_notification`, `sample_in_subpkt`), and raw-debug attribution uses `(capture_id, debug_generation, observed_monotonic_sec)`.
2. **Parent wire validation & side-channel dispatch (`macos_native.NativeAdapter` + `service.py`):**
   - `NativeAdapter._read_stdout()` calls `self._decoder.decode()` on **every** stdout frame first, verifying strict contiguous wire `sequence` (`0, 1, 2, ...`).
   - **After `EventDecoder.decode()` succeeds:**
     - `RawDebugEvent` is dispatched **only** to `self._raw_debug_queue(256)` via `put_nowait` (overflow drops the frame and increments `adapter_raw_debug_dropped_count` without blocking stdout reading) and consumed by a dedicated side-channel loop (`service._observe_raw_debug(session, event)`) that forwards to `captures.offer_raw_debug()` and `include_raw_debug=True` observers. It **never** enters `self._queue` or `AcquisitionService._observe()`.
     - All essential events enter `self._queue(1024)` → `AcquisitionService._observe()`, arriving as a strictly increasing subsequence of wire sequences (e.g., `0, 1, 3, 4` when `2` was raw debug). Both `EventDecoder.decode()` and `service.py:549` (`event.sequence <= session.last_sequence`) stay **100% strict and intact**, and delayed or dropped raw frames in `_raw_debug_queue` can never trigger out-of-order failures in `_observe()`.
3. **Terminal ordering, flush & discard policy:**
   - Offering `ConnectionEvent(state="disconnected")` or `ErrorEvent` sets `Output._terminal_enqueued = True`, **immediately flushes/discards all pending items in `raw_debug_queue`** (adding them to `worker_raw_debug_dropped_count`), and rejects any subsequent `raw_debug` offers. Thus `disconnected` is guaranteed to be the final stdout frame, preserving `NativeAdapter._successful_exit(terminal=True)`.
4. **Honest shared-pipe latency bound:**
   - An already in-progress `_write()` of a single bounded `RawDebugEvent` (`payload_hex <= 4096` chars, `<= 5 KiB` NDJSON line) finishes on stdout before the next essential frame writes. MuseBoard claims **bounded single-frame head-of-line delay** (not mid-frame preemption or literal zero latency).

| Stage | Essential Lane (EEG, Aux, Optics, IMU, Battery, Control, DRL/REF, ACKs) | Isolated Raw-Debug Lane (`RawDebugEvent`) |
| :--- | :--- | :--- |
| **Worker `Output`** (`worker_io.py`) | `essential_queue(1024)` drained strictly first; `sequence` assigned at dequeue; overflow raises `ProtocolError` | `raw_debug_queue(256, 512 KiB)`; pre-sequence `put_nowait` drop increments `worker_raw_debug_dropped_count` + rate-limited `LogEvent` (`<= 1 / 5 s`); discarded on terminal event |
| **Parent `NativeAdapter`** (`macos_native.py`) | `EventDecoder.decode()` first → `_queue(1024)` → `service._observe()` | `EventDecoder.decode()` first → `_raw_debug_queue(256)` (`put_nowait`, `adapter_raw_debug_dropped_count`) → side-channel `_observe_raw_debug()` |
| **Parent `TelemetryStreamWriter`** (`capture/writer.py`) | `aux_queue_limit = 4096` | `debug_queue_limit = 2048` + `64 MiB` byte cap; overflow/cap closes ONLY `debug_raw_ble.ndjson` cleanly and triggers disarm |

### 2.6 `CONTROL` Allowlist, Routing Exclusions & All-Private-Output Safeguards

- **`CONTROL` allowlist (`ControlAllowlistSnapshot`):** ONLY `fw`, `hw`, `rc`, `bp`, `preset`, `ps`. Strip `hn`, `sn`, `mac`, `bt_addr`, `id`, and unknown keys (`unknown_key_count` only).
- **Routing / logging exclusions:** `RawDebugEvent` never enters `_Session.retained`, `/api/sessions/{run_id}/events`, Python/Uvicorn logs, error details, or non-debug observers (`include_raw_debug=False` default).
- **All-private-output root validation (`validate_private_storage_root(root, project_root)`):**
  - Enforced before creating or writing **EVERY** newly added private output (`samples.ndjson`, `aux_eeg.ndjson`, `optics.ndjson`, `imu.ndjson`, `battery.ndjson`, `control.ndjson`, `drl_ref.ndjson`, `discontinuities.ndjson`, `debug_raw_ble.ndjson`, `manifest.json`, and `analysis/telemetry_*.json`):
    1. Reject any symlink component (`path.is_symlink()` or symlink parent inside root).
    2. Resolve `resolved = root.resolve()`. Reject if `resolved` is inside tracked source trees (`backend/`, `frontend/`, `docs/`, `e2e/`, `config/`, `native/`, `experiments/`, `.git/`) OR is a non-ignored path inside `project_root` (checking against `recordings/` / `.work/` / external temp/user paths outside tracked trees).
    3. Reject if `MUSEBOARD_SDK_ROOT` is configured and `resolved` falls inside `Path(MUSEBOARD_SDK_ROOT).resolve()` (protects public share / SDK mirrors!).
    4. Never automatically delete pre-existing personal recordings or databases.

### 2.7 `F04` Proving Cases (Planned for Post-Approval Implementation)

- **Sink-ready / ACK / race tests:**
  - Sink-open failure (`OSError` or unsafe root) rolls back before worker command is ever sent.
  - Delayed arm ACK arriving after `2.0 s` timeout triggers corrective disarm and leaves parent `"off"` (or `"unconfirmed_worker_state"` if disarm fails), never falsely acknowledging saving.
  - Overlapping enable/disable/stop requests serialize cleanly; stale ACKs are ignored.
  - Old Capture #1 `RawDebugEvent` arriving after Capture #2 starts is dropped by `(capture_id, debug_generation)` mismatch and never enters Capture #2's `debug_raw_ble.ndjson`.
- **`query_control_status` tests:** accepted when connected (`applied=True`), rate-limited (`429`/`409`) within `5.0 s`, rejected when disconnected or `libmuse`.
- **Priority lane sequencing & terminal isolation:**
  - Alternating essential EEG + raw debug + essential ACK queued before drain emits strictly monotonic wire sequences (`0, 1, 2`) passing both `EventDecoder.decode()` and `AcquisitionService._observe()`.
  - Saturating `Output.raw_debug_queue` and `NativeAdapter._raw_debug_queue` drops raw events cleanly without wire sequence gaps, without failing the essential stream, and without delayed raw delivery tripping `_observe()`.
  - Terminal `ConnectionEvent(state="disconnected")` discards remaining queued `raw_debug` items so `_successful_exit(terminal=True)` sees zero post-terminal frames.
  - Slow/stalled pipe with `raw_debug` respects declared bounded single-frame (`<= 5 KiB`) head-of-line delay for subsequent EEG/ACK frames.
- **All-private-output root safeguard:** pointing `MUSEBOARD_RECORDINGS_ROOT` at `docs/`, `backend/`, a non-ignored repo folder, a symlink, or `MUSEBOARD_SDK_ROOT` refuses creation of `aux_eeg.ndjson`, `optics.ndjson`, `imu.ndjson`, `battery.ndjson`, `control.ndjson`, `drl_ref.ndjson`, `debug_raw_ble.ndjson`, and `analysis/telemetry_*.json`.
- **Privacy allowlist & routing:** synthetic `CONTROL` with `hn`/`sn`/`mac`/unknown keys strips private fields across `control.ndjson`, `manifest.json`, logs, and WS.

---

## 3. Implementation Contract Addendum (`F08` Cycle 006 Reconciliation)

1. **Observed vs. Expected Manifest Stream Metadata (`F15`):**
   - `manifest.json` separates truthfully observed data (`observed_channels`, `observed_source_tags`, `observed_nominal_rates_hz`, `observed_variants`) from declared preset metadata (`expected_channels`, `expected_nominal_rate_hz`, `expected_variants`).
   - Top-level `streams[name]["channels"]` and `streams[name]["nominal_rate_hz"]` reflect only observed rows (`[]` and `None` when zero rows exist, and `nominal_rate_hz = None` when multiple rates such as `0x88` `0.2 Hz` + `control_bp` `0.0 Hz` co-occur), preserved across stop, reopen, marker edits, and `scan_ndjson_recovery_details` recovery.
2. **Per-Destination Git & Symlink Private Path Enforcement (`F16`):**
   - `backend/capture/storage_guard.py` provides `validate_private_output_path(root, target, project_root)` alongside multi-extension root probes (`.ndjson`, `.json`, `.tmp`).
   - Every private destination file (`samples.ndjson`, `manifest.json`, `manifest.tmp`, auxiliary `*.ndjson`, `debug_raw_ble.ndjson`, and `analysis/telemetry_*.json` + temp files) is validated against `git ls-files`, `git check-ignore -q --no-index`, ancestor symlink checks, subtree symlink checks, and `MUSEBOARD_SDK_ROOT` BEFORE directory/file creation, without modifying pre-existing files on refusal.
3. **Owned Per-Attempt Temporary Files & Concurrent Publication Idempotency (`F19` Cycle 007):**
   - `telemetry_review._publish` allocates per-attempt unique temp paths (`.telemetry-review-{report_id}.{pid}.{uuid4().hex}.tmp` via `_make_publish_temp_path`), runs `validate_private_output_path` on the exact candidate before `folder.mkdir`/`os.open(..., O_WRONLY | O_CREAT | O_EXCL | O_NOFOLLOW)`, retries only `FileExistsError` up to `_MAX_TEMP_CREATE_ATTEMPTS = 8`, cleans up **only** the handle-owned `owned_temp` path in `finally` (never deleting colliding unowned sentinels), and catches `os.link` `FileExistsError` separately to return `_read_saved(...)` idempotently under concurrent identical publications.
