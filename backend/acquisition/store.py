"""SQLite persistence for local run summaries."""

import os
import sqlite3
from contextlib import closing, suppress
from datetime import datetime
from pathlib import Path
from typing import Literal

from pydantic import BaseModel, ConfigDict

RunStatus = Literal["queued", "running", "passed", "failed", "blocked", "cancelled"]
RunKind = Literal["session", "build"]


class Run(BaseModel):
    """Metadata for one acquisition session (retaining legacy fields for DB compat)."""

    model_config = ConfigDict(frozen=True)

    id: str
    sdk_version: str
    case_id: str | None = None
    kind: RunKind = "session"
    status: RunStatus
    packet_count: int = 0
    started_at: datetime
    ended_at: datetime | None = None
    message: str | None = None
    source_hash: str
    patch_hash: str | None = None
    artifact_path: str | None = None
    transport: str | None = None
    transport_version: str | None = None


class RunStore:
    """Keep each SQLite transaction short and safe to use across threads."""

    def __init__(self, path: Path) -> None:
        self.path = path
        path.parent.mkdir(parents=True, exist_ok=True)
        with suppress(FileExistsError):
            descriptor = os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
            os.close(descriptor)
        with closing(sqlite3.connect(self.path)) as connection, connection:
            connection.execute(
                """CREATE TABLE IF NOT EXISTS runs (
                   id TEXT PRIMARY KEY, started_at TEXT NOT NULL, metadata TEXT NOT NULL
                )"""
            )

    def save(self, run: Run) -> None:
        with closing(sqlite3.connect(self.path)) as connection, connection:
            connection.execute(
                """INSERT INTO runs (id, started_at, metadata) VALUES (?, ?, ?)
                   ON CONFLICT(id) DO UPDATE SET metadata = excluded.metadata
                   WHERE json_extract(runs.metadata, '$.ended_at') IS NULL""",
                (run.id, run.started_at.isoformat(), run.model_dump_json()),
            )

    def get(self, run_id: str) -> Run | None:
        with closing(sqlite3.connect(self.path)) as connection:
            row = connection.execute(
                "SELECT metadata FROM runs WHERE id = ?", (run_id,)
            ).fetchone()
        return Run.model_validate_json(row[0]) if row is not None else None

    def list(self) -> list[Run]:
        with closing(sqlite3.connect(self.path)) as connection:
            rows = connection.execute(
                "SELECT metadata FROM runs ORDER BY started_at DESC, id DESC"
            ).fetchall()
        return [Run.model_validate_json(row[0]) for row in rows]
