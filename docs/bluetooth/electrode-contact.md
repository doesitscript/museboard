# Verify electrode contact separately from Bluetooth

**Current result: electrode contact quality is unknown.** Connecting, receiving
EEG and decoding eight preset channels do not validate skin contact. MuseBoard
does not currently produce a validated per-electrode contact score.

[Community visual-fitting review](contact-display-research.md) identifies existing
OpenMuse/muse-lsl indicators, what we can adapt, and why their noise colors alone
are not contact measurements. A placement/quality view is proposed, not enabled.

## Recommended physical preparation for Athena

1. Charge beforehand, then use the headband unplugged. Remove hair between skin
   and the forehead/behind-ear sensors; avoid makeup or skin products there.
2. Lightly moisten the forehead and sensors with a water-dampened cloth. Pay
   attention to the central forehead reference: poor reference contact can
   prevent the ear-sensor check from settling, even when forehead indicators look good.
3. Hold the forehead sensors against the skin while making the strap snug.
   Ensure ear electrodes contact skin above and behind the ears. Wait about
   15 seconds between adjustments, then allow 2–3 minutes sitting relaxed for
   EEG contact and optical sensors to settle. Keep still during the check.

These are physical prerequisites, not a consumer-app requirement for developer
acquisition. An optional sequential check in Muse's own app can provide a
reference observation, but disconnect it and switch phone Bluetooth off before
returning to MuseBoard. The consumer app is not part of our connection handshake.

Official sources checked November 24, 2026:
[Athena starter guide](https://choosemuse.com/blogs/news/muse-s-athena-starter-guide)
and [Sensor Signal Troubleshooting](https://choosemuse.my.site.com/s/article/Sensor-Signal-Troubleshooting).
Their logo-orientation wording conflicts; use the sensor-to-skin placement and
the device's fitting illustrations rather than treating either logo phrase as
resolved guidance. The support article specifically explains the reference/ear
dependency and the Athena settling intervals. Optical signal quality is a
separate measurement from EEG contact.

## Developer evidence and remaining work

The downloaded LibMuse 8.0.5 API documents four-channel `IsGood` (the previous
second's EEG quality, updated every tenth second), `HsiPrecision` fit categories,
and `Hsi`, which it explicitly says is **not emitted** by LibMuse. Merely having
an enum is not proof that a metric is emitted by this MS-03/firmware/runtime.
`IsGood` also responds to blinks and muscle activity, so a bad value does not
uniquely diagnose poor skin contact. These quality categories are not a direct
impedance measurement in ohms.

Source: [8.0.5 packet-type API](../from-sdk-archives/Muse%20SDK%20_%20RDK/Muse%20SDK/Muse%20SDK%208.0.5/libmuse_macos_8.0.5/doc/_i_x_n_muse_data_packet_type_8h.html).
Original SDK source/download provenance remains in [resources](resources.md)
and the [download manifest](../download-manifest.json).

**N14, not yet implemented:** establish which quality fields Athena actually
emits or which validated derived algorithm we can use with OpenMuse. Capture
labeled, local-only trials: off-head, correctly fitted and still, one electrode
lifted, deliberately poor reference, then restored contact. Wait for settling;
compare each channel's indicator to the intervention and a reference check.
Include blink/motion trials to distinguish artifacts from contact changes.
Define and test thresholds, stale/missing metric handling and recovery before
displaying a green contact indicator. Keep “unknown” when no validated metric
is available. Do not infer contact from channel count, a flat trace or amplitude
alone. See [scenario registry](../testing/scenarios/README.md).
