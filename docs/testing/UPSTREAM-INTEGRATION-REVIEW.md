# Upstream patterns adapted to useful MuseBoard workflows

Reviewed November 24, 2026. The goal is an understandable product workflow,
not one screen/test pipeline per SDK version. New cases use synthetic inputs;
no personal captures, UnderCover protected evaluation data or insurance rules
were imported. These are new first-party implementations of behavioral ideas.

## Sources and decisions

| Source examined | Relevant behavior in its implementation/tests | MuseBoard decision |
| --- | --- | --- |
| UnderCover `70ced494539293f41793b6e22b06d61252a6a581`: `backend/tests/test_runs.py`, `test_failures.py`, `test_workflow.py`, `e2e/run.spec.ts`, `dashboard/src/components/RunPanel.tsx` | Backend-enforced state changes, readable failure history, completed results that cannot be rewritten, API-driven UI progress and end summaries. | Adapt request contention, failure→recovery→restart persistence and browser-visible failure history. Reuse our existing service/store/API rather than importing its agent framework or domain logic. |
| OpenMuse `a9be252188321e269537eabf609bc207be293f8c`: `tests/test_muse.py`, `test_decode.py`, `test_decoding_quality.py`, `OpenMuse/muse.py`, `decode.py` | Command framing and real parser tests; motion-data continuity metrics. Its smoothness tests are not validated EEG-contact measurements. | Exercise our lifecycle with the actual pinned encoder/parser and fake GATT, then validate emitted protocol events. Keep contact quality unknown; do not reuse its motion thresholds as electrode scores. |
| muse-lsl `e8e0e9662165b06f5fa1de3380bde7ce8c8feee2`: `tests/test_athena_packet.py`, `test_athena_commands.py`, `test_athena_timestamp.py`, `test_athena_decode.py` | Concatenated sensor packets, truncated lengths, channel/scaling checks and reconstructed clock tests. Some Athena tests are skipped; its command test helper alone does not exercise a live transport. | Adapt combined/truncated synthetic notifications, but assert our real encoder's GATT writes. Clock interpolation tests do not validate physical timing. Do not import skipped/pass-only tests as coverage. |
| muse-js `4e864578c55dd7e26d85b429863f47ccabac54a0`: `src/muse.spec.ts`, `src/lib/zip-samples.ts` | Fake-GATT subscription/command/disconnect integration and grouping channel samples. Legacy samples can represent missing channels with NaN. | Adapt observer lifetime and notification/cleanup contracts to the existing Athena path. Do not copy legacy UUIDs, 12-bit decoding, counters or missing-value behavior into the 14-bit Athena contract without validation. |
| Vendor SDK 8.0.5 Mac/iOS/Catalyst `MuseStatsMac` / `MuseStatsIosSwift` controllers | Discovery→connect→EEG listener→graph, with listener/timer cleanup. These are the same useful workflow across platform examples. | Our current capture UI already implements that workflow; integrate tests across its real boundaries rather than duplicate the vendor UI. Existing native linked fixtures retain the SDK-specific callback checks. |
| Vendor SDK 8.0.5 Android `TestLibMuseAndroid/.../MainActivity.java` | An example Activity despite its “Test” name; stops listening on pause, posts UI updates and uses a file-I/O thread. | Lifecycle/resource ownership is relevant; native Android permission/UI code is not a Mac dependency. File recording remains a separately scoped capability. |
| Vendor SDK 8.0.5 Windows `ReaderWriter/MainPage.xaml.cpp`, Unity `Assets/SampleApp.cs` | Off-UI-thread recording/playback; buffered callbacks displayed on Unity's main update loop. | Reuse our bounded event/renderer separation. Recording/replay is a possible later showcase using synthetic or explicitly permitted data, not a feature added here. |
| Vendor iOS 7.0.13 `MuseStatsIosTests.m` | `testExample` asserts true; its performance block is empty. | Reject as meaningful validation. A file named “test” is not proof that a capability is checked. |

This is a review of these pinned projects and representative vendor platform
families, not a claim that every file in all archived release copies was audited.
Vendor paths retain their release/platform separation under `lab/`; provenance
and archive checksums remain in `docs/documentation-manifest.json` and
`docs/download-manifest.json`. UnderCover stayed read-only.

## Adapted integration coverage and immediate value

- `backend/tests/labs/test_session_integration.py`: two competing HTTP starts
  yield one accepted capture and one conflict; no second hardware owner/result
  is created. Failure history survives a successful retry and service restart;
  stopping an old run cannot stop the new one. Unrecognized worker text stays
  redacted in persistent metadata.
- `backend/tests/labs/test_openmuse_wire_integration.py`: real command encoder,
  Athena startup, fake GATT notification, real pinned parser, four-channel
  mapping, protocol validation and cleanup run together. Separate cases cover
  concatenated packet layouts and a truncated notification followed by valid
  data; they do not claim packet-loss detection or calibrated EEG units.
- `e2e/labs.spec.ts`: actual HTTP/WebSocket/browser/database failure→recovery
  with a useful saved reason and reload persistence. Two real socket viewers
  exercise independent viewing: closing one must not terminate the capture.
  This replaces a TestClient two-viewer experiment that hit a portal cancellation
  artifact; the consumer-facing behavior is tested over real sockets instead.
- `frontend/src/LabResults.test.tsx`: saved counts, outcome, library version and
  elapsed operation time have a visible explanation. Missing timing stays
  unavailable; invalid timestamp data is rejected.

These tests can serve as runnable product walkthroughs with explicitly synthetic
hardware. They do not establish the physical MS-03's sustained reliability.
Run `npm run e2e` or the full portable commands in [PROCESS](../PROCESS.md).

## Findings that still need engineering or physical evidence

- The reviewed decoders use different EEG offsets: OpenMuse's selected parser
  scales unsigned 14-bit values; muse-lsl's Athena decoder subtracts a midpoint.
  Do not compare raw displayed numbers as equivalent without an explicit,
  validated normalization policy. This belongs to N13.
- Current sample-relative time counts decoded samples. A truncated input can
  produce no samples without an explicit loss event; the new test exposes that
  limit rather than claiming it solved physical loss detection.
- Live dropout cause, electrode contact, clocks and resource/sleep behavior
  remain in [validation gates](../VALIDATION-GATES.md). None is replaced by a
  passing synthetic workflow or an upstream test's name.
- Native tooling repair uses component-level evidence, not a blanket unavailable
  label. See [repairable gaps](../REPAIRABLE-GAPS.md) and
  `backend/tests/labs/test_xcode_readiness.py`.

Sources: [UnderCover foundation provenance](../FOUNDATION-IMPORT.md),
[OpenMuse source](https://github.com/DominiqueMakowski/OpenMuse/tree/a9be252188321e269537eabf609bc207be293f8c),
[muse-lsl tests](https://github.com/alexandrebarachant/muse-lsl/tree/e8e0e9662165b06f5fa1de3380bde7ce8c8feee2/tests),
[muse-js tests](https://github.com/urish/muse-js/blob/4e864578c55dd7e26d85b429863f47ccabac54a0/src/muse.spec.ts).
