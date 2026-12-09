# Upcoming fixes

The `pre-baseline` and `alpha` tags mark the scaffold before import cleanup.

## Documentation/import cleanup applied

- [x] Compare the source fork with the matching upstream build stage.
- [x] Remove course/insurance documents, historical logs and fork-specific routing skills.
- [x] Preserve reusable coding/process standards with concise upstream provenance.
- [x] Remove the unused source-course Python dependency group and orphan AI settings.
- [x] Reconcile active documentation, manifests and mirrored share copies.

Details and verification: [foundation cleanup](docs/FOUNDATION-CLEANUP.md).

## Performance and pane information

- [ ] Fix visualization pane information: each pane's info view should list the inputs used to generate its visualization (source/recording, channel, time window and any transforms), with a concise explanation of what each input maps to—a renderer function, music/audio property or visual parameter. Keep this accurate to the active configuration and identify unsupported mappings. Use the existing [signal compatibility and mapping contracts](docs/visualize-discussion/SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md).

## Approved lab implementation and remaining work

The lab workflow and root frontend/backend tooling are now implemented under
[PLAN](docs/PLAN.md). The original import brought in too much UnderCover-specific
material from its learning-lab, nonstandard setup; cleanup decisions above remain
in force. Do not reintroduce those source-project assumptions.

- [ ] Finish original-sample native/UI tests and live acceptance of the per-SDK Swift helper.
- [ ] Obtain full Xcode on a compatible test Mac; retain the 8.0.9 macOS 13.5 floor.
- [ ] Record MS-03 firmware and prove all five SDK device workflows.
- [ ] Complete native acceptance evidence; fixtures do not satisfy it.
- [ ] Research/implement the separately planned Linux acquisition adapter.

[Concrete native instructions](native/macos/README.md) ·
[Current evidence](docs/PLAN-VERIFICATION.md).

## Proposed features and UX spikes

Further product features require a reviewed design before implementation.

- [ ] Headband battery indicator: run a research spike (including AI-assisted UX research) to evaluate the best way to surface battery status—such as on the initial page, an admin/status view, a persistent cross-page status bar, or another layout pattern—and implement the chosen design once reviewed.
  - Draft plan and research spike: [2026-12-08--headband-battery-indicator](docs/plans/2026-12-08--headband-battery-indicator/README.md) ([PLAN.md](docs/plans/2026-12-08--headband-battery-indicator/PLAN.md)).
- [ ] Recording and daily context notes: evaluate and design a lightweight way to capture free-form context notes (e.g., sleep state, mood, cognitive style) that can apply to an entire recording session, to the day as a whole, or both, without drifting into a full journaling app.
  - Draft plan and scoping notes: [2026-12-08--recording-and-daily-context-notes](docs/plans/2026-12-08--recording-and-daily-context-notes/README.md) ([PLAN.md](docs/plans/2026-12-08--recording-and-daily-context-notes/PLAN.md)).
- [ ] Recorded-session segment live visualizer: add click-to-visualize feedback when navigating markers or segments in a recorded session (e.g., feeding a ~2-second EEG window into an active visualizer on each click), followed by a second pass with dual visualizers—one pinned to a reference segment and a second updating on navigation for side-by-side exploratory comparison.
  - Draft plan and two-pass breakdown: [2026-12-08--session-segment-live-visualizer](docs/plans/2026-12-08--session-segment-live-visualizer/README.md) ([PLAN.md](docs/plans/2026-12-08--session-segment-live-visualizer/PLAN.md)).
- [ ] MVP stored-session algorithm framework: statically analyze one stopped Muse capture with a deterministic newest-usable selection rule and a first relative-alpha summary algorithm, while keeping session selection as an explicit TODO for a later robust implementation.
  - Draft plan and scoping notes: [2026-12-08--mvp-stored-session-analysis](docs/plans/2026-12-08--mvp-stored-session-analysis/README.md) ([PLAN.md](docs/plans/2026-12-08--mvp-stored-session-analysis/PLAN.md)).
- [ ] Full MS-03 live telemetry capture & open-source LibMuse equivalents (high priority): stop discarding `p1041` streams (`AUX_1`–`AUX_4`, 16-ch Optics, 6-axis IMU, Battery, `CONTROL` JSON, 256 kHz clock/packet counters), add `0x53` DRL/REF decoding and an opt-in raw BLE debug capture toggle, and implement transparent Python equivalents for all 5 EEG bands (abs/rel/score), artifact flags, packet-drop tracking, and `N14`-validated contact quality.
  - Draft plan, blocker matrix, and phased AI roadmap: [2026-12-08--full-telemetry-capture-and-open-equivalents](docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents/README.md) ([PLAN.md](docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents/PLAN.md)) · Audit reference: [MUSE-TELEMETRY-AND-CAPTURE-AUDIT.md](docs/MUSE-TELEMETRY-AND-CAPTURE-AUDIT.md).
