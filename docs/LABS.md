# Running the MuseBoard labs

The five required Mac cases are `macos-7.1.1`, `macos-7.2.2`, `macos-8.0.0`,
`macos-8.0.5` and `macos-8.0.9`. Their archive hashes, paths and required tests
are pinned in [config/labs.json](../config/labs.json).

[What the runtime checks mean, when to refresh them, and how vendor SDK comparisons help](NATIVE-EXAMPLES.md).

## Start locally

Follow [PROCESS — initialization and development commands](PROCESS.md).
`npm run dev` starts Vite hot reload and backend automatic reload. The default UI shows actual prerequisites and
persisted results. Scan/connect default to the pinned OpenMuse/Bleak Athena
worker. It requires neither full Xcode nor SDK archives. Known signal-quality,
clock and auxiliary/optical limitations are shown before acquisition.
[Recommended transports and file tree](bluetooth/recommendation.md).

Set `MUSEBOARD_TRANSPORT=libmuse` before launching to select the per-SDK Swift
worker explicitly. Compatible Command Line Tools can build that helper; full
Xcode is needed for original sample projects and XCTest. Prepare is independent
of Xcode. Original-sample Build remains blocked when toolchain/OS is insufficient.

| Setting | Default / purpose |
| --- | --- |
| `MUSEBOARD_TRANSPORT` | `openmuse`; explicit alternative `libmuse`. Restart after changing. No automatic fallback. |
| `MUSEBOARD_SDK_ROOT` | Required for preparation; root matching `archive_path` in catalog, normally the share's `downloads/` |
| `MUSEBOARD_WORK_ROOT` | `.work/labs`; isolated versioned working copies |
| `MUSEBOARD_DB` | `data/museboard.sqlite`; durable run/capture/marker metadata; old `.work/` database is copied non-destructively when needed |
| Native/build artifacts | `.artifacts/labs/`; separate logs per run |

Set these as shell environment variables. `.env.example` is a reference, not an
automatically loaded configuration. Never point disposable tests at a real DB.

## CLI

```bash
uv run python -m backend.labs list
uv run python -m backend.labs preflight macos-8.0.5
uv run python -m backend.labs prepare macos-8.0.5
uv run python -m backend.labs build macos-8.0.5
uv run python -m backend.labs build-native macos-8.0.5
uv run python -m backend.labs verify macos-8.0.5 --device-id DEVICE_ID
```

Use the selected SDK for each command. `verify` uses the production adapter and
returns nonzero for a blocked or failed session. OpenMuse results identify the
independent transport and source commit; they do not pass the selected SDK
release's native acceptance row. `uv run python -m backend.labs.acceptance`
writes a unique fresh full-matrix report and returns nonzero for any missing or
blocked obligation; it currently records 55 obligations and no executed native
tests. Full `npm run verify:macos` adds quality/unit/browser checks first.

## Data, failure recovery and provenance

SQLite keeps run IDs, sample SDK/case, actual transport/version, status/times,
packet counts, source/patch hashes
and artifact paths, not EEG values. In-memory EEG/log retention is bounded.
Disconnect waits for the callback and cleanup; failed cleanup quarantines
hardware until the service is restarted after inspecting the worker/device.
An OS file lock excludes concurrent native workers across application processes.
SDK preparation/build has a separate 120-second async wait budget, so slow SDK
verification does not consume the discovery/EEG deadline. Cancellation prevents
hardware startup; an already-running preparation thread may finish its cache
work afterward, and a CLI may wait for that thread before exiting. The compiler
subprocess has its own bounded timeout. This is not a hard process-kill deadline.

Preparation checks the exact archive checksum and extracts only safe example
members, excluding PDFs. Repeated preparation validates every recorded source
file. A tampered workspace is rejected rather than overwritten. Preserve any
useful logs, then move only that case's `.work/labs/<case-id>` directory aside
and prepare again; do not edit originals in `lab/` or the share.

The source Drive URL and re-download links remain in [resource index](../RESOURCE-INDEX.md),
[download manifest](download-manifest.json) and [PDF catalog](PDF-ORIGINALS.md).
Original PDFs and SDK binaries remain on the public share. No installer or OS
upgrade is needed to run portable tests. [Requirements](MACOS-REQUIREMENTS.md)
describes the separate native validation machine/toolchain needs.

## Optional operational scenarios

[Scenario registry](testing/scenarios/README.md) identifies precise remaining
validation and fixtures. [N10](testing/scenarios/N10-long-running.md) runs a
synthetic or explicitly authorized hardware soak through the actual local API,
WebSocket stream and database. It is separate from ordinary unit tests.
