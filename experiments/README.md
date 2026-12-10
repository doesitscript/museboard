# Individual capability runs and experiment switching

[Capability/source map](../docs/CAPABILITY-MAP.md) traces related implementation
files and integration hooks, distinguishes upstream calls from first-party work,
and records what to preserve when replacing a capability.

| Capability | Location / origin | Status / how to run |
| --- | --- | --- |
| Live preview display | `frontend/src/EegPanel.tsx`, `eeg-display.ts`; first-party display math | `npm run dev`, EEG channels: centering/half-range; `npx vitest run --root frontend src/eeg-display.test.ts src/EegPanel.test.tsx`. [Design/limits](../docs/dashboard/DESIGN-REVIEW.md); settings do not alter acquisition or recordings. |
| Activity capture and markers | `backend/capture/`, `frontend/src/Capture*`; first-party user-requested implementation | Implemented in normal dashboard: `npm run dev`; [guide](../docs/ACTIVITY-CAPTURE.md). |
| Activity observation review | `backend/analysis/`, `frontend/src/observations/`; first-party orchestration calling SciPy | Same dashboard: choose preset, Start range / End range, Generate review. [Guide](../docs/observations/README.md); tests: `uv run pytest backend/tests/analysis --no-cov`, `npm run e2e -- e2e/observations.spec.ts`. Private derived outputs; no activity detector. |
| signal_generator.py TDD lesson | [Teaching packet](../docs/plans/2026-12-08--mvp-stored-session-analysis_Teaching/README.md), [runnable tests](generator_tdd/README.md); first-party tests of the learner's generator | Generator-first lesson uses an in-memory `fake_file` dictionary, function/scenario/result names, test classes and local data/setup fixtures. The walkthrough explains the unfinished file path separately. `uv run --no-sync pytest backend/tests/analysis/test_signal_generator.py --no-cov`: one pass, two intended failures for negative duration and pulse padding. No file/database or detector setup; integration is deferred. Tests now live under normal backend test discovery; its two intended failures remain visible. Coverage settings are unchanged. Remove the teaching packet, experiment directory and catalog/map links to remove the exercise. |
| PlotJuggler stored-capture export | `experiments/plotjuggler/`; first-party offline CSV adapter informed by [PlotJuggler 4.2.1 research](../docs/plans/2026-12-08--mvp-stored-session-analysis/tool_implementation/CONTEXT7-RESEARCH.md) | Implemented; does not add a MuseBoard dependency, GUI install, MCP server or acquisition path. Run `uv run python -m experiments.plotjuggler.export --capture-id <32-hex-id> --source-revision <git-commit> --output-dir recordings/<capture-id>/plotjuggler`; tests: `uv run pytest backend/tests/analysis/test_plotjuggler_export.py --no-cov`. Removes only derived files when the caller explicitly deletes that export folder; canonical samples, markers and reports are unchanged. Windows GUI loading and private-recording acceptance remain unverified. |
| Upstream OpenMuse reconnect | [PR25](https://github.com/DominiqueMakowski/OpenMuse/pull/25), pinned source/correction under [openmuse-reconnect](openmuse-reconnect/README.md); launcher `backend/validation/experiments.py` | Isolated CLI experiment; source verification and shared ownership implemented. Actual disconnect recovery still has known gaps and is not a dashboard transport. |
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
