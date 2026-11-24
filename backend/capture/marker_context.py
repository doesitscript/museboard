"""First-party bookmark context-at-save, independent of observation validity.

Related: manager.py/models.py, sample index and dashboard BOOKMARK-CONTINUITY-DESIGN.
Presence within one host-observation second is not contact/timing validation.
"""

from pathlib import Path

from backend.capture.models import CaptureError, SignalContext
from backend.capture.samples import read_samples
from backend.capture.store import CaptureStore

CONTEXT_RADIUS_SECONDS = 1.0


def signal_context(
    root: Path, store: CaptureStore, capture_id: str, at: float
) -> SignalContext:
    """Record evidence available at save time; later arrivals do not revise history."""
    start, end = max(0, at - CONTEXT_RADIUS_SECONDS), at + CONTEXT_RADIUS_SECONDS
    offset = store.block_before(capture_id, start)
    try:
        for _, row in read_samples(
            root / capture_id / "samples.ndjson", offset=offset, allow_partial=True
        ):
            if row.elapsed_seconds > end:
                break
            if row.elapsed_seconds >= start:
                return "nearby_saved_eeg"
    except (OSError, CaptureError):
        return "unverified"
    return "no_nearby_saved_eeg"
