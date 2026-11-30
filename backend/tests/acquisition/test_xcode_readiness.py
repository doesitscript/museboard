"""Partial Xcode readiness must not imply every verified component is unusable."""

import subprocess

import pytest

from backend.validation.xcode_readiness import assess, probe


def test_signed_components_are_reported_separately_from_broken_ide():
    result = assess(
        bundle_signature_ok=False,
        components_ok=True,
        manifest_exists=False,
        resolver_exists=False,
        lookup_ok=False,
    )
    assert not result["full_ide_verified"]
    assert result["cli_components_verified"]
    assert not result["scoped_tool_lookup_ready"]
    assert result["missing_resources"] == ["CodeResources", "libxcrun.dylib"]


def test_existing_resolver_does_not_hide_license_lookup_failure():
    result = assess(
        bundle_signature_ok=True,
        components_ok=True,
        manifest_exists=True,
        resolver_exists=True,
        lookup_ok=False,
    )
    assert result["full_ide_verified"]
    assert not result["scoped_tool_lookup_ready"]
    assert result["missing_resources"] == []


def test_failed_component_signature_cannot_be_treated_as_usable():
    result = assess(
        bundle_signature_ok=False,
        components_ok=False,
        manifest_exists=True,
        resolver_exists=True,
        lookup_ok=True,
    )
    assert not result["cli_components_verified"]
    assert not result["scoped_tool_lookup_ready"]


@pytest.mark.parametrize(
    ("error", "code", "message"),
    [
        (FileNotFoundError(), -1, "Tool could not be started."),
        (
            subprocess.TimeoutExpired("fixture", 30),
            -2,
            "Probe timed out; readiness is unverified.",
        ),
    ],
)
def test_unavailable_tools_and_incomplete_probes_are_distinct(
    monkeypatch, error, code, message
):
    def fail(*_args, **_kwargs):
        raise error

    monkeypatch.setattr(subprocess, "run", fail)
    result = probe("fixture")
    assert result.exit_code == code
    assert result.stderr == message
