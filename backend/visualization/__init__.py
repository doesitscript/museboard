"""Engine-independent visualization signal contracts, leases, DSP, and experiments.

Capability: visualization workspace (Phases 1-3). First-party backend contracts,
source/transform registries, single-owner leases, bounded DSP admission, replay
coordination, and logical SQLite experiment storage.
Design specs: docs/visualize-discussion/IMPLEMENTATION-PLAN.md and
docs/visualize-discussion/SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md.
Disable cleanly at runtime with MUSEBOARD_ENABLE_VISUALIZATION=0.
"""

from __future__ import annotations

import os

VISUALIZATION_ENV_FLAG = "MUSEBOARD_ENABLE_VISUALIZATION"
_DISABLED_VALUES = frozenset({"0", "false", "off", "no"})


def visualization_enabled() -> bool:
    """Return False only when explicitly disabled via MUSEBOARD_ENABLE_VISUALIZATION."""
    raw = os.environ.get(VISUALIZATION_ENV_FLAG, "1").strip().lower()
    return raw not in _DISABLED_VALUES
