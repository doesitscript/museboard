# Visualizer EEG Diagnostic Harness (DOE-96)

Isolated, opt-in diagnostic experiment used for DOE-96 to drive real historical recorded EEG through both `CaptureReplaySourceProvider` and a recorded-EEG `AcquisitionService` `Adapter` (`RecordedLiveAdapter`), and to pause/terminate stream topics without touching production runtime code or existing source recordings.

- **Status:** Opt-in isolated experiment only (never mounted by `npm run dev` or `backend/main.py`).
- **Isolation:** Dedicated ports `8002` (backend) and `5175` (Vite with `MUSEBOARD_API=http://127.0.0.1:8002`), separate SQLite DB and recording copies under `.artifacts/doe-96-diag/`.
- **Privacy:** `prepare_isolated_snapshot.py` copies raw sample JSONL only into ignored `.artifacts/doe-96-diag/` with sanitized diagnostic metadata and zero markers or original titles/notes. Never commit `.artifacts/`.
- **Rollback:** Stop `diag_server.py` and Vite on ports `8002`/`5175`, or delete `.artifacts/doe-96-diag/`. Production `backend/app.py` and `npm run dev` remain completely unchanged.

## Quick start

```bash
# 1. Stage isolated non-personal snapshot in .artifacts/doe-96-diag/
uv run python experiments/visualizer-eeg-diagnostic/prepare_isolated_snapshot.py

# 2. Run unit guard tests for TopicGateManager & RecordedLiveAdapter (no hardware/data needed)
uv run pytest backend/tests/visualization/test_diag_topic_gate.py -v

# 3. Start isolated diagnostic backend (127.0.0.1:8002) and frontend (127.0.0.1:5175)
uv run python experiments/visualizer-eeg-diagnostic/diag_server.py --snapshot-dir .artifacts/doe-96-diag
MUSEBOARD_API=http://127.0.0.1:8002 ./node_modules/.bin/vite frontend --host 127.0.0.1 --port 5175 --strictPort
```

## Corrective execution: F05–F08

Independent Cycle 005 (`2026-12-16T13:04:08-06:00`) accepted the narrowed software inactivity/binding fix; F05–F08 are resolved. F01–F04 remain resolved for prior planning/scope. See the [review log](../../docs/plans/2026-12-16--doe-96-visualizer-eeg-input/REVIEW-FEEDBACK.md). The reviewer inspected v7 (42 passing rows / 206 true assertions) and its evaluation logic without rerunning real EEG. Physical N13/N14/N17/N18 gates, unimplemented precision instrumentation and DOE-102 research remain open. No further corrective coding is requested; next actor is Josh.

First-party DOE-96 diagnostics; this capability uses the existing replay,
acquisition, lease and worker contracts. It does not adapt an external source.
`matrix_helpers.mjs` resolves each pane's leases and transform upstreams before
selecting a gate. `topic_gate.py` tracks the actual topic instance, including
release/recreation of the same sharing key. Control endpoints are async so EOF
injection reaches DSP listeners on their owning event loop.

The preparation command copies **private EEG with generic metadata**. Renaming a
recording does not make its signal non-personal. Keep the entire snapshot and
all receipts ignored. Generic capture IDs use the application's canonical hex
format, and the runner reads them from the snapshot manifest. To preserve a
previous receipt/snapshot, choose a new `--target-dir`; preparation replaces the
chosen target's `data/` folder. Never point it at original recording storage.

Run with the installed Node 24.21.0 and uv environment, without installing:

```bash
UV_NO_SYNC=1 uv run --no-sync pytest backend/tests/visualization/test_diag_topic_gate.py backend/tests/visualization/test_doe96_eof_propagation.py --no-cov
node --test experiments/visualizer-eeg-diagnostic/matrix_helpers.test.mjs
# Start servers as above; use `vite frontend` so the dashboard entry point is served.
MUSEBOARD_API=http://127.0.0.1:8002 ./node_modules/.bin/vite frontend --host 127.0.0.1 --port 5175 --strictPort
node experiments/visualizer-eeg-diagnostic/run_browser_matrix.mjs --out .artifacts/doe-96-diag/new-receipt.json
```

The full runner records these case combinations, not every combination of
visualizer, delivery mode and scenario:

| Delivery | Plugins | Cases |
| --- | --- | --- |
| Unbound | All six | C1 |
| Live substitute, held before first EEG | Raw, Butterchurn | C2 |
| Replay | All six | C3 source contrast, C4 pause, C5 natural EOF |
| Replay | Butterchurn | F06 unchanged source refresh after EOF; second preset C3+C6 |
| Replay, upstream silent gate | Waveform, Spectrogram, Dual Delta | C6 |
| Live substitute, silent adapter hold | Raw, Butterchurn, PSD bands | C6 |
| Live substitute, resume then terminal | Raw, PSD bands | C7a+C8 |
| Replay upstream EOF / direct transform terminal | PSD bands | C7a (corrected Row 32), C7b |
| Two replay inputs | Butterchurn, Dual Delta | C9, each loss direction then both stopped |
| Live substitute A never starts, replay B continues | Dual Delta | F05 |
| Replay A ends, live substitute B continues then ends | Dual Delta | F07 fixed cached baseline |

`waitForPaneDelivery` requires actual EEG data, rather than a status message or
an unrelated topic's progress, and rejects missing prerequisites. Semantic
checks classify each row as pass/fail/inconclusive. Failures, inconclusive rows
and unexpected HTTP/browser errors produce exit 1. A mid-matrix exception is
saved as a failed phase with preceding rows retained. There are no blanket
HTTP-error exclusions: route, method, status and phase remain in the receipt.

Available measurements are topic attempted/forwarded/dropped totals, per-output
counts, separate data-only counters, data drops/forwarding after a gate cutoff,
server monotonic last-data/terminal/stop times and topic arrival ages. Transform
snapshots also expose current pending/drop counts, processor/dependency epochs
and buffered sample counts, without signal values. UI and
pixel windows demonstrate visible state at sampled checkpoints. Injection time
is a server event, not browser terminal-arrival time. A changed pixel may be a
label or engine motion; delivery counters must corroborate it.

**Unimplemented instrumentation:** individual processor admit/complete totals and historical mailbox
counters, separate status-kind counters, per-WebSocket send/receive counts, browser per-slot arrival timestamps,
precise terminal-to-render latency and a bounded 500 ms/2000 ms quiescence
search. Those measurements remain unavailable; this runner does not establish
queue-drain bounds, an exact 5.5-second browser deadline, or causal/numerical EEG
sensitivity. Its later stale/terminal windows are sampled visual evidence.
Physical BLE/contact/timing acceptance and DOE-102 research remain separate.

Disable/rollback: stop only the diagnostic processes you launched, remove the
experiment to disable its routes, or remove only its chosen isolated snapshot.
Preserve failed and partial receipts after acceptance as diagnostic history. The normal application never installs the gate.

For a bounded replay rerun use `--phases ReplayMatrix --plugins scientific-dual-delta`;
the receipt records these restrictions. Omit both flags for the full matrix.

Dual replay trials restart the two exact current replay topics together before
checking comparison delivery. This avoids phase-offset loop resets repeatedly
interrupting warmup in short diagnostic windows. They keep independent playback
and use existing replay control endpoints; they do not alter default transport,
lease ownership, clocks, or add a new product synchronization policy. Earlier
unsynchronized/grouped setup failures remain in their original receipts.

Current receipts omit numeric signal summaries and HTTP request bodies. They
retain inline state/cache flags and named assertion outcomes. Earlier private
receipts remain preserved; review their technical fields without dumping signal
summaries into shared logs. Driver window timestamps use Node `performance.now()`;
server topic times use Python monotonic time. Neither is a browser input-arrival
measurement, and their origins must not be subtracted from one another.

After stopping a recorded-live session through the diagnostic API, the runner
refreshes the dashboard's source catalog before creating another pane. This
prevents a cached ended live stream from being selected by a fresh pane.
