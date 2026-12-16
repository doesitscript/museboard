# Remaining validation: priorities and what each gate protects

Product-first direction: [PRODUCT-DIRECTION](PRODUCT-DIRECTION.md).
These are open checks, not promises that the feature works. Runnable work that
can wait for a suitable window is listed separately in [brief_deferral.MD](../brief_deferral.MD).

| Priority / when required | Open validation | What is blocked, unstable or unavailable | Prerequisite / next evidence |
| --- | --- | --- | --- |
| **Now; before dependable regular or unattended capture** | N10/N12/N17: sustained connection, power-off versus radio loss, cleanup and explicit reconnect | Live acquisition can stop unexpectedly; short successful sessions do not establish reliability. | Powered, charged, unplugged MS-03 and a test window. Reproduce with power/radio observations, compare the working clients sequentially, then rerun the existing soak. Keepalive command support needs research before implementation. |
| **Before any good-contact indicator or interpretation of EEG** | N14: per-electrode/reference contact quality and stale/missing quality data | Contact quality stays unknown; receiving samples is insufficient evidence of useful electrode contact. | Select a supported metric and implement labeled fit/lift/reference/motion trials. See [validation TODO](bluetooth/VALIDATION-TODO.md). |
| **Before recordings/exports or analyses that depend on accurate timing/units** | N13: reference clock, counter semantics, physical loss/reorder/duplicates, channel scaling | Current sample-relative time cannot establish clock accuracy or reveal missing physical samples. | Reference fixtures/clock and agreed tolerances; implement the missing checks, then verify on hardware. |
| **Before extended or multi-client product use** | N11: resource growth, slow subscribers and worker termination under service load | Bounded pipe unit tests exist; long-lived service resource behavior is not yet established. | Add service-level resource instrumentation/fault fixtures; run the existing synthetic soak and the additional stress assertions. |
| **As soon as full Xcode is verified usable** | Swift XCTest and one current MS-03-capable vendor sample, initially SDK 8.0.5 | Native XCTest and original sample build/debugging are unavailable now. This does not block OpenMuse UI/API development. | **Active blocker:** two missing original resources were restored, but full deep signature verification still fails; scoped lookup reaches the license gate. Resolve through the owning Xcode role, finish first launch/selection, then immediately run the existing commands below. |
| **Before sleep/wake recovery is advertised** | N15: sleep/wake, Bluetooth toggle, permission changes and competing clients | Recovery under those OS/device transitions is unverified. | Dedicated Mac/headband window; retain failure/cleanup and explicit recovery evidence. |
| **Before Linux support is claimed** | N16: actual BlueZ permissions, scan/EEG/stop/reconnect and soak | Linux hardware support is unverified; portable code alone is insufficient. | A configured Linux Bluetooth host and MS-03; product Mac development can continue. |
| **Only if a product dependency requires that release** | Historical SDK matrix and 8.0.9 original app acceptance | Developer compatibility evidence remains incomplete; it is not five separate product capabilities. The 8.0.9 app cannot run on this Mac's 12.7.6. | Suitable newer Mac/toolchain for 8.0.9. Do not make old-version comparison a product milestone without a concrete compatibility requirement. |

## Current hard blockers

- **Xcode:** copying/extraction completed. The originally missing manifest and
  resolver were recovered from the verified installer and restored. Deep
  verification now reports `/Applications/Xcode_14.2.app: No such file or directory`
  while the directory/executable exist. Remaining integrity diagnosis and
  license/first-launch/selection are pending; do not bypass the role's gate.
- **Native 8.0.9 sample:** requires macOS 13.5; current host is 12.7.6.
- **Live validation:** requires the user to power the MS-03 on again when it has
  timed out. Contact/timing checks additionally need implementation/reference
  evidence; they are not merely commands awaiting spare time.

## Use Xcode immediately when it is ready

**ACTION: Once signature verification, first launch and developer selection pass,
run the Swift tests and build the current vendor example at the next execution
window. Do not leave the installed toolchain unused or describe it as a future
download.** It enables native unit/UI testing, app builds and debugging of the
LibMuse path, which may help isolate its independent streaming-startup issue.
It does not supply the Bluetooth runtime or prove a firmware/connection fix.

```bash
swift test --package-path native/macos --scratch-path .work/native-core
uv run python -m backend.labs build macos-8.0.5
```

The build additionally needs the configured SDK archive root. Native hardware
checks need the headband on; they must not be counted as passed after compilation.
Use [Xcode task status and ownership](bluetooth/xcode.md) to resume the managed
installation. Preserve the historical five-release evidence without extending
the product into an SDK build dashboard.


## Activity capture / dataset validation

[Capture usage](ACTIVITY-CAPTURE.md) is implemented for local exploratory work.
Before unattended or large-library use, run N18 sustained recording/resource,
backup/restore, abrupt-process/power-loss and large-file/index trials. Portable
fixtures and browser reload checks do not establish those properties on hardware.
Before event-locked comparisons or training conclusions, complete N13 timing/units
and N14 contact validation; preserve operator labels separately from inferred
activities. Point-window extraction, pre-trigger buffering and automatic training
are not implemented or implied by the current exporter.

## DOE-96 visualization corrective evidence

Independent Cycle 005 (`2026-12-16T13:04:08-06:00`) accepted the narrowed software inactivity/binding fix; F05–F08 are resolved. F01–F04 remain resolved for prior planning/scope. See the
[execution packet](plans/2026-12-16--doe-96-visualizer-eeg-input/README.md) and
[diagnostic capability guide](../experiments/visualizer-eeg-diagnostic/README.md).
Synthetic regressions and recorded-EEG browser cases are separate evidence.
Failed and partial diagnostic receipts remain preserved in ignored local storage.

Unimplemented diagnostic checks: per-processor admission/completion totals and historical mailbox
counts, separate status-kind and WebSocket send/receive counters, browser
per-slot arrival times, precise terminal-to-render latency, and a bounded
500 ms/2000 ms quiescence search. Current topic counters and sampled UI/pixel
windows cannot certify those timing or queue-drain bounds. Instrument those
stages before making such quantitative claims. Physical N13/N14/N17/N18
acceptance remains separate. Deeper repeatability, randomness and seed research
remains open in DOE-102 and is outside these corrective fixes.

DOE-96 deferred physical inactivity validation is tracked in [DOE-103](https://linear.app/doesitscript/issue/DOE-103/validate-visualizer-inactivity-with-a-physical-muse-headband). Synthetic and recorded-EEG checks do not establish live physical-headband acceptance.
