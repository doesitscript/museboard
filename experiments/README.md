# Individual capability runs and experiment switching

[Capability/source map](../docs/CAPABILITY-MAP.md) traces related implementation
files and integration hooks, distinguishes upstream calls from first-party work,
and records what to preserve when replacing a capability.

| Capability | Location / origin | Status / how to run |
| --- | --- | --- |
| Live preview display | `frontend/src/EegPanel.tsx`, `eeg-display.ts`; first-party display math | `npm run dev`, EEG channels: centering/half-range; `npx vitest run --root frontend src/eeg-display.test.ts src/EegPanel.test.tsx`. [Design/limits](../docs/dashboard/DESIGN-REVIEW.md); settings do not alter acquisition or recordings. |
| Activity capture and markers | `backend/capture/`, `frontend/src/Capture*`; first-party user-requested implementation | Implemented in normal dashboard: `npm run dev`; [guide](../docs/ACTIVITY-CAPTURE.md). |
| Activity observation review | `backend/analysis/`, `frontend/src/observations/`; first-party orchestration calling SciPy | Same dashboard: choose preset, Start range / End range, Generate review. [Guide](../docs/observations/README.md); tests: `uv run pytest backend/tests/analysis --no-cov`, `npm run e2e -- e2e/observations.spec.ts`. Private derived outputs; no activity detector. |
| Upstream OpenMuse reconnect | [PR25](https://github.com/DominiqueMakowski/OpenMuse/pull/25), pinned source/correction under [openmuse-reconnect](openmuse-reconnect/README.md); launcher `backend/validation/experiments.py` | Isolated CLI experiment; source verification and shared ownership implemented. Actual disconnect recovery still has known gaps and is not a dashboard transport. |
| Visualizer EEG diagnostic | `experiments/visualizer-eeg-diagnostic/`; isolated `TopicGateManager`, `RecordedLiveAdapter`, `diag_server.py`, `run_browser_matrix.mjs`, `matrix_helpers.mjs` ([guide](visualizer-eeg-diagnostic/README.md)) | Isolated opt-in recorded-EEG matrix (`8002`/`5175`, `.artifacts/doe-96-diag/`). Not mounted by `backend/app.py` or `npm run dev`; unit guards: `uv run pytest backend/tests/visualization/test_diag_topic_gate.py --no-cov -v`; semantic runner guards: `node --test experiments/visualizer-eeg-diagnostic/matrix_helpers.test.mjs`. Cycle 005 accepted the narrowed software inactivity/binding fix; F05–F08 resolved. Physical N13/N14/N17/N18 gates, unimplemented precision instrumentation and DOE-102 research remain open. |
| EEG exploration lab (Marimo + MNE) | `experiments/eeg-lab/`; isolated `pyproject.toml` (`marimo`, `mne`, `plotly`, `scipy`), read-only `loader.py`, `notebooks/01_eeg_explorer.py` ([guide](eeg-lab/README.md)) | Isolated offline exploration workbench; reads `data/museboard.sqlite` (`?mode=ro`) and `recordings/<id>/samples.ndjson` without mutating canonical data or root manifests. Run: `uv run --directory experiments/eeg-lab marimo edit notebooks/01_eeg_explorer.py`; verify: `uv run --directory experiments/eeg-lab pytest`. |
| Krigolson marker/analysis methodology | [review](../docs/KRIGOLSON-REVIEW.md), research sources and exact reviewed revisions | Evaluated reference. LSL/XDF bridge and automated game-event input are proposed, not implemented. |
| Future EEG preprocessing | [OpenMuse issue26](https://github.com/DominiqueMakowski/OpenMuse/issues/26), [processing resources](../docs/EXTERNAL-RESOURCES.md) | Proposal, not an installed API. Validate synthetic signals and resolve provenance before adaptation. |

## Fast switching without changing the product checkout

From the MuseBoard root:

```bash
# Inspect each profile; no device access.
MUSEBOARD_OPENMUSE_VARIANT=baseline experiments/openmuse-reconnect/run.sh --describe
MUSEBOARD_OPENMUSE_VARIANT=reconnect experiments/openmuse-reconnect/run.sh --describe
# Equivalent explicit flag; flag overrides the environment.
experiments/openmuse-reconnect/run.sh --variant reconnect stream --help
# Offline retry-control tests against the corrected upstream source.
uv run python experiments/openmuse-reconnect/check_retry.py .work/diagnostics/OpenMuse-reconnect/OpenMuse/stream.py
```

These commands use separate source checkouts/processes and the locked baseline
Python dependencies. They do not reinstall packages, change MuseBoard's branch,
change its transport setting or modify its lockfile. A future experiment requiring
different dependencies needs its own pinned environment; do not upgrade the
shared baseline environment to accommodate it.

Non-help upstream operations require an explicit `--allow-hardware`; they acquire
the same hardware lease as the dashboard. An occupied lease rejects the experiment.
The lease survives process replacement until the actual upstream CLI exits.
The user has deferred device trials: **do not run hardware commands now**.

Experimental working/output directory: `.work/experiments/<variant>/` (ignored).
Source files and commit must match the reviewed fingerprint; unknown profiles or
unreviewed file changes fail instead of silently using another runtime. This is
process/source isolation, not a security sandbox for untrusted code.

Rollback: select `baseline` or unset `MUSEBOARD_OPENMUSE_VARIANT`. Normal
`npm run dev` always keeps its configured, pinned acquisition worker; the experiment
selector does not change it. See [PR25 setup and remaining gaps](openmuse-reconnect/README.md).

First-party guard tests (no hardware):

```bash
uv run pytest backend/tests/acquisition/test_experiments.py -v
```

For each future addition, retain the same small documentation pattern: capability
name, related files, upstream URL/revision, review/correction layer, exact individual
command, rollback and validations still missing. Source comments should point here.
