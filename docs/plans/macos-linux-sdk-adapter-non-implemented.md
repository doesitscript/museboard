---
status: non-implemented
approval: awaiting-user-review
netbox_scope: false
---
# macOS SDK adapter and Linux extension plan — non-implemented

**Recorded:** 2026-11-23; current-state clarification 2026-11-24.
The Mac Swift adapter and approved OpenMuse/Bleak acquisition worker now exist.
Linux live acquisition and the remaining validations are not implemented/verified.
This filename retains the user-requested suffix for that remaining work; the
original planning text below is not evidence that the delivered Mac adapter is absent.
See [current architecture](../bluetooth/recommendation.md) and
[remaining scenario validations](../testing/scenarios/README.md).
This is the requested separate planning document. It uses a single Markdown file
with the requested `-non-implemented.md` suffix.

## Relationship to the main plan

The [macOS implementation plan](../PLAN.md) still owns the current Mac adapter,
Swift helper and their tests. This document explains that boundary and the later
Linux work. It does **not** move required Mac work out of the current scope.
[Mac/toolchain requirements and candidates](../MACOS-REQUIREMENTS.md).

The user wants macOS first, Linux in the next few weeks, and only inexpensive
portability provisions now. Preserve the all-required-tests-pass Mac gate.
A Linux implementation requires a separate approved, researched native transport.

## Why an adapter is needed

The existing backend is Python/FastAPI, while the downloaded Mac SDK is an
Objective-C API delivered in a native static framework. The native Mac example
uses Swift, SDK callbacks, Bluetooth and a native event loop. A small Swift
helper owns those details; a Python adapter starts/stops it and turns its
structured events into platform-neutral application data.

An adapter does not emulate the SDK or reimplement its Bluetooth protocol.
It also does not make the Mac framework run on Linux. Separate the application
contract from the OS-specific implementation so a later Linux transport can
supply equivalent events to the same service, web interface and database.

## Apply / Verify / Undo / Change class

**Apply after the relevant approval:** define/test the common contract, implement
Mac-specific code within the main plan, research/select a Linux acquisition
path, then add only that Linux implementation and its platform tests.

**Verify:** shared contract tests, unchanged Mac regression suite, actual native
linkage/transport and real device tests on each implemented OS. A fake adapter
is useful for deterministic tests but is not native/hardware acceptance.

**Undo:** remove only newly owned adapter/helper files and integrations listed
in the owner manifest; retain common data contracts already used by Mac,
original SDK resources and private data. Restore modified files from Git.

**Change class:** application bootstrap/semi-manual development. No host or
service provisioning is authorized by this document.

## Capability Packet Boundary

| Field | Planned boundary |
| --- | --- |
| Capability | OS-specific Muse acquisition behind a shared application contract |
| Owner manifest | Extend the main plan's future `config/labs.json` with researched OS/device requirements; do not create a second conflicting catalog |
| Mac owned files | `backend/labs/platforms/base.py`, `backend/labs/platforms/macos.py`, `backend/labs/protocol.py`, `native/macos/`; implementation belongs to main-plan tasks 1 and 3 |
| Future Linux owned files | `backend/labs/platforms/linux.py`, selected implementation under `native/linux/` if needed, Linux-specific tests and setup documentation |
| Integration files | `backend/labs/service.py`, platform dispatch/preflight, package manifests/locks only when needed, `docs/LINUX-PORT.md` |
| Update behavior | Add one implementation of the shared contract, keep payload/schema versioning explicit, preserve Mac behavior |
| Removal behavior | Remove selected OS implementation and its declared integration entries; do not delete a shared contract or another OS's data |

Paths above are planned; none is claimed to exist yet. Exact Linux dependencies
and implementation language remain pending research, not arbitrary defaults.

## Common contract: small choices to make during the Mac build

| Boundary | Requirement |
| --- | --- |
| Lifecycle | Typed `preflight`, `build`, `launch`, `stop`; report supported/blocked with reasons and observed versions |
| Commands | `scan`, `connect(device_id)`, `disconnect`, `stop` through the helper protocol |
| Events | Versioned `devices`, `connection`, `eeg`, `log`, `error`; transport emits ordered sequence IDs and source/SDK context |
| EEG values | Named channels, numeric values, timestamps with explicit clock/source semantics; no Apple objects or assumed device clock in API payloads |
| Capability differences | Explicit transport/device capability metadata; do not fabricate missing channels or model support |
| Process calls | Argument arrays, bounded queues, timeouts and deterministic stop/cleanup; no client-supplied shell command |
| Paths/config | Portable path handling and configured SDK/work/database roots; no fixed Mac SMB path in generic modules |
| Dependencies | Mac-native imports only in `native/macos/` and Mac adapter; generic catalog, store and protocol remain OS-independent |

Keep this to a small typed boundary and structured data. No plugin marketplace,
large abstraction hierarchy, remote agent mesh or unimplemented Linux stubs.

## macOS work required by the current delivery

Follow main-plan tasks 1–6, especially:

1. Write common contract, preflight and decoder tests before implementation.
2. Build a Swift helper against the selected version's real Muse.framework.
3. Preserve each example's preset, callback ordering and listener cleanup.
4. Stream events over local stdio; Python handles process failure/disconnect.
5. Demonstrate scan → connect → real EEG → disconnect/reconnect through MuseBoard.
6. Build/test the five original Mac examples on compatible target(s), recording
   each version independently.

Full Xcode and a compatible host/headband are real prerequisites. They are
specified in [MACOS-REQUIREMENTS](../MACOS-REQUIREMENTS.md). A unit-tested Python
adapter without the native helper and hardware path is not this deliverable.

## Linux research and implementation work

### 1. Establish the native acquisition option before picking libraries

The [official Muse developer page](https://choosemuse.com/pages/developers) lists
iOS, Android, Windows and macOS. The supplied archives contain no Linux SDK.
No Linux SDK/library is selected or claimed supported by this document.

| Candidate approach | Research and evidence required | Decision state |
| --- | --- | --- |
| Vendor-supported Linux route, if one is available | Vendor confirmation, usable artifact/API, model/firmware support and licensing | Pending research; no supplied artifact |
| An independently supported Linux BLE/acquisition library | Primary project docs/source, active OS/device support, actual BLE permissions and packet/schema parity, license and live probe | Pending research; no package selected |
| Linux UI/backend using a separate Mac acquisition service | User approval of distributed topology, latency/connectivity/error behavior and deployment ownership | Alternative architecture only; not a native Linux implementation |

Record an evidence matrix and choose with the user. Do not silently replace the
official SDK with a third-party library, call a remote Mac relay “native Linux,”
or install a transport before its behavior and device support are established.

### 2. Write the Linux tests first

- [ ] Common contract runs on Linux without importing AppKit or invoking Xcode.
- [ ] A missing transport/Bluetooth permission produces a useful blocker, not success.
- [ ] Selected device connects, emits channel/timestamp-correct EEG and disconnects.
- [ ] Device loss, malformed events and cancellation clean up the native connection.
- [ ] UI/service/database tests pass against the Linux implementation and Mac regression remains green.
- [ ] Real device/native acceptance passes on the selected Linux distribution/CPU,
  Bluetooth stack and headband; mocked tests alone do not satisfy this row.

Freeze exact case IDs and capability assertions after the acquisition research.
Do not invent versions, distributions, packages or firmware compatibility now.

### 3. Add the selected implementation at these locations

| Location | Linux change |
| --- | --- |
| `backend/labs/platforms/linux.py` | Linux preflight, process/transport control and cleanup |
| `native/linux/` if the selected transport needs a separate helper | Real Linux acquisition and event producer, with no shared-service logic copied in |
| `backend/labs/protocol.py` | Reuse existing schema; add compatible capability metadata only if justified |
| `backend/tests/labs/` and native tests for the chosen transport | Shared contract parametrization plus Linux failure/hardware cases |
| Future `config/labs.json` | Researched Linux cases, dependencies, device requirements and test IDs |
| `docs/LINUX-PORT.md` | Actual installation path, permissions, commands, known gaps and acceptance evidence |

The React interface, API and SQLite schema should remain reusable. A necessary
contract change requires an explicit compatibility test and a documented reason.
If the change is substantial, present it for review rather than widening the
Mac phase under the label of portability.

## On Deck — decisions required before native execution

| Input | Current state |
| --- | --- |
| Full Mac build/test target and Xcode version | Candidates documented; final selection and successful native probe outstanding |
| Headband model and firmware | MS-03 confirmed; firmware unknown and per-version live compatibility unverified |
| Linux distribution, CPU, Bluetooth adapter/stack | Not selected; required when Linux research starts |
| Linux acquisition/library approach | Pending the evidence matrix above and user review |

## Definition of done

**Mac track:** all tests required by [PLAN.md](../PLAN.md) pass, including original
sample/native/headband cases. This remains in the current implementation scope.

**Future Linux track:** a researched/approved transport is implemented; all
required shared, Linux-native and real-device tests pass, Mac regression passes,
and runnable setup/probe evidence is documented. Missing, skipped or blocked
required tests prevent completion. This future track does not block finishing
an otherwise fully passing approved Mac delivery.

## Architecture / Structure Diagram

Mermaid is intentional for a compact source-level planning diagram.

```mermaid
flowchart TD
  ui["React interface"] --> api["FastAPI service and SQLite"]
  api --> contract["Shared lifecycle and event contract"]
  contract --> mac["platforms/macos.py"]
  mac --> swift["native/macos Swift helper + real Muse.framework"]
  swift --> device["Muse headband"]
  contract -.-> linux["Future platforms/linux.py"]
  linux -.-> transport["Researched Linux transport or helper"]
  transport -.-> device
```

## Capability Routing Diagram

```mermaid
flowchart TD
  request["Requested platform"] --> select{"macOS or Linux?"}
  select -->|"macOS"| mac["Validate full Xcode, host, framework and device"]
  mac --> verify["Native and hardware tests"]
  select -->|"Linux, before implementation"| block["Explicit unsupported/blocked result"]
  select -.->|"Linux, after approved research"| linux["Selected native transport and common contract"]
  linux -.-> verify
```

## Naming / Modeling Diagram

No new infrastructure naming or NetBox objects. Application results use the
main plan's stable case ID, OS, SDK/transport version, run ID and evidence path.
Future Linux cases are added only after their transport/version is researched;
they must not reuse a Mac case ID to imply equivalent tested support.

## Sources and current evidence

- [Main plan](../PLAN.md), especially tasks 1 and 3 and its Linux change map.
- [Mac requirements](../MACOS-REQUIREMENTS.md), freshly checked local facts and Apple host support.
- Bundled Mac sample Swift callbacks and native framework packaging.
- [Official Muse SDK platform list](https://choosemuse.com/pages/developers).

Only documentation has been written. No adapter, native integration or Linux
runtime test has passed. Candidate approaches above are explicitly unselected.

## Diagram gate receipt

Architecture and routing are shown in Mermaid. Naming/modeling has an explicit
application-only boundary. OS ownership, dependencies and cleanup are recorded.
No NetBox slice is applicable because no infrastructure objects are introduced.

## Approval boundary

The filename retains the required **non-implemented** suffix for the Linux
extension. The user subsequently approved the Mac implementation in
[PLAN](../PLAN.md), supplied Xcode 14.2 and authorized live MS-03 validation.
The Mac worker is present; original-sample UI and hardware acceptance remain
incomplete. Linux research/implementation remains unimplemented. This document
alone does not authorize an OS upgrade or additional hardware installation.

## Diagram Inventory

- Architecture/Structure — Mermaid fence: shared contract and OS implementations.
- Capability Routing — Mermaid fence: Mac validation and later Linux enablement.
- Naming/Modeling — application identifiers explained; no infrastructure change.
- Optional later: device-event sequence and selected Linux transport deployment,
  after research determines whether a separate process/service is needed.
