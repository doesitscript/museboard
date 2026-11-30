from pathlib import Path

import pytest

from backend.acquisition.models import ATHENA_SDK_TARGETS, configured_sdk_target
from backend.acquisition.platforms.base import HostInfo
from backend.acquisition.runtime import libmuse_readiness

ROOT = Path(__file__).resolve().parents[3]


@pytest.mark.parametrize(
    ("version", "macos", "expected"),
    [
        ("8.0.5", "12.7.6", "ready"),
        ("8.0.9", "12.7.6", "blocked"),
        ("8.0.9", "13.5", "ready"),
    ],
)
def test_libmuse_readiness_enforces_macos_floor_for_athena_sdks(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
    version: str,
    macos: str,
    expected: str,
) -> None:
    target = ATHENA_SDK_TARGETS[version]
    archive = tmp_path / target.archive_path
    archive.parent.mkdir(parents=True)
    archive.touch()
    monkeypatch.setenv("MUSEBOARD_SDK_ROOT", str(tmp_path))
    host = HostInfo("Darwin", "x86_64", macos, headband_model="MS-03")
    readiness = libmuse_readiness(target, root=ROOT, host=host, compiler_ready=True)
    assert readiness.status == expected


def test_configured_sdk_target_rejects_unsupported_legacy_versions() -> None:
    with pytest.raises(ValueError, match="Unsupported MUSEBOARD_SDK_VERSION"):
        configured_sdk_target("7.1.1")
