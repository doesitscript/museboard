# Operational scenarios and remaining validation

This is the home for repeatable cases discovered during connection work.
Unit tests stay fast and synthetic; these optional scenarios can use longer
running local services, lab infrastructure and physical hardware. New cases
get an ID, trigger, expected assertions, prerequisites and a metadata-only
receipt path. A documented case is not automatically an implemented or passed test.

| Case | Implemented coverage / next precise validation | Needed to finish |
| --- | --- | --- |
| [N10 sustained acquisition](N10-long-running.md) | Runnable HTTP/WS harness and separate synthetic service. Checks progress, four-channel mapping, monotonic sample timestamps, transport provenance and successful final cleanup. | The 60-second hardware trial passed; requested 600 seconds failed with Bluetooth loss after 129,546 samples. Investigate cause and rerun. Add RSS/CPU and reference-clock instrumentation before claiming bounded long-term resources or accurate timing. A short run is only a smoke test. |
| N11 lifecycle and backpressure | Unit tests exercise stop during delayed connect, failed commands/cleanup, bounded pipe queue, blocked writer cancellation, broken stdout and finished-replay/reader close races. | Real-service slow subscriber/disconnect stress, repeated start/stop, process exit and orphan/lease checks under sustained load. Build a fault-injectable worker fixture; do not simulate success by omitting failure assertions. |
| N12 radio loss and recovery | Unexpected BLE loss fails the session; there is no silent automatic reconnect. | Controlled power-off/out-of-range trial, persisted failure and bounded cleanup, then explicit successful reconnect. Needs a live headband or reproducible radio fixture. |
| N13 timing and loss | Decoder tests verify mapping/finite values; stream timestamps are reconstructed at nominal 256 Hz. | Validate upstream packet counters, duplicate/reorder/loss behavior and scaling against known fixtures/reference recorder. Add independent monotonic arrival/counter analysis; sample-relative time alone cannot measure physical packet loss. |
| [N14 electrode contact](../../bluetooth/electrode-contact.md) | Contact remains unknown; neither EEG receipt nor eight preset channels establishes good contact. | Implement/validate a quality metric with off-head, lifted-electrode, poor-reference, restored-contact and blink/motion trials. Needs labeled physical trials and reference observations. |
| N15 Mac sleep/wake and Bluetooth authorization | Short live connection evidence exists; post-reboot discovery improved, cause unproved. | Sleep/wake, Bluetooth toggle, revoked/granted permission and competing-client cases; verify failure messages, cleanup and explicit recovery. Needs a dedicated test window on the Mac. |
| N16 Linux parity | POSIX worker boundary and Bleak path are retained; unit preflight recognizes Linux. | Real BlueZ adapter/permissions, discovery/EEG/stop/reconnect and N10 on the target distribution. A mock does not validate Linux Bluetooth. |
| N17 idle auto-off versus active streaming | User confirmed the headband powered itself off while waiting between tests on November 24. | Research exact MS-03 firmware idle behavior and compare powered/unconnected, connected/no-stream and active-stream sessions. User suggested consumer meditation mode; determine the corresponding developer command, if any, before adding keepalive traffic. No arbitrary heartbeat or auto-reconnect is implemented. |

## Evidence rules

N17 research: the inspected muse-lsl legacy `Muse.keep_alive()` writes `k`,
and its legacy direct-record loop sends it every ten seconds. The separate
Athena class's `start()` instead uses `dc001` twice, optional `L1`, then `s`;
it does not expose that legacy keepalive method. OpenMuse uses the same Athena
startup pattern. This is not evidence that `k` is needed or supported on MS-03.
The current worker starts streaming and keeps the BLE session/subscriptions open
until stop/failure. Test active-session continuity first; research firmware idle
behavior before borrowing a command from another generation.
Sources: [pinned legacy driver](https://github.com/alexandrebarachant/muse-lsl/blob/e8e0e9662165b06f5fa1de3380bde7ce8c8feee2/muselsl/muse.py),
[Athena driver](https://github.com/alexandrebarachant/muse-lsl/blob/e8e0e9662165b06f5fa1de3380bde7ce8c8feee2/muselsl/athena.py),
[OpenMuse startup](https://github.com/DominiqueMakowski/OpenMuse/blob/a9be252188321e269537eabf609bc207be293f8c/OpenMuse/muse.py).

Record mode (synthetic/hardware), OS, tool versions, source revision, duration,
assertions, counts/state results and failure/cleanup outcome. Keep sensor values,
device identifiers and personal biosignals out of reports and Git. Runtime
receipts go in ignored `.artifacts/scenarios/`; concise conclusions belong here
or in [Bluetooth investigations](../../bluetooth/README.md).

The UI's acquisition notes list known missing functionality before connection.
Named skipped test contracts and short implementation notes live in
[VALIDATION-TODO](../../bluetooth/VALIDATION-TODO.md).

The [annotated file tree](../../bluetooth/recommendation.md#annotated-file-tree)
connects each implementation and test area to these gaps.

[N18: recording, marker editing and indexed snippet extraction](N18-capture-markers.md) — synthetic/API/browser checks; physical and extended-storage trials remain separate.
