# Butterchurn EEG Sandbox Proof (DOE-104 / DOE-102)

This directory contains the standalone synthetic proof for source-time/event-driven,
traceable EEG-to-visual mappings. **The current DOE-104 branch also integrates the
mapping engine into MuseBoard's normal Visualization workspace.** You can run the
application and explore it in a browser; the command-line proof is a separate
verification tool.

- **Current implementation:** Plugin 02 offers 6 audited presets / 7 authored EEG
  mappings. W06–W09 integration and catalog work are implemented; W10/W11 checks
  and documentation have been submitted for final Cycle 009 independent review.
  See the [current work order](../../docs/plans/2026-12-16--doe-104-butterchurn-eeg-mappings/EXECUTION-WORK-ORDER.md#current-implementation-status).
- **Coverage:** 94 of the 100 catalog presets are explicitly excluded. DOE-102
  empirical research and DOE-103 physical headband validation remain separate.
- **Provenance & Capability Map:** See [docs/CAPABILITY-MAP.md](../../docs/CAPABILITY-MAP.md) and [experiments/README.md](../README.md).
- **Pre-evaluation Contracts & Audits:** [CONTRACT.md](CONTRACT.md), [CONTRACT-W05.md](CONTRACT-W05.md), [audit-mig-085.json](audit-mig-085.json), [audit-zylot-star-ornament.json](audit-zylot-star-ornament.json), and [ENGINE-RECOMMENDATION.md](ENGINE-RECOMMENDATION.md).

## Run the application and evaluate DOE-104

Run these commands from the repository root. If dependencies are already installed
and the application is running, just open the URL; no second server is needed.

```bash
nvm use
# First-time setup, if needed:
uv sync --locked
npm ci
# Start the local API (8000) and frontend (5173):
npm run dev
```

Open <http://127.0.0.1:5173>. The command is `npm run dev`.

1. Open **Visualization**. Choose **Butterchurn Presets** in **Renderer to add**,
   click **+ Add Pane**, then select the new pane's dock tab if necessary.
2. Choose a saved capture in the pane's source selector for a hardware-free
   review. Use **Refresh Sources** if it was just created. Enable **Loop** for
   repeated playback; use **Restart** if playback has reached the end. Alternatively,
   connect the headband through the existing acquisition controls and select the
   live source. Starting the app alone does not connect hardware or generate EEG.
   Without a saved capture or active live input, waiting/inactive is expected.
3. Start with preset **_Mig_085**. In **EEG mapping**, compare
   `mig085_r02_rms_r01_mean_v1` (amplitude/mean) with
   `mig085_r05_centroid_r03_band_v1` (frequency/band). The mapping selects how
   measured signal features drive visual properties; the preset selects the
   adapted visual design. The current mappings use **Left Signal** (AF7 by
   default); the right slot does not add a second driver.
4. Open **Settings**. Change one control at a time: **Fixed Scale V_ref** sets the
   signal reference scale, **Deadband Threshold** sets the small AC-amplitude
   cutoff, **Phase Gain** adjusts accumulated phase response, and **Palette Mode**
   changes the palette. Use the same capture when comparing settings.
5. Open **ⓘ**, then **Full input details**. Inspect **Sandbox Mapping & Equations**
   for the active mapping, features and properties, and **Recent Replayable Events**
   for mapping/config changes, gaps and resets. **Export Lineage** downloads a
   bounded diagnostic JSON snapshot (up to 256 steps / 500 events, derived features
   and properties; no raw EEG or pixels). It is not the standalone proof's full
   reconstructible input trace and cannot be passed directly to `replay_trace.mjs`.
6. Try **Pause** / **Resume**: the picture should hold while paused. Replay ending
   or a signal gap should report inactivity rather than continue evolving from
   stale EEG. Use **Restart** or **Loop** to continue an ended replay.
7. Try **Zylot - Star Ornament**, **Goody - The Wild Vort**, **_Mig_049**,
   **Zylot - True Visionary (Final Mix)**, and
   **Flexi - smashing fractals [acid etching mix]**. Each selects its compatible
   mapping automatically; _Mig_085 has two choices. Add a second pane and change
   its preset/mapping to check that the first pane's selections remain independent.
8. Enter a name and click **Save Experiment**. Change a preset, then select the
   saved experiment and click **Load**; the saved preset/mapping selections should
   return. This saves the logical setup and capture references, not a copy of EEG
   or the current animation state.

Butterchurn requires **WebGL2** in the browser. A WebGL2 error is a rendering
prerequisite failure; changing the EEG source will not resolve it. These are
exploratory visuals, with contact quality and physical clock accuracy unvalidated.

### Browser checks without a headband or saved capture

The existing Playwright fixture supplies synthetic EEG and temporary storage.
To watch the two DOE-104 browser scenarios (with the project's installed Chromium):

```bash
npx --no-install playwright test e2e/visualization-butterchurn-sandbox.spec.ts --headed
```

Omit `--headed` for unattended checks. The test runner starts its own services on
8001/5174; leave those ports free. It exercises replay, independent panes,
settings/details, save/load, and active WebGL2 rendering with synthetic live-shaped
input. The normal `npm run dev` app does not offer a synthetic demo source.
Command-line assertions quantify behavior and repeatability; manual browser review
lets you inspect the workflow and visuals. Both are useful, and neither certifies
physical headband behavior.

## How isolation works now

The original promise “without modifying MuseBoard's production runtime, default
acquisition/visualization path, root dependencies, or `node_modules/`” applied to
**the W01–W05 standalone proof**, not the entire completed branch.

- **Standalone proof:** scripts and browser harnesses live here under
  `experiments/butterchurn-eeg-sandbox/`; generated synthetic traces/screenshots
  live in ignored `.artifacts/`. Normal application code does not import these
  experiment files.
- **Application integration:** source-controlled TypeScript under
  `frontend/src/visualization/plugins/butterchurn/sandbox/` implements the integrated
  engine/adapters. The Butterchurn plugin and shared pane/configuration plumbing
  were changed, so this branch **does change application visualization behavior**.
  It consumes the existing live/replay signal interfaces instead of adding a new
  acquisition service or transport.
- **Installed dependencies:** both paths reuse the pinned `butterchurn@2.6.7` and
  `butterchurn-presets@2.4.7`. Our adapters supply preset functions through the
  engine's public `loadPreset` API. Those functions read our calculated visual
  properties, allowing audited influences to replace stock audio/time/random
  drivers without editing the library's installed files. No dependency upgrade or
  `node_modules/` patch is needed.

See the [integration design](../../docs/plans/2026-12-16--doe-104-butterchurn-eeg-mappings/W06-INTEGRATION-DESIGN.md)
and [capability map](../../docs/CAPABILITY-MAP.md) for the code boundaries.

## Commands (run with pinned Node `24.21.0`)

```bash
# 1. Focused unit, F01/F02 boundary, F03 negative-verifier, and W05 regressions (no browser/network needed)
/Users/joshc/.nvm/versions/node/v24.21.0/bin/node --test \
  experiments/butterchurn-eeg-sandbox/mapping_core.test.mjs \
  experiments/butterchurn-eeg-sandbox/verifier_negative.test.mjs \
  experiments/butterchurn-eeg-sandbox/w05_sandbox.test.mjs \
  .artifacts/doe-104-review/cycle002/core-probes.mjs \
  .artifacts/doe-104-review/cycle003/remaining-verifier-probes.mjs

# 2. Full 11-case real-Chromium WebGL2 synthetic proof matrix (W01-W04, _Mig_085 Mapping A)
#    Writes summary, traces, and PNGs to the specified --out-dir (preserving prior artifacts)
/Users/joshc/.nvm/versions/node/v24.21.0/bin/node experiments/butterchurn-eeg-sandbox/run_proof_matrix.mjs \
  --out-dir .artifacts/doe-104-sandbox/cycle002-fix

# 3. Full 6-case W05 real-Chromium WebGL2 matrix (_Mig_085 Mapping B, mapping switch, Zylot - Star Ornament, cross-mapping/cross-preset isolation)
/Users/joshc/.nvm/versions/node/v24.21.0/bin/node experiments/butterchurn-eeg-sandbox/run_w05_matrix.mjs \
  --out-dir .artifacts/doe-104-sandbox/w05

# 4. Standalone fail-closed fresh-run reconstruction from saved synthetic traces
/Users/joshc/.nvm/versions/node/v24.21.0/bin/node experiments/butterchurn-eeg-sandbox/replay_trace.mjs \
  --trace .artifacts/doe-104-sandbox/cycle002-fix/trace-large-positive-control.json \
  --checkpoint 25 \
  --out .artifacts/doe-104-sandbox/w05/replay-cycle002-compat-step25.json

/Users/joshc/.nvm/versions/node/v24.21.0/bin/node experiments/butterchurn-eeg-sandbox/replay_trace.mjs \
  --trace .artifacts/doe-104-sandbox/w05/trace-mig085-mapping-switch.json \
  --checkpoint 20 \
  --out .artifacts/doe-104-sandbox/w05/replay-mig085-switch-step20.json

/Users/joshc/.nvm/versions/node/v24.21.0/bin/node experiments/butterchurn-eeg-sandbox/replay_trace.mjs \
  --trace .artifacts/doe-104-sandbox/w05/trace-star-ornament.json \
  --checkpoint 20 \
  --out .artifacts/doe-104-sandbox/w05/replay-star-ornament-step20.json
```

## Rollback / Removal

The standalone files in this directory are never imported or mounted by `backend/`
or `frontend/`. To remove only the standalone proof:

1. Delete `experiments/butterchurn-eeg-sandbox/` and `.artifacts/doe-104-sandbox/`.
2. Remove the corresponding entry from `experiments/README.md` and `docs/CAPABILITY-MAP.md`.

This does **not** remove the integrated frontend plugin. To disable the whole
visualization capability, set `MUSEBOARD_ENABLE_VISUALIZATION=0` before starting the
API; this is a workspace-wide switch, not a Butterchurn-only rollback. Review the
integration design before reverting plugin/schema changes or saved configurations.

Production dependencies (`package.json`, `package-lock.json`, `pyproject.toml`, `uv.lock`), `node_modules/`, DOE-96 diagnostics, and all private recordings remain untouched.

## Current Limitations

- The standalone proof matrices above cover two audited presets: `_Mig_085` (two mappings) and `Zylot - Star Ornament` (one mapping). The integrated application has six audited presets / seven mappings. The whole catalog has been audited, but 94 presets remain excluded; audit coverage does not mean all presets are runnable. See [PRESET-CATALOG.md](../../docs/plans/2026-12-16--doe-104-butterchurn-eeg-mappings/PRESET-CATALOG.md).
- Uses `butterchurn@2.6.7` public `loadPreset` JS closure injection (recommended Route A in [ENGINE-RECOMMENDATION.md](ENGINE-RECOMMENDATION.md)); presets whose custom shaders read `sampler_noise_*`, `rand_*`, or `time` cannot be cleanly overridden via closures alone and require shader adaptation or explicit exclusion in W06/W09.
- The `03_below_resolution_tiny` browser fixture uses an `8.0 Hz` sinusoid (exact 2 integer cycles per 64-sample `0.25 s` window) to isolate the AC RMS deadband (`0.25 µV`) with constant window mean (`15.0 µV`). The retained `10 Hz` attempt had `q1 = 0` but leaked a `~0.006 µV` signed-mean shift into `t1..t6` (`MAPE ≈ 0.0006033`, `maxChannelDiff = 6`); this is a disclosed fixture-window boundary, not a global zero-response guarantee for arbitrary sub-deadband waveforms.
- The standalone proof uses synthetic inputs only (`AF7` µV); it does not establish electrode contact quality, physical hardware timing, or biological significance.
