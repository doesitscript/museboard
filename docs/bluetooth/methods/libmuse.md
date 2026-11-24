# Native Muse SDK: connects, startup investigation remains open

**Observed partial success:** LibMuse 8.0.5 discovered Muse and progressed through
scanning, connecting and connected. **Observed failure:** zero EEG packets
reached MuseBoard before SDK startup failed. A redacted diagnostic exposed:

```text
StartStreaming::on_serial_response throws exception
BadStateError: the headband was already streaming data, when libmuse expected it not to be
```

This is abnormal for the intended EEG workflow. The radio connection opened,
but the vendor library did not complete its transition to a usable stream.
The error describes the state disagreement; it does not establish its cause.

**Potential blockers:** startup command ordering, protocol expectations,
preset selection and firmware/library interaction remain research candidates.
The headband reported firmware 3.1.29 through OpenMuse; this alone does not
prove compatibility or incompatibility with a LibMuse version.

Trials of MS-03 preset selection and configuration timing, and an acknowledged
developer halt before reconnecting, did not resolve the failure. Those trial
production changes were removed; the worker retains the vendor sample behavior
and a TODO. A diagnostic build that allowed error logs to continue, matching
the sample's logging behavior, then received a typed communication error and
still no EEG. Production failure handling was retained.

**Next check:** compare a minimal, pristine vendor sample against a fresh device
session and the successful Athena startup sequences. Full Xcode is needed for
that original sample/test workflow. Check vendor SDK/firmware release notes and
supported toolchain combinations. Do not lower deployment floors to force an
8.0.9 pass on this macOS 12.7.6 host.

Sources: [vendor SDK overview](https://choosemuse.com/pages/developers), downloaded
`IXNMuse.h` / `IXNMusePreset.h` and Mac `ViewController.swift` under `lab/`,
and [detailed trial history](../third-party-diagnostics.md).
Evidence: `.artifacts/labs/live-api-reboot.json` and private diagnostic builds.
