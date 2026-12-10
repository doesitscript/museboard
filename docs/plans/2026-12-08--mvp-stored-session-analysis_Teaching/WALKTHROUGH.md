# Generator.py: a first test-driven lesson

This is the user-requested teaching exercise, added December 10, 2026. Start in
[`test_generator_tdd.py`](../../../experiments/generator_tdd/test_generator_tdd.py), then read
[`synthetic.py`](../../../experiments/generator_tdd/synthetic.py) when you reach test 3. The learner's
[`Generator.py`](../../../Generator.py) and the application detector are unchanged.

`Generator.py` makes a signal; a detector finds events in that signal. They have
different jobs. His `create_file()` writes CSV, `eval_data_fn()` samples a
baseline, `eval_spike_fn()` samples a triangle, and `add_spikes()` replaces
baseline values at random insertion points. There is no `crate` function in
that file; `create_file()` appears to be the function you meant. Keep these
useful input-building pieces while developing detection in the existing
`BlinkSpikeCandidates.run()` seam.

## Run the first three tests

From the repository root, using the existing installed environment:

```bash
cd /Users/joshc/develop/museboard-doe-83
uv run --no-sync pytest experiments/generator_tdd/test_generator_tdd.py --no-cov
```

These are ordinary assertions, with no skips or expected-failure markers. They
live outside the configured `backend/tests` default discovery so an unfinished
lesson is explicitly selected. No pytest settings or coverage targets changed;
`--no-cov` is for this focused exercise. No server or headband is needed.

Verified starting result: **1 passed, 2 failed**, exit code **1**. All three tests
collect and run. Test 2 fails with `DID NOT RAISE ValueError`; test 3 reaches the
real algorithm and fails because its status is `implementation_pending`.
The positive control, canonical file loading and unchanged-source assertion in
test 3 pass before that failure. This is behavioral red, not an import error.

Run one lesson at a time:

```bash
uv run --no-sync pytest experiments/generator_tdd/test_generator_tdd.py::test_01_triangle_has_known_values --no-cov
uv run --no-sync pytest experiments/generator_tdd/test_generator_tdd.py::test_02_negative_recording_duration_is_rejected --no-cov
uv run --no-sync pytest experiments/generator_tdd/test_generator_tdd.py::test_03_generated_pulse_is_found_by_registered_algorithm --no-cov
```

## Test 1: understand one small, known signal

Read `test_01_triangle_has_known_values()` aloud with him:

1. “Ask `eval_spike_fn()` for a pulse lasting four milliseconds, with a peak of
   200 in the generator's documented millivolt units.” That is the function's
   **input**: `duration=4, peak=200.0`.
2. “Store the returned dictionary in `actual`.” That is the **output**: integer
   millisecond keys mapped to floating-point amplitudes.
3. “Compare the entire dictionary with `{0: 0, 1: 100, 2: 200, 3: 100}`.” This
   proves the sample count, time keys and triangle values for this example.

This test already passes. That is useful characterization of working code; do
not break it to manufacture a red result. `range(4)` excludes 4, so the final
sample is 100 rather than a second zero at time 4.

**Teacher prompt:** “What would happen if we doubled the peak? What remains the
same?” Let him predict the dictionary before adding that case later.

## Test 2: a first small red → green change in his file

Read `test_02_negative_recording_duration_is_rejected()` sentence by sentence:

1. “A recording cannot last minus one millisecond.” We are defining a new
   validation requirement for this exercise.
2. “`pytest.raises(ValueError, match="duration")` says the following call must
   reject that input, with a message mentioning `duration`.”
3. “Call `eval_data_fn(duration=-1)`.” Its correct outcome is an exception;
   there is no valid data dictionary to return for a negative duration.

Today the loop runs zero times and returns `{}`. pytest reports that the
expected exception was not raised. Ask him to add the smallest input guard at
the start of **`Generator.eval_data_fn()`**, then rerun only test 2 and test 1.
The guard should reject negative duration before building any data. Keep the
existing positive-duration behavior. This test does not define whether zero
duration is valid; decide that separately before adding its next test.

**Teacher prompt:** “Why is an empty successful result different from telling
the caller that its request is invalid?”

## Test 3: generate input, then ask the project to find the pulse

This is the first functional test. It crosses the real file/source/algorithm
boundary, without HTTP, dashboard code or hardware:

```text
Generator.eval_data_fn() + Generator.eval_spike_fn()
    → make_triangle_rows() → SampleRow / EegEvent
    → temporary stopped capture + samples.ndjson
    → run_algorithm() → AnalysisSource.samples()
    → BlinkSpikeCandidates.run() → SpikeAnalysisPayload
```

Walk through its statements in this order:

1. **Control the baseline.** `monkeypatch.setattr()` temporarily makes
   `fn_data()` return zero. The real triangle generator still runs. pytest
   restores the original function after the test; the saved learner file is
   untouched. This first example isolates a pulse from background noise.
2. **Build the invented recording.** `make_triangle_rows()` generates 2,000
   baseline millisecond values and inserts a 40 ms triangle starting at 980 ms.
   Its midpoint is therefore exactly 1,000 ms. Placement is explicit; it does
   not call random `add_spikes()` or the filesystem-writing `create_file()`.
3. **Check the adapter's input contract.** There are 512 rows at nominal 256 Hz;
   row 256 is at 1.0 seconds with the known peak value. These checks establish
   the data presented to the algorithm, before testing the algorithm itself.
4. **Run a positive control.** `detect_blink_candidates_from_rows()` must find
   one unconfirmed candidate at the expected time/amplitude. This demonstrates
   that the older working detector can consume this generated input. Its
   answer is not used to calculate the new algorithm's expected answer.
5. **Save a stopped capture.** `save_stopped_capture(tmp_path, rows)` creates
   metadata and canonical NDJSON in pytest's temporary directory. No private
   recordings or application database are read. The helper adapts the existing
   [`analysis/conftest.py`](../../../backend/tests/analysis/conftest.py) pattern.
6. **Remember the source bytes.** Read the file before analysis so we can check
   that generating findings did not rewrite its input.
7. **Call the existing dispatcher.** `run_algorithm()` loads and fingerprints
   the stopped source, calls the registered implementation, verifies source
   immutability and attaches provenance. Do not rebuild that orchestration in
   the detector.
8. **Read the typed result.** `SpikeAnalysisPayload.model_validate()` checks
   that the returned result follows the project's output model.
9. **Assert the requested behavior.** The source bytes must be unchanged; the
   result must be `complete` with exactly one `AF7` candidate at `1.0` seconds
   and amplitude `250_000.0` in this exercise's microvolt convention.

Today step 9 fails at the status assertion because `.run()` is a placeholder.
The expected candidate is also absent. Returning `complete` alone will expose
that next assertion; it will not finish the lesson.

His next detector work belongs in
[`backend/analysis/spike_candidates.py`](../../../backend/analysis/spike_candidates.py),
not inside the generator. For this example, read AF7 values and elapsed times
from `source.samples()`, identify the pulse's local maximum and return a
`SpikeCandidate` inside `SpikeAnalysisPayload`. Use the existing detector to
study median centering, magnitude, local maxima and minimum time separation.
Do not import its private helpers or hard-code the fixture's answer. Follow
with quiet-signal and moved-pulse tests to prevent a constant answer from
masquerading as detection.

This lesson defines amplitude as the positive peak above a zero baseline.
Signed/raw versus median-relative amplitudes on other signals still need a
separate contract. The existing algorithm schema does not settle that choice.

## The file map: what to read, and what to change

| File / symbol | Role in this lesson |
| --- | --- |
| [`Generator.py`](../../../Generator.py): `eval_data_fn`, `eval_spike_fn`, `fn_spike` | Learner's signal generation; test 2's validation change belongs here. |
| [`test_generator_tdd.py`](../../../experiments/generator_tdd/test_generator_tdd.py) | Three runnable behavior contracts; start here. |
| [`synthetic.py`](../../../experiments/generator_tdd/synthetic.py): `make_triangle_rows`, `save_stopped_capture` | Test data and canonical input adapter, separate from detection. |
| [`test_delta_and_sync.py`](../../../backend/tests/visualization/test_delta_and_sync.py): `_make_blink_rows` | Earlier Gaussian-pulse builder; compare its known times and assertions with our triangles. Do not import helpers from test modules. |
| [`sync_anchors.py`](../../../backend/visualization/sync_anchors.py): `_extract_frontal_series`, `_find_peaks`, `detect_blink_candidates_from_rows` | Working example; averages available AF7/AF8 and returns unconfirmed candidates. |
| [`samples.py`](../../../backend/capture/samples.py): `SampleRow`; [`protocol.py`](../../../backend/acquisition/protocol.py): `EegEvent` | Validated time/channel/value input, replacing a bare two-column CSV at the algorithm boundary. |
| [`source.py`](../../../backend/analysis/source.py): `AnalysisSource.samples`, `load_analysis_source` | Fresh validated rows from one immutable, stopped recording. |
| [`algorithms.py`](../../../backend/analysis/algorithms.py): `SpikeCandidate`, `SpikeAnalysisPayload`, `run_algorithm` | Per-channel output models and existing dispatch/provenance. |
| [`spike_candidates.py`](../../../backend/analysis/spike_candidates.py): `BlinkSpikeCandidates.run` | Pending detector implementation; test 3's eventual changes belong here. |
| [`spectral.py`](../../../backend/analysis/spectral.py): `sample_breaks` | Current shared gap, clock and channel-layout continuity checks; study before expanding to discontinuous sources. |
| [`test_algorithm_api.py`](../../../backend/tests/analysis/test_algorithm_api.py); [`algorithm_reports.py`](../../../backend/analysis/algorithm_reports.py) | Existing pending-state API/report contracts; revisit when promoting a completed detector. |

## Decisions that need attention

- **Units are different today.** The generator documents mV; the reference
  detector expects uV. The adapter multiplies by 1,000, so its deliberately
  invented 250 mV peak becomes 250,000 uV. The reference threshold is explicitly
  75,000 uV for this control. These are mathematical teaching values, not
  realistic or validated headband amplitudes. If his intended unit was actually
  uV, agree on that and change the generator documentation, adapter and tests
  together; do not silently relabel values.
- **Rates are different today.** The generator has one value per millisecond
  (1,000 Hz). The adapter samples it at the nearest millisecond for each nominal
  256 Hz project tick. The peak at 1 s lies exactly on both grids. This is an
  explicit synthetic simplification, not an anti-aliasing/resampling method for
  real recordings. Sample index 256 means 1 s only on the 256 Hz output grid.
- **The older result is not a drop-in output.** It can combine AF7 and AF8,
  whereas `SpikeCandidate` names one channel. This lesson deliberately uses
  AF7 alone. Add an AF8/channel-mapping test before extending it to two channels.
- **The default application still advertises a pending algorithm.** When you
  later implement and promote it, deliberately revise descriptor/version and
  API/UI pending-state tests together. Some existing tests currently require
  `implementation_pending`; keep that honest rather than removing assertions
  just to make the suite green. Passing this single pulse example is not
  sufficient for promotion.

## Subsequent red → green steps

Take one behavior at a time: quiet signal returns a completed empty result;
move the same pulse and verify its new timestamp; add a second separated pulse;
verify AF8 identity; then negative polarity, nonzero baseline, gaps and clock
changes. State minimum spacing and amplitude semantics before testing them.

For generator maturation, test `add_spikes(0, data)` leaves data unchanged, then
reproducible placement using an injected random source, then full pulse padding
and impossible requests. Inspect `get_insertion_pts()` carefully: its latest
allowed **start** is 500 ms from the final key, so the pulse tail can enter the
claimed end-padding region. Capture that boundary with a deterministic test
before fixing it. Finally parameterize `create_file()`'s destination and use
`tmp_path` for a CSV round trip; its hard-coded `seed files/` path currently
requires that directory to exist. Neither path is exercised by this lesson.

For each step: predict the output → write the assertion → run and inspect the
intended failure → change the smallest relevant function → rerun → tidy names
and comments while keeping the behavior green.

## Focused reading and inspection

| Read | Learn / inspect locally |
| --- | --- |
| [pytest first assertions and exception examples](https://docs.pytest.org/en/stable/getting-started.html) | Why an assertion failure or missing exception is useful red; `uv run --no-sync python -m pydoc pytest.raises`. |
| [pytest monkeypatch examples](https://docs.pytest.org/en/stable/how-to/monkeypatch.html) | Temporary baseline control; `uv run --no-sync python -m pydoc pytest.MonkeyPatch.setattr`. |
| [pytest temporary paths](https://docs.pytest.org/en/stable/how-to/tmp_path.html) | File fixtures without application data; `uv run --no-sync pytest --fixtures experiments/generator_tdd/test_generator_tdd.py`. |
| [Python classes](https://docs.python.org/3.12/tutorial/classes.html); [iterator examples](https://docs.python.org/3.12/howto/functional.html#iterators) | How the `.run(source)` method consumes rows; `uv run --no-sync python -m pydoc backend.analysis.spike_candidates`. |
| [Pydantic model validation](https://docs.pydantic.dev/latest/concepts/models/#validating-data) | Typed results rather than arbitrary dictionaries; `uv run --no-sync python -m pydoc backend.analysis.algorithms.SpikeAnalysisPayload`. |

The existing [worked implementation guide](../2026-12-09--feature-implementation-guide-draft/draft-skill/feature-implementation-guide-draft/references/museboard-example.md)
has optional NumPy/SciPy readings. No new signal library is needed for the first
two tests; do not add filtering before a behavior test requires it.

Quick study commands, also from this checkout's root:

```bash
uv run --no-sync python -m pydoc Generator.eval_spike_fn
uv run --no-sync python -m pydoc backend.analysis.source.AnalysisSource
uv run --no-sync python -m pydoc backend.analysis.algorithms.SpikeAnalysisPayload
uv run --no-sync python -m pydoc pytest.raises
# Optional interactive local documentation browser; not needed to run tests.
uv run --no-sync python -m pydoc -b
# Existing synthetic reference and current pending-state regression checks.
uv run --no-sync pytest backend/tests/visualization/test_delta_and_sync.py::test_blink_sync_candidate_detection_offset_and_api_409 backend/tests/analysis/test_algorithm_api.py --no-cov
```

The documentation inspection/browser commands are study suggestions, not
verification evidence. The three teaching tests and the four reference/API
tests were executed on December 10, 2026; the reference/API tests passed.
Ruff lint and formatting checks passed for both added Python files, and all 20
local guide links resolved before this walkthrough was relocated. Pyright could not run because this checkout has no
`node_modules/.bin/pyright` and no `pyright` on PATH; no tooling was installed.

## Activation, provenance and removal

Implemented: these three tests and their synthetic input bridge. Proposed:
generator validation fixes, actual detection and subsequent tests. The work
adapts first-party MuseBoard fixture patterns and calls the learner's generator
and existing project APIs; no external algorithm was copied or promoted.
The [draft implementation-guide skill](../2026-12-09--feature-implementation-guide-draft/draft-skill/feature-implementation-guide-draft/SKILL.md)
guided the walkthrough structure.

Activation is the explicit pytest path above; no runtime flag or app setting is
added. Stop running that path to disable the exercise. Remove the teaching plan folder, the linked experiment directory
and their catalog/map links to remove the exercise. Temporary synthetic files can follow
pytest's normal cleanup; canonical recordings, markers and reports are separate.
No application reload, runtime install, personal recording read or hardware
validation was performed. TODO N18, N13 and N14 remain separate obligations.
