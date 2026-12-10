# Shared test support

Put reusable synthetic data builders here. Put `test_*.py` assertions in the
relevant `backend/tests/<capability>/` directory. These helper modules are not
test cases and must never contain personal recordings.

`signal_generator.py` is the learner's former root `Generator.py`, renamed to
describe its job and follow Python module naming. Its functions and behavior
were preserved during the move. It builds invented signal values; the related
tests are [`../analysis/test_signal_generator.py`](../analysis/test_signal_generator.py).

```python
from backend.tests.support import signal_generator

fake_file = signal_generator.eval_data_fn(duration=1050)
```

Run the tests from the repository root:

```bash
uv run --no-sync pytest backend/tests/analysis/test_signal_generator.py --no-cov
```

Tests use `test_<function>_<scenario>_<expected_behavior>` names inside
`TestEvalSpikeFn`, `TestEvalDataFn` and `TestAddSpikes`. Fixtures in that test
module supply `expected_triangle_samples`, `zero_baseline_samples` and
`latest_insertion_random`. Keep these fixtures local until other modules need
them; `conftest.py` is the later shared-fixture home.

Importing the generator does not call `create_file()`. If someone calls that
wrapper and its output directory is absent, see the teaching walkthrough's
file-path troubleshooting steps; the starter tests use in-memory dictionaries.

The teaching starting point has one pass and two intended failures. These tests
are now part of normal pytest discovery, with no skip or expected-failure marks.
The inherited generator still has formatting/lint issues to address separately;
its implementation was deliberately preserved for the step-by-step lessons.
The relocation check reported 25 existing lint findings (long lines, trailing
spaces and non-cryptographic random calls) and a failing format check. No lint
exceptions were added to hide those findings.

See the [teaching packet](../../../docs/plans/2026-12-08--mvp-stored-session-analysis_Teaching/README.md)
for the sequence, exact behavior contracts and subsequent work. Application
detectors belong in `backend/analysis/`; runtime code should not depend on this
test-support package. Any later CLI/export capability needs a separate home and
tests when it becomes a requirement.
