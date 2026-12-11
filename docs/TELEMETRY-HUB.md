# Shared bounded telemetry hub (DOE-90)

**Closeout, 2026-12-10:** functional software accepted in Cycle 006 under the
user's explicit Backlog deferral (**UD-03**). [Closeout/evidence and source hashes](plans/2026-12-09--shared-bounded-telemetry-hub/CLOSEOUT.md)
are authoritative over the earlier pending-review text below. **DOE-93** owns
unqualified high-rate/Flood and exact-deadline gates; **DOE-87** owns the existing
browser readiness/reset race; **DOE-92** retains hardware/physical obligations.
No sustained-rate or physical validation claim is added. The next stage is
[DOE-91 design](plans/2026-12-09--shared-bounded-telemetry-hub/DOE-91-KICKOFF.md),
delivering both NiceGUI and Lichtblick after its reviewed design/approval gates.

Implemented software, pending independent Cycle 005 verification. This first-party
consumer calls the existing DOE-89 observer seam; it imports no visualization or
bridge package and adds no hardware owner, endpoint, persistence or DSP. Source:
[reviewed contract](plans/2026-12-09--shared-bounded-telemetry-hub/HUB-CONTRACT.md).

The hub is disabled by default. Set `MUSEBOARD_ENABLE_TELEMETRY_HUB=1` in the
backend launch environment and restart during an idle session to enable it.
`MUSEBOARD_TELEMETRY_HUB_ALLOW_RAW_DEBUG=1` separately permits privileged raw
subscriptions; the producer must also have an armed active capture. Visualization
can remain disabled with `MUSEBOARD_ENABLE_VISUALIZATION=0`. No frontend control
or DOE-91 UI is added. Existing recordings and marker/review APIs are unchanged.

`backend/app.py` registers one observer in the app lifespan. In-process consumers
use `app.state.telemetry_hub` on its owning event-loop thread. `subscribe()` returns
a descriptor; pass its `handle_id` to `poll()`, `snapshot()`, `set_paused()` and
`unsubscribe()`. Pulls preserve topic FIFO and rotate fairly across fitting
records. `peek` renews the lease without committing cursors, epochs or rotation.
Snapshots contain tuple-backed immutable mappings, read-time source freshness,
fixed counters and separate stream-availability states; they never include raw
bytes. Treat capture attribution as unproven persistence unless the derived
scope explicitly identifies capture alignment. Do not interpret diagnostic
counter steps as verified physical sample loss or candidates as validated contact.

Derived snapshots keep original `schema_version`, `contract_version`, `freshness`,
`stale_for_sec` and both baseline window limits. `hub_contract_version` and
`effective_freshness` / `effective_stale_for_sec` identify the hub version and
read-time projection separately. Source channel/contact mapping keys survive
beside their value tuples; source fields remain recoverable after clock decay or
run end. This corrects the Cycle 004 projection omissions; independent review is
pending.

Run synthetic checks with disposable storage:

```bash
sandbox=$(mktemp -d /tmp/museboard-hub.XXXXXX)
export MUSEBOARD_DB="$sandbox/test.sqlite"
export MUSEBOARD_RECORDINGS_ROOT="$sandbox/recordings"
uv run pytest backend/tests/telemetry_admin --no-cov
uv run python -m backend.tests.telemetry_admin.benchmark --output "$sandbox/measurements.json"
uv run python -m backend.tests.telemetry_admin.benchmark_report --input "$sandbox/measurements.json"
```

TODO N18: these inputs are synthetic and cannot establish hardware acceptance.
The benchmark runs separate fresh worker processes, 5-second warmups and three
30-second trials per setting. Latency passes run without tracemalloc; memory
passes enable it, prefill every hub ring before warmup and bound input batches
to 64 callbacks so the tracing pass can sample the final 10 seconds. Both service variants use the real AcquisitionService and
CaptureManager with an explicit paced adapter, opt-in synthetic raw capture and
isolated temporary files. The synthetic raw-file cap is 512 MiB to avoid confusing
the normal 64 MiB privacy cap with a hub capacity failure; it is confined to the
worker process. No installed-runtime or default capture limit is changed.
Measurement windows remain 5 s warmup plus 30 s. Finite non-traced input is
fully drained after the window if late; emitted, processed, hub-admitted and
persisted counts are distinct, with deadline/window counts preventing a late drain
from masquerading as the requested rate. Traced input that cannot finish by the
cutoff reports every remaining item explicitly. Deterministic schedule/value
fingerprints and primary input/output digests identify comparable pairs. Every
worker validates all factory branches before measuring and pins harness/fixture,
producer/capture/analytics and hub source hashes. Missing rates, host starvation,
errors and failures remain visible and cannot qualify a benchmark gate. Short
`--seconds` runs are smoke checks only. Consult the packet's implementation report
for actual results and failed attempts; unit-test passes alone are insufficient.

Disable/rollback: set `MUSEBOARD_ENABLE_TELEMETRY_HUB=0` and
`MUSEBOARD_TELEMETRY_HUB_ALLOW_RAW_DEBUG=0`, then restart when no recording is
active. Lifespan unregisters and clears the hub. Code removal is limited to
`backend/telemetry_admin/`, its tests and the app assembly wrapper. Preserve
producer callbacks, raw debug consent/generation gates, four primary channels,
CSV/marker/v1-review contracts, original data and derived provenance. DTOs and
hub cursors do not replace source clocks or producer continuity epochs.

DOE-91 remains a separate gated NiceGUI **and** Lichtblick implementation.
DOE-92 retains all live MS-03/firmware, Stage 3B, N13/N14/N17 and producer
counter/finalization investigations. No physical flag is promoted here.

The diagnostic command `uv run python -m backend.tests.telemetry_admin.capacity_probe
--output /tmp/museboard-capacity.json` separates factory creation, async iterator
consumption, prebuilt future/shield consumption, and unchanged service/capture
costs. It uses explicit synthetic adapters and temporary storage. Its unpaced or
short rows never qualify the full benchmark, and it changes no producer/capture
implementation. Keep failed older receipts; version-2 gate evaluation refuses
legacy provenance/accounting as replacement qualification evidence.

Current Cycle 005 correction evidence remains nonqualifying overall. Direct
Flood callbacks can meet latency limits while a few final scheduled records miss
the exact deadline; these remain rate-inconclusive even when the drain is complete.
Traced memory trials prefill the bounded rings and report unfinished paced input;
passing retention metrics is not proof of full-rate traced delivery. See the
latest packet response for all selected rows and unchanged outstanding gates.
