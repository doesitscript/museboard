# DOE-91 design and delivery plan

## Current priority — UD-12, 2026-12-18

Start with [scope split and branch closeout](SCOPE-SPLIT-AND-BRANCH-CLOSEOUT.md).
The user decided to separate Lichtblick visualization/replay delivery from
MuseBoard responsibilities and assess a smaller branch closeout for a possible
later merge to `main`. **Documentation only now; no implementation or merge.**
S01–S03 preservation, allocation and scope review come first when resuming.
This supersedes older Hermes-first/C01–C06 execution ordering and prompts below.
Hermes remains a separate selected harness; the hybrid and accepted work are
preserved. Full gates stay open; exact scope/acceptance allocation needs review.

**Next task supersession:** the user now prioritizes a native Windows-hosted
Hermes implementer/reviewer solution on HVH-02 over SSH/Cursor access. The
conditional harness selection is locked after built-in handoff verification;
models are deliberately undecided. Follow [HARNESS-DECISION](HARNESS-DECISION.md),
[WINDOWS-READINESS-CHECKLIST](WINDOWS-READINESS-CHECKLIST.md) and
[HERMES-WINDOWS-IMPLEMENTATION-PROMPT](HERMES-WINDOWS-IMPLEMENTATION-PROMPT.md).
Resolve the macOS-specific supervision/Windows requirements before unattended
MuseBoard use. This user-directed prerequisite precedes C01–C06; it does not
cancel that milestone or grant broader app/hardware/model/Git authority.

**Latest direction:** the user has directed continuation with the recommended
pinned tools, BOTH interfaces and stage order. The documentation/research intake
is now organized in [WORKSTREAMS-AND-PROGRESS](WORKSTREAMS-AND-PROGRESS.md), with
expanded subitems, app ideas, finished work/evidence, rough phases and work left.
See [CONTINUATION-HANDOFF](CONTINUATION-HANDOFF.md) for scope and reporting rules.
New high-trust person binding needs an additive design review; platform/automation
and database/RAG experiments remain evaluated proposals, not silently enabled.
No runtime or application change is delivered by this documentation pass.

**Documentation closeout after independent Cycle006 acceptance of the F08/F09
offline correction at 17:31:58-06:00 and controlling addendum at 17:52:05-06:00.
F01–F04 design resolutions and F05–F07 independently verified focused scope are
preserved. Frozen paired/pending-root pass; asymmetric timeout remains rejected.
Verification advanced; no integrated usable page was delivered. Full DOE-91 /
A01–A18 remain open. The next milestone below is proposed, not executed.**
The outcome is two removable, opt-in diagnostic surfaces over one accepted hub.
The existing React dashboard, acquisition, recordings and Visualization Workspace
remain the product's owners of their current workflows.

## Authority and predecessor

[README](README.md) records UD-01–04 and the isolated-spike-only authority.
[DOE-90 CLOSEOUT](../2026-12-09--shared-bounded-telemetry-hub/CLOSEOUT.md) accepts
functional Phase A at producer 1.0.0 / wire 1 / 15 native variants and hub 1.0.0.
Its 15,204,352 B charge, eight subscribers and 128-record / 262,144 B poll ceiling
are not enlarged. Accepted corrections are **uncommitted** at HEAD 83596cc;
inspect working-tree hashes, not HEAD alone.

DOE-93 retains the original 27-row Flood/deadline gates; DOE-87 retains paused
visualization F33/Phase 6 and the independent browser readiness failures; DOE-92
retains all prior live/physical/firmware duties. No repair or closure of those
issues is included. DOE-91's own required live acceptance is still open, even
though DOE-92 is not a blocking design dependency. No hardware window is implied.

## Architecture

```mermaid
flowchart TD
  A[AcquisitionService: existing single owner] --> H[Accepted loop-local TelemetryAdminHub]
  H --> P[Bounded per-client polling and explicit DTO projection]
  P --> N[NiceGUI /telemetry-admin]
  P --> B[First-party Foxglove v1 ASGI bridge]
  B --> L[Locally hosted Lichtblick web client and saved layout]
  N --> C[Existing service command authority and acknowledgments]
  C --> A
  R[Stopped private NDJSON capture and saved v2 review] --> E[Offline bounded export CLI]
  E --> M[Private MCAP plus export receipt]
  M --> L
```

No callback waits on these consumers. All hub calls, subscription/poll/snapshot,
permission changes and cleanup execute on its owning asyncio loop. Blocking
serialization/filesystem work never runs in acquisition callbacks. No worker
thread may call the hub, and no hidden thread-to-hub queue is introduced. Offline
conversion is a separate file-only process and never subscribes to hardware/hub.

### Integration and module boundaries (proposed paths, not created code)

| Family / seam | Responsibility and removal boundary |
| --- | --- |
| `backend/telemetry_admin/consumers/` | Explicit wire models/projector, bounded polling/client accounting, NiceGUI adapter, Foxglove adapter and opt-in hex inspection. Separate from accepted `contracts/ring/lifecycle/hub.py`. |
| `backend/telemetry_admin/export/` | Additive derived export and file-only MCAP converter/CLI. Reuse public safe readers and storage guards; preserve capture writers and old exports. |
| `backend/app.py` | Lazy optional mounting and lifespan composition using the existing acquisition service and `app.state.telemetry_hub`. No imports of optional packages when both features are disabled. |
| Existing `ExternalWorkbenchBridge` / `WorkbenchBridgeRegistry` | Reuse descriptor/registration/close lifecycle. The optional adapter implements typed `offer_envelope(StreamEnvelope)` and a separate explicit `offer_telemetry(TelemetryWireMessage)` ingress; raw telemetry is never passed as a signal envelope. No changes to the signal union, visualization graph or producer imports. |
| Registry ownership | Register with `VisualizationService.workbench_bridges` if it exists; otherwise a lifespan-owned registry of that same class. Exactly one registry registration for this adapter; ConsumerOwner alone awaits cleanup. Synchronous close only seals/requests that cleanup, then unregister follows completed drain; no automatic Visualization Workspace subscription. Hub works with visualization disabled. |
| `config/telemetry-admin/` | Versioned JSON schemas, synthetic-only default Lichtblick layout, layout migration metadata. No sensor samples, client IDs, raw permission or user layout in Git. |
| `docs/TELEMETRY-ADMIN.md` (future guide) | Run, local client assets, flags, controls, export/restore and rollback; capability map updated with implementation and actual evidence. |

`StreamEnvelope` currently supports typed signal frames/status/reset/end, not
battery, CONTROL, raw bytes, contact dictionaries or neutral DRL ADC. The adapter's
signal ingress translates only already-valid signal envelopes into an explicitly
separate signal-schema path; it rejects `NativeEvent` and arbitrary dictionaries.
The DOE-91 hub path translates its own typed wire family directly. It does not
fabricate calibrated `TimeSeriesFrame` objects for unsupported units. This is
interface reuse, not promotion of paused visualization code into acquisition.

## Product coverage and ownership accounting

| Obligation | NiceGUI | Lichtblick / export | Preserved limit |
| --- | --- | --- | --- |
| Dashboard Phase B: hardware/health | Runtime/transport/run/capture/finalization state, per-stream freshness, battery value/source/age and safe errors | Status, battery, CONTROL and gate topics; gauges/messages | No inference of headband power or finalized disk state from disconnect alone. Broader battery/header placement remains separate research. |
| Multi-rate waveforms | Bounded primary four-channel EEG, AUX, valid 4/8/16 optics and six IMU vectors; DRL presence or neutral raw channels | Grouped Plot panels, units and gaps; inspect all source metadata | No SpO2/HR/HRV, hemodynamics, fused pose or absolute orientation. Stage 3A DRL has no invented samples. |
| Five-band and derived views | Five-band absolute/log/relative/session score; live_session vs capture_aligned selector; baseline progress 20/240; candidates/contact with reasons | Derived, artifact/contact and status topics; state transitions and table/plot panels | No new DSP. Existing spectral_bands_v2 512/64 and causal scopes; v1 review and Welch workspace semantics untouched. |
| Clock/protocol/raw | All 20 timing fields, original/source vs effective age, allowlisted CONTROL tree, raw opt-in byte offsets and structural 0x88 tail view | Source fields in JSON schemas; raw channel only after explicit per-connection grant | Counters are hypotheses, N13 false; undecoded temperature/voltage remain null. Raw inspection does not validate trailing-byte meaning. |
| Honesty matrix | Live observed, synthetic, unknown, unavailable, stale/ended, gated, vendor-only, permanently unsupported, not applicable | Same states in topics/layout, explicit legends | Physical flags stay false. Pressure/calmness unavailable; vendor HSI/SCORE are not reproduced. QUANTIZATION not applicable on Athena. |
| Commands | Existing raw-debug toggle and rate-limited read-only CONTROL query, pending/applied/rejected/timeout reconciliation | Read-only connection; no BLE commands, parameters or services advertised | No auto-start/reconnect/capture on page open, no arbitrary command console. |
| Dashboard Phase C | All flag combinations, real page lifecycle, measured acquisition isolation, capability/run/disable guide | Real pinned client tests, two-client slow/failing isolation and cleanup | Own acceptance is not waived by DOE-93/87 deferrals. |
| Telemetry Phase 5 export | Existing sample/range/marker/manifest and seven stream CSV links; saved v2 review JSON plus additive bands CSV | Offline MCAP conversion and actual client seek/replay/layout reopen | Raw debug excluded from general CSV/MCAP; no second live recorder or silent new DSP. |
| Layout persistence | Browser-local allowlisted display preferences | Versioned shared synthetic layout and private user layout import/export | No samples/hex, run/capture IDs, permissions, machine paths or endpoints in shared layouts. |
| Optional companions | Prometheus/Grafana and Marimo explicitly deferred | DOE-85 LSL is reference-only | No install, service, new infrastructure or Track 4 rewrite. |

This is a concrete allocation of both original dashboard Phases B–C and telemetry
Phase 5, not a claim those historical “zero impact / instant rollback / 120 lines /
3D pose / live MCAP” promises were verified. Every row maps to proving cases in
[ACCEPTANCE-MATRIX](ACCEPTANCE-MATRIX.md).

## Proposed implementation slices after review and user approval

1. **Compatibility and bounded transport spike:** approved optional dependency
   group only; freeze candidate versions/hashes, verify transitive Intel/macOS12
   wheels, NiceGUI lifespan/repeated startup and bounded slow-client transport,
   local Lichtblick web build in installed browser, minimal real-client schema/time
   exchange. Exact scope, layer-specific targets and stop/review rules in contract
   §1.3 limit this spike. It was explicitly approved and partially executed; the
   candidate failed cleanup. Historically, Cycle004 authorized only scoped harness/lifecycle
   correction in a new ignored family, followed by Cycle005; final focused cases
   subsequently received focused independent verification; Cycle006 accepted
   F08/F09 offline evidence correction. Remaining compatibility is unproved. No
   hardware. A failed spike stops the affected feature and returns a
   design correction; do not silently install older packages or switch tracks.
2. **Shared consumer projection and privacy:** meaningful failing tests first;
   explicit typed wire schemas, four-client quotas, lifecycle/gap/drop/clock maps,
   raw revocation including queued bytes. Keep accepted hub/producer unchanged.
3. **NiceGUI page and acknowledged controls:** sections above, chart bounds,
   read-only inspection, current-state reconciliation, display preferences and
   existing export links. Test real Socket.IO/browser behavior, not just helpers.
4. **Foxglove bridge and Lichtblick layout:** standard read-only protocol subset,
   same-loop networking, independent bounded clients, generation reset, local web
   assets and actual multi-rate/state/messages/layout behavior. Both surfaces
   concurrently; no duplicate BLE owner.
5. **Phase 5 export/replay:** additive derived CSV plus bounded offline MCAP
   converter; actual synthetic capture → conversion → local client replay/seek
   and compare values/units/times/gaps/markers. Old exports/v1 reviews unchanged.
6. **Independent verification and separately authorized live window:** full
   applicable checks/build/browser tests, pinned real client and isolation
   receipts, then the explicitly required live MS-03 surface trial. Retain all
   failures, classify missing gates honestly and reconcile source docs/Linear
   only within later authorization. No automatic closeout/parent closure.

Only the isolated portion of slice1 and its scoped corrections are approved;
slices2–6 and promotion remain future authority. No settled track, predecessor
or existing isolated-spike approval is re-asked here.

## Configuration and undo (proposed)

Both new startup flags default off: `MUSEBOARD_ENABLE_TELEMETRY_ADMIN` and
`MUSEBOARD_ENABLE_FOXGLOVE_BRIDGE`. Neither implicitly enables
`MUSEBOARD_ENABLE_TELEMETRY_HUB`. A requested surface without an enabled hub reports
`disabled_by_default` / hub-disabled through a bounded component-unavailable
response (HTTP 503), without opening hardware or preventing the main app from
starting. Missing NiceGUI only makes an explicitly requested page unavailable
(503/dependency_missing); bridge needs no Foxglove SDK and remains independent.
Both surface flags off keep their routes absent (404). MCAP is an optional offline
export dependency. Validate before creating resources; never silently enable hub.

If NiceGUI enabled: attach the first-party consumer-root lifetime after the
existing optional visualization assembly, then mount `/telemetry-admin` with
public run_with as the outermost wrapper. Its framework enters first/exits last;
first-party consumers enter after acquisition/hub/viz and asynchronously drain
before viz/hub/service exits. The visualization-disabled branch still reaches
the common consumer attachment rather than returning early. Contract §1.1 is
normative for ordering, partial failures and synchronous registry close.
If bridge enabled: mount `/api/telemetry-admin/foxglove` and optional locally
provisioned client assets at `/telemetry-workbench`; do not serve a public hosted
client or open a second listener by default. Bind the application to loopback.
All 8 hub/surface flag combinations and visualization on/off must be tested.

Disable at an **idle** configuration restart, one flag at a time. Runtime
“Pause view” only stops view updates; it does not disable the feature or stop
capture. Closing pages/sockets immediately releases their resources. Raw opt-out
is runtime and independently revokes display permission; it is not a process
restart. Rollback removes only new consumers/export helpers and optional app
wiring/dependencies, keeping DOE-90 core, producer, recordings, SQLite, markers,
old CSV, saved reviews and existing Visualization Workspace. Never delete the
entire `backend/telemetry_admin/` directory as the old research suggested.

## Cycle 001 corrections and implementation gate

F01–F04 are refined in the contract §§1.1–1.3 /7.1–7.3 and in the proving matrix.
No runtime compatibility or parser/framework allocation bound has been measured.
The 16 MiB first-party charge is distinct from unchanged 16 MiB WebSocket message
assembly and the separate 768 MiB adversarial-profile peak ceiling; neither a
16 KiB post-ASGI rejection nor history0 is advertised as a preassembly byte cap.
The usual client RSS/heap/tail budgets and DOE-93 limits remain unchanged.
Client data/transport cleanup remains1 s; already-issued service command settlement
has a separate proposed5 s root gate because cancellation may await the existing
2 s disarm reconciliation. All await completion before H/A exit; no timeout change
or success from abandoned work is implied.

Saved report markers determine range-local origin even after current marker
edits. Current and report markers are separate exported snapshots, requiring
**eleven** bounded source iterators, replacing the original ten. Typed NDJSON
validation rejects regressions rather than assuming reader order or rewriting
files. At most one file-only export worker handles new CSV/MCAP parsing; the live
loop streams bounded chunks only and has no unbounded export-job queue.

The preceding Cycle001 design refinement is historical. Cycle002 resolved its
design findings; the user approved the isolated spike only. Cycle003/004 then
requested scoped F05–F07 corrections. Final Cycle004 paired/nonrevival and
actually-pending root cases pass, while asymmetric timeout remains a rejected
negative and all prior failed attempts are frozen. Return for Cycle005 before
broader work, full delivery or promotion.

Keep30s source /60s case /5s complete teardown,250ms roundtrip,1s view release and
every other gate unchanged. Retry/backoff observation is a different milestone,
not a one-second retry SLA. UD-04/DOE-94: this known slow lab host is NOT
representative of typical CPU capacity; the audit grants no tuning. UD-01 both
surfaces, UD-02 false physical flags/DOE-92 duties, UD-03 predecessor acceptance /
deferrals and all source/private-session/history protections remain intact.

## Proposed next milestone — both surfaces show known synthetic telemetry

**Reviewed scope; user continuation direction now recorded (UD-05). Not yet
executed.** The earlier documentation closeout did not itself authorize execution;
the later user direction now supplies continuation for this reviewed milestone.
Existing isolated-spike approval and accepted corrections persist; neither need
repeat approval or corrective reruns. Preserve the reviewed boundary and stop
rules. This is the smallest visible compatibility demonstration,
not completion of slice1 or permission to implement slices2–6.

**User-visible result:** in one disposable run, open a real NiceGUI ECharts page
and the actual pinned local Lichtblick web client. Both show the same four-channel
synthetic EEG with known values/units/sequences and an explicit synthetic badge.
Lichtblick connects through the real Foxglove v1 subset and reopens a layout with
Plot, Raw Messages (decoded fields only), battery Gauge and State Transitions.
A changing label, ready flag, generic socket or empty client dialog cannot pass.
No normal MuseBoard route or operator workflow is delivered by this experiment.

### Proposed files and source boundaries

All names below are prospective. Create no files in this pass. A later directed
run would use a NEW ignored `.artifacts/doe91-synthetic-compatibility/` family,
with exclusive per-attempt directories; never alter old families or reviewer
outputs. Keep related modules small and label every synthetic fixture TODO N18.

| Proposed file in that family | Concrete role / provenance |
| --- | --- |
| `assembly.py` | Read-only import of existing `backend.app.create_app`, explicit forbidden-to-start adapter, one existing app-owned hub. Compose optional prototype lifetimes outside the existing viz-off early return using contract §1.1; one loopback listener, no reload. No root `backend/app.py` edit. |
| `synthetic_source.py`, `projection.py` | Deterministic typed EEG/battery/status source directly offered to that hub on its loop, explicit synthetic provenance; narrow field-preserving DTO projection following contract §2. No second acquisition owner, persisted capture, DSP or StreamEnvelope cast. |
| `nicegui_page.py` | Four-channel ECharts series, bounded decoded field inspector and source/state text, one actual chart-application acknowledgment in flight. Static page elements; status cannot bypass the draw gate. |
| `foxglove_bridge.py`, `schemas/` | Read-only JSON/jsonschema subset at the disposable `/api/telemetry-admin/foxglove`; standard handshake/catalog/time/subscribe/unsubscribe, known numeric paths. Multiline caution: archived library not adopted; reference protocol revision below. No client publish or service commands. |
| `lichtblick-synthetic-v1.json`, `layout-manifest.json` | Layout exported/validated in the actual pinned client, no guessed panel configuration. Only synthetic schema/topic/display settings; no endpoint, IDs, permission, paths or samples. Host existing assets locally at disposable `/telemetry-workbench`. |
| `browser.mjs`, `test_compatibility.py` | Meaningful failing value/render/schema/layout and negative-control checks before candidate implementation; real browser evidence, not readyState as a draw acknowledgment. |
| `supervise.py`, `policy.py`, `scenarios.py`, `evidence.py`, `guardian.py`, `ownership.py` | Explicit, hashed adaptation of frozen Cycle004 supervision and accepted Cycle005 offline predicates/generators, with original launch-record inputs. Test new adaptation before runtime; retain every error/guardian/Chrome-role check. Accepted offline code is not already installed into the runtime harness. |
| `attempt-*/`, `scope.json`, `versions.json`, `preservation.json` | Frozen sources/config/pins, synthetic expected values, launch records, full raw streams, network/console/screenshots, commands/exits and scoped verdicts. Exclusive outputs; distinguish failed candidate from passing negative meta. |

Each adapted module names its local source path/hash, related family and external
URL/revision where applicable; no promotion of historical code by copying it.
Disable/undo is stopping only the verified owned disposable processes and leaving
the ignored experiment inactive. Keep all evidence, old artifacts and private data;
no cleanup command removing entire artifact trees is proposed.

### Frozen candidate pins (reuse, no installation proposal)

Reuse the existing isolated 57-wheel environment and frozen
`.artifacts/doe91-cycle002-spike/app-dependencies.lock`, SHA-256
`eaaa31da6143b9fc31d5cf509db81caf9c77ffbd2cbb4f298f5feea813e04712`.
Candidate identities come from the historical provisioning receipt, not a new
resolver/install or a claim of current upstream latest versions:

- Python3.12.12, Node24.21.0, Playwright1.61.0, actual pinned Chrome for
  Testing149.0.7827.55 executable; record path/version/hash at the future run.
- NiceGUI4.1.0 (MIT), source8efe5e4bee83740f78be39782c5b11fac952c5d2;
  python-socketio5.19.0 / python-engineio4.15.2; FastAPI0.165.0 /
  Starlette1.10.0 / Uvicorn0.54.0 / websockets17.4 / Pydantic2.14.4.
- Lichtblick1.31.0 web (MPL-2.0), sourcea6c0f86d7e050132df0f0b3717ad5f3ea917bafb;
  existing 40,752,745 B archive SHA-256
  `53e82b04c887cba89e6cb382128943929c13eedce5e80578f4a11c98cb5610df`.
  Rehash existing asset bytes before reuse; no desktop DMG or OS workaround.
- First-party ASGI adapter references the
  [MIT protocol specification](https://github.com/foxglove/ws-protocol/blob/f3b4135ad9aee77d97717af3ee849b48e2ede000/docs/spec.md),
  revisionf3b4135ad9aee77d97717af3ee849b48e2ede000. No Foxglove SDK/archived
  server dependency. MCAP1.7.0 remains in the frozen environment but is unused
  by this live synthetic milestone; no converter/replay claim.

Missing/mismatched pins, browser or assets stop for review; no download, reinstall,
upgrade or older-package fallback is implicit. Source URLs/licenses and historical
wheel hashes remain in [RESEARCH](RESEARCH.md) and the provisioning response.

### Cases and observable evidence (proposed, not run)

| Case | Concrete required result / gate subset |
| --- | --- |
| C01 source and assembly | After baseline/pin/storage checks, synthetic source at 10 frames/s up to the unchanged30s ceiling, four channels TP9/AF7/AF8/TP10, value at sequence n/channel index c = n+10*c in declared uV. Preserve source and anchored host clocks separately. Compare actual emitted/received sequences and every inspected value on both clients. Direct hub injection is not AcquisitionService/persistence/A13 evidence. A01/A02/A04 subsets. |
| C02 real NiceGUI chart | Real mounted page/assets/Socket.IO; assert four ECharts series and actual applied data/sequence advance, browser chart-finished acknowledgment for the bounded batch. Freeze source: no newer sample or chart data sequence, while status age can advance to stale after existing2s threshold. Capture synthetic screenshots and numeric observations separately. A05 subset. |
| C03 actual Lichtblick connection | Actual local web client selects foxglove.websocket.v1, reads serverInfo/time/catalog/schema and plots known numeric channel fields. Raw Messages preserves decoded source metadata, decimal-string exact integers, units and false validation flags; no raw BLE. Assert known0% battery versus absent/null, and state transitions through the controlled stale/resume sequence. Reject parser/schema/console errors. A08 subset. |
| C04 layout and continuity | Export/import/reopen the synthetic layout in that real client and compare visible paths/values. Pause/resume shows a gap; explicit synthetic generation change clears old plotted data/session history. Reconnect attaches to existing service only, no hardware/capture mutation. Fixture page UUID and framework document/tab identities remain separate. A09 subset, not full preference/privacy/fresh-admission qualification. |
| C05 negative and lifecycle evidence | Wrong expected value and deliberately suppressed chart application must reject even with ready label. Malformed subscribe/unknown ID/binary publishing reject without side effects. Repeated-connect and genuinely pending-root cases use the accepted identity/order/count predicates; unexpected timeout still fails, with negative meta separate. No root repair of F08/F09. A05/A08/A15 subsets. |
| C06 joint run and bounded failure | One NiceGUI plus one Lichtblick concurrently, no more than their quotas; interrupt/stall one and verify independent sibling progress, counts/gaps and <=1s sealed-view release before H/A exit. Capture measured framework queues/copies for this small profile through public interfaces; unknown retention/cleanup fails that claim and stops the candidate. It cannot qualify four-client overload, full parser boundaries or full A13–A15. |

These six cases are one compatibility demonstration. They do not replace any
A01–A18 requirement. A02/A05/A08/A09/A15 may gain subset evidence; they remain
open until all their original cases and additions have evidence. No broad suite,
100-cycle churn, adversarial four-plus-one, canonical recording/MCAP, command/raw
permission, full source expiry/load or hardware run is part of this minimum.

### Disposable storage, unchanged limits and stop conditions

Future attempts require all of **MUSEBOARD_DB**, **MUSEBOARD_RECORDINGS_ROOT**,
**NICEGUI_STORAGE_PATH**, process working directory and any browser profile or
download/output path explicitly inside that attempt's disposable directory.
Verify resolved no-symlink paths are ignored and distinct from private defaults;
use directory0700/files0600 for local stores/receipts. Do not launch on a missing
override. Bytecode writes off; reuse dependencies/assets read-only. The source
injects into the existing hub without starting acquisition or capture, so no
private biosignal files should be produced. No public source mirror or private
storage enumeration, service probe/restart or existing browser-window changes.

Keep contract §§1–1.3 unchanged: <=2 NiceGUI +<=2 bridge clients (this profile
uses one each); <=4 new hub handles within the existing8 cap; poll50ms /
128records /65,536chargedB; chart<=10Hz/status<=4Hz;512points/channel and
512KiB waveform/1MiB model;64message/1MiB FIFO,64KiB priority,256KiB send,
2MiB/s output with1MiB burst;16KiB post-ASGI inbound/10controls/s/32subscriptions.
Whole first-party allocations15,400,960B under16MiB, with unallocatable margin.
One pending draw/send250ms; view release1s; source30s; case60s; total owned
teardown5s. Separate import phase and cold/whole-run observations remain visible.
No service command is issued, so proposed5s command settlement is unexecuted and
existing2s ACK/reconciliation untouched. Census0.5s remains fail-closed/untuned.

One ephemeral loopback listener uses unchanged sansio16MiB message/compression/
loop settings and guarded prototype paths;16KiB is not a preassembly cap. Retain
16MiB HTTP and8MiB/framework-client layer targets,128MiB parser/connection target,
and768MiB incremental stop ceiling for the declared adverse profile, distinct
from ordinary192MiB RSS/32MiB heap/1MiB tail gates. A small-profile sample never
qualifies those larger/full-load gates or instantaneous peak bounds. Missing
measurements remain inconclusive; do not claim zero impact from sparse samples.

Stop and return the frozen failure/inconclusive receipt on wrong values/schema/
rendering/layout, unexpected app/task/browser/network error, identity/provenance
drift, source overrun, public cleanup failure, unknown queue growth/unmeasurable
required copies, any applicable cap breach, external network access, existing
client regression or need for a private patch/second listener/shared setting
change. No forced cleanup counts as successful shutdown. Held-session ownership
still excludes setsid escape; leader-group-only escalation cannot certify arbitrary
subgroups. No broad/name-based process killing, error suppression, tuning or
permission expansion. All failures remain beside later attempts.

**UD-04/DOE-94: KNOWN SLOW LAB HOST, NOT REPRESENTATIVE OF TYPICAL CPU CAPACITY.**
Every future timing/resource receipt carries the caveat and source/config/pin
identity. DOE-94 authorizes no tuning. UD-01 BOTH surfaces, UD-02 DOE-92/false
flags and UD-03 DOE-90 functional acceptance with DOE-93/87 deferrals persist.

### Work left and continuation contract

1. User continuation direction is recorded in UD-05. After this documentation
   intake, the implementer performs the directed reviewed isolated milestone and
   returns actual evidence to the separate reviewer. No full product completion
   or platform migration is inferred from the earlier closeout.
2. Remaining slice1 transport/framework/parser/HTTP bounds, same-listener main
   client regressions, repeated app factories, source expiry, full quota/adverse
   profile and100-cycle churn qualification; keep every unproved case open.
3. Reviewed/authorized slices2–4: shared full telemetry projection, default-off
   app integration, both usable surfaces, controls/ACKs, raw privacy/revocation,
   all flag combinations, source/state coverage and layout/preferences.
4. Reviewed/authorized slice5: canonical capture and immutable saved report /
   edited-marker binding, typed ordered bounded CSV/MCAP export, independent
   reader and actual Lichtblick replay/seek/layout verification.
5. Slice6 software acceptance: nominal acquisition/persistence parity and
   resource/load/churn gates, original quality/build/browser suite, then separate
   independent acceptance. DOE-93/87 failures and deferrals remain visible.
6. Separately authorized available-MS-03 window for A17; DOE-92 physical/live/
   firmware/Stage3B/N13/N14/N17/counter/finalization duties stay open/false.
7. A18 operator/source/capability docs and final evidence/accounting; issue/parent
   closure, commits and pushes require their own later authorization. DOE-94
   fixed-limit audit/representative-hardware comparison also remains open.

Both AIs must carry this work-left list forward, update it from actual evidence,
name the next actor and authority, and instruct the following AI to do the same.
Before any handoff snippet, explain what can actually be opened/used, what advanced
and what remains. No ETA/percentage, new corrective review merely for closeout,
or implied promotion from scoped acceptance.

## Practical roadmap, people and future experiments — latest user direction

The user explicitly prefers recommendations and evaluated implementations over
being asked to choose unfamiliar tools. Preserve the reviewed design and fixed
versions; when work contains multiple things, expand it into trackable rows before
implementing. The [main ledger](WORKSTREAMS-AND-PROGRESS.md) is the working view
for the six stages; the original contracts/matrix remain the acceptance authority.
Finished work, verification and proposed ideas are separately labeled. Rough
progress is a named phase or evidenced criterion count, not a guess from cycles.

[Prototype](FOCUSED-PROTOTYPE-TO-PRODUCT.md) and
[foundation](TELEMETRY-FOUNDATION-OPPORTUNITIES.md) tables give several concise
MuseBoard ideas per entry. These help the user react to real potential workflows;
an idea is not permission to invent an unreviewed feature implementation.

The new user-selected identity experience is a simple dropdown/Add person, with
clear recording ownership, not authentication/roles. Review
[people attribution](PEOPLE-AND-RECORDING-ATTRIBUTION.md) before additive schema /
API/UI work. Do not use a mutable display name as the recording's stable identity,
retroactively assign unknown legacy recordings, or silently switch an open
recording's participant. Keep raw data and marker history intact.

HVH-02 target specs are user-reported and recorded in
[Windows/automated review](WINDOWS-AND-AUTOMATED-REVIEW.md). Recommend evaluating
WSL2 for portable work and a native Windows browser separately, while preserving
Mac/device checks. Current Darwin process supervision needs a verified platform
equivalent; changing machines does not waive cleanup gates. No machine migration,
service restart or autonomous loop is started here.

[Database/search experiments](EXPERIMENTS-DATABASES-AND-SEARCH.md) follow measured
value: current SQLite first, keyword-search baseline, then semantic retrieval /
PostgreSQL+pgvector/RAG if justified. Stable person/session/source IDs must survive
any later storage/index change. No model download/call or new database service is
part of documenting these ideas. Focus remains usable pages and experiments,
not building infrastructure without a demonstrated need.

Every following AI must read the [continuation contract](CONTINUATION-HANDOFF.md),
update rows it worked on and explain usable state, actual progress, work left,
next actor and authority before handoffs; instruct its successor to do the same.

## Selected harness implementation comes first — UD-10/11

The user's latest request supplies the next priority and conditional approval:
verify designed agent-to-agent handoff, lock the tool if it qualifies, and write
a complete prompt for another AI to implement its Windows deployment. Hermes
qualifies via native task review/change-request handlers and delegation, verified
from primary docs and pinned source. See the decision document for exact evidence
and the distinction between the older Mac install, current source and an untested
Server2025 runtime. Aider (assumed from “Aer”) remains second in evaluation order.

Recommend the durable Kanban review lane for largely hands-free work; keep the
requested delegation link/option for smaller parent-child tasks. The next AI
must implement and test automatic routing rather than creating markdown that
requires the human to relay every intermediate result. Separate writer/reviewer
contexts and actual snapshot/test evidence remain necessary; board status alone
is not independent acceptance.

Native Windows/SSH/Cursor target readiness is now required tracked work. Resolve
Darwin ownership replacement, actual descendants/Chrome cleanup, paths/shell/
storage/metric parity, access, and interruption/restart behavior using the Windows
checklist. Do not silently count WSL/Linux outcomes as native Windows. If native
support blocks, produce a concrete failure/alternative before a fallback decision.

Models/providers will be decided later. Do useful install/configuration/static
work first without inference, keep routes explicitly unset, and do not claim
the live handoff pilot passed until selected routes/budgets permit it. This
documentation author has not connected to HVH-02, installed, launched agents or
altered any host environment. The implementation brief is the next-AI scope.
