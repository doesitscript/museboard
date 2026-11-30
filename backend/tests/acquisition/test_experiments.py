"""No hardware: verify isolated profiles, source integrity and the shared lease.

Related capability/source: experiments/openmuse-reconnect/README.md (PR25).
TODO N18: separately validate physical reconnect.
These tests intentionally mock execution.
"""

import json

import pytest

from backend.acquisition.platforms.hardware_lease import hardware_lease
from backend.acquisition.protocol import ProtocolError
from backend.validation import experiments


def test_baseline_is_default_and_never_sets_the_dashboard_transport(
    tmp_path, monkeypatch
):
    monkeypatch.setattr(experiments, "openmuse_available", lambda: True)
    monkeypatch.setenv("PYTHONPATH", "/unreviewed")
    plan = experiments.prepare_launch(
        tmp_path, "baseline", ["stream", "--help"], allow_hardware=False
    )
    assert "PYTHONPATH" not in plan.environment
    assert not plan.needs_lease
    assert plan.directory == tmp_path / ".work/experiments/baseline"
    assert "backend.acquisition.openmuse_worker" not in plan.command
    with pytest.raises(ProtocolError, match="allow-hardware"):
        experiments.prepare_launch(tmp_path, "baseline", ["find"], allow_hardware=False)
    with pytest.raises(ProtocolError, match="Unknown"):
        experiments.prepare_launch(
            tmp_path, "unreviewed", ["--help"], allow_hardware=False
        )


def test_reviewed_experimental_source_rejects_extra_or_modified_code(
    tmp_path, monkeypatch
):
    monkeypatch.setattr(experiments, "openmuse_available", lambda: True)
    monkeypatch.setattr(experiments, "commit_at", lambda _: "reviewed")
    source = tmp_path / ".work/diagnostics/OpenMuse-reconnect"
    (source / "OpenMuse").mkdir(parents=True)
    (source / "OpenMuse/cli.py").write_text("# reviewed fixture\n")
    (source / "pyproject.toml").write_text("# reviewed fixture\n")
    manifest = tmp_path / "experiments/openmuse-reconnect/source-manifest.json"
    manifest.parent.mkdir(parents=True)
    files = experiments.source_hashes(source)
    manifest.write_text(json.dumps({"commit": "reviewed", "files": files}))
    plan = experiments.prepare_launch(
        tmp_path, "reconnect", ["stream", "--help"], allow_hardware=False
    )
    assert plan.environment["PYTHONPATH"] == str(source)
    (source / "OpenMuse/extra.py").write_text("# unreviewed\n")
    with pytest.raises(ProtocolError, match="fingerprint"):
        experiments.prepare_launch(
            tmp_path, "reconnect", ["--help"], allow_hardware=False
        )
    (source / "OpenMuse/extra.py").unlink()
    (source / "OpenMuse/cli.py").write_text("# changed\n")
    with pytest.raises(ProtocolError, match="fingerprint"):
        experiments.prepare_launch(
            tmp_path, "reconnect", ["--help"], allow_hardware=False
        )


def test_launcher_honors_the_same_lease_as_the_dashboard(tmp_path, monkeypatch):
    monkeypatch.setattr(experiments, "openmuse_available", lambda: True)
    monkeypatch.chdir(tmp_path)
    plan = experiments.prepare_launch(
        tmp_path, "baseline", ["find"], allow_hardware=True
    )
    lock = tmp_path / ".work/native-hardware.lock"
    called = []
    monkeypatch.setattr(experiments.os, "execve", lambda *args: called.append(args))
    with hardware_lease(lock), pytest.raises(ProtocolError, match="Another process"):
        experiments.execute(plan, lock)
    assert called == []
    experiments.execute(plan, lock)
    assert len(called) == 1
    with hardware_lease(lock):
        pass
