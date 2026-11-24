# OpenMuse: investigation and live test

Source: [DominiqueMakowski/OpenMuse](https://github.com/DominiqueMakowski/OpenMuse),
commit `a9be252188321e269537eabf609bc207be293f8c`, package 0.1.8.
This repository specifically targets Muse S Athena and is an independent,
experimental implementation rather than an InteraXon product.

## Observed live result

The source's `find_muse()` found one Muse. Using its `MuseS` helpers, the
diagnostic connected via Bleak, initialized preset `p1041`, received 29 BLE
notifications and decoded **150 EEG samples**, then halted and disconnected.
The decoder reported an eight-channel layout; p1041 includes auxiliary inputs,
so this does not establish eight good physical electrode contacts. OpenMuse
also reported firmware **3.1.29**. Raw signal packets/values were decoded only
in memory, not written to the result artifact.

This is a successful bounded connection-and-data test, not a signal-quality,
timestamp-accuracy or full application acceptance result.

Run from `/Users/joshc/develop/museboard`:

```bash
OPENBLAS_NUM_THREADS=1 .work/diagnostics/openmuse-env/bin/python -u \
  .work/diagnostics/runners/check-openmuse.py
```

Evidence: `.artifacts/labs/live-openmuse.json`. Four upstream command-encoding
tests also passed; `.artifacts/labs/openmuse-protocol-tests.log`. Those unit
tests validate command encoding, not physical Bluetooth.

## Connection pattern inspected

The upstream code subscribes to control and data notifications, then sends a
version/status query, halt, preset, start (`dc001`, twice), low-latency (`L1`)
and status commands with short delays. The live helper used
`MuseS.connect_and_initialize()` and `parse_message()` from the downloaded
source rather than reimplementing that handshake. Cleanup used the upstream
halt helper, a delivery wait, notification removal and GATT disconnect.

The test used the same p1041 preset demonstrated by upstream. Its packet decoder
provides a concrete source to study for our eventual transport boundary. This
test does not prove that copying the handshake into LibMuse's opaque startup
routine would fix its state error.

## Installation and potential blockers

Source and isolated environment: `.work/diagnostics/OpenMuse` and
`.work/diagnostics/openmuse-env`. The application lockfiles were not changed.

```bash
uv venv --python 3.12 .work/diagnostics/openmuse-env
uv pip install --python .work/diagnostics/openmuse-env/bin/python \
  --only-binary numpy,scipy,pandas,mne-lsl,vispy -e .work/diagnostics/OpenMuse
```

- The first helper import failed because running beside the same-named source
  checkout shadowed the installed Python package. Moving the helper into
  `.work/diagnostics/runners/` resolved that local packaging issue. This was not
  a Bluetooth or headband failure.
- **Potential timing/decoder blocker:** upstream's roadmap still calls for
  experimental timestamp validation and PPG/fNIRS extraction validation.
  Validate sustained EEG timing, discontinuities and cancellation before
  production use. We did not test its visualization, LSL network publication,
  raw-file recorder, optical signal quality or multi-headband workflows.
- **Potential integration blocker:** map its packets and cleanup semantics into
  our typed event protocol, metadata store and UI, with meaningful tests. A
  working diagnostic is not yet a deployed MuseBoard transport.
- Some upstream initialization/stop helpers catch exceptions internally.
  Packet counts and disconnect state were checked independently here; production
  integration should make command failures observable rather than silently
  assuming every startup or stop operation succeeded.

Context7 lookup did not return an OpenMuse entry; it returned unrelated names.
Direct upstream README, source, dependencies, changelog and tests were used.

## Application integration

Promoted to the default pinned runtime on November 24, 2026. The ignored
standalone checkout above remains a diagnostic, while the application uses the
root lockfile and owned worker. See [recommendation, limits and file tree](../recommendation.md)
and [operational scenarios](../../testing/scenarios/README.md).
