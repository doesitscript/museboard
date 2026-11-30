"""Durable metadata location and non-destructive legacy database migration."""

import sqlite3
from contextlib import closing

from backend.acquisition.database import default_database


def test_legacy_database_is_copied_once_without_losing_or_overwriting_metadata(
    tmp_path,
):
    legacy = tmp_path / ".work/museboard.sqlite"
    legacy.parent.mkdir()
    with closing(sqlite3.connect(legacy)) as source, source:
        source.execute("CREATE TABLE markers (id TEXT PRIMARY KEY, label TEXT)")
        source.execute(
            "INSERT INTO markers VALUES (?, ?)", ("synthetic", "retained marker")
        )
    target = default_database(tmp_path)
    assert target == tmp_path / "data/museboard.sqlite"
    assert legacy.is_file()
    with closing(sqlite3.connect(target)) as saved, saved:
        assert (
            saved.execute("SELECT label FROM markers").fetchone()[0]
            == "retained marker"
        )
        saved.execute("INSERT INTO markers VALUES (?, ?)", ("new", "new marker"))
    assert default_database(tmp_path) == target
    with closing(sqlite3.connect(target)) as saved:
        assert saved.execute("SELECT COUNT(*) FROM markers").fetchone()[0] == 2


def test_new_project_uses_durable_path_without_creating_a_fake_recording(tmp_path):
    assert default_database(tmp_path) == tmp_path / "data/museboard.sqlite"
    assert not (tmp_path / "recordings").exists()
