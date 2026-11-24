"""Fresh native acceptance, explicitly separate from portable fixture tests."""

import json
import sys
from datetime import UTC, datetime
from pathlib import Path
from typing import TypedDict
from uuid import uuid4

from backend.labs.catalog import load_catalog
from backend.labs.platforms.macos import preflight
from backend.labs.verification import Evidence, summarize


class CaseReport(TypedDict):
    id: str
    sdk_version: str
    preflight: str
    reasons: list[str]


class AcceptanceReport(TypedDict):
    passed: bool
    generated_at: str
    headband_model: str
    native_tests_executed: bool
    cases: list[CaseReport]
    required_obligations: int
    artifact_path: str
    problems: list[str]


def collect(root: Path, artifact_root: Path) -> AcceptanceReport:
    """Keep every required native obligation visible until its runner exists."""
    cases = load_catalog(root)
    output = artifact_root / uuid4().hex / "report.json"
    output.parent.mkdir(parents=True, exist_ok=True)
    reports: list[CaseReport] = []
    evidence: list[Evidence] = []
    for case in cases:
        observed = preflight(case, headband_model="MS-03")
        reports.append(
            CaseReport(
                id=case.id,
                sdk_version=case.sdk_version,
                preflight=observed.status,
                reasons=list(observed.reasons),
            )
        )
        evidence.append(
            Evidence(
                case.id,
                "T02",
                "passed" if observed.status == "ready" else "blocked",
                str(output),
            )
        )
        # FIXME: On a full-Xcode/compatible Mac, implement the native Swift runner,
        # original sample XCTest/UI overlays and MS-03 firmware/device tests from
        # PLAN tasks 1/3/6. Collect fresh command/source hashes and .xcresult data
        # for every remaining obligation. Never fill these from simulated tests.
        for test_id in case.required_test_ids:
            if test_id != "T02":
                evidence.append(Evidence(case.id, test_id, "not_run", ""))
    combined = summarize(cases, evidence)
    report = AcceptanceReport(
        passed=combined.passed,
        generated_at=datetime.now(UTC).isoformat(),
        headband_model="MS-03",
        native_tests_executed=False,
        cases=reports,
        required_obligations=sum(len(case.required_test_ids) for case in cases),
        artifact_path=str(output),
        problems=list(combined.problems),
    )
    output.write_text(json.dumps(report, indent=2) + "\n")
    return report


def main(*, root: Path | None = None, artifact_root: Path | None = None) -> int:
    """A blocked/missing real native test must keep this command nonzero."""
    project = root or Path(__file__).resolve().parents[2]
    report = collect(
        project, artifact_root or project / ".artifacts/labs/mac-acceptance"
    )
    sys.stdout.write(json.dumps(report, indent=2) + "\n")
    return 0 if report["passed"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
