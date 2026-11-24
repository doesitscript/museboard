"""The real Mac acceptance command cannot infer hardware passes from unit tests."""

import json
from pathlib import Path

from backend.labs.acceptance import collect, main

ROOT = Path(__file__).resolve().parents[3]


def test_acceptance_retains_all_cases_and_reports_missing_live_evidence(tmp_path):
    report = collect(ROOT, tmp_path)
    assert report is not None
    assert report["passed"] is False
    assert len(report["cases"]) == 5
    assert report["required_obligations"] == 55
    stored = json.loads(Path(report["artifact_path"]).read_text())
    assert stored["passed"] is False
    assert stored["headband_model"] == "MS-03"
    assert stored["native_tests_executed"] is False


def test_native_acceptance_command_is_nonzero_until_actual_dependencies_work(tmp_path):
    assert main(root=ROOT, artifact_root=tmp_path) == 1
