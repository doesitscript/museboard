# MVP Stored-Session Analysis

Status: **draft / planning only (requires reviewed design approval before implementation)**.

Add a small, versioned backend framework for statically analyzing stopped Muse
recordings, plus a first "relative alpha" algorithm that reuses MuseBoard's
existing bounded capture and spectral review contracts.

For the MVP, automatically select the **most recently stopped usable capture**
for the current use case. Selection is intentionally simple:

1. Prefer a completed range with enough selected samples.
2. Otherwise use the newest stopped/failed/interrupted capture that can provide
   enough whole-recording samples.
3. Ignore active, empty, unreadable, or over-limit captures.

The MVP must include `#TODO` comments and a tracked follow-up for replacing this
selection rule with a robust selector. No live acquisition, clinical conclusion,
trained model, or causal interpretation is included.
