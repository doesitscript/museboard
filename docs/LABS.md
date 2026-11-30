# Running MuseBoard acquisition

[What the runtime checks mean](NATIVE-EXAMPLES.md) · [Recommended transports](bluetooth/recommendation.md)

## Start locally

Follow [PROCESS — initialization and development commands](PROCESS.md).
`npm run dev` starts Vite hot reload and backend automatic reload. Scan/connect
default to the pinned OpenMuse/Bleak Athena worker (`MUSEBOARD_TRANSPORT=openmuse`).
It requires neither full Xcode nor SDK archives.

Set `MUSEBOARD_TRANSPORT=libmuse` and `MUSEBOARD_SDK_ROOT` before launching to
select the optional LibMuse Swift worker (`native/macos`) explicitly. Supported
Athena releases are `8.0.5` (macOS 12.3+) and `8.0.9` (macOS 13.5+); set
`MUSEBOARD_SDK_VERSION` to override the OS-based default.

| Setting | Default / purpose |
| --- | --- |
| `MUSEBOARD_TRANSPORT` | `openmuse`; explicit alternative `libmuse`. Restart after changing. No automatic fallback. |
| `MUSEBOARD_SDK_ROOT` | Required only for `libmuse`; points to the share's `downloads/` root |
| `MUSEBOARD_SDK_VERSION` | Optional (`8.0.5` or `8.0.9`); defaults to `8.0.9` on macOS 13.5+, else `8.0.5` |
| `MUSEBOARD_WORK_ROOT` | `.work/sdk`; isolated verified SDK extraction cache for `libmuse` |
| `MUSEBOARD_DB` | `data/museboard.sqlite`; durable run/capture/marker metadata |

## CLI

```bash
uv run python -m backend.acquisition status
uv run python -m backend.acquisition verify --device-id DEVICE_ID
uv run python -m backend.acquisition build-native --sdk-version 8.0.5
```

## Verification

```bash
npm run check:all
npm run e2e
```

## Data and provenance

SQLite keeps run IDs, actual transport/version, status/times, packet counts,
source hashes, and artifact paths (legacy `case_id`/`build` rows remain readable).
Original vendor SDK archives and PDFs remain on the homelab public share; see
[RESOURCE-INDEX.md](../RESOURCE-INDEX.md) and [PDF-ORIGINALS.md](PDF-ORIGINALS.md).
