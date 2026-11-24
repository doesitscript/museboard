# Third-party Bluetooth diagnostic history

Current, clearer method comparison: [Bluetooth work index](README.md).
This file preserves the earlier diagnostic steps. The later
[OpenMuse live result](methods/openmuse.md) is recorded separately.

2026-11-24, after the user restarted the Intel Mac running macOS 12.7.6.
MS-03 was powered on, unplugged, and phone Bluetooth was disabled. These are
developer SDK/BLE tests. Consumer-app pairing is not a prerequisite.

## Actual results

| Path | Observed result |
| --- | --- |
| Bleak/CoreBluetooth | Found 26 BLE advertisers and one Muse; opened its GATT data interface and disconnected. Successful low-level check; EEG decoding was outside this step. |
| muse-lsl Athena driver | Received 166 EEG samples, halted, waited for delivery and disconnected. Successful bounded streaming test; application integration remains to be done. |
| Native LibMuse 8.0.5 worker/API | Found and connected to Muse, but failed before EEG. This is an incomplete, abnormal startup result; possible state/protocol causes still need research. |
| muse-js 3.3.0 in real Chromium | Found and selected Muse, then failed because its requested legacy field was absent. Discovery succeeded; EEG did not. An Athena-specific extension is a potential next step, not a demonstrated permanent limitation of browser Bluetooth. |

The working path is **muse-lsl/Bleak with its Athena driver**. This is independent
of LibMuse; it does not count as passing a versioned SDK acceptance row or as
production frontend integration. No raw EEG values were saved in the reports.
The reboot preceded successful discovery; the exact cause of the earlier empty
scans was not established.

## Run the working diagnostic

From `/Users/joshc/develop/museboard`:

```bash
OPENBLAS_NUM_THREADS=1 .work/diagnostics/python-env/bin/python -u \
  .work/diagnostics/check-athena.py
```

It scans with the library's Bleak backend, chooses a Muse/Athena advertiser,
uses `create_device(..., model="athena")`, receives a bounded sample count,
halts acquisition, waits for the BLE write to settle, and disconnects. The
callback counts samples without logging their values. Result metadata is in
`.artifacts/labs/live-muselsl-reboot.json`; private device selection is kept
only in `.work/diagnostics/selected-muse.json` with mode 0600.

`.work/` is an ignored diagnostic cache, not a distributed application runtime.
Its environment, helper and downloaded source may be removed during cleanup;
do not make production code depend on those files. The root dependency lockfiles
were not changed to install these exploratory libraries.

## Sources and isolated installations

| Source | Exact checkout / package |
| --- | --- |
| [muse-lsl upstream](https://github.com/alexandrebarachant/muse-lsl) | `e8e0e9662165b06f5fa1de3380bde7ce8c8feee2`, reports version 2.5.3; includes an Athena-specific multiplexed decoder. |
| [muse-js upstream](https://github.com/urish/muse-js) | `4e864578c55dd7e26d85b429863f47ccabac54a0`; npm package 3.3.0. |

Source trees: `.work/diagnostics/muse-lsl` and `.work/diagnostics/muse-js`.
Pinned source archives and a provenance README are also retained under the
public share's `apps/muse-sdk/lab/third-party/`. Archive names include each
commit; `.artifacts/labs/thirdparty-downloads.json` records SHA-256 checksums.
Python environment: `.work/diagnostics/python-env`; JavaScript packages and
real-browser harness: `.work/diagnostics/js-runner`. Python used an editable
installation of the pinned local muse-lsl checkout; JavaScript installed
`muse-js@3.3.0` and esbuild with install scripts disabled. The browser used its
actual Bluetooth chooser, not Playwright's simulated Bluetooth facilities.

Recreate the source/environment using the exact commits above, then:

```bash
uv venv --python 3.12 .work/diagnostics/python-env
uv pip install --python .work/diagnostics/python-env/bin/python \
  --only-binary numpy,scipy,pandas,scikit-learn -e .work/diagnostics/muse-lsl
```

Context7 was consulted for Muse libraries and Bleak. It did not return an
official LibMuse entry. The downloaded upstream source confirmed its Athena
driver and the legacy characteristic assumptions in muse-js. Bleak's known
unfiltered-scan issue affects macOS 12.0–12.2 and was fixed in 12.3; both
unfiltered and Muse-service-filtered scans were tested here.

## Native SDK blocker and rejected trials

A private diagnostic build redacted identifiers and numeric data before
emitting SDK error text. It reported:

```text
LIBMUSE: StartStreaming::on_serial_response throws exception
LIBMUSE: Error: BadStateError: the headband was already streaming data, when libmuse expected it not to be
```

An acknowledged developer `h` halt command followed by clean GATT disconnect
did not make the subsequent LibMuse 8.0.5 session stream successfully.

The downloaded `IXNMusePreset.h` assigns MS-03 four-channel EEG preset 1021;
sample preset 21 is documented for older models. `IXNMuse.h` also says
`getModel()` reports MU-02 before CONNECTED for later models. A regression test
reproduced the preset-selection mismatch, but model-aware selection and delayed
configuration trials did not fix live SDK startup. Those trial changes were
removed; the native worker retains the vendor example with a nearby TODO.
Allowing error logs to remain nonfatal in a diagnostic build, like the vendor
sample, exposed the subsequent typed communication failure and still yielded
zero EEG. Production error handling was retained.

Evidence: `.artifacts/labs/live-native-reboot.json`,
`.artifacts/labs/live-api-reboot.json`, `.artifacts/labs/thirdparty-js.json`,
and the red/green trial logs under `.artifacts/labs/native-helper/`.
These distinguish physical streaming success from SDK-specific failure.

Production integration of the working Athena transport still needs dependency,
protocol and cleanup tests. Resolving LibMuse startup remains separate; neither
path silently substitutes for the original five-release native acceptance matrix.
