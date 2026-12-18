# MuseBoard

Local EEG acquisition, opt-in recording with editable point/range markers, and offline observation review for Muse S Athena (`MS-03`).

[Development foundation](docs/FOUNDATION-IMPORT.md) · [Agent instructions](AGENTS.md) · [Setup and checks](docs/PROCESS.md) · [Capability/source map](docs/CAPABILITY-MAP.md) · [Resource index](RESOURCE-INDEX.md)

## Quick start

Start with `nvm use`, `uv sync --locked`, `npm ci`, and `npm run dev`; open <http://127.0.0.1:5173>.

- **Default acquisition:** pinned **OpenMuse 0.1.8 + Bleak 3.1.0** (`MUSEBOARD_TRANSPORT=openmuse`). Requires neither Xcode nor vendor SDK archives.
- **Optional native LibMuse bridge:** set `MUSEBOARD_TRANSPORT=libmuse` and `MUSEBOARD_SDK_ROOT` pointing to the homelab share's `downloads/` folder (supports `8.0.5` on macOS 12.3+ and `8.0.9` on macOS 13.5+ via `MUSEBOARD_SDK_VERSION`). See [native/macos/README.md](native/macos/README.md) and [docs/LABS.md](docs/LABS.md).
- **Local storage:** SQLite metadata lives in ignored `data/museboard.sqlite`; raw recordings and offline review reports live in ignored `recordings/`.

### Database & branch-dataset strategy

- **`main` owns the canonical SQLite schema.** Plain `npm run dev` on `main`-compatible branches uses that worktree's local `data/museboard.sqlite` and `recordings/`. Never run in-place downgrade scripts against real recording databases.
- **Experimental schema-changing branches use branch-specific datasets.** Unmerged branches that alter persisted tables or JSON models are not canonical DB owners. Point them at an isolated database and matching recordings folder using `MUSEBOARD_DB` and `MUSEBOARD_RECORDINGS_ROOT`, and keep timestamped atomic backups (`sqlite3 <src> ".backup '<dst>'"`) outside all worktrees (e.g., `~/museboard-backups/`) with a plain-text `COMPATIBILITY.md` manifest.
- **Example (`DOE-89`):** `DOE-89/implement_full_telemetry_capture_and_open_derived_analytics` adds `telemetry_stream_counts`, `raw_debug_enabled`, and `streams_incomplete` to persisted `Capture` records, which `main` rejects via Pydantic `extra="forbid"`. Launch `DOE-89` against its own dataset or external backup rather than sharing a DB with `main`:
  ```bash
  MUSEBOARD_DB="$HOME/museboard-backups/museboard-2026-12-18--doe-89.sqlite" \
  MUSEBOARD_RECORDINGS_ROOT="/Users/joshc/develop/museboard/recordings" \
  npm run dev
  ```
- Full policy and phased plan: [SQLite Schema Compatibility & Branch-Specific Datasets](docs/plans/2026-12-18--sqlite-schema-compatibility-and-branch-datasets/PLAN.md).

### Explore DOE-104 in the application

On the DOE-104 branch, `npm run dev` serves the integrated Butterchurn EEG mappings.
Open **Visualization**, choose **Butterchurn Presets**, click **+ Add Pane**, and
select a saved capture or an active live source. The app does not generate demo
EEG just by starting. Six audited presets and seven mappings are available.

Follow the [DOE-104 application walkthrough](experiments/butterchurn-eeg-sandbox/README.md#run-the-application-and-evaluate-doe-104)
for preset/mapping comparisons, settings, mapping details, pause/replay, independent
panes and save/load. It also explains the standalone proof versus application
integration and provides browser tests using synthetic EEG without hardware.

### Verification commands

```bash
npm run check:all   # ruff, pyright, prettier, eslint, tsc, pytest, vitest
npm run e2e         # Playwright browser integration tests (synthetic fixture)
npm run verify      # check:all + e2e
```

## Architecture

- `backend/acquisition/` — headband discovery, session lifecycle, OpenMuse/Bleak worker, optional LibMuse bridge, and runtime readiness (`/api/runtime`, `/api/devices/scan`, `/api/sessions`, `/api/runs`).
- `backend/capture/` — opt-in local EEG recording, editable point/range markers, sparse indexing, and streaming CSV exports (`/api/captures`).
- `backend/analysis/` — offline observation review and spectral summaries (`/api/captures/{id}/reviews`).
- `backend/validation/` — service soak (`n10.py`), Xcode readiness checks, and isolated CLI experiment launcher (`experiments.py`).
- `frontend/` — React + TypeScript dashboard (`DevicePanel`, `EegPanel`, `CapturePanel`, `RuntimeStatus`, `ConnectionLogs`).
- `native/macos/` — optional Swift `MuseBridge` helper for LibMuse investigations.
- `experiments/` — isolated upstream CLI experiments (`experiments/openmuse-reconnect/`).

## Vendor SDK archives (off-repo share)

Original Muse SDK archives (7.0.13 through 8.0.9), PDFs, installers, and demo recordings are archived on the homelab public share rather than duplicated inside this repository:

- SMB share: `\\HOM-LAB-HVH-01\public\apps\muse-sdk\downloads`
- Controller Mac mount: `/Users/joshc/HomelabSMB/hvh-01-public/apps/muse-sdk/downloads`
- Source Drive URL & SHA-256 provenance: [RESOURCE-INDEX.md](RESOURCE-INDEX.md), [docs/download-manifest.json](docs/download-manifest.json), and [docs/PDF-ORIGINALS.md](docs/PDF-ORIGINALS.md).

## Guides and research

- [Recommended acquisition path](docs/bluetooth/recommendation.md) · [Bluetooth investigations](docs/bluetooth/README.md) · [Validation scenarios](docs/testing/scenarios/README.md)
- [Recording and markers](docs/ACTIVITY-CAPTURE.md) · [Observation review](docs/observations/README.md) · [Bedroom BCI study](docs/studies/bedroom-bci/README.md)
- [Optional reconnect experiment](experiments/openmuse-reconnect/README.md) · [Capability proposals](proposal.markdown) · [Community index](docs/COMMUNITY.md)
