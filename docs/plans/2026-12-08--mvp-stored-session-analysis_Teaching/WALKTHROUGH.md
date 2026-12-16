# signal_generator.py: mature the original code through tests

> **December 10 update:** The user authorized completing a small teaching slice.
> See [Running demo and current code path](RUNNING-DEMO.md). The sections below
> preserve the earlier teaching starting point; pending-detector and red-test
> counts describe that historical snapshot, not the current implementation.


Work on the learner's [generator](../../../backend/tests/support/signal_generator.py)
one red → green behavior at a time. Its implementation remains unchanged;
this revision organizes its tests into classes and reusable fixtures.

## Where code, tests and setup belong

```text
backend/tests/support/signal_generator.py       reusable synthetic input builder
backend/tests/analysis/test_signal_generator.py fixtures, test classes and assertions
backend/analysis/spike_candidates.py            later application detector
```

The generator moved from root `Generator.py`; its module name/location and
provenance docstring changed, while its function names and behavior stayed intact.
The tests import it with:

```python
from backend.tests.support import signal_generator
```

`support/` holds reusable input-building code. `test_*.py` files hold assertions.
The three fixtures live at the top of this test module because only these tests
need them. Move a fixture into the appropriate `conftest.py` when multiple test
modules actually share it. Leave the existing unrelated capture fixtures alone.
Runtime application code should not import this test-support package.

## Naming and grouping

Use **`test_<function>_<scenario>_<expected_behavior>`**, following Microsoft's
[method/scenario/result guidance](https://learn.microsoft.com/en-us/dotnet/core/testing/unit-testing-best-practices#follow-test-naming-standards).
Keep teaching step numbers in this document, rather than Python test names.

| Test class | Test method | Function under test |
| --- | --- | --- |
| `TestEvalSpikeFn` | `test_eval_spike_fn_four_ms_returns_expected_samples` | `eval_spike_fn()` |
| `TestEvalDataFn` | `test_eval_data_fn_negative_duration_raises_value_error` | `eval_data_fn()` |
| `TestAddSpikes` | `test_add_spikes_latest_start_preserves_end_padding` | `add_spikes()` and its real placement helper |

These are ordinary pytest test classes, without an `__init__` or base class.
The `self` parameter is the test instance. A pytest fixture is a separate
function that provides data or setup; it is not the class grouping the tests.
See [pytest discovery](https://docs.pytest.org/en/stable/explanation/goodpractices.html#conventions-for-python-test-discovery)
and [fixture examples](https://docs.pytest.org/en/stable/how-to/fixtures.html).

## What the fixtures supply

| Fixture | Value / setup | Used by |
| --- | --- | --- |
| `expected_triangle_samples` | Independent dictionary `{0: 0.0, 1: 100.0, 2: 200.0, 3: 100.0}` | `TestEvalSpikeFn` |
| `zero_baseline_samples` | Temporarily sets `fn_data()` to zero, then calls real `eval_data_fn(1050)` to return a fresh dictionary | `TestAddSpikes` |
| `latest_insertion_random` | Installs a seeded local random source whose `sample()` selects the last permitted insertion position | `TestAddSpikes` |

`@pytest.fixture` makes these ordinary functions available to pytest. Listing
`expected_triangle_samples` or `zero_baseline_samples` as a test method parameter
asks pytest to call that fixture and pass its returned value into the method.
Default function scope gives each requesting test fresh fixture data.

The setup fixture uses the built-in `monkeypatch` fixture to change dependencies
only for that test. pytest restores them afterward. No manual cleanup method is
needed. Generation, placement and mutation remain real; only baseline/random
choices are controlled.

`@pytest.mark.usefixtures("latest_insertion_random")` explicitly runs that setup
for the spike-placement test without adding an unused parameter to the method.
It returns the random source in case a later test also needs that object.
No fixture is autouse, so setup stays visible at the test that requests it.

## Use an in-memory “fake file”

His functions already represent a signal as `dict[int, float]`: millisecond
keys mapped to amplitude values. In the placement test, the data fixture's
dictionary is assigned to `fake_file`. It is real generated data in memory,
not an open file or a simulated filesystem.

```python
fake_file = zero_baseline_samples
signal_generator.add_spikes(num_spikes=1, data=fake_file)
```

`create_file()`'s CSV-writing block is outside this lesson. We do not need to
mock `open()` or test Python's CSV implementation to improve his generator.
If a future application contract actually needs a text stream, `io.StringIO`
is an option. Do not introduce one before the input interface requires it.

## Run the starter tests

From the repository root:

```bash
uv run --no-sync pytest backend/tests/analysis/test_signal_generator.py --no-cov
```

Run one group while working on its function:

```bash
uv run --no-sync pytest backend/tests/analysis/test_signal_generator.py::TestEvalSpikeFn --no-cov
uv run --no-sync pytest backend/tests/analysis/test_signal_generator.py::TestEvalDataFn --no-cov
uv run --no-sync pytest backend/tests/analysis/test_signal_generator.py::TestAddSpikes --no-cov
```

To select one method, append its name after another `::`, for example:

```bash
uv run --no-sync pytest backend/tests/analysis/test_signal_generator.py::TestEvalSpikeFn::test_eval_spike_fn_four_ms_returns_expected_samples --no-cov
```

The [test module](../../../backend/tests/analysis/test_signal_generator.py) is
part of normal backend discovery. A regular `uv run pytest` includes its two
intentionally failing tests until the learner implements those behaviors.
No skip/xfail, exclusions or coverage targets were added. `--no-cov` is only for
these focused runs, not a replacement for the project's full coverage gate.

## Step 1 — characterize the triangle

`TestEvalSpikeFn.test_eval_spike_fn_four_ms_returns_expected_samples` passes.

1. pytest supplies the independent `expected_triangle_samples` dictionary.
2. **Arrange:** set `duration_ms = 4` and `peak_mv = 200.0`.
3. **Act:** call real `eval_spike_fn(duration=duration_ms, peak=peak_mv)` and
   save its returned dictionary as `actual_samples`.
4. **Assert:** `actual_samples == expected_triangle_samples` compares all keys
   and values. The expected answer is not calculated by the function under test.

The input is four milliseconds and a peak of 200 in his documented mV units.
`range(4)` excludes 4, so the four expected values are 0, 100, 200 and 100 at
keys 0, 1, 2 and 3. Ask him to predict what happens if the peak doubles.
This is working behavior to preserve, not something to break for an artificial red.

## Step 2 — reject invalid duration

`TestEvalDataFn.test_eval_data_fn_negative_duration_raises_value_error` is red.

1. Set `duration_ms = -1`. This simple input does not need its own fixture.
2. `pytest.raises(ValueError, match="duration")` requires an exception with a
   message mentioning `duration`.
3. Call real `eval_data_fn(duration=duration_ms)` inside that assertion context.

Today it returns `{}`, so pytest reports `DID NOT RAISE ValueError`. The next
small change belongs at the start of `eval_data_fn()`: reject negative duration
before sampling. Let him implement that guard, rerun this class, then rerun the
whole module to preserve the working triangle behavior.
This test does not decide whether zero duration is valid; define that separately.

## Step 3 — preserve the entire end padding

`TestAddSpikes.test_add_spikes_latest_start_preserves_end_padding` is red.

1. pytest supplies a fresh zero-baseline dictionary through
   `zero_baseline_samples` and runs the `latest_insertion_random` setup fixture.
2. Assign that dictionary to `fake_file`.
3. Call `add_spikes(num_spikes=1, data=fake_file)`. It mutates this dictionary
   and returns `None`; inspect the dictionary instead of expecting a new one.
4. Verify keys remain `0..1049`, some positive pulse exists, and the first
   500 samples remain zero.
5. Require the final 500 samples (`550..1049`) to remain zero too.

The last assertion fails: the latest permitted start is 549 ms, and the pulse
extends into the promised final padding. `get_insertion_pts()` protects the
start position without reserving space for the entire pulse.

Ask: “Where is the last permitted start if the longest pulse lasts 45 samples?”
Have him draw that interval and adjust the bound in `get_insertion_pts()`.
Keep the padding assertion and real `add_spikes()` behavior. A 1,050-sample
signal has room for 500 leading samples, up to 45 pulse samples, and 500 trailing
samples. Follow with a test for an input that is too short.

## If the unfinished file path breaks a first run

### If the editor first reports `No module named 'pytest'`

The project `.venv` already contains pytest. Cursor's inspected log selected
`/usr/local/bin/python3.13`, which does not contain it. Use **Python: Select
Interpreter** and choose this checkout's `.venv/bin/python`. An already selected
interpreter can remain cached even after changing the project default.

[Project settings](../../../.vscode/settings.json) enable pytest discovery and
set `.venv` as the default. For F5, select **Python: Debug current test file
(pytest)** from [launch configurations](../../../.vscode/launch.json); it explicitly
uses `.venv` and runs the open file through pytest, rather than as a plain script.
The `--no-cov` argument is for focused practice; CLI coverage settings remain
unchanged. A partial file containing only fixtures has no tests to execute until
you add a `test_` method/function. Do not install pytest into the unrelated system
Python to resolve this mismatch.

### If calling `create_file()` reports a missing output path

Importing the generator **does not execute `create_file()`**. Its `open()` call
runs only when someone calls that function. The current path is relative to the
process's working directory:

```text
seed files/first spike test.csv
```

`open(..., "w")` can create the CSV file, but it does not create its parent
directory. If `seed files/` is absent, that call raises `FileNotFoundError`.
The directory was absent in this checkout during this revision's inspection;
no call to `create_file()` was made to write an output file.

When that happens:

1. Read the traceback and locate the call to `create_file()` and its `open()`.
   A missing path is different from a signal-value assertion failure.
2. For this in-memory lesson, run the focused pytest command above and call
   `eval_data_fn()`, `eval_spike_fn()` or `add_spikes()` through the tests.
   There is no need to create a directory to make these tests work.
3. If a learner's new test calls the file-writing wrapper, redirect that test
   toward its data-generation responsibility. State the intended returned-data
   contract first; then, if needed, extract a pure generator from the wrapper
   after writing its failing test. That extraction is proposed, not implemented.
4. Do not catch every exception or replace the function under test with a mock
   just to turn the result green. Keep missing behavior visible.
5. If editing introduces a syntax/import error, restore a minimally importable
   module first. Collection failure is not the intended TDD red state.

The two expected reds in this lesson are the named validation and padding
assertions. There should be no filesystem exception or collection error in
this test module. Export path design and file-like objects can wait for an
explicit export requirement.

## Continue one behavior at a time

After these are green, add a test before each implementation change:

1. Known baseline values from `eval_data_fn()` with controlled `fn_data()`.
2. `add_spikes(0, fake_file)` leaves every value unchanged.
3. An impossible spike count raises without partially mutating data.
4. Multiple pulses obey the agreed separation and full-padding rules.
5. Parameterize hard-coded settings when a concrete test motivates the change.

Keep tests grouped in the relevant existing class. Reuse fixtures when they
supply the right context; create a new one when the case needs different data.
Use `actual_samples` and `expected_triangle_samples` for their distinct roles;
include units in scalar input names, such as `duration_ms` and `peak_mv`.

## Later integration and provenance

The retained [`synthetic.py`](../../../experiments/generator_tdd/synthetic.py)
bridge is unused by these tests. Its file-backed helper is outside this lesson;
revisit it before adoption. Later references are
[`test_delta_and_sync.py`](../../../backend/tests/visualization/test_delta_and_sync.py),
[`sync_anchors.py`](../../../backend/visualization/sync_anchors.py), and
[`BlinkSpikeCandidates.run()`](../../../backend/analysis/spike_candidates.py).
Resolve declared mV/uV and 1,000/256 Hz differences before integration.

First-party lesson, with Microsoft naming guidance and pytest's documented
class/fixture patterns referenced above. No external detector was copied.
The generator implementation was not fixed for the learner. Synthetic passes
cannot validate real timing, units, contact or blink occurrence; TODO N18 and
physical validation gates remain separate.

Verification for the class/fixture revision: **1 passed, 2 intended failures**;
all three named methods collect and execute. Ruff lint/format checks passed for
the revised test module. The generator's previously recorded style issues remain
outside this revision. Earlier reference/API passes are historical checks, not
new evidence for this revision. No application server, private recordings, file
output or hardware was used by these tests.
