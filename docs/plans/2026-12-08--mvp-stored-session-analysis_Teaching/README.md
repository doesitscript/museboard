# MVP Stored-Session Spike Analysis — Teaching

> **December 10 update:** The user authorized completing a small teaching slice.
> See [Running demo and current code path](RUNNING-DEMO.md). The sections below
> preserve the earlier teaching starting point; pending-detector and red-test
> counts describe that historical snapshot, not the current implementation.


Created December 10, 2026 for branch `DOE-83Spike_Implement_1st_Algorithm`.
This folder shares the [implementation plan's](../2026-12-08--mvp-stored-session-analysis/README.md)
name and date prefix, with `_Teaching` appended so the two folders sort together.
It is the home for the learner's signal_generator.py integration lessons and future
teaching discussions about this work.

## Start here

- [Walkthrough: the first three tests](WALKTHROUGH.md) — sentence-by-sentence
  explanations, inputs/outputs, implementation map, commands and follow-up steps.
- [Runnable teaching tests](../../../backend/tests/analysis/test_signal_generator.py)
  — one working characterization and two intentionally red behavior contracts.
- [Synthetic data builder](../../../experiments/generator_tdd/synthetic.py)
  — retained for later integration; unused by the starter tests.
- [Learner's signal_generator.py](../../../backend/tests/support/signal_generator.py).
- [Earlier implementation-guide example](../2026-12-09--feature-implementation-guide-draft/draft-skill/feature-implementation-guide-draft/references/museboard-example.md).

## Source and test homes

- [`backend/tests/support/signal_generator.py`](../../../backend/tests/support/signal_generator.py):
  the learner's former root `Generator.py`, now a reusable test-data builder.
- [`backend/tests/analysis/test_signal_generator.py`](../../../backend/tests/analysis/test_signal_generator.py):
  the associated behavior tests, grouped in `TestEvalSpikeFn`,
  `TestEvalDataFn` and `TestAddSpikes`, included in normal pytest discovery.
- [`backend/tests/support/README.md`](../../../backend/tests/support/README.md):
  why the builder and test file live in these locations.

Functions remain unchanged; only the generator module name/location and its
provenance docstring changed. This is a stable home for test-data generation.
Future application detector logic belongs in `backend/analysis/`.

## Teaching sequence and current state

The current lesson focuses on improving the original `signal_generator.py` using
an in-memory dictionary named `fake_file`. No file or database is needed.
Verified result: **1 passed, 2 failed**, both failures in generator behavior.
Test names use `test_<function>_<scenario>_<expected_behavior>`. Module-local
fixtures `expected_triangle_samples`, `zero_baseline_samples` and
`latest_insertion_random` provide reusable data and explicit setup.

The walkthrough includes an [unfinished file-path troubleshooting guide](WALKTHROUGH.md#if-the-unfinished-file-path-breaks-a-first-run).
Importing the module is safe; calling `create_file()` can hit its missing output
directory. The lesson's tests do not call that file-writing wrapper.

1. Read `TestEvalSpikeFn.test_eval_spike_fn_four_ms_returns_expected_samples`
   and its expected-data fixture.
2. Make `TestEvalDataFn.test_eval_data_fn_negative_duration_raises_value_error`
   green by improving `signal_generator.eval_data_fn()`.
3. Make `TestAddSpikes.test_add_spikes_latest_start_preserves_end_padding`
   green by improving the real placement bound.
4. Add the next small generator behavior test before each implementation change.

Detector integration and the retained synthetic bridge are deferred to a later
lesson. Follow the walkthrough for the exact inputs, assertions and teaching
prompts. Generator fixes remain work for the teaching sessions.

Run the lesson explicitly from the repository root:

```bash
uv run --no-sync pytest backend/tests/analysis/test_signal_generator.py --no-cov
```

## Continuing the discussion

Keep the main lesson in `WALKTHROUGH.md`. Put substantial new lessons or dated
discussion notes beside it and link them from this README. For each session,
record the behavior being taught, relevant test/function, expected input/output,
actual red/green result and next step. Update results only after running checks.

The generator and its tests live under `backend/tests/`; only the deferred
integration bridge remains under `experiments/generator_tdd/`. This plan folder
owns the teaching documentation. Keep personal recordings and derived biosignal reports
out of both locations. This teaching packet adds no product feature approval.

## Provenance and removal

First-party teaching packet requested by the user. The walkthrough was relocated
from `experiments/generator_tdd/README.md`, with relative links updated. Its
original fixture/reference provenance remains in the walkthrough. Remove this
folder, the named test/support files, the deferred experiment directory and
their catalog/map links to remove the exercise; acquisition, canonical samples, markers and application reports remain
independent.
