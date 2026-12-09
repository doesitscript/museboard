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
- [ ] Full MS-03 live telemetry capture & open-source LibMuse equivalents (high priority): stop discarding `p1041` streams (`AUX_1`–`AUX_4`, 16-ch Optics, 6-axis IMU, Battery, `CONTROL` JSON, 256 kHz clock/packet counters), add `0x53` DRL/REF decoding and an opt-in raw BLE debug capture toggle, and implement transparent Python equivalents for all 5 EEG bands (abs/rel/score), artifact flags, packet-drop tracking, and `N14`-validated contact quality.
  - Draft plan, blocker matrix, and phased AI roadmap: [2026-12-08--full-telemetry-capture-and-open-equivalents](docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents/README.md) ([PLAN.md](docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents/PLAN.md)) · Audit reference: [MUSE-TELEMETRY-AND-CAPTURE-AUDIT.md](docs/MUSE-TELEMETRY-AND-CAPTURE-AUDIT.md).
- [ ] Local telemetry storage, indexing, and cross-session querying (future spike): evaluate how MuseBoard's local capture formats (`SQLite`, `NDJSON`, and optional `.mcap`) should evolve once multi-stream sessions accumulate—covering structured cross-session analytics (e.g., SQLite/DuckDB/Parquet) and optional vector-database / LLM or EEG-model indexing over derived features and session notes.
  - **Format definitions:**
    - **SQLite:** A lightweight, single-file relational database used by MuseBoard to store structured session metadata, markers, and fast-to-query indexes locally without running a database server.
    - **NDJSON (Newline-Delimited JSON):** A plain-text streaming log format where each line is one independent JSON record, making it crash-safe and easy to append live sensor packets (`samples.ndjson`, `optics.ndjson`, `imu.ndjson`) as they arrive.
    - **`.mcap`:** A standardized binary container file format built for multi-rate robotics/sensor telemetry that bundles synchronized high-rate streams into one file for fast scrubbing and offline replay in tools like Lichtblick.
  - **Trigger to re-evaluate:** Revisit this spike once multi-stream captures are running and we hit a concrete need for (1) fast numeric queries across many sessions (e.g., *"find all low-motion windows with >20% Alpha increase"*), (2) synchronized offline multi-rate replay in Lichtblick (`.mcap`), or (3) semantic/vector indexing to ask an LLM or EEG-specialized model questions about derived patterns and session context.
