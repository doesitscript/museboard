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
    # TODO: Requires a validated Athena quality metric and labeled physical trials.
    pytest.fail("Replace this placeholder with the N14 assertions before enabling.")


@pytest.mark.skip(
    reason=f"TODO N13: implement independent sample-clock validation; {TODO_DOC}"
)
def test_openmuse_sample_timing_matches_an_independent_reference_clock():
    """Compare sample counters and reference time; inject drift and gaps.

    Quantify offset/drift tolerance without using reconstructed time as the oracle.
    """
    # TODO: Requires a reference recorder/clock and documented acceptance tolerance.
    pytest.fail("Replace this placeholder with calibrated timing assertions.")


@pytest.mark.skip(
    reason=f"TODO N13: implement packet loss/reorder/duplicate checks; {TODO_DOC}"
)
def test_openmuse_packet_loss_is_reported_without_fabricating_missing_samples():
    """Replay known packets -> drop/reorder/duplicate -> assert gaps and counters.

    Verify channel order/scaling against known fixtures, then compare live capture.
    """
    # TODO: Requires researched Athena counter semantics and authoritative fixtures.
    pytest.fail("Replace this placeholder with measured loss/reorder assertions.")


@pytest.mark.skip(
    reason=f"TODO N17: verify power-off/keepalive behavior on MS-03; {TODO_DOC}"
)
def test_openmuse_active_stream_survives_the_verified_idle_timeout():
    """Compare unconnected, connected-idle and active-stream states on charged MS-03.

    Record power/radio state; only test a keepalive after protocol support is verified.
    """
    # TODO: Needs powered-on hardware and confirmed firmware command semantics.
    pytest.fail("Replace this placeholder with sustained power/connection assertions.")
