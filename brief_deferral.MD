- After Xcode signature verification, first launch and selection pass, run `swift test --package-path native/macos --scratch-path .work/native-core`; native XCTest is currently blocked, not passed.
- After that toolchain gate, run `uv run python -m backend.labs build macos-8.0.5` with `MUSEBOARD_SDK_ROOT` configured; use one current vendor sample for native-path diagnosis, not a product build-system expansion.
- With the MS-03 powered on and a suitable uninterrupted window, rerun `uv run python -m backend.validation.n10 --base-url http://127.0.0.1:8000 --seconds 600 --allow-hardware --output .artifacts/scenarios/N10-next-hardware.json`; prior hardware trials disconnected.
- In a separate physical-device window, exercise controlled power-off and explicit reconnect using the existing controls; distinguish device power-off from another Bluetooth loss before choosing keepalive behavior.
- When a longer uninterrupted window is available, run the existing synthetic N10 service for an hour; this checks service continuity only and does not replace the unimplemented resource/contact/timing validations in `docs/VALIDATION-GATES.md`.

- With the unplugged MS-03 powered on, validate Start range → Mark point → End range → CSV export against live data; the user explicitly deferred this because the headband is off and unavailable; latest scan found zero candidates.
- Run an extended recording and backup/restore trial before unattended dataset collection; portable tests cover bounded queues, disk failure, interrupted-prefix recovery and indexed snippet extraction.

- Run a dedicated long wearing/recording trial with labeled points and an open range; verify private saved files, brief gaps, disconnect/reconnect and explicitly unfinished range state. Short synthetic recovery tests do not establish all-day MS-03 stability.
