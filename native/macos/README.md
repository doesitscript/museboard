# Native Muse adapter

The Swift worker links one verified Mac SDK's static `Muse.framework` and
runs that release's LibMuse callbacks. Python builds a case-specific
`MuseBridge.app` and starts its embedded executable with argument arrays.
The worker's stdio protocol is defined in [protocol.py](../../backend/labs/protocol.py).

## Build and test

`build_native(case, prepared, artifact_dir)` takes the output of the SDK
preparation step. It checks the original deployment floor, host architecture
and selected Mac SDK, then uses `xcrun swiftc` to compile and link the worker.
It records the compiler command, diagnostics, and fingerprints of the first-party
source, prepared framework, toolchain and resulting bundle. A later request can
reuse a matching verified bundle. Full Xcode is required for XCTest and the
original sample project. Compatible Command Line Tools can compile the bridge.

To run the Swift core tests with full Xcode selected, use:

```bash
swift test --package-path native/macos --scratch-path "$PWD/.artifacts/labs/native-tests"
```

The XCTest target drives an injected driver and clock. It checks discovery,
connection ordering, validated EEG records, disconnect cleanup and failure paths
without a headband. The linked fixture runner exercises actual vendor connection,
EEG and log packet objects without starting Bluetooth. It also checks scan stop,
EOF and callback-queue failure. After preparing the case, run it with the SDK
version and its deployment floor:

```bash
bash native/macos/Tests/LinkedFixtures/run.sh 8.0.5 12.3
```

## Worker commands

- `MuseBridge --sdk-version VERSION scan [--seconds 1..5]` collects a bounded
  snapshot. An authorized scan may return an empty list. If permission stays
  pending until the deadline, the worker reports a permission error.
- `MuseBridge --sdk-version VERSION connect --device-id ID` rediscovers the
  exact SDK device ID in its own process and emits connection and EEG events.
- During scan or connect, `{"command":"disconnect"}`, `{"command":"stop"}` and
  stdin EOF request cleanup. The worker keeps listeners attached until the actual
  disconnect callback or the native deadline. Python owns process reaping and
  cross-process hardware exclusion.

Version 7.2.2 uses preset 51. Versions 7.1.1, 8.0.0, 8.0.5 and 8.0.9 use preset
21, matching their original Mac samples. The bridge publishes four named
channels in native order with the original integer timestamp in microseconds.
It emits a small fixed set of SDK diagnostics and keeps raw vendor output out of
stdout and stderr. SDK errors and fatal logs fail the worker. The worker checks
the linked archive's reported version before starting Bluetooth. The bundle and
executable carry a Bluetooth usage description.

## Native acceptance dependencies

- The 8.0.9 app and bridge require macOS 13.5 or later. The Intel Mac on macOS
  12.7.6 can build/run the four earlier cases with compatible tools. See [Mac
  requirements](../../docs/MACOS-REQUIREMENTS.md).
- Full Xcode with first-run setup and a compatible SDK is required for the
  original sample Xcode projects and native test destinations.
- Live acceptance needs the charged, authorized MS-03, its observed firmware,
  Bluetooth permission for the actual parent launch path, and exclusive access
  to the headband.

The original-sample XCUITest overlays, native desktop permission behavior, and
live scan/connect/EEG/disconnect/reconnect evidence remain required per case.
Use dedicated working-copy targets, preserve vendor originals, and record
source/patch hashes, commands, unique logs or `.xcresult`, target and firmware.
See the [native test ledger](../../docs/PLAN.md) and [verification
record](../../docs/PLAN-VERIFICATION.md).

## Xcode readiness action

**As soon as full Xcode passes signature, first-launch and selection checks, run
the existing Swift tests and current vendor sample build.** Full Xcode supplies
the XCTest/native app toolchain missing from Command Line Tools. The active
signature blocker and exact follow-through are in
[validation gates](../../docs/VALIDATION-GATES.md); runnable follow-ups are in
[brief_deferral.MD](../../brief_deferral.MD). Historical SDK build controls are
developer tooling, not a product build-system roadmap.
