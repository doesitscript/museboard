# Teaching slice: generator → detector → dashboard

Implemented December 10, 2026 at the user's request for a small working example.
This supersedes the original placeholder-only lesson; no new library is needed.

Run `npm run dev`, open http://127.0.0.1:5173, and find **Stored-session spike
analysis → Generate synthetic demo**. The button works without a headband or a
saved recording. It displays a three-second waveform, dashed ±150 thresholds,
three detected peaks and their times/amplitudes. Repeated clicks reproduce the
same example (local random seed 83). Nothing is saved as a recording.

## Follow the code

1. `backend/analysis/signal_generator.py` is the learner's generator, promoted
   from test support so runtime code never imports tests. `eval_data_fn()` maps
   integer milliseconds to floats; `eval_data_fn(1)` returns `{0: 3.0}`.
   Duration is bounded to 0–10000 ms. The pulse placement now reserves room for
   the entire longest pulse before the final 500 ms padding. `random_source`
   permits repeatability without changing global randomness.
2. `backend/analysis/spike_demo.py` builds 3000 samples, inserts three pulses,
   converts milliseconds to seconds and calls the real detector. The GET route
   `/api/analysis/spike-demo` in `api.py` returns this bounded in-memory result.
3. `backend/analysis/spike_candidates.py::detect_spikes()` keeps the largest
   absolute amplitude in each contiguous excursion at or above 150 units.
   Each channel has independent state. Gaps over 20 ms and non-increasing time
   split excursions. It includes a peak at end-of-input and refuses more than
   1000 candidates rather than silently truncating the result.
4. `frontend/src/analysis/analysis-api.ts` decodes the response through the shared
   request boundary. `SyntheticSpikeDemo.tsx` displays an SVG waveform and peak
   list; `SpikeAnalysisPanel.tsx` mounts it separately from saved-source results.
5. The existing **Apply algorithm** path also calls this detector for a selected
   stopped blink-test recording. Algorithm version 1.1.0 is ready. The existing
   checksum, marker snapshot, immutable report and reopen contracts are preserved;
   old version 1.0.0 pending reports remain readable.

The historical generator's scale is arbitrary synthetic amplitude, not verified
Muse mV. A threshold event is not a confirmed blink or activity. The saved-source
algorithm uses raw source amplitude and host elapsed seconds without filtering,
centering or calibration; offsets can merge excursions and missing samples can
split them. This is an intentionally simple teaching baseline. Hardware clock,
units, contact, loss and blink acceptance remain unvalidated (TODO N18/N13/N14).
The source recordings and marker revisions remain read-only.

## Focused verification

```bash
uv run --no-sync pytest backend/tests/analysis/test_signal_generator.py backend/tests/analysis/test_spike_detection.py backend/tests/analysis/test_algorithm_api.py --no-cov
npx vitest run --root frontend src/analysis/SyntheticSpikeDemo.test.tsx src/analysis/SpikeAnalysisPanel.test.tsx src/analysis/analysis-api.test.ts
MUSEBOARD_RECORDINGS_ROOT=/private/tmp/museboard-spike-demo-e2e npx playwright test e2e/spike-demo.spec.ts
```

Use the project's Node 24.21.0. The generator test module is 59 lines and covers
invalid/zero/one-ms duration, known triangle output, whole-pulse padding, no-op
insertion and impossible insertion without mutation. Detector/API tests cover
polarity, channels, gaps, empty detection, deterministic generation, saved-source
analysis, immutable reopen and active/malformed source rejection. Component tests
cover generation, errors/retry, response validation and saved-result rendering.
The single browser test exercises the real generator/API/UI with isolated storage;
no test uses a headband or personal signal data. Full-suite coverage was not run.

## Disable or remove

Remove `<SyntheticSpikeDemo>` and its import from `SpikeAnalysisPanel.tsx` to hide
only the demo. Remove the `/spike-demo` route and its module/API method/decoder to
remove generation. Restore the prior `BlinkSpikeCandidates` placeholder to detach
this teaching detector; version 1.1.0 reports remain immutable historical files.
The compatibility module `backend/tests/support/signal_generator.py` re-exports
the runtime functions for older callers. Acquisition, stored samples, markers and
existing observation review are independent of this capability.

Verified for this slice: **17 distinct backend tests, 10 frontend tests and one
browser scenario passed** across the focused runs above. Ruff lint/format,
changed-file ESLint, TypeScript and scoped Pyright checks passed. The browser
screenshot is local at `.artifacts/spike-demo.png`. The normal development API
and Vite proxy both returned 3000 synthetic samples and three candidates. No
full suite, production build or physical hardware acceptance was run.
