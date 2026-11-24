# Where Xcode fits

Xcode is the native Mac development toolchain. Its compiler and linker turn
Swift/Objective-C code into an executable, using the Apple macOS SDK headers
and linking our downloaded `Muse.framework` with macOS frameworks such as
CoreBluetooth. The Bluetooth radio service and CoreBluetooth runtime already
come with macOS; installing Xcode does not add a new Bluetooth driver. The
smaller Command Line Tools package has been sufficient to compile our native
worker, and Python's Bleak clients use the existing macOS Bluetooth stack.
Full Xcode adds the original `.xcodeproj` build workflow, native XCTest/XCUITest
tooling and debugging needed for the approved sample-test matrix. That is its
value here: building and validating the original native examples, not resolving
the observed LibMuse streaming error by itself.

## Tool boundaries

| Component | Role here | What it does not prove |
| --- | --- | --- |
| macOS CoreBluetooth | Talks to Bluetooth Low Energy devices at runtime. | Does not decode every vendor's EEG format. |
| Apple macOS SDK | Headers, declarations and linker interfaces used when compiling native code. | Its presence does not mean a headband session succeeded. |
| Command Line Tools | Compiler/toolchain and macOS SDK used for our standalone Swift worker builds. | Does not provide the full Xcode project/test environment used by original examples. |
| Full Xcode | Builds original sample projects; runs native tests; provides debugger/profiling tools. | Does not repair firmware, make an old SDK support a newer model, or remove an app's macOS deployment floor. |
| Muse SDK | Vendor library that handles Muse-specific connection/data behavior. | Its successful compilation does not establish successful runtime startup. |
| Bleak + Athena decoder | Python connection plus independent Muse packet decoding. | Does not certify the original LibMuse acceptance matrix. |

Fresh local probes during this investigation selected
`/Library/Developer/CommandLineTools` and macOS SDK 13.1. Full Xcode 14.2
installation is a separate managed task still in progress; no installed/full
native-test claim is made here. Xcode 14.2 also cannot make the 8.0.9 sample's
macOS 13.5 target run on macOS 12.7.6.

Sources: [Apple Command Line Tools](https://developer.apple.com/documentation/xcode/installing-the-command-line-tools),
[Xcode resources](https://developer.apple.com/xcode/resources/),
[project Mac requirements](../MACOS-REQUIREMENTS.md), and the actual worker build
recipes in `backend/labs/platforms/native_build.py`.
