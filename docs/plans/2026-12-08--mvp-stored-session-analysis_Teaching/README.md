# MVP Stored-Session Spike Analysis — Teaching

Created December 10, 2026 for branch `DOE-83Spike_Implement_1st_Algorithm`.
This folder shares the [implementation plan's](../2026-12-08--mvp-stored-session-analysis/README.md)
name and date prefix, with `_Teaching` appended so the two folders sort together.
It is the home for the learner's Generator.py integration lessons and future
teaching discussions about this work.

## Start here

- [Walkthrough: the first three tests](WALKTHROUGH.md) — sentence-by-sentence
  explanations, inputs/outputs, implementation map, commands and follow-up steps.
- [Runnable teaching tests](../../../experiments/generator_tdd/test_generator_tdd.py)
  — one working characterization and two intentionally red behavior contracts.
- [Synthetic data builder](../../../experiments/generator_tdd/synthetic.py)
  — generated pulses adapted to the project's canonical input format.
- [Learner's Generator.py](../../../Generator.py).
- [Earlier implementation-guide example](../2026-12-09--feature-implementation-guide-draft/draft-skill/feature-implementation-guide-draft/references/museboard-example.md).

## Teaching sequence and current state

The initial lesson's verified result on December 10 was **1 passed, 2 failed**.
The four existing reference/API tests passed. Those results were recorded before
this documentation move; no implementation changes are made by this folder.

1. Read the passing triangle test and predict its output together.
2. Make negative-duration validation green in `Generator.eval_data_fn()`.
3. Work toward finding the known generated pulse in `BlinkSpikeCandidates.run()`.
4. Add quiet-input, moved-pulse and further behavior tests one step at a time.

The walkthrough records sampling/unit choices and the distinction between
synthetic evidence and hardware acceptance. Detector implementation and generator
fixes remain work for the teaching sessions.

Run the lesson explicitly from the repository root:

```bash
uv run --no-sync pytest experiments/generator_tdd/test_generator_tdd.py --no-cov
```

## Continuing the discussion

Keep the main lesson in `WALKTHROUGH.md`. Put substantial new lessons or dated
discussion notes beside it and link them from this README. For each session,
record the behavior being taught, relevant test/function, expected input/output,
actual red/green result and next step. Update results only after running checks.

Runnable Python stays under `experiments/generator_tdd/`; this folder owns the
teaching documentation. Keep personal recordings and derived biosignal reports
out of both locations. This teaching packet adds no product feature approval.

## Provenance and removal

First-party teaching packet requested by the user. The walkthrough was relocated
from `experiments/generator_tdd/README.md`, with relative links updated. Its
original fixture/reference provenance remains in the walkthrough. Remove this
folder, the experiment directory and their catalog/map links to remove the
exercise; acquisition, canonical samples, markers and application reports remain
independent.
