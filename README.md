# MuseBoard

Local EEG acquisition, opt-in recording with editable point/range markers, and offline observation review for Muse S Athena (`MS-03`).

[Development foundation](docs/FOUNDATION-IMPORT.md) · [Agent instructions](AGENTS.md) · [Setup and checks](docs/PROCESS.md) · [Capability/source map](docs/CAPABILITY-MAP.md) · [Resource index](RESOURCE-INDEX.md)

## Quick start

Start with `nvm use`, `uv sync --locked`, `npm ci`, and `npm run dev`; open <http://127.0.0.1:5173>.

- **Default acquisition:** pinned **OpenMuse 0.1.8 + Bleak 3.1.0** (`MUSEBOARD_TRANSPORT=openmuse`). Requires neither Xcode nor vendor SDK archives.
- **Optional native LibMuse bridge:** set `MUSEBOARD_TRANSPORT=libmuse` and `MUSEBOARD_SDK_ROOT` pointing to the homelab share's `downloads/` folder (supports `8.0.5` on macOS 12.3+ and `8.0.9` on macOS 13.5+ via `MUSEBOARD_SDK_VERSION`). See [native/macos/README.md](native/macos/README.md) and [docs/LABS.md](docs/LABS.md).
- **Local storage:** SQLite metadata lives in ignored `data/museboard.sqlite`; raw recordings and offline review reports live in ignored `recordings/`.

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
