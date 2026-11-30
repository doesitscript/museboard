"""Durable application metadata, preserving the earlier lab database on upgrade.

Capability: activity capture. First-party path/upgrade policy shared by run and
capture metadata; related stores are labs/store.py and capture/store.py.
Preserve backups and file compatibility: docs/CAPABILITY-MAP.md#activity-capture.
"""

import os
import sqlite3
from contextlib import closing, suppress
from pathlib import Path
from tempfile import NamedTemporaryFile


def default_database(root: Path) -> Path:
    destination = root / "data/museboard.sqlite"
    legacy = root / ".work/museboard.sqlite"
    if destination.exists() or not legacy.is_file():
        return destination
    destination.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    with NamedTemporaryFile(dir=destination.parent, suffix=".sqlite") as temporary:
        with (
            closing(sqlite3.connect(legacy)) as source,
            closing(sqlite3.connect(temporary.name)) as target,
        ):
            source.backup(target)
        with suppress(FileExistsError):
            # Publish only a complete snapshot; never overwrite a newer database
            # if another application process created it during the backup.
            os.link(temporary.name, destination)
    return destination
