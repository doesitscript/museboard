# Product direction — November 24, 2026

MuseBoard is a product centered on useful headband workflows. The user clarified
this after the initial lab-oriented foundation: examples are implementation and
learning inputs, not a reason to turn the dashboard into a build system.

## Decision about the five SDK rows

The rows repeat **MuseStatsMac** across five SDK releases. They were introduced
to track the earlier request to run the bundled labs, not because five distinct
product capabilities were established. No current product requirement justifies
presenting all five releases, their compilation state or their preparation tools
to a normal user. Historical compatibility testing can remain developer tooling.

**Do not implement expandable SDK rows or build out Prepare/Build as product
features.** The product-facing cleanup should remove those controls/matrix from
the normal experience while preserving developer CLI/reference material.
The UI cleanup is now implemented: one configured runtime row, no Prepare/Build
buttons. New analysis showcases remain separate work.

Recent runs currently mixes build attempts and capture sessions. Capture-session
history may be useful: successful/failed connection, elapsed time, sample count,
failure and recovery. Build history belongs in developer diagnostics; no new
history/recording feature is authorized by this note, and raw EEG is not stored.

## Concrete showcase candidates — write-up only

- **Connect and see live EEG:** build on the existing OpenMuse worker, four-channel
  display, sample count and explicit stop. The vendor listener-to-display pattern
  is useful source material; completion depends on reliable capture (N10/N12/N17).
- **Understand a failed connection and recover:** build on existing state/error
  events and explicit Scan/Connect controls. Validate controlled power-off and
  recovery before implying an automatic recovery feature.
- **Review a capture outcome:** reuse the existing metadata store for session
  success/failure, count and duration, with a clear explanation of its limits.
- **Try the workflow without hardware:** the synthetic service already supports
  testing; a visibly labeled product demo mode could later reuse the same event
  contract/UI. It is not currently an implemented product mode.

Reuse one acquisition interface, one EEG display and one session-history model;
do not create a separate pipeline or duplicate screen for every SDK version.
Add capabilities by user outcome, not by upstream package count. Contact quality
and precise timing remain unknown until the [validation gates](VALIDATION-GATES.md)
are satisfied. No showcase implementation is started by this write-up.
