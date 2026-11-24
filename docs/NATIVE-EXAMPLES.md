# Legacy Native examples controls — developer reference

Each row represents the original **MuseStatsMac** macOS example bundled with
one vendor SDK release. This section checks whether those original applications
can be prepared and built on this Mac, and records build results for comparison.
It is separate from the OpenMuse/Bleak path that supplies live EEG to our dashboard.

**Product decision:** these controls came from the earlier lab-validation scope.
They are not five product capabilities, and we will not build out a product
build system or expandable SDK rows. See [PRODUCT-DIRECTION](PRODUCT-DIRECTION.md).
The current UI still displays them; product-facing removal is not implemented
by this documentation update.

## Current controls and values

Choose a release in **Sample SDK release** above Device controls. Both buttons
operate on that selection; clicking a table row does not select or expand it.

| Item | Current behavior / value |
| --- | --- |
| Prepare selected | Verify the matching SDK archive's SHA-256 and restore its original sample/framework into `.work/labs/<case-id>/`. This makes a reproducible working copy without changing `lab/` or the shared originals. |
| Build selected | Prepare the selected inputs, check the host/toolchain, and invoke Xcode to compile the original example when prerequisites permit. Save its result and available log path in Recent runs. It does not launch the example, stream EEG or run the complete native test matrix. |
| Minimum macOS | The catalog's application target requirement for that example. macOS 12.7.6 meets the first four rows' listed OS minimum; the 8.0.9 sample requires 13.5. Other prerequisites still apply. |
| Build preflight: Blocked | At least one prerequisite check failed. It does not mean a compiler tried the source and found an error; inspect `/api/labs/<case-id>/preflight` or the CLI below for the actual reasons. |
| Last build: Pending | No saved build result exists for that row. Preparation and an independent OpenMuse EEG session do not create a successful vendor build result. |

## Why the five entries were added

They tracked compilation of the same vendor sample across historical SDK
releases for the earlier all-labs request. We have not established a product
need to expose those versions or a different user capability per row.
That developer compatibility matrix does not earn a place in the normal product
experience. The earlier expandable-row proposal is withdrawn.

Prepare/Build remain available as developer tools; further work should implement
or showcase useful workflows through the existing acquisition/UI boundaries.
Recent runs should be assessed as capture-session history, with build attempts
kept in developer diagnostics. See [product direction](PRODUCT-DIRECTION.md).

For the current detailed prerequisite output:

```bash
uv run python -m backend.labs preflight macos-8.0.5
```

Full Xcode is required for these original app builds/tests. OpenMuse acquisition
does not depend on it. See [requirements](MACOS-REQUIREMENTS.md),
[Xcode's role](bluetooth/xcode.md) and [running labs](LABS.md).
