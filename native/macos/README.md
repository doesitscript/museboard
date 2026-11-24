# Native Muse adapter — remaining implementation

Status: **not implemented**. Portable Python/React code is present, but production
`native_adapter` deliberately raises `NativeUnavailable`. No simulated data is
used by the normal application. The user authorized continuing portable work
with explicit dependency comments on 2026-11-23.

## Dependencies before real validation

- A Mac/toolchain capable of building and running each unmodified SDK sample.
  The current Intel Mac uses macOS 12.7.6 and CommandLineTools; it cannot run the
  8.0.9 app's macOS 13.5 target. See [requirements](../../docs/MACOS-REQUIREMENTS.md).
- Full Xcode with its compatible macOS SDK, first-run setup, an interactive
  desktop and Bluetooth/UI automation permissions.
- The actual MS-03, its firmware recorded, charged and available exclusively to
  the test worker. Header references alone do not establish live compatibility.
- Matching verified frameworks/headers from each prepared working copy.

## Instructions for the implementing agent

1. Add failing native behavior tests and XCTest/XCUITest overlays for T03–T08
   before native implementation. Discover actual schemes with full Xcode, record
   commands and inspect signing/permissions; never guess a passing destination.
2. Build a Swift helper separately per SDK against the prepared static framework
   and bridging header. Follow the exact version's vendor sample scan, preset,
   listener and run-loop behavior. Preserve vendor originals; hash any working
   copy instrumentation patches.
3. Implement scan/connect/disconnect/stop commands and the versioned JSON-lines
   event contract in `backend/labs/protocol.py`. Keep stdout protocol-only; map
   source timestamps/channel labels and emit ordered events/errors. Verify
   every MS-03/SDK combination rather than assuming 7.1.1 understands MS-03.
4. Replace `backend/labs/service.py:native_adapter` with a subprocess adapter
   using argument arrays and `EventDecoder`. `disconnect()` requests graceful
   SDK disconnection; `stop()` forcibly terminates/reaps remaining resources.
   Await callbacks and generator cleanup under deadlines. Coordinate exclusive
   hardware ownership across CLI/server processes before enabling both.
5. Connect real native tests, original-sample UI tests and headband evidence to
   `backend/labs/acceptance.py`. It currently leaves missing obligations not_run.
   Collect per-case source/patch hashes, commands, unique logs/.xcresult, machine,
   toolchain, model/firmware and callback evidence. A compile is not a live pass.
6. Run the complete five-case matrix, reconnect and cleanup tests, then the
   normal web UI with actual EEG. Only mark the plan complete after all required
   tests pass without missing native rows.

Nearby FIXME comments identify these same boundaries in the source. The pending
[adapter/Linux plan](../../docs/plans/macos-linux-sdk-adapter-non-implemented.md)
remains unimplemented; this README does not replace its acceptance criteria.
