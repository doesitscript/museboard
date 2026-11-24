# Running the MuseBoard labs

The five required Mac cases are `macos-7.1.1`, `macos-7.2.2`, `macos-8.0.0`,
`macos-8.0.5` and `macos-8.0.9`. Their archive hashes, paths and required tests
are pinned in [config/labs.json](../config/labs.json).

## Start locally

Follow [PROCESS — initialization and development commands](PROCESS.md).
`npm run dev` starts Vite hot reload and backend automatic reload. The default UI shows actual prerequisites and
persisted results. On this controller, scan/connect remain unavailable until the
real native helper exists. Prepare is independent of Xcode and can run now.
Build returns a blocked result when the selected toolchain/OS is insufficient.

| Setting | Default / purpose |
| --- | --- |
| `MUSEBOARD_SDK_ROOT` | Required for preparation; root matching `archive_path` in catalog, normally the share's `downloads/` |
| `MUSEBOARD_WORK_ROOT` | `.work/labs`; isolated versioned working copies |
| `MUSEBOARD_DB` | `.work/museboard.sqlite`; local run metadata |
| Native/build artifacts | `.artifacts/labs/`; separate logs per run |

Set these as shell environment variables. `.env.example` is a reference, not an
automatically loaded configuration. Never point disposable tests at a real DB.

## CLI

```bash
uv run python -m backend.labs list
uv run python -m backend.labs preflight macos-8.0.5
uv run python -m backend.labs prepare macos-8.0.5
uv run python -m backend.labs build macos-8.0.5
uv run python -m backend.labs verify macos-8.0.5 --device-id DEVICE_ID
```

Use the selected SDK for each command. `verify` uses the production adapter and
returns nonzero while it is unavailable. `uv run python -m backend.labs.acceptance`
writes a unique fresh full-matrix report and returns nonzero for any missing or
blocked obligation; it currently records 55 obligations and no executed native
tests. Full `npm run verify:macos` adds quality/unit/browser checks first.

## Data, failure recovery and provenance

SQLite keeps run IDs, SDK/case, status/times, packet counts, source/patch hashes
and artifact paths, not EEG values. In-memory EEG/log retention is bounded.
Disconnect waits for the callback and cleanup; failed cleanup quarantines
hardware until the service is restarted after inspecting the worker/device.
Use one app process until cross-process native ownership is implemented.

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
