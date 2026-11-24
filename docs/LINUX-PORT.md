# Linux port boundary

The catalog, protocol decoder, SQLite store, service lifecycle, HTTP/WebSocket
API and React UI are portable. Original Mac samples and explicit LibMuse acquisition still receive a native
macOS-operation blocker on Linux. The accepted OpenMuse/Bleak alternative now
uses a POSIX worker boundary on both OSes; Linux live operation is not yet validated. The packaged Apple static framework is not a
Linux SDK, and no Linux device compatibility claim is made.

Remaining design/implementation is in
[macOS/Linux adapter plan](plans/macos-linux-sdk-adapter-non-implemented.md).
The low-cost boundaries already retained are:

| Location | Linux change needed |
| --- | --- |
| `backend/labs/platforms/base.py` | Extend host/capability evidence without assuming Xcode |
| `backend/labs/platforms/macos.py`, `build.py` | Keep Apple operations here; add a separate Linux implementation |
| `backend/labs/service.py` `native_adapter` | Select a researched Linux worker behind the same adapter contract |
| `backend/labs/protocol.py` | Preserve versioned ordered events and channel validation |
| `config/labs.json`, `catalog.py` | Add a separately approved platform catalog; preserve five Mac obligations |
| `backend/labs/acceptance.py` | Add real Linux acceptance without reclassifying Mac tests as passed |

First research a vendor-supported Linux acquisition path or explicitly accepted
alternative, exact MS-03 firmware/protocol support, Bluetooth permissions and
BlueZ behavior. Then write device/cleanup/concurrency tests before implementing
it. Another option is a Mac acquisition worker consumed by a Linux application,
which needs an explicitly designed authenticated transport/deployment boundary.
The independent OpenMuse route is now implemented behind the adapter contract,
with live validation performed on macOS only. Linux still needs BlueZ/permission
and hardware checks, including N10, listed in the [scenario registry](testing/scenarios/README.md). Do not expose the current
loopback-only API to the network as a substitute for that design.
