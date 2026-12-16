# Shared test support

Reusable synthetic test-data builders belong here; assertions belong in the
relevant `backend/tests/<capability>/` directory. Never put personal signal data
in fixtures.

The learner's generator now powers the explicit teaching demo and lives in
`backend/analysis/signal_generator.py`. `signal_generator.py` in this folder is
a compatibility import module; runtime code never imports test support. New tests
import the runtime module directly. Patch dependencies on the runtime module when
using monkeypatch, since the functions are defined there.

See the [running teaching demo](../../../docs/plans/2026-12-08--mvp-stored-session-analysis_Teaching/RUNNING-DEMO.md)
for the UI workflow, source boundaries, focused checks and removal steps.

```bash
uv run --no-sync pytest backend/tests/analysis/test_signal_generator.py --no-cov
```

The compact test module covers baseline values/duration, triangle shape,
whole-pulse padding and safe no-op/impossible insertion. All use invented data
in memory. Importing the runtime generator does not call its historical CSV
wrapper `create_file()`, which still requires an existing output directory and
is not part of the dashboard demo.
