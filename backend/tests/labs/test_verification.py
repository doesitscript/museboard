"""A partially tested matrix must never look like a passing Mac delivery."""

from dataclasses import replace
from pathlib import Path

import pytest

from backend.labs.catalog import load_catalog
from backend.labs.verification import Evidence, summarize


@pytest.fixture
def cases():
    return load_catalog(Path(__file__).resolve().parents[3])


def evidence_for(cases):
    return [
        Evidence(case.id, test_id, "passed", "actual-test-result")
        for case in cases
        for test_id in case.required_test_ids
    ]


def test_complete_case_matrix_requires_all_evidence(cases):
    assert summarize(cases, evidence_for(cases)).passed is True


def test_empty_matrix_cannot_pass(cases):
    assert summarize(cases, []).passed is False


@pytest.mark.parametrize("status", ["failed", "blocked", "cancelled", "skipped"])
def test_one_nonpassing_obligation_fails_whole_matrix(cases, status):
    rows = evidence_for(cases)
    rows[0] = Evidence(rows[0].case_id, rows[0].test_id, status, "result")
    assert summarize(cases, rows).passed is False


def test_missing_duplicate_or_unknown_obligations_fail(cases):
    rows = evidence_for(cases)
    assert summarize(cases, rows[:-1]).passed is False
    assert summarize(cases, [*rows, rows[0]]).passed is False
    assert (
        summarize(cases, [*rows, Evidence("unknown", "T01", "passed", "x")]).passed
        is False
    )


def test_passing_label_without_evidence_cannot_pass(cases):
    rows = evidence_for(cases)
    rows[0] = Evidence(rows[0].case_id, rows[0].test_id, "passed", "")
    assert summarize(cases, rows).passed is False


def test_case_versions_cannot_be_swapped_between_valid_ids(cases):
    original = cases.copy()
    cases[0] = replace(cases[0], sdk_version=original[1].sdk_version)
    cases[1] = replace(cases[1], sdk_version=original[0].sdk_version)
    rows = [
        Evidence(case.id, test_id, "passed", "fixture proof")
        for case in cases
        for test_id in case.required_test_ids
    ]
    assert not summarize(cases, rows).passed
