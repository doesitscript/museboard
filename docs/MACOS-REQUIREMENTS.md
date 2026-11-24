# macOS requirements and recommended validation setup

**Recorded:** 2026-11-23. **Status:** requirements researched; no SDK build or
hardware run has been performed. Companion: [main implementation plan](PLAN.md).

## What “beyond this machine's current setup” means

Two separate issues prevent validating the complete Mac example matrix here:

1. This controller uses **macOS 12.7.6**. The 8.0.9 example's application target
   specifies **macOS 13.5**. That app cannot run on this host as supplied.
2. `xcode-select -p` resolves to `/Library/Developer/CommandLineTools`, and
   `/Applications/Xcode.app` is absent. Native app builds and XCTest/XCUITest
   need a suitable full Xcode installation, not just the executable stub on PATH.

This does not mean the current Mac is useless: portable backend/frontend tests
can run here. It means an unchanged, all-five-release native acceptance result
requires a compatible Mac/toolchain. No OS or Xcode change has been made.

## Observed facts versus recommendations

| Item | Observed / required | Recommendation and verification still needed |
| --- | --- | --- |
| Current controller | Intel `x86_64`, macOS 12.7.6 build 21H1320 | Keep it for development and portable tests; do not upgrade it implicitly. |
| Native app runtime | 8.0.9 app target is 13.5; other project configurations also show 12.3 | Use an existing Mac running a supported macOS release at least 13.5 for the complete matrix. Check every SDK's runtime compatibility. |
| Xcode | Full Xcode not found at the standard application path; CLT selected | Select an actual full Xcode compatible with that host, with its macOS SDK and command-line test tools. Record the version and developer directory. |
| CPU | Packaged frameworks inspected earlier contain x86_64 and arm64 static-library slices | Either matching Intel or Apple silicon is a candidate. No new Mac purchase or specific model is required by this evidence. Test the architecture actually used. |
| SDK inputs | Five native Mac packages, 7.1.1 through 8.0.9 | Restore matching framework/headers and example paths from each exact archive; do not mix releases. |
| Headband | Actual model/firmware not supplied | Identify the available device and establish compatibility for every required SDK row before claiming a live pass. |
| Bluetooth and test UI | Live samples need physical BLE and an interactive Mac desktop | Use a local interactive test session, grant required Bluetooth/developer/UI automation permissions, and avoid another app holding the device connection. |
| Signing and first-run setup | Not yet checked on a selected full Xcode installation | Complete Xcode's required first-run setup and inspect local signing needs; do not assume a paid mobile developer account is required for a local Mac example. |
| Existing web tooling | Python 3.12.12 and Node 24.21.0 are the project pins | Retain locked dependencies and normal project checks; native toolchains are additional requirements. |

“Required” above describes the example/project configuration, not a blanket
vendor guarantee that every later macOS/Xcode version works with every old SDK.
Minimum app deployment target, Xcode host support and native SDK compatibility
are three different checks.

## Concrete toolchain candidates

Apple's [Xcode support table](https://developer.apple.com/support/xcode/) lists:

| Candidate | Apple-listed host OS | Use here |
| --- | --- | --- |
| Xcode 15.2 | macOS Ventura 13.5 through Sonoma 14.x | A concrete initial compatibility candidate on an already available matching Mac; includes Swift 5 language mode and macOS 14.2 SDK. |
| Xcode 14.2 | macOS Monterey 12.5 through Ventura 13.x | A historical candidate for investigating earlier samples on this controller; it does not make the 13.5-targeted 8.0.9 app runnable on macOS 12.7.6. |
| Another full Xcode release | Must match its row in Apple's current table | Prefer a version already supported on the selected test Mac, then validate the old sample projects and Swift 5 settings against it. Do not install “latest” blindly. |

**Recommended route:** use an available compatible Mac, verify its supported
Xcode pairing, and run the five-version matrix without lowering vendor targets.
If starting from a Ventura 13.5/Sonoma 14 host, Xcode 15.2 is a documented
candidate to try first. It is **not a pinned or proven LibMuse recommendation**:
Apple's host support is confirmed, but these vendor archives have not been built
with it. Record a successful build/native test before selecting the final pin.
A modern host may require a newer Xcode pairing instead.

If no compatible Mac is available, keep the affected row blocked and ask the
user to select a target or explicitly revise the release scope. Do not call a
reduced matrix complete and do not lower the sample's deployment target merely
to turn its checks green.

## Native example minimums

Source base: `lab/Muse SDK _ RDK/Muse SDK/`.

| Native package | `MACOSX_DEPLOYMENT_TARGET` values found in project | Full-matrix implication |
| --- | --- | --- |
| `libmuse_macos_7.1.1` | 11.3 | Current OS meets this project setting; build/runtime still unverified. |
| `libmuse_macos_7.2.2` | 12.3 | Same qualification. |
| `libmuse_macos_8.0.0` | 12.3 | Same qualification. |
| `libmuse_macos_8.0.5` | 12.3 | Same qualification. |
| `libmuse_macos_8.0.9` | 12.3 and 13.5; application target 13.5 | Current controller cannot execute this app unchanged. |

For each release, inspect
`Muse SDK <version>/libmuse_macos_<version>/examples/MuseStatsMac/MuseStatsMac.xcodeproj/project.pbxproj`.
These are source settings, not successful test results. The static framework
must be linked by a native helper/app; its presence does not make it directly
loadable by Python or portable to Linux.

## Read-only checks for the selected build Mac

Run these after the user selects the machine; do not change system defaults just
to inspect a different installation:

```bash
sw_vers
uname -m
xcode-select -p
```

With the actual installed full-Xcode path, use a per-command selection, e.g.:

```bash
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer xcodebuild -version
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer xcodebuild -showsdks
```

Next run `xcodebuild -list -project` against each prepared sample to discover its
actual schemes. Choose destinations and architecture from those results, not
from a guessed name. Record the selected developer directory, host/SDK versions,
source hashes and headband model/firmware with native test logs.

## Acceptance and remaining decisions

- Select the compatible test Mac and full Xcode pairing.
- Identify a supported headband/firmware combination for each SDK release.
- Verify the real Swift/framework linkage, native UI and EEG connection flow.
- All five rows and every required test in [PLAN.md](PLAN.md) must pass.

These are outstanding execution inputs, not permission to install software,
upgrade macOS, connect hardware or begin implementation.

## Sources checked

- Fresh local `sw_vers`, `uname -m`, `xcode-select -p` and standard Xcode-path probe.
- The five copied native Mac `project.pbxproj` files and the prior framework
  architecture inspection recorded in [PLAN.md](PLAN.md).
- [Apple's Xcode support matrix](https://developer.apple.com/support/xcode/),
  checked 2026-11-23 for the candidate host ranges and Swift language modes.
- [Apple command-line build/test guidance](https://developer.apple.com/library/archive/technotes/tn2339/_index.html).
