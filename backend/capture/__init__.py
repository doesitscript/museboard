"""First-party capture/annotation capability requested by the user.

Implementation/run guide: docs/ACTIVITY-CAPTURE.md. Related methodology review:
docs/KRIGOLSON-REVIEW.md. No Krigolson implementation was copied into this module.
"""

# ============================================================================
# CAUTION — KRIGOLSON IS A METHODOLOGY REFERENCE, NOT A CAPTURE DEPENDENCY.
# Rechecked 2026-11-24: the linked krigolson/uvicMuse URL returns HTTP 404;
# linked MATLAB tools redirect to an archived Deprecated repository; the older
# analysis assumes 500 Hz. None establishes MS-03/Athena compatibility.
# This package is first-party activity capture. Do not transplant those drivers,
# fixed-rate assumptions or marker clocks into our live path or stored data.
# Future analysis/interchange must sit behind a separate opt-in adapter/process,
# preserve recordings and marker revisions, and be removable without acquisition
# or database changes. No such adapter is implemented here today.
# Maintained candidates, source checks and compatibility gates:
# docs/KRIGOLSON-REPLACEMENTS.md; related code: docs/CAPABILITY-MAP.md.
# ============================================================================
