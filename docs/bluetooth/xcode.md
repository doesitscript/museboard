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

## Installation history, current blocker and readiness trigger

Xcode 14.2 has been an active project dependency installation, not a suggested
future download. The retained 7.1 GiB installer was copied from the public
software share into `/Applications/.xcode-toolchain-14.2/`, checksum-verified,
expanded with Apple's `xip`, version-checked and published as
`/Applications/Xcode_14.2.app`. The installer remains retained on the share.

**Current state (November 24):** the original managed apply stopped at
`codesign --verify --deep --strict` with
`invalid resource directory (directory or signature have been modified)`.
The missing root `CodeResources` and `Developer/usr/lib/libxcrun.dylib` were
recovered byte-for-byte from our checksum-verified installer and restored.
The resource plist passes lint. Full deep verification still returns
`/Applications/Xcode_14.2.app: No such file or directory`, even though the app
and executable exist; the remaining missing-resource cause is not identified.
Do not bypass that integrity gate or re-sign the app to conceal the failure.

Individual compiler/test components previously verified, and scoped
`DEVELOPER_DIR=/Applications/Xcode_14.2.app/Contents/Developer xcrun --find swift`
now reaches exit 69: Xcode license agreements have not been accepted. Global
selection remains Command Line Tools. This is partial recovery, not proof that
the entire developer environment is unusable or ready. The read-only
`uv run python -m backend.validation.xcode_readiness` report separates these
checks; [repairable gaps](../REPAIRABLE-GAPS.md) and its test file track the work.

**USE AS SOON AS READY:** once signature verification and first-launch/selection
pass, immediately run the existing Swift XCTest suite and build the SDK 8.0.5
vendor sample in a suitable execution window. This unlocks native tests,
original app build/debugging and an independent LibMuse troubleshooting path;
it does not itself resolve Bluetooth loss. See [validation gates and commands](../VALIDATION-GATES.md).

Installation owner: `dotfile-vnext/roles/xcode_toolchain/tasks/present.yml`,
through `playbooks/deploy_development_nodes.yaml --limit mac-dev --tags xcode_toolchain`.
Diagnose and repair the resource/signature failure in that managed path before
resuming. Run the deferred test/build commands in [brief_deferral.MD](../../brief_deferral.MD)
as soon as the prerequisite is actually verified; do not leave them as an
unspecified later phase. Historical five-version compatibility is developer
scope, not the product's feature model.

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
installation is a separate managed task currently blocked at signature
verification; no usable/full native-test claim is made here. Xcode 14.2 also cannot make the 8.0.9 sample's
macOS 13.5 target run on macOS 12.7.6.

Sources: [Apple Command Line Tools](https://developer.apple.com/documentation/xcode/installing-the-command-line-tools),
[Xcode resources](https://developer.apple.com/xcode/resources/),
[project Mac requirements](../MACOS-REQUIREMENTS.md), and the actual worker build
recipes in `backend/labs/platforms/native_build.py`.
