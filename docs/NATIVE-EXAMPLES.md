# Connection software checks and vendor SDK comparisons

The dashboard reports one configured acquisition library. It also retains a
lightweight check of the selected vendor example. These answer different
questions; a blocked vendor build does not block OpenMuse recording.

| Field | What it actually checks | When to use it / where to run it |
| --- | --- | --- |
| Connection software check (formerly acquisition readiness) | For OpenMuse: supported process platform plus installed package version and pinned Git provenance. It does not scan, request Bluetooth permission, import-test every native dependency or assess contact. LibMuse mode additionally checks the SDK archive, CPU/OS and Swift compiler prerequisites. | Before Scan/Connect, after dependency changes, or after changing backend configuration and restarting it. Runs on page load; **Refresh readiness checks** reruns the catalog query without touching the live session. |
| Vendor example build check (formerly sample build preflight) | Selected example's minimum macOS, effective Xcode/macOS SDK, CPU and required project/framework/header files and framework architecture. No compilation or live headband check. | Before investigating the official example, or after fixing Xcode/input paths. Same refresh button; `uv run python -m backend.labs preflight macos-8.0.5` checks that selected example alone. |
| Last vendor example build | Most recent saved build attempt for the selected vendor case. Not run means no attempt was saved; Passed means compilation succeeded, not that streaming/contact passed. | Only when comparing native SDK behavior. Run the existing CLI below; no product build controls or per-release build pipeline is being added. |

These values are observations from the last query, not continuously monitored
hardware status. Refresh does not change the selected transport, restart the
worker, scan Bluetooth or validate a live stream. A full reload also requeries
checks, but the new button preserves the current view/session. Changing
`MUSEBOARD_TRANSPORT` still requires a backend restart. Build blocker reasons
are displayed separately from acquisition prerequisites.

## What the acquisition library contributes to our use cases

“Transport” in saved runs identifies the actual acquisition implementation:
OpenMuse uses Bleak/CoreBluetooth on this Mac to obtain Athena notifications and
decodes them into samples. MuseBoard then displays EEG, records it locally and
associates editable point/range markers with it. The saved transport/version
lets us investigate whether a change in connection reliability or decoding
coincides with a library change when comparing labeled sessions.

OpenMuse 0.1.8 is not vendor SDK 8.0.5. The **Vendor SDK comparison target**
selector changes vendor sample/check context for OpenMuse; it does not select
another OpenMuse decoder or improve a recording by itself. With the explicit
`libmuse` transport, the same selector also chooses the vendor library used by
our Swift worker. An OpenMuse session is not evidence that the vendor SDK passed.

## An SDK is more than its bundled sample

The vendor SDK bundle contains the compiled library, headers/API reference,
release/model notes and example source. **MuseStatsMac** is one application
inside that bundle. Its connection-listener → EEG callback → graph and cleanup
flow is a concrete official implementation to inspect, compile and compare.
It is not our only developer reference: pinned OpenMuse/Bleak source, vendor API
manuals and the [community resources](RESOURCE-ROLES.md) serve different purposes.

Useful investigations include comparing discovery/stream startup between the
original vendor sample and our worker, checking a release's supported model/API,
and finding a packet callback we might adapt. For example, the downloaded
Android TestLibMuseAndroid sample handles `HSI_PRECISION` and forwards four
channel values to `/elements/horseshoe`; that is a concrete quality-data example,
not proof that our Mac/Athena combination emits it. Porting such behavior still
requires emission, model, licensing and physical validation.

An original sample that succeeds while our integration fails narrows an
investigation to differences in clients/configuration; a shared failure still
does not identify a root cause. Compare the same device/firmware and conditions,
one Bluetooth owner at a time. No native sample success is claimed here.

## Individual commands and their place in development

From the MuseBoard root:

```bash
# Read-only readiness report: includes acquisition and vendor-build checks.
uv run python -m backend.labs list
# Read-only vendor-example check; exits nonzero when blocked.
uv run python -m backend.labs preflight macos-8.0.5
```

Only after resolving the reported build blockers, when a vendor comparison is
needed (these commands were not executed by the UI clarification):

```bash
# Requires configured MUSEBOARD_SDK_ROOT; restores a verified working copy.
uv run python -m backend.labs prepare macos-8.0.5
# Compiles the official example and saves its build result/log.
uv run python -m backend.labs build macos-8.0.5
```

Actual acquisition validation is separate: with authorized, available hardware,
use dashboard Scan/Connect or the CLI `verify` described in [LABS](LABS.md).
It does not certify contact or timing. Physical tests remain user-deferred.

Implementation: `backend/labs/runtime.py` chooses acquisition; `platforms/macos.py`
checks vendor builds; `service.py`/`api.py` expose the catalog; `App.tsx` refreshes
it; `LabResults.tsx`, `DevicePanel.tsx` and `RunLegend.tsx` explain its meaning.
This clarification is first-party work; the official examples remain unchanged
under `lab/` with original source/download provenance in [RESOURCE-INDEX](../RESOURCE-INDEX.md).
[Contact-display research](bluetooth/contact-display-research.md) separates
reusable visual patterns from unverified sensor metrics.
