Continue DOE-104 / DOE-102 in /Users/joshc/develop/museboard-doe-83.
Branch: doe_104/document_eeg_to_butterchurn_mappings_and_preset_interpretation_pipelines
Packet: /Users/joshc/develop/museboard-doe-83/docs/plans/2026-12-16--doe-104-butterchurn-eeg-mappings/
You are Antigravity, the implementer; the reviewer independently checks your work and Josh relays prompts between us. Do not spawn or message another agent automatically.

Read before editing:
- /Users/joshc/develop/museboard-doe-83/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md and its references/handoffs.md.
- Repo AGENTS.md and required project docs.
- Packet W06-INTEGRATION-DESIGN.md, FULL-IMPLEMENTATION-ROADMAP.md (UD-03, W07–W08), EXECUTION-WORK-ORDER.md, and VISUALIZATION-CONTRACT.md (VC-01–VC-04).
- REVIEW-FEEDBACK.md section “2026-12-17T00:31:47-06:00 — Cycle 006 — independent W06 integration design technical review” (including Conditions C1 and C2) and your prior response “2026-12-17T00:29:00-06:00 — Response to Cycle 005 — W06 local application integration design” in IMPLEMENTER-RESPONSES.md.

AUTHORITY & DISPOSITION: Cycle 006 accepted W06 (`W06-INTEGRATION-DESIGN.md`) with two concrete W07 implementation conditions (C1 and C2). Under existing UD-03 authority, proceed directly to **W07 + W08 production implementation** in MuseBoard's local frontend visualization plugin (`frontend/src/visualization/`). No new user implementation permission is needed.

NEXT SLICE — complete W07 (local application binding/replay integration) + W08 (usable mapping explanations & reconstructible provenance UI):
1. **Shared contract & experiment serializer wiring (Condition C1):**
   - Widen `VisualizationPluginDescriptor.configSchemaVersion` in `frontend/src/visualization/contracts.ts` from `1` to `number` (keeping `contractVersion: 1` and all other plugins at `configSchemaVersion: 1`).
   - Wire `descriptor.migrateConfig(paneSpec.configSchemaVersion, paneSpec.pluginConfig)` into the experiment restore/load path when `paneSpec.configSchemaVersion < descriptor.configSchemaVersion`, and serialize `descriptor.configSchemaVersion` in `frontend/src/visualization/experiment-serializer.ts` when saving. Also make `validateButterchurnConfig(raw)` safely handle legacy v1 config objects if called directly.
2. **Production Route A sandbox modules (`frontend/src/visualization/plugins/butterchurn/sandbox/`):**
   - Implement `types.ts`, `audit-gate.ts` (static + runtime shader-noise/rand/time & baseVals compliance gate enforcing `compliant_closure_adapted`, `shader_adapted_with_provenance`, `unsupported_excluded`), `features.ts` (64-sample Float64 + Hann DFT), `engine.ts` (`ButterchurnSandboxEngine` with transactional validation, `mapping_change`, `config_change`, `gap_start`/`gap_end`, `reset`, `marker`, and bounded FIFO lineage ring `maxSteps=256`, `maxEvents=500`, zero per-pixel logging), `adapters/mig085.ts` (Mapping A + Mapping B), `adapters/star-ornament.ts`, and `registry.ts`.
3. **Production `plugins/butterchurn/{config,index,renderer}.ts` integration (Condition C2):**
   - Advance `butterchurnPlugin` to `configSchemaVersion: 2` (`ButterchurnConfig`: `presetName`, `mappingId`, `vRefUv`, `deadbandUv`, `phaseGain`, `colorPaletteMode`; `BUTTERCHURN_CONFIG_FIELDS`; `migrateConfig(1, raw)` with explicit fallback disclosure when a legacy preset is excluded).
   - Integrate `ButterchurnSandboxEngine` and the audited closure adapters into `ButterchurnRenderer` using neutral `Uint8Array(1024).fill(128)` audio levels and `blendTime = 0`.
   - **Condition C2 (DOE-96 preservation):** Do **not** invoke `visualizer.render()` directly inside `ingest()` or `onConfigChange()`. Queue emitted step property snapshots from `ingest()` / `config_change` / `mapping_change` and drain them strictly inside `render(tick)` (one `visualizer.render({ audioLevels: NEUTRAL, elapsedTime: 1 / 30 })` per emitted step, followed by `captureFrozenSnapshot()`), only when `!paused && !isStaleInput && tick.hasReceivedAnyData !== false && !tick.inactiveReason && visible && !contextLost && !hasTerminalBoundSlot()`. Extra RAF ticks with no queued step must execute **0** `visualizer.render()` calls.
   - Handle `discontinuityBeforeFirstSample !== "none"`, `vizTransportDropCountBeforeBatch > 0`, `gapped`/`ended` slots, `reset` (`seek`/`loop_wrap`/`source_switch`/`source_discontinuity`), and `onMarkersChange` cleanly without inventing samples.
4. **User-facing HUD, `SettingsDrawer`, and W08 lineage/provenance UI:**
   - Pane HUD: audited **Preset** selector (showing only compliant presets from `registry.ts`) and **Mapping** selector (lists authored mappings for the active preset, emitting replayable `mapping_change` + persisting via `onConfigUpdate`).
   - `SettingsDrawer`: consumes `BUTTERCHURN_CONFIG_FIELDS` (`vRefUv`, `deadbandUv`, `phaseGain`, `colorPaletteMode`) and updated `BUTTERCHURN_CAPABILITIES`.
   - `MappingInfoPopover` ⓘ / `describeMapping()`: surfaces active preset, `mappingId`, window/scale/deadband spec, compliance disposition, exact feature-to-property equations, recent replayable event history (`mapping_change`, `config_change`, `gap_start`, `gap_end`, `reset`, `marker`), optional user-triggered synthetic/metadata lineage JSON export (no raw EEG arrays / no pixels), and explicit `N13`/`N14`/exploratory caveats.
5. **Verification & preservation (full production quality gates):**
   - Add focused Vitest unit & negative-verifier suites for `sandbox/{features,engine,audit-gate}`, `config.ts` (`migrateConfig`), and `renderer.ts` (including DOE-96 pause/stale/gap/reset freeze, extra-RAF-tick `0`-render invariance, cross-pane isolation, and legacy v1 experiment restore).
   - Run `npm run test:frontend`, `npm run check:frontend`, `npm run build`, and `uv run --no-sync pytest backend/tests/visualization/ --no-cov -v` (confirming `FORBIDDEN_MANIFEST_KEYS` and zero backend regression).
   - Add and run a focused Playwright WebGL2 E2E test (`e2e/visualization-butterchurn-sandbox.spec.ts`) exercising live-shaped/recorded-shaped synthetic streams, preset/mapping switching, simultaneous-pane isolation, pause/gap freeze, and experiment save/reload — plus keep existing `experiments/butterchurn-eeg-sandbox/` (`27/27`) passing.

PRESERVE & BOUNDARIES:
- Zero backend API/SQLite schema changes unless genuinely unavoidable (W06 confirmed none needed); zero `package.json`, `package-lock.json`, or `node_modules/` edits.
- Check active recording state before any command that starts/reloads an API; never touch private recordings or `MUSEBOARD_DB` personal data (use isolated/temporary test DBs for E2E).
- Preserve `REVIEW-FEEDBACK.md`, all W01–W05 sandbox files/receipts, DOE-96 fixes, unrelated packet files, and scientific panes. No hardware, private EEG, SDK/system installs, model inference, deployment, commits, pushes, or tags.
- Update `docs/CAPABILITY-MAP.md` and implementer-owned packet status lines (`EXECUTION-WORK-ORDER.md`, `FULL-IMPLEMENTATION-ROADMAP.md`) honestly (keeping W09 catalog audit, W10 full E2E pass, W11 closeout, DOE-102, and DOE-103 open).

Append a timestamped “Response to Cycle 006 — W07/W08 local application integration and lineage UI” to IMPLEMENTER-RESPONSES.md with per-ID author dispositions (including C1 and C2), actual changed/added files, exact commands/exits, artifact paths, retained failures, and open limits. Do not edit REVIEW-FEEDBACK.md or declare reviewer acceptance. End with a filled, fenced prompt for independent Cycle 007 review, after which W09–W11 continue under UD-03.
