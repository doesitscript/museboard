# Validation TODO — implementation and hardware verification pending

Priority and release/feature dependency: [validation gates](../VALIDATION-GATES.md).
Runnable work awaiting a window: [brief_deferral.MD](../../brief_deferral.MD).

These are open obligations, not passing tests. Discoverable placeholders live in
`backend/tests/acquisition/test_openmuse_pending.py`; each is explicitly skipped with a
reason and will fail if enabled before its assertions are implemented.
The [scenario registry](../testing/scenarios/README.md) tracks their broader prerequisites, and deferred hardware validations and bench/RF concessions split from `DOE-89` are tracked in Linear `DOE-92`.

| Pending check | Affected tools/areas | Pseudocode and remaining work |
| --- | --- | --- |
| **N14: electrode contact** — implement and verify | OpenMuse decoder, four-channel UI, future quality indicator; LibMuse quality fields need emission checks too | `fit → settle → lift electrode/reference → restore → compare labeled quality`. Select/validate the metric and unknown/stale behavior; distinguish blink/motion noise from poor contact before displaying a good-contact indicator. |
| **N13: accurate sample timing** — implement and verify | `openmuse_packets.py`, timestamp protocol/UI, OpenMuse and muse-lsl comparison | `sample counter + independent clock → measure offset/drift/gaps → assert agreed tolerance`. Current nominal-256-Hz sample-relative timestamps cannot be their own accuracy reference; obtain reference timing and define tolerance first. |
| **N13: packet loss/order/scaling** — implement and verify | Athena decoder, event stream, chart continuity and any future recording | `known packets → drop/reorder/duplicate → assert explicit gaps and correct channels/units`. Research packet-counter semantics and build authoritative fixtures, then compare live streams without synthesizing missing measurements. |
| **N17: power-off/keepalive** — research, implement if needed, verify | MS-03 firmware, OpenMuse/Bleak lifecycle, alternative muse-lsl path; idle and sustained acquisition | `charged/unplugged device → compare unconnected / connected-idle / streaming → record power/radio state`. User reports repeated auto-off; reproduce whether each loss is power-off or another Bluetooth failure before choosing a supported keepalive or equivalent of meditation mode. |

The legacy muse-lsl `k` keepalive is not established as an Athena command.
OpenMuse's active stream stayed up for the short successful trial, but longer
trials lost Bluetooth; duration alone does not establish their cause. A later
120-second trial also failed after 16,748 observed samples. See
[N10 evidence](../testing/scenarios/N10-long-running.md).

When live hardware is needed, check that the unplugged MS-03 is powered on;
after a pause or empty scan, ask the user to power it on again rather than
repeatedly retrying an unavailable device. Do not require a consumer app as the
developer connection procedure. Keep unknown contact quality and relative-clock
limitations visible until these checks have real evidence.

To finish an item: write its meaningful failing assertions, implement the needed
metric/fixture/adapter, run portable checks, then run the named physical or
reference validation. Remove its skip only with those assertions present; retain
the trial results and update this TODO and the registry. Skips never satisfy
the full native SDK acceptance gate.

Research update: [sustained connection findings](sustained-connection-research.md)
explains the mobile-relay meditation passage, unsupported charging capture,
legacy-only keepalive and the unmerged reconnect proposal. N17 remains open;
none of these sources establishes a verified Athena power-on command.

N14 research follow-up: [visual fitting candidates](contact-display-research.md)
reviews existing OpenMuse/muse-lsl noise colors and the vendor quality callback.
A placement/health display remains proposed; low variation or a green upstream
color must not replace the physical contact and stale-data checks above.
