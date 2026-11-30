# MuseBoard backend

Local loopback-only FastAPI service (`backend/main.py`) organized by product capability:

- `backend/acquisition/` — headband discovery, session ownership, OpenMuse/Bleak default worker, optional LibMuse Swift worker bridge, and SQLite run metadata (`data/museboard.sqlite`).
- `backend/capture/` — opt-in local EEG recording, editable point/range markers, sparse indexing, and streaming CSV exports (`recordings/`).
- `backend/analysis/` — offline observation review, spectral summaries, and immutable review reports.
- `backend/validation/` — opt-in service soak (`n10.py`), Xcode readiness checks, and isolated CLI experiment launcher (`experiments.py`).

Dependencies are managed in the repository root (`pyproject.toml` / `uv.lock`).
See [process](../docs/PROCESS.md) and [tech stack](../docs/TECH_STACK.md).
