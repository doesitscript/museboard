from datetime import UTC, datetime
from pathlib import Path

from backend.acquisition.store import Run, RunStore


def test_run_survives_reopening_the_store(tmp_path: Path) -> None:
    path = tmp_path / "isolated.sqlite"
    run = Run(
        id="run-id",
        case_id="macos-8.0.9",
        sdk_version="8.0.9",
        status="passed",
        packet_count=4,
        started_at=datetime.now(UTC),
        ended_at=datetime.now(UTC),
        source_hash="abc",
        artifact_path=".artifacts/labs/run-id",
    )
    RunStore(path).save(run)
    assert RunStore(path).get(run.id) == run


def test_late_running_snapshot_cannot_overwrite_terminal_run(tmp_path: Path) -> None:
    store = RunStore(tmp_path / "terminal.sqlite")
    running = Run(
        id="r",
        case_id="macos-8.0.9",
        sdk_version="8.0.9",
        status="running",
        started_at=datetime.now(UTC),
        source_hash="a",
    )
    finished = running.model_copy(
        update={"status": "passed", "ended_at": datetime.now(UTC)}
    )
    store.save(finished)
    store.save(running)
    assert store.get("r") == finished
