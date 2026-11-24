# Bluetooth connection work

This folder owns the connection investigations for MuseBoard's MS-03 (Muse S
Athena). It covers developer SDK/BLE APIs. The consumer Muse app is not a
required step in these diagnostics. Updated 2026-11-24.

[Recommended order, runtime architecture and annotated tree](recommendation.md) ·
[Scenario registry / remaining work](../testing/scenarios/README.md) ·
[Electrode contact guidance](electrode-contact.md).

[Validation TODO: named pending tests, affected tools and pseudocode](VALIDATION-TODO.md).

**Current finding:** both muse-lsl and OpenMuse have received real EEG on this
Mac. LibMuse has reached the headband but has not completed streaming startup.
The cause of its startup error remains unresolved; it is not proof that the
hardware, Mac, or all vendor SDK versions are incompatible.

## What each result means

“Connected” means a Bluetooth conversation opened. “EEG received” additionally
means the client understood incoming signal packets. A successful connection
alone does not prove that a library can decode this headband's data.

| Method | Observed result, in plain language | Is that the expected outcome? | Potential blocker / next investigation |
| --- | --- | --- | --- |
| [Bleak](methods/bleak.md) | Found Muse and opened its Bluetooth data interface. | Yes, for this low-level connection check. Bleak does not itself translate Muse EEG. | Add/use an Athena decoder and verify cleanup; it is a foundation for the next two methods. |
| [muse-lsl Athena driver](methods/muse-lsl.md) | Connected, received 166 EEG samples, stopped and disconnected. | Yes: this diagnostic demonstrated live EEG acquisition. | Application integration, timestamp accuracy and longer sessions remain unverified; it is not yet MuseBoard's production transport. |
| [OpenMuse](methods/openmuse.md) | Integrated default: 60-second capture passed; requested ten-minute trial lost Bluetooth after 129,546 samples. A later dashboard reconnect received EEG. Firmware diagnostic: 3.1.29. | Short capture and reconnect worked; the longer trial failed. Its eight-channel preset includes auxiliary inputs. | Sustained reliability remains open: investigate Bluetooth loss, then rerun N10. Validate timing and contact quality separately. Receiving packets is not proof of electrode contact or signal quality. |
| [Native LibMuse 8.0.5](methods/libmuse.md) | Found Muse and connected, then stopped with an SDK startup error; no EEG reached MuseBoard. | No: the requested EEG workflow did not complete. | Potential startup-state/protocol/preset issue; exact cause unconfirmed. Compare a minimal vendor sample and current firmware against the working Athena handshakes. |
| [muse-js 3.3.0](methods/muse-js.md) | The browser found and selected Muse, but the library requested an older data field absent on Athena. | Discovery worked; EEG initialization failed. | Potential protocol-support gap in this version, not evidence that browser Bluetooth cannot work. Investigate an Athena adapter or use an existing Athena-specific client. |

All counts are from bounded live tests; raw EEG values were not saved to these
reports. Full native five-SDK acceptance remains incomplete. Independent
third-party success must not be counted as a passing LibMuse release row.

## Resources and reproduction

- [OpenMuse investigation and runnable command](methods/openmuse.md).
- [Connection prerequisites, USB-C and pairing/sync research](connection-troubleshooting.md).
- [Detailed earlier diagnostics and commands](third-party-diagnostics.md).
- [What Xcode provides, and why Bluetooth can work before it](xcode.md).
- [Source provenance and downloaded resources](resources.md).
- [Project acceptance evidence](../PLAN-VERIFICATION.md).

The isolated source checkouts, Python environments and live helpers are under
`.work/diagnostics/`; result summaries are under `.artifacts/labs/`. Those folders
are ignored runtime caches. Downloads and documentation are also mirrored to
the public share. Keep vendor SDK reference snapshots in their original
`docs/from-sdk-archives/` and `docs/from-drive/` trees so their manifests stay valid.

## Research discipline

Record an **observation** separately from a **potential explanation**. Name the
next check before calling an explanation established. In particular:

- Earlier empty scans changed after reboot; their exact cause was not proved.
- The SDK's observed BadStateError is real; its underlying cause remains open.
- A library's missing characteristic is an observed failure at that step,
  rather than proof that extending the library is impossible.
- Xcode installation supplies development tools; it does not establish a
  Bluetooth or firmware fix. See the [toolchain explanation](xcode.md).
