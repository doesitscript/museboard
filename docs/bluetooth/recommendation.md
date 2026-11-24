# Recommended acquisition path and layout

Use **OpenMuse 0.1.8 + Bleak 3.1.0** for the MS-03 dashboard. This is a reasoned
implementation choice, not a claim of proven long-term stability or overall
upstream maturity. The pinned OpenMuse commit is January 19, 2026; the inspected
muse-lsl commit is September 8, 2026, so OpenMuse is not the newer checkout.
Both Python paths share the Mac's CoreBluetooth stack and can share OS failures.

| Order / purpose | Why use it | What remains missing or abnormal |
| --- | --- | --- |
| 1. OpenMuse + Bleak, integrated default | Athena decoder and asynchronous startup fit our async service. Short standalone sessions decoded real EEG and cleaned up. | A requested ten-minute trial lost Bluetooth after 129,546 samples; a later dashboard reconnect worked. Cause unconfirmed. Sustained reliability, measured loss/timing accuracy and per-electrode quality remain unverified. See [scenario registry](../testing/scenarios/README.md). |
| 2. muse-lsl + Bleak, independent comparison | A second Athena implementation also received real EEG; useful for checking protocol assumptions. | Diagnostic only; not a selectable application adapter or automatic failover. Compare equal-duration captures sequentially. |
| 3. LibMuse, original SDK acceptance | Preserves the vendor examples and their intended native tests. Select explicitly for SDK troubleshooting. | Connected, then streaming startup failed with BadStateError; zero EEG. Potential state/protocol/preset cause needs research. Full SDK acceptance is incomplete. |
| 4. muse-js, potential browser route | Actual browser discovery selected the headband. | Legacy telemetry characteristic absent on Athena; initialization failed. An Athena implementation and tests would be required. |

Bleak supplies OS Bluetooth access. OpenMuse supplies Athena command encoding
and packet decoding. MuseBoard supplies process ownership, explicit failures,
bounded events, API/UI and metadata persistence. Four displayed EEG channels
are TP9, AF7, AF8, TP10. Preset p1041's eight-channel layout additionally includes
auxiliary inputs; it does not mean eight electrodes made good contact.

## Runtime controls and limits

`uv sync --locked --group dev` installs the pinned Git revision
`a9be252188321e269537eabf609bc207be293f8c` through `uv.lock`.
The production worker does not depend on `.work/diagnostics/` checkouts.
`MUSEBOARD_TRANSPORT=openmuse` is the default; set `libmuse` before starting the
server to deliberately select the vendor worker. Restart after changing it.
There is no automatic fallback that could disguise an unsuccessful SDK test.
SDK selection remains the **sample context**, not the OpenMuse transport version.
Session summaries record transport/version and source commit separately; older
rows with no transport remain explicitly unidentified.

OpenMuse acquisition needs neither Xcode nor `MUSEBOARD_SDK_ROOT`. Original
SDK preparation/build/tests retain their separate archive/toolchain requirements.
See [Xcode](xcode.md). The Linux process boundary is portable, but BlueZ,
permissions and live Linux behavior still need validation on a real Linux host.

Known limitations are shown in the dashboard before acquisition: auxiliary and
optical channels are not implemented; contact quality is unknown; device packet
loss and accurate clock synchronization are not established. Timestamps count
decoded samples at a nominal 256 Hz, relative to this session. They cannot expose
missing physical samples and must not be treated as a validated device/wall clock.
Finite EEG values establish schema validity, not biological signal quality.

## Annotated file tree

```text
museboard/
├── backend/labs/
│   ├── runtime.py                 # Explicit transport selection/readiness
│   ├── openmuse_worker.py          # Owned child process, scan/session protocol
│   ├── openmuse_client.py          # Pinned OpenMuse commands + Bleak GATT access
│   ├── openmuse_session.py         # Athena handshake, stop, failure and cleanup
│   ├── openmuse_packets.py         # Four-channel decode; relative clock only
│   ├── worker_io.py                # Bounded pipes and stop/EOF control
│   └── platforms/macos_native.py   # Shared process lease, deadlines and reaping
├── backend/validation/n10.py       # Opt-in real HTTP/WS soak; counts only
├── backend/tests/labs/
│   ├── test_openmuse_*.py          # Decode, startup, provenance and fault checks
│   ├── test_openmuse_pending.py    # Explicit skips: contact, timing/loss, keepalive
│   ├── test_worker_io.py           # Real pipes, slow reader, EOF, broken output
│   ├── test_scenario_progress.py   # Scenario clock/channel guards
│   └── scenario_server.py          # Separate synthetic service for N10
├── frontend/src/                   # Transport disclosure, bounded EEG UI, results
├── native/macos/                   # LibMuse Swift worker; SDK startup unresolved
├── docs/bluetooth/                 # Method history, sources, contact guidance
│   └── VALIDATION-TODO.md          # Pending work, affected areas and pseudocode
├── docs/testing/scenarios/         # N10 instructions and precise remaining checks
├── .work/diagnostics/              # Ignored exploratory clients, not runtime deps
└── .artifacts/scenarios/            # Ignored metadata-only scenario receipts
```

The scenario registry identifies additional fixtures/infrastructure we could
build: controlled radio loss, sleep/wake, slow subscribers, sustained resource
measurement, a reference clock, electrode-contact labeling and Linux BlueZ tests.
These are explicit remaining validation work, not silent passing placeholders.

Sources checked: [exact third-party revisions and archives](resources.md),
the pinned OpenMuse `muse.py`/`decode.py`, current MuseBoard runtime/protocol,
the short live diagnostic receipts, and [contact research](electrode-contact.md).
