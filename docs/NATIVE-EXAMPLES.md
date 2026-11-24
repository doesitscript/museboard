# What the Native examples section does

Each row represents the original **MuseStatsMac** macOS example bundled with
one vendor SDK release. This section checks whether those original applications
can be prepared and built on this Mac, and records build results for comparison.
It is separate from the OpenMuse/Bleak path that supplies live EEG to our dashboard.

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

The current UI renders these rows as text. It does **not** yet offer expandable
prerequisite explanations, sample descriptions, per-row actions, source links
or inline build logs. Your expectation of useful detail under each row is
reasonable: those are discoverability gaps in the current interface.

## Intended value and next interface improvement

Keep reproducible evidence that each vendor example still builds as toolchains,
SDKs and our integration change. A successful OpenMuse capture cannot answer
that separate compatibility question. The required original-SDK tests and
remaining work are tracked in [PLAN](PLAN.md) and [verification](PLAN-VERIFICATION.md).

The proposed next UI change is an expandable details row showing the example's
purpose/source, exact prerequisite failures, preparation state, latest build
message/log, and explicit actions for that release. This interaction is **not
implemented** in this checkpoint; it would make the existing backend results
useful without requiring someone to interpret unexplained status words.

For the current detailed prerequisite output:

```bash
uv run python -m backend.labs preflight macos-8.0.5
```

Full Xcode is required for these original app builds/tests. OpenMuse acquisition
does not depend on it. See [requirements](MACOS-REQUIREMENTS.md),
[Xcode's role](bluetooth/xcode.md) and [running labs](LABS.md).
