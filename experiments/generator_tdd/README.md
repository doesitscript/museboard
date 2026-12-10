# Generator.py TDD exercise — runnable files

The teaching documentation now lives beside the branch implementation plan:

- [Teaching packet and session index](../../docs/plans/2026-12-08--mvp-stored-session-analysis_Teaching/README.md).
- [Step-by-step walkthrough](../../docs/plans/2026-12-08--mvp-stored-session-analysis_Teaching/WALKTHROUGH.md).

This directory keeps the runnable [starter tests](test_generator_tdd.py) and
[synthetic data builder](synthetic.py) together. From the repository root:

```bash
uv run --no-sync pytest experiments/generator_tdd/test_generator_tdd.py --no-cov
```

The initial lesson result was one pass and two intentional behavioral failures.
The tests are opt-in, outside default backend test discovery. They create only
synthetic temporary data and do not access hardware or application recordings.
For provenance, unit/rate boundaries, red-to-green steps and removal instructions,
see the teaching packet. Keep future teaching discussions in that plan folder.
