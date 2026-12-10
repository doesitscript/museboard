"""Visible TODO contracts: skipped obligations are not hardware validation passes."""

import pytest

TODO_DOC = "docs/bluetooth/VALIDATION-TODO.md"


@pytest.mark.skip(
    reason=f"TODO N14: implement labeled contact-quality trials; {TODO_DOC}"
)
def test_openmuse_contact_quality_distinguishes_each_electrode_and_reference():
    """Fit -> settle -> lift one electrode/reference -> restore -> compare labels.

    Cover unknown/stale metrics and blink/motion artifacts before showing good fit.
    """
    # TODO (DOE-92): N14 live marker-labeled electrode-lift trial moved out of DOE-89;
    # keep contact_quality_candidate_v1 as n14_validated=False until physical pass.
    pytest.fail("Replace this placeholder with the N14 assertions before enabling.")


@pytest.mark.skip(
    reason=f"TODO N13: implement independent sample-clock validation; {TODO_DOC}"
)
def test_openmuse_sample_timing_matches_an_independent_reference_clock():
    """Compare sample counters and reference time; inject drift and gaps.

    Quantify offset/drift tolerance without using reconstructed time as the oracle.
    """
    # TODO (DOE-92): Concession — no photodiode/TTL oracle or bench microvolt phantom
    # is available for sub-millisecond timing or calibrated uV scaling (only informal
    # blink+click alignment check without lab hardware is planned).
    pytest.fail("Replace this placeholder with calibrated timing assertions.")


@pytest.mark.skip(
    reason=f"TODO N13: implement packet loss/reorder/duplicate checks; {TODO_DOC}"
)
def test_openmuse_packet_loss_is_reported_without_fabricating_missing_samples():
    """Replay known packets -> drop/reorder/duplicate -> assert gaps and counters.

    Verify channel order/scaling against known fixtures, then compare live capture.
    """
    # TODO (DOE-92): Concession — Faraday/RF-shielded packet-drop test, live fw 3.1.29
    # CONTROL/0x88/0x53 byte inspection, and Stage 3B calibrated 0x53 volts deferred.
    pytest.fail("Replace this placeholder with measured loss/reorder assertions.")


@pytest.mark.skip(
    reason=f"TODO N17: verify power-off/keepalive behavior on MS-03; {TODO_DOC}"
)
def test_openmuse_active_stream_survives_the_verified_idle_timeout():
    """Compare unconnected, connected-idle and active-stream states on charged MS-03.

    Record power/radio state; only test a keepalive after protocol support is verified.
    """
    # TODO (DOE-92): Concession — N17 Bluetooth auto-off/keepalive investigation
    # deferred out of DOE-89 (does not block telemetry pipeline or DOE-90/DOE-91).
    pytest.fail("Replace this placeholder with sustained power/connection assertions.")
