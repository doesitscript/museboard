# N10 — sustained acquisition through a real local service

The runner is `backend/validation/n10.py`. The default duration is **600 seconds
after the first EEG event**, with a separate startup deadline. This is an
opt-in operational test; it is not run by `npm ci` or the default unit suite.
Start in synthetic mode to verify our API/event/database lifecycle without a
headband. Both modes use real HTTP/WebSocket services and SQLite.

## Synthetic service

From the project root, start this in one terminal:

```bash
uv run python -m backend.tests.labs.scenario_server
```

In another terminal:

```bash
uv run python -m backend.validation.n10 --seconds 600 \
  --output .artifacts/scenarios/N10-mock-600s.json
```

The service binds only `127.0.0.1:8010`, uses a temporary database and produces
explicitly synthetic values. It has no BLE connection. Stop it with Ctrl+C.
For a quick harness check, use `--seconds 10`; do not call that a ten-minute pass.

## Real MS-03

Start the normal application with `MUSEBOARD_TRANSPORT=openmuse` (the default).
Keep the unplugged headband powered on nearby with other clients disconnected.
Then run:

```bash
uv run python -m backend.validation.n10 --base-url http://127.0.0.1:8000 \
  --seconds 600 --allow-hardware \
  --output .artifacts/scenarios/N10-hardware-600s.json
```

Mode is checked against the server **before scanning**. Without
`--allow-hardware`, the runner refuses the normal hardware server. It requires
exactly one discovered Muse candidate; resolve ambiguous device selection before
running. Loopback URLs only; a local SSH tunnel can later expose a dedicated lab
service. Avoid backend edits/reload during acquisition. An isolated Uvicorn
server without `--reload` is preferable for longer measurements.

Assertions: valid ordered events, expected four-channel mapping, increasing
relative timestamps, continuing EEG, no native error, final successful session
and cleanup, persisted packet count at least as large as observed count. Reports
contain counts/provenance and the largest observed event-arrival gap, not raw EEG.
Failed runs exit nonzero and overwrite the chosen receipt with a failed result.
Use distinct output files to preserve separate trials.

This does **not** certify electrode contact, loss-free radio reception, wall-clock
accuracy, CPU/RAM stability or reconnect behavior. Those require the other
fixtures/instrumentation in the [registry](README.md). Longer runs can use
`--seconds 3600` or up to 86400; allow time for battery/power constraints. No
sleep prevention, charging bypass or undocumented keepalive is enabled.

## Recorded trials — November 24, 2026

| Mode / requested duration after first EEG | Result | Metadata receipt |
| --- | --- | --- |
| Synthetic / 10 seconds | Passed; 886 observed, 887 persisted samples | `.artifacts/scenarios/N10-mock-smoke.json` |
| Synthetic / 600 seconds | Passed; 52,711 observed/persisted samples | `.artifacts/scenarios/N10-mock-600s.json` |
| MS-03 OpenMuse / 60 seconds | Passed; 15,252 observed/persisted samples | `.artifacts/scenarios/N10-hardware-60s.json` |
| MS-03 OpenMuse / 600 seconds | **Failed early**; backend recorded 129,546 samples, then worker reported Bluetooth connection lost. Cause unconfirmed. | `.artifacts/scenarios/N10-hardware-600s.json` |
| MS-03 OpenMuse / 120 seconds after reconnect | **Failed early**; 16,748 observed samples, worker reported Bluetooth connection lost; cause unconfirmed | `.artifacts/scenarios/N10-hardware-reconnect-120s.json` |
| Live dashboard reconnect after the first failure | Passed; 22 samples at observation, relative-clock/contact-unknown labels visible, clean disconnect | `.artifacts/scenarios/live-dashboard.json` |

The longer test did its job: it exposed an issue beyond the short capture.
Do not call the hardware path stable based on the passing synthetic/short runs.
Next: reproduce while recording metadata-only battery/radio state, compare
active streaming versus idle/no-stream behavior, and sequentially compare
muse-lsl under equal conditions. Do not assume a legacy keepalive fixes this.
Hour/overnight operation, resource growth, sleep/wake, clock accuracy and contact
quality remain open. Raw EEG was not retained in these reports.
