# Bleak: low-level Bluetooth connection

**Observed success:** after reboot, an unfiltered scan found 26 BLE advertisers
and one Muse candidate. Bleak connected to that candidate, confirmed Athena's
`273e0013-4c4d-454d-96be-f03bac821358` data characteristic and disconnected.

In plain language, the Mac could find the headband and open its Bluetooth data
interface. That is normal success for this connection test. This test did not
decode EEG; Bleak supplies Bluetooth operations rather than a Muse signal parser.

**Potential blockers / next checks:** CoreBluetooth permission and controller
state remain relevant when discovery is empty. Earlier empty scans changed
after reboot, but their cause was not established. Pair Bleak with an
Athena-aware decoder to verify incoming data; [muse-lsl](muse-lsl.md) and
[OpenMuse](openmuse.md) subsequently did so.

Context7's official Bleak entry describes an unfiltered-scan bug on macOS
12.0–12.2, fixed in 12.3. It should not be assumed to explain this 12.7.6 host.
Both unfiltered and Muse-service-filtered discovery were tried.

Source: [Bleak](https://github.com/hbldh/bleak) and its
[troubleshooting documentation](https://github.com/hbldh/bleak/blob/develop/docs/troubleshooting.rst).
