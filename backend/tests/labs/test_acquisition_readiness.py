from pathlib import Path

import pytest

from backend.labs.catalog import load_catalog
from backend.labs.platforms.base import HostInfo
from backend.labs.runtime import acquisition_preflight

ROOT = Path(__file__).resolve().parents[3]


@pytest.mark.parametrize("version", ["7.1.1", "7.2.2", "8.0.0", "8.0.5"])
def test_ms03_acquisition_requires_the_release_that_added_athena_support(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, version: str
) -> None:
    case = next(case for case in load_catalog(ROOT) if case.sdk_version == version)
    archive = tmp_path / case.archive_path
    archive.parent.mkdir(parents=True)
    archive.touch()
    monkeypatch.setenv("MUSEBOARD_SDK_ROOT", str(tmp_path))
    host = HostInfo("Darwin", "x86_64", "12.7.6", headband_model="MS-03")
    readiness = acquisition_preflight(case, root=ROOT, host=host, compiler_ready=True)
    if version.startswith("7."):
        assert readiness.status == "blocked"
        assert any(
            "MS-03" in reason and "8.0.0" in reason for reason in readiness.reasons
        )
    else:
        assert readiness.status == "ready"
