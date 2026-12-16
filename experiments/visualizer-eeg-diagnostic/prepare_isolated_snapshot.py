"""Prepare an isolated, private diagnostic capture snapshot for DOE-96.

Copies raw sample streams for up to two stopped recordings from a local
source data directory into `.artifacts/doe-96-diag/data/`, rewrites DB metadata
into generic non-personal diagnostic capture IDs (canonical generic hex IDs),
drops all personal markers/titles/notes, and writes a non-personal manifest.

Run before starting diag_server.py:
    uv run python experiments/visualizer-eeg-diagnostic/prepare_isolated_snapshot.py
"""

from __future__ import annotations

import argparse
import json
import shutil
import sqlite3
import sys
from contextlib import closing
from datetime import UTC, datetime, timedelta
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from backend.capture.models import Capture  # noqa: E402
from backend.capture.samples import read_samples  # noqa: E402
from backend.capture.store import CaptureStore  # noqa: E402

DEFAULT_SOURCE_ROOT = Path("/Users/joshc/develop/museboard")
DEFAULT_TARGET_DIR = Path(".artifacts/doe-96-diag")
# Review endpoints validate capture paths as 32 hex characters. Generic IDs must
# preserve that public contract; invalid aliases produce unrelated HTTP 409s.
MIN_CAPTURE_DURATION_SEC = 1.5
PREFERRED_MIN_DURATION_SEC = 8.0
PREFERRED_MAX_DURATION_SEC = 120.0
SAFE_ALIASES = (
    ("cap_A", "0000000000000000000000000000000a", "diag-run-a"),
    ("cap_B", "0000000000000000000000000000000b", "diag-run-b"),
)


def _resolve_source_paths(source_root: Path) -> tuple[Path, Path]:
    db_candidates = (
        source_root / "data" / "museboard.sqlite",
        source_root / "data" / "museboard.db",
        source_root / "museboard.sqlite",
        source_root / "museboard.db",
    )
    rec_candidates = (
        source_root / "recordings",
        source_root / "data" / "recordings",
    )
    source_db = next((p for p in db_candidates if p.exists()), db_candidates[0])
    source_recordings = next(
        (p for p in rec_candidates if p.exists()), rec_candidates[0]
    )
    return source_db, source_recordings


def prepare_snapshot(
    source_root: Path,
    target_dir: Path,
    *,
    min_samples: int = 256,
) -> dict[str, object]:
    source_db, source_recordings = _resolve_source_paths(source_root)
    if not source_db.exists():
        raise FileNotFoundError(f"Source database not found under: {source_root}")
    if not source_recordings.exists():
        raise FileNotFoundError(
            f"Source recordings directory not found under: {source_root}"
        )

    candidates = _find_stopped_candidates(
        source_db, source_recordings, min_samples=min_samples
    )
    if len(candidates) < 1:
        raise RuntimeError(
            f"Need a stopped recording with >= {min_samples} samples "
            f"under {source_root}"
        )

    target_data = target_dir / "data"
    target_recordings = target_data / "recordings"
    if target_data.exists():
        shutil.rmtree(target_data)
    target_recordings.mkdir(parents=True, exist_ok=True)
    target_db = target_data / "museboard.sqlite"
    target_store = CaptureStore(target_db)

    manifest_captures: dict[str, dict[str, object]] = {}
    selected = candidates[:2]
    if len(selected) == 1:
        selected = [selected[0], selected[0]]

    for (alias, safe_id, safe_run_id), candidate in zip(
        SAFE_ALIASES, selected, strict=True
    ):
        dest_dir = target_recordings / safe_id
        dest_dir.mkdir(parents=True, exist_ok=True)
        shutil.copy2(candidate["samples_path"], dest_dir / "samples.ndjson")

        duration_sec = float(candidate["duration_sec"])
        sample_count = int(candidate["sample_count"])
        started_at = datetime(2026, 1, 1, 0, 0, 0, tzinfo=UTC)
        ended_at = started_at + timedelta(seconds=duration_sec)
        sanitized = Capture(
            schema_version=1,
            id=safe_id,
            run_id=safe_run_id,
            mode="continuous",
            sdk_version=str(candidate["sdk_version"] or "0.1.8"),
            transport=candidate["transport"],
            transport_version=candidate["transport_version"],
            source_hash=str(candidate["source_hash"] or "diag-snapshot"),
            started_at=started_at,
            ended_at=ended_at,
            status="stopped",
            elapsed_seconds=duration_sec,
            sample_count=sample_count,
            message=None,
        )
        target_store.save(sanitized)
        _rebuild_sample_blocks(target_store, safe_id, dest_dir / "samples.ndjson")

        eof_end = round(min(duration_sec, max(3.5, min(6.0, duration_sec * 0.85))), 2)
        manifest_captures[alias] = {
            "capture_id": safe_id,
            "run_id": safe_run_id,
            "duration_sec": round(duration_sec, 3),
            "sample_count": sample_count,
            "suggested_eof_window": [0.0, eof_end],
        }

    manifest: dict[str, object] = {
        "schema_version": 1,
        "isolated_root": str(target_dir.resolve()),
        "db_path": str(target_db.resolve()),
        "captures": manifest_captures,
    }
    target_dir.mkdir(parents=True, exist_ok=True)
    manifest_path = target_dir / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    return manifest


def _find_stopped_candidates(
    source_db: Path, source_recordings: Path, *, min_samples: int
) -> list[dict[str, object]]:
    uri = f"file:{source_db.resolve()}?mode=ro"
    with closing(sqlite3.connect(uri, uri=True)) as conn:
        rows = conn.execute("SELECT metadata FROM captures").fetchall()

    preselected: list[dict[str, object]] = []
    for (raw_json,) in rows:
        meta = json.loads(raw_json)
        if meta.get("status") != "stopped":
            continue
        cap_id = meta.get("id")
        if not isinstance(cap_id, str) or not cap_id:
            continue
        samples_path = source_recordings / cap_id / "samples.ndjson"
        if not samples_path.exists():
            continue
        sample_count = int(meta.get("sample_count") or 0)
        elapsed_sec = float(meta.get("elapsed_seconds") or 0.0)
        if sample_count < min_samples or elapsed_sec < MIN_CAPTURE_DURATION_SEC:
            continue
        preselected.append(
            {
                "samples_path": samples_path,
                "duration_sec": elapsed_sec,
                "sample_count": sample_count,
                "sdk_version": meta.get("sdk_version"),
                "transport": meta.get("transport"),
                "transport_version": meta.get("transport_version"),
                "source_hash": meta.get("source_hash"),
            }
        )

    # Prefer distinct recordings in the bounded duration band for responsive runs.
    preselected.sort(
        key=lambda item: (
            1
            if PREFERRED_MIN_DURATION_SEC
            <= float(item["duration_sec"])
            <= PREFERRED_MAX_DURATION_SEC
            else 0,
            int(item["sample_count"]),
        ),
        reverse=True,
    )

    candidates: list[dict[str, object]] = []
    for item in preselected:
        if len(candidates) >= len(SAFE_ALIASES):
            break
        if _has_minimum_samples(Path(str(item["samples_path"])), min_samples):
            candidates.append(item)
    return candidates


def _has_minimum_samples(samples_path: Path, minimum: int) -> bool:
    """Check a bounded prefix for parseable records without exposing values."""
    for count, _ in enumerate(read_samples(samples_path, allow_partial=False), start=1):
        if count >= minimum:
            return True
    return False


def _rebuild_sample_blocks(
    store: CaptureStore, capture_id: str, samples_path: Path, block_rows: int = 128
) -> None:
    block_start_offset: int | None = None
    block_start_sec = 0.0
    block_end_sec = 0.0
    in_block = 0
    for offset, row in read_samples(samples_path, allow_partial=False):
        if block_start_offset is None:
            block_start_offset = offset
            block_start_sec = float(row.elapsed_seconds)
        block_end_sec = float(row.elapsed_seconds)
        in_block += 1
        if in_block >= block_rows:
            store.add_block(
                capture_id, block_start_offset, block_start_sec, block_end_sec
            )
            block_start_offset = None
            in_block = 0
    if block_start_offset is not None:
        store.add_block(capture_id, block_start_offset, block_start_sec, block_end_sec)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--source-root",
        type=Path,
        default=DEFAULT_SOURCE_ROOT,
        help="Read-only source root containing data/museboard.sqlite and recordings/",
    )
    parser.add_argument(
        "--target-dir",
        type=Path,
        default=DEFAULT_TARGET_DIR,
        help="Isolated output dir (should stay gitignored under .artifacts/)",
    )
    parser.add_argument("--min-samples", type=int, default=256)
    args = parser.parse_args()
    manifest = prepare_snapshot(
        args.source_root, args.target_dir, min_samples=args.min_samples
    )
    print(json.dumps(manifest, indent=2))


if __name__ == "__main__":
    main()
