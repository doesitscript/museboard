"""Short SQLite metadata transactions; never stores EEG values.

Capability: activity capture. First-party SQLite capture/marker metadata store;
signal samples belong to writer.py/files, not this table layer.
Related: models.py and manager.py; preserve existing metadata during refactors.
Run/source/replacement map: docs/CAPABILITY-MAP.md#activity-capture.
"""

from __future__ import annotations

import sqlite3
from contextlib import closing
from pathlib import Path

from backend.capture.models import Capture, Marker


class CaptureStore:
    def __init__(self, database: Path):
        self.database = database
        database.parent.mkdir(parents=True, exist_ok=True)
        with closing(sqlite3.connect(database)) as connection, connection:
            connection.execute(
                "CREATE TABLE IF NOT EXISTS captures (id TEXT PRIMARY KEY, "
                "metadata TEXT NOT NULL) "
            )
            connection.execute(
                "CREATE TABLE IF NOT EXISTS markers (id TEXT PRIMARY KEY, "
                "capture_id TEXT NOT NULL, metadata TEXT NOT NULL) "
            )
            connection.execute(
                "CREATE TABLE IF NOT EXISTS sample_blocks (capture_id TEXT NOT "
                "NULL, byte_offset INTEGER NOT NULL, start_seconds REAL NOT NULL, "
                "end_seconds REAL NOT NULL, PRIMARY KEY(capture_id, byte_offset)) "
            )

            connection.execute(
                "CREATE INDEX IF NOT EXISTS markers_capture ON markers(capture_id)"
            )
            connection.execute(
                "CREATE INDEX IF NOT EXISTS blocks_time "
                "ON sample_blocks(capture_id, end_seconds)"
            )
            connection.execute(
                "CREATE INDEX IF NOT EXISTS blocks_start "
                "ON sample_blocks(capture_id, start_seconds, byte_offset)"
            )

    def save(self, capture: Capture) -> None:
        with closing(sqlite3.connect(self.database)) as connection, connection:
            connection.execute(
                (
                    "INSERT INTO captures VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET "
                    "metadata=excluded.metadata "
                ),
                (capture.id, capture.model_dump_json()),
            )

    def list(self) -> list[Capture]:
        with closing(sqlite3.connect(self.database)) as connection:
            rows = connection.execute(
                "SELECT metadata FROM captures ORDER BY rowid DESC"
            ).fetchall()
        return [Capture.model_validate_json(row[0]) for row in rows]

    def get(self, capture_id: str) -> Capture | None:
        with closing(sqlite3.connect(self.database)) as connection:
            row = connection.execute(
                "SELECT metadata FROM captures WHERE id=?", (capture_id,)
            ).fetchone()
        return Capture.model_validate_json(row[0]) if row else None

    def markers(self, capture_id: str) -> list[Marker]:
        with closing(sqlite3.connect(self.database)) as connection:
            rows = connection.execute(
                "SELECT metadata FROM markers WHERE capture_id=? ORDER BY rowid",
                (capture_id,),
            ).fetchall()
        return [Marker.model_validate_json(row[0]) for row in rows]

    def save_marker(self, marker: Marker) -> None:
        self.save_markers([marker])

    def save_markers(self, markers: list[Marker]) -> None:
        """Keep paired range labels/revisions in one SQLite transaction."""
        with closing(sqlite3.connect(self.database)) as connection, connection:
            connection.executemany(
                (
                    "INSERT INTO markers VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE "
                    "SET metadata=excluded.metadata "
                ),
                [
                    (marker.id, marker.capture_id, marker.model_dump_json())
                    for marker in markers
                ],
            )

    def add_block(self, capture_id: str, offset: int, start: float, end: float) -> None:
        with closing(sqlite3.connect(self.database)) as connection, connection:
            connection.execute(
                "INSERT OR REPLACE INTO sample_blocks VALUES (?, ?, ?, ?)",
                (capture_id, offset, start, end),
            )

    def first_block(self, capture_id: str, start: float, end: float) -> int | None:
        with closing(sqlite3.connect(self.database)) as connection:
            row = connection.execute(
                (
                    "SELECT byte_offset FROM sample_blocks WHERE capture_id=? AND "
                    "end_seconds>=? AND start_seconds<=? ORDER BY byte_offset LIMIT 1 "
                ),
                (capture_id, start, end),
            ).fetchone()
        return row[0] if row else None

    def clear_blocks(self, capture_id: str) -> None:
        with closing(sqlite3.connect(self.database)) as connection, connection:
            connection.execute(
                "DELETE FROM sample_blocks WHERE capture_id=?", (capture_id,)
            )

    def block_before(self, capture_id: str, start: float) -> int:
        """Seek near a bookmark, including an active writer's unindexed tail."""
        with closing(sqlite3.connect(self.database)) as connection:
            row = connection.execute(
                "SELECT byte_offset FROM sample_blocks WHERE capture_id=? AND "
                "start_seconds<=? ORDER BY start_seconds DESC, byte_offset DESC "
                "LIMIT 1",
                (capture_id, start),
            ).fetchone()
        return row[0] if row else 0
