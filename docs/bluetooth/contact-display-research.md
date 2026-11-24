# Visual fitting assistance — community review and proposed implementation

Reviewed November 24, 2026. **Recommendation: adapt a four-location placement
view and explicitly labeled signal-health warnings, then validate contact
separately.** No dynamic fitting/quality feature or new dependency was installed
by this research. Current contact quality remains unknown.

| Source reviewed | What it actually offers | Reuse decision / remaining work |
| --- | --- | --- |
| [OpenMuse viewer](https://github.com/DominiqueMakowski/OpenMuse/blob/a9be252188321e269537eabf609bc207be293f8c/OpenMuse/view.py), our pinned revision | Per-channel standard-deviation labels and green/yellow/red colors. That measures waveform variation; the local variable named `imp` is not an impedance measurement. | Closest Athena-specific visual reference. Reimplement a small, tested first-party signal-health calculation if approved; do not import the desktop GUI or call its colors validated contact. Resolve licensing before copying implementation. |
| [muse-lsl viewer_v2](https://github.com/alexandrebarachant/muse-lsl/blob/e8e0e9662165b06f5fa1de3380bde7ce8c8feee2/muselsl/viewer_v2.py), BSD-3-Clause repository | Per-channel variation labels and a continuous color scale, based on a recent window and optional filtering. | Useful visual pattern, not an Athena fit validator. Thresholds and filtered/unfiltered behavior must be researched against our units/sample windows. |
| Downloaded vendor API and TestLibMuseAndroid example | `IsGood`/`HsiPrecision` describe quality categories; Android sample explicitly handles `HSI_PRECISION` for four channels. | Prefer verified device/library quality metadata if actually emitted on MS-03. Our current OpenMuse worker has no validated equivalent field; existing LibMuse startup issues remain a prerequisite for that path. |
| [MuseMeditation](https://github.com/dexmac221/MuseMeditation/tree/2eeaeab6faf0bc88be7123b5da95f39dff0b67e2) | README claims signal/contact assessment for Muse 2/Linux. Inspected `working_muse_gui.py` did not establish a dedicated contact classifier. LICENSE begins MIT and adds disclaimers/third-party notices. | Lower priority; do not import based on a README claim. Athena/Mac support, metric implementation, tests and reuse terms need further review. No code adopted. |

## Why copying green/yellow/red is insufficient

The pinned OpenMuse viewer computes variation after centering, but its display
path can interpolate input and substitute zero-filled data when no samples
arrive. Low variation could then look reassuring without representing real,
fresh EEG. Our calculation must consume actual decoded measurements before
chart interpolation, substitutions or clipping. A flat signal, missing samples,
blink, muscle activity and poor reference contact need distinct handling.

These references demonstrate existing visualization code, not a proven fitting
algorithm. Standard deviation can flag unusual variation; it cannot alone
establish electrode contact or accurate sample timing. Timing remains N13 work
with an independent reference, regardless of how good a fitting display looks.

## Useful user-facing target — proposed, not yet built

A small diagram would identify TP9 (left ear), AF7 (left forehead), AF8 (right
forehead) and TP10 (right ear), with reference-contact instructions. It could
highlight which location to inspect, show text beside colors, and distinguish
**unknown**, **no fresh data**, **signal warning** and a future **validated contact
result**. Follow the [physical fitting guide](electrode-contact.md); a warning
would invite checking hair/skin contact, staying still and waiting for settling,
not declare a particular electrode defective.

For labeled-activity research, this could help someone adjust fit before capture
and preserve quality observations alongside interesting intervals. It would not
automatically reject a recording or certify its scientific interpretation.
No new schema, saved score or green contact badge has been added.

## Implementation and verification still needed

1. Review a small first-party `signal_health` module and placement component
   design; retain source/revision comments and an individual run guide.
2. Define a real-data window and explicit freshness, missing-channel, flatline,
   clipping and artifact states. Thresholds remain uncalibrated; never substitute
   zeros for measurements or label low noise as good contact.
3. First test synthetic normal/noisy/flat/missing/stale/gapped inputs and recovery,
   plus visual/text accessibility and channel-to-position mapping.
4. N14 physical trials: off-head, fitted/still, one electrode lifted, poor
   reference, restored fit and deliberate blink/movement, with settling periods
   and a separately observed reference. Demonstrate which conditions can actually
   be distinguished before enabling contact claims.
5. For a vendor-metric route, prove which API fields are emitted by this firmware
   and validate stale/unknown behavior. N13 clock/loss validation stays separate.

Local research text only: `.work/diagnostics/contact-review/`; OpenMuse pinned
source already lives in its diagnostic checkout. No participant data was fetched.
Sources checked: Context7 muse-lsl viewer documentation; pinned source links
above; downloaded Mac API and Android callback; existing [N14 TODO](VALIDATION-TODO.md).
No hardware scan or fit trial ran. [Resource roles](../RESOURCE-ROLES.md).
