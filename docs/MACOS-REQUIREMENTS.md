# macOS requirements and recommended validation setup

**Updated:** 2026-11-24. After reboot, Bleak connected to MS-03 and muse-lsl
received 166 EEG samples and disconnected. LibMuse 8.0.5 connects but fails
in StartStreaming; native SDK acceptance remains incomplete. See [live method
comparison and runnable diagnostic](THIRD-PARTY-DIAGNOSTICS.md). The original
2026-11-23 prerequisite probes below are historical. Companion: [plan](PLAN.md).

## Active dependency status — November 24

The Xcode installer copy and extraction completed; installation is blocked by
failed app signature verification and a missing `CodeResources` manifest.
First-launch setup/selection have not passed. [Ongoing installation and immediate use trigger](bluetooth/xcode.md)
tracks the owner and commands to run as soon as the toolchain is usable.

## What “beyond this machine's current setup” means

Default OpenMuse/Bleak acquisition runs independently of these original-SDK
requirements. It is integrated with the application and has received real EEG
through the production API on this Mac. [Runtime choice and limitations](bluetooth/recommendation.md).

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
| Headband | MS-03 confirmed; firmware unknown | Identify the available device and establish compatibility for every required SDK row before claiming a live pass. |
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

## Diagnosed prerequisite banner on this controller

Fresh read-only probes on 2026-11-23 confirmed macOS 12.7.6, selected
`/Library/Developer/CommandLineTools`, no Xcode app in `/Applications` or
`~/Applications`, no local Xcode installer in `~/Downloads`, and no Spotlight
match for `com.apple.dt.Xcode`. Command Line Tools are installed; the missing
package is full Xcode. Changing `PATH` to the existing CLT folder cannot supply
Xcode's project builder and native test tooling.

The official Xcode 14.2 installer probe returned HTTP 302 to
`https://developer.apple.com/unauthorized/`, followed by HTTP 200 HTML at that
unauthorized page. This is not a successful installer download. Apple requires
your Apple Account sign-in for older downloads; paid Developer Program
membership is not required. No account credentials were read or requested.

### Continue installation once the installer is available

1. Sign in to [Apple's older downloads](https://developer.apple.com/download/all/?q=Xcode%2014.2)
   and obtain **Xcode 14.2**, the compatible Monterey candidate in Apple's table.
   Supply its local `.xip` path to the implementing agent. Do not use the current
   App Store version without checking its macOS requirement.
2. Recheck disk space before extraction: the controller had approximately
   23.8 GiB free at diagnosis. Confirm space for both extraction and the final
   app; a downloaded archive is not an installed toolchain. No files were
   deleted to make space and no installer has been run.
3. Validate/expand the Apple-signed archive, install the app through the owning
   host-management workflow and complete Apple's required first-run setup.
   Keep this bootstrap distinct from the project's npm/uv dependencies.
4. Prefer selecting Xcode only for the development shell, once it really exists:

   ```bash
   export DEVELOPER_DIR="/Applications/Xcode.app/Contents/Developer"
   xcode-select -p
   xcodebuild -version
   xcrun --sdk macosx --show-sdk-version
   uv run python -m backend.labs preflight macos-8.0.5
   ```

   Adjust that path to the actual installed app name. Apple's installed
   `xcode-select(1)` manual documents that `DEVELOPER_DIR` overrides the selected
   directory for the current environment. Restart `npm run dev` from that shell
   so the backend inherits it. An `.env` file is not automatically loaded.
5. Discover/build the actual prepared sample with the selected Xcode and record
   compiler output. Xcode 14.2 does not remove 8.0.9's macOS 13.5 floor.
6. Validate the [native Swift adapter](../native/macos/README.md) against the
   headband. The helper now exists and links each selected SDK independently.
   Installing Xcode alone does not prove discovery or real EEG acquisition.

The device controls now use acquisition readiness separately from original
sample build readiness. Compatible Command Line Tools can compile the helper;
original sample projects and XCTest/XCUITest require full Xcode. An environment
variable can select installed tools, but cannot supply missing software.

## Xcode 14.2 installation resumed — 2026-11-24

MS-03 is Muse S Athena. The vendor's [8.0.0 release note](<from-drive/Muse SDK _ RDK/Muse SDK/Muse SDK 8.0.0/release-note.md>)
explicitly adds support for that model. Therefore 7.1.1/7.2.2 live acquisition
is blocked for this headband; their sample builds remain required, and their
live tests need a supported older device. This does not remove either release
from the acceptance matrix. SDK 8.0.5 is the current MS-03 acquisition target.

The fresh SDK scan found zero devices after the user powered the headband on.
A separate 20-second CoreBluetooth scan also found zero BLE advertisers with
authorization allowed and the controller powered on. No firmware or EEG has
been observed. This narrows the investigation but does not establish a radio
hardware fault or prove headband incompatibility with this Mac.

Local model probe: `MacBookPro11,4`, controller `BCM_20703A1`. Apple lists
[Bluetooth 4.2 for the Mid-2015 15-inch MacBook Pro](https://support.apple.com/en-us/111955).
Muse lists [BLE 5.3 for Athena](https://choosemuse.com/products/muse-s-athena).
That version difference is an investigation lead, not proof of incompatibility:
the required advertising/connection features and actual SDK behavior still need
confirmation. Do not recommend buying a generic USB dongle without verifying
macOS/CoreBluetooth support. The vendor's MuseLab guide explicitly says the old
BLED112 dongle does not support Athena.

The vendor's current [app/headband compatibility article](https://choosemuse.my.site.com/s/article/Muse-App-and-Headband-Compatibility)
states Bluetooth LE 4.0 as the minimum and recommends BLE5 for mobile devices.
That does not certify this Mac SDK path, but it means the Bluetooth version
difference alone is insufficient to explain the empty scan or justify new hardware.

For phone isolation, **turn Bluetooth off in the phone's Settings app**.
[Apple documents](https://support.apple.com/en-us/108785) that Airplane Mode
leaves Bluetooth on by default. Do not treat Airplane Mode alone as proof that
the phone cannot reconnect. With the phone isolated, keep Muse powered on and
run a fresh scan; the real adapter must discover the device before connecting.

After the user disconnected the headband elsewhere, a new SDK scan and a second
20-second generic BLE scan again reported zero devices. The controller remained
powered on and authorized. No connection or sensor data was fabricated.

The user supplied the correct full installer, `Xcode_14.2.xip`, and authorized
installation. Its Apple signature and pinned SHA-256 were checked. The retained
archive is `/Users/joshc/HomelabSMB/hvh-01-public/apps/xcode/14.2/Xcode_14.2.xip`.
Re-download from [Apple's Xcode 14.2 downloads](https://developer.apple.com/download/all/?q=Xcode%2014.2).
Managed target: `/Applications/Xcode_14.2.app`; owner: dotfile-vnext
`roles/xcode_toolchain`. Native extraction requires 26,054,155,437 free bytes,
including reserve. The source duplicate is removed only after retained-byte
verification. A server-local checksum avoids the observed stalled Monterey SMB
read. Installation, first launch, selection and sample tests still need their
own runtime evidence; the download is not evidence of successful installation.

After verified duplicate removal, the live extraction gate observed
23,173,246,976 free bytes, below the 26,054,155,437-byte requirement. Extraction
did not start. Another 4 GiB was requested to cover the 2.7 GiB shortfall and
normal free-space fluctuation. Resume the owner playbook when space is available.

The user subsequently freed more space. The watcher observed 27,532,546,048
free bytes and automatically resumed the managed playbook. A fresh probe showed
28,686,381,056 free bytes, and its extraction space assertion passed. Installation
and first-launch verification are in progress; do not mark Xcode installed yet.

Sources checked: current app preflight/native adapter code, local toolchain and
application/installer searches, installed `xcode-select(1)` manual,
[Apple Xcode requirements](https://developer.apple.com/xcode/system-requirements),
[Apple download access](https://developer.apple.com/xcode/resources/), and
[Apple command-line tools FAQ](https://developer.apple.com/library/archive/technotes/tn2339/_index.html).
