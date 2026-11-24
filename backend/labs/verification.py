"""Strict acceptance evidence for the reviewed SDK matrix."""

from dataclasses import dataclass

from backend.labs.catalog import REQUIRED_TEST_IDS, VENDOR_FLOORS
from backend.labs.models import LabCase


@dataclass(frozen=True)
class Evidence:
    """Result for one requirement on one version."""

    case_id: str
    test_id: str
    status: str
    proof: str


@dataclass(frozen=True)
class VerificationReport:
    """An aggregate cannot replace missing native evidence with mock passes."""

    passed: bool
    problems: tuple[str, ...]


def summarize(cases: list[LabCase], rows: list[Evidence]) -> VerificationReport:
    """Reject missing, duplicate, unproved or nonpassing required results."""
    expected = {
        (case.id, test_id) for case in cases for test_id in case.required_test_ids
    }
    problems = []
    if {case.sdk_version for case in cases} != set(VENDOR_FLOORS):
        problems.append("The five reviewed SDK cases are required")
    required_ids = {f"macos-{version}" for version in VENDOR_FLOORS}
    if {case.id for case in cases} != required_ids or len(cases) != len(required_ids):
        problems.append("The reviewed case IDs are required exactly once")
    if any(set(case.required_test_ids) != set(REQUIRED_TEST_IDS) for case in cases):
        problems.append("All reviewed test obligations must remain required")
    if any(case.id != f"macos-{case.sdk_version}" for case in cases):
        problems.append("Case ID and SDK version must agree")
    observed = set()
    for row in rows:
        key = (row.case_id, row.test_id)
        if key not in expected or key in observed:
            problems.append(f"Unknown or duplicate obligation: {key}")
        observed.add(key)
        if row.status != "passed" or not row.proof.strip():
            problems.append(f"Unproved or nonpassing obligation: {key} ({row.status})")
    for key in sorted(expected - observed):
        problems.append(f"Missing obligation: {key}")
    return VerificationReport(not problems, tuple(problems))
