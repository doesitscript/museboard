# Deferred generator integration bridge

The learner's generator and its starter tests now live in the backend test tree:

- [Generator](../../backend/tests/support/signal_generator.py) — reusable synthetic
  input builder, moved from root `Generator.py` without function changes.
- [Behavior tests](../../backend/tests/analysis/test_signal_generator.py) — included
  in normal pytest discovery, with two intentionally red generator behaviors.
  They use function/scenario/result names, three test classes, and reusable
  module-local data/setup fixtures.
- [Test-support conventions](../../backend/tests/support/README.md).
- [Teaching packet](../../docs/plans/2026-12-08--mvp-stored-session-analysis_Teaching/README.md).
- [Walkthrough](../../docs/plans/2026-12-08--mvp-stored-session-analysis_Teaching/WALKTHROUGH.md).

Run the starter lesson from the repository root:

```bash
uv run --no-sync pytest backend/tests/analysis/test_signal_generator.py --no-cov
```

Only the deferred [synthetic integration bridge](synthetic.py) remains here.
Its import follows the generator's new home. It is unused by the starter tests;
its file-backed helper is outside the current in-memory teaching sequence.
