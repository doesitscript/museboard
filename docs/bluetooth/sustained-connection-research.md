# Sustained connection and power — research, not a proven fix

Reviewed November 24, 2026. Target: Mac 12.7.6, MS-03 Athena, current pinned
OpenMuse 0.1.8. **No reliable unattended/indefinite acquisition claim yet.**
An active Python streaming process can hold a connection without an open phone
app, but our longer live trials have disconnected. Cause remains unconfirmed.

| Question | Finding in plain language | Next validation |
| --- | --- | --- |
| Can it stream while plugged in? | [Vendor Bluetooth guidance](https://choosemuse.my.site.com/s/article/Bluetooth-Troubleshooting) says to unplug and says Bluetooth is unavailable while plugged in. It is general Muse guidance, not a model-specific engineering USB specification. No supported USB-C data-streaming path was found. | Treat battery-powered operation as the supported baseline; obtain explicit Athena developer confirmation before planning powered capture. Do not invent a USB driver workaround. |
| Does “start a meditation” solve this on a Mac? | The downloaded [MuseLab guide, page 4](../from-drive/MuseLab/Muse%20Lab%20Guide%20for%20SDK%20Users%20V1.7-from-pdf.md) describes keeping a **mobile relay app/screen awake** while forwarding data to MuseLab. That does not establish a firmware keepalive mode for our direct Mac connection. | Keep our acquisition process/event loop alive; test actual streaming separately from connected-idle and unconnected idle. No consumer app required. |
| Can we send a keepalive? | Context7 surfaces muse-lsl's older `k` keepalive every ten seconds, but its separate Athena driver has no equivalent method in our investigated revision. Bleak has connection/notification lifecycle APIs, not a universal command that disables peripheral shutdown. | Research Athena command support before sending anything. Blind legacy commands could disturb streaming. |
| Is reconnect already solved upstream? | [OpenMuse PR #25](https://github.com/DominiqueMakowski/OpenMuse/pull/25), head `411271d397ff9f3637ed1ad43dfee18773a172e2`, is closed **unmerged** as checked through GitHub API. A proposed reconnect is not uninterrupted acquisition and cannot power on an off device. | Review the diff in isolation, license/provenance and bounded backoff/cleanup/gap tests before adoption. Keep explicit reconnect in the product meanwhile. |
| Can a Mac sleep inhibitor help? | Keeping the Mac/process awake is a sensible controlled-test condition; it is not evidence that Muse itself cannot power down or that BLE cannot drop. | Run a bounded awake-host comparison, retain power/LED observations and failure metadata. Do not label this a hardware fix. |
| Can development continue without constant power cycling? | Yes: synthetic/replay acquisition exercises long-running processing while the device is off. It cannot prove radio reliability or electrode contact. | Use the existing synthetic N10 service and evaluate MNE-LSL PlayerLSL replay; keep live acceptance separate. |

## What our trials actually establish

Short integrated OpenMuse capture received 15,252 samples over the requested
60 seconds and cleaned up. Longer attempts lost Bluetooth after 129,546 and
16,748 backend-observed samples. These are prior recorded results, not new
claims of current connectivity. They do not identify battery depletion,
firmware auto-off, Mac sleep or radio interference as the cause.

The latest N10 attempt (`.artifacts/scenarios/N10-community-research.json`)
failed **before acquisition**: `N10 needs exactly one Muse candidate; resolve
device selection first.` No sample count was available. This is a discovery/
selection prerequisite failure, not another observed in-stream disconnection;
that message alone does not distinguish zero candidates from several.

## Recommended development arrangement

1. Use the pinned OpenMuse/Bleak worker as the sole Bluetooth owner. Keep the
   phone disconnected; vendor guidance says Muse supports only one client.
2. Start acquisition promptly after powering on; keep the worker/event loop
   running throughout a bounded live trial. Record arrival gaps and explicit
   loss, never silently fill them with fabricated measurements.
3. Use synthetic/replay input during coding, with a visible source label. Save
   live hardware for contact, timing and sustained-connection validation.
4. Compare one change at a time: unconnected idle, connected-idle, continuous
   streaming, then supported preset/power options if researched. Observe the
   device LED/power state at the failure; software loss alone cannot tell us.

Tracking: [N17/contact/timing TODO](VALIDATION-TODO.md),
[prioritized gates](../VALIDATION-GATES.md), [scenario registry](../testing/scenarios/README.md).
The OpenMuse battery issue [#28](https://github.com/DominiqueMakowski/OpenMuse/issues/28)
reports missing telemetry after firmware updates; absent battery data must stay
unknown rather than be interpreted as a charged or depleted device.
