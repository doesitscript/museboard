# MS-03 connection research

Checked 2026-11-24 for MuseBoard on Intel macOS 12.7.6. Target headband:
Muse S Athena (MS-03); live test SDK: 8.0.5. No live EEG connection is claimed.

## What to try before changing computers

1. Unplug USB-C. Muse's Bluetooth troubleshooting page says a plugged-in
   headband cannot connect. A pulsing charging LED is not proof of discoverability.
2. Keep phone Bluetooth fully off in Settings. Airplane Mode alone may leave
   Bluetooth enabled; Muse supports only one connected device at a time.
3. Power on the unplugged headband near the Mac. Muse's LED guide describes
   cascading lights while unplugged as ready for an app connection.
4. Use the developer connection sequence: register the SDK listener, start
   listening, obtain a discovered SDK device, stop listening, register data and
   connection listeners, select the sample's preset and call the SDK connection
   method. Our UI fronts that sequence; the consumer Muse app is not a
   prerequisite. Older MU-01 OS-pairing instructions do not describe MS-03.
5. If still absent, the vendor troubleshooting sequence cycles the *connecting
   computer/device's* Bluetooth off for 60 seconds, then on, before a fresh scan.
   Finish other Bluetooth work first. No Mac radio reset has been performed here.

Sources: [Muse Bluetooth troubleshooting](https://choosemuse.my.site.com/s/article/Bluetooth-Troubleshooting),
[LED/charging guide](https://choosemuse.my.site.com/s/article/Muse-Battery-Troubleshooting),
[Apple Airplane Mode](https://support.apple.com/en-us/108785).

## Pairing and sync mode

[Muse's getting-started instructions](https://choosemuse.my.site.com/s/article/Getting-Started-with-Muse)
describe powering on and selecting the device in the app. No separate MS-03
sync-mode command or special pairing-button sequence was found in the checked
vendor support pages, SDK API documentation or Mac sample. That is a search
finding, not a claim that undocumented factory/service modes cannot exist.
Do not confuse firmware update/reset operations with a required discovery mode.

The battery article currently describes a 10-second power-button hold while
wall-powered for Muse S/Muse 2 battery-reset troubleshooting. The older saved
customer-care page says 6 seconds for Muse S. These instructions differ, so the
older snapshot should not be presented as a verified MS-03 pairing procedure.
No reset or firmware update was performed. Start with unplugged discovery.

## USB-C alternative

No supported USB-to-computer live-EEG transport, serial protocol or wired
LibMuse acquisition entry point was found in the checked Mac SDK documentation.
The connector's existence does not establish USB data streaming support.
The vendor documents charging, and its [research product FAQ](https://musehealth.ai/products/muse-s-athena)
also describes auxiliary electrode input through USB-C. Those electrode inputs
are not a USB host data link. Consequently USB-C is not a documented substitute
for the current Bluetooth transport. Do not describe the port as charging-only,
or propose implementing a guessed USB protocol.

## Downloaded SDK and developer sources checked

- [Developer entry point](https://choosemuse.com/pages/developers) and the
  [original SDK Drive folder](https://drive.google.com/drive/folders/1ID35qK7zCvRXmQTFsbDgmPkVGhnPeCxa).
- [Downloaded support snapshot](../support/customer-care.md): already states that
  the headband cannot connect while charging. This prerequisite was missed in
  the earlier live troubleshooting sequence.
- [SDK 8.0.0 release note](<../from-drive/Muse SDK _ RDK/Muse SDK/Muse SDK 8.0.0/release-note.md>):
  adds MS-03 support; 7.x live tests need a supported older headband.
- SDK 8.0.5 Mac README, generated API reference, `IXNMuseManager.h`,
  `IXNMuseManagerMac.h`, model enum and original `ViewController.swift` under
  `docs/from-sdk-archives/` and `lab/`. The model enum identifies MS-03 as the
  2025 softband with USB-C and Bluetooth 5.3.
- The manager API requires stopping discovery before connecting. Our worker's
  selected-device path already does this, matching the vendor Mac sample.
  The sample's preset21 is also retained for 8.0.5. No missing sync call found.
- [Muse compatibility guidance](https://choosemuse.my.site.com/s/article/Muse-App-and-Headband-Compatibility)
  states BLE4 minimum and recommends BLE5 for its mobile app. This does not
  certify the Mac path, but the radio version difference alone does not prove
  incompatibility. Do not recommend a USB Bluetooth dongle without Mac support
  evidence; the old BLED112 route specifically does not support Athena.

## Context7 findings and limits

`resolve_library_id("Muse LibMuse SDK")` returned third-party libraries, not an
official InteraXon LibMuse entry. Queried `/alexandrebarachant/muse-lsl` for
Athena/MS-03 discovery, pairing, USB and sync-mode guidance. Its current docs
describe model auto-detection and separate Athena versus legacy BLE drivers,
including the Athena characteristic suffix `273e0013`. That is a useful
independent diagnostic/Linux-port research lead, not an instruction to change
the approved SDK or proof that our headband connected. The user subsequently
authorized isolated installation and live third-party diagnostic attempts.
Reference: [muse-lsl upstream](https://github.com/alexandrebarachant/muse-lsl).

## Live observations and next evidence

**Updated after reboot:** independent Bleak discovery and GATT connection now
work; muse-lsl received live EEG and disconnected. LibMuse reaches connected
but fails during SDK startup. See [exact methods, counts, commands and
blockers](third-party-diagnostics.md). The zero-device observations below are
historical, before reboot; do not present them as current state.

SDK/API scans and a direct worker scan returned zero devices. The direct scan
took 5.2 seconds and emitted an informational SDK event, then an empty snapshot.
A generic CoreBluetooth scan was held open for an explicitly measured 30 seconds
and also found zero BLE advertisers. Permission reported allowed and controller
powered on. A phone Bluetooth-off retry also returned zero devices. The user
confirmed the headband is unplugged and powered on; no consumer-app connection
is required. Independent third-party BLE diagnosis is now authorized.

The slow Xcode share read continues separately. A measured network sample showed
data still moving (about 1.1 MiB/s), so a blocked-looking process or remote lsof
offset alone is not sufficient evidence that it has hung at EOF. Its pause/resume
diagnostic ended with the extractor running again. Xcode installation is not a
Bluetooth pass and will not by itself make an undiscovered headband connect.

Record the next scan result, connection transitions, observed firmware and
packet counts. Never save raw EEG values in the troubleshooting report.
